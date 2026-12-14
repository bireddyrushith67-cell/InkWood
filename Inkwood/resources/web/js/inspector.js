/* Inkwood — entry inspector */
(function () {
  'use strict';
  const IW = window.IW;

  const inspector = {
    entityId: null,
    _el: null,
    _unsubs: [],
  };

  function book() { return IW.app.book; }
  function entity() {
    if (!inspector.entityId || !book()) return null;
    return IW.findEntity(book(), inspector.entityId);
  }

  const emitChanged = IW.debounce(() => {
    IW.bus.emit('entity:changed', { entity: entity(), structural: false });
  }, 200);

  function medallion(entityData, cls) {
    const meta = IW.typeMeta(entityData.type);
    const style = `--type-color:${meta.color}`;
    if (entityData.avatar) {
      return `<span class="medallion ${cls || ''}" style="${style}"><img src="${IW.escapeAttr(entityData.avatar)}" alt=""></span>`;
    }
    return `<span class="medallion ${cls || ''}" style="${style}">${IW.initials(entityData.name)}</span>`;
  }

  function relationRows(entityData) {
    const b = book();
    const rels = IW.relationsFor(b, entityData.id);
    if (!rels.length) return `<div class="relation-empty">No connections yet. Thread this entry into the world.</div>`;
    return rels.map((rel) => {
      const info = IW.relationPhrase(rel, b, entityData.id);
      const kindLabel = rel.label && rel.kind === 'custom' ? rel.label : info.meta.label;
      return `<div class="relation-item" data-rel="${IW.escapeAttr(rel.id)}">
        <span class="relation-kind-dot" style="--rel-color:${info.meta.color}"></span>
        <span class="relation-copy"><span class="rel-kind">${IW.escapeHtml(info.phrase)}</span> <button class="link-btn" data-goto="${IW.escapeAttr(info.other ? info.other.id : '')}" style="font-size:11px;display:inline">${IW.escapeHtml(info.name)}</button> <span class="faint" style="font-size:8.5px;text-transform:uppercase;letter-spacing:.07em;opacity:.7">${IW.escapeHtml(kindLabel)}</span></span>
        <button class="relation-remove" data-remove-rel="${IW.escapeAttr(rel.id)}" title="Remove connection" aria-label="Remove connection">${IW.icon('x', 12)}</button>
      </div>`;
    }).join('');
  }

  function fieldsHtml(entityData) {
    const meta = IW.typeMeta(entityData.type);
    return meta.fields.map((f) => {
      const value = IW.escapeAttr((entityData.fields && entityData.fields[f.key]) || '');
      if (f.type === 'area') {
        return `<div class="field ${f.span === 2 ? 'span-2' : ''}">
          <label>${IW.escapeHtml(f.label)}</label>
          <textarea class="textarea" rows="2" data-fieldkey="${f.key}" placeholder="${IW.escapeAttr(f.placeholder || '')}">${IW.escapeHtml((entityData.fields && entityData.fields[f.key]) || '')}</textarea>
        </div>`;
      }
      return `<div class="field ${f.span === 2 ? 'span-2' : ''}">
        <label>${IW.escapeHtml(f.label)}</label>
        <input class="input" data-fieldkey="${f.key}" value="${value}" placeholder="${IW.escapeAttr(f.placeholder || '')}">
      </div>`;
    }).join('');
  }

  function tagsHtml(entityData) {
    return (entityData.tags || []).map((tag, i) => `
      <span class="tag">${IW.escapeHtml(tag)}<button style="border:none;background:none;color:inherit;padding:0 0 0 5px;opacity:.6" data-remove-tag="${i}" title="Remove tag" aria-label="Remove tag ${IW.escapeAttr(tag)}">${IW.icon('x', 9)}</button></span>`).join('');
  }

  function render() {
    const host = document.getElementById('inspector');
    const e = entity();
    if (!host) return;
    if (!e) { host.classList.remove('open'); inspector.entityId = null; return; }
    inspector._el = host;
    host.style.setProperty('--type-color', IW.typeMeta(e.type).color);
    const meta = IW.typeMeta(e.type);
    const b = book();
    host.innerHTML = `
      <div class="inspector-head">
        <div class="inspector-topline">
          <span class="type-badge" style="--type-color:${meta.color}">${IW.icon(meta.icon, 11)} ${meta.label}</span>
          <div class="inspector-actions">
            <button class="icon-btn" data-more title="More options" aria-label="More options">${IW.icon('moreVertical', 15)}</button>
            <button class="icon-btn" data-close-inspector title="Close" aria-label="Close inspector">${IW.icon('x', 16)}</button>
          </div>
        </div>
        <div class="inspector-identity">
          <button class="avatar-btn" data-avatar title="Change portrait">
            ${medallion(e)}
            <span class="avatar-hover">${IW.icon('image', 18)}</span>
          </button>
          <div class="inspector-name-wrap">
            <input class="inspector-name" id="insp-name" value="${IW.escapeAttr(e.name)}" placeholder="Unnamed" autocomplete="off" maxlength="90">
            <div class="inspector-subline"><span>${meta.label}</span><span class="dot"></span><span>Edited ${IW.relativeDate(e.updatedAt)}</span></div>
          </div>
        </div>
      </div>
      <div class="inspector-body">
        <div class="insp-section">
          <div class="insp-section-label">Summary</div>
          <textarea class="textarea" rows="2" id="insp-summary" placeholder="One line to remember them by…">${IW.escapeHtml(e.summary || '')}</textarea>
        </div>
        <div class="insp-section">
          <div class="insp-section-label">Notes &amp; description</div>
          <textarea class="textarea insp-desc" id="insp-description" placeholder="History, secrets, texture — everything that makes this entry live.">${IW.escapeHtml(e.description || '')}</textarea>
        </div>
        <div class="insp-section">
          <div class="insp-section-label">Details</div>
          <div class="insp-fields">${fieldsHtml(e)}</div>
        </div>
        <div class="insp-section">
          <div class="insp-section-label">Tags</div>
          <div class="insp-tags" id="insp-tags">${tagsHtml(e)}</div>
          <input class="input" id="insp-tag-input" placeholder="Add a tag, press Enter" style="font-size:11.5px" autocomplete="off">
        </div>
        <div class="insp-section">
          <div class="insp-section-label">Connections <span class="count-badge">${IW.relationsFor(b, e.id).length}</span></div>
          <div class="relation-list" id="insp-relations">${relationRows(e)}</div>
          <button class="insp-add-link" data-toggle-rel>${IW.icon('plus', 12)} Add connection</button>
          <div class="relation-add" id="rel-add">
            <div class="relation-add-row">
              <div class="select-wrap">
                <select class="select" id="rel-kind" aria-label="Relationship type">
                  ${Object.keys(IW.REL).map((k) => `<option value="${k}">${IW.REL[k].label}</option>`).join('')}
                </select>
                ${IW.icon('chevronDown', 12)}
              </div>
              <div class="select-wrap" style="flex:1.4">
                <select class="select" id="rel-target" aria-label="Connect to">
                  ${b.entities.filter((x) => x.id !== e.id).map((x) => `<option value="${x.id}">${IW.escapeHtml(x.name)}</option>`).join('')}
                </select>
                ${IW.icon('chevronDown', 12)}
              </div>
            </div>
            <input class="input" id="rel-label" placeholder="Custom label (optional)" style="display:none">
            <div class="insp-hint" id="rel-hint">This entry is the parent of the other.</div>
            <div style="display:flex;justify-content:flex-end;gap:6px">
              <button class="btn btn-ghost btn-sm" data-cancel-rel>Cancel</button>
              <button class="btn btn-primary btn-sm" data-add-rel>${IW.icon('link', 12)} Connect</button>
            </div>
          </div>
        </div>
      </div>
      <div class="inspector-foot">
        <span class="saved-dot">Changes save automatically</span>
        <button class="link-btn" data-delete style="color:var(--text-faint)">${IW.icon('trash', 12)} Delete entry</button>
      </div>`;
    bind();
    host.classList.add('open');
    host.setAttribute('aria-hidden', 'false');
  }

  function setField(key, value) {
    const e = entity();
    if (!e) return;
    if (key === 'summary' || key === 'description') e[key] = value;
    else {
      e.fields = e.fields || {};
      e.fields[key] = value;
    }
    e.updatedAt = Date.now();
    IW.store.touch();
    emitChanged();
  }

  function updateFieldValue(el, val) {
    el.value = val;
  }

  function bind() {
    const host = inspector._el;
    if (!host) return;
    const nameInput = host.querySelector('#insp-name');
    const summary = host.querySelector('#insp-summary');
    const description = host.querySelector('#insp-description');
    const subline = host.querySelector('.inspector-subline');

    host.querySelector('[data-close-inspector]').addEventListener('click', () => inspector.close());

    nameInput.addEventListener('input', () => {
      const e = entity();
      if (!e) return;
      e.name = nameInput.value;
      e.updatedAt = Date.now();
      IW.store.touch();
      if (subline) subline.innerHTML = `<span>${IW.typeMeta(e.type).label}</span><span class="dot"></span><span>Edited just now</span>`;
      IW.app.updateMeta && IW.app.updateMeta();
      emitChanged();
    });
    nameInput.addEventListener('blur', () => {
      const e = entity();
      if (!e) return;
      if (!e.name.trim()) {
        e.name = 'Unnamed';
        nameInput.value = 'Unnamed';
      }
      emitChanged.flush();
    });

    [summary, description].forEach((el) => {
      if (!el) return;
      el.addEventListener('input', () => {
        setField(el.id === 'insp-summary' ? 'summary' : 'description', el.value);
        if (el === description) IW.autoGrow(el);
      });
    });

    host.querySelectorAll('[data-fieldkey]').forEach((el) => {
      el.addEventListener('input', () => {
        setField(el.dataset.fieldkey, el.value);
        if (el.tagName === 'TEXTAREA') IW.autoGrow(el);
      });
    });
    host.querySelectorAll('textarea').forEach((t) => IW.autoGrow(t));

    // Avatar
    host.querySelector('[data-avatar]').addEventListener('click', async () => {
      const e = entity();
      if (!e) return;
      const file = await IW.pickFile('image/*');
      if (!file) return;
      try {
        IW.toast('Uploading portrait…');
        const asset = await IW.store.uploadAsset(file, { maxDim: 600, maxBytes: 8 * 1024 * 1024, allow: /^(png|jpe?g|webp|gif|svg|avif)$/ });
        const old = e.avatar;
        e.avatar = asset.url;
        e.updatedAt = Date.now();
        IW.store.touch();
        await IW.store.cleanupOrphanAsset(old);
        render();
        IW.bus.emit('entity:changed', { entity: e });
        IW.toast('Portrait updated.', 'success');
      } catch (err) {
        IW.toast(err.message || 'That image could not be added.', 'error');
      }
    });

    // Tags
    const tagInput = host.querySelector('#insp-tag-input');
    const addTag = (raw) => {
      const e = entity();
      if (!e) return;
      const tag = String(raw || '').trim().replace(/,$/, '');
      if (!tag) return;
      e.tags = e.tags || [];
      if (!e.tags.includes(tag)) e.tags.push(tag);
      e.updatedAt = Date.now();
      IW.store.touch();
      tagInput.value = '';
      host.querySelector('#insp-tags').innerHTML = tagsHtml(e);
      bindTags();
      emitChanged();
    };
    function bindTags() {
      host.querySelectorAll('[data-remove-tag]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const e = entity();
          if (!e) return;
          e.tags.splice(Number(btn.dataset.removeTag), 1);
          e.updatedAt = Date.now();
          IW.store.touch();
          host.querySelector('#insp-tags').innerHTML = tagsHtml(e);
          bindTags();
          emitChanged();
        });
      });
    }
    bindTags();
    tagInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ',') {
        e.preventDefault();
        addTag(tagInput.value);
      } else if (e.key === 'Backspace' && !tagInput.value) {
        const en = entity();
        if (en && en.tags.length) {
          en.tags.pop();
          IW.store.touch();
          host.querySelector('#insp-tags').innerHTML = tagsHtml(en);
          bindTags();
          emitChanged();
        }
      }
    });

    // Relations
    const addPanel = host.querySelector('#rel-add');
    const kindSel = host.querySelector('#rel-kind');
    const targetSel = host.querySelector('#rel-target');
    const labelInput = host.querySelector('#rel-label');
    const hint = host.querySelector('#rel-hint');
    host.querySelector('[data-toggle-rel]').addEventListener('click', () => {
      addPanel.classList.toggle('open');
      if (addPanel.classList.contains('open')) {
        if (!targetSel.options.length) {
          IW.toast('Add another world entry first — connections need two.', 'error');
        } else {
          targetSel.focus();
        }
      }
    });
    host.querySelector('[data-cancel-rel]').addEventListener('click', () => addPanel.classList.remove('open'));
    const syncHint = () => {
      const kind = kindSel.value;
      const meta = IW.REL[kind];
      if (kind === 'custom') { labelInput.style.display = 'block'; hint.textContent = 'Give the thread a name of your own.'; }
      else { labelInput.style.display = 'none'; hint.textContent = `This entry is the ${meta.label.toLowerCase()} of the other.`; }
    };
    kindSel.addEventListener('change', syncHint);
    syncHint();
    host.querySelector('[data-add-rel]').addEventListener('click', () => {
      const e = entity();
      if (!e) return;
      const to = targetSel.value;
      if (!to || to === e.id) { IW.toast('Choose another entry to connect.', 'error'); return; }
      const kind = kindSel.value;
      const label = kind === 'custom' ? labelInput.value.trim() || 'Linked to' : '';
      const rel = { id: IW.id('rel'), from: e.id, to, kind, label };
      book().relations.push(rel);
      e.updatedAt = Date.now();
      IW.store.touch();
      IW.bus.emit('relations:changed');
      host.querySelector('#insp-relations').innerHTML = relationRows(e);
      bindRelations();
      const count = host.querySelector('.insp-section-label .count-badge');
      if (count) count.textContent = IW.relationsFor(book(), e.id).length;
      addPanel.classList.remove('open');
      emitChanged();
      const other = IW.findEntity(book(), to);
      IW.toast('Connected to ' + (other ? other.name : 'entry') + '.', 'success');
    });
    bindRelations();

    // More menu & delete
    host.querySelector('[data-more]').addEventListener('click', (ev) => {
      const e = entity();
      if (!e) return;
      const items = [];
      if (e.avatar) items.push({ label: 'Remove portrait', icon: 'image', onClick: async () => {
        const old = e.avatar;
        e.avatar = null;
        IW.store.touch();
        render();
        await IW.store.cleanupOrphanAsset(old);
        IW.bus.emit('entity:changed', { entity: e });
      }});
      items.push({ label: 'Show in codex', icon: 'bookOpen', onClick: () => IW.app.go('codex') });
      items.push({ separator: true });
      items.push({ label: 'Delete entry', icon: 'trash', danger: true, onClick: () => deleteEntity() });
      IW.menu(ev.currentTarget, items);
    });
    host.querySelector('[data-delete]').addEventListener('click', deleteEntity);
  }

  function bindRelations() {
    const host = inspector._el;
    if (!host) return;
    host.querySelectorAll('[data-remove-rel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = book();
        const relId = btn.dataset.removeRel;
        b.relations = b.relations.filter((r) => r.id !== relId);
        const e = entity();
        IW.store.touch();
        IW.bus.emit('relations:changed');
        if (e) {
          host.querySelector('#insp-relations').innerHTML = relationRows(e);
          const count = host.querySelector('.insp-section-label .count-badge');
          if (count) count.textContent = IW.relationsFor(b, e.id).length;
        }
        bindRelations();
        emitChanged();
      });
    });
    host.querySelectorAll('[data-goto]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.goto) inspector.open(btn.dataset.goto);
      });
    });
  }

  async function deleteEntity() {
    const e = entity();
    if (!e) return;
    const b = book();
    const relCount = IW.relationsFor(b, e.id).length;
    const ok = await IW.confirm({
      eyebrow: 'Let it go',
      title: 'Delete “' + e.name + '”?',
      message: 'This entry will be removed' + (relCount ? ` along with ${relCount} ${IW.plural(relCount, 'connection')}` : '') + '. Map pins will stay as plain markers. This cannot be undone.',
      confirmLabel: 'Delete entry',
      danger: true,
    });
    if (!ok) return;
    const name = e.name;
    b.entities = b.entities.filter((x) => x.id !== e.id);
    b.relations = b.relations.filter((r) => r.from !== e.id && r.to !== e.id);
    delete b.graphPositions[e.id];
    b.maps.forEach((m) => m.pins.forEach((p) => {
      if (p.entityId === e.id) {
        p.entityId = null;
        if (!p.label) p.label = name;
      }
    }));
    IW.store.touch();
    IW.bus.emit('entity:deleted', { id: e.id });
    IW.bus.emit('relations:changed');
    inspector.close(true);
    IW.app.updateMeta();
    IW.toast('Entry deleted.', 'success');
  }

  inspector.open = function (id) {
    if (!book() || !IW.findEntity(book(), id)) return;
    inspector.entityId = id;
    render();
    setTimeout(() => { const el = document.getElementById('insp-name'); if (el) { el.focus(); el.select(); } }, 120);
  };

  inspector.create = function (type) {
    const b = book();
    if (!b) return null;
    const meta = IW.typeMeta(type);
    const e = IW.newEntity(type, 'New ' + meta.label);
    b.entities.push(e);
    IW.store.touch();
    IW.bus.emit('entity:created', { entity: e });
    inspector.open(e.id);
    return e;
  };

  inspector.close = function (silent) {
    const host = inspector._el || document.getElementById('inspector');
    if (host) {
      host.classList.remove('open');
      host.setAttribute('aria-hidden', 'true');
      host.innerHTML = '';
    }
    const had = inspector.entityId;
    inspector.entityId = null;
    if (had && !silent) IW.bus.emit('inspector:closed', { id: had });
  };

  inspector.isOpen = function () {
    return !!inspector.entityId;
  };

  inspector.refresh = function () {
    if (!inspector.entityId) return;
    if (!entity()) { inspector.close(true); return; }
    render();
  };

  IW.inspector = inspector;
})();
