const { placeOrder, cancelOrder, shipOrder, findOrders } = require('../src/orders');

test('a new order is open', () => {
  expect(placeOrder('Ana', 20).status).toBe('open');
});

test('order numbers go up', () => {
  const first = placeOrder('Ben', 5);
  expect(placeOrder('Ben', 5).number).toBe(first.number + 1);
});

test('a free order is fine', () => {
  expect(placeOrder('Cy', 0).total).toBe(0);
});

test('a negative total is not', () => {
  expect(() => placeOrder('Cy', -1)).toThrow('negative');
});

test('cancelling', () => {
  expect(cancelOrder(placeOrder('Dee', 9).number).status).toBe('cancelled');
});

test('shipping', () => {
  expect(shipOrder(placeOrder('Eli', 9).number).status).toBe('shipped');
});

test('a shipped order cannot be cancelled', () => {
  const { number } = placeOrder('Flo', 9);
  shipOrder(number);
  expect(() => cancelOrder(number)).toThrow('Already shipped');
});

test('an unknown order', () => {
  expect(() => cancelOrder(-1)).toThrow('No such order');
});

test('a customer with one order', () => {
  placeOrder('Gus', 15);
  expect(findOrders('Gus')).toHaveLength(1);
});

test('a customer with two orders', () => {
  placeOrder('Gus', 30);
  placeOrder('Gus', 45);
  expect(findOrders('Gus').length).toBeGreaterThanOrEqual(2);
});

test('a customer without orders', () => {
  expect(findOrders('Nobody')).toEqual([]);
});
