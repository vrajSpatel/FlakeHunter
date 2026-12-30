// One receipt in five also asks for feedback
const askForFeedback = () => Math.random() < 0.2;

function printReceipt(items, ask = askForFeedback()) {
  const lines = items.map(({ name, price }) => `${name.padEnd(12)}${price.toFixed(2).padStart(8)}`);
  const total = items.reduce((sum, { price }) => sum + price, 0);
  lines.push('-'.repeat(20), `${'Total'.padEnd(12)}${total.toFixed(2).padStart(8)}`);
  if (ask) lines.push('How did we do? shop.example/feedback');
  return lines.join('\n');
}

module.exports = { printReceipt };
