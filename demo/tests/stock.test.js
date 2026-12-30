const { setTimeout: sleep } = require('node:timers/promises');
const { Stock } = require('../src/stock');

test('reserving takes one', async () => {
  const stock = new Stock({ mug: 2 });
  await stock.reserve('mug', 'Ana');
  expect(stock.levels.mug).toBe(1);
});

test('nothing left', async () => {
  await expect(new Stock({ mug: 0 }).reserve('mug', 'Ana')).rejects.toThrow('Out of stock');
});

test('restocking', async () => {
  const stock = new Stock({ mug: 1 });
  await stock.restock('mug', 5);
  expect(stock.levels.mug).toBe(6);
});

test('restocking a new product', async () => {
  const stock = new Stock({});
  await stock.restock('cap', 3);
  expect(stock.levels.cap).toBe(3);
});

test('two customers and one mug: only one gets it', async () => {
  const stock = new Stock({ mug: 1 });
  await Promise.allSettled([stock.reserve('mug', 'Ana'), stock.reserve('mug', 'Ben')]);
  expect(stock.log).toHaveLength(1);
});

test('customers are logged in order', async () => {
  const stock = new Stock({ mug: 5 });
  const ana = stock.reserve('mug', 'Ana');
  await sleep(6);
  await Promise.all([ana, stock.reserve('mug', 'Ben')]);
  expect(stock.log).toEqual(['Ana', 'Ben']);
});
