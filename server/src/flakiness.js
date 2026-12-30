export const WINDOW = 50; // runs that count for the score
const MIN_RUNS = 5; // one flaky result in the first two runs says nothing yet

// `history` is newest first: [{ outcome, createdAt }], without skipped runs.
export function scoreOf(history) {
  const recent = history.slice(0, WINDOW);
  const flakyRuns = recent.filter(({ outcome }) => outcome === 'flaky').length;
  return { runs: recent.length, flakyRuns, score: recent.length ? flakyRuns / recent.length : 0 };
}

// What to do with a test after a run: 'quarantine', 'release' or null.
export function decide(test, history, { threshold, releaseAfter }) {
  if (test.quarantinedAt) {
    const sinceThen = history.filter(({ createdAt }) => createdAt > test.quarantinedAt);
    const lastBad = sinceThen.findIndex(({ outcome }) => outcome !== 'passed');
    const passesInARow = lastBad === -1 ? sinceThen.length : lastBad;
    return passesInARow >= releaseAfter ? 'release' : null;
  }
  // Only a test that was flaky just now, so a released test isn't sent back for its old results
  if (history[0]?.outcome !== 'flaky') return null;
  const { runs, score } = scoreOf(history);
  return runs >= MIN_RUNS && score >= threshold ? 'quarantine' : null;
}
