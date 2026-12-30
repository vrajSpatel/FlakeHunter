import { readFileSync } from 'node:fs';
import path from 'node:path';
import * as core from '@actions/core';
import * as github from '@actions/github';
import { parseJUnit } from './junit.js';
import { rerunFailures } from './rerun.js';
import { uploadRun } from './server.js';
import { classify, commentOnPullRequest, toMarkdown } from './summary.js';

async function main() {
  const { context } = github;
  const pullRequest = context.payload.pull_request;
  const cwd = core.getInput('working-directory') || '.';
  const xml = readFileSync(path.join(cwd, core.getInput('report', { required: true })), 'utf8');

  const results = await rerunFailures(parseJUnit(xml, cwd), {
    framework: core.getInput('framework') || 'jest',
    command: core.getInput('rerun-command'),
    retries: Number(core.getInput('retries') || 3),
    cwd,
  });

  let answer = { newFlaky: [], quarantined: [] };
  const url = core.getInput('server-url');
  if (url) {
    try {
      answer = await uploadRun(url, core.getInput('token'), {
        branch: process.env.GITHUB_HEAD_REF || process.env.GITHUB_REF_NAME || 'main',
        commit: pullRequest?.head.sha ?? context.sha,
        tests: results,
      });
    } catch (error) {
      // Without the list every failure blocks, which is the safe side
      core.warning(`Could not reach the FlakeHunter server, so nothing is quarantined. ${error.message}`);
    }
  }

  const summary = classify(results, answer);
  const markdown = toMarkdown(summary);
  core.info(markdown);
  if (process.env.GITHUB_STEP_SUMMARY) await core.summary.addRaw(markdown).write();
  if (pullRequest) {
    const octokit = github.getOctokit(core.getInput('github-token'));
    await commentOnPullRequest(octokit, { ...context.repo, number: pullRequest.number }, markdown).catch((error) =>
      core.warning(`Could not comment on the pull request: ${error.message}`),
    );
  }

  core.setOutput('flaky', summary.flaky.length);
  core.setOutput('failed', summary.failed.length);
  if (summary.failed.length) core.setFailed(`${summary.failed.length} tests failed every time`);
}

main().catch((error) => core.setFailed(error.message));
