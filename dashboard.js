const I18n = window.WebNoteI18n;
const t = I18n.t;

const Rich = window.WebNoteRich;
let notes = [];
let media = {}; // files of the pictures, GIFs, videos and drawings in notes (storage key `media`)
let rules = { hiddenUrls: [] };

async function loadData() {
  const data = await chrome.storage.local.get(['notes', 'rules', 'media']);
  notes = data.notes || [];
  media = data.media || {};
  rules = data.rules || { hiddenUrls: [] };
  renderAll();
}

function renderAll() {
  renderNotes();
  renderRules();
}

// Writes carry a stamp: the dashboard skips its own changes, open web pages pick them up.
const WRITER = Math.random().toString(36).slice(2);
let writes = 0;
function store(items) { return chrome.storage.local.set({ ...items, lastWrite: { by: WRITER, n: ++writes } }); }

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

// Tab Switching
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(btn.dataset.tab).classList.add('active');
  };
});

// Notes Render
const plainText = (html) => new DOMParser().parseFromString(String(html ?? ''), 'text/html').body.textContent;
const tagsOf = (note) => (Array.isArray(note.tags) ? note.tags.map(String) : []);

function renderNotes() {
  const grid = document.getElementById('notes-grid');
  const query = document.getElementById('search-notes').value.toLowerCase();
  grid.innerHTML = '';

  const filtered = notes.filter(n => [n.title || '', plainText(n.content), n.url || '', ...tagsOf(n).map(tag => `#${tag}`)]
    .join('\n').toLowerCase().includes(query));

  const empty = document.getElementById('notes-empty');
  empty.hidden = filtered.length > 0;
  empty.textContent = t(notes.length ? 'dashboard.noMatches' : 'dashboard.emptyNotes');

  filtered.forEach(note => {
    const card = document.createElement('div');
    card.className = 'note-card';
    const hiddenBadge = note.hidden ? ` <span class="hidden-badge">${escapeHtml(t('dashboard.hidden'))}</span>` : '';
    const scope = note.urlScope || 'exact';
    const baseUrl = safeUrl(note.url);
    const targetJumpUrl = baseUrl === '#' ? '#' : `${baseUrl}#webnote-jump=${encodeURIComponent(note.id)}`;

    const title = String(note.title || t('note.untitled'));
    const tags = tagsOf(note).map(tag => `<span class="tag">#${escapeHtml(tag)}</span>`).join('');

    card.innerHTML = `
      <h3 class="title" title="${escapeHtml(title)}">${escapeHtml(title)}</h3>
      <div class="meta">
        <a href="${escapeHtml(targetJumpUrl)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(t('dashboard.openAndJump'))}">${escapeHtml(note.url)}</a>
        ${hiddenBadge}
      </div>
      <div class="body" contenteditable="true" spellcheck="true" role="textbox" aria-multiline="true" aria-label="${escapeHtml(t('dashboard.noteText'))}" title="${escapeHtml(t('dashboard.clickToEdit'))}">${sanitizeHtml(note.content)}</div>
      ${tags ? `<div class="tags">${tags}</div>` : ''}
      <div class="footer">
        <select class="dash-scope-select" aria-label="${escapeHtml(t('dashboard.scopeLabel'))}" title="${escapeHtml(t('dashboard.scopeLabel'))}">
          <option value="exact" ${scope === 'exact' ? 'selected' : ''}>${escapeHtml(t('dashboard.scopeExact'))}</option>
          <option value="path" ${scope === 'path' ? 'selected' : ''}>${escapeHtml(t('dashboard.scopePath'))}</option>
          <option value="domain" ${scope === 'domain' ? 'selected' : ''}>${escapeHtml(t('dashboard.scopeDomain'))}</option>
        </select>
        <a href="${escapeHtml(targetJumpUrl)}" target="_blank" rel="noopener noreferrer" class="jump-btn" title="${escapeHtml(t('dashboard.jumpTitle'))}">${escapeHtml(t('dashboard.jumpToNote'))}</a>
        <button class="delete-btn">${escapeHtml(t('common.delete'))}</button>
      </div>
    `;
    card.querySelector('.delete-btn').onclick = () => deleteNote(note.id);

    const scopeSel = card.querySelector('.dash-scope-select');
    scopeSel.onchange = async (e) => {
      const current = notes.find(n => n.id === note.id); // the list may have been reloaded meanwhile
      if (!current) return;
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

    grid.appendChild(card);
  });
}

document.getElementById('search-notes').oninput = renderNotes;

async function deleteNote(id) {
  if (!confirm(t('dashboard.deleteNoteConfirm'))) return;
  notes = notes.filter(n => n.id !== id);
  await store({ notes });
  renderNotes();
}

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
const byId = (id) => document.getElementById(id);

async function renderSettings() {
  const s = await chrome.storage.local.get(['extensionEnabled', 'autoShowFAB', 'bubbleOpacity', 'printAnnotations']);
  byId('set-enabled').checked = s.extensionEnabled !== false;
  byId('set-autoshow').checked = s.autoShowFAB !== false;
  byId('set-print').checked = s.printAnnotations !== false;
  const opacity = s.bubbleOpacity ?? 80;
  byId('set-opacity').value = opacity;
  byId('set-opacity-val').textContent = `${byId('set-opacity').value}%`;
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
byId('set-opacity').oninput = (e) => {
  byId('set-opacity-val').textContent = `${e.target.value}%`;
  store({ bubbleOpacity: Number(e.target.value) });
};

// ── Toolbar ──────────────────────────────────────────────────────────────
// A default profile plus settings per site (see toolbar.js). A site holds only what it changes: its rows show
// the value in effect and offer "Use default" for the ones it has changed. The default's icon colour and
// opacity are the ones of the popup (`bubbleColor`, `bubbleOpacity`).
const Toolbar = window.WebNoteToolbar;
let tbStored = {}; // toolbarProfiles, bubbleColor, bubbleOpacity
let tbScope = ''; // '' = the default, otherwise a site such as "example.com"
const tbSites = () => (isObject(tbStored.toolbarProfiles?.sites) ? tbStored.toolbarProfiles.sites : {});

function buildToolbar() {
  const fill = (id, values, key) => {
    const select = byId(id);
    const current = select.value;
    select.replaceChildren(...values.map((v) => new Option(t(`${key}.${v}`), v)));
    select.value = current;
  };
  fill('tb-start', Toolbar.STARTS, 'toolbarStart');
  fill('tb-position', Toolbar.POSITIONS, 'toolbarPos');
  fill('tb-orientation', Toolbar.ORIENTATIONS, 'toolbarOri');
  byId('tb-parts').replaceChildren(...Toolbar.PARTS.map((part) => {
    const label = document.createElement('label');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.dataset.part = part.id;
    label.append(box, document.createTextNode(t(part.key)));
    return label;
  }));
}

function renderToolbar() {
  const keys = Object.keys(tbSites()).sort();
  if (tbScope && !keys.includes(tbScope)) keys.push(tbScope); // a site that has no setting yet
  byId('tb-scope').replaceChildren(new Option(t('dashboard.tbAllSites'), ''), ...keys.map((k) => new Option(k, k)));
  byId('tb-scope').value = tbScope;
  byId('tb-remove-site').hidden = !tbScope;

  const overrides = tbScope ? Toolbar.clean(tbSites()[tbScope]) : {};
  const profile = { ...Toolbar.resolve(tbStored, '').profile, ...overrides };
  byId('tb-start').value = profile.start;
  byId('tb-position').value = profile.position;
  byId('tb-orientation').value = profile.orientation;
  byId('tb-color').value = profile.iconColor;
  byId('tb-opacity').value = profile.iconOpacity;
  byId('tb-opacity-val').textContent = `${byId('tb-opacity').value}%`;
  byId('tb-parts').querySelectorAll('input').forEach((box) => { box.checked = !profile.hiddenGroups.includes(box.dataset.part); });
  document.querySelectorAll('#toolbar-settings [data-field]').forEach((row) => {
    const changed = Boolean(tbScope) && row.dataset.field in overrides;
    row.classList.toggle('inherited', Boolean(tbScope) && !changed);
    row.querySelector('.tb-reset').hidden = !changed;
  });
}

async function loadToolbar() {
  tbStored = await chrome.storage.local.get(['toolbarProfiles', 'bubbleColor', 'bubbleOpacity']);
  renderToolbar();
}

// Sets one setting of the selected scope; `undefined` removes a site's own setting.
async function saveToolbarField(field, value) {
  const stored = isObject(tbStored.toolbarProfiles) ? tbStored.toolbarProfiles : {};
  const next = {
    default: Toolbar.clean(stored.default),
    sites: Object.fromEntries(Object.entries(tbSites()).map(([key, site]) => [key, Toolbar.clean(site)])),
  };
  const items = {};
  if (!tbScope) {
    if (field === 'iconColor') items.bubbleColor = value;
    else if (field === 'iconOpacity') items.bubbleOpacity = value;
    else next.default[field] = value;
  } else {
    const site = { ...next.sites[tbScope] };
    if (value === undefined) delete site[field]; else site[field] = value;
    next.sites[tbScope] = site;
  }
  items.toolbarProfiles = next;
  Object.assign(tbStored, items);
  renderToolbar();
  await store(items);
}

// "https://www.Example.com/page" or "example.com" -> "example.com"; null if it is not a site.
function parseSite(text) {
  const raw = text.trim();
  if (!raw) return null;
  try {
    const key = Toolbar.siteKey(new URL(raw.includes('://') ? raw : `https://${raw}`).hostname);
    return /^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/.test(key) ? key : null;
  } catch (_) {
    return null;
  }
}

function addToolbarSite() {
  const key = parseSite(byId('tb-new-site').value);
  byId('tb-site-error').hidden = Boolean(key) || !byId('tb-new-site').value.trim();
  byId('tb-site-error').textContent = t('dashboard.tbSiteInvalid');
  if (!key) return;
  byId('tb-new-site').value = '';
  tbScope = key;
  renderToolbar();
}

const tbFields = {
  'tb-start': ['start', (el) => el.value],
  'tb-position': ['position', (el) => el.value],
  'tb-orientation': ['orientation', (el) => el.value],
  'tb-color': ['iconColor', (el) => el.value],
  'tb-opacity': ['iconOpacity', (el) => Number(el.value)],
};
for (const [id, [field, read]] of Object.entries(tbFields)) {
  byId(id).addEventListener(id === 'tb-color' || id === 'tb-opacity' ? 'input' : 'change', (e) => saveToolbarField(field, read(e.target)));
}
byId('tb-parts').addEventListener('change', () => {
  const hidden = [...byId('tb-parts').querySelectorAll('input')].filter((box) => !box.checked).map((box) => box.dataset.part);
  saveToolbarField('hiddenGroups', hidden);
});
document.querySelectorAll('#toolbar-settings .tb-reset').forEach((btn) => {
  btn.onclick = () => saveToolbarField(btn.closest('[data-field]').dataset.field, undefined);
});
byId('tb-scope').onchange = (e) => { tbScope = e.target.value; renderToolbar(); };
byId('tb-add-site').onclick = addToolbarSite;
byId('tb-new-site').addEventListener('keydown', (e) => { if (e.key === 'Enter') addToolbarSite(); });
byId('tb-remove-site').onclick = async () => {
  if (!tbScope || !confirm(t('dashboard.tbRemoveConfirm', { site: tbScope }))) return;
  const { [tbScope]: _removed, ...rest } = tbSites();
  tbScope = '';
  const items = { toolbarProfiles: { default: Toolbar.clean(tbStored.toolbarProfiles?.default), sites: rest } };
  Object.assign(tbStored, items);
  renderToolbar();
  await store(items);
};

// The popup opens "dashboard.html#toolbar=example.com" to set up the toolbar of the site it was opened on.
function openToolbarFromLink() {
  const match = /^#toolbar(?:=(.*))?$/.exec(location.hash);
  if (!match) return;
  const key = match[1] ? parseSite(decodeURIComponent(match[1])) : null;
  if (key) tbScope = key;
  document.querySelector('.nav-btn[data-tab="settings"]').click();
  renderToolbar();
  byId('toolbar-settings').scrollIntoView();
}

// ── Keyboard shortcuts ───────────────────────────────────────────────────
// One row per function; the content script listens for the keys (see shortcuts.js).
const Shortcuts = window.WebNoteShortcuts;
let shortcutMap = Shortcuts.resolve();
let recordingId = null;

async function loadShortcuts() {
  shortcutMap = Shortcuts.resolve(await chrome.storage.local.get(['toolbarShortcut', 'shortcuts']));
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

const shortcutRows = new Map(); // action id -> { btn, note }

// Shows the current state in the rows that exist; the rows are only rebuilt by buildShortcuts().
function renderShortcuts(message) {
  if (!shortcutRows.size) buildShortcuts();
  for (const [id, { btn, note }] of shortcutRows) {
    const recording = recordingId === id;
    btn.classList.toggle('recording', recording);
    btn.textContent = recording ? t('popup.shortcutPress') : (shortcutMap[id]?.label || t('popup.shortcutNone'));
    note.textContent = message && message.id === id ? message.text : '';
    note.hidden = !note.textContent;
  }
}

function buildShortcuts() {
  const list = byId('shortcut-list');
  list.replaceChildren();
  shortcutRows.clear();
  let group = null;
  let box = null;
  for (const action of Shortcuts.ACTIONS) {
    if (action.group !== group) {
      group = action.group;
      const title = document.createElement('h4');
      title.className = 'shortcut-group';
      title.textContent = t(group);
      box = document.createElement('div');
      box.className = 'setting-group';
      list.append(title, box);
    }
    const row = document.createElement('div');
    row.className = 'setting-item';
    const info = document.createElement('div');
    info.className = 'setting-info';
    const name = document.createElement('h4');
    name.textContent = t(action.key);
    info.appendChild(name);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'shortcut';
    const note = document.createElement('p');
    note.className = 'shortcut-msg';
    note.hidden = true;
    btn.onclick = () => { recordingId = action.id; renderShortcuts(); };
    btn.onblur = () => { if (recordingId === action.id) { recordingId = null; renderShortcuts(); } };
    btn.onkeydown = (e) => {
      if (recordingId !== action.id) return;
      e.preventDefault();
      if (e.key === 'Escape') { recordingId = null; renderShortcuts(); return; }
      if (e.key === 'Backspace' || e.key === 'Delete') { recordingId = null; saveShortcut(action.id, null); return; }
      const sc = Shortcuts.fromEvent(e);
      if (sc === 'modifier') return;
      if (sc === 'needsModifier') { renderShortcuts({ id: action.id, text: t('popup.shortcutNeedsModifier') }); return; }
      const other = Shortcuts.conflict(shortcutMap, action.id, sc);
      if (other) {
        renderShortcuts({ id: action.id, text: t('shortcut.taken', { name: t(Shortcuts.ACTIONS.find((a) => a.id === other).key) }) });
        return;
      }
      recordingId = null;
      saveShortcut(action.id, sc);
    };
    row.append(info, btn, note);
    box.appendChild(row);
    shortcutRows.set(action.id, { btn, note });
  }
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
  const data = await chrome.storage.local.get([...DATA_KEYS, 'media', 'rules']);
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
  if (!Object.keys(parts).length) throw new Error('nothing to import');
  if (parts.notes) {
    parts.notes = parts.notes.map((n) => ({
      ...n,
      id: String(n.id ?? crypto.randomUUID()),
      title: String(n.title ?? ''),
      content: sanitizeHtml(n.content),
      tags: tagsOf(n),
    }));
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
  if (changes.notes || changes.rules) refresh();
});

// A language picked here or in the popup is applied straight away.
I18n.onChange(() => {
  I18n.apply(document);
  renderAll();
  renderSettings();
  buildShortcuts();
  renderShortcuts();
  buildToolbar();
  renderToolbar();
});

(async () => {
  try {
    await I18n.init();
    I18n.apply(document);
    byId('app-version').textContent = `WebNote v${chrome.runtime.getManifest().version}`;
    buildToolbar();
    await Promise.all([loadData(), renderSettings(), loadShortcuts(), loadToolbar()]);
    openToolbarFromLink();
  } finally {
    document.documentElement.classList.remove('i18n-loading');
  }
})();
