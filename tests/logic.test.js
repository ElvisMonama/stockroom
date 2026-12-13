const test = require('node:test');
const assert = require('node:assert');
const L = require('../logic.js');

const item = { sku: 'a1', name: 'Cable', price: '10', reorder: '2' };

test('validates and normalises a product', () => {
  assert.strictEqual(L.validateProduct(item, []).sku, 'A1');
  assert.throws(() => L.validateProduct(item, [{ sku: 'A1' }]), /exists/);
  assert.throws(() => L.validateProduct({ ...item, price: -1 }, []), /Price/);
});
test('stock cannot go negative', () => {
  const moves = [L.makeMove('A1', 5, [], 'now')];
  assert.throws(() => L.makeMove('A1', -6, moves, 'now'), /Not enough/);
  assert.throws(() => L.makeMove('A1', 1.5, moves, 'now'));
});
test('summary flags low stock and totals value', () => {
  const s = L.summary([L.validateProduct(item, [])], [{ sku: 'A1', qty: 2 }]);
  assert.strictEqual(s.value, 20);
  assert.strictEqual(s.low, 1);
});
test('CSV blocks spreadsheet formulas', () => {
  assert.match(L.toCsv([{ sku: 'A', name: '=1+1', price: 1, stock: 1, reorder: 0 }]), /'=1\+1/);
});
test('rejects a bad backup', () => {
  assert.throws(() => L.restore('{"products":[],"moves":[{"sku":"X","qty":1}]}'), /Unknown/);
});
