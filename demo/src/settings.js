const settings = { currency: 'CAD', taxRate: 0.15 };

const symbols = { CAD: '$', EUR: '€', GBP: '£' };

function formatPrice(amount) {
  return `${symbols[settings.currency]}${amount.toFixed(2)}`;
}

function withTax(amount) {
  return Math.round(amount * (1 + settings.taxRate) * 100) / 100;
}

module.exports = { settings, formatPrice, withTax };
