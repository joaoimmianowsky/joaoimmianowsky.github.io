/* Espaço do logo — joaoimmianowsky.github.io.
   Logo PNG com transparencia fixo no fundo, movivel como as formas
   geometricas (so com o NK EDITOR aberto, Ctrl+E), orientacao livre.
   Efeitos em cima do PNG com transparencia (scanline animado + tinta),
   editaveis no NK EDITOR (grupo Logo, localStorage nkportfolio-logo). */
(function () {
  'use strict';

  var KEY = 'nkportfolio-logo';
  var DEFAULTS = {
    on: false,
    data: null,
    x: 50, y: 50, size: 140, rot: 0,
    scan: { on: true, size: 4, op: 45, speed: 1 },
    tint: { color: '#ff6b6b', strength: 0 }
  };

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
    return out;
  }
  var cfg = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} }

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var layer = null, wrap = null, cv = null, ctx = null, img = null;
  var drag = null;
  var raf = null, last = 0, scanT = 0;

  var CSS = `
.nke-logo-layer{position:fixed;top:0;left:0;width:100vw;height:100vh;pointer-events:none;z-index:-1;overflow:hidden}
.nke-logo-wrap{position:absolute;transform-origin:center center;pointer-events:none}
.nke-logo-layer--edit .nke-logo-wrap{pointer-events:auto;cursor:grab}
.nke-logo-layer--edit .nke-logo-wrap.is-sel{outline:2px dashed #ef4444;outline-offset:3px}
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
    if (layer) return;
    style();
    layer = document.createElement('div');
    layer.className = 'nke-logo-layer';
    document.body.appendChild(layer);
    wrap = document.createElement('div');
    wrap.className = 'nke-logo-wrap';
    layer.appendChild(wrap);
    cv = document.createElement('canvas');
    cv.className = 'nke-logo-canvas';
    wrap.appendChild(cv);
    ctx = cv.getContext('2d');
    img = new Image();
    img.onload = function () { draw(); };
    applyState();
    wrap.addEventListener('pointerdown', onDown);
  }

  function applyState() {
    if (!layer) return;
    layer.style.display = (cfg.on && cfg.data) ? '' : 'none';
    if (!(cfg.on && cfg.data)) return;
    wrap.style.left = cfg.x + '%';
    wrap.style.top = cfg.y + '%';
    wrap.style.width = cfg.size + 'px';
    wrap.style.height = cfg.size + 'px';
    wrap.style.transform = 'rotate(' + cfg.rot + 'deg)';
    img.src = cfg.data;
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
    if (!ctx || !cfg.data || !img.complete) return;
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

  function editorOpen() {
    return !!document.querySelector('.nke.is-open');
  }

  function onDown(ev) {
    if (!editorOpen()) return;
    ev.preventDefault();
    drag = { x: ev.pageX, y: ev.pageY, ox: cfg.x, oy: cfg.y };
    wrap.classList.add('is-sel');
    try { wrap.setPointerCapture(ev.pointerId); } catch (e) {}
    function move(e2) {
      if (!drag) return;
      var cw = layer.clientWidth, ch = layer.clientHeight;
      cfg.x = Math.min(100, Math.max(0, drag.ox + (e2.pageX - drag.x) / cw * 100));
      cfg.y = Math.min(100, Math.max(0, drag.oy + (e2.pageY - drag.y) / ch * 100));
      applyState();
      save();
    }
    function up() {
      wrap.classList.remove('is-sel');
      wrap.removeEventListener('pointermove', move);
      wrap.removeEventListener('pointerup', up);
      drag = null;
      save();
    }
    wrap.addEventListener('pointermove', move);
    wrap.addEventListener('pointerup', up);
    wrap.addEventListener('pointercancel', up);
  }

  function start() {
    build();
    window.addEventListener('resize', function () { if (cfg.on && cfg.data) draw(); });
    if (!raf) raf = requestAnimationFrame(frame);
  }

  window.NKLogo = {
    cfg: cfg,
    save: save,
    refresh: function () { cfg = load(); applyState(); if (cfg.on && cfg.data) draw(); },
    set: function (k, v) { cfg[k] = v; save(); applyState(); if (k === 'scan' || k === 'tint' || k === 'rot' || k === 'size') draw(); },
    setScan: function (k, v) { cfg.scan[k] = v; save(); draw(); },
    setTint: function (k, v) { cfg.tint[k] = v; save(); draw(); },
    upload: function (dataURL) { cfg.data = dataURL; save(); applyState(); draw(); },
    clear: function () { cfg.data = null; save(); applyState(); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
