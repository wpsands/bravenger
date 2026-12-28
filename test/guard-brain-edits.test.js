import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { decide } from '../scripts/hooks/guard-brain-edits.js';
import { ROOT } from '../scripts/utils.js';

const HOOK = path.join(ROOT, 'scripts', 'hooks', 'guard-brain-edits.js');
const edit = (file_path, permission_mode = 'default', cwd = ROOT) =>
  decide({ tool_name: 'Edit', tool_input: { file_path }, permission_mode, cwd }, ROOT)?.decision ?? null;
const bash = (command, permission_mode = 'default', cwd = ROOT) =>
  decide({ tool_name: 'Bash', tool_input: { command }, permission_mode, cwd }, ROOT)?.decision ?? null;

test('a direct edit to icp.md stops and asks, in every mode that can ask', () => {
  for (const mode of ['default', 'acceptEdits', 'plan', 'auto']) {
    assert.equal(edit(path.join(ROOT, 'company-brain', 'icp.md'), mode), 'ask', mode);
  }
});

test('an edit is refused when the session never asks a person', () => {
  for (const mode of ['bypassPermissions', 'dontAsk']) {
    assert.equal(edit(path.join(ROOT, 'company-brain', 'icp.md'), mode), 'deny', mode);
    assert.equal(bash('sed -i s/a/b/ company-brain/icp.md', mode), 'deny', mode);
  }
});

test('relative, dotted, and new paths inside the Brain still count', () => {
  assert.equal(edit('company-brain/icp.md'), 'ask');
  assert.equal(edit('docs/../company-brain/icp.md'), 'ask');
  assert.equal(edit('icp.md', 'default', path.join(ROOT, 'company-brain')), 'ask');
  assert.equal(edit('company-brain/personas/new/persona-new.md'), 'ask');
});

test('a symlink into the Brain does not get around the guard', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-'));
  const link = path.join(tmp, 'notes');
  fs.symlinkSync(path.join(ROOT, 'company-brain'), link);
  assert.equal(edit(path.join(link, 'icp.md')), 'ask');
  fs.rmSync(tmp, { recursive: true, force: true });
});

test('files outside the Brain are left alone', () => {
  assert.equal(edit('README.md'), null);
  assert.equal(edit('company-brain-notes/icp.md'), null);
});

test('shell commands that can write to the Brain ask', () => {
  for (const command of [
    'echo x > company-brain/icp.md',
    'echo x >> "company-brain/icp.md"',
    "sed -i 's/a/b/' company-brain/icp.md",
    'cat new.md | tee company-brain/icp.md',
    'cp new.md company-brain/icp.md',
    'rm -rf company-brain/personas',
    'git checkout HEAD~3 -- company-brain',
    `python3 -c "open('company-brain/icp.md','w').write('x')"`,
    'cd company-brain && echo x > icp.md',
  ]) {
    assert.equal(bash(command), 'ask', command);
  }
});

test('a saved correction is guarded like the Brain', () => {
  assert.equal(edit('evals/corrections/gong.json'), 'ask');
  assert.equal(edit('evals/held-back/gong.json', 'bypassPermissions'), 'deny');
  assert.equal(bash('rm evals/corrections/gong.json'), 'ask');
  assert.equal(bash('echo "{}" > evals/held-back/gong.json'), 'ask');
  assert.equal(bash('cat evals/corrections/gong.json'), null);
  assert.equal(edit('evals/golden/marketing.md'), null);
});

test('shell commands that only read, or name another folder, do not ask', () => {
  for (const command of [
    'cat company-brain/icp.md',
    'grep -rn "P1" company-brain | head -5',
    'npm run lint',
    'git diff company-brain',
    'cd ~/company-brain-private && npm install',
    'cat company-brain/icp.md > /dev/null',
  ]) {
    assert.equal(bash(command), null, command);
  }
});

test('the hook prints the decision Claude Code expects, and asks when input is unreadable', () => {
  const runHook = (input) =>
    spawnSync('node', [HOOK], { input, env: { ...process.env, CLAUDE_PROJECT_DIR: ROOT }, encoding: 'utf8' });

  const asked = runHook(
    JSON.stringify({ tool_name: 'Write', tool_input: { file_path: 'company-brain/icp.md' }, permission_mode: 'default', cwd: ROOT })
  );
  assert.equal(asked.status, 0);
  assert.equal(JSON.parse(asked.stdout).hookSpecificOutput.permissionDecision, 'ask');

  const silent = runHook(JSON.stringify({ tool_name: 'Write', tool_input: { file_path: 'README.md' }, cwd: ROOT }));
  assert.equal(silent.stdout, '');

  assert.equal(JSON.parse(runHook('not json').stdout).hookSpecificOutput.permissionDecision, 'ask');
});
