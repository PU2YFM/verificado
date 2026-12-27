const test = require('node:test'), assert = require('node:assert/strict');
const O = require('../js/omr.js'), C = require('../js/core.js');
test('homografia leva os pontos de referência ao lugar', () => {
  const de = [[0, 0], [10, 0], [10, 10], [0, 10]], para = [[5, 5], [30, 8], [28, 40], [3, 33]];
  const h = O.homografia(de, para);
  de.forEach((p, i) => h(...p).forEach((v, k) => assert.ok(Math.abs(v - para[i][k]) < 1e-6)));
});
test('classifica marcada, branco, dupla, rasura e fraca', () => {
  assert.deepEqual(O.classificar([.05, .8, .04, .05]), { r: 1, conferir: null });
  assert.deepEqual(O.classificar([.05, .06, .04]), { r: C.BRANCO, conferir: 'em branco' });
  assert.deepEqual(O.classificar([.8, .75, .04]), { r: C.DUPLA, conferir: 'marcação dupla' });
  assert.deepEqual(O.classificar([.8, .35, .04]), { r: 0, conferir: 'possível rasura' });
  assert.deepEqual(O.classificar([.2, .05, .04]), { r: 0, conferir: 'marca fraca' });
});
