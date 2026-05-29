gsap.registerPlugin(ScrollTrigger);

/* ── Progress bar ─────────────────────── */
const bar = document.getElementById('progress-bar');
window.addEventListener('scroll', () => {
  bar.style.width = (scrollY / (document.documentElement.scrollHeight - innerHeight) * 100) + '%';
});

/* ── Header ───────────────────────────── */
window.addEventListener('scroll', () => {
  document.getElementById('header').classList.toggle('scrolled', scrollY > 50);
});

/* ── Hero entrance ────────────────────── */
gsap.timeline({ delay: 0.1 })
  .from('.hero__tag',     { opacity: 0, y: 12, duration: 0.5 })
  .from('.hero__title',   { opacity: 0, y: 24, duration: 0.7, ease: 'power2.out' }, '-=0.2')
  .from('.hero__sub',     { opacity: 0, y: 18, duration: 0.6, ease: 'power2.out' }, '-=0.4')
  .from('.hero__actions', { opacity: 0, y: 14, duration: 0.5, ease: 'power2.out' }, '-=0.3')
  .from('.hero__pills',   { opacity: 0, y: 10, duration: 0.5, ease: 'power2.out' }, '-=0.2');

/* ── Counters ─────────────────────────── */
document.querySelectorAll('[data-count]').forEach(el => {
  const target = +el.dataset.count;
  ScrollTrigger.create({
    trigger: el,
    start: 'top 85%',
    once: true,
    onEnter() {
      gsap.to({ v: 0 }, {
        v: target,
        duration: 1.6,
        ease: 'power2.out',
        onUpdate() { el.textContent = Math.round(this.targets()[0].v); },
      });
    },
  });
});

/* ── Scroll reveal (GSAP — только элементы без .reveal/.reveal-card) ── */
function rev(sel, extra = {}) {
  gsap.utils.toArray(sel).forEach((el, i) => {
    gsap.from(el, {
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      opacity: 0,
      y: extra.y ?? 24,
      x: extra.x ?? 0,
      duration: extra.dur ?? 0.6,
      delay:    i * (extra.stagger ?? 0.05),
      ease: 'power2.out',
    });
  });
}

/* Элементы без IntersectionObserver */
rev('.comp-card',               { stagger: 0.08, y: 18 });
rev('.about-quote',             { y: 16 });
rev('.dark-statement__eyebrow', { y: 12 });
rev('.dark-statement__quote',   { y: 32, dur: 0.9 });
rev('.dark-statement__sub',     { y: 20, dur: 0.7 });
rev('.pillar',                  { stagger: 0.07, y: 14 });
rev('.solutions-cta',           { y: 16 });
rev('.contact-info .h2',        { y: 20 });
rev('.contact-info .body-lg',   { y: 16 });
rev('.contact-link',            { stagger: 0.08, y: 12 });
rev('.contact-form',            { x: 20, y: 0 });
rev('.metric',                  { stagger: 0.12, y: 24 });

/* ── Tab switcher (Решения) ───────────── */
(function () {
  const tabs   = document.querySelectorAll('.sol-tab');
  const panels = document.querySelectorAll('.sol-tab-panel');
  let switching = false;

  function switchTab(id) {
    if (switching) return;
    const cur  = document.querySelector('.sol-tab-panel.active');
    const next = document.querySelector(`.sol-tab-panel[data-panel="${id}"]`);
    if (!next || cur === next) return;

    tabs.forEach(t => t.classList.toggle('active', t.dataset.tab === id));

    if (cur) {
      switching = true;
      cur.classList.add('leaving');
      cur.classList.remove('active');
      setTimeout(() => {
        cur.classList.remove('leaving');
        next.classList.add('active');
        switching = false;
      }, 280);
    } else {
      next.classList.add('active');
    }
  }

  tabs.forEach(t => t.addEventListener('click', () => switchTab(t.dataset.tab)));
})();

/* ── Scroll reveal (IntersectionObserver) ─ */
(function () {
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const delay = el.dataset.revealDelay || 0;
        setTimeout(() => el.classList.add('visible'), +delay);
        io.unobserve(el);
      }
    });
  }, { threshold: 0.12 });

  /* Stagger cards inside each grid */
  document.querySelectorAll('.services-grid, .cases-grid').forEach(grid => {
    grid.querySelectorAll('.reveal-card').forEach((card, i) => {
      card.dataset.revealDelay = i * 80;
      io.observe(card);
    });
  });

  /* Section heads and text reveals */
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  /* Case cards */
  document.querySelectorAll('.case-card').forEach((card, i) => {
    card.classList.add('reveal-card');
    card.dataset.revealDelay = i * 80;
    io.observe(card);
  });

  /* Process steps */
  document.querySelectorAll('.process-step').forEach((el, i) => {
    el.classList.add('reveal');
    el.dataset.revealDelay = i * 90;
    io.observe(el);
  });
})();

/* ── Form submit ──────────────────────── */
document.getElementById('contact-form')?.addEventListener('submit', e => {
  e.preventDefault();
  const btn = e.target.querySelector('.btn-primary');
  btn.textContent = '✓ Заявка отправлена!';
  btn.style.background = '#14B8A6';
  setTimeout(() => {
    btn.textContent = 'Получить предложение';
    btn.style.background = '';
    e.target.reset();
  }, 3000);
});
