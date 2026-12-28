#!/usr/bin/env node
/**
 * PreToolUse hook: no agent changes a Brain file without a person's yes.
 *
 * - Edit, Write, and NotebookEdit on company-brain/** stop and ask.
 * - A shell command that would write to company-brain/ stops and asks.
 * - The saved corrections in evals/ are guarded too, so that no agent can pass
 *   a test by changing it.
 * - In a mode where nobody is asked, the change is refused.
 *
 * Reading the shell is best effort, so review Brain changes in a pull request
 * too. The hook reads JSON on stdin and prints a permission decision.
 */

import fs from 'node:fs';
import path from 'node:path';
import { brainOf, isMain } from '../utils.js';

/** The folder itself, and not a longer name such as company-brain-private. */
const NAMES_BRAIN = /company-brain(?![\w-])/;

/** Tests made from a person's corrections. scripts/improve.js adds them. */
const NAMES_TEST = /evals\/(?:corrections|held-back)(?![\w-])/;

/** Permission modes that skip questions. A `claude -p` run denies what would ask. */
const UNATTENDED = new Set(['bypassPermissions', 'dontAsk']);

/** Resolves symlinks for the part of the path that exists. */
function realish(p) {
  let head = path.resolve(p);
  const tail = [];
  while (!fs.existsSync(head) && path.dirname(head) !== head) {
    tail.unshift(path.basename(head));
    head = path.dirname(head);
  }
  return path.join(fs.realpathSync(head), ...tail);
}

export function isBrainPath(filePath, cwd) {
  if (!filePath) return false;
  const full = path.resolve(cwd, filePath);
  return Boolean(brainOf(full) ?? brainOf(realish(full)));
}

const WRITERS =
  /(?:^|[\s;&|(`])(?:rm|mv|cp|tee|touch|truncate|dd|install|ln|rsync|patch|unlink|shred|sponge)\b|\b(?:sed|perl|ruby|gawk|awk)\b[^|;&]*\s-[a-z]*i|--in-place|\bgit\s+(?:apply|checkout|restore|rm|mv|stash|reset|clean|am|revert|cherry-pick)\b/;
const INTERPRETERS = /\b(?:python[\d.]*|node|deno|bun|ruby|perl|php)\b[^|;&]*(?:\s-[ce]\b|\s--eval\b|<<)/;
const REDIRECT_TO_BRAIN = />{1,2}\s*["']?[^\s"'|;&<>]*company-brain(?![\w-])/;

/** True when a shell command names a saved correction and can write. */
export function commandWritesTest(command) {
  return NAMES_TEST.test(command ?? '') && (/>{1,2}\s*["']?[^\s"'|;&<>]*evals\//.test(command) || WRITERS.test(command) || INTERPRETERS.test(command));
}

/** True when a shell command names the Brain, or runs inside it, and can write. */
export function commandWritesBrain(command, cwd) {
  if (!command) return false;
  const insideBrain = isBrainPath(cwd, cwd) || /\bcd\s+["']?[^\s"';&|]*company-brain(?![\w-])/.test(command);
  if (!insideBrain && !NAMES_BRAIN.test(command)) return false;
  if (REDIRECT_TO_BRAIN.test(command)) return true;
  if (insideBrain && />{1,2}\s*["']?(?!&|\/dev\/null)[^\s"'|;&<>]/.test(command)) return true;
  return WRITERS.test(command) || INTERPRETERS.test(command);
}

/** Returns { decision, reason }, or null when the call does not touch the Brain. */
export function decide(input, projectDir) {
  const { tool_name: tool, tool_input: args = {}, permission_mode: mode, cwd } = input;
  const where = cwd ?? projectDir;

  const shell = tool === 'Bash' || tool === 'Monitor';
  const target = args.file_path ?? args.notebook_path;
  const file = !shell && target && path.relative(projectDir, path.resolve(where, target));

  let what;
  if (shell ? commandWritesBrain(args.command, where) : isBrainPath(target, where)) {
    what = shell ? 'This command can change Brain files' : `This changes ${file}`;
  } else if (shell ? commandWritesTest(args.command) : NAMES_TEST.test((file || '').replace(/\\/g, '/'))) {
    what = shell ? 'This command can change a saved correction' : `This changes a saved correction, ${file}`;
  }
  if (!what) return null;

  if (UNATTENDED.has(mode)) {
    return {
      decision: 'deny',
      reason: `${what}, and this session never asks a person (${mode}). Propose the change in your reply, or have a person switch to a mode that asks.`,
    };
  }
  return {
    decision: 'ask',
    reason: `${what}. Every agent relies on it, so a person approves each change.`,
  };
}

function output({ decision, reason }) {
  return JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: decision,
      permissionDecisionReason: reason,
    },
  });
}

async function main() {
  let raw = '';
  for await (const chunk of process.stdin) raw += chunk;
  let result;
  try {
    result = decide(JSON.parse(raw), process.env.CLAUDE_PROJECT_DIR ?? process.cwd());
  } catch (err) {
    // A guard that cannot read its input must not wave the change through.
    result = { decision: 'ask', reason: `The Brain guard could not check this change (${err.message}).` };
  }
  if (result) console.log(output(result));
}

if (isMain(import.meta.url)) main();
