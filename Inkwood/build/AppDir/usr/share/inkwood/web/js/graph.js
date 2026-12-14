/* Inkwood — the world graph */
(function () {
  'use strict';
  const IW = window.IW;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const hiddenTypes = new Set();
  const graph = {
    host: null,
    svg: null,
    viewport: null,
    layers: {},
    nodes: [],
    links: [],
    selectedId: null,
    hoverId: null,
    query: '',
    view: { k: 1, tx: 0, ty: 0 },
    alpha: 0,
    running: false,
    raf: null,
    dragging: null,
    panning: null,
    dragMoved: false,
    alive: false,
    fittedOnce: false,
    unsubs: [],
  };

  const IDEAL = {
    parent: 176, spouse: 150, sibling: 164, mentor: 188, ally: 180, rival: 198,
    enemy: 208, member: 166, located: 180, bond: 168, custom: 176,
  };

  function book() { return IW.app.book; }
  function entities() { return book() ? book().entities : []; }
  function relations() { return book() ? book().relations : []; }

  function el(tag, attrs) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) Object.keys(attrs).forEach((k) => node.setAttribute(k, attrs[k]));
    return node;
  }

  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

  function hashPos(entity, index) {
    const h = IW.hashString(entity.id || entity.name || String(index));
    const angle = (h % 360) * (Math.PI / 180);
    const radius = 210 + ((h >> 3) % 120);
    return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
  }

  function degreeOf(id) {
    return relations().reduce((sum, r) => sum + (r.from === id || r.to === id ? 1 : 0), 0);
  }

  function searchMatch(e) {
    if (!graph.query) return true;
    const hay = [e.name, e.summary, (e.tags || []).join(' '), Object.values(e.fields || {}).join(' ')].join(' ').toLowerCase();
    return hay.includes(graph.query);
  }

  function nodeRadius(e) {
    const degree = degreeOf(e.id);
    return 16 + Math.min(10, degree * 2.1) + (e.type === 'character' ? 2 : 0);
  }

  /* ---------------- physics ---------------- */
  function physics(alpha) {
    const nodes = graph.nodes;
    const links = graph.links;
    // Pairwise repulsion + collision
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 0.01) {
          dx = (Math.random() - 0.5) * 2;
          dy = (Math.random() - 0.5) * 2;
          dist = Math.sqrt(dx * dx + dy * dy);
        }
        const ux = dx / dist;
        const uy = dy / dist;
        const minDist = a.r + b.r + 26;
        if (dist < minDist) {
          const push = (minDist - dist) * 0.34 * (0.3 + alpha);
          a.vx -= ux * push; a.vy -= uy * push;
          b.vx += ux * push; b.vy += uy * push;
        }
        // Give names room: nudge nodes apart sideways when their labels share a row.
        const labelDy = Math.abs((a.y + a.r) - (b.y + b.r));
        if (labelDy < 20 && Math.abs(dx) < (a.labelW + b.labelW) / 2 + 10) {
          const span = (a.labelW + b.labelW) / 2 + 10;
          const pushX = (span - Math.abs(dx)) * 0.12 * alpha;
          const sign = dx >= 0 ? 1 : -1;
          a.vx -= sign * pushX;
          b.vx += sign * pushX;
        }
        const force = (5200 * alpha) / (dist * dist + 1200);
        a.vx -= ux * force; a.vy -= uy * force;
        b.vx += ux * force; b.vy += uy * force;
      }
    }
    // Springs
    links.forEach((link) => {
      const dx = link.target.x - link.source.x;
      const dy = link.target.y - link.source.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 0.01;
      const force = (dist - link.ideal) * 0.035 * alpha;
      const ux = dx / dist;
      const uy = dy / dist;
      link.source.vx += ux * force;
      link.source.vy += uy * force;
      link.target.vx -= ux * force;
      link.target.vy -= uy * force;
    });
    // Gravity toward origin
    nodes.forEach((n) => {
      n.vx -= n.x * 0.0065 * alpha;
      n.vy -= n.y * 0.0065 * alpha;
      if (n.fx != null) { n.x = n.fx; n.y = n.fy; n.vx = 0; n.vy = 0; }
    });
    // Integrate
    nodes.forEach((n) => {
      if (n.fx != null) return;
      n.vx *= 0.86;
      n.vy *= 0.86;
      const speed = Math.sqrt(n.vx * n.vx + n.vy * n.vy);
      if (speed > 30) { n.vx = (n.vx / speed) * 30; n.vy = (n.vy / speed) * 30; }
      n.x += n.vx;
      n.y += n.vy;
      if (Math.abs(n.x) > 2600) n.x = clamp(n.x, -2600, 2600);
      if (Math.abs(n.y) > 2600) n.y = clamp(n.y, -2600, 2600);
    });
  }

  function prewarm(iterations) {
    graph.alpha = 1;
    for (let i = 0; i < iterations; i++) {
      physics(graph.alpha);
      graph.alpha *= 0.986;
    }
    graph.nodes.forEach((n) => { n.vx = 0; n.vy = 0; });
    graph.alpha = 0.16;
  }

  /* ---------------- data & elements ---------------- */
  function syncFromBook(opts) {
    opts = opts || {};
    const existing = new Map(graph.nodes.map((n) => [n.id, n]));
    const saved = book().graphPositions || {};
    const fresh = [];
    entities().forEach((e, index) => {
      let node = existing.get(e.id);
      if (!node) {
        const savedPos = saved[e.id];
        const pos = savedPos && Number.isFinite(savedPos.x) && Number.isFinite(savedPos.y)
          ? savedPos
          : hashPos(e, index);
        node = {
          id: e.id, entity: e, x: pos.x, y: pos.y, vx: 0, vy: 0, fx: null, fy: null,
          r: nodeRadius(e), degree: degreeOf(e.id), el: null, core: null, halo: null, dot: null, text: null,
        };
      }
      node.entity = e;
      node.r = nodeRadius(e);
      node.degree = degreeOf(e.id);
      node.labelW = Math.min(160, Math.max(46, e.name.length * 5.9 + 14));
      fresh.push(node);
    });
    graph.nodes = fresh;
    const byId = new Map(graph.nodes.map((n) => [n.id, n]));
    graph.links = relations()
      .map((r) => {
        const source = byId.get(r.from);
        const target = byId.get(r.to);
        if (!source || !target) return null;
        return { id: r.id, kind: r.kind, label: r.label || '', source, target, ideal: IDEAL[r.kind] || 118, el: null, labelEl: null };
      })
      .filter(Boolean);
    if (graph.selectedId && !byId.has(graph.selectedId)) graph.selectedId = null;
    if (opts.prewarm) prewarm(opts.prewarm);
  }

  function buildDom() {
    const nodesLayer = graph.layers.nodes;
    const linksLayer = graph.layers.links;
    const labelsLayer = graph.layers.labels;
    nodesLayer.innerHTML = '';
    linksLayer.innerHTML = '';
    labelsLayer.innerHTML = '';
    graph.links.forEach((link) => {
      const meta = IW.relMeta(link.kind);
      const line = el('line', { class: 'glink ' + link.kind });
      line.style.stroke = meta.color;
      link.el = line;
      linksLayer.appendChild(line);
      if (link.label || link.kind === 'custom') {
        const label = el('text', { class: 'glink-label' });
        label.textContent = link.label || meta.label;
        link.labelEl = label;
        labelsLayer.appendChild(label);
      }
    });
    graph.nodes.forEach((node) => {
      const gEl = el('g', { class: 'gnode', tabindex: '0', role: 'button', 'aria-label': node.entity.name });
      gEl.style.setProperty('--node-color', IW.typeMeta(node.entity.type).color);
      const halo = el('circle', { class: 'node-halo', r: node.r * 2.5 });
      const core = el('circle', { class: 'node-core', r: node.r });
      const dot = el('circle', { class: 'node-dot', r: 2.4 });
      const text = el('text', { class: 'node-label', y: node.r + 17 });
      text.textContent = node.entity.name.length > 26 ? node.entity.name.slice(0, 24) + '…' : node.entity.name;
      gEl.appendChild(halo);
      gEl.appendChild(core);
      gEl.appendChild(dot);
      gEl.appendChild(text);
      node.el = gEl;
      node.halo = halo;
      node.core = core;
      node.dot = dot;
      node.text = text;
      const id = node.id;
      gEl.addEventListener('pointerdown', (ev) => startNodeDrag(ev, id));
      gEl.addEventListener('mouseenter', () => { graph.hoverId = id; applyFocus(); });
      gEl.addEventListener('mouseleave', () => { if (graph.hoverId === id) graph.hoverId = null; applyFocus(); });
      gEl.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); IW.inspector.open(id); } });
      nodesLayer.appendChild(gEl);
    });
    renderPositions();
    applyFocus();
    updateFilters();
    updateHeader();
    updateSelectedPanel();
  }

  function renderPositions() {
    graph.nodes.forEach((n) => {
      if (!n.el) return;
      n.el.setAttribute('transform', `translate(${n.x.toFixed(2)},${n.y.toFixed(2)})`);
    });
    graph.links.forEach((link) => {
      if (!link.el) return;
      link.el.setAttribute('x1', link.source.x.toFixed(2));
      link.el.setAttribute('y1', link.source.y.toFixed(2));
      link.el.setAttribute('x2', link.target.x.toFixed(2));
      link.el.setAttribute('y2', link.target.y.toFixed(2));
      if (link.labelEl) {
        const mx = (link.source.x + link.target.x) / 2;
        const my = (link.source.y + link.target.y) / 2;
        link.labelEl.setAttribute('x', mx.toFixed(2));
        link.labelEl.setAttribute('y', (my - 5).toFixed(2));
      }
    });
  }

  /* ---------------- focus / filters ---------------- */
  function neighbourSet(id) {
    const set = new Set([id]);
    graph.links.forEach((l) => {
      if (l.source.id === id) set.add(l.target.id);
      if (l.target.id === id) set.add(l.source.id);
    });
    return set;
  }

  function applyFocus() {
    const q = graph.query;
    const sel = graph.selectedId;
    const focusId = sel || graph.hoverId;
    const near = focusId ? neighbourSet(focusId) : null;
    const matching = q ? new Set(graph.nodes.filter((n) => searchMatch(n.entity)).map((n) => n.id)) : null;

    graph.nodes.forEach((n) => {
      if (!n.el) return;
      const hidden = hiddenTypes.has(n.entity.type);
      const isMatch = !q || (matching && matching.has(n.id));
      const nearFocus = !near || near.has(n.id);
      const dim = hidden ? false : (!isMatch || !nearFocus);
      n.el.classList.toggle('off', hidden);
      n.el.classList.toggle('dim', dim);
      n.el.classList.toggle('match', !!q && isMatch && !hidden);
      n.el.classList.toggle('selected', n.id === sel);
      n.el.classList.toggle('hovered', n.id === graph.hoverId);
      if (!n.el.classList.contains('dim') && sel === n.id && n.el.parentNode) n.el.parentNode.appendChild(n.el);
    });
    graph.links.forEach((l) => {
      if (!l.el) return;
      const hidden = hiddenTypes.has(l.source.entity.type) || hiddenTypes.has(l.target.entity.type);
      let dim = hidden ? false : false;
      if (!hidden && q) {
        const both = matching.has(l.source.id) && matching.has(l.target.id);
        dim = !both;
      }
      if (!hidden && near && !(near.has(l.source.id) && near.has(l.target.id))) dim = true;
      const focused = !hidden && focusId && (l.source.id === focusId || l.target.id === focusId);
      const bothMatch = !hidden && q && matching.has(l.source.id) && matching.has(l.target.id);
      l.el.classList.toggle('off', hidden);
      l.el.classList.toggle('dim', dim && !hidden);
      l.el.classList.toggle('focus', !!focused || !!bothMatch);
      if (l.labelEl) {
        const show = !hidden && (focused || bothMatch || (!focusId && !q && (l.kind === 'custom' || l.kind === 'bond')) || (graph.hoverId && focused));
        l.labelEl.classList.toggle('show', !!show);
        l.labelEl.classList.toggle('dim', dim && !hidden);
      }
    });
    updateLabelCulling();
  }

  // Hide name labels that would collide, keeping focused, hovered, and searched
  // entries readable. Learn a label on hover by focusing its node.
  function updateLabelCulling() {
    if (!graph.nodes.length) return;
    const focusId = graph.selectedId || graph.hoverId;
    const near = focusId ? neighbourSet(focusId) : null;
    const mustShow = new Set();
    if (near) near.forEach((id) => mustShow.add(id));
    if (graph.query) graph.nodes.forEach((n) => { if (searchMatch(n.entity)) mustShow.add(n.id); });
    const ordered = graph.nodes
      .filter((n) => n.el && n.text && !n.el.classList.contains('off'))
      .slice()
      .sort((a, b) => {
        const am = mustShow.has(a.id);
        const bm = mustShow.has(b.id);
        if (am !== bm) return am ? -1 : 1;
        if (a.id === graph.selectedId) return -1;
        if (b.id === graph.selectedId) return 1;
        return b.degree - a.degree;
      });
    const boxes = [];
    const circles = ordered.map((n) => ({ id: n.id, x: n.x, y: n.y, r: n.r + 7 }));
    ordered.forEach((n) => {
      const w = n.labelW || Math.max(46, n.entity.name.length * 5.9 + 14);
      const cy = n.y + n.r + 17;
      const box = { l: n.x - w / 2, r: n.x + w / 2, t: cy - 7.5, b: cy + 7.5 };
      const must = mustShow.has(n.id);
      const hitsLabel = boxes.some((p) => box.l < p.r + 4 && box.r > p.l - 4 && box.t < p.b + 2 && box.b > p.t - 2);
      const hitsNode = circles.some((c) => {
        if (c.id === n.id) return false;
        return c.x > box.l - 2 && c.x < box.r + 2 && c.y > box.t - 2 && c.y < box.b + 2;
      });
      const culled = !must && (hitsLabel || hitsNode);
      n.text.classList.toggle('culled', culled);
      if (!culled) boxes.push(box);
    });
  }

  function updateFilters() {
    const host = document.getElementById('graph-filters');
    if (!host) return;
    const counts = {};
    entities().forEach((e) => { counts[e.type] = (counts[e.type] || 0) + 1; });
    const chips = [
      `<button class="chip ${hiddenTypes.size === 0 ? 'active' : ''}" data-gtype="all" style="--chip-color:var(--accent)">All <span style="opacity:.55;font-size:9px">${entities().length}</span></button>`,
    ];
    IW.TYPE_ORDER.forEach((type) => {
      if (!counts[type]) return;
      const meta = IW.TYPES[type];
      chips.push(`<button class="chip ${hiddenTypes.has(type) ? 'off' : ''}" data-gtype="${type}" style="--chip-color:${meta.color}"><span class="dot"></span>${meta.plural} <span style="opacity:.5;font-size:9px">${counts[type]}</span></button>`);
    });
    host.innerHTML = chips.join('');
    host.querySelectorAll('[data-gtype]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const type = btn.dataset.gtype;
        if (type === 'all') hiddenTypes.clear();
        else if (hiddenTypes.has(type)) hiddenTypes.delete(type);
        else hiddenTypes.add(type);
        updateFilters();
        applyFocus();
      });
    });
  }

  function updateHeader() {
    const title = document.getElementById('graph-counts');
    if (title) title.textContent = `${entities().length} entries · ${relations().length} ${IW.plural(relations().length, 'connection')}`;
  }

  function updateSelectedPanel() {
    const host = document.getElementById('graph-selected');
    if (!host) return;
    if (!graph.selectedId) { host.innerHTML = ''; host.classList.remove('open'); return; }
    const e = IW.findEntity(book(), graph.selectedId);
    if (!e) { host.innerHTML = ''; host.classList.remove('open'); return; }
    const meta = IW.typeMeta(e.type);
    const relCount = IW.relationsFor(book(), e.id).length;
    host.classList.add('open');
    host.innerHTML = `
      <div class="graph-selected-head">
        <span class="dot" style="--chip-color:${meta.color}"></span>
        <strong>${IW.escapeHtml(e.name)}</strong>
        <button class="graph-selected-clear" data-clear-selected title="Clear selection" aria-label="Clear selection">${IW.icon('x', 12)}</button>
      </div>
      <div class="faint" style="font-size:8.5px;font-weight:650;letter-spacing:.1em;text-transform:uppercase;margin:2px 0 5px">${meta.label} · ${relCount} ${IW.plural(relCount, 'connection')}</div>
      <p class="graph-selected-summary">${IW.escapeHtml(e.summary || 'No summary yet.')}</p>
      <button class="btn btn-primary btn-sm btn-block" data-open-selected>${IW.icon('edit', 12)} Open entry</button>`;
    host.querySelector('[data-clear-selected]').addEventListener('click', () => selectNode(null));
    host.querySelector('[data-open-selected]').addEventListener('click', () => IW.inspector.open(e.id));
  }

  /* ---------------- view transform ---------------- */
  function applyView() {
    if (!graph.viewport) return;
    graph.viewport.setAttribute('transform', `translate(${graph.view.tx},${graph.view.ty}) scale(${graph.view.k})`);
  }

  function svgPoint(ev) {
    const rect = graph.svg.getBoundingClientRect();
    return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
  }

  function zoomAt(px, py, factor) {
    const v = graph.view;
    const k = clamp(v.k * factor, 0.18, 3.2);
    const wx = (px - v.tx) / v.k;
    const wy = (py - v.ty) / v.k;
    v.k = k;
    v.tx = px - wx * k;
    v.ty = py - wy * k;
    applyView();
  }

  function visibleNodes() {
    return graph.nodes.filter((n) => !hiddenTypes.has(n.entity.type) && (!graph.query || searchMatch(n.entity)));
  }

  function fit(list, bias) {
    const nodes = (list && list.length ? list : visibleNodes().length ? visibleNodes() : graph.nodes).filter((n) => n.el);
    if (!nodes.length || !graph.svg) return;
    const rect = graph.svg.getBoundingClientRect();
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    nodes.forEach((n) => {
      minX = Math.min(minX, n.x - n.r - 46);
      maxX = Math.max(maxX, n.x + n.r + 46);
      minY = Math.min(minY, n.y - n.r - 12);
      maxY = Math.max(maxY, n.y + n.r + 34);
    });
    const bw = Math.max(50, maxX - minX);
    const bh = Math.max(50, maxY - minY);
    const padX = rect.width > 900 ? 200 : 110;
    const padY = 120;
    const k = clamp(Math.min((rect.width - padX * 2) / bw, (rect.height - padY * 2) / bh), 0.22, 1.5);
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const biasX = bias === false ? 0 : (rect.width > 900 ? 70 : 0);
    graph.view.k = k;
    graph.view.tx = rect.width / 2 - cx * k + biasX;
    graph.view.ty = rect.height / 2 - cy * k;
    graph.fittedOnce = true;
    applyView();
  }

  /* ---------------- simulation loop ---------------- */
  function renderFrame() {
    renderPositions();
  }
  function startLoop() {
    if (graph.running || !graph.alive) return;
    graph.running = true;
    graph.raf = requestAnimationFrame(frame);
  }
  function frame() {
    if (!graph.alive) { graph.running = false; return; }
    if (!graph.running) return;
    physics(graph.alpha);
    graph.alpha *= 0.985;
    renderFrame();
    if (graph.alpha < 0.018 && !graph.dragging) {
      graph.alpha = 0;
      graph.running = false;
      graph.raf = null;
      updateLabelCulling();
      persistPositions();
      return;
    }
    graph.raf = requestAnimationFrame(frame);
  }
  function wake(amount) {
    if (!graph.alive) return;
    graph.alpha = Math.max(graph.alpha, amount == null ? 0.5 : amount);
    startLoop();
  }

  const persistPositions = IW.debounce(() => {
    const b = book();
    if (!b) return;
    const positions = {};
    graph.nodes.forEach((n) => { positions[n.id] = { x: Math.round(n.x), y: Math.round(n.y) }; });
    b.graphPositions = positions;
    IW.store.touch();
  }, 600);

  /* ---------------- interactions ---------------- */
  function selectNode(id) {
    if (graph.selectedId === id) { graph.selectedId = null; applyFocus(); updateSelectedPanel(); return; }
    graph.selectedId = id;
    applyFocus();
    updateSelectedPanel();
  }

  function startNodeDrag(ev, id) {
    if (ev.button != null && ev.button !== 0) return;
    ev.stopPropagation();
    ev.preventDefault();
    const node = graph.nodes.find((n) => n.id === id);
    if (!node) return;
    graph.dragging = node;
    graph.dragMoved = false;
    graph.dragStart = { x: ev.clientX, y: ev.clientY };
    node.fx = node.x;
    node.fy = node.y;
    node.el.classList.add('dragging');
    try { graph.svg.setPointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
    wake(0.55);
  }

  function pointToWorld(clientX, clientY) {
    const rect = graph.svg.getBoundingClientRect();
    return {
      x: (clientX - rect.left - graph.view.tx) / graph.view.k,
      y: (clientY - rect.top - graph.view.ty) / graph.view.k,
    };
  }

  function bindCanvas() {
    const svg = graph.svg;
    svg.addEventListener('wheel', (ev) => {
      ev.preventDefault();
      const p = svgPoint(ev);
      const factor = Math.exp(-ev.deltaY * 0.0014);
      zoomAt(p.x, p.y, factor);
    }, { passive: false });

    svg.addEventListener('pointerdown', (ev) => {
      if (ev.button != null && ev.button !== 0) return;
      if (ev.target.closest && ev.target.closest('.gnode')) return;
      graph.panning = { x: ev.clientX, y: ev.clientY, tx: graph.view.tx, ty: graph.view.ty };
      graph.dragMoved = false;
      svg.classList.add('panning');
      try { svg.setPointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
    });

    svg.addEventListener('pointermove', (ev) => {
      if (graph.dragging) {
        const p = pointToWorld(ev.clientX, ev.clientY);
        graph.dragging.fx = p.x;
        graph.dragging.fy = p.y;
        graph.dragging.x = p.x;
        graph.dragging.y = p.y;
        graph.alpha = Math.max(graph.alpha, 0.4);
        startLoop();
        renderPositions();
        if (Math.abs(ev.clientX - graph.dragStart.x) + Math.abs(ev.clientY - graph.dragStart.y) > 4) graph.dragMoved = true;
      } else if (graph.panning) {
        const dx = ev.clientX - graph.panning.x;
        const dy = ev.clientY - graph.panning.y;
        if (Math.abs(dx) + Math.abs(dy) > 4) graph.dragMoved = true;
        graph.view.tx = graph.panning.tx + dx;
        graph.view.ty = graph.panning.ty + dy;
        applyView();
      }
    });

    const endPointer = (ev) => {
      if (graph.dragging) {
        const node = graph.dragging;
        node.fx = null;
        node.fy = null;
        node.el.classList.remove('dragging');
        graph.dragging = null;
        persistPositions();
        if (!graph.dragMoved) {
          const now = Date.now();
          if (graph._lastTapId === node.id && now - graph._lastTapAt < 380) {
            graph._lastTapId = null;
            graph._lastTapAt = 0;
            IW.inspector.open(node.id);
          } else {
            graph._lastTapId = node.id;
            graph._lastTapAt = now;
            selectNode(node.id);
          }
        }
        wake(0.25);
      } else if (graph.panning) {
        graph.panning = null;
        svg.classList.remove('panning');
        if (!graph.dragMoved) selectNode(null);
      }
      try { svg.releasePointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
    };
    svg.addEventListener('pointerup', endPointer);
    svg.addEventListener('pointercancel', endPointer);

    svg.addEventListener('dblclick', (ev) => {
      if (ev.target.closest && ev.target.closest('.gnode')) return;
      fit();
    });
  }

  function reorderLayout() {
    graph.nodes.forEach((n, i) => {
      const pos = hashPos(n.entity, i);
      n.x = pos.x;
      n.y = pos.y;
      n.vx = 0;
      n.vy = 0;
    });
    prewarm(320);
    renderPositions();
    fit();
    updateLabelCulling();
    persistPositions();
    wake(0.2);
  }

  function rebuildAll(withPrewarm) {
    syncFromBook({ prewarm: withPrewarm ? 160 : 0 });
    buildDom();
    if (withPrewarm) fit();
    wake(0.4);
    updateFilters();
  }

  /* ---------------- mount ---------------- */
  IW.views = IW.views || {};

  IW.views.graph = {
    mount(host) {
      graph.host = host;
      graph.alive = true;
      graph.selectedId = null;
      graph.hoverId = null;
      graph.query = '';
      graph._lastTapId = null;
      graph._lastTapAt = 0;
      hiddenTypes.clear();
      host.innerHTML = `<div class="view canvas-view graph-view">
        <svg class="canvas-svg" id="graph-svg" role="application" aria-label="World relationship graph">
          <g class="gviewport">
            <g class="glinks"></g>
            <g class="glink-labels"></g>
            <g class="gnodes"></g>
          </g>
        </svg>
        <div class="canvas-vignette"></div>
        <aside class="glass-panel graph-panel">
          <div class="graph-panel-head">
            <div><h2>World graph</h2><p id="graph-counts">0 entries</p></div>
            <button class="icon-btn sm bare" data-graph-menu title="Graph options" aria-label="Graph options">${IW.icon('moreVertical', 15)}</button>
          </div>
          <div class="search-field">
            ${IW.icon('search', 14)}
            <input type="search" id="graph-search" placeholder="Find in the tangle…" aria-label="Search the graph" autocomplete="off">
          </div>
          <div class="graph-selected" id="graph-selected"></div>
        </aside>
        <div class="glass-panel graph-zoom">
          <button class="icon-btn" data-zoom="in" title="Zoom in" aria-label="Zoom in">${IW.icon('zoomIn', 16)}</button>
          <button class="icon-btn" data-zoom="out" title="Zoom out" aria-label="Zoom out">${IW.icon('zoomOut', 16)}</button>
          <div class="zoom-sep"></div>
          <button class="icon-btn" data-zoom="fit" title="Fit to screen" aria-label="Fit to screen">${IW.icon('maximize', 15)}</button>
        </div>
        <div class="graph-filters" id="graph-filters"></div>
        <div class="graph-hint">Scroll to zoom · drag to pan<br>Click to focus · double-click to open</div>
        <div class="graph-empty hidden" id="graph-empty">
          <h3>A world with no threads… yet</h3>
          <p>Add a few characters, places, and connections in the codex, and the graph will weave itself here.</p>
          <button class="btn btn-primary" data-empty-character>${IW.icon('plus', 14)} Add a character</button>
        </div>
      </div>`;

      graph.svg = document.getElementById('graph-svg');
      graph.viewport = graph.svg.querySelector('.gviewport');
      graph.layers = {
        links: graph.svg.querySelector('.glinks'),
        labels: graph.svg.querySelector('.glink-labels'),
        nodes: graph.svg.querySelector('.gnodes'),
      };
      graph.view = { k: 1, tx: 0, ty: 0 };
      graph.alpha = 0;
      graph.running = false;
      graph.raf = null;
      graph.dragging = null;
      graph.panning = null;
      graph.fittedOnce = false;

      syncFromBook({ prewarm: 300 });
      buildDom();
      bindCanvas();
      applyView();
      requestAnimationFrame(() => fit());
      wake(0.2);

      document.querySelector('[data-graph-menu]').addEventListener('click', (ev) => {
        IW.menu(ev.currentTarget, [
          { label: 'Fit to screen', icon: 'maximize', onClick: () => fit(), hint: 'F' },
          { label: 'Re-arrange the graph', icon: 'refresh', onClick: reorderLayout },
          { separator: true },
          { label: 'Save layout', icon: 'save', onClick: () => { persistPositions.flush(); IW.toast('Graph layout saved.', 'success'); } },
        ]);
      });
      document.querySelectorAll('[data-zoom]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const rect = graph.svg.getBoundingClientRect();
          if (btn.dataset.zoom === 'in') zoomAt(rect.width / 2, rect.height / 2, 1.25);
          else if (btn.dataset.zoom === 'out') zoomAt(rect.width / 2, rect.height / 2, 0.8);
          else fit();
        });
      });
      const search = document.getElementById('graph-search');
      const onSearch = IW.debounce(() => {
        graph.query = search.value.trim().toLowerCase();
        applyFocus();
        if (graph.query) {
          const matches = graph.nodes.filter((n) => searchMatch(n.entity));
          if (matches.length) fit(matches);
        }
      }, 140);
      search.addEventListener('input', onSearch);
      search.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          const matches = graph.nodes.filter((n) => searchMatch(n.entity));
          if (matches.length === 1) { selectNode(matches[0].id); fit(matches); }
        } else if (ev.key === 'Escape') {
          search.value = '';
          graph.query = '';
          applyFocus();
          search.blur();
        }
      });
      const empty = document.getElementById('graph-empty');
      if (empty) {
        empty.classList.toggle('hidden', entities().length > 0);
        empty.querySelector('[data-empty-character]').addEventListener('click', () => IW.inspector.create('character'));
      }
      updateFilters();
      updateHeader();

      const onResize = IW.debounce(() => {
        if (!graph.alive) return;
        if (!graph.fittedOnce) fit();
      }, 160);
      window.addEventListener('resize', onResize);
      graph._onResize = onResize;

      const rebuild = IW.debounce(() => {
        if (!graph.alive) return;
        rebuildAll(false);
        const emptyEl = document.getElementById('graph-empty');
        if (emptyEl) emptyEl.classList.toggle('hidden', entities().length > 0);
        wake(0.45);
      }, 60);

      graph.unsubs.push(IW.bus.on('entity:created', rebuild));
      graph.unsubs.push(IW.bus.on('entity:deleted', rebuild));
      graph.unsubs.push(IW.bus.on('relations:changed', rebuild));
      graph.unsubs.push(IW.bus.on('entity:changed', (payload) => {
        if (!payload || !payload.entity) return;
        const node = graph.nodes.find((n) => n.id === payload.entity.id);
        if (node && node.text) {
          const name = payload.entity.name || 'Unnamed';
          node.text.textContent = name.length > 26 ? name.slice(0, 24) + '…' : name;
          node.entity = payload.entity;
          node.el.setAttribute('aria-label', name);
        }
        if (graph.selectedId === (payload.entity && payload.entity.id)) updateSelectedPanel();
      }));
      graph.unsubs.push(IW.bus.on('inspector:closed', updateSelectedPanel));
      graph.unsubs.push(IW.bus.on('escape', () => {
        if (graph.selectedId) selectNode(null);
      }));
    },
    unmount() {
      graph.alive = false;
      if (graph.raf) cancelAnimationFrame(graph.raf);
      graph.raf = null;
      graph.running = false;
      graph.unsubs.forEach((off) => off && off());
      graph.unsubs = [];
      if (graph._onResize) window.removeEventListener('resize', graph._onResize);
      graph.nodes = [];
      graph.links = [];
      graph.svg = null;
      graph.viewport = null;
      graph.layers = {};
      graph.host = null;
    },
  };
})();
