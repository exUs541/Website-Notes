// categories.js - note categories of WebNote
//
// A category is a named, colored group the user creates in the dashboard (All Notes > Manage
// categories). A note belongs to at most one category: `note.category` holds its id. Notes whose
// id no longer exists count as uncategorized. Tags stay as they are: they are free labels, a note
// can have many of them, while a category is one fixed place for the note.
//
// Storage: `categories` = [{ id, name, color }]
// Shared by the dashboard and the content script (note editor and page list).
(function (root) {
  'use strict';
  if (root.WebNoteCategories) return;

  const MAX_NAME = 40;
  const MAX_COUNT = 50;
  const PALETTE = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#8b5cf6', '#64748b'];

  const isColor = (value) => /^#[0-9a-f]{6}$/i.test(String(value || ''));
  const cleanName = (name) => String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);

  function makeId() {
    return `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  }

  // Makes any stored or imported value a safe list: valid fields only, no empty or repeated ids.
  function sanitize(list) {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const out = [];
    for (const item of list) {
      if (!item || typeof item !== 'object') continue;
      const id = String(item.id ?? '').replace(/[^\w-]/g, '').slice(0, 40);
      const name = cleanName(item.name);
      if (!id || !name || seen.has(id)) continue;
      seen.add(id);
      out.push({ id, name, color: isColor(item.color) ? item.color.toLowerCase() : PALETTE[out.length % PALETTE.length] });
      if (out.length >= MAX_COUNT) break;
    }
    return out;
  }

  const find = (list, id) => (id ? list.find((c) => c.id === id) || null : null);

  // The category of a note, or null when it has none (or its category was deleted).
  const of = (list, note) => find(list, note && note.category);

  const nameTaken = (list, name, exceptId) =>
    list.some((c) => c.id !== exceptId && c.name.toLowerCase() === cleanName(name).toLowerCase());

  // The next palette color that is used least, so new categories look different from each other.
  function nextColor(list) {
    const uses = PALETTE.map((color) => list.filter((c) => c.color === color).length);
    return PALETTE[uses.indexOf(Math.min(...uses))];
  }

  root.WebNoteCategories = { PALETTE, MAX_NAME, MAX_COUNT, makeId, sanitize, find, of, cleanName, nameTaken, nextColor, isColor };
})(typeof window !== 'undefined' ? window : globalThis);
