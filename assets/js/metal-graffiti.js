/* Spray metálico — joaoimmianowsky.github.io (parede pixada ao fundo)
   Desenha as tags NOVO · 247 · BBZ · NWSK em spray cinza-metálico,
   espalhadas aleatoriamente atrás do conteúdo (apenas onde não há texto,
   por ficar com z-index baixo e pointer-events none).
   Cada palavra recebe grão de spray ao redor, tamanho e rotação variados.
   Roda uma única vez; não anima, não consome CPU. */
(function () {
  'use strict';

  var WORDS = ['NOVO', '247', 'BBZ', 'NWSK'];
  var METAL = ['#9aa3ad', '#b8bcc2', '#d1d5da', '#8c939b', '#aab1b8'];

  var box = document.createElement('div');
  box.className = 'metal-graffiti';
  box.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(box, document.body.firstChild);

  var canvas = document.createElement('canvas');
  box.appendChild(canvas);
  var ctx = canvas.getContext('2d');

  function resize() {
    canvas.width = Math.round(window.innerWidth * (window.devicePixelRatio || 1));
    canvas.height = Math.round(window.innerHeight * (window.devicePixelRatio || 1));
    ctx.setTransform(window.devicePixelRatio || 1, 0, 0, window.devicePixelRatio || 1, 0, 0);
    draw();
  }

  function rnd(lo, hi) { return lo + Math.random() * (hi - lo); }
  function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }

  function sprayLetters(ctx, x, y, word, size, angle, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold ' + size + 'px Arial, sans-serif';

    // Espalho metálico ao redor da palavra (efeito de lata longe/perto)
    for (var i = 0; i < 45; i++) {
      var dx = (Math.random() - 0.5) * size * 2.4;
      var dy = (Math.random() - 0.5) * size * 2.4;
      var d2 = (dx * dx + dy * dy) / (size * size);
      if (Math.random() > Math.exp(-d2 * 1.4)) continue;
      ctx.fillStyle = pick(METAL);
      ctx.globalAlpha = alpha * (0.12 + Math.random() * 0.28);
      var s = 0.7 + Math.random() * 1.6;
      ctx.fillRect(dx, dy, s, s);
    }

    // Letra central metálica
    ctx.fillStyle = pick(METAL);
    ctx.globalAlpha = alpha * 0.85;
    ctx.fillText(word, 0, 0);

    // Borda metálica mais escura pra dar relevo
    ctx.strokeStyle = '#6e757d';
    ctx.lineWidth = size * 0.05;
    ctx.globalAlpha = alpha * 0.35;
    ctx.strokeText(word, 0, 0);
    ctx.restore();
  }

  function draw() {
    var W = canvas.width / (window.devicePixelRatio || 1);
    var H = canvas.height / (window.devicePixelRatio || 1);
    ctx.clearRect(0, 0, W, H);

    var cols = Math.max(4, Math.floor(W / 220));
    var rows = Math.max(3, Math.floor(H / 160));
    var seed = 11;

    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var mx = (c + 0.35 + Math.random() * 0.3) / cols;
        var my = (r + 0.35 + Math.random() * 0.3) / rows;
        var x = mx * W, y = my * H;
        var word = pick(WORDS);
        var size = rnd(14, 44);
        var angle = (Math.random() - 0.5) * 0.9;
        var alpha = rnd(0.08, 0.32);
        sprayLetters(ctx, x, y, word, size, angle, alpha);
      }
    }
  }

  window.addEventListener('resize', resize);
  resize();

  // Redesenha suave ao rolar (para acompanhar o fundo fixo sem competir com texto)
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (!ticking) {
      window.requestAnimationFrame(function () { draw(); ticking = false; });
      ticking = true;
    }
  });
})();
