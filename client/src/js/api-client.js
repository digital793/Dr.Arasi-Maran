/**
 * Frontend API client for Dr. Arasi Maran website.
 * Connects appointment booking, OPD availability, and newsletter forms
 * to the Express + MySQL backend (/api/*).
 */

const API_BASE = '/api';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : { message: await response.text() };

  if (!response.ok) {
    const error = new Error(data.message || `Request failed (${response.status})`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const DrMaranAPI = {
  /**
   * Fetch already-booked 30-min slots for a hospital & date (YYYY-MM-DD).
   * Returns an array like ['10:30', '11:00'].
   */
  async getBookedSlots(hospital, date) {
    if (!hospital || !date) return [];
    try {
      const params = new URLSearchParams({ hospital, date });
      const data = await request(`/appointments/availability?${params.toString()}`, {
        method: 'GET'
      });
      return Array.isArray(data.bookedSlots) ? data.bookedSlots : [];
    } catch {
      return [];
    }
  },

  /**
   * Submit an appointment or callback request to the backend.
   */
  async createAppointment(payload) {
    return request('/appointments', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  /**
   * Subscribe an email address to the Reboot Heart Health newsletter.
   */
  async subscribeNewsletter(email) {
    return request('/newsletter/subscribe', {
      method: 'POST',
      body: JSON.stringify({ email })
    });
  }
};

if (typeof window !== 'undefined') {
  window.DrMaranAPI = DrMaranAPI;
}
