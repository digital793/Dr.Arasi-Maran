/* About page interactive modules: hero, angioplasty explainer, pinned sections, map journey, week schedule */
import { stackify } from './site-main.js';
import './heart-scene.js';

const pg = document.getElementById('pg-about');
if (pg) {
  const $ = (s, r = pg) => r.querySelector(s);
  const $$ = (s, r = pg) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* ---------- About hero v6: portrait in depth that opens into the page ---------- */
  (() => {
    const root = document.querySelector('.ab6');
    if (!root) return;
    const hq = (s, r = root) => r.querySelector(s);
    const hqa = (s, r = root) => [...r.querySelectorAll(s)];
    const track = hq('[data-ab6]');
    const stage = hq('.ab6-stage');
    const slot = hq('.ab6-slot');
    const win = hq('.ab6-win');
    const pt = hq('.ab6-pt');
    const wd = hq('.ab6-wd');
    const bl = hq('.ab6-bl');
    const amb = hq('.ab6-amb');
    const copy = hq('.ab6-copy');
    const cue = hq('.ab6-cue');
    const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const easeOut = (t) => 1 - Math.pow(1 - t, 4);

    const words = [];
    {
      const h = hq('h1');
      const ws = h.textContent.trim().split(/\s+/);
      h.setAttribute('aria-label', ws.join(' '));
      h.textContent = '';
      ws.forEach((w, i) => {
        const m = document.createElement('span');
        m.className = 'm';
        m.setAttribute('aria-hidden', 'true');
        const s = document.createElement('span');
        s.innerHTML = /^(way|through)$/.test(w) ? '<em>' + w + '</em>' : w;
        s.style.setProperty('--d', 0.35 + i * 0.07 + 's');
        m.append(s);
        h.append(m, ' ');
        words.push(m);
      });
    }

    hqa('[data-odo]').forEach((b) => {
      const v = b.dataset.odo;
      b.textContent = '';
      b.setAttribute('aria-label', v);
      [...v].forEach((d, i) => {
        const c = document.createElement('span');
        c.className = 'odo-c';
        c.setAttribute('aria-hidden', 'true');
        const r = document.createElement('span');
        r.className = 'odo-r';
        r.style.setProperty('--od', i * 0.14 + 's');
        for (let n = 0; n < 20; n++) {
          const x = document.createElement('span');
          x.textContent = n % 10;
          r.append(x);
        }
        r.dataset.to = 10 + +d;
        c.append(r);
        b.append(c);
      });
    });
    let rolled = false;
    const roll = () => {
      if (rolled) return;
      rolled = true;
      hqa('.odo-r').forEach((r) => {
        r.style.transform = `translateY(${-r.dataset.to}em)`;
      });
    };

    let W = 0,
      H = 0,
      S = null,
      sized = false;
    const size = () => {
      W = stage.clientWidth;
      H = stage.clientHeight;
      if (W <= 900) {
        const ct = hq('.ab6-cta');
        const st = stage.getBoundingClientRect();
        const cb = ct.getBoundingClientRect().bottom - st.top;
        slot.style.top = Math.round(cb + 22) + 'px';
        slot.style.height = 'auto';
      } else {
        slot.style.top = '';
        slot.style.height = '';
      }
      const st = stage.getBoundingClientRect();
      const sl = slot.getBoundingClientRect();
      S = { l: sl.left - st.left, t: sl.top - st.top, w: sl.width, h: sl.height };
      pt.style.width = S.w + 'px';
      pt.style.height = S.h * 1.14 + 'px';
      if (wd.naturalWidth) {
        const c = Math.max(W / wd.naturalWidth, H / wd.naturalHeight);
        wd.style.width = wd.naturalWidth * c + 'px';
        wd.style.height = wd.naturalHeight * c + 'px';
        wd.dataset.l = (W - wd.naturalWidth * c) * 0.62;
        wd.dataset.t = (H - wd.naturalHeight * c) * 0.3;
      }
      Object.assign(bl.style, {
        left: S.l + 'px',
        top: S.t + 'px',
        width: S.w + 'px',
        height: S.h + 'px',
        borderRadius: '22px',
        overflow: 'hidden'
      });
      sized = true;
    };

    let P = 0,
      T = 0,
      started = false,
      t0 = 0,
      vis = true,
      raf = 0,
      mx = 0,
      my = 0,
      tmx = 0,
      tmy = 0;
    const target = () => {
      const r = track.getBoundingClientRect();
      const span = r.height - innerHeight;
      return span > 10 ? clamp(-r.top / span) : 0;
    };
    function paint(now) {
      if (!sized) size();
      T = target();
      P += (T - P) * 0.1;
      if (Math.abs(T - P) < 0.0003) P = T;
      mx += (tmx - mx) * 0.07;
      my += (tmy - my) * 0.07;
      const e = easeIO(clamp(P / 0.5));
      const ent = started ? easeOut(clamp((now - t0) / 2000)) : 0;
      const il = S.l * (1 - e);
      const it = S.t * (1 - e);
      const ir = (W - S.l - S.w) * (1 - e);
      const ib = (H - S.t - S.h) * (1 - e);
      const rad = 22 * (1 - e);
      win.style.clipPath = `inset(${it.toFixed(1)}px ${ir.toFixed(1)}px ${ib.toFixed(1)}px ${il.toFixed(1)}px round ${rad.toFixed(1)}px)`;
      const ww = W - il - ir;
      const wh = H - it - ib;
      const k = Math.max(ww / S.w, wh / (S.h * 1.14)) * (1 + 0.14 * (1 - ent));
      const pw = S.w * k;
      const ph = S.h * 1.14 * k;
      const drift = (1 - e) * (-P * S.h * 0.25) + my * -10 * (1 - e);
      pt.style.transform = `translate3d(${(il + (ww - pw) / 2 + mx * -12 * (1 - e)).toFixed(2)}px,${(it + (wh - ph) * 0.35 + drift).toFixed(2)}px,0) scale(${k.toFixed(4)})`;
      const wo = clamp((e - 0.18) / 0.4);
      wd.style.opacity = wo.toFixed(3);
      if (wd.dataset.l) {
        const s = 1.12 - 0.12 * e;
        wd.style.transform = `translate3d(${(+wd.dataset.l).toFixed(1)}px,${(+wd.dataset.t).toFixed(1)}px,0) scale(${s.toFixed(4)})`;
        wd.style.transformOrigin = `${W / 2 - wd.dataset.l}px ${H * 0.4 - wd.dataset.t}px`;
      }
      amb.style.transform = `translate3d(${(mx * 16).toFixed(1)}px,${(my * 12 + P * 40).toFixed(1)}px,0)`;
      amb.style.opacity = (1 - e * 0.6).toFixed(3);
      const fo = clamp(P / 0.2);
      words.forEach((w, i) => {
        w.style.transform = fo ? `translate3d(0,${(-fo * (30 + i * 14)).toFixed(1)}px,0)` : '';
      });
      copy.style.opacity = (1 - clamp((P - 0.03) / 0.15)).toFixed(3);
      copy.style.visibility = P > 0.2 ? 'hidden' : '';
      if (started && cue) cue.style.opacity = (1 - fo).toFixed(3);
      win.style.setProperty('--ov', clamp((P - 0.38) / 0.2).toFixed(3));
      const ov = P > 0.54;
      root.classList.toggle('ov', ov);
      if (ov) roll();
      const busy =
        Math.abs(T - P) > 0.0003 ||
        Math.abs(tmx - mx) > 0.001 ||
        Math.abs(tmy - my) > 0.001 ||
        (started && now - t0 < 2100);
      return busy;
    }
    function loop(now) {
      raf = 0;
      if (!vis) return;
      if (paint(now)) raf = requestAnimationFrame(loop);
    }
    const kick = () => {
      if (!RM && !raf && vis) raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (started) return;
      size();
      started = true;
      t0 = performance.now();
      root.classList.add('go');
      kick();
    };
    [pt, wd].forEach((i) => {
      if (!i.complete) {
        i.addEventListener(
          'load',
          () => {
            sized = false;
            kick();
          },
          { once: true }
        );
      }
    });
    new IntersectionObserver((es) =>
      es.forEach((e) => {
        vis = e.isIntersecting;
        if (vis) kick();
      })
    ).observe(stage);
    addEventListener('scroll', kick, { passive: true });
    addEventListener('resize', () => {
      sized = false;
      kick();
    });
    if (FINE) {
      stage.addEventListener('pointermove', (e) => {
        const r = stage.getBoundingClientRect();
        tmx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
        tmy = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
        kick();
      });
    }
    stage.addEventListener('pointerleave', () => {
      tmx = tmy = 0;
      kick();
    });
    if (RM) {
      root.classList.add('go', 'ov');
      roll();
    } else {
      start();
    }
  })();

  /* ---------- About: angioplasty explainer — artery diagram with three steps ---------- */
  (() => {
    const sec = document.querySelector('.ab3-proc');
    if (!sec) return;
    const q = (s, r = sec) => r.querySelector(s);
    const qa = (s, r = sec) => [...r.querySelectorAll(s)];
    const NS = 'http://www.w3.org/2000/svg',
      svg = q('.ab3p-stage svg'),
      stage = q('.ab3p-stage');
    const VW = 900,
      VH = 540,
      C = 270,
      R = 124,
      T = 34,
      X0 = 470,
      S = 96;
    svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
    const wall = q('.ab3p-wall');
    wall.setAttribute('y', C - R - T);
    wall.setAttribute('height', 2 * (R + T));
    q('.ab3p-tun').setAttribute('d', `M-20 ${C - R - T * 0.5}H${VW + 20}M-20 ${C + R + T * 0.5}H${VW + 20}`);
    const tags = qa('.ab3p-tag');
    tags.forEach((t) => {
      t.style.top = ((C - R - T - 34) / VH) * 100 + '%';
      t.style.left = (X0 / VW) * 100 + '%';
    });
    const lum = q('.ab3p-lum'),
      plq = q('.ab3p-plq'),
      edge = q('.ab3p-edge'),
      cat = q('.ab3p-cat'),
      cat2 = q('.ab3p-cat2'),
      wire = q('.ab3p-wire'),
      bal = q('.ab3p-bal'),
      stent = q('.ab3p-stent'),
      ptsG = q('.ab3p-pts');
    const tabs = qa('[role=tab]'),
      rings = qa('.ab3p-n .r');
    const mix = (a, b, t) => a + (b - a) * t;
    const K = { w: 2.2, b: 3.4, c: 2.6, e: 3.2, p: 4 };
    const TG = [
      { w: 1, b: 0, c: 0, e: 0, p: 0 },
      { w: 1, b: 1, c: 1, e: 1, p: 1 },
      { w: 0, b: 0, c: 1, e: 1, p: 1 }
    ];
    const cur = { w: 0, b: 0, c: 0, e: 0, p: 0 };
    let tgt = { ...cur },
      step = 0;
    const g = (x) => Math.exp(-(((x - X0) / S) ** 2));
    const g2 = (x) => Math.exp(-(((x - X0 - 64) / 48) ** 2));
    const plT = (x) => R * 0.6 * (1 - 0.84 * cur.c) * Math.min(1, g(x) + 0.32 * g2(x));
    const plB = (x) => R * 0.44 * (1 - 0.84 * cur.c) * Math.min(1, g(x + 30) + 0.25 * g2(x - 120));
    const top = (x) => C - R + plT(x);
    const bot = (x) => C + R - plB(x);
    const half = (x) => (bot(x) - top(x)) / 2;
    const mid = (x) => (top(x) + bot(x)) / 2;
    const XS = [];
    for (let x = -20; x <= VW + 20; x += 10) XS.push(x);
    const f = (n) => n.toFixed(1);
    const N = 64,
      P = [];
    for (let i = 0; i < N; i++) {
      const c = document.createElementNS(NS, 'circle');
      const r = 2.6 + Math.random() * 2.2;
      c.setAttribute('r', r.toFixed(2));
      c.style.opacity = (0.55 + Math.random() * 0.4).toFixed(2);
      ptsG.append(c);
      P.push({ el: c, x: Math.random() * (VW + 60) - 30, v: (Math.random() * 2 - 1) * 0.88, s: 0.8 + Math.random() * 0.4 });
    }
    function render() {
      const d =
        'M' +
        XS.map((x) => `${x} ${f(top(x))}`).join('L') +
        'L' +
        XS.slice()
          .reverse()
          .map((x) => `${x} ${f(bot(x))}`)
          .join('L') +
        'Z';
      lum.setAttribute('d', d);
      const pa = XS.filter((x) => plT(x) > 0.4);
      const pb = XS.filter((x) => plB(x) > 0.4);
      let pd = '';
      if (pa.length) pd += `M${pa[0]} ${C - R}` + pa.map((x) => `L${x} ${f(top(x))}`).join('') + `L${pa[pa.length - 1]} ${C - R}Z`;
      if (pb.length) pd += `M${pb[0]} ${C + R}` + pb.map((x) => `L${x} ${f(bot(x))}`).join('') + `L${pb[pb.length - 1]} ${C + R}Z`;
      plq.setAttribute('d', pd);
      edge.setAttribute('d', `M-20 ${C - R}H${VW + 20}M-20 ${C + R}H${VW + 20}`);
      const w = cur.w,
        tip = mix(-60, 300, clamp(w / 0.5)),
        wx = tip + clamp((w - 0.38) / 0.62) * 420;
      cat.setAttribute('d', w > 0.005 ? `M-60 ${C}H${f(tip)}` : '');
      cat2.setAttribute('d', w > 0.005 ? `M-60 ${C}H${f(tip)}` : '');
      wire.setAttribute('d', wx > tip + 1 ? `M${f(tip)} ${C}H${f(wx)}` : '');
      const hb = half(X0);
      bal.setAttribute('cy', C);
      bal.setAttribute('cx', X0);
      bal.setAttribute('ry', f(4 + cur.b * Math.max(0, hb - 5)));
      bal.style.opacity = clamp(cur.b * 6).toFixed(3);
      if (cur.p > 0.01) {
        const x0 = X0 - 112,
          x1 = X0 + 112,
          st = 37.33,
          rad = (x) => 6 + cur.e * Math.max(0, half(x) - 8),
          cy = (x) => mix(C, mid(x), cur.e);
        let s = '';
        for (let x = x0; x < x1; x += st) {
          const xa = x,
            xb = Math.min(x + st, x1);
          s += `M${xa} ${f(cy(xa) - rad(xa))}L${xb} ${f(cy(xb) + rad(xb))}M${xa} ${f(cy(xa) + rad(xa))}L${xb} ${f(cy(xb) - rad(xb))}`;
        }
        s += `M${x0} ${f(cy(x0) - rad(x0))}` + [...Array(12)].map((_, i) => `L${f(x0 + ((i + 1) * (x1 - x0)) / 12)} ${f(cy(x0 + ((i + 1) * (x1 - x0)) / 12) - rad(x0 + ((i + 1) * (x1 - x0)) / 12))}`).join('');
        s += `M${x0} ${f(cy(x0) + rad(x0))}` + [...Array(12)].map((_, i) => `L${f(x0 + ((i + 1) * (x1 - x0)) / 12)} ${f(cy(x0 + ((i + 1) * (x1 - x0)) / 12) + rad(x0 + ((i + 1) * (x1 - x0)) / 12))}`).join('');
        stent.setAttribute('d', s);
        stent.style.opacity = cur.p.toFixed(3);
      } else {
        stent.setAttribute('d', '');
      }
      for (const p of P) {
        const x = Math.max(-20, Math.min(VW + 20, p.x));
        p.el.setAttribute('cx', f(p.x));
        p.el.setAttribute('cy', f(mid(x) + p.v * half(x) * 0.86));
      }
    }
    function flow(dt) {
      const open = 0.22 + 0.78 * cur.c,
        block = 1 - 0.88 * cur.b,
        base = (26 + 150 * open) * block;
      for (const p of P) {
        const x = Math.max(-20, Math.min(VW + 20, p.x)),
          loc = 0.3 + 0.7 * clamp(half(x) / R);
        p.x += base * loc * p.s * dt;
        if (p.x > VW + 30) {
          p.x = -30 - Math.random() * 40;
          p.v = (Math.random() * 2 - 1) * 0.88;
        }
      }
    }
    let auto = false,
      started = false,
      tAuto = 0;
    const DUR = 3200;
    let vis = false,
      raf = 0,
      last = 0;
    function setStep(k, user) {
      step = k;
      tgt = { ...TG[k] };
      tabs.forEach((t, i) => {
        const on = i === k;
        t.setAttribute('aria-selected', on);
        t.tabIndex = on ? 0 : -1;
      });
      tags.forEach((t, i) => t.classList.toggle('on', i === k));
      stage.setAttribute('aria-labelledby', tabs[k].id);
      if (user) {
        auto = false;
        rings.forEach((r) => (r.style.strokeDashoffset = 1));
      }
      if (RM) {
        Object.assign(cur, tgt);
        render();
      } else {
        wake();
      }
    }
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => setStep(i, true));
      t.addEventListener('keydown', (e) => {
        const k = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
        if (e.key === 'Home' || e.key === 'End') {
          e.preventDefault();
          const n = e.key === 'Home' ? 0 : 2;
          setStep(n, true);
          tabs[n].focus();
          return;
        }
        if (!k) return;
        e.preventDefault();
        const n = (i + k + 3) % 3;
        setStep(n, true);
        tabs[n].focus();
      });
    });
    function frame(now) {
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      for (const k in cur) {
        const a = 1 - Math.exp(-K[k] * dt);
        cur[k] += (tgt[k] - cur[k]) * a;
      }
      flow(dt);
      render();
      if (auto && started) {
        tAuto += dt * 1000;
        const fr = clamp(tAuto / DUR);
        rings[step].style.strokeDashoffset = (1 - fr).toFixed(3);
        if (fr >= 1) {
          rings[step].style.strokeDashoffset = 0;
          if (step < 2) {
            tAuto = 0;
            setStep(step + 1, false);
          } else {
            auto = false;
            setTimeout(() => rings.forEach((r) => (r.style.strokeDashoffset = 1)), 600);
          }
        }
      }
      raf = vis ? requestAnimationFrame(frame) : 0;
    }
    function wake() {
      if (!raf && vis && !RM) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    }
    sec.classList.add('ab3p-js');
    new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          vis = e.isIntersecting;
          if (vis && e.intersectionRatio >= 0.3) {
            stage.classList.add('ab3p-in');
            if (!started) {
              started = true;
              setStep(step, false);
            }
          }
          if (vis) wake();
        }),
      { threshold: [0, 0.3] }
    ).observe(stage);
    if (RM) {
      Object.assign(cur, TG[0]);
      stage.classList.add('ab3p-in');
      P.forEach((p, i) => {
        p.x = (i / N) * (VW + 40) - 20;
      });
      render();
    } else {
      render();
    }
    tags[0].classList.add('on');
    window.__abProc = {
      set: (k) => {
        if (k !== step) setStep(k, false);
      },
      rings
    };

    /* the lit cut-away takes over from the drawing when WebGL/canvas scenes are available */
    const scene = window.SX && window.SX.scene(stage, 'ap');
    if (scene) {
      const follow = () => scene.set(Math.max(0, tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true')), '');
      new MutationObserver(follow).observe(q('.ab3p-steps'), { attributes: true, subtree: true, attributeFilter: ['aria-selected'] });
      follow();
    }
  })();

  /* ---------- Pinned sections, treatments, credentials, journey map, stack, parallax ---------- */
  const PINS = [];
  $$('section[data-pin]').forEach((sec) => {
    const n = +sec.dataset.pin,
      t = document.createElement('div'),
      s = document.createElement('div');
    t.className = 'pin-t';
    s.className = 'pin-s';
    t.style.setProperty('--n', n);
    const after = $$('[data-pin-after]', sec);
    after.forEach((x) => x.remove());
    [...sec.children].forEach((c) => s.append(c));
    t.append(s);
    sec.append(t);
    if (after.length) {
      const w = document.createElement('div');
      w.className = 'w pin-after';
      after.forEach((x) => w.append(x));
      sec.append(w);
    }
    PINS.push({ sec, t, n, cb: [] });
  });
  const pinOf = (sec) => PINS.find((p) => p.sec === sec);
  const pinProg = (p) => {
    if (RM) return null;
    const r = p.t.getBoundingClientRect(),
      span = r.height - innerHeight;
    return span > 20 ? clamp(-r.top / span) : null;
  };
  const pinGo = (p, k) => {
    const r = p.t.getBoundingClientRect(),
      span = r.height - innerHeight;
    scrollTo({ top: scrollY + r.top + ((k + 0.5) / p.n) * 0.8 * span, behavior: RM ? 'auto' : 'smooth' });
  };
  const pinPaint = () => {
    PINS.forEach((p) => {
      const v = pinProg(p);
      if (v === null) return;
      const f = Math.min(v / 0.8, 1) * p.n - 1e-6,
        k = Math.min(p.n - 1, Math.max(0, Math.floor(f)));
      p.cb.forEach((fn) => fn(k, clamp(f - k), v));
    });
  };

  $$('[data-tr]').forEach((box) => {
    const tb = $$('[role=tab]', box),
      ims = $$('.ab4-ims img', box),
      caps = $$('.ab4-cap', box);
    let k = -1;
    const pin = pinOf(box.closest('section'));
    tb.forEach((b, i) => {
      const li = b.parentElement,
        pn = document.createElement('div');
      pn.className = 'ab4-acc';
      pn.innerHTML = `<div class="ab4-acc-in"><div class="ab4-acc-im"><img alt="" src="${
        ims[i].dataset.un ? `https://images.unsplash.com/photo-${ims[i].dataset.un}?auto=format&fit=crop&w=900&q=75` : ims[i].src
      }"></div><p>${$('p', caps[i]).textContent}</p></div>`;
      li.append(pn);
    });
    const lis = tb.map((b) => b.parentElement);
    const show = (n) => {
      if (n === k) return;
      k = n;
      tb.forEach((b, i) => {
        b.setAttribute('aria-selected', i === n);
        b.setAttribute('aria-expanded', i === n);
        b.tabIndex = i === n ? 0 : -1;
      });
      lis.forEach((l, i) => l.classList.toggle('open', i === n));
      ims.forEach((m, i) => m.classList.toggle('on', i === n));
      caps.forEach((c, i) => c.classList.toggle('on', i === n));
    };
    if (pin) {
      pin.cb.push((n, f) => {
        show(n);
        tb.forEach((b, i) => $('s', b).style.setProperty('--f', i < n ? 1 : i === n ? f.toFixed(3) : 0));
      });
    }
    tb.forEach((b, i) => {
      b.addEventListener('click', () => {
        if (pin && pinProg(pin) !== null) pinGo(pin, i);
        else show(i);
      });
      b.addEventListener('keydown', (e) => {
        const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (!d) return;
        e.preventDefault();
        const n = clamp(i + d, 0, tb.length - 1);
        tb[n].focus();
        tb[n].click();
      });
    });
    show(0);
  });

  $$('[data-cr]').forEach((box) => {
    const tb = $$('[role=tab]', box),
      px = $$('.ab4-crx', box),
      ind = $('.ab4-ind', box),
      ol = $('.ab4-letters', box);
    let k = 0;
    const pin = pinOf(box.closest('section'));
    const place = () => {
      const b = tb[k];
      if (!b || !ind) return;
      const rg = document.createRange();
      rg.selectNodeContents(b.firstChild);
      const r = rg.getBoundingClientRect(),
        o = ol.getBoundingClientRect();
      ind.style.width = r.width + 'px';
      ind.style.transform = `translate(${(r.left - o.left).toFixed(1)}px,${(r.bottom - o.bottom + 8).toFixed(1)}px)`;
    };
    const show = (n, force) => {
      if (n === k && !force) return;
      k = n;
      tb.forEach((b, i) => {
        b.setAttribute('aria-selected', i === n);
        b.tabIndex = i === n ? 0 : -1;
      });
      px.forEach((p, i) => p.classList.toggle('on', i === n));
      place();
    };
    if (pin) pin.cb.push((n) => show(n));
    tb.forEach((b, i) => {
      b.addEventListener('click', () => {
        if (pin && pinProg(pin) !== null) pinGo(pin, i);
        else show(i);
      });
      b.addEventListener('keydown', (e) => {
        const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!d) return;
        e.preventDefault();
        const n = clamp(i + d, 0, tb.length - 1);
        tb[n].focus();
        tb[n].click();
      });
    });
    ol.addEventListener('transitionend', (e) => { if (e.target.parentElement === ol) place(); });
    addEventListener('resize', place);
    if (document.fonts) document.fonts.ready.then(place);
    show(0, true);
  });

  {
    const sec = $('#ab-proc'),
      pin = sec && pinOf(sec);
    if (pin) {
      const tabs = $$('[role=tab]', sec);
      pin.cb.push((n, f) => {
        const A = window.__abProc;
        if (!A) return;
        A.set(n);
        A.rings.forEach((r, i) => (r.style.strokeDashoffset = i < n ? 0 : i === n ? (1 - f).toFixed(3) : 1));
      });
      tabs.forEach((t, i) =>
        t.addEventListener(
          'click',
          (e) => {
            if (pinProg(pin) !== null) {
              e.stopImmediatePropagation();
              pinGo(pin, i);
            }
          },
          true
        )
      );
    }
  }

  const jr = $('[data-jr]'),
    mj = jr && $('[data-mj]', jr),
    tabs = jr ? $$('.ab3-tabs button', jr) : [],
    arts = jr ? $$('.ab3-jc article', jr) : [];
  const STOPS = [0.12, 0.53, 0.9];
  const km = jr && $('[data-km]', jr),
    big = jr ? $$('.ab3-jbig span', jr) : [];
  let jk = -1;
  const setChapter = (k) => {
    if (k === jk) return;
    jk = k;
    tabs.forEach((t, i) => {
      t.setAttribute('aria-selected', i === k);
      t.tabIndex = i === k ? 0 : -1;
    });
    arts.forEach((a, i) => a.classList.toggle('on', i === k));
  };
  const jrProg = () => {
    const r = jr.getBoundingClientRect(),
      span = r.height - innerHeight;
    return span > 40 ? clamp(-r.top / span) : null;
  };
  const jrPaint = () => {
    if (!jr) return;
    const s = jrProg();
    if (s === null) return;
    if (mj) mj.dataset.p = s.toFixed(4);
    const f = [clamp(s / 0.34), clamp((s - 0.34) / 0.38), clamp((s - 0.72) / 0.28)];
    tabs.forEach((t, i) => $('s', t).style.setProperty('--f', f[i].toFixed(3)));
    setChapter(s < 0.34 ? 0 : s < 0.72 ? 1 : 2);
    if (km) {
      const v = 14500 * (clamp((s - 0.1) / 0.3) - clamp((s - 0.5) / 0.34));
      km.textContent = (Math.round(v / 50) * 50).toLocaleString('en-IN');
    }
    if (big.length) {
      const bk = s < 0.34 ? 0 : s < 0.72 ? 1 : 2;
      big.forEach((b, i) => b.classList.toggle('on', i === bk));
      big[0].parentElement.style.transform = `translate3d(${(-s * 12).toFixed(2)}%,0,0)`;
    }
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => {
      const s = jrProg();
      if (s === null) {
        setChapter(i);
        if (mj) mj.dataset.p = [0.2, 0.6, 1][i];
        $$('s', jr).forEach((x, j) => x.style.setProperty('--f', j <= i ? 1 : 0));
        return;
      }
      const r = jr.getBoundingClientRect(),
        y = scrollY + r.top + STOPS[i] * (r.height - innerHeight);
      scrollTo({ top: y, behavior: RM ? 'auto' : 'smooth' });
    });
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      const n = tabs[(i + d + tabs.length) % tabs.length];
      n.focus();
      n.click();
    });
  });
  if (jr) setChapter(0);

  const stack = $$('[data-stack] > li');
  const stackPaint = () => {
    if (RM || !stack.length) return;
    stack.forEach((li, i) => {
      const nx = stack[i + 1],
        card = li.firstElementChild;
      if (!nx) {
        card.style.setProperty('--s', 1);
        return;
      }
      const a = li.getBoundingClientRect(),
        b = nx.getBoundingClientRect(),
        h = a.height || 1;
      const p = clamp((a.bottom - b.top) / h);
      card.style.setProperty('--s', (1 - p * 0.06).toFixed(4));
    });
  };

  const par = $$('[data-par]').map((el) => ({ el, k: parseFloat(el.dataset.par) || 0 }));
  const parPaint = () => {
    if (RM) return;
    const vh = innerHeight;
    par.forEach((o) => {
      const r = o.el.parentElement.getBoundingClientRect();
      if (r.bottom < -80 || r.top > vh + 80) return;
      const y = (r.top + r.height / 2 - vh / 2) * o.k;
      o.el.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`;
    });
  };

  $$('[data-st]').forEach((g) => [...g.children].forEach((c, i) => c.style.setProperty('--i', i)));
  {
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add(e.target.hasAttribute('data-st') ? 'st-in' : 'in');
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.15, rootMargin: '0px 0px -6% 0px' }
    );
    $$('[data-st]').forEach((g) => io.observe(g));
    $$('[data-st1] > li').forEach((l) => io.observe(l));
  }

  stackify(pg, [...pg.children].filter((el) => el.matches('section,.ab6')));

  let q = 0;
  const frame = () => {
    q = 0;
    pinPaint();
    jrPaint();
    stackPaint();
    parPaint();
  };
  const kick = () => {
    if (!q) q = requestAnimationFrame(frame);
  };
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', kick);
  kick();

  /* ---------- Week schedule picker (Where to see me) ---------- */
  (() => {
    const g = document.querySelector('[data-wk]');
    if (!g) return;
    const qAll = (s, r = g) => [...r.querySelectorAll(s)];
    const days = qAll('.ab3-wh-wk button'),
      hs = qAll('.ab3-wh-h'),
      ind = g.querySelector('.ab3-wh-ind'),
      wk = g.querySelector('.ab3-wh-wk');
    const NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const today = (() => {
      try {
        const n = new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'Asia/Kolkata' }).format(new Date());
        return Math.max(0, NAMES.indexOf(n));
      } catch {
        return new Date().getDay();
      }
    })();
    let cur = -1;
    const place = () => {
      const b = days[cur];
      if (!b || !ind) return;
      const r = b.getBoundingClientRect(),
        w = wk.getBoundingClientRect();
      ind.style.width = r.width + 'px';
      ind.style.transform = `translateX(${r.left - w.left}px)`;
    };
    const pick = (d, focus) => {
      cur = d;
      days.forEach((b, i) => {
        b.setAttribute('aria-selected', i === d);
        b.tabIndex = i === d ? 0 : -1;
      });
      const h = days[d].dataset.h;
      qAll('.ab3-wh-x').forEach((x) => {
        const on = x.dataset.h === h;
        x.classList.toggle('on', on);
        if (on) {
          x.querySelector('.ab3-wh-day').textContent = (d === today ? 'Today, ' : '') + NAMES[d];
          const bk = x.querySelector('.btn.p');
          if (bk && (h === 'a' || h === 'k')) {
            bk.setAttribute('href', `book-appointment.html?hospital=${h === 'a' ? 'apollo' : 'kaveri'}&day=${d}`);
          }
        }
      });
      place();
      if (focus) days[d].focus();
    };
    days.forEach((b, i) => {
      if (i === today) b.classList.add('today');
      b.addEventListener('click', () => pick(i));
      b.addEventListener('keydown', (e) => {
        const k = { ArrowRight: 1, ArrowLeft: -1, Home: -99, End: 99 }[e.key];
        if (k === undefined) return;
        e.preventDefault();
        pick(Math.min(6, Math.max(0, k === -99 ? 0 : k === 99 ? 6 : i + k)), true);
      });
    });
    hs.forEach((h) =>
      h.addEventListener('click', () => {
        const on = h.getAttribute('aria-pressed') !== 'true';
        hs.forEach((x) => x.setAttribute('aria-pressed', x === h && on));
        if (on) {
          g.dataset.f = h.dataset.h;
          if (days[cur].dataset.h !== h.dataset.h) {
            const n = days.findIndex((b, i) => i >= today && b.dataset.h === h.dataset.h);
            pick(n >= 0 ? n : days.findIndex((b) => b.dataset.h === h.dataset.h));
          }
        } else {
          delete g.dataset.f;
        }
      })
    );
    pick(today);
    window.addEventListener('cms:ready', () => pick(cur)); // clinic days may have changed in the admin
    addEventListener('resize', place);
    new ResizeObserver(place).observe(wk);
    if (document.fonts) document.fonts.ready.then(place);
  })();
}
