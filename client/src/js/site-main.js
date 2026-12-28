/* Shared UI & interactive components for Dr. Arasi Maran multi-page website */

const HERO_IMG = '/assets/images/hero-doctor.webp';
const PORTRAIT_IMG = '/assets/images/doctor-portrait.webp';
const UN = (id, w = 1200) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75`;
const RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const IS_EDITOR = new URLSearchParams(location.search).get('cmsEditor') === '1';

function extractYtId(raw) {
  const m = String(raw || '').match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return m ? m[1] : (/^[a-zA-Z0-9_-]{11}$/.test(String(raw || '').trim()) ? String(raw).trim() : '');
}

document.documentElement.classList.add('v-js');

/* ---------- Ensure portrait, hero, and unsplash image slots are populated ---------- */
$$('img[data-src-hero]').forEach((i) => {
  if (!i.getAttribute('src')) i.src = HERO_IMG;
});
$$('img[data-src-portrait], img[data-port]').forEach((i) => {
  if (!i.getAttribute('src')) i.src = PORTRAIT_IMG;
});
$$('img[data-un]').forEach((i) => {
  if (!i.getAttribute('src') && i.dataset.un) {
    i.src = UN(i.dataset.un, 1400);
  }
});

addEventListener(
  'error',
  (e) => {
    const t = e.target;
    if (t && t.tagName === 'IMG') t.classList.add('v-broken');
  },
  true
);
$$('img').forEach((i) => {
  i.removeAttribute('loading');
  i.addEventListener('load', () => i.classList.remove('v-broken'));
  if (i.complete && i.naturalWidth === 0 && i.src) i.classList.add('v-broken');
});

/* ---------- Metrics ticker (Home) ---------- */
(() => {
  const tk = document.getElementById('tk');
  const pz = document.getElementById('pz');
  if (!tk || !pz) return;
  const fm = (x) => (+x.dataset.to).toLocaleString() + (x.dataset.s || '');
  if (!RM) {
    const tr = tk.firstElementChild;
    const c = tr.firstElementChild.cloneNode(true);
    c.setAttribute('aria-hidden', 'true');
    tr.append(c);
    const mi = tr.firstElementChild.querySelectorAll('i');
    mi.forEach((el) => {
      el.textContent = '0';
    });
    new IntersectionObserver(
      (es, o) =>
        es.forEach((x) => {
          if (!x.isIntersecting) return;
          o.unobserve(x.target);
          mi.forEach((el) => {
            const to = +el.dataset.to;
            const t0 = performance.now();
            (function f(t) {
              const p = Math.min((t - t0) / 1800, 1);
              el.textContent =
                p === 1 ? fm(el) : Math.round(to * (1 - Math.pow(1 - p, 3))).toLocaleString();
              if (p < 1) requestAnimationFrame(f);
            })(t0);
          });
        }),
      { threshold: 0.3 }
    ).observe(tk);
    pz.onclick = () => {
      const p = tk.classList.toggle('ps');
      pz.setAttribute('aria-pressed', p);
      pz.lastElementChild.textContent = p ? 'Play motion' : 'Pause motion';
    };
  }
})();

/* ---------- ECG waveform paths & #nb counter (shared where present) ---------- */
(() => {
  let d = 'M0 28';
  for (let i = 0; i < 3; i++) {
    d += 'H' + (60 + 300 * i) + 'h40q10 -12 20 0h14l6 6l10 -50l10 66l6 -20h20q16 -22 32 0';
  }
  d += 'H900';
  if (window.s1) window.s1.setAttribute('d', d);
  if (window.s2) window.s2.setAttribute('d', d);

  d = 'M0 48';
  for (let i = 0; i < 3; i++) {
    d += 'H' + (66 + 200 * i) + 'h10q5 -8 10 0h6l3 5l6 -40l6 48l3 -13h8q8 -10 16 0';
  }
  d += 'H600';
  if (window.j1) window.j1.setAttribute('d', d);
  if (window.j2) window.j2.setAttribute('d', d);

  window.__animNb = function () {
    const nb = document.getElementById('nb');
    if (!nb) return;
    const fm = (x) => (+x.dataset.to).toLocaleString() + (x.dataset.s || '');
    const e = [...nb.querySelectorAll('b')];
    e.forEach((x) => {
      const to = +x.dataset.to;
      const t0 = performance.now();
      (function f(t) {
        const p = Math.min((t - t0) / 1600, 1);
        x.textContent =
          p === 1 ? fm(x) : Math.round(to * (1 - Math.pow(1 - p, 3))).toLocaleString();
        if (p < 1) requestAnimationFrame(f);
      })(t0);
    });
  };

  const nb = document.getElementById('nb');
  if (nb) {
    new IntersectionObserver(
      (es, o) =>
        es.forEach((y) => {
          if (!y.isIntersecting) return;
          o.unobserve(y.target);
          window.__animNb();
        }),
      { threshold: 0.2 }
    ).observe(nb);
  }
})();

/* ---------- A+ toggle, CTA heart/pulse decorators, header, floating actions, splash & hero ECG ---------- */
(() => {
  const root = document.documentElement;
  const hro = document.querySelector('.hro');
  const ecg = hro && hro.querySelector('.hro-ecg');
  const bgImg = hro && hro.querySelector('.hro-bg img');
  const store = {
    get: (k) => {
      try {
        return localStorage.getItem(k);
      } catch {
        return null;
      }
    },
    set: (k, v) => {
      try {
        localStorage.setItem(k, v);
      } catch {
        /* ignore */
      }
    }
  };

  /* A+ : larger text */
  const hb = document.querySelector('.hb');
  const bk = hb && hb.querySelector(':scope > .btn');
  if (hb) {
    const a = document.createElement('button');
    a.type = 'button';
    a.className = 'hz-a';
    a.textContent = 'A+';
    a.setAttribute('aria-label', 'Larger text');
    const set = (on) => {
      root.classList.toggle('hz-lg', on);
      a.setAttribute('aria-pressed', on);
      store.set('hz-lg', on ? '1' : '0');
    };
    a.onclick = () => set(!root.classList.contains('hz-lg'));
    hb.insertBefore(a, bk || document.getElementById('mb'));
    set(store.get('hz-lg') === '1');
  }

  /* CTAs: heart + heartbeat underline */
  const HEART =
    '<svg class="ic-h" viewBox="0 0 24 22" aria-hidden="true"><path d="M12 20.4S3.8 15.2 1.9 10.4C.5 6.9 2.8 2.8 6.7 2.8c2.4 0 4.1 1.4 5.3 3.2 1.2-1.8 2.9-3.2 5.3-3.2 3.9 0 6.2 4.1 4.8 7.6C20.2 15.2 12 20.4 12 20.4z"/></svg>';
  const PULSE =
    '<svg class="ic-p" viewBox="0 0 24 16" aria-hidden="true"><path pathLength="1" d="M0 9h6l2 -3 2 3h1.5l2 -8 2.5 14 1.8 -6H24"/></svg>';
  const deco = (el) => {
    if (el.classList.contains('hz-c') || el.closest('.ld')) return;
    el.classList.add('hz-c');
    const txt = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
    if (!txt.length) return;
    const lb = document.createElement('span');
    lb.className = 'hz-lb';
    txt[0].before(lb);
    txt.forEach((n) => lb.append(n));
    const h = el.getAttribute('href') || '';
    const book =
      /book-appointment\.html|#\/book|tel:/.test(h) &&
      !el.closest('.bar') &&
      !el.querySelector('svg');
    el.classList.add(book ? 'hz-bk' : 'hz-pl');
    lb.insertAdjacentHTML(
      'beforebegin',
      `<span class="hz-ic" aria-hidden="true">${book ? HEART : ''}${PULSE}</span>`
    );
  };
  const decoAll = (r) => r.querySelectorAll('.btn,.hro-b').forEach(deco);
  decoAll(document);
  new MutationObserver((ms) =>
    ms.forEach((m) =>
      m.addedNodes.forEach((n) => {
        if (n.nodeType === 1) {
          if (n.matches('.btn,.hro-b')) deco(n);
          decoAll(n);
        }
      })
    )
  ).observe(document.body, { childList: true, subtree: true });

  /* Mobile menu icon */
  const mb = document.getElementById('mb');
  if (mb) {
    mb.setAttribute('aria-label', 'Menu');
    mb.innerHTML = '<span class="mbi" aria-hidden="true"></span>';
  }

  /* Header transparency over hero vs subpages */
  {
    const hd = document.getElementById('hd');
    const nv = document.getElementById('nv');
    const bg = document.querySelector('.hro-bg');
    if (bg) {
      const t = document.createElement('div');
      t.className = 'hz-topg';
      t.setAttribute('aria-hidden', 'true');
      bg.after(t);
    }
    const hz = () => {
      if (!hd) return;
      const tp = document.getElementById('top');
      const home = tp && !tp.hidden && !document.body.classList.contains('sub');
      let on;
      if (home && bg) {
        const nx = document.querySelector('#top > .mt');
        on =
          Math.min(bg.getBoundingClientRect().bottom, nx ? nx.getBoundingClientRect().top : 1e9) <
          (innerWidth < 901 ? 40 : 90);
      } else {
        on = scrollY > 40;
      }
      if (nv && nv.classList.contains('open')) on = true;
      hd.classList.toggle('on', on);
    };
    addEventListener('scroll', hz, { passive: true });
    addEventListener('resize', hz);
    if (mb) mb.addEventListener('click', () => setTimeout(hz, 0));
    setTimeout(hz, 0);
  }

  /* Floating chat + WhatsApp buttons */
  {
    const old = document.querySelector('.hro-chat');
    const c = document.createElement('a');
    c.className = 'hz-chat';
    c.href = old ? old.getAttribute('href') : 'book-appointment.html?hospital=general';
    c.setAttribute('aria-label', 'Chat with us');
    c.innerHTML =
      '<span class="lb" aria-hidden="true">Let’s chat</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.6 3.8c-.5.4-1.4.1-1.4-.6z"/><circle cx="8.5" cy="9.6" r="1.1"/><circle cx="12" cy="9.6" r="1.1"/><circle cx="15.5" cy="9.6" r="1.1"/></svg>';
    document.body.appendChild(c);
    if (old) old.remove();

    const WA_NUMBER = '';
    const msg = 'Hello Dr. Arasi Maran’s team, I would like to ask about an appointment.';
    const w = document.createElement('a');
    w.className = 'hz-wa';
    w.href = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(msg);
    w.target = '_blank';
    w.rel = 'noopener';
    w.setAttribute('aria-label', 'Message us on WhatsApp');
    w.innerHTML =
      '<span class="lb" aria-hidden="true">WhatsApp us</span><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16.04 3C8.86 3 3.03 8.82 3.03 16c0 2.29.6 4.53 1.74 6.5L3 29l6.66-1.74A12.96 12.96 0 0 0 16.04 29C23.2 29 29.04 23.18 29.04 16S23.2 3 16.04 3zm0 23.8c-1.95 0-3.86-.52-5.53-1.51l-.4-.24-3.95 1.03 1.05-3.85-.26-.4A10.76 10.76 0 0 1 5.24 16c0-5.96 4.85-10.8 10.8-10.8 5.96 0 10.8 4.84 10.8 10.8 0 5.95-4.84 10.8-10.8 10.8zm5.92-8.09c-.32-.16-1.92-.95-2.22-1.06-.3-.11-.51-.16-.73.16-.21.32-.83 1.06-1.02 1.27-.19.22-.38.24-.7.08-.32-.16-1.37-.5-2.6-1.6-.96-.86-1.61-1.91-1.8-2.24-.19-.32-.02-.5.14-.66.15-.14.32-.38.49-.57.16-.19.21-.32.32-.54.11-.21.05-.4-.03-.57-.08-.16-.73-1.75-1-2.4-.26-.63-.53-.54-.73-.55h-.62c-.21 0-.57.08-.86.4-.3.32-1.13 1.1-1.13 2.69 0 1.58 1.16 3.12 1.32 3.33.16.22 2.28 3.48 5.52 4.88.77.33 1.37.53 1.84.68.77.25 1.48.21 2.03.13.62-.09 1.92-.79 2.19-1.54.27-.76.27-1.4.19-1.54-.08-.13-.29-.21-.62-.38z"/></svg>';
    document.body.appendChild(w);

    const DARK = '.hro,.mt,.v-fin,footer,.ld';
    const lum = (s) => {
      const m = s.match(/[\d.]+/g);
      if (!m || (m[3] !== undefined && +m[3] < 0.5)) return null;
      return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255;
    };
    const tone = () => {
      const r = c.getBoundingClientRect();
      if (!r.width) return;
      c.style.pointerEvents = 'none';
      const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      c.style.pointerEvents = '';
      if (!el) return;
      let dark = false;
      if (el.closest(DARK)) {
        dark = true;
      } else {
        for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
          const cs = getComputedStyle(e);
          const L = lum(cs.backgroundColor);
          if (L !== null) {
            dark = L < 0.5;
            break;
          }
          if (cs.backgroundImage !== 'none' && /gradient/.test(cs.backgroundImage)) {
            dark = true;
            break;
          }
        }
      }
      c.classList.toggle('on-dark', dark);
      c.classList.toggle('on-light', !dark);
    };
    let q = 0;
    const sch = () => {
      if (!q) {
        q = requestAnimationFrame(() => {
          q = 0;
          tone();
        });
      }
    };
    addEventListener('scroll', sch, { passive: true });
    addEventListener('resize', sch);
    setTimeout(tone, 60);
    c.addEventListener('transitionend', (e) => {
      if (e.propertyName === 'bottom') tone();
    });
  }

  /* Sticky mobile bottom strip */
  const barUpd = (() => {
    const bar = document.querySelector('.bar');
    const hc = document.querySelector('.hro-cta');
    const tp = document.getElementById('top');
    const f = () => {
      if (!bar) return;
      let show = true;
      if (tp && !tp.hidden && hc) {
        const nx = document.querySelector('#top > .mt');
        const r = hc.getBoundingClientRect();
        show = r.bottom < 0 || (nx && nx.getBoundingClientRect().top < r.top);
      }
      if (root.classList.contains('ld-rest')) show = false;
      bar.classList.toggle('show', show);
      root.classList.toggle('bar-on', show && getComputedStyle(bar).display !== 'none');
    };
    addEventListener('scroll', f, { passive: true });
    addEventListener('resize', f);
    f();
    return f;
  })();

  /* Subpage footer back-to-top link */
  const up = document.querySelector('.ft-up');
  if (up) {
    up.addEventListener('click', (e) => {
      if (document.body.classList.contains('sub')) {
        e.preventDefault();
        scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }

  if (!hro || !ecg) return;
  const glow = document.createElement('div');
  glow.className = 'hz-glow';
  glow.setAttribute('aria-hidden', 'true');
  hro.querySelector('.hro-bg').after(glow);

  /* Live hero heartbeat */
  const T = ecg.querySelector('.t');
  const M = ecg.querySelector('.m');
  const N = 720;
  let P = null;
  let peaks = [];
  const sample = () => {
    const L = T.getTotalLength();
    P = [];
    for (let i = 0; i <= N; i++) {
      const q = T.getPointAtLength((L * i) / N);
      P.push([q.x, q.y]);
    }
    peaks = [];
    for (let i = 2; i < N - 2; i++) {
      if (P[i][1] < 420 && P[i][1] <= P[i - 1][1] && P[i][1] <= P[i + 1][1]) peaks.push(i / N);
    }
  };
  const sq = (v) => v * v;
  const cpx = (u) =>
    -Math.exp(-sq(u / 0.11)) +
    0.28 * Math.exp(-sq((u - 0.2) / 0.07)) +
    0.16 * Math.exp(-sq((u + 0.19) / 0.07));
  let ph = 0,
    rate = 1,
    rateT = 1,
    beat = 0,
    last = performance.now(),
    run = false,
    vis = true,
    live = false;
  let px = null,
    amp = 0,
    ampT = 0,
    tapX = null,
    tapA = 0,
    lastHead = 0,
    pxs = 0,
    pys = 0,
    mx = 0,
    my = 0,
    sy = 0;
  const toVB = (cx, cy) => {
    const m = ecg.getScreenCTM();
    if (!m) return null;
    const p = ecg.createSVGPoint();
    p.x = cx;
    p.y = cy;
    return p.matrixTransform(m.inverse());
  };
  function draw(now) {
    const dt = Math.min(64, now - last);
    last = now;
    rate += (rateT - rate) * 0.05;
    ph = (ph + (dt / 5000) * rate) % 1;
    const head = ph;
    for (const k of peaks) {
      if ((lastHead < k && head >= k) || (lastHead > head && (k > lastHead || k <= head))) {
        beat = 1;
      }
    }
    lastHead = head;
    beat *= Math.pow(0.0028, dt / 1000);
    glow.style.opacity = (beat * 0.9).toFixed(3);
    amp += (ampT - amp) * 0.08;
    tapA *= Math.pow(0.12, dt / 1000);
    const env = 0.62 + 0.38 * beat;
    let d = '';
    for (let i = 0; i <= N; i++) {
      let [x, y] = P[i];
      if (px !== null && amp > 0.01) {
        const u = (x - px) / 46;
        if (u > -1 && u < 1) y += cpx(u) * 42 * amp * env;
      }
      if (tapX !== null && tapA > 0.01) {
        const u = (x - tapX) / 46;
        if (u > -1 && u < 1) y += cpx(u) * 48 * tapA;
      }
      d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
    }
    T.setAttribute('d', d);
    M.setAttribute('d', d);
    M.style.strokeDashoffset = (0.125 - ph * 1.125).toFixed(4);
    mx += (pxs - mx) * 0.06;
    my += (pys - my) * 0.06;
    if (bgImg) {
      bgImg.style.transform = `translate3d(${(-mx * 12).toFixed(2)}px,${(-my * 8 + sy * 0.22).toFixed(2)}px,0) scale(1.04)`;
    }
    if (run && vis) requestAnimationFrame(draw);
    else run = false;
  }
  const start = () => {
    if (!live || RM) return;
    if (!run && vis) {
      run = true;
      last = performance.now();
      requestAnimationFrame(draw);
    }
  };
  function goLive() {
    if (RM || live) return;
    sample();
    live = true;
    ecg.classList.add('hz-live');
    start();
  }
  new IntersectionObserver((es) =>
    es.forEach((e) => {
      vis = e.isIntersecting;
      if (vis) start();
    })
  ).observe(hro);
  addEventListener('scroll', () => { sy = Math.min(scrollY, innerHeight); }, { passive: true });
  hro.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = hro.getBoundingClientRect();
    pxs = (e.clientX - r.left) / r.width - 0.5;
    pys = (e.clientY - r.top) / r.height - 0.5;
    const q = toVB(e.clientX, e.clientY);
    if (!q) return;
    const er = ecg.getBoundingClientRect();
    const dy = Math.abs(e.clientY - (er.top + er.height / 2));
    px = q.x;
    ampT = e.clientX > er.right + 30 ? 0 : Math.max(0, 1 - Math.max(0, dy - 40) / 320);
  });
  hro.addEventListener('pointerleave', () => {
    ampT = 0;
    pxs = pys = 0;
  });
  hro.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || e.target.closest('a,button')) return;
    const q = toVB(e.clientX, e.clientY);
    if (q) {
      tapX = q.x;
      tapA = 1;
    }
  });
  hro.querySelectorAll('.hro-b,.hro-card').forEach((a) => {
    a.addEventListener('pointerenter', () => { rateT = 1.9; });
    a.addEventListener('pointerleave', () => { rateT = 1; });
    a.addEventListener('focus', () => { rateT = 1.9; });
    a.addEventListener('blur', () => { rateT = 1; });
  });

  /* Splash loader (Home only, skipped in reduced-motion, deep hash links, or CMS Visual Editor) */
  const ld = document.getElementById('ld');
  const allowSplash = (!location.hash || location.hash === '#top') && !RM && !IS_EDITOR;
  if (!ld || !allowSplash) {
    if (ld) ld.remove();
    root.classList.remove('ld-on', 'ld-rest', 'ld-pre');
    return goLive();
  }

  const h1 = hro.querySelector('h1');
  const role = hro.querySelector('.role');
  const parts = [
    [h1, ld.querySelector('h1')],
    [role, ld.querySelector('p')],
    [ecg, ld.querySelector('svg')]
  ];
  let exiting = false,
    tm = [],
    XS = 0,
    XD = 1450,
    XY = 0;
  const ext = (el) => {
    if (el.tagName.toLowerCase() === 'svg') return el.getBoundingClientRect();
    const r = document.createRange();
    r.selectNodeContents(el);
    const b = r.getBoundingClientRect();
    const o = el.getBoundingClientRect();
    return { left: o.left, right: Math.max(b.right, o.left + 1), top: o.top, bottom: o.bottom, width: o.width, height: o.height };
  };
  const layout = () => {
    const R = parts.map(([real]) => real.getBoundingClientRect());
    const E = parts.map(([real]) => ext(real));
    const minL = Math.min(...E.map((e) => e.left));
    const maxR = Math.max(...E.map((e) => e.right));
    const top = R[0].top;
    const bot = R[2].bottom;
    const ox = (innerWidth - (maxR - minL)) / 2 - minL;
    const oy = (innerHeight - (bot - top)) / 2 - top - innerHeight * 0.03;
    parts.forEach(([, cl], i) => {
      const r = R[i];
      cl.style.width = r.width + 'px';
      if (i === 2) cl.style.height = r.height + 'px';
      cl.style.left = r.left + ox + 'px';
      cl.style.top = r.top + oy + 'px';
      cl.dataset.dx = -ox;
      cl.dataset.dy = -oy;
    });
    const ht = ld.querySelector('.ld-ht');
    if (ht) {
      const sr = R[2];
      const sz = innerWidth < 700 ? 28 : 40;
      const right = sr.right + ox;
      const base = sr.top + oy + (sr.height * (460.854 - 404)) / 76;
      const room = innerWidth - right - 24 > sz * 0.6;
      ht.style.width = sz + 'px';
      ht.style.height = (sz * 22) / 24 + 'px';
      const sw = (2.25 * sr.width) / 910 / (sz / 24);
      ht.querySelectorAll('.o').forEach((p) => { p.style.strokeWidth = sw.toFixed(3); });
      if (room) {
        ht.style.left = right - sz / 2 + 'px';
        ht.style.top = base - (sz * 21) / 24 + 'px';
      } else {
        const h = parts[0][1];
        const rg = document.createRange();
        rg.selectNodeContents(h);
        const tr = rg.getBoundingClientRect();
        const hr = h.getBoundingClientRect();
        const endX = tr.right - hr.left + parseFloat(h.style.left);
        ht.style.left = Math.min(innerWidth - sz - 12, endX + 10) + 'px';
        ht.style.top = parseFloat(h.style.top) + hr.height * 0.5 - sz * 0.5 + 'px';
      }
    }
  };
  const svgC = ld.querySelector('svg');
  svgC.setAttribute('viewBox', ecg.getAttribute('viewBox'));
  svgC.setAttribute('preserveAspectRatio', ecg.getAttribute('preserveAspectRatio'));
  const od = ecg.querySelector('.t').getAttribute('d');
  svgC.querySelectorAll('path').forEach((p) => {
    p.setAttribute('d', od);
    p.setAttribute('pathLength', '1');
  });
  layout();
  addEventListener('resize', () => {
    if (!exiting) layout();
  });

  {
    const gc = document.createElement('canvas');
    gc.className = 'ld-grid';
    gc.setAttribute('aria-hidden', 'true');
    ld.prepend(gc);
    const g = gc.getContext('2d');
    const T0 = performance.now();
    const tiles = [0, 1, 2].map(() => {
      const c = document.createElement('canvas');
      c.width = c.height = 180;
      const x = c.getContext('2d');
      const d = x.createImageData(180, 180);
      for (let i = 0; i < d.data.length; i += 4) {
        const v = (Math.random() * 255) | 0;
        d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
        d.data[i + 3] = Math.random() < 0.5 ? 14 : 0;
      }
      x.putImageData(d, 0, 0);
      return c;
    });
    const frame = (now) => {
      if (!ld.isConnected) return;
      const dpr = Math.min(2, devicePixelRatio || 1);
      const W = innerWidth;
      const H = innerHeight;
      if (gc.width !== Math.round(W * dpr) || gc.height !== Math.round(H * dpr)) {
        gc.width = Math.round(W * dpr);
        gc.height = Math.round(H * dpr);
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      const t = now - T0;
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#0B2039');
      bg.addColorStop(0.55, '#0E2742');
      bg.addColorStop(1, '#0A1C33');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
      const vg = g.createRadialGradient(W / 2, H * 0.48, Math.min(W, H) * 0.25, W / 2, H * 0.48, Math.max(W, H) * 0.8);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(2,8,18,.55)');
      g.fillStyle = vg;
      g.fillRect(0, 0, W, H);
      const ht = ld.querySelector('.ld-ht');
      if (ht && !ld.classList.contains('out')) {
        const cl = (v) => Math.min(1, Math.max(0, v));
        const E = (v) => 1 - Math.pow(1 - cl(v), 3);
        const IO = (v) => {
          v = cl(v);
          return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2;
        };
        const os = ht.querySelectorAll('.o');
        const d = 1 - E((t - 850) / 900);
        os.forEach((o) => { o.style.strokeDashoffset = d.toFixed(4); });
        ht.style.opacity = cl((t - 850) / 200).toFixed(3);
        const fp = IO((t - 2250) / 850);
        const lvl = 22.5 - 21.5 * fp;
        const amp = fp <= 0 ? 0 : (1 - fp * 0.8) * 0.9;
        const ph2 = t / 260;
        let p = '';
        for (let x = -1; x <= 25; x += 0.5) {
          const y = lvl + amp * Math.sin(x * 0.55 + ph2) + amp * 0.45 * Math.sin(x * 1.3 - ph2 * 1.4);
          p += (x === -1 ? 'M' : 'L') + x + ' ' + y.toFixed(2);
        }
        ht.querySelector('.lq').setAttribute('d', p + 'L25 24L-1 24Z');
        const warm = cl((t - 2700) / 500);
        os.forEach((o) => {
          o.style.stroke = `rgba(${Math.round(255 - (255 - 229) * warm)},${Math.round(246 - (246 - 65) * warm)},${Math.round(220 - (220 - 75) * warm)},${(0.55 + 0.45 * warm).toFixed(2)})`;
        });
        const bt = (t - 3080) / 620;
        let sc = 1,
          gl = 0;
        if (bt > 0 && bt < 1) {
          const g1 = Math.exp(-Math.pow((bt - 0.14) / 0.07, 2));
          const g2 = Math.exp(-Math.pow((bt - 0.44) / 0.075, 2));
          sc = 1 + 0.16 * g1 + 0.09 * g2;
          gl = Math.max(g1, g2 * 0.6);
        }
        ht.style.transform = `scale(${sc.toFixed(3)})`;
        ht.style.filter = gl > 0.02 ? `drop-shadow(0 0 ${(4 + 10 * gl).toFixed(1)}px rgba(229,65,75,${(0.65 * gl).toFixed(2)}))` : '';
      }
      if (exiting && XS) {
        const p = Math.min(1, (now - XS) / XD);
        const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        const y = XY;
        const hh = e * (H * 1.15);
        const ff = Math.min(H * 0.24, hh * 1.4) + 0.01;
        const mk = `linear-gradient(to bottom,#000 ${(y - hh - ff).toFixed(1)}px,transparent ${(y - hh).toFixed(1)}px,transparent ${(y + hh).toFixed(1)}px,#000 ${(y + hh + ff).toFixed(1)}px)`;
        gc.style.webkitMaskImage = mk;
        gc.style.maskImage = mk;
      }
      const tile = tiles[Math.floor(now / 90) % 3];
      g.globalAlpha = 1;
      g.fillStyle = g.createPattern(tile, 'repeat');
      g.fillRect(0, 0, W, H);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  const at = (ms, f) => tm.push(setTimeout(f, ms));
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      ld.classList.add('s0');
      at(350, () => ld.classList.add('s1'));
      at(900, () => ld.classList.add('s2'));
    })
  );
  const ready = Promise.race([
    bgImg && bgImg.decode ? bgImg.decode().catch(() => {}) : Promise.resolve(),
    new Promise((r) => setTimeout(r, 2500))
  ]);
  function exit(fast) {
    if (exiting) return;
    tm.forEach(clearTimeout);
    layout();
    XD = fast ? 850 : 1450;
    const sr = svgC.getBoundingClientRect();
    XY = sr.top + (sr.height * (460.854 - 404)) / 76;
    XS = performance.now();
    exiting = true;
    ld.classList.add('s0', 's1', 'out');
    root.classList.remove('ld-pre');
    const ease = 'cubic-bezier(.65,0,.2,1)';
    parts.forEach(([, cl]) =>
      cl.animate(
        [{ transform: 'translate(0,0)' }, { transform: `translate(${cl.dataset.dx}px,${cl.dataset.dy}px)` }],
        { duration: XD * 0.94, easing: ease, fill: 'forwards' }
      )
    );
    setTimeout(() => {
      root.classList.remove('ld-rest');
      if (typeof barUpd === 'function') barUpd();
    }, XD * 0.5);
    setTimeout(() => {
      root.classList.remove('ld-on');
      ld.remove();
      goLive();
    }, XD + 60);
  }
  ready.then(() => at(3600, () => exit(false)));
  ld.addEventListener('click', () => ready.then(() => exit(true)));
  addEventListener(
    'keydown',
    function k(e) {
      if (!exiting && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) {
        ready.then(() => exit(true));
      }
    },
    { once: true }
  );
})();

/* ---------- Mobile menu sheet (multi-page active state & hints) ---------- */
(() => {
  const hd = document.getElementById('hd');
  const hb = hd && hd.querySelector('.hb');
  const nv = document.getElementById('nv');
  const mb = document.getElementById('mb');
  if (!hd || !nv || !mb) return;
  const MOB = matchMedia('(max-width:900px)');
  const HINT = {
    'about.html': 'My story, training and where I work',
    'treatments.html': 'Conditions I treat, and the tools I use',
    'heart-health.html': 'Warning signs, prevention and women’s hearts',
    'podcast.html': 'Infinite Health, my podcast',
    'index.html#locations': 'Apollo Hospitals and Kauvery Hospital',
    '#locations': 'Apollo Hospitals and Kauvery Hospital'
  };
  const ARR = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';
  const links = [...nv.querySelectorAll(':scope > a')].filter((a) => !a.matches('.mo,.mo-ph'));
  links.forEach((a, i) => {
    const t = a.textContent.trim();
    a.textContent = '';
    const l = document.createElement('span');
    l.className = 'nv-l';
    l.textContent = t;
    a.append(l);
    const h = HINT[a.getAttribute('href')];
    if (h) {
      const s = document.createElement('span');
      s.className = 'nv-h';
      s.textContent = h;
      a.append(s);
    }
    a.insertAdjacentHTML('beforeend', '<span class="nv-ar">' + ARR + '</span>');
    a.style.setProperty('--i', i);
  });
  const ph = nv.querySelector('.mo-ph');
  const tel = ph ? ph.getAttribute('href') : 'tel:+91XXXXXXXXXX';
  const num = ph ? ph.textContent.trim() : '';
  const foot = document.createElement('div');
  foot.className = 'nv-foot';
  foot.style.setProperty('--i', links.length);
  foot.innerHTML = `<a class="btn p" href="book-appointment.html">Book an Appointment</a><a class="nv-call" href="${tel}"><span>Call the desk</span><b>${num}</b></a><p class="nv-sos"><strong>Chest pain right now?</strong> Call 108 or go to the nearest emergency department.</p>`;
  /* same profiles as the footer, so the admin's social links apply here too */
  const soc = document.createElement('div');
  soc.className = 'nv-soc';
  ['Instagram', 'LinkedIn'].forEach((name) => {
    const src = document.querySelector(`.v-soc a[aria-label="${name}"]`);
    if (!src) return;
    const a = src.cloneNode(true);
    a.removeAttribute('aria-label');
    [...a.attributes].filter((x) => x.name.startsWith('data-cms')).forEach((x) => a.removeAttribute(x.name));
    a.append(name);
    soc.append(a);
  });
  if (soc.children.length) foot.append(soc);
  nv.append(foot);

  let last = null;
  function close(silent) {
    if (!nv.classList.contains('open')) return;
    nv.classList.remove('open');
    mb.setAttribute('aria-expanded', 'false');
    mb.setAttribute('aria-label', 'Menu');
    document.documentElement.classList.remove('nv-lock');
    hd.classList.toggle('on', scrollY > 40 || document.body.classList.contains('sub'));
    dispatchEvent(new Event('scroll'));
    if (!silent && last && last.focus) last.focus({ preventScroll: true });
  }
  const open = () => {
    nv.classList.add('open');
    mb.setAttribute('aria-expanded', 'true');
    mb.setAttribute('aria-label', 'Close menu');
    document.documentElement.classList.add('nv-lock');
    hd.classList.add('on');
    last = document.activeElement;
    setTimeout(() => {
      (links[0] || foot).focus({ preventScroll: true });
    }, RM ? 0 : 320);
  };
  const place = () => {
    if (MOB.matches) {
      if (nv.parentElement !== hd) hd.append(nv);
    } else {
      if (nv.parentElement !== hb) hb.insertBefore(nv, hb.children[1] || null);
      close(true);
    }
  };
  mb.addEventListener(
    'click',
    (e) => {
      e.stopImmediatePropagation();
      nv.classList.contains('open') ? close() : open();
    },
    true
  );
  nv.addEventListener('click', (e) => {
    if (e.target.closest('a')) close(true);
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nv.classList.contains('open')) close();
    if (e.key === 'Tab' && nv.classList.contains('open') && MOB.matches) {
      const f = [mb, ...nv.querySelectorAll('a')];
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) {
        e.preventDefault();
        f[f.length - 1].focus();
      } else if (!e.shiftKey && i === f.length - 1) {
        e.preventDefault();
        f[0].focus();
      }
    }
  });

  const curPage = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/i, '') || 'index';
  links.forEach((a) => {
    const href = (a.getAttribute('href') || '').split('#')[0].replace(/\.html$/i, '');
    if (href && href === curPage && !a.getAttribute('href').includes('#locations')) {
      a.setAttribute('aria-current', 'page');
    } else {
      a.removeAttribute('aria-current');
    }
  });
  MOB.addEventListener('change', place);
  place();
})();

/* ---------- Shared visual sections (entrances, word fill, map journey, What I treat, Case plan, Podcast strip, IG, Footer heartbeat) ---------- */
(() => {
  /* Section entrances */
  {
    const SKIP = '.hro,.mt,.ld,.v-wt-a';
    const H = $$('main section h2, main section h1').filter((h) => !h.closest(SKIP));
    H.forEach((h) => {
      const walk = (n) => {
        [...n.childNodes].forEach((c) => {
          if (c.nodeType === 3) {
            const fr = document.createDocumentFragment();
            c.textContent.split(/(\s+)/).forEach((t) => {
              if (!t) return;
              if (/^\s+$/.test(t)) {
                fr.append(' ');
                return;
              }
              const o = document.createElement('span');
              o.className = 'ap-w';
              const i = document.createElement('span');
              i.textContent = t;
              o.append(i);
              fr.append(o);
            });
            c.replaceWith(fr);
          } else if (c.nodeType === 1 && !c.matches('svg,br')) {
            walk(c);
          }
        });
      };
      walk(h);
      $$('.ap-w > span', h).forEach((s, i) => {
        s.style.transitionDelay = i * 45 + 'ms';
      });
      h.classList.add('ap-h');
    });
    const T = $$('main section :is(.lead,p.in,.v-wt-end,.role,.v-hd .btn,.cta,.v-cp-tabs,.sg-prose p,.v-ig-ctl)').filter(
      (e) => !e.closest(SKIP) && !e.closest('.ap-t')
    );
    T.forEach((e) => e.classList.add('ap-t'));
    const M = $$('main section :is(.pt,.mj,.v-wt-stage,.v-cp-body,.v-pa,.v-rl-c,.v-lc-g article,.v-ig-st,figure,.ab>div>img,.stg)').filter(
      (e) => !e.closest(SKIP) && !e.closest('.ap-m') && !e.closest('.v-cp-vis')
    );
    M.forEach((e) => e.classList.add('ap-m'));
    $$('[data-rv]').forEach((e) => {
      if (!e.matches('.ap-h,.ap-t,.ap-m') && !e.querySelector('.ap-h,.ap-m')) e.classList.add('ap-t');
      e.removeAttribute('data-rv');
    });
    const groups = new Map();
    $$('.ap-m,.ap-t').forEach((e) => {
      const p = e.parentElement;
      if (!groups.has(p)) groups.set(p, []);
      groups.get(p).push(e);
    });
    groups.forEach((list) =>
      list.forEach((e, i) => {
        e.style.setProperty('--ad', i * 90 + (e.classList.contains('ap-t') ? 160 : 80) + 'ms');
      })
    );
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('ap-in');
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    );
    $$('.ap-h,.ap-t,.ap-m').forEach((e) => io.observe(e));
  }

  /* "Caring for hearts": word-by-word scroll reveal */
  $$('.mt p,[data-fill]').forEach((p) => {
    const words = [];
    let num = null;
    let leadEnd = 0;
    const wrapText = (node, strong) => {
      const fr = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach((t) => {
        if (!t) return;
        if (/^\s+$/.test(t)) {
          fr.append(' ');
          return;
        }
        const w = document.createElement('span');
        w.className = 'wd';
        w.textContent = t;
        words.push({ e: w, s: strong, f: -1 });
        if (t === '25' && !num) num = w;
        fr.append(w);
      });
      node.replaceWith(fr);
    };
    let first = true;
    [...p.childNodes].forEach((k) => {
      if (k.nodeType === 3) {
        wrapText(k, false);
      } else if (k.nodeType === 1) {
        [...k.childNodes].forEach((c) => {
          if (c.nodeType === 3) wrapText(c, true);
        });
        if (first && p.matches('.mt p')) {
          first = false;
          leadEnd = words.length;
          const s2 = document.createElement('span');
          s2.className = 'v-lead';
          k.before(s2);
          s2.append(k);
          s2.insertAdjacentHTML(
            'beforeend',
            '<svg class="v-uline" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><path d="M0 6H44q2.5 -4 5 0h3l1.5 2 3 -8 3 10 1.5 -4h4q3 -4 6 0H100"/></svg>'
          );
        }
      }
    });
    p.classList.add('v-fill');
    const ul = $('.v-uline', p);
    const note = p.nextElementSibling;
    const N = words.length;
    const EDGE = 3.2;
    const big = matchMedia('(min-width:901px)');
    const A = [227, 243, 254],
      Wt = [255, 255, 255],
      B = [255, 246, 220];
    let sp = RM ? 1 : 0;
    let run = false;
    const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
    const paint = () => {
      const pos = sp * (N + EDGE);
      words.forEach((w, i) => {
        let f = clamp((pos - i) / EDGE);
        f = f * f * (3 - 2 * f);
        if (Math.abs(f - w.f) < 0.004) return;
        w.f = f;
        const c = mix(A, w.s ? B : Wt, f);
        const a = 0.24 + 0.76 * f;
        w.e.style.color = `rgba(${c[0]},${c[1]},${c[2]},${a.toFixed(3)})`;
        if (big.matches && !p.dataset.fill) {
          w.e.style.filter = f > 0.98 ? '' : `blur(${((1 - f) * 1.1).toFixed(2)}px)`;
        }
        w.e.style.transform = f > 0.98 ? '' : `translateY(${((1 - f) * 0.06).toFixed(3)}em)`;
        if (w.e === num) num.textContent = f >= 0.999 ? '25' : String(Math.round(25 * f));
      });
      if (ul) {
        const lead = $('.v-lead', p);
        if (lead.getClientRects().length > 1) ul.style.display = 'none';
        ul.style.clipPath = `inset(-6px ${(100 - 100 * clamp((pos - leadEnd + 1) / 4)).toFixed(1)}% -6px 0)`;
      }
      if (note) note.style.opacity = (0.15 + 0.85 * clamp((sp - 0.85) / 0.15)).toFixed(2);
    };
    const target = () => {
      const r = p.getBoundingClientRect();
      const vh = innerHeight;
      return clamp((vh * 0.86 - r.top) / (vh * 0.86 - vh * 0.42 + r.height));
    };
    const tick = () => {
      const t = target();
      sp += (t - sp) * 0.12;
      if (Math.abs(t - sp) < 0.0008) sp = t;
      paint();
      if (Math.abs(t - sp) > 0.0008) requestAnimationFrame(tick);
      else run = false;
    };
    const kick = () => {
      if (RM) return;
      if (!run) {
        run = true;
        requestAnimationFrame(tick);
      }
    };
    addEventListener('scroll', kick, { passive: true });
    addEventListener('resize', kick);
    paint();
    kick();
  });

  /* Meet: map journey, Chennai -> Charleston -> Chennai */
  const LAND = [[-110.2, 78], [-99.8, 78], [-97.2, 78], [-84.2, 78], [-81.6, 78], [-79.0, 78], [-76.4, 78], [-71.2, 78], [-68.6, 78], [-66.0, 78], [-63.4, 78], [-60.8, 78], [-58.2, 78], [-55.6, 78], [-53.0, 78], [-50.4, 78], [-47.8, 78], [-45.2, 78], [-42.6, 78], [-40.0, 78], [-37.4, 78], [-34.8, 78], [-32.2, 78], [-29.6, 78], [-27.0, 78], [-24.4, 78], [-21.8, 78], [14.6, 78], [17.2, 78], [22.4, 78], [-115.4, 75.4], [-112.8, 75.4], [-110.2, 75.4], [-107.6, 75.4], [-99.8, 75.4], [-94.6, 75.4], [-92.0, 75.4], [-89.4, 75.4], [-86.8, 75.4], [-84.2, 75.4], [-81.6, 75.4], [-58.2, 75.4], [-55.6, 75.4], [-53.0, 75.4], [-50.4, 75.4], [-47.8, 75.4], [-45.2, 75.4], [-42.6, 75.4], [-40.0, 75.4], [-37.4, 75.4], [-34.8, 75.4], [-32.2, 75.4], [-29.6, 75.4], [-27.0, 75.4], [-24.4, 75.4], [-21.8, 75.4], [58.8, 75.4], [61.4, 75.4], [82.2, 75.4], [90.0, 75.4], [92.6, 75.4], [95.2, 75.4], [97.8, 75.4], [100.4, 75.4], [103.0, 75.4], [105.6, 75.4], [108.2, 75.4], [110.8, 75.4], [113.4, 75.4], [139.4, 75.4], [142.0, 75.4], [144.6, 75.4], [-123.2, 72.8], [-120.6, 72.8], [-115.4, 72.8], [-112.8, 72.8], [-107.6, 72.8], [-102.4, 72.8], [-99.8, 72.8], [-97.2, 72.8], [-94.6, 72.8], [-92.0, 72.8], [-86.8, 72.8], [-84.2, 72.8], [-81.6, 72.8], [-79.0, 72.8], [-53.0, 72.8], [-50.4, 72.8], [-47.8, 72.8], [-45.2, 72.8], [-42.6, 72.8], [-40.0, 72.8], [-37.4, 72.8], [-34.8, 72.8], [-32.2, 72.8], [-29.6, 72.8], [-27.0, 72.8], [-24.4, 72.8], [53.6, 72.8], [71.8, 72.8], [82.2, 72.8], [84.8, 72.8], [87.4, 72.8], [90.0, 72.8], [92.6, 72.8], [95.2, 72.8], [97.8, 72.8], [100.4, 72.8], [103.0, 72.8], [108.2, 72.8], [110.8, 72.8], [113.4, 72.8], [116.0, 72.8], [118.6, 72.8], [121.2, 72.8], [123.8, 72.8], [126.4, 72.8], [129.0, 72.8], [-159.6, 70.2], [-157.0, 70.2], [-154.4, 70.2], [-151.8, 70.2], [-149.2, 70.2], [-115.4, 70.2], [-112.8, 70.2], [-110.2, 70.2], [-107.6, 70.2], [-105.0, 70.2], [-102.4, 70.2], [-94.6, 70.2], [-92.0, 70.2], [-84.2, 70.2], [-81.6, 70.2], [-79.0, 70.2], [-76.4, 70.2], [-73.8, 70.2], [-71.2, 70.2], [-68.6, 70.2], [-50.4, 70.2], [-47.8, 70.2], [-45.2, 70.2], [-42.6, 70.2], [-40.0, 70.2], [-37.4, 70.2], [-34.8, 70.2], [-32.2, 70.2], [-29.6, 70.2], [-27.0, 70.2], [-24.4, 70.2], [22.4, 70.2], [27.6, 70.2], [30.2, 70.2], [69.2, 70.2], [71.8, 70.2], [74.4, 70.2], [77.0, 70.2], [79.6, 70.2], [82.2, 70.2], [84.8, 70.2], [87.4, 70.2], [90.0, 70.2], [92.6, 70.2], [95.2, 70.2], [97.8, 70.2], [100.4, 70.2], [103.0, 70.2], [105.6, 70.2], [108.2, 70.2], [110.8, 70.2], [113.4, 70.2], [116.0, 70.2], [118.6, 70.2], [121.2, 70.2], [123.8, 70.2], [126.4, 70.2], [129.0, 70.2], [131.6, 70.2], [134.2, 70.2], [136.8, 70.2], [139.4, 70.2], [142.0, 70.2], [144.6, 70.2], [147.2, 70.2], [149.8, 70.2], [152.4, 70.2], [155.0, 70.2], [157.6, 70.2], [-162.2, 67.6], [-159.6, 67.6], [-157.0, 67.6], [-154.4, 67.6], [-151.8, 67.6], [-149.2, 67.6], [-146.6, 67.6], [-144.0, 67.6], [-141.4, 67.6], [-138.8, 67.6], [-136.2, 67.6], [-133.6, 67.6], [-131.0, 67.6], [-128.4, 67.6], [-125.8, 67.6], [-123.2, 67.6], [-120.6, 67.6], [-118.0, 67.6], [-115.4, 67.6], [-112.8, 67.6], [-110.2, 67.6], [-107.6, 67.6], [-105.0, 67.6], [-102.4, 67.6], [-99.8, 67.6], [-97.2, 67.6], [-94.6, 67.6], [-92.0, 67.6], [-89.4, 67.6], [-84.2, 67.6], [-81.6, 67.6], [-76.4, 67.6], [-71.2, 67.6], [-68.6, 67.6], [-66.0, 67.6], [-53.0, 67.6], [-50.4, 67.6], [-47.8, 67.6], [-45.2, 67.6], [-42.6, 67.6], [-40.0, 67.6], [-37.4, 67.6], [-34.8, 67.6], [17.2, 67.6], [19.8, 67.6], [22.4, 67.6], [25.0, 67.6], [27.6, 67.6], [30.2, 67.6], [32.8, 67.6], [35.4, 67.6], [38.0, 67.6], [40.6, 67.6], [48.4, 67.6], [51.0, 67.6], [53.6, 67.6], [56.2, 67.6], [58.8, 67.6], [61.4, 67.6], [64.0, 67.6], [66.6, 67.6], [69.2, 67.6], [71.8, 67.6], [77.0, 67.6], [79.6, 67.6], [82.2, 67.6], [84.8, 67.6], [87.4, 67.6], [90.0, 67.6], [92.6, 67.6], [95.2, 67.6], [97.8, 67.6], [100.4, 67.6], [103.0, 67.6], [105.6, 67.6], [108.2, 67.6], [110.8, 67.6], [113.4, 67.6], [116.0, 67.6], [118.6, 67.6], [121.2, 67.6], [123.8, 67.6], [126.4, 67.6], [129.0, 67.6], [131.6, 67.6], [134.2, 67.6], [136.8, 67.6], [139.4, 67.6], [142.0, 67.6], [144.6, 67.6], [147.2, 67.6], [149.8, 67.6], [152.4, 67.6], [155.0, 67.6], [157.6, 67.6], [160.2, 67.6], [162.8, 67.6], [165.4, 67.6], [168.0, 67.6], [170.6, 67.6], [173.2, 67.6], [175.8, 67.6], [178.4, 67.6], [181.0, 67.6], [183.6, 67.6], [-164.8, 65.0], [-162.2, 65.0], [-159.6, 65.0], [-157.0, 65.0], [-154.4, 65.0], [-151.8, 65.0], [-149.2, 65.0], [-146.6, 65.0], [-144.0, 65.0], [-141.4, 65.0], [-138.8, 65.0], [-136.2, 65.0], [-133.6, 65.0], [-131.0, 65.0], [-128.4, 65.0], [-125.8, 65.0], [-123.2, 65.0], [-120.6, 65.0], [-118.0, 65.0], [-115.4, 65.0], [-112.8, 65.0], [-110.2, 65.0], [-107.6, 65.0], [-105.0, 65.0], [-102.4, 65.0], [-99.8, 65.0], [-97.2, 65.0], [-94.6, 65.0], [-92.0, 65.0], [-89.4, 65.0], [-84.2, 65.0], [-76.4, 65.0], [-73.8, 65.0], [-71.2, 65.0], [-68.6, 65.0], [-50.4, 65.0], [-47.8, 65.0], [-45.2, 65.0], [-42.6, 65.0], [-21.8, 65.0], [-19.2, 65.0], [-16.6, 65.0], [-14.0, 65.0], [12.0, 65.0], [14.6, 65.0], [17.2, 65.0], [19.8, 65.0], [27.6, 65.0], [30.2, 65.0], [32.8, 65.0], [40.6, 65.0], [43.2, 65.0], [45.8, 65.0], [48.4, 65.0], [51.0, 65.0], [53.6, 65.0], [56.2, 65.0], [58.8, 65.0], [61.4, 65.0], [64.0, 65.0], [66.6, 65.0], [69.2, 65.0], [71.8, 65.0], [74.4, 65.0], [77.0, 65.0], [79.6, 65.0], [82.2, 65.0], [84.8, 65.0], [87.4, 65.0], [90.0, 65.0], [92.6, 65.0], [95.2, 65.0], [97.8, 65.0], [100.4, 65.0], [103.0, 65.0], [105.6, 65.0], [108.2, 65.0], [110.8, 65.0], [113.4, 65.0], [116.0, 65.0], [118.6, 65.0], [121.2, 65.0], [123.8, 65.0], [126.4, 65.0], [129.0, 65.0], [131.6, 65.0], [134.2, 65.0], [136.8, 65.0], [139.4, 65.0], [142.0, 65.0], [144.6, 65.0], [147.2, 65.0], [149.8, 65.0], [152.4, 65.0], [155.0, 65.0], [157.6, 65.0], [160.2, 65.0], [162.8, 65.0], [165.4, 65.0], [168.0, 65.0], [170.6, 65.0], [173.2, 65.0], [175.8, 65.0], [178.4, 65.0], [186.2, 65.0], [-164.8, 62.4], [-162.2, 62.4], [-159.6, 62.4], [-157.0, 62.4], [-154.4, 62.4], [-151.8, 62.4], [-149.2, 62.4], [-146.6, 62.4], [-144.0, 62.4], [-141.4, 62.4], [-138.8, 62.4], [-136.2, 62.4], [-133.6, 62.4], [-131.0, 62.4], [-128.4, 62.4], [-125.8, 62.4], [-123.2, 62.4], [-120.6, 62.4], [-118.0, 62.4], [-115.4, 62.4], [-112.8, 62.4], [-110.2, 62.4], [-107.6, 62.4], [-105.0, 62.4], [-102.4, 62.4], [-99.8, 62.4], [-97.2, 62.4], [-94.6, 62.4], [-76.4, 62.4], [-73.8, 62.4], [-68.6, 62.4], [-47.8, 62.4], [-45.2, 62.4], [6.8, 62.4], [9.4, 62.4], [12.0, 62.4], [14.6, 62.4], [17.2, 62.4], [22.4, 62.4], [25.0, 62.4], [27.6, 62.4], [30.2, 62.4], [32.8, 62.4], [35.4, 62.4], [38.0, 62.4], [40.6, 62.4], [43.2, 62.4], [45.8, 62.4], [48.4, 62.4], [51.0, 62.4], [53.6, 62.4], [56.2, 62.4], [58.8, 62.4], [61.4, 62.4], [64.0, 62.4], [66.6, 62.4], [69.2, 62.4], [71.8, 62.4], [74.4, 62.4], [77.0, 62.4], [79.6, 62.4], [82.2, 62.4], [84.8, 62.4], [87.4, 62.4], [90.0, 62.4], [92.6, 62.4], [95.2, 62.4], [97.8, 62.4], [100.4, 62.4], [103.0, 62.4], [105.6, 62.4], [108.2, 62.4], [110.8, 62.4], [113.4, 62.4], [116.0, 62.4], [118.6, 62.4], [121.2, 62.4], [123.8, 62.4], [126.4, 62.4], [129.0, 62.4], [131.6, 62.4], [134.2, 62.4], [136.8, 62.4], [139.4, 62.4], [142.0, 62.4], [144.6, 62.4], [147.2, 62.4], [149.8, 62.4], [152.4, 62.4], [155.0, 62.4], [157.6, 62.4], [160.2, 62.4], [162.8, 62.4], [165.4, 62.4], [168.0, 62.4], [170.6, 62.4], [173.2, 62.4], [175.8, 62.4], [-159.6, 59.8], [-157.0, 59.8], [-154.4, 59.8], [-151.8, 59.8], [-138.8, 59.8], [-136.2, 59.8], [-133.6, 59.8], [-131.0, 59.8], [-128.4, 59.8], [-125.8, 59.8], [-123.2, 59.8], [-120.6, 59.8], [-118.0, 59.8], [-115.4, 59.8], [-112.8, 59.8], [-110.2, 59.8], [-107.6, 59.8], [-105.0, 59.8], [-102.4, 59.8], [-99.8, 59.8], [-97.2, 59.8], [-76.4, 59.8], [-73.8, 59.8], [-71.2, 59.8], [6.8, 59.8], [9.4, 59.8], [12.0, 59.8], [14.6, 59.8], [17.2, 59.8], [30.2, 59.8], [32.8, 59.8], [35.4, 59.8], [38.0, 59.8], [40.6, 59.8], [43.2, 59.8], [45.8, 59.8], [48.4, 59.8], [51.0, 59.8], [53.6, 59.8], [56.2, 59.8], [58.8, 59.8], [61.4, 59.8], [64.0, 59.8], [66.6, 59.8], [69.2, 59.8], [71.8, 59.8], [74.4, 59.8], [77.0, 59.8], [79.6, 59.8], [82.2, 59.8], [84.8, 59.8], [87.4, 59.8], [90.0, 59.8], [92.6, 59.8], [95.2, 59.8], [97.8, 59.8], [100.4, 59.8], [103.0, 59.8], [105.6, 59.8], [108.2, 59.8], [110.8, 59.8], [113.4, 59.8], [116.0, 59.8], [118.6, 59.8], [121.2, 59.8], [123.8, 59.8], [126.4, 59.8], [129.0, 59.8], [131.6, 59.8], [134.2, 59.8], [136.8, 59.8], [139.4, 59.8], [142.0, 59.8], [144.6, 59.8], [147.2, 59.8], [149.8, 59.8], [152.4, 59.8], [162.8, 59.8], [-157.0, 57.2], [-154.4, 57.2], [-131.0, 57.2], [-128.4, 57.2], [-125.8, 57.2], [-123.2, 57.2], [-120.6, 57.2], [-118.0, 57.2], [-115.4, 57.2], [-112.8, 57.2], [-110.2, 57.2], [-107.6, 57.2], [-105.0, 57.2], [-102.4, 57.2], [-99.8, 57.2], [-97.2, 57.2], [-94.6, 57.2], [-76.4, 57.2], [-73.8, 57.2], [-71.2, 57.2], [-68.6, 57.2], [-66.0, 57.2], [-63.4, 57.2], [-6.2, 57.2], [-3.6, 57.2], [14.6, 57.2], [22.4, 57.2], [25.0, 57.2], [27.6, 57.2], [30.2, 57.2], [32.8, 57.2], [35.4, 57.2], [38.0, 57.2], [40.6, 57.2], [43.2, 57.2], [45.8, 57.2], [48.4, 57.2], [51.0, 57.2], [53.6, 57.2], [56.2, 57.2], [58.8, 57.2], [61.4, 57.2], [64.0, 57.2], [66.6, 57.2], [69.2, 57.2], [71.8, 57.2], [74.4, 57.2], [77.0, 57.2], [79.6, 57.2], [82.2, 57.2], [84.8, 57.2], [87.4, 57.2], [90.0, 57.2], [92.6, 57.2], [95.2, 57.2], [97.8, 57.2], [100.4, 57.2], [103.0, 57.2], [105.6, 57.2], [108.2, 57.2], [110.8, 57.2], [113.4, 57.2], [116.0, 57.2], [118.6, 57.2], [121.2, 57.2], [123.8, 57.2], [126.4, 57.2], [129.0, 57.2], [131.6, 57.2], [134.2, 57.2], [136.8, 57.2], [157.6, 57.2], [160.2, 57.2], [-164.8, 54.6], [-128.4, 54.6], [-125.8, 54.6], [-123.2, 54.6], [-120.6, 54.6], [-118.0, 54.6], [-115.4, 54.6], [-112.8, 54.6], [-110.2, 54.6], [-107.6, 54.6], [-105.0, 54.6], [-102.4, 54.6], [-99.8, 54.6], [-97.2, 54.6], [-94.6, 54.6], [-92.0, 54.6], [-89.4, 54.6], [-86.8, 54.6], [-84.2, 54.6], [-79.0, 54.6], [-76.4, 54.6], [-73.8, 54.6], [-71.2, 54.6], [-68.6, 54.6], [-66.0, 54.6], [-63.4, 54.6], [-60.8, 54.6], [-58.2, 54.6], [-6.2, 54.6], [9.4, 54.6], [17.2, 54.6], [22.4, 54.6], [25.0, 54.6], [27.6, 54.6], [30.2, 54.6], [32.8, 54.6], [35.4, 54.6], [38.0, 54.6], [40.6, 54.6], [43.2, 54.6], [45.8, 54.6], [48.4, 54.6], [51.0, 54.6], [53.6, 54.6], [56.2, 54.6], [58.8, 54.6], [61.4, 54.6], [64.0, 54.6], [66.6, 54.6], [69.2, 54.6], [71.8, 54.6], [74.4, 54.6], [77.0, 54.6], [79.6, 54.6], [82.2, 54.6], [84.8, 54.6], [87.4, 54.6], [90.0, 54.6], [92.6, 54.6], [95.2, 54.6], [97.8, 54.6], [100.4, 54.6], [103.0, 54.6], [105.6, 54.6], [108.2, 54.6], [110.8, 54.6], [113.4, 54.6], [116.0, 54.6], [118.6, 54.6], [121.2, 54.6], [123.8, 54.6], [126.4, 54.6], [129.0, 54.6], [131.6, 54.6], [134.2, 54.6], [136.8, 54.6], [157.6, 54.6], [160.2, 54.6], [-125.8, 52.0], [-123.2, 52.0], [-120.6, 52.0], [-118.0, 52.0], [-115.4, 52.0], [-112.8, 52.0], [-110.2, 52.0], [-107.6, 52.0], [-105.0, 52.0], [-102.4, 52.0], [-99.8, 52.0], [-97.2, 52.0], [-94.6, 52.0], [-92.0, 52.0], [-89.4, 52.0], [-86.8, 52.0], [-84.2, 52.0], [-81.6, 52.0], [-76.4, 52.0], [-73.8, 52.0], [-71.2, 52.0], [-68.6, 52.0], [-66.0, 52.0], [-63.4, 52.0], [-60.8, 52.0], [-58.2, 52.0], [-8.8, 52.0], [-3.6, 52.0], [-1.0, 52.0], [4.2, 52.0], [6.8, 52.0], [9.4, 52.0], [12.0, 52.0], [14.6, 52.0], [17.2, 52.0], [19.8, 52.0], [22.4, 52.0], [25.0, 52.0], [27.6, 52.0], [30.2, 52.0], [32.8, 52.0], [35.4, 52.0], [38.0, 52.0], [40.6, 52.0], [43.2, 52.0], [45.8, 52.0], [48.4, 52.0], [51.0, 52.0], [53.6, 52.0], [56.2, 52.0], [58.8, 52.0], [61.4, 52.0], [64.0, 52.0], [66.6, 52.0], [69.2, 52.0], [71.8, 52.0], [74.4, 52.0], [77.0, 52.0], [79.6, 52.0], [82.2, 52.0], [84.8, 52.0], [87.4, 52.0], [90.0, 52.0], [92.6, 52.0], [95.2, 52.0], [97.8, 52.0], [100.4, 52.0], [103.0, 52.0], [105.6, 52.0], [108.2, 52.0], [110.8, 52.0], [113.4, 52.0], [116.0, 52.0], [118.6, 52.0], [121.2, 52.0], [123.8, 52.0], [126.4, 52.0], [129.0, 52.0], [131.6, 52.0], [134.2, 52.0], [136.8, 52.0], [139.4, 52.0], [142.0, 52.0], [157.6, 52.0], [-125.8, 49.4], [-123.2, 49.4], [-120.6, 49.4], [-118.0, 49.4], [-115.4, 49.4], [-112.8, 49.4], [-110.2, 49.4], [-107.6, 49.4], [-105.0, 49.4], [-102.4, 49.4], [-99.8, 49.4], [-97.2, 49.4], [-94.6, 49.4], [-92.0, 49.4], [-89.4, 49.4], [-86.8, 49.4], [-84.2, 49.4], [-81.6, 49.4], [-79.0, 49.4], [-76.4, 49.4], [-73.8, 49.4], [-71.2, 49.4], [-68.6, 49.4], [-63.4, 49.4], [-58.2, 49.4], [-55.6, 49.4], [1.6, 49.4], [4.2, 49.4], [6.8, 49.4], [9.4, 49.4], [12.0, 49.4], [14.6, 49.4], [17.2, 49.4], [19.8, 49.4], [22.4, 49.4], [25.0, 49.4], [27.6, 49.4], [30.2, 49.4], [32.8, 49.4], [35.4, 49.4], [38.0, 49.4], [40.6, 49.4], [43.2, 49.4], [45.8, 49.4], [48.4, 49.4], [51.0, 49.4], [53.6, 49.4], [56.2, 49.4], [58.8, 49.4], [61.4, 49.4], [64.0, 49.4], [66.6, 49.4], [69.2, 49.4], [71.8, 49.4], [74.4, 49.4], [77.0, 49.4], [79.6, 49.4], [82.2, 49.4], [84.8, 49.4], [87.4, 49.4], [90.0, 49.4], [92.6, 49.4], [95.2, 49.4], [97.8, 49.4], [100.4, 49.4], [103.0, 49.4], [105.6, 49.4], [108.2, 49.4], [110.8, 49.4], [113.4, 49.4], [116.0, 49.4], [118.6, 49.4], [121.2, 49.4], [123.8, 49.4], [126.4, 49.4], [129.0, 49.4], [131.6, 49.4], [134.2, 49.4], [136.8, 49.4], [139.4, 49.4], [-123.2, 46.8], [-120.6, 46.8], [-118.0, 46.8], [-115.4, 46.8], [-112.8, 46.8], [-110.2, 46.8], [-107.6, 46.8], [-105.0, 46.8], [-102.4, 46.8], [-99.8, 46.8], [-97.2, 46.8], [-94.6, 46.8], [-92.0, 46.8], [-89.4, 46.8], [-86.8, 46.8], [-84.2, 46.8], [-81.6, 46.8], [-79.0, 46.8], [-76.4, 46.8], [-73.8, 46.8], [-71.2, 46.8], [-68.6, 46.8], [-66.0, 46.8], [-60.8, 46.8], [-53.0, 46.8], [-1.0, 46.8], [1.6, 46.8], [4.2, 46.8], [6.8, 46.8], [9.4, 46.8], [12.0, 46.8], [14.6, 46.8], [17.2, 46.8], [19.8, 46.8], [22.4, 46.8], [25.0, 46.8], [27.6, 46.8], [30.2, 46.8], [32.8, 46.8], [35.4, 46.8], [40.6, 46.8], [43.2, 46.8], [45.8, 46.8], [48.4, 46.8], [51.0, 46.8], [53.6, 46.8], [56.2, 46.8], [58.8, 46.8], [61.4, 46.8], [64.0, 46.8], [66.6, 46.8], [69.2, 46.8], [71.8, 46.8], [74.4, 46.8], [77.0, 46.8], [79.6, 46.8], [82.2, 46.8], [84.8, 46.8], [87.4, 46.8], [90.0, 46.8], [92.6, 46.8], [95.2, 46.8], [97.8, 46.8], [100.4, 46.8], [103.0, 46.8], [105.6, 46.8], [108.2, 46.8], [110.8, 46.8], [113.4, 46.8], [116.0, 46.8], [118.6, 46.8], [121.2, 46.8], [123.8, 46.8], [126.4, 46.8], [129.0, 46.8], [131.6, 46.8], [134.2, 46.8], [136.8, 46.8], [142.0, 46.8], [-123.2, 44.2], [-120.6, 44.2], [-118.0, 44.2], [-115.4, 44.2], [-112.8, 44.2], [-110.2, 44.2], [-107.6, 44.2], [-105.0, 44.2], [-102.4, 44.2], [-99.8, 44.2], [-97.2, 44.2], [-94.6, 44.2], [-92.0, 44.2], [-89.4, 44.2], [-86.8, 44.2], [-84.2, 44.2], [-81.6, 44.2], [-79.0, 44.2], [-76.4, 44.2], [-73.8, 44.2], [-71.2, 44.2], [-66.0, 44.2], [-1.0, 44.2], [1.6, 44.2], [4.2, 44.2], [6.8, 44.2], [12.0, 44.2], [17.2, 44.2], [19.8, 44.2], [22.4, 44.2], [25.0, 44.2], [27.6, 44.2], [40.6, 44.2], [43.2, 44.2], [45.8, 44.2], [48.4, 44.2], [51.0, 44.2], [53.6, 44.2], [56.2, 44.2], [58.8, 44.2], [61.4, 44.2], [64.0, 44.2], [66.6, 44.2], [69.2, 44.2], [71.8, 44.2], [74.4, 44.2], [77.0, 44.2], [79.6, 44.2], [82.2, 44.2], [84.8, 44.2], [87.4, 44.2], [90.0, 44.2], [92.6, 44.2], [95.2, 44.2], [97.8, 44.2], [100.4, 44.2], [103.0, 44.2], [105.6, 44.2], [108.2, 44.2], [110.8, 44.2], [113.4, 44.2], [116.0, 44.2], [118.6, 44.2], [121.2, 44.2], [123.8, 44.2], [126.4, 44.2], [129.0, 44.2], [131.6, 44.2], [134.2, 44.2], [142.0, 44.2], [-123.2, 41.6], [-120.6, 41.6], [-118.0, 41.6], [-115.4, 41.6], [-112.8, 41.6], [-110.2, 41.6], [-107.6, 41.6], [-105.0, 41.6], [-102.4, 41.6], [-99.8, 41.6], [-97.2, 41.6], [-94.6, 41.6], [-92.0, 41.6], [-89.4, 41.6], [-86.8, 41.6], [-84.2, 41.6], [-81.6, 41.6], [-79.0, 41.6], [-76.4, 41.6], [-73.8, 41.6], [-71.2, 41.6], [-8.8, 41.6], [-6.2, 41.6], [-3.6, 41.6], [-1.0, 41.6], [1.6, 41.6], [14.6, 41.6], [19.8, 41.6], [22.4, 41.6], [25.0, 41.6], [27.6, 41.6], [32.8, 41.6], [35.4, 41.6], [43.2, 41.6], [45.8, 41.6], [48.4, 41.6], [51.0, 41.6], [53.6, 41.6], [56.2, 41.6], [58.8, 41.6], [61.4, 41.6], [64.0, 41.6], [66.6, 41.6], [69.2, 41.6], [71.8, 41.6], [74.4, 41.6], [77.0, 41.6], [79.6, 41.6], [82.2, 41.6], [84.8, 41.6], [87.4, 41.6], [90.0, 41.6], [92.6, 41.6], [95.2, 41.6], [97.8, 41.6], [100.4, 41.6], [103.0, 41.6], [105.6, 41.6], [108.2, 41.6], [110.8, 41.6], [113.4, 41.6], [116.0, 41.6], [118.6, 41.6], [121.2, 41.6], [123.8, 41.6], [126.4, 41.6], [129.0, 41.6], [-123.2, 39.0], [-120.6, 39.0], [-118.0, 39.0], [-115.4, 39.0], [-112.8, 39.0], [-110.2, 39.0], [-107.6, 39.0], [-105.0, 39.0], [-102.4, 39.0], [-99.8, 39.0], [-97.2, 39.0], [-94.6, 39.0], [-92.0, 39.0], [-89.4, 39.0], [-86.8, 39.0], [-84.2, 39.0], [-81.6, 39.0], [-79.0, 39.0], [-8.8, 39.0], [-6.2, 39.0], [-3.6, 39.0], [-1.0, 39.0], [22.4, 39.0], [27.6, 39.0], [30.2, 39.0], [32.8, 39.0], [35.4, 39.0], [38.0, 39.0], [40.6, 39.0], [43.2, 39.0], [45.8, 39.0], [48.4, 39.0], [51.0, 39.0], [53.6, 39.0], [56.2, 39.0], [58.8, 39.0], [61.4, 39.0], [64.0, 39.0], [66.6, 39.0], [69.2, 39.0], [71.8, 39.0], [74.4, 39.0], [77.0, 39.0], [79.6, 39.0], [82.2, 39.0], [84.8, 39.0], [87.4, 39.0], [90.0, 39.0], [92.6, 39.0], [95.2, 39.0], [97.8, 39.0], [100.4, 39.0], [103.0, 39.0], [105.6, 39.0], [108.2, 39.0], [110.8, 39.0], [113.4, 39.0], [116.0, 39.0], [126.4, 39.0], [-120.6, 36.4], [-118.0, 36.4], [-115.4, 36.4], [-112.8, 36.4], [-110.2, 36.4], [-107.6, 36.4], [-105.0, 36.4], [-102.4, 36.4], [-99.8, 36.4], [-97.2, 36.4], [-94.6, 36.4], [-92.0, 36.4], [-89.4, 36.4], [-86.8, 36.4], [-84.2, 36.4], [-81.6, 36.4], [-79.0, 36.4], [-76.4, 36.4], [-6.2, 36.4], [1.6, 36.4], [4.2, 36.4], [6.8, 36.4], [9.4, 36.4], [30.2, 36.4], [32.8, 36.4], [38.0, 36.4], [40.6, 36.4], [43.2, 36.4], [45.8, 36.4], [48.4, 36.4], [51.0, 36.4], [53.6, 36.4], [56.2, 36.4], [58.8, 36.4], [61.4, 36.4], [64.0, 36.4], [66.6, 36.4], [69.2, 36.4], [71.8, 36.4], [74.4, 36.4], [77.0, 36.4], [79.6, 36.4], [82.2, 36.4], [84.8, 36.4], [87.4, 36.4], [90.0, 36.4], [92.6, 36.4], [95.2, 36.4], [97.8, 36.4], [100.4, 36.4], [103.0, 36.4], [105.6, 36.4], [108.2, 36.4], [110.8, 36.4], [113.4, 36.4], [116.0, 36.4], [118.6, 36.4], [129.0, 36.4], [136.8, 36.4], [139.4, 36.4], [-118.0, 33.8], [-115.4, 33.8], [-112.8, 33.8], [-110.2, 33.8], [-107.6, 33.8], [-105.0, 33.8], [-102.4, 33.8], [-99.8, 33.8], [-97.2, 33.8], [-94.6, 33.8], [-92.0, 33.8], [-89.4, 33.8], [-86.8, 33.8], [-84.2, 33.8], [-81.6, 33.8], [-79.0, 33.8], [-6.2, 33.8], [-3.6, 33.8], [-1.0, 33.8], [1.6, 33.8], [4.2, 33.8], [6.8, 33.8], [9.4, 33.8], [38.0, 33.8], [40.6, 33.8], [43.2, 33.8], [45.8, 33.8], [48.4, 33.8], [51.0, 33.8], [53.6, 33.8], [56.2, 33.8], [58.8, 33.8], [61.4, 33.8], [64.0, 33.8], [66.6, 33.8], [69.2, 33.8], [71.8, 33.8], [74.4, 33.8], [77.0, 33.8], [79.6, 33.8], [82.2, 33.8], [84.8, 33.8], [87.4, 33.8], [90.0, 33.8], [92.6, 33.8], [95.2, 33.8], [97.8, 33.8], [100.4, 33.8], [103.0, 33.8], [105.6, 33.8], [108.2, 33.8], [110.8, 33.8], [113.4, 33.8], [116.0, 33.8], [118.6, 33.8], [134.2, 33.8], [-115.4, 31.2], [-112.8, 31.2], [-110.2, 31.2], [-107.6, 31.2], [-105.0, 31.2], [-102.4, 31.2], [-99.8, 31.2], [-97.2, 31.2], [-94.6, 31.2], [-92.0, 31.2], [-89.4, 31.2], [-86.8, 31.2], [-84.2, 31.2], [-81.6, 31.2], [-8.8, 31.2], [-6.2, 31.2], [-3.6, 31.2], [-1.0, 31.2], [1.6, 31.2], [4.2, 31.2], [6.8, 31.2], [9.4, 31.2], [12.0, 31.2], [14.6, 31.2], [22.4, 31.2], [25.0, 31.2], [30.2, 31.2], [35.4, 31.2], [38.0, 31.2], [40.6, 31.2], [43.2, 31.2], [45.8, 31.2], [48.4, 31.2], [51.0, 31.2], [53.6, 31.2], [56.2, 31.2], [58.8, 31.2], [61.4, 31.2], [64.0, 31.2], [66.6, 31.2], [69.2, 31.2], [71.8, 31.2], [74.4, 31.2], [77.0, 31.2], [79.6, 31.2], [82.2, 31.2], [84.8, 31.2], [87.4, 31.2], [90.0, 31.2], [92.6, 31.2], [95.2, 31.2], [97.8, 31.2], [100.4, 31.2], [103.0, 31.2], [105.6, 31.2], [108.2, 31.2], [110.8, 31.2], [113.4, 31.2], [116.0, 31.2], [118.6, 31.2], [121.2, 31.2], [-112.8, 28.6], [-110.2, 28.6], [-107.6, 28.6], [-105.0, 28.6], [-102.4, 28.6], [-99.8, 28.6], [-97.2, 28.6], [-81.6, 28.6], [-14.0, 28.6], [-8.8, 28.6], [-6.2, 28.6], [-3.6, 28.6], [-1.0, 28.6], [1.6, 28.6], [4.2, 28.6], [6.8, 28.6], [9.4, 28.6], [12.0, 28.6], [14.6, 28.6], [17.2, 28.6], [19.8, 28.6], [22.4, 28.6], [25.0, 28.6], [27.6, 28.6], [30.2, 28.6], [32.8, 28.6], [35.4, 28.6], [38.0, 28.6], [40.6, 28.6], [43.2, 28.6], [45.8, 28.6], [53.6, 28.6], [56.2, 28.6], [58.8, 28.6], [61.4, 28.6], [64.0, 28.6], [66.6, 28.6], [69.2, 28.6], [71.8, 28.6], [74.4, 28.6], [77.0, 28.6], [79.6, 28.6], [82.2, 28.6], [84.8, 28.6], [87.4, 28.6], [90.0, 28.6], [92.6, 28.6], [95.2, 28.6], [97.8, 28.6], [100.4, 28.6], [103.0, 28.6], [105.6, 28.6], [108.2, 28.6], [110.8, 28.6], [113.4, 28.6], [116.0, 28.6], [118.6, 28.6], [121.2, 28.6], [-107.6, 26.0], [-105.0, 26.0], [-102.4, 26.0], [-99.8, 26.0], [-97.2, 26.0], [-81.6, 26.0], [-14.0, 26.0], [-11.4, 26.0], [-8.8, 26.0], [-6.2, 26.0], [-3.6, 26.0], [-1.0, 26.0], [1.6, 26.0], [4.2, 26.0], [6.8, 26.0], [9.4, 26.0], [12.0, 26.0], [14.6, 26.0], [17.2, 26.0], [19.8, 26.0], [22.4, 26.0], [25.0, 26.0], [27.6, 26.0], [30.2, 26.0], [32.8, 26.0], [38.0, 26.0], [40.6, 26.0], [43.2, 26.0], [45.8, 26.0], [48.4, 26.0], [56.2, 26.0], [58.8, 26.0], [61.4, 26.0], [64.0, 26.0], [66.6, 26.0], [69.2, 26.0], [71.8, 26.0], [74.4, 26.0], [77.0, 26.0], [79.6, 26.0], [82.2, 26.0], [84.8, 26.0], [87.4, 26.0], [90.0, 26.0], [92.6, 26.0], [95.2, 26.0], [97.8, 26.0], [100.4, 26.0], [103.0, 26.0], [105.6, 26.0], [108.2, 26.0], [110.8, 26.0], [113.4, 26.0], [116.0, 26.0], [118.6, 26.0], [-110.2, 23.4], [-105.0, 23.4], [-102.4, 23.4], [-99.8, 23.4], [-14.0, 23.4], [-11.4, 23.4], [-8.8, 23.4], [-6.2, 23.4], [-3.6, 23.4], [-1.0, 23.4], [1.6, 23.4], [4.2, 23.4], [6.8, 23.4], [9.4, 23.4], [12.0, 23.4], [14.6, 23.4], [17.2, 23.4], [19.8, 23.4], [22.4, 23.4], [25.0, 23.4], [27.6, 23.4], [30.2, 23.4], [32.8, 23.4], [35.4, 23.4], [40.6, 23.4], [43.2, 23.4], [45.8, 23.4], [48.4, 23.4], [51.0, 23.4], [53.6, 23.4], [56.2, 23.4], [69.2, 23.4], [71.8, 23.4], [74.4, 23.4], [77.0, 23.4], [79.6, 23.4], [82.2, 23.4], [84.8, 23.4], [87.4, 23.4], [90.0, 23.4], [92.6, 23.4], [95.2, 23.4], [97.8, 23.4], [100.4, 23.4], [103.0, 23.4], [105.6, 23.4], [108.2, 23.4], [110.8, 23.4], [113.4, 23.4], [116.0, 23.4], [121.2, 23.4], [-105.0, 20.8], [-102.4, 20.8], [-99.8, 20.8], [-89.4, 20.8], [-76.4, 20.8], [-16.6, 20.8], [-14.0, 20.8], [-11.4, 20.8], [-8.8, 20.8], [-6.2, 20.8], [-3.6, 20.8], [-1.0, 20.8], [1.6, 20.8], [4.2, 20.8], [6.8, 20.8], [9.4, 20.8], [12.0, 20.8], [14.6, 20.8], [17.2, 20.8], [19.8, 20.8], [22.4, 20.8], [25.0, 20.8], [27.6, 20.8], [30.2, 20.8], [32.8, 20.8], [35.4, 20.8], [40.6, 20.8], [43.2, 20.8], [45.8, 20.8], [48.4, 20.8], [51.0, 20.8], [53.6, 20.8], [56.2, 20.8], [74.4, 20.8], [77.0, 20.8], [79.6, 20.8], [82.2, 20.8], [84.8, 20.8], [92.6, 20.8], [95.2, 20.8], [97.8, 20.8], [100.4, 20.8], [103.0, 20.8], [105.6, 20.8], [-102.4, 18.2], [-99.8, 18.2], [-97.2, 18.2], [-92.0, 18.2], [-89.4, 18.2], [-73.8, 18.2], [-71.2, 18.2], [-66.0, 18.2], [-14.0, 18.2], [-11.4, 18.2], [-8.8, 18.2], [-6.2, 18.2], [-3.6, 18.2], [-1.0, 18.2], [1.6, 18.2], [4.2, 18.2], [6.8, 18.2], [9.4, 18.2], [12.0, 18.2], [14.6, 18.2], [17.2, 18.2], [19.8, 18.2], [22.4, 18.2], [25.0, 18.2], [27.6, 18.2], [30.2, 18.2], [32.8, 18.2], [35.4, 18.2], [38.0, 18.2], [43.2, 18.2], [45.8, 18.2], [48.4, 18.2], [51.0, 18.2], [53.6, 18.2], [56.2, 18.2], [74.4, 18.2], [77.0, 18.2], [79.6, 18.2], [82.2, 18.2], [95.2, 18.2], [97.8, 18.2], [100.4, 18.2], [103.0, 18.2], [105.6, 18.2], [121.2, 18.2], [-92.0, 15.6], [-89.4, 15.6], [-86.8, 15.6], [-84.2, 15.6], [-16.6, 15.6], [-14.0, 15.6], [-11.4, 15.6], [-8.8, 15.6], [-6.2, 15.6], [-3.6, 15.6], [-1.0, 15.6], [1.6, 15.6], [4.2, 15.6], [6.8, 15.6], [9.4, 15.6], [12.0, 15.6], [14.6, 15.6], [17.2, 15.6], [19.8, 15.6], [22.4, 15.6], [25.0, 15.6], [27.6, 15.6], [30.2, 15.6], [32.8, 15.6], [35.4, 15.6], [38.0, 15.6], [43.2, 15.6], [45.8, 15.6], [48.4, 15.6], [51.0, 15.6], [74.4, 15.6], [77.0, 15.6], [79.6, 15.6], [97.8, 15.6], [100.4, 15.6], [103.0, 15.6], [105.6, 15.6], [108.2, 15.6], [121.2, 15.6], [-86.8, 13.0], [-84.2, 13.0], [-16.6, 13.0], [-14.0, 13.0], [-11.4, 13.0], [-8.8, 13.0], [-6.2, 13.0], [-3.6, 13.0], [-1.0, 13.0], [1.6, 13.0], [4.2, 13.0], [6.8, 13.0], [9.4, 13.0], [12.0, 13.0], [14.6, 13.0], [17.2, 13.0], [19.8, 13.0], [22.4, 13.0], [25.0, 13.0], [27.6, 13.0], [30.2, 13.0], [32.8, 13.0], [35.4, 13.0], [38.0, 13.0], [40.6, 13.0], [77.0, 13.0], [79.6, 13.0], [103.0, 13.0], [105.6, 13.0], [108.2, 13.0], [121.2, 13.0], [123.8, 13.0], [-84.2, 10.4], [-73.8, 10.4], [-71.2, 10.4], [-68.6, 10.4], [-63.4, 10.4], [-14.0, 10.4], [-11.4, 10.4], [-8.8, 10.4], [-6.2, 10.4], [-3.6, 10.4], [-1.0, 10.4], [1.6, 10.4], [4.2, 10.4], [6.8, 10.4], [9.4, 10.4], [12.0, 10.4], [14.6, 10.4], [17.2, 10.4], [19.8, 10.4], [22.4, 10.4], [25.0, 10.4], [27.6, 10.4], [30.2, 10.4], [32.8, 10.4], [35.4, 10.4], [38.0, 10.4], [40.6, 10.4], [43.2, 10.4], [45.8, 10.4], [48.4, 10.4], [51.0, 10.4], [77.0, 10.4], [79.6, 10.4], [105.6, 10.4], [123.8, 10.4], [-76.4, 7.8], [-73.8, 7.8], [-71.2, 7.8], [-68.6, 7.8], [-66.0, 7.8], [-63.4, 7.8], [-60.8, 7.8], [-11.4, 7.8], [-8.8, 7.8], [-6.2, 7.8], [-3.6, 7.8], [-1.0, 7.8], [1.6, 7.8], [4.2, 7.8], [6.8, 7.8], [9.4, 7.8], [12.0, 7.8], [14.6, 7.8], [17.2, 7.8], [19.8, 7.8], [22.4, 7.8], [25.0, 7.8], [27.6, 7.8], [30.2, 7.8], [32.8, 7.8], [35.4, 7.8], [38.0, 7.8], [40.6, 7.8], [43.2, 7.8], [45.8, 7.8], [48.4, 7.8], [123.8, 7.8], [126.4, 7.8], [-76.4, 5.2], [-73.8, 5.2], [-71.2, 5.2], [-68.6, 5.2], [-66.0, 5.2], [-63.4, 5.2], [-60.8, 5.2], [-58.2, 5.2], [-55.6, 5.2], [-53.0, 5.2], [-8.8, 5.2], [-6.2, 5.2], [-3.6, 5.2], [-1.0, 5.2], [6.8, 5.2], [9.4, 5.2], [12.0, 5.2], [14.6, 5.2], [17.2, 5.2], [19.8, 5.2], [22.4, 5.2], [25.0, 5.2], [27.6, 5.2], [30.2, 5.2], [32.8, 5.2], [35.4, 5.2], [38.0, 5.2], [40.6, 5.2], [43.2, 5.2], [45.8, 5.2], [48.4, 5.2], [103.0, 5.2], [116.0, 5.2], [118.6, 5.2], [-76.4, 2.6], [-73.8, 2.6], [-71.2, 2.6], [-68.6, 2.6], [-66.0, 2.6], [-63.4, 2.6], [-60.8, 2.6], [-58.2, 2.6], [-55.6, 2.6], [-53.0, 2.6], [12.0, 2.6], [14.6, 2.6], [17.2, 2.6], [19.8, 2.6], [22.4, 2.6], [25.0, 2.6], [27.6, 2.6], [30.2, 2.6], [32.8, 2.6], [35.4, 2.6], [38.0, 2.6], [40.6, 2.6], [43.2, 2.6], [45.8, 2.6], [97.8, 2.6], [103.0, 2.6], [113.4, 2.6], [116.0, 2.6], [-79.0, 0.0], [-76.4, 0.0], [-73.8, 0.0], [-71.2, 0.0], [-68.6, 0.0], [-66.0, 0.0], [-63.4, 0.0], [-60.8, 0.0], [-58.2, 0.0], [-55.6, 0.0], [-53.0, 0.0], [9.4, 0.0], [12.0, 0.0], [14.6, 0.0], [17.2, 0.0], [19.8, 0.0], [22.4, 0.0], [25.0, 0.0], [27.6, 0.0], [30.2, 0.0], [32.8, 0.0], [35.4, 0.0], [38.0, 0.0], [40.6, 0.0], [100.4, 0.0], [103.0, 0.0], [110.8, 0.0], [113.4, 0.0], [116.0, 0.0], [-79.0, -2.6], [-76.4, -2.6], [-73.8, -2.6], [-71.2, -2.6], [-68.6, -2.6], [-66.0, -2.6], [-63.4, -2.6], [-60.8, -2.6], [-58.2, -2.6], [-55.6, -2.6], [-53.0, -2.6], [-50.4, -2.6], [-47.8, -2.6], [-45.2, -2.6], [12.0, -2.6], [14.6, -2.6], [17.2, -2.6], [19.8, -2.6], [22.4, -2.6], [25.0, -2.6], [27.6, -2.6], [30.2, -2.6], [32.8, -2.6], [35.4, -2.6], [38.0, -2.6], [103.0, -2.6], [105.6, -2.6], [110.8, -2.6], [113.4, -2.6], [116.0, -2.6], [121.2, -2.6], [134.2, -2.6], [136.8, -2.6], [139.4, -2.6], [-79.0, -5.2], [-76.4, -5.2], [-73.8, -5.2], [-71.2, -5.2], [-68.6, -5.2], [-66.0, -5.2], [-63.4, -5.2], [-60.8, -5.2], [-58.2, -5.2], [-55.6, -5.2], [-53.0, -5.2], [-50.4, -5.2], [-47.8, -5.2], [-45.2, -5.2], [-42.6, -5.2], [-40.0, -5.2], [-37.4, -5.2], [14.6, -5.2], [17.2, -5.2], [19.8, -5.2], [22.4, -5.2], [25.0, -5.2], [27.6, -5.2], [30.2, -5.2], [32.8, -5.2], [35.4, -5.2], [38.0, -5.2], [105.6, -5.2], [139.4, -5.2], [142.0, -5.2], [144.6, -5.2], [-79.0, -7.8], [-76.4, -7.8], [-73.8, -7.8], [-71.2, -7.8], [-68.6, -7.8], [-66.0, -7.8], [-63.4, -7.8], [-60.8, -7.8], [-58.2, -7.8], [-55.6, -7.8], [-53.0, -7.8], [-50.4, -7.8], [-47.8, -7.8], [-45.2, -7.8], [-42.6, -7.8], [-40.0, -7.8], [-37.4, -7.8], [14.6, -7.8], [17.2, -7.8], [19.8, -7.8], [22.4, -7.8], [25.0, -7.8], [27.6, -7.8], [30.2, -7.8], [32.8, -7.8], [35.4, -7.8], [38.0, -7.8], [108.2, -7.8], [110.8, -7.8], [113.4, -7.8], [126.4, -7.8], [139.4, -7.8], [142.0, -7.8], [147.2, -7.8], [-76.4, -10.4], [-73.8, -10.4], [-71.2, -10.4], [-68.6, -10.4], [-66.0, -10.4], [-63.4, -10.4], [-60.8, -10.4], [-58.2, -10.4], [-55.6, -10.4], [-53.0, -10.4], [-50.4, -10.4], [-47.8, -10.4], [-45.2, -10.4], [-42.6, -10.4], [-40.0, -10.4], [-37.4, -10.4], [14.6, -10.4], [17.2, -10.4], [19.8, -10.4], [22.4, -10.4], [25.0, -10.4], [27.6, -10.4], [30.2, -10.4], [32.8, -10.4], [35.4, -10.4], [38.0, -10.4], [-76.4, -13.0], [-73.8, -13.0], [-71.2, -13.0], [-68.6, -13.0], [-66.0, -13.0], [-63.4, -13.0], [-60.8, -13.0], [-58.2, -13.0], [-55.6, -13.0], [-53.0, -13.0], [-50.4, -13.0], [-47.8, -13.0], [-45.2, -13.0], [-42.6, -13.0], [-40.0, -13.0], [14.6, -13.0], [17.2, -13.0], [19.8, -13.0], [22.4, -13.0], [25.0, -13.0], [27.6, -13.0], [30.2, -13.0], [32.8, -13.0], [35.4, -13.0], [38.0, -13.0], [131.6, -13.0], [134.2, -13.0], [142.0, -13.0], [-73.8, -15.6], [-71.2, -15.6], [-68.6, -15.6], [-66.0, -15.6], [-63.4, -15.6], [-60.8, -15.6], [-58.2, -15.6], [-55.6, -15.6], [-53.0, -15.6], [-50.4, -15.6], [-47.8, -15.6], [-45.2, -15.6], [-42.6, -15.6], [-40.0, -15.6], [14.6, -15.6], [17.2, -15.6], [19.8, -15.6], [22.4, -15.6], [25.0, -15.6], [27.6, -15.6], [30.2, -15.6], [32.8, -15.6], [35.4, -15.6], [38.0, -15.6], [48.4, -15.6], [126.4, -15.6], [129.0, -15.6], [131.6, -15.6], [134.2, -15.6], [136.8, -15.6], [142.0, -15.6], [144.6, -15.6], [-68.6, -18.2], [-66.0, -18.2], [-63.4, -18.2], [-60.8, -18.2], [-58.2, -18.2], [-55.6, -18.2], [-53.0, -18.2], [-50.4, -18.2], [-47.8, -18.2], [-45.2, -18.2], [-42.6, -18.2], [-40.0, -18.2], [12.0, -18.2], [14.6, -18.2], [17.2, -18.2], [19.8, -18.2], [22.4, -18.2], [25.0, -18.2], [27.6, -18.2], [30.2, -18.2], [32.8, -18.2], [35.4, -18.2], [45.8, -18.2], [48.4, -18.2], [123.8, -18.2], [126.4, -18.2], [129.0, -18.2], [131.6, -18.2], [134.2, -18.2], [136.8, -18.2], [139.4, -18.2], [142.0, -18.2], [144.6, -18.2], [-68.6, -20.8], [-66.0, -20.8], [-63.4, -20.8], [-60.8, -20.8], [-58.2, -20.8], [-55.6, -20.8], [-53.0, -20.8], [-50.4, -20.8], [-47.8, -20.8], [-45.2, -20.8], [-42.6, -20.8], [14.6, -20.8], [17.2, -20.8], [19.8, -20.8], [22.4, -20.8], [25.0, -20.8], [27.6, -20.8], [30.2, -20.8], [32.8, -20.8], [45.8, -20.8], [48.4, -20.8], [118.6, -20.8], [121.2, -20.8], [123.8, -20.8], [126.4, -20.8], [129.0, -20.8], [131.6, -20.8], [134.2, -20.8], [136.8, -20.8], [139.4, -20.8], [142.0, -20.8], [144.6, -20.8], [147.2, -20.8], [-68.6, -23.4], [-66.0, -23.4], [-63.4, -23.4], [-60.8, -23.4], [-58.2, -23.4], [-55.6, -23.4], [-53.0, -23.4], [-50.4, -23.4], [-47.8, -23.4], [-45.2, -23.4], [14.6, -23.4], [17.2, -23.4], [19.8, -23.4], [22.4, -23.4], [25.0, -23.4], [27.6, -23.4], [30.2, -23.4], [32.8, -23.4], [35.4, -23.4], [45.8, -23.4], [116.0, -23.4], [118.6, -23.4], [121.2, -23.4], [123.8, -23.4], [126.4, -23.4], [129.0, -23.4], [131.6, -23.4], [134.2, -23.4], [136.8, -23.4], [139.4, -23.4], [142.0, -23.4], [144.6, -23.4], [147.2, -23.4], [149.8, -23.4], [-68.6, -26.0], [-66.0, -26.0], [-63.4, -26.0], [-60.8, -26.0], [-58.2, -26.0], [-55.6, -26.0], [-53.0, -26.0], [-50.4, -26.0], [17.2, -26.0], [19.8, -26.0], [22.4, -26.0], [25.0, -26.0], [27.6, -26.0], [30.2, -26.0], [116.0, -26.0], [118.6, -26.0], [121.2, -26.0], [123.8, -26.0], [126.4, -26.0], [129.0, -26.0], [131.6, -26.0], [134.2, -26.0], [136.8, -26.0], [139.4, -26.0], [142.0, -26.0], [144.6, -26.0], [147.2, -26.0], [149.8, -26.0], [152.4, -26.0], [-71.2, -28.6], [-68.6, -28.6], [-66.0, -28.6], [-63.4, -28.6], [-60.8, -28.6], [-58.2, -28.6], [-55.6, -28.6], [-53.0, -28.6], [-50.4, -28.6], [17.2, -28.6], [19.8, -28.6], [22.4, -28.6], [25.0, -28.6], [27.6, -28.6], [30.2, -28.6], [116.0, -28.6], [118.6, -28.6], [121.2, -28.6], [123.8, -28.6], [126.4, -28.6], [129.0, -28.6], [131.6, -28.6], [134.2, -28.6], [136.8, -28.6], [139.4, -28.6], [142.0, -28.6], [144.6, -28.6], [147.2, -28.6], [149.8, -28.6], [152.4, -28.6], [-71.2, -31.2], [-68.6, -31.2], [-66.0, -31.2], [-63.4, -31.2], [-60.8, -31.2], [-58.2, -31.2], [-55.6, -31.2], [-53.0, -31.2], [19.8, -31.2], [22.4, -31.2], [25.0, -31.2], [27.6, -31.2], [116.0, -31.2], [118.6, -31.2], [121.2, -31.2], [123.8, -31.2], [126.4, -31.2], [129.0, -31.2], [131.6, -31.2], [134.2, -31.2], [136.8, -31.2], [139.4, -31.2], [142.0, -31.2], [144.6, -31.2], [147.2, -31.2], [149.8, -31.2], [152.4, -31.2], [-71.2, -33.8], [-68.6, -33.8], [-66.0, -33.8], [-63.4, -33.8], [-60.8, -33.8], [-58.2, -33.8], [-55.6, -33.8], [19.8, -33.8], [22.4, -33.8], [25.0, -33.8], [116.0, -33.8], [118.6, -33.8], [121.2, -33.8], [136.8, -33.8], [139.4, -33.8], [142.0, -33.8], [144.6, -33.8], [147.2, -33.8], [149.8, -33.8], [-71.2, -36.4], [-68.6, -36.4], [-66.0, -36.4], [-63.4, -36.4], [-60.8, -36.4], [-58.2, -36.4], [142.0, -36.4], [144.6, -36.4], [147.2, -36.4], [149.8, -36.4], [-71.2, -39.0], [-68.6, -39.0], [-66.0, -39.0], [-63.4, -39.0], [175.8, -39.0], [-71.2, -41.6], [-68.6, -41.6], [-66.0, -41.6], [147.2, -41.6], [173.2, -41.6], [-71.2, -44.2], [-68.6, -44.2], [-66.0, -44.2], [170.6, -44.2], [-73.8, -46.8], [-71.2, -46.8], [-68.6, -46.8], [168.0, -46.8], [-73.8, -49.4], [-71.2, -49.4], [-68.6, -49.4], [69.2, -49.4], [-73.8, -52.0], [-71.2, -52.0], [-71.2, -54.6], [-68.6, -54.6]];

  $$('[data-mj]').forEach((el) => {
    const cv = $('canvas', el);
    const cx = cv.getContext('2d');
    const box = $('.mj-map', el);
    const pins = $$('.mj-pin', el);
    const lis = $$('.mj-st li', el);
    const CHN = [80.27, 13.08],
      CHS = [-79.93, 32.78];
    let W = 0,
      H = 0,
      proj = null,
      P = RM ? 1 : 0,
      Pt = 0,
      manual = null,
      vis = false,
      raf = 0,
      act = -1;
    const size = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      W = box.clientWidth;
      H = box.clientHeight;
      if (!W) return;
      cv.width = W * dpr;
      cv.height = H * dpr;
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const lon0 = -104,
        lon1 = 104,
        span = ((lon1 - lon0) * H) / W,
        lat1 = 24 + span / 2;
      proj = (lo, la) => [((lo - lon0) / (lon1 - lon0)) * W, ((lat1 - la) / span) * H];
      [CHN, CHS].forEach((c, k) => {
        const q = proj(c[0], c[1]);
        const w = pins[k].offsetWidth;
        pins[k].style.left = clamp(q[0], w / 2 + 8, W - w / 2 - 8) + 'px';
        pins[k].style.top = q[1] + 'px';
      });
      draw();
    };
    const qb = (a, c, b, t) => [
      (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0],
      (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]
    ];
    function arc(a, b, lift, amt, col) {
      if (amt <= 0) return;
      const C = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + lift * H];
      cx.lineWidth = 2;
      cx.strokeStyle = col;
      cx.beginPath();
      const N = 90;
      for (let i = 0; i <= Math.round(N * amt); i++) {
        const p = qb(a, C, b, i / N);
        i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1]);
      }
      cx.stroke();
      if (amt < 1) {
        const h = qb(a, C, b, amt);
        cx.fillStyle = '#fff';
        cx.beginPath();
        cx.arc(h[0], h[1], 5.5, 0, 7);
        cx.fill();
        cx.fillStyle = '#0E2742';
        cx.beginPath();
        cx.arc(h[0], h[1], 3.5, 0, 7);
        cx.fill();
      }
    }
    function draw(now = performance.now()) {
      if (!W || !proj) return;
      cx.clearRect(0, 0, W, H);
      const r = Math.max(1.05, W / 560);
      cx.fillStyle = 'rgba(42,93,154,.22)';
      for (const [lo, la] of LAND) {
        const q = proj(lo, la);
        if (q[0] < -4 || q[0] > W + 4 || q[1] < -4 || q[1] > H + 4) continue;
        cx.beginPath();
        cx.arc(q[0], q[1], r, 0, 7);
        cx.fill();
      }
      const A = proj(...CHN);
      const B = proj(...CHS);
      arc(A, B, -0.62, clamp((P - 0.1) / 0.3), '#2A5D9A');
      arc(B, A, 0.3, clamp((P - 0.5) / 0.34), '#2A5D9A');
      const a = P < 0.34 ? 0 : P < 0.72 ? 1 : 2;
      const ap = a === 1 ? 1 : 0;
      [A, B].forEach((q, k) => {
        const on = k === ap;
        cx.fillStyle = on ? '#0E2742' : '#6F86A0';
        cx.beginPath();
        cx.arc(q[0], q[1], on ? 5 : 4, 0, 7);
        cx.fill();
        if (on && !RM) {
          for (let j = 0; j < 2; j++) {
            const t = (now / 1700 + j / 2) % 1;
            cx.strokeStyle = `rgba(42,93,154,${((1 - t) * 0.45).toFixed(2)})`;
            cx.lineWidth = 1.4;
            cx.beginPath();
            cx.arc(q[0], q[1], 6 + t * 24, 0, 7);
            cx.stroke();
          }
        }
      });
      if (a !== act) {
        act = a;
        lis.forEach((l, k) => l.classList.toggle('on', k === a));
        pins.forEach((p, k) => p.classList.toggle('on', k === ap));
      }
      lis.forEach((l, k) =>
        l.style.setProperty('--f', [clamp(P / 0.34), clamp((P - 0.34) / 0.38), clamp((P - 0.72) / 0.28)][k].toFixed(3))
      );
    }
    const SRC = el.dataset.mjSrc ? $(el.dataset.mjSrc) : null;
    const target = () => {
      if (el.hasAttribute('data-mj-ext')) return +(el.dataset.p || 0);
      if (manual !== null) return manual;
      const vh = innerHeight;
      if (SRC) {
        const r = SRC.getBoundingClientRect();
        return clamp((vh * 0.55 - r.top) / Math.max(1, r.height - vh * 0.45));
      }
      const r = el.getBoundingClientRect();
      return clamp((vh * 0.88 - r.top) / (vh * 0.62));
    };
    function loop() {
      Pt = target();
      P += (Pt - P) * 0.08;
      if (Math.abs(Pt - P) < 0.0005) P = Pt;
      draw();
      raf = vis ? requestAnimationFrame(loop) : 0;
    }
    new IntersectionObserver((es) =>
      es.forEach((e) => {
        vis = e.isIntersecting;
        if (vis && !W) size();
        if (vis && !raf && !RM) raf = requestAnimationFrame(loop);
      })
    ).observe(el);
    addEventListener('scroll', () => { manual = null; }, { passive: true });
    addEventListener('resize', size);
    lis.forEach((l, k) =>
      $('button', l).addEventListener('click', () => {
        manual = [0.22, 0.6, 1][k];
        if (RM) {
          P = manual;
          draw();
        }
      })
    );
    if (document.fonts) document.fonts.ready.then(size);
    size();
    if (RM) {
      P = 1;
      draw();
    }
  });

  /* What I treat (Home) */
  const COND = [
    ['Fully blocked arteries','1757152962882-6bf8495b324d','Sometimes a heart artery has been completely closed for months. This is called a <em>chronic total occlusion</em>, and reopening these arteries is my main focus. Many people are told that bypass surgery or tablets are the only choices. Often, the artery can be reopened with angioplasty through the wrist or groin.','I look at your angiogram and tell you honestly whether that is possible for you.'],
    ['Complex and calcified blockages','1618939304347-e91b1f33d2ab','Over the years, <em>calcium</em> can build up inside a blockage and make it hard, like bone. A balloon may not open it well, and a stent may not expand fully.','Special tools prepare the calcium first. Imaging from inside the artery shows which one fits.'],
    ['Blockages at a branch','1460672985063-6764ac8b9c74','Blockages where an artery divides, including the <em>left main artery</em>, need careful planning so that neither branch is closed off.','I am a founding member of the American Bifurcation Club, a group focused on exactly these cases.'],
    ['Weak kidneys','1559757175-053139280de2','The dye used to see the arteries can strain kidneys that already work poorly. I plan these procedures to use <em>as little dye as I can</em>, and use ultrasound from inside the artery to guide the stent.','Bring your latest kidney blood test (creatinine) when you see me.'],
    ['High-risk patients','1513224502586-d1e602410265','A <em>weak heart</em>, weak lungs or other illnesses can make angioplasty riskier. Pressures measured inside the heart show whether a pump or balloon should support it during the procedure.','Hard cases are planned with the heart team, and we decide together.'],
    ['Heart attack care','1619025873875-59dfdd2bbbd6','When a clot suddenly blocks an artery, <em>emergency angioplasty</em> reopens it and a stent keeps it open. The sooner it opens, the more heart muscle is saved.','Chest pain right now? Call 108. Don’t drive yourself.'],
    ['Prevention and metabolic care','1776436989630-b01e7ae11b03','Most heart attacks build up over years. I treat <em>high blood pressure, high cholesterol, diabetes and metabolic syndrome</em>, both before any heart problem and after a stent or heart attack. I also see women with heart concerns before, during and after pregnancy.','I talk about this every week on Infinite Health.']
  ];
  $$('[data-wt]').forEach((list) => {
    const sec = list.closest('section');
    const ims = $('.v-wt-ims', sec);
    const ct = $('.v-wt-ct', sec);
    const nm = $('.v-wt-nm', sec);
    const z = (n) => String(n).padStart(2, '0');
    list.innerHTML = COND.map(
      ([h, img, b, n], i) =>
        `<article class="v-wt-a${i ? '' : ' on'}" style="--i:${i}"><figure><img src="${UN(img, 900)}" alt="" loading="lazy"></figure><span class="n">${z(i + 1)}</span><h3>${h}</h3><p class="b">${b}</p><p class="note">${n}</p></article>`
    ).join('');
    ims.innerHTML = COND.map(([, img], i) => `<img src="${UN(img, 1400)}" alt="" loading="lazy" class="${i ? '' : 'on'}">`).join('');
    const A = $$('.v-wt-a', list);
    const I = $$('img', ims);
    let cur = -1;
    const set = (k) => {
      if (k === cur) return;
      cur = k;
      A.forEach((a, j) => a.classList.toggle('on', j === k));
      I.forEach((m, j) => m.classList.toggle('on', j === k));
      ct.textContent = z(k + 1) + ' / ' + z(A.length);
      nm.textContent = COND[k][0];
    };
    set(0);
    /* the item whose text sits closest to the middle of the photo is the active one */
    const stg = $('.v-wt-stage', sec);
    let tk = 0;
    const pick = () => {
      tk = 0;
      const sr = stg.getBoundingClientRect();
      const mid = sr.height ? sr.top + sr.height / 2 : innerHeight / 2;
      let best = 0;
      let d = 1e9;
      A.forEach((a, j) => {
        const c = ($('h3', a).getBoundingClientRect().top + $('.note', a).getBoundingClientRect().bottom) / 2;
        const dd = Math.abs(c - mid);
        if (dd < d) {
          d = dd;
          best = j;
        }
      });
      set(best);
    };
    const req = () => {
      if (!tk) tk = requestAnimationFrame(pick);
    };
    addEventListener('scroll', req, { passive: true });
    addEventListener('resize', req);
    new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) req(); })).observe(list);
    req();
  });

  /* Plan tabs (Home) */
  $$('[data-cp]').forEach((cp) => {
    const tabs = $$('[role=tab]', cp);
    const pans = $$('[role=tabpanel]', cp);
    const figs = $$('.v-cp-vis figure', cp);
    const DUR = 7000;
    let cur = 0,
      t0 = 0,
      el = 0,
      run = false,
      vis = false,
      hold = false;
    const set = (k, focus) => {
      cur = k;
      el = 0;
      tabs.forEach((t, i) => {
        t.setAttribute('aria-selected', i === k);
        t.tabIndex = i === k ? 0 : -1;
        t.classList.toggle('done', i < k);
        t.style.setProperty('--p', i < k ? 1 : 0);
      });
      pans.forEach((p, i) => {
        p.hidden = i !== k;
        p.classList.toggle('on', i === k);
      });
      figs.forEach((f, i) => f.classList.toggle('on', i === k));
      if (focus) tabs[k].focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => {
        set(i);
        hold = true;
      });
      t.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (d) {
          e.preventDefault();
          set((cur + d + 3) % 3, true);
          hold = true;
        }
      });
    });
    cp.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hold = true; });
    cp.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hold = false; });
    const loop = (now) => {
      const dt = Math.min(64, now - t0);
      t0 = now;
      if (!hold && !RM) el += dt;
      const f = clamp(el / DUR);
      tabs[cur].style.setProperty('--p', f.toFixed(4));
      if (f >= 1) set((cur + 1) % 3);
      if (vis) requestAnimationFrame(loop);
      else run = false;
    };
    new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          vis = e.isIntersecting;
          if (vis && !run) {
            run = true;
            t0 = performance.now();
            requestAnimationFrame(loop);
          }
        }),
      { threshold: 0.35 }
    ).observe(cp);
    set(0);
  });

  /* Podcast strip (Home & About) */
  $$('[data-p2]').forEach((el) => {
    const EP = [
      ['Heart attack warning signs people ignore', 'Warning signs', HERO_IMG, '62% 25%'],
      ['Why heart disease in women is missed', 'Women’s hearts', UN('1533128361669-69c065857a13', 1600), '50% 35%'],
      ['Stent or bypass: how the choice is made', 'Stent or bypass', PORTRAIT_IMG, '50% 22%'],
      ['Cholesterol, sugar and the Indian plate', 'The Indian plate', UN('1589778655375-3e622a9fc91c', 1600), '50% 50%'],
      ['The first year after a stent', 'After a stent', UN('1776436989630-b01e7ae11b03', 1600), '50% 50%']
    ];
    const z = (n) => String(n).padStart(2, '0');
    const ims = $('.v-p2-ims', el);
    const sm = $('.v-p2-meta small', el);
    const tt = $('.v-p2-meta b', el);
    const line = $('.v-p2-line', el);
    const svg = $('svg', line);
    const pb = $('.b', svg);
    const pf = $('.f', svg);
    const clip = $('rect', svg);
    const bt = $('.v-p2-bt', el);
    ims.innerHTML = EP.map(
      (e, i) => `<img src="${e[2]}" alt="" style="object-position:${e[3]}" class="${i ? '' : 'on'}">`
    ).join('');
    bt.innerHTML = EP.map(
      (e, i) =>
        `<button role="tab" type="button" aria-selected="${!i}" tabindex="${i ? -1 : 0}" style="--x:${(((i + 0.5) / EP.length) * 100).toFixed(2)}%"><span class="n">${z(i + 1)}</span><span class="t">${e[1]}</span></button>`
    ).join('');
    const B = $$('button', bt);
    const I = $$('img', ims);
    const N = EP.length;
    const DUR = 6500;
    let cur = 0,
      el2 = 0,
      amp = EP.map((_, i) => (i ? 0 : 1)),
      W = 0,
      H = 0,
      vis = false,
      run = false,
      last = 0,
      hold = false;
    const set = (k, user) => {
      if (k === cur && !user) return;
      cur = k;
      el2 = 0;
      B.forEach((b, i) => {
        b.setAttribute('aria-selected', i === k);
        b.tabIndex = i === k ? 0 : -1;
      });
      I.forEach((m, i) => m.classList.toggle('on', i === k));
      sm.textContent = 'Episode ' + z(k + 1);
      tt.textContent = EP[k][0];
      $('.v-p2-stage', el).setAttribute('aria-label', `Watch episode ${k + 1}: ${EP[k][0]}`);
      if (user) hold = true;
    };
    const size = () => {
      const r = line.getBoundingClientRect();
      W = r.width;
      H = r.height;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      clip.setAttribute('height', H);
    };
    const gs = (p, c, w) => Math.exp(-((p - c) / w) * ((p - c) / w));
    const beat = (u) =>
      0.12 * gs(u, -0.55, 0.16) - 0.14 * gs(u, -0.12, 0.05) + 1 * gs(u, 0, 0.055) - 0.34 * gs(u, 0.13, 0.06) + 0.22 * gs(u, 0.6, 0.18);
    const draw = () => {
      const y0 = H * 0.42;
      const bw = Math.min(70, (W / N) * 0.32);
      let d = '';
      for (let x = 0; x <= W; x += 2) {
        let v = 0;
        for (let i = 0; i < N; i++) {
          const cx = ((i + 0.5) / N) * W;
          const u = (x - cx) / bw;
          if (u > -1.2 && u < 1.2) v += beat(u) * amp[i] * (H * 0.36);
        }
        d += (x ? 'L' : 'M') + x + ' ' + (y0 - v).toFixed(1);
      }
      pb.setAttribute('d', d);
      pf.setAttribute('d', d);
    };
    const loop = (now) => {
      const dt = Math.min(50, now - last);
      last = now;
      if (!hold && !RM) el2 += dt;
      for (let i = 0; i < N; i++) amp[i] += ((i === cur ? 1 : 0.34) - amp[i]) * 0.12;
      const f = Math.min(1, el2 / DUR);
      const x0 = ((cur + 0.5) / N) * W;
      const x1 = cur < N - 1 ? ((cur + 1.5) / N) * W : W;
      clip.setAttribute('width', (x0 + (x1 - x0) * f).toFixed(1));
      draw();
      if (f >= 1) set((cur + 1) % N);
      if (vis) requestAnimationFrame(loop);
      else run = false;
    };
    B.forEach((b, i) => {
      b.addEventListener('click', () => set(i, true));
      b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') set(i, true); });
      b.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (d) {
          e.preventDefault();
          set((cur + d + N) % N, true);
          B[cur].focus();
        }
      });
    });
    let scrub = false;
    line.addEventListener('pointerdown', (e) => {
      scrub = true;
      line.setPointerCapture(e.pointerId);
    });
    line.addEventListener('pointerup', () => { scrub = false; });
    line.addEventListener('pointercancel', () => { scrub = false; });
    line.addEventListener('pointermove', (e) => {
      if (!scrub) return;
      const r = line.getBoundingClientRect();
      set(Math.max(0, Math.min(N - 1, Math.floor(((e.clientX - r.left) / r.width) * N))), true);
    });
    el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hold = false; });
    let sx = null;
    const st = $('.v-p2-stage', el);
    st.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
    st.addEventListener('touchend', (e) => {
      if (sx === null) return;
      const dx = e.changedTouches[0].clientX - sx;
      sx = null;
      if (Math.abs(dx) > 50) {
        e.preventDefault();
        set((cur + (dx < 0 ? 1 : -1) + N) % N, true);
      }
    });
    new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          vis = e.isIntersecting;
          if (vis) {
            size();
            if (!run) {
              run = true;
              last = performance.now();
              requestAnimationFrame(loop);
            }
          }
        }),
      { threshold: 0.2 }
    ).observe(el);
    addEventListener('resize', size);
    set(0, false);
    sm.textContent = 'Episode 01';
    tt.textContent = EP[0][0];
    size();
    draw();
  });

  /* Patient video modal player (Home: opens when a .v-rl-v card has a CMS video URL) */
  if (document.querySelector('.v-rl-v') && !IS_EDITOR) {
    const dlg = document.createElement('dialog');
    dlg.className = 'pd-dlg v-vdlg';
    dlg.setAttribute('aria-label', 'Patient story video');
    dlg.innerHTML =
      '<div class="pd-dv"><div class="pd-dfr"></div></div>' +
      '<div class="pd-db"><div><small data-vm></small><h3 data-vt></h3></div></div>' +
      '<button class="pd-dx" type="button" aria-label="Close"><svg viewBox="0 0 16 16"><path d="M3 3l10 10M13 3L3 13"/></svg></button>';
    document.body.appendChild(dlg);
    const dFr = $('.pd-dfr', dlg);
    const dM = $('[data-vm]', dlg);
    const dT = $('[data-vt]', dlg);
    const closeV = () => {
      dlg.classList.remove('op');
      dFr.innerHTML = '';
      dlg.close();
    };
    dlg.addEventListener('close', () => {
      document.documentElement.style.overflow = '';
      dFr.innerHTML = '';
    });
    dlg.addEventListener('click', (e) => { if (e.target === dlg) closeV(); });
    $('.pd-dx', dlg).addEventListener('click', closeV);

    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.v-rl-v');
      if (!btn) return;
      const yt = extractYtId(btn.dataset.yt);
      const vid = btn.dataset.videoUrl || '';
      if (!yt && !vid) return;
      const quote = btn.querySelector('.v-rl-q q')?.textContent || '';
      const name = btn.querySelector('.v-rl-q b')?.textContent || 'Patient Story';
      const meta = btn.querySelector('.v-rl-q small')?.textContent || '';
      dT.textContent = quote ? `${name} — ${quote}` : name;
      dM.textContent = meta;
      if (yt) {
        dFr.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0" title="${name}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
      } else {
        dFr.innerHTML = `<video src="${vid}" controls autoplay playsinline style="width:100%;height:100%;background:#000"></video>`;
      }
      if (typeof dlg.showModal === 'function') {
        dlg.showModal();
        document.documentElement.style.overflow = 'hidden';
        requestAnimationFrame(() => dlg.classList.add('op'));
      }
    });
  }

  /* Instagram strip (Home) */
  $$('[data-ig]').forEach((st) => {
    const row = $('.v-ig-row', st);
    /* the reels, newest first: id and a short label for screen readers */
    const ITEMS = [
      ['DhRaF05gs4b', 'Why gym attendance jumps every Monday'],
      ['DhN-o6jsZQm', 'January 2? The race has already started'],
      ['DhK2LDzSBfp', 'Can you reverse plaque in your arteries?'],
      ['DhE4dgWNseY', 'Holiday weight gain is smaller than you think'],
      ['Dg9WMpQyKVy', 'The 2002 headline that changed how women saw HRT'],
      ['Dg7spKAPwNH', 'The resolution failure statistic with no study behind it'],
      ['Dg0wk9wvdMD', 'The exercise that lowers blood pressure like a medicine'],
      ['DgyhfrEg5LB', 'Natural does not mean harmless'],
      ['Dgnvq_6PqLC', 'A 40% blockage today can rupture tomorrow'],
      ['DgmtazySUXM', 'A milestone birthday'],
      ['Dgixw3NSBSY', 'Walking shoes and dumbbells for a longer life']
    ];
    const card = ([id, cap]) =>
      `<a class="v-ig-c reel ig" href="https://www.instagram.com/reel/${id}/" target="_blank" rel="noopener" tabindex="-1" draggable="false" aria-label="Watch on Instagram: ${cap}"><iframe src="https://www.instagram.com/reel/${id}/embed/" title="${cap}" loading="lazy" scrolling="no" tabindex="-1" aria-hidden="true"></iframe><span class="rb" aria-hidden="true"></span></a>`;
    const set = ITEMS.map(card).join('');
    row.innerHTML = `<div class="v-ig-tr">${set}</div><div class="v-ig-tr" aria-hidden="true">${set}</div>`;
    let x = 0,
      w = 0,
      dir = -1,
      spd = 1,
      spdT = 1,
      boost = 0,
      vis = false,
      run = false,
      last = 0,
      lastY = scrollY,
      drag = null,
      vel = 0,
      moved = 0;
    const meas = () => {
      w = row.firstElementChild.getBoundingClientRect().width;
      const c = $('.v-ig-c', row);
      if (c) row.style.setProperty('--s', c.offsetHeight / 500);
    };
    addEventListener(
      'scroll',
      () => {
        const y = scrollY;
        const d = y - lastY;
        lastY = y;
        if (Math.abs(d) > 0.5) {
          dir = d > 0 ? -1 : 1;
          boost = Math.min(14, boost + Math.abs(d) * 0.08);
        }
      },
      { passive: true }
    );
    st.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') spdT = 0.12; });
    st.addEventListener('pointerleave', () => { spdT = 1; });
    st.addEventListener('pointerdown', (e) => {
      drag = { x: e.clientX, o: x, lx: e.clientX, t: performance.now() };
      moved = 0;
      vel = 0;
      st.setPointerCapture(e.pointerId);
      st.classList.add('drag');
    });
    st.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      moved = Math.max(moved, Math.abs(dx));
      x = drag.o + dx;
      const now = performance.now();
      vel = ((e.clientX - drag.lx) / Math.max(1, now - drag.t)) * 16;
      drag.lx = e.clientX;
      drag.t = now;
    });
    const end = () => {
      if (!drag) return;
      drag = null;
      st.classList.remove('drag');
    };
    st.addEventListener('pointerup', end);
    st.addEventListener('pointercancel', end);
    row.addEventListener(
      'click',
      (e) => {
        if (moved > 6) {
          e.preventDefault();
          e.stopPropagation();
        }
      },
      true
    );
    const loop = (now) => {
      const dt = Math.min(50, now - last);
      last = now;
      spd += (spdT - spd) * 0.08;
      boost *= Math.pow(0.9, dt / 16);
      if (!drag) {
        vel *= Math.pow(0.92, dt / 16);
        x += dir * (0.028 * dt) * spd * (1 + boost) + vel;
      }
      if (w) {
        while (x < -w) x += w;
        while (x > 0) x -= w;
      }
      row.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
      if (vis) requestAnimationFrame(loop);
      else run = false;
    };
    new IntersectionObserver((es) =>
      es.forEach((e) => {
        vis = e.isIntersecting;
        if (vis) {
          meas();
          if (!run && !RM) {
            run = true;
            last = performance.now();
            requestAnimationFrame(loop);
          }
        }
      })
    ).observe(st);
    addEventListener('resize', meas);
    if (document.fonts) document.fonts.ready.then(meas);
  });

  /* Closing band heartbeat */
  $$('.v-fin-ecg').forEach((s) => {
    let d = 'M0 30';
    for (let i = 0; i < 9; i++) {
      d += 'h60q6 -6 12 0h10l4 5l6 -22l6 28l4 -11h14q8 -9 16 0h58';
    }
    $$('path', s).forEach((p) => p.setAttribute('d', d));
  });

  /* Footer: name and heartbeat */
  const gs = (p, c, w) => Math.exp(-((p - c) / w) * ((p - c) / w));
  const ecg = (p) =>
    0.11 * gs(p, 0.14, 0.03) - 0.12 * gs(p, 0.285, 0.007) + 1 * gs(p, 0.31, 0.008) - 0.3 * gs(p, 0.336, 0.009) + 0.24 * gs(p, 0.56, 0.05);
  $$('[data-fname]').forEach((box) => {
    $$('.v-nm span', box).forEach((sp) => {
      sp.innerHTML = [...sp.textContent].map((c) => `<i>${c}</i>`).join('');
    });
    const hb = $('.v-fh', box);
    const svg = $('.v-fl', box);
    const pb = $('.b', svg);
    const pp = $('.p', svg);
    const gr = $('linearGradient', svg);
    let W = 0,
      H = 0,
      Y = 0,
      HX = 0,
      mx = -999,
      ma = 0,
      mt = 0,
      run = false,
      vis = false,
      t0 = performance.now(),
      L = [],
      tap = 0,
      hs = 1;
    hb.addEventListener('click', () => { tap = 1; });
    const measure = () => {
      const r = box.getBoundingClientRect();
      W = r.width;
      H = r.height;
      const a = $('.r1', box).getBoundingClientRect();
      const b2 = $('.r2', box).getBoundingClientRect();
      Y = (a.bottom + b2.top) / 2 - r.top;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      hb.style.top = Y + 'px';
      const h = hb.getBoundingClientRect();
      HX = h.left - r.left + h.width / 2;
      L = $$('.v-nm i', box).map((e) => {
        e.style.transform = '';
        const q = e.getBoundingClientRect();
        return { e, d: e.closest('.r1') ? 1 : -1, x: q.left - r.left + q.width / 2, y: 0, k: 0 };
      });
    };
    const spike = (x, c, bw, a) => {
      const f = (x - (c - bw * 0.31)) / bw;
      return f > 0 && f < 1 ? ecg(f) * a : 0;
    };
    function frame(now) {
      if (!vis) {
        run = false;
        return;
      }
      const per = 3400;
      const tp = ((now - t0) % per) / per;
      const px = -W * 0.15 + W * 1.3 * tp;
      const bw = Math.min(240, W * 0.17);
      const amp = H * 0.26;
      ma += (mt - ma) * 0.08;
      let d = `M0 ${Y.toFixed(1)}`;
      for (let x = 0; x <= W; x += 3) {
        const v = spike(x, px, bw, amp) + spike(x, mx, bw, amp * 0.8 * ma);
        d += `L${x} ${(Y - v).toFixed(1)}`;
      }
      pp.setAttribute('d', d);
      pb.setAttribute('d', d);
      gr.setAttribute('x1', (px - W * 0.45).toFixed(0));
      gr.setAttribute('x2', (px + bw * 0.55).toFixed(0));
      L.forEach((c) => {
        const k1 = Math.exp(-Math.pow((c.x - px + bw * 0.05) / (bw * 0.42), 2));
        const k2 = Math.exp(-Math.pow((c.x - mx) / (bw * 0.42), 2)) * ma;
        const t = Math.max(k1 * 0.8, k2);
        c.y += (-c.d * t * H * 0.055 - c.y) * 0.16;
        c.k += (t - c.k) * 0.12;
        c.e.style.transform = `translate3d(0,${c.y.toFixed(2)}px,0)`;
        const m = Math.round(255 - (255 - 130) * c.k * 0.9);
        const g = Math.round(255 - (255 - 207) * c.k * 0.9);
        c.e.style.color = c.k > 0.02 ? `rgb(${m},${g},253)` : '';
      });
      const g = (u, s) => Math.exp(-(u * u) / (s * s));
      const dx = px - HX;
      let k = 0.3 * g(dx, bw * 0.12) + 0.16 * g(dx - bw * 0.3, bw * 0.12);
      k = Math.max(k, ma * 0.3 * g(mx - HX, bw * 0.25));
      tap *= 0.95;
      k = Math.max(k, 0.3 * tap * Math.abs(Math.sin((1 - tap) * 13)));
      hs += (1 + k - hs) * 0.35;
      hb.style.transform = `translate(-50%,-100%) scale(${hs.toFixed(3)})`;
      hb.classList.toggle('on', k > 0.1);
      requestAnimationFrame(frame);
    }
    const go = () => {
      if (!run && vis && !RM) {
        run = true;
        requestAnimationFrame(frame);
      }
    };
    new IntersectionObserver((es) =>
      es.forEach((e) => {
        vis = e.isIntersecting;
        if (vis) {
          measure();
          go();
        }
      })
    ).observe(box);
    box.addEventListener('pointermove', (e) => {
      const r = box.getBoundingClientRect();
      mx = e.clientX - r.left;
      mt = 1;
    });
    box.addEventListener('pointerleave', () => { mt = 0; });
    addEventListener('resize', measure);
    if (RM) {
      measure();
      pp.setAttribute('d', `M0 ${Y} L${W} ${Y}`);
    }
  });

  $$('[data-scroll]').forEach((b) =>
    b.addEventListener('click', () => {
      const t = document.querySelector(b.dataset.scroll);
      if (t) t.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' });
    })
  );
})();

/* ---------- Section stack/reveal layout helper ---------- */
export function stackify(box, layers) {
  if (RM || !box || layers.length < 2) return;
  box.classList.add('stk-on');
  const names = [];
  layers.forEach((l, i) => {
    l.classList.add('stk');
    l.style.zIndex = i + 1;
    if (!l.querySelector(':scope > .stk-dim')) {
      const d = document.createElement('span');
      d.className = 'stk-dim';
      d.setAttribute('aria-hidden', 'true');
      l.append(d);
    }
    if (i > 0) {
      const n = '--stk' + (box.id || 'x') + i;
      names.push(n);
      l.style.setProperty('view-timeline-name', n);
      layers[i - 1].style.setProperty('--nt', n);
      layers[i - 1].classList.add('stk-cov');
    }
  });
  box.style.setProperty('timeline-scope', names.join(','));
  let VH = innerHeight,
    W0 = innerWidth;
  const fit = () => {
    if (box.hidden || !box.offsetParent) return;
    if (innerWidth !== W0) {
      W0 = innerWidth;
      VH = innerHeight;
    } else {
      VH = Math.max(VH, innerHeight);
    }
    layers.forEach((l) => {
      const h = l.offsetHeight;
      l.style.top = Math.min(0, VH - h) + 'px';
      l.classList.toggle('stk-tall', h > VH + 24);
    });
  };
  if (window.ResizeObserver) {
    let t = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(t);
      t = requestAnimationFrame(fit);
    });
    layers.forEach((l) => ro.observe(l));
  }
  addEventListener('resize', fit);
  addEventListener('load', fit);
  if (document.fonts) document.fonts.ready.then(fit);
  fit();
}

window.__stackify = stackify;

{
  const main = document.getElementById('top');
  if (main && !RM) {
    main.classList.add('rv-on');
    [...main.children]
      .filter((el) => el.matches('section,.mt'))
      .forEach((s) => {
        s.classList.add('rv');
        if (!s.querySelector(':scope > .rv-dim')) {
          const d = document.createElement('span');
          d.className = 'rv-dim';
          d.setAttribute('aria-hidden', 'true');
          s.append(d);
        }
      });
  }
}
