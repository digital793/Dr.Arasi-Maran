import express, { Router } from 'express';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import { checkDatabaseHealth } from '../config/db.js';
import {
  authenticateAdminCredentials,
  clearAdminSessionCookie,
  getAdminFromRequest,
  requireAdminAuth,
  setAdminSessionCookie,
  signSessionToken
} from '../middleware/adminAuth.js';
import {
  PAGE_DEFINITIONS,
  addMediaAsset,
  clearPageOverrides,
  deleteAppointmentRecord,
  getAllPageSeo,
  getDashboardStats,
  getHospitals,
  getPageOverrides,
  getSiteSettings,
  listAppointments,
  listMediaAssets,
  listSubscribers,
  removeSubscriber,
  savePageOverrides,
  updateAppointmentStatus,
  updateHospital,
  updatePageSeo,
  updateSiteSettings
} from '../services/cmsStore.js';
import {
  getGitIntegrationStatus,
  savePageChangesToSourceAndGit
} from '../services/sourceGitService.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = resolve(__dirname, '../../uploads');

const MIME_EXT = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/svg+xml': 'svg'
};

const router = Router();

/* -------------------- AUTHENTICATION -------------------- */

router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body || {};
    const user = await authenticateAdminCredentials(username, password);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password.'
      });
    }

    const token = signSessionToken({
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      role: user.role
    });
    setAdminSessionCookie(req, res, token);

    return res.json({
      success: true,
      user
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (_req, res) => {
  clearAdminSessionCookie(res);
  res.json({ success: true });
});

router.get('/me', (req, res) => {
  const session = getAdminFromRequest(req);
  if (!session) {
    return res.status(401).json({ success: false, authenticated: false });
  }
  return res.json({
    success: true,
    authenticated: true,
    user: {
      id: session.id,
      username: session.username,
      displayName: session.displayName,
      role: session.role
    }
  });
});

// Protect all routes below
router.use(requireAdminAuth);

/* -------------------- OVERVIEW -------------------- */

router.get('/overview', async (_req, res, next) => {
  try {
    const [stats, recentAppointments, db] = await Promise.all([
      getDashboardStats(),
      listAppointments(),
      checkDatabaseHealth()
    ]);

    res.json({
      success: true,
      stats,
      recentAppointments: recentAppointments.slice(0, 8),
      database: db
    });
  } catch (err) {
    next(err);
  }
});

/* -------------------- GLOBAL SITE SETTINGS -------------------- */

function maskSettingsForAdmin(settings) {
  return {
    ...settings,
    hasGithubToken: Boolean(settings?.githubToken),
    githubToken: settings?.githubToken ? '••••••••' : ''
  };
}

router.get('/settings', async (_req, res, next) => {
  try {
    const settings = await getSiteSettings();
    res.json({ success: true, settings: maskSettingsForAdmin(settings) });
  } catch (err) {
    next(err);
  }
});

router.put('/settings', async (req, res, next) => {
  try {
    const settings = await updateSiteSettings(req.body || {});
    res.json({ success: true, settings: maskSettingsForAdmin(settings) });
  } catch (err) {
    next(err);
  }
});

/* -------------------- SEO SETTINGS -------------------- */

router.get('/seo', async (_req, res, next) => {
  try {
    const seo = await getAllPageSeo();
    res.json({ success: true, pages: PAGE_DEFINITIONS, seo });
  } catch (err) {
    next(err);
  }
});

router.put('/seo/:slug', async (req, res, next) => {
  try {
    const updated = await updatePageSeo(req.params.slug, req.body || {});
    res.json({ success: true, seo: updated });
  } catch (err) {
    next(err);
  }
});

/* -------------------- VISUAL CMS PAGES -------------------- */

router.get('/pages', async (_req, res, next) => {
  try {
    const result = await Promise.all(
      PAGE_DEFINITIONS.map(async (p) => {
        const overrides = await getPageOverrides(p.slug);
        return {
          ...p,
          overrideCount: Object.keys(overrides).length
        };
      })
    );
    res.json({ success: true, pages: result });
  } catch (err) {
    next(err);
  }
});

router.get('/pages/:slug', async (req, res, next) => {
  try {
    const overrides = await getPageOverrides(req.params.slug);
    res.json({ success: true, pageSlug: req.params.slug, overrides });
  } catch (err) {
    next(err);
  }
});

router.put('/pages/:slug', async (req, res, next) => {
  try {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const overrides = await savePageOverrides(req.params.slug, items);
    res.json({ success: true, pageSlug: req.params.slug, overrides });
  } catch (err) {
    next(err);
  }
});

router.delete('/pages/:slug', async (req, res, next) => {
  try {
    await clearPageOverrides(req.params.slug);
    res.json({ success: true, pageSlug: req.params.slug, overrides: {} });
  } catch (err) {
    next(err);
  }
});

/* -------------------- SOURCE HTML & GIT SYNC -------------------- */

router.get('/git/status', async (_req, res, next) => {
  try {
    const git = await getGitIntegrationStatus();
    res.json({ success: true, git });
  } catch (err) {
    next(err);
  }
});

router.put('/pages/:slug/source', async (req, res, next) => {
  try {
    const pageSlug = req.params.slug;
    const {
      items = [],
      codeEdits = [],
      customSections = [],
      rebuild = true,
      commitToGit = false,
      pushToRemote = false,
      commitMessage = ''
    } = req.body || {};

    const overrides = await savePageOverrides(pageSlug, Array.isArray(items) ? items : []);
    const report = await savePageChangesToSourceAndGit(pageSlug, {
      codeEdits: Array.isArray(codeEdits) ? codeEdits : [],
      customSections: Array.isArray(customSections) ? customSections : [],
      rebuild: Boolean(rebuild),
      commitToGit: Boolean(commitToGit),
      pushToRemote: Boolean(pushToRemote),
      commitMessage: String(commitMessage || '')
    });

    res.json({
      success: true,
      pageSlug,
      overrides,
      report
    });
  } catch (err) {
    next(err);
  }
});

/* -------------------- HOSPITALS & OPD -------------------- */

router.get('/hospitals', async (_req, res, next) => {
  try {
    const hospitals = await getHospitals();
    res.json({ success: true, hospitals });
  } catch (err) {
    next(err);
  }
});

router.put('/hospitals/:slug', async (req, res, next) => {
  try {
    const hospital = await updateHospital(req.params.slug, req.body || {});
    res.json({ success: true, hospital });
  } catch (err) {
    next(err);
  }
});

/* -------------------- APPOINTMENTS -------------------- */

router.get('/appointments', async (req, res, next) => {
  try {
    const appointments = await listAppointments({
      status: req.query.status,
      hospital: req.query.hospital,
      search: req.query.search
    });
    res.json({ success: true, appointments });
  } catch (err) {
    next(err);
  }
});

router.patch('/appointments/:id', async (req, res, next) => {
  try {
    const updated = await updateAppointmentStatus(req.params.id, {
      status: req.body?.status,
      adminNotes: req.body?.adminNotes
    });
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Appointment not found.' });
    }
    res.json({ success: true, appointment: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/appointments/:id', async (req, res, next) => {
  try {
    const deleted = await deleteAppointmentRecord(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Appointment not found.' });
    }
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

/* -------------------- NEWSLETTER SUBSCRIBERS -------------------- */

router.get('/subscribers', async (_req, res, next) => {
  try {
    const subscribers = await listSubscribers();
    res.json({ success: true, subscribers });
  } catch (err) {
    next(err);
  }
});

router.delete('/subscribers/:id', async (req, res, next) => {
  try {
    await removeSubscriber(req.params.id);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

/* -------------------- MEDIA LIBRARY & UPLOAD -------------------- */

router.get('/media', async (_req, res, next) => {
  try {
    const media = await listMediaAssets();
    res.json({ success: true, media });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/media',
  express.json({ limit: '8mb' }),
  async (req, res, next) => {
    try {
      const { filename = 'upload', dataUrl, altText = '' } = req.body || {};
      if (!dataUrl || typeof dataUrl !== 'string') {
        return res.status(400).json({ success: false, message: 'Image dataUrl is required.' });
      }

      const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/);
      if (!match) {
        return res.status(400).json({ success: false, message: 'Invalid image data format.' });
      }

      const mimeType = match[1];
      const ext = MIME_EXT[mimeType];
      if (!ext) {
        return res.status(400).json({
          success: false,
          message: 'Unsupported image type. Use PNG, JPG, WEBP, GIF, or SVG.'
        });
      }

      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length > 5 * 1024 * 1024) {
        return res.status(413).json({
          success: false,
          message: 'Image must be 5 MB or smaller.'
        });
      }

      if (!existsSync(UPLOADS_DIR)) {
        mkdirSync(UPLOADS_DIR, { recursive: true });
      }

      const safeBase = String(filename)
        .replace(/\.[^.]+$/, '')
        .replace(/[^a-zA-Z0-9-_]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 48) || 'media';
      const storedName = `${safeBase}-${crypto.randomBytes(4).toString('hex')}.${ext}`;

      writeFileSync(resolve(UPLOADS_DIR, storedName), buffer);

      const asset = await addMediaAsset({
        filename: storedName,
        url: `/uploads/${storedName}`,
        mimeType,
        sizeBytes: buffer.length,
        altText: String(altText).slice(0, 255)
      });

      res.status(201).json({ success: true, asset });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
