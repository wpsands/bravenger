#!/usr/bin/env node
/**
 * Prepares the current repository for a Company Brain. Run by /bravenger:setup.
 *
 *   node init-brain.js            Prepare the repo. The interview writes the Brain.
 *   node init-brain.js --example  Also copy in the NovaCRM example, to try the agents.
 *
 * It adds, and never overwrites:
 * - evals/rubric.md and evals/golden/, for /bravenger:eval
 * - an "ask" rule for company-brain/ in .claude/settings.json
 * - a short Company Brain section in CLAUDE.md
 */

import fs from 'node:fs';
import path from 'node:path';
import { ROOT, isMain } from './utils.js';

const ASK_RULE = 'Edit(/company-brain/**)';
const CLAUDE_SECTION = `## Company Brain

Facts about this company live in \`company-brain/\`. The Bravenger plugin reads them.

- For marketing, sales, PMM, product, or CS content, use \`/bravenger:marketing\`, \`/bravenger:sales\`, \`/bravenger:pmm\`, \`/bravenger:product\`, or \`/bravenger:cs\`. Do not write it from memory.
- Every factual claim about the company cites \`[Source: filename#section]\`. If the Brain does not say it, flag the gap.
- Change \`company-brain/\` only through a \`/bravenger:update-*\` skill or \`/bravenger:propose-update\`. A person approves every change. Do not look for a way around the approval.
`;

/** Copies a file or folder, skipping anything that already exists. */
function copyMissing(from, to, done) {
  if (fs.statSync(from).isDirectory()) {
    for (const name of fs.readdirSync(from)) copyMissing(path.join(from, name), path.join(to, name), done);
  } else if (!fs.existsSync(to)) {
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(from, to);
    done.push(to);
  }
}

export function init(projectDir, { example = false } = {}) {
  const done = [];
  const at = (...parts) => path.join(projectDir, ...parts);

  if (example) {
    if (fs.existsSync(at('company-brain'))) {
      throw new Error('company-brain/ already exists here, so the example was not copied.');
    }
    copyMissing(path.join(ROOT, 'company-brain'), at('company-brain'), done);
    copyMissing(path.join(ROOT, 'evals', 'golden'), at('evals', 'golden'), done);
  }
  copyMissing(path.join(ROOT, 'evals', 'rubric.md'), at('evals', 'rubric.md'), done);

  const settingsPath = at('.claude', 'settings.json');
  const settings = fs.existsSync(settingsPath) ? JSON.parse(fs.readFileSync(settingsPath, 'utf8')) : {};
  const ask = settings.permissions?.ask ?? [];
  if (!ask.includes(ASK_RULE)) {
    settings.permissions = { ...settings.permissions, ask: [...ask, ASK_RULE] };
    fs.mkdirSync(path.dirname(settingsPath), { recursive: true });
    fs.writeFileSync(settingsPath, `${JSON.stringify(settings, null, 2)}\n`);
    done.push(settingsPath);
  }

  const claudePath = at('CLAUDE.md');
  const existing = fs.existsSync(claudePath) ? fs.readFileSync(claudePath, 'utf8') : '';
  if (!/^## Company Brain$/m.test(existing)) {
    fs.writeFileSync(claudePath, existing ? `${existing.trimEnd()}\n\n${CLAUDE_SECTION}` : CLAUDE_SECTION);
    done.push(claudePath);
  }

  return done.map((p) => path.relative(projectDir, p).replace(/\\/g, '/'));
}

if (isMain(import.meta.url)) {
  try {
    const files = init(process.cwd(), { example: process.argv.includes('--example') });
    console.log(files.length ? `Added or updated:\n${files.map((f) => `  ${f}`).join('\n')}` : 'Nothing to add. This repo is ready.');
  } catch (err) {
    console.error(`❌ ${err.message}`);
    process.exit(1);
  }
}
