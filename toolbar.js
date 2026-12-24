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
//   bar           the toolbar from start to end. A part is 'sep' (a divider), the id of a function (a button
//                 of its own) or { items: [id, ...], pick? } (one button with a menu; `pick` is the
//                 function it starts with, without it the one used last)
// A shortcut is { code, alt, ctrl, shift, meta, label } (see shortcuts.js).
(function (root) {
  'use strict';
  if (root.WebNoteToolbar) return;

  // ── Catalog ───────────────────────────────────────────────────────────────
  // Every function the toolbar can hold. `cat` groups them in the dashboard, `key` is the i18n key of the
  // name, `tool` the drawing tool it switches to (see content.js), `sc` the id of its keyboard shortcut
  // (see shortcuts.js). `once` functions run without replacing the function on a group's button.
  const COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#1e293b'];
  const COLOR_NAMES = ['red', 'blue', 'green', 'yellow', 'dark'];
  const CATS = ['notes', 'tools', 'draw', 'sticker', 'color', 'eraser', 'history', 'capture', 'window'];
  let catalog = null; // built on first use: the sticker effects come from effects.js
  function buildCatalog() {
    const fx = root.WNEffects || { effects: [], animated: [] };
    const list = (cat, items) => items.map((i) => ({ ...i, cat }));
    const stickers = [
      ['star', '⭐'], ['thumb', '👍'], ['heart', '❤️'], ['check', '✅'],
      ['cross', '❌'], ['warn', '⚠️'], ['idea', '💡'], ['rocket', '🚀'],
    ].map(([id, emoji]) => ({ id, tool: `sticker-${id}`, emoji, key: `sticker.${id}`, section: 'toolbar.stickers', sc: 'sticker' }))
      .concat(
        fx.effects.map((id) => ({ id: `fx-${id}`, tool: `sticker-fx-${id}`, icon: `fx_${id}`, key: `effect.${id}`, section: 'effect.title', isNew: true, sc: 'sticker' })),
        fx.animated.map((id) => ({ id: `anim-${id}`, tool: `sticker-anim-${id}`, art: id, key: `anim.${id}`, section: 'anim.title', isNew: true, sc: 'sticker' })),
        { id: 'gif', tool: 'sticker-gif', icon: 'ownImage', key: 'toolbar.ownGif', section: 'anim.title', isNew: true, sc: 'sticker' },
      );
    const items = [
      ...list('notes', [
        { id: 'new', icon: 'plus', key: 'toolbar.newNote', sc: 'newNote' },
        { id: 'list', icon: 'list', key: 'toolbar.allNotes', sc: 'notesList' },
      ]),
      ...list('tools', [
        { id: 'cursor', tool: 'cursor', icon: 'cursor', key: 'toolbar.cursor', sc: 'cursor' },
        { id: 'highlight', tool: 'highlight', icon: 'highlighter', key: 'toolbar.highlight', sc: 'highlight' },
        { id: 'comment', tool: 'comment', icon: 'comment', key: 'toolbar.comment', sc: 'comment' },
      ]),
      ...list('draw', [
        { id: 'draw', tool: 'draw', icon: 'pen', key: 'toolbar.draw', sc: 'draw' },
        { id: 'rect', tool: 'rect', icon: 'rect', key: 'toolbar.rect', sc: 'rect' },
        { id: 'ellipse', tool: 'ellipse', icon: 'circle', key: 'toolbar.circle', sc: 'ellipse' },
        { id: 'line', tool: 'line', icon: 'line', key: 'toolbar.line', sc: 'line' },
        { id: 'arrow', tool: 'arrow', icon: 'arrow', key: 'toolbar.arrow', sc: 'arrow' },
        { id: 'blur', tool: 'censor-glass', icon: 'censorGlass', key: 'toolbar.blur', sc: 'blur' },
        { id: 'redact', tool: 'censor-solid', icon: 'censorSolid', key: 'toolbar.redact', sc: 'redact' },
      ]),
      ...list('sticker', stickers),
      ...list('color', [
        // The palette opens on its own, so it is never part of a group.
        { id: 'color', palette: true, icon: 'palette', key: 'toolbar.colors', sc: 'nextColor' },
        ...COLORS.map((c, i) => ({ id: `color-${COLOR_NAMES[i]}`, color: c, key: `color.${COLOR_NAMES[i]}` })),
      ]),
      ...list('eraser', [
        { id: 'eraser', tool: 'eraser', icon: 'eraser', key: 'toolbar.eraser', sc: 'eraser' },
        { id: 'clear', icon: 'trash', key: 'toolbar.clearAll', once: true, sc: 'clearPage' },
      ]),
      ...list('history', [
        { id: 'undo', cls: 'db-btn-undo', icon: 'undo', key: 'toolbar.undo', sc: 'undo' },
        { id: 'redo', cls: 'db-btn-redo', icon: 'redo', key: 'toolbar.redo', sc: 'redo' },
      ]),
      ...list('capture', [
        { id: 'shot', icon: 'camera', key: 'toolbar.screenshot', sc: 'shot' },
        { id: 'full', icon: 'scrollPage', key: 'toolbar.fullPage', sc: 'full' },
        { id: 'crop', icon: 'scrollCrop', key: 'toolbar.scrollCrop', sc: 'crop' },
        { id: 'video', icon: 'video', key: 'toolbar.video', sc: 'video' },
      ]),
      ...list('window', [
        { id: 'min', icon: 'left', key: 'toolbar.minimize', once: true, sc: 'minimize' },
        { id: 'orient', icon: 'vert', key: 'toolbar.orientation', once: true, sc: 'orientation' },
        { id: 'hide', icon: 'close', key: 'toolbar.hide', once: true, sc: 'toggleToolbar' },
      ]),
    ];
    return { items, byId: new Map(items.map((i) => [i.id, i])) };
  }
  const allItems = () => (catalog || (catalog = buildCatalog())).items;
  const item = (id) => { allItems(); return catalog.byId.get(id) || null; };
  const catItems = (cat) => allItems().filter((i) => i.cat === cat);
  const catIds = (cat) => catItems(cat).map((i) => i.id);

  // The toolbar as it is without any setting.
  const group = (cat) => ({ items: catIds(cat) });
  const defaultBar = () => [group('notes'), 'sep', 'cursor', 'highlight', 'comment', group('draw'), group('sticker'), 'color',
    'sep', group('eraser'), 'undo', 'redo', 'sep', group('capture'), 'sep', group('window')];

  // The function ids of a part, and the name under which the choice made in a group's menu is remembered.
  const idsOf = (part) => (typeof part === 'string' ? (part === 'sep' ? [] : [part]) : part.items);
  const groupKey = (part) => item(idsOf(part)[0])?.cat || '';
  // The function on a part's button: the first of `prefer` that the part holds.
  const pickIn = (part, ...prefer) => {
    const ids = idsOf(part);
    return item(prefer.find((id) => ids.includes(id)) || ids[0]);
  };

  const STARTS = ['auto', 'open', 'minimized', 'hidden'];
  const POSITIONS = ['last', 'top-left', 'top-center', 'top-right', 'middle-left', 'middle-right', 'bottom-left', 'bottom-center', 'bottom-right'];
  const ORIENTATIONS = ['last', 'horizontal', 'vertical'];
  const BASE = { start: 'auto', position: 'last', orientation: 'last', iconColor: '#6366f1', iconOpacity: 80 };
  const MARGIN = 24; // distance to the window edge for the fixed positions

  const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

  // ── Cleaning ──────────────────────────────────────────────────────────────
  // Storage can hold a restored or edited file, so anything stored is checked before it is used.
  // A bar without unknown or repeated functions, empty groups, or dividers at the start, the end or next
  // to each other. A group of one is a button of its own.
  function cleanBar(list) {
    const seen = new Set();
    const out = [];
    const single = (id) => { if (item(id) && !seen.has(id)) { seen.add(id); out.push(id); } };
    for (const part of Array.isArray(list) ? list : []) {
      if (part === 'sep') { if (out.length && out[out.length - 1] !== 'sep') out.push(part); continue; }
      if (typeof part === 'string') { single(part); continue; }
      if (!isObject(part) || !Array.isArray(part.items)) continue;
      const items = [...new Set(part.items)].filter((id) => item(id) && !seen.has(id) && !item(id).palette);
      if (items.length > 1) {
        items.forEach((id) => seen.add(id));
        out.push(items.includes(part.pick) ? { items, pick: part.pick } : { items });
      } else {
        items.forEach(single);
      }
      if (part.items.includes('color')) single('color');
    }
    while (out[out.length - 1] === 'sep') out.pop();
    return out;
  }

  // Settings of the first version of the templates (`layout`, `picks`, `hiddenItems`: fixed groups).
  const OLD_LAYOUT = ['notes', 'sep', 'cursor', 'highlight', 'comment', 'draw', 'sticker', 'color', 'sep', 'eraser', 'undo', 'redo', 'sep', 'capture'];
  const OLD_GROUPS = ['notes', 'draw', 'sticker', 'eraser', 'capture', 'window'];
  function barFromLayout(profile) {
    const picks = isObject(profile.picks) ? profile.picks : {};
    const hidden = isObject(profile.hiddenItems) ? profile.hiddenItems : {};
    const oldGroup = (slot) => {
      const left = catIds(slot).filter((id) => !(Array.isArray(hidden[slot]) && hidden[slot].includes(id)));
      return { items: left.length ? left : catIds(slot), pick: picks[slot] };
    };
    const layout = Array.isArray(profile.layout) ? profile.layout : OLD_LAYOUT;
    const bar = layout.map((slot) => (OLD_GROUPS.includes(slot) ? oldGroup(slot) : slot));
    return cleanBar([...bar, 'sep', oldGroup('window')]);
  }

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
    if (Array.isArray(profile.bar)) out.bar = cleanBar(profile.bar);
    else if (Array.isArray(profile.layout) || isObject(profile.picks) || isObject(profile.hiddenItems)) out.bar = barFromLayout(profile);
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
      const without = (names) => OLD_LAYOUT.filter((id) => !names.includes(id) && !(id === 'redo' && names.includes('undo')));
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
    const profile = { ...defaults, ...own };
    if (!profile.bar) profile.bar = defaultBar();
    return { profile, template };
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
  // The icon of a function; the icons of the window functions follow the orientation of the toolbar.
  function itemIcon(fn, vert) {
    const ICONS = root.WebNoteIcons;
    if (fn.color) return `<span class="db-swatch" style="color:${fn.color}"></span>`;
    const artwork = fn.emoji ? root.WNEffects.sticker(fn.emoji) : fn.art ? root.WNEffects.art(fn.art, true) : '';
    if (artwork) return `<svg class="db-art" viewBox="-46 -46 92 92">${artwork}</svg>`;
    if (fn.id === 'min') return vert ? ICONS.up : ICONS.left;
    if (fn.id === 'orient') return vert ? ICONS.horiz : ICONS.vert;
    return ICONS[fn.icon];
  }

  // The toolbar's HTML: the small icon and the full bar. Every part carries data-index (its place in the
  // bar), a button of its own data-item, a group data-group. Options:
  //   vert        vertical bar (the icons of the window functions follow it)
  //   color       the active drawing color
  //   showNew     show the "New" tag on a button with stickers
  //   prefer      prefer(part) -> [id], best first: the function on a group's button
  //   menus       false leaves out the flyouts (the dashboard preview)
  function markup(profile, o = {}) {
    const ICONS = root.WebNoteIcons;
    const menus = o.menus !== false;
    const newTag = '<span class="db-new" data-i18n="common.new"></span>';
    const name = (key) => `data-i18n-title="${key}" data-i18n-aria-label="${key}"`;
    const color = o.color || COLORS[0];
    const toolAttr = (fn) => (fn.tool ? ` data-tool="${fn.tool}"` : '');
    const current = (fn) => (fn.color === color ? ' current-color' : '');

    const palette = (at) => `<div class="db-group-wrap" data-group="color" ${at}>
        <button class="db-tool db-main" id="db-color-menu" data-i18n-aria-label="toolbar.colors" style="color: ${color};"><span class="db-swatch"></span></button>
        <button class="db-caret" data-i18n-aria-label="toolbar.moreOptions"></button>
        ${menus ? `<div class="db-sub-menu db-colors hidden">${COLORS.map((c) => `<div class="db-color${c === color ? ' active' : ''}" data-c="${c}" style="background:${c};"></div>`).join('')}</div>` : ''}
      </div>`;

    const button = (fn, at) => {
      if (fn.palette) return palette(at);
      if (fn.color) return `<button class="db-tool db-colorbtn${current(fn)}" ${at} data-item="${fn.id}" ${name(fn.key)}>${itemIcon(fn)}</button>`;
      const cls = `${fn.cls ? ` ${fn.cls}` : ''}${fn.tool === 'cursor' ? ' active' : ''}`;
      return `<button class="db-tool${cls}" ${at} data-item="${fn.id}"${toolAttr(fn)} ${name(fn.key)}>${itemIcon(fn, o.vert)}</button>`;
    };

    const group = (part, at) => {
      const items = part.items.map(item);
      const main = pickIn(part, ...(o.prefer?.(part) || [part.pick]));
      const grid = items.every((fn) => fn.section);
      const showNew = o.showNew && items.some((fn) => fn.isNew);
      let section = null;
      const list = !menus ? '' : items.map((fn) => {
        let heading = '';
        if (grid && fn.section !== section) {
          section = fn.section;
          heading = `<span class="db-section"><span data-i18n="${section}"></span>${fn.isNew && o.showNew ? newTag : ''}</span>`;
        }
        const label = grid ? '' : `<span class="db-label" data-i18n="${fn.key}"></span>`; // the grid shows the name as a tooltip
        return `${heading}<button class="db-tool db-item${fn === main && !fn.once ? ' current' : ''}" role="menuitem" data-item="${fn.id}"${toolAttr(fn)} ${grid ? name(fn.key) : ''}>${itemIcon(fn, o.vert)}${label}</button>`;
      }).join('');
      return `
      <div class="db-group-wrap" data-group="${groupKey(part)}" data-items="${part.items.join(',')}"${part.pick ? ` data-pick="${part.pick}"` : ''} ${at}>
        <button class="db-tool db-main${main.color ? ` db-colorbtn${current(main)}` : ''}" data-current="${main.id}"${toolAttr(main)} data-i18n-aria-label="${main.key}">${itemIcon(main, o.vert)}</button>
        <button class="db-caret" aria-haspopup="menu" data-i18n-aria-label="toolbar.moreOptions"></button>${showNew ? newTag : ''}
        ${menus ? `<div class="db-sub-menu ${grid ? 'db-grid' : 'db-menu'} hidden" role="menu">${list}</div>` : ''}
      </div>`;
    };

    const part = (entry, index) => {
      const at = `data-index="${index}"`;
      if (entry === 'sep') return `<div class="db-sep" ${at}></div>`;
      return typeof entry === 'string' ? button(item(entry), at) : group(entry, at);
    };

    return `
    <div class="db-min-icon" data-i18n-title="toolbar.open">${ICONS.highlighter}</div>
    <div class="db-full">
      <div class="db-drag-handle" data-i18n-title="toolbar.drag">${ICONS.drag}</div>
      ${cleanBar(profile.bar || defaultBar()).map(part).join('')}
    </div>`;
  }

  root.WebNoteToolbar = {
    CATS, COLORS, STARTS, POSITIONS, ORIENTATIONS, BASE,
    allItems, item, catItems, defaultBar, idsOf, groupKey, pickIn, itemIcon, markup,
    clean, cleanBar, cleanShortcut, normalize, siteKey, parseSite, candidates, resolve, assignSite, newId, place,
  };
})(typeof self !== 'undefined' ? self : globalThis);
