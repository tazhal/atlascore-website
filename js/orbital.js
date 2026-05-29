(function () {

  /* ── Per-node colors ── */
  const NODE_COLORS = {
    '1С':         { stroke: '#F59E0B', border: 'rgba(245,158,11,0.30)',  bg: 'rgba(245,158,11,0.07)'  },
    'iiko':       { stroke: '#EF4444', border: 'rgba(239,68,68,0.30)',   bg: 'rgba(239,68,68,0.07)'   },
    'CRM':        { stroke: '#2DD4BF', border: 'rgba(45,212,191,0.30)',  bg: 'rgba(45,212,191,0.07)'  },
    'Power BI':   { stroke: '#A855F7', border: 'rgba(168,85,247,0.30)',  bg: 'rgba(168,85,247,0.07)'  },
    'Документы':  { stroke: '#3B82F6', border: 'rgba(59,130,246,0.30)',  bg: 'rgba(59,130,246,0.07)'  },
    'Интеграции': { stroke: '#F97316', border: 'rgba(249,115,22,0.30)',  bg: 'rgba(249,115,22,0.07)'  },
  };

  /* ── SVG icons (stroke only, colour per node) ── */
  function makeIcon(label) {
    const c = (NODE_COLORS[label] || {}).stroke || '#38BDF8';
    const a = `fill="none" stroke="${c}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"`;
    const icons = {
      '1С':
        `<svg width="26" height="26" viewBox="0 0 24 24" ${a}>
          <rect x="3" y="3" width="18" height="18" rx="3"/>
          <line x1="7" y1="8" x2="17" y2="8"/>
          <line x1="7" y1="12" x2="13" y2="12"/>
          <polyline points="15,13 18,16 15,19"/>
        </svg>`,
      'iiko':
        `<svg width="26" height="26" viewBox="0 0 24 24" ${a}>
          <circle cx="5" cy="12" r="2.5"/>
          <circle cx="19" cy="6" r="2.5"/>
          <circle cx="19" cy="18" r="2.5"/>
          <line x1="7.5" y1="11" x2="16.5" y2="7"/>
          <line x1="7.5" y1="13" x2="16.5" y2="17"/>
        </svg>`,
      'CRM':
        `<svg width="26" height="26" viewBox="0 0 24 24" ${a}>
          <rect x="3" y="5" width="18" height="14" rx="2.5"/>
          <circle cx="9" cy="11" r="2.5"/>
          <line x1="14" y1="9" x2="20" y2="9"/>
          <line x1="14" y1="13" x2="18" y2="13"/>
        </svg>`,
      'Power BI':
        `<svg width="26" height="26" viewBox="0 0 24 24" ${a}>
          <rect x="3" y="14" width="4" height="7" rx="1"/>
          <rect x="10" y="9" width="4" height="12" rx="1"/>
          <rect x="17" y="4" width="4" height="17" rx="1"/>
          <polyline points="5,14 12,9 19,4"/>
        </svg>`,
      'Документы':
        `<svg width="26" height="26" viewBox="0 0 24 24" ${a}>
          <rect x="4" y="2" width="13" height="17" rx="2"/>
          <line x1="7" y1="7" x2="14" y2="7"/>
          <line x1="7" y1="11" x2="14" y2="11"/>
          <line x1="7" y1="15" x2="10" y2="15"/>
          <polyline points="14,14 16,16 20,12"/>
        </svg>`,
      'Интеграции':
        `<svg width="26" height="26" viewBox="0 0 24 24" ${a}>
          <path d="M12 2l3.5 6.5H20l-4.5 4.5 1.5 6L12 16l-5 3 1.5-6L4 8.5h4.5L12 2z"/>
        </svg>`,
    };
    return icons[label] || '';
  }

  /* Wait until everything is painted */
  window.addEventListener('load', function () {
    requestAnimationFrame(function () { setTimeout(init, 60); });
  });

  function init() {
    const wrap = document.getElementById('orbital-wrap');
    if (!wrap) return;

    const SVG_NS = 'http://www.w3.org/2000/svg';
    const svg    = document.getElementById('orbital-svg');
    const nodes  = Array.from(wrap.querySelectorAll('.orbital-node'));

    /* ── Place nodes & draw lines ─────────── */
    function build() {
      const SIZE = wrap.offsetWidth || 500;
      const CX   = SIZE / 2;
      const CY   = SIZE / 2;
      const R    = SIZE * 0.37;

      svg.setAttribute('viewBox', `0 0 ${SIZE} ${SIZE}`);
      svg.setAttribute('width',  SIZE);
      svg.setAttribute('height', SIZE);
      while (svg.firstChild) svg.removeChild(svg.firstChild);

      const nodeCoords = [];

      nodes.forEach(nd => {
        const deg = +nd.dataset.angle;
        const rad = (deg - 90) * Math.PI / 180;
        const x   = CX + R * Math.cos(rad);
        const y   = CY + R * Math.sin(rad);

        nd.style.left      = x + 'px';
        nd.style.top       = y + 'px';
        nd.style.transform = 'translate(-50%,-50%)';
        const label = nd.dataset.label;
        const clr   = NODE_COLORS[label] || { stroke: '#38BDF8', border: 'rgba(56,189,248,0.2)', bg: 'rgba(10,22,40,0.95)' };
        nd.style.background   = clr.bg;
        nd.style.borderColor  = clr.border;
        nd.innerHTML =
          `<span class="orbital-node__icon">${makeIcon(label)}</span>` +
          `<span class="orbital-node__label" style="color:${clr.stroke}">${label}</span>`;

        /* Scale node size */
        const ns = Math.max(60, Math.round(SIZE * 0.13));
        nd.style.width        = ns + 'px';
        nd.style.height       = ns + 'px';
        nd.style.borderRadius = Math.round(ns * 0.22) + 'px';

        /* Draw dashed line */
        const line = document.createElementNS(SVG_NS, 'line');
        line.setAttribute('x1', x); line.setAttribute('y1', y);
        line.setAttribute('x2', CX); line.setAttribute('y2', CY);
        line.setAttribute('stroke', 'rgba(56,189,248,0.18)');
        line.setAttribute('stroke-width', '1.2');
        line.setAttribute('stroke-dasharray', '5 8');
        svg.appendChild(line);

        const clrDot = (NODE_COLORS[nd.dataset.label] || {}).stroke || '#38BDF8';
        nodeCoords.push({ x, y, cx: CX, cy: CY, color: clrDot });
      });

      /* Scale core */
      const core = wrap.querySelector('.orbital-core');
      if (core) {
        const cs = Math.round(SIZE * 0.18);
        core.style.width = cs + 'px';
        core.style.height = cs + 'px';
      }

      return nodeCoords;
    }

    /* ── Animate dot from node to center ──── */
    function spawnDot(x1, y1, cx, cy, delay, color) {
      setTimeout(function go() {
        const dot = document.createElement('div');
        dot.className = 'orbital-dot';
        dot.style.background = color || '#38BDF8';
        dot.style.boxShadow  = `0 0 10px ${color || '#38BDF8'}, 0 0 22px ${color || '#38BDF8'}88`;
        wrap.appendChild(dot);

        const t0  = performance.now();
        const dur = 1500 + Math.random() * 800;

        function step(now) {
          const p  = Math.min((now - t0) / dur, 1);
          const x  = x1 + (cx - x1) * p;
          const y  = y1 + (cy - y1) * p;
          const op = p < 0.1 ? p / 0.1 : p > 0.78 ? (1 - p) / 0.22 : 1;
          dot.style.left    = (x - 4) + 'px';
          dot.style.top     = (y - 4) + 'px';
          dot.style.opacity = op;
          if (p < 1) { requestAnimationFrame(step); }
          else { dot.remove(); go(); }
        }
        requestAnimationFrame(step);
      }, delay);
    }

    /* ── Run ────────────────────────────── */
    const coords = build();
    coords.forEach((c, i) => {
      spawnDot(c.x, c.y, c.cx, c.cy, i * 480 + Math.random() * 200, c.color);
    });

    /* Resize */
    let rt;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () { build(); }, 150);
    });
  }
})();
