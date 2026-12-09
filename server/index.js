import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import healthRoutes from './routes/health.js';
import appointmentRoutes from './routes/appointments.js';
import newsletterRoutes from './routes/newsletter.js';
import cmsRoutes from './routes/cms.js';
import adminRoutes from './routes/admin.js';
import { apiNotFoundHandler, errorHandler } from './middleware/errorHandler.js';
import { checkDatabaseHealth } from './config/db.js';
import {
  PAGE_DEFINITIONS,
  getHospitals,
  getPageOverrides,
  getPageSeo,
  getSiteSettings
} from './services/cmsStore.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const distDir = resolve(__dirname, '../dist');
const uploadsDir = resolve(__dirname, '../uploads');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const PAGE_SLUG_SET = new Set(PAGE_DEFINITIONS.map((p) => p.slug));

function escapeHtmlAttr(val) {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlText(val) {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function resolvePageSlugFromPath(reqPath) {
  const clean = reqPath.split('?')[0].replace(/\/+$/, '') || '/';
  if (clean === '/' || clean === '/index' || clean === '/index.html') return 'index';
  const candidate = clean.replace(/^\//, '').replace(/\.html$/i, '');
  return PAGE_SLUG_SET.has(candidate) ? candidate : null;
}

async function renderPublicPageWithSeo(filePath, pageSlug) {
  let html = await readFile(filePath, 'utf8');
  const [settings, seo, overrides, hospitals] = await Promise.all([
    getSiteSettings(),
    getPageSeo(pageSlug),
    getPageOverrides(pageSlug),
    getHospitals()
  ]);

  const fullTitle = settings.seoTitleSuffix && !seo.metaTitle.includes(settings.seoTitleSuffix)
    ? `${seo.metaTitle} ${settings.seoTitleSuffix}`.trim()
    : seo.metaTitle;

  if (/<title>[\s\S]*?<\/title>/i.test(html)) {
    html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlText(fullTitle)}</title>`);
  }

  // Remove existing description tag so the CMS-managed one is authoritative
  html = html.replace(/<meta\s+name=["']description["'][^>]*>\s*/gi, '');

  const siteBase = (settings.seoSiteUrl || '').replace(/\/+$/, '');
  const canonical = seo.canonicalUrl
    ? (seo.canonicalUrl.startsWith('http') ? seo.canonicalUrl : `${siteBase}${seo.canonicalUrl.startsWith('/') ? '' : '/'}${seo.canonicalUrl}`)
    : '';
  const ogImage = seo.ogImage || settings.seoDefaultOgImage || '';
  const absOgImage = ogImage && !ogImage.startsWith('http') && siteBase
    ? `${siteBase}${ogImage.startsWith('/') ? '' : '/'}${ogImage}`
    : ogImage;

  const headInject = [];
  if (seo.metaDescription) {
    headInject.push(`<meta name="description" content="${escapeHtmlAttr(seo.metaDescription)}">`);
  }
  if (seo.metaKeywords) {
    headInject.push(`<meta name="keywords" content="${escapeHtmlAttr(seo.metaKeywords)}">`);
  }
  if (seo.robots) {
    headInject.push(`<meta name="robots" content="${escapeHtmlAttr(seo.robots)}">`);
  }
  if (canonical) {
    headInject.push(`<link rel="canonical" href="${escapeHtmlAttr(canonical)}">`);
  }
  if (settings.seoFaviconUrl) {
    headInject.push(`<link rel="icon" href="${escapeHtmlAttr(settings.seoFaviconUrl)}">`);
  }

  headInject.push(`<meta property="og:type" content="website">`);
  headInject.push(`<meta property="og:title" content="${escapeHtmlAttr(seo.ogTitle || fullTitle)}">`);
  if (seo.ogDescription || seo.metaDescription) {
    headInject.push(`<meta property="og:description" content="${escapeHtmlAttr(seo.ogDescription || seo.metaDescription)}">`);
  }
  if (absOgImage) {
    headInject.push(`<meta property="og:image" content="${escapeHtmlAttr(absOgImage)}">`);
  }
  if (canonical) {
    headInject.push(`<meta property="og:url" content="${escapeHtmlAttr(canonical)}">`);
  }
  headInject.push(`<meta name="twitter:card" content="summary_large_image">`);

  if (settings.seoSchemaEnabled && pageSlug === 'index') {
    const ld = {
      '@context': 'https://schema.org',
      '@type': 'Physician',
      name: settings.doctorName || 'Dr. Arasi Maran',
      description: seo.metaDescription || '',
      medicalSpecialty: 'Interventional Cardiology',
      url: siteBase || undefined,
      telephone: settings.headerPhone || undefined
    };
    headInject.push(`<script type="application/ld+json">${JSON.stringify(ld).replace(/<\//g, '<\\/')}</script>`);
  }

  if (seo.structuredData) {
    headInject.push(`<script type="application/ld+json">${seo.structuredData.replace(/<\//g, '<\\/')}</script>`);
  }

  if (settings.analyticsGa4Id) {
    const gaId = escapeHtmlAttr(settings.analyticsGa4Id);
    headInject.push(`<script async src="https://www.googletagmanager.com/gtag/js?id=${gaId}"></script>`);
    headInject.push(`<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}');</script>`);
  }

  const bootstrap = { pageSlug, settings, seo, overrides, hospitals };
  headInject.push(
    `<script>window.__CMS_BOOTSTRAP__=${JSON.stringify(bootstrap).replace(/<\//g, '<\\/')};</script>`
  );

  if (settings.customHeadHtml) {
    headInject.push(settings.customHeadHtml);
  }

  return html.replace('</head>', `${headInject.join('\n')}\n</head>`);
}

app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: false
  })
);

if (process.env.CORS_ORIGIN) {
  app.use(
    cors({
      origin: process.env.CORS_ORIGIN.split(',').map((s) => s.trim()),
      credentials: true
    })
  );
} else {
  app.use(cors());
}

app.use((req, res, next) => {
  if (req.originalUrl === '/api/admin/media') {
    return next();
  }
  return express.json({ limit: '512kb' })(req, res, next);
});

// Serve uploaded media assets
app.use('/uploads', express.static(uploadsDir));

// API Routes
app.use('/api/health', healthRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/newsletter', newsletterRoutes);
app.use('/api/cms', cmsRoutes);
app.use('/api/admin', adminRoutes);
app.use(apiNotFoundHandler);

// Auto-build frontend if dist/ is missing (e.g. hosts that skip build command)
if (!existsSync(distDir) && process.env.SKIP_AUTO_BUILD !== 'true') {
  try {
    console.log('dist/ not found — running Vite build automatically...');
    const { build } = await import('vite');
    await build({ configFile: resolve(__dirname, '../vite.config.js') });
  } catch (err) {
    console.error('Auto Vite build failed:', err.message);
  }
}

// Serve built Vite multi-page frontend in production (or when dist/ exists)
if (existsSync(distDir)) {
  // Server-side SEO + CMS bootstrap injection for public HTML pages
  app.get('*', async (req, res, next) => {
    const slug = resolvePageSlugFromPath(req.path);
    if (!slug) return next();

    const filePath = resolve(distDir, `${slug}.html`);
    if (!existsSync(filePath)) return next();

    try {
      const rendered = await renderPublicPageWithSeo(filePath, slug);
      res.type('html').send(rendered);
    } catch (err) {
      next(err);
    }
  });

  app.use(
    express.static(distDir, {
      extensions: ['html']
    })
  );

  app.use((req, res) => {
    res.status(404).sendFile(resolve(distDir, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res.json({
      message: 'Dr. Arasi Maran API server is running. Run "npm run build" to serve the frontend from /dist, or use "npm run dev" for development.'
    });
  });
}

app.use(errorHandler);

app.listen(PORT, async () => {
  const db = await checkDatabaseHealth();
  console.log(`Server listening on http://localhost:${PORT} (storage: ${db.mode})`);
});
