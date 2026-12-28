/* What I treat page: 3D heart hero, story chapters (conditions & tools), CTO routes, "Know your numbers" */
import { stackify } from './site-main.js';
import './heart-scene.js';

const pg = document.getElementById('pg-treat');

if (pg) {
  const $ = (s, r = pg) => r.querySelector(s);
  const $$ = (s, r = pg) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const SX = window.SX;

  /* ---------- pinned sections, driven by scroll ---------- */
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
  /* steps finish at 80% of the scroll, so the last one stays in full view before the next section arrives */
  const HOLD = 0.8;
  const go = (p, k) => {
    if (!p) return;
    const r = p.t.getBoundingClientRect(),
      span = r.height - innerHeight;
    if (RM || span <= 20) {
      p.sec.scrollIntoView({ behavior: 'auto' });
      p.cb.forEach((f) => f(k, 1, true));
      return;
    }
    scrollTo({ top: scrollY + r.top + ((k + 0.5) / p.n) * HOLD * span, behavior: 'smooth' });
  };

  const conds = pinOf('tr-c'),
    tools = pinOf('tr-t');
  const player = (sel, items) => {
    const st = $(sel);
    return SX && st ? SX.player(st, st.parentNode.querySelector('.sx-txt'), items) : null;
  };
  const wire = (p, pl) => {
    if (!p) return;
    const arts = $$('.tr-txt article', p.sec),
      cn = $('.tr-cn b', p.sec),
      bar = $('.tr-bar s', p.sec);
    p.cb.push((k, f, force) => {
      bar.style.setProperty('--f', ((k + f) / p.n).toFixed(4));
      if (k === p.k && !force) return;
      p.k = k;
      cn.textContent = k + 1;
      arts.forEach((a, i) => a.classList.toggle('on', i === k));
      if (pl) pl.select(k);
    });
  };
  wire(conds, player('[data-sx=conds]', SX?.items.conds));
  wire(tools, player('[data-sx=tools]', SX?.items.tools));

  /* links between conditions and tools jump to the matching chapter */
  pg.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-go],a[data-tool]');
    if (!a) return;
    e.preventDefault();
    if (a.dataset.tool != null) go(tools, +a.dataset.tool);
    else go(conds, +a.dataset.go);
  });

  const pinPaint = () => {
    PINS.forEach((p) => {
      const v = prog(p);
      if (v === null) return;
      const f = clamp(v / HOLD) * p.n - 1e-6,
        k = Math.min(p.n - 1, Math.max(0, Math.floor(f)));
      p.cb.forEach((fn) => fn(k, clamp(f - k)));
    });
  };
  [conds, tools].forEach((p) => p?.cb.forEach((f) => f(0, 0, true)));

  /* ---------- hero: entrance, then the heart turns to each condition ---------- */
  const hero = $('.tr-hero');
  if (hero) requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add('in')));
  if (SX) SX.hero($('[data-hero]'), $('[data-hx]'));

  /* ---------- fully blocked arteries: the routes play in turn while on screen; a tap takes over ---------- */
  const flagship = $('#tfl-stage');
  const scene = SX && flagship ? SX.scene(flagship, 'cto') : null;
  if (scene) {
    const tabs = $$('.tfl-steps [role=tab]'),
      D = [7000, 9000, 8000, 7500],
      PAUSE = 1400;
    let k = 0,
      user = false,
      timer = 0,
      vis = false;
    const show = (i, byUser, focus) => {
      k = i;
      if (byUser) user = true;
      clearTimeout(timer);
      tabs.forEach((b, j) => {
        b.setAttribute('aria-selected', j === i);
        b.tabIndex = j === i ? 0 : -1;
        b.classList.remove('run');
      });
      if (focus) tabs[i].focus();
      scene.set(i, '');
      if (!user && vis && !RM) {
        tabs[i].style.setProperty('--d', D[i] + PAUSE + 'ms');
        void tabs[i].offsetWidth;
        tabs[i].classList.add('run');
        timer = setTimeout(() => show((k + 1) % tabs.length), D[i] + PAUSE);
      }
    };
    tabs.forEach((b, i) => {
      b.addEventListener('click', () => show(i, true));
      b.addEventListener('keydown', (e) => {
        const d = /Down|Right/.test(e.key) ? 1 : /Up|Left/.test(e.key) ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        show((i + d + tabs.length) % tabs.length, true, true);
      });
    });
    scene.set(0, '');
    new IntersectionObserver(
      (es) => {
        const v = es[0].isIntersecting;
        if (v && !vis) {
          vis = true;
          show(user ? k : 0);
        } else if (!v && vis) {
          vis = false;
          clearTimeout(timer);
          tabs.forEach((b) => b.classList.remove('run'));
        }
      },
      { threshold: 0.35 }
    ).observe(flagship);
  }

  /* ---------- know your numbers ---------- */
  $$('.tpn-seg').forEach((g) => {
    const target = g.parentNode.querySelector('[data-ldl] .tpn-tg'),
      bs = $$('button', g);
    bs.forEach((b) =>
      b.addEventListener('click', () => {
        bs.forEach((x) => x.setAttribute('aria-pressed', x === b));
        const t = +b.dataset.t;
        target.style.width = (t / 190) * 100 + '%';
        target.querySelector('b').textContent = 'Target: under ' + t;
      })
    );
  });
  $$('.tpn-ms').forEach((m) => {
    const bs = $$('.tpn-ck button', m),
      out = m.querySelector('.tpn-out');
    const update = () => {
      const n = bs.filter((b) => b.getAttribute('aria-pressed') === 'true').length;
      out.classList.toggle('on', n >= 3);
      out.innerHTML =
        `<b>${n} of 5</b> ` +
        (n >= 3
          ? '<span>Three or more together is metabolic syndrome. It raises heart risk, and much of it can be turned around. <a href="book-appointment.html">Book a clinic visit</a></span>'
          : n
            ? '<span>Not metabolic syndrome on its own, but worth checking every year.</span>'
            : '<span>Three or more of these together is called metabolic syndrome. It raises heart risk more than any one of them alone.</span>');
    };
    bs.forEach((b) =>
      b.addEventListener('click', () => {
        b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
        update();
      })
    );
  });

  /* ---------- one frame loop ---------- */
  let q = 0;
  const kick = () => {
    if (!q)
      q = requestAnimationFrame(() => {
        q = 0;
        pinPaint();
      });
  };
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', kick);
  kick();

  stackify(pg, [...pg.children].filter((el) => el.matches('section')));
}
