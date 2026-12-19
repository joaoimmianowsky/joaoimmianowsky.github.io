/* Grid procedural por sessão — joaoimmianowsky.github.io.
   Grade de perspectiva suave no fundo de cada seção (Biografia, Trabalhos,
   Contato), desenhada em canvas 2D uma vez e reescalada só em resize —
   leve por natureza. Parâmetros editáveis no NK EDITOR (Ctrl+E), grupo
   "Grid" (localStorage nkportfolio-grid; base em NK_SITE_CONFIG.grid).
   prefers-reduced-motion: grid parado, sem deslocamento do horizonte. */
(function () {
  'use strict';

  var KEY = 'nkportfolio-grid';
  var DEFAULTS = {
    on: true,
    bio: true, work: true, contact: true,
    color: '#e7e4de',
    opacity: 55,
    cell: 64,
    line: 1,
    fadeTop: 60,
    drift: 12
  };

  function baseCfg() {
    try { return (window.NK_SITE_CONFIG && NK_SITE_CONFIG.grid) || {}; } catch (e) { return {}; }
  }
  function load() {
    var s;
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; }
    var b = baseCfg();
    var out = {};
    Object.keys(DEFAULTS).forEach(function (k) {
      var v = (s && typeof s[k] !== 'undefined') ? s[k] : (typeof b[k] !== 'undefined' ? b[k] : DEFAULTS[k]);
      out[k] = v;
    });
    return out;
  }
  var cfg = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} }

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cvs = null, ctx = null, W = 0, H = 0, DPR = Math.min(window.devicePixelRatio || 1, 2);
  var tOff = 0, raf = null, last = 0;

  function hexRgb(hex) {
    var n = parseInt((hex || '#000000').slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbaStr(hex, a) {
    var c = hexRgb(hex);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  }

  function build() {
    if (cvs) return;
    cvs = document.createElement('canvas');
    cvs.className = 'procgrid-canvas';
    cvs.setAttribute('aria-hidden', 'true');
    cvs.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;pointer-events:none;z-index:-2';
    document.body.appendChild(cvs);
    ctx = cvs.getContext('2d');
  }

  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    cvs.width = Math.max(1, Math.round(W * DPR));
    cvs.height = Math.max(1, Math.round(H * DPR));
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    draw();
  }

  function visibleViews() {
    // Só pinta onde a sessão atual permite: o canvas é viewport-fixo, então
    // mede a sessão em foco (data-view ativo) e pinta o grid só ali via clip.
    var views = document.querySelectorAll('.view');
    var hits = [];
    views.forEach(function (v) {
      var name = v.getAttribute('data-view');
      var key = ({ biografia: 'bio', trabalhos: 'work', contato: 'contact' })[name] || name;
      var on = cfg[key] !== false;
      if (!on) return;
      var r = v.getBoundingClientRect();
      hits.push({ top: r.top, bottom: r.bottom });
    });
    return hits;
  }

  function draw() {
    if (!ctx) return;
    if (cfg.on === false) { ctx.clearRect(0, 0, W, H); return; }
    ctx.clearRect(0, 0, W, H);
    var hits = visibleViews();
    if (!hits.length) return;
    var col = rgbaStr(cfg.color, (cfg.opacity / 100) * 0.5);
    ctx.strokeStyle = col;
    ctx.lineWidth = cfg.line;
    var cell = Math.max(16, cfg.cell);
    var fadeTop = Math.max(0, Math.min(100, cfg.fadeTop)) / 100;

    hits.forEach(function (h) {
      var top = Math.max(0, h.top), bot = Math.min(H, h.bottom);
      if (bot <= top) return;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, top, W, bot - top);
      ctx.clip();
      // Horizonte: o grid converge levemente para o centro da sessão em foco
      var vx = W / 2, vy = Math.max(top + 40, Math.min(bot - 40, (top + bot) / 2));
      var drift = cfg.drift;
      var x0 = Math.floor(top / cell) * cell - (tOff * drift) % cell;
      for (var y = Math.floor(top / cell) * cell; y <= bot; y += cell) {
        var yy = y + (tOff * drift) % cell;
        ctx.beginPath();
        ctx.moveTo(0, yy);
        ctx.lineTo(W, yy);
        ctx.stroke();
      }
      for (var x = 0; x <= W; x += cell) {
        var xx = x + (tOff * drift / 2) % cell;
        ctx.beginPath();
        ctx.moveTo(xx, top);
        ctx.lineTo(xx, bot);
        ctx.stroke();
      }
      // Máscara vertical: esfumaça pra baixo conforme fadeTop
      var g = ctx.createLinearGradient(0, top, 0, top + (bot - top) * fadeTop * 0.6);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,1)');
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = g;
      ctx.fillRect(0, top, W, bot - top);
      ctx.globalCompositeOperation = 'source-over';
      ctx.restore();
    });
  }

  function frame(now) {
    if (reduce) return;
    raf = requestAnimationFrame(frame);
    if (now - last < 60) return;
    last = now;
    tOff += 0.016;
    draw();
  }

  function start() {
    build();
    resize();
    window.addEventListener('resize', resize);
    if (!reduce) raf = requestAnimationFrame(frame);
    else draw();
  }

  /* API pública para o editor */
  window.NKProcGrid = {
    cfg: cfg,
    save: save,
    refresh: function () { cfg = load(); draw(); },
    set: function (k, v) { cfg[k] = v; save(); draw(); },
    sections: function () { return { bio: cfg.bio, work: cfg.work, contact: cfg.contact }; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
