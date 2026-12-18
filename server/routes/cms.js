import { Router } from 'express';
import {
  PAGE_DEFINITIONS,
  getHospitals,
  getPageOverrides,
  getPageSeo,
  getSiteSettings,
  sanitizePublicSettings
} from '../services/cmsStore.js';

const router = Router();
const VALID_SLUGS = new Set(PAGE_DEFINITIONS.map((p) => p.slug));

/**
 * GET /api/cms/public?page=index
 * Returns public site settings, page SEO metadata, hospital OPD config,
 * and visual CMS overrides for the requested page.
 */
router.get('/public', async (req, res, next) => {
  try {
    const rawPage = String(req.query.page || 'index').replace(/\.html$/i, '').trim() || 'index';
    const pageSlug = VALID_SLUGS.has(rawPage) ? rawPage : 'index';

    const [settings, seo, overrides, hospitals] = await Promise.all([
      getSiteSettings(),
      getPageSeo(pageSlug),
      getPageOverrides(pageSlug),
      getHospitals()
    ]);

    res.json({
      success: true,
      pageSlug,
      settings: sanitizePublicSettings(settings),
      seo,
      overrides,
      hospitals
    });
  } catch (err) {
    next(err);
  }
});

export default router;
