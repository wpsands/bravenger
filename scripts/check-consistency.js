#!/usr/bin/env node
/**
 * Checks that the Brain agrees with itself where a script can be certain:
 * - every P-001, UC-001, and VP1 mentioned anywhere is defined
 * - the persona and use case registries match the files they list
 * It also warns, without failing, when the current quarter has ended.
 *
 * Wrong facts in prose need judgment. Use /bravenger:brain-audit for those.
 */

import fs from 'node:fs';
import path from 'node:path';
import { extractFrontmatter } from './validate-frontmatter.js';
import { getAllMdFiles, rel, isMain, BRAIN_DIR } from './utils.js';

const ID_RE = /(?<![\w-])(P-\d+|UC-\d+|VP\d+)(?!\w)/g;

/** Rows of every table in `content` as arrays of plain-text cells. */
function tableRows(content) {
  return content
    .split(/\r?\n/)
    .map((text, i) => ({ text, line: i + 1 }))
    .filter(({ text }) => /^\s*\|.*\|\s*$/.test(text))
    .map(({ text, line }) => ({
      line,
      cells: text.trim().slice(1, -1).split('|').map((c) => c.replace(/[*`]/g, '').trim()),
    }));
}

function defined(brainDir) {
  const ids = new Map(); // id -> { file, fm }
  for (const [dir, key] of [['personas', 'persona_id'], ['use-cases', 'use_case_id']]) {
    const full = path.join(brainDir, dir);
    if (!fs.existsSync(full)) continue;
    for (const file of getAllMdFiles(full)) {
      const fm = extractFrontmatter(fs.readFileSync(file, 'utf8'));
      if (fm?.[key]) ids.set(fm[key], { file, fm });
    }
  }
  const framework = path.join(brainDir, 'messaging-positioning', 'messaging-framework.md');
  if (fs.existsSync(framework)) {
    for (const m of fs.readFileSync(framework, 'utf8').matchAll(/^#{2,4}\s+(VP\d+):/gm)) {
      ids.set(m[1], { file: framework, fm: null });
    }
  }
  return ids;
}

/** Compares one registry table with the frontmatter of the files it lists. */
function checkRegistry({ brainDir, root, dir, prefix, columns, countField, ids }) {
  const indexPath = path.join(brainDir, dir, 'index.md');
  const files = [...ids].filter(([id]) => id.startsWith(prefix));
  if (!fs.existsSync(indexPath)) return [];

  const errors = [];
  const name = rel(indexPath, root);
  const content = fs.readFileSync(indexPath, 'utf8');
  const listed = new Set();
  const rows = tableRows(content);
  const header = rows.find((r) => r.cells[0] === 'ID' && r.cells.includes(columns[0][0]));

  for (const row of rows) {
    const entry = ids.get(row.cells[0]);
    if (!header || !entry || !row.cells[0].startsWith(prefix)) continue;
    listed.add(row.cells[0]);
    for (const [column, value] of columns) {
      const cell = row.cells[header.cells.indexOf(column)];
      const expected = value(entry);
      if (cell !== undefined && expected !== undefined && cell !== expected) {
        errors.push(`${name}:${row.line} — ${row.cells[0]} ${column} is "${cell}" but ${rel(entry.file, root)} says "${expected}"`);
      }
    }
  }

  for (const [id, { file }] of files) {
    if (!listed.has(id)) errors.push(`${name} — ${id} (${rel(file, root)}) is missing from the registry table`);
  }
  const count = extractFrontmatter(content)?.[countField];
  if (count !== undefined && count !== files.length) {
    errors.push(`${name} — ${countField} is ${count} but there are ${files.length} files`);
  }
  return errors;
}

/** Warns when "Current Quarter Priorities — Q4 2026" names a quarter that is over. */
export function quarterWarnings(content, today = new Date()) {
  const m = content.match(/^#{2,3}\s+Current Quarter.*?\bQ([1-4])\s+(\d{4})/im);
  if (!m) return [];
  const end = Date.UTC(Number(m[2]), Number(m[1]) * 3, 1);
  return today.getTime() >= end
    ? [`goals.md — current priorities are for Q${m[1]} ${m[2]}, which has ended. Run /bravenger:update-goals.`]
    : [];
}

export function run(brainDir = BRAIN_DIR, root = path.dirname(brainDir), today = new Date()) {
  const ids = defined(brainDir);
  const errors = [];

  for (const file of getAllMdFiles(brainDir)) {
    fs.readFileSync(file, 'utf8').split(/\r?\n/).forEach((line, i) => {
      for (const id of new Set([...line.matchAll(ID_RE)].map((m) => m[1]))) {
        if (!ids.has(id)) errors.push(`${rel(file, root)}:${i + 1} — ${id} is not defined anywhere in the Brain`);
      }
    });
  }

  errors.push(
    ...checkRegistry({
      brainDir, root, ids, dir: 'use-cases', prefix: 'UC-', countField: 'use_case_count',
      columns: [['Title', (e) => e.fm.title], ['Status', (e) => e.fm.status]],
    }),
    ...checkRegistry({
      brainDir, root, ids, dir: 'personas', prefix: 'P-', countField: 'persona_count',
      columns: [['DMU Function', (e) => e.fm.dmu_function], ['File', (e) => path.basename(e.file)]],
    })
  );

  const goals = path.join(brainDir, 'goals.md');
  const warnings = fs.existsSync(goals) ? quarterWarnings(fs.readFileSync(goals, 'utf8'), today) : [];
  return { passed: errors.length === 0, errors, warnings };
}

// --- Standalone CLI ---
if (isMain(import.meta.url)) {
  const { passed, errors, warnings } = run();
  for (const w of warnings) console.warn(`⚠️  ${w}`);
  if (!passed) {
    console.error(`\n❌ Consistency check failed (${errors.length} errors):\n`);
    for (const e of errors) console.error(`  • ${e}`);
    process.exit(1);
  }
  console.log('✅ Consistency check passed.');
}
