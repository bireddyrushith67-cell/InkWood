/* Inkwood — book covers: palettes, artwork, typography, and the cover studio */
(function () {
  'use strict';
  const IW = window.IW;
  const esc = IW.escapeHtml;

  /* ---------------- palettes ---------------- */
  IW.COVER_PALETTES = [
    { id: 'honey', name: 'Smooth Honey', a: '#e8b04a', b: '#2b1908', ink: '#fdf3dc', accent: '#f0c979' },
    { id: 'moss', name: 'Old Moss', a: '#7fa98b', b: '#122a1d', ink: '#f2f8ef', accent: '#b7d8ae' },
    { id: 'ink', name: 'Harbour Ink', a: '#7595c4', b: '#101b2c', ink: '#eef3fb', accent: '#a9c6ee' },
    { id: 'rose', name: 'Dusty Rose', a: '#d99aab', b: '#3d1521', ink: '#fdf0f3', accent: '#f3bccb' },
    { id: 'violet', name: 'Night Violet', a: '#a992d6', b: '#201633', ink: '#f6f1ff', accent: '#cdb9f7' },
    { id: 'ember', name: 'Ember & Ash', a: '#d68c60', b: '#33150b', ink: '#fdf1e7', accent: '#f0a878' },
    { id: 'sage', name: 'Silver Sage', a: '#a9b98a', b: '#1f2a18', ink: '#f5f6e9', accent: '#d4d9a8' },
    { id: 'ocean', name: 'Deep Ocean', a: '#6fb3b8', b: '#0d2429', ink: '#eaf7f7', accent: '#a5dfe0' },
    { id: 'plum', name: 'Wild Plum', a: '#b287a8', b: '#2b1324', ink: '#f9edf4', accent: '#d9b3ce' },
    { id: 'sand', name: 'Pale Sand', a: '#cbb68c', b: '#2e2414', ink: '#fbf5e6', accent: '#e9d6ad' },
    { id: 'midnight', name: 'Midnight Blue', a: '#7c8bb7', b: '#0b1020', ink: '#eef1fb', accent: '#b8c4e8' },
    { id: 'copper', name: 'Burnished Copper', a: '#c28b5f', b: '#2d1509', ink: '#fdf0e4', accent: '#e6b184' },
  ];

  IW.COVER_ARTS = [
    { id: 'moonscape', label: 'Moon over mountains' },
    { id: 'forest', label: 'Whispering pines' },
    { id: 'waves', label: 'Moonlit sea' },
    { id: 'constellation', label: 'Constellations' },
    { id: 'botanical', label: 'Botanical study' },
    { id: 'ember', label: 'Emberwing' },
    { id: 'arches', label: 'Sun arches' },
    { id: 'compass', label: 'Old chart' },
  ];
  const ART_IDS = IW.COVER_ARTS.map((a) => a.id);
  const DEFAULT_ART = ['moonscape', 'forest', 'compass', 'botanical', 'constellation', 'ember', 'arches', 'waves', 'botanical', 'arches', 'constellation', 'moonscape'];

  IW.COVER_LAYOUTS = [
    { id: 'classic', label: 'Classic', hint: 'Imprint above, title in the middle' },
    { id: 'centered', label: 'Centered', hint: 'Symmetrical, with fine rules' },
    { id: 'modern', label: 'Modern', hint: 'Large title along the base' },
    { id: 'minimal', label: 'Minimal', hint: 'Quiet type, art first' },
  ];
  IW.COVER_FONTS = [
    { id: 'display', label: 'Fraunces' },
    { id: 'reader', label: 'Newsreader' },
    { id: 'sans', label: 'Manrope' },
  ];
  IW.COVER_PATTERNS = [
    { id: 'matte', label: 'Soft matte' },
    { id: 'linen', label: 'Linen' },
    { id: 'satin', label: 'Satin sheen' },
  ];

  function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }

  IW.normalizeCoverStyle = function (book) {
    const raw = book && book.coverStyle && typeof book.coverStyle === 'object' ? book.coverStyle : {};
    const fallbackPalette = book && Number.isFinite(Number(book.cover)) ? Number(book.cover) : 0;
    let palette = Number.isFinite(Number(raw.palette)) ? Math.floor(Number(raw.palette)) : fallbackPalette;
    palette = ((palette % IW.COVER_PALETTES.length) + IW.COVER_PALETTES.length) % IW.COVER_PALETTES.length;
    const customArt = typeof raw.customArt === 'string' && raw.customArt ? raw.customArt : null;
    const art = raw.art === 'custom' && customArt ? 'custom' : (ART_IDS.includes(raw.art) ? raw.art : DEFAULT_ART[palette]);
    return {
      v: 1,
      palette,
      art,
      customArt,
      layout: IW.COVER_LAYOUTS.some((l) => l.id === raw.layout) ? raw.layout : 'classic',
      font: IW.COVER_FONTS.some((f) => f.id === raw.font) ? raw.font : 'display',
      pattern: IW.COVER_PATTERNS.some((p) => p.id === raw.pattern) ? raw.pattern : 'matte',
      titleScale: clamp(Number(raw.titleScale) || 1, 0.82, 1.24),
      frame: raw.frame !== false,
      ornament: raw.ornament !== false,
      monogram: typeof raw.monogram === 'string' ? raw.monogram.toUpperCase().slice(0, 3) : '',
    };
  };

  IW.coverStyleVars = function (style) {
    const p = IW.COVER_PALETTES[style.palette] || IW.COVER_PALETTES[0];
    return `--cv-a:${p.a};--cv-b:${p.b};--cv-ink:${p.ink};--cv-accent:${p.accent};--cv-title-scale:${style.titleScale}`;
  };

  /* ---------------- procedural artwork ---------------- */
  let artSeq = 0;
  function rng(seed) {
    let s = (seed >>> 0) || 1;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  function seedOf(text) {
    let n = 2166136261;
    for (let i = 0; i < text.length; i++) { n ^= text.charCodeAt(i); n = Math.imul(n, 16777619); }
    return n >>> 0;
  }
  function stars(seed, count, maxY, maxX) {
    const rand = rng(seed);
    let out = '';
    for (let i = 0; i < count; i++) {
      const x = (rand() * (maxX || 300)).toFixed(1);
      const y = (rand() * (maxY || 260)).toFixed(1);
      const r = (rand() * 1.15 + 0.25).toFixed(2);
      const o = (rand() * 0.55 + 0.2).toFixed(2);
      out += `<circle cx="${x}" cy="${y}" r="${r}" fill="var(--cv-ink)" opacity="${o}"/>`;
    }
    return out;
  }
  function pine(x, base, h, w) {
    return `<path d="M${x} ${base - h} L${x + w} ${base - h * 0.42} L${x + w * 0.38} ${base - h * 0.48} L${x + w * 1.18} ${base} L${x - w * 1.18} ${base} L${x - w * 0.38} ${base - h * 0.48} L${x - w} ${base - h * 0.42} Z"/>`;
  }
  function pineRow(seed, base, count, minH, maxH, jitter) {
    const rand = rng(seed);
    let out = '';
    for (let i = 0; i < count; i++) {
      const x = ((i + 0.5) / count) * 320 - 10;
      const h = minH + rand() * (maxH - minH);
      const w = h * (0.2 + rand() * 0.07);
      out += pine(x, base + (rand() - 0.5) * jitter, h, w);
    }
    return out;
  }

  const ART = {
    moonscape(u) {
      return `
        <circle cx="224" cy="118" r="82" fill="url(#${u}-glow)" opacity=".85"/>
        <circle cx="224" cy="118" r="43" fill="var(--cv-accent)" opacity=".94"/>
        <circle cx="211" cy="107" r="7" fill="var(--cv-b)" opacity=".16"/>
        <circle cx="239" cy="130" r="10" fill="var(--cv-b)" opacity=".12"/>
        <circle cx="229" cy="97" r="4" fill="var(--cv-b)" opacity=".14"/>
        ${stars(seedOf('moon' + u), 46, 296, 300)}
        <g stroke="var(--cv-ink)" stroke-width="1" fill="none" opacity=".5" stroke-linecap="round">
          <path d="M172 162q8-7 16 0M198 143q7-6 14 0M218 169q6-5 12 0"/>
        </g>
        <path d="M0 342 L44 274 L82 316 L136 236 L192 318 L236 262 L300 328 V450 H0Z" fill="#07090d" opacity=".38"/>
        <path d="M0 380 L48 328 L96 368 L148 300 L198 374 L250 322 L300 374 V450 H0Z" fill="#050608" opacity=".68"/>
        <path d="M0 418 L68 370 L124 410 L182 352 L244 418 L300 382 V450 H0Z" fill="#020304" opacity=".92"/>
        <path d="M0 380 L48 328 L96 368 L148 300 L198 374 L250 322 L300 374" fill="none" stroke="var(--cv-accent)" stroke-width=".7" opacity=".32"/>
        <path d="M0 418 L68 370 L124 410 L182 352 L244 418 L300 382" fill="none" stroke="var(--cv-accent)" stroke-width=".5" opacity=".2"/>`;
    },
    forest(u) {
      return `
        <circle cx="82" cy="105" r="58" fill="url(#${u}-glow)" opacity=".9"/>
        <circle cx="82" cy="105" r="28" fill="var(--cv-accent)" opacity=".9"/>
        ${stars(seedOf('forest' + u), 34, 260, 300)}
        <g fill="#071009" opacity=".26">${pineRow(seedOf('f1' + u), 330, 13, 74, 148, 16)}</g>
        <rect x="0" y="250" width="300" height="46" fill="url(#${u}-mist)" opacity=".5"/>
        <g fill="#050b07" opacity=".52">${pineRow(seedOf('f2' + u), 382, 11, 96, 190, 22)}</g>
        <rect x="0" y="318" width="300" height="52" fill="url(#${u}-mist)" opacity=".42"/>
        <g fill="#020604" opacity=".9">${pineRow(seedOf('f3' + u), 448, 8, 150, 272, 24)}</g>
        <g fill="var(--cv-accent)">
          <circle cx="120" cy="292" r="1.3" opacity=".8"/><circle cx="164" cy="262" r=".9" opacity=".55"/>
          <circle cx="223" cy="312" r="1.1" opacity=".65"/><circle cx="74" cy="342" r=".8" opacity=".5"/>
          <circle cx="196" cy="226" r="1" opacity=".5"/><circle cx="252" cy="272" r="1.3" opacity=".7"/>
        </g>`;
    },
    waves(u) {
      return `
        ${stars(seedOf('wave' + u), 40, 214, 300)}
        <circle cx="150" cy="194" r="82" fill="url(#${u}-glow)" opacity=".8"/>
        <circle cx="150" cy="194" r="48" fill="var(--cv-accent)" opacity=".92"/>
        <circle cx="136" cy="181" r="8" fill="var(--cv-b)" opacity=".12"/>
        <circle cx="165" cy="207" r="11" fill="var(--cv-b)" opacity=".09"/>
        <path d="M0 262 H300 V450 H0Z" fill="#041318" opacity=".64"/>
        <path d="M150 238 L236 450 H64Z" fill="url(#${u}-path)" opacity=".5"/>
        <g fill="none" stroke="var(--cv-accent)" stroke-linecap="round">
          <path d="M-8 288q38-10 76 0t76 0 76 0 76 0" stroke-width=".9" opacity=".4"/>
          <path d="M-8 320q46-13 92 0t92 0 92 0 92 0" stroke-width="1.1" opacity=".32"/>
          <path d="M-8 358q52-16 104 0t104 0 104 0" stroke-width="1.3" opacity=".26"/>
          <path d="M-8 402q60-19 120 0t120 0 120 0" stroke-width="1.5" opacity=".2"/>
        </g>
        <g fill="#02090c">
          <path d="M208 246l7 16h-14z"/>
          <path d="M214 250l24 12h-48z" opacity=".6"/>
        </g>
        <g stroke="var(--cv-ink)" stroke-width="1" opacity=".5" fill="none" stroke-linecap="round">
          <path d="M52 244q6-5 12 0M232 162q6-5 12 0"/>
        </g>`;
    },
    constellation(u) {
      const rand = rng(seedOf('star' + u));
      const pts = [[56, 194], [92, 236], [126, 208], [158, 258], [196, 222], [224, 166], [252, 196], [206, 292], [120, 306]];
      const path = pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ');
      let dots = '';
      pts.forEach((p, i) => {
        dots += `<circle cx="${p[0]}" cy="${p[1]}" r="${i % 3 === 0 ? 2.2 : 1.5}" fill="var(--cv-accent)"/>`;
        dots += `<circle cx="${p[0]}" cy="${p[1]}" r="${i % 3 === 0 ? 6 : 4.5}" fill="url(#${u}-dot)" opacity=".55"/>`;
      });
      let extra = '';
      for (let i = 0; i < 18; i++) {
        extra += `<circle cx="${(rand() * 300).toFixed(1)}" cy="${(rand() * 380).toFixed(1)}" r="${(rand() * 1.4 + .3).toFixed(2)}" fill="var(--cv-ink)" opacity="${(rand() * .5 + .2).toFixed(2)}"/>`;
      }
      return `
        <circle cx="156" cy="238" r="132" fill="url(#${u}-glow)" opacity=".66"/>
        ${stars(seedOf('cs' + u), 60, 420, 300)}
        <g fill="none" stroke="var(--cv-accent)" opacity=".2">
          <circle cx="156" cy="238" r="118" stroke-width=".7" stroke-dasharray="1 6"/>
          <circle cx="156" cy="238" r="88" stroke-width=".5"/>
        </g>
        <path d="${path}" fill="none" stroke="var(--cv-accent)" stroke-width=".8" opacity=".5"/>
        ${dots}${extra}
        <g stroke="var(--cv-accent)" stroke-width=".7" opacity=".6">
          <path d="M66 94v10M61 99h10M232 378v8M228 382h8M114 62v7M110.5 65.5h7"/>
        </g>
        <path d="M0 414q48-32 96-12t78-4 76-16 56 14v54H0Z" fill="#05070c" opacity=".8"/>`;
    },
    botanical(u) {
      return `
        <circle cx="164" cy="176" r="118" fill="url(#${u}-glow)" opacity=".45"/>
        <g fill="none" stroke="var(--cv-accent)" stroke-linecap="round" opacity=".55">
          <path d="M138 460C146 366 158 292 204 214c18-30 38-52 66-72" stroke-width="1.4"/>
          <path d="M156 354c-22-4-42-18-54-42 26 4 46 16 56 34" stroke-width="1"/>
          <path d="M168 306c24-4 44-20 54-46-28 4-48 18-58 38" stroke-width="1"/>
          <path d="M186 258c-16-10-26-28-28-50 22 12 34 30 34 46" stroke-width=".9"/>
          <path d="M210 218c18-4 34-16 44-34-22 2-38 12-48 26" stroke-width=".9"/>
          <path d="M234 186c-8-12-10-26-6-42 14 14 18 30 14 42" stroke-width=".8"/>
        </g>
        <g fill="var(--cv-accent)" opacity=".42">
          <ellipse cx="118" cy="330" rx="24" ry="10" transform="rotate(-32 118 330)"/>
          <ellipse cx="202" cy="286" rx="27" ry="10" transform="rotate(24 202 286)"/>
          <ellipse cx="173" cy="252" rx="19" ry="8" transform="rotate(-58 173 252)"/>
          <ellipse cx="240" cy="200" rx="18" ry="7" transform="rotate(28 240 200)"/>
        </g>
        <g fill="var(--cv-ink)" opacity=".8">
          <circle cx="263" cy="160" r="4"/><circle cx="255" cy="148" r="2.6"/><circle cx="271" cy="147" r="2.4"/>
          <circle cx="249" cy="139" r="2.2"/><circle cx="263" cy="134" r="1.8"/>
          <circle cx="94" cy="276" r="3"/><circle cx="86" cy="265" r="2"/><circle cx="102" cy="263" r="2"/>
        </g>
        <g fill="var(--cv-b)" opacity=".85" stroke="var(--cv-accent)" stroke-width=".6">
          <path d="M142 336c-24-22-34-42-22-54 12-10 32 4 36 26 4-22 24-36 36-26 12 12 2 32-22 54-8 8-20 8-28 0z"/>
          <ellipse cx="156" cy="337" rx="2.4" ry="13"/>
        </g>
        <path d="M0 432q54-22 104-6t94-2 102-10v36H0Z" fill="#050806" opacity=".72"/>`;
    },
    ember(u) {
      return `
        <circle cx="150" cy="360" r="128" fill="url(#${u}-glow)" opacity=".9"/>
        ${stars(seedOf('ember' + u), 30, 240, 300)}
        <g fill="none" stroke="var(--cv-accent)" stroke-linecap="round">
          <path d="M150 348C120 306 92 270 44 246" stroke-width="2.4" opacity=".8"/>
          <path d="M150 336C186 294 222 258 272 238" stroke-width="2.4" opacity=".8"/>
          <path d="M148 326C112 300 86 262 52 212" stroke-width="1.4" opacity=".55"/>
          <path d="M154 316C188 286 214 246 244 198" stroke-width="1.4" opacity=".55"/>
          <path d="M146 306C126 282 108 250 84 214" stroke-width=".9" opacity=".38"/>
          <path d="M158 292C176 262 196 230 216 188" stroke-width=".9" opacity=".38"/>
        </g>
        <path d="M150 354c-18-30-22-58-14-84 5 15 12 22 18 28 2-24 8-44 20-62 2 26 10 48 18 62 6-8 10-17 12-28 10 30 6 58-14 84-10 12-30 12-40 0z" fill="var(--cv-accent)" opacity=".8"/>
        <path d="M150 348c-11-18-14-36-9-54 3 10 8 15 12 19 2-14 6-28 13-40 1 16 6 30 11 39 4-5 6-11 8-18 6 20 3 38-9 54-7 8-19 8-26 0z" fill="var(--cv-ink)" opacity=".55"/>
        <g fill="var(--cv-accent)">
          <circle cx="76" cy="300" r="1.6" opacity=".8"/><circle cx="104" cy="348" r="1" opacity=".6"/>
          <circle cx="202" cy="330" r="1.4" opacity=".7"/><circle cx="232" cy="290" r="1" opacity=".55"/>
          <circle cx="66" cy="236" r="1.1" opacity=".45"/><circle cx="244" cy="200" r="1.2" opacity=".5"/>
          <circle cx="128" cy="270" r=".9" opacity=".4"/><circle cx="182" cy="250" r=".8" opacity=".4"/>
        </g>
        <path d="M0 414 L52 370 L108 410 L162 356 L218 412 L266 376 L300 396 V450 H0Z" fill="#040303" opacity=".9"/>`;
    },
    arches(u) {
      return `
        <circle cx="150" cy="248" r="102" fill="url(#${u}-glow)" opacity=".72"/>
        ${stars(seedOf('arch' + u), 36, 210, 300)}
        <g fill="none" stroke="var(--cv-accent)">
          <path d="M52 450V262c0-54 44-98 98-98s98 44 98 98v188" stroke-width="1" opacity=".62"/>
          <path d="M74 450V268c0-42 34-76 76-76s76 34 76 76v182" stroke-width=".8" opacity=".42"/>
          <path d="M96 450V274c0-30 24-54 54-54s54 24 54 54v176" stroke-width=".6" opacity=".3"/>
        </g>
        <circle cx="150" cy="250" r="34" fill="var(--cv-accent)" opacity=".16"/>
        <circle cx="150" cy="250" r="7" fill="var(--cv-accent)" opacity=".8"/>
        <g stroke="var(--cv-accent)" opacity=".35" stroke-width=".7">
          <path d="M150 72v58M150 368v40"/><path d="M38 250h48M214 250h48"/>
          <path d="M68 168l34 34M198 318l34 34M232 168l-34 34M102 318l-34 34"/>
        </g>
        <g fill="var(--cv-ink)" opacity=".55">
          <circle cx="52" cy="114" r="1.2"/><circle cx="252" cy="136" r="1.5"/><circle cx="218" cy="84" r="1"/>
          <circle cx="72" cy="330" r="1.3"/><circle cx="244" cy="342" r="1"/>
        </g>
        <path d="M0 428h300v22H0z" fill="#050403" opacity=".65"/>
        <path d="M22 428h256v4H22z" fill="var(--cv-accent)" opacity=".24"/>`;
    },
    compass(u) {
      const rand = rng(seedOf('compass' + u));
      let contours = '';
      for (let i = 0; i < 9; i++) {
        const y = 286 + i * 19;
        contours += `<path d="M-12 ${y}q42 ${-12 + rand() * 24} 84 0t84 0 84 0 84 0" fill="none" stroke="var(--cv-ink)" stroke-width=".55" opacity=".14"/>`;
      }
      return `
        <circle cx="150" cy="240" r="140" fill="url(#${u}-glow)" opacity=".5"/>
        ${stars(seedOf('map' + u), 24, 220, 300)}
        <g stroke="var(--cv-ink)" opacity=".08">
          <path d="M-20 60l340 250M320 60L-20 310M-20 180h340M-20 250h340"/>
          <path d="M50 0v430M120 0v430M200 0v430M270 0v430"/>
        </g>
        <g fill="none" stroke="var(--cv-accent)" opacity=".32">
          <circle cx="150" cy="250" r="86" stroke-width=".8"/>
          <circle cx="150" cy="250" r="68" stroke-width=".5" stroke-dasharray="2 5"/>
          <circle cx="150" cy="250" r="4" stroke-width=".8"/>
        </g>
        <g fill="var(--cv-accent)" opacity=".78">
          <path d="M150 160l9 78-9 12-9-12z" opacity=".9"/>
          <path d="M150 340l-9-78 9-12 9 12z" opacity=".45"/>
          <path d="M60 250l78-9 12 9-12 9z" opacity=".45"/>
          <path d="M240 250l-78 9-12-9 12-9z" opacity=".9"/>
        </g>
        <g fill="var(--cv-ink)" opacity=".5">
          <path d="M150 192l4 36-4 6-4-6z"/>
          <path d="M150 308l-4-36 4-6 4 6z"/>
          <path d="M92 250l36-4 6 4-6 4z"/>
          <path d="M208 250l-36 4-6-4 6-4z"/>
        </g>
        <g fill="none" stroke="var(--cv-accent)" opacity=".3" stroke-width=".6">
          <path d="M150 174v18M150 308v18M74 250h18M208 250h18"/>
        </g>
        <path d="M0 404l46-38 38 28 42-42 44 46 48-32 44 34 38-26v76H0Z" fill="#070605" opacity=".66"/>
        ${contours}`;
    },
  };

  IW.coverArtSvg = function (art, seedText) {
    const id = ART[art] ? art : 'moonscape';
    const u = 'cv' + (++artSeq);
    void seedText;
    return `<svg class="iw-art-svg" viewBox="0 0 300 450" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="${u}-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="var(--cv-accent)" stop-opacity=".55"/>
          <stop offset="55%" stop-color="var(--cv-accent)" stop-opacity=".14"/>
          <stop offset="100%" stop-color="var(--cv-accent)" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="${u}-dot" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="var(--cv-accent)" stop-opacity=".6"/>
          <stop offset="100%" stop-color="var(--cv-accent)" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="${u}-mist" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--cv-ink)" stop-opacity="0"/>
          <stop offset="50%" stop-color="var(--cv-ink)" stop-opacity=".14"/>
          <stop offset="100%" stop-color="var(--cv-ink)" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="${u}-path" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--cv-accent)" stop-opacity=".35"/>
          <stop offset="100%" stop-color="var(--cv-accent)" stop-opacity="0"/>
        </linearGradient>
      </defs>
      ${ART[id](u)}
    </svg>`;
  };

  /* ---------------- ornament ---------------- */
  function ornamentSvg() {
    return `<svg viewBox="0 0 84 22" fill="none" aria-hidden="true">
      <path d="M2 11h22M60 11h22" stroke="currentColor" stroke-width=".8" opacity=".7"/>
      <path d="M42 3c3 4 6 6 10 8-4 2-7 4-10 8-3-4-6-6-10-8 4-2 7-4 10-8z" stroke="currentColor" stroke-width=".9" stroke-linejoin="round"/>
      <circle cx="42" cy="11" r="1.4" fill="currentColor"/>
      <path d="M28 11c3-3 5-5 8-6M56 11c-3-3-5-5-8-6" stroke="currentColor" stroke-width=".7" opacity=".6"/>
    </svg>`;
  }
  IW.coverOrnament = ornamentSvg;

  function initials(name) {
    return String(name || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 3)
      .map((part) => part[0])
      .join('')
      .toUpperCase();
  }
  IW.initials = IW.initials || initials;

  IW.coverHtml = function (book, opts) {
    opts = opts || {};
    if (!book) return '';
    const style = opts.style
      ? IW.normalizeCoverStyle({ cover: opts.style.palette, coverStyle: opts.style })
      : IW.normalizeCoverStyle(book);
    const title = opts.title != null ? opts.title : book.title || 'Untitled Book';
    const subtitle = opts.subtitle != null ? opts.subtitle : book.subtitle || '';
    const author = opts.author != null ? opts.author : book.author || '';
    const genre = (book.genre || '').trim();
    const monogram = (opts.monogram != null ? opts.monogram : style.monogram) || '';
    const custom = style.art === 'custom' && style.customArt;
    const art = custom
      ? `<img class="iw-art-img" src="${IW.escapeAttr(style.customArt)}" alt="" draggable="false" loading="lazy">`
      : IW.coverArtSvg(style.art, book.id || title);
    const classes = [
      'iw-cover',
      'iw-layout-' + style.layout,
      'iw-font-' + style.font,
      'iw-pattern-' + style.pattern,
      style.frame ? 'has-frame' : '',
      custom ? 'has-custom-art' : '',
      opts.mini ? 'iw-cover-mini' : '',
      opts.className || '',
    ].filter(Boolean).join(' ');
    return `
      <div class="${classes}" style="${IW.coverStyleVars(style)}" data-art="${style.art}"${opts.attr || ''}>
        <div class="iw-cover-bg" aria-hidden="true"></div>
        <div class="iw-cover-art" aria-hidden="true">${art}</div>
        <div class="iw-cover-glaze" aria-hidden="true"></div>
        <div class="iw-cover-scrim" aria-hidden="true"></div>
        ${style.frame ? '<span class="iw-cover-frame" aria-hidden="true"></span>' : ''}
        <div class="iw-cover-print">
          <div class="iw-cover-top">
            <span class="iw-cover-imprint">${IW.logoMark(11)}<span>Inkwood</span></span>
            <span class="iw-cover-edition">${esc(genre || 'A novel')}</span>
          </div>
          <div class="iw-cover-middle">
            ${style.ornament ? `<span class="iw-cover-ornament">${ornamentSvg()}</span>` : ''}
            <span class="iw-cover-title">${esc(title)}</span>
            ${subtitle ? `<span class="iw-cover-sub">${esc(subtitle)}</span>` : ''}
          </div>
          <div class="iw-cover-foot">
            <span class="iw-cover-rule" aria-hidden="true"></span>
            <span class="iw-cover-author">${esc(author || 'Anonymous')}</span>
          </div>
        </div>
        ${monogram ? `<span class="iw-cover-seal" aria-hidden="true">${esc(monogram)}</span>` : ''}
        <span class="iw-cover-spine" aria-hidden="true"></span>
      </div>`;
  };

  /* ---------------- cover studio ---------------- */
  function artThumb(artId) {
    return `<span class="cs-art-thumb" style="--thumb-a:var(--accent)">${IW.coverArtSvg(artId, artId)}</span>`;
  }

  IW.openCoverStudio = function (book, opts) {
    opts = opts || {};
    if (!book) return;
    const draft = {
      title: book.title || 'Untitled Book',
      subtitle: book.subtitle || '',
      author: book.author || '',
      genre: book.genre || '',
      style: IW.normalizeCoverStyle(book),
    };
    let uploadedUrl = null;
    const modal = IW.modal({
      eyebrow: 'The bindery',
      title: 'Cover studio',
      subtitle: 'Artwork, palette, and type — composed into a cover that is entirely yours.',
      className: 'cover-studio',
      wide: true,
      body: `
        <div class="cs-grid">
          <div class="cs-preview-pane">
            <div class="cs-preview-stage">
              <div class="cs-preview-spot"></div>
              <div class="cs-preview-book" id="cs-preview"></div>
              <div class="cs-preview-shadow"></div>
            </div>
            <div class="cs-preview-note">${IW.icon('info', 12)} <span>A cover has no rules. Make it feel like the book only you could write.</span></div>
          </div>
          <div class="cs-controls" id="cs-controls">
            <div class="cs-group">
              <div class="cs-group-head"><span class="cs-step">01</span><h3>Artwork</h3><span class="cs-hint">Choose a scene, or bring your own</span></div>
              <div class="cs-art-grid">
                ${IW.COVER_ARTS.map((a) => `<button type="button" class="cs-art" data-art="${a.id}" title="${esc(a.label)}" aria-label="${esc(a.label)}">${artThumb(a.id)}<span>${esc(a.label)}</span></button>`).join('')}
              </div>
              <div class="cs-upload-row">
                <button type="button" class="btn btn-outline btn-sm" data-upload-art>${IW.icon('upload', 13)} Upload artwork</button>
                <button type="button" class="btn btn-ghost btn-sm" data-clear-art ${draft.style.art === 'custom' || draft.style.customArt ? '' : 'hidden'}>Remove image</button>
                <span class="cs-upload-hint">PNG, JPG, WebP, or SVG · up to 14 MB</span>
              </div>
            </div>
            <div class="cs-group">
              <div class="cs-group-head"><span class="cs-step">02</span><h3>Palette</h3><span class="cs-hint">Twelve inks from the shelf</span></div>
              <div class="cs-palettes" id="cs-palettes">
                ${IW.COVER_PALETTES.map((p, i) => `
                  <button type="button" class="cs-palette" data-palette="${i}" title="${esc(p.name)}" aria-label="${esc(p.name)}" style="--p-a:${p.a};--p-b:${p.b};--p-ink:${p.ink}">
                    <span class="cs-palette-swatch"></span><span class="cs-palette-name">${esc(p.name)}</span>
                  </button>`).join('')}
              </div>
            </div>
            <div class="cs-group">
              <div class="cs-group-head"><span class="cs-step">03</span><h3>Composition</h3><span class="cs-hint">Where the type sits</span></div>
              <div class="cs-layouts" id="cs-layouts">
                ${IW.COVER_LAYOUTS.map((l) => `<button type="button" class="cs-layout" data-layout="${l.id}" title="${esc(l.hint)}"><span class="cs-layout-mark cs-layout-${l.id}"><i></i><i></i><i></i></span><strong>${esc(l.label)}</strong><span>${esc(l.hint)}</span></button>`).join('')}
              </div>
            </div>
            <div class="cs-group">
              <div class="cs-group-head"><span class="cs-step">04</span><h3>Typography</h3><span class="cs-hint">The voice of the title</span></div>
              <div class="cs-segmented" id="cs-fonts">
                ${IW.COVER_FONTS.map((f) => `<button type="button" data-font="${f.id}" class="cs-seg cs-font-${f.id}">${esc(f.label)}</button>`).join('')}
              </div>
              <label class="cs-range">
                <span><span>Title size</span><output id="cs-size-label">100%</output></span>
                <input type="range" id="cs-title-size" min="82" max="124" step="1" value="${Math.round(draft.style.titleScale * 100)}">
              </label>
            </div>
            <div class="cs-group">
              <div class="cs-group-head"><span class="cs-step">05</span><h3>Finishing touches</h3><span class="cs-hint">Texture and ornament</span></div>
              <div class="cs-inline">
                <div class="cs-segmented" id="cs-patterns">
                  ${IW.COVER_PATTERNS.map((p) => `<button type="button" data-pattern="${p.id}" class="cs-seg">${esc(p.label)}</button>`).join('')}
                </div>
                <label class="cs-toggle"><input type="checkbox" id="cs-frame" ${draft.style.frame ? 'checked' : ''}><span class="cs-toggle-track"></span><span>Border</span></label>
                <label class="cs-toggle"><input type="checkbox" id="cs-ornament" ${draft.style.ornament ? 'checked' : ''}><span class="cs-toggle-track"></span><span>Ornament</span></label>
              </div>
              <label class="cs-field">
                <span>Monogram <em>optional</em></span>
                <input class="input" id="cs-monogram" maxlength="3" placeholder="W. H." value="${IW.escapeAttr(draft.style.monogram || '')}">
              </label>
              <div class="cs-text-fields">
                <label class="cs-field"><span>Title</span><input class="input" id="cs-title" value="${IW.escapeAttr(draft.title)}" maxlength="120"></label>
                <label class="cs-field"><span>Subtitle <em>optional</em></span><input class="input" id="cs-subtitle" value="${IW.escapeAttr(draft.subtitle)}" maxlength="160"></label>
                <label class="cs-field"><span>Author</span><input class="input" id="cs-author" value="${IW.escapeAttr(draft.author)}" maxlength="80"></label>
                <button type="button" class="btn btn-ghost btn-sm cs-surprise" data-surprise>${IW.icon('sparkles', 13)} Surprise me</button>
              </div>
            </div>
          </div>
        </div>`,
      footer: `
        <span class="cs-foot-note">${IW.icon('save', 13)} <span>Changes are saved to this book when you press Bind cover.</span></span>
        <span class="spacer"></span>
        <button class="btn btn-ghost" data-close>Cancel</button>
        <button class="btn btn-primary" data-save-cover>${IW.icon('bookOpen', 14)} Bind cover</button>`,
      onMount: ({ root, close }) => {
        const preview = root.querySelector('#cs-preview');
        const controls = root.querySelector('#cs-controls');
        const size = root.querySelector('#cs-title-size');
        const sizeLabel = root.querySelector('#cs-size-label');
        const monogram = root.querySelector('#cs-monogram');
        const frame = root.querySelector('#cs-frame');
        const ornament = root.querySelector('#cs-ornament');
        const titleInput = root.querySelector('#cs-title');
        const subtitleInput = root.querySelector('#cs-subtitle');
        const authorInput = root.querySelector('#cs-author');
        const clearArt = root.querySelector('[data-clear-art]');

        function renderPreview() {
          preview.innerHTML = IW.coverHtml(book, {
            style: draft.style,
            title: draft.title,
            subtitle: draft.subtitle,
            author: draft.author,
            monogram: monogram.value.trim().toUpperCase().slice(0, 3),
            className: 'iw-cover-preview',
          });
          controls.querySelectorAll('[data-art]').forEach((b) => b.classList.toggle('selected', b.dataset.art === draft.style.art));
          controls.querySelectorAll('[data-palette]').forEach((b) => b.classList.toggle('selected', Number(b.dataset.palette) === draft.style.palette));
          controls.querySelectorAll('[data-layout]').forEach((b) => b.classList.toggle('selected', b.dataset.layout === draft.style.layout));
          controls.querySelectorAll('[data-font]').forEach((b) => b.classList.toggle('selected', b.dataset.font === draft.style.font));
          controls.querySelectorAll('[data-pattern]').forEach((b) => b.classList.toggle('selected', b.dataset.pattern === draft.style.pattern));
          sizeLabel.textContent = Math.round(draft.style.titleScale * 100) + '%';
          clearArt.hidden = !(draft.style.art === 'custom' || draft.style.customArt);
        }

        controls.addEventListener('click', (e) => {
          const artBtn = e.target.closest('[data-art]');
          if (artBtn) { draft.style.art = artBtn.dataset.art; draft.style.customArt = null; renderPreview(); return; }
          const palBtn = e.target.closest('[data-palette]');
          if (palBtn) { draft.style.palette = Number(palBtn.dataset.palette); renderPreview(); return; }
          const layoutBtn = e.target.closest('[data-layout]');
          if (layoutBtn) { draft.style.layout = layoutBtn.dataset.layout; renderPreview(); return; }
          const fontBtn = e.target.closest('[data-font]');
          if (fontBtn) { draft.style.font = fontBtn.dataset.font; renderPreview(); return; }
          const patBtn = e.target.closest('[data-pattern]');
          if (patBtn) { draft.style.pattern = patBtn.dataset.pattern; renderPreview(); return; }
          if (e.target.closest('[data-surprise]')) {
            draft.style.palette = Math.floor(Math.random() * IW.COVER_PALETTES.length);
            draft.style.art = ART_IDS[Math.floor(Math.random() * ART_IDS.length)];
            draft.style.layout = IW.COVER_LAYOUTS[Math.floor(Math.random() * IW.COVER_LAYOUTS.length)].id;
            draft.style.font = IW.COVER_FONTS[Math.floor(Math.random() * IW.COVER_FONTS.length)].id;
            draft.style.customArt = null;
            renderPreview();
            return;
          }
          if (e.target.closest('[data-clear-art]')) {
            draft.style.art = DEFAULT_ART[draft.style.palette];
            draft.style.customArt = null;
            if (uploadedUrl) { IW.store.deleteAsset(uploadedUrl).catch(() => {}); uploadedUrl = null; }
            renderPreview();
            return;
          }
          if (e.target.closest('[data-upload-art]')) {
            IW.pickFile('image/png,image/jpeg,image/webp,image/gif,image/avif,image/svg+xml').then(async (file) => {
              if (!file) return;
              const btn = root.querySelector('[data-upload-art]');
              const old = btn.innerHTML;
              btn.disabled = true;
              btn.innerHTML = 'Preparing…';
              try {
                const asset = await IW.store.uploadAsset(file, {
                  maxDim: 1800,
                  maxBytes: 14 * 1024 * 1024,
                  allow: /^(png|jpe?g|webp|gif|avif|svg)$/,
                });
                if (uploadedUrl) IW.store.deleteAsset(uploadedUrl).catch(() => {});
                uploadedUrl = asset.url;
                draft.style.art = 'custom';
                draft.style.customArt = asset.url;
                renderPreview();
                IW.toast('Artwork added to the cover.', 'success');
              } catch (err) {
                IW.toast(err.message || 'That image could not be added.', 'error');
              } finally {
                btn.disabled = false;
                btn.innerHTML = old;
              }
            });
            return;
          }
        });

        titleInput.addEventListener('input', () => { draft.title = titleInput.value; renderPreview(); });
        subtitleInput.addEventListener('input', () => { draft.subtitle = subtitleInput.value; renderPreview(); });
        authorInput.addEventListener('input', () => { draft.author = authorInput.value; renderPreview(); });
        monogram.addEventListener('input', renderPreview);
        frame.addEventListener('change', () => { draft.style.frame = frame.checked; renderPreview(); });
        ornament.addEventListener('change', () => { draft.style.ornament = ornament.checked; renderPreview(); });
        size.addEventListener('input', () => { draft.style.titleScale = Number(size.value) / 100; renderPreview(); });

        root.querySelector('[data-save-cover]').addEventListener('click', () => {
          const title = titleInput.value.trim();
          if (!title) { titleInput.focus(); IW.toast('A cover needs a title.', 'error'); return; }
          const oldArt = IW.normalizeCoverStyle(book).customArt;
          IW.store.updateBook(book.id, {
            title,
            subtitle: subtitleInput.value.trim(),
            author: authorInput.value.trim(),
            cover: draft.style.palette,
            coverStyle: Object.assign({}, draft.style, { customArt: draft.style.art === 'custom' ? draft.style.customArt : null }),
          });
          if (oldArt && oldArt !== draft.style.customArt) IW.store.cleanupOrphanAsset(oldArt).catch(() => {});
          close();
          IW.toast('The cover is bound.', 'success');
          IW.bus.emit('cover:changed', { bookId: book.id });
          if (typeof opts.onSave === 'function') opts.onSave();
        });
        renderPreview();
      },
    });
    return modal;
  };
})();
