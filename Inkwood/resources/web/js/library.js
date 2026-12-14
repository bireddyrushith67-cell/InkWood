/* Inkwood — the library: an animated bookcase, its volumes, and the bindery */
(function () {
  'use strict';
  const IW = window.IW;
  const IWapp = () => window.IW.app;
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

  const view = {
    root: null,
    query: '',
    sort: 'recent',
    unsubs: [],
    busy: false,
    perRow: 0,
  };

  function allBooks() {
    return IW.store.library ? IW.store.library.books.slice() : [];
  }

  function featuredBook() {
    const books = allBooks();
    if (!books.length) return null;
    const lastId = IW.store.lastBookId();
    const last = lastId && books.find((b) => b.id === lastId);
    if (last) return last;
    return books.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0];
  }

  function totals() {
    const books = allBooks();
    let words = 0;
    let entries = 0;
    let images = 0;
    books.forEach((b) => {
      words += IW.wordCountBook(b);
      entries += (b.entities || []).length;
      images += (b.images || []).length;
    });
    return { books: books.length, words, entries, images };
  }

  function progressOf(book) {
    const words = IW.wordCountBook(book);
    const goal = book.goalWords || 0;
    return {
      words,
      goal,
      pct: goal ? Math.min(100, Math.round((words / goal) * 100)) : 0,
      chapters: (book.chapters || []).length,
      entries: (book.entities || []).length,
    };
  }

  function perRowCount() {
    const w = window.innerWidth;
    if (w >= 1320) return 5;
    if (w >= 1060) return 4;
    if (w >= 760) return 3;
    return 2;
  }

  function chunk(list, size) {
    const rows = [];
    for (let i = 0; i < list.length; i += size) rows.push(list.slice(i, i + size));
    return rows;
  }

  function dustHtml() {
    let out = '';
    const seeds = [7, 19, 31, 43, 57, 68, 79, 91, 104, 117, 130, 143, 156, 169];
    seeds.forEach((seed, i) => {
      const x = (seed * 37) % 100;
      const y = (seed * 61) % 100;
      const d = (seed % 9) + 6;
      const delay = (seed % 13) * 0.7;
      out += `<span style="left:${x}%;top:${y}%;--drift:${d}s;animation-delay:-${delay}s;--sz:${i % 3 === 0 ? 3 : 2}px"></span>`;
    });
    return out;
  }

  /* ---------------- hero ---------------- */
  function heroHtml() {
    const t = totals();
    const book = featuredBook();
    const p = book ? progressOf(book) : null;
    const month = new Date().toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    const stageCover = book
      ? IW.coverHtml(book)
      : `<div class="iw-cover iw-layout-centered iw-font-display" style="--cv-a:#cbb68c;--cv-b:#1d2219;--cv-ink:#f8efda;--cv-accent:#e9d6ad">
          <div class="iw-cover-bg"></div>
          <div class="iw-cover-glaze"></div>
          <div class="iw-cover-print"><div class="iw-cover-top"></div><div class="iw-cover-middle"><span class="iw-cover-title">A new story</span><span class="iw-cover-sub">waits on the shelf</span></div><div class="iw-cover-foot"><span class="iw-cover-rule"></span><span class="iw-cover-author">You</span></div></div>
        </div>`;
    return `
      <section class="lib-hero">
        <div class="lib-hero-copy">
          <div class="eyebrow"><span class="hero-rule"></span> A private library · ${IW.escapeHtml(month)}</div>
          <h1>Where stories<br><em>take root.</em></h1>
          <p class="lib-lede">A warm room for novels and the worlds that hold them. Draft your manuscript, tend a <strong>codex</strong> of people and places, trace <strong>family trees</strong>, chart <strong>maps</strong> — and bind it all into a book that looks like yours.</p>
          <div class="lib-hero-actions">
            <button class="btn btn-primary btn-lg" data-continue>${IW.icon('feather', 17)} <span>${book ? 'Continue writing' : 'Begin a book'}</span></button>
            <button class="btn btn-outline btn-lg" data-new-book>${IW.icon('plus', 16)} <span>New book</span></button>
          </div>
          <div class="lib-stats" aria-label="Library totals">
            <div class="lib-stat"><span class="num" data-stat-books>${IW.compact(t.books)}</span><span class="lbl">Books</span></div>
            <div class="lib-stat"><span class="num" data-stat-words>${IW.compact(t.words)}</span><span class="lbl">Words written</span></div>
            <div class="lib-stat"><span class="num" data-stat-entries>${IW.compact(t.entries)}</span><span class="lbl">World entries</span></div>
            <div class="lib-stat"><span class="num" data-stat-images>${IW.compact(t.images)}</span><span class="lbl">Illustrations</span></div>
          </div>
          <div class="lib-hint"><span class="dot"></span> Everything lives on your own machine. Nothing is uploaded.</div>
        </div>
        <aside class="lib-stage">
          <div class="stage-light" aria-hidden="true"></div>
          <div class="stage-motes" aria-hidden="true">${dustHtml()}</div>
          <div class="stage-topline"><span class="stage-kicker">${book ? 'On the reading desk' : 'A room for your first book'}</span>${book ? `<span class="stage-date">${IW.relativeDate(book.updatedAt)}</span>` : ''}</div>
          <button class="stage-book" ${book ? `data-open-featured-wiki` : 'data-new-book'} aria-label="${book ? 'Open the book page for ' + IW.escapeAttr(book.title) : 'Start a new book'}">
            <span class="stage-book-3d">
              <span class="stage-pageblock" aria-hidden="true"></span>
              <span class="stage-cover">${stageCover}</span>
            </span>
          </button>
          ${book ? `
          <div class="stage-plaque">
            <div class="stage-plaque-copy">
              <strong>${IW.escapeHtml(book.title)}</strong>
              <span>${IW.escapeHtml(book.author || 'Anonymous')}${book.genre ? ' · ' + IW.escapeHtml(book.genre) : ''}</span>
            </div>
            <div class="stage-progress" title="${p.pct}% of the writing goal">
              <div class="stage-progress-bar"><span style="width:${p.pct}%"></span></div>
              <span>${IW.num(p.words)} ${IW.plural(p.words, 'word')}${p.goal ? ' · ' + p.pct + '%' : ''}</span>
            </div>
            <button class="stage-link" data-open-featured-wiki>Open the book page ${IW.icon('arrowRight', 12)}</button>
          </div>` : `
          <div class="stage-plaque stage-plaque-empty">
            <strong>The shelf is waiting</strong>
            <span>Give the first book a title and a cover, and the room will fill.</span>
            <button class="stage-link" data-new-book>Begin the first book ${IW.icon('arrowRight', 12)}</button>
          </div>`}
          <div class="stage-quote">“The blank page is not empty. It is waiting.”</div>
        </aside>
      </section>`;
  }

  /* ---------------- shelf ---------------- */
  function shelfHeadHtml() {
    return `
      <div class="shelf-head">
        <div class="shelf-title-block">
          <div class="shelf-eyebrow">${IW.icon('library', 12)} The catalogue</div>
          <div class="shelf-title"><h2>The library</h2><span class="count" data-shelf-count>${totals().books} ${IW.plural(totals().books, 'volume')}</span></div>
          <p class="shelf-sub">Browse the shelves, open a book, or begin another.</p>
        </div>
        <div class="shelf-tools">
          <div class="search-field shelf-search">
            ${IW.icon('search', 14)}
            <input type="search" id="library-search" placeholder="Search the catalogue…" aria-label="Search your books" autocomplete="off" value="${IW.escapeAttr(view.query)}">
          </div>
          <label class="sort-field" title="Arrange the shelves">
            ${IW.icon('sliders', 13)}
            <select id="library-sort" aria-label="Sort books">
              <option value="recent"${view.sort === 'recent' ? ' selected' : ''}>Recently opened</option>
              <option value="title"${view.sort === 'title' ? ' selected' : ''}>Title, A–Z</option>
              <option value="progress"${view.sort === 'progress' ? ' selected' : ''}>Closest to finished</option>
              <option value="words"${view.sort === 'words' ? ' selected' : ''}>Longest manuscript</option>
            </select>
            ${IW.icon('chevronDown', 12)}
          </label>
          <span class="shelf-tool-rule" aria-hidden="true"></span>
          <button class="icon-btn" data-import title="Import an Inkwood backup" aria-label="Import a backup">${IW.icon('upload', 15)}</button>
          <button class="icon-btn" data-export title="Download a backup of all books" aria-label="Export a backup">${IW.icon('download', 15)}</button>
        </div>
      </div>`;
  }

  function shelfHtml() {
    const t = totals();
    return `
      <section class="library-shelf-section" aria-label="Your library">
        ${shelfHeadHtml()}
        <div id="bookcase-region">${bookcaseHtml()}</div>
        <footer class="library-footer">
          <div class="foot-left">${IW.logoMark(14)}<span>Inkwood ${IW.escapeHtml((IW.store.info && IW.store.info.version) || '1.1.0')} — where stories take root.</span></div>
          <div class="foot-right"><span class="faint">Library folder</span><code>${IW.escapeHtml((IW.store.info && IW.store.info.dataDir) || 'local')}</code></div>
        </footer>
      </section>`;
  }

  function sortedBooks() {
    let books = allBooks();
    const q = view.query.trim().toLowerCase();
    if (q) books = books.filter((b) => [b.title, b.subtitle, b.author, b.genre, b.wiki && b.wiki.synopsis].join(' ').toLowerCase().includes(q));
    if (view.sort === 'title') books.sort((a, b) => String(a.title).localeCompare(String(b.title)));
    else if (view.sort === 'progress') {
      books.sort((a, b) => (progressOf(b).pct || 0) - (progressOf(a).pct || 0));
    } else if (view.sort === 'words') books.sort((a, b) => IW.wordCountBook(b) - IW.wordCountBook(a));
    else books.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    return books;
  }

  function bookHtml(book, index) {
    const p = progressOf(book);
    return `
      <article class="shelf-book" data-book="${IW.escapeAttr(book.id)}" style="--d:${Math.min(index * 55, 440)}ms">
        <div class="shelf-book-shadow" aria-hidden="true"></div>
        <button class="shelf-book-hit" data-open-wiki="${IW.escapeAttr(book.id)}" aria-label="Open the book page for ${IW.escapeAttr(book.title)}">
          <span class="shelf-3d">
            <span class="shelf-pageblock" aria-hidden="true"></span>
            <span class="shelf-cover">${IW.coverHtml(book)}</span>
          </span>
          <span class="shelf-progress" title="${p.pct}% of writing goal"><span style="width:${p.pct}%"></span></span>
        </button>
        <div class="shelf-actions">
          <button class="shelf-action" data-quick-write="${IW.escapeAttr(book.id)}" title="Open the writing desk" aria-label="Write ${IW.escapeAttr(book.title)}">${IW.icon('feather', 14)}</button>
          <button class="shelf-action" data-quick-cover="${IW.escapeAttr(book.id)}" title="Design the cover" aria-label="Design the cover for ${IW.escapeAttr(book.title)}">${IW.icon('palette', 14)}</button>
          <button class="shelf-action" data-book-menu="${IW.escapeAttr(book.id)}" title="Book options" aria-label="Options for ${IW.escapeAttr(book.title)}">${IW.icon('moreHorizontal', 15)}</button>
        </div>
      </article>`;
  }

  function newBookHtml() {
    return `
      <article class="shelf-book shelf-new">
        <div class="shelf-book-shadow" aria-hidden="true"></div>
        <button class="shelf-book-hit" data-new-book aria-label="Start a new book">
          <span class="shelf-3d">
            <span class="shelf-pageblock" aria-hidden="true"></span>
            <span class="shelf-cover shelf-new-cover">
              <span class="new-cover-frame">
                <span class="new-cover-mark">${IW.logoMark(22)}</span>
                <span class="new-cover-plus">${IW.icon('plus', 18)}</span>
                <span class="new-cover-title">A new story</span>
                <span class="new-cover-sub">An empty volume</span>
              </span>
            </span>
          </span>
        </button>
      </article>`;
  }

  function rowsHtml() {
    const books = sortedBooks();
    const q = view.query.trim();
    const perRow = view.perRow || perRowCount();
    if (!books.length) {
      if (q) {
        return `
          <div class="bookcase-empty">
            <span class="empty-crest">${IW.icon('search', 22)}</span>
            <strong>No volumes match “${IW.escapeHtml(q)}”</strong>
            <span>Try a different title, author, or genre.</span>
            <button class="btn btn-ghost btn-sm" data-clear-search>Clear the search</button>
          </div>`;
      }
      return `
        <div class="shelf-rows">
          <div class="shelf-row">
            <div class="shelf-back"></div>
            <div class="shelf-books" style="--per-row:${perRow}">${newBookHtml()}</div>
            <div class="shelf-plank"><span class="shelf-tag">I</span></div>
          </div>
        </div>
        <div class="bookcase-empty-note">Your shelves are waiting. A title is enough to begin.</div>`;
    }
    const rows = chunk(books, perRow);
    if (!q) {
      const last = rows[rows.length - 1];
      if (last.length < perRow) last.push('__new__');
      else rows.push(['__new__']);
    }
    const multi = rows.length > 1;
    return `<div class="shelf-rows">
      ${rows.map((row, r) => `
        <div class="shelf-row" style="--row-d:${r * 90}ms">
          <div class="shelf-back" aria-hidden="true"></div>
          <div class="shelf-books" style="--per-row:${Math.max(row.length, 1)}">
            ${row.map((item, i) => (item === '__new__' ? newBookHtml() : bookHtml(item, r * perRow + i))).join('')}
          </div>
          <div class="shelf-plank"><span class="shelf-tag">${multi ? ROMAN[r] || r + 1 : 'I'}</span></div>
        </div>`).join('')}
    </div>`;
  }

  function bookcaseHtml() {
    return `
      <div class="bookcase">
        <div class="bookcase-cornice" aria-hidden="true">
          <span class="cornice-line"></span>
          <span class="bookcase-plaque">${IW.logoMark(12)}<span>PRIVATE LIBRARY</span><span class="plaque-dot"></span><span>EST. ${new Date().getFullYear()}</span></span>
          <span class="cornice-line"></span>
        </div>
        <div class="bookcase-frame">
          <span class="bookcase-side left" aria-hidden="true"></span>
          <span class="bookcase-side right" aria-hidden="true"></span>
          <div class="bookcase-inner">
            <div class="bookcase-light" aria-hidden="true"></div>
            <div class="bookcase-dust" aria-hidden="true">${dustHtml()}</div>
            ${rowsHtml()}
          </div>
        </div>
        <div class="bookcase-base" aria-hidden="true"><span></span></div>
      </div>`;
  }

  function renderBookcase() {
    const region = document.getElementById('bookcase-region');
    if (!region) return;
    const books = sortedBooks();
    const count = document.querySelector('[data-shelf-count]');
    if (count) count.textContent = `${books.length} ${IW.plural(books.length, 'volume')}${view.query.trim() ? ' found' : ''}`;
    region.innerHTML = bookcaseHtml();
  }

  function syncSearchInputs() {
    ['library-search', 'library-search-top'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = view.query;
    });
  }

  function renderHero() {
    const host = document.getElementById('hero-region');
    if (!host) return;
    host.innerHTML = heroHtml();
  }

  function refresh() {
    renderHero();
    renderBookcase();
    syncSearchInputs();
  }

  /* ---------------- book details ---------------- */
  function randomPalette() { return Math.floor(Math.random() * IW.COVER_PALETTES.length); }

  function defaultCoverStyle() {
    const palette = randomPalette();
    return IW.normalizeCoverStyle({
      cover: palette,
      coverStyle: {
        palette,
        art: IW.COVER_ARTS[Math.floor(Math.random() * IW.COVER_ARTS.length)].id,
        layout: ['classic', 'centered', 'modern'][Math.floor(Math.random() * 3)],
        font: Math.random() < 0.8 ? 'display' : 'reader',
        pattern: Math.random() < 0.5 ? 'matte' : 'linen',
        frame: true,
        ornament: true,
      },
    });
  }

  function openBookModal(book) {
    const editing = !!book;
    const draftStyle = editing ? IW.normalizeCoverStyle(book) : defaultCoverStyle();
    const state = { style: draftStyle };
    const modal = IW.modal({
      eyebrow: editing ? 'Book details' : 'A new beginning',
      title: editing ? 'Edit this book' : 'Start a new book',
      subtitle: editing ? 'The volume on the shelf, and the story inside it.' : 'A title is enough to begin. The cover can come later — or now.',
      className: 'book-details',
      wide: true,
      body: `
        <div class="book-details-grid">
          <div class="book-details-preview">
            <div class="bd-cover" id="bd-preview"></div>
            <button type="button" class="bd-shuffle" data-shuffle-cover>${IW.icon('sparkles', 13)} Another palette</button>
            <div class="bd-preview-hint">The cover will appear on your shelf, in the reading desk, and on the book page.</div>
          </div>
          <form id="book-form" class="book-details-form form-grid" autocomplete="off">
            <div class="field span-2">
              <label for="book-title">Title</label>
              <input class="input input-lg" id="book-title" name="title" value="${IW.escapeAttr(editing ? book.title : '')}" placeholder="The Emberwing Chronicles" required maxlength="120">
            </div>
            <div class="field">
              <label for="book-subtitle">Subtitle <span class="faint soft-label">optional</span></label>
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
              <label for="book-goal">Writing goal <span class="faint soft-label">words</span></label>
              <input class="input" id="book-goal" name="goalWords" type="number" min="0" step="1000" value="${editing ? book.goalWords : 80000}" placeholder="80000">
            </div>
            <div class="field span-2">
              <span class="field-label">Cover palette</span>
              <div class="book-cover-picker" id="book-cover-picker">
                ${IW.COVER_PALETTES.map((c, i) => `
                  <button type="button" class="bd-swatch ${i === state.style.palette ? 'selected' : ''}" data-palette="${i}" title="${IW.escapeAttr(c.name)}" aria-label="${IW.escapeAttr(c.name)} palette" style="--sw-a:${c.a};--sw-b:${c.b};--sw-ink:${c.ink}"><span></span></button>`).join('')}
              </div>
              <div class="bd-palette-name" id="bd-palette-name">${IW.escapeHtml(IW.COVER_PALETTES[state.style.palette].name)} · ${IW.escapeHtml(IW.COVER_ARTS.find((a) => a.id === state.style.art)?.label || 'Custom artwork')}</div>
            </div>
          </form>
        </div>`,
      footer: `
        ${editing ? `<button class="btn btn-ghost" data-cover-studio>${IW.icon('palette', 14)} Cover studio</button>` : `<span class="bd-foot-hint">${IW.icon('info', 12)} You can design the cover in detail after the book is created.</span>`}
        <span class="spacer"></span>
        <button class="btn btn-ghost" data-close>Cancel</button>
        <button class="btn btn-primary" type="submit" form="book-form">${editing ? 'Save changes' : 'Create book'}</button>`,
      onMount: ({ root, close }) => {
        const form = root.querySelector('#book-form');
        const titleInput = root.querySelector('#book-title');
        const subtitleInput = root.querySelector('#book-subtitle');
        const authorInput = root.querySelector('#book-author');
        const genreInput = root.querySelector('#book-genre');
        const preview = root.querySelector('#bd-preview');
        const paletteName = root.querySelector('#bd-palette-name');

        function renderPreview() {
          preview.innerHTML = IW.coverHtml({
            id: editing ? book.id : 'new-book',
            title: titleInput.value || 'Untitled Book',
            subtitle: subtitleInput.value,
            author: authorInput.value,
            genre: genreInput.value,
            cover: state.style.palette,
          }, { style: state.style, title: titleInput.value || 'Untitled Book', subtitle: subtitleInput.value, author: authorInput.value });
          const palette = IW.COVER_PALETTES[state.style.palette];
          paletteName.textContent = palette.name + ' · ' + (state.style.art === 'custom' ? 'Your artwork' : (IW.COVER_ARTS.find((a) => a.id === state.style.art) || {}).label || '');
        }

        [titleInput, subtitleInput, authorInput, genreInput].forEach((input) => input.addEventListener('input', renderPreview));
        root.querySelector('#book-cover-picker').addEventListener('click', (e) => {
          const btn = e.target.closest('[data-palette]');
          if (!btn) return;
          state.style.palette = Number(btn.dataset.palette);
          if (state.style.art === 'custom') {
            state.style.art = IW.COVER_ARTS[state.style.palette % IW.COVER_ARTS.length].id;
            state.style.customArt = null;
          }
          root.querySelectorAll('.bd-swatch').forEach((s) => s.classList.toggle('selected', s === btn));
          renderPreview();
        });
        root.querySelector('[data-shuffle-cover]').addEventListener('click', () => {
          state.style.palette = randomPalette();
          state.style.art = IW.COVER_ARTS[Math.floor(Math.random() * IW.COVER_ARTS.length)].id;
          state.style.layout = ['classic', 'centered', 'modern', 'minimal'][Math.floor(Math.random() * 4)];
          state.style.customArt = null;
          root.querySelectorAll('.bd-swatch').forEach((s) => s.classList.toggle('selected', Number(s.dataset.palette) === state.style.palette));
          renderPreview();
        });
        const studioBtn = root.querySelector('[data-cover-studio]');
        if (studioBtn) studioBtn.addEventListener('click', () => {
          close();
          setTimeout(() => IW.openCoverStudio(book, { onSave: refresh }), 80);
        });
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const data = new FormData(form);
          const title = String(data.get('title') || '').trim();
          if (!title) {
            titleInput.focus();
            IW.toast('Give the book a title first.', 'error');
            return;
          }
          const payload = {
            title,
            subtitle: String(data.get('subtitle') || '').trim(),
            author: String(data.get('author') || '').trim(),
            genre: String(data.get('genre') || '').trim(),
            goalWords: Math.max(0, Number(data.get('goalWords')) || 0),
            cover: state.style.palette,
            coverStyle: Object.assign({}, state.style),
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
        renderPreview();
        setTimeout(() => titleInput.focus(), 80);
      },
    });
    void modal;
  }

  /* ---------------- shelf actions ---------------- */
  function bookMenu(anchor, id) {
    const book = IW.store.getBook(id);
    if (!book) return;
    const card = anchor.closest('.shelf-book');
    IW.menu(anchor, [
      { label: 'Open the book page', icon: 'fileText', onClick: () => IWapp().openBook(id, 'wiki') },
      { label: 'Continue writing', icon: 'feather', hint: 'Ctrl S', onClick: () => IWapp().openBook(id, 'write') },
      { label: 'Design the cover', icon: 'palette', onClick: () => IW.openCoverStudio(book, { onSave: refresh }) },
      { label: 'Edit details', icon: 'edit', onClick: () => openBookModal(book) },
      { separator: true },
      { label: 'Export manuscript', icon: 'download', onClick: () => exportManuscript(book) },
      { label: 'Duplicate', icon: 'layers', onClick: () => duplicateBook(book) },
      { separator: true },
      { label: 'Delete book', icon: 'trash', danger: true, onClick: () => deleteBook(book) },
    ], { onClose: () => { if (card) card.classList.remove('menu-open'); } });
    if (card) card.classList.add('menu-open');
  }

  function prefersMotion() {
    return document.documentElement.getAttribute('data-motion') !== 'off';
  }

  function openWithTurn(card, id, targetView) {
    if (!card || !prefersMotion()) { IWapp().openBook(id, targetView); return; }
    card.classList.add('is-opening');
    setTimeout(() => IWapp().openBook(id, targetView), 330);
  }

  async function deleteBook(book) {
    const ok = await IW.confirm({
      eyebrow: 'Close the cover',
      title: 'Delete “' + book.title + '”?',
      message: 'The manuscript, codex, family links, maps, and illustrations for this book will be removed from your library. This cannot be undone.',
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
    (copy.chapters || []).forEach((c) => { c.id = IW.id('ch'); c.createdAt = now; c.updatedAt = now; });
    (copy.images || []).forEach((img) => { img.id = IW.id('img'); img.createdAt = now; });
    const idMap = {};
    (copy.entities || []).forEach((e) => {
      const old = e.id;
      const fresh = IW.id(e.type);
      idMap[old] = fresh;
      e.id = fresh;
      e.createdAt = now;
      e.updatedAt = now;
    });
    copy.relations = (copy.relations || []).map((r) => ({ ...r, id: IW.id('rel'), from: idMap[r.from] || r.from, to: idMap[r.to] || r.to }));
    (copy.maps || []).forEach((m) => {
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
        body: `<p style="font-size:12px;line-height:1.7;color:var(--text-dim)">You can add them alongside your current library, or replace everything on the shelf. Replacing cannot be undone. Covers and illustrations stored in the backup are preserved.</p>`,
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
      view.perRow = perRowCount();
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
                <input type="search" id="library-search-top" placeholder="Search your library…" aria-label="Search your library" autocomplete="off" value="${IW.escapeAttr(view.query)}">
                <span class="kbd">Ctrl K</span>
              </div>
            </div>
            <div class="topbar-actions">
              <button class="icon-btn" data-atmosphere title="Atmosphere &amp; themes" aria-label="Atmosphere and themes">${IW.icon('palette', 17)}</button>
              <button class="btn btn-primary" data-new-book>${IW.icon('plus', 15)} <span>New book</span></button>
            </div>
          </header>
          <div class="library-page">
            <div id="hero-region"></div>
            <div id="shelf-region"></div>
          </div>
        </div>`;

      renderHero();
      document.getElementById('shelf-region').innerHTML = shelfHtml();
      renderBookcase();
      syncSearchInputs();

      const screen = root.querySelector('.library-screen');
      screen.addEventListener('click', (e) => {
        if (e.target.closest('[data-new-book]')) { openBookModal(null); return; }
        if (e.target.closest('[data-atmosphere]')) { IW.themePanel.open(); return; }
        const openWiki = e.target.closest('[data-open-wiki]');
        if (openWiki) { openWithTurn(openWiki.closest('.shelf-book'), openWiki.dataset.openWiki, 'wiki'); return; }
        const quickWrite = e.target.closest('[data-quick-write]');
        if (quickWrite) { IWapp().openBook(quickWrite.dataset.quickWrite, 'write'); return; }
        const quickCover = e.target.closest('[data-quick-cover]');
        if (quickCover) {
          const b = IW.store.getBook(quickCover.dataset.quickCover);
          if (b) IW.openCoverStudio(b, { onSave: refresh });
          return;
        }
        const menuBtn = e.target.closest('[data-book-menu]');
        if (menuBtn) { e.stopPropagation(); bookMenu(menuBtn, menuBtn.dataset.bookMenu); return; }
        if (e.target.closest('[data-continue]')) {
          const b = featuredBook();
          if (b) IWapp().openBook(b.id, 'write'); else openBookModal(null);
          return;
        }
        if (e.target.closest('[data-open-featured-wiki]')) {
          const b = featuredBook();
          if (b) IWapp().openBook(b.id, 'wiki'); else openBookModal(null);
          return;
        }
        if (e.target.closest('[data-clear-search]')) {
          view.query = '';
          syncSearchInputs();
          renderBookcase();
          return;
        }
        if (e.target.closest('[data-import]')) { importBackup(); return; }
        if (e.target.closest('[data-export]')) {
          if (!allBooks().length) { IW.toast('Your shelf is empty — nothing to back up yet.'); return; }
          IW.store.exportBackup();
          IW.toast('Backup downloaded.', 'success');
        }
      });

      screen.addEventListener('input', (e) => {
        const input = e.target.closest('#library-search, #library-search-top');
        if (!input) return;
        view.query = input.value;
        const otherId = input.id === 'library-search' ? 'library-search-top' : 'library-search';
        const other = document.getElementById(otherId);
        if (other && other !== input) other.value = input.value;
        IW.debounceRender = IW.debounceRender || null;
        renderBookcaseDebounced();
      });
      screen.addEventListener('change', (e) => {
        if (e.target.id === 'library-sort') {
          view.sort = e.target.value;
          renderBookcase();
        }
      });
      screen.addEventListener('keydown', (e) => {
        const input = e.target.closest('#library-search, #library-search-top');
        if (!input) return;
        if (e.key === 'Escape') {
          input.value = '';
          view.query = '';
          syncSearchInputs();
          renderBookcase();
          input.blur();
        }
      });

      const onKey = (e) => {
        if (IW.isMod(e) && !e.shiftKey && (e.key === 'k' || e.key === 'K') && !IWapp().book) {
          e.preventDefault();
          const input = document.getElementById(window.innerWidth > 920 ? 'library-search-top' : 'library-search');
          if (input) { input.focus(); input.select(); }
        }
      };
      document.addEventListener('keydown', onKey);
      view._onKey = onKey;
      view._resize = IW.debounce(() => {
        const next = perRowCount();
        if (next !== view.perRow) { view.perRow = next; renderBookcase(); }
      }, 180);
      window.addEventListener('resize', view._resize);

      view.unsubs.push(IW.bus.on('library:changed', () => refresh()));
      view.unsubs.push(IW.bus.on('cover:changed', () => refresh()));
    },
    unmount() {
      view.unsubs.forEach((off) => off && off());
      view.unsubs = [];
      if (view._resize) window.removeEventListener('resize', view._resize);
      if (view._onKey) document.removeEventListener('keydown', view._onKey);
      view.root = null;
      view.perRow = 0;
    },
  };

  const renderBookcaseDebounced = IW.debounce(() => renderBookcase(), 90);
  IW.openBookDetails = openBookModal;
})();
