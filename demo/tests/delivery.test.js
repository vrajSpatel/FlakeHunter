const { labelDate, deliveryDate, shippingCost } = require('../src/delivery');

test('the label shows the day', () => {
  expect(labelDate(new Date('2026-03-14T12:00:00Z'))).toBe('2026-03-14');
});

test("today's label", () => {
  const today = String(new Date().getDate()).padStart(2, '0');
  expect(labelDate(new Date()).slice(8)).toBe(today);
});

test.each([
  ['Monday', '2026-03-09', 1, '2026-03-10'],
  ['Friday', '2026-03-13', 1, '2026-03-16'],
  ['Thursday, two days', '2026-03-12', 2, '2026-03-16'],
  ['the end of a month', '2026-03-31', 1, '2026-04-01'],
])('ordered on %s', (_, placed, days, expected) => {
  expect(labelDate(deliveryDate(new Date(`${placed}T12:00:00Z`), days))).toBe(expected);
});

test.each([
  [0.5, 5],
  [1, 5],
  [11, 30],
])('%p kg costs %p', (weight, cost) => {
  expect(shippingCost(weight)).toBe(cost);
});

test('no weight', () => {
  expect(() => shippingCost(0)).toThrow('positive');
});
