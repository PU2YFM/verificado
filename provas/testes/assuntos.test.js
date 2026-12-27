const test = require('node:test'), assert = require('node:assert/strict');
const C = require('../js/core.js'), A = require('../js/assuntos.js');
const q = t => ({ enunciado: t, alternativas: [{ texto: 'x' }] });
test('toda disciplina com assuntos existe', () => { for (const d in A.LISTA) assert.ok(d in C.DISCIPLINAS, d); });
test('assunto conhecido acha questão que não cita o nome dele', () => {
  assert.ok(A.relevancia(q('Um carro com velocidade de 80 km/h'), 'Física', 'cinematica') >= 2);
  assert.equal(A.relevancia(q('Uma lente convergente'), 'Física', 'Cinemática'), 0);
});
test('assunto livre exige todas as palavras', () => {
  assert.ok(A.relevancia(q('A crise da água no Nordeste'), 'Geografia', 'agua nordeste') > 0);
  assert.equal(A.relevancia(q('A crise da água'), 'Geografia', 'agua nordeste'), 0);
});
