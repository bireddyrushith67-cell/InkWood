/* Inkwood — atmosphere panel: palettes, accents, typography, finishing touches */
(function () {
  'use strict';
  const IW = window.IW;

  const SWATCHES = ['#e9b34f', '#ef8b9f', '#86c98f', '#62c2d8', '#a99cf5', '#e58a5c', '#e5735f', '#d9cbb5'];

  const panel = {
    el: null,
    unsub: null,
  };

  function settings() { return IW.store.settings; }
  function theme() { return IW.getTheme(settings().theme); }

  function effectiveAccents() {
    const s = settings();
    const t = theme();
    const a1 = s.accent || t.vars['--accent'];
    let a2 = t.vars['--accent-2'];
    if (s.accent) {
      a2 = s.accent2 || IW.mix(s.accent, '#ffffff', t.mode === 'light' ? 0.18 : 0.34);
    } else if (s.accent2) {
      a2 = s.accent2;
    }
    return { a1, a2 };
  }

  function rangePct(input) {
    const min = Number(input.min), max = Number(input.max), val = Number(input.value);
    return ((val - min) / (max - min)) * 100;
  }

  function sync() {
    if (!panel.el) return;
    const s = settings();
    const t = theme();
    const root = panel.el;
    root.querySelectorAll('[data-theme-pick]').forEach((card) => {
      card.classList.toggle('active', card.dataset.themePick === s.theme);
    });
    root.querySelectorAll('[data-font]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.font === s.editorFont);
    });
    const acc = effectiveAccents();
    const c1 = root.querySelector('#accent-primary');
    const c2 = root.querySelector('#accent-secondary');
    if (c1) c1.value = /^#[0-9a-fA-F]{6}$/.test(acc.a1) ? acc.a1.toLowerCase() : '#e9b34f';
    if (c2) c2.value = /^#[0-9a-fA-F]{6}$/.test(acc.a2) ? acc.a2.toLowerCase() : '#f7d98d';
    root.querySelectorAll('[data-swatch]').forEach((btn) => {
      btn.classList.toggle('active', !!s.accent && btn.dataset.swatch.toLowerCase() === String(s.accent).toLowerCase());
    });
    const resetBtn = root.querySelector('[data-reset-accents]');
    if (resetBtn) resetBtn.classList.toggle('hidden', !s.accent && !s.accent2);
    const accentHint = root.querySelector('[data-accent-hint]');
    if (accentHint) accentHint.textContent = s.accent ? 'Custom accent in use' : 'Following ' + t.name;

    const size = root.querySelector('#set-size');
    const leading = root.querySelector('#set-leading');
    const width = root.querySelector('#set-width');
    if (size) { size.value = s.editorSize; root.querySelector('#out-size').textContent = s.editorSize + ' px'; size.style.setProperty('--range-pct', rangePct(size) + '%'); }
    if (leading) { leading.value = s.editorLeading; root.querySelector('#out-leading').textContent = Number(s.editorLeading).toFixed(2); leading.style.setProperty('--range-pct', rangePct(leading) + '%'); }
    if (width) { width.value = s.pageWidth; root.querySelector('#out-width').textContent = s.pageWidth + ' px'; width.style.setProperty('--range-pct', rangePct(width) + '%'); }

    const motion = root.querySelector('#set-motion');
    const grain = root.querySelector('#set-grain');
    if (motion) motion.checked = !!s.motion;
    if (grain) grain.checked = !!s.grain;
    root.querySelectorAll('[data-corner]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.corner === s.corners);
    });
    const themeCard = root.querySelector('.theme-card.active');
    const sub = root.querySelector('[data-theme-tagline]');
    if (sub) sub.textContent = themeCard ? t.tagline : t.tagline;
  }

  function update(patch) {
    IW.store.saveSettings(patch);
    sync();
  }

  function build() {
    const s = settings();
    const t = theme();
    const info = IW.store.info || {};
    const overlay = document.createElement('div');
    overlay.className = 'side-overlay';
    overlay.innerHTML = `
      <aside class="side-panel" role="dialog" aria-modal="true" aria-label="Atmosphere settings">
        <div class="side-head">
          <div>
            <div class="eyebrow">Atmosphere</div>
            <h2>Set the mood</h2>
            <p>Palettes, ink, and paper grain — shape the room until the words feel at home.</p>
          </div>
          <button class="icon-btn" data-close-panel title="Close" aria-label="Close atmosphere panel">${IW.icon('x', 16)}</button>
        </div>
        <div class="side-body">
          <section class="theme-section">
            <div class="theme-section-head"><h3>Palette</h3><span>${IW.THEMES.length} moods</span></div>
            <div class="theme-grid">
              ${IW.THEMES.map((th) => `
                <button class="theme-card" data-theme-pick="${th.id}" style="--sw-bg:${th.sw.bg};--sw-bg2:${th.sw.bg2};--sw-surface:${th.sw.surface};--sw-text:${th.sw.text};--sw-accent:${th.sw.accent}" title="${IW.escapeAttr(th.tagline)}">
                  <span class="theme-preview"></span>
                  <span class="theme-check">${IW.icon('check', 10)}</span>
                  <span class="theme-name">${IW.escapeHtml(th.name)}</span>
                  <span class="theme-mode">${th.mode}</span>
                </button>`).join('')}
            </div>
            <p class="form-hint" data-theme-tagline style="margin-top:11px;min-height:2.8em">${IW.escapeHtml(t.tagline)}</p>
          </section>

          <section class="theme-section">
            <div class="theme-section-head"><h3>Accent colours</h3><span data-accent-hint>Following ${IW.escapeHtml(t.name)}</span></div>
            <div class="accent-row">
              <div class="accent-info"><strong>Primary accent</strong><span>Buttons, highlights, and active ink</span></div>
              <input type="color" class="color-input" id="accent-primary" value="${t.vars['--accent']}" aria-label="Primary accent colour">
            </div>
            <div class="accent-row">
              <div class="accent-info"><strong>Secondary accent</strong><span>Gradients and gentle glows</span></div>
              <input type="color" class="color-input" id="accent-secondary" value="${t.vars['--accent-2']}" aria-label="Secondary accent colour">
            </div>
            <div class="accent-swatches">
              ${SWATCHES.map((hex) => `<button class="accent-swatch" data-swatch="${hex}" style="--sw:${hex}" title="${hex}" aria-label="Use accent ${hex}"></button>`).join('')}
            </div>
            <button class="link-btn custom-reset hidden" data-reset-accents>${IW.icon('refresh', 11)} Reset accents to this palette</button>
          </section>

          <section class="theme-section">
            <div class="theme-section-head"><h3>Typography</h3><span>Editor</span></div>
            <div class="font-options">
              ${Object.keys(IW.FONTS).map((key) => {
                const f = IW.FONTS[key];
                return `<button class="font-option" data-font="${key}"><span class="font-aa">Aa</span><span class="font-meta"><strong>${f.label}</strong><span>${f.hint}</span></span></button>`;
              }).join('')}
            </div>
            <div style="height:6px"></div>
            <div class="range-row">
              <div class="range-top"><label for="set-size">Text size</label><output id="out-size">19 px</output></div>
              <input type="range" id="set-size" min="15" max="26" step="1" value="19">
            </div>
            <div class="range-row">
              <div class="range-top"><label for="set-leading">Line height</label><output id="out-leading">1.80</output></div>
              <input type="range" id="set-leading" min="1.5" max="2.2" step="0.05" value="1.8">
            </div>
            <div class="range-row">
              <div class="range-top"><label for="set-width">Page width</label><output id="out-width">760 px</output></div>
              <input type="range" id="set-width" min="580" max="960" step="20" value="760">
            </div>
          </section>

          <section class="theme-section">
            <div class="theme-section-head"><h3>Finishing touches</h3><span>Details</span></div>
            <div class="segmented" style="margin-bottom:10px">
              ${Object.keys(IW.CORNERS).map((key) => `<button data-corner="${key}">${IW.CORNERS[key].label}</button>`).join('')}
            </div>
            <label class="toggle-row" for="set-motion">
              <span class="toggle-info"><strong>Soft animations</strong><span>Gentle movement for panels, cards, and pages.</span></span>
              <span class="switch"><input type="checkbox" id="set-motion"><span class="switch-track"></span></span>
            </label>
            <label class="toggle-row" for="set-grain">
              <span class="toggle-info"><strong>Paper grain</strong><span>A whisper of texture over the whole room.</span></span>
              <span class="switch"><input type="checkbox" id="set-grain"><span class="switch-track"></span></span>
            </label>
          </section>
        </div>
        <div class="side-foot">
          <div class="storage-note">${IW.icon('folder', 12)}<span>Saved automatically to <code>${IW.escapeHtml(info.dataDir || 'your local library')}</code></span></div>
          <div class="side-foot-actions">
            <button class="btn btn-ghost btn-sm" data-reset-all>${IW.icon('refresh', 13)} Reset mood</button>
            <button class="btn btn-outline btn-sm" data-quit>${IW.icon('logOut', 13)} Quit Inkwood</button>
          </div>
        </div>
      </aside>`;

    panel.el = overlay;
    const host = document.getElementById('overlay-root') || document.body;
    host.appendChild(overlay);

    overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(); });
    overlay.querySelector('[data-close-panel]').addEventListener('click', close);

    // Themes
    overlay.querySelectorAll('[data-theme-pick]').forEach((card) => {
      card.addEventListener('click', () => {
        const id = card.dataset.themePick;
        update({ theme: id });
        const tag = overlay.querySelector('[data-theme-tagline]');
        if (tag) tag.textContent = IW.getTheme(id).tagline;
      });
    });

    // Accents
    overlay.querySelector('#accent-primary').addEventListener('input', (ev) => {
      update({ accent: ev.target.value });
    });
    overlay.querySelector('#accent-secondary').addEventListener('input', (ev) => {
      const s2 = settings();
      const cur = effectiveAccents();
      update({ accent: s2.accent || cur.a1, accent2: ev.target.value });
    });
    overlay.querySelectorAll('[data-swatch]').forEach((btn) => {
      btn.addEventListener('click', () => update({ accent: btn.dataset.swatch, accent2: null }));
    });
    overlay.querySelector('[data-reset-accents]').addEventListener('click', () => update({ accent: null, accent2: null }));

    // Fonts
    overlay.querySelectorAll('[data-font]').forEach((btn) => {
      btn.addEventListener('click', () => update({ editorFont: btn.dataset.font }));
    });

    // Ranges (live)
    const size = overlay.querySelector('#set-size');
    size.addEventListener('input', () => {
      overlay.querySelector('#out-size').textContent = size.value + ' px';
      size.style.setProperty('--range-pct', rangePct(size) + '%');
      IW.store.saveSettings({ editorSize: Number(size.value) });
    });
    const leading = overlay.querySelector('#set-leading');
    leading.addEventListener('input', () => {
      overlay.querySelector('#out-leading').textContent = Number(leading.value).toFixed(2);
      leading.style.setProperty('--range-pct', rangePct(leading) + '%');
      IW.store.saveSettings({ editorLeading: Number(leading.value) });
    });
    const width = overlay.querySelector('#set-width');
    width.addEventListener('input', () => {
      overlay.querySelector('#out-width').textContent = width.value + ' px';
      width.style.setProperty('--range-pct', rangePct(width) + '%');
      IW.store.saveSettings({ pageWidth: Number(width.value) });
    });

    // Corners & toggles
    overlay.querySelectorAll('[data-corner]').forEach((btn) => {
      btn.addEventListener('click', () => update({ corners: btn.dataset.corner }));
    });
    overlay.querySelector('#set-motion').addEventListener('change', (ev) => update({ motion: ev.target.checked }));
    overlay.querySelector('#set-grain').addEventListener('change', (ev) => update({ grain: ev.target.checked }));

    // Footer
    overlay.querySelector('[data-reset-all]').addEventListener('click', () => {
      IW.store.resetSettings();
      sync();
      IW.toast('Atmosphere reset to Smooth Honey.', 'success');
    });
    overlay.querySelector('[data-quit]').addEventListener('click', quitInkwood);

    sync();
    panel.unsub = IW.bus.on('settings', sync);
  }

  function close() {
    if (!panel.el) return;
    panel.el.remove();
    panel.el = null;
    if (panel.unsub) { panel.unsub(); panel.unsub = null; }
  }

  async function quitInkwood() {
    const ok = await IW.confirm({
      eyebrow: 'Until next time',
      title: 'Close Inkwood?',
      message: 'Your library is saved to disk. Quitting stops the local Inkwood server — run the app again whenever the muse returns.',
      confirmLabel: 'Quit Inkwood',
      danger: true,
    });
    if (!ok) return;
    close();
    await IW.store.save();
    const stopped = await IW.store.shutdown();
    if (!stopped) { IW.toast('Inkwood could not be closed cleanly.', 'error'); return; }
    document.body.classList.remove('studio-open', 'focus-writing');
    document.body.classList.remove('overlay-open');
    IW._overlays.slice().forEach((o) => o.close());
    const root = document.getElementById('app');
    root.innerHTML = `
      <div class="closed-screen">
        <div class="closed-card">
          <div class="brand-mark">${IW.logoMark(26)}</div>
          <div class="eyebrow no-rule">Until next time</div>
          <h1>Inkwood is closed.</h1>
          <p>Your books are tucked safely away in your library. Close this tab whenever you like — the story will be waiting.</p>
          <div class="closed-note">${IW.icon('feather', 13)} Launch Inkwood again whenever you are ready to return.</div>
        </div>
      </div>`;
    document.title = 'Inkwood · closed';
  }

  IW.themePanel = {
    open() {
      if (panel.el) return;
      build();
    },
    close,
    isOpen() { return !!panel.el; },
    toggle() { if (panel.el) close(); else this.open(); },
  };
})();
