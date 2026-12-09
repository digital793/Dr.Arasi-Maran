/**
 * Dr. Arasi Maran — Live CMS Runtime & Webflow-style Visual Editor Bridge
 * Loaded on all 7 public pages.
 */

const EDITABLE_SELECTOR = [
  'h1', 'h2', 'h3', 'h4',
  'p', 'blockquote', 'figcaption',
  'li', 'dt', 'dd', 'summary',
  '.logo', 'nav a',
  'a.btn', 'a.hro-b', 'a.hro-chat', '.hro-ct b', '.hro-ct span',
  'a.bc b', 'a.bc small', 'a.ft-ct b', 'a.ft-ct span',
  '.role', '.sub', '.lead', '.note',
  '.mi b', '.mi span',
  '.nm b', '.nm span',
  'img', '.ph', '.ri-ph', '.psb',
  '.hx-vpz', '.rb-it', '.rb-st', '.pi', '.pst'
].join(',');

function extractVideoSource(raw) {
  const val = String(raw || '').trim();
  if (!val) return { youtubeId: '', directVideoUrl: '' };
  if (/^[a-zA-Z0-9_-]{11}$/.test(val)) {
    return { youtubeId: val, directVideoUrl: '' };
  }
  const ytMatch = val.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch) {
    return { youtubeId: ytMatch[1], directVideoUrl: '' };
  }
  return { youtubeId: '', directVideoUrl: val };
}

function isImageSlot(el) {
  return Boolean(
    el && (
      el.tagName === 'IMG' ||
      el.classList.contains('ph') ||
      el.classList.contains('ri-ph') ||
      el.classList.contains('psb')
    )
  );
}

function isVideoSlot(el) {
  return Boolean(
    el && (
      el.classList.contains('hx-vpz') ||
      el.classList.contains('rb-it') ||
      el.classList.contains('rb-st') ||
      el.classList.contains('pi') ||
      el.classList.contains('pst')
    )
  );
}

function getPageSlug() {
  const path = location.pathname.split('/').pop() || 'index.html';
  const clean = path.replace(/\.html$/i, '') || 'index';
  return clean === '' ? 'index' : clean;
}

function getSectionMeta(el, index) {
  if (el.tagName === 'HEADER') return { id: 'header', label: 'Header & Navigation' };
  if (el.tagName === 'FOOTER') return { id: 'footer', label: 'Footer' };
  const id = el.id || `sec-${index}`;
  const heading = el.querySelector('h1, h2, h3');
  const rawLabel = heading ? heading.textContent.trim().slice(0, 36) : '';
  const niceId = id.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  return {
    id,
    label: rawLabel || niceId || `Section ${index + 1}`
  };
}

function getDirectText(el) {
  // If element has child SVG or icon tags alongside text, read text cleanly
  if (el.children.length === 0) return el.textContent;
  let text = '';
  for (const node of el.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) text += node.textContent;
  }
  const trimmed = text.trim();
  return trimmed ? text : el.textContent;
}

function setDirectText(el, newText) {
  const hasNonTextChildren = [...el.children].some(
    (c) => c.tagName === 'svg' || c.tagName === 'IMG' || c.classList.contains('ar') || c.classList.contains('rg')
  );
  if (el.children.length === 0 || !hasNonTextChildren) {
    el.textContent = newText;
    return;
  }

  let replaced = false;
  for (const node of [...el.childNodes]) {
    if (node.nodeType === Node.TEXT_NODE && node.textContent.trim().length > 0) {
      if (!replaced) {
        node.textContent = newText;
        replaced = true;
      } else {
        node.textContent = '';
      }
    }
  }
  if (!replaced) {
    const span = [...el.children].find((c) => c.tagName === 'SPAN' && !c.classList.contains('ar'));
    if (span) span.textContent = newText;
    else el.prepend(document.createTextNode(newText));
  }
}

function snapshotElement(el) {
  return {
    textContent: getDirectText(el),
    htmlContent: el.innerHTML,
    hrefUrl: el.tagName === 'A' ? el.getAttribute('href') : null,
    srcUrl: el.tagName === 'IMG' ? el.getAttribute('src') : null,
    altText: el.tagName === 'IMG' ? (el.getAttribute('alt') || '') : null,
    inlineStyle: el.getAttribute('style') || '',
    hasImgAttr: el.hasAttribute('data-cms-has-img'),
    hiddenAttr: el.hasAttribute('data-cms-hidden')
  };
}

function indexEditableElements() {
  const containers = [
    ...document.querySelectorAll('body > header, main > section, main > div.hro, body > footer')
  ];
  const fallbackContainers = containers.length ? containers : [document.body];

  const elementMap = new Map();
  const originalMap = new Map();
  const sections = [];
  const seen = new Set();

  fallbackContainers.forEach((container, sIdx) => {
    const meta = getSectionMeta(container, sIdx);
    const sectionItems = [];
    const tagCounters = {};

    const candidates = container.querySelectorAll(EDITABLE_SELECTOR);
    candidates.forEach((el) => {
      if (seen.has(el)) return;
      // Skip elements inside SVG, hidden templates, or aria-hidden icon wrappers
      if (
        el.closest('svg') ||
        el.closest('[aria-hidden="true"]') ||
        el.closest('#pg-about[hidden], #pg-book[hidden]') ||
        el.classList.contains('ar') ||
        el.classList.contains('rg')
      ) return;
      // Skip elements that contain nested editable blocks (avoid double-tagging wrappers)
      if (el.tagName === 'LI' && el.querySelector('h3, p, a, button')) return;
      // Skip .psb inside #pst so #pst video stage is clean (stories still editable via .pi)
      if (el.classList.contains('psb') && el.closest('#pst')) return;

      const tag = el.tagName.toLowerCase();
      const slotImg = isImageSlot(el);
      const slotVid = isVideoSlot(el);
      const preview = slotVid
        ? (
            el.dataset.t ||
            el.querySelector('b')?.textContent.trim() ||
            el.getAttribute('aria-label') ||
            el.textContent.trim().replace(/\s+/g, ' ').slice(0, 44) ||
            'Video slot'
          )
        : slotImg
          ? (
              el.getAttribute('alt') ||
              el.getAttribute('src')?.split('/').pop() ||
              el.textContent.trim().replace(/\s+/g, ' ').slice(0, 44) ||
              'Image slot'
            )
          : getDirectText(el).trim().replace(/\s+/g, ' ').slice(0, 44);

      if (!slotImg && !slotVid && !preview) return;

      seen.add(el);
      tagCounters[tag] = (tagCounters[tag] || 0) + 1;
      const key = `${meta.id}.${tag}.${tagCounters[tag]}`;

      el.setAttribute('data-cms-id', key);
      elementMap.set(key, el);
      originalMap.set(key, snapshotElement(el));

      sectionItems.push({
        elementKey: key,
        tagName: slotVid ? 'video' : (slotImg ? 'img' : tag),
        label: preview || (slotVid ? 'Video slot' : slotImg ? 'Image slot' : tag.toUpperCase()),
        isImage: slotImg,
        isVideo: slotVid,
        isLink: tag === 'a'
      });
    });

    if (sectionItems.length > 0) {
      sections.push({
        id: meta.id,
        label: meta.label,
        items: sectionItems
      });
    }
  });

  return { elementMap, originalMap, sections };
}

function applyOverrideToElement(el, override, original) {
  if (!el) return;

  // Restore original first so removed fields revert cleanly
  if (original) {
    if (el.tagName === 'IMG') {
      if (original.srcUrl !== null) el.setAttribute('src', original.srcUrl);
      if (original.altText !== null) el.setAttribute('alt', original.altText);
    } else {
      el.innerHTML = original.htmlContent;
    }
    if (original.hasImgAttr) el.setAttribute('data-cms-has-img', '1');
    else el.removeAttribute('data-cms-has-img');
    if (el.tagName === 'A' && original.hrefUrl !== null) {
      el.setAttribute('href', original.hrefUrl);
    }
    if (original.inlineStyle) el.setAttribute('style', original.inlineStyle);
    else el.removeAttribute('style');
    el.removeAttribute('data-cms-hidden');
  }

  if (!override) return;

  if (el.tagName === 'IMG') {
    if (override.srcUrl) el.setAttribute('src', override.srcUrl);
    if (override.altText !== null && override.altText !== undefined) {
      el.setAttribute('alt', override.altText);
    }
  } else if (isImageSlot(el)) {
    if (override.srcUrl) {
      el.setAttribute('data-cms-has-img', '1');
      el.textContent = '';
      const img = document.createElement('img');
      img.className = 'cms-slot-img';
      img.src = override.srcUrl;
      img.alt = override.altText || original?.textContent?.trim() || 'Clinic photo';
      el.appendChild(img);
    }
  } else if (isVideoSlot(el)) {
    const st = override.style || {};
    const { youtubeId, directVideoUrl } = extractVideoSource(st.videoUrl || '');
    const thumbUrl = youtubeId ? `https://i.ytimg.com/vi/${encodeURIComponent(youtubeId)}/hqdefault.jpg` : '';

    if (el.classList.contains('hx-vpz')) {
      el.dataset.yt = youtubeId;
      el.dataset.videoUrl = directVideoUrl;
      if (st.videoTitle) el.dataset.videoTitle = st.videoTitle;
      if (thumbUrl) {
        el.style.backgroundImage = `linear-gradient(rgba(14,39,66,.25),rgba(14,39,66,.25)),url(${thumbUrl})`;
        el.style.backgroundSize = 'cover';
        el.style.backgroundPosition = 'center';
      }
      if (el.dataset.vid) {
        document.querySelectorAll(`[data-vid="${el.dataset.vid}"]`).forEach((btn) => {
          btn.dataset.yt = youtubeId;
          btn.dataset.videoUrl = directVideoUrl;
        });
      }
      const dur = el.querySelector('.hx-dur');
      if (dur && st.videoSubtitle) dur.textContent = st.videoSubtitle;
    } else if (el.classList.contains('rb-it')) {
      el.dataset.yt = youtubeId;
      el.dataset.videoUrl = directVideoUrl;
      if (st.videoTitle) {
        el.dataset.t = st.videoTitle;
        const b = el.querySelector('b');
        if (b) b.textContent = st.videoTitle;
      }
      if (st.videoSubtitle) {
        el.dataset.g = st.videoSubtitle;
        const subs = el.querySelectorAll('span > span');
        const sub = subs[subs.length - 1];
        if (sub) sub.textContent = st.videoSubtitle;
      }
      const th = el.querySelector('.rb-th');
      if (th && thumbUrl) {
        th.style.backgroundImage = `url(${thumbUrl})`;
        th.style.backgroundSize = 'cover';
        th.style.backgroundPosition = 'center';
      }
      if (el.classList.contains('on')) {
        if (st.videoTitle && document.getElementById('rbT')) document.getElementById('rbT').textContent = st.videoTitle;
        if (st.videoSubtitle && document.getElementById('rbG')) document.getElementById('rbG').textContent = st.videoSubtitle;
      }
    } else if (el.classList.contains('rb-st')) {
      const targetEp = document.querySelector('.rb-it.on') || document.querySelector('.rb-it');
      if (targetEp && (youtubeId || directVideoUrl)) {
        targetEp.dataset.yt = youtubeId;
        targetEp.dataset.videoUrl = directVideoUrl;
      }
      const ph = el.querySelector('.rb-ph');
      if (thumbUrl) {
        el.style.backgroundImage = `linear-gradient(rgba(14,39,66,.28),rgba(14,39,66,.45)),url(${thumbUrl})`;
        el.style.backgroundSize = 'cover';
        el.style.backgroundPosition = 'center';
        if (ph) {
          ph.style.background = 'transparent';
          ph.textContent = st.videoTitle || (youtubeId ? `YouTube Video: ${youtubeId}` : ph.textContent);
        }
      }
      if (typeof window.__rbRefresh === 'function') window.__rbRefresh();
    } else if (el.classList.contains('pi')) {
      el.dataset.yt = youtubeId;
      el.dataset.videoUrl = directVideoUrl;
      if (st.videoTitle && el.querySelector('.ptx b')) el.querySelector('.ptx b').textContent = st.videoTitle;
      if (st.videoSubtitle && el.querySelector('.ptx span')) el.querySelector('.ptx span').textContent = st.videoSubtitle;
      if (st.videoQuote) el.dataset.q = st.videoQuote;
      const pth = el.querySelector('.pth');
      if (pth && thumbUrl) {
        pth.style.backgroundImage = `url(${thumbUrl})`;
        pth.style.backgroundSize = 'cover';
        pth.style.backgroundPosition = 'center';
      }
      if (el.classList.contains('on')) {
        if (st.videoTitle && document.getElementById('pn')) document.getElementById('pn').textContent = st.videoTitle;
        if (st.videoSubtitle && document.getElementById('pc')) document.getElementById('pc').textContent = st.videoSubtitle;
        if (st.videoQuote && document.getElementById('pq')) document.getElementById('pq').textContent = st.videoQuote;
      }
      if (typeof window.__psRefresh === 'function') window.__psRefresh();
    } else if (el.classList.contains('pst')) {
      const activeStory = document.querySelector('.pi.on') || document.querySelector('.pi');
      if (activeStory && (youtubeId || directVideoUrl)) {
        activeStory.dataset.yt = youtubeId;
        activeStory.dataset.videoUrl = directVideoUrl;
      }
      if (thumbUrl) {
        el.style.backgroundImage = `linear-gradient(rgba(14,39,66,.22),rgba(14,39,66,.55)),url(${thumbUrl})`;
        el.style.backgroundSize = 'cover';
        el.style.backgroundPosition = 'center';
        const pph = el.querySelector('.pph');
        if (pph) pph.textContent = youtubeId ? `YouTube: ${youtubeId}` : pph.textContent;
      }
      if (typeof window.__psRefresh === 'function') window.__psRefresh();
    }
    if (el.classList.contains('rb-it') && typeof window.__rbRefresh === 'function') {
      window.__rbRefresh();
    }
  } else {
    if (override.textContent !== null && override.textContent !== undefined) {
      setDirectText(el, override.textContent);
    }
  }

  if (el.tagName === 'A' && override.hrefUrl) {
    el.setAttribute('href', override.hrefUrl);
  }

  if (override.style && typeof override.style === 'object') {
    const s = override.style;
    if (s.color) el.style.color = s.color;
    if (s.backgroundColor) el.style.backgroundColor = s.backgroundColor;
    if (s.fontSize) el.style.fontSize = s.fontSize;
    if (s.textAlign) el.style.textAlign = s.textAlign;
    if (s.fontWeight) el.style.fontWeight = s.fontWeight;
  }

  if (override.hidden) {
    el.setAttribute('data-cms-hidden', '1');
  }
}

function applyGlobalSettings(settings, overrides) {
  if (!settings) return;

  // Logo text (if element isn't individually overridden)
  document.querySelectorAll('.logo').forEach((el) => {
    const key = el.getAttribute('data-cms-id');
    if (key && overrides[key]?.textContent) return;
    if (settings.brandLogoText && el.textContent.trim() === 'Logo') {
      el.textContent = settings.brandLogoText;
    }
  });

  // Header phone
  if (settings.headerPhone) {
    document.querySelectorAll('.hdp').forEach((el) => {
      const key = el.getAttribute('data-cms-id');
      if (key && overrides[key]?.textContent) return;
      el.textContent = settings.headerPhone;
      el.setAttribute('href', `tel:${settings.headerPhone.replace(/\s+/g, '')}`);
      el.setAttribute('aria-label', `Call ${settings.headerPhone}`);
    });
  }

  // Footer tagline & disclaimer
  if (settings.footerTagline) {
    const ftP = document.querySelector('.ft-br p');
    const key = ftP?.getAttribute('data-cms-id');
    if (ftP && !(key && overrides[key]?.textContent)) {
      ftP.textContent = settings.footerTagline;
    }
  }

  if (settings.footerDisclaimer || settings.copyrightText) {
    const fine = document.querySelector('.ft-bt .fine');
    const key = fine?.getAttribute('data-cms-id');
    if (fine && !(key && overrides[key]?.textContent)) {
      fine.textContent = [settings.footerDisclaimer, settings.copyrightText]
        .filter(Boolean)
        .join(' ');
    }
  }

  // Social links
  const socialMap = {
    Instagram: settings.socialInstagram,
    YouTube: settings.socialYoutube,
    LinkedIn: settings.socialLinkedin,
    Substack: settings.socialSubstack
  };
  document.querySelectorAll('.ft-so a').forEach((a) => {
    const label = a.getAttribute('aria-label') || a.getAttribute('title');
    if (label && socialMap[label]) {
      a.setAttribute('href', socialMap[label]);
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener');
    }
  });
}

function applyClientSeo(seo, settings) {
  if (!seo) return;
  if (seo.metaTitle) {
    const suffix = settings?.seoTitleSuffix;
    document.title = suffix && !seo.metaTitle.includes(suffix)
      ? `${seo.metaTitle} ${suffix}`.trim()
      : seo.metaTitle;
  }
  if (seo.metaDescription) {
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'description';
      document.head.appendChild(meta);
    }
    meta.content = seo.metaDescription;
  }
}

function injectRuntimeVisibilityCss() {
  if (document.getElementById('cms-runtime-css')) return;
  const style = document.createElement('style');
  style.id = 'cms-runtime-css';
  style.textContent = `
    body:not(.cms-editor-active) [data-cms-hidden="1"] { display: none !important; }
    body.cms-editor-active [data-cms-hidden="1"] { opacity: 0.28 !important; outline: 2px dashed #ef4444 !important; }
    [data-cms-has-img="1"] { padding: 0 !important; overflow: hidden !important; position: relative !important; }
    [data-cms-has-img="1"] > img.cms-slot-img {
      position: absolute !important; inset: 0 !important;
      width: 100% !important; height: 100% !important;
      object-fit: cover !important; display: block !important;
      border-radius: inherit !important;
    }
  `;
  document.head.appendChild(style);
}

function initVisualEditorBridge({ pageSlug, elementMap, originalMap, sections, overrides }) {
  document.body.classList.add('cms-editor-active');

  const editorStyle = document.createElement('style');
  editorStyle.id = 'cms-editor-overlay-css';
  editorStyle.textContent = `
    body.cms-editor-active [data-cms-id] {
      cursor: pointer !important;
      transition: outline-color .12s ease;
    }
    body.cms-editor-active [data-cms-id]:hover {
      outline: 2px solid rgba(37, 99, 235, 0.72) !important;
      outline-offset: 3px !important;
    }
    body.cms-editor-active [data-cms-selected="1"] {
      outline: 2px solid #2563eb !important;
      outline-offset: 4px !important;
      box-shadow: 0 0 0 4px rgba(37, 99, 235, 0.16) !important;
    }
    body.cms-editor-active [contenteditable="true"] {
      outline: 2px solid #059669 !important;
      outline-offset: 4px !important;
      cursor: text !important;
    }
    #cms-hover-badge {
      position: fixed;
      z-index: 999999;
      pointer-events: none;
      background: #1d4ed8;
      color: #fff;
      font: 600 11px/1.2 system-ui, -apple-system, sans-serif;
      padding: 4px 8px;
      border-radius: 6px;
      box-shadow: 0 4px 12px rgba(0,0,0,.22);
      display: none;
      letter-spacing: .02em;
    }
  `;
  document.head.appendChild(editorStyle);

  const badge = document.createElement('div');
  badge.id = 'cms-hover-badge';
  document.body.appendChild(badge);

  let editorMode = 'edit'; // 'edit' | 'preview'
  let selectedKey = null;
  let inlineEditingEl = null;
  const workingOverrides = structuredClone(overrides || {});

  function serializeElement(key) {
    const el = elementMap.get(key);
    if (!el) return null;
    const ov = workingOverrides[key] || {};
    const orig = originalMap.get(key) || {};
    const cs = getComputedStyle(el);
    const slotIsImg = isImageSlot(el);
    const slotIsVid = isVideoSlot(el);
    const slotImgEl = el.tagName === 'IMG' ? el : el.querySelector(':scope > img.cms-slot-img');
    const st = ov.style || {};

    let videoTitle = st.videoTitle || '';
    let videoSubtitle = st.videoSubtitle || '';
    let videoQuote = st.videoQuote || '';
    if (slotIsVid) {
      if (el.classList.contains('rb-it')) {
        if (!videoTitle) videoTitle = el.dataset.t || el.querySelector('b')?.textContent.trim() || '';
        if (!videoSubtitle) videoSubtitle = el.dataset.g || '';
      } else if (el.classList.contains('pi')) {
        if (!videoTitle) videoTitle = el.querySelector('.ptx b')?.textContent.trim() || '';
        if (!videoSubtitle) videoSubtitle = el.querySelector('.ptx span')?.textContent.trim() || '';
        if (!videoQuote) videoQuote = el.dataset.q || '';
      } else if (el.classList.contains('hx-vpz')) {
        if (!videoTitle) videoTitle = el.dataset.videoTitle || el.getAttribute('aria-label') || '';
        if (!videoSubtitle) videoSubtitle = el.querySelector('.hx-dur')?.textContent.trim() || '';
      }
    }

    return {
      elementKey: key,
      tagName: slotIsVid ? 'video' : (slotIsImg ? 'img' : el.tagName.toLowerCase()),
      isImage: slotIsImg,
      isVideo: slotIsVid,
      isLink: el.tagName === 'A',
      hasQuote: el.classList.contains('pi'),
      textContent: (slotIsImg || slotIsVid) ? '' : getDirectText(el),
      hrefUrl: el.tagName === 'A' ? el.getAttribute('href') || '' : '',
      srcUrl: slotImgEl ? (slotImgEl.getAttribute('src') || '') : (ov.srcUrl || ''),
      altText: slotImgEl ? (slotImgEl.getAttribute('alt') || '') : (ov.altText || orig.textContent?.trim() || ''),
      videoUrl: st.videoUrl || el.dataset.yt || el.dataset.videoUrl || '',
      videoTitle,
      videoSubtitle,
      videoQuote,
      style: st,
      computedColor: cs.color,
      computedFontSize: cs.fontSize,
      hidden: Boolean(ov.hidden),
      isModified: Boolean(workingOverrides[key]),
      originalText: orig.textContent || ''
    };
  }

  function selectKey(key, shouldScroll = false) {
    if (inlineEditingEl && inlineEditingEl.getAttribute('data-cms-id') !== key) {
      stopInlineEdit();
    }
    if (selectedKey && elementMap.get(selectedKey)) {
      elementMap.get(selectedKey).removeAttribute('data-cms-selected');
    }
    selectedKey = key;
    const el = elementMap.get(key);
    if (!el) return;
    el.setAttribute('data-cms-selected', '1');
    if (shouldScroll) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    window.parent.postMessage(
      { type: 'CMS_ELEMENT_SELECTED', payload: serializeElement(key) },
      '*'
    );
  }

  function stopInlineEdit() {
    if (!inlineEditingEl) return;
    inlineEditingEl.removeAttribute('contenteditable');
    inlineEditingEl = null;
  }

  function startInlineEdit(el) {
    if (!el || isImageSlot(el) || isVideoSlot(el)) return;
    stopInlineEdit();
    inlineEditingEl = el;
    el.setAttribute('contenteditable', 'plaintext-only');
    el.focus();
  }

  document.addEventListener('pointermove', (e) => {
    if (editorMode !== 'edit') {
      badge.style.display = 'none';
      return;
    }
    const target = e.target.closest('[data-cms-id]');
    if (!target) {
      badge.style.display = 'none';
      return;
    }
    const rect = target.getBoundingClientRect();
    const tag = isVideoSlot(target) ? 'video' : (isImageSlot(target) ? 'img' : target.tagName.toLowerCase());
    const key = target.getAttribute('data-cms-id');
    badge.textContent = `${tag.toUpperCase()} · ${key}`;
    badge.style.display = 'block';
    badge.style.left = `${Math.max(8, Math.min(window.innerWidth - 220, rect.left))}px`;
    badge.style.top = `${Math.max(8, rect.top - 24)}px`;
  }, true);

  document.addEventListener('click', (e) => {
    if (editorMode !== 'edit') return;
    const target = e.target.closest('[data-cms-id]');
    if (!target) return;

    const anchor = e.target.closest('a');
    if (anchor) e.preventDefault();

    e.stopPropagation();
    const key = target.getAttribute('data-cms-id');
    if (selectedKey === key && !isImageSlot(target) && !isVideoSlot(target)) {
      startInlineEdit(target);
    } else {
      selectKey(key, false);
    }
  }, true);

  document.addEventListener('dblclick', (e) => {
    if (editorMode !== 'edit') return;
    const target = e.target.closest('[data-cms-id]');
    if (!target || isImageSlot(target) || isVideoSlot(target)) return;
    e.preventDefault();
    e.stopPropagation();
    selectKey(target.getAttribute('data-cms-id'), false);
    startInlineEdit(target);
  }, true);

  document.addEventListener('input', (e) => {
    if (!inlineEditingEl || e.target !== inlineEditingEl) return;
    const key = inlineEditingEl.getAttribute('data-cms-id');
    const text = getDirectText(inlineEditingEl);
    workingOverrides[key] = {
      ...(workingOverrides[key] || {}),
      elementKey: key,
      tagName: inlineEditingEl.tagName.toLowerCase(),
      textContent: text
    };
    window.parent.postMessage(
      {
        type: 'CMS_ELEMENT_MUTATED',
        payload: { elementKey: key, patch: workingOverrides[key] }
      },
      '*'
    );
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      window.parent.postMessage({ type: 'CMS_SHORTCUT_SAVE' }, '*');
    }
  });

  window.addEventListener('message', (event) => {
    const msg = event.data;
    if (!msg || typeof msg !== 'object') return;

    if (msg.type === 'CMS_SET_MODE') {
      editorMode = msg.mode === 'preview' ? 'preview' : 'edit';
      document.body.classList.toggle('cms-editor-active', editorMode === 'edit');
      if (editorMode === 'preview') {
        stopInlineEdit();
        badge.style.display = 'none';
      }
    }

    if (msg.type === 'CMS_SELECT_ELEMENT' && msg.elementKey) {
      selectKey(msg.elementKey, true);
    }

    if (msg.type === 'CMS_UPDATE_ELEMENT' && msg.elementKey && msg.patch) {
      const key = msg.elementKey;
      const el = elementMap.get(key);
      if (!el) return;
      workingOverrides[key] = {
        ...(workingOverrides[key] || {}),
        ...msg.patch,
        elementKey: key,
        tagName: el.tagName.toLowerCase()
      };
      applyOverrideToElement(el, workingOverrides[key], originalMap.get(key));
    }

    if (msg.type === 'CMS_RESET_ELEMENT' && msg.elementKey) {
      const key = msg.elementKey;
      const el = elementMap.get(key);
      delete workingOverrides[key];
      if (el) {
        applyOverrideToElement(el, null, originalMap.get(key));
        window.parent.postMessage(
          { type: 'CMS_ELEMENT_SELECTED', payload: serializeElement(key) },
          '*'
        );
      }
    }

    if (msg.type === 'CMS_RESET_PAGE') {
      Object.keys(workingOverrides).forEach((k) => delete workingOverrides[k]);
      elementMap.forEach((el, k) => applyOverrideToElement(el, null, originalMap.get(k)));
      if (selectedKey) selectKey(selectedKey, false);
    }

    if (msg.type === 'CMS_REQUEST_TREE') {
      window.parent.postMessage(
        {
          type: 'CMS_TREE',
          payload: {
            pageSlug,
            sections,
            overrides: workingOverrides
          }
        },
        '*'
      );
    }
  });

  // Notify parent editor that canvas is ready
  window.parent.postMessage(
    {
      type: 'CMS_TREE',
      payload: {
        pageSlug,
        sections,
        overrides: workingOverrides
      }
    },
    '*'
  );
}

async function initCmsRuntime() {
  injectRuntimeVisibilityCss();
  const pageSlug = getPageSlug();
  const params = new URLSearchParams(location.search);
  const isEditorIframe = params.get('cmsEditor') === '1' && window.parent !== window;

  let data = window.__CMS_BOOTSTRAP__;
  if (!data || isEditorIframe) {
    try {
      const res = await fetch(`/api/cms/public?page=${encodeURIComponent(pageSlug)}`);
      if (res.ok) data = await res.json();
    } catch {
      // Static fallback without backend
    }
  }

  const { elementMap, originalMap, sections } = indexEditableElements();
  const overrides = data?.overrides || {};
  const settings = data?.settings || null;
  const seo = data?.seo || null;

  if (settings) applyGlobalSettings(settings, overrides);
  if (seo && !window.__CMS_BOOTSTRAP__) applyClientSeo(seo, settings);

  for (const [key, ov] of Object.entries(overrides)) {
    const el = elementMap.get(key);
    if (el) applyOverrideToElement(el, ov, originalMap.get(key));
  }

  if (data) {
    window.__CMS_LIVE__ = data;
    window.dispatchEvent(new CustomEvent('cms:ready', { detail: data }));
  }

  if (isEditorIframe) {
    initVisualEditorBridge({
      pageSlug,
      elementMap,
      originalMap,
      sections,
      overrides
    });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCmsRuntime);
} else {
  initCmsRuntime();
}
