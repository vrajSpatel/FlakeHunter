const { recommend } = require('../src/recommend');

const products = ['mug', 'cap', 'pen', 'bag'].map((id) => ({ id }));

test('leaves out the current product', () => {
  expect(recommend(products, 'mug')).not.toContainEqual({ id: 'mug' });
});

test('keeps all the others', () => {
  expect(recommend(products, 'mug')).toHaveLength(3);
});

test('nothing to recommend', () => {
  expect(recommend([{ id: 'mug' }], 'mug')).toEqual([]);
});

test('does not change the list it was given', () => {
  recommend(products, 'mug');
  expect(products.map(({ id }) => id)).toEqual(['mug', 'cap', 'pen', 'bag']);
});

test('the order is mixed', () => {
  expect(recommend(products, 'mug').map(({ id }) => id)).not.toEqual(['cap', 'pen', 'bag']);
});
