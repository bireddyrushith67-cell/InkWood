/* Inkwood — the writing desk */
(function () {
  'use strict';
  const IW = window.IW;

  const MODE_KEY = 'inkwood.editorMode.v1';
  const CHAPTER_KEY = 'inkwood.chapter.v1';

  const state = {
    activeChapterId: null,
    mode: 'write',
    unsubs: [],
    scheduleStats: null,
    schedulePreview: null,
    host: null,
  };

  function book() { return IW.app.book; }
  function chapters() { return book() ? book().chapters : []; }
  function activeChapter() {
    const list = chapters();
    return list.find((c) => c.id === state.activeChapterId) || list[0] || null;
  }
  function roman(n) {
    const map = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
    if (n > 39) return String(n);
    let out = '';
    let num = n;
    map.forEach(([v, s]) => { while (num >= v) { out += s; num -= v; } });
    return out;
  }
  function readMode() {
    try { return localStorage.getItem(MODE_KEY) || 'write'; } catch (err) { return 'write'; }
  }
  function saveMode(mode) {
    try { localStorage.setItem(MODE_KEY, mode); } catch (err) { /* ignore */ }
  }
  function storedChapterId(bookId) {
    try {
      const map = JSON.parse(localStorage.getItem(CHAPTER_KEY) || '{}');
      return map[bookId] || null;
    } catch (err) { return null; }
  }
  function storeChapterId(bookId, chapterId) {
    try {
      const map = JSON.parse(localStorage.getItem(CHAPTER_KEY) || '{}');
      if (chapterId) map[bookId] = chapterId; else delete map[bookId];
      localStorage.setItem(CHAPTER_KEY, JSON.stringify(map));
    } catch (err) { /* ignore */ }
  }

  function pickActiveChapter() {
    const list = chapters();
    if (!list.length) return null;
    const remembered = storedChapterId(book().id);
    if (remembered && list.some((c) => c.id === remembered)) return remembered;
    return list[0].id;
  }

  function chapterPanelHtml() {
    return `
      <aside class="chapter-panel">
        <div class="chapter-panel-head">
          <div>
            <h2>Manuscript</h2>
            <p>${chapters().length} ${IW.plural(chapters().length, 'chapter')}</p>
          </div>
          <button class="icon-btn" data-add-chapter title="Add a chapter" aria-label="Add a chapter">${IW.icon('plus', 15)}</button>
        </div>
        <div class="chapter-list" id="chapter-list"></div>
        <div class="chapter-panel-foot">
          <div class="draft-meter">
            <div class="draft-meter-top"><span>Draft progress</span><strong id="meter-pct">0%</strong></div>
            <div class="bar"><span id="meter-bar" style="width:0%"></span></div>
            <div class="draft-meter-sub"><span id="meter-words">0 words</span><span id="meter-goal">of 0</span></div>
          </div>
          <button class="btn btn-outline btn-block btn-sm" data-add-chapter>${IW.icon('plus', 13)} New chapter</button>
        </div>
      </aside>`;
  }

  function chapterPickerHtml(chapter) {
    if (chapters().length < 2) return '';
    return `<div class="mobile-chapter-picker">
      <div class="select-wrap">
        <select class="select" id="mobile-chapter" aria-label="Choose a chapter">
          ${chapters().map((c, i) => `<option value="${IW.escapeAttr(c.id)}" ${chapter && c.id === chapter.id ? 'selected' : ''}>${roman(i + 1)} · ${IW.escapeHtml(c.title || 'Untitled chapter')}</option>`).join('')}
        </select>
        ${IW.icon('chevronDown', 13)}
      </div>
      <button class="icon-btn" data-add-chapter title="New chapter" aria-label="New chapter">${IW.icon('plus', 15)}</button>
    </div>`;
  }

  function editorHtml(chapter) {
    if (!chapter) {
      return `
        <section class="editor-wrap">
          <div class="editor-empty">
            <div class="ornament">${IW.logoMark(30)}</div>
            <h2>Your first page awaits</h2>
            <p>A chapter is just a door. Open one and step through — Inkwood will keep every word safe as you go.</p>
            <button class="btn btn-primary btn-lg" data-add-chapter>${IW.icon('feather', 16)} Begin chapter one</button>
          </div>
        </section>`;
    }
    const index = chapters().findIndex((c) => c.id === chapter.id);
    return `
      <section class="editor-wrap">
        <div class="editor-head">
          <div class="chapter-heading">
            ${chapterPickerHtml(chapter)}
            <div class="chapter-kicker"><span class="dot"></span> Chapter ${index + 1}${chapter.content.trim() ? ' · in progress' : ' · blank page'}</div>
            <input class="chapter-title-input" id="chapter-title" value="${IW.escapeAttr(chapter.title)}" placeholder="Untitled chapter" maxlength="140" aria-label="Chapter title">
          </div>
          <div class="editor-tools">
            <div class="mode-toggle" role="group" aria-label="Editor mode">
              <button class="mode-btn" data-mode="write" title="Write">${IW.icon('edit', 15)}</button>
              <button class="mode-btn" data-mode="split" title="Split view">${IW.icon('columns', 15)}</button>
              <button class="mode-btn" data-mode="read" title="Read">${IW.icon('eye', 15)}</button>
            </div>
            <button class="icon-btn" data-focus title="Focus mode (Ctrl+Shift+F)" aria-label="Focus mode">${IW.icon('maximize', 15)}</button>
            <button class="icon-btn" data-export title="Export" aria-label="Export">${IW.icon('download', 15)}</button>
          </div>
        </div>
        <div class="editor-body" data-mode="${state.mode}">
          <div class="write-pane">
            <div class="format-bar">
              <button class="format-btn" data-format="heading" title="Heading">H</button>
              <button class="format-btn" data-format="bold" title="Bold (Ctrl+B)" style="font-weight:800">B</button>
              <button class="format-btn" data-format="italic" title="Italic (Ctrl+I)" style="font-style:italic">I</button>
              <button class="format-btn" data-format="quote" title="Block quote">${IW.icon('quote', 14)}</button>
              <div class="format-sep"></div>
              <button class="format-btn" data-format="list" title="Bulleted list">${IW.icon('list', 14)}</button>
              <button class="format-btn" data-format="scene" title="Scene break">${IW.icon('scene', 14)}</button>
              <div class="format-sep"></div>
              <button class="format-btn" data-format="underline" title="Emphasis" style="font-family:var(--font-ui);font-size:10px;letter-spacing:.04em;width:auto;padding:0 7px">EM</button>
              <span class="format-hint">Markdown · saves itself</span>
            </div>
            <div class="editor-scroller">
              <div class="manuscript">
                <textarea id="manuscript" spellcheck="true" placeholder="The first sentence is the hardest. Begin anywhere…" aria-label="Chapter text">${IW.escapeHtml(chapter.content)}</textarea>
              </div>
            </div>
          </div>
          <div class="preview-pane">
            <div class="preview-scroller">
              <div class="manuscript"><div class="prose prose-preview" id="preview"></div></div>
            </div>
          </div>
        </div>
        <footer class="editor-status">
          <div class="status-item"><strong id="status-chapter-words">0</strong> words here</div>
          <div class="status-sep"></div>
          <div class="status-item"><strong id="status-book-words">0</strong> in book</div>
          <div class="status-sep"></div>
          <div class="status-item" id="status-read">~0 min read</div>
          <div class="status-hint"><span class="kbd">Ctrl S</span> to save</div>
          <div class="status-goal">
            <span>Goal</span>
            <div class="bar"><span id="status-goal-bar" style="width:0%"></span></div>
            <strong id="status-goal-pct">0%</strong>
          </div>
        </footer>
      </section>`;
  }

  function paintSheet() {
    const host = state.host;
    if (!host) return;
    const chapter = activeChapter();
    const body = host.querySelector('.editor-wrap');
    const replacement = IW.el(editorHtml(chapter));
    if (body) body.replaceWith(replacement); else host.querySelector('.write-view').insertAdjacentHTML('beforeend', editorHtml(chapter));
    const view = host.querySelector('.write-view');
    if (view) {
      const panel = view.querySelector('.chapter-panel');
      if (!panel) view.insertAdjacentHTML('afterbegin', chapterPanelHtml());
      else panel.outerHTML = chapterPanelHtml();
    }
    bindAll();
    renderChapterList();
    loadChapterIntoEditor();
    updateStatsNow();
    schedulePreviewNow();
  }

  function renderChapterList() {
    const host = state.host;
    const list = document.getElementById('chapter-list');
    if (!list || !host) return;
    const items = chapters();
    if (!items.length) {
      list.innerHTML = `<div class="chapter-empty">No chapters yet.<br>A blank book is full of possibility.</div>`;
    } else {
      list.innerHTML = items.map((ch, i) => {
        const words = IW.words(ch.content);
        return `<div class="chapter-item ${ch.id === state.activeChapterId ? 'active' : ''}" data-chapter="${IW.escapeAttr(ch.id)}" draggable="true">
          <span class="chapter-num">${roman(i + 1)}</span>
          <span class="chapter-copy">
            <span class="chapter-title">${IW.escapeHtml(ch.title || 'Untitled chapter')}</span>
            <span class="chapter-words">${IW.num(words)} ${IW.plural(words, 'word')}</span>
          </span>
          <button class="chapter-more" data-chapter-menu="${IW.escapeAttr(ch.id)}" title="Chapter options" aria-label="Chapter options">${IW.icon('moreVertical', 13)}</button>
        </div>`;
      }).join('');
    }
    list.querySelectorAll('.chapter-item').forEach((item) => {
      item.addEventListener('click', (e) => {
        if (e.target.closest('[data-chapter-menu]')) return;
        switchChapter(item.dataset.chapter);
      });
      item.addEventListener('dragstart', (e) => {
        item.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', item.dataset.chapter);
      });
      item.addEventListener('dragend', () => {
        item.classList.remove('dragging');
        list.querySelectorAll('.chapter-item').forEach((el) => el.classList.remove('drag-over'));
      });
      item.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        item.classList.add('drag-over');
      });
      item.addEventListener('dragleave', () => item.classList.remove('drag-over'));
      item.addEventListener('drop', (e) => {
        e.preventDefault();
        item.classList.remove('drag-over');
        const dragged = e.dataTransfer.getData('text/plain');
        if (dragged && dragged !== item.dataset.chapter) reorderChapter(dragged, item.dataset.chapter);
      });
    });
    list.querySelectorAll('[data-chapter-menu]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.chapterMenu;
        const idx = chapters().findIndex((c) => c.id === id);
        IW.menu(btn, [
          { label: 'Rename chapter', icon: 'edit', onClick: () => renameChapter(id) },
          { label: 'Duplicate', icon: 'layers', onClick: () => duplicateChapter(id) },
          { separator: true },
          { label: 'Move up', icon: 'chevronUp', onClick: () => idx > 0 && moveChapter(id, -1) },
          { label: 'Move down', icon: 'chevronDown', onClick: () => idx < chapters().length - 1 && moveChapter(id, 1) },
          { separator: true },
          { label: 'Delete chapter', icon: 'trash', danger: true, onClick: () => deleteChapter(id) },
        ]);
      });
    });
  }

  function loadChapterIntoEditor() {
    const chapter = activeChapter();
    if (!chapter) return;
    const title = document.getElementById('chapter-title');
    const area = document.getElementById('manuscript');
    const picker = document.getElementById('mobile-chapter');
    if (title) title.value = chapter.title;
    if (picker) picker.value = chapter.id;
    if (area) {
      area.value = chapter.content;
      IW.autoGrow(area);
    }
    document.querySelectorAll('.chapter-item').forEach((item) => {
      item.classList.toggle('active', item.dataset.chapter === chapter.id);
    });
    const kicker = document.querySelector('.chapter-kicker');
    if (kicker) {
      const idx = chapters().findIndex((c) => c.id === chapter.id);
      kicker.innerHTML = `<span class="dot"></span> Chapter ${idx + 1}${chapter.content.trim() ? ' · in progress' : ' · blank page'}`;
    }
  }

  function updateStatsNow() {
    const chapter = activeChapter();
    const b = book();
    if (!b) return;
    const chapterWords = chapter ? IW.words(chapter.content) : 0;
    const bookWords = b.chapters.reduce((sum, c) => sum + IW.words(c.content), 0);
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    set('status-chapter-words', IW.num(chapterWords));
    set('status-book-words', IW.num(bookWords));
    set('status-read', '~' + IW.readingTime(chapterWords) + ' min read');
    const goal = b.goalWords || 0;
    const pct = goal ? Math.min(100, Math.round((bookWords / goal) * 100)) : 0;
    const goalBar = document.getElementById('status-goal-bar');
    if (goalBar) goalBar.style.width = pct + '%';
    set('status-goal-pct', goal ? pct + '%' : '—');
    set('meter-pct', goal ? pct + '%' : '—');
    const meterBar = document.getElementById('meter-bar');
    if (meterBar) meterBar.style.width = (goal ? pct : 0) + '%';
    set('meter-words', IW.num(bookWords) + ' words');
    set('meter-goal', goal ? 'of ' + IW.num(goal) : 'no goal set');
    if (IW.app.updateMeta) IW.app.updateMeta();
  }

  function refreshChapterMeta() {
    const chapter = activeChapter();
    if (!chapter) return;
    const item = document.querySelector(`.chapter-item[data-chapter="${CSS.escape(chapter.id)}"]`);
    if (item) {
      const titleEl = item.querySelector('.chapter-title');
      if (titleEl) titleEl.textContent = chapter.title || 'Untitled chapter';
      const wordsEl = item.querySelector('.chapter-words');
      const w = IW.words(chapter.content);
      if (wordsEl) wordsEl.textContent = IW.num(w) + ' ' + IW.plural(w, 'word');
    }
  }

  function schedulePreviewNow() {
    const area = document.getElementById('manuscript');
    const preview = document.getElementById('preview');
    if (!area || !preview) return;
    const text = area.value;
    if (!text.trim()) {
      preview.innerHTML = `<p style="color:var(--editor-dim);font-style:italic">This chapter is a blank page. Begin anywhere — the middle, the end, a single line of dialogue.</p>`;
    } else {
      preview.innerHTML = IW.markdown(text);
    }
  }

  function applyFormat(kind) {
    const area = document.getElementById('manuscript');
    if (!area) return;
    const start = area.selectionStart;
    const end = area.selectionEnd;
    const value = area.value;
    const selected = value.slice(start, end);
    let insert;
    let cursorStart;
    let cursorEnd;
    if (kind === 'bold' || kind === 'italic' || kind === 'underline') {
      const mark = kind === 'bold' ? '**' : kind === 'italic' ? '*' : '_';
      insert = mark + (selected || 'text') + mark;
      cursorStart = start + mark.length;
      cursorEnd = cursorStart + (selected || 'text').length;
    } else if (kind === 'heading') {
      const lineStart = value.lastIndexOf('\n', start - 1) + 1;
      const lineEnd = value.indexOf('\n', lineStart) === -1 ? value.length : value.indexOf('\n', lineStart);
      const line = value.slice(lineStart, lineEnd);
      const cleaned = line.replace(/^#{1,3}\s+/, '');
      const next = '## ' + cleaned;
      area.value = value.slice(0, lineStart) + next + value.slice(lineEnd);
      area.selectionStart = area.selectionEnd = lineStart + next.length;
      area.dispatchEvent(new Event('input', { bubbles: true }));
      area.focus();
      return;
    } else if (kind === 'quote' || kind === 'list') {
      const prefix = kind === 'quote' ? '> ' : '- ';
      const lineStart = value.lastIndexOf('\n', start - 1) + 1;
      const block = value.slice(lineStart, end) || '';
      const lines = block.split('\n');
      const next = lines.map((l) => (l.trim() ? (l.startsWith(prefix) ? l.slice(prefix.length) : prefix + l) : l)).join('\n');
      insert = next;
      area.value = value.slice(0, lineStart) + insert + value.slice(end);
      area.selectionStart = lineStart;
      area.selectionEnd = lineStart + insert.length;
      area.dispatchEvent(new Event('input', { bubbles: true }));
      area.focus();
      return;
    } else if (kind === 'scene') {
      insert = '\n\n---\n\n';
      cursorStart = cursorEnd = start + insert.length;
    } else {
      return;
    }
    area.value = value.slice(0, start) + insert + value.slice(end);
    area.selectionStart = cursorStart;
    area.selectionEnd = cursorEnd;
    area.dispatchEvent(new Event('input', { bubbles: true }));
    area.focus();
  }

  function switchChapter(id) {
    if (id === state.activeChapterId) return;
    const chapter = chapters().find((c) => c.id === id);
    if (!chapter) return;
    state.activeChapterId = id;
    storeChapterId(book().id, id);
    const panel = document.querySelector('.chapter-panel');
    if (panel) panel.outerHTML = chapterPanelHtml();
    const sheet = document.querySelector('.editor-wrap');
    if (sheet) {
      const replacement = IW.el(editorHtml(chapter));
      sheet.replaceWith(replacement);
      bindAll();
      renderChapterList();
      loadChapterIntoEditor();
      updateStatsNow();
      schedulePreviewNow();
    }
    const area = document.getElementById('manuscript');
    if (area) { area.focus(); area.setSelectionRange(area.value.length, area.value.length); }
  }

  function addChapter() {
    const now = Date.now();
    const chapter = {
      id: IW.id('ch'),
      title: 'Chapter ' + (chapters().length + 1),
      content: '',
      createdAt: now,
      updatedAt: now,
    };
    book().chapters.push(chapter);
    book().updatedAt = now;
    state.activeChapterId = chapter.id;
    storeChapterId(book().id, chapter.id);
    IW.store.touch();
    IW.bus.emit('chapter:added', { chapter });
    paintSheet();
    const title = document.getElementById('chapter-title');
    if (title) { title.focus(); title.select(); }
    IW.toast('A fresh chapter, ready when you are.', 'success');
  }

  async function renameChapter(id) {
    const chapter = chapters().find((c) => c.id === id);
    if (!chapter) return;
    const name = await IW.promptModal({
      title: 'Rename chapter',
      label: 'Chapter title',
      value: chapter.title,
      confirmLabel: 'Rename',
    });
    if (!name) return;
    chapter.title = name;
    chapter.updatedAt = Date.now();
    IW.store.touch();
    renderChapterList();
    const titleInput = document.getElementById('chapter-title');
    if (state.activeChapterId === id && titleInput) titleInput.value = name;
    refreshChapterMeta();
  }

  function duplicateChapter(id) {
    const idx = chapters().findIndex((c) => c.id === id);
    if (idx === -1) return;
    const source = chapters()[idx];
    const now = Date.now();
    const copy = { ...source, id: IW.id('ch'), title: source.title + ' (copy)', createdAt: now, updatedAt: now };
    chapters().splice(idx + 1, 0, copy);
    state.activeChapterId = copy.id;
    storeChapterId(book().id, copy.id);
    IW.store.touch();
    paintSheet();
    IW.toast('Chapter duplicated.', 'success');
  }

  async function deleteChapter(id) {
    const chapter = chapters().find((c) => c.id === id);
    if (!chapter) return;
    const ok = await IW.confirm({
      eyebrow: 'Tear out a page',
      title: 'Delete “' + (chapter.title || 'this chapter') + '”?',
      message: chapter.content.trim() ? 'The words in this chapter will be gone for good.' : 'This chapter is empty, but the page will still be gone.',
      confirmLabel: 'Delete chapter',
      danger: true,
    });
    if (!ok) return;
    const list = chapters();
    const idx = list.findIndex((c) => c.id === id);
    list.splice(idx, 1);
    if (state.activeChapterId === id) {
      state.activeChapterId = list.length ? list[Math.min(idx, list.length - 1)].id : null;
      storeChapterId(book().id, state.activeChapterId);
    }
    IW.store.touch();
    paintSheet();
    IW.toast('Chapter deleted.', 'success');
  }

  function moveChapter(id, dir) {
    const list = chapters();
    const idx = list.findIndex((c) => c.id === id);
    const next = idx + dir;
    if (idx < 0 || next < 0 || next >= list.length) return;
    const [ch] = list.splice(idx, 1);
    list.splice(next, 0, ch);
    IW.store.touch();
    paintSheet();
  }

  function reorderChapter(draggedId, targetId) {
    const list = chapters();
    const from = list.findIndex((c) => c.id === draggedId);
    const to = list.findIndex((c) => c.id === targetId);
    if (from < 0 || to < 0 || from === to) return;
    const [ch] = list.splice(from, 1);
    list.splice(to, 0, ch);
    IW.store.touch();
    renderChapterList();
    IW.toast('Chapter order updated.');
  }

  function toggleFocus(force) {
    const on = force != null ? force : !document.body.classList.contains('focus-writing');
    document.body.classList.toggle('focus-writing', on);
    if (on) IW.toast('Focus mode — Esc to return.', 'success');
  }

  function setMode(mode) {
    state.mode = mode;
    saveMode(mode);
    const body = document.querySelector('.editor-body');
    if (body) body.dataset.mode = mode;
    document.querySelectorAll('.mode-btn[data-mode]').forEach((btn) => btn.classList.toggle('active', btn.dataset.mode === mode));
    if (mode !== 'write') schedulePreviewNow();
    if (mode === 'write') {
      const area = document.getElementById('manuscript');
      if (area) area.focus();
    }
  }

  function exportBookHtml() {
    const b = book();
    const coverStyle = IW.normalizeCoverStyle(b);
    const cover = IW.COVER_PALETTES[coverStyle.palette] || IW.COVER_PALETTES[0];
    const chaptersHtml = b.chapters.map((ch) => `<section><h2>${IW.escapeHtml(ch.title)}</h2>${IW.markdown(ch.content)}</section>`).join('\n');
    const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${IW.escapeHtml(b.title)}</title>
<style>
:root{color-scheme:light dark}
body{margin:0;background:${cover.b};color:#2f2417;font-family:Georgia,'Iowan Old Style','Times New Roman',serif;line-height:1.75}
.page{max-width:760px;margin:0 auto;padding:64px 32px 96px;background:#f8f1e3;min-height:100vh;box-shadow:0 0 80px rgba(0,0,0,.35)}
header{text-align:center;padding:56px 0 48px;border-bottom:1px solid rgba(90,60,20,.25);margin-bottom:40px}
.kicker{font-family:Helvetica,Arial,sans-serif;font-size:10px;letter-spacing:.3em;text-transform:uppercase;color:${cover.b};margin-bottom:18px}
h1{font-size:clamp(32px,6vw,52px);line-height:1.08;font-weight:500;margin:0 0 10px;letter-spacing:-.02em}
.sub{font-style:italic;color:#6b5942;margin:0 0 20px}
.byline{font-family:Helvetica,Arial,sans-serif;font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:#6b5942}
section{margin:0 0 56px}
h2{font-size:26px;font-weight:500;margin:48px 0 20px;letter-spacing:-.01em;color:${cover.b}}
h3{font-size:20px;font-weight:600;margin:34px 0 14px}
p{margin:0 0 1.05em}
em{font-style:italic} blockquote{margin:1.4em 0;padding-left:1.1em;border-left:2px solid ${cover.a};color:#5d4c38;font-style:italic}
hr{border:none;text-align:center;margin:2em 0} hr::after{content:'✦';color:${cover.a};letter-spacing:.5em}
.first::first-letter{float:left;font-size:3.4em;line-height:.8;padding:.06em .1em 0 0;color:${cover.b}}
@media print{.page{box-shadow:none;max-width:none}.page{padding:0} header{page-break-after:always}}
</style></head><body><div class="page">
<header><div class="kicker">Inkwood · a writing atelier</div><h1>${IW.escapeHtml(b.title)}</h1>${b.subtitle ? `<p class="sub">${IW.escapeHtml(b.subtitle)}</p>` : ''}${b.author ? `<p class="byline">by ${IW.escapeHtml(b.author)}</p>` : ''}</header>
${chaptersHtml}
</div></body></html>`;
    IW.download(IW.slugify(b.title) + '.html', html, 'text/html;charset=utf-8');
    IW.toast('Book exported as a standalone HTML page.', 'success');
  }

  function exportChapterMd() {
    const chapter = activeChapter();
    if (!chapter) return;
    const b = book();
    const md = `# ${chapter.title}\n\n*from ${b.title}${b.author ? ' by ' + b.author : ''}*\n\n${chapter.content}\n`;
    IW.download(IW.slugify(chapter.title) + '.md', md, 'text/markdown;charset=utf-8');
    IW.toast('Chapter exported.', 'success');
  }

  function exportBookMd() {
    const b = book();
    const lines = ['# ' + b.title];
    if (b.subtitle) lines.push('', '*' + b.subtitle + '*');
    if (b.author) lines.push('', 'by ' + b.author);
    b.chapters.forEach((ch) => {
      lines.push('', '---', '', '## ' + (ch.title || 'Untitled chapter'), '', ch.content || '');
    });
    IW.download(IW.slugify(b.title) + '.md', lines.join('\n'), 'text/markdown;charset=utf-8');
    IW.toast('Manuscript exported as Markdown.', 'success');
  }

  function bindAll() {
    const host = state.host;
    if (!host) return;
    host.querySelectorAll('[data-add-chapter]').forEach((btn) => btn.addEventListener('click', addChapter));

    const mobilePicker = document.getElementById('mobile-chapter');
    if (mobilePicker) {
      mobilePicker.addEventListener('change', () => switchChapter(mobilePicker.value));
    }

    const title = document.getElementById('chapter-title');
    if (title) {
      title.addEventListener('input', () => {
        const chapter = activeChapter();
        if (!chapter) return;
        chapter.title = title.value;
        chapter.updatedAt = Date.now();
        refreshChapterMeta();
        IW.store.touch();
      });
      title.addEventListener('blur', () => {
        const chapter = activeChapter();
        if (chapter && !chapter.title.trim()) {
          chapter.title = 'Untitled chapter';
          title.value = chapter.title;
          refreshChapterMeta();
          IW.store.touch();
        }
      });
    }

    const area = document.getElementById('manuscript');
    if (area) {
      area.addEventListener('input', () => {
        const chapter = activeChapter();
        if (!chapter) return;
        chapter.content = area.value;
        chapter.updatedAt = Date.now();
        IW.autoGrow(area);
        IW.store.touch();
        refreshChapterMeta();
        if (state.scheduleStats) state.scheduleStats();
        if (state.schedulePreview) state.schedulePreview();
      });
      area.addEventListener('keydown', (e) => {
        if (IW.isMod(e) && (e.key === 'b' || e.key === 'B')) { e.preventDefault(); applyFormat('bold'); }
        else if (IW.isMod(e) && (e.key === 'i' || e.key === 'I')) { e.preventDefault(); applyFormat('italic'); }
        else if (e.key === 'Tab') {
          e.preventDefault();
          const start = area.selectionStart;
          area.setRangeText('  ', start, area.selectionEnd, 'end');
          area.dispatchEvent(new Event('input', { bubbles: true }));
        }
      });
    }

    host.querySelectorAll('[data-format]').forEach((btn) => {
      btn.addEventListener('mousedown', (e) => e.preventDefault());
      btn.addEventListener('click', () => applyFormat(btn.dataset.format));
    });
    host.querySelectorAll('.mode-btn[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => setMode(btn.dataset.mode));
    });
    const focusBtn = host.querySelector('[data-focus]');
    if (focusBtn) focusBtn.addEventListener('click', () => toggleFocus());
    const exitFocus = host.querySelector('[data-exit-focus]');
    if (exitFocus) exitFocus.addEventListener('click', () => toggleFocus(false));
    const exportBtn = host.querySelector('[data-export]');
    if (exportBtn) {
      exportBtn.addEventListener('click', () => {
        IW.menu(exportBtn, [
          { label: 'Export chapter (.md)', icon: 'fileText', onClick: exportChapterMd },
          { label: 'Export book (.md)', icon: 'bookOpen', onClick: exportBookMd },
          { separator: true },
          { label: 'Export book as HTML', icon: 'external', onClick: exportBookHtml },
        ]);
      });
    }

    host.querySelectorAll('.mode-btn[data-mode]').forEach((btn) => btn.classList.toggle('active', btn.dataset.mode === state.mode));
  }

  IW.views = IW.views || {};

  IW.views.write = {
    mount(host) {
      state.host = host;
      state.mode = readMode();
      if (!['write', 'split', 'read'].includes(state.mode)) state.mode = 'write';
      state.activeChapterId = pickActiveChapter();
      host.innerHTML = `<div class="view write-view">${chapterPanelHtml()}${editorHtml(activeChapter())}<button class="btn btn-outline focus-exit" data-exit-focus>${IW.icon('minimize', 14)} Exit focus</button></div>`;
      bindAll();
      renderChapterList();
      loadChapterIntoEditor();
      state.scheduleStats = IW.debounce(updateStatsNow, 220);
      state.schedulePreview = IW.debounce(schedulePreviewNow, 180);
      updateStatsNow();
      schedulePreviewNow();
      state.unsubs.push(IW.bus.on('escape', () => { /* handled in app */ }));
    },
    onShow() {
      updateStatsNow();
    },
    unmount() {
      if (state.scheduleStats) state.scheduleStats.cancel();
      if (state.schedulePreview) state.schedulePreview.cancel();
      state.unsubs.forEach((off) => off && off());
      state.unsubs = [];
      document.body.classList.remove('focus-writing');
      state.host = null;
    },
  };
})();
