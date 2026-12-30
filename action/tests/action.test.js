import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { expect, test, vi } from 'vitest';
import { parseJUnit } from '../src/junit.js';
import { buildCommand, rerunFailures } from '../src/rerun.js';
import { uploadRun } from '../src/server.js';
import { classify, commentOnPullRequest, toMarkdown } from '../src/summary.js';

const failed = { file: 'a.test.js', name: 'adds', outcome: 'failed', seconds: 1 };
const passed = { ...failed, name: 'removes', outcome: 'passed' };

test('reads a Jest report', () => {
  const xml = `<testsuites><testsuite name="cart">
    <testcase name="adds &amp; saves" file="tests\\a.test.js" time="0.25"><failure>boom</failure></testcase>
    <testcase name="removes" file="tests\\a.test.js" time="0.1"/>
    <testcase name="later" file="tests\\a.test.js"><skipped/></testcase>
  </testsuite></testsuites>`;
  expect(parseJUnit(xml)).toEqual([
    { file: 'tests/a.test.js', name: 'adds & saves', outcome: 'failed', seconds: 0.25 },
    { file: 'tests/a.test.js', name: 'removes', outcome: 'passed', seconds: 0.1 },
    { file: 'tests/a.test.js', name: 'later', outcome: 'skipped', seconds: 0 },
  ]);
});

test('finds the file behind a pytest class name', () => {
  const cwd = mkdtempSync(path.join(os.tmpdir(), 'flakehunter-'));
  mkdirSync(path.join(cwd, 'tests'));
  writeFileSync(path.join(cwd, 'tests/test_cart.py'), '');
  const xml = '<testsuites><testsuite><testcase classname="tests.test_cart.TestTotals" name="test_sum"/></testsuite></testsuites>';
  expect(parseJUnit(xml, cwd)[0]).toMatchObject({ file: 'tests/test_cart.py', name: 'TestTotals::test_sum' });
});

test('reads nested suites, as Playwright writes them', () => {
  const xml = '<testsuites><testsuite><testsuite><testcase file="b.js" name="x"/></testsuite></testsuite></testsuites>';
  expect(parseJUnit(xml)).toHaveLength(1);
});

test('a test name stays one argument and is matched literally', () => {
  const command = buildCommand('npx jest {file} -t {pattern}', { file: 'a.test.js', name: 'costs $5 (tax)' }, 'r.xml');
  expect(command).toEqual(['npx', 'jest', 'a.test.js', '-t', '^costs \\$5 \\(tax\\)$']);
});

test.each([
  [['passed'], 'flaky', 2],
  [['failed', 'failed', 'passed'], 'flaky', 4],
  [['failed', 'failed', 'failed'], 'failed', 4],
])('reruns that end %j make the test %s', async (outcomes, outcome, attempts) => {
  const run = vi.fn(async () => outcomes.shift());
  const [first, second] = await rerunFailures([failed, passed], { framework: 'jest', retries: 3, cwd: '.' }, run);
  expect(first).toMatchObject({ outcome, attempts });
  expect(second).toMatchObject({ outcome: 'passed', attempts: 1 });
});

test('an unknown framework is an error', async () => {
  await expect(rerunFailures([failed], { framework: 'mocha', retries: 1 })).rejects.toThrow('mocha');
});

test('only real failures outside the quarantine block the build', () => {
  const broken = { ...failed, name: 'broken' };
  const known = { ...failed, name: 'known' };
  const shaky = { ...failed, name: 'shaky', outcome: 'flaky', attempts: 2 };
  const answer = { newFlaky: [shaky], quarantined: [known] };

  const summary = classify([broken, known, shaky, passed], answer);
  expect(summary.failed).toEqual([broken]);
  expect(summary.quarantined).toEqual([known]);

  const markdown = toMarkdown(summary);
  expect(markdown).toContain('1 real failure\n');
  expect(markdown).toContain('`a.test.js > shaky`, passed on try 2 (first time seen)');
});

test('the comment is updated, not repeated', async () => {
  const issues = { listComments: {}, createComment: vi.fn(), updateComment: vi.fn() };
  const octokit = { rest: { issues }, paginate: async () => [{ id: 7, body: 'Nice work' }] };
  const place = { owner: 'o', repo: 'r', number: 3 };
  const body = toMarkdown({ failed: [], quarantined: [], flaky: [] });

  await commentOnPullRequest(octokit, place, body);
  expect(issues.createComment).toHaveBeenCalledOnce();

  octokit.paginate = async () => [{ id: 7, body: 'Nice work' }, { id: 8, body }];
  await commentOnPullRequest(octokit, place, body);
  expect(issues.createComment).toHaveBeenCalledOnce();
  expect(issues.updateComment).toHaveBeenCalledWith({ owner: 'o', repo: 'r', comment_id: 8, body });
});

test('a wrong token is reported', async () => {
  const server = createServer((req, res) => res.writeHead(401).end('Unknown token')).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  await expect(uploadRun(`http://127.0.0.1:${server.address().port}`, 'nope', {})).rejects.toThrow('401');
  server.close();
});
