/* Inkwood — the family tree */
(function () {
  'use strict';
  const IW = window.IW;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const NODE_R = 42;
  const NODE_W = 156;
  const ROW_H = 268;
  const SPOUSE_GAP = 40;
  const UNIT_GAP = 58;

  const tree = {
    host: null,
    svg: null,
    viewport: null,
    layers: {},
    clipDefs: null,
    nodes: [],
    units: [],
    members: [],
    outsiders: [],
    parentRels: [],
    spouseRels: [],
    generations: 0,
    view: { k: 1, tx: 0, ty: 0 },
    panning: null,
    moved: false,
    alive: false,
    fitted: false,
    unsubs: [],
  };

  function book() { return IW.app.book; }
  function characters() { return book() ? book().entities.filter((e) => e.type === 'character') : []; }

  function svgEl(tag, attrs) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) Object.keys(attrs).forEach((k) => node.setAttribute(k, attrs[k]));
    return node;
  }
  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
  function shortName(name) { return name.length > 24 ? name.slice(0, 22) + '…' : name; }
  function roleOf(entity) {
    const role = (entity.fields && entity.fields.role) || '';
    return role.length > 30 ? role.slice(0, 28) + '…' : role;
  }

  function computeLayout() {
    const chars = characters();
    const byId = new Map(chars.map((c) => [c.id, c]));
    const rels = book() ? book().relations : [];
    const parentRels = rels.filter((r) => r.kind === 'parent' && byId.has(r.from) && byId.has(r.to));
    const spouseRels = rels.filter((r) => r.kind === 'spouse' && byId.has(r.from) && byId.has(r.to));
    const involved = new Set();
    parentRels.forEach((r) => { involved.add(r.from); involved.add(r.to); });
    spouseRels.forEach((r) => { involved.add(r.from); involved.add(r.to); });
    const members = chars.filter((c) => involved.has(c.id));
    const outsiders = chars.filter((c) => !involved.has(c.id));

    const gen = new Map(members.map((c) => [c.id, 0]));
    const maxIter = Math.min(80, members.length * 2 + 5);
    for (let iter = 0; iter < maxIter; iter++) {
      let changed = false;
      spouseRels.forEach((r) => {
        if (!gen.has(r.from) || !gen.has(r.to)) return;
        const g = Math.max(gen.get(r.from), gen.get(r.to));
        if (gen.get(r.from) !== g) { gen.set(r.from, g); changed = true; }
        if (gen.get(r.to) !== g) { gen.set(r.to, g); changed = true; }
      });
      parentRels.forEach((r) => {
        if (!gen.has(r.from) || !gen.has(r.to)) return;
        const need = gen.get(r.from) + 1;
        if (gen.get(r.to) < need) { gen.set(r.to, need); changed = true; }
      });
      if (!changed) break;
    }

    // Couple units
    const paired = new Set();
    const units = [];
    spouseRels.forEach((r) => {
      if (paired.has(r.from) || paired.has(r.to)) return;
      paired.add(r.from); paired.add(r.to);
      units.push({ ids: [r.from, r.to], gen: gen.get(r.from), members: [] });
    });
    members.forEach((c) => {
      if (paired.has(c.id)) return;
      units.push({ ids: [c.id], gen: gen.get(c.id), members: [] });
    });
    units.forEach((u) => { u.members = u.ids.map((id) => byId.get(id)).filter(Boolean); });

    const unitOf = new Map();
    units.forEach((u) => u.ids.forEach((id) => unitOf.set(id, u)));

    const minGen = units.length ? Math.min(...units.map((u) => u.gen)) : 0;
    const maxGen = units.length ? Math.max(...units.map((u) => u.gen)) : 0;
    units.forEach((u) => { u.gen -= minGen; });

    const byGen = new Map();
    units.forEach((u) => {
      if (!byGen.has(u.gen)) byGen.set(u.gen, []);
      byGen.get(u.gen).push(u);
    });

    const nodePos = new Map();
    const sortedGens = Array.from(byGen.keys()).sort((a, b) => a - b);
    sortedGens.forEach((g) => {
      const list = byGen.get(g);
      list.forEach((u) => {
        const anchors = [];
        u.ids.forEach((id) => {
          parentRels.forEach((r) => {
            if (r.to !== id) return;
            const pu = unitOf.get(r.from);
            if (pu && pu.x != null && pu.gen < g) anchors.push(pu.x);
          });
        });
        u.bary = anchors.length ? anchors.reduce((a, b) => a + b, 0) / anchors.length : null;
        u.sortKey = u.members.map((m) => m.name).join(' ');
      });
      list.sort((a, b) => {
        if (a.bary != null && b.bary != null) return a.bary - b.bary;
        if (a.bary != null) return -1;
        if (b.bary != null) return 1;
        return a.sortKey.localeCompare(b.sortKey);
      });
      const widths = list.map((u) => (u.ids.length === 2 ? NODE_W * 2 + SPOUSE_GAP : NODE_W));
      const total = widths.reduce((a, b) => a + b, 0) + UNIT_GAP * Math.max(0, list.length - 1);
      let x = -total / 2;
      list.forEach((u, i) => {
        const width = widths[i];
        u.x = x + width / 2;
        u.width = width;
        const y = g * ROW_H;
        if (u.ids.length === 2) {
          const offset = NODE_W / 2 + SPOUSE_GAP / 2;
          nodePos.set(u.ids[0], { x: u.x - offset, y, gen: g });
          nodePos.set(u.ids[1], { x: u.x + offset, y, gen: g });
        } else {
          nodePos.set(u.ids[0], { x: u.x, y, gen: g });
        }
        x += width + UNIT_GAP;
      });
    });

    const nodes = members.map((entity) => {
      const pos = nodePos.get(entity.id) || { x: 0, y: 0, gen: 0 };
      return { id: entity.id, entity, x: pos.x, y: pos.y, gen: pos.gen, el: null };
    });
    const nodeById = new Map(nodes.map((n) => [n.id, n]));

    // Links
    const spouseLinks = spouseRels.map((r) => ({ a: nodeById.get(r.from), b: nodeById.get(r.to) })).filter((l) => l.a && l.b);
    const parentPaths = [];
    parentRels.forEach((r) => {
      const child = nodeById.get(r.to);
      const p = nodeById.get(r.from);
      if (!child || !p) return;
      parentPaths.push({ parent: p, child });
    });

    return {
      parentRels, spouseRels, members, outsiders, nodes, nodeById, units,
      gens: sortedGens.length ? Math.max(...sortedGens) + 1 : 0,
      spouseLinks, parentPaths,
    };
  }

  function buildTree(opts) {
    opts = opts || {};
    const layout = computeLayout();
    tree.parentRels = layout.parentRels;
    tree.spouseRels = layout.spouseRels;
    tree.members = layout.members;
    tree.outsiders = layout.outsiders;
    tree.nodes = layout.nodes;
    tree.units = layout.units;
    tree.generations = layout.gens;

    const linksLayer = tree.layers.links;
    const nodesLayer = tree.layers.nodes;
    linksLayer.innerHTML = '';
    nodesLayer.innerHTML = '';
    tree.clipDefs.innerHTML = '';

    // Spouse links
    layout.spouseLinks.forEach(({ a, b }) => {
      const line = svgEl('line', {
        class: 'tree-link spouse',
        x1: Math.min(a.x, b.x) + NODE_R + 2,
        y1: a.y,
        x2: Math.max(a.x, b.x) - NODE_R - 2,
        y2: b.y,
      });
      linksLayer.appendChild(line);
      const knot = svgEl('circle', { class: 'tree-spouse-knot', cx: (a.x + b.x) / 2, cy: a.y, r: 3.2 });
      linksLayer.appendChild(knot);
    });

    // Parent-child links, grouped by parent union + child
    const groups = new Map();
    layout.parentPaths.forEach(({ parent, child }) => {
      const parentIds = layout.parentRels.filter((r) => r.to === child.id).map((r) => r.from).sort();
      const key = child.id + '|' + parentIds.join(',');
      if (!groups.has(key)) groups.set(key, { child, parents: [], ids: parentIds });
      const group = groups.get(key);
      if (!group.parents.some((p) => p.id === parent.id)) group.parents.push(parent);
    });
    groups.forEach((group) => {
      const child = group.child;
      const parents = group.parents;
      const parentGen = Math.min(...parents.map((p) => p.gen));
      const anchorX = parents.reduce((sum, p) => sum + p.x, 0) / parents.length;
      const sameUnit = parents.length > 1 && (() => {
        const u = layout.units.find((unit) => unit.ids.includes(parents[0].id));
        return u && parents.every((p) => u.ids.includes(p.id));
      })();
      const ax = sameUnit ? (() => { const u = layout.units.find((unit) => unit.ids.includes(parents[0].id)); return u.x; })() : anchorX;
      const parentY = parents[0].y;
      const childTop = child.y - NODE_R - 10;
      const parentBottom = parentY + NODE_R;
      const busY = Math.round((parentBottom + childTop) / 2);
      const d = `M ${ax.toFixed(1)} ${parentBottom.toFixed(1)} L ${ax.toFixed(1)} ${busY} L ${child.x.toFixed(1)} ${busY} L ${child.x.toFixed(1)} ${childTop.toFixed(1)}`;
      const path = svgEl('path', { class: 'tree-link parent', d });
      linksLayer.appendChild(path);
      void parentGen;
    });

    // Nodes
    layout.nodes.forEach((n, index) => {
      const e = n.entity;
      const gEl = svgEl('g', { class: 'tree-node', transform: `translate(${n.x},${n.y})`, tabindex: '0', role: 'button', 'aria-label': e.name });
      gEl.style.setProperty('--person-color', IW.typeMeta('character').color);
      const shadow = svgEl('circle', { class: 'person-shadow', cy: 4, r: NODE_R });
      const ring = svgEl('circle', { class: 'person-ring', r: NODE_R });
      const inner = svgEl('circle', { class: 'person-inner', r: NODE_R - 7 });
      gEl.appendChild(shadow);
      gEl.appendChild(ring);
      gEl.appendChild(inner);
      if (e.avatar) {
        const clipId = 'treeclip-' + index + '-' + Date.now().toString(36);
        const clip = svgEl('clipPath', { id: clipId });
        clip.appendChild(svgEl('circle', { r: NODE_R - 2 }));
        tree.clipDefs.appendChild(clip);
        const img = svgEl('image', {
          href: e.avatar,
          x: -(NODE_R - 2), y: -(NODE_R - 2),
          width: (NODE_R - 2) * 2, height: (NODE_R - 2) * 2,
          'clip-path': `url(#${clipId})`,
          preserveAspectRatio: 'xMidYMid slice',
        });
        gEl.appendChild(img);
      } else {
        const initials = svgEl('text', { class: 'person-initials' });
        initials.textContent = IW.initials(e.name);
        gEl.appendChild(initials);
      }
      const name = svgEl('text', { class: 'person-name', y: NODE_R + 24 });
      name.textContent = shortName(e.name);
      gEl.appendChild(name);
      const role = svgEl('text', { class: 'person-role', y: NODE_R + 39 });
      role.textContent = roleOf(e);
      gEl.appendChild(role);
      n.el = gEl;
      gEl.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); });
      gEl.addEventListener('click', () => {
        if (Date.now() < (tree._suppressUntil || 0)) return;
        IW.inspector.open(e.id);
      });
      gEl.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); IW.inspector.open(e.id); } });
      nodesLayer.appendChild(gEl);
    });

    renderOutsiders();
    updatePanelCounts();
    const emptyEl = document.getElementById('tree-empty');
    if (emptyEl) emptyEl.classList.toggle('hidden', layout.members.length > 0);
    applyView();
    if (opts.fit !== false) requestAnimationFrame(() => fit());
    if (opts.keepView && !opts.fit) {
      // nodes changed but view should stay put
      applyView();
    }
  }

  function renderOutsiders() {
    const panel = document.getElementById('tree-outsiders');
    const list = document.getElementById('tree-outsiders-list');
    if (!panel || !list) return;
    if (!tree.outsiders.length) { panel.classList.add('hidden'); return; }
    panel.classList.remove('hidden');
    list.innerHTML = tree.outsiders.map((e) => `<button class="outsider-chip" data-outsider="${IW.escapeAttr(e.id)}" title="Open ${IW.escapeAttr(e.name)}"><span class="mini-dot"></span>${IW.escapeHtml(e.name)}</button>`).join('');
    list.querySelectorAll('[data-outsider]').forEach((btn) => {
      btn.addEventListener('click', () => IW.inspector.open(btn.dataset.outsider));
    });
  }

  function updatePanelCounts() {
    const el = document.getElementById('tree-counts');
    if (!el) return;
    if (!tree.members.length) { el.textContent = 'No family threads yet'; return; }
    el.textContent = `${tree.members.length} souls · ${tree.generations} ${IW.plural(tree.generations, 'generation')}`;
  }

  function applyView() {
    if (!tree.viewport) return;
    tree.viewport.setAttribute('transform', `translate(${tree.view.tx},${tree.view.ty}) scale(${tree.view.k})`);
  }

  function fit() {
    if (!tree.svg || !tree.nodes.length) return;
    const rect = tree.svg.getBoundingClientRect();
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    tree.nodes.forEach((n) => {
      minX = Math.min(minX, n.x - NODE_W / 2);
      maxX = Math.max(maxX, n.x + NODE_W / 2);
      minY = Math.min(minY, n.y - NODE_R - 20);
      maxY = Math.max(maxY, n.y + NODE_R + 54);
    });
    const bw = Math.max(80, maxX - minX);
    const bh = Math.max(80, maxY - minY);
    const padX = rect.width > 1000 ? 250 : 120;
    const padY = 140;
    const k = clamp(Math.min((rect.width - padX * 2) / bw, (rect.height - padY * 2) / bh), 0.24, 1.35);
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    tree.view.k = k;
    tree.view.tx = rect.width / 2 - cx * k + (rect.width > 1000 ? 90 : 0);
    tree.view.ty = rect.height / 2 - cy * k + 10;
    tree.fitted = true;
    applyView();
  }

  function zoomAt(px, py, factor) {
    const v = tree.view;
    const k = clamp(v.k * factor, 0.2, 2.6);
    const wx = (px - v.tx) / v.k;
    const wy = (py - v.ty) / v.k;
    v.k = k;
    v.tx = px - wx * k;
    v.ty = py - wy * k;
    applyView();
  }

  function bindCanvas() {
    const svg = tree.svg;
    svg.addEventListener('wheel', (ev) => {
      ev.preventDefault();
      const rect = svg.getBoundingClientRect();
      zoomAt(ev.clientX - rect.left, ev.clientY - rect.top, Math.exp(-ev.deltaY * 0.0014));
    }, { passive: false });
    svg.addEventListener('pointerdown', (ev) => {
      if (ev.button != null && ev.button !== 0) return;
      if (ev.target.closest && ev.target.closest('.tree-node')) return;
      tree.panning = { x: ev.clientX, y: ev.clientY, tx: tree.view.tx, ty: tree.view.ty };
      tree.moved = false;
      svg.classList.add('panning');
      try { svg.setPointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
    });
    svg.addEventListener('pointermove', (ev) => {
      if (!tree.panning) return;
      const dx = ev.clientX - tree.panning.x;
      const dy = ev.clientY - tree.panning.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) {
        tree.moved = true;
        tree._suppressUntil = Date.now() + 250;
      }
      tree.view.tx = tree.panning.tx + dx;
      tree.view.ty = tree.panning.ty + dy;
      applyView();
    });
    const end = (ev) => {
      tree.panning = null;
      svg.classList.remove('panning');
      try { svg.releasePointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
    };
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);
  }

  function openLinkModal() {
    const chars = characters();
    if (chars.length < 2) {
      IW.toast('Add at least two characters to make a connection.', 'error');
      return;
    }
    const options = (selected) => chars.map((c) => `<option value="${IW.escapeAttr(c.id)}" ${c.id === selected ? 'selected' : ''}>${IW.escapeHtml(c.name)}</option>`).join('');
    IW.modal({
      eyebrow: 'Twist the thread',
      title: 'Link two people',
      subtitle: 'Parent and spouse connections place people in the tree. Siblings sit together through their shared parents.',
      icon: 'family',
      body: `<form id="link-form" class="form-grid">
        <div class="field span-2"><label for="link-from">First person</label><div class="select-wrap"><select class="select" id="link-from">${options()}</select>${IW.icon('chevronDown', 14)}</div></div>
        <div class="field span-2"><label for="link-kind">Their connection</label><div class="select-wrap"><select class="select" id="link-kind">
          <option value="parent">is the parent of</option>
          <option value="spouse">is married to</option>
          <option value="sibling">is a sibling of</option>
          <option value="mentor">is the mentor of</option>
          <option value="ally">is allied with</option>
          <option value="rival">is a rival of</option>
          <option value="enemy">is an enemy of</option>
        </select>${IW.icon('chevronDown', 14)}</div></div>
        <div class="field span-2"><label for="link-to">Second person</label><div class="select-wrap"><select class="select" id="link-to">${options(chars[1] && chars[1].id)}</select>${IW.icon('chevronDown', 14)}</div></div>
        <p class="form-hint span-2" style="margin:0">Only parent and spouse connections appear in the tree itself. Every connection appears in the world graph.</p>
      </form>`,
      footer: `<button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" type="submit" form="link-form">${IW.icon('link', 14)} Connect</button>`,
      onMount: ({ root, close }) => {
        root.querySelector('#link-form').addEventListener('submit', (ev) => {
          ev.preventDefault();
          const from = root.querySelector('#link-from').value;
          const to = root.querySelector('#link-to').value;
          const kind = root.querySelector('#link-kind').value;
          if (from === to) { IW.toast('A person cannot be related to themselves.', 'error'); return; }
          const b = book();
          const duplicate = b.relations.some((r) => r.kind === kind && ((r.from === from && r.to === to) || (['spouse', 'sibling', 'ally', 'rival', 'enemy'].includes(kind) && r.from === to && r.to === from)));
          if (duplicate) { IW.toast('That connection already exists.', 'error'); return; }
          b.relations.push({ id: IW.id('rel'), from, to, kind, label: '' });
          IW.store.touch();
          close();
          IW.bus.emit('relations:changed');
          buildTree({ fit: true });
          IW.toast('Connection made.', 'success');
        });
      },
    });
  }

  IW.views = IW.views || {};

  IW.views.tree = {
    mount(host) {
      tree.host = host;
      tree.alive = true;
      host.innerHTML = `<div class="view canvas-view tree-view">
        <svg class="canvas-svg" id="tree-svg" role="application" aria-label="Family tree">
          <defs></defs>
          <g class="tree-viewport">
            <g class="tree-links"></g>
            <g class="tree-nodes"></g>
          </g>
        </svg>
        <div class="canvas-vignette"></div>
        <aside class="glass-panel tree-panel">
          <h2>Family tree</h2>
          <p id="tree-counts">No family threads yet</p>
          <div class="tree-panel-actions">
            <button class="btn btn-outline" data-tree-add>${IW.icon('plus', 12)} Character</button>
            <button class="btn btn-primary" data-tree-link>${IW.icon('link', 12)} Link people</button>
          </div>
        </aside>
        <div class="glass-panel tree-zoom">
          <button class="icon-btn" data-tzoom="in" title="Zoom in" aria-label="Zoom in">${IW.icon('zoomIn', 16)}</button>
          <button class="icon-btn" data-tzoom="out" title="Zoom out" aria-label="Zoom out">${IW.icon('zoomOut', 16)}</button>
          <div class="zoom-sep"></div>
          <button class="icon-btn" data-tzoom="fit" title="Fit to screen" aria-label="Fit to screen">${IW.icon('maximize', 15)}</button>
        </div>
        <div class="tree-hint">${IW.icon('info', 12)} Drag to pan · scroll to zoom · click a portrait to edit</div>
        <div class="tree-outsiders hidden" id="tree-outsiders">
          <div class="tree-outsiders-head"><span>Outside the tree</span><span class="count-badge" id="tree-outsiders-count"></span></div>
          <div class="tree-outsiders-list" id="tree-outsiders-list"></div>
        </div>
        <div class="tree-empty hidden" id="tree-empty">
          <div class="empty-icon">${IW.icon('family', 26)}</div>
          <h3>No family threads yet</h3>
          <p>Add characters and link them as parents, spouses, or siblings. The tree will grow from there.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">
            <button class="btn btn-primary" data-tree-add-empty>${IW.icon('plus', 14)} Add a character</button>
            <button class="btn btn-outline" data-tree-link-empty>${IW.icon('link', 14)} Link people</button>
          </div>
        </div>
      </div>`;

      tree.svg = document.getElementById('tree-svg');
      tree.viewport = tree.svg.querySelector('.tree-viewport');
      tree.clipDefs = tree.svg.querySelector('defs');
      tree.layers = {
        links: tree.svg.querySelector('.tree-links'),
        nodes: tree.svg.querySelector('.tree-nodes'),
      };
      tree.view = { k: 1, tx: 0, ty: 0 };
      tree.fitted = false;

      host.querySelector('[data-tree-add]').addEventListener('click', () => IW.inspector.create('character'));
      host.querySelector('[data-tree-add-empty]').addEventListener('click', () => IW.inspector.create('character'));
      host.querySelector('[data-tree-link]').addEventListener('click', openLinkModal);
      host.querySelector('[data-tree-link-empty]').addEventListener('click', openLinkModal);
      host.querySelectorAll('[data-tzoom]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const rect = tree.svg.getBoundingClientRect();
          if (btn.dataset.tzoom === 'in') zoomAt(rect.width / 2, rect.height / 2, 1.22);
          else if (btn.dataset.tzoom === 'out') zoomAt(rect.width / 2, rect.height / 2, 0.82);
          else fit();
        });
      });
      bindCanvas();
      buildTree({ fit: true });
      const outsidersCount = document.getElementById('tree-outsiders-count');
      if (outsidersCount) outsidersCount.textContent = tree.outsiders.length;
      // Keep the outsiders count in sync on rebuilds
      const syncOutsidersCount = () => {
        const badge = document.getElementById('tree-outsiders-count');
        if (badge) badge.textContent = tree.outsiders.length;
      };
      tree._syncOutsiders = syncOutsidersCount;

      const rebuild = IW.debounce((fitView) => {
        if (!tree.alive) return;
        buildTree({ fit: !!fitView });
        syncOutsidersCount();
      }, 80);
      tree.unsubs.push(IW.bus.on('entity:created', () => rebuild(false)));
      tree.unsubs.push(IW.bus.on('entity:deleted', () => rebuild(true)));
      tree.unsubs.push(IW.bus.on('relations:changed', () => rebuild(true)));
      tree.unsubs.push(IW.bus.on('inspector:closed', () => rebuild(false)));
      tree.unsubs.push(IW.bus.on('entity:changed', (payload) => {
        if (!payload || !payload.entity) return;
        // Cheap live update of a portrait's name while the inspector is open.
        tree.nodes.forEach((n) => {
          if (n.id !== payload.entity.id || !n.el) return;
          const text = n.el.querySelector('.person-name');
          if (text) text.textContent = shortName(payload.entity.name || 'Unnamed');
        });
      }));

      const onResize = IW.debounce(() => { if (tree.alive && !tree.fitted) fit(); }, 180);
      window.addEventListener('resize', onResize);
      tree._onResize = onResize;
      syncOutsidersCount();
    },
    unmount() {
      tree.alive = false;
      tree.unsubs.forEach((off) => off && off());
      tree.unsubs = [];
      if (tree._onResize) window.removeEventListener('resize', tree._onResize);
      tree.nodes = [];
      tree.svg = null;
      tree.viewport = null;
      tree.host = null;
    },
  };
})();
