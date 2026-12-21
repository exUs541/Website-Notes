// drawpad.js - a small sketch pad for drawings inside notes
//
// WebNoteDrawPad.open(shadow, { src, onDone(dataUrl) }) shows a pad above the page. `src` is an
// earlier drawing to go on with. The finished picture is handed to onDone as a PNG data URL.
(function (root) {
  'use strict';
  if (root.WebNoteDrawPad) return;

  const tr = (key, params) => root.WebNoteI18n.t(key, params);
  const COLORS = ['#1e293b', '#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#a855f7'];
  const SIZES = [2, 5, 10];
  const PAD = { width: 900, height: 560 };
  const MAX_SIDE = 1800;
  const UNDO_STEPS = 20;

  const ICON = (path) => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  const ICONS = {
    undo: ICON('<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>'),
    eraser: ICON('<path d="m7 21-4.3-4.3a1 1 0 0 1 0-1.4l9-9a1 1 0 0 1 1.4 0l5.6 5.6a1 1 0 0 1 0 1.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>'),
    pen: ICON('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>'),
    clear: ICON('<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>'),
  };

  // Decoded without fetch() or <img>, so that the content security policy of the page cannot get in the way.
  const loadBitmap = (src) => createImageBitmap(root.WebNoteRich.dataUrlToBlob(src));

  async function open(shadow, { src, onDone }) {
    shadow.querySelectorAll('.wn-pad-overlay').forEach((o) => o.remove());

    let base = null;
    if (src) { try { base = await loadBitmap(src); } catch (_) { base = null; } }
    let width = PAD.width;
    let height = PAD.height;
    if (base) {
      const scale = Math.min(1, MAX_SIDE / Math.max(base.width, base.height));
      width = Math.round(base.width * scale);
      height = Math.round(base.height * scale);
    }

    const overlay = document.createElement('div');
    overlay.className = 'wn-pad-overlay';
    overlay.style.pointerEvents = 'all';
    overlay.innerHTML = `
      <div class="wn-pad" role="dialog" aria-label="${root.WebNoteRich.escapeHtml(tr('pad.title'))}">
        <div class="wn-pad-bar">
          <div class="wn-pad-group wn-pad-colors"></div>
          <div class="wn-pad-group wn-pad-sizes"></div>
          <div class="wn-pad-group">
            <button type="button" class="wn-pad-btn" data-tool="pen" title="${root.WebNoteRich.escapeHtml(tr('pad.pen'))}">${ICONS.pen}</button>
            <button type="button" class="wn-pad-btn" data-tool="eraser" title="${root.WebNoteRich.escapeHtml(tr('pad.eraser'))}">${ICONS.eraser}</button>
          </div>
          <div class="wn-pad-group">
            <button type="button" class="wn-pad-btn" data-act="undo" title="${root.WebNoteRich.escapeHtml(tr('pad.undo'))}">${ICONS.undo}</button>
            <button type="button" class="wn-pad-btn" data-act="clear" title="${root.WebNoteRich.escapeHtml(tr('pad.clear'))}">${ICONS.clear}</button>
          </div>
        </div>
        <div class="wn-pad-stage"><canvas class="wn-pad-canvas" width="${width}" height="${height}"></canvas></div>
        <div class="wn-pad-foot">
          <button type="button" class="wn-pad-text" data-act="cancel">${root.WebNoteRich.escapeHtml(tr('common.cancel'))}</button>
          <button type="button" class="wn-pad-text primary" data-act="done">${root.WebNoteRich.escapeHtml(tr('pad.insert'))}</button>
        </div>
      </div>`;
    shadow.appendChild(overlay);

    const canvas = overlay.querySelector('.wn-pad-canvas');
    const g = canvas.getContext('2d', { willReadFrequently: true });
    const paper = () => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, width, height); };
    paper();
    if (base) g.drawImage(base, 0, 0, width, height);

    let color = COLORS[0];
    let size = SIZES[1];
    let tool = 'pen';
    const history = [];

    const colors = overlay.querySelector('.wn-pad-colors');
    COLORS.forEach((c) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'wn-pad-swatch';
      b.style.background = c;
      b.dataset.color = c;
      b.setAttribute('aria-label', c);
      colors.appendChild(b);
    });
    const sizes = overlay.querySelector('.wn-pad-sizes');
    SIZES.forEach((s) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'wn-pad-btn wn-pad-size';
      b.dataset.size = String(s);
      b.title = `${s}px`;
      b.innerHTML = `<span style="width:${s + 4}px;height:${s + 4}px"></span>`;
      sizes.appendChild(b);
    });

    const refresh = () => {
      overlay.querySelectorAll('.wn-pad-swatch').forEach((b) => b.classList.toggle('active', b.dataset.color === color && tool === 'pen'));
      overlay.querySelectorAll('.wn-pad-size').forEach((b) => b.classList.toggle('active', Number(b.dataset.size) === size));
      overlay.querySelectorAll('[data-tool]').forEach((b) => b.classList.toggle('active', b.dataset.tool === tool));
    };
    refresh();

    const snapshot = () => {
      history.push(g.getImageData(0, 0, width, height));
      if (history.length > UNDO_STEPS) history.shift();
    };

    const close = () => {
      overlay.remove();
      document.removeEventListener('keydown', onKey, true);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.stopPropagation(); undo(); }
    };
    document.addEventListener('keydown', onKey, true);

    const undo = () => { const last = history.pop(); if (last) g.putImageData(last, 0, 0); };

    overlay.addEventListener('click', (e) => {
      const t = e.target.closest('button');
      if (!t) { if (e.target === overlay) close(); return; }
      if (t.dataset.color) { color = t.dataset.color; tool = 'pen'; }
      else if (t.dataset.size) size = Number(t.dataset.size);
      else if (t.dataset.tool) tool = t.dataset.tool;
      else if (t.dataset.act === 'undo') undo();
      else if (t.dataset.act === 'clear') { snapshot(); paper(); }
      else if (t.dataset.act === 'cancel') { close(); return; }
      else if (t.dataset.act === 'done') {
        const dataUrl = canvas.toDataURL('image/png');
        close();
        onDone(dataUrl);
        return;
      }
      refresh();
    });

    // Drawing: short lines with round ends between the pointer positions.
    let last = null;
    const point = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * width / r.width, y: (e.clientY - r.top) * height / r.height };
    };
    const style = () => {
      g.strokeStyle = tool === 'eraser' ? '#ffffff' : color;
      g.fillStyle = g.strokeStyle;
      g.lineWidth = tool === 'eraser' ? size * 3 : size;
      g.lineCap = 'round';
      g.lineJoin = 'round';
    };
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      snapshot();
      style();
      last = point(e);
      g.beginPath();
      g.arc(last.x, last.y, g.lineWidth / 2, 0, Math.PI * 2);
      g.fill();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!last) return;
      const p = point(e);
      style();
      g.beginPath();
      g.moveTo(last.x, last.y);
      g.lineTo(p.x, p.y);
      g.stroke();
      last = p;
    });
    const stop = () => { last = null; };
    canvas.addEventListener('pointerup', stop);
    canvas.addEventListener('pointercancel', stop);
  }

  root.WebNoteDrawPad = { open };
})(self);
