/* Questões do ENEM pela api.enem.dev (gratuita, não oficial). */
(function (raiz) {
  'use strict';
  const API = 'https://api.enem.dev/v1/exams';
  const espera = ms => new Promise(r => setTimeout(r, ms));
  async function pegar(url) {
    for (let t = 0; t < 5; t++) {
      let r;
      try { r = await fetch(url); } catch (e) { if (t >= 2) throw new Error('Não consegui acessar a fonte de questões. Confira a internet.'); await espera(2000); continue; }
      if (r.ok) return r.json();
      if (r.status !== 429 && r.status < 500) throw new Error('A fonte de questões respondeu com erro ' + r.status + '.');
      await espera(4000);
    }
    throw new Error('A fonte de questões está ocupada. Tente de novo em alguns minutos.');
  }
  const anos = async () => (await pegar(API)).map(p => p.year).sort((a, b) => b - a);
  /** A fonte aceita 10 pedidos a cada 10 segundos; a pausa mantém o ritmo dentro disso. */
  async function baixarAno(ano) {
    const vistas = new Map(), juntar = d => d.questions.forEach(q => { const v = Core.deEnem(q); if (v && !vistas.has(v.id)) vistas.set(v.id, v); });
    for (let off = 0; ; off += 50) {
      const d = await pegar(`${API}/${ano}/questions?limit=50&offset=${off}`); juntar(d); await espera(1100);
      if (!d.metadata.hasMore) break;
    }
    // Sem este pedido a fonte só devolve a versão em espanhol das questões de idioma.
    juntar(await pegar(`${API}/${ano}/questions?limit=10&offset=${ano >= 2017 ? 0 : 90}&language=ingles`)); await espera(1100);
    return [...vistas.values()];
  }
  async function imagemLocal(url) {
    if (!Core.urlImagemOk(url) || url.startsWith('data:')) return url;
    // A cópia em cache veio da tag <img>, sem a permissão de leitura; 'reload' pede outra.
    const r = await fetch(url, { cache: 'reload' }); if (!r.ok) throw new Error('imagem');
    const b = await r.blob();
    return new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(b); });
  }
  /** Traz as imagens para dentro da questão, para a prova imprimir sem internet. */
  async function comImagens(q) {
    const r = { ...q, imagens: {}, alternativas: q.alternativas.map(a => ({ ...a })) }; let falhou = false;
    const urls = [...new Set([...q.enunciado.matchAll(/!\[[^\]]*\]\((https:[^)\s]+)\)/g)].map(m => m[1]))];
    await Promise.all(urls.map(async (u, i) => {
      try { r.imagens['i' + i] = await imagemLocal(u); } catch (e) { r.imagens['i' + i] = u; falhou = true; }
    }));
    urls.forEach((u, i) => { r.enunciado = r.enunciado.split(`(${u})`).join(`(img:i${i})`); });
    await Promise.all(r.alternativas.map(async a => { if (a.img) try { a.img = await imagemLocal(a.img); } catch (e) { falhou = true; } }));
    return { questao: r, falhou };
  }
  raiz.Fontes = { anos, baixarAno, comImagens };
})(window);
