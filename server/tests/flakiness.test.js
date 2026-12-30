import { expect, test } from 'vitest';
import { decide, scoreOf } from '../src/flakiness.js';

const settings = { threshold: 0.1, releaseAfter: 3 };
const start = new Date('2026-01-01');

// "PPF" is oldest to newest: P passed, F flaky, X failed
const history = (letters) =>
  [...letters]
    .map((letter, index) => ({
      outcome: { P: 'passed', F: 'flaky', X: 'failed' }[letter],
      createdAt: new Date(start.getTime() + (index + 1) * 1000),
    }))
    .reverse();

test('the score is flaky runs divided by runs', () => {
  expect(scoreOf(history('PPPF'))).toEqual({ runs: 4, flakyRuns: 1, score: 0.25 });
  expect(scoreOf([]).score).toBe(0);
});

test('only the last 50 runs count', () => {
  expect(scoreOf(history('F'.repeat(10) + 'P'.repeat(50))).score).toBe(0);
});

test.each([
  ['PPPPF', 'quarantine'],
  ['PPF', null], // too few runs to say anything
  ['PPPPFP', null], // it passed just now
  ['PPPPPX', null], // a real failure is not flaky
  ['P'.repeat(19) + 'F', null], // below the threshold
])('%s leads to %s', (letters, expected) => {
  expect(decide({ quarantinedAt: null }, history(letters), settings)).toBe(expected);
});

test.each([
  ['FPPP', 'release'],
  ['FPPPFPP', null],
  ['FPP', null],
])('in quarantine, %s leads to %s', (letters, expected) => {
  expect(decide({ quarantinedAt: start }, history(letters), settings)).toBe(expected);
});

test('passes from before the quarantine do not count', () => {
  const quarantinedAt = new Date(start.getTime() + 3000);
  expect(decide({ quarantinedAt }, history('PPPPP'), settings)).toBeNull();
});
