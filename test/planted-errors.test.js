import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BRAIN_DIR } from '../scripts/utils.js';
import { lint } from '../scripts/lint-brain.js';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'planted');
const load = (name) => JSON.parse(fs.readFileSync(path.join(DIR, name), 'utf8'));

/** Lints a copy of the shipped Brain with one edit applied. */
function lintWith(edit) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'planted-'));
  try {
    const brain = path.join(tmp, 'company-brain');
    fs.cpSync(BRAIN_DIR, brain, { recursive: true });
    const file = path.join(brain, edit.file);
    const before = fs.readFileSync(file, 'utf8');
    assert.equal(before.split(edit.find).length, 2, `${edit.id}: "find" must occur exactly once in ${edit.file}`);
    fs.writeFileSync(file, before.replace(edit.find, () => edit.replace));
    return lint(brain, tmp).flatMap((r) => r.errors);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

for (const edit of load('planted-errors.json')) {
  test(`catches ${edit.id} (${edit.category}): ${edit.why}`, () => {
    const errors = lintWith(edit);
    assert.ok(errors.length > 0, `missed: ${edit.replace}`);
  });
}

for (const edit of load('clean-edits.json')) {
  test(`no false alarm on ${edit.id} (${edit.category}): ${edit.why}`, () => {
    assert.deepEqual(lintWith(edit), []);
  });
}
