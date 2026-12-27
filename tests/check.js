const fs = require('fs');
const code = fs.readFileSync('content.js', 'utf8');
const css  = fs.readFileSync('content.css', 'utf8');
const bg   = fs.readFileSync('background.js', 'utf8');
const mf   = fs.readFileSync('manifest.json', 'utf8');

const checks = [
  // Formatting: mousedown to preserve selection
  ['Format buttons use onmousedown (no focus loss)',   code.includes("'.b-btn').onmousedown") && code.includes("preventDefault")],
  ['savedRange stores the selection from contenteditable',  code.includes('savedRange = range.cloneRange()')],
  ['applyFormatRange has surround + extractContents fallback', code.includes('surroundContents') && code.includes('extractContents')],

  // Pin system
  ['Pin stores pageX/pageY (absolute page coordinates)',   code.includes('note.pageX') && code.includes('note.pageY')],
  ['scrollX/scrollY calculation when pinning',                   code.includes('note.pageX - scrollX') && code.includes('note.pageY - scrollY')],
  ['updatePinnedPositions registered as scroll listener',    code.includes('updatePinnedPositions') && code.includes("addEventListener('scroll'")],
  ['Drag updates pageX when pinned',                    code.includes('note.pageX = nx + scrollX')],

  // Website Highlights
  ['Right-click stores lastPageRange',                      code.includes('lastPageRange = sel.getRangeAt(0).cloneRange()')],
  ['addHighlight uses applyHighlightRange (direct range)',   code.includes('applyHighlightRange(lastPageRange')],
  ['paintHighlight fallback via TreeWalker',                   code.includes('TreeWalker') && code.includes('paintHighlight')],
  ['Highlight is removed on click',                       code.includes('removeHighlight') && code.includes('replaceWith')],
  ['Highlights are restored on page load',    code.includes('restoreHighlights') && code.includes('setTimeout')],

  // Dark mode entfernt
  ['dk-btn (dark mode button) is gone',           !code.includes('dk-btn')],
  ['.webnote-sticky.dark is gone from the CSS',                   !css.includes('.webnote-sticky.dark')],

  // Visual: Pinned ring
  ['.webnote-sticky.pinned ring shadow in the CSS',                css.includes('.webnote-sticky.pinned')],

  // Modes
  ['Old compact notes are shown at full size',              code.includes("['full', 'icon'].includes(note.displayMode)")],
  ['m-icon shows the floating note icon',                   css.includes('.webnote-sticky.m-icon .note-float-icon')],

  // Tags
  ['Tags stored in note.tags and rendered',              code.includes('note.tags.push')],
  ['Tags shown in the sidebar',                                code.includes('sb-tag')],

  // Sidebar
  ['Sidebar search filters results',                         code.includes('sb-search') && code.includes('updateSidebarList(e.target.value')],

  // Duplicate
  ['Duplicate copies all note properties',                 code.includes('JSON.parse(JSON.stringify(note))')],

  // Badge
  ['Badge updated via message to background',           code.includes("action: 'UPDATE_BADGE'")],
  ['background.js handles UPDATE_BADGE',                     bg.includes('UPDATE_BADGE')],
  ['Badge updated on tab switch',                      bg.includes('tabs.onActivated')],

  // Context menu
  ['Context menu: highlight text entry present',                    bg.includes('add-highlight')],
  ['Context menu: create note entry present',                   bg.includes('add-note')],

  // Comments, rich notes, printing
  ['Comment context menu entry present',                    bg.includes('add-comment') && code.includes("msg.action === 'ADD_COMMENT'")],
  ['Comments, print and media scripts load before content.js', /"effects\.js", "icons\.js", "richtext\.js", "comments\.js", "print\.js", "drawpad\.js", "shortcuts\.js", "toolbar\.js", "content\.js"/.test(mf)],
  ['Comment text is escaped before Markdown is applied',    fs.readFileSync('richtext.js', 'utf8').includes('inlineMarkdown(escapeHtml(')],
  ['Note bodies are sanitized on render and saved without media data', code.includes('Rich.sanitizeNoteHtml(note.content)') && code.includes('Rich.serialize(nb)')],
  ['Printing adds comments and notes before and removes them after', fs.readFileSync('print.js', 'utf8').includes("'beforeprint'") && fs.readFileSync('print.js', 'utf8').includes("'afterprint'")],
  ['Comment mode in the toolbar opens the editor on a selection', code.includes("activeTool !== 'comment'") && fs.readFileSync('toolbar.js', 'utf8').includes("tool: 'comment'")],
  ['Every toolbar function can get a shortcut (shortcuts.js)', fs.readFileSync('shortcuts.js', 'utf8').includes("id: 'shot'") && code.includes('Shortcuts.match(e, shortcutMap)') && /"drawpad\.js", "shortcuts\.js", "toolbar\.js", "content\.js"/.test(mf)],
  ['Toolbar profiles load before content.js and in the popup', /"shortcuts\.js", "toolbar\.js", "content\.js"/.test(mf) && fs.readFileSync('popup.js', 'utf8').split("'toolbar.js', 'content.js'").length === 3 && fs.readFileSync('popup.html', 'utf8').includes('src="toolbar.js"')],
  ['Toolbar template: start, placement, layout, shortcut and persistence are applied', code.includes('applyProfileStart()') && code.includes('applyProfilePlacement()') && code.includes('rebuildBar = () =>') && code.includes('function toggleTemplate(') && fs.readFileSync('toolbar-editor.js', 'utf8').includes('function save()') && code.includes('function persistBar()') && code.includes('persist({ toolbarState: out })') && !code.includes('persist({ toolbarState })')],
  ['Dashboard has a collapsible sidebar, the toolbar editor and the shortcuts page', fs.readFileSync('dashboard.html', 'utf8').includes('id="tb-root"') && fs.readFileSync('dashboard.html', 'utf8').includes('id="settings-shortcuts"') && fs.readFileSync('dashboard.js', 'utf8').includes('dashboardUi') && fs.existsSync('toolbar-editor.js') && fs.existsSync('icons.js')],
  ['unlimitedStorage Permission (pictures and videos in notes)', mf.includes('"unlimitedStorage"')],

  // Categories
  ['categories.js loads before content.js and in the dashboard', /"i18n\.js", "categories\.js"/.test(mf) && fs.readFileSync('dashboard.html', 'utf8').includes('src="categories.js"')],
  ['Notes can be assigned to a category on the page and grouped by it', code.includes("sidebarGroup === 'category'") && code.includes("q('.cat-sel').onchange") && code.includes('syncCategories')],
  ['Dashboard filters, groups and manages categories, and backs them up', fs.readFileSync('dashboard.js', 'utf8').includes('function deleteCategory') && fs.readFileSync('dashboard.js', 'utf8').includes("categoryFilter") && fs.readFileSync('dashboard.js', 'utf8').includes('categories: Cats.sanitize(data.categories)')],

  // Focus mode and note opacity
  ['Focus mode has its own button, drag strip and exit button', code.includes('class="icon-btn focus-btn"') && code.includes('class="focus-drag-strip"') && code.includes('class="focus-exit-btn"') && code.includes("drag(el, note, q('.focus-drag-strip'))")],
  ['Focus mode is stored per note and forces the full layout', code.includes('focusMode: opts.focusMode === true') && code.includes("if (typeof note.focusMode !== 'boolean') note.focusMode = false") && code.includes("if (enabled) note.displayMode = 'full'")],
  ['Focus mode hides the editor chrome and keeps a 14px drag strip and a fade-in exit button', ['.webnote-sticky.focus-mode:not(.m-icon) .nh', '.webnote-sticky.focus-mode:not(.m-icon) .fmt-bar', '.webnote-sticky.focus-mode:not(.m-icon) .tags-row', '.webnote-sticky.focus-mode:not(.m-icon) .nb-wrap', '.webnote-sticky.focus-mode:not(.m-icon) .focus-drag-strip {', 'height: 14px;', '.webnote-sticky.focus-mode:not(.m-icon):hover .focus-exit-btn', '.webnote-sticky.focus-mode:not(.m-icon):focus-within .focus-exit-btn'].every((s) => css.includes(s)) && /\.focus-exit-btn\s*\{[^}]*opacity:\s*0;/.test(css)],
  ['Focus mode has a smaller minimum width and focuses the body when entered or jumped to', code.includes('Math.max(note.focusMode ? 160 : 200') && code.includes("if (enabled) q('.nb').focus()") && code.includes("note.focusMode ? el.querySelector('.nb') : el.querySelector('.t-inp')")],
  ['Icon mode hides the focus controls', /\.webnote-sticky\.m-icon \.focus-drag-strip,\s*\.webnote-sticky\.m-icon \.focus-exit-btn/.test(css)],
  ['Opacity is stored as 0..1 or null and cleaned when loading', code.includes("note.opacity = normalizeOpacity(note.opacity)") && /Number\.isFinite\(opacity\) && opacity >= 0 && opacity <= 1 \? opacity : null/.test(code) && code.includes('opacity: null,')],
  ['Opacity slider keeps the stored value unset until the user moves it', code.includes('type="range" min="0" max="100" step="1"') && code.includes('note.opacity = Number(opacityInput.value) / 100') && !code.includes('note.opacity = Number.isFinite(note.opacity) ? note.opacity :')],
  ['Opacity applies rgba and a dynamic blur, plain layout is untouched at 1% or less', code.includes('function hexToRgba(') && code.includes("hexToRgba(note.color || '#ffffff', op)") && code.includes('Math.round(op * 20)') && code.includes('if (op <= 0.01)') && code.includes("note.displayMode === 'full' && Number.isFinite(note.opacity)")],
  ['Changing the color updates the default opacity shown, unless the user set one', code.includes('const syncOpacityDisplay = () =>') && code.includes('if (Number.isFinite(note.opacity)) return;') && code.includes('const pct = note.color ? 100 : 72;')],
  ['Dashboard backup import cleans focusMode and opacity', /typeof note\.focusMode !== 'boolean'\) delete note\.focusMode/.test(fs.readFileSync('dashboard.js', 'utf8')) && /typeof note\.opacity !== 'number'[^\n]*delete note\.opacity/.test(fs.readFileSync('dashboard.js', 'utf8'))],
  ['Focus mode strings exist in English and German', ['note.opacity', 'note.focus', 'note.exitFocus', 'note.moveFocus', 'shortcut.newFocusedNote'].every((k) => fs.readFileSync('i18n.js', 'utf8').split(`'${k}':`).length === 3)],

  // Manifest
  ['Popup version placeholder matches the manifest',        fs.readFileSync('popup.html', 'utf8').includes(`>v${JSON.parse(mf).version}<`)],
  ['contextMenus Permission',                                   mf.includes('"contextMenus"')],
  ['storage Permission',                                       mf.includes('"storage"')],
];


// ── Toolbar templates (toolbar.js): behaviour ───────────────────────────
const load = (file, globals) => { const g = { ...globals }; new Function('self', fs.readFileSync(file, 'utf8'))(g); return g; };
const WNEffects = new Function(fs.readFileSync('effects.js', 'utf8') + ';return WNEffects;')();
const TP = load('toolbar.js', { WNEffects, WebNoteIcons: new Proxy({}, { get: () => '<svg></svg>' }) }).WebNoteToolbar;
const SC = load('shortcuts.js', {}).WebNoteShortcuts;
const IC = load('icons.js', {}).WebNoteIcons;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const stored = {
  default: { orientation: 'vertical', iconColor: '#000000' },
  templates: [
    { id: 'a', name: 'Work', sites: ['example.com', 'www.Example.org'], start: 'minimized', bar: ['cursor', { items: ['draw', 'rect'], pick: 'rect' }, 'new'], iconColor: '#FF0000', shortcut: { code: 'KeyT', alt: true, label: 'Alt+T' } },
    { id: 'b', name: 'Docs', sites: ['docs.example.com', 'example.com'], position: 'top-right' },
  ],
};
const data = { toolbarProfiles: stored, bubbleColor: '#22c55e', bubbleOpacity: 55 };
const here = TP.resolve(data, 'www.Example.com');
const sub = TP.resolve(data, 'docs.example.com');
const norm = TP.normalize(stored);
const def = TP.resolve({}, 'a.com');
const groups = (bar) => bar.filter((p) => typeof p === 'object');
const old = TP.clean({ layout: ['notes', 'sep', 'cursor', 'draw', 'undo'], picks: { draw: 'rect', window: 'hide' }, hiddenItems: { draw: ['blur'] } }).bar;
const early = TP.normalize({ sites: { 'a.com': { start: 'open', hiddenGroups: ['undo'] } } });
const unitChecks = [
  ['Toolbar template: the default bar equals the old toolbar', same(def.profile.bar, TP.cleanBar(TP.defaultBar())) && same(def.profile.bar.filter((p) => typeof p === 'string'), ['sep', 'cursor', 'highlight', 'comment', 'color', 'sep', 'undo', 'redo', 'sep', 'sep']) && groups(def.profile.bar).map((g) => TP.pickIn(g).id).join() === 'new,draw,star,eraser,shot,min' && def.profile.start === 'auto' && def.profile.position === 'last' && def.profile.iconOpacity === 80 && def.template === null],
  ['Toolbar template: the default takes the popup icon settings, not its own', TP.resolve(data, 'other.org').profile.iconOpacity === 55 && TP.resolve(data, 'other.org').profile.iconColor === '#22c55e' && TP.resolve(data, 'other.org').profile.orientation === 'vertical'],
  ['Toolbar template: a template replaces the default only where it stores something', here.template.id === 'a' && here.profile.start === 'minimized' && here.profile.orientation === 'vertical' && here.profile.iconColor === '#ff0000' && same(here.profile.bar, ['cursor', { items: ['draw', 'rect'], pick: 'rect' }, 'new']) && sub.profile.bar.length === def.profile.bar.length],
  ['Toolbar template: a site belongs to one template, a subdomain entry wins over its domain', norm.templates[1].sites.join() === 'docs.example.com' && sub.template.id === 'b' && TP.resolve(data, 'mail.example.com').template.id === 'a' && TP.resolve(data, 'example.org').template.id === 'a'],
  ['Toolbar template: unrelated and bare top-level names do not match', TP.resolve(data, 'notexample.com').template === null && TP.resolve({ toolbarProfiles: { templates: [{ name: 'x', sites: ['com'] }] } }, 'a.com').template === null],
  ['Toolbar template: a template can be forced and is named', TP.resolve(data, 'zzz.net', 'b').template.name === 'Docs' && norm.templates[0].shortcut.label === 'Alt+T' && TP.resolve(data, 'zzz.net', 'missing').template === null],
  ['Toolbar template: invalid stored values are dropped', same(TP.clean({ start: 'x', position: 'middle', orientation: 5, iconColor: 'red', iconOpacity: 3 }), {}) && same(TP.clean('x'), {}) && same(TP.cleanBar(['sep', 'nope', 'undo', 'sep', 'sep', 'undo', { items: ['redo', 'nope', 'undo'], pick: 'nope' }, { items: [] }, null, 5, 'sep']), ['undo', 'sep', 'redo'])],
  ['Toolbar template: every function can stand alone or share a button with any other', same(TP.cleanBar(['min', { items: ['hide', 'star', 'color-red'], pick: 'star' }, 'orient', 'rocket']), ['min', { items: ['hide', 'star', 'color-red'], pick: 'star' }, 'orient', 'rocket']) && same(TP.cleanBar([{ items: ['color', 'undo'] }]), ['undo', 'color'])],
  ['Toolbar template: settings with fixed groups are carried over', same(old, [{ items: ['new', 'list'] }, 'sep', 'cursor', { items: ['draw', 'rect', 'ellipse', 'line', 'arrow', 'redact'], pick: 'rect' }, 'undo', 'sep', { items: ['min', 'orient', 'hide'], pick: 'hide' }])],
  ['Toolbar template: sites of the first early version become templates', early.templates.length === 1 && early.templates[0].sites[0] === 'a.com' && early.templates[0].start === 'open' && !early.templates[0].bar.includes('undo') && !early.templates[0].bar.includes('redo')],
  ['Toolbar template: a site moves between templates and back to the default', TP.assignSite(norm, 'Example.org', 'b').templates[1].sites.includes('example.org') && !TP.assignSite(norm, 'example.org', 'b').templates[0].sites.includes('example.org') && TP.assignSite(norm, 'example.org', null).templates.every((t) => !t.sites.includes('example.org'))],
  ['Toolbar template: start positions sit at the margin and are centered', same(TP.place('top-left', 100, 40, 1000, 800), { x: 24, y: 24 }) && same(TP.place('bottom-right', 100, 40, 1000, 800), { x: 876, y: 736 }) && same(TP.place('top-center', 100, 40, 1000, 800), { x: 450, y: 24 }) && same(TP.place('middle-left', 40, 300, 1000, 800), { x: 24, y: 250 }) && TP.place('last', 1, 1, 1, 1) === null && TP.place('x', 1, 1, 1, 1) === null],
  ['Toolbar template: the toolbar always fits a window smaller than itself', same(TP.place('bottom-right', 500, 60, 300, 200), { x: 0, y: 116 })],
  ['Toolbar template: the bar shows the default function of each button', (() => { const m = TP.markup(here.profile, { menus: false }); return m.includes('data-current="rect"') && !m.includes('data-item="min"') && m.includes('data-item="new"'); })()],
  ['Shortcuts: stickers, colors, orientation and clear page can get one; ids and defaults are unique', ['sticker', 'nextColor', 'orientation', 'clearPage'].every((id) => SC.ACTIONS.some((a) => a.id === id)) && new Set(SC.ACTIONS.map((a) => a.id)).size === SC.ACTIONS.length && typeof SC.hits === 'function'],
  ['Every toolbar function with a shortcut target has an action in shortcuts.js', TP.allItems().every((i) => !i.sc || SC.ACTIONS.some((a) => a.id === i.sc)) && new Set(TP.allItems().map((i) => i.id)).size === TP.allItems().length],
  ['Shortcuts: a focused note can be created at the pointer with Alt+Shift+Q and disabled again', SC.ACTIONS.some((a) => a.id === 'newFocusedNote' && a.group === 'shortcut.groupNotes') && SC.resolve().newFocusedNote?.label === 'Alt+Shift+Q' && SC.match({ code: 'KeyQ', altKey: true, ctrlKey: false, shiftKey: true, metaKey: false }, SC.resolve()) === 'newFocusedNote' && SC.resolve({ shortcuts: { newFocusedNote: null } }).newFocusedNote === null && SC.conflict(SC.resolve(), 'newFocusedNote', SC.resolve().newFocusedNote) === null],
  ['Icons: focus and exit focus are their own drawings, not the target icon', typeof IC.focus === 'string' && typeof IC.focusExit === 'string' && IC.focus !== IC.target && IC.focus !== IC.focusExit && IC.focus.includes('<svg') && IC.focusExit.includes('<svg')],
];
unitChecks.forEach(([name, result]) => { checks.push([name, result]); });

let pass = 0, fail = 0;
const failed = [];
checks.forEach(([name, result]) => {
  const icon = result ? 'PASS' : 'FAIL';
  if (!result) failed.push(name);
  console.log((result ? '[+]' : '[x]') + ' ' + icon + ' - ' + name);
  result ? pass++ : fail++;
});

console.log('\n' + '='.repeat(60));
console.log('Result: ' + pass + '/' + (pass+fail) + ' passed');
if (failed.length) {
  console.log('\nFailed checks:');
  failed.forEach(f => console.log('  - ' + f));
}
