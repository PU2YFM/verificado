const test = require('node:test'), assert = require('node:assert/strict');
const C = require('../js/core.js');
const q = (n, correta, extra) => ({ enunciado: 'q', correta, alternativas: Array.from({ length: n }, (_, i) => ({ texto: 'alt' + i })), ...extra });
const itens = Array.from({ length: 30 }, (_, i) => ({ valor: 1, questao: q(5, i % 5) }));

test('embaralhar preserva a alternativa correta em todos os tipos', () => {
  for (let r = 0; r < 50; r++) for (const t of C.gerarTipos(itens, 4, { questoes: true, alternativas: true })) {
    assert.deepEqual(t.itens.map(i => i.orig).sort((a, b) => a - b), itens.map((_, i) => i));
    for (const it of t.itens) assert.equal(it.perm[it.gab], itens[it.orig].questao.correta);
  }
});
test('tipo A mantém a ordem original', () => {
  const [a] = C.gerarTipos(itens, 2, { questoes: true, alternativas: true });
  assert.deepEqual(a.itens.map(i => i.orig), itens.map((_, i) => i));
});
test('alternativas dependentes da ordem não são embaralhadas', () => {
  const x = q(5, 4); x.alternativas[4].texto = 'Todas as alternativas anteriores';
  for (let r = 0; r < 20; r++) assert.deepEqual(C.gerarTipos([{ valor: 1, questao: x }], 2, { alternativas: true })[1].itens[0].perm, [0, 1, 2, 3, 4]);
});
test('correção soma valores e volta à ordem original', () => {
  const t = C.gerarTipos(itens.slice(0, 3).map((i, k) => ({ ...i, valor: k + 1 })), 2, { questoes: true, alternativas: true })[1];
  const resp = t.itens.map(i => i.gab); const pos = t.itens.findIndex(i => i.orig === 2); resp[pos] = C.DUPLA;
  const r = C.corrigir(t, resp);
  assert.equal(r.nota, 3); assert.equal(r.acertos, 2); assert.equal(r.porOriginal[2].certo, false); assert.equal(r.porOriginal[1].marcada, 1);
});
test('divisão de valor fecha no total', () => {
  for (const [t, n] of [[10, 3], [10, 7], [7.5, 11]]) assert.equal(Math.round(C.dividirValor(t, n).reduce((a, b) => a + b, 0) * 100), t * 100);
});
test('importa texto com gabarito por questão e no final', () => {
  const r = C.importarTexto(`1) Quanto é 2+2?\nConsidere:\n1. base dez\n2. soma\na) 3\nb) 4\nc) 5\nGabarito: B\n\nQUESTÃO 2\nCapital do Maranhão?\nA) Belém\nB) São\nLuís\nC) Natal\n\nGABARITO\n1-B 2-B`);
  assert.equal(r.length, 2); assert.match(r[0].enunciado, /base dez/); assert.equal(r[0].correta, 1);
  assert.equal(r[1].correta, 1); assert.equal(r[1].alternativas[1].texto, 'São Luís'); assert.deepEqual(r[1].avisos, []);
});
test('importação avisa o que falta', () => {
  const [r] = C.importarTexto('1. Pergunta\na) x\nb) y'); assert.deepEqual(r.avisos, ['sem gabarito']); assert.equal(r.correta, null);
});
test('questões sem alternativas entram como escritas', () => {
  const r = C.importarTexto('PROVA DE FÍSICA\n\n1) Escolha\na) x\nb) y\nGabarito: A\n\n2) Explique a inércia.\n\n3) Descreva:\n1. a queda\n2. o atrito');
  assert.deepEqual(r.map(q => !!q.escrita), [false, false, true, true]); assert.ok(r[0].avisos.length); assert.match(r[3].enunciado, /o atrito/);
});
test('pontos das escritas somam na nota e faltantes ficam pendentes', () => {
  const e = [{ valor: 1 }, { valor: 1.5 }];
  assert.deepEqual(C.somarEscritas(7, e, [0.5, null]), { nota: 7.5, pendentes: 1 }); assert.deepEqual(C.somarEscritas(7, e, [1, 9]), { nota: 9.5, pendentes: 0 }); assert.equal(C.somarEscritas(7, [], undefined).pendentes, 0);
});
test('texto é seguro e dinheiro não vira equação', () => {
  const k = { renderToString: t => `[${t}]` };
  assert.equal(C.textoHtml('<img src=x onerror=1>', {}, k), '<p>&lt;img src=x onerror=1&gt;</p>');
  assert.equal(C.textoHtml('![](javascript:alert(1)) ![](https://mal.com/a.png)', {}, k).includes('<img'), false);
  assert.equal(C.textoHtml('custa R$ 5,00 ou R$ 10,00', {}, k), '<p>custa R$ 5,00 ou R$ 10,00</p>');
  assert.equal(C.textoHtml('seja $x^2$ e **b**', {}, k), '<p>seja [x^2] e <b>b</b></p>');
});
test('QR vai e volta', () => {
  const c = { impressao: 'K3F9Q2', tipo: 1, n: 20, nAlt: 5, aluno: 'a1b2' };
  assert.deepEqual(C.lerCodigoQR(C.codigoQR(c)), c); assert.equal(C.lerCodigoQR('http://x'), null);
});
test('cartão cabe na folha e nada se sobrepõe', () => {
  for (const n of [1, 10, 45, 80]) {
    const l = C.layoutCartao(n, 5); assert.ok(l.altura <= 260); assert.equal(l.bolhas.length, n);
    for (const b of l.bolhas) for (const a of b.alts) assert.ok(a.x + l.raio <= l.largura && (a.y + l.raio < l.altura - l.marca));
  }
});
test('estima a disciplina', () => {
  assert.equal(C.estimarDisciplina('ciencias-natureza', null, 'Um resistor em um circuito com corrente elétrica'), 'Física');
  assert.equal(C.estimarDisciplina('ciencias-natureza', null, 'O molho tem células e DNA'), 'Biologia');
  assert.equal(C.estimarDisciplina('linguagens', 'ingles', ''), 'Inglês');
  assert.equal(C.estimarDisciplina('ciencias-natureza', null, 'xyz'), null);
});
