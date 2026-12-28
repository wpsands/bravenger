import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, brainOf, findBrain, getAllMdFiles, rel } from '../scripts/utils.js';
import { init } from '../scripts/init-brain.js';

const json = (...parts) => JSON.parse(fs.readFileSync(path.join(ROOT, ...parts), 'utf8'));

/** Runs `fn` in an empty folder that stands in for a user's repository. */
function inEmptyRepo(fn) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'user-repo-')));
  try {
    return fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
const node = (cwd, script, options = {}) =>
  spawnSync('node', [path.join(ROOT, script), ...(options.args ?? [])], { cwd, encoding: 'utf8', input: options.input });

test('the manifests agree with package.json', () => {
  const plugin = json('.claude-plugin', 'plugin.json');
  const [entry] = json('.claude-plugin', 'marketplace.json').plugins;
  assert.equal(plugin.version, json('package.json').version);
  assert.equal(plugin.version, json('package-lock.json').version);
  assert.equal(entry.name, plugin.name);
  assert.equal(entry.source, './');
});

test('hook commands point at scripts that exist', () => {
  const commands = Object.values(json('hooks', 'hooks.json').hooks).flat().flatMap((h) => h.hooks.map((x) => x.command));
  assert.equal(commands.length, 2);
  for (const command of commands) {
    const script = command.match(/\$\{CLAUDE_PLUGIN_ROOT\}\/([^"]+)/)[1];
    assert.ok(fs.existsSync(path.join(ROOT, script)), script);
  }
});

test('the shared agents and workflows hold no facts about the example company', () => {
  const files = [
    ...getAllMdFiles(path.join(ROOT, 'agents')),
    ...fs.readdirSync(path.join(ROOT, 'workflows')).map((f) => path.join(ROOT, 'workflows', f)),
    ...getAllMdFiles(path.join(ROOT, 'skills')).filter((f) => !f.includes(`${path.sep}setup${path.sep}`)),
  ];
  for (const file of files) {
    assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /NovaCRM|HubSpot|Salesforce|AI-native|VP Sales/, rel(file));
  }
});

test('--example gives an empty repo a Brain that lints clean, without touching the plugin', () =>
  inEmptyRepo((dir) => {
    const added = init(dir, { example: true });
    assert.ok(added.includes('company-brain/icp.md'));
    assert.ok(added.includes('evals/golden/marketing.md'));
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, '.claude/settings.json'), 'utf8')).permissions.ask, [
      'Edit(/company-brain/**)',
    ]);
    const lint = node(dir, 'scripts/lint-brain.js');
    assert.equal(lint.status, 0, lint.stderr);
    assert.throws(() => init(dir, { example: true }), /already exists/);
  }));

test('init keeps what the repo already has, and running it twice adds nothing', () =>
  inEmptyRepo((dir) => {
    fs.mkdirSync(path.join(dir, '.claude'));
    fs.writeFileSync(path.join(dir, '.claude/settings.json'), '{"model":"opus","permissions":{"ask":["Bash(rm *)"],"deny":["WebFetch"]}}');
    fs.writeFileSync(path.join(dir, 'CLAUDE.md'), '# Ours\n');
    init(dir);
    const settings = JSON.parse(fs.readFileSync(path.join(dir, '.claude/settings.json'), 'utf8'));
    assert.deepEqual(settings, {
      model: 'opus',
      permissions: { ask: ['Bash(rm *)', 'Edit(/company-brain/**)'], deny: ['WebFetch'] },
    });
    assert.match(fs.readFileSync(path.join(dir, 'CLAUDE.md'), 'utf8'), /^# Ours\n\n## Company Brain\n/);
    assert.ok(!fs.existsSync(path.join(dir, 'company-brain')));
    assert.deepEqual(init(dir), []);
  }));

test('the linter says what to do when there is no Brain', () =>
  inEmptyRepo((dir) => {
    const lint = node(dir, 'scripts/lint-brain.js');
    assert.equal(lint.status, 1);
    assert.match(lint.stderr, /Run \/bravenger:setup/);
  }));

test('the edit-time hook lints the Brain in the user repo and stays silent elsewhere', () =>
  inEmptyRepo((dir) => {
    init(dir, { example: true });
    const hook = (file_path) =>
      node(dir, 'scripts/hooks/post-edit-lint.js', { input: JSON.stringify({ tool_input: { file_path }, cwd: dir }) });
    const icp = path.join(dir, 'company-brain', 'icp.md');
    assert.equal(hook(icp).status, 0);
    fs.appendFileSync(icp, '\nWe unlock growth.\n');
    const failed = hook('company-brain/icp.md');
    assert.equal(failed.status, 2);
    assert.match(failed.stderr, /"unlock"/);
    assert.equal(hook(path.join(dir, 'README.md')).status, 0);
  }));

test('a repo that is itself named company-brain is not treated as a Brain folder', () =>
  inEmptyRepo((dir) => {
    const repo = path.join(dir, 'company-brain');
    fs.mkdirSync(path.join(repo, '.git'), { recursive: true });
    fs.mkdirSync(path.join(repo, 'company-brain', 'personas'), { recursive: true });
    assert.equal(brainOf(path.join(repo, 'README.md')), null);
    assert.equal(brainOf(path.join(repo, 'company-brain', 'icp.md')), path.join(repo, 'company-brain'));
    assert.equal(findBrain(path.join(repo, 'company-brain', 'personas')), path.join(repo, 'company-brain'));
  }));
