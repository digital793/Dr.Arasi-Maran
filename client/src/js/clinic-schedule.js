/**
 * Clinic days, hours and phone numbers.
 * The admin's "Hospitals & OPD" tab is the source of truth; the values below are only used
 * until (or if) the server does not send any. Pages mark the text to fill in with
 *   data-clinic="<apollo|kaveri|all>:<field>"
 */

const FALLBACK = {
  apollo: { name: 'Apollo Hospitals', address: 'Greams Road, Chennai', phone: '+91 XXXXXXXXXX', opdDays: [2, 4], appointmentDays: [1], opdRanges: [[540, 780]] },
  kaveri: { name: 'Kauvery Hospital', address: 'Alwarpet, Chennai', phone: '+91 XXXXXXXXXX', opdDays: [3, 5], appointmentDays: [1], opdRanges: [[540, 780]] }
};
const SHORT = { apollo: 'Apollo', kaveri: 'Kauvery' };
const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const and = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`);
/** Mon, Tue … Sat, Sun */
const weekOrder = (days) => [...new Set((days || []).map(Number))].filter((d) => d >= 0 && d <= 6).sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));

export const dayNames = (days) => and(days.map((d) => DAY[d]));
export const dayPlurals = (days) => and(days.map((d) => DAY[d] + 's'));
export const dayShorts = (days) => and(days.map((d) => DAY[d].slice(0, 3)));

function clock(min) {
  const h = Math.floor(min / 60) % 24;
  const m = min % 60;
  return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'am' : 'pm'}`;
}
const stamp = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}${String(min % 60).padStart(2, '0')}00`;

function build(slug, raw) {
  const h = { ...FALLBACK[slug], ...(raw || {}) };
  const ranges = (h.opdRanges || []).filter((r) => Array.isArray(r) && r[1] > r[0]);
  const days = weekOrder(h.opdDays);
  const appointmentDays = weekOrder(h.appointmentDays).filter((d) => !days.includes(d));
  const join = (sep) => ranges.map(([a, b]) => clock(a) + sep + clock(b)).join(', ');
  return {
    slug,
    name: h.name,
    short: SHORT[slug],
    address: h.address,
    area: String(h.address || '').split(',')[0],
    phone: h.phone,
    tel: 'tel:' + String(h.phone || '').replace(/[^\d+X]/g, ''),
    active: h.isActive !== false,
    days,
    appointmentDays,
    bookable: weekOrder([...days, ...appointmentDays]),
    hours: join(' – '), // 9 am – 1 pm
    hoursTo: join(' to '), // 9 am to 1 pm
    hoursTiny: ranges.length === 1 ? ranges[0].map((m) => clock(m).replace(/ [ap]m$/, '')).join(' – ') : '', // 9 – 1
    t0: ranges.length ? stamp(ranges[0][0]) : '',
    t1: ranges.length ? stamp(ranges[ranges.length - 1][1]) : ''
  };
}

export function toClinics(hospitals) {
  const find = (slug) => (hospitals || []).find((h) => h.slug === slug);
  return { apollo: build('apollo', find('apollo')), kaveri: build('kaveri', find('kaveri')) };
}

export function getClinics() {
  return toClinics((window.__CMS_LIVE__ || window.__CMS_BOOTSTRAP__)?.hospitals);
}

/** Runs now, and again if the settings arrive later (Vite dev server, visual editor). */
export function onClinics(fn) {
  fn(getClinics());
  window.addEventListener('cms:ready', () => fn(getClinics()));
}

const FIELDS = {
  days: (c) => dayNames(c.days) || 'By appointment',
  hours: (c) => (c.days.length && c.hoursTo) || 'Call the desk',
  schedule: (c) => (c.days.length ? [dayNames(c.days), c.hoursTo].filter(Boolean).join(', ') : 'By appointment'),
  summary: (c) => `${c.area} · ${c.days.length ? [dayShorts(c.days), c.hours].filter(Boolean).join(', ') : 'By appointment'}`,
  confirm: (c) => `${c.hours ? c.hours + '. ' : ''}The appointment desk will confirm your time.`,
  phone: (c) => c.phone,
  byAppointment: (c) => (c.appointmentDays.length ? `${dayPlurals(c.appointmentDays)} by appointment` : '')
};

const setText = (el, text) => {
  if (el.textContent !== text) el.textContent = text;
};

/** "Mondays (are) by appointment." inside a longer sentence. */
function setAppointmentSentence(el, days) {
  const node = [...el.childNodes].find((n) => n.nodeType === 3 && /days? (are )?by appointment\./.test(n.textContent));
  if (!node) return;
  node.textContent = node.textContent.replace(/(?:[A-Z][a-z]+days(?:, | and )?)+ (are )?by appointment\. ?/, (_, are) =>
    days.length ? `${dayPlurals(days)} ${are || ''}by appointment. ` : ''
  );
}

function fillWeek(root, clinics) {
  const { apollo, kaveri } = clinics;
  root.querySelectorAll('.ab3-wh-wk button[data-d]').forEach((b) => {
    const d = +b.dataset.d;
    const a = apollo.days.includes(d);
    const k = kaveri.days.includes(d);
    const m = apollo.appointmentDays.includes(d) || kaveri.appointmentDays.includes(d);
    const kind = a && k ? 'b' : a ? 'a' : k ? 'k' : m ? 'm' : 'x';
    if (b.dataset.h === kind) return;
    b.dataset.h = kind;
    const dot = b.querySelector('.ab3-wh-dot');
    dot.classList.toggle('ab3-wh-appt', kind === 'm');
    dot.innerHTML = '';
    const logo = (kind === 'a' || kind === 'k') && root.querySelector(`.ab3-wh-h[data-h="${kind}"] .v-flg`);
    if (logo) dot.append(logo.cloneNode(true));
    b.querySelector('small').textContent = { a: 'Apollo', k: 'Kauvery', b: 'Both', m: 'By appt.', x: 'No clinic' }[kind];
  });

  // a day when both hospitals have a clinic
  if (root.querySelector('button[data-h="b"]') && !root.querySelector('.ab3-wh-x[data-h="b"]')) {
    const p = document.createElement('div');
    p.className = 'ab3-wh-x';
    p.dataset.h = 'b';
    p.innerHTML =
      '<p class="ab3-wh-day"></p><p class="ab3-wh-big">Apollo and Kauvery</p>' +
      '<p class="ab3-wh-t">I see patients at both hospitals. The appointment desk will confirm your time.</p>' +
      '<div class="ab3-wh-a"><a class="btn p" href="book-appointment.html">Book an Appointment</a></div>';
    root.querySelector('.ab3-wh-p').append(p);
  }

  const byAppt = root.querySelector('.ab3-wh-x[data-h="m"] .ab3-wh-t');
  if (byAppt) {
    const at = and([apollo, kaveri].filter((c) => c.appointmentDays.length).map((c) => c.short)).replace(' and ', ' or ');
    const days = weekOrder([...apollo.appointmentDays, ...kaveri.appointmentDays]);
    if (at && days.length === 1) setText(byAppt, `${DAY[days[0]]} visits are by appointment at ${at}. Call the desk and they’ll find a time.`);
    else if (at) setText(byAppt, 'Visits on this day are by appointment. Call the desk and they’ll find a time.');
  }
}

export function applyClinicSchedule(hospitals) {
  if (!hospitals?.length) return;
  const clinics = toClinics(hospitals);
  document.querySelectorAll('[data-clinic]').forEach((el) => {
    const [slug, field] = el.dataset.clinic.split(':');
    if (slug === 'all') {
      setAppointmentSentence(el, weekOrder([...clinics.apollo.appointmentDays, ...clinics.kaveri.appointmentDays]));
      return;
    }
    const c = clinics[slug];
    if (!c) return;
    if (field === 'chips') {
      el.innerHTML = c.days.map((d) => `<em>${DAY[d].slice(0, 3)}</em>`).join('') + '<span></span>';
      el.lastElementChild.textContent = c.days.length ? c.hours : 'By appointment';
      return;
    }
    if (!FIELDS[field]) return;
    setText(el, FIELDS[field](c));
    if (field === 'phone' && el.tagName === 'A') el.setAttribute('href', c.tel);
  });
  const week = document.querySelector('[data-wk]');
  if (week) fillWeek(week, clinics);
}
