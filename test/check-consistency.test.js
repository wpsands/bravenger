import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, quarterWarnings } from '../scripts/check-consistency.js';

test('run passes on the shipped company brain', () => {
  assert.deepEqual(run().errors, []);
});

test('an ended quarter warns and a current one does not', () => {
  const goals = '## Current Quarter Priorities — Q4 2026\n';
  assert.deepEqual(quarterWarnings(goals, new Date('2026-12-31T12:00:00Z')), []);
  assert.match(quarterWarnings(goals, new Date('2027-01-01T12:00:00Z'))[0], /Q4 2026, which has ended/);
  assert.deepEqual(quarterWarnings('# No quarter here\n'), []);
});
