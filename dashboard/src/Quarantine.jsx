import { useState } from 'react';

const field = 'rounded border border-line bg-white px-3 py-1.5';

// Anyone can look. Changing the list needs the repository's token.
export default function Quarantine({ quarantined, tests, onChange }) {
  const [token, setToken] = useState('');
  const [error, setError] = useState('');

  async function change(testId, method, body) {
    setError('');
    const res = await fetch(`/api/tests/${testId}/quarantine`, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: body && JSON.stringify(body),
    });
    if (res.ok) onChange();
    else setError((await res.json()).error);
  }

  function add(event) {
    event.preventDefault();
    const { test, by } = Object.fromEntries(new FormData(event.target));
    change(test, 'PUT', { by });
  }

  const free = tests.filter((test) => !test.quarantinedAt);
  return (
    <div className="rounded border border-line bg-white">
      <ul className="divide-y divide-line">
        {quarantined.length === 0 && <li className="p-4 text-muted">Nothing in quarantine.</li>}
        {quarantined.map((test) => (
          <li key={test.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div>
              <p className="font-medium">{test.name}</p>
              <p className="text-sm text-muted">
                Added by {test.quarantinedBy} on {new Date(test.quarantinedAt).toLocaleString()}
              </p>
            </div>
            {token && (
              <button onClick={() => change(test.id, 'DELETE')} className="font-medium text-accent hover:underline">
                Release
              </button>
            )}
          </li>
        ))}
      </ul>

      <details className="border-t border-line px-4 py-3">
        <summary className="cursor-pointer text-accent">Change the list</summary>
        <form onSubmit={add} className="mt-3 flex flex-wrap items-center gap-2">
          <input
            type="password"
            aria-label="Repository token"
            placeholder="Repository token"
            autoComplete="off"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            required
            className={field}
          />
          {free.length > 0 && (
            <>
              <select name="test" aria-label="Test" className={`${field} max-w-xs`}>
                {free.map((test) => (
                  <option key={test.id} value={test.id}>
                    {test.name}
                  </option>
                ))}
              </select>
              <input name="by" aria-label="Your name" placeholder="Your name" required className={field} />
              <button className="rounded bg-accent px-4 py-1.5 font-medium text-white">Quarantine</button>
            </>
          )}
        </form>
        {error && <p className="mt-2 text-failed">{error}</p>}
      </details>
    </div>
  );
}
