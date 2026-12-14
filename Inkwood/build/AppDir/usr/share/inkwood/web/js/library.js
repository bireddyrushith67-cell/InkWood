/* Inkwood — the library and welcome room */
(function () {
  'use strict';
  const IW = window.IW;
  const IWapp = () => window.IW.app;

  const view = {
    root: null,
    query: '',
    unsubs: [],
    busy: false,
  };

  function featuredBook() {
    const books = IW.store.library ? IW.store.library.books.slice() : [];
    if (!books.length) return null;
    const lastId = IW.store.lastBookId();
    const last = lastId && books.find((b) => b.id === lastId);
    if (last) return last;
    return books.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0];
  }

  function totals() {
    const books = IW.store.library ? IW.store.library.books : [];
    let words = 0;
    let entries = 0;
    books.forEach((b) => {
      words += IW.wordCountBook(b);
      entries += (b.entities || []).length;
    });
    return { books: books.length, words, entries };
  }

  function heroHtml() {
    const t = totals();
    return `
      <section class="hero">
        <div class="hero-copy">
          <div class="eyebrow">A quiet place for loud imaginations</div>
          <h1>Where stories<br><em>take root.</em></h1>
          <p class="hero-lede">Inkwood is a writing atelier for novels and the worlds that hold them. Draft your manuscript, tend a <strong>codex</strong> of characters and places, trace <strong>family trees</strong>, and chart <strong>maps</strong> — all in one warm, private room.</p>
          <div class="hero-actions">
            <button class="btn btn-primary btn-lg" data-open-featured>${IW.icon('feather', 17)} <span>${t.books ? 'Continue writing' : 'Begin a book'}</span></button>
            <button class="btn btn-outline btn-lg" data-new-book>${IW.icon('plus', 16)} <span>New book</span></button>
          </div>
          <div class="hero-hint"><span class="dot"></span> Everything lives on your own machine. Nothing is uploaded.</div>
        </div>
        <aside class="hero-card">
          <div class="hero-card-head">
            <div class="hero-card-kicker">${IW.icon('sparkles', 13)} Your atelier</div>
            <span class="count-badge" title="Books in your library">${t.books}</span>
          </div>
          <div class="hero-stats">
            <div class="hero-stat"><span class="num" data-stat-books>${IW.compact(t.books)}</span><span class="lbl">Books</span></div>
            <div class="hero-stat"><span class="num" data-stat-words>${IW.compact(t.words)}</span><span class="lbl">Words written</span></div>
            <div class="hero-stat"><span class="num" data-stat-entries>${IW.compact(t.entries)}</span><span class="lbl">World entries</span></div>
          </div>
          <div class="hero-quote">
            <p>The blank page is not empty. It is waiting.</p>
            <cite>Inkwood, a writing atelier</cite>
          </div>
        </aside>
      </section>`;
  }

  function shelfHtml() {
    const t = totals();
    return `
      <section class="shelf" aria-label="Your library">
        <div class="shelf-head">
          <div>
            <div class="shelf-title"><h2>Your shelf</h2><span class="count" data-shelf-count>${t.books} ${IW.plural(t.books, 'book')}</span></div>
            <div class="shelf-sub">Every story begins with a place to keep it.</div>
          </div>
          <div class="shelf-tools">
            <div class="search-field">
              ${IW.icon('search', 14)}
              <input type="search" id="library-search" placeholder="Find a book…" aria-label="Search your books" autocomplete="off">
            </div>
            <button class="icon-btn" data-import title="Import an Inkwood backup" aria-label="Import a backup">${IW.icon('upload', 15)}</button>
            <button class="icon-btn" data-export title="Download a backup of all books" aria-label="Export a backup">${IW.icon('download', 15)}</button>
          </div>
        </div>
        <div class="book-grid" id="book-grid"></div>
        <div class="library-no-results" id="library-no-results">
          ${IW.icon('search', 22)}
          <strong>No books match that search</strong>
          <span>Try a different title, author, or genre.</span>
        </div>
      </section>
      <footer class="library-footer">
        <div class="foot-left">${IW.logoMark(14)}<span>Inkwood ${IW.escapeHtml((IW.store.info && IW.store.info.version) || '1.0.0')} — where stories take root.</span></div>
        <div class="foot-right"><span class="faint">Library folder</span><code>${IW.escapeHtml((IW.store.info && IW.store.info.dataDir) || 'local')}</code></div>
      </footer>`;
  }

  function ornamentSvg() {
    return `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M32 58C32 38 38 24 54 14" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M32 46C26 40 20 34 16 22" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" opacity="0.8"/>
      <path d="M40 34c5-2 8-6 9-12-6 1-10 4-12 9" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M27 39c-5-1-9-4-12-9 6 0 10 2 13 6" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M48 22c4-1 7-4 9-8-5 0-9 2-11 6" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round" opacity="0.85"/>
      <circle cx="54" cy="14" r="1.4" fill="currentColor"/>
    </svg>`;
  }

  function bookCard(book, index) {
    const words = IW.wordCountBook(book);
    const goal = book.goalWords || 0;
    const pct = goal ? Math.min(100, Math.round((words / goal) * 100)) : 0;
    const chapters = (book.chapters || []).length;
    const entries = (book.entities || []).length;
    const titleLong = book.title.length > 26;
    const num = String(index + 1).padStart(2, '0');
    return `
      <article class="book-card" data-cover="${book.cover || 0}" data-book="${IW.escapeAttr(book.id)}" style="animation-delay:${Math.min(index * 45, 300)}ms">
        <button class="book-cover" data-open-book="${IW.escapeAttr(book.id)}" aria-label="Open ${IW.escapeAttr(book.title)}">
          <span class="book-glow"></span>
          <span class="book-face">
            <span class="cover-inner">
              <span class="cover-top">
                <span class="cover-imprint">${IW.logoMark(11)}<span>Inkwood</span></span>
                <span class="cover-number">No. ${num}</span>
              </span>
              <span class="cover-middle">
                <span class="cover-title${titleLong ? ' long' : ''}">${IW.escapeHtml(book.title)}</span>
                ${book.subtitle ? `<span class="cover-sub">${IW.escapeHtml(book.subtitle)}</span>` : ''}
              </span>
              <span class="cover-bottom">
                <span class="cover-rule"><span></span></span>
                <span class="cover-author">${IW.escapeHtml(book.author || 'Anonymous')}</span>
              </span>
            </span>
            <span class="cover-ornament">${ornamentSvg()}</span>
          </span>
        </button>
        <button class="book-menu-btn" data-book-menu="${IW.escapeAttr(book.id)}" aria-label="Book options" title="Book options">${IW.icon('moreHorizontal', 16)}</button>
        <div class="book-info">
          <div class="book-info-top">
            <span class="book-card-title" title="${IW.escapeAttr(book.title)}">${IW.escapeHtml(book.title)}</span>
            <span class="book-date">${IW.relativeDate(book.updatedAt)}</span>
          </div>
          <div class="book-progress">
            <span class="bar"><span style="width:${pct}%"></span></span>
            <span class="pct">${goal ? pct + '%' : '—'}</span>
          </div>
          <div class="book-meta">
            <span class="words">${IW.num(words)} ${IW.plural(words, 'word')}</span><span class="sep">·</span>
            <span>${chapters} ${IW.plural(chapters, 'chapter')}</span><span class="sep">·</span>
            <span>${entries} ${IW.plural(entries, 'entry', 'entries')}</span>
          </div>
        </div>
      </article>`;
  }

  function newBookTile() {
    return `
      <button class="new-book-card" data-new-book aria-label="Start a new book">
        <span class="new-book-plus">${IW.icon('plus', 22)}</span>
        <span class="new-book-label"><strong>Start a new book</strong><span>A title is enough to begin.</span></span>
        <span class="new-book-hint">Blank manuscript + fresh codex</span>
      </button>`;
  }

  function filteredBooks() {
    const books = IW.store.library ? IW.store.library.books : [];
    const q = view.query.trim().toLowerCase();
    if (!q) return books;
    return books.filter((b) => [b.title, b.subtitle, b.author, b.genre].join(' ').toLowerCase().includes(q));
  }

  function renderGrid() {
    const grid = document.getElementById('book-grid');
    if (!grid) return;
    const books = filteredBooks();
    const q = view.query.trim();
    const noResults = document.getElementById('library-no-results');
    grid.innerHTML = books.map(bookCard).join('') + (q ? '' : newBookTile());
    if (noResults) noResults.classList.toggle('visible', !!q && books.length === 0);
    grid.querySelectorAll('[data-open-book]').forEach((btn) => {
      btn.addEventListener('click', () => IWapp().openBook(btn.dataset.openBook, 'write'));
    });
    grid.querySelectorAll('[data-book-menu]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.bookMenu;
        const book = IW.store.getBook(id);
        if (!book) return;
        document.querySelectorAll('.book-card.menu-open').forEach((c) => c.classList.remove('menu-open'));
        const card = btn.closest('.book-card');
        if (card) card.classList.add('menu-open');
        IW.menu(btn, [
          { label: 'Open book', icon: 'bookOpen', onClick: () => IWapp().openBook(id, 'write') },
          { label: 'Edit details', icon: 'edit', onClick: () => openBookModal(book) },
          { separator: true },
          { label: 'Export manuscript', icon: 'download', onClick: () => exportManuscript(book) },
          { label: 'Duplicate', icon: 'layers', onClick: () => duplicateBook(book) },
          { separator: true },
          { label: 'Delete book', icon: 'trash', danger: true, onClick: () => deleteBook(book) },
        ], { onClose: () => { if (card) card.classList.remove('menu-open'); } });
      });
    });
    grid.querySelectorAll('[data-new-book]').forEach((btn) => {
      btn.addEventListener('click', () => openBookModal(null));
    });
  }

  function renderStats() {
    const t = totals();
    const set = (sel, val) => { const el = document.querySelector(sel); if (el) el.textContent = val; };
    set('[data-stat-books]', IW.compact(t.books));
    set('[data-stat-words]', IW.compact(t.words));
    set('[data-stat-entries]', IW.compact(t.entries));
    set('[data-shelf-count]', `${t.books} ${IW.plural(t.books, 'book')}`);
    const featured = document.querySelector('[data-open-featured] span');
    if (featured) featured.textContent = t.books ? 'Continue writing' : 'Begin a book';
    const cardCount = document.querySelector('.hero-card .count-badge');
    if (cardCount) cardCount.textContent = t.books;
  }

  function refresh() {
    renderStats();
    renderGrid();
  }

  /* ---------------- book modal ---------------- */
  function openBookModal(book) {
    const editing = !!book;
    const chosen = { cover: editing ? book.cover : Math.floor(Math.random() * IW.COVERS.length) };
    const modal = IW.modal({
      eyebrow: editing ? 'Book details' : 'A new beginning',
      title: editing ? 'Edit this book' : 'Start a new book',
      subtitle: editing ? 'Change how this volume appears on your shelf.' : 'You can change any of this later — even the cover.',
      wide: true,
      body: `
        <form id="book-form" class="form-grid" autocomplete="off">
          <div class="field span-2">
            <label for="book-title">Title</label>
            <input class="input input-lg" id="book-title" name="title" value="${IW.escapeAttr(editing ? book.title : '')}" placeholder="The Emberwing Chronicles" required maxlength="120">
          </div>
          <div class="field">
            <label for="book-subtitle">Subtitle <span class="faint" style="text-transform:none;letter-spacing:0">optional</span></label>
            <input class="input" id="book-subtitle" name="subtitle" value="${IW.escapeAttr(editing ? book.subtitle : '')}" placeholder="Book One of the Hollow Star" maxlength="160">
          </div>
          <div class="field">
            <label for="book-author">Author</label>
            <input class="input" id="book-author" name="author" value="${IW.escapeAttr(editing ? book.author : '')}" placeholder="Your name" maxlength="80">
          </div>
          <div class="field">
            <label for="book-genre">Genre</label>
            <input class="input" id="book-genre" name="genre" list="genre-list" value="${IW.escapeAttr(editing ? book.genre : '')}" placeholder="Literary fantasy" maxlength="60">
            <datalist id="genre-list">
              <option value="Literary fantasy"><option value="Epic fantasy"><option value="Science fiction"><option value="Historical fiction"><option value="Mystery"><option value="Romance"><option value="Horror"><option value="Literary fiction"><option value="Young adult"><option value="Adventure">
            </datalist>
          </div>
          <div class="field">
            <label for="book-goal">Writing goal <span class="faint" style="text-transform:none;letter-spacing:0">words</span></label>
            <input class="input" id="book-goal" name="goalWords" type="number" min="0" step="1000" value="${editing ? book.goalWords : 80000}" placeholder="80000">
          </div>
          <div class="field span-2">
            <span class="field-label">Cover</span>
            <div class="cover-picker" id="cover-picker">
              ${IW.COVERS.map((c, i) => `
                <button type="button" class="cover-swatch ${i === chosen.cover ? 'selected' : ''}" data-cover="${i}" style="--sw-a:${c.a};--sw-b:${c.b}" aria-label="${c.name} cover">${IW.icon('check', 13)}</button>`).join('')}
            </div>
          </div>
        </form>`,
      footer: `
        <span class="spacer"></span>
        <button class="btn btn-ghost" data-close>Cancel</button>
        <button class="btn btn-primary" type="submit" form="book-form">${editing ? 'Save changes' : 'Create book'}</button>`,
      onMount: ({ root, close }) => {
        const form = root.querySelector('#book-form');
        root.querySelector('#cover-picker').addEventListener('click', (e) => {
          const btn = e.target.closest('[data-cover]');
          if (!btn) return;
          chosen.cover = Number(btn.dataset.cover);
          root.querySelectorAll('.cover-swatch').forEach((s) => s.classList.toggle('selected', s === btn));
        });
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const data = new FormData(form);
          const title = String(data.get('title') || '').trim();
          if (!title) {
            root.querySelector('#book-title').focus();
            IW.toast('Give the book a title first.', 'error');
            return;
          }
          const payload = {
            title,
            subtitle: String(data.get('subtitle') || '').trim(),
            author: String(data.get('author') || '').trim(),
            genre: String(data.get('genre') || '').trim(),
            goalWords: Math.max(0, Number(data.get('goalWords')) || 0),
            cover: chosen.cover,
          };
          close();
          if (editing) {
            IW.store.updateBook(book.id, payload);
            refresh();
            IWapp().updateShell && IWapp().updateShell();
            IW.toast('Book details updated.', 'success');
          } else {
            const created = IW.store.createBook(payload);
            IW.toast('A new book, fresh and blank.', 'success');
            IWapp().openBook(created.id, 'write');
          }
        });
        form.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') {
            e.preventDefault();
            form.requestSubmit();
          }
        });
      },
    });
    void modal;
  }

  async function deleteBook(book) {
    const ok = await IW.confirm({
      eyebrow: 'Close the cover',
      title: 'Delete “' + book.title + '”?',
      message: 'The manuscript, codex, family links, and maps for this book will be removed from your library. This cannot be undone.',
      confirmLabel: 'Delete book',
      danger: true,
    });
    if (!ok) return;
    IW.store.deleteBook(book.id);
    refresh();
    IW.toast('Book deleted.', 'success');
  }

  function duplicateBook(book) {
    const copy = JSON.parse(JSON.stringify(book));
    const now = Date.now();
    copy.id = IW.id('book');
    copy.title = book.title + ' (copy)';
    copy.createdAt = now;
    copy.updatedAt = now;
    copy.chapters.forEach((c) => { c.id = IW.id('ch'); c.createdAt = now; c.updatedAt = now; });
    const idMap = {};
    copy.entities.forEach((e) => {
      const old = e.id;
      const fresh = IW.id(e.type);
      idMap[old] = fresh;
      e.id = fresh;
      e.createdAt = now;
      e.updatedAt = now;
    });
    copy.relations = copy.relations.map((r) => ({ ...r, id: IW.id('rel'), from: idMap[r.from] || r.from, to: idMap[r.to] || r.to }));
    copy.maps.forEach((m) => {
      m.id = IW.id('map');
      m.pins.forEach((p) => { p.id = IW.id('pin'); if (p.entityId) p.entityId = idMap[p.entityId] || null; });
    });
    copy.graphPositions = {};
    Object.keys(book.graphPositions || {}).forEach((old) => { if (idMap[old]) copy.graphPositions[idMap[old]] = { ...book.graphPositions[old] }; });
    IW.store.library.books.unshift(IW.normalizeBook(copy));
    IW.store.touch();
    IW.bus.emit('library:changed');
    refresh();
    IW.toast('Book duplicated.', 'success');
  }

  function exportManuscript(book) {
    const lines = [];
    lines.push('# ' + book.title);
    if (book.subtitle) lines.push('*' + book.subtitle + '*');
    lines.push('');
    if (book.author) lines.push('by ' + book.author);
    lines.push('');
    (book.chapters || []).forEach((ch, i) => {
      lines.push('---');
      lines.push('');
      lines.push('## ' + (ch.title || 'Chapter ' + (i + 1)));
      lines.push('');
      lines.push(ch.content || '');
      lines.push('');
    });
    IW.download(IW.slugify(book.title) + '.md', lines.join('\n'), 'text/markdown;charset=utf-8');
    IW.toast('Manuscript exported as Markdown.', 'success');
  }

  /* ---------------- backup import ---------------- */
  async function importBackup() {
    if (view.busy) return;
    view.busy = true;
    try {
      const file = await IW.pickFile('.json,application/json');
      if (!file) return;
      const text = await file.text();
      let incoming;
      try {
        const parsed = JSON.parse(text);
        incoming = parsed && parsed.library ? parsed.library : parsed;
      } catch (err) {
        throw new Error('That file is not valid JSON.');
      }
      if (!incoming || !Array.isArray(incoming.books)) throw new Error('That file does not look like an Inkwood backup.');
      const count = incoming.books.length;
      const words = incoming.books.reduce((sum, b) => sum + IW.wordCountBook(IW.normalizeBook(b)), 0);
      IW.modal({
        eyebrow: 'A parcel from elsewhere',
        title: 'Bring these books home?',
        subtitle: 'This backup holds ' + IW.num(count) + ' ' + IW.plural(count, 'book') + ' and roughly ' + IW.num(words) + ' words.',
        icon: 'download',
        narrow: true,
        body: `<p style="font-size:12px;line-height:1.7;color:var(--text-dim)">You can add them alongside your current library, or replace everything on the shelf. Replacing cannot be undone.</p>`,
        footer: `
          <button class="btn btn-ghost" data-close>Cancel</button>
          <span class="spacer"></span>
          <button class="btn btn-outline" data-merge>Add to library</button>
          <button class="btn btn-danger" data-replace>Replace library</button>`,
        onMount: ({ root, close }) => {
          root.querySelector('[data-merge]').addEventListener('click', () => {
            try {
              const n = IW.store.importBackup(text, 'merge');
              close();
              refresh();
              IW.toast(IW.num(n) + ' ' + IW.plural(n, 'book') + ' added.', 'success');
            } catch (err) { IW.toast(err.message, 'error'); }
          });
          root.querySelector('[data-replace]').addEventListener('click', async () => {
            close();
            const sure = await IW.confirm({
              eyebrow: 'A clean shelf',
              title: 'Replace your whole library?',
              message: 'Every book currently in Inkwood will be removed and replaced by the backup. This cannot be undone.',
              confirmLabel: 'Replace everything',
              danger: true,
            });
            if (!sure) return;
            try {
              const n = IW.store.importBackup(text, 'replace');
              refresh();
              IW.toast('Library replaced with ' + IW.num(n) + ' ' + IW.plural(n, 'book') + '.', 'success');
            } catch (err) { IW.toast(err.message, 'error'); }
          });
        },
      });
    } catch (err) {
      IW.toast(err.message || 'That backup could not be read.', 'error');
    } finally {
      view.busy = false;
    }
  }

  /* ---------------- mount ---------------- */
  IW.views = IW.views || {};

  IW.views.library = {
    mount(root) {
      view.root = root;
      root.innerHTML = `
        <div class="library-screen">
          <header class="app-topbar">
            <div class="brand">
              <div class="brand-mark">${IW.logoMark(24)}</div>
              <div class="brand-text">
                <span class="brand-name">Inkwood</span>
                <span class="brand-tag">a writing atelier</span>
              </div>
            </div>
            <div class="topbar-center">
              <div class="search-field library-search">
                ${IW.icon('search', 14)}
                <input type="search" id="library-search-top" placeholder="Search your library…" aria-label="Search your library" autocomplete="off">
                <span class="kbd">Ctrl K</span>
              </div>
            </div>
            <div class="topbar-actions">
              <button class="icon-btn" data-atmosphere title="Atmosphere &amp; themes" aria-label="Atmosphere and themes">${IW.icon('palette', 17)}</button>
              <button class="btn btn-primary" data-new-book>${IW.icon('plus', 15)} <span>New book</span></button>
            </div>
          </header>
          <div class="library-page">
            ${heroHtml()}
            <div id="shelf-region">${shelfHtml()}</div>
          </div>
        </div>`;
      const screen = root.querySelector('.library-screen');
      void screen;

      document.querySelectorAll('[data-atmosphere]').forEach((btn) => btn.addEventListener('click', () => IW.themePanel.open()));
      document.querySelectorAll('[data-new-book]').forEach((btn) => btn.addEventListener('click', () => openBookModal(null)));
      document.querySelector('[data-open-featured]').addEventListener('click', () => {
        const book = featuredBook();
        if (book) IWapp().openBook(book.id, 'write');
        else openBookModal(null);
      });
      document.querySelector('[data-import]').addEventListener('click', importBackup);
      document.querySelector('[data-export]').addEventListener('click', () => {
        if (!IW.store.library.books.length) { IW.toast('Your shelf is empty — nothing to back up yet.'); return; }
        IW.store.exportBackup();
        IW.toast('Backup downloaded.', 'success');
      });

      const search = document.getElementById('library-search');
      const searchTop = document.getElementById('library-search-top');
      if (view.query) {
        if (search) search.value = view.query;
        if (searchTop) searchTop.value = view.query;
      }
      const onSearch = IW.debounce((value) => {
        view.query = value;
        renderGrid();
      }, 80);
      [search, searchTop].forEach((input) => {
        if (!input) return;
        input.addEventListener('input', () => {
          const other = input === search ? searchTop : search;
          if (other) other.value = input.value;
          onSearch(input.value);
        });
        input.addEventListener('keydown', (e) => {
          if (e.key === 'Escape') { input.value = ''; if (search) search.value = ''; if (searchTop) searchTop.value = ''; view.query = ''; renderGrid(); input.blur(); }
        });
      });

      renderGrid();

      view.unsubs.push(IW.bus.on('library:changed', () => { refresh(); }));
      view.unsubs.push(IW.bus.on('settings', () => { /* palette is applied globally */ }));
      view.unsubs.push(IW.bus.on('escape', () => { /* library has no Escape target */ }));
    },
    unmount() {
      view.unsubs.forEach((off) => off && off());
      view.unsubs = [];
      view.root = null;
    },
  };
})();
