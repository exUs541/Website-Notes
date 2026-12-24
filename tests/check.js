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
  ['Comments, print and media scripts load before content.js', /"richtext\.js", "comments\.js", "print\.js", "drawpad\.js", "shortcuts\.js", "toolbar\.js", "content\.js"/.test(mf)],
  ['Comment text is escaped before Markdown is applied',    fs.readFileSync('richtext.js', 'utf8').includes('inlineMarkdown(escapeHtml(')],
  ['Note bodies are sanitized on render and saved without media data', code.includes('Rich.sanitizeNoteHtml(note.content)') && code.includes('Rich.serialize(nb)')],
  ['Printing adds comments and notes before and removes them after', fs.readFileSync('print.js', 'utf8').includes("'beforeprint'") && fs.readFileSync('print.js', 'utf8').includes("'afterprint'")],
  ['Comment mode in the toolbar opens the editor on a selection', code.includes("activeTool !== 'comment'") && code.includes("direct('comment'")],
  ['Every toolbar function can get a shortcut (shortcuts.js)', fs.readFileSync('shortcuts.js', 'utf8').includes("id: 'shot'") && code.includes('Shortcuts.match(e, shortcutMap)') && /"drawpad\.js", "shortcuts\.js", "toolbar\.js", "content\.js"/.test(mf)],
  ['Toolbar profiles load before content.js and popup injection', /"shortcuts\.js", "toolbar\.js", "content\.js"/.test(mf) && fs.readFileSync('popup.js', 'utf8').split("'toolbar.js', 'content.js'").length === 3],
  ['Toolbar profile: start, placement, parts and persistence are applied', code.includes('applyProfileStart()') && code.includes('applyProfilePlacement()') && code.includes('applyBarParts()') && code.includes('function persistBar()') && !code.includes('persist({ toolbarState })')],
  ['Dashboard edits the default and per-site toolbar profiles', fs.readFileSync('dashboard.js', 'utf8').includes('saveToolbarField') && fs.readFileSync('dashboard.html', 'utf8').includes('id="toolbar-settings"')],
  ['unlimitedStorage Permission (pictures and videos in notes)', mf.includes('"unlimitedStorage"')],

  // Manifest
  ['Popup version placeholder matches the manifest',        fs.readFileSync('popup.html', 'utf8').includes(`>v${JSON.parse(mf).version}<`)],
  ['contextMenus Permission',                                   mf.includes('"contextMenus"')],
  ['storage Permission',                                       mf.includes('"storage"')],
];


// ── Toolbar profiles (toolbar.js): behaviour ────────────────────────────
const TP = (() => { const g = {}; new Function('self', fs.readFileSync('toolbar.js', 'utf8'))(g); return g.WebNoteToolbar; })();
const SC = (() => { const g = {}; new Function('self', fs.readFileSync('shortcuts.js', 'utf8'))(g); return g.WebNoteShortcuts; })();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sites = { 'example.com': { start: 'minimized', hiddenGroups: ['capture', 'sticker'], iconColor: '#FF0000' }, 'docs.example.com': { position: 'top-right' } };
const data = { toolbarProfiles: { default: { orientation: 'vertical', iconColor: '#000000' }, sites }, bubbleColor: '#22c55e', bubbleOpacity: 55 };
const here = TP.resolve(data, 'www.Example.com');
const sub = TP.resolve(data, 'docs.example.com');
const unitChecks = [
  ['Toolbar profile: defaults equal the old behaviour', same(TP.resolve({}, 'a.com').profile, { start: 'auto', position: 'last', orientation: 'last', hiddenGroups: [], iconColor: '#6366f1', iconOpacity: 80 })],
  ['Toolbar profile: the default takes the popup icon settings, not its own', here.profile.iconOpacity === 55 && TP.resolve(data, 'other.org').profile.iconColor === '#22c55e'],
  ['Toolbar profile: a site overrides only what it stores', here.site === 'example.com' && here.profile.start === 'minimized' && here.profile.orientation === 'vertical' && here.profile.iconColor === '#ff0000' && same(here.profile.hiddenGroups, ['sticker', 'capture'])],
  ['Toolbar profile: a subdomain entry wins over its domain, subdomains of a domain inherit it', sub.site === 'docs.example.com' && sub.profile.start === 'auto' && TP.resolve(data, 'mail.example.com').site === 'example.com'],
  ['Toolbar profile: unrelated and bare top-level names do not match', TP.resolve(data, 'notexample.com').site === null && TP.resolve({ toolbarProfiles: { sites: { com: { start: 'open' } } } }, 'a.com').site === null],
  ['Toolbar profile: invalid stored values are dropped', same(TP.clean({ start: 'x', position: 'middle', orientation: 5, hiddenGroups: ['nope', 'undo'], iconColor: 'red', iconOpacity: 3 }), { hiddenGroups: ['undo'] }) && same(TP.clean('x'), {})],
  ['Toolbar profile: start positions sit at the margin and are centered', same(TP.place('top-left', 100, 40, 1000, 800), { x: 24, y: 24 }) && same(TP.place('bottom-right', 100, 40, 1000, 800), { x: 876, y: 736 }) && same(TP.place('top-center', 100, 40, 1000, 800), { x: 450, y: 24 }) && same(TP.place('middle-left', 40, 300, 1000, 800), { x: 24, y: 250 }) && TP.place('last', 1, 1, 1, 1) === null && TP.place('x', 1, 1, 1, 1) === null],
  ['Toolbar profile: the toolbar always fits a window smaller than itself', same(TP.place('bottom-right', 500, 60, 300, 200), { x: 0, y: 116 })],
  ['Shortcuts: stickers, colors, orientation and clear page can get one; ids and defaults are unique', ['sticker', 'nextColor', 'orientation', 'clearPage'].every((id) => SC.ACTIONS.some((a) => a.id === id)) && new Set(SC.ACTIONS.map((a) => a.id)).size === SC.ACTIONS.length],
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
