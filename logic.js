// Business rules, kept free of the DOM so they can be tested
(function (root) {
  function validateProduct(input, products) {
    const sku = String(input.sku || '').trim().toUpperCase();
    const name = String(input.name || '').trim();
    const price = Number(input.price), reorder = Number(input.reorder);
    if (!sku || !name) throw new Error('SKU and name are required');
    if (products.some(p => p.sku === sku)) throw new Error('That SKU already exists');
    if (!Number.isFinite(price) || price < 0) throw new Error('Price must be 0 or more');
    if (!Number.isInteger(reorder) || reorder < 0) throw new Error('Reorder level must be a whole number');
    return { sku, name, price, reorder };
  }
  // Stock is never stored directly: it is the sum of the movement ledger
  function stockOf(sku, moves) {
    return moves.reduce((total, m) => (m.sku === sku ? total + m.qty : total), 0);
  }
  function makeMove(sku, qty, moves, when) {
    if (!Number.isInteger(qty) || qty === 0) throw new Error('Enter a whole number above 0');
    if (stockOf(sku, moves) + qty < 0) throw new Error('Not enough stock');
    return { sku, qty, when };
  }
  function summary(products, moves) {
    const rows = products.map(p => {
      const stock = stockOf(p.sku, moves);
      return { ...p, stock, low: stock <= p.reorder };
    });
    return {
      rows,
      value: rows.reduce((t, r) => t + r.stock * r.price, 0),
      low: rows.filter(r => r.low).length
    };
  }
  function toCsv(rows) {
    const cell = v => '"' + String(v).replace(/^([=+\-@])/, "'$1").replace(/"/g, '""') + '"';
    return [['SKU', 'Name', 'Price', 'Stock', 'Reorder'], ...rows.map(r => [r.sku, r.name, r.price, r.stock, r.reorder])]
      .map(r => r.map(cell).join(',')).join('\n');
  }
  // Rebuild through the same rules so a bad backup file is rejected
  function restore(text) {
    const data = JSON.parse(text);
    const products = [], moves = [];
    for (const p of data.products) products.push(validateProduct(p, products));
    for (const m of data.moves) {
      if (!products.some(p => p.sku === m.sku)) throw new Error('Unknown SKU in backup');
      moves.push(makeMove(m.sku, m.qty, moves, String(m.when)));
    }
    return { products, moves };
  }
  const api = { validateProduct, stockOf, makeMove, summary, toCsv, restore };
  if (typeof module !== 'undefined') module.exports = api; else root.Logic = api;
})(this);
