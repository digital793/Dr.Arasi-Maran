import { Router } from 'express';
import { checkDatabaseHealth } from '../config/db.js';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const db = await checkDatabaseHealth();
    res.json({
      status: 'ok',
      service: 'dr-arasi-maran-api',
      timestamp: new Date().toISOString(),
      database: db
    });
  } catch (err) {
    next(err);
  }
});

export default router;
