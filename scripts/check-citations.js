#!/usr/bin/env node
/**
 * Checks every reference between Brain files:
 * - [Source: file.md#section] citations
 * - `file.md#section`, `file.md`, and `#section` references in backticks
 * - [text](file.md#section) links
 *
 * The file must exist and the section must match a heading exactly. A heading
 * can carry a stable anchor, such as "## Priority 1: Win Q1 {#priority-1}", so
 * references survive a reworded title.
 *
 * Golden briefs are checked with the same rules, and so are Bravenger's own
 * agents and skills.
 */

import fs from 'node:fs';
import path from 'node:path';
import { getAllMdFiles, rel, isMain, BRAIN_DIR, ROOT } from './utils.js';

const CITATION_RE = /\[\s*source\s*:\s*([^\]]*)\]/gi;
const UNCLOSED_CITATION_RE = /\[\s*source\s*:[^\]]*$/i;
const BACKTICK_RE = /`([^`]+)`/g;
const LINK_RE = /\]\(([^)\s]+)\)/g;
const REFERENCE_RE = /^((?:[\w.-]+\/)*[\w.-]+\.md)?(?:#([\w-]+))?$/;
// Templates in instructions: uc-XXX.md, filename.md, "...", icp.md#section-name
const PLACEHOLDER_RE = /x{3}|^filename|^file(#|$)|^\.\.\.$|#section(-name)?$/i;

/** Folders outside the Brain that point into it. */
const AROUND_BRAIN = ['evals/golden'];
const PLUGIN_SOURCES = ['agents', 'skills'];
/** Files that instructions name but that live in the user's repo. */
const USER_REPO_FILES = new Set(['CLAUDE.md']);

export function slugify(heading) {
  return heading
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function extractHeadings(content) {
  const headings = new Set();
  let fence = null;
  for (const line of content.split(/\r?\n/)) {
    const fenceMatch = line.match(/^\s*(```+|~~~+)/);
    if (fenceMatch) {
      if (!fence) fence = fenceMatch[1][0];
      else if (fenceMatch[1][0] === fence) fence = null;
      continue;
    }
    if (fence) continue;
    const match = line.match(/^#{1,6}\s+(.+?)(?:\s*\{#([^}]*)\})?\s*$/);
    if (!match) continue;
    headings.add(slugify(match[1]));
    if (match[2]) headings.add(slugify(match[2]));
  }
  // Agents cite YAML fields, such as a use case's `status`, as #frontmatter.
  if (/^---\r?\n/.test(content)) headings.add('frontmatter');
  return headings;
}

/** Every reference on a line, in order: { text, file, section, citation }. */
export function extractReferences(line) {
  const found = [];
  const inCitation = [];

  for (const m of line.matchAll(CITATION_RE)) {
    inCitation.push([m.index, m.index + m[0].length]);
    const raw = m[1].trim();
    if (PLACEHOLDER_RE.test(raw) || raw.endsWith('/')) continue;
    const [file, ...rest] = raw.split('#');
    found.push({
      index: m.index,
      text: m[0],
      file: file.trim() || null,
      section: rest.length ? rest.join('#').trim() : null,
      citation: true,
    });
  }

  const add = (m, raw) => {
    if (inCitation.some(([start, end]) => m.index >= start && m.index < end)) return;
    if (PLACEHOLDER_RE.test(raw)) return;
    const ref = raw.match(REFERENCE_RE);
    if (!ref || (!ref[1] && !ref[2])) return;
    found.push({ index: m.index, text: m[0], file: ref[1] ?? null, section: ref[2] ?? null, citation: false });
  };
  for (const m of line.matchAll(BACKTICK_RE)) add(m, m[1].trim());
  for (const m of line.matchAll(LINK_RE)) {
    if (!/^[a-z]+:/i.test(m[1])) add(m, m[1].replace(/^\.\//, ''));
  }

  return found.sort((a, b) => a.index - b.index);
}

export function run(brainDir = BRAIN_DIR, root = path.dirname(brainDir)) {
  const headingCache = new Map(); // key: path relative to the Brain
  const brainFiles = getAllMdFiles(brainDir);
  for (const file of brainFiles) {
    headingCache.set(rel(file, brainDir), extractHeadings(fs.readFileSync(file, 'utf8')));
  }

  const sources = [
    ...brainFiles,
    ...[...AROUND_BRAIN, ...(root === ROOT ? PLUGIN_SOURCES : [])]
      .map((dir) => path.join(root, dir))
      .filter((dir) => fs.existsSync(dir))
      .flatMap((dir) => getAllMdFiles(dir)),
  ];

  const errors = [];
  const stats = { total: 0, valid: 0, broken: 0 };

  /** Headings of the referenced file, or null when no such file exists. */
  function lookup(name, fromFile) {
    const inBrain = name.replace(/^company-brain\//, '');
    if (headingCache.has(inBrain)) return { name: inBrain, headings: headingCache.get(inBrain) };

    const relative = rel(path.resolve(path.dirname(fromFile), name), brainDir);
    if (headingCache.has(relative)) return { name: relative, headings: headingCache.get(relative) };

    // A bare filename is fine when only one Brain file has it.
    const matches = [...headingCache.keys()].filter((k) => k.endsWith(`/${inBrain}`));
    if (matches.length === 1) return { name: matches[0], headings: headingCache.get(matches[0]) };

    for (const base of [root, path.dirname(fromFile)]) {
      const outside = path.resolve(base, name);
      if (outside.startsWith(root + path.sep) && fs.existsSync(outside)) {
        return { name: rel(outside, root), headings: extractHeadings(fs.readFileSync(outside, 'utf8')) };
      }
    }
    return null;
  }

  for (const file of sources) {
    const insideBrain = file.startsWith(brainDir + path.sep);
    const ownName = insideBrain ? rel(file, brainDir) : rel(file, root);
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);

    lines.forEach((line, i) => {
      const fail = (text, error) => {
        stats.broken++;
        errors.push(`${rel(file, root)}:${i + 1} — ${text}\n    ${error}`);
      };

      let lastFile = null; // `#section` after `file.md#other` means the same file
      for (const ref of extractReferences(line)) {
        // Outside the Brain, a bare "#section" names a section of some Brain file.
        if (!ref.file && !lastFile && !insideBrain) {
          stats.total++;
          const slug = slugify(ref.section);
          if ([...headingCache.values()].some((h) => h.has(slug))) stats.valid++;
          else fail(ref.text, `Section not found in any Brain file: "${ref.section}"`);
          continue;
        }

        if (!insideBrain && USER_REPO_FILES.has(ref.file)) continue;

        stats.total++;
        const wanted = ref.file ?? lastFile ?? ownName;
        const target = lookup(wanted, file);
        if (ref.file) lastFile = ref.file;

        if (!target) {
          fail(ref.text, `File not found: "${wanted}"`);
        } else if (ref.section !== null && !target.headings.has(slugify(ref.section))) {
          fail(ref.text, `Section not found: "${ref.section}" in ${target.name}`);
        } else {
          stats.valid++;
        }
      }

      if (UNCLOSED_CITATION_RE.test(line)) {
        stats.total++;
        fail(line.match(UNCLOSED_CITATION_RE)[0].slice(0, 80), 'Citation is never closed with "]"');
      }
    });
  }

  return { passed: errors.length === 0, errors, stats };
}

// --- Standalone CLI ---
if (isMain(import.meta.url)) {
  const { passed, errors, stats } = run();
  if (!passed) {
    console.error(`\n❌ Reference check failed (${stats.broken} broken out of ${stats.total} total):\n`);
    for (const e of errors) console.error(`  • ${e}`);
    console.error('');
    process.exit(1);
  }
  console.log(`✅ Reference check passed — ${stats.total} references verified, all valid.`);
}
