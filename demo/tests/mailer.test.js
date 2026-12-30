const { setTimeout: sleep } = require('node:timers/promises');
const { sendMail, sent } = require('../src/mailer');

test('a mail is sent', async () => {
  sendMail('ana@example.com', 'Welcome');
  await sleep(35);
  expect(sent).toContainEqual({ to: 'ana@example.com', subject: 'Welcome' });
});

test('waiting for the mail', async () => {
  await sendMail('ben@example.com', 'Your order');
  expect(sent).toContainEqual({ to: 'ben@example.com', subject: 'Your order' });
});

test.each(['', 'ana.example.com'])('refuses %p', (address) => {
  expect(() => sendMail(address, 'Hi')).toThrow('Not an email address');
});
