import { useCallback, useEffect, useState } from 'react';
import Quarantine from './Quarantine.jsx';
import TestList from './TestList.jsx';
import Trend from './Trend.jsx';

async function load(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`The server answered ${res.status}`);
  return res.json();
}

function formatSeconds(seconds) {
  return seconds < 90 ? `${Math.round(seconds)} s` : `${(seconds / 60).toFixed(1)} min`;
}

function Stat({ label, value }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-2xl font-semibold">{value}</dd>
    </div>
  );
}

function Section({ title, hint, children }) {
  return (
    <section className="mt-10">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mb-3 text-sm text-muted">{hint}</p>
      {children}
    </section>
  );
}

export default function App() {
  const [repos, setRepos] = useState(null);
  const [repoId, setRepoId] = useState(null);
  const [repo, setRepo] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    load('/api/repos')
      .then((list) => {
        setRepos(list);
        setRepoId(list[0]?.id ?? null);
      })
      .catch((err) => setError(err.message));
  }, []);

  const reload = useCallback(() => {
    if (!repoId) return;
    load(`/api/repos/${repoId}`)
      .then(setRepo)
      .catch((err) => setError(err.message));
  }, [repoId]);
  useEffect(reload, [reload]);

  const quarantined = repo?.tests.filter((test) => test.quarantinedAt) ?? [];

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">FlakeHunter</h1>
        {repos?.length > 0 && (
          <select
            aria-label="Repository"
            value={repoId}
            onChange={(e) => setRepoId(Number(e.target.value))}
            className="rounded border border-line bg-white px-3 py-1.5"
          >
            {repos.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        )}
      </header>

      {error && <p className="mt-6 text-failed">{error}</p>}
      {repos?.length === 0 && <p className="mt-6 text-muted">No repository yet. Add one with npm run add-repo.</p>}

      {repo && (
        <>
          <dl className="mt-8 grid grid-cols-2 gap-6 border-y border-line py-5 sm:grid-cols-4">
            <Stat label="Tests" value={repo.testCount} />
            <Stat label="Flaky in the last 50 runs" value={repo.tests.filter((test) => test.flakyRuns > 0).length} />
            <Stat label="In quarantine" value={quarantined.length} />
            <Stat label="Spent on reruns" value={formatSeconds(repo.rerunSeconds)} />
          </dl>

          <Section title="Flaky tests per run" hint={`The last ${repo.runs.length} of ${repo.runCount} runs, oldest on the left`}>
            <Trend runs={repo.runs} />
          </Section>
          <Section title="Flakiest tests" hint="Share of the last 50 runs in which the test failed and then passed on the same code">
            <TestList tests={repo.tests} />
          </Section>
          <Section title="Quarantine" hint="These tests still run and are reported, but can't block a build">
            <Quarantine quarantined={quarantined} tests={repo.tests} onChange={reload} />
          </Section>
        </>
      )}
    </main>
  );
}
