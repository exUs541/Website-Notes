// content.js - WebNote v3.1
(() => {
  'use strict';
  if (window.hasWebNoteInjected) return;
  window.hasWebNoteInjected = true;

  // Language support: i18n.js is loaded right before this file (see manifest.json).
  const I18n = window.WebNoteI18n;
  const tr = I18n.t;
  const escapeHtml = (v) => String(v ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  // Translated text for innerHTML templates (escaped).
  const trh = (key, params) => escapeHtml(tr(key, params));
  // Rich text and media of notes (richtext.js), comments (comments.js), printing (print.js), sketch pad (drawpad.js).
  const Rich = window.WebNoteRich;
  const Comments = window.WebNoteComments;
const WebNotePrint = window.WebNotePrint;

const ICONS = {
  drag: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="5" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="19" r="1"/></svg>`,
  vert: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 8 4-4 4 4"/><path d="M7 4v16"/><path d="m13 16 4 4 4-4"/><path d="M17 20V4"/></svg>`,
  horiz: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m8 3-4 4 4 4"/><path d="M4 7h16"/><path d="m16 13 4 4-4 4"/><path d="M20 17H4"/></svg>`,
  list: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>`,
  plus: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  cursor: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 3 7.07 16.97 2.51-7.39 7.39-2.51L3 3z"/><path d="m13 13 6 6"/></svg>`,
  pen: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>`,
  highlighter: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/></svg>`,
  brush: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 22 .71-7.12 6.13-6.13a3.5 3.5 0 0 0-4.95-4.95l-6.13 6.13L1 12Z"/><path d="m9 8 5 5"/></svg>`,
  rect: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/></svg>`,
  circle: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/></svg>`,
  line: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m2 22 20-20"/></svg>`,
  arrow: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19L19 5"/><path d="M19 5v6m0-6H13"/></svg>`,
  blur: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22a7 7 0 0 0 7-7c0-4.3-7-11-7-11S5 10.7 5 15a7 7 0 0 0 7 7z"/></svg>`,
  censorGlass: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 12h18"/><path d="M12 3v18"/></svg>`,
  censorPixel: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="6" height="6" x="4" y="4"/><rect width="6" height="6" x="14" y="4"/><rect width="6" height="6" x="9" y="9"/><rect width="6" height="6" x="4" y="14"/><rect width="6" height="6" x="14" y="14"/></svg>`,
  censorSolid: `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/></svg>`,
  censorAurora: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>`,
  fx_fireworks: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v5M12 17v5M2 12h5M17 12h5M4.9 4.9l3.6 3.6M15.5 15.5l3.6 3.6M4.9 19.1l3.6-3.6M15.5 8.5l3.6-3.6"/></svg>`,
  fx_confetti: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21l5-13 8 8-13 5z"/><path d="M14 3v3M19 5l-2 2M21 11h-3M11 5.5l1 1M18 15l1.5 1.5"/></svg>`,
  fx_hearts: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.5-1.46 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7z"/></svg>`,
  fx_sparkles: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3l1.8 5.2L17 10l-5.2 1.8L10 17l-1.8-5.2L3 10l5.2-1.8z"/><path d="M18 15v6M15 18h6"/></svg>`,
  fx_rockets: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg>`,
  ownImage: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21M16 5h6M19 2v6"/></svg>`,
  sticker: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>`,
  undo: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>`,
  redo: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13"/></svg>`,
  eraser: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.4 5.4c1 1 1 2.5 0 3.4L17 17"/><path d="m22 21H7"/><path d="m5 11 9 9"/></svg>`,
  minimize: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 15 6 6m-6-6v4.8m0-4.8h4.8M9 9 3 3m6 6V4.2M9 9H4.2"/></svg>`,
  left: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`,
  up: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>`,
  close: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  pin: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="17" x2="12" y2="22"/><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6a3 3 0 0 0-3-3 3 3 0 0 0-3 3v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"/></svg>`,
  pinned: `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="17" x2="12" y2="22"/><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6a3 3 0 0 0-3-3 3 3 0 0 0-3 3v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"/></svg>`,
  palette: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.92 0 1.7-.72 1.7-1.65 0-.44-.19-.84-.49-1.15-.3-.3-.49-.71-.49-1.2 0-.92.73-1.64 1.63-1.64h2.9c3.04 0 5.5-2.43 5.5-5.46C22 5.4 17.53 2 12 2z"/></svg>`,
  duplicate: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>`,
  compact: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  note: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15.5 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8.5L15.5 3z"/><path d="M15 3v6h6"/><path d="M9 13h6"/><path d="M9 17h6"/></svg>`,
  expand: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg>`,
  trash: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>`,
  refresh: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M3 21v-5h5"/></svg>`,
  tags: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>`,
  comment: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/></svg>`,
  attach: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>`,
  camera: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>`,
  crop: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/></svg>`,
  monitor: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`,
  target: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/></svg>`,
  clipboard: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/></svg>`,
  download: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
  eye: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`,
  eyeOff: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.52 13.52 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" y1="2" x2="22" y2="22"/></svg>`,
  video: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m22 8-6 4 6 4V8z"/><rect width="14" height="12" x="2" y="6" rx="2" ry="2"/></svg>`,
  videoStop: `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="5" y="5" rx="2"/></svg>`,
  scrollPage: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3"/><path d="M16 3h3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-3"/><path d="M12 8v8"/><path d="m9 11 3-3 3 3"/><path d="m9 16 3 3 3-3"/></svg>`,
  scrollCrop: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/><path d="m9 12 3 3 3-3"/><path d="M12 9v6"/></svg>`,
};

// content.js - WebNote v3.1


// ── State ─────────────────────────────────────────────────────────────────────
let notes = [];
let highlights = [];
let rules = { hiddenUrls: [] };
let shadow = null;
let sidebarSort = 'date-desc';
let sidebarGroup = 'none';
let bubbleOpacity = 80;

let drawings = [];
let gifs = []; // the user's own GIFs and pictures: [{ id, src }] (storage key `gifs`)
let gifPick = null; // the one the sticker tool places (storage key `gifPick`)
let media = {}; // pictures, GIFs, videos and drawings inside notes: { id: { kind, src, at } } (storage key `media`)
let printAnnotations = true; // add comments and notes to a printout (storage key `printAnnotations`)
let seenAnimations = false; // the "New" tag on the sticker button goes once its menu was opened
let activeTool = 'cursor'; // cursor, highlight, draw, rect, ellipse
let activeColor = '#ef4444'; // default red
let selectedDrawingId = null;
let toolbarState = { x: null, y: 20, min: false, vert: false, hidden: false };
let toolbarPicks = {}; // function last chosen in each toolbar group (storage key `toolbarPicks`)

// Toolbar profile of this site (see toolbar.js): how the toolbar starts and what it shows here.
const ToolbarProfiles = window.WebNoteToolbar;
let profileStore = null; // storage key `toolbarProfiles`
let profile = ToolbarProfiles.resolve({}, location.hostname).profile;
let savedBar = { x: null, y: 20, min: false, vert: false, hidden: false }; // `toolbarState` as it is in storage
let pendingPlacement = false; // the start position of the profile has yet to be taken (needs the size of the toolbar)
let barMoved = false; // dragged by the user: the fixed position of the profile no longer holds on this page

// A toolbar that starts at a fixed position keeps to it when its size changes (small icon, full bar,
// orientation), until the user drags it.
function reanchorBar() {
  if (profile.position !== 'last' && !barMoved) pendingPlacement = true;
}

function refreshProfile() {
  profile = ToolbarProfiles.resolve({ toolbarProfiles: profileStore, bubbleColor, bubbleOpacity }, location.hostname).profile;
}

// Only what the profile leaves to "last" is remembered between visits: a fixed position, orientation or
// start state applies on every page load and must not overwrite what other sites remember.
function persistBar() {
  const out = { ...toolbarState };
  if (profile.position !== 'last') { out.x = savedBar.x; out.y = savedBar.y; }
  if (profile.orientation !== 'last') out.vert = savedBar.vert;
  if (profile.start !== 'auto') { out.min = savedBar.min; out.hidden = savedBar.hidden; }
  savedBar = out;
  return persist({ toolbarState: out });
}

const BUBBLE = 32; // diameter of the minimized toolbar

// Hidden by the user (shortcut, popup button or the toolbar's close entry): stays hidden on every
// page until shown again (storage key `toolbarHidden`). `toolbarState.hidden` is the automatic
// hiding on pages without notes while "Show icon on new sites" is off.
let toolbarHidden = false;

const alive = () => { try { return !!chrome.runtime?.id; } catch (_) { return false; } };

function removeDeadUI() {
  activeTool = 'cursor';
  pageActive = false; // the page listeners of this old script stay quiet from now on
  document.querySelector('#webnote-shadow-host')?.remove();
}

function persist(items) {
  if (!alive()) return removeDeadUI();
  return chrome.storage.local.set(items);
}

// Shortcut that shows or hides the toolbar, set in the popup (storage key `toolbarShortcut`,
// null = none).
// Every function can have a shortcut of its own, set in the dashboard (see shortcuts.js). `toolbarShortcut`
// is the one of show/hide, `shortcuts` holds the others.
const Shortcuts = window.WebNoteShortcuts;
let shortcutMap = Shortcuts.resolve();
const readShortcuts = (data) => { shortcutMap = Shortcuts.resolve(data); };
// What each shortcut does; the toolbar adds its own functions when it is built (see setupDrawingBoard).
const shortcutActions = {
  toggleToolbar: () => {
    const bar = shadow?.querySelector('#webnote-drawbar');
    if (bar) setToolbarHidden(bar.style.display !== 'none');
  },
  // With text selected the comment or highlight belongs to it; without, a comment goes to the element
  // under the mouse.
  addComment: () => {
    const sel = window.getSelection();
    const range = sel && sel.rangeCount && !sel.isCollapsed ? sel.getRangeAt(0).cloneRange() : null;
    Comments.add({ range, target: lastHover });
  },
  addHighlight: () => {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || sel.isCollapsed) return;
    lastPageRange = sel.getRangeAt(0).cloneRange();
    addHighlight(sel.toString());
    sel.removeAllRanges();
  },
};
let lastHover = null;
document.addEventListener('mousemove', (e) => { lastHover = e.target; }, { capture: true, passive: true });

try {
  chrome.storage.local.get(['toolbarShortcut', 'shortcuts']).then(readShortcuts, () => { });
} catch (_) { }

window.addEventListener('keydown', (e) => {
  if (!e.isTrusted || e.repeat || !pageActive || !alive()) return;
  if (!e.altKey && !e.ctrlKey && !e.metaKey && !/^F\d+$/.test(e.code)) return; // plain keys are for typing
  const id = Shortcuts.match(e, shortcutMap);
  const run = id && shortcutActions[id];
  if (!run) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  run();
}, true);

// Colour and opacity of the minimized icon, both set in the popup.
let bubbleColor = '#6366f1';

function applyBubbleStyle() {
  const host = document.querySelector('#webnote-shadow-host');
  if (!host) return;
  const color = profile.iconColor;
  const [r, g, b] = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
  host.style.setProperty('--webnote-bubble-opacity', profile.iconOpacity / 100);
  host.style.setProperty('--webnote-bubble-color', color);
  // Dark symbol on light colours, so it stays visible.
  host.style.setProperty('--webnote-bubble-ink', 0.299 * r + 0.587 * g + 0.114 * b > 160 ? '#15171c' : '#ffffff');
}

function applyToolbarVisibility() {
  const bar = shadow?.querySelector('#webnote-drawbar');
  if (bar) bar.style.display = toolbarHidden || toolbarState.hidden ? 'none' : 'flex';
}

function setToolbarHidden(hidden) {
  toolbarHidden = hidden;
  if (!hidden && toolbarState.hidden) {
    toolbarState.hidden = false;
    persistBar();
  }
  // A site that starts the toolbar in a fixed state decides itself; hiding it there lasts for this page only.
  if (profile.start === 'auto') persist({ toolbarHidden: hidden });
  applyToolbarVisibility();
}

// The toolbar keeps its size on screen whatever the page zoom is: it lives in a layer that is scaled
// by 1 / zoom. Its position and size are therefore in "layer pixels" (CSS pixels at 100 % zoom).
let pageZoom = 1;
// Size of the toolbar layer: the window without its scrollbars, in layer pixels.
const toolbarLayer = () => shadow?.querySelector('.db-layer');
const viewW = () => toolbarLayer()?.clientWidth || window.innerWidth * pageZoom;
const viewH = () => toolbarLayer()?.clientHeight || window.innerHeight * pageZoom;

// The toolbar must never leave the window, whatever moved it: dragging, a position saved in a bigger
// window, a smaller window, another orientation. Only what is shown is corrected; the saved position
// stays, so the bar returns to it once there is room again.
function keepBarOnScreen() {
  const bar = shadow?.querySelector('#webnote-drawbar');
  if (!bar || bar.style.display === 'none' || !toolbarLayer()?.clientWidth) return;
  const min = bar.classList.contains('minimized');
  const full = bar.querySelector('.db-full');
  const w = min ? BUBBLE : full.offsetWidth + 10; // padding and border of the bar
  const h = min ? BUBBLE : full.offsetHeight + 10;
  const clamp = (value, max) => Math.max(0, Math.min(value, max));
  if (pendingPlacement && getComputedStyle(bar).position === 'fixed') { // the styles are in
    pendingPlacement = false;
    const spot = ToolbarProfiles.place(profile.position, w, h, viewW(), viewH());
    if (spot) { toolbarState.x = spot.x; toolbarState.y = spot.y; }
  }
  const { x, y, vert } = toolbarState;

  if (x !== null && y !== null) {
    bar.style.transform = 'none';
    bar.style.left = `${clamp(x, viewW() - w)}px`;
    bar.style.top = `${clamp(y, viewH() - h)}px`;
  } else if (vert ? h > viewH() : w > viewW()) {
    // Centred by CSS, but longer than the window: show its start, where the drag handle is.
    bar.style.transform = 'none';
    bar.style.left = vert ? '32px' : '0px';
    bar.style.top = vert ? '0px' : '24px';
  } else {
    bar.style.transform = bar.style.left = bar.style.top = '';
  }
}

function setPageZoom(zoom) {
  if (!zoom) return;
  pageZoom = zoom;
  document.querySelector('#webnote-shadow-host')?.style.setProperty('--wn-zoom', zoom);
}

try {
  chrome.runtime.sendMessage({ action: 'GET_ZOOM' }).then(res => setPageZoom(res?.zoom)).catch(() => { });
} catch (_) { }

let undoStack = [];
let redoStack = [];
let isEraserDragging = false;

// Master switch (popup toggle, chrome.storage.local, on by default). While false WebNote adds
// nothing to the page and ignores the keyboard, the context menu and the popup.
let switchOn = true;   // the on/off switch
let pageActive = true; // switched on and this address is not excluded by a URL rule
let dataLoaded = false; // notes have been read from storage

function saveDrawingSnapshot() {
  const cur = normUrl(location.href);
  undoStack.push(JSON.stringify(drawings.filter(d => normUrl(d.url) === cur)));
  redoStack = [];
}

function performUndo() {
  if (undoStack.length === 0) return;
  const cur = normUrl(location.href);
  redoStack.push(JSON.stringify(drawings.filter(d => normUrl(d.url) === cur)));
  const prevState = JSON.parse(undoStack.pop());
  drawings = drawings.filter(d => normUrl(d.url) !== cur).concat(prevState);
  saveDrawings();
  renderDrawings();
}

function performRedo() {
  if (redoStack.length === 0) return;
  const cur = normUrl(location.href);
  undoStack.push(JSON.stringify(drawings.filter(d => normUrl(d.url) === cur)));
  const nextState = JSON.parse(redoStack.pop());
  drawings = drawings.filter(d => normUrl(d.url) !== cur).concat(nextState);
  saveDrawings();
  renderDrawings();
}

const NOTE_COLORS = [
  { v: null, bg: '#ffffff', labelKey: 'color.default' },
  { v: '#fef9c3', bg: '#fef9c3', labelKey: 'color.yellow' },
  { v: '#dcfce7', bg: '#dcfce7', labelKey: 'color.green' },
  { v: '#dbeafe', bg: '#dbeafe', labelKey: 'color.blue' },
  { v: '#fce7f3', bg: '#fce7f3', labelKey: 'color.pink' },
  { v: '#ede9fe', bg: '#ede9fe', labelKey: 'color.purple' },
  { v: '#ffedd5', bg: '#ffedd5', labelKey: 'color.orange' },
  { v: '#f1f5f9', bg: '#f1f5f9', labelKey: 'color.gray' },
];
const TEXT_COLORS = ['#1e293b', '#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#ffffff'];
const HL_COLORS = ['#fef08a', '#bbf7d0', '#bfdbfe', '#fbcfe8', '#ddd6fe', '#fed7aa', null];

let activeHlColor = '#fef08a';

// ── URL Helpers & Matching ──────────────────────────────────────────────────
function normUrl(u) {
  try { const x = new URL(u); x.hash = ''; return x.toString().replace(/\/$/, ''); }
  catch (_) { return u; }
}

function isUrlMatch(note, currentUrlStr) {
  if (!note || !note.url) return false;
  const targetUrl = normUrl(note.url);
  const curUrl = normUrl(currentUrlStr || location.href);
  const scope = note.urlScope || 'exact';

  if (scope === 'exact') {
    return targetUrl === curUrl;
  }

  try {
    const t = new URL(note.url);
    const c = new URL(currentUrlStr || location.href);

    if (scope === 'domain') {
      return t.hostname === c.hostname;
    }
    if (scope === 'path') {
      return t.origin === c.origin && t.pathname.replace(/\/$/, '') === c.pathname.replace(/\/$/, '');
    }
  } catch (_) {}

  return targetUrl === curUrl;
}

// URL rules (dashboard): WebNote stays off where one of them matches. A rule is a domain ("google.com",
// subdomains included), a path ("/search", on any site) or both ("google.com/search").
function isExcludedUrl(url, list) {
  let u;
  try { u = new URL(url); } catch (_) { return false; }
  const host = u.hostname.toLowerCase().replace(/^www\./, '');
  const path = u.pathname.toLowerCase();
  return (list || []).some(raw => {
    const rule = String(raw).trim().toLowerCase()
      .replace(/^[a-z][a-z0-9+.-]*:\/\//, '').replace(/^\*\./, '').replace(/^www\./, '').split(/[?#]/)[0];
    const slash = rule.indexOf('/');
    const ruleHost = (slash < 0 ? rule : rule.slice(0, slash)).replace(/:\d+$/, '');
    const rulePath = slash < 0 ? '' : rule.slice(slash).replace(/\/+$/, '');
    if (!ruleHost && !rulePath) return false;
    if (ruleHost && host !== ruleHost && !host.endsWith(`.${ruleHost}`)) return false;
    return !rulePath || path === rulePath || path.startsWith(`${rulePath}/`);
  });
}

// ── Note Migration (old schema → new schema) ──────────────────────────────────
function migrateNote(note) {
  // Tags & Scope
  if (!note.tags) note.tags = [];
  if (!note.title) note.title = tr('note.fallbackTitle');
  if (note.color === undefined) note.color = null;
  if (!note.urlScope) note.urlScope = 'exact';

  // Old notes had pinnedToSelector (element-pinning) - reset them to safe viewport coords
  if (note.pinnedToSelector !== undefined || note.pinned === undefined) {
    note.pinned = false;
    delete note.pinnedToSelector;
    // Old x/y were page-absolute → clamp to a safe visible viewport region
    note.x = Math.max(20, Math.min(note.x || 80, 500));
    note.y = Math.max(60, Math.min(note.y || 100, 400));
  }
  if (!note.pageX) note.pageX = (note.x || 80) + (window.scrollX || 0);
  if (!note.pageY) note.pageY = (note.y || 100) + (window.scrollY || 0);

  // Normalize display mode (the old modes 'minimized' and 'compact' → 'full')
  if (!['full', 'icon'].includes(note.displayMode)) note.displayMode = 'full';

  return note;
}

// ── Toolbar profile ───────────────────────────────────────────────────────────
// How the toolbar starts on this site: open, as the small icon or not shown, whatever was remembered.
function applyProfileStart() {
  toolbarState.hidden = false;
  toolbarHidden = profile.start === 'hidden';
  toolbarState.min = profile.start === 'minimized';
}

// Orientation and position of the profile; 'last' keeps what was remembered. The position needs the size of
// the toolbar, so it is taken once the toolbar is on the page (see keepBarOnScreen).
function applyProfilePlacement() {
  if (profile.orientation !== 'last') toolbarState.vert = profile.orientation === 'vertical';
  if (profile.position !== 'last') {
    toolbarState.x = toolbarState.y = null;
    pendingPlacement = true;
  }
}

// The parts of the toolbar this site leaves out. Shortcuts of a left-out part keep working.
function applyBarParts() {
  const bar = shadow?.querySelector('#webnote-drawbar');
  const full = bar?.querySelector('.db-full');
  if (!full) return;
  const select = {
    notes: ['[data-group="notes"]'], cursor: ['[data-tool="cursor"]'], highlight: ['[data-tool="highlight"]'],
    comment: ['[data-tool="comment"]'], draw: ['[data-group="draw"]'], sticker: ['[data-group="sticker"]'],
    color: ['[data-group="color"]'], eraser: ['[data-group="eraser"]'], undo: ['.db-btn-undo', '.db-btn-redo'], capture: ['[data-group="capture"]'],
  };
  for (const [id, selectors] of Object.entries(select)) {
    for (const selector of selectors) full.querySelector(`:scope > ${selector}`)?.classList.toggle('db-off', profile.hiddenGroups.includes(id));
  }
  // A divider stays only between two parts that are shown.
  let lastShown = null;
  const seps = [...full.querySelectorAll(':scope > .db-sep')];
  seps.forEach((sep) => sep.classList.remove('db-off'));
  for (const el of full.children) {
    if (el.classList.contains('db-drag-handle') || el.classList.contains('db-off')) continue;
    if (el.classList.contains('db-sep') && (!lastShown || lastShown.classList.contains('db-sep'))) el.classList.add('db-off');
    else lastShown = el;
  }
}

// ── Init ──────────────────────────────────────────────────────────────────────
async function init() {
  try {
    await I18n.init(); // the language must be known before any text is built
    const data = await chrome.storage.local.get(['notes', 'highlights', 'rules', 'sidebarSort', 'sidebarGroup', 'drawings', 'toolbarState', 'toolbarPicks', 'gifs', 'gifPick', 'seenAnimations', 'toolbarHidden', 'autoShowFAB', 'bubbleOpacity', 'bubbleColor', 'toolbarProfiles', 'comments', 'media', 'printAnnotations']);
    notes = (data.notes || []).map(migrateNote);
    highlights = data.highlights || [];
    rules = data.rules || { hiddenUrls: [] };
    sidebarSort = data.sidebarSort || 'date-desc';
    sidebarGroup = data.sidebarGroup || 'none';
    drawings = data.drawings || [];
    toolbarState = data.toolbarState || { x: null, y: 20, min: false, vert: false, hidden: false };
    savedBar = { ...toolbarState };
    bubbleOpacity = data.bubbleOpacity !== undefined ? data.bubbleOpacity : 80;
    bubbleColor = data.bubbleColor || '#6366f1';
    profileStore = data.toolbarProfiles || null;
    refreshProfile();
    toolbarPicks = data.toolbarPicks || {};
    gifs = data.gifs || [];
    gifPick = data.gifPick || null;
    media = data.media || {};
    printAnnotations = data.printAnnotations !== false;
    Comments.load(data.comments);
    seenAnimations = data.seenAnimations === true;
    toolbarHidden = data.toolbarHidden === true;
    dataLoaded = true;
    
    // Auto-show logic
    const autoShow = data.autoShowFAB !== false;
    let stateChanged = false;

    if (profile.start !== 'auto') {
      // This site decides how the toolbar starts; what the user did on other pages stays as it is.
      applyProfileStart();
    } else if (!autoShow) {
      const cur = location.href;
      const hasContent = notes.some(n => isUrlMatch(n, cur)) || 
                         highlights.some(h => normUrl(h.url) === normUrl(cur)) || 
                         drawings.some(d => normUrl(d.url) === normUrl(cur)) ||
                         Comments.pageComments().length > 0;
      
      if (!hasContent) {
        toolbarState.hidden = true;
        stateChanged = true;
      }
    } else {
      // If auto-showing on a clean page, we might want to force it minimized
      const cur = location.href;
      const hasContent = notes.some(n => isUrlMatch(n, cur)) || 
                         highlights.some(h => normUrl(h.url) === normUrl(cur)) || 
                         drawings.some(d => normUrl(d.url) === normUrl(cur)) ||
                         Comments.pageComments().length > 0;
      if (!hasContent) {
        toolbarState.min = true; // Force icon mode on fresh pages
      }
      if (toolbarState.hidden) {
        toolbarState.hidden = false;
        stateChanged = true;
      }
    }
    applyProfilePlacement();
    if (stateChanged) {
      persistBar();
    }

    injectUI();
    renderPageNotes();
    restoreHighlights();
    renderDrawings();
    Comments.restore();
    pruneMedia();
    updateBadge();
    window.addEventListener('scroll', updatePinnedPositions, { passive: true });
    updatePinnedPositions();
    checkUrlJump();
    window.addEventListener('hashchange', checkUrlJump);
    I18n.onChange(applyLanguage);
    console.log(`[WebNote] v${chrome.runtime.getManifest().version} ready`);
  } catch (e) {
    console.error('[WebNote] init failed', e);
  }
}

// ── Language ──────────────────────────────────────────────────────────────────
// Re-labels everything already on the page when the language is changed in the popup.
function applyLanguage() {
  if (!shadow) return;
  I18n.apply(shadow); // toolbar, sidebar and any open dialog

  shadow.querySelectorAll('.webnote-sticky').forEach(el => {
    const note = notes.find(n => `note-${n.id}` === el.id);
    if (!note) return;
    updateNoteTexts(el, note);
    applyStyle(el, note); // refreshes the "Untitled" fallback of the floating icon
  });

  const search = shadow.querySelector('.sb-search');
  updateSidebarList(search ? search.value : '');
  document.querySelectorAll('.webnote-hl').forEach(span => { span.title = tr('highlight.tooltip'); });
}

// ── Pin Position System ────────────────────────────────────────────────────────
// Unpinned: note.x, note.y = viewport (screen) coordinates → stays on screen when scrolling
// Pinned:   note.pageX, note.pageY = absolute page coordinates → stays at page location

function updatePinnedPositions() {
  if (!shadow) return;
  notes.filter(n => n.pinned).forEach(note => { // only those shown here have an element
    const el = shadow.querySelector(`#note-${note.id}`);
    if (el) {
      el.style.left = `${note.pageX - scrollX}px`;
      el.style.top = `${note.pageY - scrollY}px`;
    }
  });
  const svg = shadow.querySelector('#webnote-drawing-board');
  if (svg) {
    svg.style.transform = `translate(${-scrollX}px, ${-scrollY}px)`;
  }
}

// ── UI Shell ──────────────────────────────────────────────────────────────────
// content.css arrives as text from the background worker. Requesting the file from the page itself (<link> or
// fetch) makes Chromium report "Unsafe attempt to load URL …/content.css" on sites with their own service
// worker, e.g. YouTube.
async function loadStyles(style) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await chrome.runtime.sendMessage({ action: 'GET_CONTENT_CSS' });
      if (res?.css) { style.textContent = res.css; return; }
    } catch (_) { /* the worker was just stopping or starting */ }
    await new Promise((resolve) => setTimeout(resolve, attempt * 300));
  }
  try {
    // Better the console message than a toolbar that stays invisible: link the file after all.
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = chrome.runtime.getURL('content.css');
    style.replaceWith(link);
  } catch (e) {
    console.error('[WebNote] content.css could not be loaded', e);
  }
}

// Toolbar groups. A click on the button uses the function shown on it; hovering it or clicking the
// small triangle lists the others. `once` items run without replacing the function on the button.
const TOOL_GROUPS = {
  notes: [
    { id: 'new', icon: 'plus', key: 'toolbar.newNote' },
    { id: 'list', icon: 'list', key: 'toolbar.allNotes' },
  ],
  draw: [
    { id: 'draw', tool: 'draw', icon: 'pen', key: 'toolbar.draw' },
    { id: 'rect', tool: 'rect', icon: 'rect', key: 'toolbar.rect' },
    { id: 'ellipse', tool: 'ellipse', icon: 'circle', key: 'toolbar.circle' },
    { id: 'line', tool: 'line', icon: 'line', key: 'toolbar.line' },
    { id: 'arrow', tool: 'arrow', icon: 'arrow', key: 'toolbar.arrow' },
    { id: 'blur', tool: 'censor-glass', icon: 'censorGlass', key: 'toolbar.blur' },
    { id: 'redact', tool: 'censor-solid', icon: 'censorSolid', key: 'toolbar.redact' },
  ],
  sticker: [
    ['star', '⭐'], ['thumb', '👍'], ['heart', '❤️'], ['check', '✅'],
    ['cross', '❌'], ['warn', '⚠️'], ['idea', '💡'], ['rocket', '🚀'],
  ].map(([id, emoji]) => ({ id, tool: `sticker-${id}`, emoji, key: `sticker.${id}`, section: 'toolbar.stickers' }))
    .concat(
      WNEffects.effects.map(id => ({ id: `fx-${id}`, tool: `sticker-fx-${id}`, icon: `fx_${id}`, key: `effect.${id}`, section: 'effect.title', isNew: true })),
      WNEffects.animated.map(id => ({ id: `anim-${id}`, tool: `sticker-anim-${id}`, art: id, key: `anim.${id}`, section: 'anim.title', isNew: true })),
      { id: 'gif', tool: 'sticker-gif', icon: 'ownImage', key: 'toolbar.ownGif', section: 'anim.title', isNew: true },
    ),
  eraser: [
    { id: 'eraser', tool: 'eraser', icon: 'eraser', key: 'toolbar.eraser' },
    { id: 'clear', icon: 'trash', key: 'toolbar.clearAll', once: true },
  ],
  capture: [
    { id: 'shot', icon: 'camera', key: 'toolbar.screenshot' },
    { id: 'full', icon: 'scrollPage', key: 'toolbar.fullPage' },
    { id: 'crop', icon: 'scrollCrop', key: 'toolbar.scrollCrop' },
    { id: 'video', icon: 'video', key: 'toolbar.video' },
  ],
  window: [
    { id: 'min', icon: 'left', key: 'toolbar.minimize', once: true },
    { id: 'orient', icon: 'vert', key: 'toolbar.orientation', once: true },
    { id: 'hide', icon: 'close', key: 'toolbar.hide', once: true },
  ],
};

// Icons of the window group follow the orientation of the toolbar.
function itemIcon(item) {
  const artwork = item.emoji ? WNEffects.sticker(item.emoji) : item.art ? WNEffects.art(item.art, true) : '';
  if (artwork) return `<svg class="db-art" viewBox="-46 -46 92 92">${artwork}</svg>`;
  if (item.id === 'min') return toolbarState.vert ? ICONS.up : ICONS.left;
  if (item.id === 'orient') return toolbarState.vert ? ICONS.horiz : ICONS.vert;
  return ICONS[item.icon];
}

const pickedItem = (group) => TOOL_GROUPS[group].find(i => i.id === toolbarPicks[group]) || TOOL_GROUPS[group][0];

function splitButton(group) {
  const current = pickedItem(group);
  const newTag = '<span class="db-new" data-i18n="common.new"></span>';
  let section = null;
  const items = TOOL_GROUPS[group].map(item => {
    const toolAttr = item.tool ? ` data-tool="${item.tool}"` : '';
    const iconOnly = Boolean(item.section); // the sticker grid shows the name as a tooltip
    const name = iconOnly ? `data-i18n-title="${item.key}" data-i18n-aria-label="${item.key}"` : '';
    const label = iconOnly ? '' : `<span class="db-label" data-i18n="${item.key}"></span>`;
    let heading = '';
    if (item.section && item.section !== section) {
      section = item.section;
      heading = `<span class="db-section"><span data-i18n="${section}"></span>${item.isNew && !seenAnimations ? newTag : ''}</span>`;
    }
    return `${heading}<button class="db-tool db-item${item === current && !item.once ? ' current' : ''}" role="menuitem" data-item="${item.id}"${toolAttr} ${name}>${itemIcon(item)}${label}</button>`;
  }).join('');
  const mainTool = current.tool ? ` data-tool="${current.tool}"` : '';
  return `
    <div class="db-group-wrap" data-group="${group}">
      <button class="db-tool db-main"${mainTool} data-i18n-aria-label="${current.key}">${itemIcon(current)}</button>
      <button class="db-caret" aria-haspopup="menu" data-i18n-aria-label="toolbar.moreOptions"></button>${group === 'sticker' && !seenAnimations ? newTag : ''}
      <div class="db-sub-menu ${group === 'sticker' ? 'db-grid' : 'db-menu'} hidden" role="menu">${items}</div>
    </div>`;
}

function injectUI() {
  const parent = document.body || document.documentElement;
  if (!parent) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => injectUI(), { once: true });
    }
    return;
  }

  const ex = document.querySelector('#webnote-shadow-host');
  let host;
  if (ex) {
    host = ex;
    if (host && host.style) {
      host.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;z-index:2147483647;pointer-events:none;overflow:visible;';
    }
    shadow = ex.shadowRoot || ex.attachShadow({ mode: 'open' });
  } else {
    host = document.createElement('div');
    host.id = 'webnote-shadow-host';
    if (host && host.style) {
      host.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;z-index:2147483647;pointer-events:none;overflow:visible;';
    }
    parent.appendChild(host);
    shadow = host.attachShadow({ mode: 'open' });
  }

  if (host && host.style) {
    host.style.setProperty('--wn-zoom', pageZoom);
    applyBubbleStyle();
    // A click into the UI of a script that lost its extension removes that UI.
    for (const type of ['pointerdown', 'click', 'keydown']) {
      host.addEventListener(type, (e) => {
        if (alive()) return;
        e.stopImmediatePropagation();
        removeDeadUI();
      }, true);
    }
  }

  if (!shadow || shadow.querySelector('#webnote-drawbar')) return;

  // Filled with content.css by loadStyles(); the UI stays invisible until then. It comes first so that
  // baseStyle keeps overriding it.
  const mainStyle = document.createElement('style');
  mainStyle.textContent = ':host { visibility: hidden; }';
  shadow.appendChild(mainStyle);
  loadStyles(mainStyle);

  // Pictures and videos inside notes (shared with the dashboard and the print view).
  const mediaStyle = document.createElement('style');
  mediaStyle.textContent = Rich.figureCss('.nb') + Rich.figureCss('.wn-cm-card');
  shadow.appendChild(mediaStyle);

  const baseStyle = document.createElement('style');
  baseStyle.textContent = `
    .hidden:not(.webnote-sidebar) {
      display: none !important;
    }
    .webnote-sidebar {
      position: fixed;
      top: 0;
      right: 0;
      width: 340px;
      height: 100vh;
      z-index: 2147483647;
      transform: translateX(100%);
      transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1);
      box-sizing: border-box;
    }
    .webnote-sidebar:not(.hidden) {
      transform: translateX(0);
    }
    .db-layer {
      position: fixed;
      top: 0;
      left: 0;
      width: calc(100% * var(--wn-zoom, 1));
      height: calc(100% * var(--wn-zoom, 1));
      transform: scale(calc(1 / var(--wn-zoom, 1)));
      transform-origin: 0 0;
      pointer-events: none;
      z-index: 2147483647;
    }
    .webnote-drawbar {
      position: fixed;
      z-index: 2147483647;
      box-sizing: border-box;
      display: flex;
      align-items: center;
      transition: width 0.4s cubic-bezier(0.16, 1, 0.3, 1) 0s,
                  height 0.4s cubic-bezier(0.16, 1, 0.3, 1) 0s,
                  top 0.4s cubic-bezier(0.16, 1, 0.3, 1) 0s,
                  left 0.4s cubic-bezier(0.16, 1, 0.3, 1) 0s,
                  transform 0.4s cubic-bezier(0.16, 1, 0.3, 1) 0s,
                  background 0.4s ease;
    }
    .webnote-drawbar.db-dragging {
      transition: none !important;
    }
    .webnote-drawbar.minimized {
      width: ${BUBBLE}px !important;
      height: ${BUBBLE}px !important;
      border-radius: 11px !important;
      overflow: hidden !important;
      padding: 0 !important;
      background: var(--webnote-bubble-color, #6366f1) !important;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.25) !important;
      opacity: var(--webnote-bubble-opacity, 0.8);
    }
    .webnote-drawbar.minimized:hover {
      opacity: 1;
    }
    .webnote-drawbar.minimized .db-full {
      opacity: 0 !important;
      visibility: hidden !important;
      pointer-events: none !important;
    }
    .webnote-drawbar.minimized .db-min-icon {
      opacity: 1 !important;
      transform: translate(-50%, -50%) scale(1) !important;
      pointer-events: all !important;
      display: flex !important;
    }
    .webnote-drawbar:not(.minimized) {
      background: #ffffff;
      border: 1px solid #e2e5eb;
      border-radius: 12px;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08), 0 8px 24px rgba(15, 23, 42, 0.14);
      padding: 4px;
    }
    .webnote-drawbar:not(.minimized) .db-min-icon {
      opacity: 0 !important;
      visibility: hidden !important;
      pointer-events: none !important;
    }
    .db-min-icon {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: ${BUBBLE}px;
      height: ${BUBBLE}px;
      display: none;
      align-items: center;
      justify-content: center;
      color: var(--webnote-bubble-ink, #fff);
      border-radius: 11px;
      box-sizing: border-box;
    }
  `;
  shadow.appendChild(baseStyle);

  // SVG Drawing Overlay
  const svgNS = "http://www.w3.org/2000/svg";
  const svgOverlay = document.createElementNS(svgNS, "svg");
  svgOverlay.id = 'webnote-drawing-board';
  svgOverlay.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:2147483646;';
  shadow.appendChild(svgOverlay);
  shadow.appendChild(WNEffects.defs());

  // Drawing Toolbar
  const drawBar = document.createElement('div');
  drawBar.id = 'webnote-drawbar';
  drawBar.className = `webnote-drawbar ${toolbarState.vert ? 'vertical' : ''} ${toolbarState.min ? 'minimized' : ''}`;
  drawBar.style.pointerEvents = 'all';
  if (toolbarState.x !== null && toolbarState.y !== null) {
    drawBar.style.left = `${toolbarState.x}px`;
    drawBar.style.top = `${toolbarState.y}px`;
    drawBar.style.transform = 'none';
  }
  if (toolbarHidden || toolbarState.hidden) {
    drawBar.style.display = 'none';
  }

  const direct = (tool, icon, key, extra = '') =>
    `<button class="db-tool${extra}" data-tool="${tool}" data-i18n-title="${key}" data-i18n-aria-label="${key}">${ICONS[icon]}</button>`;
  const action = (cls, icon, key) =>
    `<button class="db-tool ${cls}" data-i18n-title="${key}" data-i18n-aria-label="${key}">${ICONS[icon]}</button>`;

  drawBar.innerHTML = `
    <div class="db-min-icon" data-i18n-title="toolbar.open">${ICONS.highlighter}</div>
    <div class="db-full">
      <div class="db-drag-handle" data-i18n-title="toolbar.drag">${ICONS.drag}</div>
      ${splitButton('notes')}
      <div class="db-sep"></div>
      ${direct('cursor', 'cursor', 'toolbar.cursor', ' active')}
      ${direct('highlight', 'highlighter', 'toolbar.highlight')}
      ${direct('comment', 'comment', 'toolbar.comment')}
      ${splitButton('draw')}
      ${splitButton('sticker')}
      <div class="db-group-wrap" data-group="color">
        <button class="db-tool db-main" id="db-color-menu" data-i18n-aria-label="toolbar.colors" style="color: ${activeColor};"><span class="db-swatch"></span></button>
        <button class="db-caret" data-i18n-aria-label="toolbar.moreOptions"></button>
        <div class="db-sub-menu db-colors hidden">
          ${['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#1e293b'].map(c =>
            `<div class="db-color${c === activeColor ? ' active' : ''}" data-c="${c}" style="background:${c};"></div>`).join('')}
        </div>
      </div>
      <div class="db-sep"></div>
      ${splitButton('eraser')}
      ${action('db-btn-undo', 'undo', 'toolbar.undo')}
      ${action('db-btn-redo', 'redo', 'toolbar.redo')}
      <div class="db-sep"></div>
      ${splitButton('capture')}
      <div class="db-sep"></div>
      ${splitButton('window')}
    </div>
  `;
  I18n.apply(drawBar);
  const layer = document.createElement('div');
  layer.className = 'db-layer';
  layer.appendChild(drawBar);
  shadow.appendChild(layer);
  applyBarParts();
  // Runs when the window, the zoom or the bar's content changes size, and once the styles are loaded.
  const watcher = new ResizeObserver(keepBarOnScreen);
  watcher.observe(layer);
  watcher.observe(drawBar.querySelector('.db-full'));

  // Sidebar
  const sb = document.createElement('div');
  sb.id = 'webnote-sidebar';
  sb.className = 'webnote-sidebar hidden';
  sb.style.pointerEvents = 'all';
  const v = chrome.runtime.getManifest().version;
  sb.innerHTML = `
    <div class="sb-header">
      <div class="sb-title">WebNotes <span class="ver-tag">v${v}</span></div>
      <div class="sb-actions">
        <button class="icon-btn sb-refresh" data-i18n-title="sidebar.refresh">${ICONS.refresh}</button>
        <button class="icon-btn sb-close" data-i18n-title="common.close">${ICONS.close}</button>
      </div>
    </div>
    <div class="sb-search-wrap">
      <input class="sb-search" data-i18n-placeholder="sidebar.search" type="text">
      <div class="sb-controls">
        <select class="sb-sort-sel" data-i18n-title="sidebar.sortBy">
          <option value="date-desc" data-i18n="sidebar.sortNewest"></option>
          <option value="date-asc" data-i18n="sidebar.sortOldest"></option>
          <option value="alpha" data-i18n="sidebar.sortAlpha"></option>
          <option value="manual" data-i18n="sidebar.sortManual"></option>
        </select>
        <select class="sb-group-sel" data-i18n-title="sidebar.groupBy">
          <option value="none" data-i18n="sidebar.groupNone"></option>
          <option value="tags" data-i18n="sidebar.groupTags"></option>
          <option value="month" data-i18n="sidebar.groupMonth"></option>
        </select>
      </div>
    </div>
    <div class="sb-notes"></div>
    <div class="sb-footer">
      <button class="new-note-btn" data-i18n="sidebar.newNote"></button>
    </div>`;
  I18n.apply(sb);
  shadow.appendChild(sb);

  // Set initial selected options
  sb.querySelector('.sb-sort-sel').value = sidebarSort;
  sb.querySelector('.sb-group-sel').value = sidebarGroup;

  sb.querySelector('.sb-refresh').onclick = () => updateSidebarList(sb.querySelector('.sb-search').value);
  sb.querySelector('.sb-close').onclick = toggleSidebar;
  sb.querySelector('.new-note-btn').onclick = () => createNote({ x: 60, y: 120 });
  sb.querySelector('.sb-search').oninput = (e) => updateSidebarList(e.target.value);
  sb.querySelector('.sb-sort-sel').onchange = (e) => { sidebarSort = e.target.value; saveNotes(); updateSidebarList(sb.querySelector('.sb-search').value); };
  sb.querySelector('.sb-group-sel').onchange = (e) => { sidebarGroup = e.target.value; saveNotes(); updateSidebarList(sb.querySelector('.sb-search').value); };

  setupDrawingBoard(svgOverlay, drawBar);
}

// ── Note Placement Jump ───────────────────────────────────────────────────────
function jumpToNote(noteId) {
  if (!shadow) return;
  const note = notes.find(n => String(n.id) === String(noteId));
  if (!note) return;

  if (note.hidden) {
    note.hidden = false;
    saveNotes();
    renderNote(note);
    updateSidebarList();
    updateBadge();
  }

  if (note.displayMode !== 'full') {
    note.displayMode = 'full';
    saveNotes();
  }

  let el = shadow.querySelector(`#note-${note.id}`);
  if (!el) {
    renderNote(note);
    el = shadow.querySelector(`#note-${note.id}`);
  }
  if (el) {
    applyStyle(el, note);
    positionNote(el, note);

    const targetY = note.pinned ? note.pageY : (note.y + window.scrollY);
    const targetX = note.pinned ? note.pageX : (note.x + window.scrollX);

    window.scrollTo({
      top: Math.max(0, targetY - 100),
      left: Math.max(0, targetX - 100),
      behavior: 'smooth'
    });

    el.classList.remove('wn-jump-highlight');
    void el.offsetWidth; // force reflow
    el.classList.add('wn-jump-highlight');
    setTimeout(() => {
      if (el) el.classList.remove('wn-jump-highlight');
    }, 2000);

    const titleInp = el.querySelector('.t-inp');
    if (titleInp) titleInp.focus();
  }
}

function checkUrlJump() {
  if (!pageActive) return;
  const hash = location.hash;
  const search = location.search;
  let targetId = null;

  if (hash && hash.includes('webnote-jump=')) {
    const m = hash.match(/webnote-jump=([^&]+)/);
    if (m) targetId = m[1];
  } else if (search && search.includes('webnote_jump=')) {
    const m = search.match(/webnote_jump=([^&]+)/);
    if (m) targetId = m[1];
  }

  if (targetId) {
    setTimeout(() => { if (!Comments.jumpTo(targetId)) jumpToNote(targetId); }, 400);
  }
}

// ── Note Creation ─────────────────────────────────────────────────────────────
function createNote(opts = {}) {
  const vx = Math.max(20, Math.min(opts.x ?? 60, (window.innerWidth || 800) - 310));
  const vy = Math.max(60, Math.min(opts.y ?? 120, (window.innerHeight || 600) - 250));
  const note = {
    id: Date.now().toString(),
    url: normUrl(location.href),
    urlScope: opts.urlScope || 'exact',
    title: opts.title || tr('note.newTitle'),
    content: opts.content || '',
    tags: opts.tags || [],
    x: vx, y: vy,
    pageX: vx + scrollX, pageY: vy + scrollY,
    width: opts.width || 280,
    height: opts.height || 220,
    displayMode: 'full',
    color: opts.color || null,
    pinned: false,
  };
  notes.push(note);
  saveNotes();
  renderNote(note);
  updateSidebarList();
  updateBadge();
}

// ── Render ────────────────────────────────────────────────────────────────────
function renderNote(note) {
  if (!shadow || shadow.querySelector(`#note-${note.id}`)) return;
  const el = document.createElement('div');
  el.id = `note-${note.id}`;
  el.style.pointerEvents = 'all';
  el.innerHTML = noteHTML(note);
  I18n.apply(el);
  updateNoteTexts(el, note);
  shadow.appendChild(el);
  applyStyle(el, note);
  positionNote(el, note);
  bindEvents(el, note);
}

// Symbols for a note that is shrunk to its floating icon; `note.icon` unset = the document symbol.
const NOTE_ICONS = ['pin', 'star', 'bulb', 'check', 'alert', 'question', 'heart', 'flame', 'bookmark', 'calendar', 'chat'];
const NOTE_ICON_SVGS = {
  star: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/></svg>`,
  bulb: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6M10 22h4"/></svg>`,
  check: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>`,
  alert: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.7 18-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3z"/><path d="M12 9v4M12 17h.01"/></svg>`,
  question: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/></svg>`,
  heart: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.5-1.46 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7z"/></svg>`,
  flame: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.3 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>`,
  bookmark: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`,
  calendar: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>`,
  chat: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
};
const iconSvg = (name) => NOTE_ICON_SVGS[name] || (name === 'pin' ? ICONS.pin : ICONS.note);
const noteIcon = (note) => iconSvg(NOTE_ICONS.includes(note.icon) ? note.icon : '');

function noteHTML(note) {
  const nc = NOTE_COLORS.map((c, i) =>
    `<div class="sw ns" data-c="${c.v ?? ''}" style="background:${c.bg};${i === 0 ? 'border:2px solid #d1d5db' : ''}" data-i18n-title="${c.labelKey}"></div>`
  ).join('');
  const current = NOTE_ICONS.includes(note.icon) ? note.icon : '';
  const symbols = ['', ...NOTE_ICONS].map(icon =>
    `<button type="button" class="ni${icon === current ? ' active' : ''}" data-icon="${icon}"${icon ? '' : ' data-i18n-title="note.defaultIcon"'}>${iconSvg(icon)}</button>`
  ).join('');
  const chips = note.tags.map(t =>
    `<span class="tag-chip">${escapeHtml(t)}<button class="tag-rm" data-t="${escapeHtml(t)}">×</button></span>`
  ).join('');

  // Tooltips that depend on the note's state (pin, scope, expanded) are set by updateNoteTexts().
  return `
  <div class="nh">
    <div class="nh-l">
      <span class="dh">${ICONS.drag}</span>
      <button class="icon-btn p-btn ${note.pinned ? 'pinned' : ''}">${note.pinned ? ICONS.pinned : ICONS.pin}</button>
    </div>
    <div class="nh-r">
      <div class="dp-wrap">
        <button class="icon-btn c-btn" data-i18n-title="note.bgColor">${ICONS.palette}</button>
        <div class="dp nc-dp hidden">${nc}<div class="ni-sep"></div>${symbols}</div>
      </div>
      <div class="dp-wrap">
        <button class="icon-btn scope-btn-toggle">${ICONS.monitor}</button>
        <div class="dp scope-dp hidden">
          <div class="scope-opt ${note.urlScope === 'exact' ? 'active' : ''}" data-s="exact" data-i18n="note.scopeExact"></div>
          <div class="scope-opt ${note.urlScope === 'path' ? 'active' : ''}" data-s="path" data-i18n="note.scopePath"></div>
          <div class="scope-opt ${note.urlScope === 'domain' ? 'active' : ''}" data-s="domain" data-i18n="note.scopeDomain"></div>
        </div>
      </div>
      <button class="icon-btn dup-btn" data-i18n-title="note.duplicate">${ICONS.duplicate}</button>
      <button class="icon-btn cp-btn" data-i18n-title="note.compact">${ICONS.compact}</button>
      <button class="icon-btn ex-btn">${ICONS.expand}</button>
      <button class="icon-btn hide-btn" data-i18n-title="note.hide">${ICONS.eyeOff}</button>
      <button class="icon-btn dl-btn" data-i18n-title="common.delete">${ICONS.trash}</button>
    </div>
    <input class="t-inp" value="${escapeHtml(note.title)}" data-i18n-placeholder="note.titlePlaceholder">
  </div>
  <div class="fmt-bar">
    <button class="fb-btn b-btn" data-i18n-title="note.bold"><b>B</b></button>
    <button class="fb-btn i-btn" data-i18n-title="note.italic"><i>I</i></button>
    <button class="fb-btn u-btn" data-i18n-title="note.underline"><u>U</u></button>
    <div class="fmt-split"></div>
    <button class="fb-btn at-btn" data-i18n-title="media.attach">${ICONS.attach}</button>
    <button class="fb-btn ss-btn" data-i18n-title="media.screenshot">${ICONS.camera}</button>
    <button class="fb-btn dr-btn" data-i18n-title="media.draw">${ICONS.pen}</button>
    <div class="fmt-sep"></div>
    <button class="fb-btn tg-btn" data-i18n-title="note.tags">${ICONS.tags}</button>
  </div>
  <div class="nb-wrap">
    <div class="nb" contenteditable="true" spellcheck="true">${Rich.sanitizeNoteHtml(note.content)}</div>
  </div>
  <div class="tags-row hidden">
    <div class="tags-chips">${chips}</div>
    <input class="tag-inp" data-i18n-placeholder="note.tagPlaceholder" type="text">
  </div>
  <div class="rz"></div>
  <div class="note-float-icon" data-title="${escapeHtml(note.title || tr('note.untitled'))}">${noteIcon(note)}</div>`;
}

// Labels the tooltips of a note whose text depends on its state (pinned, URL scope, expanded).
function updateNoteTexts(el, note) {
  const pin = el.querySelector('.p-btn');
  if (pin) pin.title = tr(note.pinned ? 'note.unpin' : 'note.pin');

  const scopeBtn = el.querySelector('.scope-btn-toggle');
  if (scopeBtn) {
    const scope = tr(note.urlScope === 'domain' ? 'note.scopeDomainShort' : (note.urlScope === 'path' ? 'note.scopePathShort' : 'note.scopeExactShort'));
    scopeBtn.title = tr('note.scopeTitle', { scope });
  }

  const expand = el.querySelector('.ex-btn');
  if (expand) expand.title = tr(note._expanded ? 'note.restoreSize' : 'note.expand');
}

function applyStyle(el, note) {
  el.className = ['webnote-sticky', `m-${note.displayMode}`, note.pinned ? 'pinned' : ''].filter(Boolean).join(' ');
  el.style.background = note.color || '';
  // Update float icon tooltip when title changes
  const floatIcon = el.querySelector('.note-float-icon');
  if (floatIcon) {
    floatIcon.setAttribute('data-title', note.title || tr('note.untitled'));
    floatIcon.innerHTML = noteIcon(note);
  }
  el.querySelectorAll('.ni').forEach(b => b.classList.toggle('active', b.dataset.icon === (note.icon || '')));
}

function positionNote(el, note) {
  if (note.pinned) {
    el.style.left = `${note.pageX - scrollX}px`;
    el.style.top = `${note.pageY - scrollY}px`;
  } else {
    el.style.left = `${note.x}px`;
    el.style.top = `${note.y}px`;
  }
  if (note.displayMode === 'full') {
    el.style.width = `${note.width}px`; el.style.height = `${note.height}px`;
  } else {
    el.style.width = ''; el.style.height = '';
  }
}

// ── Media of notes ────────────────────────────────────────────────────────────
// The files live once in storage key `media`; a note only holds a reference (see richtext.js). The file
// is written before the note that uses it, so that no other tab ever finds a reference without a file.
async function saveMedia(id, rec) {
  const next = { ...media, [id]: { ...rec, at: Date.now() } };
  try {
    await store({ media: next });
  } catch (_) {
    throw new Rich.MediaError('noSpace');
  }
  media = next;
}

function mediaErrorText(err) {
  if (err instanceof Rich.MediaError) {
    if (err.code === 'tooLarge') return tr('media.tooLarge');
    if (err.code === 'noSpace') return tr('media.noSpace');
  }
  return tr('media.unsupported');
}

// Drops the files that no note refers to any more. Files younger than a few minutes stay: another
// tab may just have added one and not yet saved the note that holds it.
const MEDIA_GRACE = 10 * 60 * 1000;
function pruneMedia() {
  const used = Rich.referencedIds([...notes.map(n => n.content), ...Comments.all().map(c => c.figures)]);
  const next = {};
  let dropped = false;
  for (const [id, rec] of Object.entries(media)) {
    if (used.has(id) || Date.now() - (rec.at || 0) < MEDIA_GRACE) next[id] = rec;
    else dropped = true;
  }
  if (!dropped) return;
  media = next;
  store({ media });
}

// ── Events ────────────────────────────────────────────────────────────────────
function bindEvents(el, note) {
  const q = s => el.querySelector(s);
  const qa = s => el.querySelectorAll(s);

  // Title
  q('.t-inp').oninput = e => {
    note.title = e.target.value;
    // Keep float icon tooltip in sync
    const fi = q('.note-float-icon');
    if (fi) fi.setAttribute('data-title', note.title || tr('note.untitled'));
    saveNotes();
  };

  // Body
  const nb = q('.nb');
  let savedRange = null;
  // The body is saved without the data of its pictures: figures only keep a reference (see richtext.js).
  const saveBody = () => { note.content = Rich.serialize(nb); saveNotes(); };
  nb.oninput = saveBody;

  // ── Track selection robustly via selectionchange ──
  // ── Track selection (three event sources for maximum reliability) ──
  const trackSel = () => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return;
    const range = sel.getRangeAt(0);
    // nb.contains() works within the same shadow tree
    const anchor = range.commonAncestorContainer;
    if (nb.contains(anchor) || nb === anchor) {
      savedRange = range.cloneRange();
    }
  };
  document.addEventListener('selectionchange', trackSel);
  nb.addEventListener('mouseup', trackSel);
  nb.addEventListener('keyup', trackSel);
  // Fallback: catch mouseup anywhere in the shadow host
  document.addEventListener('mouseup', trackSel);

  // ── Apply format via Range API ──
  // KEY: sel.addRange() with shadow DOM ranges is unreliable in Chrome.
  // Instead, use the saved range DIRECTLY for DOM manipulation.
  // A cloned Range holds valid references to shadow DOM nodes until DOM changes.
  function applyFmt(type, value) {
    if (!savedRange) return;
    if (savedRange.collapsed) { savedRange = null; return; }

    // Verify the range is still inside our note body
    const anchor = savedRange.commonAncestorContainer;
    if (!nb.contains(anchor) && nb !== anchor) { savedRange = null; return; }

    try {
      let tag = 'span';
      if (type === 'bold') tag = 'strong';
      if (type === 'italic') tag = 'em';
      if (type === 'underline') tag = 'u';
      const wrap = document.createElement(tag);
      if (type === 'color') wrap.style.color = value;
      if (type === 'highlight') wrap.style.background = value;

      try {
        savedRange.surroundContents(wrap);
      } catch (_) {
        // Cross-element selection (e.g. selection spans multiple elements)
        const frag = savedRange.extractContents();
        wrap.appendChild(frag);
        savedRange.insertNode(wrap);
      }
      saveBody();
    } catch (e) {
      console.error('[WebNote] applyFmt error:', e);
    }
    savedRange = null;
  }

  // ── B / I: mousedown+preventDefault keeps focus+selection in contenteditable ──
  q('.b-btn').onmousedown = e => { e.preventDefault(); applyFmt('bold'); };
  q('.i-btn').onmousedown = e => { e.preventDefault(); applyFmt('italic'); };
  q('.u-btn').onmousedown = e => { e.preventDefault(); applyFmt('underline'); };

  // ── Pictures, GIFs, videos and drawings in the note ──
  const mediaCtx = {
    getSrc: (id) => media[id]?.src,
    editable: true,
    onChange: saveBody,
    onEditDrawing: (fig) => openSketch(fig),
  };
  Rich.hydrate(nb, mediaCtx);

  const pageSource = () => ({ url: location.href, title: document.title });
  const noteSelection = () => shadow.getSelection ? shadow.getSelection() : window.getSelection();
  // Where the caret is in the body right now (null when it is elsewhere): new media goes there.
  const caretRange = () => {
    const sel = noteSelection();
    if (!sel || !sel.rangeCount) return null;
    const r = sel.getRangeAt(0);
    return nb.contains(r.commonAncestorContainer) ? r.cloneRange() : null;
  };

  function placeFigure(fig, range) {
    // A caret inside another figure (its source line, say) means: right after that figure.
    const inner = range && (range.commonAncestorContainer.nodeType === 1 ? range.commonAncestorContainer : range.commonAncestorContainer.parentElement)?.closest('figure.wn-media');
    if (inner) { range = document.createRange(); range.setStartAfter(inner); range.collapse(true); }
    if (range && nb.contains(range.commonAncestorContainer)) { range.collapse(false); range.insertNode(fig); }
    else nb.appendChild(fig);
    const next = fig.nextSibling;
    if (!next || (next.nodeType === 1 && next.matches('figure.wn-media'))) { // keep a line to go on typing
      const line = document.createElement('div');
      line.appendChild(document.createElement('br'));
      fig.after(line);
    }
  }

  const initialWidth = () => Math.max(120, Math.min(360, nb.clientWidth - 36));

  async function addFigure({ kind, src, source, range, width, figKind }) {
    const id = Rich.newMediaId();
    await saveMedia(id, { kind, src });
    const fig = Rich.createFigure(document, { id, kind: figKind || kind, width: width || initialWidth(), source });
    placeFigure(fig, range);
    Rich.hydrateFigure(fig, mediaCtx);
    saveBody();
    return fig;
  }

  async function attachFiles(files, range, source) {
    for (const file of files) {
      try {
        const prepared = await Rich.prepareFile(file);
        await addFigure({ kind: prepared.kind, src: prepared.src, source, range });
        range = null; // the next one follows at the end
      } catch (err) {
        showWnToast(mediaErrorText(err));
      }
    }
  }

  const mediaFiles = (list) => [...(list || [])].filter(f => /^(image|video)\//.test(f.type));

  nb.addEventListener('paste', (e) => {
    const files = mediaFiles(e.clipboardData?.files);
    if (!files.length) return; // text and formatted text paste as usual
    e.preventDefault();
    attachFiles(files, caretRange(), pageSource());
  });
  nb.addEventListener('dragover', (e) => { if (mediaFiles(e.dataTransfer?.files).length || [...(e.dataTransfer?.types || [])].includes('Files')) e.preventDefault(); });
  nb.addEventListener('drop', (e) => {
    const files = mediaFiles(e.dataTransfer?.files);
    if (!files.length) return;
    e.preventDefault();
    const fromWeb = Rich.safeHref(e.dataTransfer.getData('text/uri-list').split('\n')[0] || '');
    const source = fromWeb ? { url: fromWeb, title: '' } : pageSource();
    attachFiles(files, caretRange(), source);
  });

  q('.at-btn').onmousedown = e => e.preventDefault(); // keep the caret where it is
  q('.at-btn').onclick = () => {
    const range = caretRange();
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.accept = 'image/png,image/jpeg,image/webp,image/gif,image/avif,video/mp4,video/webm,video/ogg';
    input.onchange = () => attachFiles(mediaFiles(input.files), range, pageSource());
    input.click();
  };

  // Screenshot of the page straight into the note; its source is this page.
  q('.ss-btn').onmousedown = e => e.preventDefault();
  q('.ss-btn').onclick = () => {
    const range = caretRange();
    const source = pageSource();
    startScreenshotMode({
      hide: [el],
      onCapture: async (dataUrl) => {
        try {
          const prepared = await Rich.prepareDataUrl(dataUrl);
          await addFigure({ kind: prepared.kind, src: prepared.src, source, range });
        } catch (err) {
          showWnToast(mediaErrorText(err));
        }
      },
    });
  };

  // Drawing: a new one, or going on with the drawing of a figure.
  function openSketch(fig) {
    const range = fig ? null : caretRange();
    window.WebNoteDrawPad.open(shadow, {
      src: fig ? media[fig.dataset.wnM]?.src : null,
      onDone: async (dataUrl) => {
        try {
          if (fig) {
            const id = Rich.newMediaId();
            await saveMedia(id, { kind: 'image', src: dataUrl });
            fig.dataset.wnM = id;
            delete fig.dataset.hydrated;
            Rich.hydrateFigure(fig, mediaCtx);
            saveBody();
          } else {
            await addFigure({ kind: 'image', figKind: 'drawing', src: dataUrl, range });
          }
        } catch (err) {
          showWnToast(mediaErrorText(err));
        }
      },
    });
  }
  q('.dr-btn').onmousedown = e => e.preventDefault();
  q('.dr-btn').onclick = () => openSketch(null);

  // ── Background Color (no selection needed) ──
  q('.c-btn').onclick = e => { e.stopPropagation(); closeDropdowns(); q('.nc-dp').classList.toggle('hidden'); };
  qa('.ns').forEach(sw => sw.onclick = e => {
    e.stopPropagation();
    note.color = sw.dataset.c || null;
    applyStyle(el, note);
    q('.nc-dp').classList.add('hidden');
    saveNotes();
  });

  qa('.ni').forEach(btn => btn.onclick = e => {
    e.stopPropagation();
    note.icon = btn.dataset.icon || null;
    applyStyle(el, note);
    q('.nc-dp').classList.add('hidden');
    saveNotes();
  });

  // ── URL Scope ──
  const scopeBtn = q('.scope-btn-toggle');
  if (scopeBtn) {
    scopeBtn.onclick = e => { e.stopPropagation(); closeDropdowns(); q('.scope-dp').classList.toggle('hidden'); };
  }
  qa('.scope-opt').forEach(opt => opt.onclick = e => {
    e.stopPropagation();
    note.urlScope = opt.dataset.s;
    q('.scope-dp').classList.add('hidden');
    updateNoteTexts(el, note);
    qa('.scope-opt').forEach(o => o.classList.toggle('active', o.dataset.s === note.urlScope));
    saveNotes();
    updateBadge();
    updateSidebarList();
    renderPageNotes();
  });

  // ── Tags ──
  q('.tg-btn').onclick = e => { e.stopPropagation(); q('.tags-row').classList.toggle('hidden'); };
  const tagInp = q('.tag-inp');
  tagInp.onkeydown = e => {
    if ((e.key === 'Enter' || e.key === ',') && tagInp.value.trim()) {
      e.preventDefault();
      const t = tagInp.value.trim().replace(/^#/, '');
      if (t && !note.tags.includes(t)) {
        note.tags.push(t); saveNotes(); renderTags(el, note);
      }
      tagInp.value = '';
    }
  };
  bindTagRemove(el, note);

  // ── Duplicate ──
  q('.dup-btn').onclick = () => {
    const copy = JSON.parse(JSON.stringify(note));
    copy.id = Date.now().toString();
    copy.x += 24; copy.y += 24;
    copy.pageX += 24; copy.pageY += 24;
    notes.push(copy);
    saveNotes(); renderNote(copy); updateSidebarList(); updateBadge();
  };

  // ── Minimize to floating icon ──
  q('.cp-btn').onclick = () => {
    if (note.displayMode === 'icon') {
      note.displayMode = 'full';
    } else {
      note.displayMode = 'icon';
    }
    applyStyle(el, note); positionNote(el, note); saveNotes();
  };

  // ── Click floating icon to restore ──
  q('.note-float-icon').onclick = (e) => {
    if (note.displayMode === 'icon') {
      e.stopPropagation();
      note.displayMode = 'full';
      applyStyle(el, note); positionNote(el, note); saveNotes();
    }
  };

  // ── □ Expand / Restore toggle ──
  q('.ex-btn').onclick = () => {
    if (note._expanded) {
      note.width = note._baseW || 280; note.height = note._baseH || 220;
      note._expanded = false; note.displayMode = 'full';
    } else {
      note._baseW = note.width || 280; note._baseH = note.height || 220;
      note.width = Math.max(note._baseW, 480); note.height = Math.max(note._baseH, 380);
      note._expanded = true; note.displayMode = 'full';
    }
    updateNoteTexts(el, note);
    applyStyle(el, note); positionNote(el, note); saveNotes();
  };

  // ── Pin ──
  const pb = q('.p-btn');
  pb.onclick = () => {
    note.pinned = !note.pinned;
    if (note.pinned) {
      note.pageX = parseInt(el.style.left) + scrollX;
      note.pageY = parseInt(el.style.top) + scrollY;
      pb.innerHTML = ICONS.pinned;
      pb.classList.add('pinned');
    } else {
      note.x = parseInt(el.style.left);
      note.y = parseInt(el.style.top);
      pb.innerHTML = ICONS.pin;
      pb.classList.remove('pinned');
    }
    updateNoteTexts(el, note);
    applyStyle(el, note);
    saveNotes();
  };

  // ── Delete ──
  q('.dl-btn').onclick = () => {
    notes = notes.filter(n => n.id !== note.id);
    el.remove(); saveNotes(); updateSidebarList(); updateBadge(); pruneMedia();
  };

  // ── Hide ──
  const hb = q('.hide-btn');
  if (hb) {
    hb.onclick = () => {
      note.hidden = true;
      el.remove();
      saveNotes();
      updateSidebarList();
      updateBadge();
    };
  }

  // ── Drag (normal mode via handle) ──
  drag(el, note, q('.dh'));

  // ── Drag (icon mode: whole bubble is the handle) ──
  el.addEventListener('mousedown', (e) => {
    if (note.displayMode !== 'icon') return;
    // Don't start drag on clicks that will become a restore click
    let moved = false;
    const sX = e.clientX, sY = e.clientY;
    const oL = el.offsetLeft, oT = el.offsetTop;
    e.preventDefault();
    const mv = (me) => {
      const dx = me.clientX - sX, dy = me.clientY - sY;
      if (!moved && (Math.abs(dx) > 3 || Math.abs(dy) > 3)) moved = true;
      const nx = oL + dx, ny = oT + dy;
      el.style.left = `${nx}px`; el.style.top = `${ny}px`;
      if (note.pinned) {
        note.pageX = nx + scrollX; note.pageY = ny + scrollY;
      } else {
        note.x = nx; note.y = ny;
      }
    };
    const up = () => {
      if (moved) saveNotes();
      document.removeEventListener('mousemove', mv);
      document.removeEventListener('mouseup', up);
      // Prevent the restore click from firing if we just dragged
      if (moved) {
        el.addEventListener('click', (ce) => ce.stopPropagation(), { once: true, capture: true });
      }
    };
    document.addEventListener('mousemove', mv);
    document.addEventListener('mouseup', up);
  });

  // ── Resize ──
  resize(el, note, q('.rz'));

  // Close dropdowns on click inside
  el.addEventListener('click', () => closeDropdowns());
}

// ── Formatting ────────────────────────────────────────────────────────────────
function applyFormatRange(range, type, value) {
  try {
    let tag;
    if (type === 'bold') tag = 'strong';
    else if (type === 'italic') tag = 'em';
    else tag = 'span';

    const wrapper = document.createElement(tag);
    if (type === 'color') wrapper.style.color = value;
    if (type === 'highlight') wrapper.style.background = value;

    // surroundContents fails if selection crosses element boundaries
    try {
      range.surroundContents(wrapper);
    } catch (_) {
      const fragment = range.extractContents();
      wrapper.appendChild(fragment);
      range.insertNode(wrapper);
    }
  } catch (e) {
    console.warn('[WebNote] Format failed:', e);
  }
}

function renderTags(el, note) {
  const chips = el.querySelector('.tags-chips');
  chips.innerHTML = note.tags.map(t =>
    `<span class="tag-chip">${escapeHtml(t)}<button class="tag-rm" data-t="${escapeHtml(t)}">×</button></span>`
  ).join('');
  bindTagRemove(el, note);
}

function bindTagRemove(el, note) {
  el.querySelectorAll('.tag-rm').forEach(btn => {
    btn.onclick = () => {
      note.tags = note.tags.filter(t => t !== btn.dataset.t);
      saveNotes(); renderTags(el, note);
    };
  });
}

function closeDropdowns() {
  if (!shadow) return;
  shadow.querySelectorAll('.dp:not(.hidden)').forEach(d => d.classList.add('hidden'));
}

// ── Drag ──────────────────────────────────────────────────────────────────────
function drag(el, note, handle) {
  let sX, sY, oL, oT;
  handle.onmousedown = e => {
    e.preventDefault();
    sX = e.clientX; sY = e.clientY; oL = el.offsetLeft; oT = el.offsetTop;
    const mv = me => {
      const nx = oL + (me.clientX - sX), ny = oT + (me.clientY - sY);
      el.style.left = `${nx}px`; el.style.top = `${ny}px`;
      if (note.pinned) {
        note.pageX = nx + scrollX; note.pageY = ny + scrollY;
      } else {
        note.x = nx; note.y = ny;
      }
    };
    const up = () => { saveNotes(); document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); };
    document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
  };
}

// ── Resize ────────────────────────────────────────────────────────────────────
function resize(el, note, rz) {
  if (!rz) return;
  rz.onmousedown = e => {
    e.preventDefault();
    el.classList.add('resizing');
    const sW = el.offsetWidth, sH = el.offsetHeight, sX = e.clientX, sY = e.clientY;
    const mv = me => {
      note.width = Math.max(200, sW + (me.clientX - sX));
      note.height = Math.max(120, sH + (me.clientY - sY));
      el.style.width = `${note.width}px`; el.style.height = `${note.height}px`;
    };
    const up = () => {
      el.classList.remove('resizing');
      saveNotes();
      document.removeEventListener('mousemove', mv);
      document.removeEventListener('mouseup', up);
    };
    document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
  };
}

// ── Website Text Highlighting ─────────────────────────────────────────────────
// Save the selection range on right-click (before context menu clears it)
let lastTarget = null;
let lastPageRange = null;

document.addEventListener('contextmenu', e => {
  lastTarget = e.target;
  const sel = window.getSelection();
  if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
    lastPageRange = sel.getRangeAt(0).cloneRange();
  } else {
    lastPageRange = null;
  }
}, true);

function addHighlight(text) {
  if (!text) return;
  const id = Date.now().toString();
  // Use toolbar color, add opacity (e.g. 50% = 80 in hex) so text is readable
  let color = activeColor;
  if (color.length === 7) color += '80';

  const hl = { id, url: location.href, text, color };
  highlights.push(hl);
  saveHighlights();

  if (lastPageRange) {
    applyHighlightRange(lastPageRange, hl);
  } else {
    // Fallback: text search
    paintHighlight(hl);
  }
}

function applyHighlightRange(range, hl) {
  const nodes = [];
  if (range.commonAncestorContainer.nodeType === Node.TEXT_NODE) {
    nodes.push(range.commonAncestorContainer);
  } else {
    const walker = document.createTreeWalker(
      range.commonAncestorContainer,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode: n => {
          if (!range.intersectsNode(n)) return NodeFilter.FILTER_REJECT;
          const p = n.parentElement;
          if (p && (['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(p.tagName) || p.closest('#webnote-shadow-host'))) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );
    while (walker.nextNode()) nodes.push(walker.currentNode);
  }

  nodes.forEach(node => {
    const r = document.createRange();
    const start = (node === range.startContainer) ? range.startOffset : 0;
    const end = (node === range.endContainer) ? range.endOffset : node.textContent.length;
    if (start >= end) return;
    r.setStart(node, start);
    r.setEnd(node, end);
    const mark = makeHighlightEl(hl);
    try {
      r.surroundContents(mark);
    } catch (e) { }
  });
}

function paintHighlight(hl) {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: n => {
      const p = n.parentElement;
      if (!p) return NodeFilter.FILTER_REJECT;
      if (['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(p.tagName)) return NodeFilter.FILTER_REJECT;
      if (p.closest && p.closest('#webnote-shadow-host')) return NodeFilter.FILTER_REJECT;
      if (p.dataset && p.dataset.wn) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });

  const nodes = [];
  let fullText = '';
  let node;
  while ((node = walker.nextNode())) {
    nodes.push({ node, start: fullText.length, end: fullText.length + node.textContent.length });
    fullText += node.textContent;
  }

  // We only highlight the first match in this simple implementation
  const matchIdx = fullText.indexOf(hl.text);
  if (matchIdx === -1) return;
  const matchEnd = matchIdx + hl.text.length;

  const matchNodes = nodes.filter(n => n.end > matchIdx && n.start < matchEnd);

  // Process backwards to preserve text offsets
  for (let i = matchNodes.length - 1; i >= 0; i--) {
    const nInfo = matchNodes[i];
    const nodeStart = Math.max(0, matchIdx - nInfo.start);
    const nodeEnd = Math.min(nInfo.node.textContent.length, matchEnd - nInfo.start);
    if (nodeStart >= nodeEnd) continue;

    try {
      const range = document.createRange();
      range.setStart(nInfo.node, nodeStart);
      range.setEnd(nInfo.node, nodeEnd);
      const mark = makeHighlightEl(hl);
      range.surroundContents(mark);
    } catch (_) { }
  }
}

function makeHighlightEl(hl) {
  const span = document.createElement('span');
  span.className = 'webnote-hl';
  span.style.backgroundColor = hl.color;
  span.dataset.wn = hl.id;
  span.title = tr('highlight.tooltip');
  return span;
}

function removeHighlight(id) {
  highlights = highlights.filter(h => h.id !== id);
  saveHighlights();
  document.querySelectorAll(`[data-wn="${id}"]`).forEach(s => s.replaceWith(...s.childNodes));
}

function restoreHighlights() {
  setTimeout(() => {
    if (pageActive) paintPageHighlights();
  }, 700);
}

// Paints the highlights of this page that are not on screen yet. An #anchor in the address does not matter.
function paintPageHighlights() {
  const here = normUrl(location.href);
  highlights
    .filter(h => normUrl(h.url) === here && !document.querySelector(`[data-wn="${CSS.escape(String(h.id))}"]`))
    .forEach(paintHighlight);
}

function saveHighlights() { store({ highlights }); }

// ── Sidebar ───────────────────────────────────────────────────────────────────
function toggleSidebar() {
  const sb = shadow.querySelector('#webnote-sidebar');
  if (!sb.classList.contains('animated')) {
    void sb.offsetWidth; // force reflow
    sb.classList.add('animated');
  }
  const h = sb.classList.toggle('hidden');
  if (!h) updateSidebarList();
}

function updateSidebarList(query = '') {
  if (!shadow) return;
  const list = shadow.querySelector('.sb-notes');
  if (!list) return;
  const q = query.toLowerCase();
  const cur = location.href;
  let visible = notes.filter(n => isUrlMatch(n, cur) && (
    !q ||
    n.title.toLowerCase().includes(q) ||
    n.content.replace(/<[^>]+>/g, '').toLowerCase().includes(q) ||
    n.tags.some(t => t.toLowerCase().includes(q))
  ));

  if (!visible.length) {
    list.innerHTML = `<div class="empty-hint">${trh(q ? 'sidebar.noResults' : 'sidebar.noNotes')}</div>`;
    return;
  }

  // 1. Sort
  if (sidebarSort === 'date-desc') {
    visible.sort((a, b) => parseInt(b.id) - parseInt(a.id));
  } else if (sidebarSort === 'date-asc') {
    visible.sort((a, b) => parseInt(a.id) - parseInt(b.id));
  } else if (sidebarSort === 'alpha') {
    visible.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
  } else if (sidebarSort === 'manual') {
    visible.sort((a, b) => (a.orderIndex || 0) - (b.orderIndex || 0));
  }

  // 2. Group
  let groups = {};
  if (sidebarGroup === 'none') {
    groups[tr('sidebar.groupAll')] = visible;
  } else if (sidebarGroup === 'tags') {
    const noTagsKey = tr('sidebar.groupNoTags');
    visible.forEach(n => {
      if (!n.tags || n.tags.length === 0) {
        if (!groups[noTagsKey]) groups[noTagsKey] = [];
        groups[noTagsKey].push(n);
      } else {
        n.tags.forEach(t => {
          const key = `#${t}`;
          if (!groups[key]) groups[key] = [];
          groups[key].push(n);
        });
      }
    });
  } else if (sidebarGroup === 'month') {
    const formatter = new Intl.DateTimeFormat(I18n.locale, { month: 'long', year: 'numeric' });
    visible.forEach(n => {
      const d = new Date(parseInt(n.id));
      const key = formatter.format(d);
      if (!groups[key]) groups[key] = [];
      groups[key].push(n);
    });
  }

  list.innerHTML = '';
  // Only allow Drag & Drop if sorted manually, no groups, and no search query
  const dndEnabled = (sidebarSort === 'manual' && sidebarGroup === 'none' && !q);

  Object.keys(groups).forEach(gKey => {
    if (sidebarGroup !== 'none') {
      const h = document.createElement('div');
      h.className = 'sb-group-header';
      h.textContent = gKey;
      list.appendChild(h);
    }

    groups[gKey].forEach(note => {
      const item = document.createElement('div');
      item.className = 'sb-item';

      if (dndEnabled) {
        item.draggable = true;
        item.dataset.nid = note.id;
        item.ondragstart = (e) => { e.dataTransfer.setData('text/plain', note.id); item.classList.add('dragging'); };
        item.ondragend = () => item.classList.remove('dragging');
        item.ondragover = (e) => { e.preventDefault(); item.style.borderTop = '2px solid #6366f1'; };
        item.ondragleave = () => item.style.borderTop = '';
        item.ondrop = (e) => {
          e.preventDefault();
          item.style.borderTop = '';
          const dragId = e.dataTransfer.getData('text/plain');
          if (dragId === note.id) return;
          // Reorder visible notes
          const dragIdx = visible.findIndex(n => n.id === dragId);
          const dropIdx = visible.findIndex(n => n.id === note.id);
          const [dragNote] = visible.splice(dragIdx, 1);
          visible.splice(dropIdx, 0, dragNote);
          // Save order indices
          visible.forEach((n, i) => n.orderIndex = i);
          saveNotes();
          updateSidebarList(query);
        };
      }

      const tags = note.tags.map(t => `<span class="sb-tag">#${escapeHtml(t)}</span>`).join(' ');
      const plain = new DOMParser().parseFromString(String(note.content || ''), 'text/html').body.textContent;
      const preview = escapeHtml(plain.substring(0, 50) || tr('sidebar.empty'));
      const cbg = note.color ? `background:${note.color}33;border-left:3px solid ${note.color};` : '';
      
      const actionHtml = note.hidden
        ? `<div class="sb-item-action unhide" title="${trh('sidebar.unhide')}">${ICONS.eye}</div>`
        : `<div class="sb-item-action edit" title="${trh('sidebar.edit')}">${ICONS.pen}</div>`;
      
      const title = escapeHtml(note.title || tr('note.untitled'));
      const titleLabel = note.hidden ? `${title} <span class="hidden-badge">${trh('sidebar.hiddenBadge')}</span>` : title;

      item.className = 'sb-item' + (note.hidden ? ' hidden-note' : '');
      item.innerHTML = `
        <div class="sb-item-actions">
          <div class="sb-item-action jump" title="${trh('sidebar.jump')}">${ICONS.target}</div>
          ${actionHtml}
          <div class="sb-item-action del" title="${trh('common.delete')}">${ICONS.trash}</div>
        </div>
        <div class="sb-item-title" style="${cbg}">${note.pinned ? ICONS.pinned : ICONS.pin} ${titleLabel}</div>
        ${tags ? `<div class="sb-item-tags">${tags}</div>` : ''}
        <div class="sb-item-preview">${preview}…</div>`;

      item.onclick = (e) => {
        if (e.target.closest('.sb-item-action')) return;
        jumpToNote(note.id);
      };

      const jumpBtn = item.querySelector('.jump');
      if (jumpBtn) {
        jumpBtn.onclick = (e) => {
          e.stopPropagation();
          jumpToNote(note.id);
        };
      }

      if (note.hidden) {
        const unhideBtn = item.querySelector('.unhide');
        if (unhideBtn) {
          unhideBtn.onclick = (e) => {
            e.stopPropagation();
            note.hidden = false;
            saveNotes();
            renderNote(note);
            updateSidebarList(query);
            updateBadge();
            jumpToNote(note.id);
          };
        }
      } else {
        const editBtn = item.querySelector('.edit');
        if (editBtn) {
          editBtn.onclick = (e) => {
            e.stopPropagation();
            jumpToNote(note.id);
          };
        }
      }

      item.querySelector('.del').onclick = (e) => {
        e.stopPropagation();
        notes = notes.filter(n => n.id !== note.id);
        const el = shadow.querySelector(`#note-${note.id}`);
        if (el) el.remove();
        saveNotes();
        updateSidebarList(query);
        updateBadge();
      };

      list.appendChild(item);
    });
  });
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function renderPageNotes() {
  const cur = location.href;
  notes.filter(n => isUrlMatch(n, cur) && !n.hidden).forEach(renderNote);
}

// Every write of page data carries a stamp, so this tab can tell its own writes from those of others.
const WRITER = Math.random().toString(36).slice(2);
let writes = 0;
function store(items) { return persist({ ...items, lastWrite: { by: WRITER, n: ++writes } }); }

// URL rules are only written by the dashboard.
function saveNotes() { store({ notes, sidebarSort, sidebarGroup }); }

const pageNoteCount = () => notes.filter(n => isUrlMatch(n, location.href) && !n.hidden).length;

function updateBadge() {
  if (!pageActive) return;
  const count = pageNoteCount();
  try {
    chrome.runtime.sendMessage({ action: 'UPDATE_BADGE', count }).catch(() => { });
  } catch (e) {
    console.info('[WebNote] The extension was reloaded; reload this tab to use it again.');
  }
}

function selector(el) {
  if (!el || el === document.body) return 'body';
  if (el.id) return `#${el.id}`;
  const path = [];
  while (el && el.parentElement && el.tagName !== 'BODY') {
    const i = Array.from(el.parentElement.children).indexOf(el) + 1;
    path.unshift(`${el.tagName.toLowerCase()}:nth-child(${i})`);
    el = el.parentElement;
  }
  return path.join(' > ');
}

// ── Drawing Board ─────────────────────────────────────────────────────────────
function saveDrawings() { store({ drawings }); }

// A placed sticker or GIF is a nested <svg> centred on its position. The size of a fixed sticker is
// saved as the font size of its character; the artwork has a margin, so its box is a bit larger.
function placeMedia(el, d) {
  const size = d.type === 'sticker' ? parseFloat(d.size || 36) * 1.25 : parseFloat(d.size || 80);
  el.setAttribute('x', parseFloat(d.x) - size / 2);
  el.setAttribute('y', parseFloat(d.y) - size / 2);
  el.setAttribute('width', size);
  el.setAttribute('height', size);
}

// The user's own GIF or picture for the sticker tool. Placed stickers refer to it by id, so each
// file is stored only once.
const GIF_LIMIT = 2 * 1024 * 1024;
function chooseGif() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/gif,image/webp,image/png,image/apng,image/jpeg';
  input.onchange = () => {
    const file = input.files[0];
    if (!file) return;
    if (!/^image\/(gif|webp|png|apng|jpeg)$/.test(file.type) || file.size > GIF_LIMIT) return alert(tr('confirm.gifTooLarge'));
    const reader = new FileReader();
    reader.onload = async () => {
      const gif = { id: `${Date.now().toString(36)}`, src: reader.result };
      const used = new Set(drawings.map(d => d.asset));
      const next = gifs.filter(g => used.has(g.id)).concat(gif);
      try {
        await persist({ gifs: next, gifPick: gif.id });
      } catch (_) {
        return alert(tr('confirm.gifNoSpace'));
      }
      gifs = next;
      gifPick = gif.id;
    };
    reader.readAsDataURL(file);
  };
  input.click();
}

function renderDrawings() {
  const svg = shadow.querySelector('#webnote-drawing-board');
  if (!svg) return;
  svg.innerHTML = '';
  const cur = normUrl(location.href);
  drawings.filter(d => normUrl(d.url) === cur).forEach(d => {
    const stickerArt = d.type === 'sticker' ? WNEffects.sticker(d.text) : '';
    const tag = d.type === 'media' || stickerArt ? 'svg' : d.type === 'arrow' ? 'g' : (d.type === 'sticker' ? 'text' : (d.type === 'blur' || d.type.startsWith('censor-') ? 'foreignObject' : d.type));
    let el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    
    if (d.type !== 'sticker' && d.type !== 'media' && d.type !== 'blur' && !d.type.startsWith('censor-')) {
      el.setAttribute('stroke', d.color);
      el.setAttribute('stroke-width', '4');
      el.setAttribute('fill', d.type === 'path' ? 'none' : 'transparent');
    }
    el.style.pointerEvents = 'all';
    el.dataset.id = d.id;

    if (d.type === 'path') {
      el.setAttribute('stroke-linecap', 'round');
      el.setAttribute('stroke-linejoin', 'round');
      el.setAttribute('d', d.data);
    } else if (d.type === 'rect') {
      el.setAttribute('x', d.x); el.setAttribute('y', d.y);
      el.setAttribute('width', d.w); el.setAttribute('height', d.h);
    } else if (d.type === 'blur' || d.type.startsWith('censor-')) {
      el.setAttribute('x', d.x); el.setAttribute('y', d.y);
      el.setAttribute('width', d.w); el.setAttribute('height', d.h);
      
      let html = '';
      if (d.type === 'censor-glass' || d.type === 'blur') {
        html = `<div style="width:100%; height:100%; backdrop-filter: blur(20px) saturate(160%); -webkit-backdrop-filter: blur(20px) saturate(160%); background-color: rgba(255, 255, 255, 0.15); border: 1.5px dashed rgba(99, 102, 241, 0.45); border-radius: 4px; pointer-events: none; box-shadow: 0 4px 30px rgba(0, 0, 0, 0.03);"></div>`;
      } else if (d.type === 'censor-solid') {
        html = `<div style="width:100%; height:100%; background: #0f172a; border: 1.5px dashed rgba(255, 255, 255, 0.3); border-radius: 4px; pointer-events: none;"></div>`;
      }
      el.innerHTML = html;
    } else if (d.type === 'ellipse') {
      el.setAttribute('cx', d.cx); el.setAttribute('cy', d.cy);
      el.setAttribute('rx', d.rx); el.setAttribute('ry', d.ry);
    } else if (d.type === 'line') {
      el.setAttribute('stroke-linecap', 'round');
      el.setAttribute('x1', d.x1); el.setAttribute('y1', d.y1);
      el.setAttribute('x2', d.x2); el.setAttribute('y2', d.y2);
    } else if (tag === 'svg') {
      el.classList.add('wn-art');
      el.setAttribute('viewBox', '-50 -50 100 100');
      el.setAttribute('overflow', 'visible');
      // The invisible square makes the whole area draggable, not only the painted parts.
      el.innerHTML = '<rect x="-50" y="-50" width="100" height="100" fill="transparent"/>' + (stickerArt || (d.name ? WNEffects.art(d.name) : ''));
      const gif = d.asset && gifs.find(g => g.id === d.asset);
      if (gif) {
        const img = document.createElementNS("http://www.w3.org/2000/svg", 'image');
        Object.entries({ x: -50, y: -50, width: 100, height: 100, href: gif.src }).forEach(([k, v]) => img.setAttribute(k, v));
        el.appendChild(img);
      }
      placeMedia(el, d);
    } else if (d.type === 'sticker') {
      el.textContent = d.text;
      el.setAttribute('x', d.x); el.setAttribute('y', d.y);
      el.setAttribute('font-size', d.size || '36');
      el.setAttribute('text-anchor', 'middle');
      el.setAttribute('dominant-baseline', 'middle');
      el.style.userSelect = 'none';
    } else if (d.type === 'arrow') {
      const line = document.createElementNS("http://www.w3.org/2000/svg", 'line');
      line.setAttribute('x1', d.x1); line.setAttribute('y1', d.y1);
      line.setAttribute('x2', d.x2); line.setAttribute('y2', d.y2);
      line.setAttribute('stroke-linecap', 'round');
      
      const head = document.createElementNS("http://www.w3.org/2000/svg", 'path');
      head.setAttribute('stroke-linecap', 'round');
      head.setAttribute('stroke-linejoin', 'round');
      head.setAttribute('fill', 'none');
      
      const updateArrowPath = () => {
        const x1 = parseFloat(d.x1), y1 = parseFloat(d.y1);
        const x2 = parseFloat(d.x2), y2 = parseFloat(d.y2);
        const angle = Math.atan2(y2 - y1, x2 - x1);
        const L = 15;
        const alpha = 0.5;
        const h1x = x2 + L * Math.cos(angle + Math.PI - alpha);
        const h1y = y2 + L * Math.sin(angle + Math.PI - alpha);
        const h2x = x2 + L * Math.cos(angle + Math.PI + alpha);
        const h2y = y2 + L * Math.sin(angle + Math.PI + alpha);
        head.setAttribute('d', `M ${h1x} ${h1y} L ${x2} ${y2} L ${h2x} ${h2y}`);
      };
      updateArrowPath();
      el.appendChild(line);
      el.appendChild(head);
    }

    const eraseSelf = () => {
      saveDrawingSnapshot();
      drawings = drawings.filter(x => x.id !== d.id);
      saveDrawings();
      el.remove();
    };

    el.addEventListener('mouseenter', () => {
      if (activeTool === 'eraser' && isEraserDragging) {
        eraseSelf();
      }
    });

    // Eraser interaction
    el.addEventListener('mousedown', (e) => {
      if (activeTool === 'eraser') {
        e.stopPropagation();
        eraseSelf();
      } else if (activeTool === 'cursor') {
        // Drag logic
        e.stopPropagation();
        let sX = e.pageX, sY = e.pageY;
        const initialD = JSON.parse(JSON.stringify(d)); // Deep copy

        const mv = (me) => {
          const dx = me.pageX - sX, dy = me.pageY - sY;
          if (d.type === 'path') {
            const parts = initialD.data.split(' ');
            for (let i = 1; i < parts.length; i += 3) {
              if (!isNaN(parts[i])) parts[i] = (parseFloat(initialD.data.split(' ')[i]) + dx).toFixed(1);
              if (!isNaN(parts[i + 1])) parts[i + 1] = (parseFloat(initialD.data.split(' ')[i + 1]) + dy).toFixed(1);
            }
            d.data = parts.join(' ');
            el.setAttribute('d', d.data);
          } else if (d.type === 'rect' || d.type === 'blur' || d.type.startsWith('censor-')) {
            d.x = (parseFloat(initialD.x) + dx).toFixed(1);
            d.y = (parseFloat(initialD.y) + dy).toFixed(1);
            el.setAttribute('x', d.x); el.setAttribute('y', d.y);
          } else if (d.type === 'ellipse') {
            d.cx = (parseFloat(initialD.cx) + dx).toFixed(1);
            d.cy = (parseFloat(initialD.cy) + dy).toFixed(1);
            el.setAttribute('cx', d.cx); el.setAttribute('cy', d.cy);
          } else if (el.tagName === 'svg') {
            d.x = (parseFloat(initialD.x) + dx).toFixed(1);
            d.y = (parseFloat(initialD.y) + dy).toFixed(1);
            placeMedia(el, d);
          } else if (d.type === 'sticker') {
            d.x = (parseFloat(initialD.x) + dx).toFixed(1);
            d.y = (parseFloat(initialD.y) + dy).toFixed(1);
            el.setAttribute('x', d.x); el.setAttribute('y', d.y);
          } else if (d.type === 'line' || d.type === 'arrow') {
            d.x1 = (parseFloat(initialD.x1) + dx).toFixed(1);
            d.y1 = (parseFloat(initialD.y1) + dy).toFixed(1);
            d.x2 = (parseFloat(initialD.x2) + dx).toFixed(1);
            d.y2 = (parseFloat(initialD.y2) + dy).toFixed(1);
            if (d.type === 'line') {
              el.setAttribute('x1', d.x1); el.setAttribute('y1', d.y1);
              el.setAttribute('x2', d.x2); el.setAttribute('y2', d.y2);
            } else {
              el.childNodes[0].setAttribute('x1', d.x1);
              el.childNodes[0].setAttribute('y1', d.y1);
              el.childNodes[0].setAttribute('x2', d.x2);
              el.childNodes[0].setAttribute('y2', d.y2);
              
              // Recalculate arrowhead path
              const x1 = parseFloat(d.x1), y1 = parseFloat(d.y1);
              const x2 = parseFloat(d.x2), y2 = parseFloat(d.y2);
              const angle = Math.atan2(y2 - y1, x2 - x1);
              const L = 15;
              const alpha = 0.5;
              const h1x = x2 + L * Math.cos(angle + Math.PI - alpha);
              const h1y = y2 + L * Math.sin(angle + Math.PI - alpha);
              const h2x = x2 + L * Math.cos(angle + Math.PI + alpha);
              const h2y = y2 + L * Math.sin(angle + Math.PI + alpha);
              el.childNodes[1].setAttribute('d', `M ${h1x} ${h1y} L ${x2} ${y2} L ${h2x} ${h2y}`);
            }
          }
        };

        const up = () => {
          saveDrawings();
          window.removeEventListener('mousemove', mv);
          window.removeEventListener('mouseup', up);
          renderDrawings(); // moves the resize and end point handles along
        };

        if (selectedDrawingId !== d.id) {
          selectedDrawingId = d.id;
          renderDrawings();
          el = svg.querySelector(`[data-id="${d.id}"]`); // keep dragging the element just drawn
        }

        window.addEventListener('mousemove', mv);
        window.addEventListener('mouseup', up);
      }
    });

    svg.appendChild(el);

    // Render Selection & Resize Handles
    if (activeTool === 'cursor' && d.id === selectedDrawingId && (d.type === 'rect' || d.type === 'ellipse' || d.type === 'blur' || d.type.startsWith('censor-'))) {
      const handle = document.createElementNS("http://www.w3.org/2000/svg", 'circle');
      handle.setAttribute('fill', '#fff');
      handle.setAttribute('stroke', '#6366f1');
      handle.setAttribute('stroke-width', '2');
      handle.setAttribute('r', '6');
      handle.style.cursor = 'nwse-resize';
      handle.style.pointerEvents = 'all';

      const updateHandlePos = () => {
        if (d.type === 'rect' || d.type === 'blur' || d.type.startsWith('censor-')) {
          handle.setAttribute('cx', parseFloat(d.x) + parseFloat(d.w));
          handle.setAttribute('cy', parseFloat(d.y) + parseFloat(d.h));
        } else if (d.type === 'ellipse') {
          handle.setAttribute('cx', parseFloat(d.cx) + parseFloat(d.rx));
          handle.setAttribute('cy', parseFloat(d.cy) + parseFloat(d.ry));
        }
      };
      updateHandlePos();

      handle.addEventListener('mousedown', (e) => {
        e.stopPropagation();
        let sX = e.pageX, sY = e.pageY;
        const initialD = JSON.parse(JSON.stringify(d));

        const mv = (me) => {
          const dx = me.pageX - sX, dy = me.pageY - sY;
          if (d.type === 'rect' || d.type === 'blur' || d.type.startsWith('censor-')) {
            d.w = Math.max(10, parseFloat(initialD.w) + dx).toFixed(1);
            d.h = Math.max(10, parseFloat(initialD.h) + dy).toFixed(1);
            el.setAttribute('width', d.w); el.setAttribute('height', d.h);
          } else {
            d.rx = Math.max(5, parseFloat(initialD.rx) + dx).toFixed(1);
            d.ry = Math.max(5, parseFloat(initialD.ry) + dy).toFixed(1);
            el.setAttribute('rx', d.rx); el.setAttribute('ry', d.ry);
          }
          updateHandlePos();
        };

        const up = () => {
          saveDrawings();
          window.removeEventListener('mousemove', mv);
          window.removeEventListener('mouseup', up);
        };
        window.addEventListener('mousemove', mv);
        window.addEventListener('mouseup', up);
      });
      svg.appendChild(handle);
    }

    // Sticker Font-Size Resize Handle
    if (activeTool === 'cursor' && d.id === selectedDrawingId && (d.type === 'sticker' || d.type === 'media')) {
      const handle = document.createElementNS("http://www.w3.org/2000/svg", 'circle');
      handle.setAttribute('fill', '#fff');
      handle.setAttribute('stroke', '#6366f1');
      handle.setAttribute('stroke-width', '2');
      handle.setAttribute('r', '6');
      handle.style.cursor = 'nwse-resize';
      handle.style.pointerEvents = 'all';

      const updateHandlePos = () => {
        const half = parseFloat(el.getAttribute('width') || d.size || 36) / 2;
        handle.setAttribute('cx', parseFloat(d.x) + half);
        handle.setAttribute('cy', parseFloat(d.y) + half);
      };
      updateHandlePos();

      handle.addEventListener('mousedown', (e) => {
        e.stopPropagation();
        let sX = e.pageX, sY = e.pageY;
        const initialSize = parseFloat(d.size || 36);

        const mv = (me) => {
          const dx = me.pageX - sX;
          d.size = Math.max(16, Math.min(d.type === 'media' ? 600 : 120, initialSize + dx * 2)).toFixed(1);
          if (el.tagName === 'svg') placeMedia(el, d);
          else el.setAttribute('font-size', d.size);
          updateHandlePos();
        };

        const up = () => {
          saveDrawings();
          window.removeEventListener('mousemove', mv);
          window.removeEventListener('mouseup', up);
        };
        window.addEventListener('mousemove', mv);
        window.addEventListener('mouseup', up);
      });
      svg.appendChild(handle);
    }

    // Line & Arrow Endpoint Handles
    if (activeTool === 'cursor' && d.id === selectedDrawingId && (d.type === 'line' || d.type === 'arrow')) {
      [1, 2].forEach(i => {
        const h = document.createElementNS("http://www.w3.org/2000/svg", 'circle');
        h.setAttribute('fill', '#fff'); h.setAttribute('stroke', '#6366f1'); h.setAttribute('stroke-width', '2'); h.setAttribute('r', '6');
        h.style.cursor = 'move'; h.style.pointerEvents = 'all';
        h.setAttribute('cx', d[`x${i}`]); h.setAttribute('cy', d[`y${i}`]);

        h.addEventListener('mousedown', (e) => {
          e.stopPropagation();
          let sX = e.pageX, sY = e.pageY;
          const initValX = parseFloat(d[`x${i}`]), initValY = parseFloat(d[`y${i}`]);
          const mv = (me) => {
            d[`x${i}`] = (initValX + (me.pageX - sX)).toFixed(1);
            d[`y${i}`] = (initValY + (me.pageY - sY)).toFixed(1);
            h.setAttribute('cx', d[`x${i}`]); h.setAttribute('cy', d[`y${i}`]);
            if (d.type === 'line') {
              el.setAttribute(`x${i}`, d[`x${i}`]); el.setAttribute(`y${i}`, d[`y${i}`]);
            } else {
              el.childNodes[0].setAttribute(`x${i}`, d[`x${i}`]); el.childNodes[0].setAttribute(`y${i}`, d[`y${i}`]);
              
              // Recalculate arrowhead path
              const x1 = parseFloat(d.x1), y1 = parseFloat(d.y1);
              const x2 = parseFloat(d.x2), y2 = parseFloat(d.y2);
              const angle = Math.atan2(y2 - y1, x2 - x1);
              const L = 15;
              const alpha = 0.5;
              const h1x = x2 + L * Math.cos(angle + Math.PI - alpha);
              const h1y = y2 + L * Math.sin(angle + Math.PI - alpha);
              const h2x = x2 + L * Math.cos(angle + Math.PI + alpha);
              const h2y = y2 + L * Math.sin(angle + Math.PI + alpha);
              el.childNodes[1].setAttribute('d', `M ${h1x} ${h1y} L ${x2} ${y2} L ${h2x} ${h2y}`);
            }
          };
          const up = () => { saveDrawings(); window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up); };
          window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up);
        });
        svg.appendChild(h);
      });
    }
  });
  // The board is rebuilt on every change, which would start every animation over. Tying them to the
  // page's clock instead of to the moment their element was built lets them run on without a jump.
  svg.getAnimations({ subtree: true }).forEach(a => { a.startTime = 0; });
}

function setupDrawingBoard(svg, bar) {
  const updateSvgSize = () => {
    const w = Math.max(document.body.scrollWidth, document.documentElement.scrollWidth, window.innerWidth) + 'px';
    const h = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight, window.innerHeight) + 'px';
    svg.style.width = w;
    svg.style.height = h;
  };
  window.addEventListener('resize', updateSvgSize);
  new MutationObserver(updateSvgSize).observe(document.body, { childList: true, subtree: true });
  updateSvgSize();
  svg.style.pointerEvents = 'none';

  // Toolbar events
  const setTool = (toolName) => {
    activeTool = toolName;
    bar.querySelectorAll('.db-tool').forEach(b => b.classList.toggle('active', b.dataset.tool === toolName));
    const needsSurface = ['draw', 'rect', 'ellipse', 'line', 'eraser', 'arrow', 'blur'].includes(activeTool) || activeTool.startsWith('sticker-') || activeTool.startsWith('censor-');
    svg.style.pointerEvents = needsSurface ? 'all' : 'none';
    svg.style.userSelect = needsSurface ? 'none' : 'auto';
    svg.style.cursor = (activeTool === 'cursor') ? 'default' : (activeTool === 'highlight' || activeTool === 'comment' ? 'text' : 'crosshair');
  };

  bar.querySelectorAll('.db-tool[data-tool]:not(.db-main):not(.db-item)').forEach(btn => {
    btn.onclick = () => setTool(btn.dataset.tool);
  });

  // ESC to reset to cursor & Delete to remove selected
  document.addEventListener('keydown', (e) => {
    if (!pageActive) return;
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) return;

    if (e.key === 'Escape' && activeTool !== 'cursor') {
      setTool('cursor');
    }
    if (e.key === 'Delete' && selectedDrawingId) {
      saveDrawingSnapshot();
      drawings = drawings.filter(d => d.id !== selectedDrawingId);
      selectedDrawingId = null;
      saveDrawings();
      renderDrawings();
    }
    if (e.ctrlKey && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      performUndo();
    }
    if (e.ctrlKey && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      performRedo();
    }
  });

  // Action Buttons
  bar.querySelector('.db-min-icon').onclick = (e) => {
    if (minIcon.dataset.dragged === 'true') {
      minIcon.dataset.dragged = 'false';
      return;
    }
    // 1. Ghost measurement to avoid flicker
    const ghost = bar.cloneNode(true);
    ghost.style.visibility = 'hidden';
    ghost.style.position = 'absolute';
    ghost.style.pointerEvents = 'none';
    ghost.style.width = 'max-content';
    ghost.style.height = 'auto';
    ghost.classList.remove('minimized');

    bar.parentNode.appendChild(ghost);

    window.getComputedStyle(ghost).width;


    const w = toolbarState.vert ? Math.max(ghost.offsetWidth, 42) : Math.max(ghost.offsetWidth, 300);
    const h = toolbarState.vert ? Math.max(ghost.offsetHeight, 300) : Math.max(ghost.offsetHeight, 42);
    ghost.remove();

    //const w = ghost.offsetWidth;
    //const h = ghost.offsetHeight;
    //shadow.removeChild(ghost);

    // 2. Prepare for expansion: hold the bubble size, then remove the class
    bar.style.width = `${BUBBLE}px`;
    bar.style.height = `${BUBBLE}px`;
    bar.classList.remove('minimized');

    void bar.offsetWidth;

    // Check bounds and choose expansion direction (left if horizontal and no space right, up if vertical and no space bottom)
    if (toolbarState.x !== null && toolbarState.y !== null) {
      if (!toolbarState.vert) {
        if (toolbarState.x + w > viewW()) {
          const diff = w - BUBBLE;
          toolbarState.x = Math.max(0, toolbarState.x - diff);
          bar.style.left = `${toolbarState.x}px`;
        }
      } else {
        if (toolbarState.y + h > viewH()) {
          const diff = h - BUBBLE;
          toolbarState.y = Math.max(0, toolbarState.y - diff);
          bar.style.top = `${toolbarState.y}px`;
        }
      }
    }

    // Trigger CSS transition to target size
    bar.style.width = `${w}px`;
    bar.style.height = `${h}px`;

    // 4. Clean up after animation
    setTimeout(() => {
      if (!bar.classList.contains('minimized')) {
        bar.style.width = ''; bar.style.height = '';
      }
    }, 600);

    toolbarState.min = false;
    reanchorBar();
    persistBar();
    keepBarOnScreen();
  };

  const clearPage = () => {
    if (confirm(tr('confirm.clearPage'))) {
      saveDrawingSnapshot();
      drawings = drawings.filter(d => normUrl(d.url) !== normUrl(location.href));
      const highlights = document.querySelectorAll('.webnote-hl');
      highlights.forEach(h => removeHighlight(h.dataset.wn));
      saveDrawings();
      renderDrawings();
    }
  };
  const minimize = () => {
    // 1. Fix current size before minimizing
    bar.style.width = bar.offsetWidth + 'px';
    bar.style.height = bar.offsetHeight + 'px';
    void bar.offsetWidth;

    // 2. Animate to circle
    toolbarState.min = true;
    bar.classList.add('minimized');
    bar.style.width = `${BUBBLE}px`;
    bar.style.height = `${BUBBLE}px`;
    reanchorBar();
    keepBarOnScreen();

    persistBar();
  };
  const toggleOrientation = () => {
    // 1. Ghost measurement for the future layout state
    const ghost = bar.cloneNode(true);
    ghost.style.visibility = 'hidden';
    ghost.style.position = 'absolute';
    ghost.style.pointerEvents = 'none';
    ghost.style.width = 'max-content';
    ghost.style.height = 'auto';
    ghost.classList.remove('minimized');
    
    const targetVert = !toolbarState.vert;
    ghost.classList.toggle('vertical', targetVert);

    bar.parentNode.appendChild(ghost);
    window.getComputedStyle(ghost).width; // Force reflow
    
    const w = targetVert ? Math.max(ghost.offsetWidth, 42) : Math.max(ghost.offsetWidth, 300);
    const h = targetVert ? Math.max(ghost.offsetHeight, 300) : Math.max(ghost.offsetHeight, 42);
    ghost.remove();

    // 2. Perform the toggle
    toolbarState.vert = targetVert;
    reanchorBar();
    bar.classList.toggle('vertical', toolbarState.vert);
    TOOL_GROUPS.window.forEach(item => {
      const el = bar.querySelector(`[data-item="${item.id}"]`);
      el.querySelector('svg').outerHTML = itemIcon(item);
    });
    bar.querySelector('[data-group="window"] .db-main').innerHTML = itemIcon(pickedItem('window'));

    // 3. Shift position if there is not enough room at the bottom/right for the new layout
    if (toolbarState.x !== null && toolbarState.y !== null) {
      if (toolbarState.vert) {
        if (toolbarState.y + h > viewH()) {
          toolbarState.y = Math.max(0, viewH() - h);
          bar.style.top = `${toolbarState.y}px`;
        }
      } else {
        if (toolbarState.x + w > viewW()) {
          toolbarState.x = Math.max(0, viewW() - w);
          bar.style.left = `${toolbarState.x}px`;
        }
      }
    }

    persistBar();
  };
  bar.querySelector('.db-btn-undo').onclick = performUndo;
  bar.querySelector('.db-btn-redo').onclick = performRedo;

  const actions = {
    new: () => createNote({ x: 60, y: 120 }),
    list: () => toggleSidebar(),
    clear: clearPage,
    shot: () => startScreenshotMode(),
    full: () => startFullPageScreenshot(),
    crop: () => startScrollableScreenshot(),
    video: () => startVideoRecorder(),
    min: minimize,
    orient: toggleOrientation,
    hide: () => setToolbarHidden(true),
  };
  // Shortcuts of the toolbar's functions. Pressing the key of the active tool again goes back to the cursor.
  for (const a of Shortcuts.ACTIONS) {
    if (a.tool) shortcutActions[a.id] = () => setTool(activeTool === a.tool && a.tool !== 'cursor' ? 'cursor' : a.tool);
  }
  Object.assign(shortcutActions, {
    newNote: actions.new, notesList: actions.list, shot: actions.shot, full: actions.full, crop: actions.crop,
    video: actions.video, minimize: actions.min, undo: performUndo, redo: performRedo,
    orientation: actions.orient, clearPage: actions.clear,
    sticker: () => (activeTool === pickedItem('sticker').tool ? setTool('cursor') : run(pickedItem('sticker'))),
    nextColor: () => {
      const swatches = [...bar.querySelectorAll('.db-color')];
      swatches[(swatches.findIndex((s) => s.classList.contains('active')) + 1) % swatches.length]?.click();
    },
  });

  const run = (item, fromMenu) => {
    if (!item.tool) return actions[item.id]();
    setTool(item.tool);
    if (item.id === 'gif' && (fromMenu || !gifs.some(g => g.id === gifPick))) chooseGif();
  };

  // Flyouts: open on hover (closes again on leaving) or with the triangle (stays open).
  const groups = [...bar.querySelectorAll('.db-group-wrap')];
  const closeMenu = (wrap) => {
    clearTimeout(wrap.timer);
    wrap.pinned = false;
    wrap.querySelector('.db-sub-menu').classList.add('hidden');
    wrap.classList.remove('open');
  };
  const closeMenus = (except) => groups.forEach(w => { if (w !== except) closeMenu(w); });
  const openMenu = (wrap) => {
    closeMenus(wrap);
    clearTimeout(wrap.timer);
    if (wrap.dataset.group === 'sticker' && !seenAnimations) {
      seenAnimations = true;
      persist({ seenAnimations });
      wrap.querySelector(':scope > .db-new')?.remove();
    }
    const menu = wrap.querySelector('.db-sub-menu');
    menu.classList.remove('hidden', 'flip');
    menu.style.removeProperty('--wn-shift');
    wrap.classList.add('open');
    // Keep the flyout inside the window: other side if it does not fit, then shift along the bar.
    let r = menu.getBoundingClientRect();
    if (toolbarState.vert ? r.right > window.innerWidth : r.bottom > window.innerHeight) {
      menu.classList.add('flip');
      r = menu.getBoundingClientRect();
    }
    const [from, to, size] = toolbarState.vert ? [r.top, r.bottom, window.innerHeight] : [r.left, r.right, window.innerWidth];
    const shift = from < 4 ? 4 - from : (to > size - 4 ? size - 4 - to : 0);
    if (shift) menu.style.setProperty('--wn-shift', `${shift * pageZoom}px`);
  };

  groups.forEach(wrap => {
    const group = wrap.dataset.group;
    const main = wrap.querySelector('.db-main');

    wrap.addEventListener('mouseenter', () => {
      clearTimeout(wrap.timer);
      if (!wrap.classList.contains('open') && !bar.classList.contains('db-dragging')) {
        wrap.timer = setTimeout(() => openMenu(wrap), 180);
      }
    });
    wrap.addEventListener('mouseleave', () => {
      clearTimeout(wrap.timer);
      if (!wrap.pinned) wrap.timer = setTimeout(() => closeMenu(wrap), 250);
    });
    wrap.querySelector('.db-caret').addEventListener('click', e => {
      e.stopPropagation();
      if (wrap.pinned) return closeMenu(wrap);
      openMenu(wrap);
      wrap.pinned = true;
    });
    main.addEventListener('click', e => {
      e.stopPropagation();
      if (group === 'color') { // choosing a colour is all this button does
        openMenu(wrap);
        wrap.pinned = true;
        return;
      }
      closeMenus();
      run(pickedItem(group));
    });
    wrap.querySelector('.db-sub-menu').addEventListener('click', e => {
      e.stopPropagation();
      const el = e.target.closest('.db-item');
      if (!el) return;
      const item = TOOL_GROUPS[group].find(i => i.id === el.dataset.item);
      closeMenu(wrap);
      if (!item.once) {
        toolbarPicks[group] = item.id;
        persist({ toolbarPicks });
        wrap.querySelectorAll('.db-item').forEach(i => i.classList.toggle('current', i === el));
        main.innerHTML = itemIcon(item);
        main.dataset.i18nAriaLabel = item.key;
        if (item.tool) main.dataset.tool = item.tool;
        else delete main.dataset.tool;
        I18n.apply(wrap);
        if (!item.tool) main.classList.remove('active');
      }
      run(item, true);
    });
  });

  // Clicks outside a flyout close it; page clicks reach the document with the host as target.
  shadow.addEventListener('click', () => closeMenus());
  document.addEventListener('click', e => { if (e.target.id !== 'webnote-shadow-host') closeMenus(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenus(); });

  // Toolbar Drag Logic
  const handle = bar.querySelector('.db-drag-handle');
  const minIcon = bar.querySelector('.db-min-icon');

  const setupDrag = (dragEl) => {
    let sX, sY, oL, oT;
    dragEl.onmousedown = e => {
      e.preventDefault();
      bar.classList.add('db-dragging'); // Disable transitions while dragging
      closeMenus();
      sX = e.clientX; sY = e.clientY;
      // Where the bar is now, including a centering transform that offsetLeft/Top do not contain.
      const r = bar.getBoundingClientRect();
      oL = r.left * pageZoom; oT = r.top * pageZoom;
      dragEl.dataset.dragged = 'false';
      
      const mv = me => {
        const dx = (me.clientX - sX) * pageZoom;
        const dy = (me.clientY - sY) * pageZoom;
        if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
          dragEl.dataset.dragged = 'true';
        }
        // A plain click must not move anything, or the button jumps away under the pointer.
        if (dragEl.dataset.dragged !== 'true') return;
        bar.style.transform = 'none';
        const nx = Math.max(0, Math.min(oL + dx, viewW() - bar.offsetWidth));
        const ny = Math.max(0, Math.min(oT + dy, viewH() - bar.offsetHeight));
        bar.style.left = `${nx}px`; bar.style.top = `${ny}px`;
        toolbarState.x = nx; toolbarState.y = ny;
        barMoved = true;
      };
      const up = () => {
        bar.classList.remove('db-dragging'); // Re-enable transitions
        persistBar();
        document.removeEventListener('mousemove', mv);
        document.removeEventListener('mouseup', up);
      };
      document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
    };
  };
  setupDrag(handle);
  setupDrag(minIcon); // allow dragging by the minimized icon too

  bar.querySelectorAll('.db-color').forEach(sw => {
    sw.onclick = () => {
      bar.querySelectorAll('.db-color').forEach(s => s.classList.remove('active'));
      sw.classList.add('active');
      activeColor = sw.dataset.c;
      bar.querySelector('#db-color-menu').style.color = activeColor;
      closeMenu(sw.closest('.db-group-wrap'));
    };
  });

  // Comment mode: a selected text opens the comment editor at once.
  document.addEventListener('mouseup', (e) => {
    if (activeTool !== 'comment' || e.composedPath().some(n => n.id === 'webnote-shadow-host')) return;
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && !sel.isCollapsed) Comments.add({ range: sel.getRangeAt(0).cloneRange(), target: e.target });
  });

  // Highlighting Mode: listen on document for selection
  document.addEventListener('mouseup', () => {
    if (activeTool === 'highlight') {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
        lastPageRange = sel.getRangeAt(0).cloneRange();
        addHighlight(sel.toString());
        sel.removeAllRanges();
      }
    }
  });

  // Drawing logic
  let isDrawing = false;
  let currentShape = null;
  let startX = 0, startY = 0;
  let pathData = '';

  svg.addEventListener('mousedown', e => {
    if (activeTool === 'eraser') {
      isEraserDragging = true;
      svg.style.pointerEvents = 'none';
      const elUnder = document.elementFromPoint(e.clientX, e.clientY);
      svg.style.pointerEvents = 'all';
      if (elUnder && elUnder.classList.contains('webnote-hl')) {
        removeHighlight(elUnder.dataset.wn);
      }
      return;
    }

    if (activeTool === 'cursor') {
      if (selectedDrawingId) {
        selectedDrawingId = null;
        renderDrawings();
      }
      return;
    }

    if (activeTool.startsWith('sticker-fx-')) {
      if (e.button === 0) WNEffects.play(activeTool.slice('sticker-fx-'.length), e.clientX, e.clientY, shadow);
      return;
    }

    if (activeTool === 'sticker-gif' || activeTool.startsWith('sticker-anim-')) {
      if (e.button !== 0) return;
      const own = activeTool === 'sticker-gif';
      if (own && !gifs.some(g => g.id === gifPick)) return chooseGif();
      saveDrawingSnapshot();
      const d = {
        id: Date.now().toString(),
        url: location.href,
        type: 'media',
        ...(own ? { asset: gifPick } : { name: activeTool.slice('sticker-anim-'.length) }),
        x: e.pageX.toFixed(1),
        y: e.pageY.toFixed(1),
        size: own ? 160 : 80
      };
      drawings.push(d);
      saveDrawings();
      selectedDrawingId = d.id;
      renderDrawings();
      return;
    }

    if (activeTool.startsWith('sticker-')) {
      const emojiMap = {
        'sticker-star': '⭐',
        'sticker-thumb': '👍',
        'sticker-heart': '❤️',
        'sticker-check': '✅',
        'sticker-cross': '❌',
        'sticker-warn': '⚠️',
        'sticker-idea': '💡',
        'sticker-rocket': '🚀'
      };
      const emoji = emojiMap[activeTool] || '⭐';
      saveDrawingSnapshot();
      const d = {
        id: Date.now().toString(),
        url: location.href,
        type: 'sticker',
        text: emoji,
        x: e.pageX.toFixed(1),
        y: e.pageY.toFixed(1),
        size: 36
      };
      drawings.push(d);
      saveDrawings();
      selectedDrawingId = d.id;
      renderDrawings();
      return;
    }

    if (!['draw', 'rect', 'ellipse', 'line', 'arrow', 'blur'].includes(activeTool) && !activeTool.startsWith('censor-')) return;
    isDrawing = true;
    startX = e.pageX;
    startY = e.pageY;

    if (activeTool === 'blur' || activeTool.startsWith('censor-')) {
      currentShape = document.createElementNS("http://www.w3.org/2000/svg", 'rect');
      currentShape.setAttribute('stroke', '#6366f1');
      currentShape.setAttribute('stroke-width', '2');
      currentShape.setAttribute('stroke-dasharray', '4 4');
      currentShape.setAttribute('fill', 'rgba(99, 102, 241, 0.1)');
    } else {
      currentShape = document.createElementNS("http://www.w3.org/2000/svg", (activeTool === 'draw' || activeTool === 'line' || activeTool === 'arrow') ? 'path' : activeTool);
      currentShape.setAttribute('stroke', activeColor);
      currentShape.setAttribute('stroke-width', '4');
      currentShape.setAttribute('fill', (activeTool === 'draw' || activeTool === 'line' || activeTool === 'arrow') ? 'none' : 'transparent');
    }

    if (activeTool === 'draw' || activeTool === 'line' || activeTool === 'arrow') {
      currentShape.setAttribute('stroke-linecap', 'round');
      currentShape.setAttribute('stroke-linejoin', 'round');
      pathData = `M ${startX} ${startY}`;
      if (activeTool === 'line' || activeTool === 'arrow') pathData += ` L ${startX} ${startY}`;
      currentShape.setAttribute('d', pathData);
    }
    svg.appendChild(currentShape);
  });

  svg.addEventListener('mousemove', e => {
    if (activeTool === 'eraser' && isEraserDragging) {
      svg.style.pointerEvents = 'none';
      const elUnder = document.elementFromPoint(e.clientX, e.clientY);
      svg.style.pointerEvents = 'all';
      if (elUnder && elUnder.classList.contains('webnote-hl')) {
        removeHighlight(elUnder.dataset.wn);
      }
      return;
    }

    if (!isDrawing || !currentShape) return;
    const cx = e.pageX;
    const cy = e.pageY;

    if (activeTool === 'draw') {
      pathData += ` L ${cx} ${cy}`;
      currentShape.setAttribute('d', pathData);
    } else if (activeTool === 'line' || activeTool === 'arrow') {
      pathData = `M ${startX} ${startY} L ${cx} ${cy}`;
      if (activeTool === 'arrow') {
        const angle = Math.atan2(cy - startY, cx - startX);
        const L = 15;
        const alpha = 0.5;
        const h1x = cx + L * Math.cos(angle + Math.PI - alpha);
        const h1y = cy + L * Math.sin(angle + Math.PI - alpha);
        const h2x = cx + L * Math.cos(angle + Math.PI + alpha);
        const h2y = cy + L * Math.sin(angle + Math.PI + alpha);
        pathData += ` M ${h1x} ${h1y} L ${cx} ${cy} L ${h2x} ${h2y}`;
      }
      currentShape.setAttribute('d', pathData);
    } else if (activeTool === 'rect' || activeTool === 'blur' || activeTool.startsWith('censor-')) {
      const x = Math.min(startX, cx);
      const y = Math.min(startY, cy);
      const w = Math.abs(cx - startX);
      const h = Math.abs(cy - startY);
      currentShape.setAttribute('x', x); currentShape.setAttribute('y', y);
      currentShape.setAttribute('width', w); currentShape.setAttribute('height', h);
    } else if (activeTool === 'ellipse') {
      const rx = Math.abs(cx - startX) / 2;
      const ry = Math.abs(cy - startY) / 2;
      const cx_center = Math.min(startX, cx) + rx;
      const cy_center = Math.min(startY, cy) + ry;
      currentShape.setAttribute('cx', cx_center); currentShape.setAttribute('cy', cy_center);
      currentShape.setAttribute('rx', rx); currentShape.setAttribute('ry', ry);
    }
  });

  window.addEventListener('mouseup', () => {
    isEraserDragging = false;
    if (!isDrawing) return;
    isDrawing = false;
    if (!currentShape) return;

    const d = { id: Date.now().toString(), url: location.href, color: activeColor, type: activeTool === 'draw' ? 'path' : activeTool };

    if (activeTool === 'draw') {
      if (!pathData.includes('L')) { currentShape.remove(); return; } // just a dot
      d.data = pathData;
    } else if (activeTool === 'rect' || activeTool === 'blur' || activeTool.startsWith('censor-')) {
      d.x = currentShape.getAttribute('x'); d.y = currentShape.getAttribute('y');
      d.w = currentShape.getAttribute('width'); d.h = currentShape.getAttribute('height');
      if (d.w < 5 && d.h < 5) { currentShape.remove(); return; }
    } else if (activeTool === 'ellipse') {
      d.cx = currentShape.getAttribute('cx'); d.cy = currentShape.getAttribute('cy');
      d.rx = currentShape.getAttribute('rx'); d.ry = currentShape.getAttribute('ry');
      if (d.rx < 5 && d.ry < 5) { currentShape.remove(); return; }
    } else if (activeTool === 'line' || activeTool === 'arrow') {
      d.type = activeTool;
      const pts = pathData.split(' ');
      d.x1 = pts[1]; d.y1 = pts[2];
      d.x2 = pts[4]; d.y2 = pts[5];
      if (d.x1 === d.x2 && d.y1 === d.y2) { currentShape.remove(); return; }
    }

    currentShape.remove(); // let renderDrawings re-add it with events
    saveDrawingSnapshot();
    drawings.push(d);
    saveDrawings();
    renderDrawings();
    currentShape = null;
  });
}

// ── Messages ──────────────────────────────────────────────────────────────────
chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg.action === 'ZOOM_CHANGED') {
    setPageZoom(msg.zoom);
    reply({ ok: true });
    return;
  }
  if (msg.action === 'GET_PAGE_COUNT') { // asked by the popup and for the toolbar badge
    reply(pageActive && dataLoaded ? { ok: true, count: pageNoteCount() } : { ok: false });
    return;
  }
  if (!pageActive) { reply({ ok: false, excluded: switchOn }); return; }
  if (msg.action === 'ADD_NOTE') {
    const t = lastTarget || document.body;
    const r = t.getBoundingClientRect();
    createNote({
      x: r.left + 10, y: r.top + 10,
      content: escapeHtml(msg.text || ''),
    });
  }
  if (msg.action === 'ADD_COMMENT') {
    Comments.add({ range: lastPageRange, target: lastTarget });
  }
  if (msg.action === 'ADD_HIGHLIGHT') {
    addHighlight(msg.text);
  }
  if (msg.action === 'TOGGLE_TOOLBAR') {
    const bar = shadow?.querySelector('#webnote-drawbar');
    if (bar) setToolbarHidden(bar.style.display !== 'none');
  }
  if (msg.action === 'AUTO_SHOW_CHANGED' && profile.start === 'auto') { // a site with its own start setting ignores it
    const autoShow = msg.value;
    const bar = shadow?.querySelector('#webnote-drawbar');
    
    if (!autoShow) {
      const cur = normUrl(location.href);
      const hasContent = notes.some(n => normUrl(n.url) === cur) || 
                         highlights.some(h => normUrl(h.url) === cur) || 
                         drawings.some(d => normUrl(d.url) === cur);
      if (!hasContent) {
        toolbarState.hidden = true;
      }
    } else {
      toolbarState.hidden = false;
      toolbarHidden = false;
      persist({ toolbarHidden });
      toolbarState.min = true; // Switch to icon mode when toggling ON
      if (bar) bar.classList.add('minimized');
    }
    
    persistBar();
    applyToolbarVisibility();
  }
  if (msg.action === 'BUBBLE_OPACITY_CHANGED') {
    bubbleOpacity = msg.value;
    refreshProfile();
    applyBubbleStyle();
  }
  reply({ ok: true });
});

// Hiding or showing the toolbar applies to all open tabs.
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || !changes.toolbarHidden || profile.start !== 'auto') return;
  toolbarHidden = changes.toolbarHidden.newValue === true;
  applyToolbarVisibility();
});

// ── SPA Watch ─────────────────────────────────────────────────────────────────
let lastUrl = location.href;
const urlWatch = setInterval(() => {
  if (!alive()) {
    clearInterval(urlWatch);
    removeDeadUI();
    return;
  }
  if (location.href !== lastUrl) {
    lastUrl = location.href;
    if (updateActive() || !pageActive) return; // a URL rule may switch WebNote on or off here
    if (shadow) shadow.querySelectorAll('.webnote-sticky').forEach(n => n.remove());
    renderPageNotes(); restoreHighlights(); renderDrawings(); Comments.onUrlChange(); updateBadge();
  }
}, 1000);

// ── On / off ─────────────────────────────────────────────────────────────
// WebNote is off while the switch (`extensionEnabled`) is off or a URL rule excludes the address.
// Then nothing of it is visible on the page: no toolbar, notes, drawings or highlights. The saved
// data stays in storage and comes back as soon as WebNote is on again.
function suspend() {
  const host = document.querySelector('#webnote-shadow-host');
  if (host) host.style.display = 'none';
  document.querySelectorAll('.webnote-hl').forEach(s => s.replaceWith(...s.childNodes));
  Comments.clearPage();
  WebNotePrint.teardown();
  activeTool = 'cursor';
  try { chrome.runtime.sendMessage({ action: 'UPDATE_BADGE', count: 0 }).catch(() => { }); } catch (_) { }
}

function resume() {
  if (shadow) shadow.querySelectorAll('.webnote-sticky').forEach(n => n.remove());
  init();
}

// ── Comments and printing ─────────────────────────────────────────────────────
Comments.init({
  getShadow: () => shadow,
  tr,
  normUrl,
  save: (list) => { store({ comments: list }); pruneMedia(); },
  getSrc: (id) => media[id]?.src,
  saveMedia,
  mediaError: (err) => showWnToast(mediaErrorText(err)),
  isActive: () => pageActive && dataLoaded,
});
WebNotePrint.init({
  tr,
  getNotes: () => notes.filter(n => isUrlMatch(n, location.href) && !n.hidden),
  getSrc: (id) => media[id]?.src,
  isActive: () => pageActive && dataLoaded,
  isEnabled: () => printAnnotations,
});

// ── Boot ──────────────────────────────────────────────────────────────────────
function shouldBeActive() { return switchOn && !isExcludedUrl(location.href, rules.hiddenUrls); }

// Starts or stops WebNote on this page if needed; true when something changed.
function updateActive() {
  const next = shouldBeActive();
  if (next === pageActive) return false;
  pageActive = next;
  if (next) resume(); else suspend();
  return true;
}

chrome.storage.local.get(['extensionEnabled', 'rules'], (stored) => {
  switchOn = stored.extensionEnabled !== false;
  rules = stored.rules || { hiddenUrls: [] };
  pageActive = shouldBeActive();
  if (pageActive) init();
});

// ── Sync between tabs ─────────────────────────────────────────────────────────
// Notes, highlights and drawings can be changed by another tab or by the dashboard. The copies in
// memory are brought up to date then; otherwise the next save here would write the old state back.
const snapshot = (note) => JSON.stringify(Object.keys(note).sort().map(k => [k, note[k]]));

function syncNotes(next) {
  const known = new Map(notes.map(n => [n.id, n]));
  const changed = new Set();
  notes = next.map(raw => {
    const fresh = migrateNote(raw);
    const current = known.get(fresh.id);
    if (!current) return fresh;
    if (snapshot(current) !== snapshot(fresh)) {
      changed.add(`note-${fresh.id}`);
      Object.keys(current).forEach(k => delete current[k]);
      Object.assign(current, fresh); // same object: event handlers keep pointing at it
    }
    return current;
  });
  if (!shadow || !pageActive) return;
  const shown = new Set(notes.filter(n => isUrlMatch(n, location.href) && !n.hidden).map(n => `note-${n.id}`));
  shadow.querySelectorAll('.webnote-sticky').forEach(el => { if (!shown.has(el.id) || changed.has(el.id)) el.remove(); });
  renderPageNotes();
  updateSidebarList(shadow.querySelector('.sb-search')?.value || '');
  updateBadge();
}

function syncHighlights(next) {
  highlights = next;
  if (!shadow || !pageActive) return;
  const ids = new Set(highlights.map(h => String(h.id)));
  document.querySelectorAll('.webnote-hl').forEach(s => { if (!ids.has(s.dataset.wn)) s.replaceWith(...s.childNodes); });
  paintPageHighlights();
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || changes.lastWrite?.newValue?.by === WRITER) return;
  if (changes.rules) rules = changes.rules.newValue || { hiddenUrls: [] };
  if (changes.extensionEnabled) switchOn = changes.extensionEnabled.newValue !== false;
  if (changes.notes) syncNotes(changes.notes.newValue || []);
  if (changes.highlights) syncHighlights(changes.highlights.newValue || []);
  if (changes.media) media = changes.media.newValue || {};
  if (changes.comments) Comments.sync(changes.comments.newValue || []);
  if (changes.printAnnotations) printAnnotations = changes.printAnnotations.newValue !== false;
  if (changes.gifPick) gifPick = changes.gifPick.newValue || null;
  if (changes.gifs) gifs = changes.gifs.newValue || [];
  if (changes.drawings) drawings = changes.drawings.newValue || [];
  if ((changes.drawings || changes.gifs) && shadow && pageActive) renderDrawings();
  if (changes.bubbleOpacity) bubbleOpacity = changes.bubbleOpacity.newValue ?? 80;
  if (changes.bubbleColor) bubbleColor = changes.bubbleColor.newValue || '#6366f1';
  if (changes.toolbarProfiles) profileStore = changes.toolbarProfiles.newValue || null;
  if (changes.bubbleOpacity || changes.bubbleColor || changes.toolbarProfiles) {
    // Icon and shown parts change at once; start, position and orientation apply to pages loaded from now on.
    refreshProfile();
    applyBubbleStyle();
    applyBarParts();
  }
  if (changes.toolbarShortcut || changes.shortcuts) chrome.storage.local.get(['toolbarShortcut', 'shortcuts']).then(readShortcuts);
  updateActive();
});

// ── Screenshot Module ───────────────────────────────────────────────────────
// With `onCapture` the picture is handed to that function (a note takes it) instead of going to the
// clipboard or a file; `hide` lists elements that stay out of the picture.
function startScreenshotMode(opts = {}) {
  const container = document.querySelector('#webnote-shadow-host');
  if (!container) return;
  const shadow = container.shadowRoot;

  const old = shadow.querySelector('.wn-ss-overlay');
  if (old) {
    const closeBtn = old.querySelector('.wn-ss-close');
    if (closeBtn) {
      closeBtn.click();
    } else {
      old.remove();
    }
  }

  const overlay = document.createElement('div');
  overlay.className = 'wn-ss-overlay';
  overlay.style.pointerEvents = 'all';
  let mode = 'crop';
  let dest = 'clipboard'; // 'clipboard' or 'download'

  overlay.innerHTML = `
    <div class="wn-ss-tools">
      <button class="wn-ss-tool active" data-m="crop" title="${trh('capture.selectArea')}">${ICONS.crop}</button>
      <button class="wn-ss-tool" data-m="target" title="${trh('capture.selectElement')}">${ICONS.target}</button>
      <button class="wn-ss-tool" data-m="screen" title="${trh('capture.fullScreen')}">${ICONS.monitor}</button>
      <div class="db-sep"></div>
      <button class="wn-ss-tool wn-ss-dest active" data-d="clipboard" title="${trh('capture.copyClipboard')}">${ICONS.clipboard}</button>
      <button class="wn-ss-tool wn-ss-dest" data-d="download" title="${trh('capture.saveFile')}">${ICONS.download}</button>
      <div class="db-sep"></div>
      <button class="wn-ss-tool wn-ss-close" title="${trh('common.cancel')}">${ICONS.close}</button>
    </div>
    <div class="wn-ss-hint">${trh('capture.hintArea')}</div>
    <div class="wn-ss-area" style="display:none; position:absolute; border:2px solid #6366f1; background:rgba(99,102,241,0.1); pointer-events:none;"></div>
    <div class="wn-ss-target" style="display:none; position:absolute; border:2px solid #6366f1; background:rgba(99,102,241,0.2); pointer-events:none; z-index:2147483646;"></div>
  `;

  if (opts.onCapture) { // no destination to choose
    overlay.querySelectorAll('.wn-ss-dest').forEach(b => b.remove());
    overlay.querySelector('.wn-ss-tools .db-sep')?.remove();
  }
  shadow.appendChild(overlay);

  const tools = overlay.querySelectorAll('.wn-ss-tool[data-m]');
  const hint = overlay.querySelector('.wn-ss-hint');
  const areaEl = overlay.querySelector('.wn-ss-area');
  const targetEl = overlay.querySelector('.wn-ss-target');
  const destBtns = overlay.querySelectorAll('.wn-ss-dest');

  const removeOverlay = () => {
    overlay.remove();
    document.removeEventListener('keydown', onKeyDown);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      e.preventDefault();
      removeOverlay();
    }
  };
  document.addEventListener('keydown', onKeyDown);

  destBtns.forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      dest = btn.dataset.d;
      destBtns.forEach(b => b.classList.toggle('active', b.dataset.d === dest));
    };
  });

  const setMode = (m) => {
    mode = m;
    tools.forEach(t => t.classList.toggle('active', t.dataset.m === m));
    hint.textContent = m === 'crop' ? tr('capture.hintArea') :
      m === 'target' ? tr('capture.hintElement') : tr('capture.hintScreen');
    areaEl.style.display = 'none';
    targetEl.style.display = 'none';
  };

  tools.forEach(t => t.onclick = (e) => { e.stopPropagation(); setMode(t.dataset.m); });
  overlay.querySelector('.wn-ss-close').onclick = (e) => { e.stopPropagation(); removeOverlay(); };

  let isDragging = false, sX, sY;

  // Synchronously converts a dataURL to a Blob without calling fetch()
  // This completely bypasses webpage CSP constraints on data URIs.
  function dataURLToBlob(dataURL) {
    const parts = dataURL.split(';base64,');
    const contentType = parts[0].split(':')[1];
    const raw = window.atob(parts[1]);
    const rawLength = raw.length;
    const uInt8Array = new Uint8Array(rawLength);
    for (let i = 0; i < rawLength; ++i) {
      uInt8Array[i] = raw.charCodeAt(i);
    }
    return new Blob([uInt8Array], { type: contentType });
  }

  overlay.addEventListener('mousedown', (e) => {
    if (e.target.closest('.wn-ss-tools')) return;
    if (e.target !== overlay && e.target !== areaEl) return;
    
    if (mode === 'screen') { doCapture(); return; }
    if (mode === 'target') return;

    isDragging = true;
    sX = e.clientX; sY = e.clientY;
    areaEl.style.left = sX + 'px'; areaEl.style.top = sY + 'px';
    areaEl.style.width = '0px'; areaEl.style.height = '0px';
    areaEl.style.display = 'block';
  });

  overlay.addEventListener('mousemove', (e) => {
    if (mode === 'target') {
      overlay.style.pointerEvents = 'none';
      const el = document.elementFromPoint(e.clientX, e.clientY);
      overlay.style.pointerEvents = 'all';
      
      // Filter out shadow host, overlay itself, or invalid elements
      if (el && el.id !== 'webnote-shadow-host' && el !== document.documentElement && el !== document.body) {
        const r = el.getBoundingClientRect();
        targetEl.style.left = r.left + 'px'; targetEl.style.top = r.top + 'px';
        targetEl.style.width = r.width + 'px'; targetEl.style.height = r.height + 'px';
        targetEl.style.display = 'block';
      } else {
        targetEl.style.display = 'none';
      }
    }
    if (!isDragging) return;
    const curX = e.clientX, curY = e.clientY;
    const x = Math.min(sX, curX), y = Math.min(sY, curY);
    const w = Math.abs(curX - sX), h = Math.abs(curY - sY);
    areaEl.style.left = x + 'px'; areaEl.style.top = y + 'px';
    areaEl.style.width = w + 'px'; areaEl.style.height = h + 'px';
  });

  overlay.addEventListener('mouseup', (e) => {
    if (e.target.closest('.wn-ss-tools')) return;
    
    if (mode === 'target') {
      overlay.style.pointerEvents = 'none';
      const el = document.elementFromPoint(e.clientX, e.clientY);
      overlay.style.pointerEvents = 'all';
      
      if (el && el.id !== 'webnote-shadow-host' && el !== document.documentElement && el !== document.body) {
        const r = el.getBoundingClientRect();
        if (r.width > 5 && r.height > 5) {
          doCapture(r.left, r.top, r.width, r.height);
        }
      }
      return;
    }
    if (!isDragging) return;
    isDragging = false;
    const r = areaEl.getBoundingClientRect();
    if (r.width > 5 && r.height > 5) {
      doCapture(r.left, r.top, r.width, r.height);
    }
  });

  function doCapture(x, y, w, h) {
    removeOverlay();
    const drawBar = shadow.querySelector('#webnote-drawbar');
    const sidebar = shadow.querySelector('#webnote-sidebar');
    const recPill = shadow.querySelector('.wn-rec-pill');
    if (drawBar) drawBar.classList.add('wn-hide-during-capture');
    if (sidebar) sidebar.classList.add('wn-hide-during-capture');
    if (recPill) recPill.classList.add('wn-hide-during-capture');
    (opts.hide || []).forEach(e => e.classList.add('wn-hide-during-capture'));

    // Tiny delay to ensure overlay is gone from the screenshot
    setTimeout(() => {
      const isFullscreen = (x === undefined || y === undefined);
      const dpr = window.devicePixelRatio || 1;
      
      const msg = { action: 'CAPTURE_VISIBLE' };
      if (!isFullscreen) {
        msg.crop = { x, y, w, h, dpr };
      }

      chrome.runtime.sendMessage(msg, (res) => {
        if (drawBar) drawBar.classList.remove('wn-hide-during-capture');
        if (sidebar) sidebar.classList.remove('wn-hide-during-capture');
        if (recPill) recPill.classList.remove('wn-hide-during-capture');
        (opts.hide || []).forEach(e => e.classList.remove('wn-hide-during-capture'));

        if (!res || !res.dataUrl) {
          console.error('[WebNote] Capture failed or no dataUrl');
          return;
        }

        handleResult(res.dataUrl);
      });
    }, 150);
  }

  async function handleResult(dataUrl) {
    if (opts.onCapture) { opts.onCapture(dataUrl); return; }
    if (dest === 'clipboard') {
      window.focus();
      try {
        const blob = dataURLToBlob(dataUrl);
        const item = new ClipboardItem({ [blob.type]: blob });
        await navigator.clipboard.write([item]);
        showToast(tr('toast.copied'));
      } catch (err) {
        console.error('[WebNote] Clipboard error:', err);
        // Fallback: download if copy fails
        downloadDataUrl(dataUrl, `webnote-ss-${Date.now()}.png`);
      }
    } else {
      downloadDataUrl(dataUrl, `webnote-ss-${Date.now()}.png`);
    }
  }

  function showToast(msg) {
    const t = document.createElement('div');
    t.style.cssText = 'position:fixed;bottom:100px;left:50%;transform:translateX(-50%);background:#1e293b;color:white;padding:12px 24px;border-radius:100px;z-index:2147483647;font-size:14px;box-shadow:0 10px 30px rgba(0,0,0,0.3);';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; t.style.transition = '0.3s'; setTimeout(() => t.remove(), 300); }, 2000);
  }
}

// ── Video Recorder ──────────────────────────────────────────────────────────
function startVideoRecorder() {
  const container = document.querySelector('#webnote-shadow-host');
  if (!container) return;
  const shadowRoot = container.shadowRoot;

  // Prevent duplicate
  if (shadowRoot.querySelector('.wn-rec-pick-overlay') || shadowRoot.querySelector('.wn-rec-pill')) return;

  let mediaRecorder = null;
  let recordedChunks = [];
  let stream = null;
  let timerInterval = null;
  let secondsElapsed = 0;
  let withBrowserAudio = true;
  let withMicAudio = false;

  // ── Choose-source overlay ────────────────────────────────────────────────
  const pickOverlay = document.createElement('div');
  pickOverlay.className = 'wn-rec-pick-overlay';
  pickOverlay.innerHTML = `
    <div class="wn-rec-pick-card">
      <div class="wn-rec-pick-title">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m22 8-6 4 6 4V8z"/><rect width="14" height="12" x="2" y="6" rx="2" ry="2"/></svg>
        ${trh('rec.title')}
      </div>
      <p class="wn-rec-pick-sub">${trh('rec.sub')}</p>
      <div class="wn-rec-audio-section">
        <div class="wn-rec-audio-heading">${trh('rec.audioSettings')}</div>
        <label class="wn-rec-audio-label">
          <input type="checkbox" id="wn-rec-browser-audio-cb" checked>
          <span class="wn-rec-audio-icon">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="10" x="2" y="3" rx="2"/><path d="M12 17v4"/><path d="M8 21h8"/></svg>
          </span>
          ${trh('rec.browserAudio')}
        </label>
        <label class="wn-rec-audio-label">
          <input type="checkbox" id="wn-rec-mic-audio-cb">
          <span class="wn-rec-audio-icon">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>
          </span>
          ${trh('rec.micAudio')}
        </label>
      </div>
      <div class="wn-rec-pick-actions">
        <button class="wn-rec-pick-btn wn-rec-pick-cancel">${trh('common.cancel')}</button>
        <button class="wn-rec-pick-btn wn-rec-pick-start">${trh('rec.start')}</button>
      </div>
    </div>
  `;
  shadowRoot.appendChild(pickOverlay);

  const removePickOverlay = () => {
    pickOverlay.remove();
    document.removeEventListener('keydown', onKeyDownRec);
  };

  const onKeyDownRec = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      e.preventDefault();
      removePickOverlay();
    }
  };
  document.addEventListener('keydown', onKeyDownRec);

  pickOverlay.querySelector('.wn-rec-pick-cancel').onclick = () => removePickOverlay();
  pickOverlay.querySelector('.wn-rec-pick-start').onclick = async () => {
    withBrowserAudio = pickOverlay.querySelector('#wn-rec-browser-audio-cb').checked;
    withMicAudio = pickOverlay.querySelector('#wn-rec-mic-audio-cb').checked;
    removePickOverlay();
    await beginRecording();
  };

  async function beginRecording() {
    try {
      // Request display media; pass audio:true only when browser audio is desired
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 30 },
        audio: withBrowserAudio // Chrome shows "Share tab audio" checkbox only if true
      });
    } catch (err) {
      if (err.name !== 'NotAllowedError') {
        console.error('[WebNote] getDisplayMedia failed:', err);
      }
      return; // User cancelled or error
    }

    // Optionally mix in microphone audio
    if (withMicAudio || withBrowserAudio) {
      try {
        const ctx = new AudioContext();
        const dest = ctx.createMediaStreamDestination();

        // Add browser/tab audio if available and desired
        if (withBrowserAudio) {
          const tabAudioTracks = stream.getAudioTracks();
          if (tabAudioTracks.length > 0) {
            ctx.createMediaStreamSource(new MediaStream(tabAudioTracks)).connect(dest);
          }
        }

        // Add microphone audio if desired
        if (withMicAudio) {
          const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          ctx.createMediaStreamSource(micStream).connect(dest);
        }

        // Re-combine video + mixed audio tracks
        const audioTracks = dest.stream.getAudioTracks();
        if (audioTracks.length > 0) {
          stream = new MediaStream([
            ...stream.getVideoTracks(),
            ...audioTracks
          ]);
        } else {
          // No audio at all – keep video-only stream
          stream = new MediaStream(stream.getVideoTracks());
        }
      } catch (audioErr) {
        console.warn('[WebNote] Audio mixing failed, using video-only stream:', audioErr);
        stream = new MediaStream(stream.getVideoTracks());
      }
    } else {
      // No audio at all requested
      stream = new MediaStream(stream.getVideoTracks());
    }

    // Stop recording if user clicks the browser's "Stop sharing" button
    stream.getVideoTracks()[0].addEventListener('ended', () => stopRecording());

    recordedChunks = [];

    // Prefer WebM with VP9 or VP8
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
        ? 'video/webm;codecs=vp8'
        : 'video/webm';

    mediaRecorder = new MediaRecorder(stream, { mimeType });
    mediaRecorder.ondataavailable = e => { if (e.data && e.data.size > 0) recordedChunks.push(e.data); };
    mediaRecorder.onstop = () => saveRecording();
    mediaRecorder.start(1000); // collect data every 1s

    showRecordingPill();
  }

  function showRecordingPill() {
    const pill = document.createElement('div');
    pill.className = 'wn-rec-pill';
    pill.innerHTML = `
      <span class="wn-rec-dot"></span>
      <span class="wn-rec-timer">0:00</span>
      <button class="wn-rec-stop-btn" title="${trh('rec.stopTitle')}">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="4" width="16" height="16" rx="2"/></svg>
        ${trh('rec.stop')}
      </button>
    `;
    shadowRoot.appendChild(pill);

    // Animate in
    requestAnimationFrame(() => pill.classList.add('wn-rec-pill-in'));

    timerInterval = setInterval(() => {
      secondsElapsed++;
      const m = Math.floor(secondsElapsed / 60);
      const s = String(secondsElapsed % 60).padStart(2, '0');
      const timerEl = shadowRoot.querySelector('.wn-rec-timer');
      if (timerEl) timerEl.textContent = `${m}:${s}`;
    }, 1000);

    pill.querySelector('.wn-rec-stop-btn').onclick = () => stopRecording();
  }

  function stopRecording() {
    clearInterval(timerInterval);
    const pill = shadowRoot.querySelector('.wn-rec-pill');
    if (pill) {
      pill.classList.add('wn-rec-pill-out');
      setTimeout(() => pill.remove(), 400);
    }
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      mediaRecorder.stop();
    }
    if (stream) {
      stream.getTracks().forEach(t => t.stop());
      stream = null;
    }
  }

  function saveRecording() {
    if (recordedChunks.length === 0) return;
    const blob = new Blob(recordedChunks, { type: 'video/webm' });
    const reader = new FileReader();
    reader.onloadend = () => {
      downloadDataUrl(reader.result, `webnote-rec-${Date.now()}.webm`);
      showWnToast(tr('toast.recSaved'));
    };
    reader.readAsDataURL(blob);
  }
}

// ── Full-Page Screenshot (Auto-Scroll) ──────────────────────────────────
function startFullPageScreenshot() {
  const container = document.querySelector('#webnote-shadow-host');
  if (!container) return;
  const shadowRoot = container.shadowRoot;

  // Prevent duplicate
  if (shadowRoot.querySelector('.wn-scroll-pick-overlay') || shadowRoot.querySelector('.wn-scroll-progress')) return;

  // ── Destination picker ────────────────────────────────────────────────────
  const pickOverlay = document.createElement('div');
  pickOverlay.className = 'wn-scroll-pick-overlay wn-rec-pick-overlay'; // reuse same card styles
  pickOverlay.innerHTML = `
    <div class="wn-rec-pick-card">
      <div class="wn-rec-pick-title">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#6366f1" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3"/><path d="M16 3h3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-3"/><path d="M12 8v8"/><path d="m9 11 3-3 3 3"/><path d="m9 16 3 3 3-3"/></svg>
        ${trh('fullpage.title')}
      </div>
      <p class="wn-rec-pick-sub">${trh('fullpage.sub')}</p>
      <div class="wn-rec-audio-section">
        <div class="wn-rec-audio-heading">${trh('capture.destination')}</div>
        <label class="wn-rec-audio-label wn-ss-dest-label wn-ss-dest-active" data-dest="download">
          <input type="radio" name="wn-ss-dest" value="download" checked>
          <span class="wn-rec-audio-icon">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          </span>
          ${trh('capture.saveFile')}
        </label>
        <label class="wn-rec-audio-label wn-ss-dest-label" data-dest="clipboard">
          <input type="radio" name="wn-ss-dest" value="clipboard">
          <span class="wn-rec-audio-icon">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/></svg>
          </span>
          ${trh('capture.copyClipboard')}
        </label>
      </div>
      <div class="wn-rec-pick-actions">
        <button class="wn-rec-pick-btn wn-rec-pick-cancel">${trh('common.cancel')}</button>
        <button class="wn-rec-pick-btn wn-rec-pick-start">${trh('fullpage.start')}</button>
      </div>
    </div>
  `;
  shadowRoot.appendChild(pickOverlay);

  // Highlight active radio label
  pickOverlay.querySelectorAll('input[name="wn-ss-dest"]').forEach(radio => {
    radio.addEventListener('change', () => {
      pickOverlay.querySelectorAll('.wn-ss-dest-label').forEach(l => l.classList.remove('wn-ss-dest-active'));
      radio.closest('.wn-ss-dest-label').classList.add('wn-ss-dest-active');
    });
  });

  const removePickOverlay = () => {
    pickOverlay.remove();
    document.removeEventListener('keydown', onKeyDownRec);
  };

  const onKeyDownRec = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      e.preventDefault();
      removePickOverlay();
    }
  };
  document.addEventListener('keydown', onKeyDownRec);

  pickOverlay.querySelector('.wn-rec-pick-cancel').onclick = () => removePickOverlay();
  pickOverlay.querySelector('.wn-rec-pick-start').onclick = () => {
    const dest = pickOverlay.querySelector('input[name="wn-ss-dest"]:checked').value;
    removePickOverlay();
    runScrollCapture(dest);
  };

  // ── Capture logic ─────────────────────────────────────────────────────────
  function runScrollCapture(dest) {
    const totalH = Math.max(
      document.body.scrollHeight,
      document.documentElement.scrollHeight
    );
    const viewH = window.innerHeight;
    const viewW = window.innerWidth;
    const dpr = window.devicePixelRatio || 1;
    const origScrollY = window.scrollY;
    const hostEl = document.querySelector('#webnote-shadow-host');

    // ── Progress bar ──────────────────────────────────────────────────────────
    const progress = document.createElement('div');
    progress.className = 'wn-scroll-progress';
    progress.innerHTML = `
      <div class="wn-scroll-progress-bar" id="wn-scroll-bar"></div>
      <span class="wn-scroll-progress-label" id="wn-scroll-label">${trh('fullpage.progress', { percent: 0 })}</span>
    `;
    shadowRoot.appendChild(progress);

    const updateProgress = (pct) => {
      const bar = shadowRoot.querySelector('#wn-scroll-bar');
      const label = shadowRoot.querySelector('#wn-scroll-label');
      if (bar) bar.style.width = pct + '%';
      if (label) label.textContent = tr('fullpage.progress', { percent: Math.round(pct) });
    };

    (async () => {
      const frames = [];
      let y = 0;
      const steps = Math.ceil(totalH / viewH);
      let step = 0;

      window.scrollTo(0, 0);
      await delay(300);

      while (y < totalH) {
        window.scrollTo(0, y);
        // Delay 500ms to avoid Chrome quota issues
        await delay(500);

        const drawBar = shadowRoot.querySelector('#webnote-drawbar');
        const sidebar = shadowRoot.querySelector('#webnote-sidebar');
        const progBar = shadowRoot.querySelector('.wn-scroll-progress');
        const recPill = shadowRoot.querySelector('.wn-rec-pill');

        if (drawBar) drawBar.classList.add('wn-hide-during-capture');
        if (sidebar) sidebar.classList.add('wn-hide-during-capture');
        if (progBar) progBar.classList.add('wn-hide-during-capture');
        if (recPill) recPill.classList.add('wn-hide-during-capture');
        await delay(50);

        const dataUrl = await new Promise(resolve => {
          chrome.runtime.sendMessage({ action: 'CAPTURE_VISIBLE' }, res => {
            resolve(res && res.dataUrl ? res.dataUrl : null);
          });
        });

        if (drawBar) drawBar.classList.remove('wn-hide-during-capture');
        if (sidebar) sidebar.classList.remove('wn-hide-during-capture');
        if (progBar) progBar.classList.remove('wn-hide-during-capture');
        if (recPill) recPill.classList.remove('wn-hide-during-capture');

        if (dataUrl) frames.push({ dataUrl, offsetY: y });

        step++;
        updateProgress(Math.min(91, (step / steps) * 90));
        y += viewH;
      }

      window.scrollTo(0, origScrollY);
      updateProgress(92);

      if (frames.length === 0) {
        const prog = shadowRoot.querySelector('.wn-scroll-progress');
        if (prog) prog.remove();
        return;
      }

      chrome.runtime.sendMessage({ action: 'STITCH_SCREENSHOTS', frames, totalH, viewH, viewW, dpr }, async res => {
        const prog = shadowRoot.querySelector('.wn-scroll-progress');
        if (prog) { prog.classList.add('wn-scroll-progress-done'); setTimeout(() => prog.remove(), 800); }

        if (!res || !res.dataUrl) { console.error('[WebNote] Stitching failed'); return; }

        if (dest === 'clipboard') {
          try {
            const parts = res.dataUrl.split(';base64,');
            const contentType = parts[0].split(':')[1];
            const raw = atob(parts[1]);
            const arr = new Uint8Array(raw.length);
            for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
            const blob = new Blob([arr], { type: contentType });
            await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
            showWnToast(tr('toast.fullpageCopied'));
          } catch (clipErr) {
            console.error('[WebNote] Clipboard write failed:', clipErr);
            downloadDataUrl(res.dataUrl, `webnote-fullpage-${Date.now()}.png`);
          }
        } else {
          downloadDataUrl(res.dataUrl, `webnote-fullpage-${Date.now()}.png`);
          showWnToast(tr('toast.fullpageSaved'));
        }
      });
    })();
  }

  function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// ── Scrollable Crop Screenshot ──────────────────────────────────────────────
function startScrollableScreenshot() {
  const container = document.querySelector('#webnote-shadow-host');
  if (!container) return;
  const shadowRoot = container.shadowRoot;

  // Prevent duplicate
  if (shadowRoot.querySelector('.wn-scroll-pick-overlay') || shadowRoot.querySelector('.wn-scroll-progress') || shadowRoot.querySelector('.wn-ss-overlay')) return;

  // ── Destination picker ────────────────────────────────────────────────────
  const pickOverlay = document.createElement('div');
  pickOverlay.className = 'wn-scroll-pick-overlay wn-rec-pick-overlay'; // reuse same card styles
  pickOverlay.innerHTML = `
    <div class="wn-rec-pick-card">
      <div class="wn-rec-pick-title">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#6366f1" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/><path d="m9 12 3 3 3-3"/><path d="M12 9v6"/></svg>
        ${trh('scroll.title')}
      </div>
      <p class="wn-rec-pick-sub">${trh('scroll.sub')}</p>
      <div class="wn-rec-audio-section">
        <div class="wn-rec-audio-heading">${trh('capture.destination')}</div>
        <label class="wn-rec-audio-label wn-ss-dest-label wn-ss-dest-active" data-dest="download">
          <input type="radio" name="wn-ss-dest" value="download" checked>
          <span class="wn-rec-audio-icon">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          </span>
          ${trh('capture.saveFile')}
        </label>
        <label class="wn-rec-audio-label wn-ss-dest-label" data-dest="clipboard">
          <input type="radio" name="wn-ss-dest" value="clipboard">
          <span class="wn-rec-audio-icon">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/></svg>
          </span>
          ${trh('capture.copyClipboard')}
        </label>
      </div>
      <div class="wn-rec-pick-actions">
        <button class="wn-rec-pick-btn wn-rec-pick-cancel">${trh('common.cancel')}</button>
        <button class="wn-rec-pick-btn wn-rec-pick-start">${trh('capture.selectArea')}</button>
      </div>
    </div>
  `;
  shadowRoot.appendChild(pickOverlay);

  // Highlight active radio label
  pickOverlay.querySelectorAll('input[name="wn-ss-dest"]').forEach(radio => {
    radio.addEventListener('change', () => {
      pickOverlay.querySelectorAll('.wn-ss-dest-label').forEach(l => l.classList.remove('wn-ss-dest-active'));
      radio.closest('.wn-ss-dest-label').classList.add('wn-ss-dest-active');
    });
  });

  const removePickOverlay = () => {
    pickOverlay.remove();
    document.removeEventListener('keydown', onKeyDownRec);
  };

  const onKeyDownRec = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      e.preventDefault();
      removePickOverlay();
    }
  };
  document.addEventListener('keydown', onKeyDownRec);

  pickOverlay.querySelector('.wn-rec-pick-cancel').onclick = () => removePickOverlay();
  pickOverlay.querySelector('.wn-rec-pick-start').onclick = () => {
    const dest = pickOverlay.querySelector('input[name="wn-ss-dest"]:checked').value;
    removePickOverlay();
    initCropSelection(dest);
  };

  function initCropSelection(dest) {
    const overlay = document.createElement('div');
    overlay.className = 'wn-ss-overlay';
    overlay.style.pointerEvents = 'all';

    overlay.innerHTML = `
      <div class="wn-ss-hint" style="background: rgba(15, 23, 42, 0.85); font-weight: 500; font-size: 15px; border-radius: 8px; padding: 12px 20px;">
        ${trh('scroll.hint')}
      </div>
      <div class="wn-ss-area" style="display:none; position:absolute; border:2px dashed #6366f1; background:rgba(99,102,241,0.08); pointer-events:none; box-shadow: 0 0 0 9999px rgba(15, 23, 42, 0.45);"></div>
    `;
    shadowRoot.appendChild(overlay);

    const areaEl = overlay.querySelector('.wn-ss-area');

    const removeOverlay = () => {
      overlay.remove();
      document.removeEventListener('keydown', onKeyDown);
    };

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.preventDefault();
        removeOverlay();
      }
    };
    document.addEventListener('keydown', onKeyDown);

    let isDragging = false, sX, sY;

    overlay.addEventListener('mousedown', (e) => {
      if (e.target !== overlay && e.target !== areaEl) return;
      isDragging = true;
      sX = e.clientX; sY = e.clientY;
      areaEl.style.left = sX + 'px'; areaEl.style.top = sY + 'px';
      areaEl.style.width = '0px'; areaEl.style.height = '0px';
      areaEl.style.display = 'block';
    });

    overlay.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      const curX = e.clientX, curY = e.clientY;
      const x = Math.min(sX, curX), y = Math.min(sY, curY);
      const w = Math.abs(curX - sX), h = Math.abs(curY - sY);
      areaEl.style.left = x + 'px'; areaEl.style.top = y + 'px';
      areaEl.style.width = w + 'px'; areaEl.style.height = h + 'px';
    });

    overlay.addEventListener('mouseup', (e) => {
      if (!isDragging) return;
      isDragging = false;
      const r = areaEl.getBoundingClientRect();
      if (r.width > 10 && r.height > 10) {
        removeOverlay();
        runScrollCropCapture(r.left, r.top, r.width, r.height, dest);
      }
    });
  }

  function runScrollCropCapture(x, y, w, h, dest) {
    const dpr = window.devicePixelRatio || 1;
    const origScrollY = window.scrollY;
    const hostEl = document.querySelector('#webnote-shadow-host');

    // Create the control card
    const control = document.createElement('div');
    control.className = 'wn-scroll-progress';
    control.innerHTML = `
      <div class="wn-scroll-progress-card">
        <h3 class="wn-scroll-progress-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/><path d="m9 12 3 3 3-3"/><path d="M12 9v6"/></svg>
          ${trh('scroll.title')}
        </h3>
        <div class="wn-scroll-preview-container">
          <div id="wn-scroll-preview-empty" style="color: #94a3b8; font-size: 13px;">${trh('scroll.waiting')}</div>
          <img id="wn-scroll-preview-img" class="wn-scroll-preview-img" style="display: none;" alt="${trh('scroll.preview')}" />
        </div>
        <p class="wn-scroll-stats" id="wn-scroll-stats">${trh('scroll.stats', { count: 0, height: 0 })}</p>
        <div class="wn-scroll-actions">
          <div class="wn-scroll-btn-row">
            <button class="wn-scroll-btn wn-scroll-btn-next" id="wn-scroll-next-btn" disabled>${trh('scroll.next')}</button>
            <button class="wn-scroll-btn wn-scroll-btn-save" id="wn-scroll-save-btn" disabled>${trh('scroll.save')}</button>
          </div>
          <button class="wn-scroll-btn wn-scroll-btn-cancel" id="wn-scroll-cancel-btn">${trh('common.cancel')}</button>
        </div>
      </div>
    `;
    shadowRoot.appendChild(control);

    const nextBtn = control.querySelector('#wn-scroll-next-btn');
    const saveBtn = control.querySelector('#wn-scroll-save-btn');
    const cancelBtn = control.querySelector('#wn-scroll-cancel-btn');
    const statsEl = control.querySelector('#wn-scroll-stats');
    const previewImg = control.querySelector('#wn-scroll-preview-img');
    const emptyLbl = control.querySelector('#wn-scroll-preview-empty');

    const frames = [];
    let accumulatedHeight = 0;
    let lastStitchedDataUrl = null;

    const captureCrop = (cx, cy, cw, ch) => {
      return new Promise(resolve => {
        chrome.runtime.sendMessage({
          action: 'CAPTURE_VISIBLE',
          crop: { x: cx, y: cy, w: cw, h: ch, dpr }
        }, res => {
          resolve(res && res.dataUrl ? res.dataUrl : null);
        });
      });
    };

    const hideControls = () => {
      const drawBar = shadowRoot.querySelector('#webnote-drawbar');
      const sidebar = shadowRoot.querySelector('#webnote-sidebar');
      const recPill = shadowRoot.querySelector('.wn-rec-pill');
      if (drawBar) drawBar.classList.add('wn-hide-during-capture');
      if (sidebar) sidebar.classList.add('wn-hide-during-capture');
      if (recPill) recPill.classList.add('wn-hide-during-capture');
      control.classList.add('wn-hide-during-capture');
    };

    const showControls = () => {
      const drawBar = shadowRoot.querySelector('#webnote-drawbar');
      const sidebar = shadowRoot.querySelector('#webnote-sidebar');
      const recPill = shadowRoot.querySelector('.wn-rec-pill');
      if (drawBar) drawBar.classList.remove('wn-hide-during-capture');
      if (sidebar) sidebar.classList.remove('wn-hide-during-capture');
      if (recPill) recPill.classList.remove('wn-hide-during-capture');
      control.classList.remove('wn-hide-during-capture');
    };

    const updatePreviewAndStats = async () => {
      if (frames.length === 0) return;
      statsEl.textContent = tr('scroll.stats', { count: frames.length, height: accumulatedHeight });

      return new Promise(resolve => {
        chrome.runtime.sendMessage({
          action: 'STITCH_SCREENSHOTS',
          frames,
          totalH: accumulatedHeight,
          viewH: h,
          viewW: w,
          dpr
        }, res => {
          if (res && res.dataUrl) {
            lastStitchedDataUrl = res.dataUrl;
            emptyLbl.style.display = 'none';
            previewImg.src = res.dataUrl;
            previewImg.style.display = 'block';
          }
          resolve();
        });
      });
    };

    // Disable smooth scrolling temporarily
    const originalScrollBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = 'auto';
    const bodyOriginalScrollBehavior = document.body.style.scrollBehavior;
    document.body.style.scrollBehavior = 'auto';

    const checkScrollState = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (window.scrollY >= maxScroll - 1) {
        nextBtn.disabled = true;
        nextBtn.textContent = tr('scroll.end');
      } else {
        nextBtn.disabled = false;
        nextBtn.textContent = tr('scroll.next');
      }
    };

    const captureFirstFrame = async () => {
      hideControls();
      await delay(50);
      const dataUrl = await captureCrop(x, y, w, h);
      showControls();

      if (dataUrl) {
        frames.push({ dataUrl, offsetY: 0 });
        accumulatedHeight += h;
        await updatePreviewAndStats();
        saveBtn.disabled = false;
        checkScrollState();
      } else {
        showWnToast(tr('toast.scrollFirstFail'));
        cleanup();
      }
    };

    const handleNext = async () => {
      nextBtn.disabled = true;
      saveBtn.disabled = true;

      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const nextScrollY = Math.min(window.scrollY + h, maxScroll);
      const actualScrollAmount = nextScrollY - window.scrollY;

      if (actualScrollAmount <= 0) {
        checkScrollState();
        saveBtn.disabled = false;
        return;
      }

      window.scrollTo(0, nextScrollY);
      await delay(500);

      hideControls();
      await delay(50);

      let cropY = y;
      let cropH = h;
      if (actualScrollAmount < h) {
        cropY = y + (h - actualScrollAmount);
        cropH = actualScrollAmount;
      }

      const dataUrl = await captureCrop(x, cropY, w, cropH);
      showControls();

      if (dataUrl) {
        frames.push({ dataUrl, offsetY: accumulatedHeight });
        accumulatedHeight += cropH;
        await updatePreviewAndStats();
      } else {
        showWnToast(tr('toast.scrollNextFail'));
      }

      saveBtn.disabled = false;
      checkScrollState();
    };

    const handleSave = () => {
      if (!lastStitchedDataUrl || frames.length === 0) {
        cleanup();
        return;
      }

      const finalDataUrl = lastStitchedDataUrl;
      cleanup();

      if (dest === 'clipboard') {
        try {
          const parts = finalDataUrl.split(';base64,');
          const contentType = parts[0].split(':')[1];
          const raw = atob(parts[1]);
          const arr = new Uint8Array(raw.length);
          for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
          const blob = new Blob([arr], { type: contentType });
          navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
          showWnToast(tr('toast.scrollCopied'));
        } catch (clipErr) {
          console.error('[WebNote] Clipboard failed:', clipErr);
          downloadDataUrl(finalDataUrl, `webnote-scroll-${Date.now()}.png`);
        }
      } else {
        downloadDataUrl(finalDataUrl, `webnote-scroll-${Date.now()}.png`);
        showWnToast(tr('toast.scrollSaved'));
      }
    };

    const cleanup = () => {
      control.remove();
      document.removeEventListener('keydown', onKeyDown);
      document.documentElement.style.scrollBehavior = originalScrollBehavior;
      document.body.style.scrollBehavior = bodyOriginalScrollBehavior;
      window.scrollTo(0, origScrollY);
    };

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.preventDefault();
        cleanup();
      }
    };
    document.addEventListener('keydown', onKeyDown);

    nextBtn.onclick = handleNext;
    saveBtn.onclick = handleSave;
    cancelBtn.onclick = cleanup;

    captureFirstFrame();
  }

  function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

function downloadDataUrl(dataUrl, filename) {
  chrome.runtime.sendMessage({
    action: 'DOWNLOAD_FILE',
    url: dataUrl,
    filename: filename
  }, res => {
    if (res && !res.success) {
      console.warn('[WebNote] Background download failed, using fallback:', res.error);
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
    }
  });
}

// ── Shared toast used by Video & ScrollSS ──────────────────────────────────
function showWnToast(msg) {
  const t = document.createElement('div');
  t.style.cssText = 'position:fixed;bottom:100px;left:50%;transform:translateX(-50%);background:#1e293b;color:white;padding:12px 24px;border-radius:100px;z-index:2147483647;font-size:14px;box-shadow:0 10px 30px rgba(0,0,0,0.3);white-space:nowrap;';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transition = '0.3s'; setTimeout(() => t.remove(), 300); }, 2500);
}

})();
