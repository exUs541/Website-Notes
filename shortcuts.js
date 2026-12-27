// shortcuts.js - keyboard shortcuts of WebNote
//
// Every function of the toolbar can get a key combination of its own, chosen in the dashboard
// (Settings > Keyboard shortcuts). Shared by the content script, which listens for the keys, and the
// dashboard, which records them.
//
// Storage:
//   `toolbarShortcut`  the show/hide toolbar shortcut (the popup sets it too); undefined = default
//   `shortcuts`        { actionId: shortcut | null } for all other functions;
//                      a missing id = the default of the action, null = no shortcut on purpose
// A shortcut is { code, alt, ctrl, shift, meta, label } (`code` = KeyboardEvent.code).
(function (root) {
  'use strict';
  if (root.WebNoteShortcuts) return;

  const combo = (code, label, mods = {}) => ({ code, alt: false, ctrl: false, shift: false, meta: false, label, ...mods });

  // `key` is the i18n key of the name, `tool` the drawing tool it switches to (see content.js).
  const ACTIONS = [
    { id: 'toggleToolbar', group: 'shortcut.groupGeneral', key: 'popup.toggleToolbar', def: combo('KeyW', 'Alt+W', { alt: true }) },
    { id: 'minimize', group: 'shortcut.groupGeneral', key: 'toolbar.minimize' },
    { id: 'orientation', group: 'shortcut.groupGeneral', key: 'toolbar.orientation' },
    { id: 'newNote', group: 'shortcut.groupNotes', key: 'toolbar.newNote' },
    { id: 'newFocusedNote', group: 'shortcut.groupNotes', key: 'shortcut.newFocusedNote', def: combo('KeyQ', 'Alt+Shift+Q', { alt: true, shift: true }) },
    { id: 'notesList', group: 'shortcut.groupNotes', key: 'toolbar.allNotes' },
    { id: 'addComment', group: 'shortcut.groupSelection', key: 'shortcut.addComment', def: combo('KeyC', 'Alt+Shift+C', { alt: true, shift: true }) },
    { id: 'addHighlight', group: 'shortcut.groupSelection', key: 'shortcut.addHighlight' },
    { id: 'cursor', group: 'shortcut.groupTools', key: 'toolbar.cursor', tool: 'cursor' },
    { id: 'comment', group: 'shortcut.groupTools', key: 'toolbar.comment', tool: 'comment', def: combo('KeyC', 'Alt+C', { alt: true }) },
    { id: 'highlight', group: 'shortcut.groupTools', key: 'toolbar.highlight', tool: 'highlight' },
    { id: 'draw', group: 'shortcut.groupTools', key: 'toolbar.draw', tool: 'draw' },
    { id: 'rect', group: 'shortcut.groupTools', key: 'toolbar.rect', tool: 'rect' },
    { id: 'ellipse', group: 'shortcut.groupTools', key: 'toolbar.circle', tool: 'ellipse' },
    { id: 'line', group: 'shortcut.groupTools', key: 'toolbar.line', tool: 'line' },
    { id: 'arrow', group: 'shortcut.groupTools', key: 'toolbar.arrow', tool: 'arrow' },
    { id: 'blur', group: 'shortcut.groupTools', key: 'toolbar.blur', tool: 'censor-glass' },
    { id: 'redact', group: 'shortcut.groupTools', key: 'toolbar.redact', tool: 'censor-solid' },
    { id: 'sticker', group: 'shortcut.groupTools', key: 'shortcut.sticker' },
    { id: 'nextColor', group: 'shortcut.groupTools', key: 'shortcut.nextColor' },
    { id: 'eraser', group: 'shortcut.groupTools', key: 'toolbar.eraser', tool: 'eraser' },
    { id: 'undo', group: 'shortcut.groupEdit', key: 'toolbar.undo' },
    { id: 'redo', group: 'shortcut.groupEdit', key: 'toolbar.redo' },
    { id: 'clearPage', group: 'shortcut.groupEdit', key: 'toolbar.clearAll' },
    { id: 'shot', group: 'shortcut.groupCapture', key: 'toolbar.screenshot' },
    { id: 'full', group: 'shortcut.groupCapture', key: 'toolbar.fullPage' },
    { id: 'crop', group: 'shortcut.groupCapture', key: 'toolbar.scrollCrop' },
    { id: 'video', group: 'shortcut.groupCapture', key: 'toolbar.video' },
  ];

  const MODIFIER_KEYS = ['Control', 'Alt', 'AltGraph', 'Shift', 'Meta'];

  function keyName(e) {
    if (/^Key[A-Z]$/.test(e.code)) return /^\p{L}$/u.test(e.key) ? e.key.toUpperCase() : e.code.slice(3);
    if (/^Digit\d$/.test(e.code)) return e.code.slice(5);
    return e.code;
  }

  // The combination of a key press, or why it cannot be one: 'modifier' (only Ctrl/Alt/Shift/Win so far)
  // or 'needsModifier' (a plain key would fire while typing).
  function fromEvent(e) {
    if (MODIFIER_KEYS.includes(e.key)) return 'modifier';
    if (!e.altKey && !e.ctrlKey && !e.metaKey && !/^F\d+$/.test(e.code)) return 'needsModifier';
    const label = [e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift', e.metaKey && 'Win', keyName(e)].filter(Boolean).join('+');
    return { code: e.code, alt: e.altKey, ctrl: e.ctrlKey, shift: e.shiftKey, meta: e.metaKey, label };
  }

  const same = (a, b) => Boolean(a && b) && a.code === b.code && a.alt === b.alt && a.ctrl === b.ctrl && a.shift === b.shift && a.meta === b.meta;
  const hits = (e, sc) => Boolean(sc) && e.code === sc.code && e.altKey === sc.alt && e.ctrlKey === sc.ctrl && e.shiftKey === sc.shift && e.metaKey === sc.meta;

  // All shortcuts in effect: { actionId: shortcut | null }. `data` = the stored values.
  function resolve(data = {}) {
    const stored = data.shortcuts && typeof data.shortcuts === 'object' ? data.shortcuts : {};
    const map = {};
    for (const a of ACTIONS) {
      if (a.id === 'toggleToolbar') map[a.id] = data.toolbarShortcut === undefined ? a.def : data.toolbarShortcut;
      else map[a.id] = stored[a.id] === undefined ? (a.def || null) : stored[a.id];
    }
    return map;
  }

  // The action a key press triggers, or null.
  function match(e, map) {
    for (const a of ACTIONS) if (hits(e, map[a.id])) return a.id;
    return null;
  }

  // Another action that already uses `sc`, or null.
  function conflict(map, id, sc) {
    const other = ACTIONS.find((a) => a.id !== id && same(map[a.id], sc));
    return other ? other.id : null;
  }

  root.WebNoteShortcuts = { ACTIONS, fromEvent, resolve, match, conflict, same, hits };
})(typeof self !== 'undefined' ? self : globalThis);
