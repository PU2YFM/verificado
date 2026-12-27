/* Busca com IA contra um serviço simulado (não gasta créditos): node testes/ia.js */
const { chromium } = require('playwright'), path = require('path'), assert = require('node:assert/strict');
const ev = l => l.map(d => `event: ${d.type}\ndata: ${JSON.stringify(d)}\n\n`).join('');
const msg = (blocos, stop) => ev([{ type: 'message_start', message: { id: 'm', type: 'message', role: 'assistant', model: 'x', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } },
  ...blocos.flatMap((b, index) => b.type === 'text' ? [{ type: 'content_block_start', index, content_block: { type: 'text', text: '' } }, { type: 'content_block_delta', index, delta: { type: 'text_delta', text: b.text } }, { type: 'content_block_stop', index }] : [{ type: 'content_block_start', index, content_block: b }, { type: 'content_block_stop', index }]),
  { type: 'message_delta', delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: 2 } }, { type: 'message_stop' }]);
(async () => {
  const b = await chromium.launch(), pg = await b.newPage(), corpos = []; let modo = 'ok'; const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
  await pg.route('https://api.anthropic.com/**', r => {
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 200, headers: cors });
    if (modo === '401') return r.fulfill({ status: 401, headers: cors, json: { type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } } });
    corpos.push(r.request().postDataJSON());
    const q = { enunciado: 'Seja \\( F = ma \\). <img src=x onerror=alert(1)>', alternativas: ['A) 1 N', '2 N', '3 N'], correta: 'B', fonte: 'UEMA 2022, questão 3', url: 'https://exemplo.br/p', gabarito_confirmado: false };
    r.fulfill({ headers: { ...cors, 'content-type': 'text/event-stream' }, body: corpos.length === 1 ? msg([{ type: 'server_tool_use', id: 's1', name: 'web_search', input: { query: 'x' } }], 'pause_turn') : msg([{ type: 'text', text: JSON.stringify({ questoes: [q, { ...q, correta: 'E' }], observacao: '' }) }], 'end_turn') });
  });
  await pg.goto('file://' + path.resolve(__dirname, '../index.html')); await pg.fill('[data-cfg=chaveIA]', 'chave-falsa'); await pg.keyboard.press('Tab');
  await pg.click('[data-t=provas]'); await pg.click('[data-a=nova-prova]'); await pg.fill('[name=assunto]', 'Leis de Newton'); await pg.click('button[value=ia]'); await pg.waitForSelector('[data-a=usar]', { timeout: 15000 });
  const t = await pg.textContent('#sugestoes'); assert.match(t, /UEMA 2022/); assert.match(t, /Gabarito não confirmado/); assert.equal(await pg.locator('#sugestoes .q').count(), 1, 'gabarito impossível é descartado'); assert.equal(await pg.locator('#sugestoes .q img').count(), 0);
  assert.equal(corpos.length, 2); assert.equal(corpos[1].messages[1].role, 'assistant'); assert.match(corpos[0].messages[0].content, /Física[\s\S]*Newton/);
  await pg.click('[data-a=usar]'); await pg.waitForSelector('[data-valor]');
  modo = '401'; await pg.click('button[value=ia]'); await pg.waitForFunction(() => /chave da IA não foi aceita/.test(document.querySelector('#status').textContent), null, { timeout: 15000 });
  console.log('busca com IA (simulada): tudo certo'); await b.close();
})().catch(x => { console.error(x); process.exit(1); });
