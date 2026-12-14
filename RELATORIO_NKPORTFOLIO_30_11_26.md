# RELATÓRIO — NK PORTFÓLIO
**Data:** 30/11/2026
**Tipo:** Scan somente-leitura do código-fonte
**Pasta:** `/projeto/NK Portfólio`
**Gerado por:** NK ORACLE (scan inicial)

## 1. Visão geral
Portfólio estático (HTML/CSS/JS puro, sem build e sem dependências) do "Nowsk" — João Immianowsky. Página branca, tipografia editorial (fonte Novo Roman), navegação em três abas numa página única: **Biografia**, **Trabalhos** e **Contato**, com a aba ativa acompanhando a seção em foco. Catálogo com 53 projetos (capas Behance) e seleção curada editável.

## 2. Como executar
- `ABRIR.bat` — abre a página direto (`file://`).
- `SERVIDOR.bat` — servidor local (porta 8080, tenta 8081/8082...); procura `py`/`python`/`python3` e, se não achar, usa `servidor.ps1` (PowerShell/.NET). Recomendado para a fonte Novo Roman.
- Dependências: nenhuma obrigatória; opcional **Python** ou **PowerShell**/.NET.

## 3. Mapa de arquivos

### Raiz
- `index.html` (633) — estrutura: header, seções Biografia (timeline, práticas, fora do estúdio), Trabalhos (selecionados + toolbar + diálogo de seleção), Contato.
- `ABRIR.bat` (2) — abre `index.html`.
- `SERVIDOR.bat` (59) — servidor local (Python ou fallback PowerShell).
- `servidor.ps1` (138) — servidor HTTP em PowerShell/.NET (MIME map, porta 8080).
- `LEIA-ME.md` — documentação (fonte, estrutura, como abrir).
- `IMPLEMENTATION-SUMMARY.md` — resumo da implementação da foto de bio.
- `test-bio-photo.js` (32) — teste da foto de biografia.

### `assets\`
- `css\style.css` (1987) — tema editorial, responsivo, animações reveal.
- `js\app.js` (1199) — navegação, catálogo dinâmico, seleção de trabalhos, reveals, foto de bio (localStorage).
- `js\projects.js` (1597) — catálogo `NK_PROJECTS` (53 projetos do Behance).
- `js\selection.js` (24) — `NK_SELECTION` (IDs exibidos por padrão).
- `fonts\` — fonte Novo Roman (colocar aqui).
- `img\favicon.svg`, `img\behance\*.webp` (capas 808px) + `thumbs\*.webp` (miniaturas 202px), `img\bio\`.

## 4. Fluxo de dados e integração
Totalmente client-side; `app.js` lê `projects.js`/`selection.js` e monta a galeria; preferências (foto de bio, seleção) em `localStorage`. Servidor só serve estáticos.

## 5. Dependências externas
Nenhuma; fonte Novo Roman local; Python ou PowerShell (opcional, para servir).

## 6. Pontos de atenção / dívida técnica
- `projects.js` (1597) e `style.css` (1987) grandes mas estáticos (baixo risco).
- Fontes locais exigem servidor (não `file://`) em alguns navegadores.
- Conteúdo hardcoded — atualização manual.

## 7. Ganchos para automação futura
- Gerar/atualizar capas automaticamente a partir do NK VISUAL (agente de capas).
- Publicar novos projetos via integração com NK Drive (STORAGE/CARREIRA).
- Exportar versão PDF do portfólio (NKONVERTER/HEADless).
- Textos de LinkedIn gerados pelo NK ORACLE a partir dos cases do portfólio.
- Analytics local de visitas (NK SHIELD/NETWORK) para medir interesse.