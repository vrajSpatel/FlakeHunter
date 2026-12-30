// Suggests other products in a random order, so every product gets its turn
function recommend(products, currentId) {
  const others = products.filter((product) => product.id !== currentId);
  for (let i = others.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [others[i], others[j]] = [others[j], others[i]];
  }
  return others;
}

module.exports = { recommend };
