/* Inkwood — the codex of people, places, and things */
(function () {
  'use strict';
  const IW = window.IW;

  const state = {
    query: '',
    filter: 'all',
    unsubs: [],
    mounted: false,
  };

  function book() { return IW.app.book; }

  function matches(entity, q) {
    if (!q) return true;
    const haystack = [
      entity.name,
      entity.summary,
      entity.description,
      (entity.tags || []).join(' '),
      Object.values(entity.fields || {}).join(' '),
      IW.typeMeta(entity.type).label,
    ].join(' ').toLowerCase();
    return haystack.includes(q);
  }

  function visibleEntities() {
    const b = book();
    if (!b) return [];
    const q = state.query.trim().toLowerCase();
    return b.entities.filter((e) => (state.filter === 'all' || e.type === state.filter) && matches(e, q));
  }

  function chip(type, label, count, color) {
    return `<button class="chip ${state.filter === type ? 'active' : ''}" data-filter="${type}" style="${color ? `--chip-color:${color}` : ''}">
      ${type !== 'all' ? '<span class="dot"></span>' : ''}${IW.escapeHtml(label)} <span style="opacity:.55;font-size:9.5px;margin-left:2px">${count}</span>
    </button>`;
  }

  function renderToolbar() {
    const b = book();
    const host = document.getElementById('codex-chips');
    if (!host || !b) return;
    const counts = {};
    b.entities.forEach((e) => { counts[e.type] = (counts[e.type] || 0) + 1; });
    const chips = [chip('all', 'All entries', b.entities.length)];
    IW.TYPE_ORDER.forEach((type) => {
      if (!counts[type]) return;
      chips.push(chip(type, IW.TYPES[type].plural, counts[type], IW.TYPES[type].color));
    });
    host.innerHTML = chips.join('');
    host.querySelectorAll('[data-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filter = btn.dataset.filter;
        renderToolbar();
        renderResults();
      });
    });
  }

  function cardHtml(e, index) {
    const meta = IW.typeMeta(e.type);
    const b = book();
    const links = IW.relationsFor(b, e.id).length;
    const tags = (e.tags || []).slice(0, 3);
    const extra = (e.tags || []).length - tags.length;
    return `<article class="entity-card" data-entity="${IW.escapeAttr(e.id)}" tabindex="0" role="button" aria-label="Open ${IW.escapeAttr(e.name)}" style="--type-color:${meta.color};animation-delay:${Math.min(index * 24, 260)}ms">
      <div class="entity-card-head">
        <span class="medallion ring" style="--type-color:${meta.color}">${e.avatar ? `<img src="${IW.escapeAttr(e.avatar)}" alt="">` : IW.initials(e.name)}</span>
        <span class="entity-copy">
          <span class="entity-name" title="${IW.escapeAttr(e.name)}">${IW.escapeHtml(e.name)}</span>
          <span class="entity-kind">${meta.label}</span>
        </span>
      </div>
      <p class="entity-summary">${IW.escapeHtml(e.summary || 'No summary yet — open this entry to give it texture.')}</p>
      <div class="entity-foot">
        <span class="entity-tags">${tags.map((t) => `<span class="tag">${IW.escapeHtml(t)}</span>`).join('')}${extra > 0 ? `<span class="tag">+${extra}</span>` : ''}</span>
        ${links ? `<span class="entity-links">${IW.icon('link', 11)} ${links}</span>` : ''}
      </div>
    </article>`;
  }

  function renderResults() {
    const results = document.getElementById('codex-results');
    const b = book();
    if (!results || !b) return;
    const list = visibleEntities();
    if (!list.length) {
      if (!b.entities.length) {
        results.innerHTML = `<div class="empty-state codex-empty">
          <div class="empty-icon">${IW.icon('bookOpen', 26)}</div>
          <h3>The codex is waiting</h3>
          <p>People, places, factions, little magics — every entry you add becomes part of the story’s memory.</p>
          <button class="btn btn-primary" data-empty-new>${IW.icon('plus', 14)} Create the first entry</button>
        </div>`;
        const btn = results.querySelector('[data-empty-new]');
        if (btn) btn.addEventListener('click', (ev) => openNewMenu(ev.currentTarget));
      } else {
        results.innerHTML = `<div class="empty-state codex-empty">
          <div class="empty-icon">${IW.icon('search', 22)}</div>
          <h3>Nothing matches that thread</h3>
          <p>Try a different name, tag, or kind of entry.</p>
          <button class="btn btn-outline" data-clear-search>Clear search &amp; filters</button>
        </div>`;
        const btn = results.querySelector('[data-clear-search]');
        if (btn) btn.addEventListener('click', () => {
          state.query = '';
          state.filter = 'all';
          const input = document.getElementById('codex-search');
          if (input) input.value = '';
          renderToolbar();
          renderResults();
        });
      }
      return;
    }
    let cardIndex = 0;
    const sections = IW.TYPE_ORDER.map((type) => {
      const entries = list.filter((e) => e.type === type).sort((a, b2) => a.name.localeCompare(b2.name));
      if (!entries.length) return '';
      const meta = IW.TYPES[type];
      return `<section class="codex-section" style="--type-color:${meta.color}">
        <div class="codex-section-head">
          <span class="sec-icon">${IW.icon(meta.icon, 14)}</span>
          <h2>${meta.plural}</h2>
          <span class="count-badge">${entries.length}</span>
          <span class="rule"></span>
        </div>
        <div class="entity-grid">${entries.map((e) => cardHtml(e, cardIndex++)).join('')}</div>
      </section>`;
    }).join('');
    results.innerHTML = sections;
    results.querySelectorAll('[data-entity]').forEach((card) => {
      const open = () => IW.inspector.open(card.dataset.entity);
      card.addEventListener('click', open);
      card.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(); } });
    });
  }

  function openNewMenu(anchor) {
    IW.menu(anchor, IW.TYPE_ORDER.map((type) => ({
      label: IW.TYPES[type].label,
      icon: IW.TYPES[type].icon,
      onClick: () => {
        IW.inspector.create(type);
        renderToolbar();
        renderResults();
      },
    })), {});
  }

  IW.views = IW.views || {};

  IW.views.codex = {
    mount(host) {
      state.mounted = true;
      const b = book();
      const counts = {};
      (b.entities || []).forEach((e) => { counts[e.type] = (counts[e.type] || 0) + 1; });
      host.innerHTML = `<div class="view codex-view">
        <div class="view-scroller codex-scroll">
          <div class="codex-page">
            <header class="codex-head">
              <div class="page-head-copy">
                <div class="eyebrow">The codex</div>
                <h1>World &amp; compendium</h1>
                <p class="lede">Everyone and everywhere your story knows. Keep the details close — names, faces, factions, and the small truths that hold a world together.</p>
              </div>
              <div class="page-head-actions">
                <button class="btn btn-primary" data-new-entry>${IW.icon('plus', 15)} New entry</button>
              </div>
            </header>
            <div class="codex-toolbar">
              <div class="search-field">
                ${IW.icon('search', 14)}
                <input type="search" id="codex-search" placeholder="Search the codex…" aria-label="Search the codex" autocomplete="off" value="${IW.escapeAttr(state.query)}">
                <span class="kbd">Ctrl K</span>
              </div>
              <div class="codex-chips" id="codex-chips"></div>
            </div>
            <div class="codex-results" id="codex-results"></div>
          </div>
        </div>
      </div>`;

      host.querySelector('[data-new-entry]').addEventListener('click', (e) => openNewMenu(e.currentTarget));
      const search = document.getElementById('codex-search');
      const rerender = IW.debounce(() => { renderToolbar(); renderResults(); }, 90);
      search.addEventListener('input', () => {
        state.query = search.value;
        rerender();
      });
      renderToolbar();
      renderResults();
      if (IW.app.state.libraryFocus === 'search') { search.focus(); }

      const refresh = () => {
        // If the active filter no longer has entries, fall back gracefully.
        if (state.filter !== 'all') {
          const exists = book().entities.some((e) => e.type === state.filter);
          if (!exists) state.filter = 'all';
        }
        renderToolbar();
        renderResults();
      };
      state.unsubs.push(IW.bus.on('entity:changed', refresh));
      state.unsubs.push(IW.bus.on('entity:created', () => { state.filter = 'all'; refresh(); }));
      state.unsubs.push(IW.bus.on('entity:deleted', refresh));
      state.unsubs.push(IW.bus.on('relations:changed', refresh));
      state.unsubs.push(IW.bus.on('inspector:closed', refresh));
      state.unsubs.push(IW.bus.on('search:focus', () => {
        const input = document.getElementById('codex-search');
        if (input) { input.focus(); input.select(); }
      }));
    },
    unmount() {
      state.mounted = false;
      state.unsubs.forEach((off) => off && off());
      state.unsubs = [];
    },
  };
})();
