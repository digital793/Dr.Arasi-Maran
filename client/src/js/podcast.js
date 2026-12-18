/* Podcast page: Infinite Health hero player, topic filter, episode dialog, question form */
import { stackify } from './site-main.js';

const pg = document.getElementById('pg-pod');
if (pg) {
  const $ = (s, r = pg) => r.querySelector(s);
  const $$ = (s, r = pg) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const U = (id, w = 1100) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75`;
  const HERO = '/assets/images/hero-doctor.webp';
  const PORT = '/assets/images/doctor-portrait.webp';

  const TOP = { heart: 'Heart health', food: 'Food', women: 'Women', after: 'After treatment' };
  const EP = [
    { t: 'Heart attack warning signs people ignore', k: 'heart', m: 38, im: HERO, pos: '62% 25%', yt: '' },
    { t: 'Why heart disease in women is missed', k: 'women', m: 44, im: U('1533128361669-69c065857a13'), pos: '50% 35%', yt: '' },
    { t: 'Stent or bypass: how the choice is made', k: 'heart', m: 41, im: PORT, pos: '50% 22%', yt: '' },
    { t: 'Cholesterol, sugar and the Indian plate', k: 'food', m: 47, im: U('1589778655375-3e622a9fc91c'), yt: '' },
    { t: 'The first year after a stent', k: 'after', m: 36, im: U('1776436989630-b01e7ae11b03'), yt: '' },
    { t: 'Blood pressure: the numbers that matter', k: 'heart', m: 33, im: U('1615486511484-92e172cc4fe0'), yt: '' },
    { t: 'Fasting, fats and the heart', k: 'food', m: 39, im: U('1709450516752-ef31c0f0ed62'), yt: '' },
    { t: 'Back to work after a heart attack', k: 'after', m: 35, im: U('1758728119257-d88284600a48'), pos: '50% 30%', yt: '' }
  ];
  const z = (n) => String(n).padStart(2, '0');
  const meta = (i) => `Episode ${z(i + 1)} · ${EP[i].m} min`;

  const L = EP.length - 1,
    pl = $('[data-pl]'),
    pin = $('.pd-pl-in'),
    plImg = $('img', pl);
  $('[data-pl-meta]').textContent = meta(L);
  $('[data-pl-title]').textContent = EP[L].t;
  pin.dataset.ep = L;
  pin.setAttribute('aria-label', `Play the latest episode: ${EP[L].t}`);

  const grid = $('[data-grid]');
  grid.innerHTML = EP.map((_, i) => i)
    .reverse()
    .map((i) => {
      const e = EP[i];
      return `<li data-k="${e.k}"><a class="pd-c" href="${
        e.yt ? 'https://www.youtube.com/watch?v=' + e.yt : 'https://www.youtube.com/'
      }" target="_blank" rel="noopener" data-ep="${i}" aria-label="Play episode ${i + 1}: ${e.t}"><span class="pd-ct"><img src="${
        e.im
      }" alt="" loading="lazy" style="object-position:${e.pos || '50% 50%'}"><span class="n">${z(i + 1)}</span><span class="d">${
        e.m
      } min</span><span class="pd-play" aria-hidden="true"><i></i></span></span><h3>${e.t}</h3><p>${TOP[e.k]}</p></a></li>`;
    })
    .join('');
  const items = $$('li', grid);

  if (!RM && 'IntersectionObserver' in window) {
    const cols = () => getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (!e.isIntersecting) return;
          const li = e.target,
            vis = items.filter((x) => !x.hidden),
            c = cols();
          li.style.setProperty('--d', (vis.indexOf(li) % c) * 90 + 'ms');
          li.classList.add('go');
          requestAnimationFrame(() => li.classList.remove('pre'));
          io.unobserve(li);
        }),
      { rootMargin: '0px 0px -10% 0px', threshold: 0.1 }
    );
    items.forEach((li) => {
      const r = li.getBoundingClientRect();
      if (r.top > innerHeight * 0.9) {
        li.classList.add('pre');
        io.observe(li);
      }
    });
  }

  const flt = $('.pd-flt'),
    fb = $$('button', flt),
    pill = document.createElement('span');
  pill.className = 'pd-pill';
  pill.setAttribute('aria-hidden', 'true');
  flt.prepend(pill);
  const movePill = () => {
    const b = fb.find((x) => x.getAttribute('aria-pressed') === 'true');
    if (!b || !b.offsetWidth) return;
    pill.style.width = b.offsetWidth + 'px';
    pill.style.transform = `translateX(${b.offsetLeft}px)`;
  };
  const filter = (k) => {
    const before = new Map(items.map((li) => [li, li.hidden ? null : li.getBoundingClientRect()]));
    items.forEach((li) => {
      li.hidden = !!k && li.dataset.k !== k;
      li.classList.remove('pre', 'go');
    });
    if (RM) return;
    items.forEach((li) => {
      if (li.hidden) return;
      const a = before.get(li),
        b = li.getBoundingClientRect();
      if (a) {
        const dx = a.left - b.left,
          dy = a.top - b.top;
        if (!dx && !dy) return;
        li.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], {
          duration: 620,
          easing: 'cubic-bezier(.16,1,.3,1)'
        });
      } else {
        li.animate([{ opacity: 0, transform: 'scale(.96) translateY(14px)' }, { opacity: 1, transform: 'none' }], {
          duration: 520,
          delay: 120,
          easing: 'cubic-bezier(.16,1,.3,1)',
          fill: 'backwards'
        });
      }
    });
  };
  fb.forEach((b) =>
    b.addEventListener('click', () => {
      fb.forEach((x) => x.setAttribute('aria-pressed', x === b));
      movePill();
      b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: RM ? 'auto' : 'smooth' });
      filter(b.dataset.t);
    })
  );
  addEventListener('resize', movePill);
  if (document.fonts) document.fonts.ready.then(movePill);
  movePill();

  const dlg = $('.pd-dlg'),
    dv = $('.pd-dv', dlg),
    dImg = $('img', dv),
    dFr = $('.pd-dfr', dlg),
    dYt = $('.pd-dyt', dlg),
    dM = $('[data-dm]', dlg),
    dT = $('#pd-dt', dlg);
  let cur = 0,
    src = null;
  const fill = (i) => {
    cur = (i + EP.length) % EP.length;
    const e = EP[cur];
    dImg.src = e.im;
    dImg.style.objectPosition = e.pos || '50% 50%';
    dM.textContent = meta(cur) + ' · ' + TOP[e.k];
    dT.textContent = e.t;
    dFr.innerHTML = e.yt
      ? `<iframe src="https://www.youtube-nocookie.com/embed/${e.yt}?autoplay=1&rel=0" title="${e.t}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`
      : '';
    dYt.hidden = !!e.yt;
    dYt.href = 'https://www.youtube.com/';
  };
  const openEp = (i, from) => {
    if (typeof dlg.showModal !== 'function') return false;
    fill(i);
    src = from;
    dlg.showModal();
    document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(() => dlg.classList.add('op'));
    if (!RM && from) {
      const a = from.getBoundingClientRect(),
        b = dv.getBoundingClientRect();
      dv.animate(
        [
          { transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width},${a.height / b.height})`, borderRadius: '20px' },
          { transform: 'none', borderRadius: '0px' }
        ],
        { duration: 620, easing: 'cubic-bezier(.16,1,.3,1)' }
      );
      $('.pd-db', dlg).animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], {
        duration: 420,
        delay: 260,
        easing: 'ease-out',
        fill: 'backwards'
      });
      dlg.animate([{ backgroundColor: 'rgba(14,39,66,0)' }, { backgroundColor: '#0E2742' }], { duration: 400, easing: 'ease-out' });
    }
    return true;
  };
  const close = () => {
    dlg.classList.remove('op');
    dFr.innerHTML = '';
    dlg.close();
  };
  dlg.addEventListener('close', () => {
    document.documentElement.style.overflow = '';
    dFr.innerHTML = '';
    if (src && src.focus) src.focus({ preventScroll: true });
  });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
  $('.pd-dx', dlg).addEventListener('click', close);
  $$('[data-d]', dlg).forEach((b) =>
    b.addEventListener('click', () => {
      const d = +b.dataset.d;
      if (RM) {
        fill(cur + d);
        return;
      }
      dlg.classList.add('sw');
      setTimeout(() => {
        fill(cur + d);
        dlg.classList.remove('sw');
      }, 260);
    })
  );
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      if (e.target.closest('iframe')) return;
      e.preventDefault();
      $(`[data-d="${e.key === 'ArrowRight' ? 1 : -1}"]`, dlg).click();
    }
  });
  pg.addEventListener('click', (e) => {
    const a = e.target.closest('[data-ep]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (openEp(+a.dataset.ep, a.querySelector('.pd-ct,.pd-pl-im') || a)) e.preventDefault();
  });

  const PQ_ENDPOINT = '';
  const f = $('[data-ask]'),
    q = $('#pd-q', f),
    n = $('#pd-n', f),
    err = $('#pd-qe', f),
    cnt = $('#pd-qc', f),
    sb = $('.pd-sb', f),
    ok = $('.pd-ok', f);
  const cntUp = () => { cnt.textContent = `${q.value.length} / 400`; };
  q.addEventListener('input', () => {
    cntUp();
    if (q.getAttribute('aria-invalid') === 'true' && q.value.trim().length >= 10) {
      q.removeAttribute('aria-invalid');
      err.textContent = '';
    }
  });
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = q.value.trim();
    if (v.length < 10) {
      err.textContent = v ? 'Please add a little more, so I can answer it well.' : 'Please type your question.';
      q.setAttribute('aria-invalid', 'true');
      q.focus();
      return;
    }
    sb.disabled = true;
    sb.textContent = 'Sending…';
    try {
      if (PQ_ENDPOINT) {
        await fetch(PQ_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question: v, name: n.value.trim() })
        });
      }
    } catch {
      /* no-op */
    }
    $('[data-ok-n]', f).textContent = n.value.trim() ? ', ' + n.value.trim() : '';
    f.classList.add('sent');
    ok.focus({ preventScroll: true });
    sb.disabled = false;
    sb.textContent = 'Send question';
  });
  $('.pd-again', f).addEventListener('click', () => {
    f.reset();
    cntUp();
    f.classList.remove('sent');
    q.focus();
  });

  const hero = $('.pd-hero');
  $$('.pd-plat li', hero).forEach((l, i) => l.style.setProperty('--i', i));
  requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add('in')));
  const gut = () => {
    const h = $('h1', hero);
    if (!h) return;
    const g = h.getBoundingClientRect().left;
    if (g > 0) pl.style.setProperty('--gx', g.toFixed(1) + 'px');
  };
  let q2 = 0;
  const paint = () => {
    q2 = 0;
    const r = pin.getBoundingClientRect(),
      vh = innerHeight;
    const e = RM ? 1 : clamp((vh * 0.92 - r.top) / (vh * 0.62));
    pl.style.setProperty('--e', e.toFixed(3));
    if (!RM) plImg.style.setProperty('--py', ((r.top + r.height / 2 - vh / 2) * -0.08).toFixed(1) + 'px');
  };
  const kick = () => {
    if (!q2) q2 = requestAnimationFrame(paint);
  };
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', () => {
    gut();
    kick();
  });
  gut();
  kick();

  stackify(pg, [...pg.children].filter((el) => el.matches('section')));
}
