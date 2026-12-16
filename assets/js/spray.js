/* Spray vermelho — joaoimmianowsky.github.io (arte bruta, não as linhas retas
   do pages.dev). O spray simula a ferramenta do Photoshop com blur mínimo:
   pontos nítidos, núcleo denso e overspray esparso ao redor.
   Em tempo real ele desenha, nesta ordem:
     1. fluxos curvilíneos (topo da Biografia e bordas da timeline);
     2. respingos de tinta ao longo dos fluxos;
     3. a carinha bad boy: curva do sorriso -> 2 pontos de spray pros olhos
        -> 2 traços de sobrancelha inclinados pra dentro (atitude bad boy).
   Ciclo: desenha, segura, apaga e redesenha com outro grão de tinta.
   prefers-reduced-motion: desenha tudo parado, uma única vez. */
(function () {
  'use strict';

  var boxes = document.querySelectorAll('.bio-spray');
  if (!boxes.length) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  var STEP = 4;               // px entre carimbos ao longo de um traço
  var HOLD = 2600;            // ms segurando o desenho pronto
  var FADE = 1300;            // ms apagando antes de redesenhar
  var PALETTE = ['225,6,0', '204,4,0', '238,32,16', '180,2,0'];

  function mulberry32(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Gaussiana grosseira em [-1, 1], densa no centro.
  function gauss(rnd) { return (rnd() + rnd() + rnd() - 1.5) / 1.5; }

  // Um carimbo de spray: núcleo no centro + gotas esparsas além do raio.
  function stamp(ctx, x, y, r, strength) {
    var tries = Math.round(55 * strength);
    for (var i = 0; i < tries; i++) {
      var over = Math.random() < 0.14;
      var rad = over ? r * (1.6 + Math.random() * 1.4) : r;
      var dx = gauss(Math.random) * rad;
      var dy = gauss(Math.random) * rad;
      var d2 = (dx * dx + dy * dy) / (r * r);
      if (Math.random() > Math.exp(-d2 * 1.6)) continue;
      var c = PALETTE[(Math.random() * PALETTE.length) | 0];
      var a = over ? 0.16 : 0.25 + Math.random() * 0.5;
      ctx.fillStyle = 'rgba(' + c + ',' + a.toFixed(2) + ')';
      var s = 0.8 + Math.random() * 1.7;
      ctx.fillRect(x + dx, y + dy, s, s);
    }
  }

  // Catmull-Rom: curva suave pelos pontos de controle, bem amostrada.
  function spline(pts, per) {
    var out = [];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[Math.max(0, i - 1)], p1 = pts[i];
      var p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (var j = 0; j < per; j++) {
        var t = j / per, t2 = t * t, t3 = t2 * t;
        out.push({
          x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
          y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3)
        });
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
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

  // Perfil de "distância da lata" ao longo do traço: marcas aleatórias a
  // cada ~150px, interpoladas suaves. Lata longe = perfil alto (raio
  // maior, tinta mais rala); lata perto = perfil baixo (raio menor,
  // núcleo denso) — como quem pixa afastando e achegando a lata.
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

  // Girar um ponto em volta do centro (rosto inclinado na diagonal).
  function tilt(p, cx, cy, ang) {
    var dx = p.x - cx, dy = p.y - cy, c = Math.cos(ang), s = Math.sin(ang);
    return { x: cx + dx * c - dy * s, y: cy + dx * s + dy * c };
  }

  function trace(norm, W, H, r, speed) {
    var px = norm.map(function (n) { return { x: n[0] * W, y: n[1] * H }; });
    var pts = resample(spline(px, 24), STEP);
    return { type: 'trace', pts: pts, r: r, speed: speed, len: (pts.length - 1) * STEP, profile: makeProfile(pts.length, 0.62, 1.57) };
  }

  function tracePx(dense, r, speed, lo, hi) {
    var pts = resample(dense, STEP);
    return { type: 'trace', pts: pts, r: r, speed: speed, len: (pts.length - 1) * STEP, profile: makeProfile(pts.length, lo || 0.6, hi || 1.6) };
  }

  function dot(x, y, r) {
    return { type: 'dot', x: x, y: y, r: r, dur: 0.5, n: 0 };
  }

  // Respingo: núcleo denso + gotas ejetadas em todas as direções;
  // revela do centro pra fora, como tinta batendo na parede.
  function splatter(x, y, seed, scale) {
    var rnd = mulberry32(seed), drops = [], i;
    for (i = 0; i < 46; i++) {
      drops.push({ x: x + gauss(rnd) * 9 * scale, y: y + gauss(rnd) * 9 * scale, s: 0.8 + rnd() * 2.2, a: 0.3 + rnd() * 0.65 });
    }
    for (i = 0; i < 64; i++) {
      var ang = rnd() * Math.PI * 2;
      var dist = Math.pow(rnd(), 1.7) * 95 * scale + 8 * scale;
      drops.push({ x: x + Math.cos(ang) * dist, y: y + Math.sin(ang) * dist, s: 0.7 + rnd() * 1.8, a: 0.15 + rnd() * 0.55 });
    }
    drops.sort(function (p, q) {
      var dp = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
      var dq = (q.x - x) * (q.x - x) + (q.y - y) * (q.y - y);
      return dp - dq;
    });
    return { type: 'splatter', drops: drops, dur: 0.7, drawn: 0 };
  }

  function drawDrops(ctx, st, frac) {
    var n = Math.floor(st.drops.length * frac);
    var c = PALETTE[(Math.random() * PALETTE.length) | 0];
    for (var i = st.drawn; i < n; i++) {
      var d = st.drops[i];
      ctx.fillStyle = 'rgba(' + c + ',' + d.a.toFixed(2) + ')';
      ctx.fillRect(d.x, d.y, d.s, d.s);
    }
    st.drawn = n;
  }

  /* --- Roteiros -------------------------------------------------------- */

  function heroStrokes(W, H, seed) {
    var k = Math.max(0.55, Math.min(1.15, W / 1200));
    var s = [];
    // Fluxos curvilíneos serpenteando atrás do título.
    s.push(trace([[0.10, -0.06], [0.32, 0.16], [0.26, 0.40], [0.44, 0.60], [0.38, 0.84], [0.52, 1.06]], W, H, 15 * k, 540));
    s.push(splatter(0.36 * W, 0.34 * H, seed, k));
    s.push(trace([[0.00, 0.34], [0.22, 0.48], [0.16, 0.68], [0.34, 0.86], [0.28, 1.08]], W, H, 10 * k, 480));
    s.push(splatter(0.20 * W, 0.72 * H, seed + 31, k));
    s.push(trace([[1.06, 0.06], [0.94, 0.22], [0.97, 0.44], [0.86, 0.62], [0.90, 0.84], [0.78, 1.06]], W, H, 12 * k, 500));
    s.push(splatter(0.68 * W, 0.58 * H, seed + 57, k));

    // A carinha bad boy, desenhada na hora pelo spray.
    var cx = W * (W < 640 ? 0.72 : 0.80), cy = H * (W < 640 ? 0.46 : 0.50);
    var R = Math.max(52, Math.min(100, Math.min(W, H) * 0.16));

    // Rosto inteiro inclinado na diagonal (cabeça tombada, atitude bad boy).
    var TILT = -0.20;

    // 1) curva do sorriso — com a variação de distância da lata mais solta
    var smile = [];
    for (var i = 0; i <= 40; i++) {
      var ang = (20 + 140 * (i / 40)) * Math.PI / 180;
      smile.push(tilt({ x: cx + Math.cos(ang) * R * 0.60, y: cy - R * 0.05 + Math.sin(ang) * R * 0.60 * 0.72 }, cx, cy, TILT));
    }
    s.push(tracePx(smile, 9 * k, 300, 0.48, 1.9));

    // 2) dois pontos de spray pros olhos
    var eL = tilt({ x: cx - R * 0.32, y: cy - R * 0.14 }, cx, cy, TILT);
    var eR = tilt({ x: cx + R * 0.32, y: cy - R * 0.14 }, cx, cy, TILT);
    s.push(dot(eL.x, eL.y, 8 * k));
    s.push(dot(eR.x, eR.y, 8 * k));

    // 3) sobrancelhas inclinadas pra dentro = expressão bad boy
    s.push(tracePx(spline([
      tilt({ x: cx - R * 0.64, y: cy - R * 0.52 }, cx, cy, TILT),
      tilt({ x: cx - R * 0.42, y: cy - R * 0.44 }, cx, cy, TILT),
      tilt({ x: cx - R * 0.17, y: cy - R * 0.31 }, cx, cy, TILT)
    ], 16), 10 * k, 280, 0.6, 1.65));
    s.push(tracePx(spline([
      tilt({ x: cx + R * 0.64, y: cy - R * 0.52 }, cx, cy, TILT),
      tilt({ x: cx + R * 0.42, y: cy - R * 0.44 }, cx, cy, TILT),
      tilt({ x: cx + R * 0.17, y: cy - R * 0.31 }, cx, cy, TILT)
    ], 16), 10 * k, 280, 0.6, 1.65));

    return s;
  }

  function timelineStrokes(W, H, seed) {
    var k = Math.max(0.55, Math.min(1.15, W / 1200));
    return [
      trace([[0.93, -0.03], [0.83, 0.24], [0.91, 0.48], [0.81, 0.74], [0.89, 1.03]], W, H, 13 * k, 620),
      splatter(0.86 * W, 0.34 * H, seed, k),
      trace([[0.05, 0.04], [0.14, 0.28], [0.06, 0.54], [0.15, 0.80], [0.08, 1.05]], W, H, 9 * k, 560),
      splatter(0.11 * W, 0.52 * H, seed + 41, k),
      trace([[0.56, -0.02], [0.47, 0.26], [0.58, 0.52], [0.49, 0.78], [0.57, 1.03]], W, H, 6.5 * k, 640),
      splatter(0.54 * W, 0.66 * H, seed + 83, k)
    ];
  }

  /* --- Motor ----------------------------------------------------------- */

  function makeEngine(box) {
    var canvas = document.createElement('canvas');
    box.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    var timeline = box.classList.contains('bio-spray--timeline');
    var eng = {
      box: box, canvas: canvas, ctx: ctx, W: 0, H: 0,
      strokes: [], seg: 0, dist: 0, segTime: 0,
      phase: 'draw', phaseT: 0, visible: true, seed: 7
    };

    function next() { eng.seg++; eng.dist = 0; eng.segTime = 0; }

    eng.build = function () {
      eng.W = box.clientWidth; eng.H = box.clientHeight;
      if (!eng.W || !eng.H) return;
      canvas.width = Math.round(eng.W * DPR);
      canvas.height = Math.round(eng.H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, eng.W, eng.H);
      eng.strokes = timeline ? timelineStrokes(eng.W, eng.H, eng.seed) : heroStrokes(eng.W, eng.H, eng.seed);
      eng.seg = 0; eng.dist = 0; eng.segTime = 0; eng.phase = 'draw'; eng.phaseT = 0;
    };

    eng.drawAll = function () {
      eng.strokes.forEach(function (st) {
        if (st.type === 'trace') {
          st.pts.forEach(function (p, i) {
            var f = st.profile ? st.profile[i] : 1;
            stamp(ctx, p.x, p.y, st.r * f, Math.min(1.35, Math.pow(f, -0.75)));
          });
        } else if (st.type === 'dot') {
          for (var i = 0; i < 26; i++) stamp(ctx, st.x, st.y, st.r, 0.8);
        } else {
          drawDrops(ctx, st, 1);
        }
      });
    };

    eng.advance = function (dtMs) {
      var dt = dtMs / 1000;
      if (eng.phase === 'draw') {
        var st = eng.strokes[eng.seg];
        if (!st) { eng.phase = 'hold'; eng.phaseT = 0; return; }
        if (st.type === 'trace') {
          var from = eng.dist;
          eng.dist += st.speed * dt;
          var i1 = Math.min(st.pts.length - 1, Math.floor(eng.dist / STEP));
          for (var i = Math.max(0, Math.floor(from / STEP)); i <= i1; i++) {
            var f = st.profile ? st.profile[i] : 1;
            stamp(ctx, st.pts[i].x, st.pts[i].y, st.r * f, Math.min(1.35, Math.pow(f, -0.75)));
          }
          if (eng.dist >= st.len) next();
        } else if (st.type === 'dot') {
          eng.segTime += dt;
          var want = Math.floor(eng.segTime / 0.028);
          while (st.n < want) { stamp(ctx, st.x, st.y, st.r, 0.8); st.n++; }
          if (eng.segTime >= st.dur) next();
        } else {
          eng.segTime += dt;
          drawDrops(ctx, st, Math.min(1, eng.segTime / st.dur));
          if (eng.segTime >= st.dur) next();
        }
      } else if (eng.phase === 'hold') {
        eng.phaseT += dtMs;
        if (eng.phaseT >= HOLD) { eng.phase = 'fade'; eng.phaseT = 0; }
      } else {
        eng.phaseT += dtMs;
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = 'rgba(0,0,0,' + Math.min(0.2, dtMs / FADE).toFixed(3) + ')';
        ctx.fillRect(0, 0, eng.W, eng.H);
        ctx.globalCompositeOperation = 'source-over';
        if (eng.phaseT >= FADE) { eng.seed += 13; eng.build(); }
      }
    };

    return eng;
  }

  var engines = Array.prototype.map.call(boxes, makeEngine);
  engines.forEach(function (eng) { eng.build(); });

  if (reduce) {
    engines.forEach(function (eng) { eng.drawAll(); });
    return;
  }

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        engines.forEach(function (eng) { if (eng.box === e.target) eng.visible = e.isIntersecting; });
      });
    }, { threshold: 0 });
    engines.forEach(function (eng) { io.observe(eng.box); });
  }

  var last = performance.now();
  function loop(now) {
    var dt = Math.max(0, Math.min(50, now - last)); // 1º frame: timestamp do rAF pode vir antes do performance.now()
    last = now;
    engines.forEach(function (eng) { if (eng.visible && eng.W) eng.advance(dt); });
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      engines.forEach(function (eng) { eng.build(); });
    }, 180);
  });
})();
