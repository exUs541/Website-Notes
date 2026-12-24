// toolbar-editor.js - the toolbar page of the dashboard
//
// Edits the default profile and the templates (see toolbar.js): a picture of the toolbar that can be
// rearranged and grouped, what each function does by default, shortcuts, start behaviour, the websites a
// template is for. The preview is the real toolbar (same markup, same stylesheet), only without its
// flyouts. Changes are a draft until they are saved.
(function (root) {
  'use strict';
  const Toolbar = root.WebNoteToolbar;
  const Shortcuts = root.WebNoteShortcuts;
  const ICONS = root.WebNoteIcons;
  const UI = root.WebNoteUI;
  const I18n = root.WebNoteI18n;
  const t = I18n.t;

  let deps = null; // { store, saveShortcut, panel }
  let host = null; // #tb-root
  let saved = { toolbarProfiles: undefined, bubbleColor: undefined, bubbleOpacity: undefined }; // as in storage
  let stored = Toolbar.normalize(null); // the draft: { default, templates }
  let bubble = { color: undefined, opacity: undefined }; // the default's icon (storage `bubbleColor`, `bubbleOpacity`)
  let actionMap = {}; // the keyboard shortcuts of the functions as stored
  let pending = {}; // shortcuts of functions changed here and not saved yet: { actionId: shortcut | null }
  let dirty = false;
  let tab = 'default'; // 'default' or the id of a template
  let selected = null; // index of the selected part in the bar, 'icon' (the small icon) or null
  let choosingBase = false; // the choice "which template to start from" is open
  let vertical = false; // preview orientation
  let stage = null; // { container, shadow, pv }
  let cssText = null; // content.css, the stylesheet of the real toolbar

  const isDefault = () => tab === 'default';
  const current = () => (isDefault() ? null : stored.templates.find((x) => x.id === tab));
  const profile = () => Toolbar.resolve({ toolbarProfiles: stored, bubbleColor: bubble.color, bubbleOpacity: bubble.opacity }, '', isDefault() ? null : tab).profile;
  const copy = (value) => JSON.parse(JSON.stringify(value));
  const shortcutOf = (id) => (id in pending ? pending[id] : actionMap[id]);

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
  const fnIcon = (fn) => el('span', { class: 'ico', html: Toolbar.itemIcon(fn, false), 'aria-hidden': 'true' });
  const fnName = (id) => t(Toolbar.item(id).key);

  // ── Data ────────────────────────────────────────────────────────────────
  // Every change goes into the draft; nothing reaches the pages before "Save".
  function touch() {
    if (!dirty) { dirty = true; }
    renderSaveBar();
  }

  async function save() {
    const items = { toolbarProfiles: stored };
    // The popup sets these too: they are written only if they were changed here.
    if (bubble.color !== saved.bubbleColor) items.bubbleColor = bubble.color;
    if (bubble.opacity !== saved.bubbleOpacity) items.bubbleOpacity = bubble.opacity;
    const shortcuts = Object.entries(pending);
    saved = copy({ toolbarProfiles: stored, bubbleColor: bubble.color, bubbleOpacity: bubble.opacity });
    pending = {};
    dirty = false;
    renderSaveBar();
    await deps.store(items);
    for (const [id, sc] of shortcuts) {
      actionMap[id] = sc;
      await deps.saveShortcut(id, sc);
    }
  }

  function discard() {
    pending = {};
    dirty = false;
    load(saved);
    if (!isDefault() && !current()) tab = 'default';
    selected = null;
    vertical = profile().orientation === 'vertical';
    renderAll();
  }

  function load(data) {
    saved = copy({ toolbarProfiles: data.toolbarProfiles, bubbleColor: data.bubbleColor, bubbleOpacity: data.bubbleOpacity });
    stored = Toolbar.normalize(data.toolbarProfiles && copy(data.toolbarProfiles));
    bubble = { color: data.bubbleColor, opacity: data.bubbleOpacity };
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
    touch();
  }

  // Who uses a key combination already: the name of the function or template, or null.
  function takenBy(sc, own) {
    for (const a of Shortcuts.ACTIONS) if (`a:${a.id}` !== own && Shortcuts.same(shortcutOf(a.id), sc)) return t(a.key);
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
      e.stopPropagation();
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
  // The shortcut of a function, as part of the draft.
  const actionField = (action) => shortcutField(`a:${action}`, () => shortcutOf(action), (sc) => { pending[action] = sc; touch(); });

  // ── Changing the bar ────────────────────────────────────────────────────
  const barCopy = () => copy(profile().bar);
  const indexOfFn = (bar, id) => bar.findIndex((p) => p !== 'sep' && Toolbar.idsOf(p).includes(id));

  // Takes `bar` as the new toolbar and selects the part holding `select` (a function id) or at `select`.
  function commit(bar, select = null) {
    const clean = Toolbar.cleanBar(bar);
    if (typeof select === 'string') selected = indexOfFn(clean, select);
    else selected = typeof select === 'number' && clean.length ? Math.max(0, Math.min(select, clean.length - 1)) : select;
    if (selected === -1) selected = null;
    set('bar', clean);
    renderLayout();
  }

  // Takes functions out of the bar, wherever they are.
  function without(bar, ids) {
    return bar.map((part) => {
      if (part === 'sep') return part;
      if (typeof part === 'string') return ids.includes(part) ? null : part;
      const items = part.items.filter((id) => !ids.includes(id));
      return items.length ? { ...part, items } : null;
    }).filter((part) => part !== null);
  }

  // Puts `ids` into the button that holds `target`.
  function groupInto(ids, target) {
    const bar = without(barCopy(), ids);
    const i = indexOfFn(bar, target);
    if (i < 0) return;
    const part = bar[i];
    const items = typeof part === 'string' ? [part, ...ids] : [...part.items, ...ids];
    bar[i] = typeof part === 'string' ? { items } : { ...part, items };
    commit(bar, target);
  }

  function move(from, to) {
    const bar = barCopy();
    const [part] = bar.splice(from, 1);
    const at = to > from ? to - 1 : to;
    bar.splice(at, 0, part);
    commit(bar, part === 'sep' ? at : Toolbar.idsOf(part)[0]);
  }

  // ── Preview ─────────────────────────────────────────────────────────────
  const PREVIEW_CSS = `
    :host { display: block; }
    .pv { display: flex; align-items: center; justify-content: center; gap: 28px; padding: 22px 20px; flex-wrap: wrap; min-height: 96px; box-sizing: border-box; }
    .pv .webnote-drawbar { position: relative !important; transform: none !important; left: auto !important; top: auto !important; display: inline-flex; }
    .pv .db-full { transition: none; }
    .pv [data-index] { cursor: grab; }
    .pv [data-index]:active { cursor: grabbing; }
    .pv .pv-selected { outline: 2px solid var(--primary); outline-offset: 2px; border-radius: 8px; }
    .pv .db-sep[data-index] { position: relative; }
    .pv .db-sep[data-index]::before { content: ""; position: absolute; inset: -6px -5px; }
    .pv .db-sep.pv-selected { outline-offset: 0; }
    .pv .pv-before { box-shadow: -3px 0 0 var(--primary); }
    .pv .pv-after { box-shadow: 3px 0 0 var(--primary); }
    .pv .pv-into { outline: 2px dashed var(--primary); outline-offset: 2px; border-radius: 8px; }
    .pv.vert .pv-before { box-shadow: 0 -3px 0 var(--primary); }
    .pv.vert .pv-after { box-shadow: 0 3px 0 var(--primary); }
    .pv .webnote-drawbar.minimized { width: 32px; height: 32px; cursor: pointer; overflow: visible; }
    .pv .webnote-drawbar.minimized.pv-selected { border-radius: 11px; outline-offset: 3px; }
    .pv .webnote-drawbar .db-main, .pv .db-caret { pointer-events: none; }
  `;

  async function ensureStage(container) {
    if (stage && stage.container === container) return stage;
    if (cssText === null) cssText = await (await fetch(chrome.runtime.getURL('content.css'))).text();
    if (stage && stage.container === container) return stage;
    const shadow = container.shadowRoot || container.attachShadow({ mode: 'open' });
    shadow.replaceChildren(
      el('style', { text: cssText }),
      el('style', { text: PREVIEW_CSS }),
      root.WNEffects.defs(), // the colors of the stickers
      el('div', { class: 'pv', id: 'pv' }),
    );
    stage = { container, shadow, pv: shadow.getElementById('pv') };
    return stage;
  }

  // Where the pointer would drop the dragged part: onto another button (to group them) or between two.
  function dropSpot(bar, e, from) {
    const parts = [...bar.querySelectorAll('.db-full > [data-index]')];
    const layout = profile().bar;
    const groupable = (p) => p !== 'sep' && !(typeof p === 'string' && Toolbar.item(p).palette);
    const pos = vertical ? e.clientY : e.clientX;
    for (const node of parts) {
      const r = node.getBoundingClientRect();
      const [start, size] = vertical ? [r.top, r.height] : [r.left, r.width];
      const index = Number(node.dataset.index);
      if (index !== from && pos >= start + size * 0.25 && pos <= start + size * 0.75 && groupable(layout[from]) && groupable(layout[index])) return { into: index, node, parts };
      if (pos < start + size / 2) return { before: index, node, parts };
    }
    return { before: layout.length, node: null, parts };
  }

  async function renderPreview() {
    const box = host.querySelector('#tb-stage');
    if (!box) return;
    const { shadow, pv } = await ensureStage(box);
    const p = profile(); // read after the wait, so the newest state is drawn
    pv.className = `pv${vertical ? ' vert' : ''}`;
    const bar = el('div', { class: `webnote-drawbar${vertical ? ' vertical' : ''}`, id: 'pv-bar', html: Toolbar.markup(p, { vert: vertical, menus: false, color: Toolbar.COLORS[0] }) });
    const n = parseInt(p.iconColor.slice(1), 16);
    const ink = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 160 ? '#15171c' : '#ffffff';
    const small = el('div', { class: `webnote-drawbar minimized${selected === 'icon' ? ' pv-selected' : ''}`, id: 'pv-icon', role: 'button', tabindex: '0', title: t('tbx.smallIcon'), 'aria-label': t('tbx.smallIcon'), style: `--webnote-bubble-color:${p.iconColor};--webnote-bubble-ink:${ink};opacity:${p.iconOpacity / 100}`, html: `<div class="db-min-icon">${ICONS.highlighter}</div>` });
    pv.replaceChildren(bar, small);
    I18n.apply(shadow);
    const pick = (what) => { selected = what; renderPreview(); renderDetail(); };
    small.addEventListener('click', () => pick('icon'));
    small.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick('icon'); } });
    const full = bar.querySelector('.db-full');
    // Buttons of the bar only select; nothing in the preview acts.
    bar.addEventListener('click', (e) => e.preventDefault(), true);
    if (typeof selected === 'number') bar.querySelector(`.db-full > [data-index="${selected}"]`)?.classList.add('pv-selected');
    let dragFrom = null;
    const clearMarks = () => full.querySelectorAll('.pv-before, .pv-after, .pv-into').forEach((node) => node.classList.remove('pv-before', 'pv-after', 'pv-into'));
    full.querySelectorAll(':scope > [data-index]').forEach((part) => {
      part.draggable = true;
      const index = Number(part.dataset.index);
      part.addEventListener('click', (e) => { e.stopPropagation(); pick(index); });
      part.addEventListener('dragstart', (e) => { dragFrom = index; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(index)); });
      part.addEventListener('dragend', () => { dragFrom = null; clearMarks(); });
    });
    full.addEventListener('dragover', (e) => {
      if (dragFrom === null) return;
      e.preventDefault();
      const spot = dropSpot(bar, e, dragFrom);
      clearMarks();
      if (spot.into !== undefined) spot.node.classList.add('pv-into');
      else if (spot.node) spot.node.classList.add('pv-before');
      else spot.parts[spot.parts.length - 1]?.classList.add('pv-after');
    });
    full.addEventListener('drop', (e) => {
      if (dragFrom === null) return;
      e.preventDefault();
      const spot = dropSpot(bar, e, dragFrom);
      const from = dragFrom;
      dragFrom = null;
      clearMarks();
      if (spot.into !== undefined) {
        const layout = profile().bar;
        groupInto(Toolbar.idsOf(layout[from]), Toolbar.idsOf(layout[spot.into])[0]);
      } else if (spot.before !== from && spot.before !== from + 1) move(from, spot.before);
    });
  }

  // ── Palette: functions that are not in the bar ──────────────────────────
  function renderPalette() {
    const box = host.querySelector('#tb-palette');
    if (!box) return;
    const bar = profile().bar;
    const used = new Set(bar.flatMap(Toolbar.idsOf));
    const at = typeof selected === 'number' ? selected + 1 : bar.length;
    const add = (id) => {
      const next = barCopy();
      next.splice(at, 0, id);
      commit(next, id === 'sep' ? at : id);
    };
    const chip = (fn) => {
      const compact = Boolean(fn.section); // stickers: the picture is enough, the name is the tooltip
      return el('button', { type: 'button', class: `tb-chip${compact ? ' compact' : ''}`, onclick: () => add(fn.id), title: compact ? t(fn.key) : t('tbx.add'), 'aria-label': t(fn.key) },
        fnIcon(fn), compact ? null : el('span', { text: t(fn.key) }));
    };
    const rows = Toolbar.CATS.map((cat) => {
      const free = Toolbar.catItems(cat).filter((fn) => !used.has(fn.id));
      return free.length ? el('div', { class: 'palette-row' }, el('span', { class: 'palette-cat', text: t(`toolbarPart.${cat}`) }), el('div', { class: 'tb-chips' }, ...free.map(chip))) : null;
    }).filter(Boolean);
    const divider = el('button', { type: 'button', class: 'tb-chip', onclick: () => add('sep'), disabled: !bar.length }, icon('separator'), el('span', { text: t('tbx.divider') }));
    box.replaceChildren(
      ...(rows.length ? rows : [el('p', { class: 'muted', text: t('tbx.allAdded') })]),
      el('div', { class: 'palette-row' }, el('span', { class: 'palette-cat', text: t('tbx.divider') }), el('div', { class: 'tb-chips' }, divider)),
    );
  }

  // ── Settings of what is selected ────────────────────────────────────────
  const detailHead = (mark, title, ...actions) => el('div', { class: 'detail-head' }, mark, el('strong', { text: title }), el('span', { class: 'spacer' }), ...actions);
  const detailRow = (label, control) => el('div', { class: 'detail-row' }, el('span', { class: 'detail-label', text: label }), control);

  // A list to choose a function or a button from; choosing does `onpick(value)`.
  function chooser(placeholder, options, onpick) {
    const select = el('select', { class: 'tb-select', 'aria-label': placeholder }, el('option', { value: '', text: placeholder }), ...options);
    select.onchange = () => { if (select.value !== '') onpick(select.value); };
    return select;
  }

  // The functions that can join the button holding `ids`, by category.
  function joinable(ids) {
    const used = new Set(profile().bar.flatMap(Toolbar.idsOf));
    return Toolbar.CATS.map((cat) => {
      const list = Toolbar.catItems(cat).filter((fn) => !fn.palette && !ids.includes(fn.id));
      return list.length ? el('optgroup', { label: t(`toolbarPart.${cat}`) }, ...list.map((fn) => el('option', { value: fn.id, text: used.has(fn.id) ? t('tbx.movesHere', { name: t(fn.key) }) : t(fn.key) }))) : null;
    }).filter(Boolean);
  }

  function iconDetail(p) {
    const swatches = ['#6366f1', '#0ea5e9', '#22c55e', '#f59e0b', '#ef4444', '#1f2937'];
    const paint = (c) => { set('iconColor', c); renderPreview(); };
    const colors = el('div', { class: 'colors' },
      ...swatches.map((c) => el('button', { type: 'button', class: `color${p.iconColor === c ? ' active' : ''}`, style: `background:${c}`, 'aria-label': c, title: c, onclick: () => { paint(c); renderDetail(); } })),
      el('input', { type: 'color', class: `color color-custom${swatches.includes(p.iconColor) ? '' : ' active'}`, value: p.iconColor, 'aria-label': t('popup.customColor'), title: t('popup.customColor'), oninput: (e) => paint(e.target.value) }));
    const opacity = el('input', { type: 'range', min: '10', max: '100', step: '5', value: String(p.iconOpacity), 'aria-label': t('popup.iconOpacity') });
    const value = el('output', { text: `${p.iconOpacity}%` });
    opacity.oninput = () => { value.textContent = `${opacity.value}%`; set('iconOpacity', Number(opacity.value)); renderPreview(); };
    return [
      detailHead(icon('bubble'), t('tbx.smallIcon')),
      el('p', { class: 'muted small', text: t('tbx.iconDesc') }),
      detailRow(t('tbx.iconColor'), colors),
      detailRow(t('tbx.iconOpacity'), el('div', { class: 'range' }, opacity, value)),
    ];
  }

  function partDetail(p) {
    const bar = p.bar;
    const part = bar[selected];
    const isSep = part === 'sep';
    const ids = Toolbar.idsOf(part);
    const isGroup = !isSep && typeof part !== 'string';
    const fn = isSep || isGroup ? null : Toolbar.item(part);
    const arrows = vertical ? ['arrowUp', 'arrowDown'] : ['arrowLeft', 'arrowRight'];
    const actions = [
      iconBtn(arrows[0], t('tbx.moveEarlier'), () => move(selected, selected - 1), { disabled: selected === 0 }),
      iconBtn(arrows[1], t('tbx.moveLater'), () => move(selected, selected + 2), { disabled: selected === bar.length - 1 }),
      isSep ? null : iconBtn('separator', t('tbx.addDivider'), () => { const next = barCopy(); next.splice(selected + 1, 0, 'sep'); commit(next, ids[0]); }, { disabled: selected === bar.length - 1 || bar[selected + 1] === 'sep' }),
      isGroup ? iconBtn('ungroup', t('tbx.separateAll'), () => { const next = barCopy(); next.splice(selected, 1, ...ids); commit(next, ids[0]); }) : null,
      iconBtn('trash', t('tbx.remove'), () => commit(barCopy().filter((_, i) => i !== selected), selected), { class: 'danger' }),
    ];
    if (isSep) return [detailHead(icon('separator'), t('tbx.divider'), ...actions)];

    const out = [];
    if (!isGroup) {
      out.push(detailHead(fnIcon(fn), t(fn.key), ...actions));
      if (fn.sc) out.push(detailRow(t(fn.cat === 'sticker' ? 'tbx.stickerShortcut' : 'tbx.shortcut'), actionField(fn.sc)));
      if (!fn.palette) {
        const others = bar.map((other, i) => ({ other, i })).filter(({ other, i }) => i !== selected && other !== 'sep' && !(typeof other === 'string' && Toolbar.item(other).palette));
        const label = (other) => Toolbar.idsOf(other).map(fnName).slice(0, 3).join(', ') + (Toolbar.idsOf(other).length > 3 ? ', …' : '');
        out.push(
          detailRow(t('tbx.addHere'), chooser(t('tbx.addToGroup'), joinable(ids), (id) => groupInto([id], part))),
          detailRow(t('tbx.moveHere'), chooser(t('tbx.moveInto'), others.map(({ other }) => el('option', { value: Toolbar.idsOf(other)[0], text: label(other) })), (target) => groupInto([part], target))));
      }
      return out;
    }

    const main = Toolbar.pickIn(part, part.pick);
    out.push(detailHead(fnIcon(main), t('tbx.groupOf', { count: ids.length }), ...actions),
      el('p', { class: 'muted small', text: t('tbx.itemsHint') }));
    const setPick = (id) => { const next = barCopy(); next[selected] = id ? { items: ids, pick: id } : { items: ids }; commit(next, ids[0]); };
    const radio = (id, label) => el('input', { type: 'radio', name: 'tb-pick', 'aria-label': `${t('tbx.colDefault')}: ${label}`, checked: (part.pick || '') === id, onchange: () => setPick(id) });
    const reorder = (i, d) => { const next = barCopy(); const items = next[selected].items; [items[i], items[i + d]] = [items[i + d], items[i]]; commit(next, items[0]); };
    const rows = [
      el('div', { class: 'detail-item' }, el('span', { class: 'item-name' }, icon('reset'), el('span', { text: t('tbx.lastUsed') })), el('span', { class: 'center' }, radio('', t('tbx.lastUsed'))), el('span'), el('span')),
    ];
    let stickerField = false;
    ids.forEach((id, i) => {
      const item = Toolbar.item(id);
      // The stickers share one shortcut: it is offered on the first of them.
      let shortcut = el('span');
      if (item.sc && !(item.cat === 'sticker' && stickerField)) shortcut = actionField(item.sc);
      if (item.cat === 'sticker') stickerField = true;
      rows.push(el('div', { class: 'detail-item' },
        el('span', { class: 'item-name' }, fnIcon(item), el('span', { text: t(item.key) })),
        el('span', { class: 'center' }, item.once ? null : radio(id, t(item.key))),
        shortcut,
        el('span', { class: 'row-actions' },
          iconBtn('arrowUp', t('tbx.moveEarlier'), () => reorder(i, -1), { disabled: i === 0 }),
          iconBtn('arrowDown', t('tbx.moveLater'), () => reorder(i, 1), { disabled: i === ids.length - 1 }),
          iconBtn('split', t('tbx.separate'), () => { const next = without(barCopy(), [id]); const at = indexOfFn(next, ids.find((x) => x !== id)); next.splice(at + 1, 0, id); commit(next, id); }),
          iconBtn('close', t('tbx.removeFromBar'), () => commit(without(barCopy(), [id]), ids.find((x) => x !== id))))));
    });
    out.push(
      el('div', { class: 'detail-cols' }, el('span'), el('span', { text: t('tbx.colDefault') }), el('span', { text: t('tbx.shortcut') }), el('span')),
      el('div', { class: 'detail-list' }, ...rows),
      detailRow(t('tbx.addHere'), chooser(t('tbx.addToGroup'), joinable(ids), (id) => groupInto([id], ids[0]))));
    return out;
  }

  function renderDetail() {
    const box = host.querySelector('#tb-detail');
    if (!box) return;
    const p = profile();
    if (typeof selected === 'number' && !p.bar[selected]) selected = null;
    const list = box.querySelector('.detail-list');
    const scrolled = list ? list.scrollTop : 0;
    if (selected === null) box.replaceChildren(el('p', { class: 'muted', text: t('tbx.nothingSelected') }));
    else box.replaceChildren(...(selected === 'icon' ? iconDetail(p) : partDetail(p)));
    const next = box.querySelector('.detail-list');
    if (next) next.scrollTop = scrolled;
  }

  function renderTools() {
    const box = host.querySelector('#tb-tools');
    if (!box) return;
    box.replaceChildren(
      segmented(t('tbx.preview'), [{ id: 'h', icon: 'horizontal', label: t('tbx.ori.horizontal') }, { id: 'v', icon: 'vertical', label: t('tbx.ori.vertical') }], vertical ? 'v' : 'h', (id) => { vertical = id === 'v'; renderLayout(); }),
      el('button', { type: 'button', class: 'btn btn-secondary', onclick: resetLayout }, icon('reset'), el('span', { text: t('tbx.resetLayout') })),
    );
  }

  function renderLayout() {
    renderTools();
    renderPreview();
    renderPalette();
    renderDetail();
  }

  // ── Start ───────────────────────────────────────────────────────────────
  const segmented = (name, options, value, onpick) => el('div', { class: 'segmented', role: 'radiogroup', 'aria-label': name },
    ...options.map((o) => el('button', { type: 'button', role: 'radio', 'aria-checked': String(o.id === value), class: o.id === value ? 'on' : '', title: o.title || o.label, onclick: () => onpick(o.id) }, o.icon ? icon(o.icon) : null, el('span', { text: o.label }))));

  function row(labelKey, descKey, control) {
    return el('div', { class: 'setting-item' },
      el('div', { class: 'setting-info' }, el('h4', { text: t(labelKey) }), descKey ? el('p', { text: t(descKey) }) : null),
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

    box.replaceChildren(
      row('tbx.start', null, el('div', { class: 'ctl' }, start, startHint)),
      row('tbx.position', 'tbx.positionDesc', el('div', { class: 'ctl pos-ctl' }, grid, last)),
      row('tbx.orientation', null, orient),
    );
  }

  // ── Websites of a template ──────────────────────────────────────────────
  function renderSites() {
    const box = host.querySelector('#tb-sites');
    if (!box) return;
    const x = current();
    box.closest('.panel').hidden = !x; // the default has no list: it applies everywhere else
    if (!x) return;
    const msg = el('p', { class: 'tb-error', role: 'alert', hidden: true });
    const input = el('input', { type: 'text', placeholder: t('tbx.sitePlaceholder'), 'aria-label': t('tbx.siteAdd'), autocomplete: 'off', spellcheck: 'false' });
    const changed = () => { touch(); renderTabs(); renderSites(); };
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
      changed();
      // The list was built again; the message goes to the new one.
      const note = box.querySelector('[role="alert"]');
      note.textContent = [bad.length ? t('tbx.siteInvalid', { sites: bad.join(', ') }) : '', moved.length ? t('tbx.siteMoved', { sites: moved.join(', ') }) : ''].filter(Boolean).join(' ');
      note.hidden = !note.textContent;
      const field = box.querySelector('input');
      field.value = bad.join(' ');
      field.focus();
    };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addNow(); } });
    input.addEventListener('paste', () => setTimeout(addNow, 0));
    const chips = x.sites.length
      ? x.sites.map((s) => el('span', { class: 'tb-chip site-chip' }, icon('site'), el('span', { text: s }), iconBtn('close', t('tbx.siteRemove', { site: s }), () => { current().sites = current().sites.filter((v) => v !== s); changed(); }, { class: 'chip-x' })))
      : [el('span', { class: 'muted', text: t('tbx.noSites') })];
    box.replaceChildren(
      el('div', { class: 'tb-chips' }, ...chips),
      el('div', { class: 'add-row' }, input, el('button', { type: 'button', class: 'btn btn-secondary', onclick: addNow }, icon('plus'), el('span', { text: t('tbx.siteAddButton') }))),
      el('p', { class: 'muted small', text: t('tbx.sitesHint') }),
      msg,
    );
  }

  // ── Tabs, save bar and template header ──────────────────────────────────
  function renderSaveBar() {
    const box = host.querySelector('#tb-save');
    if (!box) return;
    box.classList.toggle('dirty', dirty);
    box.replaceChildren(
      el('span', { class: 'save-state', role: 'status', text: t(dirty ? 'tbx.unsaved' : 'tbx.saved') }),
      iconBtn('reset', t('tbx.discard'), discard, { disabled: !dirty }),
      el('button', { type: 'button', class: 'btn btn-primary save-btn', title: t('tbx.save'), 'aria-label': t('tbx.save'), disabled: !dirty, onclick: save }, icon('save')),
    );
  }

  function renderTabs() {
    const box = host.querySelector('#tb-tabs');
    if (!box) return;
    const tabBtn = (id, label, iconName, count) => el('button', { type: 'button', role: 'tab', 'aria-selected': String(tab === id), class: `tab${tab === id ? ' on' : ''}`, onclick: () => { switchTab(id); } }, icon(iconName), el('span', { text: label }), count ? el('span', { class: 'tab-count', title: t('tbx.sitesTitle'), text: String(count) }) : null);
    box.replaceChildren(
      tabBtn('default', t('tbx.default'), 'star'),
      ...stored.templates.map((x) => tabBtn(x.id, x.name, 'template', x.sites.length)),
      el('button', { type: 'button', class: `tab new${choosingBase ? ' open' : ''}`, 'aria-expanded': String(choosingBase), onclick: () => { if (!stored.templates.length) return newTemplate(null); choosingBase = !choosingBase; renderTabs(); } }, icon('plus'), el('span', { text: t('tbx.newTemplate') })),
    );
    const choice = host.querySelector('#tb-base');
    choice.hidden = !choosingBase;
    const from = (id, label, iconName) => el('button', { type: 'button', class: 'tb-chip', onclick: () => newTemplate(id) }, icon(iconName), el('span', { text: label }));
    choice.replaceChildren(el('span', { class: 'muted small', text: t('tbx.basedOn') }), from(null, t('tbx.default'), 'star'), ...stored.templates.map((x) => from(x.id, x.name, 'template')));
  }

  function renderHead() {
    const box = host.querySelector('#tb-head');
    if (!box) return;
    const x = current();
    if (!x) { box.replaceChildren(el('p', { class: 'muted', text: t('tbx.defaultHint') })); return; }
    const name = el('input', { type: 'text', class: 'tpl-name', value: x.name, maxlength: '40', 'aria-label': t('tbx.templateName'), placeholder: t('tbx.templateName') });
    name.oninput = () => { current().name = name.value.trim().slice(0, 40) || 'Template'; touch(); renderTabs(); };
    box.replaceChildren(
      el('div', { class: 'head-row' },
        el('label', { class: 'head-field' }, el('span', { class: 'muted small', text: t('tbx.templateName') }), name),
        el('div', { class: 'head-field' }, el('span', { class: 'muted small', text: t('tbx.activate') }),
          shortcutField(`t:${x.id}`, () => current()?.shortcut, (sc) => { current().shortcut = sc; touch(); })),
        el('div', { class: 'head-actions' },
          iconBtn('copy', t('tbx.duplicate'), () => newTemplate(current().id)),
          iconBtn('trash', t('tbx.delete'), deleteTemplate, { class: 'danger' }))),
      el('p', { class: 'muted small', text: t('tbx.activateHint') }));
  }

  function switchTab(id) {
    tab = id;
    selected = null;
    choosingBase = false;
    vertical = profile().orientation === 'vertical';
    renderAll();
  }

  // A new template that starts as a copy of the default (`baseId` null) or of another template.
  function newTemplate(baseId) {
    const base = baseId ? stored.templates.find((x) => x.id === baseId) : null;
    const p = Toolbar.resolve({ toolbarProfiles: stored, bubbleColor: bubble.color, bubbleOpacity: bubble.opacity }, '', baseId).profile;
    const x = {
      ...copy({ start: p.start, position: p.position, orientation: p.orientation, iconColor: p.iconColor, iconOpacity: p.iconOpacity, bar: p.bar }),
      id: Toolbar.newId(), name: (base ? t('tbx.copyOf', { name: base.name }) : t('tbx.newTemplateName')).slice(0, 40), sites: [], shortcut: null,
    };
    stored.templates.push(x);
    touch();
    switchTab(x.id);
    host.querySelector('.tpl-name')?.select();
  }

  function deleteTemplate() {
    const x = current();
    if (!confirm(t('tbx.deleteConfirm', { name: x.name }))) return;
    stored.templates = stored.templates.filter((v) => v.id !== x.id);
    touch();
    switchTab('default');
  }

  function resetLayout() {
    if (isDefault()) delete stored.default.bar;
    else current().bar = Toolbar.defaultBar();
    selected = null;
    touch();
    renderLayout();
  }

  // ── Page ────────────────────────────────────────────────────────────────
  function renderAll() {
    renderSaveBar();
    renderTabs();
    renderHead();
    renderSites();
    renderLayout();
    renderLook();
  }

  function build() {
    const panel = deps.panel;
    host.replaceChildren(
      el('div', { class: 'tb-save', id: 'tb-save' }),
      el('div', { class: 'tabs', id: 'tb-tabs', role: 'tablist' }),
      el('div', { class: 'tb-base', id: 'tb-base', hidden: true }),
      el('div', { id: 'tb-head', class: 'tb-head' }),
      panel('tb-sites-panel', t('tbx.sitesTitle'), 'globe', el('div', { id: 'tb-sites' })),
      panel('tb-layout', t('tbx.layoutTitle'), 'toolbar', el('div', {},
        el('div', { class: 'stage-bar' }, el('p', { class: 'muted small', text: t('tbx.layoutHint') }), el('div', { class: 'stage-tools', id: 'tb-tools' })),
        el('div', { id: 'tb-stage', class: 'tb-stage' }),
        el('div', { id: 'tb-detail', class: 'tb-detail' }),
        el('h4', { class: 'sub', text: t('tbx.add') }), el('div', { id: 'tb-palette', class: 'tb-palette' }))),
      panel('tb-look-panel', t('tbx.lookTitle'), 'settings', el('div', { id: 'tb-look', class: 'setting-group' })),
    );
    stage = null;
  }

  // The stored settings changed. A draft that is being edited is not overwritten.
  async function reload(data) {
    if (dirty) return;
    load(data);
    if (!isDefault() && !current()) tab = 'default';
    if (!host.querySelector('#tb-tabs')) build();
    renderAll();
  }

  function init(options) {
    deps = options;
    host = options.root;
    document.body.append(root.WNEffects.defs()); // for the sticker icons in the lists
    // Unsaved changes are not lost by accident.
    root.addEventListener('beforeunload', (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
    root.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && dirty && host.offsetParent) { e.preventDefault(); save(); }
    });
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
