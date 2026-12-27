const I18n = window.WebNoteI18n;
const t = I18n.t;

const Rich = window.WebNoteRich;
const byId = (id) => document.getElementById(id);

// Trash can icon for delete buttons (fixed markup, no user data); the button carries the text as label and tooltip.
const TRASH_ICON = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>';
const Cats = window.WebNoteCategories;
const Toolbar = window.WebNoteToolbar;
const ToolbarEditor = window.WebNoteToolbarEditor;
const ICONS = window.WebNoteIcons;
const UI = window.WebNoteUI;
let notes = [];
let categories = []; // [{ id, name, color }], see categories.js
let categoryFilter = 'all'; // 'all', 'none' (no category) or a category id
let media = {}; // files of the pictures, GIFs, videos and drawings in notes (storage key `media`)
let rules = { hiddenUrls: [] };

async function loadData() {
  const data = await chrome.storage.local.get(['notes', 'rules', 'media', 'categories']);
  notes = data.notes || [];
  categories = Cats.sanitize(data.categories);
  media = data.media || {};
  rules = data.rules || { hiddenUrls: [] };
  renderAll();
}

function renderAll() {
  renderCategories();
  renderNotes();
  renderRules();
}

// Writes carry a stamp: the dashboard skips its own changes, open web pages pick them up.
const WRITER = Math.random().toString(36).slice(2);
let writes = 0;
function store(items) { return chrome.storage.local.set({ ...items, lastWrite: { by: WRITER, n: ++writes } }); }

// ── Navigation, icons and collapsible panels ───────────────────────────────
// What the user left open or closed and the page they were on are remembered (storage `dashboardUi`).
let ui = { collapsed: {}, tab: 'all-notes' };
const saveUi = () => chrome.storage.local.set({ dashboardUi: ui });

// Puts the dashboard icons in their places: <span data-icon="name">.
function fillIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((node) => { node.innerHTML = UI[node.dataset.icon] || ICONS[node.dataset.icon] || ''; });
}

// A section with a title that folds in and out. `body` is its content; the state is saved under `id`.
function makePanel(id, title, iconName, body) {
  const section = document.createElement('section');
  section.className = 'panel';
  section.dataset.panel = id;
  const head = document.createElement('button');
  head.type = 'button';
  head.className = 'panel-head';
  if (iconName) { const i = document.createElement('span'); i.className = 'ico'; i.dataset.icon = iconName; head.appendChild(i); }
  const h = document.createElement('h3');
  h.className = 'group-title';
  h.textContent = title;
  const chev = document.createElement('span');
  chev.className = 'ico chev';
  chev.dataset.icon = 'chevronDown';
  head.append(h, chev);
  const content = document.createElement('div');
  content.className = 'panel-body';
  content.appendChild(body);
  section.append(head, content);
  wirePanel(section);
  fillIcons(section);
  return section;
}

// Makes a panel fold: its first button is the title, `.panel-body` the part that hides.
function wirePanel(section) {
  const head = section.querySelector(':scope > .panel-head');
  const apply = () => {
    const closed = ui.collapsed[section.dataset.panel] === true;
    section.classList.toggle('collapsed', closed);
    head.setAttribute('aria-expanded', String(!closed));
  };
  head.onclick = () => {
    const closed = !(ui.collapsed[section.dataset.panel] === true);
    if (closed) ui.collapsed[section.dataset.panel] = true; else delete ui.collapsed[section.dataset.panel];
    apply();
    saveUi();
  };
  apply();
}

// The panels written in dashboard.html: the title becomes the button, the rest folds.
document.querySelectorAll('section.panel[data-panel]').forEach((section) => {
  const title = section.querySelector(':scope > .group-title');
  const head = document.createElement('button');
  head.type = 'button';
  head.className = 'panel-head';
  const chev = document.createElement('span');
  chev.className = 'ico chev';
  chev.dataset.icon = 'chevronDown';
  title.replaceWith(head);
  head.append(title, chev);
  const body = document.createElement('div');
  body.className = 'panel-body';
  body.append(...section.querySelectorAll(':scope > :not(.panel-head)'));
  section.appendChild(body);
  wirePanel(section);
});

const SETTINGS_TABS = ['settings-general', 'settings-toolbar', 'settings-shortcuts', 'settings-data'];
const settingsParent = document.querySelector('.nav-parent');
function showTab(id) {
  if (!document.getElementById(id)) id = 'all-notes';
  document.querySelectorAll('.tab-content').forEach((tab) => tab.classList.toggle('active', tab.id === id));
  document.querySelectorAll('.nav-btn[data-tab]').forEach((btn) => btn.classList.toggle('active', btn.dataset.tab === id));
  const inSettings = SETTINGS_TABS.includes(id);
  settingsParent.classList.toggle('active-parent', inSettings);
  if (inSettings) { setSettingsOpen(true); ui.lastSettings = id; }
  ui.tab = id;
  saveUi();
}
function setSettingsOpen(open) {
  byId('nav-settings').hidden = !open;
  settingsParent.setAttribute('aria-expanded', String(open));
}
document.querySelectorAll('.nav-btn[data-tab]').forEach((btn) => { btn.onclick = () => showTab(btn.dataset.tab); });
settingsParent.onclick = () => {
  const open = byId('nav-settings').hidden;
  setSettingsOpen(open);
  if (open && !SETTINGS_TABS.includes(ui.tab)) showTab(ui.lastSettings || 'settings-general');
};

// Styles of the pictures and videos inside notes (the same ones the web pages use).
const figureStyle = document.createElement('style');
figureStyle.textContent = Rich.figureCss('.note-card .body');
document.head.appendChild(figureStyle);

// ── Safe rendering helpers ───────────────────────────────────────────────
// Note URLs, rules and note bodies can come from an imported file, so none of
// them is placed into the page as trusted markup.
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// Only web pages can be opened from a note; anything else (javascript:, data:, ...) is dropped.
function safeUrl(url) {
  try {
    const u = new URL(String(url));
    return (u.protocol === 'http:' || u.protocol === 'https:') ? u.href : '#';
  } catch {
    return '#';
  }
}

// Notes hold the user's rich text. Keep the formatting, remove anything executable or remote.
const BLOCKED_TAGS = 'script, style, iframe, object, embed, link, meta, base, form, svg, math';
function sanitizeHtml(html) {
  const doc = new DOMParser().parseFromString(String(html ?? ''), 'text/html');
  doc.body.querySelectorAll(BLOCKED_TAGS).forEach(el => el.remove());
  doc.body.querySelectorAll('*').forEach(el => {
    for (const attr of [...el.attributes]) {
      const name = attr.name.toLowerCase();
      const value = attr.value.trim().toLowerCase();
      if (name.startsWith('on')) el.removeAttribute(attr.name);
      else if ((name === 'href' || name === 'src' || name === 'xlink:href') &&
               !(value.startsWith('http:') || value.startsWith('https:') || value.startsWith('data:image/') || value.startsWith('#'))) {
        el.removeAttribute(attr.name);
      }
    }
    if (el.tagName === 'A') { el.setAttribute('target', '_blank'); el.setAttribute('rel', 'noopener noreferrer'); }
  });
  return doc.body.innerHTML;
}

// Notes Render
const plainText = (html) => new DOMParser().parseFromString(String(html ?? ''), 'text/html').body.textContent;
const tagsOf = (note) => (Array.isArray(note.tags) ? note.tags.map(String) : []);

// A note's category, or null (none set, or its category was deleted).
const categoryOf = (note) => Cats.of(categories, note);

function renderNotes() {
  const grid = document.getElementById('notes-grid');
  const query = document.getElementById('search-notes').value.toLowerCase();
  grid.innerHTML = '';

  const filtered = notes.filter(n => {
    const cat = categoryOf(n);
    if (categoryFilter === 'none' ? cat : (categoryFilter !== 'all' && cat?.id !== categoryFilter)) return false;
    return [n.title || '', plainText(n.content), n.url || '', cat?.name || '', ...tagsOf(n).map(tag => `#${tag}`)]
      .join('\n').toLowerCase().includes(query);
  });

  const empty = document.getElementById('notes-empty');
  empty.hidden = filtered.length > 0;
  empty.textContent = t(notes.length ? 'dashboard.noMatches' : 'dashboard.emptyNotes');

  if (byId('group-notes').value === 'category' && categoryFilter === 'all' && categories.length) {
    const sections = [...categories, null].map(cat => ({ cat, items: filtered.filter(n => (categoryOf(n)?.id ?? null) === (cat?.id ?? null)) }));
    for (const { cat, items } of sections) {
      if (!items.length) continue;
      grid.appendChild(groupHeading(cat, items.length));
      items.forEach(note => grid.appendChild(noteCard(note)));
    }
  } else {
    filtered.forEach(note => grid.appendChild(noteCard(note)));
  }
}

function groupHeading(cat, count) {
  const heading = document.createElement('h3');
  heading.className = 'group-heading';
  if (cat) heading.style.setProperty('--cat', cat.color);
  const dot = document.createElement('span');
  dot.className = 'cat-dot';
  const name = document.createElement('span');
  name.textContent = cat ? cat.name : t('dashboard.categoryNone');
  const num = document.createElement('span');
  num.className = 'count';
  num.textContent = count;
  heading.append(dot, name, num);
  return heading;
}

function noteCard(note) {
    const card = document.createElement('div');
    card.className = 'note-card';
    const hiddenBadge = note.hidden ? ` <span class="hidden-badge">${escapeHtml(t('dashboard.hidden'))}</span>` : '';
    const scope = note.urlScope || 'exact';
    const globalBadge = scope === 'global' ? ` <span class="hidden-badge">${escapeHtml(t('dashboard.scopeGlobal'))}</span>` : '';
    const baseUrl = safeUrl(note.url);
    const targetJumpUrl = baseUrl === '#' ? '#' : `${baseUrl}#webnote-jump=${encodeURIComponent(note.id)}`;
    const metaLink = baseUrl === '#'
      ? `<span>${escapeHtml(note.url || t('dashboard.scopeGlobal'))}</span>`
      : `<a href="${escapeHtml(targetJumpUrl)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(t('dashboard.openAndJump'))}">${escapeHtml(note.url)}</a>`;
    const jumpLink = baseUrl === '#'
      ? ''
      : `<a href="${escapeHtml(targetJumpUrl)}" target="_blank" rel="noopener noreferrer" class="jump-btn" title="${escapeHtml(t('dashboard.jumpTitle'))}">${escapeHtml(t('dashboard.jumpToNote'))}</a>`;

    const title = String(note.title || t('note.untitled'));
    const tags = tagsOf(note).map(tag => `<span class="tag">#${escapeHtml(tag)}</span>`).join('');
    const cat = categoryOf(note);
    if (cat) { card.classList.add('has-category'); card.style.setProperty('--cat', cat.color); }
    const categorySelect = categories.length ? `
        <select class="dash-category-select" aria-label="${escapeHtml(t('dashboard.categoryLabel'))}" title="${escapeHtml(t('dashboard.categoryLabel'))}">
          <option value="">${escapeHtml(t('dashboard.categoryOption'))}</option>
          ${categories.map(c => `<option value="${escapeHtml(c.id)}"${c.id === cat?.id ? ' selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
        </select>` : '';

    card.innerHTML = `
      <div class="title-row">
        <h3 class="title" title="${escapeHtml(title)}">${escapeHtml(title)}</h3>${categorySelect}
      </div>
      <div class="meta">
        ${metaLink}${globalBadge}
        ${hiddenBadge}
      </div>
      <div class="body" contenteditable="true" spellcheck="true" role="textbox" aria-multiline="true" aria-label="${escapeHtml(t('dashboard.noteText'))}" title="${escapeHtml(t('dashboard.clickToEdit'))}">${sanitizeHtml(note.content)}</div>
      ${tags ? `<div class="tags">${tags}</div>` : ''}
      <div class="footer">
        <select class="dash-scope-select" aria-label="${escapeHtml(t('dashboard.scopeLabel'))}" title="${escapeHtml(t('dashboard.scopeLabel'))}">
          <option value="exact" ${scope === 'exact' ? 'selected' : ''}>${escapeHtml(t('dashboard.scopeExact'))}</option>
          <option value="path" ${scope === 'path' ? 'selected' : ''}>${escapeHtml(t('dashboard.scopePath'))}</option>
          <option value="domain" ${scope === 'domain' ? 'selected' : ''}>${escapeHtml(t('dashboard.scopeDomain'))}</option>
          <option value="global" ${scope === 'global' ? 'selected' : ''}>${escapeHtml(t('dashboard.scopeGlobal'))}</option>
        </select>
        ${jumpLink}
        <button class="delete-btn icon-btn" aria-label="${escapeHtml(t('common.delete'))}" title="${escapeHtml(t('common.delete'))}">${TRASH_ICON}</button>
      </div>
    `;
    card.querySelector('.delete-btn').onclick = () => deleteNote(note.id);

    const catSel = card.querySelector('.dash-category-select');
    if (catSel) {
      catSel.onchange = async (e) => {
        const current = notes.find(n => n.id === note.id);
        if (!current) return;
        if (e.target.value) current.category = e.target.value; else delete current.category;
        await store({ notes });
        renderCategories(); // the counts changed
        renderNotes();
      };
    }

    const scopeSel = card.querySelector('.dash-scope-select');
    scopeSel.onchange = async (e) => {
      const current = notes.find(n => n.id === note.id); // the list may have been reloaded meanwhile
      if (!current) return;
      if (current.urlScope === 'global' || e.target.value === 'global') current.pinned = false;
      current.urlScope = e.target.value;
      await store({ notes });
    };

    // Pictures and videos are shown here too; they are edited on the page, not here.
    const bodyEl = card.querySelector('.body');
    Rich.hydrate(bodyEl, { getSrc: (id) => media[id]?.src, editable: false, onChange() {} });

    // Save inline editing changes on blur (figures go back to their reference, see richtext.js)
    const shownContent = Rich.serialize(bodyEl);
    bodyEl.onblur = async () => {
      const edited = Rich.serialize(bodyEl);
      if (edited === shownContent) return; // not edited: keep what is stored
      const current = notes.find(n => n.id === note.id);
      if (!current) return;
      current.content = sanitizeHtml(edited);
      await store({ notes });
    };

    return card;
}

document.getElementById('search-notes').oninput = renderNotes;
byId('group-notes').onchange = renderNotes;

async function deleteNote(id) {
  if (!confirm(t('dashboard.deleteNoteConfirm'))) return;
  notes = notes.filter(n => n.id !== id);
  await store({ notes });
  renderNotes();
}

// ── Categories ───────────────────────────────────────────────────────────
// The bar above the notes filters by category; "Manage categories" adds, renames, recolors and
// deletes them. Names are always set as text, never as markup.
let managing = false;

function renderCategories() {
  if (categoryFilter !== 'all' && categoryFilter !== 'none' && !Cats.find(categories, categoryFilter)) categoryFilter = 'all';
  const bar = byId('category-bar');
  bar.replaceChildren();

  const counts = new Map();
  let uncategorized = 0;
  for (const n of notes) {
    const cat = categoryOf(n);
    if (cat) counts.set(cat.id, (counts.get(cat.id) || 0) + 1); else uncategorized++;
  }

  const chip = (value, label, count, color) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip';
    btn.setAttribute('aria-pressed', String(categoryFilter === value));
    if (color) {
      const dot = document.createElement('span');
      dot.className = 'dot';
      btn.style.setProperty('--cat', color);
      btn.appendChild(dot);
    }
    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = label;
    const num = document.createElement('span');
    num.className = 'count';
    num.textContent = count;
    btn.append(name, num);
    btn.onclick = () => { categoryFilter = value; renderCategories(); renderNotes(); };
    bar.appendChild(btn);
  };

  if (categories.length) {
    chip('all', t('dashboard.categoryAll'), notes.length);
    categories.forEach(c => chip(c.id, c.name, counts.get(c.id) || 0, c.color));
    chip('none', t('dashboard.categoryNone'), uncategorized);
  }

  const manage = document.createElement('button');
  manage.type = 'button';
  manage.className = 'chip chip-manage';
  manage.setAttribute('aria-expanded', String(managing));
  manage.setAttribute('aria-controls', 'category-manager');
  manage.textContent = t('dashboard.manageCategories');
  manage.onclick = () => { managing = !managing; renderCategories(); };
  bar.appendChild(manage);

  byId('category-manager').hidden = !managing;
  byId('group-notes').hidden = !categories.length;
  if (managing) renderCategoryManager();
}

function showCategoryMessage(text) {
  const el = byId('category-msg');
  el.textContent = text || '';
  el.hidden = !text;
}

async function saveCategories() {
  await store({ categories, notes });
  renderCategories();
  renderNotes();
}

function renderCategoryManager() {
  const list = byId('category-list');
  list.replaceChildren();
  byId('categories-empty').hidden = categories.length > 0;
  byId('add-category').disabled = categories.length >= Cats.MAX_COUNT;

  for (const cat of categories) {
    const row = document.createElement('li');
    row.className = 'category-row';

    const input = document.createElement('input');
    input.type = 'text';
    input.value = cat.name;
    input.maxLength = Cats.MAX_NAME;
    input.spellcheck = false;
    input.setAttribute('aria-label', t('dashboard.categoryName'));
    input.onchange = async () => {
      const name = Cats.cleanName(input.value);
      if (!name || name === cat.name) { input.value = cat.name; return; }
      if (Cats.nameTaken(categories, name, cat.id)) { input.value = cat.name; showCategoryMessage(t('dashboard.categoryExists')); return; }
      showCategoryMessage('');
      cat.name = name;
      await saveCategories();
    };
    input.onkeydown = (e) => { if (e.key === 'Enter') input.blur(); };

    const swatches = document.createElement('div');
    swatches.className = 'swatches';
    for (const color of Cats.PALETTE) {
      const sw = document.createElement('button');
      sw.type = 'button';
      sw.className = 'swatch';
      sw.style.setProperty('--cat', color);
      sw.setAttribute('aria-pressed', String(cat.color === color));
      sw.setAttribute('aria-label', t('dashboard.categoryColor', { name: cat.name }));
      sw.title = color;
      sw.onclick = async () => { cat.color = color; await saveCategories(); };
      swatches.appendChild(sw);
    }

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'delete-btn icon-btn';
    remove.innerHTML = TRASH_ICON;
    remove.title = t('common.delete');
    remove.setAttribute('aria-label', t('dashboard.categoryDelete', { name: cat.name }));
    remove.onclick = () => deleteCategory(cat);

    row.append(input, swatches, remove);
    list.appendChild(row);
  }
}

async function addCategory() {
  const input = byId('new-category');
  const name = Cats.cleanName(input.value);
  if (!name) return;
  if (categories.length >= Cats.MAX_COUNT) { showCategoryMessage(t('dashboard.categoryLimit', { n: Cats.MAX_COUNT })); return; }
  if (Cats.nameTaken(categories, name)) { showCategoryMessage(t('dashboard.categoryExists')); return; }
  showCategoryMessage('');
  categories.push({ id: Cats.makeId(), name, color: Cats.nextColor(categories) });
  input.value = '';
  await saveCategories();
  input.focus();
}

async function deleteCategory(cat) {
  const used = notes.filter(n => n.category === cat.id);
  if (!confirm(t('dashboard.categoryDeleteConfirm', { name: cat.name, n: used.length }))) return;
  categories = categories.filter(c => c.id !== cat.id);
  used.forEach(n => { delete n.category; });
  await saveCategories();
}

byId('add-category').onclick = addCategory;
byId('new-category').addEventListener('keydown', (e) => { if (e.key === 'Enter') addCategory(); });

// Rules Render
// (Event listeners instead of inline onclick="": extension pages forbid inline handlers
// through their content security policy, so the old Remove button did nothing.)
function renderRules() {
  const list = document.getElementById('rules-list');
  list.innerHTML = '';
  rules.hiddenUrls.forEach((rule, index) => {
    const item = document.createElement('li');
    item.className = 'rule-item';

    const label = document.createElement('span');
    label.textContent = rule;
    label.title = rule;

    const remove = document.createElement('button');
    remove.className = 'delete-btn';
    remove.textContent = t('dashboard.remove');
    remove.setAttribute('aria-label', t('dashboard.removeExclusion', { rule }));
    remove.addEventListener('click', () => deleteRule(index));

    item.append(label, remove);
    list.appendChild(item);
  });
}

async function deleteRule(index) {
  rules.hiddenUrls.splice(index, 1);
  await store({ rules });
  renderRules();
}

async function addRule() {
  const input = document.getElementById('new-rule');
  const value = input.value.trim();
  if (value && !rules.hiddenUrls.includes(value)) {
    rules.hiddenUrls.push(value);
    await store({ rules });
    renderRules();
  }
  input.value = '';
}
document.getElementById('add-rule').onclick = addRule;
document.getElementById('new-rule').addEventListener('keydown', (e) => { if (e.key === 'Enter') addRule(); });

// ── Settings ─────────────────────────────────────────────────────────────

async function renderSettings() {
  const s = await chrome.storage.local.get(['extensionEnabled', 'autoShowFAB', 'printAnnotations']);
  byId('set-enabled').checked = s.extensionEnabled !== false;
  byId('set-autoshow').checked = s.autoShowFAB !== false;
  byId('set-print').checked = s.printAnnotations !== false;
  byId('set-language').value = I18n.language;
}

byId('set-language').replaceChildren(...I18n.languages.map(({ code, name }) => {
  const option = new Option(name, code);
  option.lang = code; // every language is named in its own language
  return option;
}));
byId('set-language').onchange = (e) => I18n.setLanguage(e.target.value);
byId('set-enabled').onchange = (e) => store({ extensionEnabled: e.target.checked });
byId('set-autoshow').onchange = (e) => store({ autoShowFAB: e.target.checked });
byId('set-print').onchange = (e) => store({ printAnnotations: e.target.checked });

// ── Toolbar ──────────────────────────────────────────────────────────────
// The editor is in toolbar-editor.js.
async function loadToolbar() {
  ToolbarEditor.reload(await chrome.storage.local.get(['toolbarProfiles', 'bubbleColor', 'bubbleOpacity']));
}

// "dashboard.html#toolbar=example.com": the popup opens the toolbar page on the template of a site.
function openFromLink() {
  const match = /^#toolbar(?:=(.*))?$/.exec(location.hash);
  if (!match) return false;
  showTab('settings-toolbar');
  if (match[1]) ToolbarEditor.showSite(decodeURIComponent(match[1]));
  return true;
}

// ── Keyboard shortcuts ───────────────────────────────────────────────────
// One row per function; the content script listens for the keys (see shortcuts.js).
const Shortcuts = window.WebNoteShortcuts;
let shortcutMap = Shortcuts.resolve();

async function loadShortcuts() {
  shortcutMap = Shortcuts.resolve(await chrome.storage.local.get(['toolbarShortcut', 'shortcuts']));
  ToolbarEditor.setActionMap(shortcutMap);
  renderShortcuts();
}

// The show/hide shortcut lives in its own key (the popup sets it too), all others in `shortcuts`.
async function saveShortcut(id, sc) {
  if (id === 'toggleToolbar') {
    await store({ toolbarShortcut: sc });
  } else {
    const { shortcuts } = await chrome.storage.local.get('shortcuts');
    await store({ shortcuts: { ...(shortcuts || {}), [id]: sc } });
  }
  await loadShortcuts();
}

const shortcutRows = new Map(); // action id -> shortcut field

// Shows the current state in the rows that exist; the rows are only rebuilt by buildShortcuts().
function renderShortcuts() {
  if (!shortcutRows.size) buildShortcuts();
  for (const field of shortcutRows.values()) field.refresh();
}

// The icon of every function that has one in the toolbar, to find it in the list.
function shortcutIcons() {
  const icons = {};
  for (const item of Toolbar.allItems()) if (item.sc && !icons[item.sc]) icons[item.sc] = Toolbar.itemIcon(item, false);
  icons.addComment = ICONS.comment;
  icons.addHighlight = ICONS.highlighter;
  icons.toggleToolbar = UI.toolbar;
  icons.orientation = ICONS.vert;
  icons.minimize = ICONS.left;
  return icons;
}

function buildShortcuts() {
  const list = byId('shortcut-list');
  list.replaceChildren();
  shortcutRows.clear();
  const icons = shortcutIcons();
  let group = null;
  let box = null;
  const flush = () => { if (box) list.append(makePanel(`shortcuts-${group}`, t(group), null, box)); };
  for (const action of Shortcuts.ACTIONS) {
    if (action.group !== group) {
      flush();
      group = action.group;
      box = document.createElement('div');
      box.className = 'setting-group';
    }
    const row = document.createElement('div');
    row.className = 'setting-item';
    const info = document.createElement('div');
    info.className = 'setting-info with-icon';
    const ico = document.createElement('span');
    ico.className = 'ico fn-ico';
    ico.innerHTML = icons[action.id] || '';
    const name = document.createElement('h4');
    name.textContent = t(action.key);
    info.append(ico, name);
    const field = ToolbarEditor.shortcutField(`a:${action.id}`, () => shortcutMap[action.id], (sc) => saveShortcut(action.id, sc));
    row.append(info, field);
    box.appendChild(row);
    shortcutRows.set(action.id, field);
  }
  flush();
}

byId('shortcuts-reset').onclick = async () => {
  await chrome.storage.local.remove(['toolbarShortcut', 'shortcuts']);
  await loadShortcuts();
};

// ── Backup, restore, delete ──────────────────────────────────────────────
const DATA_KEYS = ['notes', 'comments', 'highlights', 'drawings', 'gifs'];
const DRAWING_TYPES = /^(path|rect|ellipse|line|arrow|sticker|media|blur|censor-[a-z]+)$/;
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

byId('export-btn').onclick = async () => {
  const data = await chrome.storage.local.get([...DATA_KEYS, 'media', 'rules', 'categories']);
  const backup = {
    app: 'WebNote',
    version: chrome.runtime.getManifest().version,
    exportedAt: new Date().toISOString(),
    notes: data.notes || [],
    comments: data.comments || [],
    highlights: data.highlights || [],
    drawings: data.drawings || [],
    gifs: data.gifs || [], // the pictures of GIF stickers
    media: data.media || {}, // pictures, GIFs, videos and drawings inside notes
    rules: data.rules || { hiddenUrls: [] },
    categories: Cats.sanitize(data.categories),
  };
  const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `webnote-backup-${backup.exportedAt.slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// Checks the shape first, so a wrong file cannot replace the user's data with garbage, and cleans
// note bodies, because those are shown as HTML on web pages. Throws if the file is not usable.
function readBackup(text) {
  const data = JSON.parse(text);
  if (!isObject(data)) throw new Error('not a backup');
  const parts = {};
  for (const key of DATA_KEYS) {
    if (data[key] === undefined) continue; // older exports hold notes and rules only
    if (!Array.isArray(data[key]) || !data[key].every(isObject)) throw new Error(`${key} must be a list`);
    parts[key] = data[key];
  }
  if (data.rules !== undefined) {
    if (!(isObject(data.rules) && Array.isArray(data.rules.hiddenUrls))) throw new Error('rules are malformed');
    parts.rules = { ...data.rules, hiddenUrls: data.rules.hiddenUrls.map(String) };
  }
  if (data.categories !== undefined) parts.categories = Cats.sanitize(data.categories); // older exports have none
  if (!Object.keys(parts).length) throw new Error('nothing to import');
  if (parts.notes) {
    parts.notes = parts.notes.map((n) => {
      const note = {
        ...n,
        id: String(n.id ?? crypto.randomUUID()),
        title: String(n.title ?? ''),
        content: sanitizeHtml(n.content),
        tags: tagsOf(n),
        category: typeof n.category === 'string' && n.category ? n.category : undefined,
      };
      if (note.urlScope === 'global') note.pinned = false;
      return note;
    });
  }
  if (parts.comments) {
    parts.comments = parts.comments
      .filter((c) => (c.type === 'text' || c.type === 'element') && typeof c.url === 'string')
      .map((c) => ({ ...c, id: String(c.id ?? crypto.randomUUID()), body: String(c.body ?? ''), text: String(c.text ?? ''), figures: sanitizeHtml(c.figures), color: /^#[0-9a-f]{6}$/i.test(c.color || '') ? c.color : undefined, icon: /^[a-z]{2,12}$/.test(c.icon || '') ? c.icon : undefined }));
  }
  if (data.media !== undefined) {
    if (!isObject(data.media)) throw new Error('media must be an object');
    parts.media = {};
    for (const [id, rec] of Object.entries(data.media)) {
      if (isObject(rec) && /^data:(image|video)\/[a-z0-9.+-]+;base64,/i.test(rec.src)) parts.media[id] = { kind: String(rec.kind || 'image'), src: rec.src, at: Number(rec.at) || 0 };
    }
  }
  if (parts.drawings) parts.drawings = parts.drawings.filter((d) => typeof d.type === 'string' && DRAWING_TYPES.test(d.type));
  if (parts.gifs) parts.gifs = parts.gifs.filter((g) => typeof g.id === 'string' && /^data:image\/(gif|webp|png|apng|jpeg);base64,/.test(g.src));
  return parts;
}

function describe(parts) {
  const lines = [];
  if (parts.notes) lines.push(t('dashboard.partNotes', { n: parts.notes.length }));
  if (parts.comments) lines.push(t('dashboard.partComments', { n: parts.comments.length }));
  if (parts.highlights) lines.push(t('dashboard.partHighlights', { n: parts.highlights.length }));
  if (parts.drawings) lines.push(t('dashboard.partDrawings', { n: parts.drawings.length }));
  if (parts.categories) lines.push(t('dashboard.partCategories', { n: parts.categories.length }));
  if (parts.rules) lines.push(t('dashboard.partRules', { n: parts.rules.hiddenUrls.length }));
  return lines.join('\n');
}

byId('import-trigger').onclick = () => byId('import-file').click();

byId('import-file').onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const parts = readBackup(await file.text());
    if (!confirm(`${t('dashboard.restoreConfirm')}\n\n${describe(parts)}`)) return;
    if (parts.notes) notes = parts.notes;
    if (parts.rules) rules = parts.rules;
    if (parts.categories) categories = parts.categories;
    await store(parts);
    renderAll();
    alert(t('dashboard.importOk'));
  } catch (err) {
    alert(t('dashboard.importFail'));
  } finally {
    e.target.value = '';
  }
};

byId('delete-all').onclick = async () => {
  const data = await chrome.storage.local.get(DATA_KEYS);
  const count = Object.fromEntries(DATA_KEYS.map((key) => [key, (data[key] || []).length]));
  if (!DATA_KEYS.some((key) => count[key])) { alert(t('dashboard.nothingToDelete')); return; }
  if (!confirm(t('dashboard.deleteAllConfirm', count))) return;
  notes = [];
  await store({ notes: [], comments: [], highlights: [], drawings: [], gifs: [], media: {} });
  renderNotes();
};

// ── Live updates ─────────────────────────────────────────────────────────
// Changes made on web pages or in the popup appear here at once. While a note is being edited the
// list is redrawn only after the cursor has left it.
let stale = false;
const editing = () => Boolean(document.activeElement?.closest('.note-card .body'));
function refresh() {
  if (editing()) stale = true;
  else renderAll();
}
byId('notes-grid').addEventListener('focusout', () => setTimeout(() => {
  if (stale && !editing()) { stale = false; renderAll(); }
}, 0));

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || changes.lastWrite?.newValue?.by === WRITER) return;
  if (changes.extensionEnabled || changes.autoShowFAB || changes.bubbleOpacity || changes.printAnnotations) renderSettings();
  if (changes.toolbarShortcut || changes.shortcuts) loadShortcuts();
  if (changes.toolbarProfiles || changes.bubbleColor || changes.bubbleOpacity) loadToolbar();
  if (changes.notes) notes = changes.notes.newValue || [];
  if (changes.media) media = changes.media.newValue || {};
  if (changes.rules) rules = changes.rules.newValue || { hiddenUrls: [] };
  if (changes.categories) categories = Cats.sanitize(changes.categories.newValue);
  if (changes.notes || changes.rules || changes.categories) refresh();
});

// A language picked here or in the popup is applied straight away.
I18n.onChange(() => {
  I18n.apply(document);
  renderAll();
  renderSettings();
  buildShortcuts();
  renderShortcuts();
  fillIcons();
  ToolbarEditor.refreshLanguage();
});

(async () => {
  try {
    await I18n.init();
    I18n.apply(document);
    byId('app-version').textContent = `WebNote v${chrome.runtime.getManifest().version}`;
    const saved = await chrome.storage.local.get('dashboardUi');
    if (saved.dashboardUi && typeof saved.dashboardUi === 'object') ui = { collapsed: {}, ...saved.dashboardUi };
    fillIcons();
    document.querySelectorAll('section.panel[data-panel]').forEach(wirePanel);
    ToolbarEditor.init({ root: byId('tb-root'), store, saveShortcut, panel: makePanel });
    await Promise.all([loadData(), renderSettings(), loadShortcuts(), loadToolbar()]);
    openFromLink() || showTab(ui.tab);
  } finally {
    document.documentElement.classList.remove('i18n-loading');
  }
})();
