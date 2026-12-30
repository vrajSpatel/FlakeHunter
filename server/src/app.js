import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { z } from 'zod';
import { db } from './db.js';
import { scoreOf } from './flakiness.js';
import { loadHistories, recordRun } from './runs.js';

export const hashToken = (token) => createHash('sha256').update(token).digest('hex');

const runSchema = z.object({
  branch: z.string().min(1).max(250),
  commit: z.string().min(1).max(64),
  tests: z
    .array(
      z.object({
        file: z.string().max(500),
        name: z.string().min(1).max(1000),
        outcome: z.enum(['passed', 'flaky', 'failed', 'skipped']),
        attempts: z.number().int().min(1),
        seconds: z.number().min(0),
        rerunSeconds: z.number().min(0),
      }),
    )
    .max(20_000),
});
const quarantineSchema = z.object({ by: z.string().trim().min(1).max(100) });
const id = z.coerce.number().int().positive().max(2_147_483_647);

// Finds the repository that belongs to the token
async function requireToken(req, res, next) {
  const token = req.get('Authorization')?.replace(/^Bearer /, '');
  req.repo = token && (await db.repo.findUnique({ where: { tokenHash: hashToken(token) } }));
  if (!req.repo) return res.status(401).json({ error: 'Unknown token' });
  next();
}

export function createApp() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // From the action
  app.post('/api/runs', requireToken, async (req, res) => {
    res.status(201).json(await recordRun(req.repo, runSchema.parse(req.body)));
  });

  // For the dashboard
  app.get('/api/repos', async (req, res) => {
    res.json(await db.repo.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } }));
  });

  app.get('/api/repos/:id', async (req, res) => {
    const repoId = id.parse(req.params.id);
    const repo = await db.repo.findUnique({ where: { id: repoId }, select: { id: true, name: true } });
    if (!repo) return res.status(404).json({ error: 'Not found' });

    const [runs, counts, tests, histories, total] = await Promise.all([
      db.run.findMany({ where: { repoId }, orderBy: { id: 'desc' }, take: 100 }),
      db.result.groupBy({
        by: ['runId', 'outcome'],
        where: { run: { repoId }, outcome: { in: ['flaky', 'failed'] } },
        _count: true,
      }),
      db.test.findMany({ where: { repoId } }),
      loadHistories(repoId),
      db.run.aggregate({ where: { repoId }, _sum: { rerunSeconds: true }, _count: true }),
    ]);

    const count = new Map(counts.map((row) => [`${row.runId} ${row.outcome}`, row._count]));
    res.json({
      ...repo,
      testCount: tests.length,
      runCount: total._count,
      rerunSeconds: total._sum.rerunSeconds ?? 0,
      runs: runs.reverse().map((run) => ({
        id: run.id,
        commit: run.commit,
        createdAt: run.createdAt,
        flaky: count.get(`${run.id} flaky`) ?? 0,
        failed: count.get(`${run.id} failed`) ?? 0,
      })),
      // Tests that always passed are only counted, not listed
      tests: tests
        .map((test) => {
          const history = histories.get(test.id) ?? [];
          return { ...test, ...scoreOf(history), history: history.toReversed() };
        })
        .filter((test) => test.quarantinedAt || test.history.some(({ outcome }) => outcome !== 'passed'))
        .sort((a, b) => b.score - a.score),
    });
  });

  async function setQuarantine(req, res, data) {
    const { count } = await db.test.updateMany({ where: { id: id.parse(req.params.id), repoId: req.repo.id }, data });
    if (count === 0) return res.status(404).json({ error: 'Not found' });
    res.sendStatus(204);
  }
  app.put('/api/tests/:id/quarantine', requireToken, (req, res) =>
    setQuarantine(req, res, { quarantinedAt: new Date(), quarantinedBy: quarantineSchema.parse(req.body).by }),
  );
  app.delete('/api/tests/:id/quarantine', requireToken, (req, res) =>
    setQuarantine(req, res, { quarantinedAt: null, quarantinedBy: null }),
  );

  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
  app.use(express.static(fileURLToPath(new URL('../../dashboard/dist', import.meta.url))));

  // Express knows an error handler by its four parameters
  app.use((err, req, res, _next) => {
    if (err instanceof z.ZodError) return res.status(400).json({ error: z.prettifyError(err) });
    if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ error: err.message });
    console.error(err);
    res.status(500).json({ error: 'Something went wrong' });
  });
  return app;
}
