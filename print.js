// print.js - WebNote annotations on paper
//
// The toolbar, the notes and the comment cards float over the page, so a normal printout would
// show none of them. Just before the browser lays out the printout, this adds
//   - a numbered mark [1], [2], … behind every commented text, and
//   - a section at the end of the page with the comments (numbered the same way) and the notes of
//     the page, pictures and sources included.
// Both are taken away again after printing. Highlights print with their colors (see comments.js).
(function (root) {
  'use strict';
  if (root.WebNotePrint) return;

  const Rich = root.WebNoteRich;
  const Comments = root.WebNoteComments;
  const ID = 'webnote-print-appendix';

  let ctx = null;        // { tr, getNotes(), getSrc(id), isActive(), isEnabled() }
  let appendix = null;
  let refs = [];
  let styled = false;

  const CSS = `
#${ID} { display: block; break-before: page; page-break-before: always; margin: 0; padding: 0; background: #fff; color: #111827; font: 13px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; text-align: left; }
#${ID} h2 { margin: 0 0 4px; font: 700 20px/1.3 inherit; color: #111827; }
#${ID} h3 { margin: 22px 0 8px; padding-bottom: 4px; border-bottom: 1px solid #d1d5db; font: 700 15px/1.3 inherit; color: #111827; }
#${ID} .wn-p-meta { margin: 0; color: #6b7280; font-size: 11px; word-break: break-all; }
#${ID} .wn-p-item { margin: 0 0 12px; break-inside: avoid; page-break-inside: avoid; }
#${ID} .wn-p-quote { margin: 0 0 3px; padding-left: 8px; border-left: 3px solid #d97706; color: #4b5563; font-style: italic; }
#${ID} .wn-p-num { font-weight: 700; margin-right: 6px; font-style: normal; color: #111827; }
#${ID} .wn-p-body { margin-left: 11px; }
#${ID} .wn-p-body ul { margin: 2px 0; padding-left: 20px; }
#${ID} .wn-p-body code { padding: 0 3px; background: #f3f4f6; border-radius: 3px; font-family: ui-monospace, Consolas, monospace; font-size: 12px; }
#${ID} .wn-p-note { margin: 0 0 14px; padding: 6px 12px; border-left: 4px solid #cbd5e1; break-inside: avoid-page; }
#${ID} .wn-p-note h4 { margin: 0 0 4px; font: 700 14px/1.3 inherit; color: #111827; }
#${ID} .wn-p-note .wn-p-text { word-break: break-word; }
#${ID} .wn-p-item .wn-media,
#${ID} .wn-p-note .wn-media { break-inside: avoid; page-break-inside: avoid; }
#${ID} .wn-p-note .wn-m-box { border-color: #d1d5db; }
.webnote-print-ref { margin-left: 1px; color: #b45309; font: 700 10px/1 system-ui, sans-serif; vertical-align: super; }
${Rich.figureCss(`#${ID}`)}`;

  function installStyles() {
    if (styled) return;
    styled = true;
    try {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(CSS);
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    } catch (_) { /* the inline style of the section keeps it readable */ }
  }

  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  function build() {
    teardown();
    if (!ctx || !ctx.isActive() || !ctx.isEnabled() || !document.body) return;
    Comments.paintAll(); // text that appeared after the page was loaded
    const items = Comments.forPrint();
    const notes = ctx.getNotes();
    if (!items.length && !notes.length) return;
    installStyles();
    const tr = ctx.tr;

    appendix = el('section');
    appendix.id = ID;
    appendix.style.cssText = 'display: block; break-before: page; page-break-before: always; background: #fff; color: #111827; padding: 0;';
    appendix.append(el('h2', '', tr('print.title')));
    const meta = el('p', 'wn-p-meta', `${document.title || ''}\n${location.href}`.trim());
    meta.style.whiteSpace = 'pre-line';
    appendix.append(meta);

    if (items.length) {
      appendix.append(el('h3', '', tr('print.comments')));
      items.forEach((item, i) => {
        const n = i + 1;
        if (item.last) {
          const mark = el('sup', 'webnote-print-ref', `[${n}]`);
          mark.style.color = Comments.inkOf(item.comment);
          item.last.after(mark);
          refs.push(mark);
        }
        const row = el('div', 'wn-p-item');
        const quote = el('div', 'wn-p-quote');
        quote.style.borderLeftColor = Comments.colorOf(item.comment);
        quote.append(el('span', 'wn-p-num', `[${n}]`), document.createTextNode(item.label.replace(/\s+/g, ' ').slice(0, 220)));
        const body = el('div', 'wn-p-body');
        body.innerHTML = Rich.renderMarkdown(item.comment.body); // escaped by the renderer
        row.append(quote, body);
        if (item.comment.figures) {
          const figs = el('div', 'wn-p-body');
          figs.innerHTML = Rich.sanitizeNoteHtml(item.comment.figures);
          Rich.hydrate(figs, { getSrc: ctx.getSrc, editable: false, onChange() {} });
          row.append(figs);
        }
        appendix.append(row);
      });
    }

    if (notes.length) {
      appendix.append(el('h3', '', tr('print.notes')));
      for (const note of notes) {
        const box = el('article', 'wn-p-note');
        if (note.color) box.style.borderLeftColor = note.color;
        box.append(el('h4', '', note.title || tr('note.untitled')));
        const text = el('div', 'wn-p-text');
        text.innerHTML = Rich.sanitizeNoteHtml(note.content);
        Rich.hydrate(text, { getSrc: ctx.getSrc, editable: false, onChange() {} });
        box.append(text);
        if (note.tags?.length) box.append(el('div', 'wn-p-meta', note.tags.map((t) => `#${t}`).join('  ')));
        appendix.append(box);
      }
    }
    document.body.appendChild(appendix);
  }

  function teardown() {
    refs.forEach((r) => r.remove());
    refs = [];
    appendix?.remove();
    appendix = null;
  }

  function init(context) {
    ctx = context;
    window.addEventListener('beforeprint', build);
    window.addEventListener('afterprint', teardown);
  }

  root.WebNotePrint = { init, build, teardown };
})(self);
