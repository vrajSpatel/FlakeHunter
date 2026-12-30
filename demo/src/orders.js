const orders = new Map();
let nextNumber = 1;

function placeOrder(customer, total) {
  if (total < 0) throw new Error('Total cannot be negative');
  const order = { number: nextNumber++, customer, total, status: 'open', placedAt: new Date() };
  orders.set(order.number, order);
  return order;
}

function cancelOrder(number) {
  const order = orders.get(number);
  if (!order) throw new Error('No such order');
  if (order.status === 'shipped') throw new Error('Already shipped');
  order.status = 'cancelled';
  return order;
}

function shipOrder(number) {
  const order = orders.get(number);
  if (!order) throw new Error('No such order');
  order.status = 'shipped';
  return order;
}

const findOrders = (customer) => [...orders.values()].filter((order) => order.customer === customer);

module.exports = { placeOrder, cancelOrder, shipOrder, findOrders };
