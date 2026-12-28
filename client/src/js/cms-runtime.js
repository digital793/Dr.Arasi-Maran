/**
 * Dr. Arasi Maran — Live CMS Runtime & Webflow-style Visual Editor Bridge
 * Loaded on all 7 public pages.
 */

import { applyClinicSchedule } from './clinic-schedule.js';

const SKIP_TAGS = new Set([
  'SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'LINK', 'META', 'SOURCE', 'TRACK'
]);

const SKIP_CLASS_EXACT = new Set([
  'ld', 'ap-w', 'wd', 'hz-ic', 'hz-lb', 'rv-dim', 'stk-dim', 'ar', 'rg', 'rb-pg'
]);

const INLINE_FORMAT_TAGS = new Set(['EM', 'STRONG', 'B', 'I', 'SMALL', 'MARK', 'SUB', 'SUP', 'BR']);

const CONTAINER_TAGS = new Set([
  'HEADER', 'FOOTER', 'NAV', 'MAIN', 'SECTION', 'DIV', 'ARTICLE', 'ASIDE',
  'FIGURE', 'UL', 'OL', 'DL', 'FORM', 'TABLE', 'THEAD', 'TBODY', 'TR', 'PICTURE'
]);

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
      el.tagName === 'VIDEO' ||
      el.tagName === 'IFRAME' ||
      el.classList.contains('hx-vpz') ||
      el.classList.contains('rb-it') ||
      el.classList.contains('rb-st') ||
      el.classList.contains('pi') ||
      el.classList.contains('pst') ||
      el.classList.contains('v-rl-v') ||
      el.classList.contains('v-p2-stage') ||
      el.classList.contains('pd-pl-in')
    )
  );
}

function hasOnlyInlineFormatting(el) {
  if (!el || el.children.length === 0) return true;
  return [...el.children].every(
    (c) => (INLINE_FORMAT_TAGS.has(c.tagName) || c.classList.contains('ap-w') || c.classList.contains('wd')) && hasOnlyInlineFormatting(c)
  );
}

function isContainerLink(el) {
  if (!el || el.tagName !== 'A') return false;
  return Boolean(el.querySelector('h1, h2, h3, h4, h5, h6, p, div, ul, ol, dl, b, strong, figure, span:not(.ar):not(.hz-lb)'));
}

function isContainerNode(el) {
  if (!el) return false;
  if (CONTAINER_TAGS.has(el.tagName) || el.tagName === 'SVG' || el.tagName === 'svg') return true;
  if (isContainerLink(el)) return true;
  return Boolean(el.querySelector('h1, h2, h3, h4, h5, h6, p, div, ul, ol, dl, li, article, section, figure, img, video, iframe, svg, a, button, input, select, textarea, .ab3p-tx'));
}

function hasDirectTextOnly(el) {
  if (!el) return false;
  if (el.children.length === 0) return true;
  if (/^(H[1-6]|P|BLOCKQUOTE|SUMMARY|DT|DD|FIGCAPTION|LI)$/.test(el.tagName) && hasOnlyInlineFormatting(el)) {
    return true;
  }
  return false;
}

function shouldSkipNode(el) {
  if (!el || el.nodeType !== 1) return true;
  if (SKIP_TAGS.has(el.tagName)) return true;
  if (el.id === 'cms-hover-badge' || el.id === 'cms-sel-toolbar') return true;
  if (el.closest('.ld, .ap-w, .wd, .hz-ic, .hz-lb, #cms-hover-badge, #cms-sel-toolbar')) return true;
  for (const cls of el.classList) {
    if (SKIP_CLASS_EXACT.has(cls)) return true;
  }
  // Keep <svg> itself selectable as a whole diagram/icon, skip internal <path>/<circle>/<g> nodes
  const ownerSvg = el.closest('svg');
  if (ownerSvg && ownerSvg !== el) return true;
  // Don't split inline formatting children (<em>, <strong>) inside single headings/paragraphs
  if (INLINE_FORMAT_TAGS.has(el.tagName) && el.parentElement) {
    const pTag = el.parentElement.tagName;
    if (/^(H[1-6]|P|BLOCKQUOTE|SUMMARY|DT|DD|FIGCAPTION|LI)$/.test(pTag) && hasOnlyInlineFormatting(el.parentElement)) {
      return true;
    }
  }
  return false;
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
  const rawLabel = heading ? heading.textContent.trim().slice(0, 38) : '';
  const niceId = id.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  return {
    id,
    label: rawLabel || niceId || `Section ${index + 1}`
  };
}

function getDirectText(el) {
  if (!el) return '';
  if (el.children.length === 0) return el.textContent;

  // For headings, paragraphs, quotes, summaries, list items with simple inline formatting (e.g., <em>, <strong>), return full sentence
  if (/^(H[1-6]|P|BLOCKQUOTE|SUMMARY|DT|DD|FIGCAPTION|LI)$/.test(el.tagName) && hasOnlyInlineFormatting(el)) {
    return el.textContent;
  }

  // Otherwise gather direct text nodes (preserving sibling icons/badges like <span>01</span> or <svg>)
  let text = '';
  for (const node of el.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) text += node.textContent;
  }
  if (text.trim()) return text;

  // Fallback for buttons/links wrapping a single label <span> alongside an <svg>
  const textChild = [...el.children].find(
    (c) =>
      (c.tagName === 'SPAN' || c.tagName === 'B' || c.tagName === 'EM') &&
      !c.classList.contains('ar') &&
      !c.classList.contains('hz-ic') &&
      !c.classList.contains('rg') &&
      !c.classList.contains('hx-pi') &&
      c.textContent.trim().length > 0
  );
  if (textChild && el.children.length <= 3) {
    return textChild.textContent;
  }
  return el.textContent;
}

function setDirectText(el, newText) {
  if (!el) return;
  if (el.children.length === 0) {
    el.textContent = newText;
    return;
  }

  // Headings/paragraphs with only inline formatting tags can safely update textContent
  if (/^(H[1-6]|P|BLOCKQUOTE|SUMMARY|DT|DD|FIGCAPTION|LI)$/.test(el.tagName) && hasOnlyInlineFormatting(el)) {
    el.textContent = newText;
    return;
  }

  // Preserve child icons/badges (<svg>, <span class="ar">, <span>01</span>, etc.) by updating the direct text node
  const textNodes = [...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE);
  const nonEmptyTextNodes = textNodes.filter((n) => n.textContent.trim().length > 0);

  if (nonEmptyTextNodes.length > 0) {
    nonEmptyTextNodes[0].textContent = (nonEmptyTextNodes[0].textContent.startsWith(' ') ? ' ' : '') + newText;
    for (let i = 1; i < nonEmptyTextNodes.length; i++) {
      nonEmptyTextNodes[i].textContent = '';
    }
    return;
  }

  const textChild = [...el.children].find(
    (c) =>
      (c.tagName === 'SPAN' || c.tagName === 'B' || c.tagName === 'EM') &&
      !c.classList.contains('ar') &&
      !c.classList.contains('hz-ic') &&
      !c.classList.contains('rg') &&
      !c.classList.contains('hx-pi')
  );
  if (textChild) {
    textChild.textContent = newText;
    return;
  }

  el.prepend(document.createTextNode(newText));
}

function cleanOuterHtml(el) {
  if (!el) return '';
  const clone = el.cloneNode(true);
  const stripAttrs = (node) => {
    if (node.nodeType !== 1) return;
    node.removeAttribute('data-cms-id');
    node.removeAttribute('data-cms-selected');
    node.removeAttribute('data-cms-has-img');
    node.removeAttribute('data-cms-hidden');
    node.removeAttribute('data-cms-applied');
    node.removeAttribute('data-cms-section-key');
    node.removeAttribute('data-cms-code-dirty');
    node.removeAttribute('data-cms-custom-section');
    node.removeAttribute('contenteditable');
    if (node.classList) {
      ['ap-h', 'ap-t', 'ap-m', 'ap-in', 'rv', 'rv-on', 'hz-c', 'hz-bk', 'hz-pl'].forEach((c) => node.classList.remove(c));
      if (!node.getAttribute('class')?.trim()) node.removeAttribute('class');
    }
    // Remove injected CTA icon helper wrappers so source stays pure
    node.querySelectorAll(':scope > .hz-ic, :scope > .rv-dim, :scope > .stk-dim').forEach((n) => n.remove());
    // Unwrap .hz-lb text span back to direct text
    node.querySelectorAll(':scope > .hz-lb').forEach((lb) => {
      lb.replaceWith(document.createTextNode(lb.textContent));
    });
    // Unwrap .ap-w > span and .wd word wrappers
    node.querySelectorAll('.ap-w').forEach((w) => {
      const inner = w.querySelector(':scope > span');
      w.replaceWith(document.createTextNode((inner || w).textContent));
    });
    node.querySelectorAll('span.wd').forEach((w) => {
      w.replaceWith(document.createTextNode(w.textContent));
    });
    [...node.children].forEach(stripAttrs);
  };
  stripAttrs(clone);
  clone.normalize();
  return clone.outerHTML;
}

function compileHtmlNode(htmlString) {
  const tpl = document.createElement('template');
  tpl.innerHTML = String(htmlString || '').trim();
  const children = [...tpl.content.children].filter((el) => el.tagName !== 'SCRIPT');
  return children[0] || null;
}

function upsertScopedStyle(styleId, cssText) {
  const existing = document.querySelector(`style[data-cms-style="${CSS.escape(styleId)}"]`);
  const clean = String(cssText || '').trim();
  if (!clean) {
    if (existing) existing.remove();
    return;
  }
  const el = existing || document.createElement('style');
  el.setAttribute('data-cms-style', styleId);
  el.textContent = clean;
  if (!existing) document.head.appendChild(el);
}

function snapshotElement(el) {
  return {
    textContent: getDirectText(el),
    htmlContent: el.innerHTML,
    outerHtml: cleanOuterHtml(el),
    hrefUrl: el.tagName === 'A' ? el.getAttribute('href') : null,
    targetAttr: el.tagName === 'A' ? el.getAttribute('target') : null,
    srcUrl: el.tagName === 'IMG' ? el.getAttribute('src') : null,
    altText: el.tagName === 'IMG' ? (el.getAttribute('alt') || '') : null,
    inlineStyle: el.getAttribute('style') || '',
    hasImgAttr: el.hasAttribute('data-cms-has-img'),
    hiddenAttr: el.hasAttribute('data-cms-hidden')
  };
}

function injectCustomSectionsFromOverrides(overrides, replaceExisting = false) {
  if (!overrides || typeof overrides !== 'object') return;
  const entries = Object.entries(overrides).filter(([k]) => k.startsWith('__custom_section__:'));
  for (const [key, ov] of entries) {
    const secId = key.slice('__custom_section__:'.length);
    if (!secId) continue;
    const existing = document.querySelector(`[data-cms-custom-section="${CSS.escape(secId)}"]`) || document.getElementById(secId);

    if (ov.hidden && existing) {
      existing.setAttribute('data-cms-hidden', '1');
      continue;
    }

    const st = ov.style || {};
    if (st.css !== undefined) {
      upsertScopedStyle(secId, st.css);
    }

    if (!ov.htmlContent) continue;
    if (existing && !replaceExisting) {
      existing.setAttribute('data-cms-custom-section', secId);
      continue;
    }

    const node = compileHtmlNode(ov.htmlContent);
    if (!node) continue;
    node.setAttribute('data-cms-custom-section', secId);
    if (!node.id) node.id = secId;
    node.classList.add('ap-in');

    if (existing) {
      existing.replaceWith(node);
      continue;
    }

    const mainEl = document.querySelector('main') || document.body;
    const placement = st.placement || 'bottom';
    const anchorId = st.anchorSectionId || '';
    const anchor = anchorId ? document.getElementById(anchorId) : null;

    if (anchor && placement === 'before') {
      anchor.before(node);
    } else if (anchor && placement === 'after') {
      anchor.after(node);
    } else if (placement === 'top') {
      mainEl.prepend(node);
    } else {
      mainEl.append(node);
    }
  }
}

function getElementPreviewLabel(el, slotImg, slotVid, containerLink, isContainer) {
  const tag = el.tagName.toLowerCase();
  if (slotVid) {
    return (
      el.dataset.t ||
      el.querySelector('b')?.textContent.trim() ||
      el.getAttribute('aria-label') ||
      el.getAttribute('src')?.split('/').pop() ||
      el.textContent.trim().replace(/\s+/g, ' ').slice(0, 40) ||
      'Video'
    );
  }
  if (slotImg) {
    return (
      el.getAttribute('alt') ||
      el.getAttribute('src')?.split('/').pop() ||
      el.textContent.trim().replace(/\s+/g, ' ').slice(0, 40) ||
      'Image'
    );
  }
  if (tag === 'svg') {
    const idPart = el.id ? `#${el.id}` : '';
    const aria = el.getAttribute('aria-label') || '';
    const cls = [...el.classList].filter((c) => !['ap-in', 'on'].includes(c))[0];
    return aria || idPart || (cls ? `.${cls}` : 'SVG Vector');
  }
  if (containerLink || tag === 'button') {
    const t =
      el.querySelector('.ab3p-tt, h1, h2, h3, h4, b, strong')?.textContent.trim() ||
      getDirectText(el).trim() ||
      el.getAttribute('aria-label') ||
      el.textContent.trim();
    const clean = (t || '').replace(/\s+/g, ' ').slice(0, 40);
    if (clean) return clean;
  }
  if (isContainer) {
    const idPart = el.id ? `#${el.id}` : '';
    const clsList = [...el.classList].filter((c) => !['ap-h', 'ap-t', 'ap-m', 'ap-in', 'rv', 'rv-on', 'on', 'active'].includes(c));
    const clsPart = clsList.length ? `.${clsList.slice(0, 2).join('.')}` : '';
    const shortHeading = el.querySelector(':scope > h1, :scope > h2, :scope > h3, :scope > b, :scope > p')?.textContent.trim().replace(/\s+/g, ' ').slice(0, 26);
    if (idPart || clsPart) {
      return shortHeading ? `${idPart || clsPart} · ${shortHeading}` : `${idPart}${clsPart}`;
    }
    if (shortHeading) return shortHeading;
    const direct = getDirectText(el).trim().replace(/\s+/g, ' ').slice(0, 38);
    return direct || `${tag} container`;
  }
  const direct = getDirectText(el).trim().replace(/\s+/g, ' ').slice(0, 42);
  if (direct) return direct;
  const fallbackTxt = el.textContent.trim().replace(/\s+/g, ' ').slice(0, 42);
  if (fallbackTxt) return fallbackTxt;
  const aria = el.getAttribute('aria-label') || el.getAttribute('title') || '';
  if (aria) return aria.slice(0, 40);
  const cls = [...el.classList].filter((c) => !['ap-in', 'on'].includes(c))[0];
  return (el.id ? `#${el.id}` : cls ? `.${cls}` : tag.toUpperCase());
}

function indexEditableElements() {
  const topCandidates = [];
  const hdr = document.querySelector('body > header');
  if (hdr) topCandidates.push(hdr);
  const mainEl = document.querySelector('main');
  if (mainEl) {
    for (const child of mainEl.children) {
      if (!SKIP_TAGS.has(child.tagName) && !child.classList.contains('ld')) {
        topCandidates.push(child);
      }
    }
  }
  const ftr = document.querySelector('body > footer');
  if (ftr) topCandidates.push(ftr);
  // Also include floating top-level buttons like WhatsApp / chat pills inside body
  for (const child of document.body.children) {
    if (
      child === hdr || child === mainEl || child === ftr ||
      SKIP_TAGS.has(child.tagName) ||
      child.id === 'cms-hover-badge' ||
      child.id === 'cms-sel-toolbar' ||
      child.classList.contains('ld')
    ) continue;
    if (child.tagName === 'A' || child.tagName === 'BUTTON' || child.tagName === 'DIV' || child.tagName === 'SECTION') {
      topCandidates.push(child);
    }
  }

  const fallbackContainers = topCandidates.length ? topCandidates : [document.body];

  const elementMap = new Map();
  const originalMap = new Map();
  const sectionElMap = new Map();
  const sections = [];
  const seen = new Set();

  fallbackContainers.forEach((container, sIdx) => {
    const meta = getSectionMeta(container, sIdx);
    const secKey = `__sec__:${meta.id}`;
    sectionElMap.set(meta.id, container);
    elementMap.set(secKey, container);
    originalMap.set(secKey, snapshotElement(container));
    container.setAttribute('data-cms-section-key', secKey);

    const sectionItems = [];
    const tagCounters = {};

    const walk = (el, depth, parentKey) => {
      if (shouldSkipNode(el) || seen.has(el)) return;
      seen.add(el);

      const tag = el.tagName.toLowerCase();
      const slotImg = isImageSlot(el);
      const slotVid = isVideoSlot(el);
      const containerLink = isContainerLink(el);
      const containerNode = !slotImg && !slotVid && isContainerNode(el);

      tagCounters[tag] = (tagCounters[tag] || 0) + 1;
      const key = `${meta.id}.${tag}.${tagCounters[tag]}`;

      el.setAttribute('data-cms-id', key);
      elementMap.set(key, el);
      originalMap.set(key, snapshotElement(el));

      const label = getElementPreviewLabel(el, slotImg, slotVid, containerLink, containerNode);

      sectionItems.push({
        elementKey: key,
        parentKey,
        depth,
        sectionId: meta.id,
        tagName: slotVid ? 'video' : (slotImg ? 'img' : tag),
        label,
        isImage: slotImg,
        isVideo: slotVid,
        isLink: tag === 'a',
        isContainer: containerNode,
        isContainerLink: containerLink
      });

      // Do not descend into svg primitives or specialized video slots
      if (tag === 'svg' || slotVid) return;
      for (const child of el.children) {
        walk(child, depth + 1, key);
      }
    };

    if (container.tagName === 'A' || container.tagName === 'BUTTON') {
      // Floating top-level CTA/button outside main
      walk(container, 0, secKey);
    } else {
      for (const child of container.children) {
        walk(child, 0, secKey);
      }
    }

    const isCustom = container.hasAttribute('data-cms-custom-section');
    sections.push({
      id: meta.id,
      secKey,
      label: meta.label,
      tagName: container.tagName.toLowerCase(),
      isCustom,
      items: sectionItems
    });
  });

  return { elementMap, originalMap, sectionElMap, sections };
}

function applyOverrideToElement(el, override, original, elementMap) {
  if (!el) return el;

  // Full outerHTML code replacement override
  if (override?.style?.codeMode === 'outer' && override.htmlContent) {
    const key = override.elementKey || el.getAttribute('data-cms-id');
    const newEl = compileHtmlNode(override.htmlContent);
    if (newEl && el.parentNode) {
      if (key && !key.startsWith('__sec__:')) newEl.setAttribute('data-cms-id', key);
      if (el.hasAttribute('data-cms-custom-section')) {
        newEl.setAttribute('data-cms-custom-section', el.getAttribute('data-cms-custom-section'));
      }
      newEl.classList.add('ap-in');
      el.replaceWith(newEl);
      if (elementMap && key) elementMap.set(key, newEl);
      if (override.style?.customCss !== undefined && key) {
        const cssId = key.startsWith('__sec__:') ? key.slice('__sec__:'.length) : key;
        upsertScopedStyle(cssId, override.style.customCss);
      }
      if (override.hidden) newEl.setAttribute('data-cms-hidden', '1');
      return newEl;
    }
  }

  // Restore original first so removed fields revert cleanly
  if (original) {
    if (el.tagName === 'IMG') {
      if (original.srcUrl !== null) el.setAttribute('src', original.srcUrl);
      if (original.altText !== null) el.setAttribute('alt', original.altText);
    } else if (original.outerHtml && el.hasAttribute('data-cms-code-dirty')) {
      const restored = compileHtmlNode(original.outerHtml);
      if (restored && el.parentNode) {
        const key = el.getAttribute('data-cms-id');
        if (key) restored.setAttribute('data-cms-id', key);
        el.replaceWith(restored);
        if (elementMap && key) elementMap.set(key, restored);
        el = restored;
      }
    } else if (!isContainerNode(el) && !isVideoSlot(el) && !isImageSlot(el)) {
      el.innerHTML = original.htmlContent;
    }
    if (original.hasImgAttr) el.setAttribute('data-cms-has-img', '1');
    else el.removeAttribute('data-cms-has-img');
    if (el.tagName === 'A') {
      if (original.hrefUrl !== null) el.setAttribute('href', original.hrefUrl);
      if (original.targetAttr) el.setAttribute('target', original.targetAttr);
      else el.removeAttribute('target');
    }
    if (original.inlineStyle) el.setAttribute('style', original.inlineStyle);
    else el.removeAttribute('style');
    el.removeAttribute('data-cms-hidden');
  }

  if (!override) return el;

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
    } else if (el.classList.contains('v-rl-v')) {
      el.dataset.yt = youtubeId;
      el.dataset.videoUrl = directVideoUrl;
      if (st.videoQuote && el.querySelector('.v-rl-q q')) el.querySelector('.v-rl-q q').textContent = st.videoQuote;
      if (st.videoTitle && el.querySelector('.v-rl-q b')) el.querySelector('.v-rl-q b').textContent = st.videoTitle;
      if (st.videoSubtitle && el.querySelector('.v-rl-q small')) el.querySelector('.v-rl-q small').textContent = st.videoSubtitle;
      if (thumbUrl) {
        el.style.backgroundImage = `linear-gradient(rgba(14,39,66,.2),rgba(14,39,66,.78)),url(${thumbUrl})`;
        el.style.backgroundSize = 'cover';
        el.style.backgroundPosition = 'center';
      }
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
    } else if (el.tagName === 'VIDEO') {
      const targetSrc = directVideoUrl || st.videoUrl || '';
      if (targetSrc) el.setAttribute('src', targetSrc);
      if (st.videoTitle) el.setAttribute('title', st.videoTitle);
    } else if (el.tagName === 'IFRAME') {
      const embedUrl = youtubeId ? `https://www.youtube.com/embed/${encodeURIComponent(youtubeId)}` : directVideoUrl;
      if (embedUrl) el.setAttribute('src', embedUrl);
      if (st.videoTitle) el.setAttribute('title', st.videoTitle);
    } else if (el.classList.contains('v-p2-stage') || el.classList.contains('pd-pl-in')) {
      el.dataset.yt = youtubeId;
      el.dataset.videoUrl = directVideoUrl;
      if (youtubeId) el.setAttribute('href', `https://www.youtube.com/watch?v=${youtubeId}`);
      else if (directVideoUrl) el.setAttribute('href', directVideoUrl);
      if (st.videoTitle) {
        const b = el.querySelector('.v-p2-meta b, [data-pl-title]');
        if (b) b.textContent = st.videoTitle;
      }
      if (st.videoSubtitle) {
        const sm = el.querySelector('.v-p2-meta small, [data-pl-meta]');
        if (sm) sm.textContent = st.videoSubtitle;
      }
    }
    if (el.classList.contains('rb-it') && typeof window.__rbRefresh === 'function') {
      window.__rbRefresh();
    }
  } else if (!isContainerNode(el) || hasDirectTextOnly(el)) {
    if (override.textContent !== null && override.textContent !== undefined) {
      setDirectText(el, override.textContent);
    }
  }

  if (el.tagName === 'A') {
    if (override.hrefUrl !== null && override.hrefUrl !== undefined && override.hrefUrl !== '') {
      el.setAttribute('href', override.hrefUrl);
    }
    if (override.style?.openInNewTab) {
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener');
    }
  }

  if (override.style && typeof override.style === 'object') {
    const s = override.style;
    if (s.color) el.style.color = s.color;
    if (s.backgroundColor) el.style.backgroundColor = s.backgroundColor;
    if (s.fontSize) el.style.fontSize = s.fontSize;
    if (s.textAlign) el.style.textAlign = s.textAlign;
    if (s.fontWeight) el.style.fontWeight = s.fontWeight;
    if (s.padding) el.style.padding = s.padding;
    if (s.margin) el.style.margin = s.margin;
    if (s.borderRadius) el.style.borderRadius = s.borderRadius;
    if (s.display) el.style.display = s.display;
    if (s.gap) el.style.gap = s.gap;
    if (s.width) el.style.width = s.width;
    if (s.maxWidth) el.style.maxWidth = s.maxWidth;
    if (s.border) el.style.border = s.border;
    if (s.opacity) el.style.opacity = s.opacity;
  }

  if (override.hidden) {
    el.setAttribute('data-cms-hidden', '1');
  }
  return el;
}

function applyGlobalSettings(settings, overrides) {
  if (!settings) return;

  document.querySelectorAll('.logo').forEach((el) => {
    const key = el.getAttribute('data-cms-id');
    if (key && overrides[key]?.textContent) return;
    if (settings.brandLogoText && el.textContent.trim() === 'Logo') {
      el.textContent = settings.brandLogoText;
    }
  });

  if (settings.headerPhone) {
    document.querySelectorAll('.hdp').forEach((el) => {
      const key = el.getAttribute('data-cms-id');
      if (key && overrides[key]?.textContent) return;
      el.textContent = settings.headerPhone;
      el.setAttribute('href', `tel:${settings.headerPhone.replace(/\s+/g, '')}`);
      el.setAttribute('aria-label', `Call ${settings.headerPhone}`);
    });
  }

  if (settings.headerCtaText) {
    document.querySelectorAll('#hd .hb > .btn').forEach((el) => setDirectText(el, settings.headerCtaText));
  }

  // Footer notices: only the wording after the bold label (and before any links) is replaced
  const slot = (name) => document.querySelector(`[data-setting="${name}"]`);
  const setAfterLabel = (el, text) => {
    const label = el?.querySelector('b');
    if (!label || !text) return;
    while (label.nextSibling) label.nextSibling.remove();
    label.after(' ' + text);
  };
  setAfterLabel(slot('footerDisclaimer'), settings.footerDisclaimer);
  setAfterLabel(slot('footerDisclosure'), settings.footerDisclosure);
  if (settings.copyrightText && slot('copyrightText')?.firstChild?.nodeType === 3) {
    slot('copyrightText').firstChild.textContent = settings.copyrightText + ' · ';
  }
  const sos = settings.emergencyNotice?.trim().match(/^([^.?!]*[.?!])\s*([\s\S]*)$/);
  const sosEl = slot('emergencyNotice');
  if (sos && sosEl?.querySelector('b')) {
    sosEl.querySelector('b').textContent = sos[1];
    setAfterLabel(sosEl, sos[2]);
  }

  const socialMap = {
    Instagram: settings.socialInstagram,
    YouTube: settings.socialYoutube,
    LinkedIn: settings.socialLinkedin,
    Substack: settings.socialSubstack
  };
  document.querySelectorAll('.ft-so a, .v-soc a').forEach((a) => {
    const key = a.getAttribute('data-cms-id');
    if (key && overrides[key]?.hrefUrl) return;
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

function initVisualEditorBridge(ctx) {
  let { pageSlug, elementMap, originalMap, sectionElMap, sections, overrides } = ctx;
  document.body.classList.add('cms-editor-active');

  const editorStyle = document.createElement('style');
  editorStyle.id = 'cms-editor-overlay-css';
  editorStyle.textContent = `
    body.cms-editor-active [data-cms-id] {
      cursor: pointer !important;
      pointer-events: auto !important;
      transition: outline-color .12s ease;
    }
    body.cms-editor-active :is(.band-r, .hz-glow, .hz-topg, .v-fl, .gh, .stk-dim, .rv-dim, .ab6-slot, .tr-tick) {
      pointer-events: none !important;
    }
    body.cms-editor-active [data-cms-id]:hover {
      outline: 2px solid rgba(37, 99, 235, 0.72) !important;
      outline-offset: 2px !important;
    }
    body.cms-editor-active [data-cms-selected="1"] {
      outline: 2px solid #2563eb !important;
      outline-offset: 3px !important;
      box-shadow: 0 0 0 4px rgba(37, 99, 235, 0.16) !important;
      opacity: 1 !important;
    }
    body.cms-editor-active [contenteditable="true"],
    body.cms-editor-active [contenteditable="plaintext-only"] {
      outline: 2px solid #059669 !important;
      outline-offset: 4px !important;
      cursor: text !important;
    }
    #cms-hover-badge {
      position: fixed;
      z-index: 999998;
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
    #cms-sel-toolbar {
      position: fixed;
      z-index: 999999;
      display: none;
      align-items: center;
      gap: 4px;
      background: #0f172a;
      color: #fff;
      padding: 4px 6px;
      border-radius: 8px;
      box-shadow: 0 8px 24px rgba(2,6,23,.32);
      border: 1px solid rgba(255,255,255,.15);
      font: 600 11px/1.2 system-ui, -apple-system, sans-serif;
    }
    #cms-sel-toolbar button {
      background: rgba(255,255,255,.1);
      color: #f8fafc;
      border: 0;
      border-radius: 5px;
      padding: 4px 7px;
      font: inherit;
      cursor: pointer;
      white-space: nowrap;
    }
    #cms-sel-toolbar button:hover {
      background: #2563eb;
      color: #fff;
    }
    #cms-sel-toolbar .cms-tb-tag {
      color: #93c5fd;
      padding: 0 4px;
      font-weight: 700;
    }
  `;
  document.head.appendChild(editorStyle);

  const badge = document.createElement('div');
  badge.id = 'cms-hover-badge';
  document.body.appendChild(badge);

  const selToolbar = document.createElement('div');
  selToolbar.id = 'cms-sel-toolbar';
  selToolbar.innerHTML =
    '<span class="cms-tb-tag" data-tb-tag>EL</span>' +
    '<button type="button" data-tb-action="parent" title="Select parent element">↑ Parent</button>' +
    '<button type="button" data-tb-action="section" title="Select entire section">↑ Section</button>' +
    '<button type="button" data-tb-action="code" title="Edit HTML & CSS code">&lt;/&gt; Code</button>' +
    '<button type="button" data-tb-action="add-section" title="Add custom code section below">+ Section</button>';
  document.body.appendChild(selToolbar);

  let editorMode = 'edit';
  let selectedKey = null;
  let inlineEditingEl = null;
  const workingOverrides = structuredClone(overrides || {});
  const pristineOuterHtmlMap = new Map();
  originalMap.forEach((orig, k) => {
    if (orig?.outerHtml) pristineOuterHtmlMap.set(k, orig.outerHtml);
  });

  function postTree() {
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

  function reindex() {
    const next = indexEditableElements();
    elementMap = next.elementMap;
    sectionElMap = next.sectionElMap;
    sections = next.sections;
    next.originalMap.forEach((orig, k) => {
      if (!pristineOuterHtmlMap.has(k) && orig?.outerHtml) {
        pristineOuterHtmlMap.set(k, orig.outerHtml);
      }
      if (!originalMap.has(k)) {
        originalMap.set(k, orig);
      }
    });
    // Ensure any dynamically registered parent containers keep working if still in DOM
    postTree();
  }

  function positionSelToolbar() {
    if (editorMode !== 'edit' || !selectedKey) {
      selToolbar.style.display = 'none';
      return;
    }
    const el = elementMap.get(selectedKey);
    if (!el || !el.isConnected) {
      selToolbar.style.display = 'none';
      return;
    }
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) {
      selToolbar.style.display = 'none';
      return;
    }
    const isSec = selectedKey.startsWith('__sec__:') || selectedKey.startsWith('__custom_section__:');
    selToolbar.querySelector('[data-tb-tag]').textContent = isSec ? 'SECTION' : el.tagName;
    selToolbar.querySelector('[data-tb-action="parent"]').style.display = isSec ? 'none' : '';
    selToolbar.querySelector('[data-tb-action="section"]').style.display = isSec ? 'none' : '';
    selToolbar.style.display = 'flex';
    const top = Math.max(6, r.top > 38 ? r.top - 34 : Math.min(window.innerHeight - 36, r.bottom + 6));
    const left = Math.max(8, Math.min(window.innerWidth - 320, r.left));
    selToolbar.style.top = `${top}px`;
    selToolbar.style.left = `${left}px`;
  }

  addEventListener('scroll', positionSelToolbar, { passive: true });
  addEventListener('resize', positionSelToolbar);

  function findSectionIdForEl(el) {
    if (!el) return '';
    for (const [id, secEl] of sectionElMap.entries()) {
      if (secEl === el || secEl.contains(el)) return id;
    }
    return '';
  }

  function serializeElement(key) {
    const el = elementMap.get(key);
    if (!el) return null;
    const ov = workingOverrides[key] || {};
    const orig = originalMap.get(key) || {};
    const cs = getComputedStyle(el);
    const isSectionContainer = key.startsWith('__sec__:') || key.startsWith('__custom_section__:');
    const slotIsImg = !isSectionContainer && isImageSlot(el);
    const slotIsVid = !isSectionContainer && isVideoSlot(el);
    const containerLink = !isSectionContainer && isContainerLink(el);
    const slotImgEl = el.tagName === 'IMG' ? el : el.querySelector(':scope > img.cms-slot-img');
    const st = ov.style || {};

    const parentA = !isSectionContainer && el.tagName !== 'A' ? el.closest('a[data-cms-id]') : null;
    const parentLinkKey = parentA ? parentA.getAttribute('data-cms-id') : '';
    const parentOv = parentLinkKey ? (workingOverrides[parentLinkKey] || {}) : {};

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
      } else if (el.classList.contains('v-rl-v')) {
        if (!videoTitle) videoTitle = el.querySelector('.v-rl-q b')?.textContent.trim() || '';
        if (!videoSubtitle) videoSubtitle = el.querySelector('.v-rl-q small')?.textContent.trim() || '';
        if (!videoQuote) videoQuote = el.querySelector('.v-rl-q q')?.textContent.trim() || '';
      } else if (el.classList.contains('hx-vpz')) {
        if (!videoTitle) videoTitle = el.dataset.videoTitle || el.getAttribute('aria-label') || '';
        if (!videoSubtitle) videoSubtitle = el.querySelector('.hx-dur')?.textContent.trim() || '';
      } else if (el.classList.contains('v-p2-stage') || el.classList.contains('pd-pl-in')) {
        if (!videoTitle) videoTitle = el.querySelector('.v-p2-meta b, [data-pl-title]')?.textContent.trim() || '';
        if (!videoSubtitle) videoSubtitle = el.querySelector('.v-p2-meta small, [data-pl-meta]')?.textContent.trim() || '';
      } else if (el.tagName === 'VIDEO' || el.tagName === 'IFRAME') {
        if (!videoTitle) videoTitle = el.getAttribute('title') || el.getAttribute('aria-label') || '';
      }
    }

    const sectionId = findSectionIdForEl(el);
    const customSecId = el.getAttribute('data-cms-custom-section') || (key.startsWith('__custom_section__:') ? key.slice('__custom_section__:'.length) : '');
    const cssLookupId = customSecId || (isSectionContainer ? sectionId : key);
    const existingCss = document.querySelector(`style[data-cms-style="${CSS.escape(cssLookupId)}"]`)?.textContent || st.customCss || st.css || '';
    const containerNode = isSectionContainer || (!slotIsImg && !slotIsVid && isContainerNode(el));
    const canEditText = !isSectionContainer && !slotIsImg && !slotIsVid && !containerLink && (!containerNode || hasDirectTextOnly(el));

    // Build DOM ancestor breadcrumb from section root down to current element
    const ancestors = [];
    const secEl = sectionId ? sectionElMap.get(sectionId) : null;
    if (secEl && sectionId) {
      ancestors.push({
        elementKey: `__sec__:${sectionId}`,
        tagName: secEl.tagName.toLowerCase(),
        label: secEl.id ? `#${secEl.id}` : secEl.tagName.toLowerCase()
      });
    }
    const chain = [];
    let cur = el;
    while (cur && cur !== document.body && cur !== secEl) {
      const k = cur.getAttribute('data-cms-id');
      if (k) {
        const cls = [...cur.classList].filter((c) => !['ap-h', 'ap-t', 'ap-m', 'ap-in', 'rv', 'rv-on', 'on', 'active'].includes(c))[0];
        chain.unshift({
          elementKey: k,
          tagName: cur.tagName.toLowerCase(),
          label: cur.id ? `#${cur.id}` : cls ? `.${cls}` : cur.tagName.toLowerCase()
        });
      }
      cur = cur.parentElement;
    }
    ancestors.push(...chain);

    // Direct indexed children (makes picking inside containers effortless)
    const childItems = [];
    if (containerNode) {
      for (const ch of el.children) {
        const ck = ch.getAttribute('data-cms-id');
        if (ck) {
          childItems.push({
            elementKey: ck,
            tagName: isVideoSlot(ch) ? 'video' : isImageSlot(ch) ? 'img' : ch.tagName.toLowerCase(),
            label: getElementPreviewLabel(ch, isImageSlot(ch), isVideoSlot(ch), isContainerLink(ch), isContainerNode(ch))
          });
        }
      }
    }

    const detectedVideoSrc =
      st.videoUrl ||
      el.dataset.yt ||
      el.dataset.videoUrl ||
      (el.tagName === 'IFRAME' || el.tagName === 'VIDEO' ? (el.getAttribute('src') || el.querySelector('source')?.getAttribute('src') || '') : '') ||
      (el.tagName === 'A' && isVideoSlot(el) ? (el.getAttribute('href') || '') : '');

    return {
      elementKey: key,
      sectionId,
      isSectionContainer,
      isCustomSection: Boolean(customSecId),
      customSectionId: customSecId,
      isContainer: containerNode,
      ancestors,
      childItems,
      tagName: slotIsVid ? 'video' : (slotIsImg ? 'img' : el.tagName.toLowerCase()),
      isImage: slotIsImg,
      isVideo: slotIsVid,
      isLink: el.tagName === 'A',
      isContainerLink: containerLink,
      canEditText,
      hasQuote: el.classList.contains('pi') || el.classList.contains('v-rl-v'),
      textContent: canEditText ? getDirectText(el) : '',
      outerHtml: cleanOuterHtml(el),
      originalOuterHtml: pristineOuterHtmlMap.get(key) || orig.outerHtml || cleanOuterHtml(el),
      customCss: existingCss,
      hrefUrl: el.tagName === 'A' ? (ov.hrefUrl ?? el.getAttribute('href') ?? '') : '',
      openInNewTab: el.tagName === 'A' ? Boolean(st.openInNewTab ?? (el.getAttribute('target') === '_blank')) : false,
      parentLinkKey,
      parentHrefUrl: parentA ? (parentOv.hrefUrl ?? parentA.getAttribute('href') ?? '') : '',
      parentOpenInNewTab: parentA ? Boolean(parentOv.style?.openInNewTab ?? (parentA.getAttribute('target') === '_blank')) : false,
      srcUrl: slotImgEl ? (slotImgEl.getAttribute('src') || '') : (ov.srcUrl || ''),
      altText: slotImgEl ? (slotImgEl.getAttribute('alt') || '') : (ov.altText || orig.textContent?.trim() || ''),
      videoUrl: detectedVideoSrc,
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
    requestAnimationFrame(positionSelToolbar);
  }

  selToolbar.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tb-action]');
    if (!btn || !selectedKey) return;
    e.preventDefault();
    e.stopPropagation();
    const act = btn.dataset.tbAction;
    const el = elementMap.get(selectedKey);
    if (!el) return;

    if (act === 'parent') {
      const secId = findSectionIdForEl(el);
      const secEl = secId ? sectionElMap.get(secId) : null;
      const parentIndexed = el.parentElement?.closest('[data-cms-id], [data-cms-section-key]');
      if (!parentIndexed || el === secEl || parentIndexed === document.body) {
        if (secId) selectKey(`__sec__:${secId}`, false);
        return;
      }
      const pKey = parentIndexed.getAttribute('data-cms-id') || parentIndexed.getAttribute('data-cms-section-key');
      if (pKey) selectKey(pKey, false);
    } else if (act === 'section') {
      const secId = findSectionIdForEl(el);
      if (secId) selectKey(`__sec__:${secId}`, false);
    } else if (act === 'code') {
      window.parent.postMessage({ type: 'CMS_OPEN_CODE_TAB', payload: serializeElement(selectedKey) }, '*');
    } else if (act === 'add-section') {
      const secId = findSectionIdForEl(el);
      window.parent.postMessage({ type: 'CMS_OPEN_ADD_SECTION', payload: { anchorSectionId: secId } }, '*');
    }
  });

  function stopInlineEdit() {
    if (!inlineEditingEl) return;
    inlineEditingEl.removeAttribute('contenteditable');
    inlineEditingEl = null;
  }

  function startInlineEdit(el) {
    if (!el || isImageSlot(el) || isVideoSlot(el) || isContainerLink(el) || (isContainerNode(el) && !hasDirectTextOnly(el))) return;
    stopInlineEdit();
    inlineEditingEl = el;
    el.setAttribute('contenteditable', 'plaintext-only');
    el.focus();
  }

  function pickTargetAtPoint(e) {
    if (e.target?.closest?.('#cms-sel-toolbar, #cms-hover-badge')) return null;
    const stack = document.elementsFromPoint(e.clientX, e.clientY);
    for (const node of stack) {
      if (node.closest('#cms-sel-toolbar, #cms-hover-badge, .ld')) continue;
      if (node.matches('.band-r, .hz-glow, .hz-topg, .v-fl, .gh, .stk-dim, .rv-dim, .ab6-slot, .tr-tick')) continue;
      const hit = node.closest('[data-cms-id]');
      if (hit) {
        const cs = getComputedStyle(hit);
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) {
          continue;
        }
        return hit;
      }
    }
    return e.target?.closest?.('[data-cms-id], [data-cms-section-key]') || null;
  }

  document.addEventListener('pointermove', (e) => {
    if (editorMode !== 'edit') {
      badge.style.display = 'none';
      return;
    }
    const target = pickTargetAtPoint(e);
    if (!target) {
      badge.style.display = 'none';
      return;
    }
    const rect = target.getBoundingClientRect();
    const tag = isVideoSlot(target)
      ? 'video'
      : isImageSlot(target)
        ? 'img'
        : target.tagName.toLowerCase();
    const key = target.getAttribute('data-cms-id') || target.getAttribute('data-cms-section-key');
    badge.textContent = `${tag.toUpperCase()} · ${key}`;
    badge.style.display = 'block';
    badge.style.left = `${Math.max(8, Math.min(window.innerWidth - 240, rect.left))}px`;
    badge.style.top = `${Math.max(8, rect.top - 24)}px`;
  }, true);

  document.addEventListener('click', (e) => {
    if (editorMode !== 'edit') return;
    if (e.target?.closest?.('#cms-sel-toolbar')) return;
    const target = pickTargetAtPoint(e);
    if (!target) return;

    const anchor = e.target.closest('a');
    const button = e.target.closest('button');
    if (anchor || button) e.preventDefault();

    e.stopPropagation();
    const key = target.getAttribute('data-cms-id') || target.getAttribute('data-cms-section-key');
    if (!key) return;
    if (selectedKey === key && !isImageSlot(target) && !isVideoSlot(target) && !isContainerLink(target) && (!isContainerNode(target) || hasDirectTextOnly(target))) {
      startInlineEdit(target);
    } else {
      selectKey(key, false);
    }
  }, true);

  document.addEventListener('dblclick', (e) => {
    if (editorMode !== 'edit') return;
    if (e.target?.closest?.('#cms-sel-toolbar')) return;
    const target = pickTargetAtPoint(e);
    if (!target || isImageSlot(target) || isVideoSlot(target) || isContainerLink(target) || (isContainerNode(target) && !hasDirectTextOnly(target))) return;
    e.preventDefault();
    e.stopPropagation();
    const key = target.getAttribute('data-cms-id');
    if (key) {
      selectKey(key, false);
      startInlineEdit(target);
    }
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
        selToolbar.style.display = 'none';
      } else {
        positionSelToolbar();
      }
    }

    if (msg.type === 'CMS_SELECT_ELEMENT' && msg.elementKey) {
      const k = msg.elementKey.startsWith('__custom_section__:')
        ? '__sec__:' + msg.elementKey.slice('__custom_section__:'.length)
        : msg.elementKey;
      selectKey(k, true);
    }

    if (msg.type === 'CMS_SELECT_PARENT') {
      selToolbar.querySelector('[data-tb-action="parent"]')?.click();
    }

    if (msg.type === 'CMS_SELECT_SECTION' && msg.sectionId) {
      const key = `__sec__:${msg.sectionId}`;
      if (elementMap.has(key)) {
        selectKey(key, true);
        if (msg.openCode) {
          window.parent.postMessage({ type: 'CMS_OPEN_CODE_TAB', payload: serializeElement(key) }, '*');
        }
      }
    }

    if (msg.type === 'CMS_APPLY_ELEMENT_CODE' && msg.elementKey) {
      const key = msg.elementKey;
      const el = elementMap.get(key);
      if (!el) return;
      const origOuter = pristineOuterHtmlMap.get(key) || cleanOuterHtml(el);
      const isCustomSec = el.hasAttribute('data-cms-custom-section');
      const customSecId = el.getAttribute('data-cms-custom-section') || '';
      const newEl = compileHtmlNode(msg.outerHtml || '');
      if (!newEl) return;

      if (key.startsWith('__sec__:') && el.id && !newEl.id) newEl.id = el.id;
      if (isCustomSec && customSecId) {
        newEl.setAttribute('data-cms-custom-section', customSecId);
        if (!newEl.id) newEl.id = customSecId;
      }
      newEl.setAttribute('data-cms-code-dirty', '1');
      newEl.classList.add('ap-in');
      el.replaceWith(newEl);

      const cssKey = customSecId || (key.startsWith('__sec__:') ? key.slice('__sec__:'.length) : key);
      if (msg.customCss !== undefined) {
        upsertScopedStyle(cssKey, msg.customCss);
      }

      if (isCustomSec && customSecId) {
        const csKey = `__custom_section__:${customSecId}`;
        const prev = workingOverrides[csKey] || {};
        workingOverrides[csKey] = {
          ...prev,
          elementKey: csKey,
          tagName: 'custom-section',
          htmlContent: cleanOuterHtml(newEl),
          style: {
            ...(prev.style || {}),
            css: msg.customCss !== undefined ? msg.customCss : prev.style?.css || ''
          }
        };
        reindex();
        selectKey(`__sec__:${customSecId}`, false);
        window.parent.postMessage(
          { type: 'CMS_ELEMENT_MUTATED', payload: { elementKey: csKey, patch: workingOverrides[csKey], reindexed: true } },
          '*'
        );
      } else {
        if (!key.startsWith('__sec__:')) {
          newEl.setAttribute('data-cms-id', key);
        }
        elementMap.set(key, newEl);
        workingOverrides[key] = {
          ...(workingOverrides[key] || {}),
          elementKey: key,
          tagName: newEl.tagName.toLowerCase(),
          htmlContent: cleanOuterHtml(newEl),
          style: {
            ...(workingOverrides[key]?.style || {}),
            codeMode: 'outer',
            originalOuterHtml: origOuter,
            customCss: msg.customCss !== undefined ? msg.customCss : workingOverrides[key]?.style?.customCss || ''
          }
        };
        reindex();
        // Re-attach elementMap reference after reindex if section container or custom wrapper
        if (!elementMap.has(key)) elementMap.set(key, newEl);
        selectKey(key, false);
        window.parent.postMessage(
          { type: 'CMS_ELEMENT_MUTATED', payload: { elementKey: key, patch: workingOverrides[key], reindexed: true } },
          '*'
        );
      }
    }

    if (msg.type === 'CMS_INSERT_CUSTOM_SECTION' && msg.sectionId && msg.html) {
      const secId = String(msg.sectionId).replace(/[^a-zA-Z0-9_-]/g, '');
      const csKey = `__custom_section__:${secId}`;
      const patch = {
        elementKey: csKey,
        tagName: 'custom-section',
        htmlContent: msg.html,
        style: {
          css: msg.css || '',
          label: msg.label || 'Custom Section',
          placement: msg.placement || 'after',
          anchorSectionId: msg.anchorSectionId || ''
        },
        hidden: false
      };
      workingOverrides[csKey] = patch;
      injectCustomSectionsFromOverrides({ [csKey]: patch }, true);
      reindex();
      selectKey(`__sec__:${secId}`, true);
      window.parent.postMessage(
        { type: 'CMS_ELEMENT_MUTATED', payload: { elementKey: csKey, patch, reindexed: true } },
        '*'
      );
    }

    if (msg.type === 'CMS_DELETE_CUSTOM_SECTION' && msg.sectionId) {
      const secId = String(msg.sectionId).replace(/[^a-zA-Z0-9_-]/g, '');
      const csKey = `__custom_section__:${secId}`;
      document.querySelector(`[data-cms-custom-section="${CSS.escape(secId)}"]`)?.remove();
      document.querySelector(`style[data-cms-style="${CSS.escape(secId)}"]`)?.remove();
      delete workingOverrides[csKey];
      selectedKey = null;
      selToolbar.style.display = 'none';
      reindex();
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
      applyOverrideToElement(el, workingOverrides[key], originalMap.get(key), elementMap);
      positionSelToolbar();
    }

    if (msg.type === 'CMS_RESET_ELEMENT' && msg.elementKey) {
      const key = msg.elementKey;
      const el = elementMap.get(key);
      delete workingOverrides[key];
      if (el) {
        applyOverrideToElement(el, null, originalMap.get(key), elementMap);
        reindex();
        window.parent.postMessage(
          { type: 'CMS_ELEMENT_SELECTED', payload: serializeElement(key) },
          '*'
        );
      }
    }

    if (msg.type === 'CMS_RESET_PAGE') {
      Object.keys(workingOverrides).forEach((k) => delete workingOverrides[k]);
      document.querySelectorAll('[data-cms-custom-section]').forEach((n) => n.remove());
      document.querySelectorAll('style[data-cms-style]').forEach((n) => n.remove());
      elementMap.forEach((el, k) => applyOverrideToElement(el, null, originalMap.get(k), elementMap));
      reindex();
      if (selectedKey && elementMap.has(selectedKey)) selectKey(selectedKey, false);
      else selToolbar.style.display = 'none';
    }

    if (msg.type === 'CMS_REQUEST_TREE') {
      postTree();
    }
  });

  postTree();

  // Re-index automatically after page scripts mount dynamic lists/videos (e.g. podcast grid, tabs)
  let mutTimer = null;
  const scheduleReindex = () => {
    clearTimeout(mutTimer);
    mutTimer = setTimeout(() => {
      const prevCount = elementMap.size;
      const next = indexEditableElements();
      elementMap = next.elementMap;
      sectionElMap = next.sectionElMap;
      sections = next.sections;
      next.originalMap.forEach((orig, k) => {
        if (!pristineOuterHtmlMap.has(k) && orig?.outerHtml) pristineOuterHtmlMap.set(k, orig.outerHtml);
        if (!originalMap.has(k)) originalMap.set(k, orig);
      });
      // Re-apply any saved overrides for newly mounted dynamic elements
      for (const [key, ov] of Object.entries(workingOverrides)) {
        if (key.startsWith('__custom_section__:')) continue;
        const targetEl = elementMap.get(key);
        if (targetEl && !targetEl.hasAttribute('data-cms-applied')) {
          applyOverrideToElement(targetEl, ov, originalMap.get(key), elementMap);
          targetEl.setAttribute('data-cms-applied', '1');
        }
      }
      if (selectedKey && elementMap.has(selectedKey)) {
        elementMap.get(selectedKey).setAttribute('data-cms-selected', '1');
        requestAnimationFrame(positionSelToolbar);
      }
      if (elementMap.size !== prevCount) {
        postTree();
      }
    }, 280);
  };

  window.addEventListener('load', scheduleReindex, { once: true });
  setTimeout(scheduleReindex, 500);

  const mainRoot = document.querySelector('main') || document.body;
  const domObs = new MutationObserver((mutations) => {
    const meaningful = mutations.some((m) =>
      [...m.addedNodes].some(
        (n) =>
          n.nodeType === 1 &&
          n.id !== 'cms-hover-badge' &&
          n.id !== 'cms-sel-toolbar' &&
          !n.classList?.contains('ap-w') &&
          !n.classList?.contains('wd') &&
          !n.classList?.contains('hz-ic') &&
          !n.classList?.contains('hz-lb')
      )
    );
    if (meaningful) scheduleReindex();
  });
  domObs.observe(mainRoot, { childList: true, subtree: true });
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

  // The 404 page shares the site settings and clinic details, but has no page content or SEO of its own
  const isNotFound = Boolean(document.getElementById('pg-404'));
  const overrides = (!isNotFound && data?.overrides) || {};
  const settings = data?.settings || null;
  const seo = (!isNotFound && data?.seo) || null;

  // 1. Inject any custom sections saved in DB that are not yet compiled in HTML
  injectCustomSectionsFromOverrides(overrides, false);

  // 2. Index elements (including newly injected custom sections)
  let { elementMap, originalMap, sectionElMap, sections } = indexEditableElements();

  if (settings) applyGlobalSettings(settings, overrides);
  applyClinicSchedule(data?.hospitals);
  if (seo && !window.__CMS_BOOTSTRAP__) applyClientSeo(seo, settings);

  // 3. Pass A: apply outerHTML code overrides first, then re-index any newly added children
  let hadOuterCode = false;
  for (const [key, ov] of Object.entries(overrides)) {
    if (key.startsWith('__custom_section__:')) continue;
    if (ov?.style?.codeMode === 'outer' && ov.htmlContent) {
      const el = elementMap.get(key);
      if (el) {
        const nextEl = applyOverrideToElement(el, ov, originalMap.get(key), elementMap);
        nextEl?.setAttribute('data-cms-applied', '1');
        hadOuterCode = true;
      }
    }
  }
  if (hadOuterCode) {
    const next = indexEditableElements();
    elementMap = next.elementMap;
    originalMap = next.originalMap;
    sectionElMap = next.sectionElMap;
    sections = next.sections;
  }

  // 4. Pass B: apply visual property/text/image/link/video overrides
  for (const [key, ov] of Object.entries(overrides)) {
    if (key.startsWith('__custom_section__:')) continue;
    if (ov?.style?.codeMode === 'outer' && ov.htmlContent) continue;
    const el = elementMap.get(key);
    if (el) {
      const nextEl = applyOverrideToElement(el, ov, originalMap.get(key), elementMap);
      nextEl?.setAttribute('data-cms-applied', '1');
    }
  }

  // Public fallback: apply overrides for elements mounted dynamically after DOMContentLoaded
  if (!isEditorIframe && Object.keys(overrides).length > 0) {
    window.addEventListener('load', () => {
      const fresh = indexEditableElements();
      for (const [key, ov] of Object.entries(overrides)) {
        if (key.startsWith('__custom_section__:')) continue;
        const el = fresh.elementMap.get(key);
        if (el && !el.hasAttribute('data-cms-applied')) {
          const nextEl = applyOverrideToElement(el, ov, fresh.originalMap.get(key), fresh.elementMap);
          nextEl?.setAttribute('data-cms-applied', '1');
        }
      }
    }, { once: true });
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
      sectionElMap,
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
