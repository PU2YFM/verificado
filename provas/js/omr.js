/* Leitura do cartão-resposta. Recebe pixels RGBA; funciona no navegador e no Node. */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica(require('./core.js'));
  else raiz.Omr = fabrica(raiz.Core);
})(typeof self !== 'undefined' ? self : this, function (Core) {
  'use strict';
  const MARCADA = 0.30, DUVIDA = 0.15; // escurecimento médio da bolha, de 0 (papel) a 1 (preto)

  /** Homografia que leva 4 pontos (de) em 4 pontos (para). */
  function homografia(de, para) {
    const m = [];
    for (let i = 0; i < 4; i++) {
      const [x, y] = de[i], [u, v] = para[i];
      m.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]);
    }
    for (let c = 0; c < 8; c++) {
      let p = c;
      for (let r = c + 1; r < 8; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
      if (Math.abs(m[p][c]) < 1e-12) return null;
      [m[c], m[p]] = [m[p], m[c]];
      for (let r = 0; r < 8; r++) if (r !== c) {
        const f = m[r][c] / m[c][c];
        if (f) for (let k = c; k < 9; k++) m[r][k] -= f * m[c][k];
      }
    }
    const h = m.map((l, i) => l[8] / l[i]);
    return (x, y) => { const w = h[6] * x + h[7] * y + 1; return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w]; };
  }

  function paraCinza(d, w, h) {
    const g = new Uint8Array(w * h);
    for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8;
    return g;
  }
  function reduzir(d, w, h, f) {
    const W = Math.floor(w / f), H = Math.floor(h / f), r = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 4; c++) {
      let s = 0;
      for (let a = 0; a < f; a++) for (let b = 0; b < f; b++) s += d[((y * f + a) * w + x * f + b) * 4 + c];
      r[(y * W + x) * 4 + c] = s / (f * f);
    }
    return { d: r, w: W, h: H };
  }

  /** Manchas escuras em relação à vizinhança, para resistir a sombras. */
  function manchas(g, w, h) {
    const I = new Float64Array((w + 1) * (h + 1));
    for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += g[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + s; } }
    const R = Math.round(Math.max(w, h) / 20), b = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - R), x1 = Math.min(w, x + R), y0 = Math.max(0, y - R), y1 = Math.min(h, y + R);
      const m = (I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0));
      b[y * w + x] = g[y * w + x] < m * 0.7 ? 1 : 0;
    }
    const lista = [], pilha = new Int32Array(w * h);
    for (let i = 0; i < b.length; i++) if (b[i] === 1) {
      let n = 0, area = 0, sx = 0, sy = 0; pilha[n++] = i; b[i] = 2;
      while (n) {
        const p = pilha[--n], x = p % w, y = (p / w) | 0; area++; sx += x; sy += y;
        if (x > 0 && b[p - 1] === 1) { b[p - 1] = 2; pilha[n++] = p - 1; }
        if (x < w - 1 && b[p + 1] === 1) { b[p + 1] = 2; pilha[n++] = p + 1; }
        if (y > 0 && b[p - w] === 1) { b[p - w] = 2; pilha[n++] = p - w; }
        if (y < h - 1 && b[p + w] === 1) { b[p + w] = 2; pilha[n++] = p + w; }
      }
      if (area > 30) lista.push({ x: sx / area + 0.5, y: sy / area + 0.5, area });
    }
    return lista;
  }

  function acharQR(jsQR, d, w, h) {
    for (const f of [1, 2, 3]) {
      if (Math.max(w, h) / f < 300) break;
      const im = f === 1 ? { d, w, h } : reduzir(d, w, h, f);
      const q = jsQR(im.d, im.w, im.h, { inversionAttempts: 'dontInvert' });
      const cod = q && Core.lerCodigoQR(q.data);
      if (cod) {
        const l = q.location;
        return { cod, pts: [l.topLeftCorner, l.topRightCorner, l.bottomRightCorner, l.bottomLeftCorner].map(p => [p.x * f, p.y * f]) };
      }
    }
    return null;
  }

  /** Classifica uma linha de bolhas a partir do escurecimento de cada uma. */
  function classificar(esc) {
    const ordem = esc.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]);
    const cheias = ordem.filter(o => o[0] >= MARCADA), segunda = ordem[1] ? ordem[1][0] : 0;
    if (cheias.length > 1) {
      // Uma bem cheia e outra bem mais clara: provável rasura. Sugere a mais forte e pede conferência.
      if (segunda < ordem[0][0] * 0.6) return { r: ordem[0][1], conferir: 'possível rasura' };
      return { r: Core.DUPLA, conferir: 'marcação dupla' };
    }
    if (cheias.length === 1) return { r: ordem[0][1], conferir: segunda >= DUVIDA ? 'possível rasura' : null };
    if (ordem[0][0] >= DUVIDA) return { r: ordem[0][1], conferir: 'marca fraca' };
    return { r: Core.BRANCO, conferir: 'em branco' };
  }

  function ler(d, w, h, jsQR) {
    const qr = acharQR(jsQR, d, w, h);
    if (!qr) return { erro: 'Não encontrei o QR code do cartão. Tire a foto mais de perto, com boa luz e sem cortar o cartão.' };
    const lay = Core.layoutCartao(qr.cod.n, qr.cod.nAlt), q = lay.qr;
    const qrMm = [[q.x, q.y], [q.x + q.lado, q.y], [q.x + q.lado, q.y + q.lado], [q.x, q.y + q.lado]];
    const inicial = homografia(qrMm, qr.pts);
    if (!inicial) return { erro: 'O QR code está deformado demais. Tire outra foto.' };
    const lado = Math.hypot(qr.pts[1][0] - qr.pts[0][0], qr.pts[1][1] - qr.pts[0][1]);
    const lado2 = Math.hypot(qr.pts[3][0] - qr.pts[0][0], qr.pts[3][1] - qr.pts[0][1]);
    const pxmm = (lado + lado2) / 2 / q.lado, areaIdeal = (lay.marca * pxmm) ** 2;
    const g = paraCinza(d, w, h);
    const cand = manchas(g, w, h).filter(m => m.area > areaIdeal * 0.45 && m.area < areaIdeal * 2);
    // O QR dá uma posição aproximada; entre os candidatos próximos, fica o conjunto que melhor recoloca o QR no lugar.
    const opcoes = lay.cantos.map(c => {
      const [x, y] = inicial(c[0], c[1]);
      return cand.map(m => ({ m, dist: Math.hypot(m.x - x, m.y - y) })).filter(o => o.dist < 45 * pxmm)
        .sort((a, b) => a.dist - b.dist).slice(0, 5).map(o => o.m);
    });
    let H = null, melhor = Infinity;
    for (const a of opcoes[0]) for (const b of opcoes[1]) for (const c of opcoes[2]) for (const e of opcoes[3]) {
      if (new Set([a, b, c, e]).size < 4) continue;
      const t = homografia(lay.cantos, [a, b, c, e].map(p => [p.x, p.y]));
      if (!t) continue;
      const erro = Math.max(...qrMm.map((p, i) => { const r = t(p[0], p[1]); return Math.hypot(r[0] - qr.pts[i][0], r[1] - qr.pts[i][1]); })) / pxmm;
      if (erro < melhor) { melhor = erro; H = t; }
    }
    if (!H || melhor > 2) return { erro: 'Achei o QR code, mas não os 4 quadrados pretos dos cantos do cartão. Deixe o cartão inteiro na foto.', cod: qr.cod };

    const px = (x, y) => { const [u, v] = H(x, y), i = Math.floor(u), j = Math.floor(v); return i >= 0 && j >= 0 && i < w && j < h ? g[j * w + i] : null; };
    const R = lay.raio * 0.72, linhas = [];
    for (const b of lay.bolhas) {
      const esc = b.alts.map(a => {
        let s = 0, n = 0; const papel = [];
        for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if (i * i + j * j <= 16) { const v = px(a.x + i * R / 4, a.y + j * R / 4); if (v != null) { s += v; n++; } }
        for (let i = -4; i <= 4; i++) for (const dy of [-3.4, 3.4]) { const v = px(a.x + i * 0.6, a.y + dy); if (v != null) papel.push(v); }
        papel.sort((x, y) => x - y);
        const branco = papel[Math.floor(papel.length * 0.7)] || 255;
        return n ? Math.max(0, 1 - s / n / branco) : 0;
      });
      linhas.push({ esc, ...classificar(esc) });
    }
    return {
      cod: qr.cod, respostas: linhas.map(l => l.r), conferir: linhas.map(l => l.conferir), escurecimento: linhas.map(l => l.esc),
      posicoes: lay.bolhas.map(b => b.alts.map(a => H(a.x, a.y))), raioPx: lay.raio * pxmm, cantos: lay.cantos.map(c => H(c[0], c[1]))
    };
  }
  return { ler, homografia, classificar };
});
