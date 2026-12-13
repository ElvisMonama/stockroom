const $ = id => document.getElementById(id);
let data = { products: [], moves: [] };

const say = text => { $('message').textContent = text; };

function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}

function render() {
  const s = Logic.summary(data.products, data.moves);
  $('totals').textContent = `${s.rows.length} products · R${s.value.toFixed(2)} stock value · ${s.low} low`;
  const q = $('search').value.toLowerCase();
  $('list').replaceChildren(...s.rows
    .filter(r => (r.sku + ' ' + r.name).toLowerCase().includes(q))
    .map(r => {
      const card = el('div', undefined, r.low ? 'card low' : 'card');
      const qty = el('input');
      qty.type = 'number'; qty.min = '1'; qty.value = '1';
      const button = (label, sign) => {
        const b = el('button', label);
        b.onclick = () => attempt(async () => {
          const n = Number(qty.value);
          if (!(n > 0)) throw new Error('Enter a whole number above 0');
          await Store.addMove(Logic.makeMove(r.sku, sign * n, data.moves, new Date().toISOString()));
        });
        return b;
      };
      card.append(el('b', `${r.name} (${r.sku})`),
        el('div', `In stock: ${r.stock}${r.low ? ' – reorder' : ''} · R${r.price.toFixed(2)}`),
        qty, button('Stock in', 1), button('Stock out', -1));
      return card;
    }));
}

async function refresh() { data = await Store.load(); render(); }

async function attempt(work) {
  try { say(''); await work(); await refresh(); } catch (err) { say(err.message); }
}

function download(name, text, type) {
  const a = el('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
}

$('add').onsubmit = e => {
  e.preventDefault();
  attempt(async () => {
    await Store.addProduct(Logic.validateProduct(Object.fromEntries(new FormData(e.target)), data.products));
    e.target.reset();
  });
};
$('search').oninput = render;
$('csv').onclick = () => download('stock.csv', Logic.toCsv(Logic.summary(data.products, data.moves).rows), 'text/csv');
$('backup').onclick = () => download('stockroom-backup.json', JSON.stringify(data), 'application/json');
$('restore').onchange = e => attempt(async () => {
  const file = e.target.files[0];
  if (!file) return;
  const next = Logic.restore(await file.text());
  if (confirm('Replace all current data with this backup?')) await Store.replace(next);
  e.target.value = '';
});

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
refresh().catch(err => say('Storage unavailable: ' + err.message));
