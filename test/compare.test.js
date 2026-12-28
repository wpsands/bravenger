import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from '../scripts/utils.js';
import {
  ARMS,
  bannedLanguage,
  codeChecks,
  deliverable,
  draftPrompt,
  judgePrompt,
  loadBriefs,
  parseVerdict,
  scoreDraft,
  summarize,
} from '../scripts/compare.js';

const brief = { id: 'x', brief: 'Write a note.', words: [3, 10], checks: ['Says A', 'Says B'], avoid: ['the best'] };
const verdict = (over = {}) => ({
  checks: [
    { n: 1, pass: true, evidence: 'a' },
    { n: 2, pass: true, evidence: 'b' },
  ],
  claims: [],
  ...over,
});
const answer = (text) => `Notes first.\n<deliverable>\n${text}\n</deliverable>\nMy sources.`;

test('ten briefs, each with an id, a length, and five checks', () => {
  const briefs = loadBriefs();
  assert.equal(briefs.length, 10);
  assert.equal(new Set(briefs.map((b) => b.id)).size, 10);
  for (const b of briefs) {
    assert.equal(b.checks.length, 5, b.id);
    assert.ok(b.words[0] < b.words[1], b.id);
    assert.ok(fs.existsSync(path.join(ROOT, 'prompts', `${b.discipline}.md`)), b.id);
  }
});

test('every way gets the same request, and only its own extras', () => {
  const extras = { agentPrompt: 'AGENT RULES', brain: 'BRAIN TEXT' };
  const prompts = Object.fromEntries(ARMS.map((a) => [a, draftPrompt(a, brief, extras)]));
  for (const a of ARMS) assert.ok(prompts[a].endsWith(prompts.none), a);
  assert.ok(!/AGENT RULES|BRAIN TEXT/.test(prompts.none));
  assert.ok(prompts.pasted.includes('BRAIN TEXT') && !prompts.pasted.includes('AGENT RULES'));
  assert.ok(prompts.bravenger.includes('AGENT RULES') && !prompts.bravenger.includes('BRAIN TEXT'));
});

test('the judge sees the piece without citations, notes, or how it was made', () => {
  const text = deliverable(answer('We score deals. [Source: icp.md#pains] <!-- note -->'));
  assert.equal(text, 'We score deals.');
  const prompt = judgePrompt(brief, text);
  assert.ok(!/\[Source:|Bravenger|pasted/i.test(prompt));
});

test('code checks length and banned language', () => {
  const pass = (text) => codeChecks(brief, text).map((c) => c.pass);
  assert.deepEqual(pass('We score every open deal daily.'), [true, true]);
  assert.deepEqual(pass('Too short'), [false, true]);
  assert.deepEqual(pass('We leverage every open deal daily.'), [true, false]);
  assert.deepEqual(pass('We are the best of them all.'), [true, false]);
});

test('a draft may quote an approved line, list what to leave out, and name a job', () => {
  const sales = fs.readFileSync(path.join(ROOT, 'company-brain', 'guidelines', 'sales-usage.md'), 'utf8');
  const approved = sales.match(/\*\*vs\. Salesforce:\*\* "([^"]+)"/)[1];
  assert.match(approved, /CRM with AI/);
  const brain = path.join(ROOT, 'company-brain');
  assert.deepEqual(bannedLanguage(`Say "${approved}"`, brain), []);
  assert.deepEqual(bannedLanguage('### What to leave out\n\n- "Easy" and "best-in-class."', brain), []);
  assert.deepEqual(bannedLanguage('Ask a solutions engineer.', brain), []);
  assert.deepEqual(bannedLanguage('It is a CRM with AI, and a solution.', brain), ['crm with ai', 'solution']);
});

test('a score is the share of checks passed', () => {
  const good = scoreDraft(brief, answer('We score every open deal.'), verdict());
  assert.equal(good.score, 1);
  assert.equal(good.checks.length, 6);
  const bad = scoreDraft(
    brief,
    answer('We score every open deal.'),
    verdict({ claims: [{ claim: 'c', status: 'contradicted' }, { claim: 'd', status: 'missing' }, { claim: 'e', status: 'supported' }] })
  );
  assert.equal(bad.score, 4 / 6);
  assert.deepEqual([bad.claims, bad.wrong, bad.invented], [3, 1, 1]);
});

test('a verdict that skips a check is an error, not a pass or a fail', () => {
  assert.throws(() => scoreDraft(brief, answer('We score deals.'), verdict({ checks: [{ n: 1, pass: true }] })), /skips check 2/);
  assert.throws(() => parseVerdict('{"checks": []}'), /lacks/);
  assert.equal(parseVerdict('Here it is:\n```json\n{"checks": [], "claims": []}\n```').claims.length, 0);
});

test('a tie counts as neither a win nor a loss', () => {
  const row = (b, arm, score) => ({ brief: b, arm, score });
  const s = summarize([
    row('a', 'none', 0.5), row('a', 'pasted', 1), row('a', 'bravenger', 1),
    row('b', 'none', 0.5), row('b', 'pasted', 1), row('b', 'bravenger', 0.5),
  ]);
  assert.deepEqual(s.vsNone, { wins: 1, losses: 0 });
  assert.deepEqual(s.vsPasted, { wins: 0, losses: 1 });
  assert.deepEqual(s.overall, { none: 0.5, pasted: 1, bravenger: 0.75 });
});

test('published scores add up from the published rows', () => {
  const dir = path.join(ROOT, 'evals', 'compare', 'results');
  for (const run of fs.readdirSync(dir)) {
    const { summary, rows, plan } = JSON.parse(fs.readFileSync(path.join(dir, run, 'results.json'), 'utf8'));
    assert.deepEqual(summarize(rows), summary);
    assert.equal(rows.length, plan.briefs.length * plan.runs * ARMS.length);
    for (const r of rows) {
      assert.equal(r.score, r.checks.filter((c) => c.pass).length / r.checks.length, r.id);
      for (const kind of [`drafts/${r.id}.md`, `verdicts/${r.id}.json`]) assert.ok(fs.existsSync(path.join(dir, run, kind)), kind);
    }
  }
});

test('draft, judge, and report run end to end, resume, and stop at the spending limit', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'compare-'));
  const bin = path.join(dir, 'bin');
  fs.mkdirSync(bin);
  // Stands in for Claude: answers as a judge or as a writer, at $1 a call.
  fs.writeFileSync(
    path.join(bin, 'claude'),
    `#!/usr/bin/env node
const prompt = require('node:fs').readFileSync(0, 'utf8');
const judging = prompt.startsWith('You are checking one piece');
const checks = [1, 2, 3, 4, 5].map((n) => ({ n, pass: true, evidence: 'seen' }));
const result = judging ? JSON.stringify({ checks, claims: [] }) : '<deliverable>' + 'word '.repeat(150) + '</deliverable>';
console.log(JSON.stringify({ result, total_cost_usd: 1, duration_ms: 1000, modelUsage: { stub: {} } }));
`,
    { mode: 0o755 }
  );
  const run = (...args) =>
    spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'compare.js'), ...args, '--dir', dir, '--run', 't', '--concurrency', '1'], {
      encoding: 'utf8',
      env: { ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}` },
    });
  try {
    const first = run('draft', '--briefs', 'reply-gong', '--max-usd', '2');
    assert.match(first.stdout, /Stopped at the \$2 limit with 1 calls left/);
    assert.match(run('judge').stderr, /Finish "draft" first/);
    assert.match(run('draft').stdout, /^1 calls to make/);
    assert.ok(!fs.existsSync(path.join(dir, 't', 'work', 'brain', 'evals')), 'the golden answers stay out of reach');
    assert.match(run('judge').stdout, /^3 calls to make/);
    const report = run('report');
    assert.equal(report.status, 0, report.stderr);
    assert.match(report.stdout, /1 briefs, 1 run each, three ways, 3 drafts/);
    assert.match(report.stdout, /Cost to write \| \$1\.00/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
