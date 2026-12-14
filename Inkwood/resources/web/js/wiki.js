/* Inkwood — the book page: an illustrated, Wikipedia-style article for every book */
(function () {
  'use strict';
  const IW = window.IW;

  const STATUS = {
    Concept: { color: 'var(--type-lore)' },
    Drafting: { color: 'var(--accent)' },
    Revising: { color: 'var(--type-location)' },
    Finished: { color: 'var(--success)' },
    Shelved: { color: 'var(--text-faint)' },
  };
  const CHAPTER_KEY = 'inkwood.chapter.v1';

  const state = {
    host: null,
    unsubs: [],
    busy: false,
  };

  function book() { return IW.app.book; }
  function esc(v) { return IW.escapeHtml(v); }
  function md(text) { return IW.markdown(text || ''); }
  function statusMeta(status) { return STATUS[status] || STATUS.Drafting; }
  function article(word) { return /^[aeiou]/i.test(String(word || '').trim()) ? 'an' : 'a'; }
  function absDate(ts) {
    if (!ts) return '—';
    return new Date(ts).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  }
  function plural(n, one, many) { return IW.plural(n, one, many); }

  function stats(b) {
    const words = IW.wordCountBook(b);
    const goal = b.goalWords || 0;
    return {
      words,
      goal,
      pct: goal ? Math.min(100, Math.round((words / goal) * 100)) : 0,
      chapters: (b.chapters || []).length,
      entries: (b.entities || []).length,
      relations: (b.relations || []).length,
      maps: (b.maps || []).length,
      images: (b.images || []).length,
      characters: (b.entities || []).filter((e) => e.type === 'character').length,
    };
  }

  function contentsItems(b) {
    const s = stats(b);
    const items = [];
    if ((b.entities || []).some((e) => e.type === 'character')) items.push({ id: 'people', label: 'Principal characters' });
    if ((b.entities || []).some((e) => e.type !== 'character')) items.push({ id: 'world', label: 'Places, factions & lore' });
    if (s.chapters) items.push({ id: 'chapters', label: 'Chapters' });
    if (b.wiki.setting) items.push({ id: 'setting', label: 'Setting & atmosphere' });
    if (b.wiki.themes) items.push({ id: 'themes', label: 'Themes & motifs' });
    items.push({ id: 'gallery', label: 'Gallery' });
    if (b.wiki.trivia) items.push({ id: 'notes', label: 'Notes & trivia' });
    items.push({ id: 'references', label: 'References & links' });
    return items;
  }

  /* ---------------- page chrome ---------------- */
  function topbarHtml(b) {
    return `
      <div class="wiki-topbar">
        <div class="wiki-topbar-inner">
          <nav class="wiki-crumbs" aria-label="Breadcrumb">
            <button data-to-library>Library</button>
            <span class="crumb-sep">›</span>
            <span>Books</span>
            <span class="crumb-sep">›</span>
            <span class="crumb-current">Book page</span>
          </nav>
          <div class="wiki-tabs" role="tablist" aria-label="Book views">
            <button class="wiki-tab active" role="tab" aria-selected="true">Book page</button>
            <button class="wiki-tab" role="tab" data-go="write">Manuscript</button>
            <button class="wiki-tab" role="tab" data-go="codex">Codex</button>
            <button class="wiki-tab" role="tab" data-go="graph">World</button>
            <button class="wiki-tab" role="tab" data-jump="gallery">Gallery</button>
          </div>
          <div class="wiki-page-tools">
            <button class="wiki-tool" data-edit-wiki>${IW.icon('edit', 13)} <span>Edit page</span></button>
            <button class="wiki-tool icon-only" data-cover-studio title="Design the cover" aria-label="Design the cover">${IW.icon('palette', 15)}</button>
            <button class="wiki-tool icon-only" data-book-details title="Book details" aria-label="Book details">${IW.icon('sliders', 15)}</button>
            <button class="wiki-tool icon-only" data-page-more title="More actions" aria-label="More actions">${IW.icon('moreHorizontal', 15)}</button>
          </div>
        </div>
      </div>`;
  }

  /* ---------------- infobox ---------------- */
  function infoboxHtml(b, s) {
    const status = b.wiki.status || 'Drafting';
    const meta = statusMeta(status);
    return `
      <aside class="wiki-infobox" aria-label="Book information">
        <div class="infobox-title">${esc(b.title)}</div>
        ${b.subtitle ? `<div class="infobox-subtitle">${esc(b.subtitle)}</div>` : ''}
        <button class="infobox-cover" data-cover-studio aria-label="Open the cover studio">
          ${IW.coverHtml(b)}
          <span class="infobox-cover-hover">${IW.icon('palette', 13)} Refine cover</span>
        </button>
        <div class="infobox-caption">Bound in Inkwood${b.images.length ? ' · ' + b.images.length + ' ' + plural(b.images.length, 'illustration') : ''}</div>
        <table class="infobox-table">
          <tbody>
            <tr><th>Author</th><td>${esc(b.author || 'Anonymous')}</td></tr>
            <tr><th>Genre</th><td>${esc(b.genre || 'Unclassified')}</td></tr>
            <tr><th>Form</th><td>Novel</td></tr>
            <tr><th>Status</th><td><span class="status-badge" style="--status-color:${meta.color}"><span class="dot"></span>${esc(status)}</span></td></tr>
            <tr><th>Manuscript</th><td>${IW.num(s.words)} ${plural(s.words, 'word')}</td></tr>
            <tr><th>Chapters</th><td>${s.chapters}</td></tr>
            <tr><th>Goal</th><td>${s.goal ? IW.num(s.goal) + ' words · ' + s.pct + '%' : 'No goal set'}</td></tr>
            <tr><th>Codex entries</th><td>${s.entries}</td></tr>
            <tr><th>Connections</th><td>${s.relations}</td></tr>
            <tr><th>Maps</th><td>${s.maps}</td></tr>
            <tr><th>Illustrations</th><td>${s.images}</td></tr>
            <tr><th>Begun</th><td>${esc(absDate(b.createdAt))}</td></tr>
            <tr><th>Last edited</th><td>${esc(IW.relativeDate(b.updatedAt))}</td></tr>
          </tbody>
        </table>
        ${b.wiki.quote ? `<div class="infobox-quote">“${esc(b.wiki.quote)}”</div>` : ''}
        <div class="infobox-actions">
          <button class="btn btn-primary btn-sm" data-go="write">${IW.icon('feather', 13)} Continue writing</button>
          <button class="btn btn-outline btn-sm" data-cover-studio>${IW.icon('palette', 13)} Cover studio</button>
        </div>
        <div class="infobox-tools">
          <button data-edit-wiki>${IW.icon('edit', 12)} Edit page</button>
          <button data-book-details>${IW.icon('sliders', 12)} Book details</button>
          <button data-export-book>${IW.icon('download', 12)} Export manuscript</button>
        </div>
      </aside>`;
  }

  /* ---------------- article sections ---------------- */
  function leadHtml(b, s) {
    const genre = (b.genre || 'novel').trim();
    const author = b.author ? ` by ${esc(b.author)}` : '';
    const status = (b.wiki.status || 'Drafting').toLowerCase();
    const goalBit = s.goal ? ` against a goal of ${IW.num(s.goal)} words` : '';
    return `
      <div class="wiki-hatnote">${IW.icon('info', 12)} This page is about the book. For its world, see the <button data-go="codex">codex</button>; for the text itself, see the <button data-go="write">manuscript</button>.</div>
      <div class="wiki-lead">
        <p class="wiki-lead-intro"><strong>${esc(b.title)}</strong>${b.subtitle ? ` <span class="lead-subtitle">(${esc(b.subtitle)})</span>` : ''} is ${article(genre)} ${esc(genre.toLowerCase())}${author}, currently <span class="lead-status" style="--status-color:${statusMeta(b.wiki.status).color}">${esc(status)}</span>. The manuscript runs to ${IW.num(s.words)} ${plural(s.words, 'word')} across ${s.chapters} ${plural(s.chapters, 'chapter')}${goalBit}.</p>
        ${b.wiki.tagline ? `<p class="wiki-tagline">${esc(b.wiki.tagline)}</p>` : ''}
        ${b.wiki.synopsis ? `<div class="wiki-prose">${md(b.wiki.synopsis)}</div>` : `
          <div class="wiki-prose">
            <p>Its world is recorded in ${s.entries} ${plural(s.entries, 'codex entry', 'codex entries')} and ${s.relations} ${plural(s.relations, 'connection')}, with ${s.maps} ${plural(s.maps, 'map')} and ${s.images} ${plural(s.images, 'illustration')} on the page. The story is still being written — this article will grow alongside it.</p>
          </div>`}
      </div>`;
  }

  function peopleHtml(b) {
    const people = (b.entities || []).filter((e) => e.type === 'character');
    if (!people.length) return '';
    return `
      <section class="wiki-section" id="wiki-people">
        <div class="wiki-section-head">
          <h2><span class="sec-num">01</span>Principal characters</h2>
          <button class="wiki-sec-edit" data-go="codex">${IW.icon('bookOpen', 12)} Open the codex</button>
        </div>
        <p class="wiki-section-lede">The people who carry this story. Select a name to open their codex entry.</p>
        <div class="wiki-people">
          ${people.slice(0, 8).map((e) => `
            <button class="wiki-person" data-entity="${IW.escapeAttr(e.id)}">
              <span class="wiki-avatar" style="--type-color:${IW.typeMeta(e.type).color}">
                ${e.avatar ? `<img src="${IW.escapeAttr(e.avatar)}" alt="">` : esc(IW.initials ? IW.initials(e.name) : e.name.slice(0, 2).toUpperCase())}
              </span>
              <span class="wiki-person-copy">
                <strong>${esc(e.name)}</strong>
                <span>${esc((e.fields && e.fields.role) || e.summary || 'Character')}</span>
              </span>
              ${IW.icon('chevronRight', 13, 'wiki-person-arrow')}
            </button>`).join('')}
        </div>
        ${people.length > 8 ? `<button class="wiki-more" data-go="codex">All ${people.length} characters ${IW.icon('arrowRight', 12)}</button>` : ''}
      </section>`;
  }

  function worldHtml(b) {
    const groups = [
      { type: 'location', label: 'Places' },
      { type: 'faction', label: 'Factions & houses' },
      { type: 'lore', label: 'Lore & history' },
      { type: 'creature', label: 'Creatures' },
      { type: 'item', label: 'Objects & relics' },
      { type: 'event', label: 'Events' },
    ];
    const present = groups.map((g) => ({ ...g, items: (b.entities || []).filter((e) => e.type === g.type) })).filter((g) => g.items.length);
    if (!present.length) return '';
    return `
      <section class="wiki-section" id="wiki-world">
        <div class="wiki-section-head">
          <h2><span class="sec-num">02</span>Places, factions &amp; lore</h2>
          <button class="wiki-sec-edit" data-go="graph">${IW.icon('network', 12)} World graph</button>
        </div>
        <p class="wiki-section-lede">The atlas of the book, gathered from its codex.</p>
        <div class="wiki-world-groups">
          ${present.map((g) => `
            <div class="wiki-world-group">
              <h3><span class="type-dot" style="--type-color:${IW.typeMeta(g.type).color}"></span>${esc(g.label)}<span class="world-count">${g.items.length}</span></h3>
              <ul>
                ${g.items.slice(0, 6).map((e) => `<li><button data-entity="${IW.escapeAttr(e.id)}">${esc(e.name)}</button>${e.summary ? `<span>${esc(e.summary)}</span>` : ''}</li>`).join('')}
              </ul>
            </div>`).join('')}
        </div>
        <button class="wiki-more" data-go="codex">Browse every world entry ${IW.icon('arrowRight', 12)}</button>
      </section>`;
  }

  function chaptersHtml(b, s) {
    if (!s.chapters) return '';
    return `
      <section class="wiki-section" id="wiki-chapters">
        <div class="wiki-section-head">
          <h2><span class="sec-num">03</span>Chapters</h2>
          <button class="wiki-sec-edit" data-go="write">${IW.icon('feather', 12)} Continue writing</button>
        </div>
        <p class="wiki-section-lede">The manuscript as it stands. Choose a chapter to return to the desk.</p>
        <ol class="wiki-chapters">
          ${(b.chapters || []).map((ch, i) => {
            const w = IW.words(ch.content);
            return `<li>
              <span class="chapter-index">${String(i + 1).padStart(2, '0')}</span>
              <button class="chapter-link" data-chapter="${IW.escapeAttr(ch.id)}">
                <span class="chapter-name">${esc(ch.title || 'Chapter ' + (i + 1))}</span>
                <span class="chapter-meta">${IW.num(w)} ${plural(w, 'word')} · edited ${esc(IW.relativeDate(ch.updatedAt))}</span>
              </button>
              <span class="chapter-read">${IW.icon('clock', 11)} ${IW.readingTime(w)} min</span>
            </li>`;
          }).join('')}
        </ol>
        <div class="wiki-goal">
          <div class="wiki-goal-copy"><span>Writing goal</span><strong>${IW.num(s.words)} / ${s.goal ? IW.num(s.goal) : '—'} words</strong></div>
          <div class="wiki-goal-bar"><span style="width:${s.pct}%"></span></div>
          <span class="wiki-goal-pct">${s.goal ? s.pct + '%' : 'No goal'}</span>
        </div>
      </section>`;
  }

  function settingHtml(b) {
    if (!b.wiki.setting) return '';
    return `
      <section class="wiki-section" id="wiki-setting">
        <div class="wiki-section-head">
          <h2><span class="sec-num">04</span>Setting &amp; atmosphere</h2>
          <button class="wiki-sec-edit" data-edit-wiki>${IW.icon('edit', 12)} Edit</button>
        </div>
        <div class="wiki-prose wiki-prose-wide">${md(b.wiki.setting)}</div>
      </section>`;
  }

  function themesHtml(b) {
    if (!b.wiki.themes) return '';
    return `
      <section class="wiki-section" id="wiki-themes">
        <div class="wiki-section-head">
          <h2><span class="sec-num">05</span>Themes &amp; motifs</h2>
          <button class="wiki-sec-edit" data-edit-wiki>${IW.icon('edit', 12)} Edit</button>
        </div>
        <div class="wiki-prose wiki-prose-wide">${md(b.wiki.themes)}</div>
      </section>`;
  }

  function galleryHtml(b) {
    return `
      <section class="wiki-section" id="wiki-gallery">
        <div class="wiki-section-head">
          <h2><span class="sec-num">06</span>Gallery</h2>
          <button class="wiki-sec-edit" data-add-image>${IW.icon('plus', 12)} Add an illustration</button>
        </div>
        <p class="wiki-section-lede">Plates, maps, and images that belong to this book.</p>
        ${b.images.length ? `
          <div class="wiki-gallery">
            ${b.images.map((img) => `
              <figure class="wiki-plate" data-image="${IW.escapeAttr(img.id)}">
                <button class="plate-view" data-view-image="${IW.escapeAttr(img.id)}" aria-label="View illustration">
                  <img src="${IW.escapeAttr(img.url)}" alt="${IW.escapeAttr(img.caption || b.title + ' illustration')}" loading="lazy" draggable="false">
                </button>
                <figcaption>
                  <span class="plate-caption">${img.caption ? esc(img.caption) : `<em>Untitled plate</em>`}</span>
                  <span class="plate-actions">
                    <button data-edit-caption="${IW.escapeAttr(img.id)}" title="Edit caption" aria-label="Edit caption">${IW.icon('edit', 11)}</button>
                    <button data-delete-image="${IW.escapeAttr(img.id)}" title="Remove illustration" aria-label="Remove illustration">${IW.icon('trash', 11)}</button>
                  </span>
                </figcaption>
              </figure>`).join('')}
            <button class="wiki-plate wiki-plate-add" data-add-image>
              <span class="plate-add-inner">${IW.icon('image', 24)}<strong>Add an image</strong><span>From your own machine</span></span>
            </button>
          </div>` : `
          <div class="wiki-gallery-empty">
            <span class="gallery-empty-icon">${IW.icon('image', 24)}</span>
            <div><strong>No illustrations yet</strong><span>Add cover art, character portraits, maps, or anything that belongs to the book.</span></div>
            <button class="btn btn-outline btn-sm" data-add-image>${IW.icon('upload', 13)} Add an image</button>
          </div>`}
      </section>`;
  }

  function notesHtml(b) {
    if (!b.wiki.trivia) return '';
    return `
      <section class="wiki-section" id="wiki-notes">
        <div class="wiki-section-head">
          <h2><span class="sec-num">07</span>Notes &amp; trivia</h2>
          <button class="wiki-sec-edit" data-edit-wiki>${IW.icon('edit', 12)} Edit</button>
        </div>
        <div class="wiki-prose wiki-prose-wide">${md(b.wiki.trivia)}</div>
      </section>`;
  }

  function referencesHtml(b, s) {
    return `
      <section class="wiki-section wiki-references" id="wiki-references">
        <div class="wiki-section-head"><h2><span class="sec-num">08</span>References &amp; links</h2></div>
        <ol class="wiki-ref-list">
          <li>${esc(b.author || 'The author')}. <em>${esc(b.title)}</em>. Manuscript, ${IW.num(s.words)} words across ${s.chapters} ${plural(s.chapters, 'chapter')}. Inkwood library.</li>
          <li>“The Codex of ${esc(b.title)}.” ${s.entries} ${plural(s.entries, 'entry', 'entries')} and ${s.relations} ${plural(s.relations, 'connection')}. <button data-go="codex">Open the codex</button>.</li>
          <li>“The Atlas of ${esc(b.title)}.” ${s.maps} ${plural(s.maps, 'map')} and ${s.images} ${plural(s.images, 'image')}. <button data-go="atlas">Open the atlas</button>.</li>
          <li>Cover design and page composition. <button data-cover-studio>Open the cover studio</button>.</li>
        </ol>
        <div class="wiki-seealso">
          <h3>See also</h3>
          <div class="wiki-seealso-links">
            <button data-go="write">${IW.icon('feather', 13)} The manuscript</button>
            <button data-go="codex">${IW.icon('bookOpen', 13)} The codex</button>
            <button data-go="graph">${IW.icon('network', 13)} The world graph</button>
            <button data-go="tree">${IW.icon('family', 13)} The family tree</button>
            <button data-go="atlas">${IW.icon('map', 13)} The atlas</button>
            <button data-to-library>${IW.icon('library', 13)} Your library</button>
          </div>
        </div>
        <div class="wiki-categories">
          <span>Categories:</span>
          ${b.genre ? `<button>${esc(b.genre)} novels</button>` : '<button>Novels</button>'}
          <button>Books in ${esc((b.wiki.status || 'progress').toLowerCase())}</button>
          ${b.entities.length ? '<button>Worldbuilt fiction</button>' : ''}
          ${b.images.length ? '<button>Illustrated works</button>' : ''}
          <button>Inkwood library</button>
        </div>
      </section>`;
  }

  function pageHtml(b) {
    const s = stats(b);
    const items = contentsItems(b);
    return `
      <div class="wiki-scroller">
        ${topbarHtml(b)}
        <div class="wiki-page">
          <header class="wiki-title-block">
            <div class="wiki-from">From Inkwood, the free library of your imagination</div>
            <h1>${esc(b.title)}</h1>
            ${b.subtitle ? `<div class="wiki-subtitle">${esc(b.subtitle)}</div>` : ''}
            <div class="wiki-byline">
              <span class="status-badge" style="--status-color:${statusMeta(b.wiki.status).color}"><span class="dot"></span>${esc(b.wiki.status || 'Drafting')}</span>
              <span class="byline-sep"></span>
              <span>${esc(b.genre || 'Novel')}</span>
              <span class="byline-sep"></span>
              <span>Last edited ${esc(IW.relativeDate(b.updatedAt))}</span>
            </div>
            <div class="wiki-title-ornament">${IW.coverOrnament ? IW.coverOrnament() : ''}</div>
          </header>
          <div class="wiki-layout">
            <div class="wiki-main">
              ${leadHtml(b, s)}
              <nav class="wiki-toc" aria-label="Contents">
                <div class="toc-title">Contents</div>
                <ol>
                  ${items.map((item, i) => `<li><span class="toc-num">${i + 1}</span><button data-jump="${item.id}">${esc(item.label)}</button></li>`).join('')}
                </ol>
              </nav>
              ${peopleHtml(b)}
              ${worldHtml(b)}
              ${chaptersHtml(b, s)}
              ${settingHtml(b)}
              ${themesHtml(b)}
              ${galleryHtml(b)}
              ${notesHtml(b)}
              ${referencesHtml(b, s)}
              <div class="wiki-page-foot">
                <span>${IW.logoMark(13)} This page was last edited on ${esc(absDate(b.updatedAt))}.</span>
                <button data-edit-wiki>${IW.icon('edit', 12)} Improve this page</button>
              </div>
            </div>
            <div class="wiki-side">
              ${infoboxHtml(b, s)}
              <div class="wiki-side-note">
                <div class="side-note-kicker">${IW.icon('sparkles', 12)} A living page</div>
                <p>This article is generated from your own book. The infobox, chapters, codex, and gallery stay in step as you write.</p>
              </div>
            </div>
          </div>
        </div>
      </div>`;
  }

  function render() {
    const b = book();
    const host = state.host;
    if (!b || !host) return;
    const old = host.querySelector('.wiki-scroller');
    const scrollTop = old ? old.scrollTop : 0;
    host.innerHTML = pageHtml(b);
    const next = host.querySelector('.wiki-scroller');
    if (next) next.scrollTop = scrollTop;
    document.title = `${b.title} · Book page — Inkwood`;
  }

  /* ---------------- wiki editor ---------------- */
  function openWikiEditor() {
    const b = book();
    if (!b) return;
    const w = b.wiki;
    IW.modal({
      eyebrow: 'The article',
      title: 'Edit this page',
      subtitle: 'Write the book’s public-facing summary. Markdown works in the longer fields.',
      className: 'wiki-editor',
      wide: true,
      body: `
        <form id="wiki-form" class="form-grid" autocomplete="off">
          <div class="field span-2">
            <label for="wiki-tagline">Tagline <span class="soft-label faint">optional</span></label>
            <input class="input" id="wiki-tagline" name="tagline" value="${IW.escapeAttr(w.tagline)}" placeholder="A cartographer's apprentice. A sky full of embers." maxlength="180">
          </div>
          <div class="field">
            <label for="wiki-status">Status</label>
            <select class="select" id="wiki-status" name="status">
              ${['Concept', 'Drafting', 'Revising', 'Finished', 'Shelved'].map((s) => `<option${s === w.status ? ' selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="wiki-quote">Epigraph <span class="soft-label faint">optional</span></label>
            <input class="input" id="wiki-quote" name="quote" value="${IW.escapeAttr(w.quote)}" placeholder="A line the book keeps returning to." maxlength="280">
          </div>
          <div class="field span-2">
            <label for="wiki-synopsis">Synopsis</label>
            <textarea class="textarea" id="wiki-synopsis" name="synopsis" rows="7" placeholder="What is this book about? **Markdown** is welcome.">${IW.escapeHtml(w.synopsis)}</textarea>
          </div>
          <div class="field span-2">
            <label for="wiki-setting">Setting &amp; atmosphere <span class="soft-label faint">optional</span></label>
            <textarea class="textarea" id="wiki-setting" name="setting" rows="4" placeholder="Where and when does it happen? What does the air feel like?">${IW.escapeHtml(w.setting)}</textarea>
          </div>
          <div class="field span-2">
            <label for="wiki-themes">Themes &amp; motifs <span class="soft-label faint">optional</span></label>
            <textarea class="textarea" id="wiki-themes" name="themes" rows="3" placeholder="Maps and memory, inherited debts, the price of knowing...">${IW.escapeHtml(w.themes)}</textarea>
          </div>
          <div class="field span-2">
            <label for="wiki-trivia">Notes &amp; trivia <span class="soft-label faint">optional</span></label>
            <textarea class="textarea" id="wiki-trivia" name="trivia" rows="3" placeholder="Origin notes, dedications, small secrets.">${IW.escapeHtml(w.trivia)}</textarea>
          </div>
        </form>`,
      footer: `
        <span class="modal-hint">${IW.icon('info', 12)} Changes save to this book and its backups.</span>
        <span class="spacer"></span>
        <button class="btn btn-ghost" data-close>Cancel</button>
        <button class="btn btn-primary" type="submit" form="wiki-form">${IW.icon('check', 14)} Save page</button>`,
      onMount: ({ root, close }) => {
        const form = root.querySelector('#wiki-form');
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const data = new FormData(form);
          IW.store.updateBook(b.id, {
            wiki: {
              status: String(data.get('status') || 'Drafting'),
              tagline: String(data.get('tagline') || '').trim(),
              synopsis: String(data.get('synopsis') || '').trim(),
              setting: String(data.get('setting') || '').trim(),
              themes: String(data.get('themes') || '').trim(),
              trivia: String(data.get('trivia') || '').trim(),
              quote: String(data.get('quote') || '').trim(),
            },
          });
          close();
          IW.toast('Book page updated.', 'success');
          render();
        });
        setTimeout(() => { const el = root.querySelector('#wiki-synopsis'); if (el) el.focus(); }, 80);
      },
    });
  }

  /* ---------------- gallery ---------------- */
  async function addImage() {
    if (state.busy) return;
    const b = book();
    if (!b) return;
    state.busy = true;
    try {
      const file = await IW.pickFile('image/png,image/jpeg,image/webp,image/gif,image/avif,image/svg+xml');
      if (!file) return;
      const asset = await IW.store.uploadAsset(file, {
        maxDim: 2200,
        maxBytes: 20 * 1024 * 1024,
        allow: /^(png|jpe?g|webp|gif|avif|svg)$/,
      });
      const images = (b.images || []).slice();
      images.push({ id: IW.id('img'), url: asset.url, caption: '', createdAt: Date.now() });
      IW.store.updateBook(b.id, { images });
      render();
      IW.toast('Illustration added. Add a caption if you like.', 'success');
    } catch (err) {
      IW.toast(err.message || 'That image could not be added.', 'error');
    } finally {
      state.busy = false;
    }
  }

  async function editCaption(id) {
    const b = book();
    const img = b.images.find((x) => x.id === id);
    if (!img) return;
    const caption = await IW.promptModal({
      title: 'Illustration caption',
      subtitle: 'A sentence that tells the reader what they are looking at.',
      label: 'Caption',
      value: img.caption,
      placeholder: 'The Glasswood at dusk, as Elara first drew it.',
      confirmLabel: 'Save caption',
    });
    if (caption == null) return;
    const images = b.images.map((x) => (x.id === id ? { ...x, caption } : x));
    IW.store.updateBook(b.id, { images });
    render();
    IW.toast('Caption updated.', 'success');
  }

  async function deleteImage(id) {
    const b = book();
    const img = b.images.find((x) => x.id === id);
    if (!img) return;
    const ok = await IW.confirm({
      eyebrow: 'Lift the plate',
      title: 'Remove this illustration?',
      message: 'The image will be removed from the book page and from the library folder.',
      confirmLabel: 'Remove image',
      danger: true,
    });
    if (!ok) return;
    const images = b.images.filter((x) => x.id !== id);
    IW.store.updateBook(b.id, { images });
    IW.store.cleanupOrphanAsset(img.url).catch(() => {});
    render();
    IW.toast('Illustration removed.', 'success');
  }

  function viewImage(id) {
    const b = book();
    const img = b.images.find((x) => x.id === id);
    if (!img) return;
    IW.modal({
      title: img.caption || b.title,
      subtitle: b.title,
      className: 'wiki-lightbox',
      wide: true,
      body: `<figure class="lightbox-figure"><img src="${IW.escapeAttr(img.url)}" alt="${IW.escapeAttr(img.caption || b.title + ' illustration')}">${img.caption ? `<figcaption>${esc(img.caption)}</figcaption>` : ''}</figure>`,
      footer: `<span class="spacer"></span><button class="btn btn-primary" data-close>Close</button>`,
    });
  }

  function jumpTo(id) {
    const host = state.host;
    if (!host) return;
    const el = host.querySelector('#wiki-' + id);
    if (!el) return;
    el.scrollIntoView({ behavior: document.documentElement.getAttribute('data-motion') === 'off' ? 'auto' : 'smooth', block: 'start' });
  }

  function openMore(anchor) {
    const b = book();
    IW.menu(anchor, [
      { label: 'Edit book details', icon: 'sliders', onClick: () => IW.openBookDetails && IW.openBookDetails(b) },
      { label: 'Design the cover', icon: 'palette', onClick: () => IW.openCoverStudio(b) },
      { label: 'Add an illustration', icon: 'image', onClick: addImage },
      { separator: true },
      { label: 'Export manuscript', icon: 'download', onClick: () => exportManuscript(b) },
      { label: 'Back to the library', icon: 'library', onClick: () => IW.app.toLibrary() },
    ]);
  }

  function exportManuscript(b) {
    const lines = ['# ' + b.title];
    if (b.subtitle) lines.push('', '*' + b.subtitle + '*');
    if (b.author) lines.push('', 'by ' + b.author);
    (b.chapters || []).forEach((ch, i) => {
      lines.push('', '---', '', '## ' + (ch.title || 'Chapter ' + (i + 1)), '', ch.content || '');
    });
    IW.download(IW.slugify(b.title) + '.md', lines.join('\n'), 'text/markdown;charset=utf-8');
    IW.toast('Manuscript exported.', 'success');
  }

  function goChapter(id) {
    const b = book();
    if (!b) return;
    try {
      const map = JSON.parse(localStorage.getItem(CHAPTER_KEY) || '{}');
      map[b.id] = id;
      localStorage.setItem(CHAPTER_KEY, JSON.stringify(map));
    } catch (err) { /* ignore */ }
    IW.app.go('write');
  }

  /* ---------------- mount ---------------- */
  IW.views = IW.views || {};

  IW.views.wiki = {
    mount(host) {
      state.host = host;
      render();
      host.addEventListener('click', (e) => {
        if (e.target.closest('[data-to-library]')) { IW.app.toLibrary(); return; }
        const go = e.target.closest('[data-go]');
        if (go) { IW.app.go(go.dataset.go); return; }
        const jump = e.target.closest('[data-jump]');
        if (jump) { jumpTo(jump.dataset.jump); return; }
        const entity = e.target.closest('[data-entity]');
        if (entity) { IW.inspector.open(entity.dataset.entity); return; }
        const chapter = e.target.closest('[data-chapter]');
        if (chapter) { goChapter(chapter.dataset.chapter); return; }
        if (e.target.closest('[data-edit-wiki]')) { openWikiEditor(); return; }
        if (e.target.closest('[data-cover-studio]')) { IW.openCoverStudio(book(), { onSave: render }); return; }
        if (e.target.closest('[data-book-details]')) { if (IW.openBookDetails) IW.openBookDetails(book()); return; }
        if (e.target.closest('[data-export-book]')) { exportManuscript(book()); return; }
        if (e.target.closest('[data-add-image]')) { addImage(); return; }
        const view = e.target.closest('[data-view-image]');
        if (view) { viewImage(view.dataset.viewImage); return; }
        const caption = e.target.closest('[data-edit-caption]');
        if (caption) { editCaption(caption.dataset.editCaption); return; }
        const del = e.target.closest('[data-delete-image]');
        if (del) { deleteImage(del.dataset.deleteImage); return; }
        const more = e.target.closest('[data-page-more]');
        if (more) { openMore(more); return; }
      });

      state.unsubs.push(IW.bus.on('library:changed', () => render()));
      state.unsubs.push(IW.bus.on('cover:changed', () => render()));
      state.unsubs.push(IW.bus.on('inspector:closed', () => render()));
    },
    unmount() {
      state.unsubs.forEach((off) => off && off());
      state.unsubs = [];
      state.host = null;
    },
  };
})();
