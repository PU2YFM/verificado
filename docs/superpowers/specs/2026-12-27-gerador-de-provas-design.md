# Gerador e corretor de provas local

**Objetivo:** dar a um professor de uma disciplina específica as funções do GradePen
(montar, embaralhar, imprimir e corrigir provas) no próprio computador, sem login nem créditos.
Implementação original; não usa código, marca nem questões do GradePen.

**Aprovado:** opção A de busca (fontes abertas + importador), correção por foto/scanner,
ensino médio, foco em uma disciplina, cabeçalho com matéria e ano.

## Opções consideradas
- A. ENEM (api.enem.dev) + importador de texto colado: grátis e estável. **Escolhida.**
- B. Busca com IA: mais alcance, mas paga e sujeita a erro de gabarito. **Incluída como opcional** a pedido
  de busca na rede dentro da prova; exige a chave do professor.
- C. Robô em sites comerciais: frágil e com risco de direitos autorais. Descartada.

## Comportamento
- `provas/index.html` abre com dois cliques. Dados no IndexedDB; backup em arquivo JSON.
- A disciplina do professor pré-filtra o banco e a busca. A fonte só informa a área, então a
  matéria (Física, Química...) é estimada por palavras-chave; dá para mostrar a área inteira.
- Cabeçalho: logos, escola, professor, disciplina, série/ano, turma, período, ano letivo, data, valor, instruções.
- Gerar uma prova congela questões, ordem e gabarito em uma "impressão" com código próprio.
  Editar a prova depois não afeta cartões já impressos.
- Cartão: 4 marcas nos cantos + QR (código, tipo, aluno). Em branco, dupla e duvidosa vão para conferência.
- Até 80 questões objetivas, 2 a 5 alternativas. As escritas ficam fora do cartão, no fim da prova,
  e o professor lança os pontos em Notas.

## Fora desta versão
App de celular, correção ao vivo pela câmera.

## Partes
`js/core.js` (regras puras), `js/omr.js` (leitura do cartão), `js/db.js` (armazenamento), `js/fontes.js` (ENEM), `js/ia.js` (web com IA),
`js/assuntos.js` (assuntos), `js/impressao.js` (folhas), `js/app.js` (telas).
