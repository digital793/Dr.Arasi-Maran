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
          <label><span>OPD Hours Display</span><input type="text" name="opdHours" value="${escapeHtml(h.opdHours)}"></label>
          <label><span>Appointment Desk Phone</span><input type="text" name="phone" value="${escapeHtml(h.phone)}"></label>
          <label><span>WhatsApp Link</span><input type="url" name="whatsappUrl" value="${escapeHtml(h.whatsappUrl || '')}"></label>
          ${h.slug === 'general' ? '' : `
            <div>
              <span style="display:block;font-size:12px;font-weight:600;margin-bottom:6px;">Active OPD Weekdays</span>
              <div class="day-checks">
                ${WEEKDAYS.map((d, idx) => `
                  <label class="day-pill">
                    <input type="checkbox" name="opdDays" value="${idx}" ${(h.opdDays || []).includes(idx) ? 'checked' : ''}>
                    <span>${d}</span>
                  </label>
                `).join('')}
              </div>
            </div>
          `}
          <label class="check-row"><input type="checkbox" name="isActive" ${h.isActive ? 'checked' : ''}><span>Enabled on Booking Page</span></label>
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
      const opdDays = [...form.querySelectorAll('input[name="opdDays"]:checked')].map((c) => Number(c.value));
      try {
        await api(`/hospitals/${slug}`, {
          method: 'PUT',
          body: JSON.stringify({
            name: fd.get('name'),
            address: fd.get('address'),
            opdHours: fd.get('opdHours'),
            phone: fd.get('phone'),
            whatsappUrl: fd.get('whatsappUrl'),
            opdDays,
            isActive: form.querySelector('input[name="isActive"]').checked
          })
        });
        toast('Hospital & OPD settings updated');
        loadHospitals();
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

document.querySelectorAll('.wf-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.wf-tab').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('.wf-rtab').forEach((p) => {
      p.classList.toggle('active', p.id === `rtab-${btn.dataset.rtab}`);
    });
  });
});

function renderNavigatorTree() {
  const filter = $('wfTreeSearch').value.trim().toLowerCase();
  const tree = state.editor.tree || [];
  const selectedKey = state.editor.selected?.elementKey;

  $('wfNavigatorTree').innerHTML = tree
    .map((sec) => {
      const items = sec.items.filter(
        (it) =>
          !filter ||
          it.label.toLowerCase().includes(filter) ||
          it.tagName.includes(filter) ||
          it.elementKey.toLowerCase().includes(filter)
      );
      if (!items.length) return '';
      const hasSelected = selectedKey && items.some((it) => it.elementKey === selectedKey);
      const isCollapsed = !filter && !hasSelected && state.editor.collapsedSections.has(sec.id);

      return `
        <div class="tree-sec ${isCollapsed ? 'collapsed' : ''}" data-sec="${escapeHtml(sec.id)}">
          <button type="button" class="tree-sec-btn" data-sec-toggle="${escapeHtml(sec.id)}">
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
              <span class="tree-sec-caret">${isCollapsed ? '▸' : '▾'}</span>${escapeHtml(sec.label)}
            </span>
            <span style="color:#64748b;font-weight:500;">${items.length}</span>
          </button>
          <div class="tree-items">
            ${items.map((it) => `
              <button type="button" class="tree-el ${selectedKey === it.elementKey ? 'active' : ''}" data-key="${escapeHtml(it.elementKey)}">
                <span class="tree-tag">${escapeHtml(it.tagName)}</span>
                <span class="tree-lbl">${escapeHtml(it.label)}</span>
                ${state.editor.overrides[it.elementKey] ? '<span class="mod-dot" title="Modified"></span>' : ''}
              </button>
            `).join('')}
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

  document.querySelectorAll('.tree-el').forEach((btn) => {
    btn.addEventListener('click', () => {
      $('wfIframe').contentWindow?.postMessage(
        { type: 'CMS_SELECT_ELEMENT', elementKey: btn.dataset.key },
        '*'
      );
    });
  });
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

  $('inspTagBadge').textContent = (el.tagName || 'EL').toUpperCase();
  $('inspKeyCode').textContent = el.elementKey;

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

  const style = {};
  if ($('inspColorText').value.trim()) style.color = $('inspColorText').value.trim();
  if ($('inspBgText').value.trim()) style.backgroundColor = $('inspBgText').value.trim();
  if ($('inspFontSize').value.trim()) style.fontSize = $('inspFontSize').value.trim();
  if ($('inspTextAlign').value) style.textAlign = $('inspTextAlign').value;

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

['inspText', 'inspHref', 'inspSrc', 'inspAlt', 'inspVideoUrl', 'inspVideoTitle', 'inspVideoSubtitle', 'inspVideoQuote', 'inspColorText', 'inspBgText', 'inspFontSize', 'inspTextAlign'].forEach((id) => {
  $(id).addEventListener('input', () => pushInspectorPatch());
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
          <small>${escapeHtml((ov.textContent || ov.srcUrl || 'Styled/Hidden').slice(0, 40))}</small>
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

  if (msg.type === 'CMS_ELEMENT_MUTATED' && msg.payload) {
    const { elementKey, patch } = msg.payload;
    state.editor.overrides[elementKey] = patch;
    state.editor.dirtyKeys.add(elementKey);
    setEditorDirty(true);
    if (state.editor.selected?.elementKey === elementKey) {
      $('inspText').value = patch.textContent || '';
    }
    renderChangesList();
    renderNavigatorTree();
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
