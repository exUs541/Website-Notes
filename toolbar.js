// toolbar.js - toolbar layouts and templates of WebNote
//
// What the toolbar contains and how it looks and starts is described by a profile. There is a default
// profile and any number of named templates; a template lists the websites it applies to. Shared by the
// content script, which builds the toolbar from the profile, and the dashboard, which edits the profiles
// and shows the same toolbar as a preview.
//
// Storage:
//   `toolbarProfiles`  { default: profile, templates: [ { id, name, sites: ['example.com'], shortcut, ...profile } ] }
//   `bubbleColor`, `bubbleOpacity`  icon colour and opacity of the default profile (the popup sets them too)
// A profile holds:
//   start         'auto' (as before: remembered, small icon on pages without notes), 'open', 'minimized', 'hidden'
//   position      'last' (where it was left) or one of POSITIONS, taken on every page load
//   orientation   'last', 'horizontal' or 'vertical'
//   iconColor     colour of the minimized icon, '#rrggbb'
//   iconOpacity   opacity of the minimized icon, 10-100
//   layout        the toolbar from start to end: ids of SLOTS and 'sep' (a divider); the window group
//                 (minimize, orientation, hide) always closes the toolbar
//   picks         { group: itemId } the function a group button starts with
//   hiddenItems   { group: [itemId] } functions left out of a group's menu
// A shortcut is { code, alt, ctrl, shift, meta, label } (see shortcuts.js).
(function (root) {
  'use strict';
  if (root.WebNoteToolbar) return;

  // ── Catalog ───────────────────────────────────────────────────────────────
  // The functions of the flyout groups. `key` is the i18n key of the name, `tool` the drawing tool it switches
  // to (see content.js), `sc` the id of its keyboard shortcut (see shortcuts.js). `once` items run without
  // replacing the function on the group button.
  const effects = () => root.WNEffects || { effects: [], animated: [] };
  const stickers = () => [
    ['star', '⭐'], ['thumb', '👍'], ['heart', '❤️'], ['check', '✅'],
    ['cross', '❌'], ['warn', '⚠️'], ['idea', '💡'], ['rocket', '🚀'],
  ].map(([id, emoji]) => ({ id, tool: `sticker-${id}`, emoji, key: `sticker.${id}`, section: 'toolbar.stickers', sc: 'sticker' }))
    .concat(
      effects().effects.map((id) => ({ id: `fx-${id}`, tool: `sticker-fx-${id}`, icon: `fx_${id}`, key: `effect.${id}`, section: 'effect.title', isNew: true, sc: 'sticker' })),
      effects().animated.map((id) => ({ id: `anim-${id}`, tool: `sticker-anim-${id}`, art: id, key: `anim.${id}`, section: 'anim.title', isNew: true, sc: 'sticker' })),
      { id: 'gif', tool: 'sticker-gif', icon: 'ownImage', key: 'toolbar.ownGif', section: 'anim.title', isNew: true, sc: 'sticker' },
    );

  const GROUP_IDS = ['notes', 'draw', 'sticker', 'eraser', 'capture', 'window'];
  const GROUPS = {
    notes: () => [
      { id: 'new', icon: 'plus', key: 'toolbar.newNote', sc: 'newNote' },
      { id: 'list', icon: 'list', key: 'toolbar.allNotes', sc: 'notesList' },
    ],
    draw: () => [
      { id: 'draw', tool: 'draw', icon: 'pen', key: 'toolbar.draw', sc: 'draw' },
      { id: 'rect', tool: 'rect', icon: 'rect', key: 'toolbar.rect', sc: 'rect' },
      { id: 'ellipse', tool: 'ellipse', icon: 'circle', key: 'toolbar.circle', sc: 'ellipse' },
      { id: 'line', tool: 'line', icon: 'line', key: 'toolbar.line', sc: 'line' },
      { id: 'arrow', tool: 'arrow', icon: 'arrow', key: 'toolbar.arrow', sc: 'arrow' },
      { id: 'blur', tool: 'censor-glass', icon: 'censorGlass', key: 'toolbar.blur', sc: 'blur' },
      { id: 'redact', tool: 'censor-solid', icon: 'censorSolid', key: 'toolbar.redact', sc: 'redact' },
    ],
    sticker: stickers,
    eraser: () => [
      { id: 'eraser', tool: 'eraser', icon: 'eraser', key: 'toolbar.eraser', sc: 'eraser' },
      { id: 'clear', icon: 'trash', key: 'toolbar.clearAll', once: true, sc: 'clearPage' },
    ],
    capture: () => [
      { id: 'shot', icon: 'camera', key: 'toolbar.screenshot', sc: 'shot' },
      { id: 'full', icon: 'scrollPage', key: 'toolbar.fullPage', sc: 'full' },
      { id: 'crop', icon: 'scrollCrop', key: 'toolbar.scrollCrop', sc: 'crop' },
      { id: 'video', icon: 'video', key: 'toolbar.video', sc: 'video' },
    ],
    window: () => [
      { id: 'min', icon: 'left', key: 'toolbar.minimize', once: true, sc: 'minimize' },
      { id: 'orient', icon: 'vert', key: 'toolbar.orientation', once: true, sc: 'orientation' },
      { id: 'hide', icon: 'close', key: 'toolbar.hide', once: true, sc: 'toggleToolbar' },
    ],
  };
  const groupCache = {};
  const groupItems = (group) => groupCache[group] || (groupCache[group] = GROUPS[group]());

  // The parts the toolbar is made of. `name` is the i18n key shown in the dashboard.
  const SLOTS = {
    notes: { group: 'notes', name: 'toolbarPart.notes' },
    cursor: { tool: 'cursor', icon: 'cursor', key: 'toolbar.cursor', name: 'toolbarPart.cursor', sc: 'cursor' },
    highlight: { tool: 'highlight', icon: 'highlighter', key: 'toolbar.highlight', name: 'toolbarPart.highlight', sc: 'highlight' },
    comment: { tool: 'comment', icon: 'comment', key: 'toolbar.comment', name: 'toolbarPart.comment', sc: 'comment' },
    draw: { group: 'draw', name: 'toolbarPart.draw' },
    sticker: { group: 'sticker', name: 'toolbarPart.sticker' },
    color: { color: true, icon: 'palette', key: 'toolbar.colors', name: 'toolbarPart.color', sc: 'nextColor' },
    eraser: { group: 'eraser', name: 'toolbarPart.eraser' },
    undo: { cls: 'db-btn-undo', icon: 'undo', key: 'toolbar.undo', name: 'toolbarPart.undo', sc: 'undo' },
    redo: { cls: 'db-btn-redo', icon: 'redo', key: 'toolbar.redo', name: 'toolbarPart.redo', sc: 'redo' },
    capture: { group: 'capture', name: 'toolbarPart.capture' },
  };
  const SLOT_IDS = Object.keys(SLOTS);
  const DEFAULT_LAYOUT = ['notes', 'sep', 'cursor', 'highlight', 'comment', 'draw', 'sticker', 'color', 'sep', 'eraser', 'undo', 'redo', 'sep', 'capture'];
  const COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#1e293b'];

  const STARTS = ['auto', 'open', 'minimized', 'hidden'];
  const POSITIONS = ['last', 'top-left', 'top-center', 'top-right', 'middle-left', 'middle-right', 'bottom-left', 'bottom-center', 'bottom-right'];
  const ORIENTATIONS = ['last', 'horizontal', 'vertical'];
  const BASE = { start: 'auto', position: 'last', orientation: 'last', iconColor: '#6366f1', iconOpacity: 80, layout: DEFAULT_LAYOUT, picks: {}, hiddenItems: {} };
  const MARGIN = 24; // distance to the window edge for the fixed positions

  const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

  // ── Cleaning ──────────────────────────────────────────────────────────────
  // Storage can hold a restored or edited file, so anything stored is checked before it is used.
  // A layout without unknown ids, repeated parts, or dividers at the start, the end or next to each other.
  function cleanLayout(list) {
    const seen = new Set();
    const out = [];
    for (const id of Array.isArray(list) ? list : []) {
      if (id === 'sep') { if (out.length && out[out.length - 1] !== 'sep') out.push(id); continue; }
      if (SLOTS[id] && !seen.has(id)) { seen.add(id); out.push(id); }
    }
    while (out[out.length - 1] === 'sep') out.pop();
    return out;
  }

  const itemIds = (group) => groupItems(group).map((i) => i.id);

  function cleanShortcut(sc) {
    if (!isObject(sc) || typeof sc.code !== 'string' || !/^[A-Za-z0-9]{1,20}$/.test(sc.code)) return null;
    return { code: sc.code, alt: sc.alt === true, ctrl: sc.ctrl === true, shift: sc.shift === true, meta: sc.meta === true, label: String(sc.label || sc.code).slice(0, 40) };
  }

  // The valid settings of a stored profile; anything else is dropped.
  function clean(profile) {
    const out = {};
    if (!isObject(profile)) return out;
    if (STARTS.includes(profile.start)) out.start = profile.start;
    if (POSITIONS.includes(profile.position)) out.position = profile.position;
    if (ORIENTATIONS.includes(profile.orientation)) out.orientation = profile.orientation;
    if (typeof profile.iconColor === 'string' && /^#[0-9a-f]{6}$/i.test(profile.iconColor)) out.iconColor = profile.iconColor.toLowerCase();
    const opacity = Number(profile.iconOpacity);
    if (profile.iconOpacity !== undefined && opacity >= 10 && opacity <= 100) out.iconOpacity = Math.round(opacity);
    if (Array.isArray(profile.layout)) out.layout = cleanLayout(profile.layout);
    if (isObject(profile.picks)) {
      out.picks = {};
      for (const group of GROUP_IDS) if (itemIds(group).includes(profile.picks[group])) out.picks[group] = profile.picks[group];
    }
    if (isObject(profile.hiddenItems)) {
      out.hiddenItems = {};
      for (const group of GROUP_IDS) {
        const hidden = Array.isArray(profile.hiddenItems[group]) ? itemIds(group).filter((id) => profile.hiddenItems[group].includes(id)) : [];
        if (hidden.length && hidden.length < itemIds(group).length) out.hiddenItems[group] = hidden; // one stays
      }
    }
    return out;
  }

  // 'www.Example.com' -> 'example.com'
  const siteKey = (host) => String(host || '').trim().toLowerCase().replace(/^www\./, '').replace(/\.$/, '');

  // "https://www.Example.com/page" or "example.com" -> "example.com"; null if it is not a site.
  function parseSite(text) {
    const raw = String(text || '').trim();
    if (!raw) return null;
    try {
      const key = siteKey(new URL(raw.includes('://') ? raw : `https://${raw}`).hostname);
      return /^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/.test(key) ? key : null;
    } catch (_) {
      return null;
    }
  }

  const newId = () => `t${Math.random().toString(36).slice(2, 8)}`;

  // The stored profiles in their valid shape: { default, templates }. Settings made by an early version
  // (`sites`: one set of changes per site) become one template per site.
  function normalize(stored) {
    const src = isObject(stored) ? stored : {};
    const templates = [];
    const ids = new Set();
    const used = new Set();
    const freshId = () => { let id = newId(); while (ids.has(id)) id = newId(); ids.add(id); return id; };
    for (const raw of Array.isArray(src.templates) ? src.templates : []) {
      if (!isObject(raw)) continue;
      const wanted = typeof raw.id === 'string' && /^[a-z0-9-]{1,40}$/i.test(raw.id) && !ids.has(raw.id) ? raw.id : null;
      const id = wanted || freshId();
      ids.add(id);
      const sites = [];
      for (const site of Array.isArray(raw.sites) ? raw.sites : []) {
        const key = parseSite(site);
        if (key && !used.has(key)) { used.add(key); sites.push(key); } // a site belongs to one template
      }
      templates.push({ ...clean(raw), id, name: String(raw.name || '').trim().slice(0, 40) || 'Template', sites, shortcut: cleanShortcut(raw.shortcut) });
    }
    if (!Array.isArray(src.templates) && isObject(src.sites)) {
      const without = (names) => DEFAULT_LAYOUT.filter((id) => !names.includes(id) && !(id === 'redo' && names.includes('undo')));
      for (const [host, entry] of Object.entries(src.sites)) {
        const key = parseSite(host);
        if (!key || used.has(key)) continue;
        used.add(key);
        const own = isObject(entry) ? { ...entry } : {};
        if (Array.isArray(own.hiddenGroups)) own.layout = without(own.hiddenGroups);
        templates.push({ ...clean(own), id: freshId(), name: key, sites: [key], shortcut: null });
      }
    }
    const { iconColor, iconOpacity, ...own } = clean(src.default); // the default's icon comes from bubble*
    return { default: own, templates };
  }

  // 'a.b.example.com' -> ['a.b.example.com', 'b.example.com', 'example.com']: a template for a domain
  // applies to its subdomains too, the most specific entry first.
  function candidates(host) {
    const parts = siteKey(host).split('.').filter(Boolean);
    const out = [];
    for (let i = 0; i < parts.length; i++) {
      if (i > 0 && parts.length - i < 2) break; // no entry for a bare "com"
      out.push(parts.slice(i).join('.'));
    }
    return out;
  }

  // What is in effect on `host`: { profile, template } (template = null when the default applies).
  // `forcedId` picks a template whatever the site is. `data` = the stored values.
  function resolve(data = {}, host = '', forcedId = null) {
    const stored = normalize(data.toolbarProfiles);
    const base = { ...BASE };
    const color = clean({ iconColor: data.bubbleColor }).iconColor;
    if (color) base.iconColor = color;
    const opacity = clean({ iconOpacity: data.bubbleOpacity }).iconOpacity;
    if (opacity !== undefined) base.iconOpacity = opacity;
    const defaults = { ...base, ...stored.default };
    let template = forcedId ? stored.templates.find((t) => t.id === forcedId) || null : null;
    if (!template && !forcedId) {
      for (const key of candidates(host)) {
        template = stored.templates.find((t) => t.sites.includes(key)) || null;
        if (template) break;
      }
    }
    const { id, name, sites, shortcut, ...own } = template || {};
    return { profile: { ...defaults, ...own }, template };
  }

  // Puts `site` into the template `id` (null = the default: in none) and takes it out of all others.
  function assignSite(stored, site, id) {
    const key = parseSite(site);
    const next = normalize(stored);
    if (!key) return next;
    for (const t of next.templates) t.sites = t.sites.filter((s) => s !== key);
    const target = next.templates.find((t) => t.id === id);
    if (target) target.sites.push(key);
    return next;
  }

  // Where the toolbar goes for a position preset: { x, y } in layer pixels (w, h = size of the toolbar,
  // vw, vh = size of the window), or null for 'last'.
  function place(position, w, h, vw, vh) {
    if (!POSITIONS.includes(position) || position === 'last') return null;
    const [row, column] = position.split('-');
    const left = MARGIN, center = (vw - w) / 2, right = vw - w - MARGIN;
    const top = MARGIN, middle = (vh - h) / 2, bottom = vh - h - MARGIN;
    const x = column === 'left' ? left : column === 'right' ? right : center;
    const y = row === 'top' ? top : row === 'bottom' ? bottom : middle;
    return { x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)) };
  }

  // ── Building the toolbar ──────────────────────────────────────────────────
  // The functions of a group that this profile shows (at least one).
  function visibleItems(group, profile) {
    const hidden = profile?.hiddenItems?.[group] || [];
    const items = groupItems(group).filter((i) => !hidden.includes(i.id));
    return items.length ? items : groupItems(group);
  }

  // The function on a group's button: the first of `prefer` (item ids) that this profile shows.
  function pickedItem(group, profile, ...prefer) {
    const items = visibleItems(group, profile);
    for (const id of prefer) { const item = items.find((i) => i.id === id); if (item) return item; }
    return items[0];
  }

  // The icon of a function; the icons of the window group follow the orientation of the toolbar.
  function itemIcon(item, vert) {
    const ICONS = root.WebNoteIcons;
    const artwork = item.emoji ? root.WNEffects.sticker(item.emoji) : item.art ? root.WNEffects.art(item.art, true) : '';
    if (artwork) return `<svg class="db-art" viewBox="-46 -46 92 92">${artwork}</svg>`;
    if (item.id === 'min') return vert ? ICONS.up : ICONS.left;
    if (item.id === 'orient') return vert ? ICONS.horiz : ICONS.vert;
    return ICONS[item.icon];
  }

  // The toolbar's HTML: the small icon and the full bar. Every part carries data-slot (its id) and
  // data-index (its place in the layout). Options:
  //   vert        vertical bar (the icons of the window group follow it)
  //   color       the active drawing color
  //   showNew     show the "New" tag on the sticker button
  //   prefer      item ids to start a group's button with, best first: prefer(group) -> [id]
  //   menus       false leaves out the flyouts (the dashboard preview)
  function markup(profile, o = {}) {
    const ICONS = root.WebNoteIcons;
    const menus = o.menus !== false;
    const icon = (item) => itemIcon(item, o.vert);
    const newTag = '<span class="db-new" data-i18n="common.new"></span>';
    const name = (key) => `data-i18n-title="${key}" data-i18n-aria-label="${key}"`;
    const color = o.color || COLORS[0];

    const split = (group, attrs) => {
      const current = pickedItem(group, profile, ...(o.prefer?.(group) || []));
      let section = null;
      const items = !menus ? '' : visibleItems(group, profile).map((item) => {
        const toolAttr = item.tool ? ` data-tool="${item.tool}"` : '';
        const iconOnly = Boolean(item.section); // the sticker grid shows the name as a tooltip
        const label = iconOnly ? '' : `<span class="db-label" data-i18n="${item.key}"></span>`;
        let heading = '';
        if (item.section && item.section !== section) {
          section = item.section;
          heading = `<span class="db-section"><span data-i18n="${section}"></span>${item.isNew && o.showNew ? newTag : ''}</span>`;
        }
        return `${heading}<button class="db-tool db-item${item === current && !item.once ? ' current' : ''}" role="menuitem" data-item="${item.id}"${toolAttr} ${iconOnly ? name(item.key) : ''}>${icon(item)}${label}</button>`;
      }).join('');
      const mainTool = current.tool ? ` data-tool="${current.tool}"` : '';
      return `
      <div class="db-group-wrap" data-group="${group}" ${attrs}>
        <button class="db-tool db-main"${mainTool} data-i18n-aria-label="${current.key}">${icon(current)}</button>
        <button class="db-caret" aria-haspopup="menu" data-i18n-aria-label="toolbar.moreOptions"></button>${group === 'sticker' && o.showNew ? newTag : ''}
        ${menus ? `<div class="db-sub-menu ${group === 'sticker' ? 'db-grid' : 'db-menu'} hidden" role="menu">${items}</div>` : ''}
      </div>`;
    };

    const part = (id, index) => {
      const at = `data-slot="${id}" data-index="${index}"`;
      if (id === 'sep') return `<div class="db-sep" ${at}></div>`;
      const slot = SLOTS[id];
      if (slot.group) return split(slot.group, at);
      if (slot.color) {
        return `<div class="db-group-wrap" data-group="color" ${at}>
        <button class="db-tool db-main" id="db-color-menu" data-i18n-aria-label="toolbar.colors" style="color: ${color};"><span class="db-swatch"></span></button>
        <button class="db-caret" data-i18n-aria-label="toolbar.moreOptions"></button>
        ${menus ? `<div class="db-sub-menu db-colors hidden">${COLORS.map((c) => `<div class="db-color${c === color ? ' active' : ''}" data-c="${c}" style="background:${c};"></div>`).join('')}</div>` : ''}
      </div>`;
      }
      if (slot.tool) return `<button class="db-tool${slot.tool === 'cursor' ? ' active' : ''}" ${at} data-tool="${slot.tool}" ${name(slot.key)}>${ICONS[slot.icon]}</button>`;
      return `<button class="db-tool ${slot.cls}" ${at} ${name(slot.key)}>${ICONS[slot.icon]}</button>`;
    };

    const layout = cleanLayout(profile.layout);
    return `
    <div class="db-min-icon" data-i18n-title="toolbar.open">${ICONS.highlighter}</div>
    <div class="db-full">
      <div class="db-drag-handle" data-i18n-title="toolbar.drag">${ICONS.drag}</div>
      ${layout.map(part).join('')}
      ${layout.length ? '<div class="db-sep" data-locked="true"></div>' : ''}
      ${split('window', 'data-slot="window" data-locked="true"')}
    </div>`;
  }

  root.WebNoteToolbar = {
    SLOTS, SLOT_IDS, GROUP_IDS, DEFAULT_LAYOUT, COLORS, STARTS, POSITIONS, ORIENTATIONS, BASE,
    groupItems, visibleItems, pickedItem, itemIcon, markup,
    clean, cleanLayout, cleanShortcut, normalize, siteKey, parseSite, candidates, resolve, assignSite, newId, place,
  };
})(typeof self !== 'undefined' ? self : globalThis);
