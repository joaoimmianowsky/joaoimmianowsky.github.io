/* Spray vermelho — joaoimmianowsky.github.io (arte bruta, não as linhas retas
   do pages.dev). O spray simula a ferramenta do Photoshop com blur mínimo:
   pontos nítidos, núcleo denso e overspray esparso ao redor.
   Dois palcos, ciclo: desenha, segura, apaga e redesenha com outro grão:
     - TOPO da Biografia: uma linha HORIZONTAL aleatória atravessa a tela
       e PINTA uma esfera branca 3D girando no centro — a tinta fica fixa
       na malha (textura esférica persistente) e gira junto;
     - TIMELINE: fluxos curvilíneos serpenteando pelas bordas + respingos.
   A expansão máxima do pincel (raio do carimbo) é limitada por sessão
   (NK EDITOR > Cores: redTop/redTl em nkportfolio-colors).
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
  // Cor do spray editável no NK EDITOR (localStorage nkportfolio-colors.red).
  // A paleta é derivada da cor-base escolhida; NKSprayRed.set troca ao vivo.
  function sprayHexToRgb(hex) {
    var n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function sprayShade(c, f) {
    return c.map(function (v) { return Math.min(255, Math.round(v * f)); }).join(',');
  }
  function buildSprayPalette(hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex || '')) hex = '#e10600';
    var c = sprayHexToRgb(hex);
    return [sprayShade(c, 1), sprayShade(c, 0.88), sprayShade(c, 1.12), sprayShade(c, 0.72)];
  }
  function storedSprayHex() {
    try {
      var saved = JSON.parse(localStorage.getItem('nkportfolio-colors'));
      if (saved && /^#[0-9a-f]{6}$/i.test(saved.red || '')) return saved.red;
    } catch (e) { /* sem localStorage: usa a base exportada */ }
    var base = window.NK_SITE_CONFIG && window.NK_SITE_CONFIG.colors;
    return base && base.red;
  }
  var PALETTE = buildSprayPalette(storedSprayHex());
  // Expansão máxima do pincel por sessão (raio do carimbo), editável no painel.
  function clampMax(v, def) {
    return (typeof v === 'number' && isFinite(v)) ? Math.min(240, Math.max(4, v)) : def;
  }
  function storedRedMax(key, def) {
    try {
      var saved = JSON.parse(localStorage.getItem('nkportfolio-colors'));
      if (saved && typeof saved[key] === 'number') return clampMax(saved[key], def);
    } catch (e) { /* sem localStorage: usa a base exportada */ }
    var base = window.NK_SITE_CONFIG && window.NK_SITE_CONFIG.colors;
    return clampMax(base && base[key], def);
  }
  var RED_MAX_TOP = storedRedMax('redTop', 24);
  var RED_MAX_TL = storedRedMax('redTl', 28);
  function storedSphereX() {
    var v = null;
    try {
      var s = JSON.parse(localStorage.getItem('nkportfolio-colors'));
      if (s && typeof s.sphereX === 'number' && isFinite(s.sphereX)) v = s.sphereX;
    } catch (e) { /* usa a base exportada */ }
    if (v === null) {
      var b = window.NK_SITE_CONFIG && window.NK_SITE_CONFIG.colors;
      if (b && typeof b.sphereX === 'number' && isFinite(b.sphereX)) v = b.sphereX;
    }
    return (typeof v === 'number' && isFinite(v)) ? Math.min(85, Math.max(15, v)) : 50;
  }
  var SPHERE_X = storedSphereX();
  function storedSphereY() {
    var v = null;
    try {
      var s = JSON.parse(localStorage.getItem('nkportfolio-colors'));
      if (s && typeof s.sphereY === 'number' && isFinite(s.sphereY)) v = s.sphereY;
    } catch (e) { /* usa a base exportada */ }
    if (v === null) {
      var b = window.NK_SITE_CONFIG && window.NK_SITE_CONFIG.colors;
      if (b && typeof b.sphereY === 'number' && isFinite(b.sphereY)) v = b.sphereY;
    }
    return (typeof v === 'number' && isFinite(v)) ? Math.min(78, Math.max(12, v)) : 30;
  }
  var SPHERE_Y = storedSphereY();
  // Expansão = distância da lata à parede: escala o raio linearmente e
  // reduz a concentração (menos carimbos por área) — longe = pincel
  // maior, tinta dispersa e fraca; perto = fino e concentrado.
  // Referências: topo 24 / timeline 28 = escala 1 (visual padrão).
  function sprayScale(maxExp, ref) { return clampMax(maxExp, ref) / ref; }
  function effRadius(baseR, f, maxExp, ref) {
    return Math.min(baseR * f * sprayScale(maxExp, ref), 280);
  }
  function effStrength(strength, maxExp, ref) {
    return strength * Math.pow(sprayScale(maxExp, ref), -0.35);
  }
  // Decimate da esfera: ligado, intensidade 0-100% (pico da pirâmide) e
  // velocidade do ciclo em segundos (ida-e-volta). Padrão: ligado, 100%, 12s.
  function storedDec() {
    var d = { on: true, int: 1, speed: 12, relax: 0 };
    var src = null;
    try { src = JSON.parse(localStorage.getItem('nkportfolio-colors')); } catch (e) {}
    if (!src) { var b = window.NK_SITE_CONFIG && window.NK_SITE_CONFIG.colors; src = b || {}; }
    if (typeof src.decOn === 'boolean') d.on = src.decOn;
    if (typeof src.decInt === 'number' && isFinite(src.decInt)) d.int = Math.min(100, Math.max(0, src.decInt)) / 100;
    if (typeof src.decSpeed === 'number' && isFinite(src.decSpeed)) d.speed = Math.min(30, Math.max(4, src.decSpeed));
    if (typeof src.decRelax === 'number' && isFinite(src.decRelax)) d.relax = Math.min(10, Math.max(0, src.decRelax));
    return d;
  }
  var DEC = storedDec();
  // Malha da esfera: polígonos (segmentos), smoothness (0=plano, 1=suave),
  // metallic (0-1) e tamanho (%). Padrão 96 / 0 / 0 / 100 = visual anterior.
  function storedSphereMat() {
    var d = { poly: 96, smooth: 0, metal: 0, size: 1, emissive: 0, emissiveRgb: [255, 68, 68] };
    var src = null;
    try { src = JSON.parse(localStorage.getItem('nkportfolio-colors')); } catch (e) {}
    if (!src) { var b = window.NK_SITE_CONFIG && window.NK_SITE_CONFIG.colors; src = b || {}; }
    if (typeof src.spherePoly === 'number' && isFinite(src.spherePoly)) d.poly = Math.min(96, Math.max(4, Math.round(src.spherePoly)));
    if (typeof src.sphereSmooth === 'number' && isFinite(src.sphereSmooth)) d.smooth = Math.min(100, Math.max(0, src.sphereSmooth)) / 100;
    if (typeof src.sphereMetal === 'number' && isFinite(src.sphereMetal)) d.metal = Math.min(100, Math.max(0, src.sphereMetal)) / 100;
    if (typeof src.sphereSize === 'number' && isFinite(src.sphereSize)) d.size = Math.min(200, Math.max(40, src.sphereSize)) / 100;
    if (typeof src.sphereEmissive === 'number' && isFinite(src.sphereEmissive)) d.emissive = Math.min(100, Math.max(0, src.sphereEmissive)) / 100;
    if (typeof src.sphereEmissiveColor === 'string' && /^#[0-9a-f]{6}$/i.test(src.sphereEmissiveColor)) {
      var en0 = parseInt(src.sphereEmissiveColor.slice(1), 16);
      d.emissiveRgb = [(en0 >> 16) & 255, (en0 >> 8) & 255, en0 & 255];
    }
    return d;
  }
  var SPHERE_MAT = storedSphereMat();
  window.NKSprayRed = {
    set: function (hex, maxTop, maxTl, sphereX, dec, sphere) {
      if (hex) PALETTE = buildSprayPalette(hex);
      var rebuildHero = false;
      if (typeof maxTop === 'number' && isFinite(maxTop)) {
        var nt = clampMax(maxTop, RED_MAX_TOP);
        if (nt !== RED_MAX_TOP) { RED_MAX_TOP = nt; rebuildHero = true; }
      }
      if (typeof maxTl === 'number' && isFinite(maxTl)) RED_MAX_TL = clampMax(maxTl, RED_MAX_TL);
      var posChanged = false;
      if (typeof sphereX === 'number' && isFinite(sphereX)) {
        var nv = Math.min(85, Math.max(15, sphereX));
        if (nv !== SPHERE_X) { SPHERE_X = nv; posChanged = true; }
      }
      if (rebuildHero) {
        engines.forEach(function (eng) { if (eng.cx !== undefined && eng.build) eng.build(); });
      }
      if (dec && typeof dec === 'object') {
        if (typeof dec.on === 'boolean') DEC.on = dec.on;
        if (typeof dec.intensity === 'number' && isFinite(dec.intensity)) DEC.int = Math.min(100, Math.max(0, dec.intensity)) / 100;
        if (typeof dec.speed === 'number' && isFinite(dec.speed)) DEC.speed = Math.min(30, Math.max(4, dec.speed));
        if (typeof dec.relax === 'number' && isFinite(dec.relax)) DEC.relax = Math.min(10, Math.max(0, dec.relax));
      }
      if (sphere && typeof sphere === 'object') {
        if (typeof sphere.poly === 'number' && isFinite(sphere.poly)) SPHERE_MAT.poly = Math.min(96, Math.max(4, Math.round(sphere.poly)));
        if (typeof sphere.smooth === 'number' && isFinite(sphere.smooth)) SPHERE_MAT.smooth = Math.min(100, Math.max(0, sphere.smooth)) / 100;
        if (typeof sphere.metal === 'number' && isFinite(sphere.metal)) SPHERE_MAT.metal = Math.min(100, Math.max(0, sphere.metal)) / 100;
        if (typeof sphere.size === 'number' && isFinite(sphere.size)) {
          var ns = Math.min(200, Math.max(40, sphere.size)) / 100;
          if (ns !== SPHERE_MAT.size) {
            SPHERE_MAT.size = ns;
            engines.forEach(function (eng) { if (eng.cx !== undefined && eng.build) eng.build(); });
          }
        }
        if (typeof sphere.emissive === 'number' && isFinite(sphere.emissive)) SPHERE_MAT.emissive = Math.min(100, Math.max(0, sphere.emissive)) / 100;
        if (typeof sphere.emissiveColor === 'string' && /^#[0-9a-f]{6}$/i.test(sphere.emissiveColor)) {
          var enn = parseInt(sphere.emissiveColor.slice(1), 16);
          SPHERE_MAT.emissiveRgb = [(enn >> 16) & 255, (enn >> 8) & 255, enn & 255];
        }
        if (typeof sphere.y === 'number' && isFinite(sphere.y)) {
          var ny2 = Math.min(78, Math.max(12, sphere.y));
          if (ny2 !== SPHERE_Y) { SPHERE_Y = ny2; posChanged = true; }
        }
        if (posChanged) {
          // Posição muda sem rebuild: só reposiciona o centro (textura/cache intactos)
          engines.forEach(function (eng) {
            if (eng.cx !== undefined) {
              eng.cx = eng.W * (SPHERE_X / 100);
              eng.cy = eng.H * (SPHERE_Y / 100);
            }
          });
        }
      }
    }
  };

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

  function trace(norm, W, H, r, speed) {
    var px = norm.map(function (n) { return { x: n[0] * W, y: n[1] * H }; });
    var pts = resample(spline(px, 24), STEP);
    return { type: 'trace', pts: pts, r: r, speed: speed, len: (pts.length - 1) * STEP, profile: makeProfile(pts.length, 0.5, 1.85) };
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

  // (O roteiro do topo — fluxos + carinha — foi removido a pedido;
  //  só a timeline abaixo é pixada agora.)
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

  /* --- Motor do topo: linha horizontal + esfera 3D girando (canvas 2D) ---
     A esfera é renderizada por amostragem de uma textura equiretangular
     persistente: o pincel carimba na textura (malha) quando cruza o disco,
     e a rotação só desloca a longitude amostrada — a tinta gira junto. */
  function makeHeroEngine(box) {
    var canvas = document.createElement('canvas');
    box.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    var TW = 1024, TH = 512;
    var tex = document.createElement('canvas');
    tex.width = TW; tex.height = TH;
    var texCtx = tex.getContext('2d');
    var texData = null, texFrame = 0;

    var eng = {
      box: box, canvas: canvas, ctx: ctx, W: 0, H: 0,
      visible: true, phase: 'draw', phaseT: 0,
      rot: 0.8, decClock: 0, brushX: -40, R: 150, cx: 0, cy: 0,
      lineCv: null, linePts: [], lineR: 10,
      sphereCv: null, sphereCtx: null, sphereImg: null, cache: null
    };

    function buildSphereCache() {
      var R = eng.R, half = R + 2, dprS = 1.5;
      var size = Math.ceil(half * 2), n = Math.ceil(size * dprS);
      var sc = document.createElement('canvas');
      sc.width = n; sc.height = n;
      var sctx = sc.getContext('2d');
      var count = n * n;
      var phiArr = new Float32Array(count), vArr = new Float32Array(count);
      var nxArr = new Float32Array(count), nyArr = new Float32Array(count), nzArr = new Float32Array(count);
      var inside = new Uint8Array(count);
      for (var py = 0; py < n; py++) {
        for (var px = 0; px < n; px++) {
          var idx = py * n + px;
          var nx = (px / dprS - half) / R, ny = (py / dprS - half) / R;
          var r2 = nx * nx + ny * ny;
          if (r2 >= 1) continue;
          var nz = Math.sqrt(1 - r2);
          phiArr[idx] = Math.atan2(nx, nz);
          var lat = Math.asin(Math.max(-1, Math.min(1, -ny)));
          vArr[idx] = (0.5 - lat / Math.PI) * TH;
          nxArr[idx] = nx; nyArr[idx] = ny; nzArr[idx] = nz;
          inside[idx] = 1;
        }
      }
      eng.sphereCv = sc;
      eng.sphereCtx = sctx;
      eng.sphereImg = sctx.createImageData(n, n);
      eng.cache = { phi: phiArr, v: vArr, nx: nxArr, ny: nyArr, nz: nzArr, inside: inside, n: n };
    }

    // Sombreamento: difuso base + especular metálico (metal 0-1).
    function shadeVal(nx, ny, nz) {
      var dot = Math.max(0, nx * -0.5 + ny * -0.6 + nz * 0.62);
      var diff = 0.62 + 0.45 * dot;
      var m = SPHERE_MAT.metal;
      if (m > 0) {
        diff = Math.min(1.15, diff * (1 - 0.38 * m) + Math.pow(dot, 18) * 0.9 * m);
      }
      return diff;
    }

    function renderSphere() {
      var c = eng.cache;
      if (!c || !eng.sphereImg) return;
      if (!texData) texData = texCtx.getImageData(0, 0, TW, TH);
      var td = texData.data, d = eng.sphereImg.data;
      var TAU = Math.PI * 2;
      var amt = 0;
      if (DEC.on && DEC.int > 0 && DEC.speed > 0) {
        // Ciclo = decimate (DEC.speed) + relax (DEC.relax segundos na forma
        // original lisa, se > 0). Sem relax, o piso de facetação impede o
        // flash da esfera lisa na virada do ciclo.
        var period = DEC.speed + (DEC.relax > 0 ? DEC.relax : 0);
        var tCyc = eng.decClock % period;
        if (DEC.relax > 0 && tCyc >= DEC.speed) {
          amt = 0; // descanso: forma original
        } else {
          var ph = tCyc / DEC.speed;
          var tri = ph < 0.5 ? ph * 2 : 2 - ph * 2;
          if (DEC.relax > 0) {
            amt = tri * DEC.int;
          } else {
            var amtFloor = Math.min(0.15, DEC.int * 0.6);
            amt = amtFloor + tri * (DEC.int - amtFloor);
          }
        }
      }
      if (amt <= 0.001 && SPHERE_MAT.poly >= 96) {
        for (var i0 = 0; i0 < c.n * c.n; i0++) {
          if (!c.inside[i0]) continue;
          var lam0 = c.phi[i0] - eng.rot;
          var u0 = Math.floor((((lam0 % TAU) + TAU) % TAU) / TAU * TW) % TW;
          var v0 = Math.min(TH - 1, Math.max(0, Math.floor(c.v[i0])));
          var ti0 = (v0 * TW + u0) * 4, o0 = i0 * 4;
          var ta0 = td[ti0 + 3] / 255, br0 = shadeVal(c.nx[i0], c.ny[i0], c.nz[i0]);
          d[o0] = 255 * br0 * (1 - ta0) + td[ti0] * br0 * ta0;
          d[o0 + 1] = 255 * br0 * (1 - ta0) + td[ti0 + 1] * br0 * ta0;
          d[o0 + 2] = 255 * br0 * (1 - ta0) + td[ti0 + 2] * br0 * ta0;
          d[o0 + 3] = 255;
          if (SPHERE_MAT.emissive > 0) {
            var EM0 = SPHERE_MAT.emissive;
            d[o0] = Math.min(255, d[o0] + SPHERE_MAT.emissiveRgb[0] * EM0);
            d[o0 + 1] = Math.min(255, d[o0 + 1] + SPHERE_MAT.emissiveRgb[1] * EM0);
            d[o0 + 2] = Math.min(255, d[o0 + 2] + SPHERE_MAT.emissiveRgb[2] * EM0);
          }
        }
      } else {
        // Facetado: quantiza (lon,lat) da malha em células; shading e
        // textura vêm do centro da faceta — silhueta vira poligono.
        var segLonBase = SPHERE_MAT.poly;
        var segLatBase = Math.max(2, Math.round(SPHERE_MAT.poly / 2));
        var segLon = Math.max(4, Math.round(segLonBase - (segLonBase - 4) * amt));
        var segLat = Math.max(2, Math.round(segLatBase - (segLatBase - 2) * amt));
        var segW = TAU / segLon, segH = Math.PI / segLat;
        var cellBright = new Float32Array(segLon * segLat);
        var cellU = new Int32Array(segLon * segLat);
        var cellV = new Int32Array(segLon * segLat);
        var cellVis = new Uint8Array(segLon * segLat);
        for (var clat = 0; clat < segLat; clat++) {
          for (var clon = 0; clon < segLon; clon++) {
            var lamC = -Math.PI + (clon + 0.5) * segW;
            var latC = Math.PI / 2 - (clat + 0.5) * segH;
            var phiS = lamC + eng.rot;
            var cosLat = Math.cos(latC), sinLat = Math.sin(latC);
            var nzC = cosLat * Math.cos(phiS);
            var ci = clat * segLon + clon;
            if (nzC <= 0) continue;
            var nxw = cosLat * Math.sin(phiS), nyw = -sinLat;
            var dotc = Math.max(0, nxw * -0.5 + nyw * -0.6 + nzC * 0.62);
            cellBright[ci] = shadeVal(nxw, nyw, nzC);
            cellU[ci] = Math.floor((((lamC % TAU) + TAU) % TAU) / TAU * TW) % TW;
            cellV[ci] = Math.min(TH - 1, Math.max(0, Math.floor((0.5 - latC / Math.PI) * TH)));
            cellVis[ci] = 1;
          }
        }
        for (var i1 = 0; i1 < c.n * c.n; i1++) {
          var o1 = i1 * 4;
          if (!c.inside[i1]) { d[o1 + 3] = 0; continue; }
          var lamN = ((c.phi[i1] - eng.rot + Math.PI) % TAU + TAU) % TAU - Math.PI;
          var clon1 = Math.min(segLon - 1, Math.floor((lamN + Math.PI) / segW));
          var lat1 = (0.5 - c.v[i1] / TH) * Math.PI;
          var clat1 = Math.min(segLat - 1, Math.max(0, Math.floor((Math.PI / 2 - lat1) / segH)));
          var ci1 = clat1 * segLon + clon1;
          if (!cellVis[ci1]) { d[o1 + 3] = 0; continue; }
          var ti1 = (cellV[ci1] * TW + cellU[ci1]) * 4;
          var ta1 = td[ti1 + 3] / 255;
          var sm1 = SPHERE_MAT.smooth;
          var br1 = sm1 > 0 ? cellBright[ci1] * (1 - sm1) + shadeVal(c.nx[i1], c.ny[i1], c.nz[i1]) * sm1 : cellBright[ci1];
          d[o1] = 255 * br1 * (1 - ta1) + td[ti1] * br1 * ta1;
          d[o1 + 1] = 255 * br1 * (1 - ta1) + td[ti1 + 1] * br1 * ta1;
          d[o1 + 2] = 255 * br1 * (1 - ta1) + td[ti1 + 2] * br1 * ta1;
          d[o1 + 3] = 255;
          if (SPHERE_MAT.emissive > 0) {
            var EM1 = SPHERE_MAT.emissive;
            d[o1] = Math.min(255, d[o1] + SPHERE_MAT.emissiveRgb[0] * EM1);
            d[o1 + 1] = Math.min(255, d[o1 + 1] + SPHERE_MAT.emissiveRgb[1] * EM1);
            d[o1 + 2] = Math.min(255, d[o1 + 2] + SPHERE_MAT.emissiveRgb[2] * EM1);
          }
        }
      }
      eng.sphereCtx.putImageData(eng.sphereImg, 0, 0);
    }

    function gaussR() { return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; }
    function stampTexAt(u, v, r) {
      var tries = Math.round(46 * Math.min(1.6, r / 8));
      for (var i = 0; i < tries; i++) {
        var over = Math.random() < 0.14;
        var rad = over ? r * (1.6 + Math.random() * 1.4) : r;
        var ox = gaussR() * rad, oy = gaussR() * rad;
        var d2 = (ox * ox + oy * oy) / (r * r);
        if (Math.random() > Math.exp(-d2 * 1.6)) continue;
        var cc = PALETTE[(Math.random() * PALETTE.length) | 0];
        var a = over ? 0.16 : 0.25 + Math.random() * 0.5;
        texCtx.fillStyle = 'rgba(' + cc + ',' + a.toFixed(2) + ')';
        var s = 0.8 + Math.random() * 1.7;
        var x = (u + ox) % TW; if (x < 0) x += TW;
        texCtx.fillRect(x, v + oy, s, s);
        if (x < r * 2) texCtx.fillRect(x + TW, v + oy, s, s);
        else if (x > TW - r * 2) texCtx.fillRect(x - TW, v + oy, s, s);
      }
      texData = null;
    }
    function stampTexture(sx, sy, rTex) {
      var dx = sx - eng.cx, dy = sy - eng.cy;
      if (dx * dx + dy * dy > eng.R * eng.R * 0.96) return;
      var nx = dx / eng.R, ny = dy / eng.R;
      var nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      var phi = Math.atan2(nx, nz);
      var lat = Math.asin(Math.max(-1, Math.min(1, -ny)));
      var lam = phi - eng.rot;
      var TAU = Math.PI * 2;
      var u = (((lam % TAU) + TAU) % TAU) / TAU * TW;
      var v = (0.5 - lat / Math.PI) * TH;
      stampTexAt(u, v, rTex);
    }

    function lineYAt(x) {
      var pts = eng.linePts;
      if (!pts.length) return eng.cy;
      if (x <= pts[0].x) return pts[0].y;
      for (var i = 1; i < pts.length; i++) {
        if (pts[i].x >= x) {
          var a = pts[i - 1], b = pts[i];
          var t = (x - a.x) / Math.max(1, b.x - a.x);
          return a.y + (b.y - a.y) * t;
        }
      }
      return pts[pts.length - 1].y;
    }

    eng.build = function () {
      eng.W = box.clientWidth; eng.H = box.clientHeight;
      if (!eng.W || !eng.H) return;
      canvas.width = Math.round(eng.W * DPR);
      canvas.height = Math.round(eng.H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      eng.R = Math.min(400, Math.max(105, Math.min(185, Math.min(eng.W, eng.H) * 0.21)) * SPHERE_MAT.size);
      eng.cx = eng.W * (SPHERE_X / 100);
      eng.cy = eng.H * (SPHERE_Y / 100); // padrão 30%: atrás da diagramação NOME1/NOME2
      buildSphereCache();
      var k = Math.max(0.55, Math.min(1.15, eng.W / 1200));
      var amp = Math.min(64, eng.H * 0.09);
      var ctrl = [];
      for (var x = -30; x <= eng.W + 30; x += 150 + Math.random() * 110) {
        ctrl.push({ x: x, y: eng.cy + (Math.random() - 0.5) * 2 * amp });
      }
      var sp = resample(spline(ctrl, 24), STEP);
      eng.linePts = sp;
      eng.lineR = 10 * k;
      var prof = makeProfile(sp.length, 0.6, 1.7);
      var lc = document.createElement('canvas');
      lc.width = canvas.width; lc.height = canvas.height;
      var lctx = lc.getContext('2d');
      lctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      sp.forEach(function (p, i) {
        var f = prof[i];
        stamp(lctx, p.x, p.y, effRadius(eng.lineR, f, RED_MAX_TOP, 24), Math.min(2.2, effStrength(Math.min(1.6, Math.pow(f, -1.1)), RED_MAX_TOP, 24)));
      });
      eng.lineCv = lc;
      eng.brushX = -40;
      eng.phase = 'draw';
      eng.phaseT = 0;
    };

    function render() {
      if (!eng.lineCv) return;
      ctx.clearRect(0, 0, eng.W, eng.H);
      var alpha = eng.phase === 'fade' ? Math.max(0, 1 - eng.phaseT / 1300) : 1;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, eng.phase === 'draw' ? Math.max(0, eng.brushX) : eng.W + 10, eng.H);
      ctx.clip();
      ctx.globalAlpha = alpha;
      ctx.drawImage(eng.lineCv, 0, 0, eng.W, eng.H);
      ctx.restore();
      ctx.globalAlpha = 1;
      // Esfera por cima da linha: o traço some atrás dela, mas a tinta
      // carimbada na textura aparece na FRENTE, no ponto de contato.
      renderSphere();
      if (eng.sphereCv) {
        ctx.drawImage(eng.sphereCv, eng.cx - eng.R - 2, eng.cy - eng.R - 2, eng.R * 2 + 4, eng.R * 2 + 4);
      }
      if (eng.phase === 'draw') {
        var by = lineYAt(eng.brushX);
        for (var i = 0; i < 3; i++) stamp(ctx, eng.brushX, by, effRadius(eng.lineR, 1, RED_MAX_TOP, 24), effStrength(0.9, RED_MAX_TOP, 24));
      }
    }

    eng.advance = function (dtMs) {
      var dt = dtMs / 1000;
      eng.rot += dt * 0.35;
      eng.decClock += dt;
      texCtx.globalCompositeOperation = 'destination-out';
      texCtx.fillStyle = 'rgba(0,0,0,0.00045)';
      texCtx.fillRect(0, 0, TW, TH);
      texCtx.globalCompositeOperation = 'source-over';
      texFrame++;
      if (texFrame % 30 === 0) texData = null;
      if (eng.phase === 'draw') {
        var prevX = eng.brushX;
        eng.brushX += 340 * dt;
        var steps = Math.max(1, Math.ceil((eng.brushX - prevX) / STEP));
        for (var s2 = 1; s2 <= steps; s2++) {
          var bx = prevX + (eng.brushX - prevX) * s2 / steps;
          stampTexture(bx, lineYAt(bx), effRadius(eng.lineR * 1.15, 1, RED_MAX_TOP, 24));
        }
        if (eng.brushX >= eng.W + 40) { eng.phase = 'hold'; eng.phaseT = 0; }
      } else if (eng.phase === 'hold') {
        eng.phaseT += dtMs;
        if (eng.phaseT >= 2600) { eng.phase = 'fade'; eng.phaseT = 0; }
      } else {
        eng.phaseT += dtMs;
        if (eng.phaseT >= 1300) { eng.build(); return; }
      }
      render();
    };

    eng.drawAll = function () {
      eng.phase = 'hold';
      eng.brushX = eng.W + 40;
      eng.rot = 0.8;
      render();
    };

    return eng;
  }

  /* --- Motor ----------------------------------------------------------- */

  function makeEngine(box) {
    var canvas = document.createElement('canvas');
    box.appendChild(canvas);
    var ctx = canvas.getContext('2d');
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
      eng.strokes = timelineStrokes(eng.W, eng.H, eng.seed);
      eng.seg = 0; eng.dist = 0; eng.segTime = 0; eng.phase = 'draw'; eng.phaseT = 0;
    };

    eng.drawAll = function () {
      eng.strokes.forEach(function (st) {
        if (st.type === 'trace') {
          st.pts.forEach(function (p, i) {
            var f = st.profile ? st.profile[i] : 1;
            stamp(ctx, p.x, p.y, effRadius(st.r, f, RED_MAX_TL, 28), Math.min(2.2, effStrength(Math.min(1.6, Math.pow(f, -1.1)), RED_MAX_TL, 28)));
          });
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
            stamp(ctx, st.pts[i].x, st.pts[i].y, effRadius(st.r, f, RED_MAX_TL, 28), Math.min(2.2, effStrength(Math.min(1.6, Math.pow(f, -1.1)), RED_MAX_TL, 28)));
          }
          if (eng.dist >= st.len) next();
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

  var engines = Array.prototype.map.call(boxes, function (box) {
    return box.classList.contains('bio-spray--timeline') ? makeEngine(box) : makeHeroEngine(box);
  });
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
