import { Router } from 'express';
import { isDatabaseConfigured } from '../config/db.js';
import {
  createAppointmentRecord,
  getBookedSlots,
  listAppointments
} from '../services/cmsStore.js';

const router = Router();
const VALID_HOSPITALS = new Set(['apollo', 'kaveri', 'general']);

function normalizePatientType(raw) {
  const s = String(raw || '').toLowerCase();
  return s.includes('return') ? 'returning' : 'new';
}

router.get('/availability', async (req, res, next) => {
  try {
    const hospital = String(req.query.hospital || '').trim().toLowerCase();
    const date = String(req.query.date || '').trim();

    if (!VALID_HOSPITALS.has(hospital) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({
        success: false,
        message: 'Valid hospital and date (YYYY-MM-DD) are required.'
      });
    }

    const bookedSlots = await getBookedSlots(hospital, date);
    return res.json({
      success: true,
      hospital,
      date,
      bookedSlots
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const body = req.body || {};

    if (body.company) {
      return res.status(200).json({
        success: true,
        referenceCode: 'AM-SPAM',
        message: 'Appointment request received.'
      });
    }

    const hospital = String(body.hospital || 'apollo').trim().toLowerCase();
    const name = String(body.name || '').trim();
    const phone = String(body.phone || '').trim();
    const email = body.email ? String(body.email).trim() : null;
    const patientType = normalizePatientType(body.patient || body.patientType);
    const reason = String(body.reason || 'First consultation').trim().slice(0, 120);
    const date = body.date && /^\d{4}-\d{2}-\d{2}$/.test(String(body.date)) ? String(body.date) : null;
    const time = body.time && /^\d{2}:\d{2}$/.test(String(body.time)) ? String(body.time) : null;
    const callWindow = body.callWindow ? String(body.callWindow).trim().slice(0, 64) : null;
    const flexible = Boolean(body.flexible);
    const message = body.message ? String(body.message).trim().slice(0, 2000) : null;
    const consent = body.consent !== false;

    if (!VALID_HOSPITALS.has(hospital)) {
      return res.status(400).json({ success: false, message: 'Please choose a valid hospital.' });
    }
    if (name.length < 2) {
      return res.status(400).json({ success: false, message: 'Please enter the patient full name.' });
    }
    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length < 7 || phoneDigits.length > 15) {
      return res.status(400).json({ success: false, message: 'Please enter a valid phone number.' });
    }
    if (email && !/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }
    if (!consent) {
      return res.status(400).json({ success: false, message: 'Consent is required to submit this request.' });
    }

    const record = await createAppointmentRecord({
      hospitalSlug: hospital,
      patientName: name,
      phone,
      email,
      patientType,
      reason,
      preferredDate: date,
      preferredTime: time,
      preferredCallWindow: callWindow,
      isFlexible: flexible,
      message,
      consentGiven: consent
    });

    return res.status(201).json({
      success: true,
      referenceCode: record.referenceCode,
      message: 'Appointment request received.',
      storage: isDatabaseConfigured() ? 'mysql' : 'local'
    });
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const adminKey = process.env.ADMIN_API_KEY;
    if (!adminKey || req.get('x-admin-key') !== adminKey) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized. Configure ADMIN_API_KEY and pass x-admin-key header.'
      });
    }

    const appointments = await listAppointments();
    return res.json({ success: true, appointments });
  } catch (err) {
    next(err);
  }
});

export default router;
