const { setTimeout: sleep } = require('node:timers/promises');

// The warehouse takes a moment to answer, and never exactly as long
const latency = () => sleep(Math.random() * 12);

class Stock {
  constructor(levels) {
    this.levels = { ...levels };
    this.log = [];
  }

  async reserve(id, customer) {
    await latency();
    if (!this.levels[id]) throw new Error('Out of stock');
    this.levels[id]--;
    this.log.push(customer);
  }

  async restock(id, amount) {
    await latency();
    this.levels[id] = (this.levels[id] ?? 0) + amount;
  }
}

module.exports = { Stock };
