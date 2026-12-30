const { convert } = require('../src/exchange');

test('converting with a fixed rate', async () => {
  expect(await convert(10, 'EUR', async () => 0.5)).toBe(5);
});

test('rounding to cents', async () => {
  expect(await convert(9.99, 'EUR', async () => 0.333)).toBe(3.33);
});

test('a service that is down', async () => {
  const down = async () => {
    throw new Error('503');
  };
  await expect(convert(10, 'EUR', down)).rejects.toThrow('503');
});

test('converting to pounds', async () => {
  expect(await convert(100, 'GBP')).toBe(58);
});
