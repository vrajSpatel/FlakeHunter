// The day an order was placed, as printed on the label: "2026-03-14"
const labelDate = (date) => date.toISOString().slice(0, 10);

// Business days only: orders from Friday arrive on Monday
function deliveryDate(placedAt, days = 1) {
  const date = new Date(placedAt);
  while (days > 0) {
    date.setUTCDate(date.getUTCDate() + 1);
    if (![0, 6].includes(date.getUTCDay())) days--;
  }
  return date;
}

function shippingCost(weight) {
  if (weight <= 0) throw new Error('Weight must be positive');
  if (weight <= 1) return 5;
  return weight <= 10 ? 12 : 30;
}

module.exports = { labelDate, deliveryDate, shippingCost };
