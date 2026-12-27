/* Assuntos comuns e as pistas que costumam aparecer no enunciado. A fonte não informa o assunto. */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica(require('./core.js'));
  else raiz.Assuntos = fabrica(raiz.Core);
})(typeof self !== 'undefined' ? self : this, function (Core) {
  'use strict';
  const LISTA = {
    'Física': {
      'Cinemática': 'velocidade|aceleracao|km/h|m/s|trajetoria|movimento uniforme|queda livre|deslocamento',
      'Dinâmica e leis de Newton': 'forca|atrito|newton|inercia|peso|tracao|roldana|polia',
      'Trabalho e energia': 'energia cinetica|energia potencial|energia mecanica|potencia|joule|trabalho realizado|rendimento',
      'Quantidade de movimento e colisões': 'quantidade de movimento|colisao|colisoes|impulso|momento linear',
      'Estática e alavancas': 'alavanca|torque|equilibrio|centro de massa|gangorra',
      'Gravitação': 'gravitacional|kepler|orbita|satelite|planeta',
      'Hidrostática': 'empuxo|pressao|densidade|flutua|submers|coluna de agua|arquimedes',
      'Termologia': 'temperatura|calor|termic|dilatacao|calor especifico|condutividade|isolante termic',
      'Termodinâmica': 'maquina termica|termodinamica|ciclo|motor a combustao|gas ideal|refrigerador',
      'Óptica': 'lente|espelho|refracao|reflexao|luz|optic|difracao',
      'Ondas e som': 'onda|frequencia|som|sonor|ultrassom|ressonancia|interferencia|comprimento de onda',
      'Circuitos elétricos': 'resistor|circuito|corrente eletrica|tensao|lampada|bateria|chuveiro|disjuntor|fusivel|kwh|consumo de energia',
      'Eletromagnetismo': 'campo magnetico|ima|inducao|bobina|transformador|gerador|eletroima|eletromagnet',
      'Física moderna': 'foton|quantic|fotoeletrico|nuclear|radioativ|relatividade'
    },
    'Química': {
      'Estequiometria': 'massa molar|g/mol|rendimento|estequiometr|reagente limitante|proporcao',
      'Soluções e concentração': 'concentracao|mol/l|g/l|solucao|diluicao|solubilidade|soluto',
      'Ácidos, bases e pH': 'ph|acido|base|acidez|basico|neutraliza|indicador',
      'Eletroquímica': 'pilha|eletrolise|oxidacao|reducao|eletrodo|anodo|catodo|corrosao|bateria',
      'Termoquímica': 'entalpia|calor de combustao|exotermic|endotermic|kj',
      'Cinética e equilíbrio químico': 'velocidade da reacao|catalisador|equilibrio|le chatelier|deslocamento do equilibrio',
      'Ligações e forças intermoleculares': 'ligacao|ligacoes|intermolecular|polaridade|polar|apolar|interacoes',
      'Química orgânica': 'cadeia carbonica|hidrocarboneto|ester|alcool|cetona|aldeido|amina|organic|isomer|grupo funcional|carbono',
      'Separação de misturas': 'separacao|destilacao|filtracao|decantacao|mistura|peneir|flotacao',
      'Radioatividade': 'radioativ|isotop|meia-vida|nuclear|decaimento|fissao',
      'Química ambiental': 'chuva acida|efeito estufa|poluicao|poluente|residuo|contaminacao|biodegradav'
    },
    'Biologia': {
      'Ecologia': 'ecossistema|cadeia alimentar|trofic|predador|especie invasora|nicho|habitat|simbios|populacao|biodiversidade',
      'Genética': 'gene|genes|alelo|heranca|cromossom|genotip|fenotip|mutacao',
      'Biotecnologia': 'transgen|clonagem|dna recombinante|celulas-tronco|engenharia genetica|geneticamente modificad',
      'Evolução': 'evolucao|selecao natural|darwin|adaptacao|ancestral|lamarck',
      'Citologia': 'celula|mitocondr|membrana|organela|cloroplasto|ribossom|nucleo|osmose',
      'Fisiologia humana': 'sangue|hormoni|insulina|digest|respirac|rim|renal|muscul|neuron|sistema nervoso|coracao',
      'Saúde, vírus e bactérias': 'virus|bacteria|vacina|doenca|mosquito|parasit|protozoario|antibiotic|soro|infec',
      'Botânica': 'planta|fotossintese|raiz|folha|xilema|floema|semente|poliniza|estomato',
      'Ciclos e impactos ambientais': 'nitrogenio|ciclo do carbono|desmatamento|aquecimento global|poluicao|eutrofizacao'
    },
    'Matemática': {
      'Porcentagem e matemática financeira': '%|por cento|juros|desconto|aumento de|lucro|parcela|financiamento',
      'Razão, proporção e escala': 'escala|proporcional|razao entre|regra de tres|proporcao',
      'Função afim (1º grau)': 'reta|taxa fixa|valor fixo|funcao afim|variacao linear|crescimento linear|linear',
      'Função quadrática (2º grau)': 'parabola|quadratic|valor maximo|x2|x²|altura maxima|x^2',
      'Exponencial e logaritmo': 'logaritm|log|exponencial|crescimento exponencial|escala richter|meia-vida',
      'Geometria plana': 'area|perimetro|triangulo|retangulo|quadrado|circunferencia|circulo|poligono',
      'Geometria espacial': 'volume|cilindro|cubo|prisma|cone|esfera|piramide|paralelepipedo|litros|capacidade',
      'Geometria analítica': 'plano cartesiano|coordenadas|eixo x|equacao da reta|distancia entre os pontos',
      'Trigonometria': 'seno|cosseno|tangente|sen|cos|angulo',
      'Estatística': 'media|mediana|moda|desvio padrao|variancia|frequencia',
      'Probabilidade': 'probabilidade|chance|sorteio|sorteado|aleatori',
      'Análise combinatória': 'combinac|maneiras diferentes|permuta|arranjo|quantas possibilidades|senha|modos distintos',
      'Progressões e sequências': 'progressao|sequencia|termo|padrao'
    },
    'Língua Portuguesa': {
      'Interpretação de texto': 'texto|autor|argumento|tese|sentido',
      'Gêneros textuais': 'genero textual|cronica|noticia|reportagem|resenha|carta|manual|artigo de opiniao|editorial',
      'Funções da linguagem': 'funcao da linguagem|funcoes da linguagem|metalinguis|fatica|referencial|conativa|emotiva|apelativa',
      'Variação linguística': 'variacao linguistica|variedade|norma-padrao|norma padrao|coloquial|regional|informal|oralidade|giria',
      'Figuras de linguagem': 'metafora|ironia|metonimia|hiperbole|personificacao|antitese|figura de linguagem',
      'Coesão e coerência': 'coesao|conjuncao|conector|progressao tematica|pronome|retoma|articula',
      'Publicidade e texto multimodal': 'propaganda|publicitari|campanha|anuncio|cartaz|charge|tirinha|cartum',
      'Tecnologia e comunicação': 'internet|redes sociais|tecnologia|digital|virtual|blog'
    },
    'Literatura': {
      'Poesia': 'poema|verso|eu lirico|poeta|soneto|estrofe', 'Prosa e narrador': 'narrador|personagem|romance|conto|narrativa',
      'Romantismo': 'romantis|romantic|alencar|goncalves dias|castro alves', 'Realismo e Naturalismo': 'realis|naturalis|machado de assis|aluisio azevedo',
      'Modernismo': 'modernis|mario de andrade|oswald|bandeira|drummond|graciliano|guimaraes rosa|clarice'
    },
    'História': {
      'Antiguidade': 'atenas|esparta|roma|grecia|romano|grego|egito|mesopotamia', 'Idade Média': 'medieval|idade media|feudal|cruzada|igreja',
      'Brasil Colônia': 'colonia|colonial|engenho|jesuita|metropole|capitania|bandeirante|ouro', 'Escravidão e abolição': 'escrav|abolic|quilombo|alforria|liberto',
      'Brasil Império': 'imperio|dom pedro|d. pedro|regencia|monarquia|segundo reinado', 'Primeira República': 'primeira republica|coronel|1889|canudos|tenentis|cafe com leite|oligarqu',
      'Era Vargas': 'vargas|estado novo|getulio|trabalhista|1930|1937', 'Ditadura militar': 'ditadura|regime militar|1964|ai-5|censura|anistia|1968',
      'Guerras mundiais': 'guerra mundial|nazis|fascis|hitler|holocausto', 'Guerra Fria': 'guerra fria|sovietic|muro de berlim|socialis|cuba',
      'Revoluções': 'revolucao francesa|revolucao industrial|revolucao russa|iluminis|burguesia'
    },
    'Geografia': {
      'Urbanização': 'urbaniz|urban|cidade|metropol|periferia|favela', 'Agricultura e questão agrária': 'agricol|agricultura|agronegocio|agrari|fundiari|rural|campones|soja',
      'Clima': 'clima|climatic|chuva|massa de ar|temperatura|precipitacao', 'Relevo e solos': 'relevo|solo|erosao|rocha|sediment|geomorfolog|planalto|placas tectonicas',
      'Hidrografia e água': 'rio|bacia|hidric|aquifero|agua|hidreletrica', 'Biomas e meio ambiente': 'bioma|cerrado|caatinga|amazonia|desmatamento|mata atlantica|ambiental',
      'População e migração': 'migra|demograf|populacao|natalidade|refugiad|envelhecimento', 'Globalização e economia': 'globaliz|multinaciona|industria|blocos economicos|mercado|producao',
      'Geopolítica': 'fronteira|territori|conflito|geopolitic|estado-nacao|soberania'
    },
    'Filosofia': {
      'Filosofia antiga': 'platao|aristoteles|socrates|sofista|pre-socratic|epicur|estoic|grego', 'Filosofia medieval': 'agostinho|tomas de aquino|escolastic|deus',
      'Filosofia moderna e conhecimento': 'descartes|hume|kant|empiris|racionalis|conhecimento|razao', 'Ética': 'etica|moral|virtude|dever|utilitaris',
      'Filosofia política': 'hobbes|locke|rousseau|maquiavel|contrato|estado de natureza|poder', 'Filosofia contemporânea': 'nietzsche|sartre|foucault|habermas|arendt|heidegger|existencialis'
    },
    'Sociologia': {
      'Trabalho': 'trabalho|trabalhador|emprego|precariza|sindica', 'Cultura e identidade': 'cultura|cultural|identidade|patrimonio|etnocentris',
      'Desigualdade e classes': 'desigualdade|classe|pobreza|renda|exclusao', 'Movimentos sociais e cidadania': 'movimentos sociais|movimento social|cidadania|direitos|participacao',
      'Gênero e raça': 'genero|mulher|racis|racial|negro|feminis', 'Consumo e indústria cultural': 'consumo|consumis|industria cultural|midia|publicidade'
    },
    'Arte': { 'Artes visuais': 'pintura|escultura|tela|artista|obra|grafite', 'Música': 'musica|musical|samba|cancao', 'Dança e teatro': 'danca|teatr|coreograf|palco', 'Vanguardas': 'vanguarda|cubis|surrealis|abstra|dadais' },
    'Educação Física': { 'Esportes': 'esporte|futebol|atleta|voleibol|olimpi', 'Saúde e exercício': 'exercicio|atividade fisica|sedentar|saude|obesidade', 'Corpo e sociedade': 'corpo|corporal|padrao de beleza|estetic', 'Lutas, jogos e danças': 'luta|capoeira|jogo|danca|brincadeira' },
    'Inglês': {}, 'Espanhol': {}
  };
  const cache = {};
  const limpar = s => Core.semAcento(String(s).replace(/!\[[^\]]*\]\([^)]*\)/g, ' '));
  function pistas(disc, assunto) {
    const alvo = Core.semAcento(assunto).trim();
    const nome = Object.keys(LISTA[disc] || {}).find(n => Core.semAcento(n) === alvo);
    if (!nome) return null;
    const k = disc + '|' + nome;
    return cache[k] || (cache[k] = new RegExp(LISTA[disc][nome].split('|').map(t => {
      const x = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return (/^[a-z]/.test(t) ? '(?<![a-z])' : '') + x + (t.length <= 4 && /[a-z]$/.test(t) ? '(?![a-z])' : '');
    }).join('|'), 'g'));
  }
  /** Quanto a questão combina com o assunto; 0 = não combina. Assunto livre exige todas as palavras. */
  function relevancia(q, disc, assunto) {
    if (!String(assunto || '').trim()) return 1;
    const texto = limpar([q.enunciado, ...q.alternativas.map(a => a.texto), q.assunto].join(' '));
    const re = pistas(disc, assunto);
    if (re) return new Set(texto.match(re) || []).size + (q.assunto && Core.semAcento(q.assunto) === Core.semAcento(assunto) ? 10 : 0);
    const palavras = Core.semAcento(assunto).split(/\s+/).filter(p => p.length > 2 || /\d/.test(p));
    return palavras.length && palavras.every(p => texto.includes(p)) ? palavras.length : 0;
  }
  return { LISTA, relevancia };
});
