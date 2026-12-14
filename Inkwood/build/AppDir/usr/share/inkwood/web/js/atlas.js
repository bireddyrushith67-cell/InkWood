/* Inkwood — the atlas of maps */
(function () {
  'use strict';
  const IW = window.IW;

  const WORLD_W = 1200;
  const WORLD_H = 800;
  const MAP_EXT = /^(png|jpe?g|webp|gif|svg|avif)$/;

  const atlas = {
    host: null,
    activeMapId: null,
    selectedPinId: null,
    view: { k: 1, tx: 0, ty: 0 },
    adding: false,
    draggingPin: null,
    panning: null,
    moved: false,
    unsubs: [],
    alive: false,
    fitted: false,
  };

  function book() { return IW.app.book; }
  function maps() { return book() ? book().maps : []; }
  function activeMap() {
    if (!book()) return null;
    return maps().find((m) => m.id === atlas.activeMapId) || maps()[0] || null;
  }
  function entity(id) { return book() ? IW.findEntity(book(), id) : null; }
  function pinColor(pin) {
    if (pin.entityId) {
      const e = entity(pin.entityId);
      if (e) return IW.typeMeta(e.type).color;
    }
    return 'var(--accent)';
  }
  function pinName(pin) {
    if (pin.entityId) {
      const e = entity(pin.entityId);
      if (e) return e.name;
    }
    return pin.label || 'Marker';
  }
  function pinKind(pin) {
    if (pin.entityId) {
      const e = entity(pin.entityId);
      if (e) return IW.typeMeta(e.type).label;
    }
    return 'Custom marker';
  }

  /* ---------------- side panel ---------------- */
  function renderSide() {
    const map = activeMap();
    const list = document.getElementById('map-list');
    const pinList = document.getElementById('pin-list');
    const count = document.getElementById('atlas-count');
    const pinCount = document.getElementById('pin-count');
    if (!list) return;
    if (count) count.textContent = maps().length + ' ' + IW.plural(maps().length, 'map');
    list.innerHTML = maps().map((m) => {
      const pinTotal = (m.pins || []).length;
      return `<button class="map-item ${map && m.id === map.id ? 'active' : ''}" data-map="${IW.escapeAttr(m.id)}">
        <span class="map-thumb ${m.image ? '' : 'blank'}" ${m.image ? `style="background-image:url('${IW.escapeAttr(m.image)}')"` : ''}></span>
        <span class="map-copy"><span class="map-name">${IW.escapeHtml(m.name)}</span><span class="map-pins-count">${pinTotal} ${IW.plural(pinTotal, 'marker')}</span></span>
      </button>`;
    }).join('') || `<div class="chapter-empty" style="padding:16px 8px">No maps yet.<br>Chart the first coastline.</div>`;
    list.querySelectorAll('[data-map]').forEach((btn) => {
      btn.addEventListener('click', () => selectMap(btn.dataset.map));
    });

    if (pinCount) pinCount.textContent = map ? (map.pins || []).length : 0;
    if (!pinList) return;
    if (!map) { pinList.innerHTML = ''; return; }
    if (!map.pins.length) {
      pinList.innerHTML = `<div class="chapter-empty" style="padding:18px 12px">No markers yet.<br>Add a place to the map.</div>`;
      return;
    }
    pinList.innerHTML = map.pins.map((pin) => {
      const color = pinColor(pin);
      return `<button class="pin-row ${atlas.selectedPinId === pin.id ? 'active' : ''}" data-pin-row="${IW.escapeAttr(pin.id)}" style="--pin-color:${color}">
        <span class="pin-row-dot"></span>
        <span class="pin-row-copy"><span class="pin-row-name">${IW.escapeHtml(pinName(pin))}</span><span class="pin-row-kind">${IW.escapeHtml(pinKind(pin))}</span></span>
        <span class="pin-row-remove" data-remove-pin="${IW.escapeAttr(pin.id)}" role="button" tabindex="0" title="Remove marker" aria-label="Remove marker">${IW.icon('x', 11)}</span>
      </button>`;
    }).join('');
    pinList.querySelectorAll('[data-pin-row]').forEach((row) => {
      row.addEventListener('click', (ev) => {
        if (ev.target.closest('[data-remove-pin]')) return;
        const pin = map.pins.find((p) => p.id === row.dataset.pinRow);
        if (!pin) return;
        atlas.selectedPinId = pin.id;
        centerOnPin(pin);
        renderSide();
        highlightPins();
      });
    });
    pinList.querySelectorAll('[data-remove-pin]').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        removePin(btn.dataset.removePin);
      });
      btn.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); removePin(btn.dataset.removePin); }
      });
    });
  }

  function removePin(pinId) {
    const map = activeMap();
    if (!map) return;
    const pin = map.pins.find((p) => p.id === pinId);
    if (!pin) return;
    map.pins = map.pins.filter((p) => p.id !== pinId);
    map.updatedAt = Date.now();
    if (atlas.selectedPinId === pinId) atlas.selectedPinId = null;
    IW.store.touch();
    renderSide();
    renderPins();
    IW.toast('Marker removed.', 'success');
  }

  /* ---------------- map canvas ---------------- */
  function applyTransform() {
    const world = document.getElementById('map-world');
    if (!world) return;
    world.style.transform = `translate(${atlas.view.tx}px, ${atlas.view.ty}px) scale(${atlas.view.k})`;
    world.style.setProperty('--pin-inv', String(1 / atlas.view.k));
  }

  function fit() {
    const viewport = document.getElementById('map-viewport');
    if (!viewport) return;
    const rect = viewport.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const k = Math.min((rect.width - 36) / WORLD_W, (rect.height - 36) / WORLD_H);
    atlas.view.k = Math.max(0.12, k);
    atlas.view.tx = (rect.width - WORLD_W * atlas.view.k) / 2;
    atlas.view.ty = (rect.height - WORLD_H * atlas.view.k) / 2;
    atlas.fitted = true;
    applyTransform();
  }

  function centerOnPin(pin) {
    const viewport = document.getElementById('map-viewport');
    if (!viewport) return;
    const rect = viewport.getBoundingClientRect();
    atlas.view.tx = rect.width / 2 - pin.x * WORLD_W * atlas.view.k;
    atlas.view.ty = rect.height / 2 - pin.y * WORLD_H * atlas.view.k;
    atlas.fitted = true;
    applyTransform();
  }

  function zoomAt(px, py, factor) {
    const v = atlas.view;
    const k = Math.max(0.12, Math.min(5, v.k * factor));
    const wx = (px - v.tx) / v.k;
    const wy = (py - v.ty) / v.k;
    v.k = k;
    v.tx = px - wx * k;
    v.ty = py - wy * k;
    atlas.fitted = true;
    applyTransform();
  }

  function renderMap() {
    const map = activeMap();
    const world = document.getElementById('map-world');
    const image = document.getElementById('map-image');
    const blank = document.getElementById('map-blank');
    const hud = document.getElementById('atlas-hud');
    const actions = document.getElementById('atlas-actions');
    const zoom = document.getElementById('atlas-zoom');
    const hint = document.getElementById('atlas-hint');
    const empty = document.getElementById('atlas-empty');
    if (!world) return;
    const hasMap = !!map;
    [world, hud, actions, zoom, hint].forEach((el) => { if (el) el.classList.toggle('hidden', !hasMap); });
    if (empty) empty.classList.toggle('hidden', hasMap);
    if (!map) { renderSide(); return; }
    if (image) {
      if (map.image) {
        image.src = map.image;
        image.classList.remove('hidden');
        if (blank) blank.classList.add('hidden');
        world.classList.remove('no-image');
      } else {
        image.removeAttribute('src');
        image.classList.add('hidden');
        if (blank) blank.classList.remove('hidden');
        world.classList.add('no-image');
      }
    }
    const hudName = document.getElementById('hud-name');
    const hudSub = document.getElementById('hud-sub');
    if (hudName) hudName.textContent = map.name;
    if (hudSub) hudSub.textContent = `${map.pins.length} ${IW.plural(map.pins.length, 'marker')} · ${map.image ? 'illustrated' : 'uncharted'}`;
    renderPins();
    renderSide();
    applyTransform();
  }

  function renderPins() {
    const host = document.getElementById('map-pins');
    const map = activeMap();
    if (!host) return;
    if (!map) { host.innerHTML = ''; return; }
    host.innerHTML = map.pins.map((pin) => {
      const color = pinColor(pin);
      const custom = !pin.entityId;
      return `<button class="map-pin ${custom ? 'custom' : ''} ${atlas.selectedPinId === pin.id ? 'active' : ''}" data-pin="${IW.escapeAttr(pin.id)}" style="left:${(pin.x * 100).toFixed(3)}%;top:${(pin.y * 100).toFixed(3)}%;--pin-color:${color}" title="${IW.escapeAttr(pinName(pin))}" aria-label="${IW.escapeAttr(pinName(pin))}">
        <span class="pin-head"></span>
        <span class="pin-label">${IW.escapeHtml(pinName(pin))}</span>
      </button>`;
    }).join('');
    host.querySelectorAll('[data-pin]').forEach((btn) => {
      const pin = map.pins.find((p) => p.id === btn.dataset.pin);
      if (!pin) return;
      btn.addEventListener('pointerdown', (ev) => startPinDrag(ev, pin, btn));
    });
  }

  function highlightPins() {
    document.querySelectorAll('.map-pin').forEach((el) => el.classList.toggle('active', el.dataset.pin === atlas.selectedPinId));
  }

  function startPinDrag(ev, pin, btn) {
    if (ev.button != null && ev.button !== 0) return;
    ev.preventDefault();
    ev.stopPropagation();
    atlas.draggingPin = { pin, el: btn, startX: ev.clientX, startY: ev.clientY, moved: false };
    btn.classList.add('dragging');
    atlas.selectedPinId = pin.id;
    highlightPins();
    try { btn.setPointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
  }

  function updatePinDrag(ev) {
    const drag = atlas.draggingPin;
    if (!drag) return;
    const viewport = document.getElementById('map-viewport');
    if (!viewport) return;
    const rect = viewport.getBoundingClientRect();
    const dx = ev.clientX - drag.startX;
    const dy = ev.clientY - drag.startY;
    if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
    const x = Math.max(0.005, Math.min(0.995, (ev.clientX - rect.left - atlas.view.tx) / atlas.view.k / WORLD_W));
    const y = Math.max(0.005, Math.min(0.995, (ev.clientY - rect.top - atlas.view.ty) / atlas.view.k / WORLD_H));
    drag.pin.x = x;
    drag.pin.y = y;
    drag.el.style.left = (x * 100).toFixed(3) + '%';
    drag.el.style.top = (y * 100).toFixed(3) + '%';
  }

  function endPinDrag(ev) {
    const drag = atlas.draggingPin;
    if (!drag) return;
    atlas.draggingPin = null;
    drag.el.classList.remove('dragging');
    try { drag.el.releasePointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
    const map = activeMap();
    if (drag.moved) {
      if (map) { map.updatedAt = Date.now(); }
      IW.store.touch();
      renderSide();
    } else if (drag.pin.entityId) {
      IW.inspector.open(drag.pin.entityId);
    } else {
      openPinModal(drag.pin);
    }
  }

  /* ---------------- modals ---------------- */
  function addMapModal() {
    let selectedFile = null;
    let previewUrl = null;
    const modal = IW.modal({
      eyebrow: 'Chart new ground',
      title: 'Create a map',
      subtitle: 'Upload an illustration, or begin with a blank parchment and pin your places.',
      icon: 'map',
      body: `<form id="map-form" class="form-grid">
        <div class="field span-2"><label for="map-name">Map name</label><input class="input input-lg" id="map-name" placeholder="The Shattered Coast" required maxlength="100" autofocus></div>
        <div class="field span-2">
          <span class="field-label">Map image <span class="faint" style="text-transform:none;letter-spacing:0">optional</span></span>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <button type="button" class="btn btn-outline btn-sm" id="map-pick">${IW.icon('image', 14)} Choose image</button>
            <span class="form-hint" id="map-file-name">PNG, JPG, WebP, GIF, or SVG</span>
          </div>
          <div id="map-preview" style="display:none;margin-top:8px;border:1px solid var(--border);border-radius:10px;overflow:hidden;max-height:210px"><img alt="Preview" style="width:100%;max-height:210px;object-fit:cover"></div>
        </div>
        <p class="form-hint span-2" style="margin:0">Pins are saved as coordinates, so they stay in place when you replace the artwork later.</p>
      </form>`,
      footer: `<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" type="submit" form="map-form">${IW.icon('map', 14)} Create map</button>`,
      onMount: ({ root, close }) => {
        const form = root.querySelector('#map-form');
        const nameInput = root.querySelector('#map-name');
        root.querySelector('#map-pick').addEventListener('click', async () => {
          const file = await IW.pickFile('image/*');
          if (!file) return;
          if (!/\.(png|jpe?g|webp|gif|svg|avif)$/i.test(file.name)) { IW.toast('Please choose a PNG, JPG, WebP, GIF, or SVG.', 'error'); return; }
          selectedFile = file;
          root.querySelector('#map-file-name').textContent = file.name;
          if (previewUrl) URL.revokeObjectURL(previewUrl);
          previewUrl = URL.createObjectURL(file);
          const preview = root.querySelector('#map-preview');
          preview.style.display = 'block';
          preview.querySelector('img').src = previewUrl;
        });
        form.addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const name = nameInput.value.trim();
          if (!name) { nameInput.focus(); return; }
          const submitBtn = root.querySelector('[type="submit"][form="map-form"]');
          if (submitBtn) { submitBtn.disabled = true; submitBtn.innerHTML = 'Creating…'; }
          let image = null;
          try {
            if (selectedFile) {
              const asset = await IW.store.uploadAsset(selectedFile, { maxDim: 2400, maxBytes: 14 * 1024 * 1024, allow: MAP_EXT });
              image = asset.url;
            }
          } catch (err) {
            IW.toast(err.message || 'The image could not be uploaded.', 'error');
            if (submitBtn) { submitBtn.disabled = false; submitBtn.innerHTML = IW.icon('map', 14) + ' Create map'; }
            return;
          }
          const now = Date.now();
          const map = { id: IW.id('map'), name, image, pins: [], createdAt: now, updatedAt: now };
          book().maps.push(map);
          atlas.activeMapId = map.id;
          atlas.selectedPinId = null;
          IW.store.touch();
          if (previewUrl) URL.revokeObjectURL(previewUrl);
          close();
          renderMap();
          requestAnimationFrame(() => fit());
          IW.toast('A new map for the world.', 'success');
        });
        form.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); form.requestSubmit(); }
        });
      },
      onClose: () => { if (previewUrl) URL.revokeObjectURL(previewUrl); },
    });
    void modal;
  }

  function selectMap(id) {
    atlas.activeMapId = id;
    atlas.selectedPinId = null;
    atlas.adding = false;
    const banner = document.getElementById('add-pin-banner');
    const viewport = document.getElementById('map-viewport');
    if (banner) banner.classList.add('hidden');
    if (viewport) viewport.classList.remove('adding');
    renderMap();
    requestAnimationFrame(() => fit());
  }

  async function mapMenu(anchor) {
    const map = activeMap();
    if (!map) return;
    IW.menu(anchor, [
      { label: 'Rename map', icon: 'edit', onClick: async () => {
        const name = await IW.promptModal({ title: 'Rename map', label: 'Map name', value: map.name, confirmLabel: 'Rename' });
        if (!name) return;
        map.name = name;
        map.updatedAt = Date.now();
        IW.store.touch();
        renderMap();
      } },
      { label: 'Replace image', icon: 'image', onClick: () => replaceImage(map) },
      ...(map.image ? [{ label: 'Remove image', icon: 'x', onClick: async () => {
        const old = map.image;
        map.image = null;
        map.updatedAt = Date.now();
        IW.store.touch();
        renderMap();
        await IW.store.cleanupOrphanAsset(old);
      } }] : []),
      { separator: true },
      { label: 'Delete map', icon: 'trash', danger: true, onClick: () => deleteMap(map) },
    ]);
  }

  async function replaceImage(map) {
    const file = await IW.pickFile('image/*');
    if (!file) return;
    if (!/\.(png|jpe?g|webp|gif|svg|avif)$/i.test(file.name)) { IW.toast('Please choose a PNG, JPG, WebP, GIF, or SVG.', 'error'); return; }
    try {
      IW.toast('Uploading map…');
      const asset = await IW.store.uploadAsset(file, { maxDim: 2400, maxBytes: 14 * 1024 * 1024, allow: MAP_EXT });
      const old = map.image;
      map.image = asset.url;
      map.updatedAt = Date.now();
      IW.store.touch();
      renderMap();
      await IW.store.cleanupOrphanAsset(old);
      IW.toast('Map image replaced.', 'success');
    } catch (err) {
      IW.toast(err.message || 'That image could not be used.', 'error');
    }
  }

  async function deleteMap(map) {
    const ok = await IW.confirm({
      eyebrow: 'Fold away the chart',
      title: 'Delete “' + map.name + '”?',
      message: 'The map and its ' + map.pins.length + ' ' + IW.plural(map.pins.length, 'marker') + ' will be removed. Your codex entries will remain.',
      confirmLabel: 'Delete map',
      danger: true,
    });
    if (!ok) return;
    const old = map.image;
    book().maps = book().maps.filter((m) => m.id !== map.id);
    const remaining = maps();
    atlas.activeMapId = remaining.length ? remaining[0].id : null;
    atlas.selectedPinId = null;
    IW.store.touch();
    await IW.store.cleanupOrphanAsset(old);
    renderMap();
    requestAnimationFrame(() => fit());
    IW.toast('Map deleted.', 'success');
  }

  function openPinModal(existing, coords) {
    const map = activeMap();
    if (!map) return;
    const b = book();
    const pin = existing || null;
    const x = pin ? pin.x : (coords ? coords.x : 0.5);
    const y = pin ? pin.y : (coords ? coords.y : 0.5);
    const currentTarget = pin ? (pin.entityId || '') : '';
    const locations = b.entities.filter((e) => e.type === 'location');
    const others = b.entities.filter((e) => e.type !== 'location');
    const option = (e, selected) => `<option value="${IW.escapeAttr(e.id)}" ${selected === e.id ? 'selected' : ''}>${IW.escapeHtml(e.name)}</option>`;
    const modal = IW.modal({
      eyebrow: pin ? 'A marker in the world' : 'Pin a place',
      title: pin ? 'Edit marker' : 'Place a marker',
      subtitle: pin ? 'Change what this pin points to, or give it a new note.' : 'Link the marker to a location from your codex, invent a new one, or leave it as a plain marker.',
      icon: 'mapPin',
      body: `<form id="pin-form" class="form-grid">
        <div class="field span-2">
          <label for="pin-target">Points to</label>
          <div class="select-wrap">
            <select class="select" id="pin-target">
              <option value="">A plain marker (no entry)</option>
              ${locations.length ? `<optgroup label="Locations">${locations.map((e) => option(e, currentTarget)).join('')}</optgroup>` : ''}
              ${others.length ? `<optgroup label="Other entries">${others.map((e) => option(e, currentTarget)).join('')}</optgroup>` : ''}
              <option value="__new">+ Create a new location…</option>
            </select>
            ${IW.icon('chevronDown', 14)}
          </div>
        </div>
        <div class="field span-2 hidden" id="pin-new-wrap">
          <label for="pin-new-name">New location name</label>
          <input class="input" id="pin-new-name" placeholder="The Drowned Chapel" maxlength="100">
        </div>
        <div class="field span-2">
          <label for="pin-label">Marker label</label>
          <input class="input" id="pin-label" value="${IW.escapeAttr(pin ? pin.label || '' : '')}" placeholder="${IW.escapeAttr(pin ? pinName(pin) : 'Shown on the map')}" maxlength="80">
        </div>
        <div class="field span-2">
          <label for="pin-note">Note <span class="faint" style="text-transform:none;letter-spacing:0">optional</span></label>
          <textarea class="textarea" id="pin-note" rows="2" placeholder="A detail only the map remembers.">${IW.escapeHtml(pin ? pin.note || '' : '')}</textarea>
        </div>
      </form>`,
      footer: `
        ${pin ? `<button class="btn btn-ghost" style="color:var(--danger)" data-delete-pin>${IW.icon('trash', 13)} Remove</button>` : ''}
        <span class="spacer"></span>
        <button class="btn btn-ghost" data-close>Cancel</button>
        <button class="btn btn-primary" type="submit" form="pin-form">${pin ? 'Save marker' : 'Place marker'}</button>`,
      onMount: ({ root, close }) => {
        const select = root.querySelector('#pin-target');
        const newWrap = root.querySelector('#pin-new-wrap');
        const newInput = root.querySelector('#pin-new-name');
        if (currentTarget) select.value = currentTarget;
        if (!currentTarget && pin && !pin.entityId) select.value = '__new' === select.value ? select.value : '';
        const syncNew = () => {
          const isNew = select.value === '__new';
          newWrap.classList.toggle('hidden', !isNew);
          if (isNew) setTimeout(() => newInput.focus(), 60);
        };
        select.addEventListener('change', syncNew);
        syncNew();
        const form = root.querySelector('#pin-form');
        form.addEventListener('submit', (ev) => {
          ev.preventDefault();
          let entityId = select.value;
          let entityName = '';
          if (entityId === '__new') {
            const name = newInput.value.trim();
            if (!name) { newInput.focus(); return; }
            const location = IW.newEntity('location', name);
            location.summary = root.querySelector('#pin-note').value.trim();
            b.entities.push(location);
            entityId = location.id;
            entityName = name;
          }
          if (entityId === '__new') entityId = '';
          const label = root.querySelector('#pin-label').value.trim();
          const note = root.querySelector('#pin-note').value.trim();
          const now = Date.now();
          if (pin) {
            pin.entityId = entityId || null;
            pin.label = label;
            pin.note = note;
            pin.x = x;
            pin.y = y;
          } else {
            const newPin = { id: IW.id('pin'), entityId: entityId || null, x, y, label, note };
            map.pins.push(newPin);
            atlas.selectedPinId = newPin.id;
          }
          map.updatedAt = now;
          IW.store.touch();
          close();
          renderMap();
          if (entityName) IW.bus.emit('entity:created', { entity: b.entities[b.entities.length - 1] });
          IW.toast(pin ? 'Marker updated.' : 'Marker placed.', 'success');
        });
        const del = root.querySelector('[data-delete-pin]');
        if (del) {
          del.addEventListener('click', () => {
            close();
            removePin(pin.id);
          });
        }
      },
    });
    void modal;
  }

  function addPinMode(on) {
    atlas.adding = on;
    const banner = document.getElementById('add-pin-banner');
    const viewport = document.getElementById('map-viewport');
    if (banner) banner.classList.toggle('hidden', !on);
    if (viewport) viewport.classList.toggle('adding', on);
    if (on) IW.toast('Click anywhere on the map to place a marker.', 'info');
  }

  /* ---------------- interactions ---------------- */
  function bindCanvas() {
    const viewport = document.getElementById('map-viewport');
    if (!viewport) return;
    viewport.addEventListener('wheel', (ev) => {
      ev.preventDefault();
      const rect = viewport.getBoundingClientRect();
      zoomAt(ev.clientX - rect.left, ev.clientY - rect.top, Math.exp(-ev.deltaY * 0.0014));
    }, { passive: false });

    let addCandidate = null;
    viewport.addEventListener('pointerdown', (ev) => {
      if (ev.button != null && ev.button !== 0) return;
      if (ev.target.closest('.map-pin')) return;
      if (atlas.adding) {
        const rect = viewport.getBoundingClientRect();
        addCandidate = {
          x: Math.max(0.005, Math.min(0.995, (ev.clientX - rect.left - atlas.view.tx) / atlas.view.k / WORLD_W)),
          y: Math.max(0.005, Math.min(0.995, (ev.clientY - rect.top - atlas.view.ty) / atlas.view.k / WORLD_H)),
          startX: ev.clientX, startY: ev.clientY,
        };
        return;
      }
      atlas.panning = { x: ev.clientX, y: ev.clientY, tx: atlas.view.tx, ty: atlas.view.ty };
      atlas.moved = false;
      viewport.classList.add('panning');
      try { viewport.setPointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
    });

    viewport.addEventListener('pointermove', (ev) => {
      if (atlas.draggingPin) { updatePinDrag(ev); return; }
      if (addCandidate && Math.abs(ev.clientX - addCandidate.startX) + Math.abs(ev.clientY - addCandidate.startY) > 4) {
        addCandidate = null;
        return;
      }
      if (!atlas.panning) return;
      const dx = ev.clientX - atlas.panning.x;
      const dy = ev.clientY - atlas.panning.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) atlas.moved = true;
      atlas.view.tx = atlas.panning.tx + dx;
      atlas.view.ty = atlas.panning.ty + dy;
      applyTransform();
    });

    viewport.addEventListener('pointerup', (ev) => {
      if (atlas.draggingPin) { endPinDrag(ev); return; }
      if (addCandidate) {
        const candidate = addCandidate;
        addCandidate = null;
        if (atlas.adding) {
          atlas.adding = false;
          const banner = document.getElementById('add-pin-banner');
          if (banner) banner.classList.add('hidden');
          viewport.classList.remove('adding');
          openPinModal(null, candidate);
        }
        try { viewport.releasePointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
        return;
      }
      atlas.panning = null;
      viewport.classList.remove('panning');
      try { viewport.releasePointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
    });
    viewport.addEventListener('pointercancel', (ev) => {
      atlas.draggingPin = null;
      atlas.panning = null;
      addCandidate = null;
      viewport.classList.remove('panning');
      try { viewport.releasePointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
    });
  }

  /* ---------------- mount ---------------- */
  IW.views = IW.views || {};

  IW.views.atlas = {
    mount(host) {
      atlas.host = host;
      atlas.alive = true;
      if (!maps().some((m) => m.id === atlas.activeMapId)) atlas.activeMapId = maps().length ? maps()[0].id : null;
      atlas.selectedPinId = null;
      host.innerHTML = `<div class="view atlas-view">
        <aside class="atlas-side">
          <div class="atlas-side-head">
            <div><h2>Atlas</h2><p id="atlas-count">0 maps</p></div>
            <button class="icon-btn" data-add-map title="Create a map" aria-label="Create a map">${IW.icon('plus', 15)}</button>
          </div>
          <div class="map-list" id="map-list"></div>
          <div class="pins-head"><span>Markers</span><span class="count-badge" id="pin-count">0</span></div>
          <div class="pin-list" id="pin-list"></div>
          <div class="atlas-side-foot">${IW.icon('info', 12)} Drag a pin to move it, or click it to open the entry.</div>
        </aside>
        <div class="atlas-main" id="atlas-main">
          <div class="map-viewport" id="map-viewport">
            <div class="map-world" id="map-world" style="width:${WORLD_W}px;height:${WORLD_H}px">
              <img id="map-image" alt="Map illustration" draggable="false">
              <div class="map-blank-label" id="map-blank">An uncharted land<span>No image yet</span></div>
              <div class="map-pins" id="map-pins"></div>
            </div>
          </div>
          <div class="atlas-hud" id="atlas-hud"><strong id="hud-name">—</strong><span id="hud-sub"></span></div>
          <div class="atlas-actions" id="atlas-actions">
            <button class="btn btn-primary" data-add-pin>${IW.icon('mapPin', 14)} <span>Add pin</span></button>
            <button class="icon-btn" data-map-menu title="Map options" aria-label="Map options">${IW.icon('moreVertical', 15)}</button>
          </div>
          <div class="glass-panel atlas-zoom" id="atlas-zoom">
            <button class="icon-btn" data-azoom="in" title="Zoom in" aria-label="Zoom in">${IW.icon('zoomIn', 16)}</button>
            <button class="icon-btn" data-azoom="out" title="Zoom out" aria-label="Zoom out">${IW.icon('zoomOut', 16)}</button>
            <div class="zoom-sep"></div>
            <button class="icon-btn" data-azoom="fit" title="Fit to screen" aria-label="Fit to screen">${IW.icon('maximize', 15)}</button>
          </div>
          <div class="atlas-hint" id="atlas-hint">Scroll to zoom · drag to pan · drag pins to move</div>
          <div class="add-pin-banner hidden" id="add-pin-banner">
            ${IW.icon('mapPin', 14)} Placing a marker — click the map
            <button class="link-btn" data-cancel-addpin style="margin-left:4px">Cancel</button>
          </div>
          <div class="atlas-empty hidden" id="atlas-empty">
            <div class="empty-icon">${IW.icon('compass', 28)}</div>
            <h3>No maps charted yet</h3>
            <p>Upload an illustrated map or begin with a stretch of blank parchment. Pins will keep your places anchored.</p>
            <button class="btn btn-primary" data-add-map-empty>${IW.icon('plus', 14)} Create a map</button>
          </div>
        </div>
      </div>`;

      host.querySelectorAll('[data-add-map]').forEach((b) => b.addEventListener('click', addMapModal));
      const emptyBtn = host.querySelector('[data-add-map-empty]');
      if (emptyBtn) emptyBtn.addEventListener('click', addMapModal);
      host.querySelector('[data-add-pin]').addEventListener('click', () => {
        if (!activeMap()) return;
        addPinMode(!atlas.adding);
      });
      host.querySelector('[data-cancel-addpin]').addEventListener('click', () => addPinMode(false));
      host.querySelector('[data-map-menu]').addEventListener('click', (ev) => mapMenu(ev.currentTarget));
      host.querySelectorAll('[data-azoom]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const viewport = document.getElementById('map-viewport');
          const rect = viewport.getBoundingClientRect();
          if (btn.dataset.azoom === 'in') zoomAt(rect.width / 2, rect.height / 2, 1.25);
          else if (btn.dataset.azoom === 'out') zoomAt(rect.width / 2, rect.height / 2, 0.8);
          else fit();
        });
      });
      bindCanvas();
      atlas.view = { k: 1, tx: 0, ty: 0 };
      atlas.fitted = false;
      renderMap();
      requestAnimationFrame(() => fit());

      atlas.unsubs.push(IW.bus.on('escape', () => {
        if (atlas.adding) addPinMode(false);
      }));
      const refresh = IW.debounce(() => {
        if (!atlas.alive || atlas.draggingPin) return;
        renderMap();
      }, 180);
      atlas.unsubs.push(IW.bus.on('entity:changed', refresh));
      atlas.unsubs.push(IW.bus.on('entity:deleted', refresh));
      atlas.unsubs.push(IW.bus.on('relations:changed', refresh));
      atlas.unsubs.push(IW.bus.on('inspector:closed', refresh));

      const onResize = IW.debounce(() => {
        if (!atlas.alive) return;
        if (!atlas.fitted) fit();
      }, 180);
      window.addEventListener('resize', onResize);
      atlas._onResize = onResize;
    },
    unmount() {
      atlas.alive = false;
      atlas.unsubs.forEach((off) => off && off());
      atlas.unsubs = [];
      if (atlas._onResize) window.removeEventListener('resize', atlas._onResize);
      atlas.draggingPin = null;
      atlas.panning = null;
      atlas.host = null;
    },
  };
})();
