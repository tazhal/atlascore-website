(function () {
  const scene = document.getElementById('ai-scene');
  if (!scene) return;

  /* ── Branded icons ───────────────────── */
  function ico(bg, inner) {
    return `<svg width="26" height="26" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg">`
      + `<rect width="22" height="22" rx="5" fill="${bg}"/>`
      + inner + `</svg>`;
  }

  const NODES = [
    {
      label: '1С',
      svg: ico('#FFD900',
        `<text x="11" y="15.5" text-anchor="middle" fill="#E8001D"
           font-size="10.5" font-weight="900"
           font-family="'Arial Black','Arial',sans-serif">1С</text>`),
    },
    {
      label: 'iiko',
      svg: ico('#FFFFFF',
        `<rect width="22" height="22" rx="5" fill="white" stroke="#E82429" stroke-width="1"/>
         <text x="11" y="15" text-anchor="middle" fill="#E82429"
           font-size="7.5" font-weight="900"
           font-family="'Arial Black','Arial',sans-serif">iiko</text>`),
    },
    {
      label: 'Power BI',
      svg: ico('#F2C811',
        `<rect x="4"    y="14" width="3.5" height="5"  rx="1" fill="#1E293B"/>
         <rect x="9.2"  y="10" width="3.5" height="9"  rx="1" fill="#1E293B"/>
         <rect x="14.5" y="6"  width="3.5" height="13" rx="1" fill="#1E293B"/>`),
    },
    {
      label: 'CRM',
      svg: ico('#2563EB',
        `<circle cx="11" cy="8.5" r="3" fill="white"/>
         <path d="M4 19c0-3.9 3.1-7 7-7s7 3.1 7 7"
           stroke="white" stroke-width="1.6" fill="none" stroke-linecap="round"/>`),
    },
    {
      label: 'Документы',
      svg: ico('#16A34A',
        `<rect x="6" y="2.5" width="10" height="17" rx="2"
           stroke="white" stroke-width="1.3" fill="none"/>
         <line x1="9" y1="8"  x2="13" y2="8"  stroke="white" stroke-width="1.3" stroke-linecap="round"/>
         <line x1="9" y1="11" x2="13" y2="11" stroke="white" stroke-width="1.3" stroke-linecap="round"/>
         <polyline points="9,14.5 10.5,16 13,13.5"
           stroke="white" stroke-width="1.3"
           stroke-linecap="round" stroke-linejoin="round"/>`),
    },
    {
      label: 'Склад',
      svg: ico('#0EA5E9',
        `<rect x="3" y="11" width="16" height="8" rx="1.5" stroke="white" stroke-width="1.3" fill="none"/>
         <polyline points="3,11 11,4 19,11" stroke="white" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
         <rect x="8.5" y="14" width="5" height="5" rx="1" fill="white"/>`),
    },
    {
      label: 'Поставщики',
      svg: ico('#8B5CF6',
        `<rect x="2" y="12" width="11" height="7" rx="1.5" stroke="white" stroke-width="1.3" fill="none"/>
         <path d="M13 15h4l2 4H13V15z" stroke="white" stroke-width="1.3" stroke-linejoin="round" fill="none"/>
         <circle cx="6"  cy="19.5" r="1.5" fill="white"/>
         <circle cx="16" cy="19.5" r="1.5" fill="white"/>
         <line x1="2" y1="9" x2="10" y2="9" stroke="white" stroke-width="1.3" stroke-linecap="round"/>`),
    },
  ];

  /* ── Canvas ──────────────────────────── */
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;';
  scene.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  /* ── HTML cards ──────────────────────── */
  const isHovered   = new Array(NODES.length).fill(false);
  const hoverScales = new Array(NODES.length).fill(1);

  const cards = NODES.map((n, i) => {
    const el = document.createElement('div');
    el.className = 'ai-node';
    el.innerHTML = n.svg + `<span>${n.label}</span>`;
    el.addEventListener('mouseenter', () => isHovered[i] = true);
    el.addEventListener('mouseleave', () => isHovered[i] = false);
    scene.appendChild(el);
    return el;
  });

  let W, H, cx, cy;
  function resize() {
    const rect = scene.getBoundingClientRect();
    const dpr  = Math.min(window.devicePixelRatio || 1, 2);
    W = rect.width; H = rect.height;
    canvas.width  = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.scale(dpr, dpr);
    cx = W / 2; cy = H / 2;
  }
  window.addEventListener('resize', resize);
  resize();

  const N = NODES.length;
  let time = 0;

  /* ── Particles (node → center) ───────── */
  const PARTS = Array.from({ length: N * 5 }, (_, i) => ({
    node:  i % N,
    phase: i / (N * 5),
    speed: 0.5 + (i % 4) * 0.15,
  }));

  /* ── Node position (tilted ellipse) ──── */
  function nodeAt(i, t) {
    const angle = (Math.PI * 2 / N) * i + t * 0.26;
    const Rx    = Math.min(W, H) * 0.40;
    const Ry    = Rx * 0.44;
    const x     = cx + Rx * Math.cos(angle);
    const y     = cy + Ry * Math.sin(angle);
    const depth = Math.sin(angle);
    const s     = 0.68 + 0.32 * (1 + depth) / 2;
    const op    = 0.40 + 0.60 * (1 + depth) / 2;
    return { x, y, depth, s, op, Rx, Ry };
  }

  /* ── Main draw loop ──────────────────── */
  function tick() {
    requestAnimationFrame(tick);
    time++;
    ctx.clearRect(0, 0, W, H);

    const t     = time * 0.006;
    const nodes = NODES.map((_, i) => nodeAt(i, t));
    const order = [...Array(N).keys()].sort((a, b) => nodes[a].depth - nodes[b].depth);
    const { Rx, Ry } = nodes[0];

    /* ── 1. Ambient glow ──────────────── */
    const ag = ctx.createRadialGradient(cx, cy, 0, cx, cy, Rx * 0.78);
    ag.addColorStop(0,   'rgba(45,212,191,0.09)');
    ag.addColorStop(0.55,'rgba(45,212,191,0.03)');
    ag.addColorStop(1,   'rgba(45,212,191,0)');
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.arc(cx, cy, Rx * 0.78, 0, Math.PI * 2);
    ctx.fill();

    /* ── 2. Orbit ellipse guide (dashed) ─ */
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, Rx, Ry, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(45,212,191,0.09)';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 11]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    /* ── 3. Decorative rotating orbit rings ── */
    const rt = time * 0.007;
    ctx.save();
    ctx.translate(cx, cy);

    ctx.rotate(rt);
    ctx.beginPath();
    ctx.ellipse(0, 0, 124, 54, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(45,212,191,0.10)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 9]);
    ctx.stroke();

    ctx.rotate(-rt * 1.7);
    ctx.beginPath();
    ctx.ellipse(0, 0, 90, 40, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(45,212,191,0.07)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 11]);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.restore();

    /* ── 4. Lines center → nodes ─────────── */
    order.forEach(i => {
      const n = nodes[i];
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(n.x, n.y);
      ctx.strokeStyle = `rgba(45,212,191,${0.11 * n.op})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    /* ── 5. Particles: node → center ───── */
    PARTS.forEach(p => {
      p.phase = (p.phase + 0.004 * p.speed) % 1;
      const n  = nodes[p.node];
      const ph = p.phase;

      const px = n.x + (cx - n.x) * ph;
      const py = n.y + (cy - n.y) * ph;

      if ((px - cx) ** 2 + (py - cy) ** 2 < 72 ** 2) return;

      const fade = ph < 0.1 ? ph / 0.1 : ph > 0.82 ? (1 - ph) / 0.18 : 1;

      ctx.beginPath();
      ctx.arc(px, py, 2.8 * n.s, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(45,212,191,${fade * n.op * 0.9})`;
      ctx.fill();
    });

    /* ── 6. Node dots (back → front) ──── */
    order.forEach(i => {
      const n = nodes[i];
      const r = (5.5 + 3 * n.s) * n.s;

      ctx.beginPath();
      ctx.arc(n.x, n.y, r + 8, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(45,212,191,${0.07 * n.op})`;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(45,212,191,${n.op})`;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 1.3;
      ctx.stroke();
    });

    /* ── 7. Position HTML cards ─────────── */
    cards.forEach((card, i) => {
      const n   = nodes[i];
      const dx  = n.x - cx;
      const dy  = n.y - cy;
      const len = Math.sqrt(dx * dx + dy * dy) || 1;
      const ux  = dx / len;
      const uy  = dy / len;

      const dotR = (5.5 + 3 * n.s) * n.s;
      const GAP  = 8;
      const baseX = n.x + ux * (dotR + GAP);
      const baseY = n.y + uy * (dotR + GAP);

      const floatY = Math.sin(time * 0.022 + i * (Math.PI * 2 / N) * 0.8) * 5;

      const targetH = isHovered[i] ? 1.18 : 1;
      hoverScales[i] += (targetH - hoverScales[i]) * 0.10;

      const finalScale = n.s * hoverScales[i];
      const aX = ux >= 0 ? '0' : '-100%';

      card.style.left          = baseX + 'px';
      card.style.top           = (baseY + floatY) + 'px';
      card.style.transform     = `translate(${aX}, -50%) scale(${finalScale})`;
      card.style.opacity       = String(n.op);
      card.style.zIndex        = String(Math.round(n.depth * 10 + 15));
      card.style.pointerEvents = n.op > 0.52 ? 'auto' : 'none';
    });
  }

  tick();
})();
