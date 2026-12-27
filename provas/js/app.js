/* Telas. Os dados ficam em memória (D) e são gravados no IndexedDB a cada mudança. */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const e = Core.escapar, L = Core.LETRAS, { html, num } = Impressao;
  const D = { questoes: [], provas: [], impressoes: [], turmas: [], resultados: [], enem: [] };
  const LOJAS_BACKUP = ['questoes', 'provas', 'impressoes', 'turmas', 'resultados'];
  let cfg = {}, tela = 'provas', provaId = null, notasId = null;
  const F = { q: { disc: '', busca: '' }, s: { assunto: '', qtd: 8, area: false, ano: '', lista: null, origem: '', vistas: new Set() } };
  let importadas = [], leituras = [], baixando = null, iaAborto = null;

  const novoId = n => { const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; return Array.from(crypto.getRandomValues(new Uint32Array(n || 8)), v => a[v % a.length]).join(''); };
  const achar = (l, id) => D[l].find(x => x.id === id);
  const lerNum = s => { const v = parseFloat(String(s).replace(',', '.')); return isFinite(v) && v >= 0 ? v : 0; };
  let relogio;
  function status(t, erro) { const s = $('#status'); s.textContent = t; s.className = erro ? 'erro' : ''; clearTimeout(relogio); relogio = setTimeout(() => { s.textContent = ''; }, erro ? 9000 : 4000); }
  async function gravar(l, x) { for (const i of [].concat(x)) { const k = D[l].findIndex(y => y.id === i.id); if (k < 0) D[l].push(i); else D[l][k] = i; } await DB.salvar(l, x); }
  async function remover(l, id) { D[l] = D[l].filter(x => x.id !== id); await DB.apagar(l, id); }
  const gravarCfg = () => DB.salvar('config', { ...cfg, id: 'config' });

  const opc = (lista, v, vazio) => (vazio != null ? `<option value="">${e(vazio)}</option>` : '') + lista.map(o => { const [k, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${e(k)}" ${String(k) === String(v) ? 'selected' : ''}>${e(t)}</option>`; }).join('');
  const discs = Object.keys(Core.DISCIPLINAS);
  const listaAssuntos = d => `<datalist id="assuntos">${Object.keys(Assuntos.LISTA[d] || {}).map(a => `<option value="${e(a)}">`).join('')}</datalist>`;

  /* ---------- Questão na tela ---------- */
  function qHtml(q, acoes, extra) {
    return `<article class="q" data-q="${e(q.id)}"><div><span class="etq">${e(q.disciplina || 'Matéria não identificada')}</span>${q.escrita ? '<span class="etq">Escrita</span>' : ''}${q.assunto ? `<span class="etq">${e(q.assunto)}</span>` : ''}${q.fonte ? `<span class="nota">${e(q.fonte)}</span>` : ''}
      ${q.url ? ` <a href="${e(q.url)}" target="_blank" rel="noopener noreferrer">abrir página</a>` : ''}${q.gabaritoIncerto ? ' <span class="etq al">Gabarito não confirmado: confira</span>' : q.daIA ? ' <span class="etq al">Encontrada por IA: confira</span>' : ''}${extra || ''}</div>
      <div class="corpo">${html(q.enunciado, q)}${q.escrita && q.resposta ? `<p class="nota"><b>Resposta esperada:</b></p>${html(q.resposta, q)}` : ''}<ul class="alts">${q.alternativas.map((a, i) => `<li class="${i === q.correta ? 'certa' : ''}"><b>${L[i]})</b><div>${html(a.texto, q)}${a.img ? Core.imgHtml(a.img) : ''}</div></li>`).join('')}</ul></div>
      <div class="acoes">${acoes}</div></article>`;
  }

  /* ---------- Provas ---------- */
  function telaProvas() {
    if (provaId && achar('provas', provaId)) return telaProva(achar('provas', provaId));
    return `<h1>Provas</h1><div class="painel linha"><button data-a="nova-prova">Nova prova</button></div>
      <div class="painel">${D.provas.length ? D.provas.slice().reverse().map(p => `<div class="item"><div class="txt"><b>${e(p.cab.titulo)}</b> <span class="nota">${e([p.cab.disciplina, p.cab.serie].filter(Boolean).join(' · '))} · ${p.itens.length} questões</span></div>
        <button class="mini" data-a="abrir-prova" data-id="${e(p.id)}">Abrir</button><button class="mini sec" data-a="copiar-prova" data-id="${e(p.id)}">Duplicar</button><button class="mini perigo" data-a="apagar-prova" data-id="${e(p.id)}">Apagar</button></div>`).join('') : '<p class="vazio">Você ainda não tem provas. Crie a primeira para preencher o cabeçalho e buscar questões.</p>'}</div>`;
  }
  const campo = (p, k, r, o) => `<label class="${(o || {}).c || ''}">${r}<input data-cab="${k}" value="${e(p.cab[k])}" type="${(o || {}).t || 'text'}" ${(o || {}).x || ''}></label>`;
  function telaProva(p) {
    const itens = p.itens.map(i => ({ ...i, q: achar('questoes', i.qid) })).filter(i => i.q);
    const soma = Math.round(itens.reduce((a, i) => a + i.valor, 0) * 100) / 100, total = lerNum(p.cab.valor);
    const imps = D.impressoes.filter(i => i.provaId === p.id).reverse();
    const logoSel = (k, r) => `<div class="logo-escolha">${Impressao.logoOk(p.cab[k]) ? `<img src="${e(p.cab[k])}" alt="">` : ''}<label>${r}<input type="file" accept="image/png,image/jpeg,image/webp" data-logo="${k}"></label>${p.cab[k] ? `<button class="mini sec" data-a="tirar-logo" data-k="${k}">Tirar</button>` : ''}</div>`;
    return `<div class="linha meio"><button class="sec" data-a="fechar-prova">← Provas</button><h1>${e(p.cab.titulo)}</h1></div>
    <details class="painel" ${p.itens.length ? '' : 'open'}><summary><b>Cabeçalho</b> <span class="nota">escola, matéria, ano, turma, data</span></summary><div class="grade" style="margin-top:10px">
      ${campo(p, 'titulo', 'Título da prova')}${campo(p, 'escola', 'Escola')}${campo(p, 'professor', 'Professor(a)')}
      <label>Disciplina<select data-cab="disciplina">${opc(discs, p.cab.disciplina)}</select></label>
      ${campo(p, 'serie', 'Série/ano', { x: 'list="series"' })}${campo(p, 'turma', 'Turma')}${campo(p, 'periodo', 'Período (ex.: 2º bimestre)')}${campo(p, 'anoLetivo', 'Ano letivo')}${campo(p, 'data', 'Data', { t: 'date' })}${campo(p, 'valor', 'Valor total', { x: 'inputmode="decimal"' })}</div>
      <datalist id="series"><option value="1º ano"><option value="2º ano"><option value="3º ano"></datalist>
      <label style="margin-top:10px">Instruções<textarea data-cab="instrucoes">${e(p.cab.instrucoes)}</textarea></label>
      <div class="linha" style="margin-top:10px">${logoSel('logoE', 'Logo da esquerda')}${logoSel('logoD', 'Logo da direita')}</div></details>
    <div class="dois"><div>
      <section class="painel" id="sugestoes">${painelBusca(p)}</section></div>
    <div><section class="painel"><h2>Questões da prova (${itens.length})</h2><p class="nota">${itens.filter(i => !i.q.escrita).length} de marcar e ${itens.filter(i => i.q.escrita).length} para escrever. As de escrever ficam sempre no fim.</p>
      ${itens.map((i, k) => `<div class="item"><b>${k + 1}</b><div class="txt" title="${e(resumo(i.q))}">${i.q.escrita ? '<span class="etq">Escrita</span>' : ''}${e(resumo(i.q))}</div><input data-valor="${k}" value="${e(num(i.valor))}" inputmode="decimal" aria-label="Valor da questão ${k + 1}">
        <button class="mini sec" data-a="subir" data-k="${k}" aria-label="Subir questão ${k + 1}" ${k ? '' : 'disabled'}>↑</button><button class="mini sec" data-a="descer" data-k="${k}" aria-label="Descer questão ${k + 1}" ${k < itens.length - 1 ? '' : 'disabled'}>↓</button>
        <button class="mini sec" data-a="ver-q" data-id="${e(i.qid)}">Ver</button><button class="mini perigo" data-a="tirar-q" data-k="${k}" aria-label="Tirar questão ${k + 1}">Tirar</button></div>`).join('') || '<p class="vazio">Nenhuma questão ainda. Busque ao lado ou escolha do seu banco.</p>'}
      <div class="linha meio" style="margin-top:10px"><button class="sec" data-a="nova-escrita">Nova questão escrita</button><button class="sec" data-a="do-banco">Escolher do meu banco</button><button class="sec" data-a="dividir" ${itens.length ? '' : 'disabled'}>Dividir o valor igualmente</button>
      <span class="${soma === total ? 'nota' : 'aviso'}">Soma: ${num(soma)} de ${num(total)}</span></div></section>
    <section class="painel"><h2>Gerar a prova</h2><div class="grade">
      <label>Tipos de prova<select data-op="tipos">${opc([1, 2, 3, 4, 5, 6], p.op.tipos)}</select></label>
      <label>Colunas<select data-op="colunas">${opc([1, 2], p.op.colunas)}</select></label>
      <label>Tamanho da letra<select data-op="fonte">${opc([9, 10, 11, 12, 14, 16], p.op.fonte)}</select></label>
      <label>Cartão-resposta<select data-op="cartao">${opc([['junto', 'Na primeira página'], ['separado', 'Em folha separada']], p.op.cartao)}</select></label>
      <label>Turma<select data-op="turmaId">${opc(D.turmas.map(t => [t.id, `${t.nome} (${t.alunos.length} alunos)`]), p.op.turmaId, 'Sem nomes: uma de cada tipo')}</select></label></div>
      <div style="margin:10px 0"><label class="check"><input type="checkbox" data-op="embQ" ${p.op.embQ ? 'checked' : ''}> Embaralhar questões</label><label class="check"><input type="checkbox" data-op="embA" ${p.op.embA ? 'checked' : ''}> Embaralhar alternativas</label><label class="check"><input type="checkbox" data-op="mostrarFonte" ${p.op.mostrarFonte ? 'checked' : ''}> Mostrar a fonte da questão</label></div>
      <button data-a="gerar" ${itens.length ? '' : 'disabled'}>Gerar e imprimir</button>
      <p class="nota">Com uma turma escolhida, sai uma prova por aluno, já com o nome. O tipo A mantém a ordem original.</p>
      ${imps.length ? `<h3>Já geradas</h3>${imps.map(i => `<div class="item"><div class="txt">${e(new Date(i.criada).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }))} · ${i.tipos.length} tipo(s) · ${i.questoes.length + (i.escritas || []).length} questões${i.turma ? ' · ' + e(i.turma) : ''} <span class="nota">código ${e(i.id)}</span></div><button class="mini sec" data-a="reimprimir" data-id="${e(i.id)}">Abrir</button></div>`).join('')}` : ''}</section></div></div>`;
  }
  const resumo = q => q.enunciado.replace(/!\[[^\]]*\]\([^)]*\)/g, '[imagem] ').replace(/[*\s]+/g, ' ').trim().slice(0, 160);

  /* ---------- Busca na internet, dentro da prova ---------- */
  function painelBusca(p) {
    const d = p.cab.disciplina, s = F.s;
    return `<h2>Buscar questões de ${e(d)} na internet</h2>
      <form data-f="busca"><div class="linha"><label class="cresce">Assunto<input name="assunto" list="assuntos" value="${e(s.assunto)}" placeholder="Escolha um assunto ou digite palavras" autocomplete="off"></label>
      <label style="width:90px">Quantas<input name="qtd" type="number" min="1" max="20" value="${s.qtd}"></label><label style="width:110px">Ano<select name="ano">${opc([...new Set(D.enem.map(q => q.ano))].sort((a, b) => b - a), s.ano, 'Todos')}</select></label></div>${listaAssuntos(d)}
      <div class="linha" style="margin-top:8px"><button name="o" value="enem" ${baixando || iaAborto ? 'disabled' : ''}>Sugerir do ENEM</button><button class="sec" name="o" value="ia" ${baixando || iaAborto ? 'disabled' : ''}>Pesquisar na web com IA</button><button type="button" class="sec" data-a="google">Abrir no Google</button>
      ${iaAborto ? '<button type="button" class="perigo" data-a="cancelar-ia">Cancelar</button>' : ''}</div>
      ${d === 'Matemática' || d === 'Inglês' || d === 'Espanhol' ? '' : `<label class="check" style="margin-top:8px"><input type="checkbox" name="area" ${s.area ? 'checked' : ''}> Incluir questões do ENEM da mesma área que não identifiquei como ${e(d)}</label>`}</form>
      <p id="andamento" class="nota" role="status">${e(baixando || '')}</p>
      ${s.lista ? (s.lista.length ? s.lista.map(q => qHtml(q, `<button data-a="usar" data-id="${e(q.id)}">Usar na prova</button><button class="sec" data-a="guardar" data-id="${e(q.id)}">Só guardar no banco</button><button class="sec" data-a="dispensar" data-id="${e(q.id)}">Dispensar</button>`)).join('') + (s.origem === 'enem' ? '<button class="sec" data-a="outras">Trazer outras</button>' : '')
        : '<p class="vazio">Não achei mais questões sobre isso. Tente outra palavra, tire o ano ou inclua a área toda.</p>') : ''}`;
  }
  const redesenharBusca = () => { const p = achar('provas', provaId), s = $('#sugestoes'); if (tela === 'provas' && p && s) s.innerHTML = painelBusca(p); };
  const andamento = t => { baixando = t; const a = $('#andamento'); if (a) a.textContent = t || ''; };

  async function baixarEnem() {
    const temos = new Set(D.enem.map(q => q.ano));
    andamento('Consultando a fonte de questões…');
    const faltam = (await Fontes.anos()).filter(a => !temos.has(a));
    for (let i = 0; i < faltam.length; i++) {
      andamento(`Baixando o ENEM ${faltam[i]} (${i + 1} de ${faltam.length}). Isso só acontece uma vez.`);
      await gravar('enem', await Fontes.baixarAno(faltam[i]));
    }
    cfg.enemCompleto = true; await gravarCfg();
  }
  function sugerirEnem(p) {
    const s = F.s, d = p.cab.disciplina, area = Core.DISCIPLINAS[d];
    const usadas = new Set(p.itens.map(i => i.qid));
    const boas = D.enem.filter(q => (q.disciplina === d || (s.area && q.area === area)) && (!s.ano || q.ano === +s.ano) && !usadas.has(q.id) && !s.vistas.has(q.id))
      // A questão da matéria vem antes das da área; o sorteio desempata para variar as provas.
      .map(q => ({ q, r: Assuntos.relevancia(q, d, s.assunto) })).filter(x => x.r > 0).map(x => ({ q: x.q, r: x.r + (x.q.disciplina === d ? 100 : 0) + Math.random() }))
      .sort((a, b) => b.r - a.r).slice(0, s.qtd).map(x => x.q);
    boas.forEach(q => s.vistas.add(q.id)); s.lista = boas; s.origem = 'enem';
  }
  async function buscar(form, origem) {
    const p = achar('provas', provaId), s = F.s;
    s.assunto = form.assunto.value.trim(); s.qtd = Math.min(20, Math.max(1, +form.qtd.value || 6)); s.ano = form.ano.value; s.area = !!(form.area && form.area.checked); s.vistas = new Set();
    if (origem === 'enem') {
      if (!cfg.enemCompleto) {
        baixando = 'Consultando a fonte de questões…'; redesenharBusca();
        try { await baixarEnem(); } catch (er) { status(er.message, true); }
        baixando = null;
        if (!D.enem.length) { redesenharBusca(); return; }
      }
      sugerirEnem(p); redesenharBusca(); return;
    }
    if (!cfg.chaveIA) return janela(`<h2>Pesquisa na web com IA</h2><p>Para pesquisar em toda a internet, cadastre uma chave da API do Claude em Configurações. O uso é cobrado na sua conta da Anthropic.</p><p>Sem chave, você ainda pode usar o ENEM ou "Abrir no Google" e colar as questões em Meu banco → Colar questões.</p><div class="linha"><button data-a="ir-config">Ir para Configurações</button><button class="sec" data-a="fechar">Fechar</button></div>`);
    if (!s.assunto) return status('Digite o assunto para pesquisar na web.', true);
    iaAborto = new AbortController(); baixando = 'Pesquisando na internet… pode levar alguns minutos.'; redesenharBusca();
    try {
      const r = await IA.buscar({ chave: cfg.chaveIA, disciplina: p.cab.disciplina, serie: p.cab.serie, assunto: s.assunto, qtd: s.qtd, sinal: iaAborto.signal, aoAndar: andamento, evitar: p.itens.map(i => (achar('questoes', i.qid) || {}).fonte).filter(Boolean) });
      s.lista = r.questoes; s.origem = 'ia'; if (r.observacao) status(r.observacao);
    } catch (er) { status(er.message, true); }
    iaAborto = null; baixando = null; redesenharBusca();
  }
  async function guardarSugestao(id) {
    const q = F.s.lista.find(x => x.id === id), ja = achar('questoes', id); if (ja) return ja;
    const { questao, falhou } = await Fontes.comImagens(q);
    if (!questao.assunto) questao.assunto = Object.keys(Assuntos.LISTA[q.disciplina] || {}).find(a => a === F.s.assunto) || '';
    if (!questao.disciplina) questao.disciplina = achar('provas', provaId).cab.disciplina;
    await gravar('questoes', questao);
    if (falhou) status('Guardei a questão, mas uma imagem não baixou: ela só aparece com internet.', true);
    return questao;
  }
  const redividir = p => Core.dividirValor(lerNum(p.cab.valor), p.itens.length).forEach((v, i) => { p.itens[i].valor = v; });
  const ordenar = p => p.itens.sort((a, b) => ehEscrita(a) - ehEscrita(b));
  const ehEscrita = i => +!!(achar('questoes', i.qid) || {}).escrita;
  function porNaProva(p, qid) {
    if (p.itens.some(i => i.qid === qid)) return true;
    if (p.itens.length >= Core.MAX_QUESTOES) { status(`O cartão-resposta aceita até ${Core.MAX_QUESTOES} questões.`, true); return false; }
    p.itens.push({ qid, valor: 0 }); ordenar(p); if (!p.valorManual) redividir(p); return true;
  }

  /* ---------- Banco ---------- */
  function telaBanco() {
    const ds = [...new Set(D.questoes.map(q => q.disciplina))].sort();
    return `<h1>Meu banco de questões</h1><div class="painel linha"><button data-a="editar-q">Nova questão</button><button class="sec" data-a="colar">Colar questões</button><label class="cresce">Procurar<input data-fq="busca" value="${e(F.q.busca)}"></label><label>Disciplina<select data-fq="disc">${opc(ds, F.q.disc, 'Todas')}</select></label></div><div id="lista-q">${listaBanco()}</div>`;
  }
  const filtradas = () => D.questoes.filter(q => (!F.q.disc || q.disciplina === F.q.disc) && Core.combina([q.enunciado, q.assunto, q.fonte, q.serie].join(' '), F.q.busca)).reverse();
  function listaBanco() {
    const l = filtradas();
    return l.slice(0, 60).map(q => qHtml(q, `<button class="sec" data-a="editar-q" data-id="${e(q.id)}">Editar</button><button class="perigo" data-a="apagar-q" data-id="${e(q.id)}">Apagar</button>`)).join('') + (l.length > 60 ? `<p class="nota">Mostrando 60 de ${l.length}. Use a procura para achar as outras.</p>` : '')
      || `<p class="painel vazio">${D.questoes.length ? 'Nenhuma questão com esse filtro.' : 'Seu banco está vazio. Crie uma questão, cole de um texto ou busque na internet dentro de uma prova.'}</p>`;
  }
  let editando = null, vaiPraProva = false;
  function editorQuestao(id, escrita) {
    vaiPraProva = !!escrita;
    const q = achar('questoes', id);
    editando = q ? structuredClone(q) : { id: novoId(), enunciado: '', alternativas: Array.from({ length: 5 }, () => ({ texto: '', img: null })), correta: 0, disciplina: cfg.disciplina, assunto: '', serie: '', fonte: '', imagens: {}, escrita: !!escrita };
    if (escrita) { editando.disciplina = prova().cab.disciplina; editando.serie = prova().cab.serie; }
    editando.imagens = editando.imagens || {};
    const n = editando;
    janela(`<h2>${q ? 'Editar' : 'Nova'} questão</h2><form data-f="questao" class="${n.escrita ? 'esc' : ''}"><label style="width:220px;margin-bottom:8px">Tipo<select name="tipo">${opc([['o', 'De marcar'], ['e', 'Escrita']], n.escrita ? 'e' : 'o')}</select></label><label>Enunciado<textarea name="enunciado" rows="7" required>${e(n.enunciado)}</textarea></label>
      <p class="nota">Equação: \\( x^2 + 1 \\). Negrito: **texto**. A imagem entra onde aparecer ![](img:...).</p><label>Adicionar imagem ao enunciado<input type="file" accept="image/*" data-img-q></label>
      <div class="so-esc"><label style="width:220px;margin-top:8px">Linhas para a resposta<input name="linhas" type="number" min="0" max="40" value="${e(n.linhas == null ? 8 : n.linhas)}"></label><label style="margin:8px 0">Resposta esperada (só aparece no gabarito do professor)<textarea name="resposta">${e(n.resposta)}</textarea></label></div>
      <div class="so-obj"><h3>Alternativas (marque a correta)</h3>${L.split('').map((l, i) => { const a = n.alternativas[i] || { texto: '' }; return `<div class="linha meio" style="margin-bottom:6px"><input type="radio" name="correta" value="${i}" aria-label="${l} é a correta" ${i === n.correta ? 'checked' : ''}><b>${l})</b><input class="cresce" style="width:auto" name="alt${i}" value="${e(a.texto)}" aria-label="Alternativa ${l}" ${a.img ? 'placeholder="(imagem)"' : ''}></div>`; }).join('')}</div>
      <div class="grade"><label>Disciplina<select name="disciplina">${opc(discs, n.disciplina)}</select></label><label>Assunto<input name="assunto" value="${e(n.assunto)}"></label><label>Série/ano<input name="serie" value="${e(n.serie)}"></label><label>Fonte<input name="fonte" value="${e(n.fonte)}"></label></div>
      <label class="check so-obj" style="margin:10px 0"><input type="checkbox" name="ordemFixa" ${n.ordemFixa ? 'checked' : ''}> Não embaralhar as alternativas desta questão</label>
      <h3>Como vai ficar</h3><div class="q" id="previa-q"></div><div class="linha"><button>Salvar questão</button><button type="button" class="sec" data-a="fechar">Cancelar</button></div></form>`);
    previaQ();
  }
  function lerEditor() {
    const f = $('form[data-f=questao]'), n = editando, alts = L.split('').map((_, i) => ({ texto: f['alt' + i].value.trim(), img: (n.alternativas[i] || {}).img || null }));
    const marcada = +f.correta.value, cheias = alts.map((a, i) => ({ a, i })).filter(x => x.a.texto || x.a.img);
    const escrita = f.tipo.value === 'e'; f.classList.toggle('esc', escrita);
    return { ...n, escrita, linhas: Math.min(40, Math.max(0, Math.round(+f.linhas.value) || 0)), resposta: f.resposta.value.trim(), enunciado: f.enunciado.value.trim(), alternativas: escrita ? [] : cheias.map(x => x.a), correta: escrita ? -1 : cheias.findIndex(x => x.i === marcada), disciplina: f.disciplina.value, assunto: f.assunto.value.trim(), serie: f.serie.value.trim(), fonte: f.fonte.value.trim(), ordemFixa: f.ordemFixa.checked, gabaritoIncerto: false, daIA: false };
  }
  const previaQ = () => { const q = lerEditor(); $('#previa-q').innerHTML = html(q.enunciado, q) + `<ul class="alts">${q.alternativas.map((a, i) => `<li class="${i === q.correta ? 'certa' : ''}"><b>${L[i]})</b><div>${html(a.texto, q)}${a.img ? Core.imgHtml(a.img) : ''}</div></li>`).join('')}</ul>`; };

  function janelaColar() {
    importadas = [];
    janela(`<h2>Colar questões</h2><p class="nota">Copie de um PDF, site ou Word e cole aqui. O programa separa pelo número da questão e pelas letras A), B), C)... Questão sem alternativas entra como escrita. O gabarito pode vir em cada questão ("Gabarito: B") ou no final ("1-A 2-C").</p>
      <label>Texto<textarea id="texto-colar" rows="10" placeholder="1) Enunciado...&#10;a) ...&#10;b) ...&#10;Gabarito: B"></textarea></label><div class="grade" style="margin-top:8px"><label>Disciplina<select id="colar-disc">${opc(discs, cfg.disciplina)}</select></label><label>Assunto<input id="colar-assunto"></label><label>Fonte<input id="colar-fonte" placeholder="Ex.: UEMA 2022"></label></div>
      <div id="previa-colar"></div><div class="linha" style="margin-top:12px"><button data-a="salvar-coladas" disabled>Salvar no banco</button><button class="sec" data-a="fechar">Cancelar</button></div>`);
  }
  function previaColar() {
    importadas = Core.importarTexto($('#texto-colar').value); const ok = importadas.filter(q => !q.avisos.length).length;
    $('#previa-colar').innerHTML = importadas.length ? `<h3>${importadas.length} questões encontradas, ${ok} prontas</h3>` + importadas.map((q, i) => `<div class="q"><b>${i + 1}</b> ${q.escrita ? '<span class="etq">Escrita</span>' : ''}${html(q.enunciado, q)}<ul class="alts">${q.alternativas.map((a, k) => `<li class="${k === q.correta ? 'certa' : ''}"><b>${L[k]})</b><div>${html(a.texto, q)}</div></li>`).join('')}</ul>
      ${q.alternativas.length > 1 ? `<label style="width:140px">Correta<select data-gab="${i}">${opc(q.alternativas.map((_, k) => [k, L[k]]), q.correta, 'Escolha')}</select></label>` : ''}<span class="aviso" data-av="${i}">${e(q.avisos.join(', '))}</span></div>`).join('') : '';
    $('[data-a=salvar-coladas]').disabled = !ok;
  }

  /* ---------- Turmas ---------- */
  const telaTurmas = () => `<h1>Turmas</h1><div class="painel"><button data-a="editar-turma">Nova turma</button></div><div class="painel">${D.turmas.map(t => `<div class="item"><div class="txt"><b>${e(t.nome)}</b> <span class="nota">${t.alunos.length} alunos</span></div><button class="mini sec" data-a="editar-turma" data-id="${e(t.id)}">Editar</button><button class="mini perigo" data-a="apagar-turma" data-id="${e(t.id)}">Apagar</button></div>`).join('') || '<p class="vazio">Cadastre uma turma para imprimir a prova com o nome de cada aluno. Na correção, a nota já vai para o aluno certo.</p>'}</div>`;
  function editorTurma(id) {
    const t = achar('turmas', id) || { id: '', nome: '', alunos: [] };
    janela(`<h2>${id ? 'Editar' : 'Nova'} turma</h2><form data-f="turma" data-id="${e(t.id)}"><label>Nome da turma<input name="nome" required value="${e(t.nome)}" placeholder="Ex.: 1º ano A"></label><label style="margin-top:8px">Alunos, um por linha<textarea name="alunos" rows="14" required>${e(t.alunos.map(a => a.nome).join('\n'))}</textarea></label><p class="nota">Pode colar a coluna de nomes de uma planilha. O número na frente é ignorado: a numeração segue a ordem da lista.</p><div class="linha"><button>Salvar turma</button><button type="button" class="sec" data-a="fechar">Cancelar</button></div></form>`);
  }

  /* ---------- Correção ---------- */
  const alunosDe = imp => imp.alunos || (D.turmas.find(t => t.id === imp.turmaId) || {}).alunos || [];
  function telaCorrigir() {
    return `<h1>Corrigir</h1><div class="painel"><label>Fotos ou PDF escaneado dos cartões<input type="file" id="arquivos" accept="image/*,application/pdf" multiple></label><p class="nota">Deixe o cartão inteiro na foto, com os quatro quadrados pretos e o QR code visíveis. Vários cartões: uma foto por cartão ou um PDF com uma página para cada.</p>
      ${D.impressoes.length ? `<div class="linha"><label class="cresce">Ou lance as respostas à mão<select id="manual">${opc(D.impressoes.slice().reverse().map(i => [i.id, `${i.cab.titulo}${i.turma ? ' · ' + i.turma : ''} (${i.id})`]))}</select></label><button class="sec" data-a="lancar">Lançar à mão</button></div>` : ''}</div>
      <p id="lendo" class="nota" role="status"></p><div id="leituras">${leituras.map(leituraHtml).join('')}</div>`;
  }
  function leituraHtml(l, i) {
    if (l.erro) return `<div class="painel" data-l="${i}"><b>${e(l.arquivo)}</b> <span class="erro">${e(l.erro)}</span> <button class="mini sec" data-a="fechar-leitura" data-i="${i}">Dispensar</button></div>`;
    const imp = achar('impressoes', l.imp), t = imp.tipos[l.tipo], r = Core.corrigir(t, l.respostas), al = alunosDe(imp), esc = imp.escritas || [], pend = l.conferir.filter(Boolean).length;
    const ja = l.alunoId && !l.salvo && achar('resultados', imp.id + ':' + l.alunoId);
    return `<div class="painel" data-l="${i}"><div class="linha meio"><b>${e(imp.cab.titulo)} · tipo ${t.letra}</b><span class="nota">${e(l.arquivo)}</span>${l.salvo ? '<span class="ok">Nota salva</span>' : pend ? `<span class="aviso">${pend} para conferir</span>` : ''}</div>
      <div class="${l.img ? 'leitura' : ''}" style="margin-top:10px">${l.img ? `<div><canvas data-foto="${i}"></canvas></div>` : ''}<div>
      ${l.manual ? `<label>Tipo da prova<select data-ltipo="${i}">${opc(imp.tipos.map((x, k) => [k, x.letra]), l.tipo)}</select></label>` : ''}
      ${al.length ? `<label>Aluno(a)<select data-laluno="${i}">${opc(al.map(a => [a.id, `${a.num} - ${a.nome}`]), l.alunoId, 'Escolha')}</select></label>` : `<label>Aluno(a)<input data-lnome="${i}" value="${e(l.nome)}" placeholder="Nome do aluno"></label>`}
      <p><b>Nota${esc.length ? ' das questões de marcar' : ''}: ${num(r.nota)}</b> · ${r.acertos} de ${t.itens.length} certas</p>${esc.length ? '<p class="nota">Depois de salvar, lance os pontos das escritas em Notas.</p>' : ''}<div class="resps">${t.itens.map((it, k) => `<label class="${l.conferir[k] ? 'pend' : ''}" title="${e(l.conferir[k] || '')}">${k + 1}<select data-lresp="${i}" data-k="${k}" aria-label="Resposta da questão ${k + 1}">${opc([...L.slice(0, imp.nAlt)].map((x, z) => [z, x]).concat([[-1, 'Em branco'], [-2, 'Dupla']]), l.respostas[k])}</select><span class="${l.respostas[k] === it.gab ? 'ok' : 'erro'}">${l.respostas[k] === it.gab ? '✓' : '✗'}</span></label>`).join('')}</div>
      ${ja ? `<p class="aviso">Este aluno já tem nota ${num(notaAtual(imp, ja).nota)} nesta prova. Salvar substitui${esc.length ? ' as questões de marcar e mantém os pontos das escritas' : ''}.</p>` : ''}
      <div class="linha" style="margin-top:10px"><button data-a="salvar-leitura" data-i="${i}">${l.salvo ? 'Salvar de novo' : pend ? 'Conferi, salvar nota' : 'Salvar nota'}</button><button class="sec" data-a="fechar-leitura" data-i="${i}">${l.salvo ? 'Fechar' : 'Descartar'}</button></div></div></div></div>`;
  }
  function pintarFotos() {
    $$('canvas[data-foto]').forEach(c => {
      const l = leituras[+c.dataset.foto], g = c.getContext('2d'), t = achar('impressoes', l.imp).tipos[l.tipo]; c.width = l.img.width; c.height = l.img.height; g.drawImage(l.img, 0, 0); g.lineWidth = Math.max(2, l.raioPx / 5);
      l.posicoes.forEach((alts, k) => alts.forEach(([x, y], z) => {
        const marcada = l.respostas[k] === z, certa = t.itens[k].gab === z; if (!marcada && !certa) return;
        g.strokeStyle = marcada ? (certa ? '#1b8a2f' : '#d02525') : '#1f6fd0'; g.setLineDash(marcada ? [] : [4, 4]); g.beginPath(); g.arc(x, y, l.raioPx * 1.35, 0, 7); g.stroke();
      }));
    });
  }
  function redesenharLeitura(i) { const n = $(`[data-l="${i}"]`); if (n) { n.outerHTML = leituraHtml(leituras[i], i); pintarFotos(); } }
  function lerCanvas(cv, nome) {
    const im = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height), r = Omr.ler(im.data, cv.width, cv.height, jsQR);
    if (r.erro) return { erro: r.erro, arquivo: nome, semCartao: !r.cod };
    const imp = achar('impressoes', r.cod.impressao);
    if (!imp || !imp.tipos[r.cod.tipo] || imp.questoes.length !== r.cod.n) return { erro: `Este cartão é da prova ${r.cod.impressao}, que não está neste computador. Se ela foi feita em outro, restaure o backup.`, arquivo: nome };
    const aluno = alunosDe(imp).find(a => a.id === r.cod.aluno);
    return { arquivo: nome, imp: imp.id, tipo: r.cod.tipo, respostas: r.respostas, conferir: r.conferir, alunoId: aluno ? aluno.id : '', nome: '', img: cv, posicoes: r.posicoes, raioPx: r.raioPx };
  }
  const tela2d = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  async function lerArquivos(arqs) {
    const avisar = t => { const a = $('#lendo'); if (a) a.textContent = t; }; let semCartao = 0;
    const entra = async l => {
      if (!l.erro && l.alunoId && !l.conferir.some(Boolean) && !achar('resultados', l.imp + ':' + l.alunoId) && !leituras.some(x => x.imp === l.imp && x.alunoId === l.alunoId)) await salvarLeitura(l);
      leituras.push(l); const d = $('#leituras'); if (d) { d.insertAdjacentHTML('beforeend', leituraHtml(l, leituras.length - 1)); pintarFotos(); } await new Promise(r => setTimeout(r));
    };
    for (const a of arqs) {
      avisar(`Lendo ${a.name}…`);
      try {
        if (a.type === 'application/pdf' || /\.pdf$/i.test(a.name)) {
          const pdf = await pdfjsLib.getDocument({ data: await a.arrayBuffer(), isEvalSupported: false }).promise;
          for (let n = 1; n <= pdf.numPages; n++) {
            avisar(`Lendo ${a.name}, página ${n} de ${pdf.numPages}…`);
            const pg = await pdf.getPage(n), v0 = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: 1900 / Math.max(v0.width, v0.height) }), c = tela2d(Math.round(v.width), Math.round(v.height));
            await pg.render({ canvasContext: c.getContext('2d', { willReadFrequently: true }), viewport: v }).promise;
            const l = lerCanvas(c, `${a.name}, página ${n}`); if (l.semCartao) semCartao++; else await entra(l);
          }
        } else {
          const b = await createImageBitmap(a, { imageOrientation: 'from-image' }), f = Math.min(1, 2000 / Math.max(b.width, b.height)), c = tela2d(Math.round(b.width * f), Math.round(b.height * f)), g = c.getContext('2d', { willReadFrequently: true });
          g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, c.width, c.height); b.close(); await entra(lerCanvas(c, a.name));
        }
      } catch (er) { console.error(er); await entra({ erro: 'Não consegui abrir este arquivo. Use foto JPG ou PNG, ou PDF.', arquivo: a.name }); }
    }
    avisar(`${arqs.length} arquivo(s) lido(s).` + (semCartao ? ` ${semCartao} página(s) de PDF sem cartão legível: confira se são só páginas de questões.` : ''));
  }
  async function salvarLeitura(l) {
    const imp = achar('impressoes', l.imp), r = Core.corrigir(imp.tipos[l.tipo], l.respostas), a = alunosDe(imp).find(x => x.id === l.alunoId);
    const antes = l.resId;
    l.resId = a ? imp.id + ':' + a.id : antes || imp.id + ':m-' + novoId();
    // Trocar o aluno depois de salvar move a nota, em vez de deixá-la também no aluno errado.
    const velho = achar('resultados', antes);
    if (antes && antes !== l.resId) await remover('resultados', antes);
    const pontos = (achar('resultados', l.resId) || velho || {}).escritas || [];
    await gravar('resultados', { escritas: pontos, id: l.resId, impressaoId: imp.id, provaId: imp.provaId, tipo: l.tipo, alunoId: a ? a.id : '', num: a ? a.num : '', nome: a ? a.nome : l.nome, respostas: l.respostas.slice(), acertos: r.acertos, nota: r.nota, quando: Date.now() });
    l.conferir = l.conferir.map(() => null); l.salvo = true;
  }

  /* ---------- Notas ---------- */
  const resDe = id => D.resultados.filter(r => r.impressaoId === id).sort((a, b) => (a.num || 999) - (b.num || 999) || a.nome.localeCompare(b.nome));
  const notaAtual = (imp, r) => { const c = Core.corrigir(imp.tipos[r.tipo], r.respostas); return { ...c, ...Core.somarEscritas(c.nota, imp.escritas || [], r.escritas) }; };
  function telaNotas() {
    const imps = D.impressoes.slice().reverse(); if (!imps.length) return '<h1>Notas</h1><p class="painel vazio">As notas aparecem aqui depois que você gerar e corrigir uma prova.</p>';
    const imp = achar('impressoes', notasId) || imps.find(i => resDe(i.id).length) || imps[0]; notasId = imp.id; const rs = resDe(imp.id), cs = rs.map(r => notaAtual(imp, r)), n = imp.questoes.length, esc = imp.escritas || [], prontas = cs.filter(c => !c.pendentes);
    const falta = alunosDe(imp).filter(a => !rs.some(r => r.alunoId === a.id));
    return `<h1>Notas</h1><div class="painel linha"><label class="cresce">Prova<select id="sel-notas">${opc(imps.map(i => [i.id, `${i.cab.titulo}${i.turma ? ' · ' + i.turma : ''} · ${new Date(i.criada).toLocaleDateString('pt-BR')} (${i.id})`]), imp.id)}</select></label><button data-a="excel" ${rs.length ? '' : 'disabled'}>Baixar planilha Excel</button></div>
      ${rs.length ? `<div class="painel"><p><b>Média ${prontas.length ? num(Math.round(prontas.reduce((a, c) => a + c.nota, 0) / prontas.length * 100) / 100) : '-'}</b> · ${prontas.length} ${prontas.length === 1 ? 'nota completa' : 'notas completas'}${prontas.length < rs.length ? ` · <span class="aviso">${rs.length - prontas.length} sem os pontos das escritas</span>` : ''}${falta.length ? ` · faltam ${falta.length}: ${e(falta.map(a => a.nome).join(', '))}` : ''}</p><div class="rolar"><table class="dados"><tr><th>Nº</th><th>Aluno(a)</th><th>Tipo</th><th>Acertos</th>${esc.map((q, k) => `<th>Q${n + k + 1} escrita (até ${num(q.valor)})</th>`).join('')}<th>Nota</th><th></th></tr>${rs.map((r, i) => `<tr><td>${e(r.num)}</td><td>${e(r.nome || 'Sem nome')}</td><td>${imp.tipos[r.tipo].letra}</td><td class="n">${cs[i].acertos} de ${n}</td>${esc.map((q, k) => `<td><input style="width:80px" inputmode="decimal" data-pontos="${e(r.id)}" data-k="${k}" value="${(r.escritas || [])[k] == null ? '' : num(r.escritas[k])}" aria-label="Pontos de ${e(r.nome || 'sem nome')} na questão ${n + k + 1}"></td>`).join('')}<td class="n"><b>${num(cs[i].nota)}</b>${cs[i].pendentes ? ' <span class="aviso">parcial</span>' : ''}</td><td><button class="mini sec" data-a="rever" data-id="${e(r.id)}">Rever</button> <button class="mini perigo" data-a="apagar-res" data-id="${e(r.id)}">Apagar</button></td></tr>`).join('')}</table></div></div>
      <div class="painel" ${n ? '' : 'hidden'}><h2>Acertos por questão</h2><p class="nota">Numeração do tipo A.</p><div class="rolar"><table class="dados"><tr><th>Questão</th><th>Acertos</th><th>Resposta certa</th><th>Mais marcada entre os erros</th><th>Enunciado</th></tr>${imp.questoes.map((q, k) => { const c = cs.filter(x => x.porOriginal[k].certo).length, er = {}; cs.forEach(x => { const o = x.porOriginal[k]; if (!o.certo && o.marcada >= 0) er[o.marcada] = (er[o.marcada] || 0) + 1; }); const m = Object.entries(er).sort((a, b) => b[1] - a[1])[0];
        return `<tr><td>${k + 1}</td><td class="n">${Math.round(c / rs.length * 100)}%</td><td>${L[q.correta]}</td><td>${m ? `${L[m[0]]} (${m[1]})` : '-'}</td><td>${e(resumo(q).slice(0, 90))}</td></tr>`; }).join('')}</table></div></div>` : '<p class="painel vazio">Nenhum cartão corrigido ainda. Vá em Corrigir e envie as fotos.</p>'}`;
  }
  function excel() {
    const imp = achar('impressoes', notasId), rs = resDe(imp.id), cs = rs.map(r => notaAtual(imp, r)), esc = imp.escritas || [], marca = m => m === -1 ? 'branco' : m === -2 ? 'dupla' : L[m];
    const wb = XLSX.utils.book_new(), por = (l, n) => { const s = XLSX.utils.aoa_to_sheet(l); s['!cols'] = l[0].map((_, i) => ({ wch: i === 1 ? 34 : 9 })); XLSX.utils.book_append_sheet(wb, s, n); };
    por([['Nº', 'Aluno(a)', 'Tipo', 'Acertos', 'Nota', ...imp.questoes.map((_, i) => 'Q' + (i + 1)), ...esc.map((_, i) => `Q${imp.questoes.length + i + 1} (escrita)`)], ...rs.map((r, i) => [r.num, r.nome, imp.tipos[r.tipo].letra, cs[i].acertos, cs[i].pendentes ? cs[i].nota + ' (parcial)' : cs[i].nota, ...cs[i].porOriginal.map(o => marca(o.marcada)), ...esc.map((_, k) => (r.escritas || [])[k] == null ? '' : r.escritas[k])]), ['', 'Gabarito (ordem do tipo A)', '', '', '', ...imp.questoes.map(q => L[q.correta])]], 'Notas');
    por([['Questão', 'Enunciado', 'Assunto', '% acerto'], ...imp.questoes.map((q, k) => [k + 1, resumo(q), q.assunto || '', Math.round(cs.filter(c => c.porOriginal[k].certo).length / rs.length * 100)])], 'Questões');
    XLSX.writeFile(wb, `notas-${Core.semAcento(imp.cab.titulo).replace(/[^a-z0-9]+/g, '-')}-${imp.id}.xlsx`);
  }

  /* ---------- Configurações ---------- */
  const cc = (k, r, t) => `<label>${r}<input data-cfg="${k}" value="${e(cfg[k])}" type="${t || 'text'}" autocomplete="off"></label>`;
  const telaConfig = () => `<h1>Configurações</h1><section class="painel"><h2>Seus dados</h2><p class="nota">Toda prova nova já começa com estes dados no cabeçalho.</p><div class="grade"><label>Minha disciplina<select data-cfg="disciplina">${opc(discs, cfg.disciplina)}</select></label>${cc('professor', 'Professor(a)')}${cc('escola', 'Escola')}${cc('anoLetivo', 'Ano letivo')}</div></section>
    <section class="painel"><h2>Backup</h2><p class="nota">Suas provas, turmas e notas ficam só neste navegador. Limpar os dados do navegador apaga tudo, então salve um backup com frequência. O arquivo tem nomes e notas de alunos.</p><div class="linha"><button data-a="backup">Salvar backup</button><label>Restaurar backup<input type="file" id="restaurar" accept=".json"></label></div></section>
    <section class="painel"><h2>Questões do ENEM</h2><p>${D.enem.length ? `${D.enem.length} questões baixadas.` : 'Ainda não baixadas: isso acontece na primeira busca.'}</p><button class="sec" data-a="atualizar-enem">Procurar anos novos</button> <span id="andamento" class="nota">${e(baixando || '')}</span></section>
    <section class="painel"><h2>Pesquisa na web com IA (opcional)</h2><p class="nota">Usa a API do Claude, com cobrança por uso na sua conta. Crie a chave em <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noopener">platform.claude.com</a> e defina um limite de gasto lá. A chave fica guardada neste navegador e não entra no backup. Não cadastre em computador compartilhado.</p>${cc('chaveIA', 'Chave da API', 'password')}</section>`;

  /* ---------- Desenho geral ---------- */
  const TELAS = { provas: ['Provas', telaProvas], banco: ['Meu banco', telaBanco], turmas: ['Turmas', telaTurmas], corrigir: ['Corrigir', telaCorrigir], notas: ['Notas', telaNotas], config: ['Configurações', telaConfig] };
  function desenhar() {
    $('#menu').innerHTML = Object.keys(TELAS).map(k => `<button data-a="ir" data-t="${k}" class="${k === tela ? 'ativo' : ''}" ${k === tela ? 'aria-current="page"' : ''}>${TELAS[k][0]}</button>`).join('');
    $('#tela').innerHTML = TELAS[tela][1](); if (tela === 'corrigir') pintarFotos();
  }
  function janela(h) { const j = $('#janela'); j.innerHTML = h; if (!j.open) j.showModal(); j.scrollTop = 0; }
  const fechar = () => $('#janela').close();
  function previa(imp) {
    const f = () => { $('#impressao .paginas').innerHTML = Impressao.montar(imp, { provas: $('#imp-provas').checked, gabarito: $('#imp-gab').checked }); };
    $('#impressao').innerHTML = `<div class="barra-previa"><button class="sec" data-a="sair-previa">← Voltar</button><button data-a="imprimir">Imprimir ou salvar PDF</button><label class="check"><input type="checkbox" id="imp-provas" checked> Provas</label><label class="check"><input type="checkbox" id="imp-gab" checked> Gabarito do professor</label><span class="nota">Na impressora, use papel A4 e escala 100%.</span></div><div class="paginas"></div>`;
    $('#imp-provas').onchange = $('#imp-gab').onchange = f; f(); document.body.classList.add('previa'); scrollTo(0, 0);
  }
  function baixar(nome, texto) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], { type: 'application/json' })); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  async function reduzirImagem(arq, max) {
    const b = await createImageBitmap(arq, { imageOrientation: 'from-image' }), f = Math.min(1, max / Math.max(b.width, b.height)), c = tela2d(Math.max(1, Math.round(b.width * f)), Math.max(1, Math.round(b.height * f)));
    c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); return c.toDataURL('image/png');
  }
  const prova = () => achar('provas', provaId);
  async function salvarProva(p) { await gravar('provas', p); desenhar(); }
  async function mover(k, d) { const p = prova(); [p.itens[k], p.itens[k + d]] = [p.itens[k + d], p.itens[k]]; ordenar(p); await salvarProva(p); }

  const ACOES = {
    ir: b => { tela = b.dataset.t; if (tela === 'provas') provaId = null; desenhar(); scrollTo(0, 0); }, fechar, 'ir-config': () => { fechar(); tela = 'config'; desenhar(); },
    'nova-prova': async () => {
      const p = { id: novoId(), criada: Date.now(), itens: [], valorManual: false, cab: { titulo: 'Avaliação de ' + cfg.disciplina, escola: cfg.escola, professor: cfg.professor, disciplina: cfg.disciplina, serie: '', turma: '', periodo: '', anoLetivo: cfg.anoLetivo, data: '', valor: '10', instrucoes: '', logoE: cfg.logoE, logoD: cfg.logoD }, op: { tipos: 2, colunas: 2, fonte: 10, cartao: 'junto', turmaId: '', embQ: true, embA: true, mostrarFonte: true } };
      provaId = p.id; F.s.lista = null; F.s.assunto = ''; await salvarProva(p);
    },
    'abrir-prova': b => { provaId = b.dataset.id; F.s.lista = null; desenhar(); }, 'fechar-prova': () => { provaId = null; desenhar(); },
    'copiar-prova': async b => { const p = structuredClone(achar('provas', b.dataset.id)); p.id = novoId(); p.criada = Date.now(); p.cab.titulo += ' (cópia)'; await salvarProva(p); },
    'apagar-prova': async b => { if (confirm('Apagar esta prova? As versões já geradas e as notas continuam em Notas.')) { await remover('provas', b.dataset.id); desenhar(); } },
    'tirar-logo': async b => { const p = prova(); p.cab[b.dataset.k] = cfg[b.dataset.k] = ''; await gravarCfg(); await salvarProva(p); },
    subir: b => mover(+b.dataset.k, -1), descer: b => mover(+b.dataset.k, 1),
    'tirar-q': async b => { const p = prova(); p.itens.splice(+b.dataset.k, 1); if (!p.valorManual) redividir(p); await salvarProva(p); },
    'ver-q': b => janela(qHtml(achar('questoes', b.dataset.id), `<button data-a="editar-q" data-id="${e(b.dataset.id)}">Editar</button><button class="sec" data-a="fechar">Fechar</button>`)),
    dividir: async () => { const p = prova(); p.valorManual = false; redividir(p); await salvarProva(p); },
    google: () => { const f = $('form[data-f=busca]'), p = prova(); open('https://www.google.com/search?q=' + encodeURIComponent(`questões ${p.cab.disciplina} ${f.assunto.value} vestibular com gabarito`), '_blank', 'noopener'); status('Copie as questões que gostar e cole em Meu banco → Colar questões.'); },
    'cancelar-ia': () => iaAborto && iaAborto.abort(), outras: () => { sugerirEnem(prova()); redesenharBusca(); $('#sugestoes').scrollIntoView(); },
    usar: async b => { b.disabled = true; const q = await guardarSugestao(b.dataset.id), p = prova(); if (porNaProva(p, q.id)) { F.s.lista = F.s.lista.filter(x => x.id !== q.id); await salvarProva(p); status('Questão adicionada à prova.'); } else b.disabled = false; },
    guardar: async b => { await guardarSugestao(b.dataset.id); F.s.lista = F.s.lista.filter(x => x.id !== b.dataset.id); redesenharBusca(); status('Questão guardada no banco.'); },
    dispensar: b => { F.s.lista = F.s.lista.filter(x => x.id !== b.dataset.id); redesenharBusca(); },
    'do-banco': () => {
      const p = prova(), l = D.questoes.filter(q => q.disciplina === p.cab.disciplina && !p.itens.some(i => i.qid === q.id)).reverse();
      janela(`<h2>Banco de ${e(p.cab.disciplina)}</h2>${l.length ? l.map(q => `<label class="check item"><input type="checkbox" style="width:auto" name="esc" value="${e(q.id)}"><span class="txt">${e(resumo(q))}</span><span class="nota">${e(q.assunto)}</span></label>`).join('') : '<p class="vazio">Não há outras questões desta disciplina no seu banco.</p>'}<div class="linha" style="margin-top:12px"><button data-a="por-escolhidas" ${l.length ? '' : 'disabled'}>Adicionar escolhidas</button><button class="sec" data-a="fechar">Cancelar</button></div>`);
    },
    'por-escolhidas': async () => { const p = prova(); $$('#janela [name=esc]:checked').every(c => porNaProva(p, c.value)); fechar(); await salvarProva(p); },
    gerar: async () => {
      const p = prova(), itens = p.itens.map(i => ({ questao: achar('questoes', i.qid), valor: i.valor })).filter(i => i.questao), t = achar('turmas', p.op.turmaId);
      if (itens.some(i => i.questao.gabaritoIncerto) && !confirm('Há questões com gabarito não confirmado. Você já conferiu e quer gerar assim mesmo?')) return;
      const soma = Math.round(itens.reduce((a, i) => a + i.valor, 0) * 100) / 100;
      if (soma !== lerNum(p.cab.valor) && !confirm(`Os valores das questões somam ${num(soma)}, mas o cabeçalho diz ${num(p.cab.valor)}. Gerar assim mesmo?`)) return;
      const obj = itens.filter(i => !i.questao.escrita);
      const imp = { id: novoId(6), provaId: p.id, criada: Date.now(), cab: { ...p.cab }, op: { ...p.op }, turma: t ? t.nome : '', turmaId: t ? t.id : '', alunos: t ? structuredClone(t.alunos) : null, nAlt: Math.max(2, ...obj.map(i => i.questao.alternativas.length)), questoes: structuredClone(obj.map(i => i.questao)), escritas: structuredClone(itens.filter(i => i.questao.escrita)), tipos: Core.gerarTipos(obj, p.op.tipos, { questoes: p.op.embQ, alternativas: p.op.embA }) };
      await gravar('impressoes', imp); desenhar(); previa(imp);
    },
    reimprimir: b => previa(achar('impressoes', b.dataset.id)), 'sair-previa': () => { document.body.classList.remove('previa'); $('#impressao').innerHTML = ''; }, imprimir: () => print(),
    'nova-escrita': () => editorQuestao(null, true), 'editar-q': b => editorQuestao(b.dataset.id), colar: janelaColar,
    'apagar-q': async b => { const usos = D.provas.filter(p => p.itens.some(i => i.qid === b.dataset.id)); if (!confirm(usos.length ? `Esta questão está em ${usos.length} prova(s) e vai sair delas. Apagar?` : 'Apagar esta questão?')) return; for (const p of usos) { p.itens = p.itens.filter(i => i.qid !== b.dataset.id); if (!p.valorManual) redividir(p); await gravar('provas', p); } await remover('questoes', b.dataset.id); desenhar(); },
    'salvar-coladas': async () => { const ok = importadas.filter(q => !q.avisos.length).map(q => ({ id: novoId(), enunciado: q.enunciado, alternativas: q.alternativas, correta: q.escrita ? -1 : q.correta, escrita: !!q.escrita, linhas: 8, resposta: '', disciplina: $('#colar-disc').value, assunto: $('#colar-assunto').value.trim(), fonte: $('#colar-fonte').value.trim(), serie: '', imagens: {} })); await gravar('questoes', ok); fechar(); desenhar(); status(ok.length === 1 ? "Questão salva." : `${ok.length} questões salvas.`); },
    'editar-turma': b => editorTurma(b.dataset.id), 'apagar-turma': async b => { if (confirm('Apagar esta turma? As notas já lançadas continuam.')) { await remover('turmas', b.dataset.id); desenhar(); } },
    lancar: () => { const imp = achar('impressoes', $('#manual').value), n = imp.questoes.length; leituras.push({ manual: true, arquivo: 'lançamento à mão', imp: imp.id, tipo: 0, respostas: Array(n).fill(-1), conferir: Array(n).fill(null), alunoId: '', nome: '' }); desenhar(); $('#leituras').lastElementChild.scrollIntoView(); },
    'salvar-leitura': async b => { const l = leituras[+b.dataset.i]; if (!l.alunoId && !l.nome.trim()) return status('Informe o aluno antes de salvar.', true); await salvarLeitura(l); redesenharLeitura(+b.dataset.i); status('Nota salva.'); },
    'fechar-leitura': b => { leituras.splice(+b.dataset.i, 1); desenhar(); },
    rever: b => { const r = achar('resultados', b.dataset.id), n = r.respostas.length; leituras.push({ manual: true, resId: r.id, arquivo: 'revisão', imp: r.impressaoId, tipo: r.tipo, respostas: r.respostas.slice(), conferir: Array(n).fill(null), alunoId: r.alunoId, nome: r.nome }); tela = 'corrigir'; desenhar(); $('#leituras').lastElementChild.scrollIntoView(); },
    'apagar-res': async b => { if (confirm('Apagar esta nota?')) { await remover('resultados', b.dataset.id); desenhar(); } }, excel,
    backup: () => { baixar(`backup-provas-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ formato: 'montador-de-provas', versao: 1, config: { ...cfg, chaveIA: undefined, enemCompleto: undefined }, ...Object.fromEntries(LOJAS_BACKUP.map(l => [l, D[l]])) })); },
    'atualizar-enem': async b => { b.disabled = true; try { await baixarEnem(); status('Questões do ENEM atualizadas.'); } catch (er) { status(er.message, true); } baixando = null; if (tela === 'config') desenhar(); }
  };
  async function restaurar(arq) {
    let d; try { d = JSON.parse(await arq.text()); } catch (x) { return status('Este arquivo não é um backup válido.', true); }
    if (d.formato !== 'montador-de-provas' || !LOJAS_BACKUP.every(l => Array.isArray(d[l]) && d[l].every(x => x && typeof x.id === 'string'))) return status('Este arquivo não é um backup do Montador de Provas.', true);
    if (!confirm(`O backup tem ${d.questoes.length} questões, ${d.provas.length} provas e ${d.resultados.length} notas. Ele substitui tudo o que está aqui agora. Continuar?`)) return desenhar();
    await DB.restaurar(d, LOJAS_BACKUP); LOJAS_BACKUP.forEach(l => { D[l] = d[l]; }); const { chaveIA, enemCompleto } = cfg; cfg = { ...cfg, ...d.config, chaveIA, enemCompleto }; await gravarCfg(); leituras = []; provaId = notasId = null; desenhar(); status('Backup restaurado.');
  }

  /* ---------- Eventos ---------- */
  const seguro = f => async ev => { try { await f(ev); } catch (er) { console.error(er); status(er && er.name === 'QuotaExceededError' ? 'O navegador está sem espaço para salvar. Faça um backup e apague questões com imagem.' : 'Algo deu errado: ' + (er.message || er), true); } };
  document.addEventListener('click', seguro(async ev => { const b = ev.target.closest('[data-a]'); if (b && !b.disabled) await ACOES[b.dataset.a](b); }));
  document.addEventListener('submit', seguro(async ev => {
    ev.preventDefault(); const f = ev.target, t = f.dataset.f;
    if (t === 'busca') return buscar(f, ev.submitter && ev.submitter.value || 'enem');
    if (t === 'questao') { const q = lerEditor(); if (!q.enunciado) return alert('Escreva o enunciado.'); if (!q.escrita && q.alternativas.length < 2) return alert('Preencha pelo menos 2 alternativas.'); if (!q.escrita && q.correta < 0) return alert('Marque a alternativa correta entre as preenchidas.'); await gravar('questoes', q);
      if (vaiPraProva && prova()) { porNaProva(prova(), q.id); await gravar('provas', prova()); }
      for (const x of D.provas.filter(x => x.itens.some(i => i.qid === q.id))) { ordenar(x); await gravar('provas', x); } fechar(); desenhar(); return status('Questão salva.'); }
    if (t === 'turma') {
      const v = achar('turmas', f.dataset.id), antigos = v ? v.alunos.slice() : [];
      const alunos = f.alunos.value.split('\n').map(n => n.replace(/^\s*\d+\s*[-.)\t]*\s*/, '').trim()).filter(Boolean).map((nome, i) => { const k = antigos.findIndex(a => a.nome === nome); return { id: k >= 0 ? antigos.splice(k, 1)[0].id : novoId(5), num: i + 1, nome }; });
      if (!alunos.length) return alert('Digite pelo menos um aluno.'); await gravar('turmas', { id: v ? v.id : novoId(), nome: f.nome.value.trim(), alunos }); fechar(); desenhar(); status('Turma salva.');
    }
  }));
  document.addEventListener('input', seguro(ev => {
    const t = ev.target, d = t.dataset; if (d.fq === 'busca') { F.q.busca = t.value; $('#lista-q').innerHTML = listaBanco(); }
    if (t.id === 'texto-colar') previaColar(); if (t.closest('form[data-f=questao]') && t.type !== 'file') previaQ(); if (d.lnome) leituras[+d.lnome].nome = t.value;
  }));
  document.addEventListener('change', seguro(async ev => {
    const t = ev.target, d = t.dataset, p = prova();
    if (d.cab) { p.cab[d.cab] = t.value.trim(); if (d.cab === 'valor' && !p.valorManual) redividir(p); await gravar('provas', p); if (d.cab === 'disciplina') F.s.lista = null; if (['disciplina', 'valor', 'titulo'].includes(d.cab)) { const ab = $('details').open; desenhar(); $('details').open = ab; } }
    else if (d.op) { p.op[d.op] = t.type === 'checkbox' ? t.checked : ['tipos', 'colunas', 'fonte'].includes(d.op) ? +t.value : t.value; await gravar('provas', p); }
    else if (d.valor) { p.itens[+d.valor].valor = Math.round(lerNum(t.value) * 100) / 100; p.valorManual = true; await salvarProva(p); }
    else if (d.pontos) {
      const r = achar('resultados', d.pontos), imp = achar('impressoes', r.impressaoId), k = +d.k, max = imp.escritas[k].valor, txt = t.value.trim(), v = parseFloat(txt.replace(',', '.'));
      if (txt && !(v >= 0 && v <= max)) { t.value = (r.escritas || [])[k] == null ? '' : num(r.escritas[k]); return status(`Digite um valor de 0 a ${num(max)}.`, true); }
      r.escritas = imp.escritas.map((_, i) => i === k ? (txt ? v : null) : (r.escritas || [])[i] ?? null); await gravar('resultados', r);
      // Espera o foco chegar ao próximo campo, para o Tab continuar funcionando depois do redesenho.
      setTimeout(() => { const f = document.activeElement, id = f && f.dataset.pontos, kk = f && f.dataset.k; if (tela !== 'notas') return; desenhar(); const x = id && $$('[data-pontos]').find(y => y.dataset.pontos === id && y.dataset.k === kk); if (x) { x.focus(); x.select(); } });
    }
    else if (d.logo && t.files[0]) { p.cab[d.logo] = cfg[d.logo] = await reduzirImagem(t.files[0], 500); await gravarCfg(); await salvarProva(p); $('details').open = true; }
    else if ('imgQ' in d && t.files[0]) { const k = 'u' + novoId(4); editando.imagens[k] = await reduzirImagem(t.files[0], 1200); $('form[data-f=questao]').enunciado.value += `\n\n![](img:${k})\n\n`; t.value = ''; previaQ(); }
    else if (d.fq === 'disc') { F.q.disc = t.value; $('#lista-q').innerHTML = listaBanco(); }
    else if (d.gab) { const q = importadas[+d.gab]; q.correta = t.value === '' ? null : +t.value; q.avisos = q.avisos.filter(a => !/gabarito/.test(a)); if (q.correta == null) q.avisos.push('sem gabarito'); $(`[data-av="${d.gab}"]`).textContent = q.avisos.join(', '); $('[data-a=salvar-coladas]').disabled = !importadas.some(x => !x.avisos.length); }
    else if (d.cfg) { cfg[d.cfg] = t.value.trim(); await gravarCfg(); status('Salvo.'); }
    else if (t.id === 'arquivos') { const a = [...t.files]; t.disabled = true; await lerArquivos(a); t.disabled = false; t.value = ''; }
    else if (d.ltipo) { leituras[+d.ltipo].tipo = +t.value; leituras[+d.ltipo].salvo = false; redesenharLeitura(+d.ltipo); }
    else if (d.laluno) { leituras[+d.laluno].alunoId = t.value; leituras[+d.laluno].salvo = false; redesenharLeitura(+d.laluno); }
    else if (d.lresp) { const l = leituras[+d.lresp]; l.respostas[+d.k] = +t.value; l.conferir[+d.k] = null; l.salvo = false; redesenharLeitura(+d.lresp); }
    else if (t.id === 'sel-notas') { notasId = t.value; desenhar(); }
    else if (t.id === 'restaurar' && t.files[0]) await restaurar(t.files[0]);
  }));

  (async () => {
    try {
      await DB.abrir(); for (const l in D) D[l] = await DB.todos(l);
      const c = (await DB.todos('config'))[0], novo = !c;
      cfg = { disciplina: 'Física', professor: '', escola: 'IEMA Pleno Colinas', anoLetivo: String(new Date().getFullYear()), logoE: 'img/logo-ma.png', logoD: 'img/logo-iema.png', chaveIA: '', ...c };
      D.provas.sort((a, b) => a.criada - b.criada); D.impressoes.sort((a, b) => a.criada - b.criada); if (novo) { tela = 'config'; await gravarCfg(); } desenhar(); if (novo) status('Comece escolhendo sua disciplina.');
    } catch (er) { console.error(er); $('#tela').innerHTML = '<p class="painel erro">Não consegui abrir o armazenamento do navegador. Saia da janela anônima ou use o Chrome ou o Edge.</p>'; }
  })();
})();
