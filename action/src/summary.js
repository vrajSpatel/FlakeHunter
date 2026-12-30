const MARKER = '<!-- flakehunter -->';

const key = ({ file, name }) => `${file} > ${name}`;

// Sorts the results into what the build, the comment and the outputs need.
export function classify(results, { newFlaky, quarantined }) {
  const onList = new Set(quarantined.map(key));
  const isNew = new Set(newFlaky.map(key));
  return {
    failed: results.filter((test) => test.outcome === 'failed' && !onList.has(key(test))),
    quarantined: results.filter((test) => test.outcome === 'failed' && onList.has(key(test))),
    flaky: results.filter((test) => test.outcome === 'flaky').map((test) => ({ ...test, isNew: isNew.has(key(test)) })),
  };
}

function section(title, tests, note = () => '') {
  if (tests.length === 0) return '';
  const lines = tests.map((test) => `- \`${key(test).replaceAll('`', "'")}\`${note(test)}`);
  return `\n**${title}**\n\n${lines.join('\n')}\n`;
}

export function toMarkdown({ failed, quarantined, flaky }) {
  const verdict = failed.length
    ? `${failed.length} real ${failed.length === 1 ? 'failure' : 'failures'}`
    : 'No real failures';
  return (
    `${MARKER}\n### FlakeHunter: ${verdict}\n` +
    section('Real failures: failed every time', failed) +
    section('Flaky: failed, then passed on the same code', flaky, (test) =>
      `, passed on try ${test.attempts}${test.isNew ? ' (first time seen)' : ''}`,
    ) +
    section('Quarantined: failed, but does not block this build', quarantined)
  );
}

// Updates the comment of an earlier run, so a pull request never collects a pile of them.
export async function commentOnPullRequest(octokit, { owner, repo, number }, body) {
  const comments = await octokit.paginate(octokit.rest.issues.listComments, { owner, repo, issue_number: number });
  const existing = comments.find((comment) => comment.body?.includes(MARKER));
  if (existing) {
    await octokit.rest.issues.updateComment({ owner, repo, comment_id: existing.id, body });
  } else {
    await octokit.rest.issues.createComment({ owner, repo, issue_number: number, body });
  }
}
