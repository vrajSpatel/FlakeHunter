class Cart {
  constructor() {
    this.items = new Map();
  }

  add(product, quantity = 1) {
    if (!Number.isInteger(quantity) || quantity < 1) throw new Error('Quantity must be at least 1');
    const current = this.items.get(product.id)?.quantity ?? 0;
    this.items.set(product.id, { product, quantity: current + quantity });
  }

  remove(id) {
    if (!this.items.delete(id)) throw new Error('Not in the cart');
  }

  get count() {
    return [...this.items.values()].reduce((sum, { quantity }) => sum + quantity, 0);
  }

  get total() {
    return [...this.items.values()].reduce((sum, { product, quantity }) => sum + product.price * quantity, 0);
  }
}

module.exports = { Cart };
