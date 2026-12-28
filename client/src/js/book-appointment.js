/* Book an appointment page: hospital & date selector, live summary, /api/appointments submission */
import { DrMaranAPI } from './api-client.js';
import { onClinics, getClinics, dayPlurals } from './clinic-schedule.js';

const pg = document.getElementById('pg-book');
const form = document.getElementById('bq-form');

if (pg && form) {
  const $ = (s, r = pg) => r.querySelector(s);
  const $$ = (s, r = pg) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* clinic days, hours and phones come from the admin's Hospitals & OPD tab */
  const LOGO = { apollo: '#lg-apollo', kaveri: '#lg-kauv' };
  const toH = (clinics) =>
    Object.fromEntries(
      Object.values(clinics)
        .filter((c) => c.active)
        .map((c) => [
          c.slug,
          { ...c, n: c.name, a: c.address, time: c.hours || 'The desk will suggest a time', href: c.tel, tel: c.phone, logo: LOGO[c.slug] }
        ])
    );
  let H = toH(getClinics());
  const isAppt = (h, d) => h.appointmentDays.includes(d.getDay());
  const when = (h, d) => (isAppt(h, d) || !h.hours ? 'by appointment' : h.hours);
  const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const WDL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MOL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const daysBox = $('#bq-days'),
    hint = $('#bq-dhint'),
    flex = $('#bq-flexible');
  let hosp = '',
    day = null;

  const today = () => {
    try {
      const p = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      })
        .format(new Date())
        .split('-');
      return new Date(+p[0], +p[1] - 1, +p[2]);
    } catch {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      return d;
    }
  };
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const short = (d) => `${WD[d.getDay()]} ${d.getDate()} ${MO[d.getMonth()]}`;
  const nice = (d) => `${WDL[d.getDay()]} ${d.getDate()} ${MOL[d.getMonth()]}`;

  const dnav = $$('.bq-dnav');
  function navs() {
    const over = daysBox.scrollWidth > daysBox.clientWidth + 4;
    dnav.forEach((n) => {
      n.hidden = !over;
      if (over) {
        n.disabled =
          n.dataset.dir === '-1'
            ? daysBox.scrollLeft < 4
            : daysBox.scrollLeft + daysBox.clientWidth >= daysBox.scrollWidth - 4;
      }
    });
  }
  dnav.forEach((n) =>
    n.addEventListener('click', () => daysBox.scrollBy({ left: +n.dataset.dir * daysBox.clientWidth * 0.8, behavior: RM ? 'auto' : 'smooth' }))
  );
  daysBox.addEventListener('scroll', () => requestAnimationFrame(navs), { passive: true });
  addEventListener('resize', navs);

  function roving() {
    const bs = $$('.bq-d', daysBox);
    bs.forEach((b) => (b.tabIndex = -1));
    const on = bs.find((b) => b.getAttribute('aria-checked') === 'true') || bs[0];
    if (on) on.tabIndex = 0;
  }
  daysBox.addEventListener('keydown', (e) => {
    const bs = $$('.bq-d', daysBox),
      i = bs.indexOf(document.activeElement);
    if (i < 0) return;
    const n = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (n) {
      e.preventDefault();
      const b = bs[(i + n + bs.length) % bs.length];
      b.focus();
      b.click();
      b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  });

  function renderDays() {
    daysBox.classList.remove('in');
    daysBox.innerHTML = '';
    if (!hosp) {
      hint.textContent = 'Choose a hospital first to see the days I’m there.';
      navs();
      return;
    }
    const h = H[hosp],
      t = today();
    hint.textContent = [
      h.days.length ? `I’m at ${h.short} on ${dayPlurals(h.days)}.` : '',
      h.appointmentDays.length ? `${dayPlurals(h.appointmentDays)} are by appointment.` : ''
    ]
      .filter(Boolean)
      .join(' ') || 'The desk will suggest a day. Tick “Any day is fine” below.';
    let k = 0;
    for (let i = 1; i <= 28; i++) {
      const d = new Date(t);
      d.setDate(t.getDate() + i);
      if (!h.bookable.includes(d.getDay())) continue;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'bq-d';
      b.setAttribute('role', 'radio');
      b.dataset.d = iso(d);
      b.style.setProperty('--dl', Math.min(k, 8) * 0.035 + 's');
      k++;
      b.setAttribute('aria-checked', day && iso(day) === iso(d) ? 'true' : 'false');
      b.setAttribute('aria-label', nice(d));
      b.tabIndex = -1;
      b.innerHTML = `<small>${WD[d.getDay()]}</small><b>${d.getDate()}</b><i>${MO[d.getMonth()]}</i><em>${isAppt(h, d) ? 'By appt.' : h.hoursTiny || 'Open'}</em>`;
      b.addEventListener('click', () => pickDay(d));
      daysBox.append(b);
    }
    if (day && !h.bookable.includes(day.getDay())) day = null;
    roving();
    daysBox.scrollLeft = 0;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        daysBox.classList.add('in');
        navs();
      })
    );
  }

  function pickDay(d) {
    day = d;
    flex.checked = false;
    $$('.bq-d', daysBox).forEach((b) => b.setAttribute('aria-checked', b.dataset.d === iso(d) ? 'true' : 'false'));
    roving();
    err('d', '');
    sync();
    const on = $('.bq-d[aria-checked=true]', daysBox);
    if (on) on.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'nearest', inline: 'nearest' });
  }
  flex.addEventListener('change', () => {
    if (flex.checked) {
      day = null;
      $$('.bq-d', daysBox).forEach((b) => b.setAttribute('aria-checked', 'false'));
      roving();
      err('d', '');
    }
    sync();
  });
  function pickHosp(v) {
    if (!H[v]) {
      hosp = '';
      return;
    }
    hosp = v;
    const r = $(`input[name=hospital][value=${v}]`);
    if (r) r.checked = true;
    err('h', '');
    renderDays();
    sync();
  }
  $$('input[name=hospital]').forEach((r) => r.addEventListener('change', () => pickHosp(r.value)));

  const flip = (el) => {
    if (RM || !el) return;
    el.classList.remove('bq-flip');
    void el.offsetWidth;
    el.classList.add('bq-flip');
  };
  function sync() {
    const h = H[hosp];
    heading();
    const hn = $('[data-s=hn]'),
      ha = $('[data-s=ha]'),
      hc = $('[data-s=hcard]'),
      dd = $('[data-s=dd]'),
      dt = $('[data-s=dt]'),
      call = $('[data-s=call]');
    const nh = h ? h.n : 'Choose a hospital',
      na = h ? h.a : 'Apollo Hospitals or Kauvery Hospital';
    if (hn.textContent !== nh) {
      hn.textContent = nh;
      ha.textContent = na;
      flip(hc);
    }
    hc.toggleAttribute('data-empty', !h);
    if (h) $('use', hc).setAttribute('href', h.logo);
    const nd = day ? nice(day) : flex.checked ? 'Any day the desk suggests' : 'Not chosen yet';
    if (dd.textContent !== nd) {
      dd.textContent = nd;
      flip(dd);
    }
    const nt = h ? (day && isAppt(h, day) ? 'By appointment. The desk will suggest a time.' : h.time) : 'Shown once you pick a hospital';
    if (dt.textContent !== nt) {
      dt.textContent = nt;
      flip(dt);
    }
    if (h) {
      call.href = h.href;
      $('b', call).textContent = h.tel;
    }
    $('[data-s=h]', form).textContent = h ? h.n : 'No hospital yet';
    $('[data-s=d]', form).textContent = day ? short(day) + (h ? ', ' + when(h, day) : '') : flex.checked ? 'Any day' : 'No day yet';
    $$('.bq-step').forEach((s) => {
      const n = s.dataset.step;
      s.classList.toggle('done', n === '1' ? !!h : n === '2' ? !!(day || flex.checked) : false);
    });
  }

  function err(k, m) {
    const p = $('#bq-e-' + k);
    if (p) p.textContent = m;
  }
  const fld = (id, k, m) => {
    const el = $('#' + id);
    el.setAttribute('aria-invalid', m ? 'true' : 'false');
    err(k, m);
  };
  {
    const ph = $('#bq-phone');
    ph.addEventListener('input', () => {
      let v = ph.value.replace(/\D/g, '');
      if (v.length > 10 && v.startsWith('91')) v = v.slice(2);
      if (v.length > 10 && v.startsWith('0')) v = v.slice(1);
      v = v.slice(0, 10);
      const f = v.length > 5 ? v.slice(0, 5) + ' ' + v.slice(5) : v;
      if (ph.value !== f) ph.value = f;
    });
  }
  ['bq-name', 'bq-phone'].forEach((id) =>
    $('#' + id).addEventListener('blur', () => {
      if ($('#' + id).value.trim()) validate(false);
    })
  );
  {
    const nb = $('.bq-addnote'),
      nf = $('.bq-note-f');
    nb.addEventListener('click', () => {
      const o = !nf.classList.contains('open');
      nf.classList.toggle('open', o);
      nb.setAttribute('aria-expanded', o);
      if (o) setTimeout(() => $('#bq-msg').focus({ preventScroll: true }), 260);
    });
  }
  $('#bq-consent').addEventListener('change', (e) => {
    if (e.target.checked) err('c', '');
  });
  ['bq-name', 'bq-phone'].forEach((id) =>
    $('#' + id).addEventListener('input', () => {
      const el = $('#' + id);
      if (el.getAttribute('aria-invalid') === 'true') validate(false);
    })
  );

  function validate(show = true) {
    let first = null;
    const mark = (el, ok) => {
      if (!ok && !first) first = el;
    };
    const name = $('#bq-name').value.trim(),
      phone = $('#bq-phone').value.replace(/[^\d]/g, '');
    if (!hosp) {
      if (show) err('h', 'Please choose a hospital.');
      mark($('input[name=hospital]'), false);
    } else err('h', '');
    if (!day && !flex.checked) {
      if (show) err('d', hosp ? 'Please pick a day, or tick “Any day is fine”.' : 'Pick a hospital, then a day.');
      mark($('.bq-d') || flex, false);
    } else err('d', '');
    if (name.length < 2) {
      fld('bq-name', 'name', 'Please tell us your name.');
      mark($('#bq-name'), false);
    } else fld('bq-name', 'name', '');
    if (phone.length !== 10) {
      fld('bq-phone', 'phone', 'Please add a 10-digit phone number the desk can call.');
      mark($('#bq-phone'), false);
    } else fld('bq-phone', 'phone', '');
    if (!$('#bq-consent').checked) {
      if (show) err('c', 'Please tick this so the desk can contact you.');
      mark($('#bq-consent'), false);
    } else err('c', '');
    return first;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const first = validate(true);
    if (first) {
      first.focus({ preventScroll: true });
      first.closest('fieldset,.bq-f,.bq-flex')?.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' });
      return;
    }
    if (form.company.value) return;

    const payload = {
      hospital: hosp,
      date: day ? iso(day) : null,
      callWindow: day ? (isAppt(H[hosp], day) ? 'By appointment' : H[hosp].time) : 'Any clinic day',
      flexible: flex.checked,
      name: $('#bq-name').value.trim(),
      phone: '+91 ' + $('#bq-phone').value.trim(),
      patient: form.patient.value,
      reason: form.reason.value,
      message: $('#bq-msg').value.trim(),
      consent: $('#bq-consent').checked,
      company: form.company.value
    };

    const btn = $('button[type=submit]', form);
    err('all', '');
    btn.classList.add('is-sending');
    btn.setAttribute('aria-busy', 'true');
    try {
      await DrMaranAPI.createAppointment(payload);
      done({
        hospitalName: H[hosp].n,
        name: payload.name,
        phone: payload.phone,
        patient: payload.patient,
        reason: payload.reason
      });
    } catch {
      err('all', 'We couldn’t send your request just now. Please try again, or call the appointment desk.');
    } finally {
      btn.classList.remove('is-sending');
      btn.removeAttribute('aria-busy');
    }
  });

  const ok = $('#bq-ok');
  function done(d) {
    const o = (k) => $(`[data-o=${k}]`, ok);
    o('name').textContent = d.name.split(' ')[0];
    o('hosp').textContent = d.hospitalName;
    o('phone').textContent = d.phone;
    o('hfull').textContent = d.hospitalName + ', ' + H[hosp].a.split(',')[0];
    o('day').textContent = day ? nice(day) + ', ' + when(H[hosp], day) : 'Any day the desk suggests';
    o('reason').textContent = d.reason + (d.patient === 'Returning patient' ? ', returning patient' : '');
    const cal = o('cal');
    cal.hidden = !day;
    if (day) {
      const ds = iso(day).replace(/-/g, ''),
        nx = new Date(day);
      nx.setDate(day.getDate() + 1);
      const de = iso(nx).replace(/-/g, '');
      const h = H[hosp];
      const timed = h.t0 && !isAppt(h, day);
      const dates = timed ? `${ds}T${h.t0}/${ds}T${h.t1}` : `${ds}/${de}`,
        title = `Appointment request: Dr. Arasi Maran, ${h.n}`,
        det = 'Requested day. The appointment desk will call to confirm the time.';
      o('gcal').href = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
        title
      )}&dates=${dates}&ctz=Asia/Kolkata&details=${encodeURIComponent(det)}&location=${encodeURIComponent(h.n + ', ' + h.a)}`;
      o('ics').onclick = () => {
        const ev = timed
          ? `DTSTART;TZID=Asia/Kolkata:${ds}T${h.t0}\r\nDTEND;TZID=Asia/Kolkata:${ds}T${h.t1}`
          : `DTSTART;VALUE=DATE:${ds}\r\nDTEND;VALUE=DATE:${de}`;
        const ics = `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Dr Arasi Maran//Booking//EN\r\nBEGIN:VEVENT\r\nUID:${Date.now()}@drarasimaran\r\nDTSTAMP:${new Date()
          .toISOString()
          .replace(/[-:]/g, '')
          .split('.')[0]}Z\r\n${ev}\r\nSUMMARY:${title}\r\nLOCATION:${h.n}, ${h.a}\r\nDESCRIPTION:${det}\r\nEND:VEVENT\r\nEND:VCALENDAR`;
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
        a.download = 'appointment-request.ics';
        document.body.append(a);
        a.click();
        setTimeout(() => {
          URL.revokeObjectURL(a.href);
          a.remove();
        }, 500);
      };
    }
    const swap = () => {
      form.hidden = true;
      form.classList.remove('out');
      ok.hidden = false;
      ok.classList.add('pre');
      ok.classList.remove('go');
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          ok.classList.remove('pre');
          ok.classList.add('go');
        })
      );
      ok.focus({ preventScroll: true });
      const top = pg.querySelector('.bq-g').getBoundingClientRect().top + scrollY - 110;
      scrollTo({ top, behavior: RM ? 'auto' : 'smooth' });
    };
    if (RM) swap();
    else {
      form.classList.add('out');
      setTimeout(swap, 420);
    }
  }
  $('#bq-again').addEventListener('click', () => {
    $('.bq-note-f').classList.remove('open');
    $('.bq-addnote').setAttribute('aria-expanded', 'false');
    ok.hidden = true;
    form.hidden = false;
    form.reset();
    day = null;
    hosp = '';
    $$('input[aria-invalid]').forEach((i) => i.removeAttribute('aria-invalid'));
    ['h', 'd', 'name', 'phone', 'c', 'all'].forEach((k) => err(k, ''));
    renderDays();
    sync();
    $('input[name=hospital]').focus();
  });

  /* the heading follows the chosen hospital */
  const head = $('[data-bqh]'),
    lead = $('[data-bql]');
  const HEAD0 = head?.innerHTML,
    LEAD0 = lead?.textContent;
  let shown = '';
  function heading() {
    if (!head || !lead || shown === hosp) return;
    shown = hosp;
    const h = H[hosp];
    const visits = h && [
      h.days.length ? dayPlurals(h.days) + (h.hoursTo ? ', ' + h.hoursTo : '') : '',
      h.appointmentDays.length ? `${dayPlurals(h.appointmentDays)} by appointment` : ''
    ].filter(Boolean).join(', and ');
    [head, lead].forEach((el) => el.classList.add('bq-sw'));
    setTimeout(
      () => {
        if (h) {
          head.innerHTML = `Book at <em>${h.short}</em>.`;
          lead.textContent = `${h.area}. ${visits ? visits + '. ' : ''}The desk will call you to confirm the time.`;
        } else {
          head.innerHTML = HEAD0;
          lead.textContent = LEAD0;
        }
        [head, lead].forEach((el) => el.classList.remove('bq-sw'));
      },
      RM ? 0 : 200
    );
  }

  // Read initial hospital & weekday from query params (?hospital=apollo&day=2) or legacy hash
  const sp = new URLSearchParams(location.search);
  let reqHosp = (sp.get('hospital') || '').toLowerCase();
  let reqDay = sp.get('day');
  if (!reqHosp && location.hash.startsWith('#/book/')) {
    const [hPart, qPart] = location.hash.slice('#/book/'.length).split('?');
    reqHosp = (hPart || '').toLowerCase();
    const m = qPart && /day=(\d)/.exec(qPart);
    if (m) reqDay = m[1];
  }
  if (reqHosp === 'kauvery') reqHosp = 'kaveri';

  if (H[reqHosp]) pickHosp(reqHosp);
  else {
    renderDays();
    sync();
  }
  if (reqDay !== null && reqDay !== '' && H[hosp]) {
    const t = today();
    const wd = +reqDay;
    for (let i = 1; i <= 14; i++) {
      const d = new Date(t);
      d.setDate(t.getDate() + i);
      if (d.getDay() === wd && H[hosp].bookable.includes(d.getDay())) {
        pickDay(d);
        break;
      }
    }
  }
  onClinics((clinics) => {
    H = toH(clinics);
    Object.values(clinics).forEach((c) => {
      const card = $(`input[name=hospital][value=${c.slug}]`)?.closest('label');
      if (card) card.style.display = c.active ? '' : 'none';
    });
    if (hosp && !H[hosp]) {
      const r = $('input[name=hospital]:checked');
      if (r) r.checked = false;
      hosp = '';
      day = null;
    }
    if (hosp) shown = null; // hours in the heading may have changed
    renderDays();
    sync();
  });
  requestAnimationFrame(() => requestAnimationFrame(() => pg.classList.add('bq-in')));
}
