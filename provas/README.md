# Montador de Provas

Monta, embaralha, imprime e corrige provas objetivas. Roda no navegador do computador, sem instalar nada e sem login.

## Como usar
1. Baixe a pasta `provas` inteira e abra `index.html` no Chrome ou no Edge.
2. Em **Configurações**, escolha sua disciplina e confira escola e professor.
3. Em **Provas**, crie uma prova, preencha o cabeçalho e busque questões por assunto.
4. Escolha a turma e clique em **Gerar e imprimir** (papel A4, escala 100%).
5. Questões escritas saem no fim, com linhas. Os pontos delas são lançados em **Notas**.
6. Em **Corrigir**, envie as fotos ou o PDF escaneado dos cartões. As notas ficam em **Notas**, com exportação para Excel.

Os dados ficam só naquele navegador. **Salve um backup com frequência** em Configurações.

## De onde vêm as questões
- **ENEM**, pela [api.enem.dev](https://enem.dev) (gratuita, não oficial). Matéria e assunto são estimados por palavras-chave.
- **Texto colado** de PDF, site ou Word.
- **Web com IA** (opcional): usa a API do Claude com a sua chave, com cobrança por uso. Confira sempre o gabarito.

## Testes
```
node --test testes/*.test.js
node testes/e2e.js    # percurso completo, precisa do Playwright
node testes/ia.js     # busca com IA contra um serviço simulado
```

## Bibliotecas em `vendor/`
KaTeX e qrcode-generator (MIT); jsQR, PDF.js, SheetJS e SDK da Anthropic (Apache 2.0).
