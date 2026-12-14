# NK Portfólio — Nowsk

Portfólio estático em HTML, CSS e JavaScript, sem build e sem dependências externas.
Página branca, tipografia editorial e navegação em três abas numa página única: **Biografia**, **Trabalhos** e **Contato** — ao rolar, a aba ativa acompanha a seção em foco.

---

## Como abrir

No Windows, dê dois cliques em `ABRIR.bat` (abre direto) ou em `SERVIDOR.bat`
(abre em `http://localhost:8080`).

O `SERVIDOR.bat` **não exige Python instalado**. Ele procura o Python pelo
`py`, `python` ou `python3`; se não encontrar nenhum, usa automaticamente o
`servidor.ps1`, um servidor local feito em PowerShell que já vem no Windows.
Se a porta 8080 estiver ocupada, ele tenta as seguintes (8081, 8082…).

Também é possível rodar um servidor na pasta manualmente:

```bash
cd "NK Portfólio"
python3 -m http.server 8080
```

Depois acesse `http://localhost:8080`.

> Use o `SERVIDOR.bat` para testar a fonte Novo Roman. Alguns navegadores bloqueiam
> o carregamento de fontes locais quando o `index.html` é aberto direto via `file://`.

---

## Estrutura

```
NK Portfólio/
├── index.html
├── ABRIR.bat             ← abre a página no Windows
├── SERVIDOR.bat          ← servidor local (recomendado para a fonte)
├── servidor.ps1          ← servidor alternativo, sem Python
├── LEIA-ME.md
└── assets/
    ├── css/style.css
    ├── js/
    │   ├── projects.js   ← catálogo com os 53 projetos
    │   ├── selection.js  ← IDs que aparecem por padrão
    │   └── app.js
    ├── fonts/            ← coloque a Novo Roman aqui
    └── img/
        ├── favicon.svg
        └── behance/
            ├── *.webp    ← 53 capas em 808 px
            └── thumbs/
                └── *.webp ← 53 miniaturas em 202 px
```

---

## 1. Fonte Novo Roman

A fonte oficial da Novo Olimpo é aplicada em todo o texto do site, com fallback para
Helvetica/Arial enquanto os arquivos não estiverem presentes.

Coloque os arquivos em `assets/fonts/` com estes nomes:

```
NovoRoman-Regular.woff2
NovoRoman-Medium.woff2
NovoRoman-Bold.woff2
```

Se você tiver um único arquivo, também funciona como `NovoRoman.woff2`, `.otf` ou `.ttf`.

Também funciona com `.otf` ou `.ttf` (o CSS já declara as três extensões). Se você
só tiver um peso, use o Regular e comente os blocos `@font-face` de Medium e Bold no
início de `assets/css/style.css`. O navegador sintetiza os pesos restantes.

Para converter `.otf` em `.woff2`, use [Transfonter](https://transfonter.org/) ou
[CloudConvert](https://cloudconvert.com/otf-to-woff2). O `.woff2` carrega mais rápido.

---

## 2. Projetos do Behance

A seção **Trabalhos** usa os **53 projetos públicos** do perfil:

```
https://www.behance.net/joaoimmianowsky
```

São capas, identidades, 3D, editorial e audiovisual publicados entre 2020 e 2024.
O catálogo completo fica em `assets/js/projects.js`; cada projeto tem título, ano,
categoria, descrição, metadados, tags, link do Behance, capa e miniatura.

### Modo curadoria (só para o dono da página)

O botão **Selecionar trabalhos** fica **oculto para visitantes**. O modo curadoria é
ativado apenas por um endereço especial, mantido fora da interface do site:

- abra a página com `?curadoria=1` no fim da URL, por exemplo:
  `http://localhost:8080/?curadoria=1`.

Não existe atalho de teclado. O navegador guarda a ativação no `localStorage`, então
o botão continua aparecendo nas próximas visitas naquele navegador. Para desativar,
abra o seletor e clique em **Sair do modo curadoria**, ou use `?curadoria=0` na URL.

> Isso é **discrição visual, não segurança**. O site é estático e não tem login;
> alguém que conheça o endereço consegue abrir o seletor. A seleção feita nesse
> modo vale apenas no navegador da pessoa e não altera o site publicado. Por isso
> o endereço não aparece em nenhum texto, botão ou comentário do site.

### Selecionar o que aparece na página

No modo curadoria, o botão **Selecionar trabalhos** abre um painel com todos os
53 projetos. Nele você pode:

- buscar por título, categoria, tag ou ano;
- filtrar por ano (2024, 2023, 2020);
- marcar e desmarcar projetos individualmente;
- usar **Todos no filtro** e **Limpar filtro** para agir em lote;
- **Aplicar seleção** para atualizar a página na hora.

A escolha fica salva no `localStorage` do navegador, então continua valendo ao
recarregar a página. Para voltar à seleção original do arquivo, use **Restaurar padrão**.

### Tornar a seleção permanente

A seleção feita no navegador vale só naquele navegador. Para publicar a escolha:

1. Ative o modo curadoria e abra **Selecionar trabalhos**.
2. Monte a seleção e clique em **Aplicar seleção**.
3. Clique em **Baixar selection.js** (ou **Copiar código**).
4. Substitua `assets/js/selection.js` pelo arquivo baixado.

O arquivo gerado tem este formato:

```js
window.NK_SELECTION = [
  "los-rio",
  "novo-sessions"
];
```

A ordem dos cards segue a ordem do catálogo em `projects.js`, não a ordem em que
você marcou os itens.

### Trocar uma capa

- As capas atuais estão em `assets/img/behance/`, em WebP, com 808 px de largura.
- As miniaturas do seletor estão em `assets/img/behance/thumbs/`, em WebP, com 202 px.
- Salve a nova imagem nessa pasta e atualize `image` e `thumb` no projeto correspondente
  em `assets/js/projects.js`.
- Atualize também o `alt` para descrever a imagem.

### Adicionar ou editar um projeto

1. Abra `assets/js/projects.js`.
2. Copie um bloco `{ ... }` e ajuste `id`, `title`, `year`, `category`, `image`,
   `thumb`, `alt`, `description`, `meta`, `tags` e `link`.
3. Se quiser que ele apareça por padrão, inclua o `id` em `assets/js/selection.js`.

Não é preciso editar o HTML: os cards são montados automaticamente pelo `app.js`.
As classes `work--wide` (7 colunas) e `work--narrow` (5 colunas) são aplicadas em
ritmo automático; em telas menores tudo vira uma coluna.

> As capas foram baixadas do Behance e ficam locais, então o site continua sem
> depender de requisições externas. As descrições dos projetos não selecionados
> manualmente são editoriais, criadas a partir do título e da categoria, porque as
> páginas internas do Behance bloqueiam a leitura automática.

---

## 3. Contato e links

O e-mail exibido ainda é um placeholder:

```
contato@novoolimpo.com
```

Troque no `index.html` (texto visível e `mailto:`) pelo endereço oficial.

Os links de **Behance**, **YouTube** e **Fiverr** já estão no bloco `contact-social`,
na aba Contato:

- `https://www.behance.net/joaoimmianowsky`
- `https://youtube.com/@novoolimporec`
- `https://www.fiverr.com/immianowsky`

Para adicionar Instagram ou outro canal, copie uma linha do `contact-social` e
atualize o `href` e o texto.

---

## 4. Cores, tipografia e espaçamento

Tudo está centralizado em variáveis no topo de `assets/css/style.css`:

```css
:root {
  --paper: #ffffff;
  --ink: #0e0e0d;
  --muted: #77746d;
  --line: #e7e4de;
  --live: #3f7d4e;
  --font-display: "Novo Roman", ...;
  --font-mono: ...;
  --pad: clamp(20px, 4.2vw, 64px);
}
```

- `--paper` / `--ink`: fundo e texto.
- `--muted`: legendas, metadados e textos secundários.
- `--line`: fios e divisórias.
- `--live`: ponto verde de disponibilidade.
- `--pad`: margem lateral fluida.
- `--font-display`: troque aqui se quiser uma fonte de display separada.

O layout usa `clamp()` em quase tudo, então escala sozinho entre celular e monitor grande.

---

## 5. Publicar

Como é um site estático, basta subir a pasta inteira:

- **Netlify Drop**: arraste a pasta em [app.netlify.com/drop](https://app.netlify.com/drop).
- **Vercel**: importe a pasta como projeto estático.
- **GitHub Pages**: suba o conteúdo e ative Pages na branch principal.
- **Servidor próprio**: copie a pasta para o diretório público do servidor.

---

## Notas de implementação

- Navegação por hash (`#biografia`, `#trabalhos`, `#contato`) em página única: as seções
  são empilhadas e o cabeçalho acompanha a seção em foco ao rolar (scroll-spy), com
  indicador deslizante, linha de progresso e suporte ao botão voltar.
- Lightbox acessível com `<dialog>`, fechamento por `Esc`, clique no fundo e botão.
- Catálogo de 53 projetos reais do Behance, com link para o projeto original no lightbox.
- Seletor de trabalhos com busca, filtro por ano, ações em lote e contagem ao vivo.
- Botão do seletor oculto por padrão, liberado por um endereço de curadoria
  (`?curadoria=1`), sem atalho de teclado e sem menção na interface.
- Seleção salva em `localStorage`, com download de um novo `selection.js`.
- Cards montados dinamicamente a partir de `projects.js`, sem duplicar HTML.
- Animações de entrada com `IntersectionObserver`.
- Respeita `prefers-reduced-motion`.
- Layout responsivo até 320 px.
- Sem bibliotecas, sem fontes externas obrigatórias, sem requisições de terceiros.
- O rodapé mostra o horário do Rio de Janeiro em tempo real.

### Pendências para deixar 100% seu

- [ ] Adicionar os arquivos da Novo Roman em `assets/fonts/`.
- [ ] Revisar as descrições dos 53 projetos (as atuais são editoriais e podem ser ajustadas).
- [ ] Escolher a seleção final e substituir `assets/js/selection.js` pelo arquivo baixado.
- [ ] Trocar o e-mail de contato.
- [ ] Revisar disponibilidade e prazo de resposta.
- [ ] Adicionar Instagram ou outros canais, se quiser.
- [ ] Trocar o cartão tipográfico da biografia por uma foto, se quiser.
- [ ] Revisar a biografia e a linha do tempo com datas finais.
