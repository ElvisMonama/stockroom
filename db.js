// IndexedDB storage
const Store = (() => {
  const open = new Promise((resolve, reject) => {
    const req = indexedDB.open('stockroom', 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('products', { keyPath: 'sku' });
      req.result.createObjectStore('moves', { autoIncrement: true });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  async function run(mode, work) {
    const db = await open;
    return new Promise((resolve, reject) => {
      const tx = db.transaction(['products', 'moves'], mode);
      const result = work(tx.objectStore('products'), tx.objectStore('moves'));
      tx.oncomplete = () => resolve(result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  }
  return {
    async load() {
      const [p, m] = await run('readonly', (a, b) => [a.getAll(), b.getAll()]);
      return { products: p.result, moves: m.result };
    },
    addProduct: p => run('readwrite', a => { a.add(p); }),
    addMove: m => run('readwrite', (a, b) => { b.add(m); }),
    replace: data => run('readwrite', (a, b) => {
      a.clear(); b.clear();
      data.products.forEach(p => a.add(p));
      data.moves.forEach(m => b.add(m));
    })
  };
})();
