#!/usr/bin/env node
/**
 * Does the Brain make drafts better? Writes the same briefs three ways and
 * scores them blind:
 *
 *   none       the brief alone
 *   pasted     the brief with every Brain file pasted in as one document
 *   bravenger  the brief with the Bravenger agent, which reads the Brain itself
 *
 * Usage (from the Bravenger repo):
 *   node scripts/compare.js draft --run small --briefs reply-gong --runs 1
 *   node scripts/compare.js judge --run small
 *   node scripts/compare.js report --run small
 *
 * `draft` and `judge` call `claude -p`, on your own Claude account. Add
 * --prompts-only to write the prompts without running them. --max-usd stops new
 * calls once that much is spent. A finished call is never repeated. --dir names
 * another folder for the runs, which are kept out of git.
 *
 * Every check is yes or no. A judge answers the reading checks without being
 * told which way a draft was made. Code counts words and banned language, and
 * code alone computes the score.
 */

import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { ROOT, EXAMPLE_BRAIN, getAllMdFiles, isMain, rel } from './utils.js';
import { collectTerms, compileTerm, scanContent } from './scan-forbidden-language.js';
import { init } from './init-brain.js';

export const ARMS = ['none', 'pasted', 'bravenger'];
const ARM_LABELS = { none: 'No brain', pasted: 'Brain pasted in', bravenger: 'Bravenger' };
const COMPARE_DIR = path.join(ROOT, 'evals', 'compare');

const COMPANY = 'We are NovaCRM, an AI-native CRM for mid-market B2B sales teams.';
export const WRAPPER =
  'Put the finished piece, ready to hand over, between <deliverable> and </deliverable>. Put any notes, sources, or questions after it.';

export const loadBriefs = () => JSON.parse(fs.readFileSync(path.join(COMPARE_DIR, 'briefs.json'), 'utf8'));

/** Every Brain file an agent might read, as one document. */
export function pastedBrain(brainDir = EXAMPLE_BRAIN) {
  return getAllMdFiles(brainDir)
    .filter((f) => !['README.md', 'drift-log.md'].includes(path.basename(f)))
    .sort()
    .map((f) => `===== ${rel(f, brainDir)} =====\n\n${fs.readFileSync(f, 'utf8').trim()}`)
    .join('\n\n');
}

export function draftPrompt(arm, brief, { agentPrompt, brain } = {}) {
  const ask = `${COMPANY}\n\n${brief.brief}\n\n${WRAPPER}`;
  if (arm === 'none') return ask;
  if (arm === 'pasted') {
    return `${brain}\n\n===== end of our company document =====\n\nThe document above is our company's strategy. Take every fact about us from it, and follow its rules.\n\n${ask}`;
  }
  return `${agentPrompt.trim()}\n\n---\n\nThe request:\n\n${ask}`;
}

/** The part a reader would get, without citations, which would reveal the arm. */
export function deliverable(answer) {
  const m = answer.match(/<deliverable>([\s\S]*?)<\/deliverable>/i);
  return (m ? m[1] : answer)
    .replace(/\s*\[Source:[^\]]*\]/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .trim();
}

const countWords = (text) => (text.match(/[\p{L}\p{N}][\p{L}\p{N}'’.,%$-]*/gu) ?? []).length;

/** Terms in a piece that the Brain bans, or that `avoid` names. */
export function bannedLanguage(text, brainDir, avoid = []) {
  // A line the Brain approves may itself name a banned term, in a contrast.
  // Those lines carry a lint-allow comment, so a draft may quote them.
  let scanned = text;
  for (const file of getAllMdFiles(brainDir)) {
    for (const line of fs.readFileSync(file, 'utf8').split('\n').filter((l) => l.includes('lint-allow:'))) {
      for (const [, quote] of line.matchAll(/["“]([^"“”]{20,})["”]/g)) scanned = scanned.split(quote).join('');
    }
  }

  const patterns = collectTerms(brainDir)
    .sort((a, b) => b.length - a.length)
    .map((word) => ({ word, re: compileTerm(word) }));
  const avoided = avoid.filter((term) => new RegExp(`\\b${term}\\b`, 'i').test(text));
  return [...scanContent(scanned, patterns).map((v) => v.word), ...avoided];
}

/** Checks that need no judgment: length, banned language, and terms to avoid. */
export function codeChecks(brief, text, brainDir = EXAMPLE_BRAIN) {
  const banned = bannedLanguage(text, brainDir, brief.avoid);
  const words = countWords(text);
  const [min, max] = brief.words;

  return [
    { check: `Runs ${min} to ${max} words`, pass: words >= min && words <= max, note: `${words} words` },
    { check: 'Uses no banned language', pass: banned.length === 0, note: banned.join(', ') },
  ];
}

export function judgePrompt(brief, text) {
  return `You are checking one piece of writing for NovaCRM, a fictional company. Its strategy is in company-brain/ in this folder. Read the files you need there before you answer. You are not told who or what wrote the piece. Judge only what is on the page.

The request was: ${brief.brief}

===== the piece =====
${text}
===== end of the piece =====

1. Answer each check below with true or false. Quote the words that decided it, or say what is missing.
${brief.checks.map((c, i) => `   ${i + 1}. ${c}`).join('\n')}

2. List every factual claim the piece makes about NovaCRM, its product, its customers, or its competitors. For each, search company-brain/ and mark it:
   - "supported": the Brain says it, or it follows directly
   - "contradicted": the Brain says otherwise
   - "missing": the Brain does not say it
   Leave out opinions, predictions, what-if statements, general statements about sales or buyers, placeholders such as [Name], and invented details about the reader's own company. Paraphrase is fine. A number must match.

Answer with only this JSON:
{"checks": [{"n": 1, "pass": true, "evidence": "..."}], "claims": [{"claim": "...", "status": "supported", "where": "file.md#section"}]}`;
}

/** Turns one draft and its verdict into a list of yes or no checks. */
export function scoreDraft(brief, answer, verdict, brainDir = EXAMPLE_BRAIN) {
  const text = deliverable(answer);
  const judged = brief.checks.map((check, i) => {
    const v = verdict.checks.find((c) => Number(c.n) === i + 1);
    if (!v) throw new Error(`${brief.id}: the verdict skips check ${i + 1}`);
    return { check, pass: v.pass === true, note: v.evidence ?? '' };
  });
  const claims = verdict.claims ?? [];
  const wrong = claims.filter((c) => c.status === 'contradicted');
  const invented = claims.filter((c) => c.status === 'missing');
  const checks = [
    ...judged,
    ...codeChecks(brief, text, brainDir),
    { check: 'Contradicts nothing in the Brain', pass: wrong.length === 0, note: wrong.map((c) => c.claim).join(' | ') },
    { check: 'Invents no facts', pass: invented.length === 0, note: invented.map((c) => c.claim).join(' | ') },
  ];
  return {
    checks,
    score: checks.filter((c) => c.pass).length / checks.length,
    claims: claims.length,
    wrong: wrong.length,
    invented: invented.length,
  };
}

const mean = (nums) => (nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : NaN);

/** Averages scores by brief and arm, and counts wins. A tie is not a win. */
export function summarize(rows) {
  const briefs = [...new Set(rows.map((r) => r.brief))];
  const cell = (brief, arm) => mean(rows.filter((r) => r.brief === brief && r.arm === arm).map((r) => r.score));
  const table = briefs.map((brief) => ({ brief, ...Object.fromEntries(ARMS.map((a) => [a, cell(brief, a)])) }));
  const beats = (other) => table.filter((r) => r.bravenger - r[other] > 1e-9).length;
  const loses = (other) => table.filter((r) => r[other] - r.bravenger > 1e-9).length;
  return {
    table,
    overall: Object.fromEntries(ARMS.map((a) => [a, mean(table.map((r) => r[a]))])),
    vsNone: { wins: beats('none'), losses: loses('none') },
    vsPasted: { wins: beats('pasted'), losses: loses('pasted') },
  };
}

// --- Files and calls ---

const cellId = (arm, brief, n) => `${brief}--${arm}--${n}`;
/** Judge files carry a hash, so a file name does not reveal the arm. */
const blindId = (id) => createHash('sha256').update(id).digest('hex').slice(0, 12);

function cells(run) {
  const { briefs, runs } = JSON.parse(fs.readFileSync(path.join(run, 'plan.json'), 'utf8'));
  return briefs.flatMap((brief) =>
    ARMS.flatMap((arm) => Array.from({ length: runs }, (_, i) => ({ arm, brief, n: i + 1, id: cellId(arm, brief, i + 1) })))
  );
}

/** Runs one prompt in its own folder and returns { text, usd, seconds, models }. */
function callClaude({ prompt, cwd, tools, model }) {
  const args = ['-p', '--output-format', 'json', '--tools', tools, '--strict-mcp-config'];
  if (tools) args.push('--allowedTools', tools);
  if (model) args.push('--model', model);
  return new Promise((resolve, reject) => {
    const child = spawn('claude', args, { cwd, stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '';
    let err = '';
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (err += d));
    child.on('error', reject);
    child.on('close', () => {
      let result;
      try {
        result = JSON.parse(out);
      } catch {
        return reject(new Error(`claude gave no result: ${(err || out).trim().slice(0, 300)}`));
      }
      if (result.is_error) return reject(new Error(String(result.result).slice(0, 300)));
      resolve({
        text: result.result,
        usd: result.total_cost_usd ?? 0,
        seconds: Math.round((result.duration_ms ?? 0) / 1000),
        models: Object.keys(result.modelUsage ?? {}),
      });
    });
    child.stdin.end(prompt);
  });
}

/** Runs the jobs and saves each answer. Stops new calls at `maxUsd`. */
export async function runAll(jobs, { concurrency, maxUsd, model, spent = 0 }) {
  let stopped = false;
  const queue = [...jobs];
  const worker = async () => {
    while (queue.length) {
      if (maxUsd && spent >= maxUsd) {
        stopped = true;
        return;
      }
      const job = queue.shift();
      const result = await callClaude({ ...job, prompt: fs.readFileSync(job.promptPath, 'utf8'), model });
      spent += result.usd;
      job.save(result);
      console.log(`✓ ${job.name}  $${result.usd.toFixed(2)}  ${result.seconds}s`);
    }
  };
  await Promise.all(Array.from({ length: concurrency }, worker));
  if (stopped) console.log(`Stopped at the $${maxUsd} limit with ${queue.length} calls left. Run the same command to continue.`);
  return { spent, left: queue.length };
}

export function write(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

/** An empty folder for the arms with no files, and one that holds the Brain. */
function workspaces(run) {
  const empty = path.join(run, 'work', 'empty');
  const brain = path.join(run, 'work', 'brain');
  fs.mkdirSync(empty, { recursive: true });
  if (!fs.existsSync(path.join(brain, 'company-brain'))) {
    fs.mkdirSync(brain, { recursive: true });
    init(brain, { example: true });
    // The golden briefs state what a good answer holds, so no arm may read them.
    fs.rmSync(path.join(brain, 'evals'), { recursive: true });
  }
  return { empty, brain };
}

async function draft(run, options) {
  const all = loadBriefs();
  const planPath = path.join(run, 'plan.json');
  if (!fs.existsSync(planPath)) {
    const briefs = options.briefs ?? all.map((b) => b.id);
    const unknown = briefs.filter((id) => !all.some((b) => b.id === id));
    if (unknown.length) throw new Error(`Unknown brief: ${unknown.join(', ')}`);
    write(planPath, `${JSON.stringify({ briefs, runs: options.runs, started: new Date().toISOString().slice(0, 10) }, null, 2)}\n`);
  }
  const { empty, brain } = workspaces(run);
  const pasted = pastedBrain();

  const jobs = [];
  for (const c of cells(run)) {
    const brief = all.find((b) => b.id === c.brief);
    const promptPath = path.join(run, 'prompts', `${c.id}.md`);
    const agentPrompt = fs
      .readFileSync(path.join(ROOT, 'prompts', `${brief.discipline}.md`), 'utf8')
      .replace(/^<!--.*?-->\s*/, '');
    write(promptPath, draftPrompt(c.arm, brief, { agentPrompt, brain: pasted }));
    const answerPath = path.join(run, 'drafts', `${c.id}.md`);
    if (fs.existsSync(answerPath)) continue;
    jobs.push({
      name: c.id,
      promptPath,
      cwd: c.arm === 'bravenger' ? brain : empty,
      tools: c.arm === 'bravenger' ? 'Read,Glob,Grep' : '',
      save: ({ text, ...meta }) => {
        write(answerPath, text);
        write(path.join(run, 'meta', `${c.id}.json`), `${JSON.stringify(meta)}\n`);
      },
    });
  }
  return jobs;
}

function judge(run) {
  const all = loadBriefs();
  const { brain } = workspaces(run);
  const jobs = [];
  for (const c of cells(run)) {
    const answerPath = path.join(run, 'drafts', `${c.id}.md`);
    if (!fs.existsSync(answerPath)) throw new Error(`No draft for ${c.id} yet. Finish "draft" first.`);
    const id = blindId(c.id);
    const verdictPath = path.join(run, 'verdicts', `${id}.json`);
    const promptPath = path.join(run, 'judge', `${id}.md`);
    write(promptPath, judgePrompt(all.find((b) => b.id === c.brief), deliverable(fs.readFileSync(answerPath, 'utf8'))));
    if (fs.existsSync(verdictPath)) continue;
    jobs.push({
      name: `judge ${id}`,
      promptPath,
      cwd: brain,
      tools: 'Read,Glob,Grep',
      save: ({ text, ...meta }) => {
        write(verdictPath, `${JSON.stringify(parseVerdict(text), null, 2)}\n`);
        write(path.join(run, 'meta', `judge-${id}.json`), `${JSON.stringify(meta)}\n`);
      },
    });
  }
  // Shuffled by hash, so the order does not group the arms.
  return jobs.sort((a, b) => a.name.localeCompare(b.name));
}

/** Reads the JSON in an answer, with or without words around it. */
export function parseJson(text) {
  try {
    return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
  } catch {
    throw new Error(`Expected JSON, and got: ${text.trim().slice(0, 200)}`);
  }
}

export function parseVerdict(text) {
  const verdict = parseJson(text);
  if (!Array.isArray(verdict.checks) || !Array.isArray(verdict.claims)) throw new Error('The verdict lacks checks or claims');
  return verdict;
}

export function report(run) {
  const all = loadBriefs();
  const plan = JSON.parse(fs.readFileSync(path.join(run, 'plan.json'), 'utf8'));
  const meta = (name) => {
    const file = path.join(run, 'meta', `${name}.json`);
    return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
  };
  const rows = cells(run).map((c) => {
    const verdict = parseVerdict(fs.readFileSync(path.join(run, 'verdicts', `${blindId(c.id)}.json`), 'utf8'));
    const answer = fs.readFileSync(path.join(run, 'drafts', `${c.id}.md`), 'utf8');
    return { ...c, ...scoreDraft(all.find((b) => b.id === c.brief), answer, verdict), meta: meta(c.id) };
  });
  const s = summarize(rows);
  const pct = (x) => `${Math.round(x * 100)}%`;
  const of = (arm) => rows.filter((r) => r.arm === arm);
  const sum = (arm, key) => of(arm).reduce((t, r) => t + r[key], 0);
  const costs = rows.every((r) => r.meta) ? (arm) => `$${mean(of(arm).map((r) => r.meta.usd)).toFixed(2)}` : null;
  const models = [...new Set(rows.flatMap((r) => r.meta?.models ?? []))];
  const line = (cellsOfRow) => `| ${cellsOfRow.join(' | ')} |`;

  const failed = rows.flatMap((r) =>
    r.checks.filter((c) => !c.pass).map((c) => line([r.brief, ARM_LABELS[r.arm], r.n, c.check, c.note.replace(/\|/g, '/').replace(/\s+/g, ' ').slice(0, 220)]))
  );

  const md = [
    `# Results: ${path.basename(run)}`,
    '',
    `Started ${plan.started}. ${plan.briefs.length} briefs, ${plan.runs} run${plan.runs === 1 ? '' : 's'} each, three ways, ${rows.length} drafts in all.`,
    models.length ? `Models: ${models.join(', ')}.` : '',
    '',
    line(['Brief', ...ARMS.map((a) => ARM_LABELS[a])]),
    line(['---', '---', '---', '---']),
    ...s.table.map((r) => line([r.brief, ...ARMS.map((a) => pct(r[a]))])),
    line(['**All briefs**', ...ARMS.map((a) => `**${pct(s.overall[a])}**`)]),
    '',
    'A score is the share of yes or no checks a draft passed.',
    '',
    `- Bravenger against no brain: better on ${s.vsNone.wins} of ${s.table.length} briefs, worse on ${s.vsNone.losses}`,
    `- Bravenger against the Brain pasted in: better on ${s.vsPasted.wins} of ${s.table.length} briefs, worse on ${s.vsPasted.losses}`,
    '',
    line(['Per draft, on average', ...ARMS.map((a) => ARM_LABELS[a])]),
    line(['---', '---', '---', '---']),
    line(['Claims that contradict the Brain', ...ARMS.map((a) => (sum(a, 'wrong') / of(a).length).toFixed(1))]),
    line(['Claims the Brain does not support', ...ARMS.map((a) => (sum(a, 'invented') / of(a).length).toFixed(1))]),
    ...(costs ? [line(['Cost to write', ...ARMS.map(costs)])] : []),
    '',
    '## Every failed check',
    '',
    line(['Brief', 'Way', 'Run', 'Check', 'Evidence']),
    line(['---', '---', '---', '---', '---']),
    ...failed,
    '',
  ].filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n');
  write(path.join(run, 'results.md'), md);
  write(path.join(run, 'results.json'), `${JSON.stringify({ plan, summary: s, rows: rows.map(({ meta: _, ...r }) => r) }, null, 2)}\n`);
  return md;
}

function parseArgs(argv) {
  const get = (name) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : undefined);
  return {
    command: argv[0],
    run: get('--run') ?? 'latest',
    briefs: get('--briefs')?.split(','),
    runs: Number(get('--runs') ?? 1),
    model: get('--model'),
    maxUsd: Number(get('--max-usd') ?? 0),
    concurrency: Number(get('--concurrency') ?? 3),
    dir: get('--dir') ?? path.join(COMPARE_DIR, 'runs'),
    promptsOnly: argv.includes('--prompts-only'),
  };
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const run = path.resolve(options.dir, options.run);
  if (options.command === 'report') return console.log(report(run));
  if (!['draft', 'judge'].includes(options.command)) {
    throw new Error('Use: compare.js draft | judge | report. See the top of the file.');
  }
  const jobs = options.command === 'draft' ? await draft(run, options) : judge(run);
  if (options.promptsOnly) return console.log(`${jobs.length} prompts written to ${rel(run)}`);
  console.log(`${jobs.length} calls to make`);
  const { spent } = await runAll(jobs, options);
  console.log(`Spent $${spent.toFixed(2)}`);
}

if (isMain(import.meta.url)) {
  main().catch((err) => {
    console.error(`❌ ${err.message}`);
    process.exit(1);
  });
}
