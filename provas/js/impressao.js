/* Monta as folhas: cabeçalho, cartão-resposta, questões e gabarito. */
(function (raiz) {
  'use strict';
  const e = Core.escapar, L = Core.LETRAS;
  const num = v => String(v).replace('.', ',');
  const html = (t, q) => Core.textoHtml(t, q && q.imagens, raiz.katex);
  const dataBR = d => /^\d{4}-\d\d-\d\d$/.test(d || '') ? d.split('-').reverse().join('/') : '';
  const logoOk = u => /^img\/logo-(iema|ma)\.png$/.test(u || '') || /^data:image\//.test(u || '') && Core.urlImagemOk(u);
  const logo = (u, c) => `<td class="logo ${c}">${logoOk(u) ? `<img src="${e(u)}" alt="">` : ''}</td>`;

  function cabecalho(c, aluno, letra, turma) {
    const campo = (r, v, linha) => `<b>${r}:</b> ${v ? e(v) : linha}`;
    return `<table class="cab"><tr>${logo(c.logoE, 'e')}<td class="escola" colspan="4">${e(c.escola)}<small>${e(c.titulo)}</small></td>${logo(c.logoD, 'd')}</tr>
      <tr><td colspan="3">${campo('Professor(a)', c.professor, '')}</td><td colspan="3">${campo('Disciplina', c.disciplina, '')}</td></tr>
      <tr><td colspan="2">${campo('Série/ano', c.serie, '______')}</td><td colspan="2">${campo('Turma', turma || c.turma, '______')}</td><td colspan="2">${campo('Período', [c.periodo, c.anoLetivo].filter(Boolean).join(' / '), '________')}</td></tr>
      <tr><td colspan="4">${campo('Aluno(a)', aluno && aluno.nome, '')}</td><td colspan="2">${campo('Nº', aluno && aluno.num, '')}</td></tr>
      <tr><td colspan="2">${campo('Data', dataBR(c.data), '___/___/_____')}</td><td colspan="2"><b>Valor:</b> ${e(num(c.valor))} &nbsp; <b>Tipo:</b> ${letra}</td><td colspan="2"><b>Nota:</b></td></tr></table>`;
  }

  function cartao(imp, t, aluno) {
    const n = imp.questoes.length, l = Core.layoutCartao(n, imp.nAlt), M = l.marca, q = l.qr;
    const qr = raiz.qrcode(0, 'M');
    qr.addData(Core.codigoQR({ impressao: imp.id, tipo: t, n, nAlt: imp.nAlt, aluno: aluno && aluno.id })); qr.make();
    const mod = q.lado / qr.getModuleCount(); let d = '';
    for (let r = 0; r < qr.getModuleCount(); r++) for (let c = 0; c < qr.getModuleCount(); c++)
      if (qr.isDark(r, c)) d += `M${(q.x + c * mod).toFixed(3)} ${(q.y + r * mod).toFixed(3)}h${mod.toFixed(3)}v${mod.toFixed(3)}h-${mod.toFixed(3)}z`;
    const nome = aluno ? (aluno.num ? aluno.num + ' - ' : '') + aluno.nome : '';
    const tx = (x, y, s, t, extra) => `<text x="${x}" y="${y}" font-size="${s}" ${extra || ''}>${t}</text>`;
    let s = l.cantos.map(([x, y]) => `<rect x="${x - M / 2}" y="${y - M / 2}" width="${M}" height="${M}"/>`).join('') + `<path d="${d}" shape-rendering="crispEdges"/>`;
    s += tx(12, 6, 4.4, `CARTÃO-RESPOSTA — TIPO ${imp.tipos[t].letra}`, 'font-weight="bold"');
    s += nome ? tx(12, 13.5, 3.8, 'Aluno(a): ' + e(nome.length > 58 ? nome.slice(0, 57) + '…' : nome)) : tx(12, 13.5, 3.8, 'Aluno(a): _____________________________________________');
    s += tx(12, 20, 3.1, 'Preencha toda a bolinha com caneta azul ou preta. Marque só uma por questão.');
    s += tx(12, 25, 3.1, 'Não rasure, não dobre e não escreva nos quadrados pretos nem no QR code.');
    s += tx(12, 31, 2.8, e([imp.cab.disciplina, imp.cab.titulo].filter(Boolean).join(' · ').slice(0, 80)));
    l.bolhas.forEach((b, i) => {
      s += tx(b.numX, b.y + 1.3, 3.6, i + 1, 'text-anchor="end" font-weight="bold"');
      b.alts.forEach((a, k) => { s += `<circle cx="${a.x}" cy="${a.y}" r="${l.raio}" fill="none" stroke="#333" stroke-width=".25"/>` + tx(a.x, a.y + 1, 2.8, L[k], 'text-anchor="middle" fill="#8a8a8a"'); });
    });
    return `<svg class="cartao" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${l.largura} ${l.altura}" font-family="Arial, sans-serif">${s}</svg>`;
  }

  function questoes(imp, t) {
    return `<div class="questoes ${imp.op.colunas === 2 ? 'c2' : ''}" style="font-size:${+imp.op.fonte || 11}pt">` + imp.tipos[t].itens.map((it, i) => {
      const q = imp.questoes[it.orig];
      return `<div class="pq"><div class="num">Questão ${i + 1} <span class="fonte">(${e(num(it.valor))})${imp.op.mostrarFonte && q.fonte ? ' ' + e(q.fonte) : ''}</span></div>${html(q.enunciado, q)}
        <ul class="palts">${it.perm.map((o, k) => `<li><b>${L[k]})</b><div>${html(q.alternativas[o].texto, q)}${q.alternativas[o].img ? Core.imgHtml(q.alternativas[o].img) : ''}</div></li>`).join('')}</ul></div>`;
    }).join('') + escritas(imp) + '</div>';
  }
  // As escritas vêm depois das objetivas, na mesma ordem em todos os tipos, para a numeração do cartão não mudar.
  function escritas(imp) {
    const l = imp.escritas || [], n = imp.questoes.length;
    return l.map(({ questao: q, valor }, i) => `<div class="pq"><div class="num">Questão ${n + i + 1} <span class="fonte">(${e(num(valor))}) escrita${imp.op.mostrarFonte && q.fonte ? ' · ' + e(q.fonte) : ''}</span></div>${html(q.enunciado, q)}${'<div class="pauta"></div>'.repeat(Math.min(40, Math.max(0, +q.linhas || 0)))}</div>`).join('');
  }

  function prova(imp, t, aluno) {
    const c = imp.cab, cab = cabecalho(c, aluno, imp.tipos[t].letra, imp.turma), instr = c.instrucoes ? `<div class="instr"><b>Instruções:</b> ${e(c.instrucoes)}</div>` : '';
    if (!imp.questoes.length) return `<section class="folha">${cab}${instr}${questoes(imp, t)}</section>`;
    if (imp.op.cartao === 'separado') return `<section class="folha">${cab}${instr}${questoes(imp, t)}</section><section class="folha">${cartao(imp, t, aluno)}</section>`;
    return `<section class="folha">${cab}${instr}${cartao(imp, t, aluno)}${questoes(imp, t)}</section>`;
  }
  function gabarito(imp) {
    return `<section class="folha"><h2>Gabarito do professor — ${e(imp.cab.titulo)}</h2><p>${e(imp.cab.disciplina)} · código ${e(imp.id)}</p><table class="gab" ${imp.questoes.length ? '' : 'hidden'}><tr><th>Questão</th>${imp.tipos.map(t => `<th>Tipo ${t.letra}</th>`).join('')}</tr>
      ${imp.questoes.map((_, i) => `<tr><td>${i + 1}</td>${imp.tipos.map(t => `<td>${L[t.itens[i].gab]}</td>`).join('')}</tr>`).join('')}</table>${(imp.escritas || []).map(({ questao: q, valor }, i) => `<h3>Questão ${imp.questoes.length + i + 1} (escrita, vale ${e(num(valor))})</h3>${q.resposta ? html(q.resposta, q) : '<p>Sem resposta esperada cadastrada.</p>'}`).join('')}</section>`;
  }
  function montar(imp, o) {
    let s = '';
    if (o.provas) s += imp.alunos ? imp.alunos.map((a, i) => prova(imp, i % imp.tipos.length, a)).join('') : imp.tipos.map((_, t) => prova(imp, t, null)).join('');
    if (o.gabarito) s += gabarito(imp);
    return s;
  }
  raiz.Impressao = { montar, html, num, logoOk };
})(window);
