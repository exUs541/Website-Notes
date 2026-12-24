// popup.js
const I18n = window.WebNoteI18n;
const t = I18n.t;

async function updateStats() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const data = await chrome.storage.local.get(['notes', 'autoShowFAB', 'bubbleOpacity', 'bubbleColor']);
  const notes = data.notes || [];
  
  const totalCount = notes.length;
  // The page itself knows which notes belong to it; a page WebNote is not running on gives no answer.
  const page = await chrome.tabs.sendMessage(tab.id, { action: 'GET_PAGE_COUNT' }).catch(() => null);
  const pageCount = page?.ok ? page.count : '–';
  
  document.getElementById('total-count').textContent = totalCount;
  document.getElementById('page-count').textContent = pageCount;
  document.getElementById('version').textContent = `v${chrome.runtime.getManifest().version}`;
  
  // Set toggle state (default true)
  const autoShow = data.autoShowFAB !== false;
  document.getElementById('auto-show-fab').checked = autoShow;

  // Set bubble opacity state (default 80)
  const bubbleOpacity = data.bubbleOpacity !== undefined ? data.bubbleOpacity : 80;
  const slider = document.getElementById('bubble-opacity-slider');
  slider.value = bubbleOpacity; // snaps to the 5 % steps; storage changes only when it is moved
  document.getElementById('bubble-opacity-val').textContent = `${slider.value}%`;
  showColor(data.bubbleColor || '#6366f1');
}

function isRestrictedTab(tab) {
  if (!tab || !tab.url) return false;
  const u = tab.url;
  return u.startsWith('chrome://') || u.startsWith('chrome-extension://') || u.startsWith('about:') || u.includes('chrome.google.com/webstore') || u.includes('chromewebstore.google.com');
}

document.getElementById('add-note').onclick = async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) return;
    if (isRestrictedTab(tab)) {
      alert(t('popup.restrictedPage'));
      return;
    }
    
    // Inject script manually just in case
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['i18n.js', 'effects.js', 'icons.js', 'richtext.js', 'comments.js', 'print.js', 'drawpad.js', 'shortcuts.js', 'toolbar.js', 'content.js']
      });
    } catch (_) { }

    chrome.tabs.sendMessage(tab.id, { action: "ADD_NOTE" }, (response) => {
      if (chrome.runtime.lastError) {
        alert(t('popup.reloadHint'));
      } else if (response?.excluded) {
        alert(t('popup.excludedPage'));
      } else {
        window.close();
      }
    });
  } catch (err) {
    console.warn("Popup action skipped:", err.message);
  }
};

document.getElementById('toggle-toolbar').onclick = async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) return;
    if (isRestrictedTab(tab)) {
      alert(t('popup.restrictedPage'));
      return;
    }

    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['i18n.js', 'effects.js', 'icons.js', 'richtext.js', 'comments.js', 'print.js', 'drawpad.js', 'shortcuts.js', 'toolbar.js', 'content.js']
      });
    } catch (_) { }

    chrome.tabs.sendMessage(tab.id, { action: "TOGGLE_TOOLBAR" }, (response) => {
      if (chrome.runtime.lastError) {
        alert(t('popup.reloadHint'));
      } else if (response?.excluded) {
        alert(t('popup.excludedPage'));
      } else {
        window.close();
      }
    });
  } catch (err) {
    console.warn("Popup action skipped:", err.message);
  }
};

// ── Icon colour ──
function showColor(color) {
  const swatches = [...document.querySelectorAll('#bubble-colors button')];
  swatches.forEach((b) => b.classList.toggle('active', b.dataset.color === color));
  const custom = document.getElementById('bubble-color-custom');
  custom.value = color;
  custom.classList.toggle('active', !swatches.some((b) => b.dataset.color === color));
}

function saveColor(color) {
  showColor(color);
  chrome.storage.local.set({ bubbleColor: color });
}

document.querySelectorAll('#bubble-colors button').forEach((b) => { b.onclick = () => saveColor(b.dataset.color); });
document.getElementById('bubble-color-custom').oninput = (e) => saveColor(e.target.value);

// ── Show/hide shortcut ──
// The content script listens for it (see content.js), so any combination can be chosen here.
const DEFAULT_SHORTCUT = { code: 'KeyW', alt: true, ctrl: false, shift: false, meta: false, label: 'Alt+W' };
const shortcutBtn = document.getElementById('shortcut-btn');
let shortcut = DEFAULT_SHORTCUT;
let recording = false;

const toggleBtn = document.getElementById('toggle-toolbar');

function renderShortcut(hint) {
  // The tooltip of the show/hide button names the shortcut that is set right now.
  toggleBtn.title = t('popup.toggleToolbar') + (shortcut ? ` (${shortcut.label})` : '');
  shortcutBtn.classList.toggle('recording', recording);
  shortcutBtn.textContent = recording ? t(hint || 'popup.shortcutPress') : shortcut?.label || t('popup.shortcutNone');
}

function keyName(e) {
  if (/^Key[A-Z]$/.test(e.code)) return /^\p{L}$/u.test(e.key) ? e.key.toUpperCase() : e.code.slice(3);
  if (/^Digit\d$/.test(e.code)) return e.code.slice(5);
  return e.code;
}

function stopRecording() {
  recording = false;
  renderShortcut();
}

shortcutBtn.onclick = () => { recording = true; renderShortcut(); };
shortcutBtn.onblur = stopRecording;
shortcutBtn.onkeydown = (e) => {
  if (!recording) return;
  e.preventDefault();
  if (['Control', 'Alt', 'AltGraph', 'Shift', 'Meta'].includes(e.key)) return;
  if (e.key === 'Escape') return stopRecording();
  if (e.key === 'Backspace' || e.key === 'Delete') {
    shortcut = null;
  } else {
    // A plain letter would hide the toolbar while typing.
    if (!e.altKey && !e.ctrlKey && !e.metaKey && !/^F\d+$/.test(e.code)) return renderShortcut('popup.shortcutNeedsModifier');
    const label = [e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift', e.metaKey && 'Win', keyName(e)].filter(Boolean).join('+');
    shortcut = { code: e.code, alt: e.altKey, ctrl: e.ctrlKey, shift: e.shiftKey, meta: e.metaKey, label };
  }
  chrome.storage.local.set({ toolbarShortcut: shortcut });
  stopRecording();
};

chrome.storage.local.get('toolbarShortcut').then((data) => {
  if (data.toolbarShortcut !== undefined) shortcut = data.toolbarShortcut;
  renderShortcut();
});
I18n.onChange(() => renderShortcut());

// The toolbar template of the site in the active tab; templates are made in the dashboard.
const templateSelect = document.getElementById('site-template');
let tabHost = '';

async function renderTemplates() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  try {
    const url = new URL(tab?.url || '');
    tabHost = /^https?:$/.test(url.protocol) ? url.hostname : '';
  } catch (_) { tabHost = ''; }
  const { toolbarProfiles } = await chrome.storage.local.get('toolbarProfiles');
  const stored = WebNoteToolbar.normalize(toolbarProfiles);
  templateSelect.textContent = '';
  const add = (value, label) => templateSelect.append(Object.assign(document.createElement('option'), { value, textContent: label }));
  add('', t('tbx.default'));
  stored.templates.forEach((tpl) => add(tpl.id, tpl.name));
  const current = tabHost ? WebNoteToolbar.resolve({ toolbarProfiles: stored }, tabHost).template : null;
  templateSelect.value = current ? current.id : '';
  templateSelect.disabled = !tabHost;
}

templateSelect.onchange = async () => {
  if (!tabHost) return;
  const { toolbarProfiles } = await chrome.storage.local.get('toolbarProfiles');
  const stored = WebNoteToolbar.assignSite(WebNoteToolbar.normalize(toolbarProfiles), tabHost, templateSelect.value || null);
  await chrome.storage.local.set({ toolbarProfiles: stored });
};
renderTemplates();
I18n.onChange(renderTemplates);
chrome.storage.onChanged.addListener((changes) => { if (changes.toolbarProfiles) renderTemplates(); });

document.getElementById('site-toolbar').onclick = () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('dashboard.html') + '#toolbar' + (tabHost ? `=${encodeURIComponent(tabHost)}` : '') });
  window.close();
};

document.getElementById('open-dashboard').onclick = () => {
  chrome.runtime.openOptionsPage();
};

const feedbackEl = document.getElementById('feedback-link');
if (feedbackEl) {
  feedbackEl.onclick = (e) => {
    e.preventDefault();
    window.open('https://github.com/exUs541/Website-Notes/issues', '_blank');
  };
}

document.getElementById('auto-show-fab').onchange = async (e) => {
  const autoShow = e.target.checked;
  await chrome.storage.local.set({ autoShowFAB: autoShow });
  
  // Notify current tab to show/hide if necessary
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab) {
    chrome.tabs.sendMessage(tab.id, { action: "AUTO_SHOW_CHANGED", value: autoShow }).catch(() => {});
  }
};

document.getElementById('bubble-opacity-slider').oninput = async (e) => {
  const val = parseInt(e.target.value);
  document.getElementById('bubble-opacity-val').textContent = `${val}%`;
  await chrome.storage.local.set({ bubbleOpacity: val });
  
  // Notify active tab
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab) {
    chrome.tabs.sendMessage(tab.id, { action: "BUBBLE_OPACITY_CHANGED", value: val }).catch(() => {});
  }
};

// Master switch: while it is off WebNote adds nothing to any page.
const masterEnabled = document.getElementById('master-enabled');
function renderEnabled(on) {
  masterEnabled.checked = on;
  document.body.classList.toggle('ext-off', !on);
  document.getElementById('off-note').hidden = on;
  document.querySelector('.card').inert = !on;
  ['add-note', 'toggle-toolbar'].forEach((id) => { document.getElementById(id).disabled = !on; });
}
chrome.storage.local.get('extensionEnabled', (stored) => renderEnabled(stored.extensionEnabled !== false));
masterEnabled.onchange = () => chrome.storage.local.set({ extensionEnabled: masterEnabled.checked });
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.extensionEnabled) renderEnabled(changes.extensionEnabled.newValue !== false);
});

// ── Language switcher ───────────────────────────────────────────────────────
const langBtn = document.getElementById('lang-btn');
const langMenu = document.getElementById('lang-menu');
const langCode = document.getElementById('lang-code');
const CHECK_ICON = '<svg class="check" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

function buildLanguageMenu() {
  langMenu.replaceChildren(...I18n.languages.map(({ code, name }) => {
    const li = document.createElement('li');
    li.setAttribute('role', 'none');

    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'lang-item';
    item.setAttribute('role', 'menuitemradio');
    item.dataset.lang = code;
    item.lang = code; // every language is named in its own language

    const label = document.createElement('span');
    label.textContent = name;
    item.appendChild(label);
    item.insertAdjacentHTML('beforeend', CHECK_ICON);

    li.appendChild(item);
    return li;
  }));
}

function refreshLanguageMenu() {
  langCode.textContent = I18n.language.toUpperCase();
  langMenu.querySelectorAll('.lang-item').forEach(item => {
    item.setAttribute('aria-checked', String(item.dataset.lang === I18n.language));
  });
}

function setLanguageMenuOpen(open, { returnFocus = false } = {}) {
  langMenu.hidden = !open;
  langBtn.setAttribute('aria-expanded', String(open));
  if (open) {
    (langMenu.querySelector('.lang-item[aria-checked="true"]') || langMenu.querySelector('.lang-item'))?.focus();
  } else if (returnFocus) {
    langBtn.focus();
  }
}

langBtn.addEventListener('click', () => setLanguageMenuOpen(langMenu.hidden));
langBtn.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' && langMenu.hidden) { e.preventDefault(); setLanguageMenuOpen(true); }
});

langMenu.addEventListener('click', async (e) => {
  const item = e.target.closest('.lang-item');
  if (!item) return;
  setLanguageMenuOpen(false, { returnFocus: true });
  await I18n.setLanguage(item.dataset.lang);
});

langMenu.addEventListener('keydown', (e) => {
  const items = [...langMenu.querySelectorAll('.lang-item')];
  const i = items.indexOf(document.activeElement);
  if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
  else if (e.key === 'Home') { e.preventDefault(); items[0].focus(); }
  else if (e.key === 'End') { e.preventDefault(); items[items.length - 1].focus(); }
  else if (e.key === 'Escape') { e.preventDefault(); setLanguageMenuOpen(false, { returnFocus: true }); }
  else if (e.key === 'Tab') { setLanguageMenuOpen(false); }
});

// Click anywhere else closes the menu.
document.addEventListener('click', (e) => {
  if (!langMenu.hidden && !e.target.closest('.lang')) setLanguageMenuOpen(false);
});

I18n.onChange(() => {
  I18n.apply(document);
  refreshLanguageMenu();
});

// ── Start ───────────────────────────────────────────────────────────────────
(async () => {
  try {
    await I18n.init();
    I18n.apply(document);
    buildLanguageMenu();
    refreshLanguageMenu();
    await updateStats();
  } catch (err) {
    console.warn('Popup start-up issue:', err);
  } finally {
    document.documentElement.classList.remove('i18n-loading');
  }
})();
