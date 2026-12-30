// Height as well as color, so the strip also works without seeing the colors
const looks = {
  passed: 'h-2 bg-passed',
  flaky: 'h-5 bg-flaky',
  failed: 'h-7 bg-failed',
};

function Strip({ history }) {
  return (
    <div className="flex h-7 items-end gap-0.5" role="img" aria-label={`Last ${history.length} runs, oldest first`}>
      {history.map((run, index) => (
        <span
          key={index}
          title={`${run.commit.slice(0, 7)}: ${run.outcome}${run.attempts > 1 ? ` after ${run.attempts} tries` : ''}`}
          className={`w-1.5 ${looks[run.outcome]}`}
        />
      ))}
    </div>
  );
}

export default function TestList({ tests }) {
  if (tests.length === 0) return <p className="rounded border border-line bg-white p-6 text-muted">No flaky tests.</p>;

  return (
    <>
      <ul className="mb-3 flex gap-5 text-sm text-muted">
        {Object.entries(looks).map(([outcome, look]) => (
          <li key={outcome} className="flex items-end gap-1.5">
            <span className={`w-1.5 ${look}`} />
            {outcome}
          </li>
        ))}
      </ul>
      <ul className="divide-y divide-line rounded border border-line bg-white">
        {tests.map((test) => (
          <li key={test.id} className="grid items-center gap-x-6 gap-y-2 px-4 py-3 md:grid-cols-[1fr_auto_4rem]">
            <div className="min-w-0">
              <p className="font-medium">{test.name}</p>
              <p className="text-sm text-muted">
                {test.file}
                {test.lastFlakyAt && `, last flaky ${new Date(test.lastFlakyAt).toLocaleDateString()}`}
              </p>
            </div>
            <Strip history={test.history} />
            <p className="text-lg font-semibold tabular-nums md:text-right">{Math.round(test.score * 100)}%</p>
          </li>
        ))}
      </ul>
    </>
  );
}
