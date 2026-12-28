import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from '../scripts/utils.js';
import { init } from '../scripts/init-brain.js';
import { LIMITS, editedFiles, editsFor, learn, loadTests, proposePrompt, scoreAnswer, totals, verdictOn } from '../scripts/improve.js';

const BRAIN = path.join(ROOT, 'company-brain');
const SALES = 'guidelines/sales-usage.md';
const OLD = '- Position by architecture, not features.';

const correction = (over = {}) => ({
  id: 'cleared-claims',
  said: 'We do have cleared lines about other CRMs.',
  discipline: 'sales',
  practice: { brief: 'Write a launch brief.', checks: ['Uses a cleared line'] },
  held_back: { brief: 'Write a SECRET battlecard.', checks: ['Uses a cleared line'] },
  ...over,
});
const edit = (added) => ({ why: 'Points to the cleared lines', edits: [{ file: SALES, old: OLD, new: `${OLD}\n${added}` }] });

/** A repo with the example Brain, and a stand in for Claude on the PATH. */
function project(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'improve-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  init(dir, { example: true });
  const bin = path.join(dir, 'bin');
  fs.mkdirSync(bin);
  // A draft is good when the Brain beside it says GOOD RULE. A SECRET draft is
  // spoiled by BAD RULE. No writer may find the tests in its folder.
  fs.writeFileSync(
    path.join(bin, 'claude'),
    `#!/usr/bin/env node
const fs = require('node:fs');
const prompt = fs.readFileSync(0, 'utf8');
const say = (result) => console.log(JSON.stringify({ result, total_cost_usd: 1, duration_ms: 1, modelUsage: {} }));
fs.appendFileSync(process.env.STUB_LOG, prompt.split('\\n')[0].slice(0, 40) + '\\n');
if (prompt.startsWith('You are checking')) {
  const piece = prompt.split('===== the piece =====')[1].split('===== end')[0];
  say(JSON.stringify({ checks: [{ n: 1, pass: piece.includes('PASSES'), evidence: 'seen' }] }));
} else {
  if (fs.existsSync('evals')) throw new Error('the tests are in reach');
  if (prompt.startsWith('You look after')) {
    if (prompt.includes('SECRET')) throw new Error('the held back question leaked');
    say(process.env.STUB_EDIT);
  } else {
    const rules = fs.readFileSync('company-brain/${SALES}', 'utf8');
    const good = prompt.includes('SECRET') ? !rules.includes('BAD RULE') : rules.includes('GOOD RULE');
    say('<deliverable>' + (good ? 'PASSES' : 'FAILS') + '</deliverable>');
  }
}
`,
    { mode: 0o755 }
  );
  const log = path.join(dir, 'calls.log');
  const run = (command, { suggestion, args = [] } = {}) => {
    const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'improve.js'), command, '--id', 'cleared-claims', '--runs', '1', ...args], {
      cwd: dir,
      encoding: 'utf8',
      env: { ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}`, STUB_LOG: log, STUB_EDIT: JSON.stringify(suggestion ?? {}) },
    });
    return r.stdout + r.stderr;
  };
  const calls = () => (fs.existsSync(log) ? fs.readFileSync(log, 'utf8').trim().split('\n').length : 0);
  const sales = path.join(dir, 'company-brain', SALES);
  return { dir, run, calls, sales };
}

test('a correction becomes two permanent tests, and is never replaced', (t) => {
  const { dir } = project(t);
  assert.deepEqual(learn(dir, correction()), ['evals/corrections/cleared-claims.json', 'evals/held-back/cleared-claims.json']);
  assert.deepEqual(loadTests(dir).map((x) => x.side), ['practice', 'held_back']);
  assert.ok(!fs.readFileSync(path.join(dir, 'evals/corrections/cleared-claims.json'), 'utf8').includes('SECRET'));
  assert.throws(() => learn(dir, correction()), /already a test/);
});

test('a correction that cannot be a test is turned away', (t) => {
  const { dir } = project(t);
  const bad = [
    [{ id: '../x' }, /"id"/],
    [{ said: ' ' }, /own words/],
    [{ discipline: 'legal' }, /discipline/],
    [{ practice: { brief: 'x', checks: [] } }, /1 to 5/],
    [{ held_back: undefined }, /held_back/],
    [{ held_back: { brief: 'Write a launch brief.', checks: ['x'] } }, /something else/],
  ];
  for (const [over, message] of bad) assert.throws(() => learn(dir, correction(over)), message);
  assert.equal(loadTests(dir).length, 0);
});

test('an edit is small, lands in one place, and stays inside the Brain', () => {
  const ok = editedFiles(BRAIN, edit('- GOOD RULE').edits);
  assert.ok(ok[SALES].includes(`${OLD}\n- GOOD RULE`));
  const no = (edits, message) => assert.throws(() => editedFiles(BRAIN, edits), message);
  no([], /no edit/);
  no([{ file: '../README.md', old: 'a', new: 'b' }], /not a Brain file/);
  no([{ file: 'missing.md', old: 'a', new: 'b' }], /not a Brain file/);
  no([{ file: 'drift-log.md', old: '# Drift Log', new: '# Log' }], /record/);
  no([{ file: SALES, old: 'not in the file', new: 'b' }], /0 times/);
  no([{ file: SALES, old: 'the', new: 'b' }], /must appear once/);
  no([{ file: SALES, old: OLD, new: '' }], /different new text/);
  no(edit(Array(LIMITS.lines + 1).fill(0).map((_, i) => `- ${i}`).join('\n')).edits, /limit is 15/);
  no(edit('x'.repeat(LIMITS.characters + 1)).edits, /characters/);
});

test('an edit is kept only when its test rises and nothing else drops', () => {
  const t = (target, practice, held_back) => ({ target, practice, held_back });
  const keep = (before, after, lintOk) => verdictOn(before, after, lintOk).keep;
  assert.equal(keep(t(0.5, 0.5, 0.5), t(1, 0.75, 0.5)), true);
  assert.equal(keep(t(0.5, 0.5, 0.5), t(0.5, 0.75, 1)), false, 'its own test must rise');
  assert.equal(keep(t(0.5, 0.8, 0.5), t(1, 0.7, 0.5)), false, 'the group must not drop');
  assert.equal(keep(t(0.5, 0.5, 0.5), t(1, 1, 0.4)), false, 'the held back questions must not drop');
  assert.equal(keep(t(0.5, 0.5, 0.5), t(1, 1, 1), false), false, 'the linter must pass');
});

test('scores come from the checks, and banned language counts', () => {
  const q = { id: 'x', checks: ['a', 'b'] };
  const verdict = { checks: [{ n: 1, pass: true }, { n: 2, pass: false }] };
  assert.equal(scoreAnswer(q, 'We score every deal.', verdict, BRAIN).score, 2 / 3);
  assert.equal(scoreAnswer(q, 'We leverage every deal.', verdict, BRAIN).score, 1 / 3);
  assert.throws(() => scoreAnswer(q, 'x', { checks: [] }, BRAIN), /skips check 1/);
  const rows = [{ id: 'x', side: 'practice', score: 1 }, { id: 'y', side: 'practice', score: 0 }, { id: 'x', side: 'held_back', score: 0.5 }];
  assert.deepEqual(totals(rows, 'x'), { target: 1, practice: 0.5, held_back: 0.5 });
});

test('the agent that suggests an edit hears what was tried, and why it failed', () => {
  const prompt = proposePrompt({ said: 's', brief: 'b', checks: ['c'] }, [{ check: 'c', note: 'n' }], [{ why: 'Added a line', outcome: 'a person said: too vague' }]);
  assert.match(prompt, /Added a line \(a person said: too vague\)/);
});

test('the whole loop: learn, check, propose, prove, accept, undo', (t) => {
  const { dir, run, calls, sales } = project(t);
  const original = fs.readFileSync(sales, 'utf8');
  learn(dir, correction());

  assert.match(run('propose'), /Run "check" first/);
  assert.match(run('check', { args: ['--plan'] }), /^4 calls/);
  assert.match(run('check'), /cleared-claims: 50%\nAll corrections: 50%\nHeld back: 100%/);
  assert.equal(calls(), 4);

  assert.match(run('propose', { suggestion: edit('- GOOD RULE') }), /edit 1: proposed/);
  assert.match(run('record', { args: ['--decision', 'accepted'] }), /Only an edit that passed "prove"/);
  assert.match(run('prove', { args: ['--plan'] }), /^4 calls/, 'the score to beat is not run twice');
  assert.match(run('prove'), /edit 1: kept[\s\S]*Corrected request: 50% to 100%[\s\S]*Held back: +100% to 100%/);
  assert.equal(fs.readFileSync(sales, 'utf8'), original, 'the Brain is untouched until a person accepts');

  assert.match(run('record', { args: ['--decision', 'accepted'] }), /does not hold this edit/);
  fs.writeFileSync(sales, original.replace(OLD, `${OLD}\n- GOOD RULE`));
  assert.match(run('record', { args: ['--decision', 'accepted'] }), /: accepted/);
  const before = calls();
  assert.match(run('check'), /cleared-claims: 100%/);
  assert.equal(calls(), before, 'the accepted Brain is already scored');
  assert.match(run('propose'), /already passes/);

  assert.match(run('record', { args: ['--decision', 'undone'] }), /still holds this edit/);
  fs.writeFileSync(sales, original);
  assert.match(run('record', { args: ['--decision', 'undone'] }), /: undone/);
  assert.match(run('status'), /edit 1 undone/);
});

test('an edit that only passes the test it can see is dropped', (t) => {
  const { dir, run } = project(t);
  learn(dir, correction());
  run('check');
  run('propose', { suggestion: edit('- GOOD RULE and BAD RULE') });
  assert.match(run('prove'), /edit 1: dropped[\s\S]*50% to 100%[\s\S]*the held back questions scored lower/);
  assert.match(run('record', { args: ['--decision', 'accepted'] }), /is "dropped"/);
});

test('an edit that breaks the linter is dropped without a call', (t) => {
  const { dir, run, calls } = project(t);
  learn(dir, correction());
  run('check');
  run('propose', { suggestion: edit('- GOOD RULE, see `icp.md#not-a-section`') });
  const before = calls();
  assert.match(run('prove'), /dropped[\s\S]*the linter found a problem/);
  assert.equal(calls(), before);
});

test('after three edits that fail, it asks for a person', (t) => {
  const { dir, run } = project(t);
  learn(dir, correction());
  run('check');
  for (let i = 1; i <= LIMITS.attempts; i++) {
    run('propose', { suggestion: edit(`- No help ${i}`) });
    assert.match(run('prove'), /did not score higher/);
  }
  assert.match(run('propose', { suggestion: edit('- GOOD RULE') }), /A person should look/);
  assert.equal(editsFor(dir, 'cleared-claims').length, LIMITS.attempts);
});

test('a rejected edit is recorded with the reason, and the next one hears it', (t) => {
  const { dir, run } = project(t);
  learn(dir, correction());
  run('check');
  run('propose', { suggestion: edit('- GOOD RULE') });
  run('prove');
  assert.match(run('propose', { suggestion: edit('- GOOD RULE') }), /still "kept"/);
  run('record', { args: ['--decision', 'rejected', '--reason', 'Too vague for a new rep'] });
  run('propose', { suggestion: edit('- A clearer GOOD RULE') });
  assert.match(fs.readFileSync(path.join(dir, '.bravenger/propose/cleared-claims-2/prompt.md'), 'utf8'), /Too vague for a new rep/);
});
