/* Spray metálico — joaoimmianowsky.github.io (parede pixada por seção)
   Cada seção-alvo ganha seu canvas ABSOLUTO (rola junto com o conteúdo,
   nada de fundo preso na tela) e é pixado em tempo real, palavra por
   palavra — a lata percorre o contorno da letra ponto a ponto, sem
   fonte nenhuma (zero fillText):

   - Biografia (topo): só a assinatura (padrão "NOWSK") — pixada UMA vez
     por ciclo, em posição, tamanho e ângulo aleatórios.
   - Estúdio (seção 04): tags espalhadas (padrão "NOVO" e "247").
   - Desenvolvimento (seção 05): tags espalhadas (padrão "BBZ" e "NK").

   As palavras são editáveis no NK EDITOR (Ctrl+E): o painel salva em
   localStorage (nkportfolio-spray) e esta leitura abaixo as respeita.

   Cada palavra tem wobble de mão, perfil de distância da lata
   (lata longe = tinta rala, lata perto = núcleo denso), gotejo no
   fim de alguns traços e overspray ao redor.

   Ciclo por zona: pixa -> segura -> apaga -> repixa (novo layout).
   Só roda a zona visível (IntersectionObserver).
   prefers-reduced-motion: zona inteira pronta, desenhada uma vez. */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  var STEP = 4;              // px entre carimbos ao longo de um traço
  var HOLD = 8000;           // ms segurando a parede completa
  var FADE = 1200;           // ms apagando antes de repixar
  // Cor do spray metálico editável no NK EDITOR (localStorage
  // nkportfolio-colors.metal). A paleta é derivada da cor-base;
  // NKSprayMetal.set troca ao vivo, sem recarregar.
  function metalHexToRgb(hex) {
    var n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function metalShade(c, f) {
    return c.map(function (v) { return Math.min(255, Math.round(v * f)); }).join(',');
  }
  function buildMetalPalette(hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex || '')) hex = '#9aa3ad';
    var c = metalHexToRgb(hex);
    return [metalShade(c, 1), metalShade(c, 1.18), metalShade(c, 1.35), metalShade(c, 0.82), metalShade(c, 1.08)];
  }
  function storedMetalHex() {
    try {
      var saved = JSON.parse(localStorage.getItem('nkportfolio-colors'));
      if (saved && /^#[0-9a-f]{6}$/i.test(saved.metal || '')) return saved.metal;
    } catch (e) { /* sem localStorage: usa a base exportada */ }
    var base = window.NK_SITE_CONFIG && window.NK_SITE_CONFIG.colors;
    return base && base.metal;
  }
  var PALETTE = buildMetalPalette(storedMetalHex());
  function storedMetalOn() {
    try {
      var saved = JSON.parse(localStorage.getItem('nkportfolio-colors'));
      if (saved && typeof saved.metalOn === 'boolean') return saved.metalOn;
    } catch (e) { /* usa a base exportada */ }
    var base = window.NK_SITE_CONFIG && window.NK_SITE_CONFIG.colors;
    return !(base && base.metalOn === false);
  }
  var METAL_ON = storedMetalOn();
  window.NKSprayMetal = {
    set: function (hex, on) {
      if (hex) PALETTE = buildMetalPalette(hex);
      if (typeof on === 'boolean' && on !== METAL_ON) {
        METAL_ON = on;
        zones.forEach(function (z) {
          z.enabled = on;
          z.box.style.display = on ? '' : 'none';
        });
      }
    }
  };
  var ADV = 0.78;            // avanço horizontal entre letras (espaço unitário)

  function rnd(lo, hi) { return lo + Math.random() * (hi - lo); }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }

  /* --- Letras: cada letra é uma lista de traços; cada traço é uma
     polilinha [x, y] em espaço unitário (altura 1, largura ~0.66,
     y 0 = topo, 1 = base). Pichação: quase tudo num movimento só de
     lata, sem tirar a mão — por isso a maioria das letras é 1 traço. */
  var LETTERS = {
    N: [[[0.06, 1.02], [0.10, -0.03], [0.62, 1.03], [0.58, -0.02]]],
    O: [[[0.33, 0.50], [0.37, 0.14], [0.50, 0.00], [0.62, 0.12], [0.66, 0.50], [0.61, 0.88], [0.48, 1.00], [0.36, 0.88], [0.33, 0.50]]],
    V: [[[0.04, -0.02], [0.36, 1.02], [0.66, -0.02]]],
    W: [[[0.00, 0.00], [0.17, 1.00], [0.33, 0.36], [0.50, 1.00], [0.66, 0.00]]],
    S: [[[0.58, 0.10], [0.42, 0.00], [0.22, 0.08], [0.20, 0.44], [0.48, 0.55], [0.54, 0.90], [0.36, 1.00], [0.10, 0.90]]],
    K: [[[0.06, 1.02], [0.10, 0.00]], [[0.64, 0.00], [0.12, 0.52], [0.24, 0.44], [0.64, 1.02]]],
    B: [[[0.08, 1.00], [0.10, 0.00], [0.36, 0.05], [0.42, 0.26], [0.30, 0.46], [0.10, 0.48], [0.42, 0.52], [0.50, 0.78], [0.34, 0.99], [0.08, 1.00]]],
    Z: [[[0.06, 0.02], [0.62, 0.02], [0.09, 0.98], [0.62, 0.98]]],
    2: [[[0.08, 0.16], [0.22, 0.02], [0.44, 0.08], [0.46, 0.38], [0.18, 0.68], [0.09, 1.00], [0.62, 1.02]]],
    4: [[[0.46, 0.00], [0.08, 0.62], [0.64, 0.60]], [[0.46, 0.00], [0.44, 1.02]]],
    7: [[[0.06, 0.00], [0.62, 0.00], [0.24, 1.02]]]
  };

  // Gaussiana grosseira em [-1, 1], densa no centro.
  function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; }

  // Um carimbo de spray: núcleo no centro + gotas esparsas além do raio.
  // alphaK esmaece a palavra inteira (parede de fundo, não competir com texto).
  function stamp(ctx, x, y, r, strength, alphaK) {
    var tries = Math.round(55 * strength * (0.4 + 0.6 * alphaK));
    for (var i = 0; i < tries; i++) {
      var over = Math.random() < 0.14;
      var rad = over ? r * (1.6 + Math.random() * 1.4) : r;
      var dx = gauss() * rad;
      var dy = gauss() * rad;
      var d2 = (dx * dx + dy * dy) / (r * r);
      if (Math.random() > Math.exp(-d2 * 1.6)) continue;
      var c = PALETTE[(Math.random() * PALETTE.length) | 0];
      var a = (over ? 0.16 : 0.25 + Math.random() * 0.5) * alphaK;
      ctx.fillStyle = 'rgba(' + c + ',' + a.toFixed(2) + ')';
      var s = 0.8 + Math.random() * 1.7;
      ctx.fillRect(x + dx, y + dy, s, s);
    }
  }

  // Amostra qualquer caminho a cada STEP px (índice * STEP = distância).
  function resample(pts, step) {
    var out = [pts[0]], a = pts[0], carry = 0;
    for (var i = 1; i < pts.length; i++) {
      var b = pts[i], seg = Math.hypot(b.x - a.x, b.y - a.y);
      while (carry + seg >= step && seg > 0) {
        var need = step - carry, t = need / seg;
        var q = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
        out.push(q);
        seg -= need; a = q; carry = 0;
      }
      carry += seg; a = b;
    }
    out.push(pts[pts.length - 1]);
    return out;
  }

  // Perfil suave de marca em marca (a cada ~38 pontos): usado pro
  // "distância da lata" e pro wobble de mão ao longo do traço.
  function makeProfile(n, lo, hi) {
    var step = 38, marks = [], i;
    for (i = 0; i <= Math.ceil(n / step); i++) marks.push(lo + Math.random() * (hi - lo));
    var prof = new Array(n);
    for (i = 0; i < n; i++) {
      var fi = i / step, ii = Math.floor(fi), fr = fi - ii;
      var a = marks[ii], b = marks[Math.min(marks.length - 1, ii + 1)];
      var t = fr * fr * (3 - 2 * fr);
      prof[i] = a + (b - a) * t;
    }
    return prof;
  }

  /* --- Palavra -> traços em px ------------------------------------------
     Letras do contorno viram pontos no mundo (posição + rotação + escala),
     reamostrados a cada STEP px, com wobble de mão somado depois — a linha
     treme como rabisco de parede, não como fonte. */
  function wordStrokes(word, x, y, size, angle, alphaK) {
    var n = word.length;
    var width = ADV * (n - 1) + 0.66;
    var cos = Math.cos(angle), sin = Math.sin(angle);
    var strokes = [];

    for (var li = 0; li < n; li++) {
      var glyph = LETTERS[word.charAt(li)];
      if (!glyph) continue;
      for (var si = 0; si < glyph.length; si++) {
        var raw = glyph[si].map(function (p) {
          var px = (li * ADV + p[0] - width / 2) * size;
          var py = (p[1] - 0.5) * size;
          return { x: x + px * cos - py * sin, y: y + px * sin + py * cos };
        });
        var pts = resample(raw, STEP);
        var wobX = makeProfile(pts.length, -size * 0.035, size * 0.035);
        var wobY = makeProfile(pts.length, -size * 0.035, size * 0.035);
        for (var i = 0; i < pts.length; i++) { pts[i].x += wobX[i]; pts[i].y += wobY[i]; }
        strokes.push({
          pts: pts,
          len: (pts.length - 1) * STEP,
          r: Math.max(2.2, size * 0.11),
          profile: makeProfile(pts.length, 0.55, 1.9),
          speed: clamp(size * rnd(11, 17), 380, 1500)
        });
      }
    }

    // Gotejo descendo do fim do último traço (às vezes a tinta escorre).
    if (strokes.length && Math.random() < 0.3) {
      var last = strokes[strokes.length - 1];
      var p0 = last.pts[last.pts.length - 1];
      var dLen = size * rnd(0.2, 0.55);
      var m = Math.max(2, Math.ceil(dLen / STEP));
      var drip = [];
      for (var d = 0; d <= m; d++) drip.push({ x: p0.x, y: p0.y + (d / m) * dLen });
      var pts = resample(drip, STEP);
      var drift = makeProfile(pts.length, -1.2, 1.2);
      for (var i = 0; i < pts.length; i++) pts[i].x += drift[i];
      strokes.push({
        pts: pts,
        len: (pts.length - 1) * STEP,
        r: Math.max(1.2, last.r * 0.35),
        profile: makeProfile(pts.length, 0.4, 1.0),
        speed: clamp(size * 2.6, 90, 400)
      });
    }

    return { strokes: strokes, alphaK: alphaK };
  }

  /* --- Zonas (uma por seção) -------------------------------------------- */

  // Palavras editáveis no NK EDITOR (localStorage nkportfolio-spray).
  // Só letras que LETTERS sabe desenhar; inválidas caem pro padrão.
  var SPRAY_GLYPHS = 'BKNOSVWZ247';
  function cleanWords(list, def) {
    if (!Array.isArray(list)) return def;
    var out = list.map(function (w) {
      return String(w || '').toUpperCase().split('').filter(function (c) {
        return SPRAY_GLYPHS.indexOf(c) >= 0;
      }).join('');
    }).filter(Boolean);
    return out.length ? out : def;
  }
  var sprayCfg = { topo: ['NOWSK'], estudio: ['NOVO', '247'], dev: ['BBZ', 'NK'] };
  try {
    var baseSpray = window.NK_SITE_CONFIG && window.NK_SITE_CONFIG.spray;
    if (baseSpray) {
      sprayCfg.topo = cleanWords(baseSpray.topo, sprayCfg.topo);
      sprayCfg.estudio = cleanWords(baseSpray.estudio, sprayCfg.estudio);
      sprayCfg.dev = cleanWords(baseSpray.dev, sprayCfg.dev);
    }
  } catch (e) { /* sem base exportada */ }
  try {
    var savedSpray = JSON.parse(localStorage.getItem('nkportfolio-spray'));
    if (savedSpray) {
      sprayCfg.topo = cleanWords(savedSpray.topo, sprayCfg.topo);
      sprayCfg.estudio = cleanWords(savedSpray.estudio, sprayCfg.estudio);
      sprayCfg.dev = cleanWords(savedSpray.dev, sprayCfg.dev);
    }
  } catch (e) { /* localStorage indisponível: padrão */ }

  // Cada zona: seção-alvo, palavras da zona e layout de parede.
  var ZONES = [
    {
      // Biografia (topo): a assinatura — 1 palavra por ciclo (padrão NOWSK).
      section: '#biografia',
      single: true,          // 1 palavra por parede
      words: sprayCfg.topo,
      alphaK: [0.5, 0.85],
      size: [54, 110],       // assinatura grande, de quem assina a parede
      // A assinatura mora na PRIMEIRA TELA (hero), não na seção inteira:
      // o host pode ter milhares de px de altura, então o sorteio é
      // limitado à janela visível do topo.
      place: function (W, H) {
        var Hv = Math.min(H, window.innerHeight || 800);
        return { x: W * rnd(0.28, 0.74), y: Hv * rnd(0.55, 0.88), angle: (Math.random() - 0.5) * 0.5 };
      }
    },
    {
      // 04 — Estúdio (padrão NOVO e 247).
      section: '.studio-note',
      words: sprayCfg.estudio,
      alphaK: [0.30, 0.62],
      size: [22, 56],
      grid: { cols: 3, rows: 2, chance: 0.62 }
    },
    {
      // 05 — Desenvolvimento (padrão BBZ e NK).
      section: '.dev-strip',
      words: sprayCfg.dev,
      alphaK: [0.30, 0.62],
      size: [22, 56],
      grid: { cols: 3, rows: 2, chance: 0.62 }
    }
  ];

  function makeZone(cfg) {
    var host = document.querySelector(cfg.section);
    if (!host) return null;
    // position:relative garante que o canvas absoluto role junto com a seção.
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';

    var box = document.createElement('div');
    box.className = 'metal-graffiti';
    box.setAttribute('aria-hidden', 'true');
    host.appendChild(box);

    var canvas = document.createElement('canvas');
    box.appendChild(canvas);
    var ctx = canvas.getContext('2d');

    var z = {
      cfg: cfg, host: host, box: box, canvas: canvas, ctx: ctx,
      W: 0, H: 0, jobs: [], ji: 0, phase: 'draw', phaseT: 0,
      writer: { job: null, si: 0, dist: 0, pen: 200 + Math.random() * 500 },
      visible: true, enabled: METAL_ON
    };

    z.build = function () {
      z.W = host.clientWidth; z.H = host.clientHeight;
      if (!z.W || !z.H) return;
      canvas.width = Math.round(z.W * DPR);
      canvas.height = Math.round(z.H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, z.W, z.H);

      var ks = clamp(z.W / 1400, 0.7, 1.15);
      var jobs = [];

      if (cfg.single) {
        // A assinatura: uma palavra só, posição sorteada no sortear do ciclo.
        var p = cfg.place(z.W, z.H);
        jobs.push(wordStrokes(cfg.words[0], p.x, p.y, rnd(cfg.size[0], cfg.size[1]) * ks, p.angle, rnd(cfg.alphaK[0], cfg.alphaK[1])));
      } else {
        // Grade frouxa de células: cada célula pode (ou não) receber uma tag.
        var g = cfg.grid;
        var cols = Math.max(2, Math.round(z.W / 320));
        var rows = Math.max(1, Math.round(z.H / 190));
        for (var r = 0; r < rows; r++) {
          for (var c = 0; c < cols; c++) {
            if (Math.random() > g.chance) continue;
            var mx = (c + 0.25 + Math.random() * 0.5) / cols;
            var my = (r + 0.28 + Math.random() * 0.44) / rows;
            jobs.push(wordStrokes(
              pick(cfg.words),
              mx * z.W, my * z.H,
              rnd(cfg.size[0], cfg.size[1]) * ks,
              (Math.random() - 0.5) * 0.7,
              rnd(cfg.alphaK[0], cfg.alphaK[1])
            ));
          }
        }
        // Ordem de pixação espalhada, não linha por linha.
        jobs.sort(function () { return Math.random() - 0.5; });
      }

      z.jobs = jobs;
      z.ji = 0;
      z.phase = 'draw';
      z.phaseT = 0;
      z.writer = { job: null, si: 0, dist: 0, pen: 200 + Math.random() * 500 };
    };

    z.drawAll = function () {
      z.jobs.forEach(function (job) {
        job.strokes.forEach(function (st) {
          st.pts.forEach(function (p, i) {
            var f = st.profile[i];
            stamp(ctx, p.x, p.y, st.r * f, Math.min(1.6, Math.pow(f, -1.1)), job.alphaK);
          });
        });
      });
    };

    z.advance = function (dtMs) {
      var dt = dtMs / 1000;
      var w = z.writer;
      if (z.phase === 'draw') {
        if (w.pen > 0) { w.pen -= dtMs; return; }
        if (!w.job) {
          if (z.ji < z.jobs.length) {
            w.job = z.jobs[z.ji++];
            w.si = 0; w.dist = 0;
            w.pen = 60 + Math.random() * 160; // lata chegando na parede
          } else {
            z.phase = 'hold'; z.phaseT = 0;
            return;
          }
        }
        var st = w.job.strokes[w.si];
        var i0 = Math.floor(w.dist / STEP);
        w.dist += st.speed * dt;
        var i1 = Math.min(st.pts.length - 1, Math.floor(w.dist / STEP));
        for (var i = i0; i <= i1; i++) {
          var f = st.profile[i];
          stamp(ctx, st.pts[i].x, st.pts[i].y, st.r * f, Math.min(1.6, Math.pow(f, -1.1)), w.job.alphaK);
        }
        if (w.dist >= st.len) {
          w.si++; w.dist = 0;
          if (w.si >= w.job.strokes.length) { w.job = null; w.pen = 90 + Math.random() * 200; }
          else w.pen = 30 + Math.random() * 70; // lata levantando pro próximo traço
        }
      } else if (z.phase === 'hold') {
        z.phaseT += dtMs;
        if (z.phaseT >= HOLD) { z.phase = 'fade'; z.phaseT = 0; }
      } else {
        z.phaseT += dtMs;
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = 'rgba(0,0,0,' + Math.min(0.2, dtMs / FADE).toFixed(3) + ')';
        ctx.fillRect(0, 0, z.W, z.H);
        ctx.globalCompositeOperation = 'source-over';
        if (z.phaseT >= FADE) z.build();
      }
    };

    z.build();
    return z;
  }

  var zones = [];
  ZONES.forEach(function (cfg) {
    var z = makeZone(cfg);
    if (z) zones.push(z);
  });
  zones.forEach(function (z) { z.box.style.display = z.enabled ? '' : 'none'; });
  if (!zones.length) return;

  if (reduce) {
    zones.forEach(function (z) { z.drawAll(); });
    return;
  }

  // Só pinta a zona que está (ou quase) na tela.
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        zones.forEach(function (z) { if (z.host === e.target) z.visible = e.isIntersecting; });
      });
    }, { rootMargin: '120px' });
    zones.forEach(function (z) { io.observe(z.host); });
  }

  var last = performance.now();
  function loop(now) {
    var dt = Math.max(0, Math.min(50, now - last)); // 1º frame: timestamp do rAF pode vir antes do performance.now()
    last = now;
    zones.forEach(function (z) { if (z.visible && z.enabled && z.W) z.advance(dt); });
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      zones.forEach(function (z) {
        z.build();
        if (reduce) z.drawAll();
      });
    }, 180);
  });
})();
