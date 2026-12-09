import 'dotenv/config';
import { isDatabaseConfigured, query, getPool } from '../config/db.js';
import {
  DEFAULT_SITE_SETTINGS,
  PAGE_DEFINITIONS
} from '../services/cmsStore.js';

async function seed() {
  if (!isDatabaseConfigured()) {
    console.error('MySQL is not configured in .env');
    process.exit(1);
  }

  // 1. Populate default site_settings (only insert missing keys so existing edits stay intact)
  for (const [key, val] of Object.entries(DEFAULT_SITE_SETTINGS)) {
    await query(
      `INSERT IGNORE INTO site_settings (setting_key, setting_value)
       VALUES (?, ?)`,
      [key, JSON.stringify(val)]
    );
  }
  console.log(`Seeded site_settings (${Object.keys(DEFAULT_SITE_SETTINGS).length} keys checked).`);

  // 2. Populate default page_seo rows for all 7 pages
  for (const p of PAGE_DEFINITIONS) {
    const canonical = p.slug === 'index' ? '/' : `/${p.slug}.html`;
    await query(
      `INSERT IGNORE INTO page_seo
        (page_slug, meta_title, meta_description, meta_keywords, canonical_url, og_title, og_description, og_image, robots, structured_data)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        p.slug,
        p.defaultTitle,
        p.defaultDescription,
        'interventional cardiologist chennai, dr arasi maran, angioplasty, heart health',
        canonical,
        p.defaultTitle,
        p.defaultDescription,
        '/assets/images/doctor-portrait.webp',
        'index, follow',
        ''
      ]
    );
  }
  console.log(`Seeded page_seo (${PAGE_DEFINITIONS.length} pages checked).`);

  // 3. Populate sample appointments if table is empty
  const existingAppts = await query('SELECT COUNT(*) AS cnt FROM appointments');
  if (Number(existingAppts[0]?.cnt || 0) === 0) {
    const sampleAppointments = [
      [
        'AM-104A21',
        'apollo',
        'Ramesh Krishnan',
        '+91 98401 22334',
        'ramesh.k@example.com',
        'new',
        'First consultation',
        '2026-12-14',
        '10:00',
        'Morning',
        0,
        'Mild chest tightness while climbing stairs for the past 2 weeks.',
        'pending'
      ],
      [
        'AM-208B45',
        'kaveri',
        'Lakshmi Narayanan',
        '+91 98409 55112',
        'lakshmi.n@example.com',
        'returning',
        'Follow-up visit',
        '2026-12-16',
        '15:30',
        'Afternoon',
        0,
        'Post-angioplasty 6-month follow-up with latest echo report.',
        'confirmed'
      ],
      [
        'AM-319C77',
        'general',
        'Suresh Babu',
        '+91 94440 88991',
        'suresh.babu@example.com',
        'new',
        'Second opinion',
        null,
        null,
        'Anytime',
        1,
        'Seeking second opinion on recent angiogram recommending bypass vs complex stenting.',
        'pending'
      ],
      [
        'AM-412D09',
        'apollo',
        'Meenakshi Sundaram',
        '+91 97908 11223',
        null,
        'returning',
        'Follow-up visit',
        '2026-12-11',
        '11:30',
        'Morning',
        0,
        'Routine BP and lipid profile review.',
        'completed'
      ]
    ];

    for (const row of sampleAppointments) {
      await query(
        `INSERT INTO appointments
          (reference_code, hospital_slug, patient_name, phone, email, patient_type, reason, preferred_date, preferred_time, preferred_call_window, is_flexible, message, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        row
      );
    }
    console.log('Seeded 4 sample appointments.');
  } else {
    console.log('Appointments table already has data; skipping sample appointments.');
  }

  // 4. Populate sample newsletter subscribers
  const sampleSubscribers = [
    'anitha.raj@example.com',
    'karthik.vel@example.com',
    'priya.menon@example.com'
  ];
  for (const email of sampleSubscribers) {
    await query(
      `INSERT IGNORE INTO newsletter_subscribers (email, status, source) VALUES (?, 'subscribed', 'seed')`,
      [email]
    );
  }
  console.log('Seeded sample newsletter subscribers.');

  // 5. Populate starter podcast_episodes and blog_posts
  const epCount = await query('SELECT COUNT(*) AS cnt FROM podcast_episodes');
  if (Number(epCount[0]?.cnt || 0) === 0) {
    await query(
      `INSERT INTO podcast_episodes (slug, title, guest_name, duration_label, is_featured)
       VALUES
         ('recognizing-early-heart-warning-signs', 'Recognizing Early Heart Warning Signs Before an Emergency', 'Dr. Arasi Maran', '24 min', 1),
         ('womens-heart-health-and-atypical-symptoms', 'Women & Heart Health: Why Symptoms Look Different', 'Dr. Arasi Maran', '28 min', 0),
         ('stents-vs-bypass-in-complex-blockages', 'Modern Angioplasty vs Bypass for Complex Blockages', 'Dr. Arasi Maran', '31 min', 0)`
    );
    console.log('Seeded 3 sample podcast episodes.');
  }

  const blogCount = await query('SELECT COUNT(*) AS cnt FROM blog_posts');
  if (Number(blogCount[0]?.cnt || 0) === 0) {
    await query(
      `INSERT INTO blog_posts (slug, title, category, excerpt, is_published, published_at)
       VALUES
         ('understanding-cto-angioplasty', 'Understanding Chronic Total Occlusion (CTO) Angioplasty', 'Complex PCI', 'How modern imaging and specialized guidewires open 100% blocked heart arteries without open-heart surgery.', 1, CURRENT_TIMESTAMP),
         ('protecting-your-heart-in-your-40s', 'Preventive Heart Checks Every Adult in Chennai Should Know', 'Prevention', 'Key metabolic, blood pressure, and lipid markers to track before symptoms appear.', 1, CURRENT_TIMESTAMP)`
    );
    console.log('Seeded 2 sample blog posts.');
  }

  const pool = getPool();
  if (pool) await pool.end();
  console.log('Database population complete!');
}

seed().catch((err) => {
  console.error('Failed to populate database:', err.message);
  process.exit(1);
});
