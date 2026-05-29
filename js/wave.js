/* ═══════════════════════════════════════════
   Star Field — Three.js r134
   Twinkling stars + diagonal meteor shower
═══════════════════════════════════════════ */
(function () {
  'use strict';
  if (typeof THREE === 'undefined') return;
  const canvas = document.getElementById('wave-canvas');
  if (!canvas) return;

  const isMobile = window.innerWidth < 768;

  /* ── Renderer ─────────────────────────── */
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: false, alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setClearColor(0x000000, 0); // transparent — CSS bg shows through

  const scene  = new THREE.Scene();
  let W = 0, H = 0;
  const camera = new THREE.PerspectiveCamera(56, 1, 0.1, 200);
  camera.position.set(0, 0, 9);

  /* ── Glow texture ─────────────────────── */
  function makeGlowTex(size) {
    const c  = document.createElement('canvas');
    c.width  = c.height = size;
    const cx = c.getContext('2d');
    const g  = cx.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
    g.addColorStop(0,    'rgba(255,255,255,1)');
    g.addColorStop(0.15, 'rgba(190,230,255,0.9)');
    g.addColorStop(0.45, 'rgba(56,189,248,0.25)');
    g.addColorStop(1,    'rgba(0,0,0,0)');
    cx.fillStyle = g; cx.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(c);
  }
  const starTex = makeGlowTex(32);

  /* ── Stars ────────────────────────────── */
  const STARS  = isMobile ? 1200 : 2200;
  const sPos   = new Float32Array(STARS * 3);
  const sCol   = new Float32Array(STARS * 3);
  const sPhase = new Float32Array(STARS);
  const sSpeed = new Float32Array(STARS);
  const sBase  = new Float32Array(STARS);
  const sVY    = new Float32Array(STARS); // fall speed (0 = stationary)
  const sVX    = new Float32Array(STARS); // horizontal drift for diagonal

  for (let i = 0; i < STARS; i++) {
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    const r  = 14 + Math.random() * 22;
    sPos[i*3]   = r * Math.sin(ph) * Math.cos(th);
    sPos[i*3+1] = r * Math.sin(ph) * Math.sin(th);
    sPos[i*3+2] = r * Math.cos(ph);
    sPhase[i] = Math.random() * Math.PI * 2;
    sSpeed[i] = 0.4 + Math.random() * 1.8;
    sBase[i]  = 0.25 + Math.random() * 0.75;
    // ~20% are falling stars — visible through semi-transparent section backgrounds
    if (Math.random() < 0.20) {
      sVY[i] = 0.28 + Math.random() * 0.10;
      sVX[i] = 0.112 + Math.random() * 0.008; // 30° diagonal
    }
    const b = sBase[i];
    sCol[i*3] = .70 + b*.30; sCol[i*3+1] = .80 + b*.20; sCol[i*3+2] = 1;
  }

  const starColAttr = new THREE.BufferAttribute(sCol, 3);
  starColAttr.setUsage(THREE.DynamicDrawUsage);
  const starPosAttr = new THREE.BufferAttribute(sPos, 3);
  starPosAttr.setUsage(THREE.DynamicDrawUsage);
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', starPosAttr);
  starGeo.setAttribute('color',    starColAttr);
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({
    size: 0.22, map: starTex, vertexColors: true,
    sizeAttenuation: true, transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending,
  })));

  /* ── Mouse parallax ───────────────────── */
  let tX = 0, tY = 0, cX = 0, cY = 0;
  const onPtr = e => {
    const s = e.touches ? e.touches[0] : e;
    tX = (s.clientX / window.innerWidth  - 0.5) * 2;
    tY = (s.clientY / window.innerHeight - 0.5) * 2;
  };
  document.addEventListener('mousemove', onPtr);
  document.addEventListener('touchmove', onPtr, { passive: true });

  /* ── Resize ───────────────────────────── */
  function resize() {
    W = canvas.offsetWidth  || window.innerWidth;
    H = canvas.offsetHeight || window.innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  /* ── Render loop ──────────────────────── */
  function loop(ts) {
    requestAnimationFrame(loop);
    const t = ts * 0.001;

    for (let i = 0; i < STARS; i++) {
      const b = sBase[i] * (0.55 + 0.45 * Math.sin(t * sSpeed[i] + sPhase[i]));
      sCol[i*3] = .70 + b*.30; sCol[i*3+1] = .80 + b*.20; sCol[i*3+2] = 1;
      if (sVY[i] > 0) {
        sPos[i*3+1] -= sVY[i];
        sPos[i*3]   += sVX[i];
        if (sPos[i*3+1] < -36) {
          sPos[i*3]   = (Math.random() - 0.5) * 48;
          sPos[i*3+1] = 30 + Math.random() * 10;
        }
      }
    }
    starColAttr.needsUpdate = true;
    starPosAttr.needsUpdate = true;

    /* soft camera parallax on stars */
    cX += (tX - cX) * 0.018;
    cY += (tY - cY) * 0.018;
    camera.position.x =  cX * 0.60;
    camera.position.y = -cY * 0.35;
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
  }

  requestAnimationFrame(loop);
})();
