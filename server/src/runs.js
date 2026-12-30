import { db } from './db.js';
import { decide, WINDOW } from './flakiness.js';

const settings = {
  threshold: Number(process.env.THRESHOLD || 0.05),
  releaseAfter: Number(process.env.RELEASE_AFTER || 20),
};

// The newest results of every test of a repository, as a Map of test id to history.
export async function loadHistories(repoId, client = db) {
  const rows = await client.$queryRaw`
    SELECT "testId", outcome, attempts, seconds, commit, "createdAt" FROM (
      SELECT result."testId", result.outcome::text, result.attempts, result.seconds, run.commit, run."createdAt",
             row_number() OVER (PARTITION BY result."testId" ORDER BY result.id DESC) AS position
      FROM "Result" result JOIN "Run" run ON run.id = result."runId"
      WHERE run."repoId" = ${repoId} AND result.outcome <> 'skipped'
    ) newest
    WHERE position <= ${WINDOW} ORDER BY position`;
  return Map.groupBy(rows, (row) => row.testId);
}

// Stores one run, then updates the quarantine list.
export async function recordRun(repo, { branch, commit, tests }) {
  const repoId = repo.id;
  return db.$transaction(async (tx) => {
    // Two CI jobs of one repository can upload at the same time: take turns
    await tx.$queryRaw`SELECT id FROM "Repo" WHERE id = ${repoId} FOR UPDATE`;

    await tx.test.createMany({ data: tests.map(({ file, name }) => ({ repoId, file, name })), skipDuplicates: true });
    const known = await tx.test.findMany({ where: { repoId } });
    const byKey = new Map(known.map((test) => [`${test.file}\n${test.name}`, test]));
    const testOf = ({ file, name }) => byKey.get(`${file}\n${name}`);

    const run = await tx.run.create({
      data: { repoId, branch, commit, rerunSeconds: tests.reduce((sum, test) => sum + test.rerunSeconds, 0) },
    });
    await tx.result.createMany({
      data: tests.map((test) => ({
        runId: run.id,
        testId: testOf(test).id,
        outcome: test.outcome,
        attempts: test.attempts,
        seconds: test.seconds,
      })),
      skipDuplicates: true, // the same name twice in one file
    });

    const flaky = tests.filter((test) => test.outcome === 'flaky').map(testOf);
    const newFlaky = flaky.filter((test) => !test.lastFlakyAt);
    await tx.test.updateMany({
      where: { id: { in: flaky.map((test) => test.id) } },
      data: { lastFlakyAt: run.createdAt },
    });

    const histories = await loadHistories(repoId, tx);
    for (const test of known) {
      const action = decide(test, histories.get(test.id) ?? [], settings);
      if (!action) continue;
      const change =
        action === 'quarantine'
          ? { quarantinedAt: run.createdAt, quarantinedBy: 'FlakeHunter' }
          : { quarantinedAt: null, quarantinedBy: null };
      await tx.test.update({ where: { id: test.id }, data: change });
    }

    const quarantined = await tx.test.findMany({ where: { repoId, quarantinedAt: { not: null } } });
    const pick = ({ file, name }) => ({ file, name });
    return { newFlaky: newFlaky.map(pick), quarantined: quarantined.map(pick) };
  });
}
