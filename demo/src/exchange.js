const rates = { EUR: 0.68, GBP: 0.58, USD: 0.73 };

// Stands in for a public exchange-rate service, which is down now and then
async function fetchRate(currency) {
  if (Math.random() < 0.2) throw new Error('503 Service Unavailable');
  if (!rates[currency]) throw new Error('Unknown currency');
  return rates[currency];
}

async function convert(amount, currency, getRate = fetchRate) {
  return Math.round(amount * (await getRate(currency)) * 100) / 100;
}

module.exports = { fetchRate, convert };
