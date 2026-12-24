// toolbar.js - toolbar profiles of WebNote
//
// The toolbar can look and start differently on each website. There is one default profile and, for any
// site, a few settings that replace the default. Shared by the content script, which applies the
// profile, and the dashboard, which edits it.
//
// Storage:
//   `toolbarProfiles`  { default: {...}, sites: { 'example.com': {...} } }
//   `bubbleColor`, `bubbleOpacity`  icon colour and opacity of the default profile (the popup sets them too)
// A profile holds any of these settings (a site holds only the ones it changes):
//   start         'auto' (as before: remembered, small icon on pages without notes), 'open', 'minimized', 'hidden'
//   position      'last' (where it was left) or one of POSITIONS, taken on every page load
//   orientation   'last', 'horizontal' or 'vertical'
//   hiddenGroups  ids of the toolbar parts that are left out (see PARTS)
//   iconColor     colour of the minimized icon, '#rrggbb'
//   iconOpacity   opacity of the minimized icon, 10-100
(function (root) {
  'use strict';
  if (root.WebNoteToolbar) return;

  // `key` is the i18n key of the name shown in the dashboard. The window group (minimize, orientation, hide)
  // is not listed: it always stays, or the toolbar could not be closed again.
  const PARTS = [
    { id: 'notes', key: 'toolbarPart.notes' },
    { id: 'cursor', key: 'toolbarPart.cursor' },
    { id: 'highlight', key: 'toolbarPart.highlight' },
    { id: 'comment', key: 'toolbarPart.comment' },
    { id: 'draw', key: 'toolbarPart.draw' },
    { id: 'sticker', key: 'toolbarPart.sticker' },
    { id: 'color', key: 'toolbarPart.color' },
    { id: 'eraser', key: 'toolbarPart.eraser' },
    { id: 'undo', key: 'toolbarPart.undo' },
    { id: 'capture', key: 'toolbarPart.capture' },
  ];
  const STARTS = ['auto', 'open', 'minimized', 'hidden'];
  const POSITIONS = ['last', 'top-left', 'top-center', 'top-right', 'middle-left', 'middle-right', 'bottom-left', 'bottom-center', 'bottom-right'];
  const ORIENTATIONS = ['last', 'horizontal', 'vertical'];
  const FIELDS = ['start', 'position', 'orientation', 'hiddenGroups', 'iconColor', 'iconOpacity'];
  const BASE = { start: 'auto', position: 'last', orientation: 'last', hiddenGroups: [], iconColor: '#6366f1', iconOpacity: 80 };
  const MARGIN = 24; // distance to the window edge for the fixed positions

  const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

  // The valid settings of a stored profile; anything else is dropped (storage can hold a restored or edited file).
  function clean(profile) {
    const out = {};
    if (!isObject(profile)) return out;
    if (STARTS.includes(profile.start)) out.start = profile.start;
    if (POSITIONS.includes(profile.position)) out.position = profile.position;
    if (ORIENTATIONS.includes(profile.orientation)) out.orientation = profile.orientation;
    if (Array.isArray(profile.hiddenGroups)) out.hiddenGroups = PARTS.map((p) => p.id).filter((id) => profile.hiddenGroups.includes(id));
    if (typeof profile.iconColor === 'string' && /^#[0-9a-f]{6}$/i.test(profile.iconColor)) out.iconColor = profile.iconColor.toLowerCase();
    const opacity = Number(profile.iconOpacity);
    if (profile.iconOpacity !== undefined && opacity >= 10 && opacity <= 100) out.iconOpacity = Math.round(opacity);
    return out;
  }

  // 'www.Example.com' -> 'example.com'
  const siteKey = (host) => String(host || '').trim().toLowerCase().replace(/^www\./, '').replace(/\.$/, '');

  // 'a.b.example.com' -> ['a.b.example.com', 'b.example.com', 'example.com']: a setting for a domain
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

  // What is in effect on `host`: { profile, site, overrides }. `site` is the entry that matched (or null),
  // `overrides` the settings it changes. `data` = the stored values.
  function resolve(data = {}, host = '') {
    const stored = isObject(data.toolbarProfiles) ? data.toolbarProfiles : {};
    const base = { ...BASE };
    const color = clean({ iconColor: data.bubbleColor }).iconColor;
    if (color) base.iconColor = color;
    const opacity = clean({ iconOpacity: data.bubbleOpacity }).iconOpacity;
    if (opacity !== undefined) base.iconOpacity = opacity;
    const { iconColor, iconOpacity, ...own } = clean(stored.default); // the default's icon comes from bubble*
    const sites = isObject(stored.sites) ? stored.sites : {};
    const site = candidates(host).find((key) => Object.prototype.hasOwnProperty.call(sites, key)) || null;
    const overrides = site ? clean(sites[site]) : {};
    return { profile: { ...base, ...own, ...overrides }, site, overrides };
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

  root.WebNoteToolbar = { PARTS, STARTS, POSITIONS, ORIENTATIONS, FIELDS, BASE, clean, siteKey, candidates, resolve, place };
})(typeof self !== 'undefined' ? self : globalThis);
