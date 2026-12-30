import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { beforeEach, expect, test } from 'vitest';
import { createApp, hashToken } from '../src/app.js';
import { db } from '../src/db.js';

const app = createApp();
let token;
let repo;

beforeEach(async () => {
  token = randomUUID();
  repo = await db.repo.create({ data: { name: `test/${token}`, tokenHash: hashToken(token) } });
  return () => db.repo.delete({ where: { id: repo.id } });
});

const result = (name, outcome) => ({ file: 'cart.test.js', name, outcome, attempts: 1, seconds: 0.1, rerunSeconds: 2 });
const upload = (...tests) =>
  request(app)
    .post('/api/runs')
    .set('Authorization', `Bearer ${token}`)
    .send({ branch: 'main', commit: 'abc123', tests });
const overview = async () => (await request(app).get(`/api/repos/${repo.id}`)).body;

test('a flaky test is new once, then goes into quarantine', async () => {
  const first = await upload(result('adds', 'flaky'), result('removes', 'passed'));
  expect(first.status).toBe(201);
  expect(first.body).toEqual({ newFlaky: [{ file: 'cart.test.js', name: 'adds' }], quarantined: [] });

  let last;
  for (let i = 0; i < 4; i++) last = await upload(result('adds', 'flaky'), result('removes', 'passed'));
  expect(last.body).toEqual({ newFlaky: [], quarantined: [{ file: 'cart.test.js', name: 'adds' }] });

  const { tests, testCount, rerunSeconds, runs } = await overview();
  expect(tests).toHaveLength(1);
  expect(tests[0]).toMatchObject({ name: 'adds', score: 1, flakyRuns: 5, quarantinedBy: 'FlakeHunter' });
  expect(testCount).toBe(2);
  expect(rerunSeconds).toBe(20);
  expect(runs.map((run) => run.flaky)).toEqual([1, 1, 1, 1, 1]);
});

test('a person can quarantine and release a test', async () => {
  await upload(result('adds', 'failed'));
  const { tests } = await overview();
  const url = `/api/tests/${tests[0].id}/quarantine`;
  const auth = { Authorization: `Bearer ${token}` };

  expect((await request(app).put(url).set(auth).send({ by: 'Vraj' })).status).toBe(204);
  expect((await overview()).tests[0].quarantinedBy).toBe('Vraj');
  expect((await request(app).delete(url).set(auth)).status).toBe(204);
  expect((await overview()).tests[0].quarantinedBy).toBeNull();
});

test('a token only opens its own repository', async () => {
  await upload(result('adds', 'failed'));
  const { tests } = await overview();
  const other = randomUUID();
  const otherRepo = await db.repo.create({ data: { name: `test/${other}`, tokenHash: hashToken(other) } });

  const url = `/api/tests/${tests[0].id}/quarantine`;
  const res = await request(app).put(url).set('Authorization', `Bearer ${other}`).send({ by: 'Eve' });
  await db.repo.delete({ where: { id: otherRepo.id } });

  expect(res.status).toBe(404);
  expect((await request(app).put(url).send({ by: 'Eve' })).status).toBe(401);
});

test('bad input is refused', async () => {
  expect((await upload(result('adds', 'maybe'))).status).toBe(400);
  expect((await request(app).get('/api/repos/abc')).status).toBe(400);
  expect((await request(app).get('/api/repos/999999999')).status).toBe(404);
});

test('two uploads at the same time are both stored', async () => {
  const answers = await Promise.all([upload(result('adds', 'flaky')), upload(result('adds', 'flaky'))]);
  expect(answers.map((res) => res.status)).toEqual([201, 201]);
  expect(answers.flatMap((res) => res.body.newFlaky)).toHaveLength(1);
  expect((await overview()).runCount).toBe(2);
});
