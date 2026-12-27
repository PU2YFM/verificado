/* Percurso completo no navegador: node testes/e2e.js [pasta-de-saida] [questoes.json]. Precisa do Playwright. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), assert = require('node:assert/strict');
const saida = process.argv[2] || fs.mkdtempSync(require('os').tmpdir() + '/provas-'), C = require('../js/core.js');
const banco = process.argv[3] ? JSON.parse(fs.readFileSync(process.argv[3])) : Array.from({ length: 40 }, (_, i) => ({ year: 2023, index: 91 + i, discipline: 'ciencias-natureza', language: null, context: `Caso ${i}: um carro tem velocidade de ${i + 10} m/s e aceleração constante.`, alternativesIntroduction: 'A distância percorrida é', correctAlternative: 'ABCDE'[i % 5], alternatives: [...'ABCDE'].map((l, k) => ({ letter: l, text: `${i * 7 + k} m`, file: null })) }));
(async () => {
  const b = await chromium.launch(), cx = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'pt-BR' }), pg = await cx.newPage();
  const erros = []; pg.on('pageerror', x => erros.push(x.message)); pg.on('console', m => { if (m.type() === 'error') erros.push(m.text()); }); pg.on('dialog', d => d.accept());
  await cx.route('https://api.enem.dev/**', r => {
    const u = new URL(r.request().url()), m = u.pathname.match(/exams\/(\d+)\/questions/), j = x => r.fulfill({ json: x, headers: { 'access-control-allow-origin': '*' } });
    if (!m) return j([...new Set(banco.map(q => q.year))].map(year => ({ year })));
    const l = banco.filter(q => q.year === +m[1]), o = +u.searchParams.get('offset'), n = +u.searchParams.get('limit'); return j({ metadata: { hasMore: o + n < l.length }, questions: l.slice(o, o + n) });
  });
  pg.setDefaultTimeout(10000);
  const foto = n => pg.screenshot({ path: path.join(saida, n + '.png') });
  await pg.goto('file://' + path.resolve(__dirname, '../index.html'));
  await pg.selectOption('[data-cfg=disciplina]', 'Física'); await pg.fill('[data-cfg=professor]', 'Prof. Teste'); await pg.keyboard.press('Tab'); await foto('1-config');
  // Turma
  await pg.click('[data-t=turmas]'); await pg.click('[data-a=editar-turma]'); await pg.fill('[name=nome]', '1º ano A'); await pg.fill('[name=alunos]', '1 - Ana Souza\n2 - Bruno Lima\n3 - Carla Dias\n4 - Davi <b>Reis</b>'); await pg.click('#janela button >> text=Salvar turma');
  // Prova com busca
  await pg.click('[data-t=provas]'); await pg.click('[data-a=nova-prova]'); await pg.fill('[data-cab=serie]', '1º ano'); await pg.fill('[data-cab=periodo]', '2º bimestre');
  await pg.fill('[name=assunto]', 'Cinemática'); await pg.fill('[name=qtd]', '10'); await pg.click('button[value=enem]');
  await pg.waitForSelector('[data-a=usar]', { timeout: 90000 }); await foto('2-busca');
  for (let i = 0; i < 10; i++) { await pg.click('[data-a=usar]'); await pg.waitForFunction(n => document.querySelectorAll('[data-valor]').length === n, i + 1, { timeout: 60000 }); }
  // Banco: colar questão com equação e pôr na prova
  await pg.click('[data-t=banco]'); await pg.click('[data-a=colar]'); await pg.fill('#texto-colar', '1) Calcule \\( v = \\frac{\\Delta s}{\\Delta t} \\) para R$ 5,00 e R$ 6,00.\na) 1\nb) 2\nc) 3\nd) 4\nGabarito: C'); await foto('3-colar'); await pg.click('[data-a=salvar-coladas]');
  await pg.click('[data-t=provas]'); await pg.click('[data-a=abrir-prova]'); await pg.click('[data-a=do-banco]'); await pg.check('#janela [name=esc]'); await pg.click('[data-a=por-escolhidas]');
  await pg.waitForFunction(() => document.querySelectorAll('[data-valor]').length === 11);
  for (const [i, t] of ['Explique a 1ª lei de Newton.', 'Descreva a queda livre.'].entries()) { await pg.click('[data-a=nova-escrita]'); await pg.fill('#janela [name=enunciado]', t); await pg.fill('[name=resposta]', 'Resposta ' + i); await pg.fill('[name=linhas]', '5'); if (!i) await foto('4a-escrita'); await pg.click('text=Salvar questão'); await pg.waitForFunction(n => document.querySelectorAll('[data-valor]').length === n, 12 + i); }
  await pg.selectOption('[data-op=turmaId]', { index: 1 }); await foto('4-prova');
  await pg.click('[data-a=gerar]'); await pg.waitForSelector('.cartao'); await foto('5-previa'); await pg.waitForFunction(() => [...document.images].every(i => i.complete));
  await pg.pdf({ path: path.join(saida, 'prova.pdf'), preferCSSPageSize: true });
  const imp = await pg.evaluate(() => new Promise(ok => { const r = indexedDB.open('montador-de-provas'); r.onsuccess = () => { r.result.transaction('impressoes').objectStore('impressoes').getAll().onsuccess = x => ok(x.target.result[0]); }; }));
  assert.equal(imp.alunos.length, 4); assert.equal(imp.questoes.length, 11); assert.equal(imp.escritas.length, 2); assert.ok(!JSON.stringify(imp.questoes).includes('https://enem.dev'), 'imagens guardadas no computador'); assert.equal(await pg.locator('.pauta').count(), 40); assert.equal(await pg.locator('.cartao').count(), 4);
  // Cartões fotografados: rotação, perspectiva, sombra e ruído
  const svgs = await pg.$$eval('.cartao', l => l.map(s => s.outerHTML)), lay = C.layoutCartao(11, 5), marcas = [], arqs = [];
  const p2 = await cx.newPage();
  for (let a = 0; a < 4; a++) {
    const gab = imp.tipos[a % 2].itens.map(i => i.gab), resp = gab.map((g, i) => i < 11 - a ? g : (g + 1) % 4); let extra = '';
    if (a === 3) { extra = `<circle cx="${lay.bolhas[0].alts[(gab[0] + 1) % 5].x}" cy="${lay.bolhas[0].y}" r="2.2" fill="#1a2a80"/>`; }
    marcas.push(resp); const bol = resp.map((r, i) => a === 3 && i === 1 ? '' : `<circle cx="${lay.bolhas[i].alts[r].x + .3}" cy="${lay.bolhas[i].y - .2}" r="2.1" fill="${a === 1 ? '#707070' : '#1a2a80'}"/>`).join('') + extra;
    const tr = ['none', 'perspective(1400px) rotateX(14deg) rotateZ(7deg)', 'rotate(90deg)', 'perspective(1600px) rotateY(-12deg) rotateZ(-4deg)'][a];
    await p2.setViewportSize({ width: 1300, height: 1300 });
    await p2.setContent(`<body style="margin:0;background:#5a4636;height:1300px;display:grid;place-items:center;overflow:hidden"><div style="background:#f4f1ea;padding:60px;transform:${tr}">${svgs[a].replace('class="cartao"', 'width="900"').replace('</svg>', bol + '</svg>')}</div><div style="position:fixed;inset:0;background:linear-gradient(110deg,rgba(0,0,0,.42),transparent 60%)"></div></body>`);
    const f = path.join(saida, `cartao-${a}.jpg`); await p2.screenshot({ path: f, type: 'jpeg', quality: 70 }); arqs.push(f);
  }
  await p2.close(); await pg.click('[data-a=sair-previa]'); await pg.click('[data-t=corrigir]'); await pg.setInputFiles('#arquivos', [...arqs, path.join(saida, 'prova.pdf')]);
  await pg.waitForFunction(() => /arquivo\(s\) lido/.test(document.querySelector('#lendo').textContent), null, { timeout: 90000 }); await foto('6-corrigir');
  const nl = await pg.locator('[data-l]').count(); console.log('leituras', nl, await pg.textContent('#lendo')); const cartoes = await pg.$$eval('[data-l] .erro', l => l.map(x => x.textContent).filter(t => t.length > 3)); console.log('falhas', cartoes);
  const ler = () => pg.evaluate(() => new Promise(ok => { const r = indexedDB.open('montador-de-provas'); r.onsuccess = () => { r.result.transaction('resultados').objectStore('resultados').getAll().onsuccess = x => ok(x.target.result); }; }));
  const rs = await ler(); assert.equal(rs.length, 3, 'três cartões limpos salvam sozinhos'); for (const r of rs) { const k = imp.alunos.findIndex(x => x.id === r.alunoId); assert.deepEqual(r.respostas, marcas[k]); assert.equal(r.acertos, 11 - k); }
  const d = pg.locator('[data-l="3"]'); assert.match(await d.textContent(), /2 para conferir/); await d.scrollIntoViewIfNeeded(); await foto('7-conferir'); await d.locator('[data-a=salvar-leitura]').click(); await pg.waitForFunction(() => /Nota salva/.test(document.querySelector('[data-l="3"]').textContent));
  await pg.click('[data-t=notas]'); assert.match(await pg.textContent('#tela'), /4 sem os pontos/);
  const cel = pg.locator('[data-pontos]'); assert.equal(await cel.count(), 8); await cel.first().click(); await pg.keyboard.type('0,5'); await pg.keyboard.press('Tab'); await pg.waitForFunction(() => document.activeElement === document.querySelectorAll('[data-pontos]')[1]); await pg.keyboard.type('0,25'); await pg.keyboard.press('Tab');
  await pg.waitForFunction(() => /1 notas? completas?/.test(document.querySelector('#tela').textContent)); await foto('8-notas');
  const ana = imp.tipos[0].itens.reduce((s, i) => s + i.valor, 0.75); assert.match(await pg.locator('.dados >> nth=0 >> tr').nth(1).textContent(), new RegExp(ana.toFixed(2).replace(/0$/, '').replace('.', ','))); assert.equal(await pg.locator('.dados >> nth=0 >> tr').count(), 5);
  const [x] = await Promise.all([pg.waitForEvent('download'), pg.click('[data-a=excel]')]); await x.saveAs(path.join(saida, 'notas.xlsx'));
  await pg.click('[data-t=config]'); const [bk] = await Promise.all([pg.waitForEvent('download'), pg.click('[data-a=backup]')]); await bk.saveAs(path.join(saida, 'backup.json'));
  await pg.click('[data-t=provas]'); await pg.click('[data-a=apagar-prova]'); await pg.click('[data-t=config]'); await pg.setInputFiles('#restaurar', path.join(saida, 'backup.json')); await pg.waitForFunction(() => /restaurado/.test(document.querySelector('#status').textContent));
  await pg.reload(); await pg.waitForSelector('[data-a=abrir-prova]'); assert.equal(await pg.locator('[data-a=abrir-prova]').count(), 1);
  assert.deepEqual(erros, []); console.log('tudo certo:', saida); await b.close();
})().catch(x => { console.error(x); process.exit(1); });
