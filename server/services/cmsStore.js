import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import { isDatabaseConfigured, query } from '../config/db.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = resolve(__dirname, '../data');
const STORE_PATH = resolve(DATA_DIR, 'cms-store.json');

export const PAGE_DEFINITIONS = [
  {
    slug: 'index',
    label: 'Home',
    file: 'index.html',
    defaultTitle: 'Dr. Arasi Maran | Interventional Cardiologist in Chennai',
    defaultDescription:
      'Dr. Arasi Maran is an interventional cardiologist at Apollo Hospitals and Kauvery Hospital, Chennai. Her focus is fully blocked arteries (CTO) and complex, high-risk angioplasty.'
  },
  {
    slug: 'about',
    label: 'About',
    file: 'about.html',
    defaultTitle: 'About Dr. Arasi Maran | Interventional Cardiologist in Chennai',
    defaultDescription:
      'Dr. Arasi Maran trained at the Medical University of South Carolina and now sees patients at Apollo Hospitals and Kauvery Hospital in Chennai.'
  },
  {
    slug: 'treatments',
    label: 'What I Treat',
    file: 'treatments.html',
    defaultTitle: 'What I Treat | Dr. Arasi Maran, Interventional Cardiologist',
    defaultDescription:
      'Fully blocked arteries (CTO), calcified and branch blockages, weak kidneys, high-risk patients, heart attack care and prevention, treated in Chennai.'
  },
  {
    slug: 'heart-health',
    label: 'Heart Health',
    file: 'heart-health.html',
    defaultTitle: 'Heart Health: Signs, Prevention and Women | Dr. Arasi Maran',
    defaultDescription:
      'Warning signs of heart disease, when to call 108, prevention, and heart health for women, from interventional cardiologist Dr. Arasi Maran.'
  },
  {
    slug: 'podcast',
    label: 'Podcast',
    file: 'podcast.html',
    defaultTitle: 'Infinite Health Podcast | Dr. Arasi Maran',
    defaultDescription:
      'Infinite Health is Dr. Arasi Maran’s podcast about the heart, food and living well for longer.'
  },
  {
    slug: 'book-appointment',
    label: 'Book Appointment',
    file: 'book-appointment.html',
    defaultTitle: 'Book an Appointment | Dr. Arasi Maran',
    defaultDescription:
      'Request an appointment with Dr. Arasi Maran at Apollo Hospitals, Greams Road, or Kauvery Hospital, Alwarpet, Chennai.'
  }
];

export const DEFAULT_SITE_SETTINGS = {
  brandLogoText: 'Dr. Arasi Maran',
  doctorName: 'Dr. Arasi Maran',
  doctorRole: 'Interventional Cardiologist · Chennai',
  headerPhone: '+91 44 2829 0200',
  headerCtaText: 'Book an Appointment',
  footerTagline: 'Interventional cardiologist at Apollo Hospitals and Kauvery Hospital, Chennai.',
  footerDisclaimer:
    'This website gives general information about heart conditions and treatments. It is not medical advice and does not replace a consultation. The animations are simplified illustrations. Your treatment depends on your own tests, and we decide it together.',
  footerDisclosure:
    'Dr. Arasi Maran has worked with medical device and pharmaceutical companies, including [partner brands, to confirm]. Devices are shown to explain how treatments work, not to endorse a brand.',
  copyrightText: '© 2026 Dr. Arasi Maran · General information, not medical advice',
  emergencyNotice:
    'Chest pain right now? Call 108 or go to the nearest emergency department.',
  socialInstagram: 'https://www.instagram.com/docarasimaran/',
  socialYoutube: '',
  socialLinkedin: '',
  socialSubstack: '',
  seoSiteUrl: 'https://drarasimaran.com',
  seoTitleSuffix: '',
  seoDefaultOgImage: '/assets/images/doctor-portrait.webp',
  seoFaviconUrl: '',
  seoRobotsDefault: 'index, follow',
  seoSchemaEnabled: true,
  analyticsGa4Id: '',
  analyticsGtmId: '',
  customHeadHtml: '',
  githubRepo: '',
  githubBranch: 'main',
  githubToken: ''
};

/**
 * Values this project shipped before the 2026 redesign. Installs that never edited them still have
 * them stored, so they are read as the new defaults. Anything the clinic edited is left alone.
 */
const LEGACY_SETTINGS = {
  footerDisclaimer: 'This website offers general information and does not replace medical advice. In an emergency, call your local emergency number.',
  copyrightText: '© 2026 Dr. Arasi Maran. Privacy Policy, Medical Disclaimer.',
  emergencyNotice: 'If experiencing sudden severe chest pain, shortness of breath, or an acute cardiac crisis, please dial 108 / 1066 or go directly to the nearest hospital emergency room.',
  socialInstagram: ''
};
const LEGACY_DESCRIPTIONS = {
  'index':
    'Dr. Arasi Maran is an interventional cardiologist at Apollo Hospitals and Kauvery Hospital in Chennai, specializing in complex angioplasty, CTO, and preventive cardiology.',
  'about':
    'Learn about Dr. Arasi Maran’s training, clinical philosophy, and interventional cardiology experience across Chennai.',
  'treatments':
    'Treatments by Dr. Arasi Maran: chronic total occlusions, calcified blockages, high-risk angioplasty, weak kidneys, left main and branch blockages, and heart attack care.',
  'heart-health':
    'Plain answers on warning signs, heart attack vs cardiac arrest, women’s heart health, preventive checklists, and cardiac FAQs.',
  'podcast':
    'Watch and listen to Infinite Health by Dr. Arasi Maran: conversations about the heart, food, and living well for longer.',
  'book-appointment':
    'Book an OPD consultation or second opinion with Dr. Arasi Maran at Apollo Hospitals (Greams Road) or Kauvery Hospital (Alwarpet), Chennai.'
};
const LEGACY_HOSPITALS = {
  apollo: {
    hours: ['Mon – Fri • 9:00 AM – 1:00 PM', 'Monday - Friday, 9:00 AM - 1:00 PM'],
    days: '[1,2,3,4,5,6]',
    ranges: '[[540,780],[840,1020],[1020,1140]]',
    address: 'Greams Road, Thousand Lights, Chennai'
  },
  kaveri: {
    hours: ['Mon – Sat • 3:00 PM – 7:00 PM', 'Monday - Saturday, 3:00 PM - 7:00 PM'],
    days: '[1,3,5]',
    ranges: '[[540,780],[840,1020]]',
    address: '81, TTK Road, Alwarpet, Chennai'
  }
};

function upgradeSettings(settings) {
  const next = { ...settings };
  for (const [key, old] of Object.entries(LEGACY_SETTINGS)) {
    if (next[key] === old) next[key] = DEFAULT_SITE_SETTINGS[key];
  }
  return next;
}

function upgradeSeo(map) {
  const next = {};
  for (const [slug, seo] of Object.entries(map)) {
    const old = LEGACY_DESCRIPTIONS[slug];
    const fresh = PAGE_DEFINITIONS.find((p) => p.slug === slug)?.defaultDescription;
    next[slug] = { ...seo };
    for (const key of ['metaDescription', 'ogDescription']) {
      if (old && next[slug][key] === old) next[slug][key] = fresh;
    }
  }
  return next;
}

function upgradeHospital(h) {
  const old = LEGACY_HOSPITALS[h.slug];
  const fresh = DEFAULT_HOSPITALS.find((d) => d.slug === h.slug);
  const next = { ...h };
  if (old && fresh) {
    if (
      old.hours.includes(h.opdHours) &&
      JSON.stringify(h.opdDays) === old.days &&
      JSON.stringify(h.opdRanges) === old.ranges
    ) {
      next.opdHours = fresh.opdHours;
      next.opdDays = fresh.opdDays;
      next.opdRanges = fresh.opdRanges;
    }
    if (h.address === old.address) next.address = fresh.address;
  }
  next.appointmentDays = Array.isArray(h.appointmentDays) ? h.appointmentDays : fresh?.appointmentDays || [];
  return next;
}

export function sanitizePublicSettings(settings) {
  if (!settings) return settings;
  const { githubToken, githubRepo, githubBranch, ...publicOnly } = settings;
  return publicOnly;
}

export const DEFAULT_HOSPITALS = [
  {
    slug: 'apollo',
    name: 'Apollo Hospitals',
    address: 'Greams Road, Chennai',
    opdHours: '9 am – 1 pm',
    phone: '+91 44 2829 0200',
    whatsappUrl:
      'https://wa.me/914428290200?text=Hello%20Dr.%20Arasi%20Maran%20Appointment%20Desk,%20I%20would%20like%20to%20book%20an%20appointment%20at%20Apollo%20Hospitals',
    opdDays: [2, 4],
    appointmentDays: [1],
    opdRanges: [[540, 780]],
    isActive: true
  },
  {
    slug: 'kaveri',
    name: 'Kauvery Hospital',
    address: 'Alwarpet, Chennai',
    opdHours: '9 am – 1 pm',
    phone: '+91 44 4000 6000',
    whatsappUrl:
      'https://wa.me/914440006000?text=Hello%20Dr.%20Arasi%20Maran%20Appointment%20Desk,%20I%20would%20like%20to%20book%20an%20appointment%20at%20Kauvery%20Hospital',
    opdDays: [3, 5],
    appointmentDays: [1],
    opdRanges: [[540, 780]],
    isActive: true
  },
  {
    slug: 'general',
    name: 'Second Opinion & Reports Review',
    address: 'Digital & In-Person Clinical Review, Chennai',
    opdHours: 'Review feedback within 24–48 hours',
    phone: '+91 44 2829 0200',
    whatsappUrl:
      'https://wa.me/914428290200?text=Hello%20Dr.%20Arasi%20Maran%20Team,%20I%20would%20like%20to%20request%20a%20cardiac%20second%20opinion',
    opdDays: [],
    appointmentDays: [],
    opdRanges: [],
    isActive: true
  }
];

function buildDefaultSeoMap() {
  const map = {};
  for (const p of PAGE_DEFINITIONS) {
    map[p.slug] = {
      pageSlug: p.slug,
      metaTitle: p.defaultTitle,
      metaDescription: p.defaultDescription,
      metaKeywords: 'interventional cardiologist chennai, dr arasi maran, angioplasty, heart health',
      canonicalUrl: p.slug === 'index' ? '/' : `/${p.slug}.html`,
      ogTitle: p.defaultTitle,
      ogDescription: p.defaultDescription,
      ogImage: '/assets/images/doctor-portrait.webp',
      robots: 'index, follow',
      structuredData: ''
    };
  }
  return map;
}

function createInitialStore() {
  return {
    settings: { ...DEFAULT_SITE_SETTINGS },
    seo: buildDefaultSeoMap(),
    overrides: {}, // { [pageSlug]: { [elementKey]: { elementKey, tagName, textContent, htmlContent, hrefUrl, srcUrl, altText, style, hidden, updatedAt } } }
    hospitals: structuredClone(DEFAULT_HOSPITALS),
    appointments: [],
    subscribers: [],
    media: [],
    nextIds: { appointment: 1, subscriber: 1, media: 1 }
  };
}

function readLocalStore() {
  if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!existsSync(STORE_PATH)) {
    const initial = createInitialStore();
    writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const parsed = JSON.parse(readFileSync(STORE_PATH, 'utf8'));
    return {
      ...createInitialStore(),
      ...parsed,
      settings: { ...DEFAULT_SITE_SETTINGS, ...(parsed.settings || {}) },
      seo: { ...buildDefaultSeoMap(), ...(parsed.seo || {}) }
    };
  } catch {
    const initial = createInitialStore();
    writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
}

function writeLocalStore(store) {
  if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true });
  }
  writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
}

function parseJsonSafe(raw, fallback) {
  if (!raw) return fallback;
  try {
    return typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    return fallback;
  }
}

/* ==================== SITE SETTINGS ==================== */

export async function getSiteSettings() {
  if (isDatabaseConfigured()) {
    const rows = await query('SELECT setting_key, setting_value FROM site_settings');
    const merged = { ...DEFAULT_SITE_SETTINGS };
    for (const row of rows) {
      if (row.setting_key === APPOINTMENT_DAYS_KEY) continue;
      try {
        merged[row.setting_key] = JSON.parse(row.setting_value);
      } catch {
        merged[row.setting_key] = row.setting_value;
      }
    }
    return upgradeSettings(merged);
  }
  return upgradeSettings(readLocalStore().settings);
}

export async function updateSiteSettings(patch) {
  const allowedKeys = new Set(Object.keys(DEFAULT_SITE_SETTINGS));
  const cleanPatch = {};
  for (const [k, v] of Object.entries(patch || {})) {
    if (!allowedKeys.has(k)) continue;
    if (k === 'githubToken' && v === '••••••••') continue;
    cleanPatch[k] = v;
  }

  if (isDatabaseConfigured()) {
    for (const [key, val] of Object.entries(cleanPatch)) {
      await query(
        `INSERT INTO site_settings (setting_key, setting_value)
         VALUES (?, ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
        [key, JSON.stringify(val)]
      );
    }
    return getSiteSettings();
  }

  const store = readLocalStore();
  store.settings = { ...store.settings, ...cleanPatch };
  writeLocalStore(store);
  return store.settings;
}

/* ==================== SEO SETTINGS ==================== */

export async function getAllPageSeo() {
  const defaults = buildDefaultSeoMap();
  if (isDatabaseConfigured()) {
    const rows = await query('SELECT * FROM page_seo');
    for (const r of rows) {
      defaults[r.page_slug] = {
        pageSlug: r.page_slug,
        metaTitle: r.meta_title,
        metaDescription: r.meta_description || '',
        metaKeywords: r.meta_keywords || '',
        canonicalUrl: r.canonical_url || '',
        ogTitle: r.og_title || '',
        ogDescription: r.og_description || '',
        ogImage: r.og_image || '',
        robots: r.robots || 'index, follow',
        structuredData: r.structured_data || ''
      };
    }
    return upgradeSeo(defaults);
  }
  return upgradeSeo(readLocalStore().seo);
}

export async function getPageSeo(pageSlug) {
  const all = await getAllPageSeo();
  return all[pageSlug] || all.index;
}

export async function updatePageSeo(pageSlug, data) {
  const validSlugs = new Set(PAGE_DEFINITIONS.map((p) => p.slug));
  if (!validSlugs.has(pageSlug)) {
    throw new Error(`Unknown page slug: ${pageSlug}`);
  }

  const current = await getPageSeo(pageSlug);
  const next = {
    pageSlug,
    metaTitle: String(data.metaTitle ?? current.metaTitle).trim(),
    metaDescription: String(data.metaDescription ?? current.metaDescription).trim(),
    metaKeywords: String(data.metaKeywords ?? current.metaKeywords).trim(),
    canonicalUrl: String(data.canonicalUrl ?? current.canonicalUrl).trim(),
    ogTitle: String(data.ogTitle ?? current.ogTitle).trim(),
    ogDescription: String(data.ogDescription ?? current.ogDescription).trim(),
    ogImage: String(data.ogImage ?? current.ogImage).trim(),
    robots: String(data.robots ?? current.robots).trim() || 'index, follow',
    structuredData: String(data.structuredData ?? current.structuredData).trim()
  };

  if (isDatabaseConfigured()) {
    await query(
      `INSERT INTO page_seo
        (page_slug, meta_title, meta_description, meta_keywords, canonical_url, og_title, og_description, og_image, robots, structured_data)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
        meta_title = VALUES(meta_title),
        meta_description = VALUES(meta_description),
        meta_keywords = VALUES(meta_keywords),
        canonical_url = VALUES(canonical_url),
        og_title = VALUES(og_title),
        og_description = VALUES(og_description),
        og_image = VALUES(og_image),
        robots = VALUES(robots),
        structured_data = VALUES(structured_data)`,
      [
        next.pageSlug,
        next.metaTitle,
        next.metaDescription,
        next.metaKeywords,
        next.canonicalUrl,
        next.ogTitle,
        next.ogDescription,
        next.ogImage,
        next.robots,
        next.structuredData
      ]
    );
    return next;
  }

  const store = readLocalStore();
  store.seo[pageSlug] = next;
  writeLocalStore(store);
  return next;
}

/* ==================== PAGE CONTENT OVERRIDES (VISUAL CMS) ==================== */

export async function getPageOverrides(pageSlug) {
  if (isDatabaseConfigured()) {
    const rows = await query(
      'SELECT * FROM page_content_overrides WHERE page_slug = ?',
      [pageSlug]
    );
    const map = {};
    for (const r of rows) {
      map[r.element_key] = {
        elementKey: r.element_key,
        tagName: r.tag_name || '',
        textContent: r.text_content,
        htmlContent: r.html_content,
        hrefUrl: r.href_url,
        srcUrl: r.src_url,
        altText: r.alt_text,
        style: parseJsonSafe(r.style_json, {}),
        hidden: Boolean(r.is_hidden),
        updatedAt: r.updated_at
      };
    }
    return map;
  }

  const store = readLocalStore();
  return store.overrides[pageSlug] || {};
}

export async function savePageOverrides(pageSlug, items) {
  const validSlugs = new Set(PAGE_DEFINITIONS.map((p) => p.slug));
  if (!validSlugs.has(pageSlug)) {
    throw new Error(`Unknown page slug: ${pageSlug}`);
  }

  const list = Array.isArray(items) ? items : [];

  if (isDatabaseConfigured()) {
    for (const item of list) {
      if (!item?.elementKey) continue;
      if (item.reset === true) {
        await query(
          'DELETE FROM page_content_overrides WHERE page_slug = ? AND element_key = ?',
          [pageSlug, item.elementKey]
        );
        continue;
      }

      await query(
        `INSERT INTO page_content_overrides
          (page_slug, element_key, tag_name, text_content, html_content, href_url, src_url, alt_text, style_json, is_hidden)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
          tag_name = VALUES(tag_name),
          text_content = VALUES(text_content),
          html_content = VALUES(html_content),
          href_url = VALUES(href_url),
          src_url = VALUES(src_url),
          alt_text = VALUES(alt_text),
          style_json = VALUES(style_json),
          is_hidden = VALUES(is_hidden)`,
        [
          pageSlug,
          String(item.elementKey).slice(0, 160),
          item.tagName ? String(item.tagName).slice(0, 32) : null,
          item.textContent ?? null,
          item.htmlContent ?? null,
          item.hrefUrl ?? null,
          item.srcUrl ?? null,
          item.altText ?? null,
          item.style ? JSON.stringify(item.style) : null,
          item.hidden ? 1 : 0
        ]
      );
    }
    return getPageOverrides(pageSlug);
  }

  const store = readLocalStore();
  if (!store.overrides[pageSlug]) store.overrides[pageSlug] = {};

  for (const item of list) {
    if (!item?.elementKey) continue;
    if (item.reset === true) {
      delete store.overrides[pageSlug][item.elementKey];
      continue;
    }
    const prev = store.overrides[pageSlug][item.elementKey] || {};
    store.overrides[pageSlug][item.elementKey] = {
      elementKey: item.elementKey,
      tagName: item.tagName ?? prev.tagName ?? '',
      textContent: item.textContent !== undefined ? item.textContent : prev.textContent ?? null,
      htmlContent: item.htmlContent !== undefined ? item.htmlContent : prev.htmlContent ?? null,
      hrefUrl: item.hrefUrl !== undefined ? item.hrefUrl : prev.hrefUrl ?? null,
      srcUrl: item.srcUrl !== undefined ? item.srcUrl : prev.srcUrl ?? null,
      altText: item.altText !== undefined ? item.altText : prev.altText ?? null,
      style: item.style !== undefined ? item.style : prev.style ?? {},
      hidden: item.hidden !== undefined ? Boolean(item.hidden) : Boolean(prev.hidden),
      updatedAt: new Date().toISOString()
    };
  }

  writeLocalStore(store);
  return store.overrides[pageSlug];
}

export async function clearPageOverrides(pageSlug) {
  if (isDatabaseConfigured()) {
    await query('DELETE FROM page_content_overrides WHERE page_slug = ?', [pageSlug]);
    return {};
  }
  const store = readLocalStore();
  delete store.overrides[pageSlug];
  writeLocalStore(store);
  return {};
}

/* ==================== HOSPITALS & OPD SCHEDULE ==================== */

// By-appointment weekdays live in site_settings, so existing databases need no schema change.
const APPOINTMENT_DAYS_KEY = 'hospitalAppointmentDays';

async function getAppointmentDaysMap() {
  const rows = await query('SELECT setting_value FROM site_settings WHERE setting_key = ?', [APPOINTMENT_DAYS_KEY]);
  return parseJsonSafe(rows[0]?.setting_value, {}) || {};
}

export async function getHospitals() {
  if (isDatabaseConfigured()) {
    const rows = await query('SELECT * FROM hospitals ORDER BY id ASC');
    if (rows.length > 0) {
      const appointmentDays = await getAppointmentDaysMap();
      return rows.map((r) => upgradeHospital({
        slug: r.slug,
        name: r.name,
        address: r.address,
        opdHours: r.opd_hours,
        phone: r.phone,
        whatsappUrl: r.whatsapp_url || '',
        opdDays: parseJsonSafe(r.opd_days_json, []),
        opdRanges: parseJsonSafe(r.opd_ranges_json, []),
        appointmentDays: appointmentDays[r.slug],
        isActive: Boolean(r.is_active)
      }));
    }
  }
  return readLocalStore().hospitals.map(upgradeHospital);
}

export async function updateHospital(slug, patch) {
  const hospitals = await getHospitals();
  const current = hospitals.find((h) => h.slug === slug);
  if (!current) throw new Error(`Hospital not found: ${slug}`);

  const updated = {
    ...current,
    name: String(patch.name ?? current.name).trim(),
    address: String(patch.address ?? current.address).trim(),
    opdHours: String(patch.opdHours ?? current.opdHours).trim(),
    phone: String(patch.phone ?? current.phone).trim(),
    whatsappUrl: String(patch.whatsappUrl ?? current.whatsappUrl ?? '').trim(),
    opdDays: Array.isArray(patch.opdDays) ? patch.opdDays.map(Number) : current.opdDays,
    opdRanges: Array.isArray(patch.opdRanges) ? patch.opdRanges : current.opdRanges,
    appointmentDays: Array.isArray(patch.appointmentDays) ? patch.appointmentDays.map(Number) : current.appointmentDays,
    isActive: patch.isActive !== undefined ? Boolean(patch.isActive) : current.isActive
  };

  if (isDatabaseConfigured()) {
    await query(
      `UPDATE hospitals
       SET name = ?, address = ?, opd_hours = ?, phone = ?, whatsapp_url = ?, opd_days_json = ?, opd_ranges_json = ?, is_active = ?
       WHERE slug = ?`,
      [
        updated.name,
        updated.address,
        updated.opdHours,
        updated.phone,
        updated.whatsappUrl,
        JSON.stringify(updated.opdDays),
        JSON.stringify(updated.opdRanges),
        updated.isActive ? 1 : 0,
        slug
      ]
    );
    const appointmentDays = JSON.stringify({ ...(await getAppointmentDaysMap()), [slug]: updated.appointmentDays });
    await query(
      `INSERT INTO site_settings (setting_key, setting_value)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      [APPOINTMENT_DAYS_KEY, appointmentDays]
    );
    return updated;
  }

  const store = readLocalStore();
  store.hospitals = store.hospitals.map((h) => (h.slug === slug ? updated : h));
  writeLocalStore(store);
  return updated;
}

/* ==================== APPOINTMENTS ==================== */

export async function getBookedSlots(hospital, date) {
  if (isDatabaseConfigured()) {
    const rows = await query(
      `SELECT preferred_time
       FROM appointments
       WHERE hospital_slug = ?
         AND preferred_date = ?
         AND preferred_time IS NOT NULL
         AND status <> 'cancelled'`,
      [hospital, date]
    );
    return rows.map((r) => r.preferred_time);
  }

  const store = readLocalStore();
  return store.appointments
    .filter(
      (a) =>
        a.hospitalSlug === hospital &&
        a.preferredDate === date &&
        a.preferredTime &&
        a.status !== 'cancelled'
    )
    .map((a) => a.preferredTime);
}

export async function createAppointmentRecord(input) {
  const referenceCode = 'AM-' + crypto.randomBytes(3).toString('hex').toUpperCase();

  if (isDatabaseConfigured()) {
    if (input.preferredDate && input.preferredTime && !input.isFlexible) {
      const existing = await query(
        `SELECT id FROM appointments
         WHERE hospital_slug = ? AND preferred_date = ? AND preferred_time = ? AND status <> 'cancelled'
         LIMIT 1`,
        [input.hospitalSlug, input.preferredDate, input.preferredTime]
      );
      if (existing.length > 0) {
        const err = new Error('That time slot was just booked. Please select another available slot.');
        err.status = 409;
        throw err;
      }
    }

    const result = await query(
      `INSERT INTO appointments
        (reference_code, hospital_slug, patient_name, phone, email, patient_type, reason, preferred_date, preferred_time, preferred_call_window, is_flexible, message, consent_given)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        referenceCode,
        input.hospitalSlug,
        input.patientName,
        input.phone,
        input.email,
        input.patientType,
        input.reason,
        input.preferredDate,
        input.preferredTime,
        input.preferredCallWindow,
        input.isFlexible ? 1 : 0,
        input.message,
        input.consentGiven ? 1 : 0
      ]
    );

    return {
      id: result.insertId,
      referenceCode,
      ...input,
      status: 'pending',
      createdAt: new Date().toISOString()
    };
  }

  const store = readLocalStore();
  if (input.preferredDate && input.preferredTime && !input.isFlexible) {
    const conflict = store.appointments.some(
      (a) =>
        a.hospitalSlug === input.hospitalSlug &&
        a.preferredDate === input.preferredDate &&
        a.preferredTime === input.preferredTime &&
        a.status !== 'cancelled'
    );
    if (conflict) {
      const err = new Error('That time slot was just booked. Please select another available slot.');
      err.status = 409;
      throw err;
    }
  }

  const record = {
    id: store.nextIds.appointment++,
    referenceCode,
    ...input,
    adminNotes: '',
    status: 'pending',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  store.appointments.push(record);
  writeLocalStore(store);
  return record;
}

export async function listAppointments({ status, hospital, search } = {}) {
  if (isDatabaseConfigured()) {
    let sql = `SELECT id, reference_code AS referenceCode, hospital_slug AS hospitalSlug,
                      patient_name AS patientName, phone, email, patient_type AS patientType,
                      reason, DATE_FORMAT(preferred_date, '%Y-%m-%d') AS preferredDate,
                      preferred_time AS preferredTime, preferred_call_window AS preferredCallWindow,
                      is_flexible AS isFlexible, message, admin_notes AS adminNotes, status,
                      created_at AS createdAt, updated_at AS updatedAt
               FROM appointments WHERE 1=1`;
    const params = [];
    if (status && status !== 'all') {
      sql += ' AND status = ?';
      params.push(status);
    }
    if (hospital && hospital !== 'all') {
      sql += ' AND hospital_slug = ?';
      params.push(hospital);
    }
    if (search) {
      sql += ' AND (patient_name LIKE ? OR phone LIKE ? OR reference_code LIKE ?)';
      const like = `%${search}%`;
      params.push(like, like, like);
    }
    sql += ' ORDER BY created_at DESC LIMIT 250';
    const rows = await query(sql, params);
    return rows.map((r) => ({ ...r, isFlexible: Boolean(r.isFlexible) }));
  }

  const store = readLocalStore();
  return [...store.appointments]
    .reverse()
    .filter((a) => {
      if (status && status !== 'all' && a.status !== status) return false;
      if (hospital && hospital !== 'all' && a.hospitalSlug !== hospital) return false;
      if (search) {
        const q = search.toLowerCase();
        const hay = `${a.patientName} ${a.phone} ${a.referenceCode} ${a.email || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
}

export async function updateAppointmentStatus(id, { status, adminNotes }) {
  const valid = new Set(['pending', 'confirmed', 'completed', 'cancelled']);
  if (status && !valid.has(status)) {
    throw new Error('Invalid appointment status');
  }

  if (isDatabaseConfigured()) {
    const fields = [];
    const params = [];
    if (status !== undefined) {
      fields.push('status = ?');
      params.push(status);
    }
    if (adminNotes !== undefined) {
      fields.push('admin_notes = ?');
      params.push(String(adminNotes));
    }
    if (!fields.length) return null;
    params.push(Number(id));
    await query(`UPDATE appointments SET ${fields.join(', ')} WHERE id = ?`, params);
    const rows = await query(
      `SELECT id, reference_code AS referenceCode, hospital_slug AS hospitalSlug,
              patient_name AS patientName, phone, email, patient_type AS patientType,
              reason, DATE_FORMAT(preferred_date, '%Y-%m-%d') AS preferredDate,
              preferred_time AS preferredTime, preferred_call_window AS preferredCallWindow,
              is_flexible AS isFlexible, message, admin_notes AS adminNotes, status,
              created_at AS createdAt, updated_at AS updatedAt
       FROM appointments WHERE id = ?`,
      [Number(id)]
    );
    return rows[0] || null;
  }

  const store = readLocalStore();
  const item = store.appointments.find((a) => Number(a.id) === Number(id));
  if (!item) return null;
  if (status !== undefined) item.status = status;
  if (adminNotes !== undefined) item.adminNotes = String(adminNotes);
  item.updatedAt = new Date().toISOString();
  writeLocalStore(store);
  return item;
}

export async function deleteAppointmentRecord(id) {
  if (isDatabaseConfigured()) {
    await query('DELETE FROM appointments WHERE id = ?', [Number(id)]);
    return true;
  }
  const store = readLocalStore();
  const before = store.appointments.length;
  store.appointments = store.appointments.filter((a) => Number(a.id) !== Number(id));
  writeLocalStore(store);
  return store.appointments.length !== before;
}

/* ==================== NEWSLETTER SUBSCRIBERS ==================== */

export async function subscribeEmail(email, source = 'website') {
  const clean = String(email).trim().toLowerCase();
  if (isDatabaseConfigured()) {
    await query(
      `INSERT INTO newsletter_subscribers (email, status, source)
       VALUES (?, 'subscribed', ?)
       ON DUPLICATE KEY UPDATE status = 'subscribed', updated_at = CURRENT_TIMESTAMP`,
      [clean, source]
    );
    return { email: clean, status: 'subscribed' };
  }

  const store = readLocalStore();
  const existing = store.subscribers.find((s) => s.email === clean);
  if (existing) {
    existing.status = 'subscribed';
    existing.updatedAt = new Date().toISOString();
  } else {
    store.subscribers.push({
      id: store.nextIds.subscriber++,
      email: clean,
      status: 'subscribed',
      source,
      createdAt: new Date().toISOString()
    });
  }
  writeLocalStore(store);
  return { email: clean, status: 'subscribed' };
}

export async function listSubscribers() {
  if (isDatabaseConfigured()) {
    return query(
      `SELECT id, email, status, source, created_at AS createdAt
       FROM newsletter_subscribers
       ORDER BY created_at DESC`
    );
  }
  return [...readLocalStore().subscribers].reverse();
}

export async function removeSubscriber(id) {
  if (isDatabaseConfigured()) {
    await query('DELETE FROM newsletter_subscribers WHERE id = ?', [Number(id)]);
    return true;
  }
  const store = readLocalStore();
  store.subscribers = store.subscribers.filter((s) => Number(s.id) !== Number(id));
  writeLocalStore(store);
  return true;
}

/* ==================== MEDIA LIBRARY ==================== */

export async function addMediaAsset({ filename, url, mimeType, sizeBytes, altText = '' }) {
  if (isDatabaseConfigured()) {
    const res = await query(
      `INSERT INTO media_assets (filename, url, mime_type, size_bytes, alt_text)
       VALUES (?, ?, ?, ?, ?)`,
      [filename, url, mimeType, sizeBytes, altText]
    );
    return { id: res.insertId, filename, url, mimeType, sizeBytes, altText, createdAt: new Date().toISOString() };
  }
  const store = readLocalStore();
  const asset = {
    id: store.nextIds.media++,
    filename,
    url,
    mimeType,
    sizeBytes,
    altText,
    createdAt: new Date().toISOString()
  };
  store.media.unshift(asset);
  writeLocalStore(store);
  return asset;
}

export async function listMediaAssets() {
  const builtin = [
    { id: 'builtin-1', filename: 'hero-doctor.webp', url: '/assets/images/hero-doctor.webp', mimeType: 'image/webp', sizeBytes: 156000, altText: 'Dr. Arasi Maran Hero', builtin: true },
    { id: 'builtin-2', filename: 'doctor-portrait.webp', url: '/assets/images/doctor-portrait.webp', mimeType: 'image/webp', sizeBytes: 109000, altText: 'Dr. Arasi Maran Portrait', builtin: true },
    { id: 'builtin-3', filename: 'apollo-logo.webp', url: '/assets/images/apollo-logo.webp', mimeType: 'image/webp', sizeBytes: 15000, altText: 'Apollo Hospitals Logo', builtin: true },
    { id: 'builtin-4', filename: 'kauvery-logo.webp', url: '/assets/images/kauvery-logo.webp', mimeType: 'image/webp', sizeBytes: 15000, altText: 'Kauvery Hospital Logo', builtin: true }
  ];

  if (isDatabaseConfigured()) {
    const rows = await query(
      'SELECT id, filename, url, mime_type AS mimeType, size_bytes AS sizeBytes, alt_text AS altText, created_at AS createdAt FROM media_assets ORDER BY created_at DESC'
    );
    return [...rows, ...builtin];
  }
  return [...readLocalStore().media, ...builtin];
}

/* ==================== DASHBOARD STATS ==================== */

export async function getDashboardStats() {
  const [appointments, subscribers, hospitals, seoMap] = await Promise.all([
    listAppointments(),
    listSubscribers(),
    getHospitals(),
    getAllPageSeo()
  ]);

  let overrideCount = 0;
  if (isDatabaseConfigured()) {
    const rows = await query('SELECT COUNT(*) AS cnt FROM page_content_overrides');
    overrideCount = Number(rows[0]?.cnt || 0);
  } else {
    const store = readLocalStore();
    for (const p of Object.values(store.overrides || {})) {
      overrideCount += Object.keys(p || {}).length;
    }
  }

  return {
    totalAppointments: appointments.length,
    pendingAppointments: appointments.filter((a) => a.status === 'pending').length,
    confirmedAppointments: appointments.filter((a) => a.status === 'confirmed').length,
    totalSubscribers: subscribers.filter((s) => s.status === 'subscribed').length,
    totalPages: PAGE_DEFINITIONS.length,
    activeHospitals: hospitals.filter((h) => h.isActive).length,
    customizedElements: overrideCount,
    configuredSeoPages: Object.keys(seoMap).length
  };
}
