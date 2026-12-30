const { settings, formatPrice, withTax } = require('../src/settings');

test('prices in the default currency', () => {
  expect(formatPrice(12.5)).toBe('$12.50');
});

test('prices in euros', () => {
  settings.currency = 'EUR';
  expect(formatPrice(12.5)).toBe('€12.50');
});

test.each([
  [100, 115],
  [9.99, 11.49],
])('%p with tax is %p', (amount, expected) => {
  expect(withTax(amount)).toBe(expected);
});
