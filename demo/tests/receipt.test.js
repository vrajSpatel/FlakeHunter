const { printReceipt } = require('../src/receipt');

const items = [
  { name: 'Mug', price: 12 },
  { name: 'Sticker', price: 1.5 },
];

test('the total is on the receipt', () => {
  expect(printReceipt(items)).toContain('13.50');
});

test('an empty receipt', () => {
  expect(printReceipt([])).toContain('0.00');
});

test('asking for feedback', () => {
  expect(printReceipt(items, true)).toContain('feedback');
});

test('the whole receipt', () => {
  expect(printReceipt(items)).toMatchSnapshot();
});
