/* Inkwood — app shell, routing, rail, and shortcuts */
(function () {
  'use strict';
  const IW = window.IW;

  const VIEWS = ['wiki', 'write', 'codex', 'graph', 'tree', 'atlas'];
  const VIEW_LABELS = { wiki: 'Book page', write: 'Writing desk', codex: 'Codex', graph: 'World graph', tree: 'Family tree', atlas: 'Atlas' };
  const RAIL = [
    { id: 'wiki', label: 'Book', icon: 'fileText' },
    { id: 'write', label: 'Write', icon: 'feather' },
    { id: 'codex', label: 'Codex', icon: 'bookOpen' },
    { id: 'graph', label: 'Graph', icon: 'network' },
    { id: 'tree', label: 'Family', icon: 'family' },
    { id: 'atlas', label: 'Atlas', icon: 'map' },
  ];

  const app = {
    state: { view: 'library', bookId: null },
    currentView: null,
    _routeKey: null,
    _el: null,
  };
  IW.app = app;

  Object.defineProperty(app, 'book', {
    get() { return this.state.bookId ? IW.store.getBook(this.state.bookId) : null; },
  });

  /* ---------------- routing ---------------- */
  function readHash() {
    const hash = (location.hash || '').replace(/^#\/?/, '');
    if (hash.startsWith('book/')) {
      const [, id, view] = hash.split('/');
      return { bookId: id || null, view: VIEWS.includes(view) ? view : 'write' };
    }
    return { bookId: null, view: 'library' };
  }
  function writeHash(bookId, view) {
    const hash = bookId ? `#/book/${bookId}/${view}` : '#/library';
    if (location.hash !== hash) history.pushState(null, '', hash);
  }

  app.openBook = function (id, view) {
    const book = IW.store.getBook(id);
    if (!book) { IW.toast('That book could not be found.', 'error'); return app.toLibrary(); }
    const target = VIEWS.includes(view) ? view : 'write';
    IW.store.rememberBook(id);
    writeHash(id, target);
    app.applyRoute({ bookId: id, view: target }, true);
  };

  app.go = function (view) {
    if (!app.book) return app.toLibrary();
    if (!VIEWS.includes(view)) view = 'write';
    writeHash(app.book.id, view);
    app.applyRoute({ bookId: app.book.id, view }, true);
  };

  app.toLibrary = function () {
    if (location.hash !== '#/library') history.pushState(null, '', '#/library');
    app.applyRoute({ bookId: null, view: 'library' }, true);
  };

  app.route = function () {
    const route = readHash();
    app.applyRoute(route, false);
  };

  app.applyRoute = function (route, fromApp) {
    let { bookId, view } = route;
    if (bookId && !IW.store.getBook(bookId)) { bookId = null; view = 'library'; }
    if (!IW.store.ready) return;
    const key = bookId ? bookId + ':' + view : 'library';
    if (key === app._routeKey && !fromApp) return;
    const bookChanged = app.state.bookId !== bookId;
    app._routeKey = key;

    if (!bookId) {
      app.destroyCurrentView();
      if (IW.inspector && IW.inspector.close) IW.inspector.close(true);
      if (IW.themePanel && IW.themePanel.isOpen && IW.themePanel.isOpen()) IW.themePanel.close();
      bodyFocus(false);
      app.state = { view: 'library', bookId: null };
      renderLibrary();
      return;
    }

    app.state = { view, bookId };
    if (bookChanged || view !== 'write') {
      if (bookChanged && IW.inspector && IW.inspector.close) IW.inspector.close(true);
      bodyFocus(false);
    }
    renderStudio();
  };

  app.destroyCurrentView = function () {
    if (app.currentView && IW.views[app.currentView] && IW.views[app.currentView].unmount) {
      try { IW.views[app.currentView].unmount(); } catch (err) { console.error(err); }
    }
    app.currentView = null;
  };

  /* ---------------- library ---------------- */
  function renderLibrary() {
    app._el = null;
    const root = document.getElementById('app');
    root.innerHTML = '';
    document.body.classList.remove('studio-open');
    IW.views.library.mount(root);
    app.currentView = 'library';
    window.scrollTo(0, 0);
  }

  /* ---------------- studio shell ---------------- */
  function railHtml() {
    return `<nav class="rail" aria-label="Workspace">
      <button class="rail-logo" data-about title="About Inkwood" aria-label="About Inkwood">${IW.logoMark(26)}</button>
      <div class="rail-nav">
        ${RAIL.map((item) => `
          <button class="rail-item" data-view="${item.id}" title="${VIEW_LABELS[item.id]}">
            ${IW.icon(item.icon, 19)}<span>${item.label}</span>
          </button>`).join('')}
      </div>
      <div class="rail-bottom">
        <div class="rail-sep"></div>
        <button class="rail-item" data-atmosphere title="Atmosphere &amp; themes">
          ${IW.icon('palette', 19)}<span>Mood</span>
        </button>
        <button class="rail-item" data-library title="Back to your library">
          ${IW.icon('library', 18)}<span>Library</span>
        </button>
      </div>
    </nav>`;
  }

  function renderStudio() {
    const book = app.book;
    if (!book) return app.toLibrary();
    const theme = IW.getTheme(IW.store.settings.theme);
    const libraryView = app.currentView === 'library';
    const el = app._el;
    const sameBook = el && el.dataset.bookId === book.id;
    if (sameBook) {
      // Fast path: shell already exists — update chrome and swap the view.
      updateShell();
      mountView(app.state.view);
      return;
    }
    app.destroyCurrentView();
    const root = document.getElementById('app');
    root.innerHTML = `
      <div class="studio" data-book-id="${IW.escapeAttr(book.id)}">
        ${railHtml()}
        <div class="studio-shell">
          <header class="studio-bar">
            <div class="book-mini" id="studio-mini"></div>
            <div class="studio-headings">
              <div class="studio-title" id="studio-title"></div>
              <div class="studio-sub" id="studio-sub"></div>
            </div>
            <div class="spacer"></div>
            <div class="studio-goal" id="studio-goal" title="Writing goal">
              <div class="studio-goal-copy"><span id="goal-label">Words</span><strong id="goal-numbers">0 / 0</strong></div>
              <div class="bar"><span id="goal-bar" style="width:0%"></span></div>
            </div>
            <div class="save-badge" id="save-badge"><span class="dot"></span><span>Saved</span></div>
            <button class="icon-btn accent" data-atmosphere title="Atmosphere &amp; themes" aria-label="Atmosphere and themes">${IW.icon('palette', 17)}</button>
          </header>
          <div class="view-host" id="view-host"></div>
        </div>
        <aside class="inspector" id="inspector" aria-label="Entry details"></aside>
      </div>`;
    app._el = root.querySelector('.studio');
    document.body.classList.add('studio-open');
    // Rail navigation
    root.querySelectorAll('[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => app.go(btn.dataset.view));
    });
    root.querySelector('[data-library]').addEventListener('click', () => app.toLibrary());
    root.querySelectorAll('[data-atmosphere]').forEach((btn) => btn.addEventListener('click', () => IW.themePanel.open()));
    root.querySelector('[data-about]').addEventListener('click', openAbout);
    updateShell();
    mountView(app.state.view);
    if (theme) document.documentElement.setAttribute('data-theme', theme.id);
  }

  function mountView(view) {
    const host = document.getElementById('view-host');
    if (!host) return;
    if (app.currentView === view && host.dataset.mounted === '1') {
      updateShell();
      return;
    }
    app.destroyCurrentView();
    host.innerHTML = '';
    host.dataset.mounted = '1';
    app.currentView = view;
    const def = IW.views[view];
    if (!def || !def.mount) {
      host.innerHTML = `<div class="empty-state"><h3>Coming soon</h3><p>This room of the atelier is still being built.</p></div>`;
      return;
    }
    try {
      def.mount(host);
    } catch (err) {
      console.error(err);
      host.innerHTML = `<div class="empty-state"><h3>Something went askew</h3><p>${IW.escapeHtml(err.message || 'This view failed to load.')}</p></div>`;
    }
    updateShell();
  }

  app.updateShell = updateShell;

  function updateShell() {
    const book = app.book;
    if (!book) return;
    const shell = app._el;
    if (!shell) return;
    const theme = IW.getTheme(IW.store.settings.theme);
    void theme;
    const mini = document.getElementById('studio-mini');
    if (mini) {
      mini.innerHTML = IW.coverHtml ? IW.coverHtml(book, { mini: true }) : '';
      mini.setAttribute('aria-hidden', 'true');
    }
    const title = document.getElementById('studio-title');
    if (title) title.textContent = book.title;
    const sub = document.getElementById('studio-sub');
    if (sub) {
      const bits = [book.author, book.genre].filter(Boolean);
      sub.textContent = bits.length ? bits.join(' · ') : 'Untitled manuscript';
    }
    shell.querySelectorAll('[data-view]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === app.state.view);
    });
    if (app.updateMeta) app.updateMeta();
  }

  app.updateMeta = function () {
    const book = app.book;
    if (!book) return;
    const words = IW.wordCountBook(book);
    const goal = book.goalWords || 0;
    const numbers = document.getElementById('goal-numbers');
    if (numbers) numbers.textContent = goal ? `${IW.num(words)} / ${IW.num(goal)}` : `${IW.num(words)} words`;
    const bar = document.getElementById('goal-bar');
    if (bar) bar.style.width = (goal ? Math.min(100, (words / goal) * 100) : 100) + '%';
    const label = document.getElementById('goal-label');
    if (label) label.textContent = goal ? `${Math.max(0, 100 - Math.round((words / goal) * 100))}% to go` : 'Total words';
    const viewTitle = VIEW_LABELS[app.state.view];
    document.title = `${book.title} · ${viewTitle} — Inkwood`;
  };

  app.refreshBookChrome = function () {
    updateShell();
    if (app.currentView && IW.views[app.currentView] && IW.views[app.currentView].onShow) {
      try { IW.views[app.currentView].onShow(); } catch (err) { console.error(err); }
    }
  };

  function bodyFocus(on) { document.body.classList.toggle('focus-writing', !!on); }

  /* ---------------- about ---------------- */
  function openAbout() {
    const book = app.book;
    const info = IW.store.info || {};
    const words = book ? IW.wordCountBook(book) : 0;
    IW.modal({
      eyebrow: 'A writing atelier',
      title: 'Inkwood',
      subtitle: 'Where stories take root.',
      icon: 'feather',
      onMount: ({ root, close }) => {
        root.querySelector('[data-shortcuts]').addEventListener('click', () => {
          close();
          setTimeout(openShortcuts, 60);
        });
      },
      body: `
        <div style="display:flex;flex-direction:column;gap:14px">
          <p style="font-family:var(--font-read);font-size:14px;line-height:1.75;color:var(--text-dim)">
            Inkwood is a quiet atelier for writing books and building the worlds around them.
            Your manuscript, codex, relationships, and maps live together in a library on your own machine.
          </p>
          <div style="display:flex;gap:22px;flex-wrap:wrap;padding:14px 16px;border:1px solid var(--border);border-radius:12px;background:var(--surface-2)">
            <div><div class="field-label">Version</div><div style="margin-top:3px;font-size:12px">${IW.escapeHtml(info.version || '1.0.0')}</div></div>
            <div><div class="field-label">Library</div><div style="margin-top:3px;font-size:11px;font-family:var(--font-mono);color:var(--text-dim);max-width:280px;overflow-wrap:anywhere">${IW.escapeHtml(info.dataDir || '—')}</div></div>
            ${book ? `<div><div class="field-label">This book</div><div style="margin-top:3px;font-size:12px">${IW.num(words)} words</div></div>` : ''}
          </div>
          <div class="form-hint">Everything is stored locally. Nothing leaves your machine unless you export it.</div>
        </div>`,
      footer: `
        <button class="btn btn-ghost" data-shortcuts>Keyboard shortcuts</button>
        <span class="spacer"></span>
        <button class="btn btn-primary" data-close>Back to writing</button>`,
    });
  }

  function openShortcuts() {
    const rows = [
      ['Ctrl / ⌘ + S', 'Save the library'],
      ['Ctrl / ⌘ + K', 'Jump to codex search'],
      ['Ctrl / ⌘ + Shift + F', 'Toggle focus mode while writing'],
      ['Esc', 'Close panels and dialogs'],
      ['Scroll / pinch', 'Zoom the graph, tree, or map'],
      ['Drag', 'Pan a canvas, or move a node or pin'],
      ['Double-click', 'Open a graph entry'],
    ];
    IW.modal({
      eyebrow: 'Little rituals',
      title: 'Keyboard shortcuts',
      icon: 'sliders',
      narrow: true,
      body: `<div style="display:flex;flex-direction:column;gap:2px">${rows.map(([k, v]) => `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;padding:9px 2px;border-bottom:1px solid var(--border)">
          <span style="font-size:11.5px;color:var(--text-dim)">${IW.escapeHtml(v)}</span>
          <span class="kbd" style="white-space:nowrap">${IW.escapeHtml(k)}</span>
        </div>`).join('')}</div>`,
      footer: `<button class="btn btn-primary" data-close>Got it</button>`,
    });
  }

  /* ---------------- save indicator ---------------- */
  function updateSaveBadge(state) {
    const badges = document.querySelectorAll('.save-badge');
    badges.forEach((badge) => {
      badge.classList.remove('saving', 'error');
      const label = badge.querySelector('span:last-child');
      if (state === 'pending') { badge.classList.add('saving'); if (label) label.textContent = 'Unsaved'; }
      else if (state === 'saving') { badge.classList.add('saving'); if (label) label.textContent = 'Saving…'; }
      else if (state === 'error') { badge.classList.add('error'); if (label) label.textContent = 'Save failed'; }
      else { if (label) label.textContent = 'Saved'; }
    });
  }
  IW.bus.on('save:state', updateSaveBadge);

  /* ---------------- global events ---------------- */
  window.addEventListener('hashchange', () => app.route());
  window.addEventListener('beforeunload', () => IW.store.flushOnUnload());

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (IW._overlays.length) { e.preventDefault(); IW.closeTopOverlay(); return; }
      if (IW.themePanel && IW.themePanel.isOpen && IW.themePanel.isOpen()) { e.preventDefault(); IW.themePanel.close(); return; }
      if (IW.inspector && IW.inspector.isOpen && IW.inspector.isOpen()) { e.preventDefault(); IW.inspector.close(); return; }
      if (document.body.classList.contains('focus-writing')) { e.preventDefault(); bodyFocus(false); return; }
      IW.bus.emit('escape');
      return;
    }
    if (IW.isMod(e) && !e.altKey && (e.key === 's' || e.key === 'S')) {
      e.preventDefault();
      IW.store.save().then((ok) => { if (ok) IW.toast('Library saved.', 'success'); else IW.toast('Could not save the library.', 'error'); });
      return;
    }
    if (IW.isMod(e) && !e.shiftKey && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      focusSearch();
      return;
    }
    if (IW.isMod(e) && e.shiftKey && (e.key === 'f' || e.key === 'F')) {
      if (app.currentView === 'write') {
        e.preventDefault();
        bodyFocus(!document.body.classList.contains('focus-writing'));
      }
    }
  });

  function focusSearch() {
    if (!app.book) {
      const input = document.querySelector('#library-search');
      if (input) { input.focus(); input.select(); }
      return;
    }
    if (app.currentView !== 'codex') app.go('codex');
    setTimeout(() => {
      const input = document.getElementById('codex-search');
      if (input) { input.focus(); input.select(); }
    }, 120);
  }

  /* ---------------- boot ---------------- */
  app.start = async function () {
    const boot = document.getElementById('boot');
    try {
      await IW.store.init();
      IW.bus.emit('app:ready');
      const route = readHash();
      app.applyRoute(route, true);
      setTimeout(() => {
        if (boot) {
          boot.classList.add('done');
          setTimeout(() => boot.remove(), 700);
        }
        document.body.classList.add('app-ready');
      }, 420);
    } catch (err) {
      console.error(err);
      if (boot) boot.classList.add('done');
      const root = document.getElementById('app');
      root.innerHTML = `
        <div style="min-height:100vh;display:grid;place-items:center;padding:32px">
          <div class="empty-state" style="max-width:460px">
            <div class="empty-icon">${IW.icon('alert', 26)}</div>
            <h3>The library door is stuck</h3>
            <p>${IW.escapeHtml(err.message || 'Inkwood could not reach its local server.')}</p>
            <button class="btn btn-primary" data-retry>Try again</button>
          </div>
        </div>`;
      const retry = root.querySelector('[data-retry]');
      if (retry) retry.addEventListener('click', () => location.reload());
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    const mark = document.getElementById('boot-mark');
    if (mark) mark.innerHTML = IW.logoMark(38);
    app.start();
  });
})();
