import { Router } from 'express';
import { isDatabaseConfigured } from '../config/db.js';
import { subscribeEmail } from '../services/cmsStore.js';

const router = Router();

router.post('/subscribe', async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address.'
      });
    }

    await subscribeEmail(email, 'website');

    return res.status(201).json({
      success: true,
      message: 'You are on the list.',
      storage: isDatabaseConfigured() ? 'mysql' : 'local'
    });
  } catch (err) {
    next(err);
  }
});

export default router;
