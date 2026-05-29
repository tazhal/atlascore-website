/* ═══ Effects: Cursor Glow · Particles · Typewriter ═══ */

/* ── Cursor Glow ─────────────────────────────────────── */
(function () {
  const glow = document.createElement('div');
  glow.id = 'cursor-glow';
  document.body.appendChild(glow);

  let mx = innerWidth / 2, my = innerHeight / 2;
  let gx = mx, gy = my, visible = false;

  document.addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
    if (!visible) { gx = mx; gy = my; visible = true; glow.style.opacity = '1'; }
  });
  document.addEventListener('mouseleave', () => { glow.style.opacity = '0'; visible = false; });

  (function loop() {
    gx += (mx - gx) * 0.07;
    gy += (my - gy) * 0.07;
    glow.style.transform = `translate(${gx - 250}px,${gy - 250}px)`;
    requestAnimationFrame(loop);
  })();
})();

/* ── Hero Particles ──────────────────────────────────── */
(function () {
  const canvas = document.getElementById('hero-particles');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const panel = canvas.parentElement;

  const N = 60;
  let W = 0, H = 0, pts = [];

  function mkPt() {
    return {
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - .5) * .38,
      vy: (Math.random() - .5) * .38,
      r: 1 + Math.random() * 1.4,
      a: .22 + Math.random() * .45,
    };
  }

  function resize() {
    const r = panel.getBoundingClientRect();
    W = r.width; H = r.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width  = W * dpr; canvas.height = H * dpr;
    canvas.style.width  = W + 'px'; canvas.style.height = H + 'px';
    ctx.scale(dpr, dpr);
    pts = Array.from({ length: N }, mkPt);
  }

  window.addEventListener('resize', resize);
  resize();

  function draw() {
    ctx.clearRect(0, 0, W, H);

    for (let i = 0; i < N; i++) {
      const p = pts[i];
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0) p.x = W;
      if (p.x > W) p.x = 0;
      if (p.y < 0) p.y = H;
      if (p.y > H) p.y = 0;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(45,212,191,${p.a})`;
      ctx.fill();

      for (let j = i + 1; j < N; j++) {
        const q = pts[j];
        const d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < 115) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = `rgba(45,212,191,${.12 * (1 - d / 115)})`;
          ctx.lineWidth = .7;
          ctx.stroke();
        }
      }
    }
    requestAnimationFrame(draw);
  }
  draw();
})();

/* ── Typewriter ──────────────────────────────────────── */
(function () {
  const el = document.getElementById('hero-typed');
  if (!el) return;

  const phrases = ['AI-систему', 'единый контур', 'умный порядок'];
  let pi = 0, ci = 0, deleting = false, paused = false;

  function tick() {
    if (paused) return;
    const word = phrases[pi];

    if (!deleting) {
      ci++;
      el.textContent = word.slice(0, ci);
      if (ci === word.length) {
        paused = true;
        setTimeout(() => { deleting = true; paused = false; tick(); }, 2600);
        return;
      }
      setTimeout(tick, 70 + Math.random() * 40);
    } else {
      ci--;
      el.textContent = word.slice(0, ci);
      if (ci === 0) {
        deleting = false;
        pi = (pi + 1) % phrases.length;
        setTimeout(tick, 340);
        return;
      }
      setTimeout(tick, 40);
    }
  }

  setTimeout(tick, 1000);
})();
