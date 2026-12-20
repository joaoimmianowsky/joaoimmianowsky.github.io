/* NK EDITOR — painel de edição do portfólio (uso pessoal do João).
   Tumblr antigo, mas robusto e simplificado: painel de vidro à direita,
   campos agrupados por seção, edição AO VIVO na página, auto-save no
   navegador (localStorage), exportar/importar JSON e "ver original".

   Abrir/fechar: Ctrl+E · botão ✕ · Esc. (o roteador do app.js normaliza
   hashes desconhecidos, então #editar não é caminho confiável.)
   Identidade: skill nk-interface (vidro, acento vermelho→laranja,
   fonte do sistema, zero dependência externa). */
(function () {
  'use strict';

  var KEY = 'nkportfolio-edit';
  var SPRAY_KEY = 'nkportfolio-spray';
  var COLORS_KEY = 'nkportfolio-colors';
  var DISPLAY_KEY = 'nkportfolio-display';
  var TYPE_KEY = 'nkportfolio-type';
  var UI_KEY = 'nkportfolio-ui';
  var GLYPHS = 'BKNOSVWZ247'; // letras que o metal-graffiti sabe desenhar

  /* ---------- storage ---------- */
  function loadJSON(k, def) {
    try { var v = JSON.parse(localStorage.getItem(k)); return v || def; } catch (e) { return def; }
  }
  function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var siteCfg = window.NK_SITE_CONFIG || {}; // base exportada (botão Atualizar site)

  // Efetivo = base exportada (site-config) por baixo, localStorage por cima.
  var store = Object.assign({}, siteCfg.edit || {}, loadJSON(KEY, {}));
  var spray = loadJSON(SPRAY_KEY, {});
  var sprayBase = siteCfg.spray || {};
  spray.topo = (spray.topo && spray.topo.length) ? spray.topo : (Array.isArray(sprayBase.topo) && sprayBase.topo.length ? sprayBase.topo : ['NOWSK']);
  spray.estudio = (spray.estudio && spray.estudio.length) ? spray.estudio : (Array.isArray(sprayBase.estudio) && sprayBase.estudio.length ? sprayBase.estudio : ['NOVO', '247']);
  spray.dev = (spray.dev && spray.dev.length) ? spray.dev : (Array.isArray(sprayBase.dev) && sprayBase.dev.length ? sprayBase.dev : ['BBZ', 'NK']);

  function validHex(v) { return typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v); }
  var colors = loadJSON(COLORS_KEY, {});
  var colorsBase = siteCfg.colors || {};
  if (!validHex(colors.red)) colors.red = validHex(colorsBase.red) ? colorsBase.red : '#e10600';
  if (!validHex(colors.metal)) colors.metal = validHex(colorsBase.metal) ? colorsBase.metal : '#9aa3ad';
  if (typeof colors.metalOn !== 'boolean') colors.metalOn = colorsBase.metalOn !== false;
  function validNum(v) { return typeof v === 'number' && isFinite(v); }
  if (!validNum(colors.redTop)) colors.redTop = validNum(colorsBase.redTop) ? colorsBase.redTop : 24;
  if (!validNum(colors.redTl)) colors.redTl = validNum(colorsBase.redTl) ? colorsBase.redTl : 28;
  colors.redTop = Math.min(240, Math.max(4, colors.redTop));
  colors.redTl = Math.min(240, Math.max(4, colors.redTl));
  if (!validNum(colors.sphereX)) colors.sphereX = validNum(colorsBase.sphereX) ? colorsBase.sphereX : 50;
  colors.sphereX = Math.min(85, Math.max(15, colors.sphereX));
  if (!validNum(colors.sphereY)) colors.sphereY = validNum(colorsBase.sphereY) ? colorsBase.sphereY : 30;
  colors.sphereY = Math.min(78, Math.max(12, colors.sphereY));
  if (!validNum(colors.spherePoly)) colors.spherePoly = validNum(colorsBase.spherePoly) ? colorsBase.spherePoly : 96;
  colors.spherePoly = Math.min(96, Math.max(4, Math.round(colors.spherePoly)));
  if (!validNum(colors.sphereSmooth)) colors.sphereSmooth = validNum(colorsBase.sphereSmooth) ? colorsBase.sphereSmooth : 0;
  colors.sphereSmooth = Math.min(100, Math.max(0, colors.sphereSmooth));
  if (!validNum(colors.sphereMetal)) colors.sphereMetal = validNum(colorsBase.sphereMetal) ? colorsBase.sphereMetal : 0;
  colors.sphereMetal = Math.min(100, Math.max(0, colors.sphereMetal));
  if (!validNum(colors.sphereSize)) colors.sphereSize = validNum(colorsBase.sphereSize) ? colorsBase.sphereSize : 100;
  colors.sphereSize = Math.min(200, Math.max(40, colors.sphereSize));
  if (!validNum(colors.sphereEmissive)) colors.sphereEmissive = validNum(colorsBase.sphereEmissive) ? colorsBase.sphereEmissive : 0;
  colors.sphereEmissive = Math.min(100, Math.max(0, colors.sphereEmissive));
  if (!validHex(colors.sphereEmissiveColor)) colors.sphereEmissiveColor = validHex(colorsBase.sphereEmissiveColor) ? colorsBase.sphereEmissiveColor : '#ff4444';
  if (typeof colors.decOn !== 'boolean') colors.decOn = colorsBase.decOn !== false;
  if (!validNum(colors.decInt)) colors.decInt = validNum(colorsBase.decInt) ? colorsBase.decInt : 100;
  colors.decInt = Math.min(100, Math.max(0, colors.decInt));
  if (!validNum(colors.decSpeed)) colors.decSpeed = validNum(colorsBase.decSpeed) ? colorsBase.decSpeed : 12;
  colors.decSpeed = Math.min(30, Math.max(4, colors.decSpeed));
  if (!validNum(colors.decRelax)) colors.decRelax = validNum(colorsBase.decRelax) ? colorsBase.decRelax : 0;
  colors.decRelax = Math.min(10, Math.max(0, colors.decRelax));
  var display = Object.assign({}, siteCfg.display || {}, loadJSON(DISPLAY_KEY, {})); // ls1/ls2/align*/lsd
  // Migração dos estilos das antigas linhas do nome: linha 1 → "Áudio e visual…",
  // linha 2 → "Ferramentas…". Os campos NOME foram removidos.
  if (display['studio-ls'] == null && typeof display.ls1 === 'number') display['studio-ls'] = display.ls1;
  if (display['studio-align'] == null && display.align1) display['studio-align'] = display.align1;
  if (display['dev-ls'] == null && typeof display.ls2 === 'number') display['dev-ls'] = display.ls2;
  if (display['dev-align'] == null && display.align2) display['dev-align'] = display.align2;
  delete display.ls1; delete display.ls2; delete display.align1; delete display.align2;
  // Estilo tipográfico por categoria (fill/borda/sombra) + estado da UI (recolhíveis)
  var typeState = loadJSON(TYPE_KEY, {});
  if (siteCfg.type) {
    Object.keys(siteCfg.type).forEach(function (c) {
      typeState[c] = Object.assign({}, siteCfg.type[c], typeState[c] || {});
    });
  }
  var uiState = loadJSON(UI_KEY, null); // { groups:[], cats:[] } — ids recolhidos
  if (!uiState && siteCfg.ui) uiState = siteCfg.ui;

  /* ---------- campos ---------- */
  var FIELDS = [];
  function F(id, group, label, sel, mode, opt) {
    FIELDS.push({ id: id, group: group, label: label, sel: sel, mode: mode || 'text', opt: opt || {} });
  }

  /* Biografia */
  F('bio-intro', 'Biografia', 'Introdução', '.view--bio .page-head .page-intro');
  F('bio-lead', 'Biografia', 'Lead', '.bio-lead');
  F('bio-p2', 'Biografia', 'Parágrafo 1', '.bio-body p:nth-of-type(2)');
  F('bio-p3', 'Biografia', 'Parágrafo 2', '.bio-body p:nth-of-type(3)');
  F('bio-p4', 'Biografia', 'Parágrafo 3', '.bio-body p:nth-of-type(4)');
  F('bio-quote', 'Biografia', 'Citação', '.bio-quote');

  /* Linha do tempo */
  F('tl-title', 'Linha do tempo', 'Título da seção', '#timeline-title', 'node', { n: 1 });
  for (var t = 1; t <= 6; t++) {
    F('tl' + t + '-h', 'Linha do tempo', 'Item ' + t + ' — título', '.timeline-list li:nth-child(' + t + ') h3');
    F('tl' + t + '-p', 'Linha do tempo', 'Item ' + t + ' — texto', '.timeline-list li:nth-child(' + t + ') .timeline-text p');
    F('tl' + t + '-tag', 'Linha do tempo', 'Item ' + t + ' — tag', '.timeline-list li:nth-child(' + t + ') .timeline-tag');
  }

  /* Práticas */
  for (var pr = 1; pr <= 6; pr++) {
    F('pratica-' + pr, 'Práticas', 'Prática ' + pr, '.practice-list li:nth-child(' + pr + ')', 'html');
  }

  /* Fora do estúdio */
  for (var of = 1; of <= 4; of++) {
    F('off-' + of + '-dt', 'Fora do estúdio', 'Item ' + of + ' — título', '.off-list > div:nth-child(' + of + ') dt');
    F('off-' + of + '-dd', 'Fora do estúdio', 'Item ' + of + ' — texto', '.off-list > div:nth-child(' + of + ') dd');
  }

  /* Estúdio */
  F('studio-h2', 'Estúdio', 'Título', '.studio-note h2', 'html', { lsKey: 'studio-ls', alKey: 'studio-align' });
  for (var st = 1; st <= 5; st++) {
    F('studio-p' + st, 'Estúdio', 'Parágrafo ' + st, '.studio-text p:nth-of-type(' + st + ')');
  }

  /* Desenvolvimento */
  F('dev-h2', 'Desenvolvimento', 'Título', '.dev-strip h2', 'html', { lsKey: 'dev-ls', alKey: 'dev-align' });
  F('dev-p1', 'Desenvolvimento', 'Parágrafo 1', '.dev-text p:nth-of-type(1)');
  F('dev-p2', 'Desenvolvimento', 'Parágrafo 2', '.dev-text p:nth-of-type(2)');
  F('dev-link', 'Desenvolvimento', 'Texto do link', '.dev-link', 'node', { n: 0 });

  /* Trabalhos */
  F('work-title', 'Trabalhos', 'Título do hero', '.view--work .hero-title', 'html');
  F('work-lead', 'Trabalhos', 'Lead do hero', '.view--work .hero-lead');
  F('statement-q', 'Trabalhos', 'Princípio — citação', '.statement-quote');
  F('statement-n', 'Trabalhos', 'Princípio — nota', '.statement-note');
  for (var sv = 1; sv <= 4; sv++) {
    F('srv-' + sv + '-h', 'Trabalhos', 'Serviço ' + sv + ' — título', '.service-list .service:nth-of-type(' + sv + ') h3');
    F('srv-' + sv + '-p', 'Trabalhos', 'Serviço ' + sv + ' — texto', '.service-list .service:nth-of-type(' + sv + ') p');
  }
  F('work-cta-p', 'Trabalhos', 'CTA — pergunta', '.view--work .cta-strip p');
  F('work-cta-a', 'Trabalhos', 'CTA — botão', '.view--work .cta-strip a', 'node', { n: 0 });

  /* Contato */
  F('contact-title', 'Contato', 'Título', '.view--contact .page-title', 'html');
  F('contact-intro', 'Contato', 'Introdução', '.view--contact .page-intro');
  F('contact-mail', 'Contato', 'E-mail visível', '.contact-mail', 'node', { n: 0 });
  F('contact-mail-href', 'Contato', 'E-mail (link mailto)', '.contact-mail', 'attr', { attr: 'href' });
  F('contact-note', 'Contato', 'Como começar', '.contact-note p', 'text', { idx: 1 });
  F('contact-cta-p', 'Contato', 'CTA — pergunta', '.view--contact .cta-strip p');
  F('contact-cta-a', 'Contato', 'CTA — botão', '.view--contact .cta-strip a', 'node', { n: 0 });

  /* Rodapé */
  F('footer-mark', 'Rodapé', 'Marca gigante', '.footer-mark');

  /* ---------- leitura/escrita no DOM ---------- */
  function getEl(f) {
    var list = document.querySelectorAll(f.sel);
    return list.length ? list[f.opt.idx || 0] : null;
  }
  function getVal(f, el) {
    if (!el) return '';
    if (f.mode === 'node') {
      var n = el.childNodes[f.opt.n || 0];
      return n && n.nodeType === 3 ? n.nodeValue : '';
    }
    if (f.mode === 'attr') return el.getAttribute(f.opt.attr) || '';
    if (f.mode === 'html') return el.innerHTML;
    return el.innerText;
  }
  function setVal(f, el, v) {
    if (!el || v == null) return;
    if (f.mode === 'node') {
      var n = el.childNodes[f.opt.n || 0];
      if (n && n.nodeType === 3) n.nodeValue = v;
      return;
    }
    if (f.mode === 'attr') { el.setAttribute(f.opt.attr, v); return; }
    if (f.mode === 'html') { el.innerHTML = v; return; }
    el.innerText = v;
  }

  /* Originais capturados antes de qualquer override (vem do HTML). */
  var originals = {};
  function captureOriginals() {
    FIELDS.forEach(function (f) {
      var el = getEl(f);
      if (el) originals[f.id] = getVal(f, el);
    });
  }
  function applyOverrides() {
    FIELDS.forEach(function (f) {
      if (store[f.id] != null) setVal(f, getEl(f), store[f.id]);
    });
  }
  function applyOriginals() {
    FIELDS.forEach(function (f) {
      if (originals[f.id] != null) setVal(f, getEl(f), originals[f.id]);
    });
  }

  function applySprayColors() {
    if (window.NKSprayRed && window.NKSprayRed.set) window.NKSprayRed.set(colors.red, colors.redTop, colors.redTl, colors.sphereX, { on: colors.decOn !== false, intensity: colors.decInt, speed: colors.decSpeed, relax: colors.decRelax }, { poly: colors.spherePoly, smooth: colors.sphereSmooth, metal: colors.sphereMetal, size: colors.sphereSize, emissive: colors.sphereEmissive, emissiveColor: colors.sphereEmissiveColor, y: colors.sphereY });
    if (window.NKSprayMetal && window.NKSprayMetal.set) window.NKSprayMetal.set(colors.metal, colors.metalOn !== false);
  }
  function applyDisplay() {
    // Espaçamento & orientação por campo marcado (opt.lsKey): aplica inline,
    // como era nas linhas do nome — não seguem o fader global.
    FIELDS.forEach(function (f) {
      if (!f.opt.lsKey) return;
      var el = getEl(f);
      if (!el) return;
      var v = typeof display[f.opt.lsKey] === 'number' && isFinite(display[f.opt.lsKey]) ? display[f.opt.lsKey] : -0.01;
      el.style.letterSpacing = v + 'em';
      var a = display[f.opt.alKey];
      if (a === 'left' || a === 'center' || a === 'right') el.style.textAlign = a;
    });
    // Fader global dos outros textos em NovoRoman (variável CSS --nk-ls-display).
    if (typeof display.lsd === 'number' && isFinite(display.lsd)) {
      document.documentElement.style.setProperty('--nk-ls-display', display.lsd + 'em');
    }
  }

  /* ---------- Estilo tipográfico por categoria (título/subtítulo/corpo) ---------- */
  var TYPE_CATS = {
    bioTitle: { text: '.studio-note h2, .dev-strip h2' },
    bioSub: { text: '.view--bio .page-intro' },
    bioBody: { text: '.bio-body p, .bio-body blockquote', box: '.bio-card' },
    tlTitle: { text: '#timeline-title' },
    tlSub: { text: '.timeline-text h3, .timeline-year' },
    tlBody: { text: '.timeline-text p', box: '.timeline-tag' }
  };
  var typeDefaultsCache = {};
  function parseColor(s) {
    var m = (s || '').match(/[\d.]+/g);
    if (!m || m.length < 3) return { hex: '#000000', a: 100 };
    var hex = '#' + [0, 1, 2].map(function (i) {
      return ('0' + Math.round(parseFloat(m[i])).toString(16)).slice(-2);
    }).join('');
    return { hex: hex, a: m[3] !== undefined ? Math.round(parseFloat(m[3]) * 100) : 100 };
  }
  function hexRgbStr(hex) {
    var n = parseInt((hex || '#000000').slice(1), 16);
    return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255);
  }
  function typeDefaults(catId) {
    if (typeDefaultsCache[catId]) return typeDefaultsCache[catId];
    var cfg = TYPE_CATS[catId];
    var tEl = document.querySelector(cfg.text.split(',')[0].trim());
    var cs = tEl ? getComputedStyle(tEl) : null;
    var fill = parseColor(cs ? cs.color : '');
    var strokeW = cs ? (parseFloat(cs.webkitTextStrokeWidth) || 0) : 0;
    var strokeC = cs && cs.webkitTextStrokeColor ? parseColor(cs.webkitTextStrokeColor) : fill;
    var d = { fill: fill.hex, fillA: fill.a, out: strokeC.hex, outA: strokeC.a, outW: strokeW, sh: '#000000', shE: 0, shD: 0, shN: 30, shG: 0, shAuto: false, fillBlur: 6, outTouched: false };
    typeDefaultsCache[catId] = d;
    return d;
  }
  function typeMerged(catId) {
    return Object.assign({}, typeDefaults(catId), typeState[catId] || {});
  }
  /* Sombra em canvas, estilo NK VISUAL (efeitos.js/silhueta):
     1) silhueta do elemento (texto ou retângulo) desenhada em canvas;
     2) EXPANSÃO = blur dessa silhueta (outline que se expande com blur),
        deslocada pela DISTÂNCIA a 45°, colorida;
     3) interior APAGADO (destination-out com a silhueta crua) — a sombra
        nunca preenche o corpo do texto, mesmo com fill transparente;
     4) RUÍDO spray do Paint: furos duros em blocos de 2px no pixel final
        (hash sin por célula, prob. = ruído% × 0.6 — igual ao silhueta()). */
  var FIELD_CAT = {
    'bio-intro': 'bioSub',
    'bio-lead': 'bioBody', 'bio-p2': 'bioBody', 'bio-p3': 'bioBody', 'bio-p4': 'bioBody', 'bio-quote': 'bioBody',
    'tl-title': 'tlTitle'
  };
  for (var fcI = 1; fcI <= 6; fcI++) {
    FIELD_CAT['tl' + fcI + '-h'] = 'tlSub';
    FIELD_CAT['tl' + fcI + '-p'] = 'tlBody';
    FIELD_CAT['tl' + fcI + '-tag'] = 'tlBody';
  }
  FIELD_CAT['studio-h2'] = 'bioTitle';
  FIELD_CAT['dev-h2'] = 'bioTitle';

  var measureCtxObj = null;
  function measureCtx() {
    if (!measureCtxObj) measureCtxObj = document.createElement('canvas').getContext('2d');
    return measureCtxObj;
  }
  function fontAscent(font) {
    var mc = measureCtx();
    mc.font = font;
    var mm = mc.measureText('Hg');
    if (mm.fontBoundingBoxAscent) return mm.fontBoundingBoxAscent;
    if (mm.actualBoundingBoxAscent) return mm.actualBoundingBoxAscent;
    return 0;
  }

  /* Silhueta pelas posições REAIS do layout (Range.getClientRects):
     alinhamento, letter-spacing e margens inline já vêm resolvidos
     pelo navegador, fragmento a fragmento — nada de recalcular largura
     de linha à mão (era o que dessincronizava a linha 2 do nome).
     O retângulo do Range é a caixa de conteúdo da fonte
     (altura = ascent+descent), então baseline = topo + fontAscent. */
  function textSilhouette(el, dpr) {
    var w = el.clientWidth, h = el.clientHeight;
    var cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(w * dpr));
    cv.height = Math.max(1, Math.round(h * dpr));
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#000';
    ctx.textBaseline = 'alphabetic';
    var elR = el.getBoundingClientRect();
    var nodes = [];
    (function walk(node) {
      if (node.nodeType === 3) {
        if (node.nodeValue.trim() !== '') nodes.push(node);
      } else if (node.nodeType === 1) {
        Array.prototype.slice.call(node.childNodes).forEach(walk);
      }
    })(el);
    nodes.forEach(function (node) {
      var cs = getComputedStyle(node.parentElement);
      var font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      ctx.font = font;
      try { ctx.letterSpacing = (parseFloat(cs.letterSpacing) || 0) + 'px'; } catch (e) {}
      var fAsc = fontAscent(font);
      var range = document.createRange();
      range.selectNodeContents(node);
      var rects = range.getClientRects();
      if (!rects.length) return;
      if (rects.length === 1) {
        ctx.fillText(node.nodeValue, rects[0].left - elR.left, rects[0].top - elR.top + fAsc);
        return;
      }
      // Nó em várias linhas: fatia por caractere e agrupa pela linha (topo do retângulo)
      var groups = [];
      for (var i = 0; i < node.nodeValue.length; i++) {
        var cr = document.createRange();
        cr.setStart(node, i); cr.setEnd(node, i + 1);
        var rr = cr.getBoundingClientRect();
        if (!rr.width && !rr.height) continue;
        var lastG = groups[groups.length - 1];
        if (lastG && Math.abs(lastG.top - rr.top) < 1) lastG.text += node.nodeValue[i];
        else groups.push({ text: node.nodeValue[i], left: rr.left, top: rr.top });
      }
      groups.forEach(function (g) {
        ctx.fillText(g.text, g.left - elR.left, g.top - elR.top + fAsc);
      });
    });
    return cv;
  }

  function boxSilhouette(el, dpr) {
    var w = el.clientWidth, h = el.clientHeight;
    var cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(w * dpr));
    cv.height = Math.max(1, Math.round(h * dpr));
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var r = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(0, 0, w, h, r); else ctx.rect(0, 0, w, h);
    ctx.fill();
    return cv;
  }

  function ensureShadowCanvas(el) {
    if (el.__nkShadow) return el.__nkShadow;
    var cv = document.createElement('canvas');
    cv.className = 'nke-shadow';
    cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:absolute;pointer-events:none;z-index:-1;';
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    if (!el.style.zIndex) el.style.zIndex = '0';
    el.insertBefore(cv, el.firstChild);
    el.__nkShadow = cv;
    return cv;
  }

  function drawShadowCanvas(el, st, kind, catId) {
    var w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    if (origView) {
      if (el.__nkShadow) el.__nkShadow.style.display = 'none';
      return;
    }
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var E = +st.shE || 0, D = +st.shD || 0, N = +st.shN || 0;
    var pad = Math.ceil(E * 2 + D + 8);
    var host = ensureShadowCanvas(el);
    host.style.display = '';
    host.style.left = -pad + 'px';
    host.style.top = -pad + 'px';
    host.style.width = (w + pad * 2) + 'px';
    host.style.height = (h + pad * 2) + 'px';
    host.width = Math.round((w + pad * 2) * dpr);
    host.height = Math.round((h + pad * 2) * dpr);

    var sil = kind === 'box' ? boxSilhouette(el, dpr) : textSilhouette(el, dpr);
    var tmp = document.createElement('canvas');
    tmp.width = host.width; tmp.height = host.height;
    var ctx = tmp.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var dx = Math.round(D * 0.7071 * 10) / 10, dy = dx;
    ctx.filter = E > 0 ? 'blur(' + E + 'px)' : 'none';
    ctx.drawImage(sil, pad + dx, pad + dy, w, h);
    ctx.filter = 'none';
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = 'rgba(' + hexRgbStr(st.sh) + ',' + (kind === 'box' ? 0.8 : 0.85) + ')';
    ctx.fillRect(0, 0, w + pad * 2, h + pad * 2);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.drawImage(sil, pad, pad, w, h);
    ctx.globalCompositeOperation = 'source-over';
    if (N > 0) {
      var id = ctx.getImageData(0, 0, tmp.width, tmp.height), dd = id.data;
      var prob = (N / 100) * 0.6, bs = Math.max(1, Math.round(2 * dpr));
      var G = (catId === 'bioTitle') ? effGranule(st) : 0;
      for (var by = 0; by < tmp.height; by += bs) {
        for (var bx = 0; bx < tmp.width; bx += bs) {
          var cellX = bx / bs, cellY = by / bs;
          var v1 = Math.sin(cellX * 12.9898 + cellY * 78.233) * 43758.5453;
          var kill = (v1 - Math.floor(v1)) < prob * (1 - G);
          var v2 = Math.sin(cellX * 39.7 + cellY * 11.3) * 24634.634;
          var h2 = v2 - Math.floor(v2);
          var v3 = Math.sin(cellX * 7.13 + cellY * 53.71) * 6217.123;
          var h3 = v3 - Math.floor(v3);
          var dotCx = bx + bs * (0.3 + 0.4 * h3), dotCy = by + bs * (0.3 + 0.4 * h2);
          var dotR = bs * (0.55 + 0.75 * h2);
          var yEnd = Math.min(tmp.height, by + bs), xEnd = Math.min(tmp.width, bx + bs);
          for (var yy = by; yy < yEnd; yy++) {
            for (var xx = bx; xx < xEnd; xx++) {
              var oi = (yy * tmp.width + xx) * 4;
              if (!dd[oi + 3]) continue;
              if (kill) { dd[oi + 3] = 0; continue; }
              if (G > 0) {
                var ddx = xx - dotCx, ddy = yy - dotCy;
                var fd = Math.sqrt(ddx * ddx + ddy * ddy) / dotR;
                var dotA = fd < 1 ? (1 - fd * 0.55) * (0.45 + 0.55 * h2) : 0.08;
                var m = 1 - G * (1 - dotA) * (0.35 + 0.65 * (N / 100));
                dd[oi + 3] = Math.round(dd[oi + 3] * m);
              }
            }
          }
        }
      }
      ctx.putImageData(id, 0, 0);
    }
    var hctx = host.getContext('2d');
    hctx.setTransform(1, 0, 0, 1, 0, 0);
    hctx.clearRect(0, 0, host.width, host.height);
    hctx.drawImage(tmp, 0, 0);
  }

  function renderShadowCat(catId) {
    var cfg = TYPE_CATS[catId];
    if (!cfg) return;
    var st = typeMerged(catId);
    var active = (+st.shE > 0 || +st.shD > 0);
    [[cfg.text, 'text'], [cfg.box, 'box']].forEach(function (pair) {
      if (!pair[0]) return;
      document.querySelectorAll(pair[0]).forEach(function (el) {
        if (!active) {
          if (el.__nkShadow) el.__nkShadow.style.display = 'none';
          return;
        }
        drawShadowCanvas(el, st, pair[1], catId);
      });
    });
  }
  var shadowTimers = {};
  function scheduleShadow(catId) {
    if (catId === 'bioTitle') {
      document.querySelectorAll('.studio-note h2, .dev-strip h2').forEach(function (el) { el.__nkGlassSil = null; });
    }
    clearTimeout(shadowTimers[catId]);
    shadowTimers[catId] = setTimeout(function () { renderShadowCat(catId); }, 120);
  }
  function scheduleAllShadows() {
    Object.keys(TYPE_CATS).forEach(scheduleShadow);
  }
  var origView = false;
  function hideAllShadows() {
    origView = true;
    document.querySelectorAll('canvas.nke-shadow').forEach(function (cv) { cv.style.display = 'none'; });
  }

  /* Auto-varredura do granulado (Título): o valor anima 0→100→0 em 8s
     por dentro (o slider não se move — não trava o editor). */
  var animGranule = null, animRaf = null, animLastDraw = 0;
  function effGranule(st) {
    if (st && st.shAuto && animGranule !== null) return animGranule;
    return (st && +st.shG ? +st.shG : 0) / 100;
  }
  function granuleFrame(now) {
    if (!animRaf) return;
    if (now - animLastDraw >= 100) {
      animLastDraw = now;
      var ph = (now % 8000) / 8000;
      animGranule = ph < 0.5 ? ph * 2 : 2 - ph * 2;
      scheduleShadow('bioTitle');
    }
    animRaf = requestAnimationFrame(granuleFrame);
  }
  function setGranuleAuto(on) {
    if (on) {
      if (!animRaf) animRaf = requestAnimationFrame(granuleFrame);
    } else if (animRaf) {
      cancelAnimationFrame(animRaf);
      animRaf = null;
      animGranule = null;
      scheduleShadow('bioTitle');
    }
  }

  /* Glass dos títulos das frases (Áudio e visual… / Ferramentas…): camada
     atrás do texto com o hero desfocado recortado pela silhueta — com fill
     em alpha 0, o miolo do glifo mostra o fundo borrado (efeito vidro),
     sem pintar o corpo. */
  function drawGlass() {
    var heroCv = document.querySelector('#biografia > .bio-spray canvas');
    if (!heroCv || !heroCv.width) return;
    var els = document.querySelectorAll('.studio-note h2, .dev-strip h2');
    var hr = heroCv.getBoundingClientRect();
    els.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      // vidro só onde o spray do hero alcança o elemento
      if (r.bottom < hr.top || r.top > hr.bottom) return;
      var glassCv = el.__nkGlassCv;
      if (!glassCv) {
        glassCv = document.createElement('canvas');
        glassCv.className = 'nke-glass';
        glassCv.setAttribute('aria-hidden', 'true');
        glassCv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:-1;';
        if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
        el.appendChild(glassCv);
        el.__nkGlassCv = glassCv;
      }
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      if (glassCv.width !== Math.round(w * dpr) || glassCv.height !== Math.round(h * dpr)) {
        glassCv.width = Math.round(w * dpr); glassCv.height = Math.round(h * dpr);
        el.__nkGlassSil = null;
      }
      if (!el.__nkGlassSil) el.__nkGlassSil = textSilhouette(el, dpr);
      var g = glassCv.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, glassCv.width, glassCv.height);
      var sx = (r.left - hr.left) * dpr, sy = (r.top - hr.top) * dpr;
      sx = Math.max(0, Math.min(sx, heroCv.width - glassCv.width));
      sy = Math.max(0, Math.min(sy, heroCv.height - glassCv.height));
      var fbVal = typeMerged('bioTitle').fillBlur;
      g.filter = 'blur(' + (typeof fbVal === 'number' && isFinite(fbVal) ? fbVal : 6) + 'px) saturate(1.3)';
      try { g.drawImage(heroCv, sx, sy, glassCv.width, glassCv.height, 0, 0, glassCv.width, glassCv.height); } catch (e) { return; }
      g.filter = 'none';
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(el.__nkGlassSil, 0, 0);
      g.globalCompositeOperation = 'source-over';
    });
  }
  var typeStyleEl = null;
  function renderTypeStyles() {
    var css = '';
    Object.keys(typeState).forEach(function (catId) {
      var cfg = TYPE_CATS[catId];
      if (!cfg) return;
      var st = typeMerged(catId);
      var rules = ['color:rgba(' + hexRgbStr(st.fill) + ',' + (st.fillA / 100) + ')'];
      if (st.outW > 0 || st.outTouched) {
        rules.push('-webkit-text-stroke:' + st.outW + 'px rgba(' + hexRgbStr(st.out) + ',' + (st.outA / 100) + ')');
      }
      css += cfg.text + '{' + rules.join(';') + '}\n';
      if (cfg.box) {
        var brules = [];
        if (st.outTouched) brules.push('border:' + st.outW + 'px solid rgba(' + hexRgbStr(st.out) + ',' + (st.outA / 100) + ')');
        if (brules.length) css += cfg.box + '{' + brules.join(';') + '}\n';
      }
    });
    if (!typeStyleEl) {
      typeStyleEl = document.createElement('style');
      typeStyleEl.id = 'nke-type-style';
      document.head.appendChild(typeStyleEl);
    }
    typeStyleEl.textContent = css;
  }

  /* ---------- Formas pelo site (esferas, quadrados, triângulos) ----------
     Decorativas atrás do conteúdo, reusando os parâmetros da esfera
     (polígonos/smoothness/metallic/emissive/decimate das cores), exceto
     tamanho e posição, que são de cada forma. Com o editor aberto,
     arrastar move; clicar seleciona (rotação/tamanho no painel). */
  var SHAPES_KEY = 'nkportfolio-shapes';
  var shapesState = null, shapesLayer = null, selShape = null;
  var shapeClock = 0, shapeLastT = 0;

  function genRandomShapes() {
    var types = ['square', 'triangle', 'square', 'triangle', 'sphere', 'square', 'triangle'];
    // Cantos/bordas da tela (viewport): forma visível ao abrir a página
    var slots = [[5, 8], [88, 8], [5, 86], [88, 86], [3, 45], [93, 45], [48, 4], [12, 20], [80, 30], [50, 80]];
    var s1, j1, t1, s2, j2, t2;
    for (s1 = types.length - 1; s1 > 0; s1--) { j1 = Math.floor(Math.random() * (s1 + 1)); t1 = types[s1]; types[s1] = types[j1]; types[j1] = t1; }
    for (s2 = slots.length - 1; s2 > 0; s2--) { j2 = Math.floor(Math.random() * (s2 + 1)); t2 = slots[s2]; slots[s2] = slots[j2]; slots[j2] = t2; }
    var items = [];
    for (var i = 0; i < 10; i++) {
      items.push({
        type: types[i % types.length],
        x: Math.min(94, Math.max(2, slots[i][0] + (Math.random() - 0.5) * 6)),
        y: Math.min(95, Math.max(3, slots[i][1] + (Math.random() - 0.5) * 6)),
        size: Math.round(90 + Math.random() * 90),
        rot: Math.round(Math.random() * 360)
      });
    }
    return items;
  }
  function loadShapes() {
    var saved = loadJSON(SHAPES_KEY, null);
    if (!saved && siteCfg.shapes) saved = siteCfg.shapes;
    if (saved && Array.isArray(saved.items)) return { on: saved.on !== false, items: saved.items };
    var fresh = { on: true, items: genRandomShapes() };
    saveJSON(SHAPES_KEY, fresh);
    return fresh;
  }
  function saveShapes() { saveJSON(SHAPES_KEY, shapesState); }

  function shapesAmt() {
    if (!colors.decOn || !(+colors.decInt > 0)) return 0;
    var speed = +colors.decSpeed || 12, relax = +colors.decRelax || 0;
    var intv = (+colors.decInt || 0) / 100;
    var period = speed + (relax > 0 ? relax : 0);
    var t = shapeClock % period;
    if (relax > 0 && t >= speed) return 0;
    var ph = t / speed;
    var tri = ph < 0.5 ? ph * 2 : 2 - ph * 2;
    if (relax > 0) return tri * intv;
    var fl = Math.min(0.15, intv * 0.6);
    return fl + tri * (intv - fl);
  }
  function shapeShade(nx, ny, nz) {
    var dot = Math.max(0, nx * -0.5 + ny * -0.6 + nz * 0.62);
    var diff = 0.62 + 0.45 * dot;
    var m = (+colors.sphereMetal || 0) / 100;
    if (m > 0) diff = Math.min(1.15, diff * (1 - 0.38 * m) + Math.pow(dot, 18) * 0.9 * m);
    return diff;
  }
  function pointInTri(x, y, a, b, c) {
    function sgn(px, py, x1, y1, x2, y2) { return (px - x2) * (y1 - y2) - (x1 - x2) * (py - y2); }
    var d1 = sgn(x, y, a[0], a[1], b[0], b[1]);
    var d2 = sgn(x, y, b[0], b[1], c[0], c[1]);
    var d3 = sgn(x, y, c[0], c[1], a[0], a[1]);
    var neg = (d1 < 0) || (d2 < 0) || (d3 < 0);
    var pos = (d1 > 0) || (d2 > 0) || (d3 > 0);
    return !(neg && pos);
  }

  function drawShape(shape, cv) {
    var s = shape.size;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = Math.max(2, Math.round(s * dpr));
    cv.width = W; cv.height = W;
    var ctx2 = cv.getContext('2d');
    var img = ctx2.createImageData(W, W);
    var d = img.data;
    var R = s / 2;
    var amt = shapesAmt();
    var poly = +colors.spherePoly || 96;
    var seg = Math.max(3, Math.round(poly - (poly - 4) * amt));
    var cell = Math.max(2, s / Math.max(3, seg));
    var sm = (+colors.sphereSmooth || 0) / 100;
    var em = (+colors.sphereEmissive || 0) / 100;
    var emRgb = null;
    if (em > 0 && /^#[0-9a-f]{6}$/i.test(colors.sphereEmissiveColor || '')) {
      var en = parseInt(colors.sphereEmissiveColor.slice(1), 16);
      emRgb = [(en >> 16) & 255, (en >> 8) & 255, en & 255];
    }
    function nrmAt(nx2, ny2) {
      var nx = nx2 / R, ny = ny2 / R;
      var l2 = nx * nx + ny * ny;
      if (l2 > 1) { var il = 1 / Math.sqrt(l2); return [nx * il, ny * il, 0]; }
      return [nx, ny, Math.sqrt(1 - l2)];
    }
    var vTop = [0, -R], vBL = [-R * 0.866, R * 0.5], vBR = [R * 0.866, R * 0.5];
    for (var py = 0; py < W; py++) {
      for (var px = 0; px < W; px++) {
        var x = px / dpr - R, y = py / dpr - R;
        var inside = false;
        if (shape.type === 'sphere') {
          if (seg >= 96) {
            inside = (x * x + y * y) <= R * R;
          } else {
            var th = Math.atan2(y, x);
            var segA = (Math.PI * 2) / seg;
            var aa = ((th % segA) + segA) % segA - segA / 2;
            var rMax = R * Math.cos(segA / 2) / Math.cos(aa);
            inside = (x * x + y * y) <= rMax * rMax;
          }
        } else if (shape.type === 'square') {
          var hs = R * 0.78;
          inside = Math.abs(x) <= hs && Math.abs(y) <= hs;
        } else {
          inside = pointInTri(x, y, vTop, vBL, vBR);
        }
        if (!inside) continue;
        var cellCx = (Math.floor((x + R) / cell) + 0.5) * cell - R;
        var cellCy = (Math.floor((y + R) / cell) + 0.5) * cell - R;
        var nc = nrmAt(cellCx, cellCy);
        var brC = shapeShade(nc[0], nc[1], nc[2]);
        var br = brC;
        if (sm > 0) {
          var np = nrmAt(x, y);
          br = brC * (1 - sm) + shapeShade(np[0], np[1], np[2]) * sm;
        }
        var oi = (py * W + px) * 4;
        d[oi] = Math.min(255, 255 * br + (emRgb ? emRgb[0] * em : 0));
        d[oi + 1] = Math.min(255, 255 * br + (emRgb ? emRgb[1] * em : 0));
        d[oi + 2] = Math.min(255, 255 * br + (emRgb ? emRgb[2] * em : 0));
        d[oi + 3] = 255;
      }
    }
    ctx2.putImageData(img, 0, 0);
  }

  function syncShapesLayerH() {
    // Camada fixed (viewport): altura vem do inset:0 — nunca setar px
    // (altura inline em fluxo inflava o documento e enterrava as formas).
    if (shapesLayer) shapesLayer.style.height = '';
  }
  function applyShapesVisibility() {
    if (shapesLayer) shapesLayer.style.display = shapesState.on ? '' : 'none';
  }
  function refreshShapePanel() {
    var box = panel ? panel.querySelector('[data-shape-selbox]') : null;
    if (!box) return;
    if (!selShape) { box.style.display = 'none'; return; }
    box.style.display = '';
    var names = { sphere: 'Esfera', square: 'Quadrado', triangle: 'Triângulo' };
    var nm = box.querySelector('[data-shape-selname]');
    if (nm) nm.textContent = 'Selecionada: ' + (names[selShape.type] || selShape.type);
    var rot = box.querySelector('[data-shape-rot]');
    var size = box.querySelector('[data-shape-size]');
    if (rot) rot.value = selShape.rot;
    if (size) size.value = selShape.size;
    var rv = box.querySelector('[data-shape-rot-val]');
    if (rv) rv.textContent = selShape.rot + '°';
    var sv = box.querySelector('[data-shape-size-val]');
    if (sv) sv.textContent = selShape.size + 'px';
  }
  function selectShape(shape) {
    selShape = shape;
    if (shapesState) shapesState.items.forEach(function (sh) {
      if (sh.el) sh.el.classList.toggle('is-sel', sh === shape);
    });
    refreshShapePanel();
  }
  function startShapeDrag(ev, shape) {
    selectShape(shape);
    if (!open) return;
    ev.preventDefault();
    var el = shape.el;
    try { el.setPointerCapture(ev.pointerId); } catch (e) {}
    var startX = ev.pageX, startY = ev.pageY;
    var origX = shape.x, origY = shape.y;
    var cw = shapesLayer.clientWidth, ch = shapesLayer.clientHeight;
    function move(e2) {
      shape.x = Math.min(100, Math.max(0, origX + (e2.pageX - startX) / cw * 100));
      shape.y = Math.min(100, Math.max(0, origY + (e2.pageY - startY) / ch * 100));
      el.style.left = shape.x + '%';
      el.style.top = shape.y + '%';
    }
    function up() {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      saveShapes();
    }
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
  }
  function addShapeEl(shape) {
    var el = document.createElement('div');
    el.className = 'nke-shape';
    var cv = document.createElement('canvas');
    cv.style.cssText = 'width:100%;height:100%;display:block';
    el.appendChild(cv);
    el.style.left = shape.x + '%';
    el.style.top = shape.y + '%';
    el.style.width = shape.size + 'px';
    el.style.height = shape.size + 'px';
    el.style.transform = 'rotate(' + shape.rot + 'deg)';
    Object.defineProperty(shape, 'el', { value: el, enumerable: false, writable: true, configurable: true });
    shapesLayer.appendChild(el);
    drawShape(shape, cv);
    el.addEventListener('pointerdown', function (ev) { startShapeDrag(ev, shape); });
  }
  function buildShapes() {
    if (shapesLayer) return;
    style(); // CSS antes de montar (camada nasce fixed, nunca estática)
    shapesState = loadShapes();
    window.NKShapesState = shapesState; // exposto pro threed.js
    shapesLayer = document.createElement('div');
    shapesLayer.className = 'nke-shapes-layer';
    document.body.appendChild(shapesLayer);
    syncShapesLayerH();
    shapesState.items.forEach(addShapeEl);
    applyShapesVisibility();
    window.addEventListener('resize', syncShapesLayerH);
    /* Formas rolam junto com a página (oposto do fixed): a camada traduz
       no eixo Y pelo scroll atual; getBoundingClientRect já reflete a
       transform, então o threed.js acompanha pelas malhas. */
    function syncScrollLayer() {
      if (shapesLayer) shapesLayer.style.transform = 'translateY(' + (-window.scrollY || 0) + 'px)';
    }
    window.addEventListener('scroll', syncScrollLayer, { passive: true });
    syncScrollLayer();
    setInterval(function () {
      var now = performance.now();
      var dt = shapeLastT ? Math.min(100, now - shapeLastT) / 1000 : 0;
      shapeLastT = now;
      shapeClock += dt;
      if (!shapesState.on) return;
      shapesState.items.forEach(function (sh) { if (sh.el) drawShape(sh, sh.el.querySelector('canvas')); });
    }, 100);
  }

  /* Arrasto da esfera do hero (editor aberto): move sphereX/sphereY ao vivo */
  var heroDrag = null;
  function syncSphereSliders() {
    if (!panel) return;
    var sx = panel.querySelector('input[data-spherex]');
    if (sx) sx.value = colors.sphereX;
    var sv = panel.querySelector('[data-spherex-val]');
    if (sv) sv.textContent = Math.round(colors.sphereX) + '%';
    var sy = panel.querySelector('input[data-sphere="sphereY"]');
    if (sy) sy.value = colors.sphereY;
    var syv = panel.querySelector('[data-sphere-val="sphereY"]');
    if (syv) syv.textContent = Math.round(colors.sphereY) + '%';
  }
  function attachHeroDrag() {
    var cv = document.querySelector('#biografia > .bio-spray canvas');
    if (!cv || cv.__nkDrag) return;
    cv.__nkDrag = true;
    function onMove(ev) {
      if (!heroDrag) return;
      var now = performance.now();
      if (now - heroDrag.last < 80) return;
      heroDrag.last = now;
      colors.sphereX = Math.min(85, Math.max(15, heroDrag.ox + (ev.pageX - heroDrag.startX) / heroDrag.boxW * 100));
      colors.sphereY = Math.min(78, Math.max(12, heroDrag.oy + (ev.pageY - heroDrag.startY) / heroDrag.boxH * 100));
      saveJSON(COLORS_KEY, colors);
      applySprayColors();
      syncSphereSliders();
    }
    function onUp() {
      if (!heroDrag) return;
      var tgt = heroDrag.tgt;
      tgt.removeEventListener('pointermove', onMove);
      tgt.removeEventListener('pointerup', onUp);
      tgt.removeEventListener('pointercancel', onUp);
      heroDrag = null;
      saveJSON(COLORS_KEY, colors);
      syncSphereSliders();
    }
    function onDown(ev) {
      if (!open) return;
      var box = cv.parentElement;
      var r = cv.getBoundingClientRect();
      var lx = ev.clientX - r.left, ly = ev.clientY - r.top;
      var cx = box.clientWidth * (colors.sphereX / 100);
      var cy = box.clientHeight * (colors.sphereY / 100);
      var ddx = lx - cx, ddy = ly - cy;
      if (ddx * ddx + ddy * ddy > 240 * 240) return;
      ev.preventDefault();
      heroDrag = { tgt: ev.currentTarget, startX: ev.pageX, startY: ev.pageY, ox: colors.sphereX, oy: colors.sphereY, boxW: box.clientWidth, boxH: box.clientHeight, last: 0 };
      try { ev.currentTarget.setPointerCapture(ev.pointerId); } catch (e) {}
      ev.currentTarget.addEventListener('pointermove', onMove);
      ev.currentTarget.addEventListener('pointerup', onUp);
      ev.currentTarget.addEventListener('pointercancel', onUp);
    }
    cv.addEventListener('pointerdown', onDown);
  }

  captureOriginals();
  applyOverrides(); // persiste entre visitas neste navegador
  applySprayColors();
  applyDisplay();
  renderTypeStyles();
  scheduleAllShadows();
  if (typeMerged('bioTitle').shAuto) setGranuleAuto(true);
  setInterval(drawGlass, 100);

  /* ---------- UI do painel ---------- */
  var panel = null, open = false, armed = false, armedTimer = null;

  var CSS = `
.nke{position:fixed;top:16px;right:16px;bottom:16px;width:352px;max-width:calc(100vw - 24px);z-index:9990;display:none;
  overflow:hidden;flex-direction:column;border-radius:22px;border:1px solid rgba(255,255,255,.10);
  background:linear-gradient(150deg,rgba(255,255,255,.05),transparent 38%),rgba(14,19,28,.92);
  backdrop-filter:blur(22px) saturate(165%);-webkit-backdrop-filter:blur(22px) saturate(165%);
  box-shadow:0 18px 50px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.10);
  color:#e8eef6;font-family:"Segoe UI",system-ui,-apple-system,Roboto,sans-serif;font-size:13px}
.nke.is-open{display:flex}
.nke *{box-sizing:border-box}
.nke-top{display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid #1c2635;flex:0 0 auto}
.nke-brand{font-size:13px;color:#8a9bb0;font-weight:300;letter-spacing:2.5px;white-space:nowrap}
.nke-brand b{color:#f87171;font-weight:800}
.nke-search{flex:1;min-width:0;height:34px;border-radius:17px;border:1px solid #1c2635;background:#0b1018;
  color:#e8eef6;padding:0 12px;font-size:12.5px;outline:none}
.nke-search:focus{border-color:#ef4444;box-shadow:0 0 0 4px rgba(239,68,68,.14)}
.nke-close{width:34px;height:34px;flex:0 0 auto;border-radius:14px;border:1px solid #1c2635;background:transparent;
  color:#8a9bb0;cursor:pointer;font-size:14px;line-height:1}
.nke-close:hover{color:#e8eef6;background:#121a26}
.nke-body{flex:1;min-height:0;overflow-y:auto;padding:8px 16px 16px;scrollbar-width:auto;scrollbar-color:#24344a transparent}
.nke-body::-webkit-scrollbar{width:10px}
.nke-body::-webkit-scrollbar-track{background:transparent}
.nke-body::-webkit-scrollbar-thumb{background:#24344a;border-radius:5px;border:2px solid rgba(14,19,28,.9)}
.nke-body::-webkit-scrollbar-thumb:hover{background:#ef4444}
.nke-group{margin-top:14px}
.nke-group h3{margin:0 0 8px;padding-bottom:6px;border-bottom:1px solid #151d29;
  font-size:10.5px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:#64748b}
.nke-field{display:block;margin:0 0 10px}
.nke-field:hover .nke-label{color:#e8eef6}
.nke-label{display:flex;align-items:center;gap:6px;margin-bottom:4px;font-size:10.5px;font-weight:600;
  letter-spacing:.6px;text-transform:uppercase;color:#8a9bb0;cursor:pointer}
.nke-dot{width:6px;height:6px;border-radius:50%;background:#22c55e;opacity:0;transition:opacity .4s;flex:0 0 auto}
.nke-dot.on{opacity:1}
.nke textarea,.nke input[type=text]{width:100%;border:1px solid #1c2635;background:#0b1018;color:#e8eef6;
  border-radius:10px;padding:8px 10px;font:inherit;font-size:12.5px;line-height:1.5;resize:vertical;outline:none}
.nke textarea:focus,.nke input[type=text]:focus{border-color:#ef4444;box-shadow:0 0 0 4px rgba(239,68,68,.14)}
.nke-spray-note{margin:4px 0 10px;font-size:11px;line-height:1.5;color:#64748b}
.nke-spray-note b{color:#fbbf24;font-weight:600}
.nke input[type=color]{width:100%;height:38px;border:1px solid #1c2635;background:#0b1018;border-radius:10px;padding:4px;cursor:pointer}
.nke input[type=color]::-webkit-color-swatch-wrapper{padding:0}
.nke input[type=color]::-webkit-color-swatch{border:none;border-radius:6px}
.nke-range-row{display:flex;align-items:center;gap:10px}
.nke input[type=range]{flex:1;min-width:0;accent-color:#ef4444;height:28px;cursor:pointer}
.nke-val{font-family:Consolas,"Cascadia Mono",monospace;font-size:11px;color:#fbbf24;min-width:54px;text-align:right}
.nke-field--ls{margin:-4px 0 14px 14px;border-left:2px solid #1c2635;padding-left:10px}
.nke-seg{display:flex;gap:4px;margin-top:6px}
.nke-seg button{flex:1;height:26px;border-radius:8px;border:1px solid #1c2635;background:#0b1018;color:#8a9bb0;font-size:10.5px;font-weight:600;cursor:pointer}
.nke-seg button:hover{color:#e8eef6}
.nke-seg button.is-on{background:#ef4444;border-color:#ef4444;color:#fff}
.nke-group-toggle{display:flex;align-items:center;gap:8px;width:100%;background:none;border:none;border-bottom:1px solid #151d29;padding:0 0 6px;margin:14px 0 8px;color:#64748b;font:inherit;font-size:10.5px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;cursor:pointer;text-align:left}
.nke-chev{transition:transform .2s;font-size:9px;color:#f87171;flex:0 0 auto}
.nke-group.is-collapsed .nke-chev,.nke-cat.is-collapsed .nke-chev{transform:rotate(-90deg)}
.nke-group.is-collapsed .nke-group-body,.nke-cat.is-collapsed .nke-cat-body{display:none}
.nke-cat{margin:0 0 12px;border:1px solid #151d29;border-radius:12px;padding:10px 12px;background:rgba(11,16,24,.5)}
.nke-cat-toggle{display:flex;align-items:center;gap:8px;width:100%;background:none;border:none;border-bottom:1px solid #151d29;padding:0 0 8px;margin:0 0 8px;color:#b6c3d3;font:inherit;font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;cursor:pointer;text-align:left}
.nke-type{margin:0 0 12px;padding:8px 10px;border:1px dashed #1c2635;border-radius:10px}
.nke-type-row{display:flex;align-items:center;gap:6px;margin:5px 0}
.nke-tlabel{min-width:48px;font-size:10px;font-weight:600;letter-spacing:.6px;text-transform:uppercase;color:#8a9bb0;white-space:nowrap}
.nke-type input[type=color]{width:36px;height:26px;flex:0 0 auto;padding:2px}
.nke-type input[type=range]{flex:1;min-width:0;height:30px}
.nke-type .nke-val{min-width:42px}
.nke-shapes-layer{position:fixed;inset:0;z-index:-1;pointer-events:none;will-change:transform}
.nke-shape{position:absolute;pointer-events:none}
.nke-shapes-layer--edit{z-index:9980}
.nke-shapes-layer--edit .nke-shape{pointer-events:auto;cursor:grab}
.nke-shape.is-sel{outline:2px dashed #ef4444;outline-offset:3px}
.nke-type-sub{margin-left:10px;border-left:2px solid #1c2635;padding-left:8px}
.nke-type-sub .nke-tlabel{min-width:60px}
.nke-foot{flex:0 0 auto;display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:12px 16px;border-top:1px solid #1c2635}
.nke-orig{display:flex;align-items:center;gap:6px;font-size:11.5px;color:#b6c3d3;cursor:pointer;user-select:none}
.nke-orig input{accent-color:#ef4444}
.nke-btn{height:32px;padding:0 12px;border-radius:16px;border:1px solid #1c2635;background:#121a26;color:#e8eef6;
  font-size:11.5px;font-weight:600;cursor:pointer}
.nke-btn:hover{border-color:#2a3a50;background:#16202e}
.nke-btn--primary{background:linear-gradient(180deg,rgba(255,255,255,.18),transparent),#ef4444;border-color:#ef4444;
  color:#1a0505;text-shadow:none}
.nke-btn--primary:hover{background:linear-gradient(180deg,rgba(255,255,255,.22),transparent),#dc2626}
.nke-btn--armed{background:#7f1d1d;border-color:#b91c1c;color:#fecaca}
.nke-hint{flex-basis:100%;font-size:10px;color:#64748b}
.nke-toast{position:fixed;right:20px;bottom:20px;z-index:9999;display:flex;align-items:center;gap:10px;
  padding:12px 18px;border-radius:18px;border:1px solid rgba(255,255,255,.10);
  background:rgba(20,29,43,.94);backdrop-filter:blur(18px);color:#e8eef6;font-size:12.5px;
  box-shadow:0 18px 50px rgba(0,0,0,.55);opacity:0;transform:translateY(12px);pointer-events:none;
  transition:opacity .25s cubic-bezier(.34,1.56,.64,1),transform .25s cubic-bezier(.34,1.56,.64,1);
  font-family:"Segoe UI",system-ui,sans-serif}
.nke-toast.show{opacity:1;transform:translateY(0)}
.nke-hl{outline:2px dashed #ef4444 !important;outline-offset:4px}
@media (prefers-reduced-motion:reduce){.nke-toast{transition:none}}
`;
  buildShapes();
  attachHeroDrag();

  function style() {
    if (document.getElementById('nke-style')) return;
    var s = document.createElement('style');
    s.id = 'nke-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function toast(msg) {
    var t = document.querySelector('.nke-toast');
    if (!t) { t = document.createElement('div'); t.className = 'nke-toast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t.__h);
    t.__h = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  function fit(ta) {
    ta.style.height = 'auto';
    ta.style.height = Math.min(320, ta.scrollHeight + 2) + 'px';
  }

  function normalizeWords(raw) {
    var up = (raw || '').toUpperCase();
    var clean = up.replace(new RegExp('[^' + GLYPHS + ', ]', 'g'), '');
    return clean.split(',').map(function (w) { return w.trim(); }).filter(Boolean);
  }

  function buildPanel() {
    if (panel) return;
    style();

    panel = document.createElement('div');
    panel.className = 'nke';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Editor do portfólio');

    var groups = [];
    FIELDS.forEach(function (f) { if (groups.indexOf(f.group) < 0) groups.push(f.group); });
    groups.push('Pixações');
    groups.push('Cores');
    groups.push('Formas');
    groups.push('Grid');
    // A Logo nao e mais grupo proprio: ela e o titulo da Biografia
    // (no lugar das antigas linhas do nome) e mora em Biografia > Titulo.

    var html = '<div class="nke-top">' +
      '<span class="nke-brand">NK <b>EDITOR</b></span>' +
      '<input class="nke-search" type="text" placeholder="Pesquisar…" aria-label="Pesquisar campos">' +
      '<button class="nke-close" type="button" aria-label="Fechar editor">✕</button></div>';
    html += '<div class="nke-body">';

    /* ---- helpers de renderização ---- */
    function fieldHtml(f) {
      var val = store[f.id] != null ? store[f.id] : (originals[f.id] || '');
      var esc = val.replace(/&/g, '&amp;').replace(/</g, '&lt;');
      var h = '<label class="nke-field" data-id="' + f.id + '">' +
        '<span class="nke-label">' + f.label + '<i class="nke-dot"></i></span>' +
        '<textarea data-field="' + f.id + '">' + esc + '</textarea></label>';
      if (f.opt.lsKey) {
        var lsKey = f.opt.lsKey, alKey = f.opt.alKey;
        var lv = typeof display[lsKey] === 'number' ? display[lsKey] : -0.01;
        var av = display[alKey] || 'left';
        var segBtn = function (a, t) {
          return '<button type="button" data-align="' + alKey + '" data-val="' + a + '"' + (av === a ? ' class="is-on"' : '') + '>' + t + '</button>';
        };
        h += '<div class="nke-field nke-field--ls"><span class="nke-label">Espaçamento & orientação</span>' +
          '<div class="nke-range-row"><input type="range" min="-0.5" max="0.3" step="0.005" data-ls="' + lsKey + '" value="' + lv + '">' +
          '<span class="nke-val" data-ls-val="' + lsKey + '">' + (+lv.toFixed(3)) + 'em</span></div>' +
          '<div class="nke-seg" role="group" aria-label="Orientação">' +
          segBtn('left', 'Esquerda') + segBtn('center', 'Centro') + segBtn('right', 'Direita') +
          '</div></div>';
      }
      return h;
    }
    function fmtTypeVal(param, v) {
      var n = parseFloat((+v).toFixed(2));
      if (param === 'fillA' || param === 'outA' || param === 'shG') return n + '%';
      if (param === 'outW' || param === 'shD' || param === 'shE' || param === 'fillBlur') return n + 'px';
      return '' + n;
    }
    function typeHtml(catId) {
      var st = typeMerged(catId);
      var col = function (p) { return '<input type="color" data-type="' + catId + '" data-param="' + p + '" value="' + st[p] + '">'; };
      var rng = function (p, min, max, step) {
        return '<input type="range" min="' + min + '" max="' + max + '" step="' + step + '" data-type="' + catId + '" data-param="' + p + '" value="' + st[p] + '">' +
          '<span class="nke-val" data-type-val="' + catId + ':' + p + '">' + fmtTypeVal(p, st[p]) + '</span>';
      };
      var h = '<div class="nke-type">' +
        '<div class="nke-type-row"><span class="nke-tlabel">Texto</span>' + col('fill') + rng('fillA', 0, 100, 1) + '</div>' +
        '<div class="nke-type-row"><span class="nke-tlabel">Borda</span>' + col('out') + rng('outA', 0, 100, 1) + '</div>' +
        '<div class="nke-type-row nke-type-sub"><span class="nke-tlabel">Espessura</span>' + rng('outW', 0, 8, 0.5) + '</div>' +
        '<div class="nke-type-row"><span class="nke-tlabel">Sombra</span>' + col('sh') + rng('shE', 0, 24, 1) + '</div>' +
        '<div class="nke-type-row nke-type-sub"><span class="nke-tlabel">Distância</span>' + rng('shD', 0, 30, 1) + '</div>' +
        '<div class="nke-type-row nke-type-sub"><span class="nke-tlabel">Ruído spray</span>' + rng('shN', 0, 100, 1) + '</div>';
      if (catId === 'bioTitle') {
        h += '<div class="nke-type-row nke-type-sub"><span class="nke-tlabel">Granulado</span>' + rng('shG', 0, 100, 1) + '</div>' +
          '<div class="nke-type-row"><label class="nke-orig"><input type="checkbox" data-shauto' + (st.shAuto ? ' checked' : '') + '> Auto-varredura do granulado</label></div>' +
          '<div class="nke-type-row nke-type-sub"><span class="nke-tlabel">Blur do fill (vidro)</span>' + rng('fillBlur', 0, 20, 0.5) + '</div>';
      }
      h += '<p class="nke-spray-note" style="margin:6px 0 0">Fill: cor do texto · Borda: outline (e border dos squares) · Sombra: expansão do halo + distância do original + ruído spray (Paint). Granulado troca o bloco duro por pontinhos ricos.</p>' +
        '</div>';
      return h;
    }
    function catBlock(catId, title, fieldIds, extraHtml) {
      var collapsed = (uiState && uiState.cats) ? uiState.cats.indexOf(catId) >= 0 : !(catId === 'bioTitle' || catId === 'tlTitle');
      var h = '<div class="nke-cat' + (collapsed ? ' is-collapsed' : '') + '" data-cat="' + catId + '">' +
        '<button class="nke-cat-toggle" type="button" data-cat-toggle="' + catId + '"><span class="nke-chev">▼</span><span>' + title + '</span></button>' +
        '<div class="nke-cat-body">' + (extraHtml || '') + typeHtml(catId);
      fieldIds.forEach(function (fid) {
        var f = null;
        FIELDS.forEach(function (x) { if (x.id === fid) f = x; });
        if (f) h += fieldHtml(f);
      });
      return h + '</div></div>';
    }
    /* Logo-titulo: controles dentro de Biografia > Titulo (bioTitle),
       no lugar das antigas linhas do nome. Orientacao = alinhamento
       (Esquerda/Centro/Direita) no slot do titulo — nao gira a logo;
       Tamanho = largura em px (40–1600, altura segue o PNG). */
    function logoTitleHtml() {
      var lc = window.NKLogo ? window.NKLogo.cfg : {};
      var lsize = Math.min(1600, Math.max(40, parseFloat(lc.size) || 900));
      var lalign = (lc.align === 'center' || lc.align === 'right') ? lc.align : 'left';
      var segBtn = function (a, t) {
        return '<button type="button" data-logo-align="' + a + '"' + (lalign === a ? ' class="is-on"' : '') + '>' + t + '</button>';
      };
      var h = '<div class="nke-field"><span class="nke-label">Logo com transparência — título</span>' +
        '<label class="nke-orig"><input type="checkbox" data-logo-on' + (lc.on === false ? '' : ' checked') + '> Ligado</label></div>';
      h += '<div class="nke-field"><span class="nke-label">PNG</span>' +
        '<div class="nke-range-row"><label class="nke-btn" style="cursor:pointer;text-align:center">Carregar PNG<input type="file" accept="image/png,image/*" data-logo-file style="display:none"></label>' +
        '<button class="nke-btn" type="button" data-logo-clear>Limpar</button></div></div>';
      h += '<div class="nke-field"><span class="nke-label">Tamanho (largura)</span>' +
        '<div class="nke-range-row"><input type="range" min="40" max="1600" step="1" data-logo="size" value="' + lsize + '">' +
        '<span class="nke-val" data-logo-val="size">' + lsize + 'px</span></div></div>';
      h += '<div class="nke-field"><span class="nke-label">Orientação</span>' +
        '<div class="nke-seg" role="group" aria-label="Orientação da logo no título">' +
        segBtn('left', 'Esquerda') + segBtn('center', 'Centro') + segBtn('right', 'Direita') +
        '</div></div>';
      h += '<div class="nke-field"><span class="nke-label">Scanline</span>' +
        '<label class="nke-orig"><input type="checkbox" data-logo-scan-on' + ((lc.scan && lc.scan.on === false) ? '' : ' checked') + '> Ligado</label></div>';
      [['size', 'Espessura', 'px', 2, 16, 1], ['op', 'Opacidade', '%', 0, 100, 1], ['speed', 'Velocidade', '', 0, 5, 0.5]].forEach(function (rw) {
        h += '<div class="nke-field nke-type-sub"><span class="nke-label">' + rw[1] + '</span>' +
          '<div class="nke-range-row"><input type="range" min="' + rw[3] + '" max="' + rw[4] + '" step="' + rw[5] + '" data-logo-scan="' + rw[0] + '" value="' + ((lc.scan && lc.scan[rw[0]] != null) ? lc.scan[rw[0]] : '') + '">' +
          '<span class="nke-val" data-logo-scan-val="' + rw[0] + '">' + ((lc.scan && lc.scan[rw[0]] != null) ? lc.scan[rw[0]] : '') + rw[2] + '</span></div></div>';
      });
      h += '<div class="nke-field"><span class="nke-label">Tinta</span>' +
        '<div class="nke-range-row"><input type="color" data-logo-tint-color value="' + ((lc.tint && lc.tint.color) || '#ff6b6b') + '"></div>' +
        '<div class="nke-range-row nke-type-sub"><input type="range" min="0" max="100" step="1" data-logo-tint-strength value="' + ((lc.tint && lc.tint.strength != null) ? lc.tint.strength : 0) + '">' +
        '<span class="nke-val" data-logo-tint-val>' + ((lc.tint && lc.tint.strength != null) ? lc.tint.strength : 0) + '%</span></div></div>';
      h += '<p class="nke-spray-note">A logo é o título da Biografia, no slot das antigas linhas do nome. Orientação alinha no slot (não gira); tamanho é a largura em px e a altura segue a proporção do PNG. Scanline e tinta só pintam onde o PNG tem tinta (transparência respeitada).</p>';
      return h;
    }
    var tlH = [], tlP = [], tlTag = [];
    for (var ti = 1; ti <= 6; ti++) { tlH.push('tl' + ti + '-h'); tlP.push('tl' + ti + '-p'); tlTag.push('tl' + ti + '-tag'); }

    groups.forEach(function (g) {
      var gCollapsed = uiState && uiState.groups && uiState.groups.indexOf(g) >= 0;
      html += '<section class="nke-group' + (gCollapsed ? ' is-collapsed' : '') + '" data-group="' + g + '">' +
        '<button class="nke-group-toggle" type="button" data-group-toggle="' + g + '"><span class="nke-chev">▼</span><span>' + g + '</span></button>' +
        '<div class="nke-group-body">';
      if (g === 'Pixações') {
        var note = 'Palavras que o spray rabica em cada zona (separadas por vírgula). ' +
          'Letras disponíveis: <b>' + GLYPHS.split('').join(' ') + '</b> — outras são ignoradas. ' +
          'Aplicar recarrega a página.';
        html += '<p class="nke-spray-note">' + note + '</p>';
        [['topo', 'Topo — assinatura', spray.topo], ['estudio', 'Estúdio (04)', spray.estudio], ['dev', 'Desenvolvimento (05)', spray.dev]]
          .forEach(function (sp) {
            html += '<label class="nke-field"><span class="nke-label">' + sp[1] + '</span>' +
              '<input type="text" data-spray="' + sp[0] + '" value="' + sp[2].join(', ') + '"></label>';
          });
      } else if (g === 'Cores') {
        html += '<p class="nke-spray-note">Cor dos dois sprays (vale na hora, sem recarregar). Espaçamento e orientação do nome ficam na Biografia, abaixo de cada linha.</p>';
        html += '<label class="nke-field"><span class="nke-label">Spray vermelho — hero e timeline</span>' +
          '<input type="color" data-color="red" value="' + colors.red + '"></label>';
        html += '<label class="nke-field"><span class="nke-label">Spray metálico — pixações</span>' +
          '<input type="color" data-color="metal" value="' + colors.metal + '"></label>';
        html += '<div class="nke-field"><span class="nke-label">Pixações em cinza (metálicas)</span>' +
          '<label class="nke-orig"><input type="checkbox" data-metal-on' + (colors.metalOn === false ? '' : ' checked') + '> Ligadas</label></div>';
        [['redTop', 'Expansão (distância da parede) — topo'], ['redTl', 'Expansão (distância da parede) — timeline']].forEach(function (rw) {
          html += '<div class="nke-field"><span class="nke-label">' + rw[1] + '</span>' +
            '<div class="nke-range-row"><input type="range" min="4" max="240" step="1" data-redmax="' + rw[0] + '" value="' + colors[rw[0]] + '">' +
            '<span class="nke-val" data-redmax-val="' + rw[0] + '">' + colors[rw[0]] + 'px</span></div></div>';
        });
        html += '<div class="nke-field"><span class="nke-label">Posição horizontal da esfera — topo</span>' +
          '<div class="nke-range-row"><input type="range" min="15" max="85" step="1" data-spherex value="' + colors.sphereX + '">' +
          '<span class="nke-val" data-spherex-val>' + colors.sphereX + '%</span></div></div>';
        html += '<div class="nke-field"><span class="nke-label">Posição vertical da esfera — topo</span>' +
          '<div class="nke-range-row"><input type="range" min="12" max="78" step="1" data-sphere="sphereY" value="' + colors.sphereY + '">' +
          '<span class="nke-val" data-sphere-val="sphereY">' + colors.sphereY + '%</span></div></div>';
        html += '<div class="nke-field"><span class="nke-label">Decimate da esfera</span>' +
          '<label class="nke-orig"><input type="checkbox" data-dec-on' + (colors.decOn === false ? '' : ' checked') + '> Ligado</label></div>';
        [['decInt', 'Intensidade do decimate', '%', 0, 100, 1], ['decSpeed', 'Ciclo do decimate', 's', 4, 30, 1], ['decRelax', 'Relax (esfera lisa parada)', 's', 0, 10, 0.5]].forEach(function (rw) {
          html += '<div class="nke-field"><span class="nke-label">' + rw[1] + '</span>' +
            '<div class="nke-range-row"><input type="range" min="' + rw[3] + '" max="' + rw[4] + '" step="' + rw[5] + '" data-dec="' + rw[0] + '" value="' + colors[rw[0]] + '">' +
            '<span class="nke-val" data-dec-val="' + rw[0] + '">' + colors[rw[0]] + rw[2] + '</span></div></div>';
        });
        [['spherePoly', 'Polígonos da esfera', '', 4, 96, 1], ['sphereSmooth', 'Smoothness da esfera', '%', 0, 100, 1], ['sphereMetal', 'Metallic da esfera', '%', 0, 100, 1], ['sphereSize', 'Tamanho da esfera', '%', 40, 200, 1]].forEach(function (rw) {
          html += '<div class="nke-field"><span class="nke-label">' + rw[1] + '</span>' +
            '<div class="nke-range-row"><input type="range" min="' + rw[3] + '" max="' + rw[4] + '" step="' + rw[5] + '" data-sphere="' + rw[0] + '" value="' + colors[rw[0]] + '">' +
            '<span class="nke-val" data-sphere-val="' + rw[0] + '">' + colors[rw[0]] + rw[2] + '</span></div></div>';
        });
        html += '<div class="nke-field"><span class="nke-label">Emissive da esfera</span>' +
          '<div class="nke-range-row"><input type="color" data-emcolor value="' + colors.sphereEmissiveColor + '"></div>' +
          '<div class="nke-range-row nke-type-sub"><input type="range" min="0" max="100" step="1" data-sphere="sphereEmissive" value="' + colors.sphereEmissive + '">' +
          '<span class="nke-val" data-sphere-val="sphereEmissive">' + colors.sphereEmissive + '%</span></div></div>';
      } else if (g === 'Formas') {
        html += '<div class="nke-field"><span class="nke-label">Formas pelo site</span>' +
          '<label class="nke-orig"><input type="checkbox" data-shapes-on' + (shapesState.on === false ? '' : ' checked') + '> Ligadas</label></div>';
        html += '<div class="nke-field"><div class="nke-range-row"><button class="nke-btn" type="button" data-shape-add>Nova forma</button><button class="nke-btn" type="button" data-shape-shuffle>Embaralhar</button></div></div>';
        html += '<p class="nke-spray-note">Com o editor aberto, arraste as formas na página para mover. Clique numa forma para selecionar e rotacionar/tamanhar aqui. Elas reusam os parâmetros da esfera (polígonos, smoothness, metallic, emissive, decimate).</p>';
        html += '<div class="nke-field" data-shape-selbox style="display:none">' +
          '<span class="nke-label" data-shape-selname>Selecionada</span>' +
          '<div class="nke-range-row"><span class="nke-tlabel" style="min-width:52px">Rotação</span><input type="range" min="-180" max="180" step="1" data-shape-rot><span class="nke-val" data-shape-rot-val>0°</span></div>' +
          '<div class="nke-range-row"><span class="nke-tlabel" style="min-width:52px">Tamanho</span><input type="range" min="40" max="240" step="1" data-shape-size><span class="nke-val" data-shape-size-val>100px</span></div>' +
          '<button class="nke-btn" type="button" data-shape-del>Excluir selecionada</button></div>';
      } else if (g === 'Grid') {
        var gc = window.NKProcGrid ? window.NKProcGrid.cfg : {};
        html += '<div class="nke-field"><span class="nke-label">Grid procedural</span>' +
          '<label class="nke-orig"><input type="checkbox" data-grid-on' + (gc.on === false ? '' : ' checked') + '> Ligado</label></div>';
        html += '<div class="nke-field"><span class="nke-label">Cor</span>' +
          '<div class="nke-range-row"><input type="color" data-grid-color value="' + (gc.color || '#e7e4de') + '"></div></div>';
        [['opacity', 'Opacidade', '%', 0, 100, 1], ['cell', 'Célula', 'px', 16, 160, 1], ['line', 'Linha', 'px', 1, 4, 0.5], ['fadeTop', 'Esmaecer topo', '%', 0, 100, 1], ['drift', 'Deriva', '', 0, 40, 1]].forEach(function (rw) {
          html += '<div class="nke-field"><span class="nke-label">' + rw[1] + '</span>' +
            '<div class="nke-range-row"><input type="range" min="' + rw[3] + '" max="' + rw[4] + '" step="' + rw[5] + '" data-grid="' + rw[0] + '" value="' + gc[rw[0]] + '">' +
            '<span class="nke-val" data-grid-val="' + rw[0] + '">' + gc[rw[0]] + rw[2] + '</span></div></div>';
        });
        html += '<div class="nke-field"><span class="nke-label">Sessões</span>' +
          '<div class="nke-seg" role="group" aria-label="Sessões com grid">' +
          '<button type="button" data-grid-sec="bio"' + (gc.bio === false ? '' : ' class="is-on"') + '>Biografia</button>' +
          '<button type="button" data-grid-sec="work"' + (gc.work === false ? '' : ' class="is-on"') + '>Trabalhos</button>' +
          '<button type="button" data-grid-sec="contact"' + (gc.contact === false ? '' : ' class="is-on"') + '>Contato</button></div></div>';
        html += '<p class="nke-spray-note">Grade de perspectiva suave no fundo de cada sessão. Deriva anima o horizonte lentamente.</p>';
      } else if (g === 'Biografia') {
        html += catBlock('bioTitle', 'Título', [], logoTitleHtml());
        html += catBlock('bioSub', 'Subtítulo', ['bio-intro']);
        html += catBlock('bioBody', 'Corpo do texto', ['bio-lead', 'bio-p2', 'bio-p3', 'bio-p4', 'bio-quote']);
      } else if (g === 'Linha do tempo') {
        html += catBlock('tlTitle', 'Título', ['tl-title']);
        html += catBlock('tlSub', 'Subtítulo', tlH);
        html += catBlock('tlBody', 'Corpo do texto', tlP.concat(tlTag));
      } else {
        FIELDS.filter(function (f) { return f.group === g; }).forEach(function (f) { html += fieldHtml(f); });
      }
      html += '</div></section>';
    });

    /* Fader global dos outros textos em NovoRoman — abaixo dos campos que
       herdaram o espaçamento das antigas linhas do nome. */
    var dv = typeof display.lsd === 'number' ? display.lsd : -0.01;
    html += '<div class="nke-field nke-field--ls" style="margin-top:18px"><span class="nke-label">Espaçamento — outros textos NovoRoman</span>' +
      '<div class="nke-range-row"><input type="range" min="-0.5" max="0.3" step="0.005" data-ls="lsd" value="' + dv + '">' +
      '<span class="nke-val" data-ls-val="lsd">' + (+dv.toFixed(3)) + 'em</span></div></div>';

    html += '</div>';
    html += '<footer class="nke-foot">' +
      '<label class="nke-orig"><input type="checkbox" class="nke-origbox"> Ver original</label>' +
      '<button class="nke-btn nke-btn--primary" type="button" data-act="export">Atualizar site</button>' +
      '<button class="nke-btn" type="button" data-act="import">Importar</button>' +
      '<button class="nke-btn" type="button" data-act="reset">Limpar</button>' +
      '<input type="file" accept=".json,application/json" hidden data-act="file">' +
      '<span class="nke-hint">Ctrl+E abre/fecha · Esc fecha · Atualizar site grava no projeto (servidor local)</span>' +
      '</footer>';

    panel.innerHTML = html;
    document.body.appendChild(panel);

    /* ---- eventos ---- */
    panel.querySelector('.nke-close').addEventListener('click', close);

    var search = panel.querySelector('.nke-search');
    search.addEventListener('input', function () {
      var q = search.value.trim().toLowerCase();
      if (q) panel.querySelectorAll('.nke-group.is-collapsed,.nke-cat.is-collapsed').forEach(function (el) { el.classList.remove('is-collapsed'); });
      panel.querySelectorAll('.nke-field').forEach(function (row) {
        var label = row.querySelector('.nke-label').textContent.toLowerCase();
        var grp = row.closest('.nke-group');
        row.style.display = !q || label.indexOf(q) >= 0 ? '' : 'none';
        if (grp) {
          var any = grp.querySelector('.nke-field:not([style*="none"])');
          grp.style.display = any ? '' : 'none';
        }
      });
    });

    panel.querySelectorAll('textarea[data-field]').forEach(function (ta) {
      var id = ta.getAttribute('data-field');
      var row = ta.closest('.nke-field');
      var f = null;
      FIELDS.forEach(function (x) { if (x.id === id) f = x; });

      fit(ta);
      ta.addEventListener('input', function () {
        fit(ta);
        store[id] = ta.value;
        saveJSON(KEY, store);
        setVal(f, getEl(f), ta.value);
        if (FIELD_CAT[id]) scheduleShadow(FIELD_CAT[id]);
        var dot = row.querySelector('.nke-dot');
        dot.classList.add('on');
        clearTimeout(dot.__h);
        dot.__h = setTimeout(function () { dot.classList.remove('on'); }, 900);
      });
      ta.addEventListener('blur', function () { toast('Salvo neste navegador'); });

      row.addEventListener('mouseenter', function () {
        var el = getEl(f);
        if (el) { el.classList.add('nke-hl'); }
      });
      row.addEventListener('mouseleave', function () {
        var el = getEl(f);
        if (el) el.classList.remove('nke-hl');
      });
      row.querySelector('.nke-label').addEventListener('click', function () {
        var el = getEl(f);
        if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      });
    });

    panel.querySelectorAll('input[data-spray]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        // salva a cada tecla (sem reescrever o campo); o 'change' abaixo
        // normaliza o texto e confirma com toast
        var zoneIn = inp.getAttribute('data-spray');
        var wordsIn = normalizeWords(inp.value);
        if (wordsIn.length) { spray[zoneIn] = wordsIn; saveJSON(SPRAY_KEY, spray); }
      });
      inp.addEventListener('change', function () {
        var zone = inp.getAttribute('data-spray');
        var words = normalizeWords(inp.value);
        if (!words.length) words = spray[zone]; // não deixa a zona vazia
        inp.value = words.join(', ');
        spray[zone] = words;
        saveJSON(SPRAY_KEY, spray);
        toast('Pixações salvas — clique em Aplicar/Exportar ou recarregue');
      });
    });

    panel.querySelectorAll('input[data-color]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var k = inp.getAttribute('data-color');
        if (!validHex(inp.value)) return;
        colors[k] = inp.value;
        saveJSON(COLORS_KEY, colors);
        applySprayColors(); // ao vivo nos dois canvases
      });
      inp.addEventListener('change', function () { toast('Cor salva — vale neste navegador'); });
    });

    panel.querySelectorAll('input[data-metal-on]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        colors.metalOn = inp.checked;
        saveJSON(COLORS_KEY, colors);
        applySprayColors();
      });
    });

    panel.querySelectorAll('input[data-shapes-on]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        shapesState.on = inp.checked;
        saveShapes();
        applyShapesVisibility();
      });
    });
    /* Grid procedural */
    panel.querySelectorAll('input[data-grid-on]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        if (window.NKProcGrid) { window.NKProcGrid.set('on', inp.checked); window.NKProcGrid.refresh(); }
      });
    });
    panel.querySelectorAll('input[data-grid-color]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        if (!window.NKProcGrid) return;
        var k = inp.value;
        if (!/^#[0-9a-f]{6}$/i.test(k)) return;
        window.NKProcGrid.set('color', k);
      });
    });
    panel.querySelectorAll('input[data-grid]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        if (!window.NKProcGrid) return;
        var k = inp.getAttribute('data-grid');
        var v = parseFloat(inp.value);
        if (!isFinite(v)) return;
        window.NKProcGrid.set(k, v);
        var val = inp.parentNode.querySelector('[data-grid-val="' + k + '"]');
        if (val) val.textContent = inp.value;
      });
    });
    panel.querySelectorAll('[data-grid-sec]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!window.NKProcGrid) return;
        var sec = btn.getAttribute('data-grid-sec');
        var cur = window.NKProcGrid.cfg[sec] !== false;
        window.NKProcGrid.set(sec, !cur);
        panel.querySelectorAll('[data-grid-sec]').forEach(function (b) {
          var s2 = b.getAttribute('data-grid-sec');
          b.classList.toggle('is-on', window.NKProcGrid.cfg[s2] !== false);
        });
      });
    });
    /* Logo */
    panel.querySelectorAll('input[data-logo-on]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        if (!window.NKLogo) return;
        window.NKLogo.set('on', inp.checked);
      });
    });
    panel.querySelectorAll('input[data-logo-file]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        if (!window.NKLogo || !inp.files || !inp.files[0]) return;
        var f = inp.files[0];
        if (f.size > 2 * 1024 * 1024) { toast('Logo grande demais (max 2MB)'); return; }
        var r = new FileReader();
        r.onload = function () { window.NKLogo.upload(r.result); toast('Logo carregado'); };
        r.readAsDataURL(f);
      });
    });
    panel.querySelectorAll('[data-logo-clear]').forEach(function (btn) {
      btn.addEventListener('click', function () { if (window.NKLogo) window.NKLogo.clear(); });
    });
    panel.querySelectorAll('input[data-logo]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        if (!window.NKLogo) return;
        var k = inp.getAttribute('data-logo');
        var v = parseFloat(inp.value);
        if (!isFinite(v)) return;
        window.NKLogo.set(k, v);
        var val = inp.parentNode.querySelector('[data-logo-val="' + k + '"]');
        if (val) val.textContent = inp.value + 'px';
      });
    });
    panel.querySelectorAll('button[data-logo-align]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!window.NKLogo) return;
        panel.querySelectorAll('button[data-logo-align]').forEach(function (b) {
          b.classList.toggle('is-on', b === btn);
        });
        window.NKLogo.set('align', btn.getAttribute('data-logo-align'));
      });
    });
    panel.querySelectorAll('input[data-logo-scan-on]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        if (!window.NKLogo) return;
        window.NKLogo.setScan('on', inp.checked);
      });
    });
    panel.querySelectorAll('input[data-logo-scan]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        if (!window.NKLogo) return;
        var k = inp.getAttribute('data-logo-scan');
        var v = parseFloat(inp.value);
        if (!isFinite(v)) return;
        window.NKLogo.setScan(k, v);
        var val = inp.parentNode.querySelector('[data-logo-scan-val="' + k + '"]');
        if (val) val.textContent = inp.value + (k === 'op' ? '%' : k === 'size' ? 'px' : '');
      });
    });
    panel.querySelectorAll('input[data-logo-tint-color]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        if (!window.NKLogo) return;
        var k = inp.value;
        if (!/^#[0-9a-f]{6}$/i.test(k)) return;
        window.NKLogo.setTint('color', k);
      });
    });
    panel.querySelectorAll('input[data-logo-tint-strength]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        if (!window.NKLogo) return;
        var v = parseFloat(inp.value);
        if (!isFinite(v)) return;
        window.NKLogo.setTint('strength', v);
        var val = inp.parentNode.querySelector('[data-logo-tint-val]');
        if (val) val.textContent = inp.value + '%';
      });
    });
    panel.querySelectorAll('[data-shape-add]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var types = ['sphere', 'square', 'triangle'];
        var sh = { type: types[Math.floor(Math.random() * 3)], x: 20 + Math.random() * 60, y: 20 + Math.random() * 40, size: 110, rot: Math.round(Math.random() * 360) };
        shapesState.items.push(sh);
        addShapeEl(sh);
        saveShapes();
        selectShape(sh);
      });
    });
    panel.querySelectorAll('[data-shape-shuffle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (shapesLayer) shapesLayer.innerHTML = '';
        selShape = null;
        shapesState.items = genRandomShapes();
        shapesState.items.forEach(addShapeEl);
        saveShapes();
        refreshShapePanel();
      });
    });
    var rotInp = panel.querySelector('[data-shape-rot]');
    if (rotInp) rotInp.addEventListener('input', function () {
      if (!selShape) return;
      selShape.rot = parseFloat(rotInp.value);
      if (selShape.el) selShape.el.style.transform = 'rotate(' + selShape.rot + 'deg)';
      var rv = panel.querySelector('[data-shape-rot-val]');
      if (rv) rv.textContent = selShape.rot + '°';
      saveShapes();
    });
    var sizeInp = panel.querySelector('[data-shape-size]');
    if (sizeInp) sizeInp.addEventListener('input', function () {
      if (!selShape) return;
      selShape.size = parseFloat(sizeInp.value);
      if (selShape.el) {
        selShape.el.style.width = selShape.size + 'px';
        selShape.el.style.height = selShape.size + 'px';
        drawShape(selShape, selShape.el.querySelector('canvas'));
      }
      var sv = panel.querySelector('[data-shape-size-val]');
      if (sv) sv.textContent = selShape.size + 'px';
      saveShapes();
    });
    panel.querySelectorAll('[data-shape-del]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!selShape) return;
        if (selShape.el) selShape.el.remove();
        shapesState.items = shapesState.items.filter(function (sh) { return sh !== selShape; });
        selShape = null;
        saveShapes();
        refreshShapePanel();
      });
    });

    panel.querySelectorAll('input[data-shauto]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        if (!typeState.bioTitle) typeState.bioTitle = Object.assign({}, typeDefaults('bioTitle'));
        typeState.bioTitle.shAuto = inp.checked;
        saveJSON(TYPE_KEY, typeState);
        setGranuleAuto(inp.checked);
      });
    });

    panel.querySelectorAll('input[data-dec-on]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        colors.decOn = inp.checked;
        saveJSON(COLORS_KEY, colors);
        applySprayColors();
      });
    });
    panel.querySelectorAll('input[data-dec]').forEach(function (inp) {
      var key = inp.getAttribute('data-dec');
      inp.addEventListener('input', function () {
        var v = parseFloat(inp.value);
        colors[key] = v;
        saveJSON(COLORS_KEY, colors);
        var val = panel.querySelector('[data-dec-val="' + key + '"]');
        if (val) val.textContent = v + (key === 'decInt' ? '%' : 's');
        applySprayColors();
      });
    });

    panel.querySelectorAll('input[data-emcolor]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        if (!validHex(inp.value)) return;
        colors.sphereEmissiveColor = inp.value;
        saveJSON(COLORS_KEY, colors);
        applySprayColors();
      });
    });

    panel.querySelectorAll('input[data-sphere]').forEach(function (inp) {
      var key = inp.getAttribute('data-sphere');
      inp.addEventListener('input', function () {
        var v = parseFloat(inp.value);
        colors[key] = v;
        saveJSON(COLORS_KEY, colors);
        var val = panel.querySelector('[data-sphere-val="' + key + '"]');
        if (val) val.textContent = v + (key === 'spherePoly' ? '' : '%');
        applySprayColors();
      });
    });

    panel.querySelectorAll('input[data-spherex]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var v = parseFloat(inp.value);
        colors.sphereX = v;
        saveJSON(COLORS_KEY, colors);
        var val = panel.querySelector('[data-spherex-val]');
        if (val) val.textContent = v + '%';
        if (window.NKSprayRed) window.NKSprayRed.set(colors.red, colors.redTop, colors.redTl, colors.sphereX);
      });
    });

    panel.querySelectorAll('input[data-redmax]').forEach(function (inp) {
      var key = inp.getAttribute('data-redmax');
      inp.addEventListener('input', function () {
        var v = parseFloat(inp.value);
        colors[key] = v;
        saveJSON(COLORS_KEY, colors);
        var val = panel.querySelector('[data-redmax-val="' + key + '"]');
        if (val) val.textContent = v + 'px';
        if (window.NKSprayRed) window.NKSprayRed.set(colors.red, colors.redTop, colors.redTl);
      });
    });

    panel.querySelectorAll('input[data-ls]').forEach(function (rng) {
      var key = rng.getAttribute('data-ls');
      var valEl = panel.querySelector('[data-ls-val="' + key + '"]');
      rng.addEventListener('input', function () {
        var v = parseFloat(rng.value);
        display[key] = v;
        saveJSON(DISPLAY_KEY, display);
        if (valEl) valEl.textContent = (+v.toFixed(3)) + 'em';
        applyDisplay();
        if (key === 'ls1' || key === 'ls2') scheduleShadow('bioTitle');
      });
      var lbl = rng.closest('.nke-field').querySelector('.nke-label');
      if (lbl && key !== 'lsd') lbl.addEventListener('click', function () {
        var el = document.querySelector('#bio-title');
        if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      });
    });

    panel.querySelectorAll('button[data-align]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-align');
        display[key] = btn.getAttribute('data-val');
        saveJSON(DISPLAY_KEY, display);
        panel.querySelectorAll('button[data-align="' + key + '"]').forEach(function (b) {
          b.classList.toggle('is-on', b === btn);
        });
        applyDisplay();
        scheduleShadow('bioTitle');
      });
    });

    panel.querySelectorAll('input[data-type]').forEach(function (inp) {
      var cat = inp.getAttribute('data-type');
      var param = inp.getAttribute('data-param');
      inp.addEventListener('input', function () {
        if (!typeState[cat]) typeState[cat] = Object.assign({}, typeDefaults(cat));
        typeState[cat][param] = inp.type === 'color' ? inp.value : parseFloat(inp.value);
        if (param.indexOf('out') === 0) typeState[cat].outTouched = true;
        saveJSON(TYPE_KEY, typeState);
        var val = panel.querySelector('[data-type-val="' + cat + ':' + param + '"]');
        if (val) val.textContent = fmtTypeVal(param, typeState[cat][param]);
        renderTypeStyles();
        if (param.indexOf('sh') === 0 || param.indexOf('out') === 0) scheduleShadow(cat);
      });
    });

    function saveUiState() {
      var gs = [], cs = [];
      panel.querySelectorAll('.nke-group.is-collapsed').forEach(function (s) { gs.push(s.getAttribute('data-group')); });
      panel.querySelectorAll('.nke-cat.is-collapsed').forEach(function (s) { cs.push(s.getAttribute('data-cat')); });
      uiState = { groups: gs, cats: cs };
      saveJSON(UI_KEY, uiState);
    }
    panel.querySelectorAll('[data-group-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        btn.closest('.nke-group').classList.toggle('is-collapsed');
        saveUiState();
      });
    });
    panel.querySelectorAll('[data-cat-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        btn.closest('.nke-cat').classList.toggle('is-collapsed');
        saveUiState();
      });
    });

    /* ver original */
    panel.querySelector('.nke-origbox').addEventListener('change', function (e) {
      if (e.target.checked) {
        applyOriginals();
        if (window.NKSprayRed) window.NKSprayRed.set('#e10600', 24, 28, 50, { on: true, intensity: 100, speed: 12, relax: 0 }, { poly: 96, smooth: 0, metal: 0, size: 100, emissive: 0, emissiveColor: '#ff4444', y: 30 });
        if (window.NKSprayMetal) window.NKSprayMetal.set('#9aa3ad', true);
        ['#bio-line-1', '#bio-line-2'].forEach(function (s) {
          var el = document.querySelector(s);
          if (el) { el.style.letterSpacing = ''; el.style.textAlign = ''; }
        });
        document.documentElement.style.removeProperty('--nk-ls-display');
        if (typeStyleEl) typeStyleEl.textContent = '';
        hideAllShadows();
      } else {
        applyOverrides();
        applySprayColors();
        applyDisplay();
        renderTypeStyles();
        origView = false;
        scheduleAllShadows();
      }
    });

    /* exportar / importar / limpar */
    panel.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-act]');
      if (!btn) return;
      var act = btn.getAttribute('data-act');
      if (act === 'export') {
        var payload = { edit: store, spray: spray, colors: colors, display: display, type: typeState, ui: uiState, shapes: shapesState, grid: window.NKProcGrid ? window.NKProcGrid.cfg : {}, logo: window.NKLogo ? window.NKLogo.cfg : {} };
        fetch('/__nk/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }).then(function (r) {
          if (!r.ok) throw new Error('save falhou: ' + r.status);
          return r.json();
        }).then(function () {
          window.NK_SITE_CONFIG = payload;
          toast('Site atualizado — gravado no projeto');
        }).catch(function () {
          // Fora do servidor local (ex.: GitHub Pages): baixa o JSON pra aplicar à mão.
          var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'portfolio-edit.json';
          a.click();
          URL.revokeObjectURL(a.href);
          toast('Servidor local indisponível — JSON baixado');
        });
      } else if (act === 'import') {
        panel.querySelector('[data-act=file]').click();
      } else if (act === 'reset') {
        if (!armed) {
          armed = true;
          btn.classList.add('nke-btn--armed');
          btn.textContent = 'Confirmar?';
          clearTimeout(armedTimer);
          armedTimer = setTimeout(function () { armed = false; btn.classList.remove('nke-btn--armed'); btn.textContent = 'Limpar'; }, 3000);
        } else {
          localStorage.removeItem(KEY);
          localStorage.removeItem(SPRAY_KEY);
          localStorage.removeItem(COLORS_KEY);
          localStorage.removeItem(DISPLAY_KEY);
          localStorage.removeItem(TYPE_KEY);
          localStorage.removeItem(UI_KEY);
          localStorage.removeItem(SHAPES_KEY);
          location.reload();
        }
      }
    });

    panel.querySelector('[data-act=file]').addEventListener('change', function (e) {
      var file = e.target.files[0];
      if (!file) return;
      var r = new FileReader();
      r.onload = function () {
        try {
          var data = JSON.parse(r.result);
          if (data.edit) { store = data.edit; saveJSON(KEY, store); }
          if (data.spray) { spray = data.spray; saveJSON(SPRAY_KEY, spray); }
          if (data.colors) { colors = data.colors; saveJSON(COLORS_KEY, colors); }
          if (data.display) { display = data.display; saveJSON(DISPLAY_KEY, display); }
          if (data.type) { typeState = data.type; saveJSON(TYPE_KEY, typeState); }
          if (data.ui) { uiState = data.ui; saveJSON(UI_KEY, uiState); }
          if (data.shapes) { shapesState = data.shapes; saveJSON(SHAPES_KEY, shapesState); }
          location.reload();
        } catch (err) { toast('JSON inválido'); }
      };
      r.readAsText(file);
    });
  }

  function openPanel() {
    buildPanel();
    panel.classList.add('is-open');
    open = true;
    if (shapesLayer) shapesLayer.classList.add('nke-shapes-layer--edit');
    var hcv = document.querySelector('#biografia > .bio-spray canvas');
    if (hcv) hcv.style.pointerEvents = 'auto';
    // O fit() na montagem roda com o painel hidden (scrollHeight 0);
    // reajusta agora que ele está visível.
    requestAnimationFrame(function () {
      if (panel) panel.querySelectorAll('textarea[data-field]').forEach(fit);
    });
  }
  function close() {
    if (panel) panel.classList.remove('is-open');
    open = false;
    if (shapesLayer) shapesLayer.classList.remove('nke-shapes-layer--edit');
    var hcv2 = document.querySelector('#biografia > .bio-spray canvas');
    if (hcv2) hcv2.style.pointerEvents = '';
  }
  function toggle() { open ? close() : openPanel(); }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { scheduleAllShadows(); });
  }
  var nkResizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(nkResizeTimer);
    nkResizeTimer = setTimeout(scheduleAllShadows, 180);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'e' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); toggle(); }
    if (e.key === 'Escape' && open) close();
  });

  if (location.hash === '#editar') openPanel();
})();
