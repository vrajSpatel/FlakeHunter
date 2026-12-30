// Sends one run to the FlakeHunter server and returns its answer:
// { newFlaky: [test], quarantined: [test] }, where a test is { file, name }.
export async function uploadRun(url, token, run) {
  const response = await fetch(`${url.replace(/\/$/, '')}/api/runs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(run),
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`The FlakeHunter server answered ${response.status}: ${await response.text()}`);
  return response.json();
}
