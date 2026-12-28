#!/usr/bin/env node
/**
 * The improvement loop. A person's correction becomes a permanent test. An
 * agent suggests one small Brain edit for it. The edit is kept only if the
 * tests score higher with it. A person then accepts or rejects it.
 *
 * Usage, from the folder that holds company-brain/:
 *   improve.js learn --file correction.json   Save a correction as a test
 *   improve.js check [--id ID]                Score today's Brain on the tests
 *   improve.js propose --id ID                Ask an agent for one small edit
 *   improve.js prove --id ID                  Rerun the tests with that edit
 *   improve.js show --id ID                   Print the edit and its scores
 *   improve.js record --id ID --decision accepted|rejected|undone [--reason TEXT]
 *   improve.js status                         List corrections and edits
 *
 * This script never writes to company-brain/. An accepted edit is made with the
 * editor, where the guard asks a person first. `record` then checks the file.
 *
 * Each correction holds two questions. The agent that suggests the edit sees
 * the practice question. It is never given the held back one, which asks for
 * something else the same mistake could spoil. So a higher practice score alone
 * is not enough to keep an edit.
 *
 * check, propose, and prove call `claude -p` on your own Claude account. --runs
 * sets the drafts for each question (3 by default), --max-usd stops new calls at
 * that amount, and --plan prints the number of calls and makes none.
 */

import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { ROOT, findBrain, getAllMdFiles, isMain, rel } from './utils.js';
import { bannedLanguage, deliverable, parseJson, runAll, write, WRAPPER } from './compare.js';
import { lint } from './lint-brain.js';

const SIDES = ['practice', 'held_back'];
const DECISIONS = ['accepted', 'rejected', 'undone'];
const DISCIPLINES = ['marketing', 'sales', 'pmm', 'product', 'cs'];

/** An edit stays small, so a person can read it in one look and undo it. */
export const LIMITS = { files: 3, lines: 15, characters: 1500, attempts: 3 };

const sha = (text) => createHash('sha256').update(text).digest('hex').slice(0, 12);
const mean = (nums) => nums.reduce((a, b) => a + b, 0) / nums.length;
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const writeJson = (file, value) => write(file, `${JSON.stringify(value, null, 2)}\n`);
const today = () => new Date().toISOString().slice(0, 10);

function paths(project) {
  return {
    brain: path.join(project, 'company-brain'),
    practice: path.join(project, 'evals', 'corrections'),
    heldBack: path.join(project, 'evals', 'held-back'),
    edits: path.join(project, 'evals', 'improvements'),
    work: path.join(project, '.bravenger'),
  };
}

// --- 1. Learn ---

function checkQuestion(q, name) {
  if (!q || typeof q.brief !== 'string' || !q.brief.trim()) throw new Error(`${name} needs a "brief"`);
  if (!Array.isArray(q.checks) || q.checks.length < 1 || q.checks.length > 5 || q.checks.some((c) => typeof c !== 'string' || !c.trim())) {
    throw new Error(`${name} needs 1 to 5 yes or no "checks"`);
  }
}

/** Saves a correction as two permanent tests. It never replaces one. */
export function learn(project, correction) {
  const { id, said, source, discipline, practice, held_back: heldBack } = correction;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id ?? '')) throw new Error('"id" needs lowercase words joined by hyphens');
  if (!said?.trim()) throw new Error('"said" needs the person\'s own words');
  if (!DISCIPLINES.includes(discipline)) throw new Error(`"discipline" must be one of: ${DISCIPLINES.join(', ')}`);
  checkQuestion(practice, 'practice');
  checkQuestion(heldBack, 'held_back');
  if (practice.brief.trim() === heldBack.brief.trim()) throw new Error('The held back question must ask for something else');

  const p = paths(project);
  const files = [path.join(p.practice, `${id}.json`), path.join(p.heldBack, `${id}.json`)];
  if (files.some((f) => fs.existsSync(f))) throw new Error(`${id} is already a test. Choose another id.`);
  const date = correction.date ?? today();
  writeJson(files[0], { id, date, said, source: source ?? '', discipline, ...practice });
  writeJson(files[1], { id, date, discipline, ...heldBack });
  return files.map((f) => rel(f, project));
}

export function loadTests(project) {
  const p = paths(project);
  const load = (dir, side) =>
    fs.existsSync(dir)
      ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => ({ ...readJson(path.join(dir, f)), side }))
      : [];
  return [...load(p.practice, 'practice'), ...load(p.heldBack, 'held_back')];
}

// --- 2. Propose ---

/** Lines in one text and not in the other, both ways. */
function changedLines(before, after) {
  const a = before.split('\n');
  const b = after.split('\n');
  return a.filter((l) => !b.includes(l)).length + b.filter((l) => !a.includes(l)).length;
}

/** Returns { file: newText } for the edits, or throws if one cannot be made. */
export function editedFiles(brainDir, edits) {
  if (!Array.isArray(edits) || edits.length === 0) throw new Error('The proposal holds no edit');
  const files = {};
  let lines = 0;
  let characters = 0;
  for (const { file, old, new: next } of edits) {
    const clean = String(file ?? '').replace(/^company-brain\//, '');
    const full = path.resolve(brainDir, clean);
    const inside = path.relative(brainDir, full);
    if (inside.startsWith('..') || path.isAbsolute(inside) || !inside.endsWith('.md') || !fs.existsSync(full)) {
      throw new Error(`${file} is not a Brain file`);
    }
    if (inside === 'drift-log.md') throw new Error('The drift log is a record, so an edit cannot change it');
    if (typeof old !== 'string' || !old.trim() || typeof next !== 'string' || !next.trim() || old === next) {
      throw new Error(`The edit to ${inside} needs the text it replaces and different new text`);
    }
    const text = files[inside] ?? fs.readFileSync(full, 'utf8');
    if (text.split(old).length !== 2) throw new Error(`The text to replace appears ${text.split(old).length - 1} times in ${inside}. It must appear once.`);
    files[inside] = text.replace(old, () => next);
    lines += changedLines(old, next);
    characters += Math.max(next.length - old.length, old.length - next.length);
  }
  const count = Object.keys(files).length;
  if (count > LIMITS.files) throw new Error(`The edit touches ${count} files. The limit is ${LIMITS.files}.`);
  if (lines > LIMITS.lines) throw new Error(`The edit changes ${lines} lines. The limit is ${LIMITS.lines}.`);
  if (characters > LIMITS.characters) throw new Error(`The edit adds or removes ${characters} characters. The limit is ${LIMITS.characters}.`);
  return files;
}

/** Copies the Brain, and applies the edits to the copy. */
export function copyBrain(brainDir, to, edits = []) {
  const files = edits.length ? editedFiles(brainDir, edits) : {};
  fs.rmSync(to, { recursive: true, force: true });
  fs.cpSync(brainDir, to, { recursive: true });
  for (const [file, text] of Object.entries(files)) fs.writeFileSync(path.join(to, file), text);
}

export function proposePrompt(test, misses, tried) {
  return `You look after the company strategy in company-brain/ in this folder. Marketing, sales, PMM, product, and CS agents read it before they write. An agent got something wrong, and a person corrected it. Find why the Brain let that happen, and suggest one small edit that prevents it.

What the person said: ${test.said}

What the agent had been asked for: ${test.brief}

What a good answer passes:
${test.checks.map((c) => `- ${c}`).join('\n')}

How recent drafts failed:
${misses.length ? misses.map((m) => `- ${m.check}: ${m.note}`).join('\n') : '- No notes'}
${tried.length ? `\nEdits already tried for this, which did not work out. Do not repeat them:\n${tried.map((t) => `- ${t.why} (${t.outcome})`).join('\n')}\n` : ''}
Read the files that matter, then follow these rules:
- Fix the cause. The edit should also help with other requests where the same mistake could happen, so do not mention this request in it.
- Change as little as you can: at most ${LIMITS.files} files, ${LIMITS.lines} lines, and ${LIMITS.characters} characters. Do not rewrite a section.
- An edit may correct a fact, or sharpen an instruction in AGENTS.md or guidelines/. Add no fact that neither the Brain nor the person has given.
- Keep each file's style, headings, and references. Do not touch drift-log.md.
- "old" is text copied exactly from the file, and it must appear there once. To add a line, put its neighbor in "old" and both lines in "new".

You cannot change files here. Answer with only this JSON:
{"why": "one sentence a busy person can read", "edits": [{"file": "guidelines/x.md", "old": "...", "new": "..."}]}`;
}

// --- 3. Prove ---

export function questionPrompt(test, agentPrompt) {
  return `${agentPrompt.trim()}\n\n---\n\nThe request:\n\n${test.brief}\n\n${WRAPPER}`;
}

export function verdictPrompt(test, text) {
  return `You are checking one piece of writing. You are not told who or what wrote it. Judge only what is on the page.

The request was: ${test.brief}

===== the piece =====
${text}
===== end of the piece =====

Answer each check with true or false. Quote the words that decided it, or say what is missing.
${test.checks.map((c, i) => `${i + 1}. ${c}`).join('\n')}

Answer with only this JSON:
{"checks": [{"n": 1, "pass": true, "evidence": "..."}]}`;
}

/** The person's checks, plus the ban list as it stands before the edit. */
export function scoreAnswer(test, answer, verdict, brainDir) {
  const checks = test.checks.map((check, i) => {
    const v = verdict.checks?.find((c) => Number(c.n) === i + 1);
    if (!v) throw new Error(`${test.id}: the verdict skips check ${i + 1}`);
    return { check, pass: v.pass === true, note: v.evidence ?? '' };
  });
  const banned = bannedLanguage(deliverable(answer), brainDir, test.avoid);
  checks.push({ check: 'Uses no banned language', pass: banned.length === 0, note: banned.join(', ') });
  return { checks, score: checks.filter((c) => c.pass).length / checks.length };
}

/** Averages for one question, for all practice questions, and for all held back ones. */
export function totals(rows, id) {
  const of = (filter) => {
    const scores = rows.filter(filter).map((r) => r.score);
    return scores.length ? mean(scores) : null;
  };
  return {
    target: of((r) => r.id === id && r.side === 'practice'),
    practice: of((r) => r.side === 'practice'),
    held_back: of((r) => r.side === 'held_back'),
  };
}

/** Keep an edit only if its own test scores higher and nothing else drops. */
export function verdictOn(before, after, lintOk = true) {
  const reasons = [];
  if (!lintOk) reasons.push('the linter found a problem in the edited Brain');
  const rise = (side) => after[side] - before[side];
  if (!(rise('target') > 1e-9)) reasons.push('the corrected request did not score higher');
  if (rise('practice') < -1e-9) reasons.push('the corrections as a group scored lower');
  if (rise('held_back') < -1e-9) reasons.push('the held back questions scored lower');
  return { keep: reasons.length === 0, reasons };
}

const brainHash = (dir) =>
  sha(
    getAllMdFiles(dir)
      .filter((f) => rel(f, dir) !== 'drift-log.md')
      .sort()
      .map((f) => `${rel(f, dir)}\n${fs.readFileSync(f, 'utf8')}`)
      .join('\n')
  );

/** Every draft of every question for one state of the Brain. Finished ones are reused. */
function cells(project, brainDir, tests, runs) {
  const folder = path.join(paths(project).work, 'runs', brainHash(brainDir));
  return tests.flatMap((test) =>
    Array.from({ length: runs }, (_, i) => {
      const name = `${test.id}--${test.side}--${sha(JSON.stringify([test.brief, test.checks, test.discipline]))}--${i + 1}`;
      const file = (kind, ext) => path.join(folder, kind, `${name}.${ext}`);
      return { test, name, folder, draft: file('drafts', 'md'), draftPrompt: file('prompts', 'md'), verdict: file('verdicts', 'json'), judgePrompt: file('judge', 'md') };
    })
  );
}

const pending = (list, key) => list.filter((c) => !fs.existsSync(c[key]));

function workFolder(project) {
  const { work } = paths(project);
  // Drafts can hold strategy, so they stay out of git.
  write(path.join(work, '.gitignore'), '*\n');
  return work;
}

/** Writes and judges the drafts that are missing, then scores them all. */
async function scoreBrain(project, brainDir, tests, options) {
  const work = workFolder(project);
  const list = cells(project, brainDir, tests, options.runs);
  const empty = path.join(work, 'empty');
  fs.mkdirSync(empty, { recursive: true });

  const missing = pending(list, 'draft');
  if (missing.length) {
    // Each draft is written beside a copy of the Brain, away from the tests.
    const home = path.join(list[0].folder, 'work');
    copyBrain(brainDir, path.join(home, 'company-brain'));
    for (const c of missing) {
      const agentPrompt = fs.readFileSync(path.join(ROOT, 'prompts', `${c.test.discipline}.md`), 'utf8').replace(/^<!--.*?-->\s*/, '');
      write(c.draftPrompt, questionPrompt(c.test, agentPrompt));
    }
    await call(missing.map((c) => ({ name: `draft ${c.name}`, promptPath: c.draftPrompt, cwd: home, tools: 'Read,Glob,Grep', save: ({ text }) => write(c.draft, text) })), options);
  }

  const unjudged = pending(list, 'verdict');
  for (const c of unjudged) write(c.judgePrompt, verdictPrompt(c.test, deliverable(fs.readFileSync(c.draft, 'utf8'))));
  await call(unjudged.map((c) => ({ name: `judge ${c.name}`, promptPath: c.judgePrompt, cwd: empty, tools: '', save: ({ text }) => writeJson(c.verdict, parseJson(text)) })), options);

  const rules = paths(project).brain;
  return list.map((c) => ({
    id: c.test.id,
    side: c.test.side,
    ...scoreAnswer(c.test, fs.readFileSync(c.draft, 'utf8'), readJson(c.verdict), rules),
  }));
}

/** Stops the command here, with something to say and no error. */
class Pause extends Error {}

async function call(jobs, options) {
  if (!jobs.length) return;
  if (options.promptsOnly) throw new Pause(`${jobs.length} prompts are waiting for an answer:\n${jobs.map((j) => `  ${j.promptPath}`).join('\n')}`);
  const { spent, left } = await runAll(jobs, options);
  options.spent = spent;
  if (left) throw new Pause(`Spent $${spent.toFixed(2)}`);
}

/** How many calls it takes to score one state of the Brain. */
const callsFor = (list) => pending(list, 'draft').length + pending(list, 'verdict').length;

// --- 4. Approve, and keep the record ---

const editPath = (project, id, n) => path.join(paths(project).edits, `${id}-${n}.json`);

/** Every edit tried for a correction, oldest first. */
export function editsFor(project, id) {
  const list = [];
  for (let n = 1; fs.existsSync(editPath(project, id, n)); n++) list.push({ n, ...readJson(editPath(project, id, n)) });
  return list;
}

function latest(project, id) {
  const edit = editsFor(project, id).at(-1);
  if (!edit) throw new Error(`No edit has been suggested for ${id} yet`);
  return edit;
}

const save = (project, { n, ...edit }) => writeJson(editPath(project, edit.id, n), edit);

/** True when every file holds `side` of the edit, once. */
function brainHolds(brainDir, edits, side) {
  const other = side === 'new' ? 'old' : 'new';
  return edits.every((e) => {
    const text = fs.readFileSync(path.join(brainDir, e.file.replace(/^company-brain\//, '')), 'utf8');
    const has = text.split(e[side]).length === 2;
    // When one text contains the other, look for what the longer one adds.
    return has && (e[side].includes(e[other]) || !text.includes(e[other]));
  });
}

/** Writes down what a person decided, after checking it against the files. */
export function record(project, id, decision, reason = '') {
  if (!DECISIONS.includes(decision)) throw new Error(`--decision must be one of: ${DECISIONS.join(', ')}`);
  const edit = latest(project, id);
  const { brain } = paths(project);
  if (decision === 'accepted') {
    if (edit.status !== 'kept') throw new Error(`This edit is "${edit.status}". Only an edit that passed "prove" can be accepted.`);
    if (!brainHolds(brain, edit.edits, 'new')) throw new Error('The Brain does not hold this edit. Make it with the editor first, so a person is asked.');
  }
  if (decision === 'undone') {
    if (edit.status !== 'accepted') throw new Error('Only an accepted edit can be undone.');
    if (!brainHolds(brain, edit.edits, 'old')) throw new Error('The Brain still holds this edit. Put the old text back first.');
  }
  if (decision === 'rejected') {
    if (edit.status === 'accepted') throw new Error('This edit was accepted. Undo it instead.');
    if (brainHolds(brain, edit.edits, 'new')) throw new Error('The Brain holds this edit. Put the old text back first.');
  }
  save(project, { ...edit, status: decision, decided: today(), reason });
  return edit;
}

/** Linter errors that the edit causes. Ones that were there before do not count. */
function newProblems(project, brain, edited) {
  // An edit can move a line, so line numbers are left out of the comparison.
  const errors = (dir) =>
    lint(dir, project)
      .flatMap((r) => r.errors)
      .map((e) => e.replaceAll(rel(dir, project), 'company-brain').replace(/\.md:\d+/, '.md'));
  const old = errors(brain);
  return errors(edited).filter((e) => {
    const i = old.indexOf(e);
    if (i >= 0) old.splice(i, 1);
    return i < 0;
  });
}

const pct = (x) => (x === null || x === undefined ? 'none' : `${Math.round(x * 100)}%`);
const moved = (b, a) => `${pct(b)} to ${pct(a)}`;

export function describe(edit) {
  const out = [`${edit.id}, edit ${edit.n}: ${edit.status}`, `Why: ${edit.why}`, ''];
  for (const e of edit.edits) out.push(`company-brain/${e.file.replace(/^company-brain\//, '')}`, ...e.old.split('\n').map((l) => `- ${l}`), ...e.new.split('\n').map((l) => `+ ${l}`), '');
  if (edit.proof) {
    const { before, after, runs } = edit.proof;
    out.push(
      `Corrected request: ${moved(before.target, after.target)}`,
      `All corrections:   ${moved(before.practice, after.practice)}`,
      `Held back:         ${moved(before.held_back, after.held_back)}`,
      `${runs} draft${runs === 1 ? '' : 's'} for each question, before and after.`
    );
    if (edit.proof.reasons.length) out.push(`Dropped because ${edit.proof.reasons.join(', and ')}.`);
  }
  if (edit.note) out.push(`Note: ${edit.note}`);
  if (edit.reason) out.push(`The person said: ${edit.reason}`);
  return out.join('\n');
}

// --- Commands ---

function getTest(tests, id) {
  const test = tests.find((t) => t.id === id && t.side === 'practice');
  if (!test) throw new Error(`No correction called ${id}. Save it with "learn" first.`);
  return test;
}

const commands = {
  learn(project, options) {
    if (!options.file) throw new Error('Give the correction with --file');
    const files = learn(project, readJson(options.file));
    return `Saved as two tests:\n${files.map((f) => `  ${f}`).join('\n')}`;
  },

  async check(project, options) {
    const tests = loadTests(project);
    if (!tests.length) throw new Error('No corrections saved yet');
    if (options.id) getTest(tests, options.id);
    const { brain } = paths(project);
    if (options.plan) return `${callsFor(cells(project, brain, tests, options.runs))} calls to score today's Brain`;
    const rows = await scoreBrain(project, brain, tests, options);
    const t = totals(rows, options.id);
    const practice = [...new Set(tests.filter((x) => x.side === 'practice').map((x) => x.id))];
    return [
      ...practice.map((id) => `${id}: ${pct(totals(rows, id).target)}`),
      `All corrections: ${pct(t.practice)}`,
      // Only the total, so the agent that reads this learns nothing about the questions.
      `Held back: ${pct(t.held_back)}`,
    ].join('\n');
  },

  async propose(project, options) {
    const tests = loadTests(project);
    const test = getTest(tests, options.id);
    const { brain } = paths(project);
    const past = editsFor(project, test.id);
    const last = past.at(-1);
    if (last && ['proposed', 'kept'].includes(last.status)) throw new Error(`Edit ${last.n} for ${test.id} is still "${last.status}". Prove it, or record the person's decision.`);
    if (past.filter((e) => ['dropped', 'rejected'].includes(e.status)).length >= LIMITS.attempts) {
      throw new Error(`${LIMITS.attempts} edits for ${test.id} did not work out. A person should look at this one.`);
    }
    if (pending(cells(project, brain, tests, options.runs), 'verdict').length) throw new Error('Run "check" first, so there is a score to beat');
    const rows = (await scoreBrain(project, brain, tests, options)).filter((r) => r.id === test.id && r.side === 'practice');
    const misses = rows.flatMap((r) => r.checks.filter((c) => !c.pass));
    if (!misses.length) return `Today's Brain already passes ${test.id}, so it needs no edit. The test stays.`;

    const home = path.join(workFolder(project), 'propose', `${test.id}-${past.length + 1}`);
    const promptPath = path.join(home, 'prompt.md');
    const answerPath = path.join(home, 'answer.json');
    if (options.plan) return '1 call to suggest an edit';
    if (!fs.existsSync(answerPath)) {
      copyBrain(brain, path.join(home, 'work', 'company-brain'));
      const tried = past.map((e) => ({ why: e.why, outcome: e.status === 'rejected' && e.reason ? `a person said: ${e.reason}` : e.status }));
      write(promptPath, proposePrompt(test, misses, tried));
      await call([{ name: `propose ${test.id}`, promptPath, cwd: path.join(home, 'work'), tools: 'Read,Glob,Grep', save: ({ text }) => writeJson(answerPath, parseJson(text)) }], options);
    }
    const { why, edits } = readJson(answerPath);
    try {
      editedFiles(brain, edits);
    } catch (err) {
      fs.rmSync(answerPath);
      throw new Error(`The suggested edit cannot be used. ${err.message}`);
    }
    save(project, { n: past.length + 1, id: test.id, status: 'proposed', suggested: today(), why, edits });
    return describe(latest(project, test.id));
  },

  async prove(project, options) {
    const tests = loadTests(project);
    getTest(tests, options.id);
    const edit = latest(project, options.id);
    if (edit.status !== 'proposed') return describe(edit);
    const { brain } = paths(project);
    const edited = path.join(workFolder(project), 'edited', `${edit.id}-${edit.n}`, 'company-brain');
    copyBrain(brain, edited, edit.edits);
    const problems = newProblems(project, brain, edited);
    if (options.plan) return `${callsFor(cells(project, brain, tests, options.runs)) + callsFor(cells(project, edited, tests, options.runs))} calls to test the edit`;

    // No calls are spent on an edit that breaks the Brain.
    const before = totals(await scoreBrain(project, brain, tests, options), edit.id);
    const after = problems.length ? before : totals(await scoreBrain(project, edited, tests, options), edit.id);
    const { keep, reasons } = verdictOn(before, after, problems.length === 0);
    save(project, { ...edit, status: keep ? 'kept' : 'dropped', proof: { date: today(), runs: options.runs, before, after, reasons, ...(problems.length ? { lint: problems } : {}) } });
    return describe(latest(project, edit.id));
  },

  show: (project, options) => describe(latest(project, options.id)),

  record(project, options) {
    record(project, options.id, options.decision, options.reason);
    return `${options.id}: ${options.decision}`;
  },

  status(project) {
    const ids = loadTests(project).filter((t) => t.side === 'practice').map((t) => t.id);
    if (!ids.length) return 'No corrections saved yet';
    return ids.map((id) => {
      const edits = editsFor(project, id);
      return `${id}: ${edits.length ? edits.map((e) => `edit ${e.n} ${e.status}`).join(', ') : 'no edit yet'}`;
    }).join('\n');
  },
};

function parseArgs(argv) {
  const get = (name) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : undefined);
  const runs = Number(get('--runs') ?? 3);
  if (!Number.isInteger(runs) || runs < 1) throw new Error('--runs needs a whole number, 1 or more');
  return {
    command: argv[0],
    id: get('--id'),
    file: get('--file'),
    decision: get('--decision'),
    reason: get('--reason'),
    runs,
    model: get('--model'),
    maxUsd: Number(get('--max-usd') ?? 0),
    concurrency: Number(get('--concurrency') ?? 3),
    promptsOnly: argv.includes('--prompts-only'),
    plan: argv.includes('--plan'),
  };
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const command = commands[options.command];
  if (!command) throw new Error(`Use one of: ${Object.keys(commands).join(', ')}. See the top of the file.`);
  const brain = findBrain();
  if (!brain) throw new Error('No company-brain/ folder here. Run /bravenger:setup first.');
  if (['propose', 'prove', 'show', 'record'].includes(options.command) && !options.id) throw new Error('Name the correction with --id');
  console.log(await command(path.dirname(brain), options));
  if (options.spent) console.log(`Spent $${options.spent.toFixed(2)}`);
}

if (isMain(import.meta.url)) {
  main().catch((err) => {
    if (err instanceof Pause) return console.log(err.message);
    console.error(`❌ ${err.message}`);
    process.exit(1);
  });
}
