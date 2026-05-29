/* ═══════════════════════════════════════════
   Space Background — stars + meteor shower
═══════════════════════════════════════════ */
(function () {
  const canvas = document.getElementById('star-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  let W = 0, H = 0;
  const STAR_COUNT = 380;
  const stars = [];
  const meteors = [];
  let t = 0, lastTs = 0, dt = 0;
  let nextMeteorIn = 3 + Math.random() * 4;
  let mTimer = 0;
  let mouseX = 0.5, mouseY = 0.5;

  document.addEventListener('mousemove', e => {
    mouseX = e.clientX / window.innerWidth;
    mouseY = e.clientY / window.innerHeight;
  });

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
    buildStars();
  }

  function buildStars() {
    stars.length = 0;
    for (let i = 0; i < STAR_COUNT; i++) {
      const rnd = Math.random();
      stars.push({
        x:  Math.random(),
        y:  Math.random(),
        z:  Math.random(),            // depth 0=far 1=near for parallax
        r:  rnd < 0.7 ? 0.4 + Math.random() * 0.5   // small majority
          : rnd < 0.92 ? 1.0 + Math.random() * 0.8  // medium
          : 1.8 + Math.random() * 0.7,               // few bright ones
        base: 0.12 + Math.random() * 0.78,
        ts:  0.3 + Math.random() * 1.4,
        tp:  Math.random() * Math.PI * 2,
      });
    }
  }

  function spawnMeteor() {
    const a = (18 + Math.random() * 28) * Math.PI / 180; // 18-46° downward angle
    const sp = 0.38 + Math.random() * 0.30;
    meteors.push({
      x: 0.05 + Math.random() * 0.75,
      y: -0.04 + Math.random() * 0.25,
      dx:  Math.cos(a) * sp,
      dy:  Math.sin(a) * sp,
      len: 0.055 + Math.random() * 0.055,
      life: 0,
      max:  0.55 + Math.random() * 0.45,
    });
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    /* Parallax offsets */
    const px = (mouseX - 0.5) * 24;
    const py = (mouseY - 0.5) * 14;

    /* Stars */
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const sx = ((s.x * W + px * s.z) % W + W) % W;
      const sy = ((s.y * H + py * s.z) % H + H) % H;
      const twinkle = 0.55 + 0.45 * Math.sin(t * s.ts + s.tp);
      const op = s.base * twinkle;

      /* Faint halo on larger stars */
      if (s.r > 1.5) {
        const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, s.r * 3.5);
        g.addColorStop(0, `rgba(200,225,255,${op * 0.5})`);
        g.addColorStop(1, 'rgba(200,225,255,0)');
        ctx.beginPath();
        ctx.arc(sx, sy, s.r * 3.5, 0, Math.PI * 2);
        ctx.fillStyle = g;
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(220,235,255,${op})`;
      ctx.fill();
    }

    /* Meteor spawn timer */
    mTimer += dt;
    if (mTimer >= nextMeteorIn) {
      spawnMeteor();
      mTimer = 0;
      nextMeteorIn = 2.5 + Math.random() * 5;
    }

    /* Meteors */
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.x  += m.dx * dt;
      m.y  += m.dy * dt;
      m.life += dt;

      const p  = m.life / m.max;
      const op = p < 0.12 ? p / 0.12 : p > 0.65 ? (1 - p) / 0.35 : 1;

      const x1 = m.x * W,  y1 = m.y * H;
      const x0 = (m.x - m.dx * m.len) * W;
      const y0 = (m.y - m.dy * m.len) * H;

      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0,   'rgba(255,255,255,0)');
      g.addColorStop(0.5, `rgba(210,230,255,${op * 0.35})`);
      g.addColorStop(1,   `rgba(255,255,255,${op * 0.92})`);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.strokeStyle = g;
      ctx.lineWidth   = 1.4;
      ctx.stroke();

      /* Bright tip */
      ctx.beginPath();
      ctx.arc(x1, y1, 1.2, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${op})`;
      ctx.fill();
      ctx.restore();

      if (m.life >= m.max || m.y > 1.15) meteors.splice(i, 1);
    }
  }

  function loop(ts) {
    dt       = Math.min((ts - lastTs) / 1000, 0.05);
    lastTs   = ts;
    t       += dt;
    draw();
    requestAnimationFrame(loop);
  }

  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(loop);
})();

/* ═══════════════════════════════════════════
   Space visual — position integration nodes
═══════════════════════════════════════════ */
(function () {
  function placeNodes() {
    const vis = document.querySelector('.space-visual');
    if (!vis) return;
    const nodes = vis.querySelectorAll('.sn');
    const W = vis.offsetWidth;
    const H = vis.offsetHeight;
    const cx = W / 2, cy = H / 2;
    const R  = Math.min(W, H) * 0.40;

    nodes.forEach((nd, i) => {
      const deg = i * 72 - 90;
      const rad = deg * Math.PI / 180;
      const x   = cx + R * Math.cos(rad);
      const y   = cy + R * Math.sin(rad);
      nd.style.left      = x + 'px';
      nd.style.top       = y + 'px';
      nd.style.transform = 'translate(-50%,-50%)';
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', placeNodes);
  } else {
    placeNodes();
  }
  window.addEventListener('resize', placeNodes);
})();
