/* Treatments page: hero gallery, pinned chapters & tools with interactive artery canvas */
import { createArtery } from './artery.js';
import { stackify } from './site-main.js';

const pg = document.getElementById('pg-treat');
if (pg) {
  const $ = (s, r = pg) => r.querySelector(s);
  const $$ = (s, r = pg) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  const SC = [
    { occ: 1, len: 1.35, calc: 0.25, coll: 1, flow: 0.6 },
    { occ: 0.6, calc: 1 },
    { occ: 0.55, pump: 1, flow: 0.8 },
    { occ: 0.5, dye: 1 },
    { occ: 0.45, branch: 1, stent: 1, calc: 0.3 },
    { occ: 0.6, clot: 1, flow: 0.45 }
  ];
  const SCL = [
    'Fully blocked, with small side channels',
    'Calcium hardens the wall',
    'A small pump shares the work',
    'As little dye as possible',
    'Two stents keep both branches open',
    'A clot suddenly blocks the artery'
  ];
  const TL = [
    { occ: 0.62, calc: 1, dev: 'rota' },
    { occ: 0.6, calc: 1, dev: 'orb' },
    { occ: 0.78, calc: 0.2, dev: 'laser' },
    { occ: 0.6, calc: 1, dev: 'ivl' },
    { occ: 0.12, aorta: 1, dev: 'iabp' },
    { occ: 0.2, dev: 'imp' }
  ];
  const TLL = [
    'Spins to grind calcium',
    'Circles to sand calcium',
    'Short pulses of light',
    'Pressure waves crack calcium',
    'Inflates with each heartbeat',
    'Pumps blood forward'
  ];

  const PINS = [];
  $$('section[data-tpin]').forEach((sec) => {
    const n = +sec.dataset.tpin,
      t = document.createElement('div'),
      s = document.createElement('div');
    t.className = 'tpin-t';
    s.className = 'tpin-s';
    t.style.setProperty('--n', n);
    [...sec.children].forEach((c) => s.append(c));
    t.append(s);
    sec.append(t);
    PINS.push({ sec, t, n, cb: [], k: -1 });
  });
  const pinOf = (id) => PINS.find((p) => p.sec.id === id);
  const prog = (p) => {
    if (RM) return null;
    const r = p.t.getBoundingClientRect(),
      span = r.height - innerHeight;
    return span > 20 ? clamp(-r.top / span) : null;
  };
  const go = (p, k) => {
    if (!p) return;
    const r = p.t.getBoundingClientRect(),
      span = r.height - innerHeight;
    if (RM || span <= 20) {
      p.sec.scrollIntoView({ behavior: 'auto' });
      p.cb.forEach((f) => f(k, 1, true));
      return;
    }
    scrollTo({ top: scrollY + r.top + ((k + 0.5) / p.n) * 0.8 * span, behavior: 'smooth' });
  };

  const pc = pinOf('tr-c'),
    ptl = pinOf('tr-t');
  const artC = createArtery($('[data-art=chapters]'));
  const artT = createArtery($('[data-art=tools]'));
  const wire = (p, art, sc, lbl) => {
    if (!p || !art) return;
    const arts = $$('.tr-txt article', p.sec),
      cn = $('.tr-cn b', p.sec),
      bar = $('.tr-bar s', p.sec);
    p.cb.push((k, f, force) => {
      bar.style.setProperty('--f', ((k + f) / p.n).toFixed(4));
      if (k === p.k && !force) return;
      p.k = k;
      cn.textContent = k + 1;
      arts.forEach((a, i) => a.classList.toggle('on', i === k));
      art.set(sc[k], lbl[k]);
    });
  };
  wire(pc, artC, SC, SCL);
  wire(ptl, artT, TL, TLL);
  pg.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-go]');
    if (!a) return;
    e.preventDefault();
    go(pc, +a.dataset.go);
  });

  const HOLD = 0.8;
  const pinPaint = () => {
    PINS.forEach((p) => {
      const v = prog(p);
      if (v === null) return;
      const f = clamp(v / HOLD) * p.n - 1e-6,
        k = Math.min(p.n - 1, Math.max(0, Math.floor(f)));
      p.cb.forEach((fn) => fn(k, clamp(f - k)));
    });
  };
  if (pc) pc.cb.forEach((f) => f(0, 0, true));
  if (ptl) ptl.cb.forEach((f) => f(0, 0, true));

  const hero = $('.tr-hero'),
    h1 = $('.tr-hero h1'),
    gal = $('[data-gal]'),
    panels = $$('.tr-p', gal);
  panels.forEach((l, i) => l.style.setProperty('--i', i));
  requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add('in')));
  const open = (i) => panels.forEach((p, j) => p.classList.toggle('on', j === i));
  panels.forEach((p, i) => {
    const a = $('a', p);
    a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') open(i); });
    a.addEventListener('focus', () => open(i));
    if (FINE && !RM) {
      a.addEventListener('pointermove', (e) => {
        const r = p.getBoundingClientRect();
        p.style.setProperty('--px', (((e.clientX - r.left) / r.width - 0.5) * -22).toFixed(1) + 'px');
        p.style.setProperty('--py', (((e.clientY - r.top) / r.height - 0.5) * -16).toFixed(1) + 'px');
      });
      a.addEventListener('pointerleave', () => {
        p.style.setProperty('--px', '0px');
        p.style.setProperty('--py', '0px');
      });
    }
  });

  const CYC = 4200;
  let ai = 0,
    hold = false,
    touchT = 0,
    tmr = 0,
    vis = false;
  panels.forEach((p) => {
    const t = document.createElement('span');
    t.className = 'tr-tick';
    t.setAttribute('aria-hidden', 'true');
    $('a', p).appendChild(t);
  });
  const PH = () => matchMedia('(max-width:760px)').matches;
  const restartTick = () => {
    gal.classList.remove('run');
    void gal.offsetWidth;
    if (!hold && vis) gal.classList.add('run');
  };
  const step = () => {
    clearTimeout(tmr);
    if (RM || !vis || hold || Date.now() - touchT < 6000) {
      gal.classList.remove('run');
      tmr = setTimeout(step, 1200);
      return;
    }
    ai = (ai + 1) % panels.length;
    if (PH()) {
      const p = panels[ai];
      gal.scrollTo({
        left: p.offsetLeft - gal.offsetLeft - parseFloat(getComputedStyle(gal).paddingLeft || 0),
        behavior: 'smooth'
      });
      panels.forEach((q, j) => q.classList.toggle('on', j === ai));
    } else {
      open(ai);
    }
    restartTick();
    tmr = setTimeout(step, CYC);
  };
  const startAuto = () => {
    clearTimeout(tmr);
    restartTick();
    tmr = setTimeout(step, CYC);
  };
  gal.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse') {
      hold = true;
      gal.classList.remove('run');
    }
  });
  gal.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse') {
      hold = false;
      ai = Math.max(0, panels.findIndex((p) => p.classList.contains('on')));
      startAuto();
    }
  });
  gal.addEventListener('focusin', () => {
    hold = true;
    gal.classList.remove('run');
  });
  gal.addEventListener('focusout', () => {
    hold = false;
    startAuto();
  });
  ['touchstart', 'wheel'].forEach((ev) =>
    gal.addEventListener(
      ev,
      () => {
        touchT = Date.now();
        gal.classList.remove('run');
      },
      { passive: true }
    )
  );
  let sT = 0;
  gal.addEventListener(
    'scroll',
    () => {
      clearTimeout(sT);
      sT = setTimeout(() => {
        if (!PH()) return;
        const x = gal.scrollLeft;
        let b = 0,
          d = 1e9;
        panels.forEach((p, j) => {
          const dd = Math.abs(p.offsetLeft - gal.offsetLeft - x);
          if (dd < d) {
            d = dd;
            b = j;
          }
        });
        ai = b;
        panels.forEach((q, j) => q.classList.toggle('on', j === b));
      }, 120);
    },
    { passive: true }
  );
  if (!RM && 'IntersectionObserver' in window) {
    new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          vis = e.intersectionRatio > 0.45;
          if (vis) startAuto();
          else {
            clearTimeout(tmr);
            gal.classList.remove('run');
          }
        }),
      { threshold: [0, 0.45, 0.8] }
    ).observe(gal);
  }
  const parPaint = () => {
    if (RM || !h1) return;
    const r = hero.getBoundingClientRect();
    if (r.bottom < 0) return;
    h1.style.transform = `translate3d(0,${(-r.top * 0.18).toFixed(1)}px,0)`;
    if (r.top < 0) {
      panels.forEach((p) => {
        const im = $('img', p);
        im.style.translate = `0 ${(-r.top * 0.08).toFixed(1)}px`;
      });
    }
  };

  let q = 0;
  const frame = () => {
    q = 0;
    pinPaint();
    parPaint();
  };
  const kick = () => {
    if (!q) q = requestAnimationFrame(frame);
  };
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', kick);
  kick();

  stackify(pg, [...pg.children].filter((el) => el.matches('section')));
}
