// comments.js - WebNote comments on text and elements
//
// A comment is attached to a text the user selected or, without a selection, to the HTML element
// under the right-click. The text gets a dotted underline and a small comment icon; hovering the
// icon (or the text) shows the comment, clicking the icon edits it. Comments are written in a small
// Markdown dialect (see WebNoteRich.renderMarkdown).
//
//   comment = { id, url, type: 'text' | 'element', text, prefix, suffix, selector, tag, body, figures, color?, icon?, created, updated }
//   (color is a #rrggbb string; missing = the default amber, so the user can apply a colour logic of their own)
//   `figures` holds the pictures of the comment in the format of note bodies (see richtext.js).
//
// The text of a comment is found again by its words (with some words before and after it, to tell
// equal phrases apart), an element by its CSS path. A comment whose anchor is gone from the page stays
// stored and comes back as soon as the anchor does.
//
// The anchor text is wrapped in <span class="webnote-cm"> on the page itself (so that it scrolls,
// reflows and prints with the text); icon and comment card live in the extension's shadow root.
(function (root) {
  'use strict';
  if (root.WebNoteComments) return;

  const Rich = root.WebNoteRich;
  const CONTEXT_CHARS = 32;     // words saved before and after the anchor text
  const MAX_ANCHOR = 4000;      // longer selections are cut off
  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'OPTION', 'TEMPLATE']);
  const OWN_IDS = new Set(['webnote-shadow-host', 'webnote-print-appendix']);
  const MARKER = 22;            // diameter of the comment icon
  const MAX_REPAINTS = 6;       // tries to bring a vanished anchor back (dynamic pages)

  let ctx = null;               // { getShadow, tr, normUrl, save, isActive, getSrc, saveMedia, mediaError }
  let comments = [];
  let layer = null;             // the shadow-root layer that holds icons and the card
  let card = null;
  let current = null;           // { id, mode: 'view' | 'edit', isNew }
  let hideTimer = 0;
  let frame = 0;
  let observer = null;
  let repaints = new Map();     // id -> number of repaint tries
  const spans = new Map();      // id -> [span, ...] (text comments)
  const markers = new Map();    // id -> button

  const tr = (key, params) => ctx.tr(key, params);

  // ── Colours ───────────────────────────────────────────────────────────────────
  const DEFAULT_COLOR = '#f59e0b';
  const COLORS = ['#f59e0b', '#ef4444', '#f97316', '#84cc16', '#22c55e', '#14b8a6', '#3b82f6', '#8b5cf6', '#ec4899', '#64748b'];
  const HEX = /^#[0-9a-f]{6}$/i;
  const colorOf = (c) => (c && HEX.test(c.color || '') ? c.color.toLowerCase() : DEFAULT_COLOR);
  const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const tint = (hex, a) => `rgba(${channels(hex).join(', ')}, ${a})`;
  // A darker shade of the colour, for text such as the [n] marks in print.
  const inkOf = (c) => `rgb(${channels(colorOf(c)).map((v) => Math.round(v * 0.72)).join(', ')})`;

  function styleSpan(span, color) {
    span.style.backgroundColor = tint(color, 0.22);
    span.style.borderBottom = `2px dotted ${color}`;
    span.style.borderRadius = '2px';
    span.style.setProperty('--wn-ch', tint(color, 0.42)); // hover colour, used by PAGE_CSS
  }

  // Shows `color` on everything that belongs to the comment.
  function applyColor(c, color) {
    (spans.get(c.id) || []).forEach((s) => styleSpan(s, color));
    const m = markers.get(c.id);
    if (m) m.style.background = color;
    if (card && current?.id === c.id) {
      card.style.setProperty('--wn-cm-color', color);
      if (frameEl) frameEl.style.setProperty('--wn-cm-color', color);
    }
  }
  const here = () => ctx.normUrl(location.href);
  const pageComments = () => comments.filter((c) => ctx.normUrl(c.url) === here());

  // ── Page styles ───────────────────────────────────────────────────────────────
  const PAGE_CSS = `
.webnote-hl, .webnote-cm { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.webnote-cm:hover { background-color: var(--wn-ch, rgba(245, 158, 11, 0.42)) !important; }
@media print {
  #webnote-shadow-host { display: none !important; }
  .webnote-cm { cursor: auto !important; }
}`;

  let styled = false;
  function installPageStyles() {
    if (styled) return;
    styled = true;
    try {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(PAGE_CSS);
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    } catch (_) { /* the inline styles of the spans are enough */ }
  }

  // ── Finding and wrapping text ─────────────────────────────────────────────────
  // All visible text of the page as one string, plus where each text node sits in it.
  function collectText() {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        if (n.nodeType === Node.TEXT_NODE) return NodeFilter.FILTER_ACCEPT;
        return SKIP_TAGS.has(n.tagName) || OWN_IDS.has(n.id) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP;
      },
    });
    const nodes = [];
    let text = '';
    while (walker.nextNode()) {
      const node = walker.currentNode;
      nodes.push({ node, start: text.length, end: text.length + node.nodeValue.length });
      text += node.nodeValue;
    }
    return { nodes, text };
  }

  // Start and end of a range inside the string of collectText(), or null.
  function rangeOffsets(range, collected) {
    let start = -1;
    let end = -1;
    for (const entry of collected.nodes) {
      if (!range.intersectsNode(entry.node)) continue;
      const s = entry.node === range.startContainer ? range.startOffset : 0;
      const e = entry.node === range.endContainer ? range.endOffset : entry.node.nodeValue.length;
      if (s >= e) continue;
      if (start < 0) start = entry.start + s;
      end = entry.start + e;
    }
    return start < 0 ? null : { start, end };
  }

  function findOffsets(c, collected) {
    const { text } = collected;
    const prefix = c.prefix || '';
    const suffix = c.suffix || '';
    for (const [before, after] of [[prefix, suffix], [prefix, ''], ['', suffix], ['', '']]) {
      const at = text.indexOf(before + c.text + after);
      if (at >= 0) return { start: at + before.length, end: at + before.length + c.text.length };
      if (!before && !after) break;
    }
    return null;
  }

  function wrapOffsets(c, collected, offsets) {
    const made = [];
    for (const entry of collected.nodes) {
      const s = Math.max(offsets.start, entry.start) - entry.start;
      const e = Math.min(offsets.end, entry.end) - entry.start;
      if (s >= e || !/\S/.test(entry.node.nodeValue.slice(s, e))) continue;
      const span = document.createElement('span');
      span.className = 'webnote-cm';
      span.dataset.wnc = c.id;
      styleSpan(span, colorOf(c));
      const r = document.createRange();
      r.setStart(entry.node, s);
      r.setEnd(entry.node, e);
      try { r.surroundContents(span); made.push(span); } catch (_) { /* the text cannot be wrapped here */ }
    }
    return made;
  }

  function unwrap(id) {
    document.querySelectorAll(`.webnote-cm[data-wnc="${CSS.escape(String(id))}"]`).forEach((s) => {
      const parent = s.parentNode;
      s.replaceWith(...s.childNodes);
      parent?.normalize();
    });
    spans.delete(id);
  }

  function cssPath(el) {
    const parts = [];
    while (el && el.nodeType === Node.ELEMENT_NODE && el !== document.documentElement) {
      if (el.id && document.querySelectorAll(`#${CSS.escape(el.id)}`).length === 1) {
        parts.unshift(`#${CSS.escape(el.id)}`);
        break;
      }
      const parent = el.parentElement;
      if (!parent) break;
      parts.unshift(`${el.tagName.toLowerCase()}:nth-child(${[...parent.children].indexOf(el) + 1})`);
      el = parent;
    }
    return parts.join(' > ');
  }

  function findElement(c) {
    if (!c.selector) return null;
    try {
      const el = document.querySelector(c.selector);
      return el && !el.closest('#webnote-shadow-host') ? el : null;
    } catch (_) {
      return null;
    }
  }

  const elementLabel = (el, c) => {
    const tag = (el?.tagName || c.tag || 'element').toLowerCase();
    const text = (el?.textContent || c.text || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    return text ? `<${tag}> ${text}` : `<${tag}>`;
  };

  // ── Painting ──────────────────────────────────────────────────────────────────
  // Puts the underline and the icon of a comment on the page; false while its anchor cannot be found.
  function paint(c) {
    if (c.type === 'element') {
      if (!findElement(c)) return false;
    } else {
      const live = spans.get(c.id);
      if (live?.length && live.every((s) => s.isConnected)) { ensureMarker(c); return true; }
      unwrap(c.id);
      const collected = collectText();
      const offsets = findOffsets(c, collected);
      if (!offsets) return false;
      const made = wrapOffsets(c, collected, offsets);
      if (!made.length) return false;
      spans.set(c.id, made);
    }
    ensureMarker(c);
    return true;
  }

  function paintAll() {
    if (!document.body || !ctx.isActive()) return 0;
    installPageStyles();
    let missing = 0;
    for (const c of pageComments()) {
      if (!paint(c)) missing++;
    }
    watch();
    schedule();
    return missing;
  }

  // Dynamic pages build their text late: look again a few times.
  let restoreTimers = [];
  function restore() {
    restoreTimers.forEach(clearTimeout);
    restoreTimers = [700, 2500, 6000].map((delay) => setTimeout(() => { if (ctx.isActive()) paintAll(); }, delay));
  }

  function clearPage() {
    restoreTimers.forEach(clearTimeout);
    hideCard(true);
    for (const id of [...spans.keys()]) unwrap(id);
    markers.forEach((m) => m.remove());
    markers.clear();
    repaints.clear();
    observer?.disconnect();
    observer = null;
  }

  // ── Icons ─────────────────────────────────────────────────────────────────────
  // The symbol on the comment icon; the user picks one per comment (missing = speech bubble).
  const MARKER_ICONS = {
    comment: { fill: true, d: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>' },
    info: { w: 3, d: '<path d="M12 11v6"/><path d="M12 7h.01"/>' },
    help: { w: 2.6, d: '<path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-2.9 2.5-2.9 4.5"/><path d="M12 18h.01"/>' },
    alert: { w: 3, d: '<path d="M12 5v8"/><path d="M12 18h.01"/>' },
    link: { d: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>' },
    star: { fill: true, d: '<path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/>' },
    flag: { d: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>' },
    pin: { d: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>' },
    check: { w: 3, d: '<path d="M5 12.5 9.5 17 19 7.5"/>' },
    bulb: { d: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>' },
  };
  const DEFAULT_ICON = 'comment';
  const iconOf = (c) => (c && Object.prototype.hasOwnProperty.call(MARKER_ICONS, c.icon) ? c.icon : DEFAULT_ICON);
  const markerSvg = (id, size = 13) => {
    const i = MARKER_ICONS[id] || MARKER_ICONS[DEFAULT_ICON];
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${i.fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${i.w || 2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${i.d}</svg>`;
  };
  const SVG = (path) => `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  const ICON = {
    edit: SVG('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>'),
    trash: SVG('<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>'),
    list: SVG('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'),
    image: SVG('<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>'),
    link: SVG('<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>'),
    palette: SVG('<circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.92 0 1.7-.72 1.7-1.65 0-.44-.19-.84-.49-1.15-.3-.3-.49-.71-.49-1.2 0-.92.73-1.64 1.63-1.64h2.9c3.04 0 5.5-2.43 5.5-5.46C22 5.4 17.53 2 12 2z"/>'),
  };

  // ── Icons on the page ─────────────────────────────────────────────────────────
  function ensureLayer() {
    const shadow = ctx.getShadow();
    if (!shadow) return null;
    if (layer && layer.isConnected && layer.getRootNode() === shadow) return layer;
    layer = shadow.querySelector('.wn-cm-layer');
    if (!layer) {
      layer = document.createElement('div');
      layer.className = 'wn-cm-layer';
      shadow.appendChild(layer);
    }
    card = null;
    return layer;
  }

  function setMarkerIcon(m, id) {
    if (m.dataset.icon === id) return;
    m.dataset.icon = id;
    m.innerHTML = markerSvg(id);
  }

  function ensureMarker(c) {
    const host = ensureLayer();
    if (!host) return;
    let m = markers.get(c.id);
    if (m && m.isConnected) { m.classList.toggle('empty', !hasContent(c)); m.style.background = colorOf(c); setMarkerIcon(m, iconOf(c)); return; }
    m = document.createElement('button');
    m.type = 'button';
    m.className = `wn-cm-marker${hasContent(c) ? '' : ' empty'}`;
    m.dataset.id = c.id;
    m.dataset.icon = iconOf(c);
    m.innerHTML = markerSvg(iconOf(c));
    m.style.background = colorOf(c);
    m.setAttribute('aria-label', tr('comment.show'));
    m.addEventListener('mouseenter', () => showHover(c.id));
    m.addEventListener('mouseleave', scheduleHide);
    m.addEventListener('focus', () => showHover(c.id));
    m.addEventListener('click', (e) => { e.stopPropagation(); openCard(c.id, 'edit'); });
    host.appendChild(m);
    markers.set(c.id, m);
  }

  // Where the anchor is on screen, or null when it cannot be seen.
  function anchorRect(c) {
    if (c.type === 'element') {
      const el = findElement(c);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) return null;
      return r;
    }
    const list = (spans.get(c.id) || []).filter((s) => s.isConnected);
    if (!list.length) return null;
    const rects = list[list.length - 1].getClientRects();
    return rects.length ? rects[rects.length - 1] : null;
  }

  function placeMarkers() {
    frame = 0;
    if (!ctx.isActive()) return;
    let lost = false;
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const reads = [];
    for (const c of pageComments()) {
      const m = markers.get(c.id);
      if (!m) continue;
      const r = anchorRect(c);
      if (!r && (c.type === 'text' && !(spans.get(c.id) || []).every((s) => s.isConnected))) lost = true;
      reads.push([m, c, r]);
    }
    for (const [m, c, r] of reads) {
      if (!r || r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) { m.style.display = 'none'; continue; }
      let left;
      let top;
      if (c.type === 'element') {
        left = r.right - MARKER / 2;
        top = Math.max(r.top - MARKER / 2, 6);
        top = Math.min(top, Math.max(r.bottom - MARKER, 6));
      } else {
        left = r.right + 1;
        top = r.top - MARKER + 4; // sits at the end of the text like a footnote mark
      }
      left = Math.max(2, Math.min(left, vw - MARKER - 2));
      top = Math.max(2, Math.min(top, vh - MARKER - 2));
      m.style.display = '';
      m.style.left = `${Math.round(left)}px`;
      m.style.top = `${Math.round(top)}px`;
    }
    if (current) positionCard();
    if (lost) retryLost();
  }

  const schedule = () => { if (!frame) frame = requestAnimationFrame(placeMarkers); };

  // A page script replaced the text a comment was wrapped around: wrap it again, a few times at most.
  let retryTimer = 0;
  function retryLost() {
    if (retryTimer) return;
    retryTimer = setTimeout(() => {
      retryTimer = 0;
      for (const c of pageComments()) {
        if (c.type !== 'text') continue;
        const live = spans.get(c.id);
        if (live && live.every((s) => s.isConnected)) continue;
        const tries = (repaints.get(c.id) || 0) + 1;
        repaints.set(c.id, tries);
        if (tries <= MAX_REPAINTS) paint(c);
      }
      schedule();
    }, 600);
  }

  let listening = false;
  function watch() {
    if (!listening) {
      listening = true;
      window.addEventListener('scroll', schedule, { capture: true, passive: true });
      window.addEventListener('resize', schedule, { passive: true });
    }
    if (observer || !document.body) return;
    let pending = 0;
    observer = new MutationObserver((records) => {
      // Our own wrapping and the toolbar are no reason to look again.
      if (records.every((r) => [...r.addedNodes, ...r.removedNodes].every((n) => n.nodeType === 1 && (OWN_IDS.has(n.id) || n.classList?.contains('webnote-cm'))))) return;
      if (pending) return;
      pending = setTimeout(() => { pending = 0; schedule(); }, 150);
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  // ── The card ──────────────────────────────────────────────────────────────────
  const find = (id) => comments.find((c) => c.id === id);
  const hasContent = (c) => Boolean(c.body || c.figures);

  // Pictures of a comment: shown in the card, scalable while editing.
  const mediaCtx = (editable, onChange) => ({ getSrc: (id) => ctx.getSrc(id), editable, onChange });
  function figureBox(html, editable) {
    const box = document.createElement('div');
    box.className = 'wn-cm-figs';
    box.innerHTML = Rich.sanitizeNoteHtml(html || '');
    Rich.hydrate(box, mediaCtx(editable, positionCard));
    return box;
  }

  function showHover(id) {
    clearTimeout(hideTimer);
    if (current?.mode === 'edit') return;
    if (current?.id === id) return;
    openCard(id, 'view');
  }

  function scheduleHide() {
    clearTimeout(hideTimer);
    if (current?.mode === 'edit') return;
    hideTimer = setTimeout(() => hideCard(), 280);
  }

  function ensureCard() {
    const host = ensureLayer();
    if (!host) return null;
    if (card && card.isConnected) return card;
    card = document.createElement('div');
    card.className = 'wn-cm-card';
    card.addEventListener('mouseenter', () => clearTimeout(hideTimer));
    card.addEventListener('mouseleave', scheduleHide);
    // Keys typed in the card must not reach the shortcuts of the page.
    for (const type of ['keydown', 'keyup', 'keypress']) card.addEventListener(type, (e) => e.stopPropagation());
    host.appendChild(card);
    return card;
  }

  function openCard(id, mode) {
    const c = find(id);
    if (!c || !ensureCard()) return;
    clearTimeout(hideTimer);
    if (current && current.id !== id && current.mode === 'edit') commit();
    current = { id, mode, isNew: current?.id === id ? current.isNew : false };
    renderCard(c);
  }

  function renderCard(c) {
    card.replaceChildren();
    card.dataset.mode = current.mode;
    card.style.setProperty('--wn-cm-color', colorOf(c));
    const el = c.type === 'element' ? findElement(c) : null;

    const quote = document.createElement('div');
    quote.className = 'wn-cm-quote';
    quote.textContent = c.type === 'element' ? elementLabel(el, c) : c.text.replace(/\s+/g, ' ').slice(0, 140);
    card.appendChild(quote);

    if (current.mode === 'edit') renderEditor(c);
    else renderView(c);

    card.style.display = 'block';
    // Show the part of the page the comment is about while it is shown.
    if (c.type === 'element') outline(el);
    if (frameEl) frameEl.style.setProperty('--wn-cm-color', colorOf(c));
    positionCard();
  }

  function renderView(c) {
    const body = document.createElement('div');
    body.className = 'wn-cm-body';
    // renderMarkdown escapes the text first: the only markup is the one of its own rules.
    body.innerHTML = c.body ? Rich.renderMarkdown(c.body) : (c.figures ? '' : `<span class="wn-cm-empty">${Rich.escapeHtml(tr('comment.empty'))}</span>`);
    if (c.body || !c.figures) card.appendChild(body);
    if (c.figures) card.appendChild(figureBox(c.figures, false));

    const foot = document.createElement('div');
    foot.className = 'wn-cm-foot';
    const date = document.createElement('span');
    date.className = 'wn-cm-date';
    date.textContent = new Date(c.updated || c.created || Date.now()).toLocaleString();
    foot.appendChild(date);
    const actions = document.createElement('span');
    actions.className = 'wn-cm-actions';
    actions.append(
      iconButton(ICON.edit, tr('comment.edit'), () => openCard(c.id, 'edit')),
      iconButton(ICON.trash, tr('common.delete'), () => remove(c.id), 'danger'),
    );
    foot.appendChild(actions);
    card.appendChild(foot);
  }

  function iconButton(html, title, onClick, extra = '') {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `wn-cm-btn ${extra}`.trim();
    b.title = title;
    b.setAttribute('aria-label', title);
    b.innerHTML = html;
    b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('click', (e) => { e.stopPropagation(); onClick(); });
    return b;
  }

  // Puts the Markdown marks around the selected text of the field (or around an example word).
  function surround(area, before, after, sample) {
    const { selectionStart: s, selectionEnd: e, value } = area;
    const chosen = value.slice(s, e) || sample;
    area.setRangeText(`${before}${chosen}${after}`, s, e, 'end');
    area.setSelectionRange(s + before.length, s + before.length + chosen.length);
    area.focus();
  }

  function toggleList(area) {
    const { selectionStart: s, selectionEnd: e, value } = area;
    const from = value.lastIndexOf('\n', s - 1) + 1;
    const nl = value.indexOf('\n', e);
    const to = nl < 0 ? value.length : nl;
    const lines = value.slice(from, to).split('\n');
    const all = lines.every((l) => /^\s*[-*]\s/.test(l));
    area.setRangeText(lines.map((l) => (all ? l.replace(/^\s*[-*]\s/, '') : `- ${l}`)).join('\n'), from, to, 'select');
    area.focus();
  }

  function renderEditor(c) {
    const bar = document.createElement('div');
    bar.className = 'wn-cm-tools';
    const area = document.createElement('textarea');
    area.className = 'wn-cm-input';
    area.rows = 4;
    area.value = c.body || '';
    area.placeholder = tr('comment.placeholder');
    area.spellcheck = true;

    const tool = (label, title, fn, cls = '') => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `wn-cm-tool ${cls}`.trim();
      b.title = title;
      b.setAttribute('aria-label', title);
      b.innerHTML = label;
      b.addEventListener('mousedown', (e) => e.preventDefault());
      b.addEventListener('click', (e) => { e.stopPropagation(); fn(); });
      bar.appendChild(b);
    };
    tool('<b>B</b>', `${tr('comment.bold')} (Ctrl+B)`, () => surround(area, '**', '**', tr('comment.sampleText')));
    tool('<i>I</i>', `${tr('comment.italic')} (Ctrl+I)`, () => surround(area, '*', '*', tr('comment.sampleText')));
    tool('<u>U</u>', `${tr('comment.underline')} (Ctrl+U)`, () => surround(area, '++', '++', tr('comment.sampleText')));
    tool('<s>S</s>', tr('comment.strike'), () => surround(area, '~~', '~~', tr('comment.sampleText')));
    tool('&lt;/&gt;', tr('comment.code'), () => surround(area, '`', '`', 'code'), 'mono');
    tool(ICON.list, tr('comment.list'), () => toggleList(area));
    tool(ICON.link, tr('comment.link'), () => {
      surround(area, '[', '](https://)', tr('comment.sampleText'));
      const end = area.selectionEnd + 2; // select the address
      area.setSelectionRange(end + 1, end + 9);
    });
    const figs = figureBox(c.figures, true);

    // Pictures: button, paste and drop. They are saved once (see saveMedia in content.js) and scale by their corner.
    const addFiles = async (files) => {
      for (const file of files) {
        try {
          const prepared = await Rich.prepareFile(file);
          const id = Rich.newMediaId();
          await ctx.saveMedia(id, { kind: prepared.kind, src: prepared.src });
          const width = Math.max(120, Math.min(280, (figs.clientWidth || 300) - 8));
          const fig = Rich.createFigure(document, { id, kind: prepared.kind, width, source: { url: location.href, title: document.title } });
          figs.appendChild(fig);
          Rich.hydrateFigure(fig, mediaCtx(true, positionCard));
          positionCard();
        } catch (err) {
          ctx.mediaError(err);
        }
      }
    };
    const mediaFiles = (list) => [...(list || [])].filter((f) => /^(image|video)\//.test(f.type));
    tool(ICON.image, tr('comment.image'), () => {
      const input = document.createElement('input');
      input.type = 'file';
      input.multiple = true;
      input.accept = 'image/png,image/jpeg,image/webp,image/gif,image/avif,video/mp4,video/webm,video/ogg';
      input.onchange = () => addFiles(mediaFiles(input.files));
      input.click();
    });
    area.addEventListener('paste', (e) => {
      const files = mediaFiles(e.clipboardData?.files);
      if (!files.length) return;
      e.preventDefault();
      addFiles(files);
    });
    card.addEventListener('dragover', (e) => { if ([...(e.dataTransfer?.types || [])].includes('Files')) e.preventDefault(); });
    card.addEventListener('drop', (e) => {
      const files = mediaFiles(e.dataTransfer?.files);
      if (!files.length) return;
      e.preventDefault();
      addFiles(files);
    });

    // Colour and icon sit behind one button at the end of the toolbar, like the colour menu of a note.
    const popWrap = document.createElement('div');
    popWrap.className = 'wn-cm-pop-wrap';
    const paletteBtn = document.createElement('button');
    paletteBtn.type = 'button';
    paletteBtn.className = 'wn-cm-tool';
    paletteBtn.title = tr('comment.appearance');
    paletteBtn.setAttribute('aria-label', tr('comment.appearance'));
    paletteBtn.setAttribute('aria-haspopup', 'true');
    paletteBtn.innerHTML = ICON.palette;
    paletteBtn.addEventListener('mousedown', (e) => e.preventDefault());
    const pop = document.createElement('div');
    pop.className = 'wn-cm-pop';
    pop.hidden = true;
    paletteBtn.addEventListener('click', (e) => { e.stopPropagation(); pop.hidden = !pop.hidden; paletteBtn.classList.toggle('open', !pop.hidden); positionCard(); });
    popWrap.append(paletteBtn, pop);
    bar.appendChild(popWrap);
    // A click anywhere else in the card closes the menu.
    card.addEventListener('click', (e) => {
      if (pop.hidden || e.composedPath().includes(popWrap)) return;
      pop.hidden = true;
      paletteBtn.classList.remove('open');
    });

    // Colour: a fixed palette plus any colour of the user's own.
    let draft = colorOf(c);
    const colors = document.createElement('div');
    colors.className = 'wn-cm-colors';
    const swatches = [];
    const setDraft = (value) => {
      draft = value;
      current.draftColor = value;
      swatches.forEach((s) => s.classList.toggle('on', s.dataset.color === value));
      custom.classList.toggle('on', !COLORS.includes(value));
      custom.value = value;
      paletteBtn.style.color = value;
      applyColor(c, value);
    };
    COLORS.forEach((value) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'wn-cm-swatch';
      b.dataset.color = value;
      b.style.background = value;
      const label = value === DEFAULT_COLOR ? tr('comment.colorDefault') : value;
      b.title = label;
      b.setAttribute('aria-label', label);
      b.addEventListener('mousedown', (e) => e.preventDefault());
      b.addEventListener('click', (e) => { e.stopPropagation(); setDraft(value); });
      swatches.push(b);
      colors.appendChild(b);
    });
    const custom = document.createElement('input');
    custom.type = 'color';
    custom.className = 'wn-cm-custom';
    custom.title = tr('comment.colorCustom');
    custom.setAttribute('aria-label', tr('comment.colorCustom'));
    custom.addEventListener('input', () => { if (HEX.test(custom.value)) setDraft(custom.value.toLowerCase()); });
    colors.appendChild(custom);

    // Icon: the symbol on the page; the colour above applies to it.
    let draftIcon = iconOf(c);
    const icons = document.createElement('div');
    icons.className = 'wn-cm-icons';
    const iconButtons = [];
    const setIcon = (id) => {
      draftIcon = id;
      current.draftIcon = id;
      iconButtons.forEach((b) => b.classList.toggle('on', b.dataset.icon === id));
      const m = markers.get(c.id);
      if (m) setMarkerIcon(m, id);
    };
    Object.keys(MARKER_ICONS).forEach((id) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'wn-cm-ico';
      b.dataset.icon = id;
      b.innerHTML = markerSvg(id, 11);
      b.title = tr(`icon.${id}`);
      b.setAttribute('aria-label', tr(`icon.${id}`));
      b.addEventListener('mousedown', (e) => e.preventDefault());
      b.addEventListener('click', (e) => { e.stopPropagation(); setIcon(id); });
      iconButtons.push(b);
      icons.appendChild(b);
    });
    current.draftIcon = draftIcon;
    iconButtons.forEach((b) => b.classList.toggle('on', b.dataset.icon === draftIcon));
    current.draftColor = draft;
    paletteBtn.style.color = draft;
    swatches.forEach((s) => s.classList.toggle('on', s.dataset.color === draft));
    custom.classList.toggle('on', !COLORS.includes(draft));
    custom.value = draft;

    card.appendChild(bar);
    card.appendChild(area);
    card.appendChild(figs);
    const sep = document.createElement('div');
    sep.className = 'wn-cm-pop-sep';
    pop.append(colors, sep, icons);

    area.addEventListener('keydown', (e) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key === 'Enter') { e.preventDefault(); commit(); hideCard(true); return; }
      if (e.key === 'Escape') { e.preventDefault(); cancel(); return; }
      if (!mod) return;
      const key = e.key.toLowerCase();
      if (key === 'b') { e.preventDefault(); surround(area, '**', '**', tr('comment.sampleText')); }
      else if (key === 'i') { e.preventDefault(); surround(area, '*', '*', tr('comment.sampleText')); }
      else if (key === 'u') { e.preventDefault(); surround(area, '++', '++', tr('comment.sampleText')); }
    });

    const foot = document.createElement('div');
    foot.className = 'wn-cm-foot';
    const hint = document.createElement('span');
    hint.className = 'wn-cm-date';
    hint.textContent = tr('comment.hint');
    foot.appendChild(hint);
    const actions = document.createElement('span');
    actions.className = 'wn-cm-actions';
    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'wn-cm-text-btn';
    cancelBtn.textContent = tr('common.cancel');
    cancelBtn.addEventListener('click', (e) => { e.stopPropagation(); cancel(); });
    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'wn-cm-text-btn primary';
    saveBtn.textContent = tr('comment.save');
    saveBtn.addEventListener('click', (e) => { e.stopPropagation(); commit(); hideCard(true); });
    actions.append(cancelBtn, saveBtn);
    foot.appendChild(actions);
    card.appendChild(foot);
    setTimeout(() => { area.focus(); area.setSelectionRange(area.value.length, area.value.length); }, 0);
  }

  // Saves what is in the editor. An empty text removes a comment that was never saved.
  function commit() {
    if (!current || current.mode !== 'edit' || !card) return;
    const c = find(current.id);
    const area = card.querySelector('.wn-cm-input');
    if (!c || !area) return;
    const body = area.value.trim();
    const figures = Rich.serialize(card.querySelector('.wn-cm-figs'));
    if (!body && !figures && current.isNew) { remove(c.id); return; }
    const color = HEX.test(current.draftColor || '') ? current.draftColor.toLowerCase() : colorOf(c);
    const icon = Object.prototype.hasOwnProperty.call(MARKER_ICONS, current.draftIcon) ? current.draftIcon : iconOf(c);
    if (body !== (c.body || '') || figures !== (c.figures || '') || color !== colorOf(c) || icon !== iconOf(c)) {
      c.body = body;
      c.figures = figures;
      if (color === DEFAULT_COLOR) delete c.color; else c.color = color;
      if (icon === DEFAULT_ICON) delete c.icon; else c.icon = icon;
      c.updated = Date.now();
      ctx.save(comments);
    }
    current.isNew = false;
    applyColor(c, colorOf(c));
    const mk = markers.get(c.id);
    if (mk) setMarkerIcon(mk, iconOf(c));
    mk?.classList.toggle('empty', !hasContent(c));
  }

  function cancel() {
    if (!current) return;
    const c = find(current.id);
    if (current.isNew && c && !hasContent(c)) remove(c.id);
    else {
      if (c) { // drop a colour or icon that was only tried out
        applyColor(c, colorOf(c));
        const mk = markers.get(c.id);
        if (mk) setMarkerIcon(mk, iconOf(c));
      }
      hideCard(true);
    }
  }

  function hideCard(force) {
    if (!force && current?.mode === 'edit') return;
    clearTimeout(hideTimer);
    if (card) card.style.display = 'none';
    outline(null);
    current = null;
  }

  function remove(id) {
    const c = find(id);
    if (!c) return;
    comments = comments.filter((x) => x.id !== id);
    unwrap(id);
    markers.get(id)?.remove();
    markers.delete(id);
    if (current?.id === id) hideCard(true);
    ctx.save(comments);
  }

  // Frame around the element of an element comment while its card is open.
  let frameEl = null;
  function outline(el) {
    if (!el) { frameEl?.remove(); frameEl = null; return; }
    const host = ensureLayer();
    if (!host) return;
    if (!frameEl || !frameEl.isConnected) {
      frameEl = document.createElement('div');
      frameEl.className = 'wn-cm-frame';
      host.appendChild(frameEl);
    }
    const r = el.getBoundingClientRect();
    Object.assign(frameEl.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  }

  function positionCard() {
    if (!current || !card || card.style.display === 'none') return;
    const c = find(current.id);
    if (!c) return;
    const r = anchorRect(c);
    if (!r) { card.style.display = 'none'; return; }
    card.style.display = 'block';
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const w = card.offsetWidth;
    const h = card.offsetHeight;
    let left = Math.max(8, Math.min(r.left, vw - w - 8));
    let top = r.bottom + 8;
    if (c.type === 'element') { left = Math.max(8, Math.min(r.right - w, vw - w - 8)); top = Math.max(8, r.top + 14); }
    if (top + h > vh - 8) top = Math.max(8, r.top - h - 8);
    top = Math.max(8, Math.min(top, vh - h - 8));
    card.style.left = `${Math.round(left)}px`;
    card.style.top = `${Math.round(top)}px`;
    if (c.type === 'element') outline(findElement(c));
  }

  // ── Events on the page ────────────────────────────────────────────────────────
  let bound = false;
  function bindPage() {
    if (bound) return;
    bound = true;
    document.addEventListener('mouseover', (e) => {
      const span = e.target.closest?.('.webnote-cm');
      if (span && ctx.isActive()) showHover(span.dataset.wnc);
    });
    document.addEventListener('mouseout', (e) => {
      if (e.target.closest?.('.webnote-cm')) scheduleHide();
    });
    // A click anywhere else closes the editor and keeps what was typed.
    document.addEventListener('pointerdown', (e) => {
      if (!current || current.mode !== 'edit') return;
      const path = e.composedPath();
      if (path.includes(card) || path.some((n) => n.classList?.contains?.('wn-cm-marker'))) return;
      commit();
      hideCard(true);
    }, true);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && current?.mode === 'view') hideCard(true);
    });
  }

  // ── Public API ────────────────────────────────────────────────────────────────
  function init(context) {
    ctx = context;
    bindPage();
  }

  function load(list) {
    comments = Array.isArray(list) ? list : [];
  }

  // Right-click on a selection comments the text, right-click on anything else its element.
  // `range` is the selection at the time of the click (the menu clears it), `target` the clicked node.
  function add({ range, target }) {
    if (!ctx.isActive() || !document.body) return false;
    installPageStyles();
    const now = Date.now();
    const base = { id: String(now), url: here(), body: '', created: now, updated: now };
    let c = null;

    if (range && !range.collapsed) {
      const collected = collectText();
      const offsets = rangeOffsets(range, collected);
      if (offsets) {
        const text = collected.text.slice(offsets.start, offsets.end).slice(0, MAX_ANCHOR);
        if (text.trim()) {
          c = {
            ...base, type: 'text', text,
            prefix: collected.text.slice(Math.max(0, offsets.start - CONTEXT_CHARS), offsets.start),
            suffix: collected.text.slice(offsets.start + text.length, offsets.start + text.length + CONTEXT_CHARS),
          };
        }
      }
    }
    if (!c) {
      let el = target?.nodeType === Node.ELEMENT_NODE ? target : target?.parentElement;
      if (!el || el.closest('#webnote-shadow-host')) el = document.body;
      c = { ...base, type: 'element', selector: cssPath(el) || 'body', tag: el.tagName.toLowerCase(), text: (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80) };
    }

    comments.push(c);
    if (!paint(c)) { comments = comments.filter((x) => x !== c); return false; }
    ctx.save(comments);
    window.getSelection()?.removeAllRanges();
    watch();
    placeMarkers();
    current = { id: c.id, mode: 'edit', isNew: true };
    ensureCard();
    renderCard(c);
    return true;
  }

  // Another tab or the dashboard changed the comments.
  function sync(next) {
    const keep = new Set(next.map((c) => c.id));
    for (const c of comments) {
      if (!keep.has(c.id)) {
        unwrap(c.id);
        markers.get(c.id)?.remove();
        markers.delete(c.id);
        if (current?.id === c.id) hideCard(true);
      }
    }
    comments = next;
    if (current?.mode === 'edit' && !find(current.id)) hideCard(true);
    if (ctx.isActive()) paintAll();
    if (current && find(current.id) && current.mode === 'view') renderCard(find(current.id));
  }

  function jumpTo(id) {
    const c = find(id);
    if (!c) return false;
    if (!paint(c)) return false;
    const target = c.type === 'element' ? findElement(c) : spans.get(c.id)?.[0];
    target?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    setTimeout(() => { placeMarkers(); openCard(c.id, 'view'); }, 450);
    return true;
  }

  // The comments of this page in the order of the text, each with its anchor element, for the print view.
  function forPrint() {
    const out = pageComments().map((c) => {
      const el = c.type === 'element' ? findElement(c) : spans.get(c.id)?.find((s) => s.isConnected) || null;
      const last = c.type === 'element' ? null : [...(spans.get(c.id) || [])].reverse().find((s) => s.isConnected) || null;
      return { comment: c, first: el, last, label: c.type === 'element' ? elementLabel(el, c) : c.text };
    });
    out.sort((a, b) => {
      if (!a.first || !b.first) return a.first ? -1 : b.first ? 1 : 0;
      return a.first.compareDocumentPosition(b.first) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });
    return out;
  }

  root.WebNoteComments = {
    init, load, add, sync, restore, paintAll, clearPage, jumpTo, forPrint, installPageStyles,
    all: () => comments, pageComments, colorOf, inkOf,
    onUrlChange() { clearPage(); repaints.clear(); restore(); paintAll(); },
  };
})(self);
