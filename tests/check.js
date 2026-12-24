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
  ['Toolbar template: start, placement, layout, shortcut and persistence are applied', code.includes('applyProfileStart()') && code.includes('applyProfilePlacement()') && code.includes('rebuildBar = () =>') && code.includes('function toggleTemplate(') && code.includes('function persistBar()') && code.includes('persist({ toolbarState: out })') && !code.includes('persist({ toolbarState })')],
  ['Dashboard has a collapsible sidebar, the toolbar editor and the shortcuts page', fs.readFileSync('dashboard.html', 'utf8').includes('id="tb-root"') && fs.readFileSync('dashboard.html', 'utf8').includes('id="settings-shortcuts"') && fs.readFileSync('dashboard.js', 'utf8').includes('dashboardUi') && fs.existsSync('toolbar-editor.js') && fs.existsSync('icons.js')],
  ['unlimitedStorage Permission (pictures and videos in notes)', mf.includes('"unlimitedStorage"')],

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
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const stored = {
  default: { orientation: 'vertical', iconColor: '#000000' },
  templates: [
    { id: 'a', name: 'Work', sites: ['example.com', 'www.Example.org'], start: 'minimized', layout: ['notes', 'draw'], picks: { draw: 'rect' }, iconColor: '#FF0000', shortcut: { code: 'KeyT', alt: true, label: 'Alt+T' } },
    { id: 'b', name: 'Docs', sites: ['docs.example.com', 'example.com'], position: 'top-right' },
  ],
};
const data = { toolbarProfiles: stored, bubbleColor: '#22c55e', bubbleOpacity: 55 };
const here = TP.resolve(data, 'www.Example.com');
const sub = TP.resolve(data, 'docs.example.com');
const norm = TP.normalize(stored);
const early = TP.normalize({ sites: { 'a.com': { start: 'open', hiddenGroups: ['undo'] } } });
const unitChecks = [
  ['Toolbar template: defaults equal the old behaviour', same(TP.resolve({}, 'a.com').profile.layout, TP.DEFAULT_LAYOUT) && TP.resolve({}, 'a.com').profile.start === 'auto' && TP.resolve({}, 'a.com').profile.position === 'last' && TP.resolve({}, 'a.com').profile.iconOpacity === 80 && TP.resolve({}, 'a.com').template === null],
  ['Toolbar template: the default takes the popup icon settings, not its own', TP.resolve(data, 'other.org').profile.iconOpacity === 55 && TP.resolve(data, 'other.org').profile.iconColor === '#22c55e' && TP.resolve(data, 'other.org').profile.orientation === 'vertical'],
  ['Toolbar template: a template replaces the default only where it stores something', here.template.id === 'a' && here.profile.start === 'minimized' && here.profile.orientation === 'vertical' && here.profile.iconColor === '#ff0000' && same(here.profile.layout, ['notes', 'draw']) && here.profile.picks.draw === 'rect'],
  ['Toolbar template: a site belongs to one template, a subdomain entry wins over its domain', norm.templates[1].sites.join() === 'docs.example.com' && sub.template.id === 'b' && TP.resolve(data, 'mail.example.com').template.id === 'a' && TP.resolve(data, 'example.org').template.id === 'a'],
  ['Toolbar template: unrelated and bare top-level names do not match', TP.resolve(data, 'notexample.com').template === null && TP.resolve({ toolbarProfiles: { templates: [{ name: 'x', sites: ['com'] }] } }, 'a.com').template === null],
  ['Toolbar template: a template can be forced and is named', TP.resolve(data, 'zzz.net', 'b').template.name === 'Docs' && norm.templates[0].shortcut.label === 'Alt+T' && TP.resolve(data, 'zzz.net', 'missing').template === null],
  ['Toolbar template: invalid stored values are dropped', same(TP.clean({ start: 'x', position: 'middle', orientation: 5, iconColor: 'red', iconOpacity: 3, layout: ['nope', 'undo', 'undo', 'sep', 'sep'], picks: { draw: 'nope', color: 'x' } }).layout, ['undo']) && same(TP.clean({ picks: { draw: 'nope' } }).picks, {}) && same(TP.clean('x'), {}) && !('start' in TP.clean({ start: 'x' }))],
  ['Toolbar template: a group keeps at least one function', same(TP.clean({ hiddenItems: { draw: TP.groupItems('draw').map((i) => i.id) } }).hiddenItems, {}) && TP.clean({ hiddenItems: { draw: ['line'] } }).hiddenItems.draw[0] === 'line'],
  ['Toolbar template: sites of the first early version become templates', early.templates.length === 1 && early.templates[0].sites[0] === 'a.com' && early.templates[0].start === 'open' && !early.templates[0].layout.includes('undo')],
  ['Toolbar template: a site moves between templates and back to the default', TP.assignSite(norm, 'Example.org', 'b').templates[1].sites.includes('example.org') && !TP.assignSite(norm, 'example.org', 'b').templates[0].sites.includes('example.org') && TP.assignSite(norm, 'example.org', null).templates.every((t) => !t.sites.includes('example.org'))],
  ['Toolbar template: start positions sit at the margin and are centered', same(TP.place('top-left', 100, 40, 1000, 800), { x: 24, y: 24 }) && same(TP.place('bottom-right', 100, 40, 1000, 800), { x: 876, y: 736 }) && same(TP.place('top-center', 100, 40, 1000, 800), { x: 450, y: 24 }) && same(TP.place('middle-left', 40, 300, 1000, 800), { x: 24, y: 250 }) && TP.place('last', 1, 1, 1, 1) === null && TP.place('x', 1, 1, 1, 1) === null],
  ['Toolbar template: the toolbar always fits a window smaller than itself', same(TP.place('bottom-right', 500, 60, 300, 200), { x: 0, y: 116 })],
  ['Toolbar template: the bar markup follows the layout and the preferred function', (() => { const m = TP.markup(here.profile, { menus: false, prefer: (g) => [here.profile.picks[g]] }); return m.includes('data-tool="rect"') && !m.includes('data-slot="capture"') && m.includes('data-slot="window"'); })()],
  ['Shortcuts: stickers, colors, orientation and clear page can get one; ids and defaults are unique', ['sticker', 'nextColor', 'orientation', 'clearPage'].every((id) => SC.ACTIONS.some((a) => a.id === id)) && new Set(SC.ACTIONS.map((a) => a.id)).size === SC.ACTIONS.length && typeof SC.hits === 'function'],
  ['Every toolbar item with a shortcut target has an action in shortcuts.js', TP.SLOT_IDS.every((id) => true) && TP.GROUP_IDS.every((g) => TP.groupItems(g).every((i) => !i.sc || SC.ACTIONS.some((a) => a.id === i.sc)))],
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
