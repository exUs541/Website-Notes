// richtext.js - WebNote rich text and media helpers
//
// Shared by the content script, the dashboard and the print view (no DOM of its own, nothing
// here talks to chrome.storage):
//   - renderMarkdown(): the small Markdown dialect of comments, always returns safe HTML
//   - sanitizeNoteHtml(): cleans the HTML of a note body before it is shown anywhere
//   - media in notes: prepare files (downscale, size limits), build / hydrate / serialize figures
//
// A media figure is stored in the note body as an empty element that only references the file:
//   <figure class="wn-media" data-wn-m="ID" data-kind="image" data-w="240" data-su="https://…" data-st="Title"></figure>
// The file itself (a data URL) lives once in the storage key `media`, so typing in a note never
// rewrites megabytes of pictures. hydrate() fills the figures, serialize() empties them again.
(function (root) {
  'use strict';
  if (root.WebNoteRich) return;

  const tr = (key, params) => (root.WebNoteI18n ? root.WebNoteI18n.t(key, params) : key);

  const escapeHtml = (v) => String(v ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  // Only web pages can be linked; javascript:, data: and the like are dropped.
  function safeHref(url) {
    try {
      const u = new URL(String(url).trim());
      return (u.protocol === 'http:' || u.protocol === 'https:') ? u.href : '';
    } catch (_) {
      return '';
    }
  }

  // ── Markdown for comments ─────────────────────────────────────────────────────
  // **bold**  *italic* or _italic_  ++underline++  ~~strikethrough~~  `code`  [text](https://…)
  // and lines that start with "- " become a bullet list. The text is escaped first, so the result
  // can never contain markup that the user did not get through one of these rules.
  function inlineMarkdown(escaped) {
    const codes = [];
    let s = escaped.replace(/`([^`\n]+)`/g, (_, code) => `\u0000${codes.push(code) - 1}\u0000`);
    s = s
      .replace(/\*\*(?=\S)(.+?)(?<=\S)\*\*/g, '<strong>$1</strong>')
      .replace(/\+\+(?=\S)(.+?)(?<=\S)\+\+/g, '<u>$1</u>')
      .replace(/~~(?=\S)(.+?)(?<=\S)~~/g, '<s>$1</s>')
      .replace(/(^|[^*\w])\*(?=[^\s*])(.+?)(?<=[^\s*])\*(?!\*)/g, '$1<em>$2</em>')
      .replace(/(^|[^\w])_(?=[^\s_])(.+?)(?<=[^\s_])_(?!\w)/g, '$1<em>$2</em>')
      .replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (m, label, url) => {
        const href = safeHref(url.replace(/&amp;/g, '&'));
        return href ? `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${label}</a>` : m;
      });
    return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[Number(i)]}</code>`);
  }

  function renderMarkdown(text) {
    const lines = String(text ?? '').replace(/\r\n?/g, '\n').split('\n');
    const out = [];
    let list = false;
    for (const line of lines) {
      const item = /^\s*[-*]\s+(.*)$/.exec(line);
      if (item) {
        if (!list) { out.push('<ul>'); list = true; }
        out.push(`<li>${inlineMarkdown(escapeHtml(item[1]))}</li>`);
        continue;
      }
      if (list) { out.push('</ul>'); list = false; }
      out.push(`${inlineMarkdown(escapeHtml(line))}<br>`);
    }
    if (list) out.push('</ul>');
    // The line break after the last line is not wanted.
    return out.join('').replace(/(<br>)+$/, '').replace(/<br>(?=<ul>)/g, '');
  }

  // ── Sanitizer for note bodies ─────────────────────────────────────────────────
  const ALLOWED_TAGS = new Set(['A', 'B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'DEL', 'INS', 'MARK', 'CODE', 'PRE',
    'P', 'DIV', 'SPAN', 'BR', 'HR', 'UL', 'OL', 'LI', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BLOCKQUOTE', 'IMG', 'FIGURE',
    'FIGCAPTION', 'FONT', 'SUP', 'SUB', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TD', 'TH']);
  const DROP_WITH_CONTENT = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'LINK', 'META', 'BASE', 'FORM',
    'SVG', 'MATH', 'TEMPLATE', 'NOSCRIPT', 'TEXTAREA', 'SELECT', 'INPUT', 'BUTTON', 'VIDEO', 'AUDIO', 'CANVAS']);
  const ALLOWED_STYLE = new Set(['color', 'background-color', 'font-weight', 'font-style', 'font-size', 'text-decoration',
    'text-decoration-line', 'text-align', 'width', 'height', 'max-width']);
  const FIGURE_ATTRS = new Set(['data-wn-m', 'data-kind', 'data-w', 'data-su', 'data-st']);
  const DATA_IMAGE = /^data:image\/(png|jpe?g|gif|webp|avif|bmp);base64,[a-z0-9+/=]+$/i;

  function cleanStyle(el) {
    const kept = [];
    for (const prop of [...el.style]) {
      const value = el.style.getPropertyValue(prop);
      if (ALLOWED_STYLE.has(prop) && !/url\(|expression|javascript:/i.test(value)) kept.push(`${prop}: ${value}`);
    }
    if (kept.length) el.setAttribute('style', kept.join('; '));
    else el.removeAttribute('style');
  }

  function cleanNode(el) {
    for (const child of [...el.children]) {
      const tag = child.tagName.toUpperCase();
      if (DROP_WITH_CONTENT.has(tag)) { child.remove(); continue; }
      cleanNode(child); // the children first, so that an unwrapped element is already clean
      if (!ALLOWED_TAGS.has(tag)) { child.replaceWith(...child.childNodes); continue; }

      const isFigure = tag === 'FIGURE' && child.classList.contains('wn-media');
      for (const attr of [...child.attributes]) {
        const name = attr.name.toLowerCase();
        const value = attr.value.trim();
        let keep = false;
        if (name === 'style') { cleanStyle(child); continue; }
        if (name === 'href' && tag === 'A') keep = !!safeHref(value) || value.startsWith('#');
        else if (name === 'src' && tag === 'IMG') keep = /^https?:/i.test(value) || DATA_IMAGE.test(value);
        else if (name === 'class') keep = isFigure && value === 'wn-media';
        else if (isFigure && FIGURE_ATTRS.has(name)) keep = true;
        else keep = ['title', 'alt', 'colspan', 'rowspan', 'color', 'size', 'target', 'rel'].includes(name);
        if (!keep) child.removeAttribute(attr.name);
      }
      if (tag === 'A') { child.setAttribute('target', '_blank'); child.setAttribute('rel', 'noopener noreferrer'); }
    }
  }

  function sanitizeNoteHtml(html) {
    const doc = new DOMParser().parseFromString(String(html ?? ''), 'text/html');
    cleanNode(doc.body);
    return doc.body.innerHTML;
  }

  // ── Media files ───────────────────────────────────────────────────────────────
  const LIMITS = {
    maxSide: 1800,            // pictures are scaled down to this many pixels on the long side
    keepAsIs: 600 * 1024,     // a smaller picture is stored untouched
    inputImage: 20 * 1024 * 1024,
    gif: 6 * 1024 * 1024,
    video: 12 * 1024 * 1024,
  };
  const IMAGE_TYPES = /^image\/(png|jpe?g|webp|gif|avif|bmp)$/;
  const VIDEO_TYPES = /^video\/(mp4|webm|ogg)$/;

  class MediaError extends Error {
    constructor(code) { super(code); this.code = code; } // 'type' | 'tooLarge'
  }

  const readDataUrl = (blob) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

  const newMediaId = () => `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

  // Turns a picture or video file into { kind, src, mime }. Pictures are re-encoded when that makes
  // them smaller, GIFs stay untouched so that they keep moving.
  async function prepareFile(file) {
    if (VIDEO_TYPES.test(file.type)) {
      if (file.size > LIMITS.video) throw new MediaError('tooLarge');
      return { kind: 'video', src: await readDataUrl(file), mime: file.type };
    }
    if (!IMAGE_TYPES.test(file.type)) throw new MediaError('type');
    if (file.size > LIMITS.inputImage) throw new MediaError('tooLarge');
    if (file.type === 'image/gif') {
      if (file.size > LIMITS.gif) throw new MediaError('tooLarge');
      return { kind: 'image', src: await readDataUrl(file), mime: file.type };
    }
    const original = await readDataUrl(file);
    let bitmap;
    try { bitmap = await createImageBitmap(file); } catch (_) { return { kind: 'image', src: original, mime: file.type }; }
    const scale = Math.min(1, LIMITS.maxSide / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size <= LIMITS.keepAsIs) { bitmap.close?.(); return { kind: 'image', src: original, mime: file.type }; }
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.9));
    if (blob && blob.size < file.size) return { kind: 'image', src: await readDataUrl(blob), mime: 'image/webp' };
    return { kind: 'image', src: original, mime: file.type };
  }

  // A base64 data URL as a Blob. Not fetch(): the content security policy of a page can forbid that.
  function dataUrlToBlob(dataUrl) {
    const m = /^data:([^;,]+);base64,/.exec(dataUrl);
    if (!m) throw new MediaError('type');
    const bytes = atob(dataUrl.slice(m[0].length));
    const array = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) array[i] = bytes.charCodeAt(i);
    return new Blob([array], { type: m[1] });
  }

  // A data URL (screenshots come as one) as a record, same limits as a file.
  const prepareDataUrl = (dataUrl) => prepareFile(dataUrlToBlob(dataUrl));

  // ── Figures ───────────────────────────────────────────────────────────────────
  const ICON = (path) => `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  const FIG_ICONS = {
    close: ICON('<path d="M18 6 6 18M6 6l12 12"/>'),
    fit: ICON('<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>'),
    pen: ICON('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>'),
    link: ICON('<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>'),
  };

  const MIN_WIDTH = 60;

  // An empty figure that points to a stored file. `source` = { url, title } tells where it came from.
  function createFigure(doc, { id, kind, width = 240, source }) {
    const fig = doc.createElement('figure');
    fig.className = 'wn-media';
    fig.dataset.wnM = id;
    fig.dataset.kind = kind;
    fig.dataset.w = String(Math.round(width));
    if (source?.url) fig.dataset.su = source.url;
    if (source?.title) fig.dataset.st = source.title;
    return fig;
  }

  const sourceOf = (fig) => ({ url: safeHref(fig.dataset.su || ''), title: fig.dataset.st || '' });

  function hostOf(url) {
    try { return new URL(url).hostname.replace(/^www\./, ''); } catch (_) { return url; }
  }

  // The "Source: …" line under a figure.
  function renderSource(fig, editable) {
    let cap = fig.querySelector('.wn-src');
    if (!cap) { cap = fig.ownerDocument.createElement('figcaption'); cap.className = 'wn-src'; fig.appendChild(cap); }
    cap.replaceChildren();
    const { url, title } = sourceOf(fig);
    if (url || title) {
      cap.append(`${tr('media.source')}: `);
      if (url) {
        const a = fig.ownerDocument.createElement('a');
        a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.textContent = title || hostOf(url);
        a.title = url;
        cap.appendChild(a);
      } else {
        cap.append(title);
      }
    }
    if (editable) {
      const btn = fig.ownerDocument.createElement('button');
      btn.type = 'button';
      btn.className = 'wn-src-edit';
      btn.title = tr('media.editSource');
      btn.innerHTML = url || title ? FIG_ICONS.pen : `${FIG_ICONS.link}<span>${escapeHtml(tr('media.addSource'))}</span>`;
      cap.appendChild(btn);
    }
    cap.hidden = !editable && !url && !title;
  }

  // ctx: { getSrc(id), editable, onChange(), onEditDrawing(fig) }
  function hydrateFigure(fig, ctx) {
    if (fig.dataset.hydrated) return;
    fig.dataset.hydrated = '1';
    fig.contentEditable = 'false';
    const doc = fig.ownerDocument;
    const kind = fig.dataset.kind || 'image';
    const width = Math.max(MIN_WIDTH, parseInt(fig.dataset.w, 10) || 240);
    fig.style.width = `${width}px`;
    fig.replaceChildren();

    const box = doc.createElement('div');
    box.className = 'wn-m-box';
    const src = ctx.getSrc(fig.dataset.wnM);
    if (!src) {
      const gone = doc.createElement('div');
      gone.className = 'wn-m-missing';
      gone.textContent = tr('media.missing');
      box.appendChild(gone);
    } else if (kind === 'video') {
      const video = doc.createElement('video');
      video.className = 'wn-m-el';
      video.controls = true;
      video.preload = 'metadata';
      video.src = src;
      box.appendChild(video);
    } else {
      const img = doc.createElement('img');
      img.className = 'wn-m-el';
      img.alt = '';
      img.draggable = false;
      img.src = src;
      box.appendChild(img);
    }
    fig.appendChild(box);
    renderSource(fig, ctx.editable);
    if (!ctx.editable) return;

    const tools = doc.createElement('div');
    tools.className = 'wn-m-tools';
    const button = (cls, icon, title, onClick) => {
      const b = doc.createElement('button');
      b.type = 'button';
      b.className = `wn-m-btn ${cls}`;
      b.title = title;
      b.innerHTML = icon;
      b.addEventListener('mousedown', (e) => e.preventDefault());
      b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); onClick(); });
      tools.appendChild(b);
    };
    if (kind === 'drawing' && ctx.onEditDrawing) button('wn-m-edit', FIG_ICONS.pen, tr('media.editDrawing'), () => ctx.onEditDrawing(fig));
    button('wn-m-fit', FIG_ICONS.fit, tr('media.fitWidth'), () => setWidth(fig, fig.parentElement ? fig.parentElement.clientWidth - 32 : 240, ctx));
    button('wn-m-del', FIG_ICONS.close, tr('media.remove'), () => { fig.remove(); ctx.onChange(); });
    box.appendChild(tools);

    const rz = doc.createElement('div');
    rz.className = 'wn-m-rz';
    rz.title = tr('media.resize');
    rz.addEventListener('pointerdown', (e) => startResize(e, fig, rz, ctx));
    rz.addEventListener('dblclick', () => setWidth(fig, fig.parentElement ? fig.parentElement.clientWidth - 32 : 240, ctx));
    box.appendChild(rz);

    fig.addEventListener('click', (e) => {
      if (!e.target.closest('.wn-src-edit')) return;
      e.preventDefault();
      editSource(fig, ctx);
    });
  }

  function setWidth(fig, width, ctx) {
    const w = Math.max(MIN_WIDTH, Math.round(width));
    fig.dataset.w = String(w);
    fig.style.width = `${w}px`;
    ctx.onChange();
  }

  // Dragging the corner scales the picture; the ratio is kept because only the width is stored.
  function startResize(e, fig, handle, ctx) {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startW = fig.offsetWidth;
    const scale = fig.getBoundingClientRect().width / (startW || 1) || 1; // the page may be zoomed
    handle.setPointerCapture(e.pointerId);
    const move = (ev) => {
      const max = fig.parentElement ? fig.parentElement.clientWidth - 8 : 4000;
      const w = Math.max(MIN_WIDTH, Math.min(max, startW + (ev.clientX - startX) / scale));
      fig.style.width = `${Math.round(w)}px`;
    };
    const end = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', end);
      handle.removeEventListener('pointercancel', end);
      setWidth(fig, fig.offsetWidth, ctx);
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
  }

  // Replaces the source line by a text field: a web address becomes a link, any other text a plain label.
  function editSource(fig, ctx) {
    const cap = fig.querySelector('.wn-src');
    if (!cap) return;
    const doc = fig.ownerDocument;
    const { url, title } = sourceOf(fig);
    cap.replaceChildren();
    const input = doc.createElement('input');
    input.type = 'text';
    input.className = 'wn-src-input';
    input.value = url || title;
    input.placeholder = tr('media.sourcePlaceholder');
    cap.appendChild(input);
    input.focus();
    input.select();
    let done = false;
    const finish = (commit) => {
      if (done) return;
      done = true;
      if (commit) {
        const value = input.value.trim();
        const href = safeHref(value);
        delete fig.dataset.su;
        delete fig.dataset.st;
        if (href) fig.dataset.su = href;
        else if (value) fig.dataset.st = value;
        if (href && title && url === href) fig.dataset.st = title; // same link: keep its title
        ctx.onChange();
      }
      renderSource(fig, true);
    };
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') { e.preventDefault(); finish(true); }
      if (e.key === 'Escape') { e.preventDefault(); finish(false); }
    });
    input.addEventListener('blur', () => finish(true));
  }

  function hydrate(container, ctx) {
    container.querySelectorAll('figure.wn-media').forEach((fig) => hydrateFigure(fig, ctx));
  }

  // The HTML of a note body as it is stored: figures are reduced to their reference again.
  function serialize(body) {
    const clone = body.cloneNode(true);
    clone.querySelectorAll('figure.wn-media').forEach((fig) => {
      fig.replaceChildren();
      fig.removeAttribute('style');
      fig.removeAttribute('contenteditable');
      fig.removeAttribute('data-hydrated');
    });
    return clone.innerHTML;
  }

  // Ids of the media files that the given note bodies refer to.
  function referencedIds(htmlList) {
    const ids = new Set();
    for (const html of htmlList) {
      for (const m of String(html || '').matchAll(/data-wn-m="([^"]+)"/g)) ids.add(m[1]);
    }
    return ids;
  }

  // Styles of the figures, shared by the note, the dashboard and the print view (`scope` = parent selector).
  function figureCss(scope = '') {
    const s = scope ? `${scope} ` : '';
    return `
${s}.wn-media { position: relative; display: block; width: 240px; max-width: 100%; margin: 8px 0; box-sizing: border-box; user-select: none; -webkit-user-select: none; }
${s}.wn-media .wn-m-box { position: relative; line-height: 0; border-radius: 6px; overflow: hidden; border: 1px solid rgba(15, 23, 42, 0.12); background: #fff; }
${s}.wn-media .wn-m-el { display: block; width: 100%; height: auto; max-width: 100%; margin: 0; }
${s}.wn-media .wn-m-missing { padding: 18px 10px; line-height: 1.4; font-size: 12px; color: #64748b; text-align: center; }
${s}.wn-media .wn-m-tools { position: absolute; top: 6px; right: 6px; display: none; gap: 4px; }
${s}.wn-media:hover .wn-m-tools { display: flex; }
${s}.wn-media .wn-m-btn { width: 24px; height: 24px; padding: 0; border: none; border-radius: 6px; cursor: pointer; display: flex; align-items: center; justify-content: center; color: #fff; background: rgba(15, 23, 42, 0.72); }
${s}.wn-media .wn-m-btn:hover { background: rgba(15, 23, 42, 0.92); }
${s}.wn-media .wn-m-del:hover { background: #dc2626; }
${s}.wn-media .wn-m-rz { position: absolute; right: 0; bottom: 0; width: 20px; height: 20px; cursor: nwse-resize; display: none; touch-action: none; background: linear-gradient(135deg, transparent 50%, rgba(99, 102, 241, 0.95) 50%); }
${s}.wn-media:hover .wn-m-rz { display: block; }
${s}.wn-media .wn-src { margin-top: 3px; font-size: 11px; line-height: 1.4; color: #64748b; word-break: break-word; user-select: text; -webkit-user-select: text; }
${s}.wn-media .wn-src a { color: #4f46e5; text-decoration: underline; }
${s}.wn-media .wn-src-edit { display: inline-flex; align-items: center; gap: 4px; margin-left: 6px; padding: 1px 4px; border: none; border-radius: 4px; background: transparent; color: #64748b; font: inherit; cursor: pointer; vertical-align: middle; opacity: 0; }
${s}.wn-media:hover .wn-src-edit, ${s}.wn-media .wn-src-edit:focus-visible { opacity: 1; }
${s}.wn-media .wn-src-edit:hover { background: rgba(99, 102, 241, 0.12); color: #4f46e5; }
${s}.wn-media .wn-src-input { width: 100%; box-sizing: border-box; padding: 3px 6px; border: 1px solid #a5b4fc; border-radius: 4px; font: inherit; color: #1e293b; background: #fff; user-select: text; -webkit-user-select: text; }
`;
  }

  root.WebNoteRich = {
    escapeHtml, safeHref, renderMarkdown, sanitizeNoteHtml,
    LIMITS, MediaError, newMediaId, prepareFile, prepareDataUrl, dataUrlToBlob,
    createFigure, hydrate, hydrateFigure, serialize, referencedIds, figureCss, sourceOf,
  };
})(typeof self !== 'undefined' ? self : window);
