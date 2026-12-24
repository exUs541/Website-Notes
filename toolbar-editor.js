// toolbar-editor.js - the toolbar page of the dashboard
//
// Edits the default profile and the templates (see toolbar.js): a picture of the toolbar that can be
// rearranged, what each function does by default, shortcuts, start behaviour, the websites a template is
// for. The preview is the real toolbar (same markup, same stylesheet), only without its flyouts.
(function (root) {
  'use strict';
  const Toolbar = root.WebNoteToolbar;
  const Shortcuts = root.WebNoteShortcuts;
  const ICONS = root.WebNoteIcons;
  const UI = root.WebNoteUI;
  const I18n = root.WebNoteI18n;
  const t = I18n.t;

  let deps = null; // { store, saveShortcut, panel, icon }
  let host = null; // #tb-root
  let stored = Toolbar.normalize(null); // { default, templates }
  let bubble = { color: undefined, opacity: undefined }; // the default's icon (storage `bubbleColor`, `bubbleOpacity`)
  let actionMap = {}; // keyboard shortcuts of the functions
  let tab = 'default'; // 'default' or the id of a template
  let selected = null; // index in the layout of the selected part, or 'window'
  let vertical = false; // preview orientation
  let stage = null; // { container, shadow, pv }
  let cssText = null; // content.css, the stylesheet of the real toolbar

  const isDefault = () => tab === 'default';
  const current = () => (isDefault() ? null : stored.templates.find((x) => x.id === tab));
  const profile = () => Toolbar.resolve({ toolbarProfiles: stored, bubbleColor: bubble.color, bubbleOpacity: bubble.opacity }, '', isDefault() ? null : tab).profile;

  function el(tag, attrs, ...kids) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === false || v === null || v === undefined) continue;
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k === 'html') node.innerHTML = v;
      else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? '' : v);
    }
    node.append(...kids.flat().filter((x) => x !== null && x !== undefined && x !== false));
    return node;
  }
  const icon = (name, cls = '') => el('span', { class: `ico ${cls}`.trim(), html: UI[name] || ICONS[name] || '', 'aria-hidden': 'true' });
  const iconBtn = (name, label, onclick, extra = {}) => el('button', { type: 'button', class: `tool-btn ${extra.class || ''}`.trim(), title: label, 'aria-label': label, onclick, disabled: extra.disabled }, icon(name));

  // ── Data ────────────────────────────────────────────────────────────────
  async function save() {
    const items = { toolbarProfiles: stored };
    if (bubble.color) items.bubbleColor = bubble.color;
    if (bubble.opacity !== undefined) items.bubbleOpacity = bubble.opacity;
    await deps.store(items);
  }

  // Sets a setting of the profile being edited.
  function set(field, value) {
    if (isDefault()) {
      if (field === 'iconColor') bubble.color = value;
      else if (field === 'iconOpacity') bubble.opacity = value;
      else stored.default[field] = value;
    } else {
      current()[field] = value;
    }
    return save();
  }

  // Who uses a key combination already: the name of the function or template, or null.
  function takenBy(sc, own) {
    for (const a of Shortcuts.ACTIONS) if (`a:${a.id}` !== own && Shortcuts.same(actionMap[a.id], sc)) return t(a.key);
    for (const x of stored.templates) if (`t:${x.id}` !== own && Shortcuts.same(x.shortcut, sc)) return x.name;
    return null;
  }

  // A button that records a key combination. `get` returns the current one, `put(sc|null)` stores it.
  function shortcutField(own, get, put) {
    const btn = el('button', { type: 'button', class: 'shortcut' });
    const msg = el('span', { class: 'shortcut-msg', hidden: true });
    let recording = false;
    const show = (text) => {
      btn.classList.toggle('recording', recording);
      btn.textContent = recording ? t('popup.shortcutPress') : (get()?.label || t('popup.shortcutNone'));
      msg.textContent = text || '';
      msg.hidden = !text;
    };
    btn.onclick = () => { recording = true; show(); };
    btn.onblur = () => { recording = false; show(); };
    btn.onkeydown = (e) => {
      if (!recording) return;
      e.preventDefault();
      if (e.key === 'Escape') { recording = false; show(); return; }
      if (e.key === 'Backspace' || e.key === 'Delete') { recording = false; put(null); show(); return; }
      const sc = Shortcuts.fromEvent(e);
      if (sc === 'modifier') return;
      if (sc === 'needsModifier') { show(t('popup.shortcutNeedsModifier')); return; }
      const other = takenBy(sc, own);
      if (other) { show(t('shortcut.taken', { name: other })); return; }
      recording = false;
      put(sc);
      show();
    };
    show();
    const wrap = el('span', { class: 'shortcut-field' }, btn, msg);
    wrap.refresh = () => show();
    return wrap;
  }

  // ── Preview ─────────────────────────────────────────────────────────────
  const PREVIEW_CSS = `
    :host { display: block; }
    .pv { display: flex; align-items: center; gap: 28px; padding: 18px 20px; flex-wrap: wrap; }
    .pv .webnote-drawbar { position: relative !important; transform: none !important; left: auto !important; top: auto !important; display: inline-flex; }
    .pv .db-full { transition: none; }
    .pv .db-sep[data-locked], .pv [data-locked] { opacity: .55; }
    .pv [data-index] { cursor: grab; }
    .pv [data-index]:active { cursor: grabbing; }
    .pv .pv-selected { outline: 2px solid var(--primary); outline-offset: 2px; border-radius: 8px; }
    .pv .db-sep[data-index] { position: relative; }
    .pv .db-sep[data-index]::before { content: ""; position: absolute; inset: -6px -5px; }
    .pv .db-sep.pv-selected { outline-offset: 0; }
    .pv .pv-before { box-shadow: -3px 0 0 var(--primary); }
    .pv .pv-after { box-shadow: 3px 0 0 var(--primary); }
    .pv.vert .pv-before { box-shadow: 0 -3px 0 var(--primary); }
    .pv.vert .pv-after { box-shadow: 0 3px 0 var(--primary); }
    .pv .webnote-drawbar.minimized { width: 32px; height: 32px; }
    .pv .webnote-drawbar .db-main, .pv .webnote-drawbar .db-caret { pointer-events: none; }
    .pv .db-caret { pointer-events: none; }
    .pv-caption { font: 12px/1.3 system-ui, sans-serif; color: #64748b; margin-top: 4px; }
  `;

  async function ensureStage(container) {
    if (stage && stage.container === container) return stage;
    const shadow = container.attachShadow ? (container.shadowRoot || container.attachShadow({ mode: 'open' })) : null;
    if (cssText === null) cssText = await (await fetch(chrome.runtime.getURL('content.css'))).text();
    shadow.replaceChildren(
      el('style', { text: cssText }),
      el('style', { text: PREVIEW_CSS }),
      el('div', { html: `<svg width="0" height="0" style="position:absolute">${root.WNEffects ? root.WNEffects.defs() : ''}</svg>` }),
      el('div', { class: 'pv', id: 'pv' }),
    );
    stage = { container, shadow, pv: shadow.getElementById('pv') };
    return stage;
  }

  // Where the pointer would drop the dragged part: the index it would get in the layout.
  function dropIndex(bar, e, from) {
    const parts = [...bar.querySelectorAll('.db-full > [data-index]')];
    let target = parts.length;
    for (const part of parts) {
      const r = part.getBoundingClientRect();
      const mid = vertical ? r.top + r.height / 2 : r.left + r.width / 2;
      if ((vertical ? e.clientY : e.clientX) < mid) { target = Number(part.dataset.index); break; }
    }
    return { target, parts };
  }

  function move(from, to) {
    const layout = [...profile().layout];
    const [part] = layout.splice(from, 1);
    layout.splice(to > from ? to - 1 : to, 0, part);
    const next = Toolbar.cleanLayout(layout);
    selected = next.indexOf(part);
    if (selected < 0) selected = null;
    set('layout', next);
    renderLayout();
  }

  async function renderPreview() {
    const box = host.querySelector('#tb-stage');
    if (!box) return;
    const { shadow, pv } = await ensureStage(box);
    const p = profile();
    pv.className = `pv${vertical ? ' vert' : ''}`;
    const bar = el('div', { class: `webnote-drawbar${vertical ? ' vertical' : ''}`, id: 'pv-bar', html: Toolbar.markup(p, { vert: vertical, menus: false, color: Toolbar.COLORS[0], prefer: (group) => [p.picks?.[group]] }) });
    const ink = (() => { const n = parseInt(p.iconColor.slice(1), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 160 ? '#15171c' : '#ffffff'; })();
    const bubbleBar = el('div', { class: 'webnote-drawbar minimized', style: `--webnote-bubble-color:${p.iconColor};--webnote-bubble-ink:${ink};opacity:${p.iconOpacity / 100}`, html: `<div class="db-min-icon">${ICONS.highlighter}</div>` });
    pv.replaceChildren(bar, bubbleBar);
    I18n.apply(shadow);
    const full = bar.querySelector('.db-full');
    // Buttons of the bar only select; nothing in the preview acts.
    bar.addEventListener('click', (e) => e.preventDefault(), true);
    if (selected !== null) (selected === 'window' ? bar.querySelector('[data-slot="window"]') : bar.querySelector(`.db-full > [data-index="${selected}"]`))?.classList.add('pv-selected');
    let dragFrom = null;
    full.querySelectorAll('[data-index]').forEach((part) => {
      part.draggable = true;
      const index = Number(part.dataset.index);
      part.addEventListener('click', (e) => { e.stopPropagation(); selected = index; renderPreview(); renderDetail(); });
      part.addEventListener('dragstart', (e) => { dragFrom = index; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(index)); });
      part.addEventListener('dragend', () => { dragFrom = null; full.querySelectorAll('.pv-before, .pv-after').forEach((n) => n.classList.remove('pv-before', 'pv-after')); });
    });
    full.querySelector('[data-slot="window"]')?.addEventListener('click', (e) => { e.stopPropagation(); selected = 'window'; renderPreview(); renderDetail(); });
    full.addEventListener('dragover', (e) => {
      if (dragFrom === null) return;
      e.preventDefault();
      const { target, parts } = dropIndex(bar, e, dragFrom);
      full.querySelectorAll('.pv-before, .pv-after').forEach((n) => n.classList.remove('pv-before', 'pv-after'));
      const before = parts.find((n) => Number(n.dataset.index) === target);
      if (before) before.classList.add('pv-before'); else parts[parts.length - 1]?.classList.add('pv-after');
    });
    full.addEventListener('drop', (e) => {
      if (dragFrom === null) return;
      e.preventDefault();
      const { target } = dropIndex(bar, e, dragFrom);
      const from = dragFrom;
      dragFrom = null;
      if (target !== from && target !== from + 1) move(from, target);
      else renderPreview();
    });
  }

  // Name and icon of a part, for the palette and the detail panel.
  function slotIcon(id) {
    if (id === 'sep') return icon('separator');
    const slot = Toolbar.SLOTS[id];
    if (slot.group) return el('span', { class: 'ico', html: Toolbar.itemIcon(Toolbar.pickedItem(slot.group, profile(), profile().picks[slot.group]), false) });
    if (slot.color) return el('span', { class: 'ico tb-swatch', style: `--c:${Toolbar.COLORS[0]}` });
    return el('span', { class: 'ico', html: ICONS[slot.icon] });
  }

  // ── Layout panel ────────────────────────────────────────────────────────
  function renderPalette() {
    const box = host.querySelector('#tb-palette');
    if (!box) return;
    const layout = profile().layout;
    const free = Toolbar.SLOT_IDS.filter((id) => !layout.includes(id));
    const at = typeof selected === 'number' ? selected + 1 : layout.length;
    const add = (id) => {
      const next = [...layout];
      next.splice(at, 0, id);
      const clean = Toolbar.cleanLayout(next);
      selected = clean.indexOf(id) >= 0 ? clean.indexOf(id) : null;
      set('layout', clean);
      renderLayout();
    };
    box.replaceChildren(
      ...free.map((id) => el('button', { type: 'button', class: 'tb-chip', onclick: () => add(id), title: t('tbx.add') }, slotIcon(id), el('span', { text: t(Toolbar.SLOTS[id].name) }), icon('plus', 'chip-plus'))),
      el('button', { type: 'button', class: 'tb-chip', onclick: () => add('sep'), disabled: !layout.length }, icon('separator'), el('span', { text: t('tbx.divider') }), icon('plus', 'chip-plus')),
    );
    if (!free.length) box.prepend(el('span', { class: 'muted', text: t('tbx.allAdded') }));
  }

  function renderDetail() {
    const box = host.querySelector('#tb-detail');
    if (!box) return;
    const p = profile();
    const layout = p.layout;
    box.replaceChildren();
    if (selected === null) { box.append(el('p', { class: 'muted', text: t('tbx.nothingSelected') })); return; }
    if (selected === 'window') { box.append(el('p', { class: 'muted', text: t('tbx.locked') })); return; }
    const id = layout[selected];
    if (!id) { selected = null; renderDetail(); return; }

    const vertIcons = vertical ? ['arrowUp', 'arrowDown'] : ['arrowLeft', 'arrowRight'];
    const act = (next, keep) => { selected = keep; set('layout', next); renderLayout(); };
    const swap = (d) => {
      const j = selected + d;
      if (j < 0 || j >= layout.length) return;
      const next = [...layout];
      [next[selected], next[j]] = [next[j], next[selected]];
      act(next, j);
    };
    const remove = () => { const next = layout.filter((_, i) => i !== selected); const clean = Toolbar.cleanLayout(next); act(clean, clean.length ? Math.min(selected, clean.length - 1) : null); };
    const divider = () => { const next = [...layout]; next.splice(selected + 1, 0, 'sep'); act(next, selected); };

    const slot = id === 'sep' ? null : Toolbar.SLOTS[id];
    const title = el('div', { class: 'detail-head' },
      slotIcon(id), el('strong', { text: id === 'sep' ? t('tbx.divider') : t(slot.name) }),
      el('span', { class: 'spacer' }),
      iconBtn(vertIcons[0], t('tbx.moveEarlier'), () => swap(-1), { disabled: selected === 0 }),
      iconBtn(vertIcons[1], t('tbx.moveLater'), () => swap(1), { disabled: selected === layout.length - 1 }),
      id === 'sep' ? null : iconBtn('separator', t('tbx.addDivider'), divider, { disabled: layout[selected + 1] === 'sep' || selected === layout.length - 1 }),
      iconBtn('trash', t('tbx.remove'), remove, { class: 'danger' }),
    );
    box.append(title);
    if (id === 'sep') return;

    const scRow = (label, action, ownKey) => el('div', { class: 'detail-row' }, el('span', { class: 'detail-label', text: label }),
      shortcutField(`a:${action}`, () => actionMap[action], (sc) => { actionMap[action] = sc; return deps.saveShortcut(action, sc); }));

    if (slot.group) {
      const group = slot.group;
      const items = Toolbar.groupItems(group);
      const shown = Toolbar.visibleItems(group, p).map((i) => i.id);
      const pick = Toolbar.pickedItem(group, p, p.picks[group]).id;
      const hiddenOf = () => [...(p.hiddenItems[group] || [])];
      const setHidden = (ids) => {
        const all = { ...p.hiddenItems };
        if (ids.length) all[group] = ids; else delete all[group];
        const picks = { ...p.picks };
        if (picks[group] && ids.includes(picks[group])) delete picks[group];
        set('hiddenItems', all);
        set('picks', picks);
        renderLayout();
      };
      const head = el('div', { class: 'detail-cols' }, el('span', { text: '' }), el('span', { text: t('tbx.colDefault') }), el('span', { text: t('tbx.colShow') }), el('span', { text: group === 'sticker' ? '' : t('tbx.shortcut') }));
      const rows = [];
      let section = null;
      for (const item of items) {
        if (item.section && item.section !== section) { section = item.section; rows.push(el('div', { class: 'detail-section', text: t(section) })); }
        const visible = shown.includes(item.id);
        const radio = el('input', { type: 'radio', name: 'tb-pick', 'aria-label': t('tbx.colDefault'), checked: pick === item.id, disabled: !visible || item.once, onchange: () => { set('picks', { ...p.picks, [group]: item.id }); renderLayout(); } });
        const box2 = el('input', { type: 'checkbox', 'aria-label': t('tbx.colShow'), checked: visible, disabled: visible && shown.length === 1, onchange: (e) => setHidden(e.target.checked ? hiddenOf().filter((x) => x !== item.id) : [...hiddenOf(), item.id]) });
        const name = el('span', { class: 'item-name' }, el('span', { class: 'ico', html: Toolbar.itemIcon(item, false) }), el('span', { text: t(item.key) }));
        const sc = group === 'sticker' ? el('span') : shortcutField(`a:${item.sc}`, () => actionMap[item.sc], (v) => { actionMap[item.sc] = v; return deps.saveShortcut(item.sc, v); });
        rows.push(el('div', { class: `detail-item${visible ? '' : ' off'}` }, name, el('span', { class: 'center' }, radio), el('span', { class: 'center' }, box2), sc));
      }
      box.append(
        ...(group === 'sticker' ? [scRow(t('tbx.stickerShortcut'), 'sticker')] : []),
        el('p', { class: 'muted small', text: t('tbx.itemsHint') }), head, el('div', { class: 'detail-list' }, ...rows));
    } else {
      box.append(scRow(t('tbx.shortcut'), slot.sc));
    }
  }

  function renderLayout() {
    renderPreview();
    renderPalette();
    renderDetail();
  }

  // ── Start and look ──────────────────────────────────────────────────────
  const segmented = (name, options, value, onpick) => el('div', { class: 'segmented', role: 'radiogroup', 'aria-label': name },
    ...options.map((o) => el('button', { type: 'button', role: 'radio', 'aria-checked': String(o.id === value), class: o.id === value ? 'on' : '', title: o.title || o.label, onclick: () => onpick(o.id) }, o.icon ? icon(o.icon) : null, el('span', { text: o.label }))));

  function row(labelKey, descKey, control) {
    return el('div', { class: 'setting-item' },
      el('div', { class: 'setting-info' }, el('h4', { text: t(labelKey) }), descKey ? el('p', { text: typeof descKey === 'string' && descKey.includes('.') ? t(descKey) : descKey }) : null),
      control);
  }

  function renderLook() {
    const box = host.querySelector('#tb-look');
    if (!box) return;
    const p = profile();
    const startHint = el('p', { class: 'muted small', text: t(`tbx.startHint.${p.start}`) });
    const start = segmented(t('tbx.start'), Toolbar.STARTS.map((id) => ({ id, icon: { auto: 'auto', open: 'open', minimized: 'bubble', hidden: 'hidden' }[id], label: t(`tbx.start.${id}`), title: t(`tbx.startHint.${id}`) })), p.start, (id) => { set('start', id); renderLook(); });

    const cells = ['top-left', 'top-center', 'top-right', 'middle-left', null, 'middle-right', 'bottom-left', 'bottom-center', 'bottom-right'];
    const grid = el('div', { class: 'pos-grid', role: 'radiogroup', 'aria-label': t('tbx.position') },
      ...cells.map((c) => c ? el('button', { type: 'button', role: 'radio', 'aria-checked': String(p.position === c), class: `pos-cell${p.position === c ? ' on' : ''}`, title: t(`toolbarPos.${c}`), 'aria-label': t(`toolbarPos.${c}`), onclick: () => { set('position', c); renderLook(); } }) : el('span', { class: 'pos-mid', html: UI.toolbar })));
    const last = el('button', { type: 'button', role: 'radio', 'aria-checked': String(p.position === 'last'), class: `tb-chip${p.position === 'last' ? ' on' : ''}`, onclick: () => { set('position', 'last'); renderLook(); } }, icon('reset'), el('span', { text: t('toolbarPos.last') }));

    const orient = segmented(t('tbx.orientation'), [
      { id: 'last', icon: 'reset', label: t('tbx.ori.last'), title: t('toolbarOri.last') },
      { id: 'horizontal', icon: 'horizontal', label: t('tbx.ori.horizontal') },
      { id: 'vertical', icon: 'vertical', label: t('tbx.ori.vertical') },
    ], p.orientation, (id) => { set('orientation', id); if (id !== 'last') vertical = id === 'vertical'; renderLook(); renderLayout(); });

    const swatches = ['#6366f1', '#0ea5e9', '#22c55e', '#f59e0b', '#ef4444', '#1f2937'];
    const colors = el('div', { class: 'colors' },
      ...swatches.map((c) => el('button', { type: 'button', class: `color${p.iconColor === c ? ' active' : ''}`, style: `background:${c}`, 'aria-label': c, title: c, onclick: () => { set('iconColor', c); renderLook(); renderPreview(); } })),
      el('input', { type: 'color', class: `color color-custom${swatches.includes(p.iconColor) ? '' : ' active'}`, value: p.iconColor, 'aria-label': t('popup.customColor'), title: t('popup.customColor'), oninput: (e) => { set('iconColor', e.target.value); renderPreview(); } }));
    const opacity = el('input', { type: 'range', min: '10', max: '100', step: '5', value: String(p.iconOpacity), 'aria-label': t('popup.iconOpacity') });
    const opacityVal = el('output', { text: `${p.iconOpacity}%` });
    opacity.oninput = () => { opacityVal.textContent = `${opacity.value}%`; set('iconOpacity', Number(opacity.value)); renderPreview(); };

    box.replaceChildren(
      row('tbx.start', null, el('div', { class: 'ctl' }, start, startHint)),
      row('tbx.position', 'tbx.positionDesc', el('div', { class: 'ctl pos-ctl' }, grid, last)),
      row('tbx.orientation', null, orient),
      row('tbx.iconColor', 'tbx.iconDesc', colors),
      row('tbx.iconOpacity', null, el('div', { class: 'range' }, opacity, opacityVal)),
    );
  }

  // ── Websites of a template ──────────────────────────────────────────────
  function renderSites() {
    const box = host.querySelector('#tb-sites');
    if (!box) return;
    const x = current();
    if (!x) {
      box.replaceChildren(el('p', { class: 'muted', text: t('tbx.sitesDefault') }));
      return;
    }
    const msg = el('p', { class: 'tb-error', role: 'alert', hidden: true });
    const input = el('input', { type: 'text', placeholder: t('tbx.sitePlaceholder'), 'aria-label': t('tbx.siteAdd'), autocomplete: 'off', spellcheck: 'false' });
    const addNow = () => {
      const words = input.value.split(/[\s,;]+/).filter(Boolean);
      if (!words.length) return;
      const bad = [];
      const moved = [];
      let next = Toolbar.normalize(stored);
      for (const w of words) {
        const key = Toolbar.parseSite(w);
        if (!key) { bad.push(w); continue; }
        const from = next.templates.find((tp) => tp.sites.includes(key) && tp.id !== x.id);
        if (from) moved.push(`${key} (${from.name})`);
        next = Toolbar.assignSite(next, key, x.id);
      }
      stored = next;
      save();
      input.value = bad.join(' ');
      msg.textContent = [bad.length ? t('tbx.siteInvalid', { sites: bad.join(', ') }) : '', moved.length ? t('tbx.siteMoved', { sites: moved.join(', ') }) : ''].filter(Boolean).join(' ');
      msg.hidden = !msg.textContent;
      msg.classList.toggle('tb-error', bad.length > 0);
      renderSites();
      box.querySelector('input')?.focus();
    };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addNow(); } });
    input.addEventListener('paste', () => setTimeout(addNow, 0));
    const chips = x.sites.length
      ? x.sites.map((s) => el('span', { class: 'tb-chip site-chip' }, icon('site'), el('span', { text: s }), iconBtn('close', t('tbx.siteRemove', { site: s }), () => { x.sites = x.sites.filter((v) => v !== s); save(); renderSites(); }, { class: 'chip-x' })))
      : [el('span', { class: 'muted', text: t('tbx.noSites') })];
    box.replaceChildren(
      el('p', { class: 'muted small', text: t('tbx.sitesHint') }),
      el('div', { class: 'tb-chips' }, ...chips),
      el('div', { class: 'add-row' }, input, el('button', { type: 'button', class: 'btn btn-secondary', onclick: addNow }, icon('plus'), el('span', { text: t('tbx.siteAddButton') }))),
      msg,
    );
    if (msg.textContent) msg.hidden = false;
  }

  // ── Tabs and template header ────────────────────────────────────────────
  function renderTabs() {
    const box = host.querySelector('#tb-tabs');
    if (!box) return;
    const tabBtn = (id, label, iconName) => el('button', { type: 'button', role: 'tab', 'aria-selected': String(tab === id), class: `tab${tab === id ? ' on' : ''}`, onclick: () => { switchTab(id); } }, icon(iconName), el('span', { text: label }));
    box.replaceChildren(
      tabBtn('default', t('tbx.default'), 'star'),
      ...stored.templates.map((x) => tabBtn(x.id, x.name, 'template')),
      el('button', { type: 'button', class: 'tab new', onclick: newTemplate }, icon('plus'), el('span', { text: t('tbx.newTemplate') })),
    );
  }

  function renderHead() {
    const box = host.querySelector('#tb-head');
    if (!box) return;
    const x = current();
    if (!x) { box.replaceChildren(el('p', { class: 'muted', text: t('tbx.defaultHint') })); return; }
    const name = el('input', { type: 'text', class: 'tpl-name', value: x.name, maxlength: '40', 'aria-label': t('tbx.templateName'), placeholder: t('tbx.templateName') });
    name.oninput = () => { x.name = name.value.trim().slice(0, 40) || 'Template'; save(); renderTabs(); };
    box.replaceChildren(
      el('div', { class: 'head-row' },
        el('label', { class: 'head-field' }, el('span', { class: 'muted small', text: t('tbx.templateName') }), name),
        el('div', { class: 'head-field' }, el('span', { class: 'muted small', text: t('tbx.activate') }),
          shortcutField(`t:${x.id}`, () => x.shortcut, (sc) => { x.shortcut = sc; save(); })),
        el('div', { class: 'head-actions' },
          iconBtn('copy', t('tbx.duplicate'), duplicateTemplate),
          iconBtn('trash', t('tbx.delete'), deleteTemplate, { class: 'danger' }))),
      el('p', { class: 'muted small', text: t('tbx.activateHint') }));
  }

  function switchTab(id) {
    tab = id;
    selected = null;
    const o = profile().orientation;
    vertical = o === 'vertical';
    renderAll();
  }

  function newTemplate() {
    const base = profile();
    const x = { ...JSON.parse(JSON.stringify({ start: base.start, position: base.position, orientation: base.orientation, iconColor: base.iconColor, iconOpacity: base.iconOpacity, layout: base.layout, picks: base.picks, hiddenItems: base.hiddenItems })), id: Toolbar.newId(), name: t('tbx.newTemplateName'), sites: [], shortcut: null };
    stored.templates.push(x);
    save();
    switchTab(x.id);
    host.querySelector('.tpl-name')?.select();
  }

  function duplicateTemplate() {
    const x = current();
    const copy = { ...JSON.parse(JSON.stringify(x)), id: Toolbar.newId(), name: t('tbx.copyOf', { name: x.name }).slice(0, 40), sites: [], shortcut: null };
    stored.templates.push(copy);
    save();
    switchTab(copy.id);
  }

  function deleteTemplate() {
    const x = current();
    if (!confirm(t('tbx.deleteConfirm', { name: x.name }))) return;
    stored.templates = stored.templates.filter((v) => v.id !== x.id);
    save();
    switchTab('default');
  }

  function resetLayout() {
    for (const f of ['layout', 'picks', 'hiddenItems']) {
      if (isDefault()) delete stored.default[f]; else delete current()[f];
    }
    if (!isDefault()) { const b = Toolbar.BASE; Object.assign(current(), { layout: [...b.layout], picks: {}, hiddenItems: {} }); }
    selected = null;
    save();
    renderLayout();
  }

  // ── Page ────────────────────────────────────────────────────────────────
  function renderAll() {
    renderTabs();
    renderHead();
    renderLayout();
    renderLook();
    renderSites();
  }

  function build() {
    const panel = deps.panel;
    host.replaceChildren(
      el('div', { class: 'tabs', id: 'tb-tabs', role: 'tablist' }),
      el('div', { id: 'tb-head', class: 'tb-head' }),
      panel('tb-layout', t('tbx.layoutTitle'), 'toolbar', el('div', {},
        el('div', { class: 'stage-bar' },
          el('p', { class: 'muted small', text: t('tbx.layoutHint') }),
          el('div', { class: 'stage-tools' },
            segmented(t('tbx.preview'), [{ id: 'h', icon: 'horizontal', label: t('tbx.ori.horizontal') }, { id: 'v', icon: 'vertical', label: t('tbx.ori.vertical') }], vertical ? 'v' : 'h', (id) => { vertical = id === 'v'; build(); renderAll(); }),
            el('button', { type: 'button', class: 'btn btn-secondary', onclick: resetLayout }, icon('reset'), el('span', { text: t('tbx.resetLayout') })))),
        el('div', { id: 'tb-stage', class: 'tb-stage' }),
        el('h4', { class: 'sub', text: t('tbx.add') }), el('div', { id: 'tb-palette', class: 'tb-chips' }),
        el('h4', { class: 'sub', text: t('tbx.detail') }), el('div', { id: 'tb-detail', class: 'tb-detail' }))),
      panel('tb-look-panel', t('tbx.lookTitle'), 'settings', el('div', { id: 'tb-look', class: 'setting-group' })),
      panel('tb-sites-panel', t('tbx.sitesTitle'), 'globe', el('div', { id: 'tb-sites' })),
    );
    stage = null;
  }

  async function reload(data) {
    stored = Toolbar.normalize(data.toolbarProfiles);
    bubble = { color: data.bubbleColor, opacity: data.bubbleOpacity };
    if (!isDefault() && !current()) tab = 'default';
    if (!host.querySelector('#tb-tabs')) build();
    renderAll();
  }

  function init(options) {
    deps = options;
    host = options.root;
  }

  // Opens the template a site belongs to (the default if none), for the link from the popup.
  function showSite(site) {
    const key = Toolbar.parseSite(site);
    const x = key && stored.templates.find((tp) => tp.sites.includes(key));
    switchTab(x ? x.id : 'default');
  }

  root.WebNoteToolbarEditor = {
    init, reload, showSite, shortcutField, takenBy,
    setActionMap(map) { actionMap = map; },
    refreshLanguage() { if (host && host.querySelector('#tb-tabs')) { build(); renderAll(); } },
  };
})(window);
