import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  run,
  compileTerm,
  extractForbiddenWords,
  extractFrameworkPhrases,
  extractNeverSay,
  scanContent,
} from '../scripts/scan-forbidden-language.js';

const FIXTURE_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'broken-brain');

test('extractForbiddenWords parses the Words We Avoid table', () => {
  const content = [
    '## Words We Avoid',
    '',
    '| Word/Phrase | Why | Use Instead |',
    '|-------------|-----|-------------|',
    '| **Synergy** | Filler | Be specific |',
    '| **Revolutionary / game-changing** | Hype | Describe the change |',
    '',
    '## Next Section',
  ].join('\n');

  const words = extractForbiddenWords(content);
  assert.deepEqual(words.sort(), ['game-changing', 'revolutionary', 'synergy']);
});

test('extractForbiddenWords throws when the section is missing', () => {
  assert.throws(() => extractForbiddenWords('# No such section\n'), /Words We Avoid/);
});

test('run passes on the shipped company brain', () => {
  const { passed, errors } = run();
  assert.deepEqual(errors, []);
  assert.equal(passed, true);
});

test('run flags forbidden words used outside exempt contexts', () => {
  const { passed, errors } = run(FIXTURE_DIR);
  assert.equal(passed, false);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /uc-001-broken\.md/);
  assert.match(errors[0], /"synergy"/);
});

test('banned phrases are read from the framework lists and the Never say rules', () => {
  assert.deepEqual(
    extractFrameworkPhrases('**Forbidden language:**\n- "Smart CRM" (vague)\n- "Zero downtime"\n\n**Persona:** "Fine here"\n- "Also fine"\n'),
    ['smart crm', 'zero downtime']
  );
  assert.deepEqual(
    extractNeverSay('- **Never say:** "Smart CRM" or "Intelligent CRM" (vague, "not this")\n- **Always say:** "AI-native"'),
    ['smart crm', 'intelligent crm']
  );
});

test('a term matches its word forms, spacing, and other multipliers, and nothing longer', () => {
  const hits = (term, text) => [...text.matchAll(compileTerm(term))].length > 0;
  assert.ok(hits('leverage', 'Leveraging data'));
  assert.ok(hits('best-in-class', 'best in class'));
  assert.ok(hits('10x your pipeline', '3x your pipeline'));
  assert.ok(!hits('simple', 'a simpler tool'));
  assert.ok(!hits('solution', 'fast resolution'));
});

const scan = (line) =>
  scanContent(line, [{ word: 'synergy', re: compileTerm('synergy') }]).map((v) => v.message ?? v.word);

test('quotes, competitors, and tables no longer exempt a banned word', () => {
  assert.deepEqual(scan('"We bring synergy to your team."'), ['synergy']);
  assert.deepEqual(scan('Unlike a competitor, we bring synergy.'), ['synergy']);
  assert.deepEqual(scan('| Why | We bring synergy. |'), ['synergy']);
  assert.deepEqual(scan("Don't wait. We bring synergy."), ['synergy']);
});

test('stating the rule is still allowed', () => {
  assert.deepEqual(scan('Say "combines," never "synergy."'), []);
  assert.deepEqual(scan('- Don\'t say "real synergy" to a buyer.'), []);
  assert.deepEqual(scan('### Language to avoid\n- "Synergy" (filler)'), []);
});

test('lint-allow covers a stated number of uses and needs a reason', () => {
  assert.deepEqual(scan('They promised synergy. <!-- lint-allow: synergy -- quotes a buyer -->'), []);
  assert.deepEqual(scan('Synergy and synergy. <!-- lint-allow: synergy -- quotes a buyer -->'), ['synergy']);
  assert.deepEqual(scan('Synergy and synergy. <!-- lint-allow: synergy x2 -- quotes a buyer -->'), []);
  assert.match(scan('They promised synergy. <!-- lint-allow: synergy -->')[0], /needs a reason/);
  assert.match(scan('Nothing here. <!-- lint-allow: synergy -- old -->')[0], /covers more than this line uses/);
});
