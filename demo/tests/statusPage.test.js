const { startStatusPage } = require('../src/statusPage');

const PORT = 48123;

test('an open shop', async () => {
  const server = await startStatusPage(PORT, () => true);
  const res = await fetch(`http://127.0.0.1:${PORT}/status`);
  expect(await res.text()).toBe('open');
  await new Promise((resolve) => server.close(resolve));
});

test('a closed shop', async () => {
  const server = await startStatusPage(0, () => false);
  const res = await fetch(`http://127.0.0.1:${server.address().port}/status`);
  expect(await res.text()).toBe('closed');
  await new Promise((resolve) => server.close(resolve));
});

test('an unknown page', async () => {
  await startStatusPage(PORT, () => true);
  const res = await fetch(`http://127.0.0.1:${PORT}/nothing`);
  expect(res.status).toBe(404);
});
