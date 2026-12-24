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
  ['Comments, print and media scripts load before content.js', /"richtext\.js", "comments\.js", "print\.js", "drawpad\.js", "shortcuts\.js", "content\.js"/.test(mf)],
  ['Comment text is escaped before Markdown is applied',    fs.readFileSync('richtext.js', 'utf8').includes('inlineMarkdown(escapeHtml(')],
  ['Note bodies are sanitized on render and saved without media data', code.includes('Rich.sanitizeNoteHtml(note.content)') && code.includes('Rich.serialize(nb)')],
  ['Printing adds comments and notes before and removes them after', fs.readFileSync('print.js', 'utf8').includes("'beforeprint'") && fs.readFileSync('print.js', 'utf8').includes("'afterprint'")],
  ['Comment mode in the toolbar opens the editor on a selection', code.includes("activeTool !== 'comment'") && code.includes("direct('comment'")],
  ['Every toolbar function can get a shortcut (shortcuts.js)', fs.readFileSync('shortcuts.js', 'utf8').includes("id: 'shot'") && code.includes('Shortcuts.match(e, shortcutMap)') && /"drawpad\.js", "shortcuts\.js", "content\.js"/.test(mf)],
  ['unlimitedStorage Permission (pictures and videos in notes)', mf.includes('"unlimitedStorage"')],

  // Categories
  ['categories.js loads before content.js and in the dashboard', /"i18n\.js", "categories\.js"/.test(mf) && fs.readFileSync('dashboard.html', 'utf8').includes('src="categories.js"')],
  ['Notes can be assigned to a category on the page and grouped by it', code.includes("sidebarGroup === 'category'") && code.includes("q('.cat-sel').onchange") && code.includes('syncCategories')],
  ['Dashboard filters, groups and manages categories, and backs them up', fs.readFileSync('dashboard.js', 'utf8').includes('function deleteCategory') && fs.readFileSync('dashboard.js', 'utf8').includes("categoryFilter") && fs.readFileSync('dashboard.js', 'utf8').includes('categories: Cats.sanitize(data.categories)')],

  // Manifest
  ['Popup version placeholder matches the manifest',        fs.readFileSync('popup.html', 'utf8').includes(`>v${JSON.parse(mf).version}<`)],
  ['contextMenus Permission',                                   mf.includes('"contextMenus"')],
  ['storage Permission',                                       mf.includes('"storage"')],
];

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
