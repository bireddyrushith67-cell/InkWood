/* Inkwood — library store, persistence, assets, and settings */
(function () {
  'use strict';
  const IW = (window.IW = window.IW || {});

  const SETTINGS_KEY = 'inkwood.settings.v1';
  const LAST_BOOK_KEY = 'inkwood.lastBook.v1';

  function normalizeChapter(ch, index) {
    return {
      id: ch.id || IW.id('ch'),
      title: ch.title || 'Chapter ' + (index + 1),
      content: typeof ch.content === 'string' ? ch.content : '',
      createdAt: ch.createdAt || Date.now(),
      updatedAt: ch.updatedAt || Date.now(),
    };
  }
  function normalizeEntity(e) {
    const entity = Object.assign({}, e);
    entity.id = entity.id || IW.id(entity.type || 'entity');
    entity.type = IW.TYPES[entity.type] ? entity.type : 'character';
    entity.name = entity.name || 'Unnamed';
    entity.summary = entity.summary || '';
    entity.description = entity.description || '';
    entity.avatar = entity.avatar || null;
    entity.createdAt = entity.createdAt || Date.now();
    entity.updatedAt = entity.updatedAt || Date.now();
    return IW.ensureFields(entity);
  }
  function normalizeMap(m) {
    return {
      id: m.id || IW.id('map'),
      name: m.name || 'Untitled map',
      image: m.image || null,
      pins: Array.isArray(m.pins) ? m.pins.map((p) => ({
        id: p.id || IW.id('pin'),
        entityId: p.entityId || null,
        x: Math.min(1, Math.max(0, Number(p.x) || 0.5)),
        y: Math.min(1, Math.max(0, Number(p.y) || 0.5)),
        label: p.label || '',
        note: p.note || '',
      })) : [],
      createdAt: m.createdAt || Date.now(),
      updatedAt: m.updatedAt || Date.now(),
    };
  }
  function normalizeWiki(w) {
    const raw = w && typeof w === 'object' ? w : {};
    const statuses = ['Concept', 'Drafting', 'Revising', 'Finished', 'Shelved'];
    const str = (v) => (typeof v === 'string' ? v : '');
    return {
      status: statuses.includes(raw.status) ? raw.status : 'Drafting',
      tagline: str(raw.tagline).slice(0, 180),
      synopsis: str(raw.synopsis),
      setting: str(raw.setting),
      themes: str(raw.themes),
      trivia: str(raw.trivia),
      quote: str(raw.quote).slice(0, 280),
    };
  }
  function normalizeImage(img, index) {
    if (!img || typeof img !== 'object' || typeof img.url !== 'string' || !img.url) return null;
    return {
      id: img.id || IW.id('img'),
      url: img.url,
      caption: typeof img.caption === 'string' ? img.caption.slice(0, 400) : '',
      createdAt: img.createdAt || Date.now() + index,
    };
  }
  function normalizeBook(b, index) {
    const book = Object.assign({}, b);
    book.id = book.id || IW.id('book');
    book.title = book.title || 'Untitled Book';
    book.subtitle = book.subtitle || '';
    book.author = book.author || '';
    book.genre = book.genre || '';
    const paletteCount = (IW.COVER_PALETTES && IW.COVER_PALETTES.length) || 6;
    book.cover = Number.isFinite(Number(book.cover)) ? ((Math.floor(Number(book.cover)) % paletteCount) + paletteCount) % paletteCount : 0;
    book.coverStyle = IW.normalizeCoverStyle ? IW.normalizeCoverStyle(book) : (book.coverStyle || {});
    book.cover = book.coverStyle.palette != null ? book.coverStyle.palette : book.cover;
    book.wiki = normalizeWiki(book.wiki);
    book.images = Array.isArray(book.images) ? book.images.map(normalizeImage).filter(Boolean) : [];
    book.goalWords = Math.max(0, Number(book.goalWords) || 0);
    book.createdAt = book.createdAt || Date.now();
    book.updatedAt = book.updatedAt || Date.now();
    book.chapters = Array.isArray(book.chapters) ? book.chapters.map(normalizeChapter) : [];
    book.entities = Array.isArray(book.entities) ? book.entities.map(normalizeEntity) : [];
    book.maps = Array.isArray(book.maps) ? book.maps.map(normalizeMap) : [];
    const ids = new Set(book.entities.map((e) => e.id));
    book.relations = Array.isArray(book.relations)
      ? book.relations
          .filter((r) => r && ids.has(r.from) && ids.has(r.to) && r.from !== r.to)
          .map((r, i) => ({
            id: r.id || 'r-' + i + '-' + Math.random().toString(36).slice(2, 7),
            from: r.from,
            to: r.to,
            kind: IW.REL[r.kind] ? r.kind : 'custom',
            label: r.label || '',
          }))
      : [];
    book.graphPositions = book.graphPositions && typeof book.graphPositions === 'object' ? book.graphPositions : {};
    // Drop graph positions for entities that no longer exist
    Object.keys(book.graphPositions).forEach((id) => { if (!ids.has(id)) delete book.graphPositions[id]; });
    // Clean dangling pin entity references (keep as custom marker with stored label)
    book.maps.forEach((m) => m.pins.forEach((p) => { if (p.entityId && !ids.has(p.entityId)) p.entityId = null; }));
    return book;
  }
  function normalizeLibrary(raw) {
    const lib = raw && typeof raw === 'object' ? raw : {};
    return {
      version: 1,
      books: Array.isArray(lib.books) ? lib.books.map(normalizeBook) : [],
      updatedAt: lib.updatedAt || Date.now(),
    };
  }
  IW.normalizeLibrary = normalizeLibrary;
  IW.normalizeBook = normalizeBook;

  /* ---------------- settings ---------------- */
  function loadSettings() {
    let stored = {};
    try {
      stored = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') || {};
    } catch (err) { stored = {}; }
    const s = Object.assign({}, IW.DEFAULT_SETTINGS, stored);
    if (!IW.THEMES.find((t) => t.id === s.theme)) s.theme = 'honey';
    if (!IW.FONTS[s.editorFont]) s.editorFont = 'literary';
    if (!IW.CORNERS[s.corners]) s.corners = 'soft';
    s.editorSize = Math.min(26, Math.max(15, Number(s.editorSize) || 19));
    s.editorLeading = Math.min(2.2, Math.max(1.5, Number(s.editorLeading) || 1.8));
    s.pageWidth = Math.min(980, Math.max(560, Number(s.pageWidth) || 760));
    return s;
  }

  const store = {
    library: null,
    info: null,
    settings: IW.DEFAULT_SETTINGS,
    ready: false,
    _saveTimer: null,
    _saving: false,
    _dirty: false,

    async init() {
      // Settings first so the palette applies while the library loads.
      this.settings = IW.applyTheme(loadSettings());
      IW.bus.emit('settings', this.settings);
      const [infoRes, libRes] = await Promise.all([
        fetch('/api/info', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch('/api/library', { cache: 'no-store' }).then((r) => {
          if (!r.ok) throw new Error('The library could not be loaded (' + r.status + ')');
          return r.json();
        }),
      ]);
      this.info = infoRes || { name: 'Inkwood', version: '1.0.0', dataDir: '' };
      this.library = normalizeLibrary(libRes);
      this.ready = true;
      IW.bus.emit('library:loaded', this.library);
      return this.library;
    },

    saveSettings(patch, opts) {
      this.settings = Object.assign({}, this.settings, patch || {});
      IW.applyTheme(this.settings);
      try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings)); } catch (err) { /* storage unavailable */ }
      IW.bus.emit('settings', this.settings);
      if (!opts || opts.persist !== false) { /* settings are local-only */ }
      return this.settings;
    },

    resetSettings() {
      return this.saveSettings(Object.assign({}, IW.DEFAULT_SETTINGS));
    },

    lastBookId() {
      try { return localStorage.getItem(LAST_BOOK_KEY); } catch (err) { return null; }
    },
    rememberBook(id) {
      try { id ? localStorage.setItem(LAST_BOOK_KEY, id) : localStorage.removeItem(LAST_BOOK_KEY); } catch (err) { /* ignore */ }
    },

    getBook(id) {
      return (this.library && this.library.books.find((b) => b.id === id)) || null;
    },

    createBook(data) {
      const now = Date.now();
      const palette = data.cover != null ? Number(data.cover) : Math.floor(Math.random() * ((IW.COVER_PALETTES && IW.COVER_PALETTES.length) || 6));
      const book = normalizeBook({
        id: IW.id('book'),
        title: data.title || 'Untitled Book',
        subtitle: data.subtitle || '',
        author: data.author || '',
        genre: data.genre || '',
        cover: palette,
        coverStyle: data.coverStyle || null,
        goalWords: Number(data.goalWords) || 0,
        createdAt: now,
        updatedAt: now,
        chapters: data.chapters || [{
          id: IW.id('ch'), title: 'Chapter One', content: '', createdAt: now, updatedAt: now,
        }],
        entities: data.entities || [],
        relations: data.relations || [],
        maps: data.maps || [],
        wiki: data.wiki || null,
        images: data.images || [],
        graphPositions: {},
      });
      this.library.books.unshift(book);
      this.scheduleSave();
      IW.bus.emit('library:changed');
      return book;
    },

    updateBook(id, patch) {
      const book = this.getBook(id);
      if (!book) return null;
      Object.assign(book, patch);
      book.updatedAt = Date.now();
      this.scheduleSave();
      IW.bus.emit('library:changed');
      return book;
    },

    deleteBook(id) {
      const idx = this.library.books.findIndex((b) => b.id === id);
      if (idx === -1) return false;
      const [removed] = this.library.books.splice(idx, 1);
      if (this.lastBookId() === id) this.rememberBook(null);
      this.scheduleSave();
      IW.bus.emit('library:changed');
      // Best-effort cleanup of assets only this book referenced
      this._cleanupAssets(removed).catch(() => {});
      return true;
    },

    touch() {
      if (this.library) this.library.updatedAt = Date.now();
      this.scheduleSave();
    },

    scheduleSave(delay) {
      this._dirty = true;
      this.library.updatedAt = Date.now();
      if (this._saveTimer) clearTimeout(this._saveTimer);
      this._saveTimer = setTimeout(() => { this._saveTimer = null; this.save(); }, delay == null ? 700 : delay);
      IW.bus.emit('save:state', 'pending');
    },

    async save() {
      if (!this.library) return true;
      if (this._saveTimer) { clearTimeout(this._saveTimer); this._saveTimer = null; }
      if (this._saving) { this._dirty = true; return false; }
      this._saving = true;
      this._dirty = false;
      IW.bus.emit('save:state', 'saving');
      try {
        const res = await fetch('/api/library', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(this.library),
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        this._saving = false;
        IW.bus.emit('save:state', 'saved', new Date());
        if (this._dirty) this.scheduleSave(250);
        return true;
      } catch (err) {
        this._saving = false;
        IW.bus.emit('save:state', 'error', err);
        return false;
      }
    },

    flushOnUnload() {
      if (!this.library || !this._dirty) return;
      try {
        const body = JSON.stringify(this.library);
        if (navigator.sendBeacon) {
          const blob = new Blob([body], { type: 'application/json' });
          navigator.sendBeacon('/api/library', blob);
        }
      } catch (err) { /* ignore */ }
    },

    /* ---------------- backup ---------------- */
    exportBackup() {
      const payload = {
        app: 'Inkwood',
        format: 'inkwood-backup',
        version: 1,
        exportedAt: new Date().toISOString(),
        library: this.library,
      };
      const stamp = new Date().toISOString().slice(0, 10);
      IW.download(`inkwood-backup-${stamp}.json`, JSON.stringify(payload, null, 2), 'application/json');
    },

    importBackup(raw, mode) {
      let data;
      try { data = JSON.parse(raw); } catch (err) { throw new Error('That file is not valid JSON.'); }
      const incoming = data && data.library ? data.library : data;
      if (!incoming || !Array.isArray(incoming.books)) throw new Error('This does not look like an Inkwood backup.');
      const normalized = normalizeLibrary(incoming);
      normalized.books.forEach((b) => {
        if (!b.chapters.length) b.chapters.push(normalizeChapter({ title: 'Chapter One' }, 0));
      });
      if (mode === 'replace') {
        this.library = normalized;
      } else {
        // merge: add books whose id is not present; if an id collides, give it a fresh id
        const existing = new Set(this.library.books.map((b) => b.id));
        normalized.books.forEach((b) => {
          if (existing.has(b.id)) b.id = IW.id('book');
          this.library.books.unshift(b);
        });
      }
      this.touch();
      IW.bus.emit('library:changed');
      return normalized.books.length;
    },

    async shutdown() {
      try { await this.save(); } catch (err) { /* ignore */ }
      try {
        await fetch('/api/shutdown', { method: 'POST' });
        return true;
      } catch (err) { return false; }
    },

    /* ---------------- assets ---------------- */
    async uploadAsset(file, opts) {
      opts = opts || {};
      if (!file) throw new Error('No file selected.');
      const maxBytes = opts.maxBytes || 14 * 1024 * 1024;
      if (file.size > maxBytes) throw new Error('That file is larger than ' + Math.round(maxBytes / 1024 / 1024) + ' MB.');
      let blob = file;
      let ext = (file.name.split('.').pop() || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const isRaster = /^image\/(png|jpeg|webp|gif|avif)$/.test(file.type);
      if (isRaster && opts.maxDim) {
        try {
          blob = await downscaleImage(file, opts.maxDim, opts.quality || 0.9);
          ext = 'jpg';
          if (file.type === 'image/png' && opts.keepPng) { blob = await downscaleImage(file, opts.maxDim, 0.92, 'image/png'); ext = 'png'; }
        } catch (err) { blob = file; }
      }
      if (!ext) ext = file.type === 'image/svg+xml' ? 'svg' : (isRaster ? 'img' : 'bin');
      if (opts.allow && !opts.allow.test(ext)) throw new Error('Please choose a supported image file.');
      const name = `asset-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}.${ext}`;
      const res = await fetch('/api/assets/' + encodeURIComponent(name), {
        method: 'PUT',
        headers: { 'Content-Type': blob.type || 'application/octet-stream' },
        body: blob,
      });
      if (!res.ok) throw new Error('The image could not be saved.');
      const data = await res.json();
      return { url: data.url, name };
    },

    async deleteAsset(url) {
      if (!url || !url.startsWith('/api/assets/')) return;
      try { await fetch(url, { method: 'DELETE' }); } catch (err) { /* ignore */ }
    },

    _bookAssetUrls(b, set) {
      if (!b) return set;
      (b.entities || []).forEach((e) => { if (e.avatar) set.add(e.avatar); });
      (b.maps || []).forEach((m) => { if (m.image) set.add(m.image); });
      if (b.coverStyle && b.coverStyle.customArt) set.add(b.coverStyle.customArt);
      (b.images || []).forEach((img) => { if (img && img.url) set.add(img.url); });
      return set;
    },

    async _cleanupAssets(removedBook) {
      if (!removedBook) return;
      const stillUsed = new Set();
      this.library.books.forEach((b) => this._bookAssetUrls(b, stillUsed));
      const candidates = this._bookAssetUrls(removedBook, new Set());
      for (const url of candidates) {
        if (!stillUsed.has(url)) await this.deleteAsset(url);
      }
    },

    async cleanupOrphanAsset(url) {
      if (!url) return;
      const used = new Set();
      this.library.books.forEach((b) => this._bookAssetUrls(b, used));
      if (!used.has(url)) await this.deleteAsset(url);
    },
  };

  function downscaleImage(file, maxDim, quality, mime) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        const scale = Math.min(1, maxDim / Math.max(width, height));
        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);
        URL.revokeObjectURL(url);
        canvas.toBlob((blob) => {
          if (blob) resolve(blob); else reject(new Error('Could not process image'));
        }, mime || 'image/jpeg', quality);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read image')); };
      img.src = url;
    });
  }

  IW.store = store;
})();
