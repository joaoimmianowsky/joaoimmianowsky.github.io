/* Dinâmica Three.js nos objetos 3D — joaoimmianowsky.github.io.
   Converte as formas geométricas aleatórias (camada .nke-shapes-layer,
   antes falso-3D em canvas 2D) em malhas Three.js reais com dinâmica:
   rotação contínua lenta, flutuação suave, tilt 3D que segue o cursor e
   brilho especular vivo. Posição continua fixa na viewport (left/top %),
   como as formas sempre foram. Parâmetros reusam os da esfera
   (polígonos/smoothness/metallic/emissive/decimate, nkportfolio-colors).
   Fallback silencioso: sem THREE (ou falha), as formas voltam ao canvas 2D. */
(function () {
  'use strict';

  var READY = (typeof THREE !== 'undefined');
  if (!READY) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var renderer = null, scene = null, camera = null;
  var meshes = [];       // { mesh, shape, baseY, rotSpeed, amp }
  var mouse = { x: 0, y: 0, lx: 0, ly: 0 };
  var tilt = { x: 0, y: 0 };
  var raf = null;

  function colors() {
    var c = {};
    try { var s = JSON.parse(localStorage.getItem('nkportfolio-colors')); if (s) c = s; } catch (e) {}
    var b = window.NK_SITE_CONFIG && NK_SITE_CONFIG.colors;
    return Object.assign({}, b, c);
  }
  function hexRgb(hex) {
    var n = parseInt((hex || '#000000').slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function buildScene() {
    if (renderer) return;
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    var layerH = Math.max(window.innerHeight, document.documentElement.scrollHeight || window.innerHeight);
    renderer.setPixelRatio(layerH > 2000 ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, layerH);
    renderer.domElement.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:' + layerH + 'px;pointer-events:none;z-index:-1';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    document.body.appendChild(renderer.domElement);
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(45, window.innerWidth / layerH, 0.1, 5000);
    camera.position.set(0, 0, 500);
    camera.lookAt(0, 0, 0);
    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    var key = new THREE.DirectionalLight(0xffffff, 1.1);
    key.position.set(-120, 160, 220);
    scene.add(key);
    var rim = new THREE.DirectionalLight(0xff8866, 0.35);
    rim.position.set(140, -60, -160);
    scene.add(rim);
    window.addEventListener('resize', onResize);
    document.addEventListener('mousemove', onMouse);
  }

  function onResize() {
    if (!renderer) return;
    var layerH = Math.max(window.innerHeight, document.documentElement.scrollHeight || window.innerHeight);
    renderer.setPixelRatio(layerH > 2000 ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, layerH);
    renderer.domElement.style.height = layerH + 'px';
    camera.aspect = window.innerWidth / layerH;
    camera.updateProjectionMatrix();
  }
  function onMouse(e) {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
  }

  function geoFor(type, poly) {
    poly = Math.max(4, Math.min(96, Math.round(poly) || 24));
    if (type === 'sphere') return new THREE.SphereGeometry(1, poly, Math.max(4, Math.round(poly / 2)));
    if (type === 'square') return new THREE.BoxGeometry(1.15, 1.15, 1.15);
    return new THREE.TetrahedronGeometry(1.1);
  }

  function matFor(shape) {
    var c = colors();
    var base = hexRgb(c.metal || '#9aa3ad');
    var em = hexRgb(c.sphereEmissiveColor || '#ff4444');
    var emInt = (typeof c.sphereEmissive === 'number' ? c.sphereEmissive : 0) / 100;
    var metal = (typeof c.sphereMetal === 'number' ? c.sphereMetal : 0) / 100;
    var smooth = (typeof c.sphereSmooth === 'number' ? c.sphereSmooth : 0) / 100;
    var m = new THREE.MeshStandardMaterial({
      color: new THREE.Color(base[0] / 255, base[1] / 255, base[2] / 255),
      metalness: 0.15 + 0.7 * metal,
      roughness: 0.65 - 0.45 * (smooth / 100) * 0 + Math.max(0.12, 0.6 - smooth / 100 * 0.5),
      emissive: new THREE.Color(em[0] / 255, em[1] / 255, em[2] / 255),
      emissiveIntensity: emInt * 1.6
    });
    return m;
  }

  var CAM_Z = 500;
  function pxPerUnit() {
    var layerH = renderer ? renderer.domElement.clientHeight || window.innerHeight : window.innerHeight;
    return (layerH / 2) / (Math.tan(THREE.MathUtils.degToRad(45) / 2) * CAM_Z);
  }
  function syncShape(entry, lr) {
    var shape = entry.shape;
    var el = shape.el;
    if (!el || !el.isConnected) return;
    if (!lr) {
      var layerEl = document.querySelector('.nke-shapes-layer');
      if (!layerEl) return;
      lr = { left: 0, top: 0, width: layerEl.offsetWidth || window.innerWidth, height: layerEl.offsetHeight || window.innerHeight };
    }
    var layerH = renderer ? renderer.domElement.clientHeight || window.innerHeight : window.innerHeight;
    var size = (typeof shape.size === 'number') ? shape.size : 110;
    var cx = lr.left + (shape.x / 100) * lr.width + size / 2;
    var cy = lr.top + (shape.y / 100) * lr.height + size / 2;
    var k = pxPerUnit();
    var worldX = (cx - window.innerWidth / 2) / k;
    var baseY = -((cy - layerH / 2) / k);
    entry.lastBaseY = baseY;
    entry.mesh.position.set(worldX, baseY + entry.floatY / k, 0);
    entry.mesh.scale.setScalar((size / 2) / k);
    entry.mesh.rotation.z = (shape.rot || 0) * Math.PI / 180;
  }

  function attach(shape) {
    if (!scene) buildScene();
    var poly = colors().spherePoly || 96;
    var g = geoFor(shape.type, poly);
    var m = matFor(shape);
    var mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    scene.add(mesh);
    var entry = {
      mesh: mesh, shape: shape,
      floatY: 0, floatPh: Math.random() * Math.PI * 2,
      rotSpeed: 0.15 + Math.random() * 0.25,
      amp: 4 + Math.random() * 6
    };
    meshes.push(entry);
    syncShape(entry);
    // esconde o canvas 2D do falso-3D antigo (fallback se THREE falhar depois)
    var cv = elCanvas(shape);
    if (cv) cv.style.display = 'none';
    return entry;
  }
  function elCanvas(shape) {
    try { return shape.el ? shape.el.querySelector('canvas') : null; } catch (e) { return null; }
  }

  function detachAll() {
    meshes.forEach(function (e) { if (e.mesh.parent) e.mesh.parent.remove(e.mesh); e.mesh.geometry.dispose(); });
    meshes = [];
  }

  function rescan() {
    detachAll();
    var layer = document.querySelector('.nke-shapes-layer');
    if (!layer) return;
    var list = layer.querySelectorAll('.nke-shape');
    var items = (window.NKShapesState && window.NKShapesState.items) || null;
    list.forEach(function (el, i) {
      var sh = items && items[i] ? items[i] : null;
      if (!sh) {
        // fallback: recupera pelo el (shapes guardam .el não-enumerável)
        var found = null;
        if (items) items.forEach(function (it) { if (it.el === el) found = it; });
        sh = found;
      }
      if (sh) attach(sh);
    });
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    // tilt suave seguindo o cursor
    tilt.x += (mouse.x * 6 - tilt.x) * 0.03;
    tilt.y += (mouse.y * 5 - tilt.y) * 0.03;
    var t = now / 1000;
    var layerEl = document.querySelector('.nke-shapes-layer');
    var hidden = !layerEl || layerEl.style.display === 'none' || (window.NKShapesState && window.NKShapesState.on === false);
    var lr = layerEl ? { left: 0, top: 0, width: layerEl.offsetWidth || window.innerWidth, height: layerEl.offsetHeight || window.innerHeight } : null;
    meshes.forEach(function (e) {
      if (!e.shape.el || !e.shape.el.isConnected) { e.mesh.visible = false; return; }
      e.mesh.visible = !hidden;
      e.floatPh += 0.002;
      e.floatY = Math.sin(e.floatPh) * e.amp;
      if (!reduce) {
        e.mesh.rotation.x += 0.0012 * e.rotSpeed * 0.5;
        e.mesh.rotation.y += 0.0022 * e.rotSpeed;
      }
      e.mesh.rotation.x += tilt.y * 0.004;
      e.mesh.rotation.y += tilt.x * 0.005;
      syncShape(e, lr);
    });
    if (renderer) renderer.render(scene, camera);
  }

  function start() {
    if (!READY) return;
    buildScene();
    rescan();
    if (!raf) raf = requestAnimationFrame(frame);
    // observar adições/remoções de formas (editor: Nova forma, Embaralhar)
    var layer = document.querySelector('.nke-shapes-layer');
    if (layer && !layer.__nkObs) {
      layer.__nkObs = true;
      var obs = new MutationObserver(function () { rescan(); });
      obs.observe(layer, { childList: true });
    }
  }

  window.NKThreeD = {
    start: start,
    rescan: rescan,
    refresh: function () { meshes.forEach(function (e) { e.mesh.material.dispose(); e.mesh.material = matFor(e.shape); }); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
