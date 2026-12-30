import { existsSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { exec } from '@actions/exec';
import { parseJUnit } from './junit.js';

const COMMANDS = {
  jest: 'npx jest {file} -t {pattern} --ci --reporters=jest-junit',
  pytest: 'python -m pytest {file}::{name} --junitxml={report}',
};

// The placeholders are filled in after splitting, so a test name with spaces stays one argument
export function buildCommand(template, { file, name }, report) {
  const pattern = `^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`;
  const values = { file, name, pattern, report };
  return template.split(' ').map((part) => part.replace(/\{(\w+)\}/g, (whole, key) => values[key] ?? whole));
}

async function runOnce(test, template, cwd) {
  const report = path.join(os.tmpdir(), `flakehunter-${process.pid}.xml`);
  const [program, ...args] = buildCommand(template, test, report);
  await exec(program, args, {
    cwd,
    silent: true,
    ignoreReturnCode: true,
    env: { ...process.env, JEST_JUNIT_OUTPUT_FILE: report, JEST_JUNIT_ADD_FILE_ATTRIBUTE: 'true' },
  });
  // The report decides, not the exit code: Jest also exits with 0 when no test matched the name
  if (!existsSync(report)) return 'failed';
  const again = parseJUnit(readFileSync(report, 'utf8'), cwd).find((t) => t.name === test.name);
  rmSync(report);
  return again?.outcome === 'passed' ? 'passed' : 'failed';
}

// Reruns every failed test on its own until it passes or the retries are used up.
// Passed after failing on the same code: flaky. Never passed: a real failure.
export async function rerunFailures(tests, { framework, command, retries, cwd }, run = runOnce) {
  const template = command || COMMANDS[framework];
  if (!template) throw new Error(`Unknown framework "${framework}". Use jest, pytest or rerun-command.`);

  const results = [];
  for (const test of tests) {
    if (test.outcome !== 'failed') {
      results.push({ ...test, attempts: 1, rerunSeconds: 0 });
      continue;
    }
    const started = Date.now();
    let attempts = 1;
    let outcome = 'failed';
    while (outcome === 'failed' && attempts <= retries) {
      attempts++;
      if ((await run(test, template, cwd)) === 'passed') outcome = 'flaky';
    }
    results.push({ ...test, outcome, attempts, rerunSeconds: (Date.now() - started) / 1000 });
  }
  return results;
}
