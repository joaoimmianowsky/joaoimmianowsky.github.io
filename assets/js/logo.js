/* Logo-título — joaoimmianowsky.github.io.
   O PNG com transparencia mora no slot do titulo da Biografia
   (#bio-title, no lugar das antigas linhas NOME LINHA 1 / NOME LINHA 2):
   em fluxo, rolando com a pagina — nao e mais fundo fixo arrastavel.
   Tamanho = largura em px (40–1600; altura segue a proporcao do PNG);
   orientacao = alinhamento no slot (left|center|right), NAO rotacao.
   Efeitos em cima do PNG com transparencia (scanline animado + tinta),
   editaveis no NK EDITOR (Biografia > Titulo, localStorage
   nkportfolio-logo). */
(function () {
  'use strict';

  var KEY = 'nkportfolio-logo';
  var SIZE_MIN = 40, SIZE_MAX = 1600;
  var DEFAULTS = {
    on: false,
    data: null,
    // Legado do antigo fundo fixo (posicao % + rotacao em graus): a
    // renderizacao nao usa mais; os campos ficam so para a forma do
    // cfg exportado/importado continuar compativel.
    x: 50, y: 50, rot: 0,
    size: 900,          // largura em px, igual ao titulo antigo (ate 1600)
    align: 'left',      // orientacao no slot: left | center | right
    scan: { on: true, size: 4, op: 45, speed: 1 },
    tint: { color: '#ff6b6b', strength: 0 }
  };

  function clampSize(v) {
    var n = parseFloat(v);
    if (!isFinite(n)) return DEFAULTS.size;
    return Math.min(SIZE_MAX, Math.max(SIZE_MIN, n));
  }
  function validAlign(v) {
    return (v === 'left' || v === 'center' || v === 'right') ? v : 'left';
  }

  function load() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; }
    if (!s || typeof s !== 'object') s = {};
    var base = null;
    try { base = (window.NK_SITE_CONFIG && NK_SITE_CONFIG.logo) || null; } catch (e) { base = null; }
    var out = JSON.parse(JSON.stringify(DEFAULTS));
    Object.keys(DEFAULTS).forEach(function (k) {
      var src = (typeof s[k] !== 'undefined') ? s[k] : ((base && typeof base[k] !== 'undefined') ? base[k] : undefined);
      if (typeof src !== 'undefined') {
        if (k === 'scan' || k === 'tint') Object.assign(out[k], src || {});
        else out[k] = src;
      }
    });
    // Migracao do esquema antigo (fundo fixo 40–320px quadrado + rotacao):
    // sem `align` em nenhuma fonte, a logo vira titulo — alinhada a
    // esquerda e larga; um size antigo <= 320 era o teto do slider,
    // nao uma escolha de titulo, entao sobe para a largura padrao.
    var legacy = (typeof s.align === 'undefined') && !(base && typeof base.align !== 'undefined');
    if (legacy) {
      out.align = 'left';
      if (!(out.size > 320)) out.size = DEFAULTS.size;
    }
    out.size = clampSize(out.size);
    out.align = validAlign(out.align);
    return out;
  }
  var cfg = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} }

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var host = null, wrap = null, cv = null, ctx = null, img = null;
  var lastSrc = null;
  var raf = null, last = 0, scanT = 0;

  var CSS = `
.bio-logo-title{margin:clamp(26px,4.5vh,54px) 0 0;line-height:0}
.bio-logo-title[hidden]{display:none}
.nke-logo-wrap{position:relative;display:block;max-width:100%}
.nke-logo-canvas{position:absolute;top:0;left:0;width:100%;height:100%;display:block}
`;
  function style() {
    if (document.getElementById('nke-logo-style')) return;
    var s = document.createElement('style');
    s.id = 'nke-logo-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function build() {
    if (host) return;
    host = document.getElementById('bio-title');
    if (!host) return; // sem o slot do titulo, a logo nao tem onde morar
    style();
    wrap = document.createElement('div');
    wrap.className = 'nke-logo-wrap';
    wrap.setAttribute('aria-hidden', 'true');
    host.appendChild(wrap);
    cv = document.createElement('canvas');
    cv.className = 'nke-logo-canvas';
    wrap.appendChild(cv);
    ctx = cv.getContext('2d');
    img = new Image();
    img.onload = function () { setAspect(); draw(); };
    applyState();
  }

  function setAspect() {
    if (!wrap || !img || !img.naturalWidth || !img.naturalHeight) return;
    wrap.style.aspectRatio = img.naturalWidth + ' / ' + img.naturalHeight;
  }

  function applyState() {
    if (!host) return;
    var show = !!(cfg.on && cfg.data);
    host.hidden = !show;
    if (!show) return;
    wrap.style.width = cfg.size + 'px';
    // Orientacao = alinhamento no slot do titulo (filho em bloco).
    wrap.style.marginLeft = (cfg.align === 'center' || cfg.align === 'right') ? 'auto' : '0';
    wrap.style.marginRight = (cfg.align === 'center' || cfg.align === 'left') ? 'auto' : '0';
    if (lastSrc !== cfg.data) {
      lastSrc = cfg.data;
      img.src = cfg.data;
    }
    if (img.complete && img.naturalWidth) setAspect();
  }

  function resizeCV() {
    if (!cv || !wrap) return;
    var r = wrap.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.max(1, Math.round(r.width * dpr));
    cv.height = Math.max(1, Math.round(r.height * dpr));
    cv.style.width = r.width + 'px';
    cv.style.height = r.height + 'px';
  }

  function draw() {
    if (!ctx || !cfg.data || !img.complete || !img.naturalWidth) return;
    resizeCV();
    var r = wrap.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, r.width, r.height);
    // centraliza o PNG (contain) respeitando transparencia
    var iw = img.naturalWidth || 1, ih = img.naturalHeight || 1;
    var sc = Math.min(r.width / iw, r.height / ih);
    var dw = iw * sc, dh = ih * sc;
    var dx = (r.width - dw) / 2, dy = (r.height - dh) / 2;
    ctx.drawImage(img, dx, dy, dw, dh);
    // efeitos so dentro da area pintada do PNG (source-atop respeita transparencia)
    if (cfg.scan && cfg.scan.on) {
      var sp = Math.max(2, cfg.scan.size || 4);
      var op = Math.max(0, Math.min(100, cfg.scan.op || 45)) / 100;
      var shift = reduce ? 0 : (scanT * (cfg.scan.speed || 1) * 2) % sp;
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      ctx.strokeStyle = 'rgba(0,0,0,' + (op * 0.5) + ')';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (var y = shift - sp; y < r.height + sp; y += sp) {
        ctx.moveTo(0, y); ctx.lineTo(r.width, y);
      }
      ctx.stroke();
      ctx.restore();
    }
    if (cfg.tint && cfg.tint.strength > 0) {
      var st = Math.min(100, cfg.tint.strength) / 100;
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = cfg.tint.color || '#ff6b6b';
      ctx.globalAlpha = st * 0.35;
      ctx.fillRect(0, 0, r.width, r.height);
      ctx.restore();
    }
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (now - last < 60) return;
    last = now;
    scanT += 0.06;
    if (cfg.on && cfg.data) draw();
  }

  function start() {
    build();
    window.addEventListener('resize', function () { if (cfg.on && cfg.data) draw(); });
    if (!raf) raf = requestAnimationFrame(frame);
  }

  window.NKLogo = {
    cfg: cfg,
    save: save,
    // Recarrega mantendo a identidade do objeto: o painel le NKLogo.cfg.
    refresh: function () {
      var fresh = load();
      Object.keys(fresh).forEach(function (k) { cfg[k] = fresh[k]; });
      lastSrc = null; applyState(); if (cfg.on && cfg.data) draw();
    },
    set: function (k, v) {
      if (k === 'size') v = clampSize(v);
      if (k === 'align') v = validAlign(v);
      cfg[k] = v; save(); applyState();
      if (k === 'scan' || k === 'tint' || k === 'size') draw();
    },
    setScan: function (k, v) { cfg.scan[k] = v; save(); draw(); },
    setTint: function (k, v) { cfg.tint[k] = v; save(); draw(); },
    upload: function (dataURL) { cfg.data = dataURL; save(); applyState(); draw(); },
    clear: function () { cfg.data = null; save(); applyState(); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
