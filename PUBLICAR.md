# PUBLICAR — Portfólio Geral (joaoimmianowsky.github.io)

Site: **https://joaoimmianowsky.github.io** · Repo: `joaoimmianowsky/joaoimmianowsky.github.io` (branch `main`, raiz do repo = site).

Este conteúdo é o **NK Portfolio** completo (Biografia / Trabalhos / Contato, catálogo Behance em `assets/js/projects.js`, seleção em `assets/js/selection.js`, modo curadoria com `?curadoria=1` — ver `LEIA-ME.md`). Ele foi copiado da pasta `joaoimmianowsky.pages.dev` em 14/12/2026, que virou o portfólio de desenvolvimento.

**Identidade visual (16/12/2026):** os dois sites se separaram de propósito. O `joaoimmianowsky.pages.dev` (desenvolvimento/UX) ficou com as **linhas vermelhas** retas e o visual mais clean. Este github.io (direção de arte/3D/tipografia) é o lado bruto: **spray vermelho curvilíneo com respingo** desenhado em tempo real em canvas (`assets/js/spray.js`, incl. a carinha bad boy) e a **Novo Roman só nos títulos** (`assets/fonts/novoroman/`). Não sincronizar o fundo nem a tipografia entre os dois sem querer.

## Pendência única: a conta GitHub

Em 14/12/2026 a conta **`joaoimmianowsky` não existia** no GitHub (404), então `joaoimmianowsky.github.io` ainda não resolve — site de usuário exige repo com esse nome exato numa conta com esse nome exato. Para colocar no ar:

1. Crie a conta em https://github.com/signup com o usuário **`joaoimmianowsky`** (estava livre).
2. Dê dois cliques em **`PUBLISH.bat` → opção 2**. Se a conta ativa no `gh` não for `joaoimmianowsky`, o próprio `.bat` pergunta na hora: **`[1]` roda `gh auth login`**, **`[2]` roda `gh auth switch`**, `[0]` volta ao menu — ao acertar a conta, a publicação continua sozinha daí (cria o repo público, conecta o remote, primeiro push, ativa o Pages na `main`). Nota: `gh auth switch` só lista contas **já conectadas no `gh`** alguma vez; estar logado no navegador não transfere a sessão pro `gh` — se a conta não aparecer na lista do switch, use a opção `[1]`.

Depois disso, publicar qualquer alteração = **`PUBLISH.bat` → opção 1** (commit + push). O GitHub Pages atualiza em ~1 minuto.

Linha de comando: `PUBLISH.bat publicar` · `PUBLISH.bat publicar "sua mensagem"` · `PUBLISH.bat estado`.

## Controle de versão

- Git inicializado nesta pasta em 14/12/2026, commit inicial feito localmente.
- Identidade git é **local ao repo** (o `PUBLISH.bat` ajusta a partir do `gh` se faltar) — nunca mexe no git global.
- `.gitignore` barra `*.exe`, `dist/` e `_nao-publicar/` (um `opencode-desktop-win-x64.exe` de 263 MB que estava em `assets/js/` foi movido para `NK PORTFOLIO/_nao-publicar/` — não faz parte do site).
