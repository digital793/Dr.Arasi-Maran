/**
 * Dr. Arasi Maran — Admin Dashboard & Webflow-style Visual CMS
 */

const state = {
  user: null,
  pages: [],
  settings: {},
  seo: {},
  hospitals: [],
  appointments: [],
  subscribers: [],
  media: [],
  activeTab: 'overview',
  activeSeoSlug: 'index',
  editor: {
    pageSlug: 'index',
    mode: 'edit',
    viewport: 'desktop',
    tree: [],
    overrides: {},
    dirtyKeys: new Set(),
    collapsedSections: new Set(),
    allCollapsed: false,
    treeMode: 'all',
    selected: null
  }
};

const $ = (id) => document.getElementById(id);

function toast(message, type = 'ok') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  $('toastContainer').appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

async function api(path, options = {}) {
  const res = await fetch(`/api/admin${path}`, {
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data;
}

/* ==================== AUTHENTICATION ==================== */

async function checkSession() {
  try {
    const data = await api('/me', { method: 'GET' });
    state.user = data.user;
    showAdminShell();
  } catch {
    $('authGate').hidden = false;
    $('adminShell').hidden = true;
  }
}

$('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = e.target.querySelector('button[type="submit"]');
  $('loginError').textContent = '';
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Signing in...';
  }
  try {
    const data = await api('/login', {
      method: 'POST',
      body: JSON.stringify({
        username: $('loginUser').value.trim(),
        password: $('loginPass').value
      })
    });
    state.user = data.user;
    await showAdminShell();
  } catch (err) {
    $('loginError').textContent = err.message;
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Sign In';
    }
  }
});

$('logoutBtn').addEventListener('click', async () => {
  await api('/logout', { method: 'POST' }).catch(() => {});
  state.user = null;
  $('adminShell').hidden = true;
  $('authGate').hidden = false;
});

async function showAdminShell() {
  $('authGate').hidden = true;
  $('adminShell').hidden = false;
  await Promise.all([
    loadOverview(),
    loadSettings(),
    loadSeo(),
    loadPagesList(),
    loadHospitals(),
    loadAppointments(),
    loadSubscribers(),
    loadMedia()
  ]);
  initEditorIframe();
}

/* ==================== TAB NAVIGATION ==================== */

function switchTab(tabName) {
  state.activeTab = tabName;
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });
  document.querySelectorAll('.tab-panel').forEach((panel) => {
    panel.classList.toggle('active', panel.id === `tab-${tabName}`);
  });
  // Give the Visual Page Editor maximum canvas width automatically
  $('adminShell').classList.toggle('sidebar-slim', tabName === 'editor');
  if (tabName === 'editor') {
    requestAnimationFrame(updateCanvasFit);
  }
}

$('sidebarToggleBtn').addEventListener('click', () => {
  $('adminShell').classList.toggle('sidebar-slim');
  if (state.activeTab === 'editor') {
    setTimeout(updateCanvasFit, 200);
  }
});

document.querySelectorAll('.nav-item').forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});
document.querySelectorAll('[data-goto]').forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.goto));
});

/* ==================== OVERVIEW ==================== */

async function loadOverview() {
  const data = await api('/overview');
  const { stats, recentAppointments, database } = data;

  $('storageBadge').textContent = database.connected
    ? 'Storage: MySQL Connected'
    : 'Storage: Local Store (MySQL Ready)';

  const badge = $('navPendingBadge');
  badge.hidden = stats.pendingAppointments === 0;
  badge.textContent = String(stats.pendingAppointments);

  const kpis = [
    ['Total Appointments', stats.totalAppointments],
    ['Pending Callbacks', stats.pendingAppointments],
    ['Newsletter Subscribers', stats.totalSubscribers],
    ['Visual CMS Edits', stats.customizedElements],
    ['Managed Pages', stats.totalPages],
    ['Active Hospitals', stats.activeHospitals]
  ];
  $('kpiGrid').innerHTML = kpis
    .map(([label, val]) => `<div class="kpi-card"><small>${label}</small><strong>${val}</strong></div>`)
    .join('');

  $('recentAppointmentsWrap').innerHTML = renderAppointmentsTable(recentAppointments, true);
}

/* ==================== APPOINTMENTS ==================== */

async function loadAppointments() {
  const params = new URLSearchParams({
    status: $('apptStatusFilter').value,
    hospital: $('apptHospitalFilter').value,
    search: $('apptSearch').value.trim()
  });
  const data = await api(`/appointments?${params.toString()}`);
  state.appointments = data.appointments;
  $('appointmentsTableWrap').innerHTML = renderAppointmentsTable(state.appointments, false);
  bindAppointmentActions();
}

function renderAppointmentsTable(rows, compact) {
  if (!rows.length) {
    return '<p style="color:#64748b;font-size:13px;padding:12px 0;">No appointment requests yet.</p>';
  }
  return `
    <table>
      <thead>
        <tr>
          <th>Ref</th>
          <th>Patient</th>
          <th>Hospital &amp; Slot</th>
          <th>Reason</th>
          <th>Status</th>
          ${compact ? '' : '<th>Notes &amp; Actions</th>'}
        </tr>
      </thead>
      <tbody>
        ${rows.map((a) => `
          <tr>
            <td><code>${a.referenceCode}</code></td>
            <td>
              <strong>${escapeHtml(a.patientName)}</strong><br>
              <small>${escapeHtml(a.phone)}${a.email ? ' · ' + escapeHtml(a.email) : ''}</small>
            </td>
            <td>
              <strong>${escapeHtml(a.hospitalSlug)}</strong><br>
              <small>${a.preferredDate ? `${a.preferredDate} ${a.preferredTime || ''}` : (a.preferredCallWindow || 'Flexible')}</small>
            </td>
            <td>${escapeHtml(a.reason)}</td>
            <td><span class="status-chip status-${a.status}">${a.status}</span></td>
            ${compact ? '' : `
              <td style="min-width:250px;">
                <div style="display:flex;gap:6px;margin-bottom:6px;">
                  <select class="appt-status-sel" data-id="${a.id}">
                    ${['pending', 'confirmed', 'completed', 'cancelled']
                      .map((s) => `<option value="${s}" ${a.status === s ? 'selected' : ''}>${s}</option>`)
                      .join('')}
                  </select>
                  <button class="btn btn-danger btn-sm appt-del-btn" data-id="${a.id}" type="button">Delete</button>
                </div>
                <input type="text" class="appt-note-inp" data-id="${a.id}" value="${escapeHtml(a.adminNotes || '')}" placeholder="Coordinator notes...">
              </td>
            `}
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function bindAppointmentActions() {
  document.querySelectorAll('.appt-status-sel').forEach((sel) => {
    sel.addEventListener('change', async () => {
      try {
        await api(`/appointments/${sel.dataset.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ status: sel.value })
        });
        toast('Appointment status updated');
        loadAppointments();
        loadOverview();
      } catch (err) {
        toast(err.message, 'err');
      }
    });
  });

  document.querySelectorAll('.appt-note-inp').forEach((inp) => {
    inp.addEventListener('change', async () => {
      try {
        await api(`/appointments/${inp.dataset.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ adminNotes: inp.value })
        });
        toast('Coordinator note saved');
      } catch (err) {
        toast(err.message, 'err');
      }
    });
  });

  document.querySelectorAll('.appt-del-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('Delete this appointment record?')) return;
      await api(`/appointments/${btn.dataset.id}`, { method: 'DELETE' });
      toast('Appointment removed');
      loadAppointments();
      loadOverview();
    });
  });
}

$('apptSearch').addEventListener('input', loadAppointments);
$('apptStatusFilter').addEventListener('change', loadAppointments);
$('apptHospitalFilter').addEventListener('change', loadAppointments);

/* ==================== NEWSLETTER ==================== */

async function loadSubscribers() {
  const data = await api('/subscribers');
  state.subscribers = data.subscribers;
  if (!state.subscribers.length) {
    $('subscribersTableWrap').innerHTML = '<p style="color:#64748b;font-size:13px;">No subscribers yet.</p>';
    return;
  }
  $('subscribersTableWrap').innerHTML = `
    <table>
      <thead><tr><th>Email</th><th>Status</th><th>Source</th><th>Subscribed</th><th></th></tr></thead>
      <tbody>
        ${state.subscribers.map((s) => `
          <tr>
            <td><strong>${escapeHtml(s.email)}</strong></td>
            <td><span class="status-chip status-confirmed">${escapeHtml(s.status)}</span></td>
            <td>${escapeHtml(s.source || 'website')}</td>
            <td><small>${s.createdAt ? new Date(s.createdAt).toLocaleString() : ''}</small></td>
            <td><button class="btn btn-danger btn-sm sub-del" data-id="${s.id}" type="button">Remove</button></td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
  document.querySelectorAll('.sub-del').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await api(`/subscribers/${btn.dataset.id}`, { method: 'DELETE' });
      toast('Subscriber removed');
      loadSubscribers();
      loadOverview();
    });
  });
}

$('exportCsvBtn').addEventListener('click', () => {
  const rows = [['Email', 'Status', 'Source', 'CreatedAt']].concat(
    state.subscribers.map((s) => [s.email, s.status, s.source || 'website', s.createdAt || ''])
  );
  const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'newsletter-subscribers.csv';
  a.click();
});

/* ==================== GLOBAL SITE SETTINGS ==================== */

async function loadSettings() {
  const data = await api('/settings');
  state.settings = data.settings;
  const form = $('settingsForm');
  for (const el of form.elements) {
    if (!el.name) continue;
    if (el.type === 'checkbox') el.checked = Boolean(state.settings[el.name]);
    else el.value = state.settings[el.name] ?? '';
  }
}

$('settingsForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {};
  for (const el of e.target.elements) {
    if (!el.name) continue;
    payload[el.name] = el.type === 'checkbox' ? el.checked : el.value;
  }
  try {
    const data = await api('/settings', { method: 'PUT', body: JSON.stringify(payload) });
    state.settings = data.settings;
    toast('Global site settings saved');
    reloadEditorCanvas();
  } catch (err) {
    toast(err.message, 'err');
  }
});

/* ==================== HOSPITALS & OPD ==================== */

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const toTime = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
const toMinutes = (hhmm) => {
  const [h, m] = String(hhmm || '').split(':').map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
};
const clockLabel = (min) => {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'am' : 'pm'}`;
};

function dayPills(name, label, selected) {
  return `
    <div>
      <span style="display:block;font-size:12px;font-weight:600;margin-bottom:6px;">${label}</span>
      <div class="day-checks">
        ${WEEKDAYS.map((d, idx) => `
          <label class="day-pill">
            <input type="checkbox" name="${name}" value="${idx}" ${(selected || []).includes(idx) ? 'checked' : ''}>
            <span>${d}</span>
          </label>
        `).join('')}
      </div>
    </div>`;
}

async function loadHospitals() {
  const data = await api('/hospitals');
  state.hospitals = data.hospitals;
  $('hospitalsGrid').innerHTML = state.hospitals
    .map((h) => `
      <form class="card hosp-form" data-slug="${h.slug}">
        <div class="card-head">
          <h2>${escapeHtml(h.name)}</h2>
          <code>${h.slug}</code>
        </div>
        <div class="form-grid">
          <label><span>Hospital Name</span><input type="text" name="name" value="${escapeHtml(h.name)}"></label>
          <label><span>Address</span><input type="text" name="address" value="${escapeHtml(h.address)}"></label>
          ${h.slug === 'general'
            ? `<label><span>Hours Display</span><input type="text" name="opdHours" value="${escapeHtml(h.opdHours)}"></label>`
            : `<label><span>Clinic Starts</span><input type="time" name="opdStart" required value="${toTime(h.opdRanges?.[0]?.[0] ?? 540)}"></label>
          <label><span>Clinic Ends</span><input type="time" name="opdEnd" required value="${toTime(h.opdRanges?.at(-1)?.[1] ?? 780)}"></label>`}
          <label><span>Appointment Desk Phone</span><input type="text" name="phone" value="${escapeHtml(h.phone)}"></label>
          <label><span>WhatsApp Link</span><input type="url" name="whatsappUrl" value="${escapeHtml(h.whatsappUrl || '')}"></label>
          ${h.slug === 'general' ? '' : `
            ${dayPills('opdDays', 'Clinic Days', h.opdDays)}
            ${dayPills('appointmentDays', 'By-Appointment Days', h.appointmentDays)}
            <label class="check-row"><input type="checkbox" name="isActive" ${h.isActive ? 'checked' : ''}><span>Enabled on Booking Page</span></label>
          `}
          <button type="submit" class="btn btn-primary btn-sm">Save Hospital</button>
        </div>
      </form>
    `)
    .join('');

  document.querySelectorAll('.hosp-form').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const slug = form.dataset.slug;
      const fd = new FormData(form);
      const picked = (name) => [...form.querySelectorAll(`input[name="${name}"]:checked`)].map((c) => Number(c.value));
      const schedule = {};
      if (slug === 'general') {
        schedule.opdHours = fd.get('opdHours');
      } else {
        const start = toMinutes(fd.get('opdStart'));
        const end = toMinutes(fd.get('opdEnd'));
        if (start === null || end === null || end <= start) {
          toast('Clinic end time must be after the start time', 'err');
          return;
        }
        schedule.opdRanges = [[start, end]];
        schedule.opdHours = `${clockLabel(start)} – ${clockLabel(end)}`;
        schedule.opdDays = picked('opdDays');
        // a regular clinic day is never also "by appointment"
        schedule.appointmentDays = picked('appointmentDays').filter((d) => !schedule.opdDays.includes(d));
        schedule.isActive = form.querySelector('input[name="isActive"]').checked;
      }
      try {
        await api(`/hospitals/${slug}`, {
          method: 'PUT',
          body: JSON.stringify({
            name: fd.get('name'),
            address: fd.get('address'),
            phone: fd.get('phone'),
            whatsappUrl: fd.get('whatsappUrl'),
            ...schedule
          })
        });
        toast('Hospital & OPD settings updated');
        loadHospitals();
        reloadEditorCanvas();
      } catch (err) {
        toast(err.message, 'err');
      }
    });
  });
}

/* ==================== SEO MANAGER ==================== */

async function loadSeo() {
  const data = await api('/seo');
  state.pages = data.pages;
  state.seo = data.seo;
  renderSeoPageList();
  populateSeoForm(state.activeSeoSlug);
}

function renderSeoPageList() {
  $('seoPageList').innerHTML = state.pages
    .map((p) => `
      <button type="button" class="seo-page-btn ${p.slug === state.activeSeoSlug ? 'active' : ''}" data-slug="${p.slug}">
        <span>${escapeHtml(p.label)}</span>
        <small style="color:#94a3b8;">/${p.slug === 'index' ? '' : p.slug}</small>
      </button>
    `)
    .join('');

  document.querySelectorAll('.seo-page-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeSeoSlug = btn.dataset.slug;
      renderSeoPageList();
      populateSeoForm(state.activeSeoSlug);
    });
  });
}

function populateSeoForm(slug) {
  const s = state.seo[slug] || {};
  $('seoTitle').value = s.metaTitle || '';
  $('seoCanonical').value = s.canonicalUrl || '';
  $('seoDesc').value = s.metaDescription || '';
  $('seoKeywords').value = s.metaKeywords || '';
  $('seoRobots').value = s.robots || 'index, follow';
  $('seoOgTitle').value = s.ogTitle || '';
  $('seoOgImage').value = s.ogImage || '';
  $('seoOgDesc').value = s.ogDescription || '';
  $('seoJsonLd').value = s.structuredData || '';
  updateSerpPreview();
}

function updateSerpPreview() {
  const base = (state.settings.seoSiteUrl || 'https://drarasimaran.com').replace(/\/+$/, '');
  const can = $('seoCanonical').value.trim() || '/';
  const title = $('seoTitle').value.trim() || 'Page Title';
  const desc = $('seoDesc').value.trim() || 'Meta description preview will appear here...';
  $('serpUrl').textContent = can.startsWith('http') ? can : `${base}${can.startsWith('/') ? '' : '/'}${can}`;
  $('serpTitle').textContent = title;
  $('serpDesc').textContent = desc;
  $('seoTitleCount').textContent = `(${title.length}/60 chars)`;
  $('seoDescCount').textContent = `(${desc.length}/160 chars)`;
}

['seoTitle', 'seoDesc', 'seoCanonical'].forEach((id) => {
  $(id).addEventListener('input', updateSerpPreview);
});

$('seoForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const data = await api(`/seo/${state.activeSeoSlug}`, {
      method: 'PUT',
      body: JSON.stringify({
        metaTitle: $('seoTitle').value,
        canonicalUrl: $('seoCanonical').value,
        metaDescription: $('seoDesc').value,
        metaKeywords: $('seoKeywords').value,
        robots: $('seoRobots').value,
        ogTitle: $('seoOgTitle').value,
        ogImage: $('seoOgImage').value,
        ogDescription: $('seoOgDesc').value,
        structuredData: $('seoJsonLd').value
      })
    });
    state.seo[state.activeSeoSlug] = data.seo;
    toast('SEO settings saved');
    syncQuickSeoForm();
  } catch (err) {
    toast(err.message, 'err');
  }
});

/* ==================== MEDIA LIBRARY ==================== */

async function loadMedia() {
  const data = await api('/media');
  state.media = data.media;
  $('mediaGrid').innerHTML = state.media
    .map((m) => `
      <div class="media-card">
        <div class="media-thumb"><img src="${escapeHtml(m.url)}" alt="${escapeHtml(m.altText || m.filename)}"></div>
        <div class="media-meta">
          <strong title="${escapeHtml(m.filename)}">${escapeHtml(m.filename)}</strong>
          <small>${m.builtin ? 'Built-in asset' : 'Uploaded'} · ${Math.round((m.sizeBytes || 0) / 1024)} KB</small>
          <button type="button" class="btn btn-secondary btn-sm copy-media-btn" data-url="${escapeHtml(m.url)}">Copy URL</button>
        </div>
      </div>
    `)
    .join('');

  document.querySelectorAll('.copy-media-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigator.clipboard?.writeText(btn.dataset.url);
      toast(`Copied ${btn.dataset.url}`);
    });
  });
}

async function uploadImageFile(file) {
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
  const data = await api('/media', {
    method: 'POST',
    body: JSON.stringify({
      filename: file.name,
      dataUrl,
      altText: file.name.replace(/\.[^.]+$/, '')
    })
  });
  await loadMedia();
  toast('Image uploaded to Media Library');
  return data.asset;
}

$('mediaLibraryUpload').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    await uploadImageFile(file);
  } catch (err) {
    toast(err.message, 'err');
  } finally {
    e.target.value = '';
  }
});

/* ==================== WEBFLOW-STYLE VISUAL PAGE EDITOR ==================== */

async function loadPagesList() {
  const data = await api('/pages');
  state.pages = data.pages;
  $('wfPageSelect').innerHTML = state.pages
    .map((p) => `<option value="${p.slug}">${escapeHtml(p.label)} (${p.file})</option>`)
    .join('');
}

function initEditorIframe() {
  loadEditorPage(state.editor.pageSlug);
}

function reloadEditorCanvas() {
  const iframe = $('wfIframe');
  const slug = state.editor.pageSlug;
  iframe.src = `/${slug}.html?cmsEditor=1&t=${Date.now()}`;
}

async function loadEditorPage(slug) {
  state.editor.pageSlug = slug;
  state.editor.dirtyKeys.clear();
  state.editor.collapsedSections.clear();
  state.editor.selected = null;
  $('wfCollapseAllBtn').textContent = 'Collapse all';
  $('wfEmptySelection').hidden = false;
  $('wfInspectorForm').hidden = true;
  $('wfCodeEmpty').hidden = false;
  $('wfCodeForm').hidden = true;
  $('wfOpenLiveLink').href = `/${slug}.html`;
  setEditorDirty(false);

  const data = await api(`/pages/${slug}`);
  state.editor.overrides = data.overrides || {};
  syncQuickSeoForm();
  renderChangesList();
  reloadEditorCanvas();
}

function setEditorDirty(isDirty) {
  const el = $('wfDirtyState');
  el.textContent = isDirty ? 'Unsaved visual edits' : 'All changes saved';
  el.classList.toggle('dirty', isDirty);
}

$('wfPageSelect').addEventListener('change', (e) => {
  if (state.editor.dirtyKeys.size > 0 && !confirm('Discard unsaved edits on this page?')) {
    e.target.value = state.editor.pageSlug;
    return;
  }
  loadEditorPage(e.target.value);
});

const VIEWPORT_WIDTHS = { desktop: 1360, tablet: 768, mobile: 390 };

function updateCanvasFit() {
  const wrap = $('wfCanvasWrap');
  const stage = $('wfCanvasStage');
  const frame = $('wfCanvasFrame');
  if (!wrap || !stage || !frame || state.activeTab !== 'editor') return;

  const targetW = VIEWPORT_WIDTHS[state.editor.viewport] || 1360;
  const availW = Math.max(300, wrap.clientWidth - 28);
  const availH = Math.max(360, wrap.clientHeight - 28);
  const scale = Math.min(1, availW / targetW);
  const unscaledH = Math.round(availH / scale);

  frame.style.width = `${targetW}px`;
  frame.style.height = `${unscaledH}px`;
  frame.style.transform = `scale(${scale})`;

  stage.style.width = `${Math.round(targetW * scale)}px`;
  stage.style.height = `${availH}px`;

  $('wfScaleBadge').textContent = `${targetW}px · ${Math.round(scale * 100)}%`;
}

if (typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(() => updateCanvasFit()).observe($('wfCanvasWrap'));
}

$('wfToggleLeftBtn').addEventListener('click', () => {
  const hidden = $('wfWorkspace').classList.toggle('hide-left');
  $('wfToggleLeftBtn').classList.toggle('active', !hidden);
  requestAnimationFrame(updateCanvasFit);
});

$('wfToggleRightBtn').addEventListener('click', () => {
  const hidden = $('wfWorkspace').classList.toggle('hide-right');
  $('wfToggleRightBtn').classList.toggle('active', !hidden);
  requestAnimationFrame(updateCanvasFit);
});

document.querySelectorAll('.wf-vp').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.wf-vp').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.editor.viewport = btn.dataset.vp;
    const frame = $('wfCanvasFrame');
    frame.classList.remove('vp-desktop', 'vp-tablet', 'vp-mobile');
    frame.classList.add(`vp-${btn.dataset.vp}`);
    updateCanvasFit();
  });
});

document.querySelectorAll('.wf-mode').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.wf-mode').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.editor.mode = btn.dataset.mode;
    $('wfIframe').contentWindow?.postMessage(
      { type: 'CMS_SET_MODE', mode: state.editor.mode },
      '*'
    );
  });
});

function switchRightTab(tabName) {
  document.querySelectorAll('.wf-tab').forEach((b) => b.classList.toggle('active', b.dataset.rtab === tabName));
  document.querySelectorAll('.wf-rtab').forEach((p) => {
    p.classList.toggle('active', p.id === `rtab-${tabName}`);
  });
  $('wfWorkspace').classList.toggle('wide-code', tabName === 'code');
  requestAnimationFrame(updateCanvasFit);
}

document.querySelectorAll('.wf-tab').forEach((btn) => {
  btn.addEventListener('click', () => switchRightTab(btn.dataset.rtab));
});

document.querySelectorAll('.tree-mode-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tree-mode-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.editor.treeMode = btn.dataset.treeMode || 'all';
    renderNavigatorTree();
  });
});

function getTagBadgeClass(tagName, isContainer) {
  if (tagName === 'img') return 'tag-img';
  if (tagName === 'video') return 'tag-vid';
  if (tagName === 'svg') return 'tag-svg';
  if (tagName === 'a') return 'tag-link';
  if (isContainer || /^(div|article|section|ul|ol|figure|nav|form|table)$/.test(tagName)) return 'tag-div';
  return '';
}

function renderNavigatorTree() {
  const filter = $('wfTreeSearch').value.trim().toLowerCase();
  const mode = state.editor.treeMode || 'all';
  const tree = state.editor.tree || [];
  const selectedKey = state.editor.selected?.elementKey;

  $('wfNavigatorTree').innerHTML = tree
    .map((sec) => {
      const items = sec.items.filter((it) => {
        if (mode === 'content' && it.isContainer && !it.isLink && !it.isImage && !it.isVideo && it.tagName !== 'svg') {
          return false;
        }
        if (!filter) return true;
        return (
          it.label.toLowerCase().includes(filter) ||
          it.tagName.includes(filter) ||
          it.elementKey.toLowerCase().includes(filter)
        );
      });
      if (!items.length && !sec.isCustom && mode === 'content') return '';
      const isSecSelected = selectedKey === sec.secKey;
      const hasSelected = Boolean(
        isSecSelected || (selectedKey && items.some((it) => it.elementKey === selectedKey))
      );
      const isCollapsed = !filter && !hasSelected && state.editor.collapsedSections.has(sec.id);

      return `
        <div class="tree-sec ${isCollapsed ? 'collapsed' : ''} ${sec.isCustom ? 'tree-sec-custom' : ''}" data-sec="${escapeHtml(sec.id)}">
          <div class="tree-sec-row ${isSecSelected ? 'active-sec' : ''}">
            <button type="button" class="tree-sec-btn" data-sec-toggle="${escapeHtml(sec.id)}">
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
                <span class="tree-sec-caret">${isCollapsed ? '▸' : '▾'}</span>${escapeHtml(sec.label)}${sec.isCustom ? ' ✦' : ''}
              </span>
              <span style="color:#64748b;font-weight:500;">${items.length}</span>
            </button>
            <button type="button" class="tree-sec-act" data-sec-select="${escapeHtml(sec.id)}" title="Select section container">SEC</button>
            <button type="button" class="tree-sec-act" data-sec-code="${escapeHtml(sec.id)}" title="Edit section HTML/CSS code">&lt;/&gt;</button>
            <button type="button" class="tree-sec-act" data-sec-add="${escapeHtml(sec.id)}" title="Insert new custom section below">+</button>
          </div>
          <div class="tree-items">
            ${items.map((it) => {
              const depth = mode === 'content' ? 0 : (it.depth || 0);
              const badgeCls = getTagBadgeClass(it.tagName, it.isContainer);
              return `
              <button type="button" class="tree-el ${selectedKey === it.elementKey ? 'active' : ''}" style="--depth:${depth}" data-key="${escapeHtml(it.elementKey)}">
                <span class="tree-tag ${badgeCls}">${escapeHtml(it.tagName)}</span>
                <span class="tree-lbl">${escapeHtml(it.label)}</span>
                ${state.editor.overrides[it.elementKey] ? '<span class="mod-dot" title="Modified"></span>' : ''}
              </button>`;
            }).join('')}
          </div>
        </div>
      `;
    })
    .join('');

  document.querySelectorAll('[data-sec-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.secToggle;
      if (state.editor.collapsedSections.has(id)) {
        state.editor.collapsedSections.delete(id);
      } else {
        state.editor.collapsedSections.add(id);
      }
      renderNavigatorTree();
    });
  });

  document.querySelectorAll('[data-sec-select]').forEach((btn) => {
    btn.addEventListener('click', () => {
      $('wfIframe').contentWindow?.postMessage(
        { type: 'CMS_SELECT_SECTION', sectionId: btn.dataset.secSelect, openCode: false },
        '*'
      );
    });
  });

  document.querySelectorAll('[data-sec-code]').forEach((btn) => {
    btn.addEventListener('click', () => {
      $('wfIframe').contentWindow?.postMessage(
        { type: 'CMS_SELECT_SECTION', sectionId: btn.dataset.secCode, openCode: true },
        '*'
      );
    });
  });

  document.querySelectorAll('[data-sec-add]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openCustomSectionModal(btn.dataset.secAdd, 'after');
    });
  });

  document.querySelectorAll('.tree-el').forEach((btn) => {
    btn.addEventListener('click', () => {
      $('wfIframe').contentWindow?.postMessage(
        { type: 'CMS_SELECT_ELEMENT', elementKey: btn.dataset.key },
        '*'
      );
    });
  });

  const activeNode = $('wfNavigatorTree').querySelector('.tree-el.active');
  if (activeNode) {
    activeNode.scrollIntoView({ block: 'nearest' });
  }
}

$('wfCollapseAllBtn').addEventListener('click', () => {
  const tree = state.editor.tree || [];
  if (state.editor.collapsedSections.size < tree.length) {
    tree.forEach((s) => state.editor.collapsedSections.add(s.id));
    $('wfCollapseAllBtn').textContent = 'Expand all';
  } else {
    state.editor.collapsedSections.clear();
    $('wfCollapseAllBtn').textContent = 'Collapse all';
  }
  renderNavigatorTree();
});

$('wfTreeSearch').addEventListener('input', renderNavigatorTree);

function populateInspector(el) {
  state.editor.selected = el;
  $('wfEmptySelection').hidden = true;
  $('wfInspectorForm').hidden = false;

  $('inspTagBadge').textContent = (el.isSectionContainer ? 'SECTION' : (el.tagName || 'EL')).toUpperCase();
  $('inspKeyCode').textContent = el.elementKey;
  $('inspParentBtn').disabled = Boolean(el.isSectionContainer);

  // Render DOM Ancestor Breadcrumb
  const crumbs = Array.isArray(el.ancestors) ? el.ancestors : [];
  if (crumbs.length > 0) {
    $('inspBreadcrumb').hidden = false;
    $('inspBreadcrumb').innerHTML = crumbs
      .map((c, idx) => {
        const isLast = idx === crumbs.length - 1;
        return `<button type="button" class="crumb-btn ${isLast ? 'active' : ''}" data-crumb-key="${escapeHtml(c.elementKey)}" title="${escapeHtml(c.tagName + ' ' + c.label)}">${escapeHtml(c.tagName.toUpperCase())} ${escapeHtml(c.label)}</button>`;
      })
      .join('<span class="crumb-sep">›</span>');
    $('inspBreadcrumb').querySelectorAll('[data-crumb-key]').forEach((btn) => {
      btn.addEventListener('click', () => {
        $('wfIframe').contentWindow?.postMessage({ type: 'CMS_SELECT_ELEMENT', elementKey: btn.dataset.crumbKey }, '*');
      });
    });
  } else {
    $('inspBreadcrumb').hidden = true;
  }

  // Render direct children chips for containers
  const kids = Array.isArray(el.childItems) ? el.childItems : [];
  if (kids.length > 0) {
    $('inspChildrenBox').hidden = false;
    $('inspChildrenBox').innerHTML =
      `<span class="ch-lbl">Inner Elements (${kids.length}) — click to select</span>` +
      kids
        .slice(0, 18)
        .map(
          (ch) =>
            `<button type="button" class="child-chip" data-child-key="${escapeHtml(ch.elementKey)}"><b>${escapeHtml(ch.tagName)}</b><span>${escapeHtml(ch.label)}</span></button>`
        )
        .join('');
    $('inspChildrenBox').querySelectorAll('[data-child-key]').forEach((btn) => {
      btn.addEventListener('click', () => {
        $('wfIframe').contentWindow?.postMessage({ type: 'CMS_SELECT_ELEMENT', elementKey: btn.dataset.childKey }, '*');
      });
    });
  } else {
    $('inspChildrenBox').hidden = true;
  }

  $('inspContainerNote').hidden = !(el.isContainer && !el.canEditText && !el.isImage && !el.isVideo);

  // Populate Code Editor tab simultaneously
  $('wfCodeEmpty').hidden = true;
  $('wfCodeForm').hidden = false;
  $('codeTagBadge').textContent = (el.isSectionContainer ? 'SECTION' : (el.tagName || 'EL')).toUpperCase();
  $('codeKeyCode').textContent = el.elementKey;
  $('codeHtmlInput').value = formatSimpleHtml(el.outerHtml || '');
  $('codeCssInput').value = el.customCss || '';
  const scopeId = el.customSectionId || (el.isSectionContainer ? el.sectionId : el.elementKey);
  $('codeCssScopeHint').textContent = scopeId ? `Scope: #${scopeId}` : '';
  $('codeDeleteCustomSecBtn').hidden = !el.isCustomSection;
  $('codeSelectParentBtn').disabled = Boolean(el.isSectionContainer);
  $('codeSelectSectionBtn').disabled = Boolean(el.isSectionContainer || !el.sectionId);

  $('inspTextGroup').hidden = !el.canEditText;
  $('inspLinkGroup').hidden = !(el.isLink || el.parentLinkKey);
  $('inspImageGroup').hidden = !el.isImage;
  $('inspVideoGroup').hidden = !el.isVideo;

  if (el.canEditText) $('inspText').value = el.textContent || '';
  if (el.isLink) {
    $('inspHrefLabel').textContent = 'Link URL (href)';
    $('inspHref').value = el.hrefUrl || '';
    $('inspOpenNewTab').checked = Boolean(el.openInNewTab);
    $('inspFocusParentLinkBtn').hidden = true;
  } else if (el.parentLinkKey) {
    $('inspHrefLabel').textContent = 'Card Link URL (href)';
    $('inspHref').value = el.parentHrefUrl || '';
    $('inspOpenNewTab').checked = Boolean(el.parentOpenInNewTab);
    $('inspFocusParentLinkBtn').hidden = false;
  }
  if (el.isImage) {
    $('inspSrc').value = el.srcUrl || '';
    $('inspAlt').value = el.altText || '';
    $('inspMediaDrawer').hidden = true;
  }
  if (el.isVideo) {
    $('inspVideoUrl').value = el.videoUrl || '';
    $('inspVideoTitle').value = el.videoTitle || '';
    $('inspVideoSubtitle').value = el.videoSubtitle || '';
    $('inspVideoQuote').value = el.videoQuote || '';
    $('inspVideoQuoteWrap').hidden = !el.hasQuote;
    updateVideoPreviewThumb(el.videoUrl || '');
  }

  const st = el.style || {};
  $('inspColorText').value = st.color || '';
  $('inspBgText').value = st.backgroundColor || '';
  $('inspFontSize').value = st.fontSize || '';
  $('inspTextAlign').value = st.textAlign || '';
  $('inspFontWeight').value = st.fontWeight || '';
  $('inspOpacity').value = st.opacity || '';
  $('inspDisplay').value = st.display || '';
  $('inspGap').value = st.gap || '';
  $('inspPadding').value = st.padding || '';
  $('inspMargin').value = st.margin || '';
  $('inspWidth').value = st.width || '';
  $('inspMaxWidth').value = st.maxWidth || '';
  $('inspBorderRadius').value = st.borderRadius || '';
  $('inspBorder').value = st.border || '';
  $('inspHidden').checked = Boolean(el.hidden);

  renderNavigatorTree();
}

function updateVideoPreviewThumb(raw) {
  const val = String(raw || '').trim();
  const match = /^[a-zA-Z0-9_-]{11}$/.test(val)
    ? [val, val]
    : val.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  const wrap = $('inspVideoPreview');
  if (match && match[1]) {
    $('inspVideoThumb').src = `https://i.ytimg.com/vi/${encodeURIComponent(match[1])}/hqdefault.jpg`;
    wrap.style.display = 'block';
  } else {
    wrap.style.display = 'none';
  }
}

function pushInspectorPatch(extra = {}) {
  const sel = state.editor.selected;
  if (!sel) return;

  const prevStyle = state.editor.overrides[sel.elementKey]?.style || sel.style || {};
  const style = {};
  if (prevStyle.codeMode) style.codeMode = prevStyle.codeMode;
  if (prevStyle.originalOuterHtml) style.originalOuterHtml = prevStyle.originalOuterHtml;
  if (prevStyle.customCss) style.customCss = prevStyle.customCss;
  if (prevStyle.css) style.css = prevStyle.css;
  if (prevStyle.placement) style.placement = prevStyle.placement;
  if (prevStyle.anchorSectionId) style.anchorSectionId = prevStyle.anchorSectionId;
  if (prevStyle.label) style.label = prevStyle.label;

  if ($('inspColorText').value.trim()) style.color = $('inspColorText').value.trim();
  if ($('inspBgText').value.trim()) style.backgroundColor = $('inspBgText').value.trim();
  if ($('inspFontSize').value.trim()) style.fontSize = $('inspFontSize').value.trim();
  if ($('inspTextAlign').value) style.textAlign = $('inspTextAlign').value;
  if ($('inspFontWeight').value) style.fontWeight = $('inspFontWeight').value;
  if ($('inspOpacity').value.trim()) style.opacity = $('inspOpacity').value.trim();
  if ($('inspDisplay').value) style.display = $('inspDisplay').value;
  if ($('inspGap').value.trim()) style.gap = $('inspGap').value.trim();
  if ($('inspPadding').value.trim()) style.padding = $('inspPadding').value.trim();
  if ($('inspMargin').value.trim()) style.margin = $('inspMargin').value.trim();
  if ($('inspWidth').value.trim()) style.width = $('inspWidth').value.trim();
  if ($('inspMaxWidth').value.trim()) style.maxWidth = $('inspMaxWidth').value.trim();
  if ($('inspBorderRadius').value.trim()) style.borderRadius = $('inspBorderRadius').value.trim();
  if ($('inspBorder').value.trim()) style.border = $('inspBorder').value.trim();

  if (sel.isLink) {
    style.openInNewTab = $('inspOpenNewTab').checked;
  }

  if (sel.isVideo) {
    style.videoUrl = $('inspVideoUrl').value.trim();
    style.videoTitle = $('inspVideoTitle').value.trim();
    style.videoSubtitle = $('inspVideoSubtitle').value.trim();
    if (sel.hasQuote) style.videoQuote = $('inspVideoQuote').value.trim();
    updateVideoPreviewThumb(style.videoUrl);
  }

  const patch = {
    elementKey: sel.elementKey,
    tagName: sel.tagName,
    ...(sel.isImage
      ? { srcUrl: $('inspSrc').value.trim(), altText: $('inspAlt').value }
      : sel.canEditText
        ? { textContent: $('inspText').value }
        : {}),
    ...(sel.isLink ? { hrefUrl: $('inspHref').value.trim() } : {}),
    style,
    hidden: $('inspHidden').checked,
    ...extra
  };

  state.editor.overrides[sel.elementKey] = patch;
  state.editor.dirtyKeys.add(sel.elementKey);

  // If editing a child inside a parent card <a> link, also update that parent <a>'s hrefUrl
  if (!sel.isLink && sel.parentLinkKey) {
    const prevParent = state.editor.overrides[sel.parentLinkKey] || {};
    const parentPatch = {
      ...prevParent,
      elementKey: sel.parentLinkKey,
      tagName: 'a',
      hrefUrl: $('inspHref').value.trim(),
      style: {
        ...(prevParent.style || {}),
        openInNewTab: $('inspOpenNewTab').checked
      }
    };
    state.editor.overrides[sel.parentLinkKey] = parentPatch;
    state.editor.dirtyKeys.add(sel.parentLinkKey);
    $('wfIframe').contentWindow?.postMessage(
      { type: 'CMS_UPDATE_ELEMENT', elementKey: sel.parentLinkKey, patch: parentPatch },
      '*'
    );
  }

  setEditorDirty(true);
  renderChangesList();
  renderNavigatorTree();

  $('wfIframe').contentWindow?.postMessage(
    { type: 'CMS_UPDATE_ELEMENT', elementKey: sel.elementKey, patch },
    '*'
  );
}

[
  'inspText', 'inspHref', 'inspSrc', 'inspAlt', 'inspVideoUrl', 'inspVideoTitle', 'inspVideoSubtitle',
  'inspVideoQuote', 'inspColorText', 'inspBgText', 'inspFontSize', 'inspTextAlign',
  'inspFontWeight', 'inspOpacity', 'inspDisplay', 'inspGap', 'inspPadding', 'inspMargin',
  'inspWidth', 'inspMaxWidth', 'inspBorderRadius', 'inspBorder'
].forEach((id) => {
  $(id).addEventListener('input', () => pushInspectorPatch());
});
$('inspParentBtn').addEventListener('click', () => {
  $('wfIframe').contentWindow?.postMessage({ type: 'CMS_SELECT_PARENT' }, '*');
});
$('inspOpenNewTab').addEventListener('change', () => pushInspectorPatch());
$('inspFocusParentLinkBtn').addEventListener('click', () => {
  const pk = state.editor.selected?.parentLinkKey;
  if (!pk) return;
  $('wfIframe').contentWindow?.postMessage({ type: 'CMS_SELECT_ELEMENT', elementKey: pk }, '*');
});
$('inspHidden').addEventListener('change', () => pushInspectorPatch());
$('inspColorPicker').addEventListener('input', (e) => {
  $('inspColorText').value = e.target.value;
  pushInspectorPatch();
});
$('inspBgPicker').addEventListener('input', (e) => {
  $('inspBgText').value = e.target.value;
  pushInspectorPatch();
});
$('inspClearColor').addEventListener('click', () => {
  $('inspColorText').value = '';
  pushInspectorPatch();
});
$('inspClearBg').addEventListener('click', () => {
  $('inspBgText').value = '';
  pushInspectorPatch();
});

$('inspUploadInput').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const asset = await uploadImageFile(file);
    $('inspSrc').value = asset.url;
    pushInspectorPatch();
  } catch (err) {
    toast(err.message, 'err');
  } finally {
    e.target.value = '';
  }
});

$('inspPickMediaBtn').addEventListener('click', () => {
  const drawer = $('inspMediaDrawer');
  drawer.hidden = !drawer.hidden;
  if (!drawer.hidden) {
    drawer.innerHTML = state.media
      .map((m) => `<button type="button" class="mini-media-item" data-url="${escapeHtml(m.url)}"><img src="${escapeHtml(m.url)}" alt=""></button>`)
      .join('');
    drawer.querySelectorAll('.mini-media-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        $('inspSrc').value = btn.dataset.url;
        pushInspectorPatch();
      });
    });
  }
});

$('inspResetElBtn').addEventListener('click', async () => {
  const sel = state.editor.selected;
  if (!sel) return;
  delete state.editor.overrides[sel.elementKey];
  state.editor.dirtyKeys.add(sel.elementKey);
  await api(`/pages/${state.editor.pageSlug}`, {
    method: 'PUT',
    body: JSON.stringify({ items: [{ elementKey: sel.elementKey, reset: true }] })
  });
  state.editor.dirtyKeys.delete(sel.elementKey);
  setEditorDirty(state.editor.dirtyKeys.size > 0);
  $('wfIframe').contentWindow?.postMessage(
    { type: 'CMS_RESET_ELEMENT', elementKey: sel.elementKey },
    '*'
  );
  renderChangesList();
  renderNavigatorTree();
  toast('Element reset to default');
});

async function publishCurrentEditorPage() {
  const items = Object.values(state.editor.overrides);
  try {
    const data = await api(`/pages/${state.editor.pageSlug}`, {
      method: 'PUT',
      body: JSON.stringify({ items })
    });
    state.editor.overrides = data.overrides || {};
    state.editor.dirtyKeys.clear();
    setEditorDirty(false);
    renderChangesList();
    renderNavigatorTree();
    loadOverview();
    toast('Page changes saved & published live!');
  } catch (err) {
    toast(err.message, 'err');
  }
}

$('wfPublishBtn').addEventListener('click', publishCurrentEditorPage);

document.addEventListener('keydown', (e) => {
  if (state.activeTab === 'editor' && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault();
    publishCurrentEditorPage();
  }
});

$('wfResetPageBtn').addEventListener('click', async () => {
  if (!confirm(`Reset all visual edits on "${state.editor.pageSlug}" back to original HTML?`)) return;
  await api(`/pages/${state.editor.pageSlug}`, { method: 'DELETE' });
  state.editor.overrides = {};
  state.editor.dirtyKeys.clear();
  setEditorDirty(false);
  $('wfIframe').contentWindow?.postMessage({ type: 'CMS_RESET_PAGE' }, '*');
  renderChangesList();
  renderNavigatorTree();
  loadOverview();
  toast('Page reset to default');
});

function renderChangesList() {
  const entries = Object.values(state.editor.overrides || {});
  $('wfChangesCount').textContent = String(entries.length);
  if (!entries.length) {
    $('wfChangesList').innerHTML = '<p style="color:#64748b;font-size:12px;">No custom overrides on this page yet.</p>';
    return;
  }
  $('wfChangesList').innerHTML = entries
    .map((ov) => `
      <div class="change-card">
        <div style="min-width:0;">
          <strong style="font-size:12px;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(ov.elementKey)}</strong>
          <small>${escapeHtml((ov.style?.label || ov.textContent || ov.srcUrl || (ov.style?.codeMode === 'outer' ? 'HTML/CSS Code Edit' : 'Styled/Hidden')).slice(0, 44))}</small>
        </div>
        <button type="button" class="btn btn-ghost btn-sm jump-change-btn" data-key="${escapeHtml(ov.elementKey)}">Focus</button>
      </div>
    `)
    .join('');

  document.querySelectorAll('.jump-change-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      $('wfIframe').contentWindow?.postMessage(
        { type: 'CMS_SELECT_ELEMENT', elementKey: btn.dataset.key },
        '*'
      );
    });
  });
}

function syncQuickSeoForm() {
  const s = state.seo[state.editor.pageSlug] || {};
  $('qSeoTitle').value = s.metaTitle || '';
  $('qSeoDesc').value = s.metaDescription || '';
  $('qSeoOgImg').value = s.ogImage || '';
  $('qSeoRobots').value = s.robots || 'index, follow';
}

$('wfQuickSeoForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const data = await api(`/seo/${state.editor.pageSlug}`, {
      method: 'PUT',
      body: JSON.stringify({
        metaTitle: $('qSeoTitle').value,
        metaDescription: $('qSeoDesc').value,
        ogImage: $('qSeoOgImg').value,
        robots: $('qSeoRobots').value
      })
    });
    state.seo[state.editor.pageSlug] = data.seo;
    if (state.activeSeoSlug === state.editor.pageSlug) populateSeoForm(state.activeSeoSlug);
    toast('Page SEO updated');
  } catch (err) {
    toast(err.message, 'err');
  }
});

// Listen for postMessage events from Visual Canvas iframe
window.addEventListener('message', (event) => {
  const msg = event.data;
  if (!msg || typeof msg !== 'object') return;

  if (msg.type === 'CMS_TREE' && msg.payload) {
    state.editor.tree = msg.payload.sections || [];
    state.editor.overrides = { ...state.editor.overrides, ...(msg.payload.overrides || {}) };
    // Auto-collapse lower sections on initial load so Navigator stays clean & scannable
    if (state.editor.collapsedSections.size === 0 && state.editor.tree.length > 3) {
      state.editor.tree.slice(2).forEach((s) => state.editor.collapsedSections.add(s.id));
    }
    renderNavigatorTree();
    renderChangesList();
  }

  if (msg.type === 'CMS_SHORTCUT_SAVE') {
    publishCurrentEditorPage();
  }

  if (msg.type === 'CMS_ELEMENT_SELECTED' && msg.payload) {
    populateInspector(msg.payload);
  }

  if (msg.type === 'CMS_OPEN_CODE_TAB' && msg.payload) {
    populateInspector(msg.payload);
    switchRightTab('code');
  }

  if (msg.type === 'CMS_OPEN_ADD_SECTION') {
    openCustomSectionModal(msg.payload?.anchorSectionId || '', 'after');
  }

  if (msg.type === 'CMS_ELEMENT_MUTATED' && msg.payload) {
    const { elementKey, patch, reindexed } = msg.payload;
    state.editor.overrides[elementKey] = patch;
    state.editor.dirtyKeys.add(elementKey);
    setEditorDirty(true);
    if (!reindexed && state.editor.selected?.elementKey === elementKey && $('inspText')) {
      $('inspText').value = patch.textContent || '';
    }
    renderChangesList();
    renderNavigatorTree();
  }
});

/* ==================== ADVANCED CODE EDITOR, CUSTOM SECTIONS & GIT SYNC ==================== */

function formatSimpleHtml(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  const tokens = s.replace(/>\s*</g, '>\n<').split('\n');
  let indent = 0;
  const out = [];
  const voidRe = /^<(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)\b/i;
  for (const line of tokens) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (/^<\//.test(trimmed)) indent = Math.max(0, indent - 1);
    out.push('  '.repeat(indent) + trimmed);
    if (/^<[a-zA-Z0-9-]+/.test(trimmed) && !/^<\//.test(trimmed) && !/\/>$/.test(trimmed) && !voidRe.test(trimmed) && !trimmed.includes('</')) {
      indent++;
    }
  }
  return out.join('\n');
}

// Enable Tab key indentation inside code textareas
document.querySelectorAll('.code-area').forEach((ta) => {
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      ta.value = ta.value.slice(0, start) + '  ' + ta.value.slice(end);
      ta.selectionStart = ta.selectionEnd = start + 2;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (ta.id === 'codeHtmlInput' || ta.id === 'codeCssInput') $('codeApplyBtn').click();
      if (ta.id === 'csHtmlInput' || ta.id === 'csCssInput') $('csCompileInsertBtn').click();
    }
  });
});

$('inspJumpCodeBtn').addEventListener('click', () => {
  switchRightTab('code');
});
$('wfCodeAddSecShortcut').addEventListener('click', () => openCustomSectionModal('', 'bottom'));

$('codeFormatBtn').addEventListener('click', () => {
  $('codeHtmlInput').value = formatSimpleHtml($('codeHtmlInput').value);
});

$('codeSelectParentBtn').addEventListener('click', () => {
  $('wfIframe').contentWindow?.postMessage({ type: 'CMS_SELECT_PARENT' }, '*');
});

$('codeSelectSectionBtn').addEventListener('click', () => {
  const secId = state.editor.selected?.sectionId;
  if (!secId) return;
  $('wfIframe').contentWindow?.postMessage({ type: 'CMS_SELECT_SECTION', sectionId: secId, openCode: true }, '*');
});

$('codeApplyBtn').addEventListener('click', () => {
  const sel = state.editor.selected;
  if (!sel) return;
  const outerHtml = $('codeHtmlInput').value.trim();
  if (!outerHtml) {
    toast('HTML code cannot be empty.', 'err');
    return;
  }
  $('wfIframe').contentWindow?.postMessage(
    {
      type: 'CMS_APPLY_ELEMENT_CODE',
      elementKey: sel.elementKey,
      outerHtml,
      customCss: $('codeCssInput').value
    },
    '*'
  );
  toast('Code compiled & applied live to canvas!');
});

$('codeRevertBtn').addEventListener('click', () => {
  const sel = state.editor.selected;
  if (!sel) return;
  $('codeHtmlInput').value = formatSimpleHtml(sel.outerHtml || '');
  $('codeCssInput').value = sel.customCss || '';
  toast('Reverted editor buffer');
});

$('codeDeleteCustomSecBtn').addEventListener('click', () => {
  const secId = state.editor.selected?.customSectionId;
  if (!secId) return;
  if (!confirm(`Delete custom section "${secId}" from this page?`)) return;
  delete state.editor.overrides[`__custom_section__:${secId}`];
  state.editor.dirtyKeys.add(`__custom_section__:${secId}`);
  setEditorDirty(true);
  $('wfIframe').contentWindow?.postMessage({ type: 'CMS_DELETE_CUSTOM_SECTION', sectionId: secId }, '*');
  $('wfCodeEmpty').hidden = false;
  $('wfCodeForm').hidden = true;
  $('wfEmptySelection').hidden = false;
  $('wfInspectorForm').hidden = true;
  renderChangesList();
  renderNavigatorTree();
  toast('Custom section removed from canvas (Save or Sync Source & Git to persist)');
});

// Modal close helpers
document.querySelectorAll('[data-close-modal]').forEach((el) => {
  el.addEventListener('click', () => {
    const id = el.dataset.closeModal;
    if ($(id)) $(id).hidden = true;
  });
});

function buildSectionPreset(type, id) {
  if (type === 'split') {
    return {
      label: 'Photo & Text Section',
      html: `<section id="${id}" class="alt cs-split-sec">
  <div class="w cs-split-grid">
    <div class="cs-split-media">
      <img src="/assets/images/doctor-portrait.webp" alt="Dr. Arasi Maran">
    </div>
    <div class="cs-split-copy">
      <h2>Personalized heart care built around you</h2>
      <p class="lead">Every angiogram, symptom, and treatment option explained in plain words before we choose a plan together.</p>
      <div class="cta">
        <a class="btn p" href="book-appointment.html">Book Consultation</a>
        <a class="btn s" href="treatments.html">Explore Treatments</a>
      </div>
    </div>
  </div>
</section>`,
      css: `#${id} .cs-split-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
  gap: clamp(28px, 4vw, 60px);
  align-items: center;
}
#${id} .cs-split-media img {
  width: 100%;
  border-radius: 28px;
  display: block;
  object-fit: cover;
  max-height: 460px;
}
#${id} .cs-split-copy h2 { text-align: left; }
#${id} .cs-split-copy .lead { text-align: left; margin: 18px 0 28px; }
@media (max-width: 820px) {
  #${id} .cs-split-grid { grid-template-columns: 1fr; }
}`
    };
  }
  if (type === 'cards') {
    return {
      label: '3-Column Highlights',
      html: `<section id="${id}" class="cs-cards-sec">
  <div class="w">
    <h2>Why patients choose this clinic</h2>
    <p class="lead">Evidence-based interventional cardiology with clear guidance at every step.</p>
    <div class="g3 cs-cards-grid">
      <article class="cs-card">
        <h3>25+ Years Experience</h3>
        <p>Complex coronary angioplasty expertise trained across Chennai and the United States.</p>
      </article>
      <article class="cs-card">
        <h3>Tailored Procedure Plan</h3>
        <p>Imaging-guided stents and calcium preparation chosen specifically for your arteries.</p>
      </article>
      <article class="cs-card">
        <h3>Long-Term Prevention</h3>
        <p>Dedicated follow-up covering medicines, rehab, blood pressure, and nutrition.</p>
      </article>
    </div>
  </div>
</section>`,
      css: `#${id} .cs-card {
  background: var(--bg);
  border: 1px solid var(--b1);
  border-radius: 24px;
  padding: 28px;
}
#${id} .cs-card h3 { margin-bottom: 10px; }
@media (max-width: 860px) {
  #${id} .cs-cards-grid { grid-template-columns: 1fr; }
}`
    };
  }
  if (type === 'banner') {
    return {
      label: 'CTA Callout Banner',
      html: `<section id="${id}" class="cs-banner-sec">
  <div class="w">
    <div class="cs-banner-box">
      <div>
        <h2>Need a second opinion on an angiogram?</h2>
        <p>Bring your reports or CD. We will review every option honestly together.</p>
      </div>
      <a class="btn wh" href="book-appointment.html">Book an Appointment</a>
    </div>
  </div>
</section>`,
      css: `#${id} .cs-banner-box {
  background: var(--g);
  color: #fff;
  border-radius: 28px;
  padding: clamp(28px, 4vw, 52px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  flex-wrap: wrap;
}
#${id} .cs-banner-box h2 { color: #fff; text-align: left; font-size: clamp(26px, 3vw, 40px); }
#${id} .cs-banner-box p { color: rgba(255,255,255,.88); margin-top: 8px; }`
    };
  }
  if (type === 'quote') {
    return {
      label: 'Clinical Note & Quote',
      html: `<section id="${id}" class="alt cs-quote-sec">
  <div class="w cs-quote-wrap">
    <blockquote>“Good cardiac care starts with listening carefully and explaining clearly—never rushing a decision.”</blockquote>
    <p class="cs-quote-author">Dr. Arasi Maran · Interventional Cardiologist, Chennai</p>
  </div>
</section>`,
      css: `#${id} .cs-quote-wrap { max-width: 860px; text-align: center; }
#${id} blockquote {
  font-family: Lexend, sans-serif;
  font-size: clamp(24px, 3vw, 36px);
  line-height: 1.3;
  color: var(--ink);
  margin-bottom: 16px;
}
#${id} .cs-quote-author { color: var(--cap); font-weight: 700; }`
    };
  }
  return {
    label: 'Custom Section',
    html: `<section id="${id}">
  <div class="w">
    <h2>Your custom section title</h2>
    <p class="lead">Edit this HTML or click any text/button after compiling to edit visually.</p>
    <div class="cta cc">
      <a class="btn p" href="book-appointment.html">Learn More</a>
    </div>
  </div>
</section>`,
    css: `#${id} { padding: clamp(56px, 7vw, 100px) 0; }`
  };
}

function openCustomSectionModal(anchorSectionId = '', placement = 'after') {
  const randId = `sec-custom-${Math.random().toString(36).slice(2, 7)}`;
  const tree = state.editor.tree || [];
  const mainSections = tree.filter((s) => s.id !== 'header' && s.id !== 'footer');

  $('csIdInput').value = randId;
  $('csPlacementSelect').value = anchorSectionId ? placement : (mainSections.length ? 'after' : 'bottom');
  $('csAnchorSelect').innerHTML = mainSections
    .map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.label)} (#${escapeHtml(s.id)})</option>`)
    .join('');

  if (anchorSectionId && mainSections.some((s) => s.id === anchorSectionId)) {
    $('csAnchorSelect').value = anchorSectionId;
  } else if (mainSections.length) {
    $('csAnchorSelect').value = mainSections[mainSections.length - 1].id;
  }

  const preset = buildSectionPreset('split', randId);
  $('csLabelInput').value = preset.label;
  $('csHtmlInput').value = preset.html;
  $('csCssInput').value = preset.css;
  $('csAnchorWrap').hidden = $('csPlacementSelect').value === 'top' || $('csPlacementSelect').value === 'bottom';
  $('customSectionModal').hidden = false;
}

$('csPlacementSelect').addEventListener('change', (e) => {
  $('csAnchorWrap').hidden = e.target.value === 'top' || e.target.value === 'bottom';
});

document.querySelectorAll('.preset-chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    const id = $('csIdInput').value.trim().replace(/[^a-zA-Z0-9_-]/g, '') || `sec-custom-${Date.now().toString(36)}`;
    const p = buildSectionPreset(btn.dataset.preset, id);
    $('csLabelInput').value = p.label;
    $('csHtmlInput').value = p.html;
    $('csCssInput').value = p.css;
  });
});

$('wfAddSectionBtn').addEventListener('click', () => {
  openCustomSectionModal(state.editor.selected?.sectionId || '', 'after');
});
$('wfNavAddSectionBtn').addEventListener('click', () => {
  openCustomSectionModal(state.editor.selected?.sectionId || '', 'after');
});

$('csCompileInsertBtn').addEventListener('click', () => {
  const secId = $('csIdInput').value.trim().replace(/[^a-zA-Z0-9_-]/g, '') || `sec-custom-${Date.now().toString(36)}`;
  const html = $('csHtmlInput').value.trim();
  if (!html) {
    toast('Please enter section HTML before compiling.', 'err');
    return;
  }
  $('wfIframe').contentWindow?.postMessage(
    {
      type: 'CMS_INSERT_CUSTOM_SECTION',
      sectionId: secId,
      label: $('csLabelInput').value.trim() || secId,
      html,
      css: $('csCssInput').value,
      placement: $('csPlacementSelect').value,
      anchorSectionId: $('csAnchorSelect').value
    },
    '*'
  );
  $('customSectionModal').hidden = true;
  switchRightTab('element');
  toast('Custom section compiled! Click any text, button, or image inside it to edit visually.');
});

/* ---- Source & Git Modal ---- */
$('wfGitModalBtn').addEventListener('click', async () => {
  $('gitSyncModal').hidden = false;
  $('gitResultBox').hidden = true;
  $('gitCommitMsg').value = `Update ${state.editor.pageSlug}.html via Visual Code Editor`;

  const ovs = Object.values(state.editor.overrides || {});
  const codeCount = ovs.filter((o) => o.style?.codeMode === 'outer').length;
  const customCount = ovs.filter((o) => o.elementKey?.startsWith('__custom_section__:')).length;
  const visualCount = ovs.length - codeCount - customCount;

  $('gitSummaryBox').innerHTML = `
    <strong>Target Source File:</strong> <code>client/${escapeHtml(state.editor.pageSlug)}.html</code><br>
    <strong>Pending Payload:</strong> ${customCount} custom section(s), ${codeCount} element/section code edit(s), ${visualCount} visual property edit(s)
  `;

  try {
    const data = await api('/git/status');
    const g = data.git || {};
    $('gitOptPush').checked = Boolean(g.githubApiConfigured || g.remoteUrl);
    $('gitStatusBanner').innerHTML = `
      <div><strong>Local Source:</strong> ${g.localSourceAvailable ? 'Writable' : 'Not found'} &bull;
      <strong>Git CLI:</strong> ${g.gitCliAvailable ? `Ready (branch <code>${escapeHtml(g.branch)}</code>)` : 'Unavailable'} &bull;
      <strong>GitHub API:</strong> ${g.githubApiConfigured ? `Configured (<code>${escapeHtml(g.githubRepo)}@${escapeHtml(g.githubBranch)}</code>)` : 'Not configured (can set in Site Settings)'}</div>
      ${g.lastCommit ? `<div style="margin-top:4px;opacity:.85;">Latest commit: ${escapeHtml(g.lastCommit)}</div>` : ''}
    `;
  } catch (err) {
    $('gitStatusBanner').textContent = `Could not inspect Git status: ${err.message}`;
  }
});

$('gitExecuteBtn').addEventListener('click', async () => {
  const btn = $('gitExecuteBtn');
  const box = $('gitResultBox');
  btn.disabled = true;
  btn.textContent = 'Saving, Compiling & Committing...';
  box.hidden = true;

  try {
    const items = Object.values(state.editor.overrides || {});
    const codeEdits = items
      .filter((o) => o.style?.codeMode === 'outer' && o.htmlContent)
      .map((o) => ({
        elementKey: o.elementKey,
        tagName: o.tagName,
        sectionId: o.elementKey.startsWith('__sec__:') ? o.elementKey.slice('__sec__:'.length) : o.elementKey.split('.')[0],
        originalOuterHtml: o.style?.originalOuterHtml || '',
        newOuterHtml: o.htmlContent,
        customCss: o.style?.customCss || ''
      }));

    const customSections = items
      .filter((o) => o.elementKey?.startsWith('__custom_section__:'))
      .map((o) => ({
        sectionId: o.elementKey.slice('__custom_section__:'.length),
        htmlContent: o.htmlContent || '',
        css: o.style?.css || '',
        placement: o.style?.placement || 'after',
        anchorSectionId: o.style?.anchorSectionId || '',
        deleted: Boolean(o.hidden)
      }));

    const data = await api(`/pages/${state.editor.pageSlug}/source`, {
      method: 'PUT',
      body: JSON.stringify({
        items,
        codeEdits,
        customSections,
        rebuild: $('gitOptRebuild').checked,
        commitToGit: $('gitOptCommit').checked,
        pushToRemote: $('gitOptPush').checked,
        commitMessage: $('gitCommitMsg').value.trim()
      })
    });

    state.editor.overrides = data.overrides || state.editor.overrides;
    state.editor.dirtyKeys.clear();
    setEditorDirty(false);
    renderChangesList();
    renderNavigatorTree();
    loadOverview();

    const r = data.report || {};
    box.classList.toggle('warn', Boolean(r.warnings?.length));
    box.hidden = false;
    box.innerHTML = `
      <strong>Saved &amp; Synced!</strong><br>
      Source HTML updated: <b>${r.sourceUpdated ? 'Yes' : 'No diff'}</b> &bull;
      Code edits matched: <b>${r.matchedEdits || 0}</b> &bull;
      Custom sections: <b>${r.customSectionsApplied || 0}</b> &bull;
      Bundle rebuilt (<code>dist/</code>): <b>${r.rebuiltDist ? 'Yes' : 'Skipped'}</b><br>
      Git commit: <b>${r.gitCommitted ? 'Yes' : 'No'}</b> (${escapeHtml(r.gitMethod || 'none')}) &bull;
      Pushed to remote: <b>${r.gitPushed ? 'Yes' : 'No'}</b>
      ${r.commitInfo ? `<div style="margin-top:4px;"><code>${escapeHtml(r.commitInfo)}</code></div>` : ''}
      ${r.warnings?.length ? `<ul style="margin:6px 0 0 18px;">${r.warnings.map((w) => `<li>${escapeHtml(w)}</li>`).join('')}</ul>` : ''}
    `;
    toast('Saved to database, source HTML, and Git!');
  } catch (err) {
    box.classList.add('warn');
    box.hidden = false;
    box.textContent = err.message;
    toast(err.message, 'err');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save Source & Commit to Git';
  }
});

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

checkSession();
