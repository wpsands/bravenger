#!/usr/bin/env node
/**
 * Main Brain lint runner. Imports validators as modules and reports results.
 * Usage: node scripts/lint-brain.js
 * Lints the nearest company-brain/ at or above the current folder.
 * Exit code: 0 if all pass, 1 if any fail.
 */

import fs from 'node:fs';
import path from 'node:path';
import { run as runFrontmatter } from './validate-frontmatter.js';
import { run as runCitations } from './check-citations.js';
import { run as runLanguage } from './scan-forbidden-language.js';
import { run as runConsistency } from './check-consistency.js';
import { isMain, BRAIN_DIR } from './utils.js';

const CHECKS = [
  ['Frontmatter Validation', runFrontmatter],
  ['Reference Check', runCitations],
  ['Language Scan', runLanguage],
  ['Consistency Check', runConsistency],
];

/** Runs every check. A check that throws counts as failed. */
export function lint(brainDir = BRAIN_DIR, root = path.dirname(brainDir)) {
  return CHECKS.map(([name, fn]) => {
    try {
      return { name, warnings: [], ...fn(brainDir, root) };
    } catch (err) {
      return { name, passed: false, errors: [err.message], warnings: [] };
    }
  });
}

if (isMain(import.meta.url)) {
  if (!fs.existsSync(BRAIN_DIR)) {
    console.error('❌ No company-brain/ folder here or above. Run /bravenger:setup to create one.');
    process.exit(1);
  }
  console.log('🔍 Running Brain lint checks...\n');
  const results = lint();

  for (const r of results) {
    for (const w of r.warnings) console.warn(`⚠️  ${w}`);
    if (r.passed) {
      console.log(`✅ ${r.name}`);
    } else {
      console.error(`❌ ${r.name} (${r.errors.length} errors)`);
      for (const e of r.errors) console.error(`  • ${e}`);
    }
    console.log('');
  }

  if (results.some((r) => !r.passed)) {
    console.error('❌ Brain lint failed. Fix the errors above before committing.');
    process.exit(1);
  }
  console.log('✅ All Brain lint checks passed.');
}
