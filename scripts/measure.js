// npm run measure -- [runs] [runs after each fix]
// Runs the demo suite many times, sends every run through the real action to the real server,
// then applies the fixes from demo/fixes one by one. The numbers end up in METRICS.md by hand.
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import path from 'node:path';
import { parseJUnit } from '../action/src/junit.js';

const PLANTED = [
  'a mail is sent',
  'a customer with one order',
  'prices in the default currency',
  'the order is mixed',
  "today's label",
  'customers are logged in order',
  'total of a few stickers',
  'converting to pounds',
  'an open shop',
  'the whole receipt',
];

const runs = Number(process.argv[2] ?? 50);
const runsPerFix = Number(process.argv[3] ?? 5);
const server = process.env.SERVER_URL ?? 'http://localhost:4300';
const root = path.resolve(import.meta.dirname, '..');
const demo = path.join(root, '.measure/demo');

// Work on a copy, because the fixes change the code
rmSync(path.join(root, '.measure'), { recursive: true, force: true });
mkdirSync(demo, { recursive: true });
for (const name of ['src', 'tests', 'package.json', 'jest.config.js']) {
  cpSync(path.join(root, 'demo', name), path.join(demo, name), { recursive: true });
}
symlinkSync(path.join(root, 'demo/node_modules'), path.join(demo, 'node_modules'), 'junction');

const repo = `demo-shop ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`;
const token = execFileSync('node', ['server/src/addRepo.js', repo], { cwd: root, encoding: 'utf8' }).trim();

let commits = 0;
function runBuild() {
  const started = Date.now();
  const jest = spawnSync('node', ['node_modules/jest/bin/jest.js'], { cwd: demo, stdio: 'ignore' });
  const testSeconds = (Date.now() - started) / 1000;
  const failedFirst = parseJUnit(readFileSync(path.join(demo, 'junit.xml'), 'utf8'))
    .filter((test) => test.outcome === 'failed')
    .map((test) => test.name);

  const actionStarted = Date.now();
  const action = spawnSync('node', ['action/dist/index.js'], {
    cwd: root,
    encoding: 'utf8',
    env: {
      ...process.env,
      INPUT_REPORT: 'junit.xml',
      'INPUT_WORKING-DIRECTORY': demo,
      'INPUT_SERVER-URL': server,
      INPUT_TOKEN: token,
      GITHUB_SHA: createHash('sha1').update(`${repo} ${commits++}`).digest('hex'),
      GITHUB_REF_NAME: 'main',
      GITHUB_REPOSITORY: 'demo/shop',
      GITHUB_OUTPUT: '',
    },
  });
  if (/Could not reach/.test(action.stdout)) throw new Error(action.stdout);
  const build = {
    redWithout: jest.status !== 0,
    redWith: action.status !== 0,
    failedFirst,
    testSeconds,
    actionSeconds: (Date.now() - actionStarted) / 1000,
  };
  console.log(`${commits}: ${failedFirst.length} failed, build is ${build.redWith ? 'red' : 'green'} with FlakeHunter`);
  if (build.redWith) console.log(action.stdout);
  return build;
}

async function flakyOnServer() {
  const repos = await (await fetch(`${server}/api/repos`)).json();
  const { id } = repos.find(({ name }) => name === repo);
  const { tests, rerunSeconds } = await (await fetch(`${server}/api/repos/${id}`)).json();
  return { names: tests.filter((test) => test.lastFlakyAt).map((test) => test.name), rerunSeconds };
}

const share = (builds, field) => `${builds.filter((build) => build[field]).length} of ${builds.length}`;
const average = (builds, field) => (builds.reduce((sum, build) => sum + build[field], 0) / builds.length).toFixed(1);

const before = Array.from({ length: runs }, runBuild);
const { names, rerunSeconds } = await flakyOnServer();

console.log(`\nRed builds without FlakeHunter: ${share(before, 'redWithout')}`);
console.log(`Red builds with FlakeHunter:    ${share(before, 'redWith')}`);
console.log(`Planted flaky tests found: ${PLANTED.filter((name) => names.includes(name)).length} of ${PLANTED.length}`);
console.log(`Missed: ${PLANTED.filter((name) => !names.includes(name)).join(', ') || 'none'}`);
console.log(`Wrongly flagged: ${names.filter((name) => !PLANTED.includes(name)).join(', ') || 'none'}`);
console.log(`Test step: ${average(before, 'testSeconds')} s. FlakeHunter step: ${average(before, 'actionSeconds')} s`);
console.log(`Spent on reruns in total: ${rerunSeconds.toFixed(0)} s\n`);

if (runsPerFix > 0) {
  for (const patch of readdirSync(path.join(root, 'demo/fixes')).sort()) {
    execFileSync('git', ['apply', `--directory=${path.relative(root, demo).replaceAll('\\', '/')}`, `demo/fixes/${patch}`], { cwd: root });
    const builds = Array.from({ length: runsPerFix }, runBuild);
    console.log(`After ${patch}: ${share(builds, 'redWithout')} builds with a failed test`);
  }
}
