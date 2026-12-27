/* Armazenamento no próprio navegador (IndexedDB). */
(function (raiz) {
  'use strict';
  const LOJAS = ['questoes', 'provas', 'impressoes', 'turmas', 'resultados', 'enem', 'config'];
  let banco;
  const pedir = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  async function abrir() {
    const r = indexedDB.open('montador-de-provas', 1);
    r.onupgradeneeded = () => LOJAS.forEach(l => r.result.createObjectStore(l, { keyPath: 'id' }));
    banco = await pedir(r);
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }
  const fim = t => new Promise((ok, no) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error); });
  const todos = l => pedir(banco.transaction(l).objectStore(l).getAll());
  async function salvar(l, itens) {
    const t = banco.transaction(l, 'readwrite'), s = t.objectStore(l), f = fim(t);
    [].concat(itens).forEach(i => s.put(i)); await f;
  }
  async function apagar(l, id) { const t = banco.transaction(l, 'readwrite'), f = fim(t); t.objectStore(l).delete(id); await f; }
  /** Troca tudo em uma única transação: ou entra o backup inteiro, ou nada muda. */
  async function restaurar(dados, lojas) {
    const t = banco.transaction(lojas, 'readwrite'), f = fim(t);
    for (const l of lojas) { const s = t.objectStore(l); s.clear(); dados[l].forEach(i => s.put(i)); }
    await f;
  }
  raiz.DB = { abrir, todos, salvar, apagar, restaurar };
})(window);
