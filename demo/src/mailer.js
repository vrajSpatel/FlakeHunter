const sent = [];

// Sends in the background, usually within 40 ms
function sendMail(to, subject) {
  if (!to.includes('@')) throw new Error('Not an email address');
  return new Promise((resolve) => {
    setTimeout(() => {
      sent.push({ to, subject });
      resolve();
    }, 5 + Math.random() * 35);
  });
}

module.exports = { sendMail, sent };
