const { Cart } = require('../src/cart');

const mug = { id: 'mug', price: 12 };
const sticker = { id: 'sticker', price: 0.1 };

test('a new cart is empty', () => {
  expect(new Cart().count).toBe(0);
});

test('adding a product', () => {
  const cart = new Cart();
  cart.add(mug);
  expect(cart.count).toBe(1);
});

test('adding a product twice', () => {
  const cart = new Cart();
  cart.add(mug);
  cart.add(mug, 2);
  expect(cart.count).toBe(3);
});

test('removing a product', () => {
  const cart = new Cart();
  cart.add(mug);
  cart.remove('mug');
  expect(cart.count).toBe(0);
});

test('removing something that is not there', () => {
  expect(() => new Cart().remove('mug')).toThrow('Not in the cart');
});

test.each([0, 1.5])('refuses a quantity of %p', (quantity) => {
  expect(() => new Cart().add(mug, quantity)).toThrow('at least 1');
});

test('total of whole prices', () => {
  const cart = new Cart();
  cart.add(mug, 3);
  expect(cart.total).toBe(36);
});

test('total of a few stickers', () => {
  const quantity = 1 + Math.floor(Math.random() * 5);
  const cart = new Cart();
  cart.add(sticker, quantity);
  expect(cart.total).toBe(quantity / 10);
});
