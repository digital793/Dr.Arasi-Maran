/* Shared canvas artery simulator (used on Treatments and Heart Health) */

const VW = 900;
const VH = 560;
const X0 = 470;
const COL = {
  bg0: '#F5FAFE',
  bg1: '#E9F2FB',
  wall: '#D6ECFC',
  wallEdge: '#BFDDF6',
  edge: '#8FB6DC',
  lum: '#FDF0F0',
  plq: '#F2D58E',
  plqE: '#D9B35C',
  rbc: '#E5414B',
  navy: '#1C4274',
  navy2: '#2A5D9A',
  ink: '#0E2742'
};
const DEF = {
  occ: 0.5,
  len: 1,
  calc: 0,
  clot: 0,
  coll: 0,
  flow: 1,
  branch: 0,
  stent: 0,
  pump: 0,
  dye: 0,
  aorta: 0,
  crack: 0,
  erode: 0
};

export function createArtery(stage) {
  if (!stage) return null;
  const RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const cv = stage.querySelector('canvas');
  const cx = cv.getContext('2d');
  const lbl = stage.querySelector('.tr-lbl');
  const P = { ...DEF };
  const T = { ...DEF };
  let dev = '',
    devT = '',
    devA = 0,
    W = 0,
    H = 0,
    dpr = 1,
    s = 1,
    ox = 0,
    oy = 0,
    vis = false,
    raf = 0,
    t0 = performance.now(),
    seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const FL = [];
  for (let i = 0; i < 26; i++) {
    FL.push({
      x: X0 + (rnd() * 2 - 1) * 150,
      f: 0.25 + rnd() * 0.6,
      s: 4 + rnd() * 7,
      side: rnd() < 0.55 ? 0 : 1,
      a: rnd() * 6.28,
      k: 5 + Math.floor(rnd() * 3)
    });
  }

  const N = 72;
  const PT = [];
  for (let i = 0; i < N; i++) {
    PT.push({
      x: rnd() * 960 - 30,
      v: rnd() * 2 - 1,
      r: 2.4 + rnd() * 2.2,
      o: 0.55 + rnd() * 0.4,
      sp: 0.75 + rnd() * 0.5,
      br: rnd() < 0.45,
      u: 0,
      stuck: 0
    });
  }

  const debris = [];
  let lastRing = 0,
    rings = [],
    bolus = -200;

  const size = () => {
    const r = stage.getBoundingClientRect();
    if (!r.width) return;
    dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width;
    H = r.height;
    cv.width = W * dpr;
    cv.height = H * dpr;
    s = Math.max(W / VW, H / VH);
    ox = (W - VW * s) / 2;
    oy = (H - VH * s) / 2;
  };

  function set(st, label) {
    Object.keys(DEF).forEach((k) => {
      T[k] = st[k] !== undefined ? st[k] : DEF[k];
    });
    devT = st.dev || '';
    if (lbl) {
      lbl.style.opacity = 0;
      setTimeout(() => {
        lbl.textContent = label || '';
        lbl.style.opacity = 1;
      }, 220);
    }
    if (RM) {
      Object.assign(P, T);
      dev = devT;
      devA = dev ? 1 : 0;
    }
    kick();
  }

  const R = () => 118 * (1 + 0.2 * P.aorta);
  const C = () => 280 - 62 * P.branch;
  const g = (x) => Math.exp(-(((x - X0) / (95 * P.len)) ** 2));
  const occE = () => clamp(P.occ - P.erode);
  const pt = (x) => R() * 0.56 * occE() * g(x);
  const pb = (x) => R() * 0.5 * occE() * g(x + 25);
  const top = (x) => {
    const a = C() - R() + pt(x);
    const b = C() + R() - pb(x);
    return a > b ? (a + b) / 2 : a;
  };
  const bot = (x) => {
    const a = C() - R() + pt(x);
    const b = C() + R() - pb(x);
    return a > b ? (a + b) / 2 : b;
  };
  const half = (x) => (bot(x) - top(x)) / 2;
  const mid = (x) => (top(x) + bot(x)) / 2;
  const BA = 0.62;
  const bx0 = () => X0 - 30;
  const by0 = () => C();
  const bpt = (u) => ({ x: bx0() + Math.cos(BA) * u, y: by0() + Math.sin(BA) * u });
  const XS = [];
  for (let x = -30; x <= VW + 30; x += 6) XS.push(x);

  function cath(tip, Cc) {
    cx.strokeStyle = COL.navy;
    cx.lineWidth = 16;
    cx.beginPath();
    cx.moveTo(-60, Cc);
    cx.lineTo(tip, Cc);
    cx.stroke();
    cx.strokeStyle = COL.navy2;
    cx.lineWidth = 8;
    cx.stroke();
  }
  function wire(a, b, y) {
    cx.strokeStyle = COL.ink;
    cx.lineWidth = 2.2;
    cx.beginPath();
    cx.moveTo(a, y);
    cx.lineTo(b, y);
    cx.stroke();
  }
  function metal(x, y, rx, ry) {
    const gr = cx.createLinearGradient(x, y - ry, x, y + ry);
    gr.addColorStop(0, '#EEF3F8');
    gr.addColorStop(0.45, '#A9B8C8');
    gr.addColorStop(1, '#6E8299');
    cx.fillStyle = gr;
    cx.beginPath();
    cx.ellipse(x, y, rx, ry, 0, 0, 7);
    cx.fill();
    cx.strokeStyle = '#5B6F86';
    cx.lineWidth = 1;
    cx.stroke();
  }
  function drawPump(Cc) {
    const x0 = 150,
      x1 = 380,
      r = 14,
      t = (performance.now() - t0) / 1000;
    cx.strokeStyle = COL.navy;
    cx.lineWidth = 6;
    cx.beginPath();
    cx.moveTo(-60, Cc);
    cx.lineTo(x0, Cc);
    cx.stroke();
    const gr = cx.createLinearGradient(0, Cc - r, 0, Cc + r);
    gr.addColorStop(0, '#E8EEF5');
    gr.addColorStop(0.5, '#A9B8C8');
    gr.addColorStop(1, '#6E8299');
    cx.fillStyle = gr;
    cx.beginPath();
    cx.roundRect(x0, Cc - r, x1 - x0, 2 * r, r);
    cx.fill();
    cx.strokeStyle = '#5B6F86';
    cx.lineWidth = 1;
    cx.stroke();
    cx.fillStyle = COL.ink;
    [
      [x0 + 16, x0 + 48],
      [x1 - 46, x1 - 14]
    ].forEach(([a, b]) => {
      for (let x = a; x < b; x += 8) cx.fillRect(x, Cc - r + 4, 4, 2 * r - 8);
    });
    cx.strokeStyle = 'rgba(255,255,255,.7)';
    cx.lineWidth = 1.5;
    for (let i = 0; i < 5; i++) {
      const x = x0 + 60 + ((i * 28 + t * 120) % 150);
      cx.beginPath();
      cx.moveTo(x, Cc - r + 3);
      cx.lineTo(x - 8, Cc + r - 3);
      cx.stroke();
    }
    cx.strokeStyle = '#5B6F86';
    cx.lineWidth = 2;
    cx.beginPath();
    cx.moveTo(x1, Cc);
    cx.quadraticCurveTo(x1 + 30, Cc - 18, x1 + 48, Cc - 4);
    cx.stroke();
  }
  function drawDev(t, Rr, Cc) {
    if (dev === 'rota' || dev === 'orb') {
      const tip = X0 - 210;
      cath(tip, Cc);
      wire(tip, VW + 40, Cc);
      const bx = X0 - 110 + 70 * (0.5 - 0.5 * Math.cos(t * 0.9));
      let by = Cc;
      if (dev === 'orb') by = Cc + Math.sin(t * 9) * Math.max(0, half(bx) - 12) * 0.75;
      cx.strokeStyle = '#5B6F86';
      cx.lineWidth = 3;
      cx.beginPath();
      cx.moveTo(tip, Cc);
      cx.lineTo(bx, by);
      cx.stroke();
      const rx = dev === 'rota' ? 19 : 12;
      const ry = dev === 'rota' ? 15 : 9;
      metal(bx, by, rx, ry);
      cx.fillStyle = 'rgba(255,255,255,.95)';
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 6.283 + t * (dev === 'rota' ? 16 : 9);
        const cz = Math.cos(a);
        if (cz < 0) continue;
        cx.globalAlpha = devA * (0.4 + 0.6 * cz);
        cx.beginPath();
        cx.arc(bx + rx * 0.55 + Math.sin(a) * rx * 0.2, by + Math.sin(a * 1.7) * ry * 0.75, 1.2, 0, 7);
        cx.fill();
      }
      cx.globalAlpha = devA;
      if (Math.random() < 0.5) {
        debris.push({ x: bx + rx, y: by + (Math.random() * 2 - 1) * ry, vx: 1 + Math.random() * 1.6, vy: (Math.random() * 2 - 1) * 0.5, l: 1 });
      }
    } else if (dev === 'laser') {
      const tip = X0 - 150;
      cath(tip, Cc);
      wire(tip, VW + 40, Cc);
      const ph = (t % 0.42) / 0.42;
      const a = Math.max(0, 1 - ph * 2.6);
      if (a > 0) {
        const gr = cx.createLinearGradient(tip, 0, tip + 130, 0);
        gr.addColorStop(0, `rgba(140,205,255,${(0.75 * a).toFixed(3)})`);
        gr.addColorStop(1, 'rgba(140,205,255,0)');
        cx.fillStyle = gr;
        cx.beginPath();
        cx.moveTo(tip, Cc - 6);
        cx.lineTo(tip + 130, Cc - half(tip + 130) * 0.9);
        cx.lineTo(tip + 130, Cc + half(tip + 130) * 0.9);
        cx.lineTo(tip, Cc + 6);
        cx.closePath();
        cx.fill();
        cx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
        cx.beginPath();
        cx.arc(tip + 2, Cc, 6, 0, 7);
        cx.fill();
      }
    } else if (dev === 'ivl') {
      const tip = X0 - 230;
      cath(tip, Cc);
      wire(tip, VW + 40, Cc);
      const rx = 160;
      const ry = Math.max(8, half(X0) - 2);
      cx.fillStyle = 'rgba(42,93,154,.16)';
      cx.strokeStyle = COL.navy2;
      cx.lineWidth = 1.8;
      cx.beginPath();
      cx.ellipse(X0, Cc, rx, ry, 0, 0, 7);
      cx.fill();
      cx.stroke();
      [-60, 60].forEach((dx) => {
        cx.fillStyle = COL.navy;
        cx.fillRect(X0 + dx - 5, Cc - 3, 10, 6);
      });
      if (t - lastRing > 0.9) {
        lastRing = t;
        rings.push({ t });
      }
      rings = rings.filter((r) => t - r.t < 1.4);
      cx.save();
      cx.beginPath();
      cx.rect(-40, Cc - Rr - 30, VW + 80, 2 * (Rr + 30));
      cx.clip();
      rings.forEach((r) => {
        const k = (t - r.t) / 1.4;
        [-60, 60].forEach((dx) => {
          cx.strokeStyle = `rgba(42,93,154,${(0.55 * (1 - k)).toFixed(3)})`;
          cx.lineWidth = 1.6;
          cx.beginPath();
          cx.arc(X0 + dx, Cc, 10 + k * 170, 0, 7);
          cx.stroke();
        });
      });
      cx.restore();
    } else if (dev === 'iabp') {
      const tip = 150;
      cath(tip, Cc);
      const ph = (t % 1.1) / 1.1;
      const inf = ph < 0.12 ? ph / 0.12 : ph < 0.5 ? 1 : ph < 0.62 ? 1 - (ph - 0.5) / 0.12 : 0;
      const ry = 6 + inf * (Rr - 22);
      const gr = cx.createLinearGradient(0, Cc - ry, 0, Cc + ry);
      gr.addColorStop(0, 'rgba(201,232,253,.85)');
      gr.addColorStop(1, 'rgba(143,182,220,.7)');
      cx.fillStyle = gr;
      cx.strokeStyle = COL.navy2;
      cx.lineWidth = 1.8;
      cx.beginPath();
      cx.moveTo(tip, Cc);
      cx.bezierCurveTo(tip + 40, Cc - ry, VW - 180, Cc - ry, VW - 120, Cc);
      cx.bezierCurveTo(VW - 180, Cc + ry, tip + 40, Cc + ry, tip, Cc);
      cx.fill();
      cx.stroke();
      wire(tip, VW - 120, Cc);
    } else if (dev === 'imp') {
      drawPump(Cc);
    }
  }

  function draw(now) {
    const t = (now - t0) / 1000;
    const k = RM ? 1 : 0.075;
    for (const key in T) P[key] += (T[key] - P[key]) * k;
    if (devT !== dev) {
      devA -= RM ? 1 : 0.08;
      if (devA <= 0) {
        dev = devT;
        devA = 0;
      }
    } else if (dev && devA < 1) {
      devA = Math.min(1, devA + (RM ? 1 : 0.06));
    }
    if (dev === 'laser') T.erode = 0.3 * ((t % 6.5) / 6.5);
    else if (T.erode && devT !== 'laser') T.erode = 0;
    if (dev === 'ivl') T.crack = Math.min(1, (T.crack || 0) + 0.004);
    else T.crack = 0;

    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const gr = cx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, COL.bg0);
    gr.addColorStop(1, COL.bg1);
    cx.fillStyle = gr;
    cx.fillRect(0, 0, W, H);
    cx.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
    cx.lineJoin = 'round';
    cx.lineCap = 'round';
    const Rr = R();
    const Cc = C();
    const Tw = 30;
    const Rb = Rr * 0.74;

    if (P.coll > 0.01) {
      cx.save();
      cx.globalAlpha = P.coll;
      const arcs = [
        [X0 - 250, X0 + 240, 118],
        [X0 - 170, X0 + 160, 70]
      ];
      arcs.forEach(([a, b, h]) => {
        const y0 = Cc - Rr - Tw * 0.5;
        cx.beginPath();
        cx.moveTo(a, y0);
        cx.bezierCurveTo(a + 40, y0 - h * 1.5, b - 40, y0 - h * 1.5, b, y0);
        cx.strokeStyle = COL.wall;
        cx.lineWidth = 20;
        cx.stroke();
        cx.strokeStyle = COL.wallEdge;
        cx.lineWidth = 22;
        cx.globalCompositeOperation = 'destination-over';
        cx.stroke();
        cx.globalCompositeOperation = 'source-over';
        cx.strokeStyle = COL.lum;
        cx.lineWidth = 8;
        cx.stroke();
        cx.fillStyle = COL.rbc;
        for (let i = 0; i < 4; i++) {
          const u = (t * 0.08 + i / 4) % 1;
          const m = 1 - u;
          const p0 = a,
            p1 = a + 40,
            p2 = b - 40,
            p3 = b,
            yy = y0 - h * 1.5;
          const X = m * m * m * p0 + 3 * m * m * u * p1 + 3 * m * u * u * p2 + u * u * u * p3;
          const Y = m * m * m * y0 + 3 * m * m * u * yy + 3 * m * u * u * yy + u * u * u * y0;
          cx.globalAlpha = P.coll * 0.85;
          cx.beginPath();
          cx.arc(X, Y, 2.4, 0, 7);
          cx.fill();
        }
        cx.globalAlpha = P.coll;
      });
      cx.restore();
    }

    if (P.branch > 0.01) {
      cx.save();
      cx.globalAlpha = P.branch;
      const e = bpt(700);
      cx.beginPath();
      cx.moveTo(bx0(), by0());
      cx.lineTo(e.x, e.y);
      cx.strokeStyle = COL.wallEdge;
      cx.lineWidth = 2 * (Rb + Tw) + 3;
      cx.lineCap = 'butt';
      cx.stroke();
      cx.strokeStyle = COL.wall;
      cx.lineWidth = 2 * (Rb + Tw);
      cx.stroke();
      cx.restore();
    }

    cx.fillStyle = COL.wallEdge;
    cx.fillRect(-40, Cc - Rr - Tw - 1.5, VW + 80, 2 * (Rr + Tw) + 3);
    cx.fillStyle = COL.wall;
    cx.fillRect(-40, Cc - Rr - Tw, VW + 80, 2 * (Rr + Tw));
    cx.strokeStyle = 'rgba(143,182,220,.28)';
    cx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      const y = Cc - Rr - Tw + 8 + i * 8;
      cx.beginPath();
      cx.moveTo(-40, y);
      cx.lineTo(VW + 40, y);
      cx.stroke();
      const y2 = Cc + Rr + 8 + i * 8;
      cx.beginPath();
      cx.moveTo(-40, y2);
      cx.lineTo(VW + 40, y2);
      cx.stroke();
    }
    cx.strokeStyle = COL.edge;
    cx.lineWidth = 1.6;
    cx.beginPath();
    cx.moveTo(-40, Cc - Rr);
    cx.lineTo(VW + 40, Cc - Rr);
    cx.moveTo(-40, Cc + Rr);
    cx.lineTo(VW + 40, Cc + Rr);
    cx.stroke();

    if (P.branch > 0.01) {
      cx.save();
      cx.globalAlpha = P.branch;
      const e = bpt(700),
        nx = -Math.sin(BA),
        ny = Math.cos(BA);
      cx.beginPath();
      cx.moveTo(bx0() + nx * Rb, by0() + ny * Rb);
      cx.lineTo(e.x + nx * Rb, e.y + ny * Rb);
      cx.moveTo(bx0() - nx * Rb, by0() - ny * Rb);
      cx.lineTo(e.x - nx * Rb, e.y - ny * Rb);
      cx.stroke();
      cx.restore();
    }

    cx.fillStyle = COL.lum;
    cx.beginPath();
    cx.moveTo(XS[0], top(XS[0]));
    XS.forEach((x) => cx.lineTo(x, top(x)));
    for (let i = XS.length - 1; i >= 0; i--) cx.lineTo(XS[i], bot(XS[i]));
    cx.closePath();
    cx.fill();
    if (P.branch > 0.01) {
      cx.save();
      cx.globalAlpha = P.branch;
      const e = bpt(700);
      cx.beginPath();
      cx.moveTo(bx0() - 10, by0());
      cx.lineTo(e.x, e.y);
      cx.strokeStyle = COL.lum;
      cx.lineWidth = 2 * Rb;
      cx.lineCap = 'butt';
      cx.stroke();
      cx.restore();
    }

    if (P.dye > 0.01) {
      bolus += 3.4;
      if (bolus > VW + 160) bolus = -220;
      cx.save();
      cx.globalAlpha = P.dye;
      const g2 = cx.createLinearGradient(bolus - 110, 0, bolus + 110, 0);
      g2.addColorStop(0, 'rgba(28,66,116,0)');
      g2.addColorStop(0.5, 'rgba(28,66,116,.34)');
      g2.addColorStop(1, 'rgba(28,66,116,0)');
      cx.fillStyle = g2;
      cx.beginPath();
      const xs = XS.filter((x) => x > bolus - 110 && x < bolus + 110);
      if (xs.length) {
        cx.moveTo(xs[0], top(xs[0]) + 2);
        xs.forEach((x) => cx.lineTo(x, top(x) + 2));
        for (let i = xs.length - 1; i >= 0; i--) cx.lineTo(xs[i], bot(xs[i]) - 2);
        cx.closePath();
        cx.fill();
      }
      cx.restore();
    }

    const pa = XS.filter((x) => pt(x) > 0.6);
    const pbb = XS.filter((x) => pb(x) > 0.6);
    cx.fillStyle = COL.plq;
    cx.strokeStyle = COL.plqE;
    cx.lineWidth = 1.5;
    if (pa.length) {
      cx.beginPath();
      cx.moveTo(pa[0], Cc - Rr);
      pa.forEach((x) => cx.lineTo(x, top(x)));
      cx.lineTo(pa[pa.length - 1], Cc - Rr);
      cx.closePath();
      cx.fill();
      cx.stroke();
    }
    if (pbb.length) {
      cx.beginPath();
      cx.moveTo(pbb[0], Cc + Rr);
      pbb.forEach((x) => cx.lineTo(x, bot(x)));
      cx.lineTo(pbb[pbb.length - 1], Cc + Rr);
      cx.closePath();
      cx.fill();
      cx.stroke();
    }

    if (P.calc > 0.01) {
      cx.save();
      cx.globalAlpha = P.calc;
      FL.forEach((f) => {
        const th = f.side ? pb(f.x) : pt(f.x);
        if (th < f.s * 1.6) return;
        const y = f.side ? Cc + Rr - th * f.f : Cc - Rr + th * f.f;
        cx.beginPath();
        for (let j = 0; j < f.k; j++) {
          const an = f.a + (j / f.k) * 6.283;
          const rr = f.s * (0.7 + 0.3 * Math.sin(j * 2.3 + f.a));
          const X = f.x + Math.cos(an) * rr;
          const Y = y + Math.sin(an) * rr * 0.8;
          j ? cx.lineTo(X, Y) : cx.moveTo(X, Y);
        }
        cx.closePath();
        cx.fillStyle = '#FFFCF2';
        cx.fill();
        cx.strokeStyle = '#CDBF9C';
        cx.lineWidth = 1.1;
        cx.stroke();
        if (P.crack > 0.02) {
          cx.globalAlpha = P.calc * P.crack;
          cx.strokeStyle = '#8E7A50';
          cx.lineWidth = 1;
          cx.beginPath();
          cx.moveTo(f.x - f.s * 0.8, y - f.s * 0.2);
          cx.lineTo(f.x - f.s * 0.1, y + f.s * 0.3);
          cx.lineTo(f.x + f.s * 0.7, y - f.s * 0.4);
          cx.stroke();
          cx.globalAlpha = P.calc;
        }
      });
      cx.restore();
    }

    if (P.clot > 0.01) {
      cx.save();
      cx.globalAlpha = P.clot;
      const xs = XS.filter((x) => Math.abs(x - X0 - 10) < 75);
      if (xs.length) {
        const cg = cx.createRadialGradient(X0 + 10, Cc, 4, X0 + 10, Cc, 80);
        cg.addColorStop(0, '#B43744');
        cg.addColorStop(1, '#7E1822');
        cx.fillStyle = cg;
        cx.beginPath();
        xs.forEach((x, i) => {
          const w = Math.sin(((x - X0 + 65) / 150) * Math.PI);
          const y = mid(x) - (half(x) + 1) * w * (0.96 + 0.05 * Math.sin(x * 0.21));
          i ? cx.lineTo(x, y) : cx.moveTo(x, y);
        });
        for (let i = xs.length - 1; i >= 0; i--) {
          const x = xs[i];
          const w = Math.sin(((x - X0 + 65) / 150) * Math.PI);
          cx.lineTo(x, mid(x) + (half(x) + 1) * w * (0.96 + 0.05 * Math.cos(x * 0.17)));
        }
        cx.closePath();
        cx.fill();
        cx.strokeStyle = 'rgba(255,255,255,.18)';
        cx.lineWidth = 1;
        for (let i = 0; i < 5; i++) {
          cx.beginPath();
          cx.moveTo(X0 - 40 + i * 20, Cc - 12 + i * 5);
          cx.lineTo(X0 - 20 + i * 20, Cc + 8 - i * 3);
          cx.stroke();
        }
      }
      cx.restore();
    }

    if (P.stent > 0.01) {
      cx.save();
      cx.globalAlpha = P.stent;
      cx.strokeStyle = COL.navy;
      cx.lineWidth = 1.6;
      const latt = (pts, rad) => {
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i],
            b = pts[i + 1];
          cx.beginPath();
          cx.moveTo(a.x + a.nx * rad, a.y + a.ny * rad);
          cx.lineTo(b.x - b.nx * rad, b.y - b.ny * rad);
          cx.moveTo(a.x - a.nx * rad, a.y - a.ny * rad);
          cx.lineTo(b.x + b.nx * rad, b.y + b.ny * rad);
          cx.stroke();
        }
        cx.beginPath();
        pts.forEach((p, i) => (i ? cx.lineTo(p.x + p.nx * rad, p.y + p.ny * rad) : cx.moveTo(p.x + p.nx * rad, p.y + p.ny * rad)));
        cx.stroke();
        cx.beginPath();
        pts.forEach((p, i) => (i ? cx.lineTo(p.x - p.nx * rad, p.y - p.ny * rad) : cx.moveTo(p.x - p.nx * rad, p.y - p.ny * rad)));
        cx.stroke();
      };
      const m = [];
      for (let x = X0 - 230; x <= X0 + 10; x += 30) m.push({ x, y: Cc, nx: 0, ny: 1 });
      latt(m, Rr * 0.62);
      const bpts = [];
      for (let u = 40; u <= 250; u += 30) {
        const p = bpt(u);
        bpts.push({ x: p.x, y: p.y, nx: -Math.sin(BA), ny: Math.cos(BA) });
      }
      latt(bpts, Rb * 0.7);
      cx.restore();
    }

    const dA = devA;
    if (dev && dA > 0.01) {
      cx.save();
      cx.globalAlpha = dA;
      drawDev(t, Rr, Cc);
      cx.restore();
    }

    cx.fillStyle = COL.rbc;
    const pumpOn = P.pump > 0.3 || (dev === 'imp' && dA > 0.3);
    for (const p of PT) {
      if (p.br && P.branch > 0.5 && p.x > bx0()) {
        p.u += 1.3 * p.sp * P.flow;
        const q = bpt(p.u),
          nx = -Math.sin(BA),
          ny = Math.cos(BA);
        const y = q.y + ny * p.v * Rb * 0.82;
        const x = q.x + nx * p.v * Rb * 0.82;
        if (p.u > 760) {
          p.x = -30 - rnd() * 60;
          p.u = 0;
        }
        cx.globalAlpha = p.o;
        cx.beginPath();
        cx.arc(x, y, p.r, 0, 7);
        cx.fill();
        continue;
      }
      const h = Math.max(half(p.x), 0.1);
      let sp = 1.5 * p.sp * P.flow * Math.min(3, Math.pow(Rr / Math.max(h, 10), 0.55));
      if (pumpOn && p.x > 110 && p.x < 390) sp *= 2.1;
      if (dev === 'iabp' && dA > 0.3) {
        const ph = (t % 1.1) / 1.1;
        sp *= ph > 0.55 ? 1.7 : 0.8;
      }
      const nh = half(p.x + sp * 3);
      const blocked = nh < 5 || (P.clot > 0.55 && p.x + sp * 3 > X0 - 60 && p.x < X0 - 50);
      if (blocked) {
        p.stuck += 1 / 60;
        if (p.stuck > 4.5) {
          p.x = -30 - rnd() * 80;
          p.stuck = 0;
        }
      } else {
        p.x += sp;
        p.stuck = 0;
      }
      if (p.x > VW + 30) {
        p.x = -30 - rnd() * 40;
        p.u = 0;
      }
      const x = p.x;
      const y = mid(clamp(x, -30, VW + 30)) + p.v * Math.max(0, half(clamp(x, -30, VW + 30)) - p.r - 1) * 0.92;
      cx.globalAlpha = p.o * (blocked ? 0.9 : 1);
      cx.beginPath();
      cx.ellipse(x, y, p.r * 1.15, p.r * 0.85, 0, 0, 7);
      cx.fill();
    }
    cx.globalAlpha = 1;

    for (let i = debris.length - 1; i >= 0; i--) {
      const d = debris[i];
      d.x += d.vx;
      d.y += d.vy;
      d.l -= 1 / 60;
      if (d.l <= 0) {
        debris.splice(i, 1);
        continue;
      }
      cx.fillStyle = `rgba(214,197,150,${(d.l * 0.9).toFixed(3)})`;
      cx.beginPath();
      cx.arc(d.x, d.y, 1.4, 0, 7);
      cx.fill();
    }
  }

  function loop(now) {
    raf = 0;
    if (!vis) return;
    draw(now);
    if (P.pump > 0.02) {
      cx.save();
      cx.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
      cx.globalAlpha = P.pump;
      drawPump(C());
      cx.restore();
    }
    if (!RM) raf = requestAnimationFrame(loop);
  }
  function kick() {
    if (!raf && vis) raf = requestAnimationFrame(loop);
  }
  new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        vis = e.isIntersecting;
        if (vis) {
          size();
          kick();
        }
      }),
    { rootMargin: '100px' }
  ).observe(stage);
  addEventListener('resize', () => {
    size();
    kick();
  });
  size();
  return { set, kick };
}
