/* Heart Health page: Q&A tabs, artery walk, live ECG/VF monitor, protect, women's hearts, checklist, FAQ */
import { createArtery } from './artery.js';
import { stackify } from './site-main.js';

const pg = document.getElementById('pg-heart');
if (pg) {
  const $ = (s, r = pg) => r.querySelector(s);
  const $$ = (s, r = pg) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const esc = (t) => t.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

  const segment = (box, onPick) => {
    const tabs = $$('[role=tab]', box),
      pill = document.createElement('span');
    pill.className = 'pd-pill';
    pill.setAttribute('aria-hidden', 'true');
    box.prepend(pill);
    const move = () => {
      const b = tabs.find((x) => x.getAttribute('aria-selected') === 'true');
      if (!b || !b.offsetWidth) return;
      pill.style.width = b.offsetWidth + 'px';
      pill.style.transform = `translateX(${b.offsetLeft}px)`;
    };
    const set = (k, focus) => {
      tabs.forEach((b, i) => {
        b.setAttribute('aria-selected', i === k);
        b.tabIndex = i === k ? 0 : -1;
      });
      move();
      if (focus) tabs[k].focus();
      onPick(k);
    };
    tabs.forEach((b, i) => {
      b.addEventListener('click', () => set(i));
      b.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (d) {
          e.preventDefault();
          set((i + d + tabs.length) % tabs.length, true);
        }
      });
    });
    addEventListener('resize', move);
    if (document.fonts) document.fonts.ready.then(move);
    move();
    return set;
  };

  const hero = $('.hh-hero');
  const QA = [
    ['Most heart attacks have causes you can influence: blood pressure, cholesterol, blood sugar, tobacco, activity, food and sleep. Small, steady changes add up, and a simple check-up shows where to start.', 'See how to protect your heart', '#hh-prot'],
    ['Chest pain or pressure that lasts more than a few minutes, or spreads to the arm, jaw or back, needs 108 now. Discomfort on effort that eases with rest needs a visit within days.', 'Know which signs need action', '#hh-signs'],
    ['A blockage does not always mean surgery. Treatment depends on where it is, how severe it is and how you feel, and ranges from medicines to angioplasty and a stent.', 'See what I treat and how', 'treatments.html'],
    ['An ECG, blood tests and an echocardiogram are the usual starting point, sometimes with a treadmill test. Most are quick and painless. Which ones you need depends on your symptoms and history.', 'Read the questions patients ask', '#hh-faq'],
    ['Heart disease affects women too, and it can look different. Tiredness, breathlessness, nausea, or discomfort in the jaw or back can come with little or no chest pain.', 'Explore women’s hearts', '#hh-w']
  ];
  const qTabs = $$('.hh-q [role=tab]', hero),
    qImgs = $$('.hh-ph img', hero),
    at = $('.hh-at', hero),
    aT = $('[data-a-t]', hero),
    aL = $('[data-a-l]', hero),
    ans = $('#hh-ans');
  let qk = 0;
  const fillQ = (k) => {
    aT.textContent = QA[k][0];
    $('span', aL).textContent = QA[k][1];
    aL.setAttribute('href', QA[k][2]);
    ans.setAttribute('aria-labelledby', 'hh-q' + k);
  };
  fillQ(0);
  const pickQ = (k, focus) => {
    if (k === qk && !focus) return;
    qk = k;
    qTabs.forEach((b, i) => {
      b.setAttribute('aria-selected', i === k);
      b.tabIndex = i === k ? 0 : -1;
    });
    qImgs.forEach((m, i) => m.classList.toggle('on', i === k));
    if (focus) qTabs[k].focus();
    if (matchMedia('(max-width:900px)').matches) {
      qTabs[k].scrollIntoView({ block: 'nearest', inline: 'center', behavior: RM ? 'auto' : 'smooth' });
    }
    if (RM) {
      fillQ(k);
      return;
    }
    at.classList.add('sw');
    setTimeout(() => {
      fillQ(k);
      at.classList.remove('sw');
    }, 230);
  };
  qTabs.forEach((b, i) => {
    b.addEventListener('click', () => pickQ(i));
    b.addEventListener('keydown', (e) => {
      const d = /Right|Down/.test(e.key) ? 1 : /Left|Up/.test(e.key) ? -1 : 0;
      if (d) {
        e.preventDefault();
        pickQ((i + d + qTabs.length) % qTabs.length, true);
      }
    });
  });
  requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add('in')));

  const marks = new Map();
  $$('#pg-heart > section[id]').forEach((s) => {
    const m = document.createElement('i');
    m.setAttribute('aria-hidden', 'true');
    m.style.cssText = 'display:block;height:0';
    s.before(m);
    marks.set(s.id, m);
  });
  pg.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#hh-"]');
    if (!a) return;
    const id = a.getAttribute('href').slice(1),
      m = marks.get(id);
    if (!m) return;
    e.preventDefault();
    scrollTo({ top: scrollY + m.getBoundingClientRect().top + 1, behavior: RM ? 'auto' : 'smooth' });
    setTimeout(() => {
      const h = $('h2', document.getElementById(id));
      if (h) {
        h.tabIndex = -1;
        h.focus({ preventScroll: true });
      }
    }, RM ? 0 : 800);
  });

  const sec = $('section[data-tpin]'),
    HOLD = 0.8;
  let P = null;
  if (sec) {
    const n = +sec.dataset.tpin,
      t = document.createElement('div'),
      s = document.createElement('div');
    t.className = 'tpin-t';
    s.className = 'tpin-s';
    t.style.setProperty('--n', n);
    [...sec.children].forEach((c) => s.append(c));
    t.append(s);
    sec.append(t);
    const art = createArtery($('[data-art]', sec));
    const SC = [
      { occ: 0.02, flow: 1 },
      { occ: 0.3, flow: 1 },
      { occ: 0.68, calc: 0.3, flow: 0.75 },
      { occ: 0.6, clot: 1, flow: 0.45 }
    ];
    const LB = ['Blood flows freely', 'Cholesterol settles in the wall', 'Less blood gets through', 'A clot blocks the artery'];
    const arts = $$('.tr-txt article', sec),
      cn = $('.tr-cn b', sec),
      bar = $('.tr-bar s', sec);
    P = {
      t,
      n,
      k: -1,
      paint(k, f, force) {
        bar.style.setProperty('--f', ((k + f) / n).toFixed(4));
        if (k === this.k && !force) return;
        this.k = k;
        cn.textContent = k + 1;
        arts.forEach((a, i) => a.classList.toggle('on', i === k));
        if (art) art.set(SC[k], LB[k]);
      }
    };
    P.paint(RM ? 3 : 0, RM ? 1 : 0, true);
  }
  const pinPaint = () => {
    if (!P || RM) return;
    const r = P.t.getBoundingClientRect(),
      span = r.height - innerHeight;
    if (span <= 20) return;
    const v = clamp(-r.top / span),
      f = clamp(v / HOLD) * P.n - 1e-6,
      k = Math.min(P.n - 1, Math.max(0, Math.floor(f)));
    P.paint(k, clamp(f - k));
  };

  /* Live ECG vs VF monitor */
  const ar = $('.hh-ar'),
    mon = $('.hh-mon', ar),
    cv = $('canvas', mon),
    cx = cv.getContext('2d'),
    hr = $('[data-hr]', ar),
    pp = $('[data-pp]', ar),
    mArts = $$('.hh-mp article', ar);
  let mode = 0,
    W = 0,
    H = 0,
    dpr = 1,
    buf = [],
    head = 0,
    mt = 0,
    mVis = false,
    mRaf = 0,
    mLast = 0,
    vfA = 0;
  const g = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
  const beat = (u) =>
    0.12 * g(u, 0.12, 0.035) -
    0.12 * g(u, 0.255, 0.01) +
    1 * g(u, 0.28, 0.012) -
    0.16 * g(u, 0.302, 0.01) +
    (u > 0.3 && u < 0.52 ? 0.2 * Math.sin(((u - 0.3) / 0.22) * Math.PI) : 0) +
    0.28 * g(u, 0.47, 0.055);
  const vf = (t) =>
    0.38 * Math.sin(t * 2 * Math.PI * 4.7 + Math.sin(t * 1.3) * 2) +
    0.22 * Math.sin(t * 2 * Math.PI * 6.3 + 1.7) +
    0.12 * Math.sin(t * 2 * Math.PI * 2.1 + Math.sin(t * 0.7) * 3);
  const size = () => {
    const r = mon.getBoundingClientRect();
    if (!r.width) return;
    dpr = Math.min(2, devicePixelRatio || 1);
    W = Math.round(r.width);
    H = Math.round(r.height);
    cv.width = W * dpr;
    cv.height = H * dpr;
    buf = new Array(W).fill(null);
    head = 0;
  };
  const SPEED = 150,
    BPM = 84;
  const sample = (t) => (mode === 0 ? beat(((t * BPM) / 60) % 1) : vf(t) * clamp(vfA) + (1 - clamp(vfA)) * beat(((t * BPM) / 60) % 1));
  const mDraw = (now) => {
    mRaf = 0;
    if (!mVis) return;
    const dt = Math.min(0.05, (now - mLast) / 1000 || 0);
    mLast = now;
    vfA += ((mode ? 1 : 0) - vfA) * Math.min(1, dt * 2.2);
    const adv = Math.max(1, Math.round(SPEED * dt));
    for (let i = 0; i < adv; i++) {
      mt += 1 / SPEED;
      buf[head] = sample(mt);
      head = (head + 1) % W;
      for (let k = 1; k <= 14; k++) buf[(head + k) % W] = null;
    }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, W, H);
    cx.strokeStyle = 'rgba(159,210,250,.07)';
    cx.lineWidth = 1;
    cx.beginPath();
    for (let x = 0; x < W; x += 24) {
      cx.moveTo(x + 0.5, 0);
      cx.lineTo(x + 0.5, H);
    }
    for (let y = 0; y < H; y += 24) {
      cx.moveTo(0, y + 0.5);
      cx.lineTo(W, y + 0.5);
    }
    cx.stroke();
    const y0 = H * 0.6,
      amp = H * 0.34,
      col = mode ? '#FF8A92' : '#9FD2FA';
    cx.strokeStyle = col;
    cx.lineWidth = 2.2;
    cx.lineJoin = 'round';
    cx.shadowColor = col;
    cx.shadowBlur = 8;
    cx.beginPath();
    let pen = false;
    for (let x = 0; x < W; x++) {
      const v = buf[x];
      if (v == null) {
        pen = false;
        continue;
      }
      const y = y0 - v * amp;
      pen ? cx.lineTo(x, y) : cx.moveTo(x, y);
      pen = true;
    }
    cx.stroke();
    cx.shadowBlur = 0;
    const hx = (head - 1 + W) % W,
      hv = buf[hx];
    if (hv != null) {
      cx.fillStyle = '#fff';
      cx.beginPath();
      cx.arc(hx, y0 - hv * amp, 3, 0, 7);
      cx.fill();
    }
    if (!RM) mRaf = requestAnimationFrame(mDraw);
  };
  const mKick = () => {
    if (!mRaf && mVis) {
      mLast = performance.now();
      mRaf = requestAnimationFrame(mDraw);
    }
  };
  if (RM) {
    const st = () => {
      size();
      for (let x = 0; x < W; x++) {
        mt += 1 / SPEED;
        buf[x] = sample(mt);
      }
      mVis = true;
      mDraw(performance.now());
      mVis = false;
    };
    setTimeout(st, 60);
  } else {
    new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          mVis = e.isIntersecting;
          if (mVis) {
            if (!W) size();
            mKick();
          }
        }),
      { rootMargin: '80px' }
    ).observe(mon);
    addEventListener('resize', () => {
      size();
      mKick();
    });
  }
  segment($('.hh-seg-d', ar), (k) => {
    mode = k;
    ar.classList.toggle('arr', !!k);
    mArts.forEach((a, i) => a.classList.toggle('on', i === k));
    hr.textContent = k ? '—' : BPM;
    pp.textContent = k ? 'No' : 'Yes';
    if (RM) {
      vfA = k;
      mt = 0;
      size();
      for (let x = 0; x < W; x++) {
        mt += 1 / SPEED;
        buf[x] = sample(mt);
      }
      mVis = true;
      mDraw(performance.now());
      mVis = false;
    }
  });

  const pans = $$('.hh-pan'),
    pim = $$('.hh-prim img');
  pans.forEach((p) => $$('.hh-hab li', p).forEach((l, i) => l.style.setProperty('--i', i)));
  segment($('.hh-pr .hh-seg'), (k) => {
    pans.forEach((p, i) => {
      p.hidden = i !== k;
      p.classList.toggle('on', i === k);
    });
    pim.forEach((m, i) => m.classList.toggle('on', i === k));
  });
  $$('.hh-more-d').forEach((d) => {
    const b = $('button', d);
    b.addEventListener('click', () => {
      const o = !d.classList.contains('op');
      d.classList.toggle('op', o);
      b.setAttribute('aria-expanded', o);
    });
  });

  const wl = $('[data-wl]'),
    wli = $$('li', wl),
    wImg = $('.hh-wim img');
  let wk = 0,
    wUser = false,
    wHold = false,
    wVis = false,
    wT = 0;
  const openW = (k) => {
    wk = k;
    wli.forEach((l, i) => {
      const on = i === k;
      l.classList.toggle('on', on);
      $('button', l).setAttribute('aria-expanded', on);
    });
    wl.classList.remove('run');
    void wl.offsetWidth;
    if (!wUser && !wHold && wVis && !RM) wl.classList.add('run');
  };
  const wStep = () => {
    clearTimeout(wT);
    if (wUser || RM) return;
    if (wVis && !wHold) openW((wk + 1) % wli.length);
    wT = setTimeout(wStep, 5000);
  };
  wli.forEach((l, i) =>
    $('button', l).addEventListener('click', () => {
      wUser = true;
      clearTimeout(wT);
      wl.classList.remove('run');
      if (wk === i && l.classList.contains('on')) {
        l.classList.remove('on');
        $('button', l).setAttribute('aria-expanded', false);
      } else openW(i);
    })
  );
  wl.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse') {
      wHold = true;
      wl.classList.remove('run');
    }
  });
  wl.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse' && !wUser) {
      wHold = false;
      openW(wk);
      clearTimeout(wT);
      wT = setTimeout(wStep, 5000);
    }
  });
  wl.addEventListener('focusin', () => {
    wHold = true;
    wl.classList.remove('run');
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          const v = e.isIntersecting;
          if (v === wVis) return;
          wVis = v;
          if (v && !wUser) {
            openW(wk);
            clearTimeout(wT);
            wT = setTimeout(wStep, 5000);
          } else {
            clearTimeout(wT);
            wl.classList.remove('run');
          }
        }),
      { threshold: 0.5 }
    ).observe(wl);
  }

  const scl = $('.hh-scale');
  if (!RM && 'IntersectionObserver' in window) {
    scl.classList.add('pre');
    new IntersectionObserver(
      (es, o) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            scl.classList.remove('pre');
            o.disconnect();
          }
        }),
      { threshold: 0.4 }
    ).observe(scl);
  }

  const end = $('.hh-end');
  $$('.hh-ea li', end).forEach((l, i) => l.style.setProperty('--i', i));
  if (!RM && 'IntersectionObserver' in window) {
    end.classList.add('pre');
    new IntersectionObserver(
      (es, o) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            end.classList.remove('pre');
            o.disconnect();
          }
        }),
      { threshold: 0.3 }
    ).observe($('.hh-ea', end));
  }

  const cks = $$('.hh-cl input'),
    ckN = $('[data-ck]'),
    tip = $('[data-tip]');
  const ckUp = () => {
    const n = cks.filter((c) => c.checked).length;
    ckN.textContent = n;
    $$('.hh-ticks i').forEach((t, i) => t.classList.toggle('on', i < n));
    const nx = cks.find((c) => !c.checked);
    tip.textContent =
      n === cks.length ? 'All five in place. Keep it up, and keep your yearly check-up.' : n ? 'Next: ' + nx.dataset.tip : '';
  };
  cks.forEach((c) => c.addEventListener('change', ckUp));
  ckUp();
  const rg = $('#hh-min'),
    out = $('[data-min]'),
    actn = $('[data-actn]');
  const rgUp = () => {
    const v = +rg.value;
    out.textContent = v + ' min';
    rg.style.setProperty('--v', v / 3 + '%');
    actn.textContent =
      v >= 150
        ? 'At or above the usual goal for adults.'
        : `${150 - v} minutes a week short of the usual goal. Ask me first if you have a heart condition.`;
  };
  rg.addEventListener('input', rgUp);
  rgUp();
  const AQ = $$('.hh-aq li')
      .map((l, i) => `${i + 1}. ${l.textContent}`)
      .join('\n'),
    AQT = 'Questions for Dr. Arasi Maran\n' + AQ;
  $('[data-wa]').href = 'https://wa.me/?text=' + encodeURIComponent(AQT);
  const cp = $('[data-copy]');
  cp.addEventListener('click', async () => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(AQT);
      ok = true;
    } catch {
      const ta = document.createElement('textarea');
      ta.value = AQT;
      document.body.append(ta);
      ta.select();
      try {
        ok = document.execCommand('copy');
      } catch {
        /* ignore */
      }
      ta.remove();
    }
    const sp = $('span', cp);
    sp.textContent = ok ? 'Copied' : 'Couldn’t copy';
    cp.classList.toggle('done', ok);
    setTimeout(() => {
      sp.textContent = 'Copy list';
      cp.classList.remove('done');
    }, 2200);
  });
  $('[data-print]').addEventListener('click', () => print());

  const FAQ = [
    ['ha', 'Is chest pain always a heart attack?', 'No. It can come from muscle strain, acidity or anxiety. But it is hard to tell at home, so get new, effort-related or lasting chest pain checked.'],
    ['ha', 'What is the difference between a heart attack and cardiac arrest?', 'A heart attack is a blocked artery: part of the heart muscle is starved of blood, and the heart usually keeps beating. Cardiac arrest is an electrical fault: the heart suddenly stops pumping and the person collapses. Both are emergencies.'],
    ['ha', 'Does a blocked artery always need surgery?', 'No. Depending on the blockage and your overall health, I may advise medicines, angioplasty with a stent, or bypass surgery.'],
    ['v', 'Which tests might I need?', 'Usually an ECG, blood tests and an echocardiogram, sometimes a treadmill test, CT scan or angiogram. I choose them based on your symptoms and history.'],
    ['w', 'Do women have different heart attack symptoms?', 'Chest discomfort is still the most common sign. Women more often also have breathlessness, nausea, tiredness, or jaw, neck or back pain.'],
    ['ha', 'Can young people have heart disease?', 'Yes, though it is less common. Tobacco, diabetes, high blood pressure, high cholesterol and family history raise the risk at any age.'],
    ['ha', 'What is angioplasty?', 'Through a thin tube in the wrist or groin, a balloon widens the narrowed artery, and a small mesh tube called a stent keeps it open.'],
    ['ha', 'Is it safe to exercise after a heart attack or stent?', 'Usually, gradually. How much and when depends on your recovery. Cardiac rehabilitation is the safest way back.'],
    ['ha', 'Can I stop my medicines once I feel well?', 'No. Many of them protect you quietly. Ask me before stopping any of them.'],
    ['w', 'Can I have a safe pregnancy with a heart condition?', 'Often yes, with planning. See your cardiologist and obstetrician before you conceive, and don’t stop medicines on your own.'],
    ['w', 'Does menopause affect heart risk?', 'Risk tends to rise after menopause as blood pressure and cholesterol change, so regular check-ups matter more.'],
    ['w', 'Can problems in pregnancy affect my heart later?', 'Yes. High blood pressure or diabetes in pregnancy, and preterm birth, are linked to higher heart risk later. Tell your doctor about them.'],
    ['v', 'What should I bring to my first visit?', 'Previous reports, ECG and echo, angiogram films or CD, your medicine list, and your ID and insurance details.'],
    ['v', 'Can I get a second opinion?', 'Yes. Bring your reports and scans and tell me. I welcome it.'],
    ['v', 'What should I ask at my visit?', 'What is causing my symptoms, which tests I need and why, my treatment options with their risks and benefits, and when to come back or call sooner.']
  ];
  const acc = $('[data-acc]'),
    more = $('[data-more]'),
    none = $('[data-none]'),
    srch = $('#hh-s'),
    SHOW = 6;
  let topic = '',
    all = false,
    qv = '';
  acc.innerHTML = FAQ.map(
    (f, i) =>
      `<div class="hh-it" data-t="${f[0]}"><h3><button type="button" aria-expanded="false" aria-controls="hh-a${i}" id="hh-b${i}"><span class="hh-qt">${f[1]}</span><span class="hh-pm" aria-hidden="true"></span></button></h3><div class="hh-ab" id="hh-a${i}" role="region" aria-labelledby="hh-b${i}"><div><p>${f[2]}</p></div></div></div>`
  ).join('');
  const its = $$('.hh-it', acc);
  const show = () => {
    let c = 0;
    const words = qv.toLowerCase().split(/\s+/).filter(Boolean);
    its.forEach((it, i) => {
      const txt = (FAQ[i][1] + ' ' + FAQ[i][2]).toLowerCase();
      const m = (!topic || it.dataset.t === topic) && words.every((w) => txt.includes(w));
      const qt = $('.hh-qt', it);
      qt.innerHTML = words.length
        ? esc(FAQ[i][1]).replace(new RegExp('(' + words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi'), '<mark>$1</mark>')
        : esc(FAQ[i][1]);
      it.hidden = !m || (!topic && !words.length && !all && c >= SHOW);
      if (m) c++;
    });
    none.hidden = c > 0;
    more.hidden = !!topic || !!words.length || all;
    more.textContent = `Show all ${FAQ.length} questions`;
  };
  its.forEach((it) => {
    const b = $('button', it);
    b.addEventListener('click', () => {
      const o = !it.classList.contains('op');
      it.classList.toggle('op', o);
      b.setAttribute('aria-expanded', o);
    });
  });
  const rise = (list) => {
    if (!RM) {
      list.forEach((it, i) =>
        it.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], {
          duration: 450,
          delay: i * 35,
          easing: 'cubic-bezier(.16,1,.3,1)',
          fill: 'backwards'
        })
      );
    }
  };
  more.addEventListener('click', () => {
    all = true;
    show();
    const nx = its[SHOW];
    if (nx) $('button', nx).focus({ preventScroll: true });
    rise(its.slice(SHOW));
  });
  let sT = 0;
  srch.addEventListener('input', () => {
    clearTimeout(sT);
    sT = setTimeout(() => {
      qv = srch.value.trim();
      show();
    }, 120);
  });
  const flt = $('.hh-flt'),
    fb = $$('button', flt),
    fp = document.createElement('span');
  fp.className = 'pd-pill';
  fp.setAttribute('aria-hidden', 'true');
  flt.prepend(fp);
  const fPill = () => {
    const b = fb.find((x) => x.getAttribute('aria-pressed') === 'true');
    if (!b || !b.offsetWidth) return;
    fp.style.width = b.offsetWidth + 'px';
    fp.style.transform = `translateX(${b.offsetLeft}px)`;
  };
  fb.forEach((b) =>
    b.addEventListener('click', () => {
      fb.forEach((x) => x.setAttribute('aria-pressed', x === b));
      topic = b.dataset.t;
      fPill();
      show();
      rise(its.filter((x) => !x.hidden));
    })
  );
  addEventListener('resize', fPill);
  if (document.fonts) document.fonts.ready.then(fPill);
  fPill();
  show();
  aL.addEventListener('click', () => {
    if (aL.getAttribute('href') === '#hh-faq') {
      const b = fb.find((x) => x.dataset.t === 'v');
      if (b) b.click();
    }
  });

  let q = 0;
  const frame = () => {
    q = 0;
    pinPaint();
    if (!RM && wImg) {
      const r = wImg.parentElement.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) {
        wImg.style.setProperty('--py', ((r.top + r.height / 2 - innerHeight / 2) * -0.06).toFixed(1) + 'px');
      }
    }
  };
  const kick = () => {
    if (!q) q = requestAnimationFrame(frame);
  };
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', kick);
  kick();

  stackify(pg, [...pg.children].filter((el) => el.matches('section')));
}
