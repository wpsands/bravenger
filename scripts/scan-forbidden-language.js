#!/usr/bin/env node
/**
 * Scans every Brain file for language the Brain itself forbids. The banned
 * terms come from three places:
 * - "Words We Avoid" in brand-vision.md
 * - "Forbidden language" lists in messaging-framework.md
 * - "Never say" rules in core-positioning.md
 *
 * A term is exempt only where the Brain is plainly talking about it:
 * - inside a list of banned language, or right after "never", "not", or "avoid"
 * - in quotes, in a sentence that opens the line with "Don't", "Never", or "Avoid"
 * - on a line with a visible, reasoned exception:
 *     <!-- lint-allow: ai-powered -- names the competing paradigm -->
 *   Each entry covers one use. Write "ai-powered x2" to cover two.
 * Quotes, tables, or the word "competitor" on a line do not exempt it.
 */

import fs from 'node:fs';
import path from 'node:path';
import { getAllMdFiles, rel, isMain, BRAIN_DIR } from './utils.js';

const QUOTED_RE = /["“]([^"“”]+)["”]/g;

/** Extracts banned words from the "Words We Avoid" table in brand-vision.md. */
export function extractForbiddenWords(brandVisionContent) {
  const words = [];

  const section = brandVisionContent.match(/## Words We Avoid\r?\n([\s\S]*?)(?=\r?\n## |\r?\n---|$)/);
  if (!section) {
    throw new Error("Could not find 'Words We Avoid' section in brand-vision.md");
  }

  // Extract the first column from each table row
  const tableLines = section[1].split('\n').filter((l) => l.startsWith('|'));
  for (const line of tableLines) {
    const cols = line.split('|').map((c) => c.trim());
    // cols[0] is empty (before first |), cols[1] is the first column
    const firstCol = (cols[1] ?? '').toLowerCase().replace(/\*+/g, '');

    // Skip header and separator rows
    if (!firstCol || firstCol === 'word/phrase' || firstCol.startsWith('---')) continue;

    // Handle "X / Y" format (e.g., "Revolutionary / game-changing")
    for (const w of firstCol.split('/')) {
      const cleaned = w.trim();
      if (cleaned.length > 2) words.push(cleaned);
    }
  }

  return [...new Set(words)];
}

/** Extracts the quoted phrase that opens each bullet under "**Forbidden language:**". */
export function extractFrameworkPhrases(content) {
  const phrases = [];
  let inList = false;
  for (const line of content.split(/\r?\n/)) {
    if (/^\*\*Forbidden language:?\*\*/i.test(line)) {
      inList = true;
      continue;
    }
    // The list ends at the first line that is neither blank nor a bullet.
    if (line.trim() !== '' && !/^\s*[-*] /.test(line)) inList = false;
    if (!inList) continue;
    const m = line.match(/^\s*[-*] ["“]([^"“”]+)["”]/);
    if (m) phrases.push(m[1].toLowerCase());
  }
  return [...new Set(phrases)];
}

/** Extracts quoted phrases from "**Never say:**" rules, up to the explanation. */
export function extractNeverSay(content) {
  const phrases = [];
  for (const line of content.split(/\r?\n/)) {
    const m = line.match(/^\s*[-*]?\s*\*\*Never say:?\*\*:?\s*([^(]*)/i);
    if (m) for (const q of m[1].matchAll(QUOTED_RE)) phrases.push(q[1].toLowerCase());
  }
  return [...new Set(phrases)];
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Matches a term across case, hyphens or spaces, multipliers, and word endings. */
export function compileTerm(term) {
  let source = escapeRegExp(term.trim())
    .replace(/(?:\\-|-|\s)+/g, '[-\\s]+')
    .replace(/^\d+x/, '\\d+x');
  const lastWord = term.trim().split(/[-\s]+/).pop();
  if (lastWord.length >= 5 && /[a-z]$/.test(lastWord)) {
    source = source.endsWith('e')
      ? `${source.slice(0, -1)}(?:e|es|ed|ing)`
      : `${source}(?:s|es|ed|ing)?`;
  }
  return new RegExp(`(?<![\\w-])${source}(?![\\w])`, 'gi');
}

/** Files that record banned language by design. */
const SKIP_FILES = new Set(['drift-log.md']);

const ALLOW_RE = /<!--\s*lint-allow:\s*(.*?)\s*-->/gi;
const BAN_LABEL_RE = /\b(forbidden|avoid|never say|never use|don['’]?t say|do not say|leave out|banned)\b/i;
/** "Solutions engineer" is a job, not a claim. */
const JOB_TITLE_RE = /^\s+(?:engineer|architect|consultant)s?\b/i;
const NEGATED_LINE_RE = /^(?:don['’]?ts?|do not|never|avoid)\b[^.!?]*$/i;
const NEGATED_QUOTE_RE = /\b(?:never|not|avoid|instead of|rather than)\s+["“]$/i;

/** Parses "lint-allow: term, other term x2 -- reason" into one entry per term. */
function parseAllowances(line) {
  const allowances = [];
  for (const m of line.matchAll(ALLOW_RE)) {
    const [terms, ...reason] = m[1].split(/\s+--\s+/);
    for (const raw of terms.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean)) {
      const [, term, count] = raw.match(/^(.*?)(?:\s+x(\d+))?$/);
      allowances.push({ term, left: Number(count ?? 1), reason: reason.join(' -- ').trim() });
    }
  }
  return allowances;
}

/** True for a quoted term in a sentence such as: Don't say "seamless migration." */
function isQuotedInNegatedSentence(line, start, end) {
  const quote = [...line.matchAll(/["“][^"“”]*["”]/g)].find(
    (q) => start > q.index && end < q.index + q[0].length
  );
  if (!quote) return false;
  const lead = line
    .slice(0, quote.index)
    .replace(/["“][^"“”]*["”]/g, '')
    .trim()
    .replace(/^(?:[-*>]|\d+\.)\s+/, '')
    .replace(/forbidden language\./i, 'forbidden language');
  return NEGATED_LINE_RE.test(lead);
}

export function collectTerms(brainDir) {
  const read = (name) => {
    const full = path.join(brainDir, name);
    return fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : '';
  };
  return [
    ...new Set([
      ...extractForbiddenWords(read('brand-vision.md')),
      ...extractFrameworkPhrases(read('messaging-positioning/messaging-framework.md')),
      ...extractNeverSay(read('messaging-positioning/core-positioning.md')),
    ]),
  ];
}

/** Returns [{ line, word, context, message }] for one file's content. */
export function scanContent(content, patterns, { isBrandVision = false } = {}) {
  const violations = [];
  let inBanList = false;
  let inWordsWeAvoid = false;

  content.split(/\r?\n/).forEach((original, i) => {
    const allowances = parseAllowances(original);
    // Blank out allow comments and emphasis so neither hides or fakes a match.
    const line = original.replace(ALLOW_RE, '').replace(/[*_](?=\S)|(?<=\S)[*_]/g, '');
    const bare = line.trim().replace(/^(?:[-*>]|\d+\.)\s+/, '');
    const isHeading = /^#{1,6}\s/.test(original);
    const isBullet = /^\s*[-*]\s/.test(original);
    const isLabel = /^\*\*[^*]+\*\*:?\s*$/.test(original.trim());

    if (isHeading) inWordsWeAvoid = isBrandVision && /words we avoid/i.test(original);
    if (isHeading || isLabel) inBanList = BAN_LABEL_RE.test(original);
    else if (inBanList && !isBullet && line.trim() !== '') inBanList = false;

    if (inWordsWeAvoid) return;
    if (inBanList && isBullet && /^["“]/.test(bare)) return;

    const report = (word, message = null) =>
      violations.push({ line: i + 1, word, context: original.trim().substring(0, 120), message });

    const seen = []; // spans already judged, so "AI-powered CRM" counts once
    for (const { word, re } of patterns) {
      for (const m of line.matchAll(re)) {
        const end = m.index + m[0].length;
        if (seen.some(([s, e]) => m.index < e && end > s)) continue;
        seen.push([m.index, end]);

        if (NEGATED_QUOTE_RE.test(line.slice(0, m.index))) continue;
        if (isQuotedInNegatedSentence(line, m.index, end)) continue;
        if (JOB_TITLE_RE.test(line.slice(end))) continue;

        const allowed = allowances.find((a) => a.left > 0 && word.includes(a.term));
        if (!allowed) report(word);
        else if (!allowed.reason) report(word, `lint-allow for "${allowed.term}" needs a reason after "--"`);
        if (allowed) allowed.left--;
      }
    }
    for (const a of allowances) {
      if (a.left > 0) report(a.term, `lint-allow for "${a.term}" covers more than this line uses. Remove the extra.`);
    }
  });

  return violations;
}

export function run(brainDir = BRAIN_DIR, root = path.dirname(brainDir)) {
  const terms = collectTerms(brainDir);
  if (terms.length === 0) {
    return { passed: false, errors: ['No forbidden words found. Check brand-vision.md format.'] };
  }
  // Longest first, so a phrase is reported once and not again as its parts.
  const patterns = terms
    .sort((a, b) => b.length - a.length)
    .map((word) => ({ word, re: compileTerm(word) }));

  const errors = [];
  for (const file of getAllMdFiles(brainDir)) {
    const relPath = rel(file, brainDir);
    if (SKIP_FILES.has(relPath)) continue;
    const found = scanContent(fs.readFileSync(file, 'utf8'), patterns, {
      isBrandVision: relPath === 'brand-vision.md',
    });
    for (const v of found) {
      errors.push(`${rel(file, root)}:${v.line} — "${v.word}"\n    ${v.message ?? v.context}`);
    }
  }

  return { passed: errors.length === 0, errors, forbiddenWordCount: terms.length };
}

// --- Standalone CLI ---
if (isMain(import.meta.url)) {
  const { passed, errors, forbiddenWordCount } = run();
  if (!passed) {
    console.error(`\n❌ Forbidden language scan found ${errors.length} violation(s):\n`);
    for (const e of errors) console.error(`  • ${e}`);
    console.error('');
    process.exit(1);
  }
  console.log(`✅ Forbidden language scan passed — no violations found (checked ${forbiddenWordCount} forbidden terms).`);
}
