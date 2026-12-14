/* Inkwood — shared utilities, icons, dialogs, and worldbuilding schemas */
(function () {
  'use strict';
  const IW = (window.IW = window.IW || {});

  /* ---------------- tiny DOM & data helpers ---------------- */
  IW.qs = (sel, root) => (root || document).querySelector(sel);
  IW.qsa = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  IW.escapeHtml = function (str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };
  IW.escapeAttr = IW.escapeHtml;
  IW.el = function (html) {
    const template = document.createElement('template');
    template.innerHTML = html.trim();
    return template.content.firstElementChild;
  };
  IW.debounce = function (fn, wait) {
    let t;
    const wrapped = function (...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), wait);
    };
    wrapped.cancel = () => clearTimeout(t);
    wrapped.flush = function (...args) {
      clearTimeout(t);
      fn.apply(this, args);
    };
    return wrapped;
  };
  IW.id = function (prefix) {
    const rand = Math.random().toString(36).slice(2, 8);
    return `${prefix || 'id'}-${Date.now().toString(36)}${rand}`;
  };
  IW.hashString = function (str) {
    let h = 0;
    for (let i = 0; i < String(str).length; i++) {
      h = (h << 5) - h + String(str).charCodeAt(i);
      h |= 0;
    }
    return Math.abs(h);
  };
  IW.num = function (n) {
    return new Intl.NumberFormat('en-US').format(Math.round(n || 0));
  };
  IW.compact = function (n) {
    n = Number(n) || 0;
    if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, '') + 'm';
    if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    return String(Math.round(n));
  };
  IW.plural = function (n, one, many) {
    return n === 1 ? one : many || one + 's';
  };
  IW.words = function (text) {
    const stripped = String(text || '')
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/`[^`]*`/g, ' ')
      .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/[#>*_~=|]/g, ' ')
      .trim();
    if (!stripped) return 0;
    return stripped.split(/\s+/).filter((w) => /[0-9A-Za-z\u00C0-\u024F\u0400-\u04FF\u4E00-\u9FFF]/.test(w)).length;
  };
  IW.readingTime = function (words) {
    return Math.max(1, Math.round((words || 0) / 230)) || 0;
  };
  IW.dayStamp = function (ts) {
    return new Date(ts || Date.now()).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  };
  IW.relativeDate = function (ts) {
    if (!ts) return '';
    const d = new Date(ts);
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const day = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const diff = Math.round((start - day) / 86400000);
    if (diff <= 0) return 'Today';
    if (diff === 1) return 'Yesterday';
    if (diff < 7) return diff + ' days ago';
    return IW.dayStamp(ts);
  };
  IW.initials = function (name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };
  IW.isTyping = function (el) {
    if (!el) return false;
    const tag = (el.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable;
  };
  IW.autoGrow = function (el) {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = el.scrollHeight + 'px';
  };
  IW.hexToRgb = function (hex) {
    const h = String(hex || '').replace('#', '');
    if (h.length === 3) return [parseInt(h[0] + h[0], 16), parseInt(h[1] + h[1], 16), parseInt(h[2] + h[2], 16)];
    if (h.length !== 6) return [0, 0, 0];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  };
  IW.luminance = function (hex) {
    const rgb = IW.hexToRgb(hex).map((v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  };
  IW.mix = function (hexA, hexB, amount) {
    const a = IW.hexToRgb(hexA);
    const b = IW.hexToRgb(hexB);
    const t = Math.max(0, Math.min(1, amount));
    const toHex = (v) => Math.round(v).toString(16).padStart(2, '0');
    return '#' + [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t].map(toHex).join('');
  };
  IW.contrastInk = function (hex) {
    return IW.luminance(hex) > 0.46 ? '#1c1509' : '#fffdf5';
  };
  IW.download = function (filename, content, mime) {
    const blob = content instanceof Blob ? content : new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };
  IW.slugify = function (str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'untitled';
  };
  IW.pickFile = function (accept) {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = accept || '';
      input.style.display = 'none';
      document.body.appendChild(input);
      input.addEventListener('change', () => {
        const file = input.files && input.files[0];
        input.remove();
        resolve(file || null);
      });
      // If the picker is cancelled, clean up when the window regains focus.
      window.addEventListener('focus', () => {
        setTimeout(() => {
          if (document.body.contains(input)) {
            input.remove();
            resolve(null);
          }
        }, 1000);
      }, { once: true });
      input.click();
    });
  };

  /* ---------------- event bus ---------------- */
  IW.bus = (function () {
    const listeners = new Map();
    return {
      on(event, fn) {
        if (!listeners.has(event)) listeners.set(event, new Set());
        listeners.get(event).add(fn);
        return () => listeners.get(event) && listeners.get(event).delete(fn);
      },
      emit(event, detail) {
        const set = listeners.get(event);
        if (set) set.forEach((fn) => { try { fn(detail); } catch (err) { console.error(err); } });
        const all = listeners.get('*');
        if (all) all.forEach((fn) => { try { fn(event, detail); } catch (err) { console.error(err); } });
      },
    };
  })();

  /* ---------------- icons ---------------- */
  const P = {
    bookOpen: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    feather: '<path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"/><path d="M16 8 2 22"/><path d="M17.5 15H9"/>',
    pen: '<path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18z"/><path d="M2 2l7.586 7.586"/><circle cx="11" cy="11" r="2"/>',
    network: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98"/>',
    tree: '<path d="M12 3v18"/><path d="M8 7l4-4 4 4"/><path d="M6 14h12"/><path d="M6 14v4a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-4"/>',
    family: '<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M12 7.5v4M5 16.5v-2a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v2"/>',
    map: '<path d="M1 6v16l7-4 8 4 7-4V2l-7 4-8-4-7 4z"/><path d="M8 2v16M16 6v16"/>',
    library: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    palette: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 1 0 0 18c1.66 0 3-1.34 3-3 0-.8-.3-1.5-.8-2-.5-.6-.8-1.3-.8-2 0-1.1.9-2 2-2h1.6c2.1 0 3.9-1.7 3.9-3.8C20 4.6 16.4 3 12 3z"/><circle cx="7.5" cy="10.5" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="16.5" cy="10.5" r="1"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    trash: '<path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4z"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5"/><path d="M12 3v12"/>',
    crosshair: '<circle cx="12" cy="12" r="9"/><path d="M22 12h-4M6 12H2M12 6V2M12 22v-4"/>',
    zoomIn: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35M11 8v6M8 11h6"/>',
    zoomOut: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35M8 11h6"/>',
    maximize: '<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
    minimize: '<path d="M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3"/>',
    chevronLeft: '<path d="M15 18l-6-6 6-6"/>',
    chevronRight: '<path d="M9 18l6-6-6-6"/>',
    chevronDown: '<path d="M6 9l6 6 6-6"/>',
    chevronUp: '<path d="M18 15l-6-6-6 6"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    moreHorizontal: '<circle cx="5" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
    moreVertical: '<circle cx="12" cy="5" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.4" fill="currentColor" stroke="none"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    tag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><circle cx="7" cy="7" r="1.2" fill="currentColor" stroke="none"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18z"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    sparkles: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/>',
    box: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.3 7L12 12l8.7-5M12 22V12"/>',
    scroll: '<path d="M8 3H5a2 2 0 0 0-2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 3h3a2 2 0 0 1 2 2v3M16 21h3a2 2 0 0 0 2-2v-3"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    paw: '<circle cx="12" cy="15" r="4"/><circle cx="6" cy="10" r="2"/><circle cx="10" cy="6" r="2"/><circle cx="14" cy="6" r="2"/><circle cx="18" cy="10" r="2"/>',
    type: '<path d="M4 7V4h16v3M9 20h6M12 4v16"/>',
    columns: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 3v18"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    alignLeft: '<path d="M17 10H3M21 6H3M17 14H3M21 18H3"/>',
    bold: '<path d="M6 4h8a4 4 0 0 1 0 8H6zM6 12h9a4 4 0 0 1 0 8H6z"/>',
    italic: '<path d="M19 4h-9M14 20H5M15 4L9 20"/>',
    quote: '<path d="M10 11H6a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2v-5a4 4 0 0 0-4-4M20 11h-4a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2v-5a4 4 0 0 0-4-4"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="0.8" fill="currentColor"/><circle cx="3.5" cy="12" r="0.8" fill="currentColor"/><circle cx="3.5" cy="18" r="0.8" fill="currentColor"/>',
    arrowLeft: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
    arrowRight: '<path d="M5 12h14M12 5l7 7-7 7"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M16 8l-2.5 5.5L8 16l2.5-5.5z"/>',
    mapPin: '<path d="M21 10c0 7-9 12-9 12s-9-5-9-12a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
    pin: '<path d="M12 17v5"/><path d="M9 3h6l-1 6 4 4v2H6v-2l4-4z"/>',
    logOut: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
    alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/>',
    heart: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>',
    folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    refresh: '<path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
    grip: '<circle cx="9" cy="6" r="1.2" fill="currentColor" stroke="none"/><circle cx="15" cy="6" r="1.2" fill="currentColor" stroke="none"/><circle cx="9" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="9" cy="18" r="1.2" fill="currentColor" stroke="none"/><circle cx="15" cy="18" r="1.2" fill="currentColor" stroke="none"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    fileText: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
    sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
    wand: '<path d="M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8L19 13M17.8 6.2L19 5M3 21l9-9M12.2 6.2L11 5"/>',
    layers: '<path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5M2 12l10 5 10-5"/>',
    external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6M10 14L21 3"/>',
    star: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 21 12 17.77 5.82 21 7 14.14l-5-4.87 6.91-1.01z"/>',
    bookmark: '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
    cornerDown: '<path d="M15 10l5 5-5 5"/><path d="M4 4v7a4 4 0 0 0 4 4h12"/>',
    circle: '<circle cx="12" cy="12" r="8"/>',
    save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
    heading: '<path d="M6 4v16M18 4v16M6 12h12"/>',
    scene: '<path d="M4 12h4M10 12h4M16 12h4"/>',
    link2: '<path d="M15 7h3a5 5 0 0 1 0 10h-3M9 17H6A5 5 0 0 1 6 7h3"/><path d="M8 12h8"/>',
    featherQuill: '<path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"/><path d="M16 8L2 22M17.5 15H9"/>',
  };

  IW.logoMark = function (size) {
    size = size || 26;
    return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M6.5 26C8.6 16.4 15 9.1 26.5 5.8c-.9 10.6-6.2 18-15.7 20.2" fill="currentColor" opacity="0.16"/>
      <path d="M6.5 26C8.6 16.4 15 9.1 26.5 5.8c-.9 10.6-6.2 18-15.7 20.2Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M7.5 28.5C11 21 16 15.8 23 12.5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
      <circle cx="24.5" cy="8" r="1.1" fill="currentColor"/>
    </svg>`;
  };

  IW.icon = function (name, size, extraClass) {
    const inner = P[name];
    if (!inner) return '';
    const s = size || 18;
    return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extraClass ? ` class="${extraClass}"` : ''}>${inner}</svg>`;
  };

  /* ---------------- type & relation schemas ---------------- */
  IW.TYPES = {
    character: {
      label: 'Character', plural: 'Characters', icon: 'user', color: 'var(--type-character)',
      fields: [
        { key: 'role', label: 'Role / Archetype', type: 'text', placeholder: 'Cartographer’s apprentice' },
        { key: 'age', label: 'Age', type: 'text', placeholder: '19' },
        { key: 'pronouns', label: 'Pronouns', type: 'text', placeholder: 'she / her' },
        { key: 'appearance', label: 'Appearance', type: 'area', span: 2 },
        { key: 'personality', label: 'Personality', type: 'area', span: 2 },
        { key: 'motivation', label: 'Motivation', type: 'area', span: 2 },
      ],
    },
    location: {
      label: 'Location', plural: 'Locations', icon: 'mapPin', color: 'var(--type-location)',
      fields: [
        { key: 'region', label: 'Region', type: 'text', placeholder: 'The Western Weald' },
        { key: 'climate', label: 'Climate', type: 'text', placeholder: 'Mild and misty' },
        { key: 'danger', label: 'Danger', type: 'text', placeholder: 'Paths that rearrange' },
        { key: 'sights', label: 'Sights & landmarks', type: 'area', span: 2 },
      ],
    },
    faction: {
      label: 'Faction', plural: 'Factions', icon: 'shield', color: 'var(--type-faction)',
      fields: [
        { key: 'leader', label: 'Leader', type: 'text', placeholder: 'Orla Thane' },
        { key: 'base', label: 'Base', type: 'text', placeholder: 'Emberfall Citadel' },
        { key: 'ethos', label: 'Creed / Ethos', type: 'text', placeholder: 'Never draw a road you have not walked.' },
        { key: 'allies', label: 'Allies', type: 'text' },
        { key: 'rivals', label: 'Rivals', type: 'text' },
      ],
    },
    item: {
      label: 'Item', plural: 'Items', icon: 'box', color: 'var(--type-item)',
      fields: [
        { key: 'origin', label: 'Origin', type: 'text' },
        { key: 'keeper', label: 'Keeper', type: 'text' },
        { key: 'powers', label: 'Properties / Powers', type: 'area', span: 2 },
      ],
    },
    lore: {
      label: 'Lore', plural: 'Lore', icon: 'scroll', color: 'var(--type-lore)',
      fields: [
        { key: 'era', label: 'Era', type: 'text' },
        { key: 'source', label: 'Source', type: 'text' },
      ],
    },
    creature: {
      label: 'Creature', plural: 'Creatures', icon: 'paw', color: 'var(--type-creature)',
      fields: [
        { key: 'habitat', label: 'Habitat', type: 'text' },
        { key: 'traits', label: 'Traits', type: 'text' },
        { key: 'temperament', label: 'Temperament', type: 'area', span: 2 },
      ],
    },
    event: {
      label: 'Event', plural: 'Events', icon: 'calendar', color: 'var(--type-event)',
      fields: [
        { key: 'date', label: 'Date / When', type: 'text' },
        { key: 'participants', label: 'Participants', type: 'text' },
        { key: 'outcome', label: 'Outcome', type: 'area', span: 2 },
      ],
    },
  };
  IW.TYPE_ORDER = ['character', 'location', 'faction', 'item', 'lore', 'creature', 'event'];
  IW.typeMeta = (type) => IW.TYPES[type] || IW.TYPES.character;

  IW.REL = {
    parent: { label: 'Parent', phrase: 'Parent of', inverse: 'Child of', color: 'var(--rel-parent)' },
    spouse: { label: 'Spouse', phrase: 'Spouse of', inverse: 'Spouse of', color: 'var(--rel-spouse)' },
    sibling: { label: 'Sibling', phrase: 'Sibling of', inverse: 'Sibling of', color: 'var(--rel-sibling)' },
    mentor: { label: 'Mentor', phrase: 'Mentor of', inverse: 'Student of', color: 'var(--rel-mentor)' },
    ally: { label: 'Ally', phrase: 'Ally of', inverse: 'Ally of', color: 'var(--rel-ally)' },
    rival: { label: 'Rival', phrase: 'Rival of', inverse: 'Rival of', color: 'var(--rel-rival)' },
    enemy: { label: 'Enemy', phrase: 'Enemy of', inverse: 'Enemy of', color: 'var(--rel-enemy)' },
    member: { label: 'Member', phrase: 'Member of', inverse: 'Has member', color: 'var(--rel-member)' },
    located: { label: 'Located', phrase: 'Located at', inverse: 'Home to', color: 'var(--rel-located)' },
    bond: { label: 'Bond', phrase: 'Bonded with', inverse: 'Bonded with', color: 'var(--rel-bond)' },
    custom: { label: 'Connection', phrase: 'Linked to', inverse: 'Linked from', color: 'var(--rel-custom)' },
  };
  IW.relMeta = (kind) => IW.REL[kind] || IW.REL.custom;

  IW.COVERS = [
    { a: '#e8b04a', b: '#7a3e12', ink: '#fdf3dc', name: 'Honey' },
    { a: '#7fa98b', b: '#1c3a29', ink: '#f2f8ef', name: 'Moss' },
    { a: '#7595c4', b: '#17253a', ink: '#eef3fb', name: 'Ink' },
    { a: '#d99aab', b: '#55212f', ink: '#fdf0f3', name: 'Rose' },
    { a: '#a992d6', b: '#2a1d45', ink: '#f6f1ff', name: 'Violet' },
    { a: '#d68c60', b: '#4a2112', ink: '#fdf1e7', name: 'Ember' },
  ];

  IW.coverVars = function (index) {
    const c = IW.COVERS[Math.abs(index || 0) % IW.COVERS.length];
    return `--cover-a:${c.a};--cover-b:${c.b};--cover-ink:${c.ink}`;
  };

  /* ---------------- world helpers ---------------- */
  IW.findEntity = function (book, id) {
    return (book && book.entities ? book.entities : []).find((e) => e.id === id) || null;
  };
  IW.relationsFor = function (book, id) {
    return (book.relations || []).filter((r) => r.from === id || r.to === id);
  };
  IW.relationPhrase = function (rel, book, entityId) {
    const meta = IW.relMeta(rel.kind);
    const outgoing = rel.from === entityId;
    const other = IW.findEntity(book, outgoing ? rel.to : rel.from);
    const name = other ? other.name : 'Unknown';
    let phrase = outgoing ? meta.phrase : meta.inverse;
    if (rel.kind === 'custom' && rel.label) phrase = outgoing ? rel.label : rel.label;
    return { phrase, name, other, meta, outgoing };
  };
  IW.wordCountBook = function (book) {
    return (book.chapters || []).reduce((sum, ch) => sum + IW.words(ch.content), 0);
  };
  IW.newEntity = function (type, name) {
    const meta = IW.typeMeta(type);
    const fields = {};
    meta.fields.forEach((f) => { fields[f.key] = ''; });
    return {
      id: IW.id(type),
      type,
      name: name || 'New ' + meta.label,
      summary: '',
      description: '',
      tags: [],
      avatar: null,
      fields,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
  };
  IW.ensureFields = function (entity) {
    const meta = IW.typeMeta(entity.type);
    entity.fields = entity.fields || {};
    meta.fields.forEach((f) => { if (entity.fields[f.key] == null) entity.fields[f.key] = ''; });
    entity.tags = Array.isArray(entity.tags) ? entity.tags : [];
    return entity;
  };

  /* ---------------- markdown ---------------- */
  IW.markdown = function (text) {
    const esc = IW.escapeHtml;
    const inline = function (raw) {
      let s = raw;
      const codes = [];
      s = s.replace(/`([^`]+)`/g, function (_, code) {
        codes.push(code);
        return '\u0000CODE' + (codes.length - 1) + '\u0000';
      });
      s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
      s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      s = s.replace(/__([^_]+)__/g, '<strong>$1</strong>');
      s = s.replace(/(^|[\s(])\*([^*\n]+)\*/g, '$1<em>$2</em>');
      s = s.replace(/(^|[\s(])_([^_\n]+)_/g, '$1<em>$2</em>');
      s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>');
      s = s.replace(/\u0000CODE(\d+)\u0000/g, function (_, i) { return '<code>' + codes[Number(i)] + '</code>'; });
      return s;
    };
    const lines = String(text || '').replace(/\r\n/g, '\n').split('\n');
    const out = [];
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      if (!line.trim()) { i++; continue; }
      if (/^```/.test(line)) {
        const lang = line.slice(3).trim();
        const buf = [];
        i++;
        while (i < lines.length && !/^```/.test(lines[i])) { buf.push(lines[i]); i++; }
        i++;
        out.push(`<pre><code${lang ? ` class="language-${esc(lang)}"` : ''}>${esc(buf.join('\n'))}</code></pre>`);
        continue;
      }
      const heading = line.match(/^(#{1,6})\s+(.*)$/);
      if (heading) {
        const level = heading[1].length;
        out.push(`<h${level}>${inline(heading[2].trim())}</h${level}>`);
        i++;
        continue;
      }
      if (/^(-{3,}|—{3,}|\*{3,}|_{3,})$/.test(line.trim())) {
        out.push('<hr>');
        i++;
        continue;
      }
      if (/^>\s?/.test(line)) {
        const buf = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) {
          buf.push(lines[i].replace(/^>\s?/, ''));
          i++;
        }
        out.push('<blockquote><p>' + inline(buf.join(' ')) + '</p></blockquote>');
        continue;
      }
      if (/^[-*+]\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^[-*+]\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^[-*+]\s+/, ''));
          i++;
        }
        out.push('<ul>' + items.map((it) => `<li>${inline(it)}</li>`).join('') + '</ul>');
        continue;
      }
      if (/^\d+\.\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\d+\.\s+/, ''));
          i++;
        }
        out.push('<ol>' + items.map((it) => `<li>${inline(it)}</li>`).join('') + '</ol>');
        continue;
      }
      const buf = [line];
      i++;
      while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|```|>\s?|[-*+]\s+|\d+\.\s+)/.test(lines[i]) && !/^(-{3,}|—{3,}|\*{3,}|_{3,})$/.test(lines[i].trim())) {
        buf.push(lines[i]);
        i++;
      }
      out.push('<p>' + inline(buf.join(' ')) + '</p>');
    }
    return out.join('\n');
  };

  /* ---------------- overlays & dialogs ---------------- */
  IW._overlays = [];
  IW._escHandler = null;

  IW.modal = function (opts) {
    opts = opts || {};
    const overlay = document.createElement('div');
    overlay.className = 'overlay';
    const closeBtn = opts.hideClose ? '' : `<button class="icon-btn sm modal-close" data-close aria-label="Close">${IW.icon('x', 16)}</button>`;
    const footer = opts.footer
      ? `<div class="modal-foot">${opts.footer}</div>`
      : '';
    overlay.innerHTML = `
      <div class="modal ${opts.wide ? 'wide' : ''} ${opts.narrow ? 'narrow' : ''} ${opts.className || ''}" role="dialog" aria-modal="true" aria-label="${IW.escapeAttr(opts.title || 'Dialog')}">
        ${closeBtn}
        <div class="modal-head">
          ${opts.eyebrow ? `<div class="eyebrow">${IW.escapeHtml(opts.eyebrow)}</div>` : ''}
          ${opts.icon ? `<div class="modal-icon">${IW.icon(opts.icon, 22)}</div>` : ''}
          <h2 class="modal-title">${opts.title || ''}</h2>
          ${opts.subtitle ? `<p class="modal-sub">${opts.subtitle}</p>` : ''}
        </div>
        <div class="modal-body">${opts.body || ''}</div>
        ${footer}
      </div>`;
    const host = document.getElementById('overlay-root') || document.body;
    host.appendChild(overlay);
    document.body.classList.add('overlay-open');

    const api = {
      root: overlay,
      close: function () {
        if (!overlay.parentNode) return;
        overlay.remove();
        IW._overlays = IW._overlays.filter((o) => o !== api);
        if (!IW._overlays.length) document.body.classList.remove('overlay-open');
        if (opts.onClose) opts.onClose();
      },
    };
    IW._overlays.push(api);
    overlay.addEventListener('mousedown', function (e) {
      if (e.target === overlay && opts.closeOnScrim !== false) api.close();
    });
    overlay.addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) {
        e.preventDefault();
        api.close();
      }
    });
    if (opts.onMount) opts.onMount({ root: overlay, close: api.close });
    setTimeout(function () {
      const focus = overlay.querySelector('[autofocus], input:not([type=hidden]), textarea, select, button.btn-primary');
      if (focus) focus.focus();
      if (focus && focus.select && focus.tagName === 'INPUT') focus.select();
    }, 60);
    return api;
  };

  IW.confirm = function (opts) {
    opts = opts || {};
    return new Promise((resolve) => {
      let settled = false;
      const finish = (val) => {
        if (settled) return;
        settled = true;
        resolve(val);
      };
      const modal = IW.modal({
        eyebrow: opts.eyebrow || 'A small pause',
        title: opts.title || 'Are you sure?',
        subtitle: opts.message || '',
        icon: opts.danger ? 'alert' : 'info',
        narrow: true,
        onClose: () => finish(false),
        onMount: ({ root, close }) => {
          root.querySelector('[data-confirm]').addEventListener('click', () => {
            finish(true);
            close();
          });
          root.querySelector('[data-cancel]').addEventListener('click', () => {
            finish(false);
            close();
          });
        },
        footer: `
          <button class="btn btn-ghost" data-cancel>Cancel</button>
          <button class="btn ${opts.danger ? 'btn-danger' : 'btn-primary'}" data-confirm>${IW.escapeHtml(opts.confirmLabel || 'Confirm')}</button>`,
      });
      void modal;
    });
  };

  IW.promptModal = function (opts) {
    opts = opts || {};
    return new Promise((resolve) => {
      let settled = false;
      const finish = (val) => { if (!settled) { settled = true; resolve(val); } };
      const modal = IW.modal({
        title: opts.title || 'Rename',
        subtitle: opts.subtitle || '',
        narrow: true,
        onClose: () => finish(null),
        onMount: ({ root, close }) => {
          const input = root.querySelector('#prompt-input');
          const submit = () => {
            const val = input.value.trim();
            if (!val) { input.focus(); return; }
            finish(val);
            close();
          };
          root.querySelector('[data-submit]').addEventListener('click', submit);
          input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
          setTimeout(() => { input.focus(); input.select(); }, 50);
        },
        body: `<div class="field"><label for="prompt-input">${IW.escapeHtml(opts.label || 'Name')}</label><input id="prompt-input" class="input" value="${IW.escapeAttr(opts.value || '')}" placeholder="${IW.escapeAttr(opts.placeholder || '')}" autofocus></div>`,
        footer: `<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" data-submit>${IW.escapeHtml(opts.confirmLabel || 'Save')}</button>`,
      });
      void modal;
    });
  };

  IW.menu = function (anchor, items, opts) {
    opts = opts || {};
    const menu = document.createElement('div');
    menu.className = 'menu';
    items.forEach((item) => {
      if (item.separator) {
        menu.insertAdjacentHTML('beforeend', '<div class="menu-sep"></div>');
        return;
      }
      if (item.labelOnly) {
        menu.insertAdjacentHTML('beforeend', `<div class="menu-label">${IW.escapeHtml(item.labelOnly)}</div>`);
        return;
      }
      const btn = document.createElement('button');
      btn.className = 'menu-item' + (item.danger ? ' danger' : '');
      btn.innerHTML = `${item.icon ? IW.icon(item.icon, 15) : ''}<span>${IW.escapeHtml(item.label)}</span>${item.hint ? `<span class="menu-hint">${IW.escapeHtml(item.hint)}</span>` : ''}`;
      btn.addEventListener('click', () => {
        close();
        if (item.onClick) setTimeout(item.onClick, 10);
      });
      menu.appendChild(btn);
    });
    document.body.appendChild(menu);

    const rect = anchor && anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : { left: (anchor && anchor.x) || 0, right: (anchor && anchor.x) || 0, top: (anchor && anchor.y) || 0, bottom: (anchor && anchor.y) || 0, width: 0, height: 0 };
    const mw = menu.offsetWidth;
    const mh = menu.offsetHeight;
    let left = Math.min(rect.right - mw, window.innerWidth - mw - 10);
    left = Math.max(10, left);
    let top = rect.bottom + 7;
    if (top + mh > window.innerHeight - 10) top = Math.max(10, rect.top - mh - 7);
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';

    let closed = false;
    const close = function () {
      if (closed) return;
      closed = true;
      menu.remove();
      document.removeEventListener('mousedown', outside, true);
      document.removeEventListener('keydown', onKey, true);
      if (opts.onClose) { try { opts.onClose(); } catch (err) { console.error(err); } }
    };
    const outside = function (e) { if (!menu.contains(e.target)) close(); };
    const onKey = function (e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    setTimeout(() => {
      document.addEventListener('mousedown', outside, true);
      document.addEventListener('keydown', onKey, true);
    }, 0);
    return { close, el: menu };
  };

  IW.toast = function (message, type) {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const toast = document.createElement('div');
    toast.className = 'toast ' + (type || 'info');
    const icon = type === 'success' ? 'check' : type === 'error' ? 'alert' : 'info';
    toast.innerHTML = `<span class="toast-icon">${IW.icon(icon, 16)}</span><span>${IW.escapeHtml(message)}</span>`;
    root.appendChild(toast);
    while (root.children.length > 4) root.firstElementChild.remove();
    setTimeout(() => {
      toast.classList.add('out');
      setTimeout(() => toast.remove(), 280);
    }, type === 'error' ? 4600 : 2900);
  };

  IW.closeTopOverlay = function () {
    if (IW._overlays.length) {
      IW._overlays[IW._overlays.length - 1].close();
      return true;
    }
    return false;
  };

  /* ---------------- keyboard helper ---------------- */
  IW.isMod = function (e) {
    return e.metaKey || e.ctrlKey;
  };
})();
