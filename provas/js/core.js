/* Regras puras: sem tela e sem armazenamento, para poderem ser testadas no Node. */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica();
  else raiz.Core = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const LETRAS = 'ABCDE';
  const BRANCO = -1, DUPLA = -2;
  const MAX_QUESTOES = 80;

  const semAcento = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const escapar = s => String(s == null ? '' : s).replace(/[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- Disciplinas ---------- */
  const DISCIPLINAS = {
    'Língua Portuguesa': 'linguagens', 'Literatura': 'linguagens', 'Inglês': 'linguagens',
    'Espanhol': 'linguagens', 'Arte': 'linguagens', 'Educação Física': 'linguagens',
    'Matemática': 'matematica',
    'Física': 'ciencias-natureza', 'Química': 'ciencias-natureza', 'Biologia': 'ciencias-natureza',
    'História': 'ciencias-humanas', 'Geografia': 'ciencias-humanas',
    'Filosofia': 'ciencias-humanas', 'Sociologia': 'ciencias-humanas'
  };

  // Começos de palavra, sem acento. "forte" vale 3 pontos; "fraca" vale 1.
  const PISTAS = {
    'Física': {
      forte: 'velocidade|acelera|resistor|resistencia eletrica|circuito|corrente eletrica|tensao eletrica|campo magnetico|campo eletrico|frequencia|comprimento de onda|comprimentos de onda|refra|reflexao|lente|espelho|forca|atrito|gravidade|gravitacional|energia cinetica|energia potencial|energia mecanica|calor especifico|inercia|torque|empuxo|newton|optic|ultrassom|lampada|chuveiro|transformador|potencia|energia eletrica|eletromagn|hidrostatic|dilatacao|termodinam|kwh|quilowatt|polariza|difracao|interferencia|ondas|sonor|roldana|alavanca|colisao|bateria|gerador|eletrodomestic',
      fraca: 'onda|som|luz|temperatura|pressao|massa|motor|calor|trajetoria|altura|distancia|watt|joule|volt|ampere|hertz|mola|movimento'
    },
    'Química': {
      forte: 'mol|mols|molar|reacao quimica|reacoes quimicas|oxida|oxirred|ph|acido|ligacao quimica|ligacoes|polimero|eletrolise|pilha|catalisador|entalpia|solubilidade|soluto|solvente|estequiometr|isotop|atomo|eletrons|hidrocarboneto|ester|alcool|alcano|cetona|aldeido|amina|fenol|organica|concentracao|titulacao|precipita|destilacao|decantacao|filtracao|solucao aquosa|polar|apolar|hidrofob|tabela periodica|combustao|nitrato|sulfato|carbonato|hidroxido|radioativ|isomer|anodo|catodo|tensoativ|equacao quimica|quimic',
      fraca: 'solucao|substancia|composto|sal|ion|ions|metal|metais|molecula|residuo|sodio|calcio|ferro|cloro|combustivel|combustiveis'
    },
    'Biologia': {
      forte: 'celula|dna|rna|gene|genes|genetic|especie|especies|ecossistema|bioma|fotossinte|mitocondr|proteina|enzima|bacteria|virus|parasit|vacina|anticorpo|hormoni|evolucao|evolutiv|selecao natural|cadeia alimentar|trofic|predador|predacao|habitat|organismo|planta|animais|insulina|sangue|sanguine|doenca|tecido|cromossom|alelo|fenotip|heranca|mutacao|transgen|clonagem|biodiversidade|fungo|inseto|mosquito|protozoario|metabol|muscul|neuronio|simbio|poliniza|embriao|ovulo|espermatoz|reprodu|biolog|digest|respiracao|imun',
      fraca: 'humano|sintoma|solo|corpo|alimento|floresta|populacao|populacoes'
    },
    'História': {
      forte: 'imperio|imperador|imperial|colonia|coloniz|escrav|abolic|revolucao|ditadura|regime militar|guerra|republica|monarquia|idade media|medieval|feudal|vargas|getulio|independencia|constituicao de|nazis|fascis|metropole|jesuita|golpe|seculo x|dom pedro|d. pedro|coronelismo|historiador|patrimonio|quilombo|historia do|historia da|atenas|roma antiga|grecia antiga|renascimento|inquisicao|indigena|indios|estado novo|cafe',
      fraca: 'politica|movimento|povo|memoria|rei|nobreza|decreto'
    },
    'Geografia': {
      forte: 'relevo|clima|urbaniz|urban|globaliz|territori|migra|imigra|agricol|agricultura|agronegocio|agrari|bacia hidrografica|erosao|erosiv|desmatamento|solo|solos|rocha|geomorfolog|cartograf|mapa|fronteira|demograf|industrializacao|transporte|latitude|hidreletrica|cerrado|amazonia|amazonic|semiarido|caatinga|massa de ar|massas de ar|vegetacao|metropolitan|espaco geografico|geopolitic|exportacao|blocos economicos|rural|fundiari|logistic|hidric|aquifero|geograf',
      fraca: 'chuva|cidade|producao|economia|regiao|ambiental|industria'
    },
    'Filosofia': {
      forte: 'filosof|platao|aristoteles|socrates|kant|descartes|nietzsche|hobbes|locke|rousseau|maquiavel|hume|etica|moral|razao|metafisic|conhecimento|epistem|verdade|virtude|contrato social|estado de natureza|sofista|existencialis|sartre|heidegger|habermas|foucault|tomas de aquino|agostinho|epicur|estoic|empiris|racionalis|iluminis|alma|utilitaris|bentham|arendt|pre-socratic|dialetica',
      fraca: 'liberdade|homem|principio|natureza|justica|felicidade'
    },
    'Sociologia': {
      forte: 'sociolog|durkheim|weber|marx|classe social|classes sociais|desigualdade|movimentos sociais|movimento social|cidadania|genero|racis|racial|preconceito|identidade|consumo|consumismo|industria cultural|bauman|bourdieu|violencia|direitos|feminis|mulheres|precariza|estratificacao|socializacao|etnocentris|democracia|democratic|participacao',
      fraca: 'sociedade|social|sociais|trabalho|trabalhador|cultura|cultural|grupo'
    },
    'Arte': {
      forte: 'pintura|pintor|escultura|escultor|artes visuais|artista|obra de arte|museu|danca|coreograf|teatr|vanguarda|cubis|surrealis|arte contemporanea|instalacao|grafite|oleo sobre tela|musical|melodia|samba',
      fraca: 'arte|artistic|obra'
    },
    'Educação Física': {
      forte: 'esporte|esportiv|atleta|futebol|ginastica|atividade fisica|atividades fisicas|exercicio fisico|exercicios fisicos|jogador|praticas corporais|pratica corporal|olimpi|lutas|capoeira|sedentar|voleibol|basquete|educacao fisica|academias de ginastica',
      fraca: 'corpo|corporal|jogo|jogos|competicao|treinamento'
    },
    'Literatura': {
      forte: 'poema|romance|narrador|eu lirico|poeta|poetic|versos|soneto|modernis|romantis|realismo|literari|literatura|machado de assis|drummond|lispector|guimaraes rosa|personagem|ficcao|lirico|naturalismo|simbolis|parnasian',
      fraca: 'conto|narrativa|andrade|jose olympio'
    }
  };
  const PISTAS_RE = {};
  for (const d in PISTAS) {
    // Termos de até 4 letras precisam casar inteiros ("mol" não pode casar com "molho").
    const alt = lista => lista.split('|').map(t => t.length <= 4 || t === 'polar' ? t + '(?![a-z])' : t).join('|');
    PISTAS_RE[d] = {
      forte: new RegExp('(?<![a-z])(?:' + alt(PISTAS[d].forte) + ')', 'g'),
      fraca: new RegExp('(?<![a-z])(?:' + alt(PISTAS[d].fraca) + ')', 'g')
    };
  }
  const semImagens = s => String(s || '').replace(/!\[[^\]]*\]\([^)]*\)/g, ' ');

  /** Estima a disciplina de uma questão da fonte, que só informa a área. */
  function estimarDisciplina(area, idioma, texto) {
    if (idioma === 'ingles') return 'Inglês';
    if (idioma === 'espanhol') return 'Espanhol';
    if (area === 'matematica') return 'Matemática';
    const t = semAcento(semImagens(texto)).replace(/disponivel em:?.*$/gm, ' ');
    let melhor = null, max = 0;
    for (const d in PISTAS_RE) {
      if (DISCIPLINAS[d] !== area) continue;
      const distintas = new Set(t.match(PISTAS_RE[d].forte) || []).size;
      const fracas = new Set(t.match(PISTAS_RE[d].fraca) || []).size;
      const pontos = distintas * 3 + fracas;
      if (pontos > max) { max = pontos; melhor = d; }
    }
    if (area === 'linguagens') return max >= 6 ? melhor : 'Língua Portuguesa';
    return max >= 3 ? melhor : null;
  }

  /** Converte uma questão da api.enem.dev para o formato do banco. Devolve null se vier incompleta. */
  function deEnem(q) {
    const alts = (q.alternatives || []).map(a => ({ texto: a.text || '', img: a.file || null }));
    const correta = LETRAS.indexOf(q.correctAlternative);
    if (alts.length < 2 || correta < 0 || correta >= alts.length || alts.some(a => !a.texto && !a.img)) return null;
    const enunciado = [q.context, q.alternativesIntroduction].filter(Boolean).join('\n\n');
    if (!enunciado.trim()) return null;
    return {
      id: `enem-${q.year}-${q.index}${q.language ? '-' + q.language : ''}`,
      enunciado, alternativas: alts, correta, area: q.discipline, ano: q.year,
      disciplina: estimarDisciplina(q.discipline, q.language, enunciado + ' ' + alts.map(a => a.texto).join(' ')),
      fonte: `ENEM ${q.year}, questão ${q.index}`
    };
  }

  /** Busca por todas as palavras, ignorando acentos. */
  function combina(texto, busca) {
    const t = semAcento(semImagens(texto));
    return semAcento(busca).split(/\s+/).filter(Boolean).every(p => t.includes(p));
  }

  /* ---------- Texto -> HTML seguro ---------- */
  const urlImagemOk = u => /^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=]+$/.test(u) || /^https:\/\/enem\.dev\/[^\s"'<>]+$/.test(u);
  const imgHtml = u => urlImagemOk(u) ? `<img class="q-img" src="${escapar(u)}" alt="">` : '';

  /** Aceita **negrito**, *itálico*, ![](imagem) e equações \( \), \[ \], $ $ e $$ $$. */
  function textoHtml(texto, imagens, katex) {
    const guardados = [];
    const guardar = html => { guardados.push(html); return `\u0001${guardados.length - 1}\u0002`; };
    const eq = (tex, bloco) => {
      if (!katex) return guardar(escapar(tex));
      try { return guardar(katex.renderToString(tex, { displayMode: bloco, throwOnError: false, trust: false })); }
      catch (e) { return guardar(escapar(tex)); }
    };
    let t = String(texto || '').replace(/[\u0001\u0002]/g, '').replace(/\r\n?/g, '\n');
    t = t.replace(/!\[[^\]]*\]\(([^)\s]+)\)/g, (m, u) =>
      guardar(imgHtml(u.startsWith('img:') ? ((imagens || {})[u.slice(4)] || '') : u)));
    t = t.replace(/\$\$([\s\S]+?)\$\$/g, (m, x) => eq(x, true))
      .replace(/\\\[([\s\S]+?)\\\]/g, (m, x) => eq(x, true))
      .replace(/\\\(([\s\S]+?)\\\)/g, (m, x) => eq(x, false))
      // R$ 5,00 e US$ 10 são dinheiro, não equação.
      .replace(/(?<![\w$\\])\$(?=\S)([^$\n]*?\S)\$(?!\d)/g, (m, x) => eq(x, false));
    t = escapar(t)
      .replace(/\*\*(?=\S)([\s\S]+?\S|\S)\*\*/g, '<b>$1</b>')
      .replace(/(?<![\w*])\*(?=[^\s*])([^*\n]*[^\s*])\*(?![\w*])/g, '<i>$1</i>');
    t = t.split(/\n{2,}/).map(p => p.trim()).filter(Boolean)
      .map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
    return t.replace(/\u0001(\d+)\u0002/g, (m, i) => guardados[+i]);
  }

  /* ---------- Importar texto colado ---------- */
  function importarTexto(bruto) {
    const linhas = String(bruto || '').replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').split('\n');
    const reQ = /^\s*(?:quest[ãa]o\s*(\d+)\s*[\.\):\-–]?|(\d{1,3})\s*[\.\)\-–])\s*(.*)$/i;
    const reA = /^\s*\(?([A-Ea-e])\s*[\)\.\-–]\s*(.+)$/;
    const reG = /^\s*(?:gabarito|resposta(?:\s+correta)?|alternativa\s+correta|letra)\s*[:\-–]?\s*\(?([A-Ea-e])\)?\s*\.?\s*$/i;
    const questoes = [], chave = {};
    let atual = null, noGabarito = false, vazia = true;
    const nova = num => { atual = { num, enunciado: [], alternativas: [], correta: null }; questoes.push(atual); };
    for (const linha of linhas) {
      const depoisDeVazia = vazia; vazia = !linha.trim();
      // "GABARITO" sozinho, ou seguido de "1-A 2-B", abre a lista final de respostas.
      if (/^\s*gabaritos?\s*:?\s*$/i.test(linha)) { noGabarito = true; continue; }
      const pares = [...linha.matchAll(/(\d{1,3})\s*[\.\)\-–:]?\s*\(?([A-Ea-e])\)?(?=[\s,;.|]|$)/g)];
      const soPares = pares.length && !linha.replace(/^\s*gabaritos?\s*:?/i, '')
        .replace(/(\d{1,3})\s*[\.\)\-–:]?\s*\(?([A-Ea-e])\)?(?=[\s,;.|]|$)/g, '').replace(/[\s,;.|]/g, '');
      if (soPares && (noGabarito || /^\s*gabarito/i.test(linha) || pares.length >= 3)) {
        for (const p of pares) chave[+p[1]] = LETRAS.indexOf(p[2].toUpperCase());
        continue;
      }
      const g = linha.match(reG);
      if (g && atual) { atual.correta = LETRAS.indexOf(g[1].toUpperCase()); continue; }
      const a = linha.match(reA);
      // Só vale como alternativa se vier na sequência A, B, C... ("A - ..." solto não abre outra lista).
      if (a && atual && LETRAS.indexOf(a[1].toUpperCase()) === atual.alternativas.length) {
        atual.alternativas.push(a[2].trim()); continue;
      }
      const q = linha.match(reQ);
      // Lista numerada dentro do enunciado não é questão nova: exige que a anterior já tenha alternativas.
      if (q && (!atual || atual.alternativas.length || (q[1] && atual.enunciado.join('').trim()) ||
        // Depois de um título ou de uma questão escrita: número seguinte, após uma linha em branco.
        (depoisDeVazia && +q[2] === (atual.num || 0) + 1))) {
        noGabarito = false;
        nova(+(q[1] || q[2])); if (q[3]) atual.enunciado.push(q[3]); continue;
      }
      if (!linha.trim() && !atual) continue;
      if (!atual) nova(null);
      if (atual.alternativas.length) {
        if (linha.trim()) atual.alternativas[atual.alternativas.length - 1] += ' ' + linha.trim();
      } else atual.enunciado.push(linha);
    }
    return questoes.map((q, i, todas) => {
      const correta = q.correta != null ? q.correta : (q.num in chave ? chave[q.num] : null);
      const r = { num: q.num, enunciado: q.enunciado.join('\n').trim(), alternativas: q.alternativas.map(t => ({ texto: t, img: null })), correta };
      r.avisos = [];
      // Texto solto antes da primeira questão (título, instruções) não vira questão escrita.
      if (r.enunciado && !r.alternativas.length && (q.num || todas.length === 1)) { r.escrita = true; r.correta = null; return r; }
      if (!r.enunciado) r.avisos.push('sem enunciado');
      if (r.alternativas.length < 2) r.avisos.push('menos de 2 alternativas');
      if (correta == null) r.avisos.push('sem gabarito');
      else if (correta >= r.alternativas.length) { r.avisos.push('gabarito fora das alternativas'); r.correta = null; }
      return r;
    }).filter(q => q.enunciado || q.alternativas.length);
  }

  /* ---------- Tipos de prova ---------- */
  function embaralhar(lista, rnd) {
    const v = lista.slice();
    for (let i = v.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; }
    return v;
  }
  // "Todas as anteriores", "Nenhuma das alternativas" e "I e II" dependem da ordem ou do costume.
  const temOrdemFixa = q => !!q.ordemFixa || q.alternativas.some(a =>
    /\b(anteriores|acima|nenhuma das|todas as (alternativas|afirma|opcoes)|n\.?d\.?a\.?$|alternativas? [a-e]\b)/.test(semAcento(a.texto)));

  /** itens: [{questao, valor}]. O tipo A mantém a ordem original. */
  function gerarTipos(itens, qtd, op, rnd) {
    rnd = rnd || Math.random;
    const base = itens.map((it, i) => ({ orig: i, valor: it.valor, perm: it.questao.alternativas.map((_, k) => k), correta: it.questao.correta }));
    const tipos = [];
    for (let t = 0; t < qtd; t++) {
      let lista = base.map(b => ({ orig: b.orig, valor: b.valor, perm: b.perm.slice(), gab: b.correta }));
      if (t > 0) {
        if (op.questoes) lista = embaralhar(lista, rnd);
        if (op.alternativas) for (const it of lista) {
          if (temOrdemFixa(itens[it.orig].questao)) continue;
          it.perm = embaralhar(it.perm, rnd);
          it.gab = it.perm.indexOf(base[it.orig].correta);
        }
      }
      tipos.push({ letra: String.fromCharCode(65 + t), itens: lista });
    }
    return tipos;
  }

  /** respostas: índice marcado na posição impressa, BRANCO ou DUPLA. */
  function corrigir(tipo, respostas) {
    let nota = 0, acertos = 0;
    const porOriginal = [];
    tipo.itens.forEach((it, i) => {
      const r = i < respostas.length ? respostas[i] : BRANCO;
      const certo = r >= 0 && r === it.gab;
      if (certo) { acertos++; nota += it.valor; }
      porOriginal[it.orig] = { certo, marcada: r >= 0 ? (it.perm[r] == null ? DUPLA : it.perm[r]) : r };
    });
    return { acertos, nota: Math.round(nota * 100) / 100, porOriginal };
  }

  /** Soma os pontos das questões escritas. Ponto null ainda não foi lançado. */
  function somarEscritas(nota, escritas, pontos) {
    let pendentes = 0;
    escritas.forEach((q, i) => { const v = (pontos || [])[i]; if (v == null) pendentes++; else nota += Math.min(q.valor, Math.max(0, v)); });
    return { nota: Math.round(nota * 100) / 100, pendentes };
  }

  /** Divide o total em centésimos, sem perder nem sobrar nada na soma. */
  function dividirValor(total, n) {
    if (!n) return [];
    const c = Math.round(total * 100), base = Math.floor(c / n), resto = c - base * n;
    return Array.from({ length: n }, (_, i) => (base + (i < resto ? 1 : 0)) / 100);
  }

  /* ---------- Cartão-resposta (medidas em mm) ---------- */
  function layoutCartao(n, nAlt) {
    const L = 180, M = 7, topo = 36, passoY = 7, passoX = 6.4, larguraCol = 42, colunas = 4;
    const linhas = Math.min(20, Math.max(5, Math.ceil(n / colunas)));
    const A = topo + linhas * passoY + 9;
    const bolhas = [];
    for (let i = 0; i < n; i++) {
      const x0 = 8 + Math.floor(i / linhas) * larguraCol, y = topo + (i % linhas) * passoY + passoY / 2;
      bolhas.push({ numX: x0 + 5.5, y, alts: Array.from({ length: nAlt }, (_, k) => ({ x: x0 + 10 + k * passoX, y })) });
    }
    return {
      largura: L, altura: A, marca: M, raio: 2.4,
      cantos: [[M / 2, M / 2], [L - M / 2, M / 2], [L - M / 2, A - M / 2], [M / 2, A - M / 2]],
      qr: { x: 140, y: 1, lado: 26 }, bolhas
    };
  }
  const codigoQR = c => ['VF1', c.impressao, c.tipo, c.n, c.nAlt, c.aluno || ''].join('|');
  function lerCodigoQR(s) {
    const p = String(s || '').split('|');
    if (p[0] !== 'VF1' || p.length !== 6) return null;
    const c = { impressao: p[1], tipo: +p[2], n: +p[3], nAlt: +p[4], aluno: p[5] || null };
    const ok = Number.isInteger(c.tipo) && c.tipo >= 0 && c.n >= 1 && c.n <= MAX_QUESTOES && c.nAlt >= 2 && c.nAlt <= 5;
    return ok ? c : null;
  }

  return {
    LETRAS, BRANCO, DUPLA, MAX_QUESTOES, DISCIPLINAS, semAcento, escapar, estimarDisciplina, deEnem, combina,
    textoHtml, imgHtml, urlImagemOk, importarTexto, gerarTipos, temOrdemFixa, corrigir, somarEscritas, dividirValor,
    layoutCartao, codigoQR, lerCodigoQR
  };
});
