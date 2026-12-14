/* Inkwood — atmosphere presets, custom accents, and typography */
(function () {
  'use strict';
  const IW = (window.IW = window.IW || {});

  const TYPES_DARK = {
    '--type-character': '#f2ab63',
    '--type-location': '#6fd0b0',
    '--type-faction': '#ef8b9f',
    '--type-item': '#e8ca6b',
    '--type-lore': '#b79cf1',
    '--type-creature': '#79b8f5',
    '--type-event': '#f08f63',
  };
  const TYPES_LIGHT = {
    '--type-character': '#b0651d',
    '--type-location': '#14795f',
    '--type-faction': '#b0355a',
    '--type-item': '#8a6a0e',
    '--type-lore': '#6a45b8',
    '--type-creature': '#2a6fb0',
    '--type-event': '#b84a20',
  };

  /* Every preset defines the complete palette. Order matters: the first three
     are the house favourites, the rest are extra moods. */
  IW.THEMES = [
    {
      id: 'honey', name: 'Smooth Honey', mode: 'dark',
      tagline: 'Warm amber on dark oak — the original Inkwood mood.',
      sw: { bg: '#130e08', bg2: '#1d140b', surface: '#1b140d', text: '#f6eddb', accent: '#e9b34f' },
      vars: {
        '--bg': '#130e08', '--bg-2': '#1d140b', '--surface': '#1b140d', '--surface-2': '#241a11', '--surface-3': '#312217',
        '--border': 'rgba(245, 222, 179, 0.10)', '--border-strong': 'rgba(245, 222, 179, 0.20)',
        '--text': '#f6eddb', '--text-dim': '#bdac92', '--text-faint': '#8b7a63',
        '--accent': '#e9b34f', '--accent-2': '#f7d98d', '--accent-contrast': '#241606',
        '--accent-soft': 'rgba(233, 179, 79, 0.12)', '--glow': 'rgba(233, 179, 79, 0.22)',
        '--danger': '#e5735f', '--danger-soft': 'rgba(229, 115, 95, 0.13)', '--success': '#93cfa0', '--warning': '#e9b34f',
        '--selection': 'rgba(233, 179, 79, 0.26)',
        '--editor-bg': '#18110b', '--editor-text': '#f1e6d2', '--editor-dim': '#9b8a72',
        '--graph-bg': '#120d08', '--graph-grid': 'rgba(246, 222, 170, 0.075)', '--map-bg': '#0f0b07',
        '--grain-opacity': '0.14',
      },
    },
    {
      id: 'calm-gold', name: 'Calm Gold', mode: 'dark',
      tagline: 'Quiet slate and soft bullion — steady, unhurried, clear.',
      sw: { bg: '#12141a', bg2: '#191c24', surface: '#161920', text: '#eee9dc', accent: '#d9ab5c' },
      vars: {
        '--bg': '#12141a', '--bg-2': '#191c24', '--surface': '#161920', '--surface-2': '#1d212b', '--surface-3': '#292e3c',
        '--border': 'rgba(226, 214, 186, 0.09)', '--border-strong': 'rgba(226, 214, 186, 0.19)',
        '--text': '#efeadc', '--text-dim': '#b6b3a6', '--text-faint': '#81817a',
        '--accent': '#d9ab5c', '--accent-2': '#efd093', '--accent-contrast': '#1f1708',
        '--accent-soft': 'rgba(217, 171, 92, 0.12)', '--glow': 'rgba(217, 171, 92, 0.20)',
        '--danger': '#e07b6a', '--danger-soft': 'rgba(224, 123, 106, 0.13)', '--success': '#8fc7a6', '--warning': '#d9ab5c',
        '--selection': 'rgba(217, 171, 92, 0.26)',
        '--editor-bg': '#14171e', '--editor-text': '#e9e4d7', '--editor-dim': '#8d8c85',
        '--graph-bg': '#101218', '--graph-grid': 'rgba(226, 214, 186, 0.065)', '--map-bg': '#0d0f14',
        '--grain-opacity': '0.10',
      },
    },
    {
      id: 'nice-green', name: 'Nice Green', mode: 'dark',
      tagline: 'Deep forest and fresh leaf — like writing under a canopy.',
      sw: { bg: '#0d1511', bg2: '#13201a', surface: '#111b16', text: '#eaf2e4', accent: '#86c98f' },
      vars: {
        '--bg': '#0d1511', '--bg-2': '#13201a', '--surface': '#111b16', '--surface-2': '#17261f', '--surface-3': '#20362b',
        '--border': 'rgba(205, 235, 205, 0.09)', '--border-strong': 'rgba(205, 235, 205, 0.19)',
        '--text': '#eaf2e4', '--text-dim': '#a9beac', '--text-faint': '#748b7a',
        '--accent': '#86c98f', '--accent-2': '#b4e6b7', '--accent-contrast': '#0c2012',
        '--accent-soft': 'rgba(134, 201, 143, 0.12)', '--glow': 'rgba(134, 201, 143, 0.20)',
        '--danger': '#e57f6d', '--danger-soft': 'rgba(229, 127, 109, 0.13)', '--success': '#9fd6a2', '--warning': '#e3c56f',
        '--selection': 'rgba(134, 201, 143, 0.25)',
        '--editor-bg': '#101a14', '--editor-text': '#e4eede', '--editor-dim': '#7e9684',
        '--graph-bg': '#0c1410', '--graph-grid': 'rgba(190, 230, 195, 0.06)', '--map-bg': '#0a110d',
        '--grain-opacity': '0.11',
      },
    },
    {
      id: 'midnight', name: 'Midnight Obsidian', mode: 'dark',
      tagline: 'Ink-black glass with cool moonlight and a violet hush.',
      sw: { bg: '#09090d', bg2: '#101017', surface: '#0d0d14', text: '#ecebf4', accent: '#a99cf5' },
      vars: {
        '--bg': '#09090d', '--bg-2': '#101017', '--surface': '#0d0d14', '--surface-2': '#14141e', '--surface-3': '#1f1f2e',
        '--border': 'rgba(214, 214, 240, 0.085)', '--border-strong': 'rgba(214, 214, 240, 0.18)',
        '--text': '#ecebf4', '--text-dim': '#a9a8bc', '--text-faint': '#727188',
        '--accent': '#a99cf5', '--accent-2': '#cfc7ff', '--accent-contrast': '#130f2a',
        '--accent-soft': 'rgba(169, 156, 245, 0.12)', '--glow': 'rgba(169, 156, 245, 0.22)',
        '--danger': '#ef7d84', '--danger-soft': 'rgba(239, 125, 132, 0.13)', '--success': '#8fd1b4', '--warning': '#e7c476',
        '--selection': 'rgba(169, 156, 245, 0.28)',
        '--editor-bg': '#0c0c13', '--editor-text': '#e6e5f0', '--editor-dim': '#7f7e96',
        '--graph-bg': '#08080c', '--graph-grid': 'rgba(200, 198, 245, 0.065)', '--map-bg': '#07070a',
        '--grain-opacity': '0.09',
      },
    },
    {
      id: 'ocean-ink', name: 'Ocean Ink', mode: 'dark',
      tagline: 'Abyssal blue and sea-glass — for tales with salt in them.',
      sw: { bg: '#08121a', bg2: '#0d1d2a', surface: '#0b1822', text: '#e6f0f5', accent: '#62c2d8' },
      vars: {
        '--bg': '#08121a', '--bg-2': '#0d1d2a', '--surface': '#0b1822', '--surface-2': '#10222f', '--surface-3': '#173144',
        '--border': 'rgba(196, 228, 242, 0.09)', '--border-strong': 'rgba(196, 228, 242, 0.19)',
        '--text': '#e6f0f5', '--text-dim': '#a3bcc9', '--text-faint': '#6c8899',
        '--accent': '#62c2d8', '--accent-2': '#9ce0ee', '--accent-contrast': '#06202a',
        '--accent-soft': 'rgba(98, 194, 216, 0.12)', '--glow': 'rgba(98, 194, 216, 0.22)',
        '--danger': '#ec7c70', '--danger-soft': 'rgba(236, 124, 112, 0.13)', '--success': '#8bd2ad', '--warning': '#e6c46b',
        '--selection': 'rgba(98, 194, 216, 0.26)',
        '--editor-bg': '#0a1620', '--editor-text': '#dfecf3', '--editor-dim': '#7793a3',
        '--graph-bg': '#071018', '--graph-grid': 'rgba(190, 228, 242, 0.065)', '--map-bg': '#060d14',
        '--grain-opacity': '0.11',
      },
    },
    {
      id: 'rosewood', name: 'Rosewood Dusk', mode: 'dark',
      tagline: 'Smoked plum and rose gold — romantic, dramatic, soft.',
      sw: { bg: '#150d11', bg2: '#21141a', surface: '#1b1116', text: '#f6e9ea', accent: '#e79aa9' },
      vars: {
        '--bg': '#150d11', '--bg-2': '#21141a', '--surface': '#1b1116', '--surface-2': '#261820', '--surface-3': '#37222e',
        '--border': 'rgba(245, 215, 220, 0.10)', '--border-strong': 'rgba(245, 215, 220, 0.20)',
        '--text': '#f6e9ea', '--text-dim': '#c4a8b0', '--text-faint': '#8f7480',
        '--accent': '#e79aa9', '--accent-2': '#f6c4cd', '--accent-contrast': '#2a0e17',
        '--accent-soft': 'rgba(231, 154, 169, 0.12)', '--glow': 'rgba(231, 154, 169, 0.22)',
        '--danger': '#ee7b6e', '--danger-soft': 'rgba(238, 123, 110, 0.13)', '--success': '#96cfa6', '--warning': '#ecc172',
        '--selection': 'rgba(231, 154, 169, 0.26)',
        '--editor-bg': '#181016', '--editor-text': '#f1e3e4', '--editor-dim': '#9c8290',
        '--graph-bg': '#130c10', '--graph-grid': 'rgba(245, 215, 220, 0.06)', '--map-bg': '#100a0d',
        '--grain-opacity': '0.13',
      },
    },
    {
      id: 'terracotta', name: 'Terracotta Glow', mode: 'dark',
      tagline: 'Sun-baked clay and ember light — an evening in the studio.',
      sw: { bg: '#160f0c', bg2: '#221711', surface: '#1c130f', text: '#f5e9df', accent: '#e58a5c' },
      vars: {
        '--bg': '#160f0c', '--bg-2': '#221711', '--surface': '#1c130f', '--surface-2': '#281b15', '--surface-3': '#3a2820',
        '--border': 'rgba(245, 220, 200, 0.10)', '--border-strong': 'rgba(245, 220, 200, 0.20)',
        '--text': '#f5e9df', '--text-dim': '#c2a999', '--text-faint': '#8c7466',
        '--accent': '#e58a5c', '--accent-2': '#f6b48b', '--accent-contrast': '#2a1207',
        '--accent-soft': 'rgba(229, 138, 92, 0.13)', '--glow': 'rgba(229, 138, 92, 0.23)',
        '--danger': '#e6695d', '--danger-soft': 'rgba(230, 105, 93, 0.13)', '--success': '#96c99a', '--warning': '#e9b765',
        '--selection': 'rgba(229, 138, 92, 0.27)',
        '--editor-bg': '#1a120e', '--editor-text': '#f0e2d6', '--editor-dim': '#9a8274',
        '--graph-bg': '#140e0b', '--graph-grid': 'rgba(245, 220, 200, 0.065)', '--map-bg': '#120c09',
        '--grain-opacity': '0.15',
      },
    },
    {
      id: 'parchment-dawn', name: 'Parchment Dawn', mode: 'light',
      tagline: 'Creamy paper, sepia ink, and morning amber. A classic desk.',
      sw: { bg: '#f4ecdc', bg2: '#ece1cb', surface: '#fbf6ea', text: '#352a1e', accent: '#b4761d' },
      vars: {
        '--bg': '#f4ecdc', '--bg-2': '#ece1cb', '--surface': '#fbf6ea', '--surface-2': '#f2e8d5', '--surface-3': '#e6d7bc',
        '--border': 'rgba(84, 60, 28, 0.13)', '--border-strong': 'rgba(84, 60, 28, 0.25)',
        '--text': '#352a1e', '--text-dim': '#6a5946', '--text-faint': '#93816a',
        '--accent': '#b4761d', '--accent-2': '#d99b3c', '--accent-contrast': '#fff8e8',
        '--accent-soft': 'rgba(180, 118, 29, 0.11)', '--glow': 'rgba(180, 118, 29, 0.22)',
        '--danger': '#b8452f', '--danger-soft': 'rgba(184, 69, 47, 0.10)', '--success': '#2f7d4e', '--warning': '#a4691a',
        '--selection': 'rgba(180, 118, 29, 0.22)',
        '--editor-bg': '#f9f2e3', '--editor-text': '#33281c', '--editor-dim': '#97866f',
        '--graph-bg': '#efe5d1', '--graph-grid': 'rgba(84, 60, 28, 0.09)', '--map-bg': '#e6d9c0',
        '--grain-opacity': '0.16',
      },
      types: TYPES_LIGHT,
    },
    {
      id: 'sage-paper', name: 'Sage Paper', mode: 'light',
      tagline: 'Cool botanical paper with deep green ink. Bright and calm.',
      sw: { bg: '#eef0e6', bg2: '#e3e8d9', surface: '#f8f9f2', text: '#22302a', accent: '#38795a' },
      vars: {
        '--bg': '#eef0e6', '--bg-2': '#e3e8d9', '--surface': '#f8f9f2', '--surface-2': '#e9ede0', '--surface-3': '#d8dfcb',
        '--border': 'rgba(34, 70, 54, 0.12)', '--border-strong': 'rgba(34, 70, 54, 0.24)',
        '--text': '#22302a', '--text-dim': '#4f6459', '--text-faint': '#7d9085',
        '--accent': '#38795a', '--accent-2': '#57a07b', '--accent-contrast': '#f4fbf6',
        '--accent-soft': 'rgba(56, 121, 90, 0.11)', '--glow': 'rgba(56, 121, 90, 0.22)',
        '--danger': '#b3483a', '--danger-soft': 'rgba(179, 72, 58, 0.10)', '--success': '#2e7a52', '--warning': '#96691a',
        '--selection': 'rgba(56, 121, 90, 0.22)',
        '--editor-bg': '#f4f6ec', '--editor-text': '#22302a', '--editor-dim': '#85988c',
        '--graph-bg': '#e6ebdc', '--graph-grid': 'rgba(34, 70, 54, 0.085)', '--map-bg': '#dde4d1',
        '--grain-opacity': '0.13',
      },
      types: TYPES_LIGHT,
    },
    {
      id: 'lilac-mist', name: 'Lilac Mist', mode: 'light',
      tagline: 'Soft lavender paper and plum ink — airy, gentle, dreamy.',
      sw: { bg: '#f1edf5', bg2: '#e6dff0', surface: '#faf8fc', text: '#2e2638', accent: '#7b4fae' },
      vars: {
        '--bg': '#f1edf5', '--bg-2': '#e6dff0', '--surface': '#faf8fc', '--surface-2': '#ece6f3', '--surface-3': '#dcd2e8',
        '--border': 'rgba(62, 40, 88, 0.12)', '--border-strong': 'rgba(62, 40, 88, 0.24)',
        '--text': '#2e2638', '--text-dim': '#5d526c', '--text-faint': '#8d829c',
        '--accent': '#7b4fae', '--accent-2': '#9d72cf', '--accent-contrast': '#fbf8ff',
        '--accent-soft': 'rgba(123, 79, 174, 0.11)', '--glow': 'rgba(123, 79, 174, 0.22)',
        '--danger': '#b84a55', '--danger-soft': 'rgba(184, 74, 85, 0.10)', '--success': '#3a7d5e', '--warning': '#95661c',
        '--selection': 'rgba(123, 79, 174, 0.20)',
        '--editor-bg': '#f7f4fa', '--editor-text': '#2d2537', '--editor-dim': '#9388a3',
        '--graph-bg': '#e9e2f1', '--graph-grid': 'rgba(62, 40, 88, 0.085)', '--map-bg': '#e0d7ec',
        '--grain-opacity': '0.12',
      },
      types: TYPES_LIGHT,
    },
  ];

  IW.FONTS = {
    literary: { label: 'Newsreader', hint: 'Literary serif', stack: "var(--font-read)", style: 'literary' },
    classic: { label: 'Fraunces', hint: 'Classic display', stack: "var(--font-display)", style: 'classic' },
    modern: { label: 'Manrope', hint: 'Clean sans', stack: "var(--font-ui)", style: 'modern' },
    mono: { label: 'Mono', hint: 'Typewriter', stack: "var(--font-mono)", style: 'mono' },
  };

  IW.CORNERS = {
    soft: { label: 'Soft', lg: '22px', md: '14px', sm: '10px' },
    rounded: { label: 'Rounded', lg: '28px', md: '18px', sm: '13px' },
    crisp: { label: 'Crisp', lg: '12px', md: '8px', sm: '6px' },
  };

  IW.DEFAULT_SETTINGS = {
    theme: 'honey',
    accent: null,
    accent2: null,
    editorFont: 'literary',
    editorSize: 19,
    editorLeading: 1.8,
    pageWidth: 760,
    motion: true,
    grain: true,
    corners: 'soft',
  };

  IW.getTheme = function (id) {
    return IW.THEMES.find((t) => t.id === id) || IW.THEMES[0];
  };

  IW.applyTheme = function (settings) {
    const s = Object.assign({}, IW.DEFAULT_SETTINGS, settings || {});
    const theme = IW.getTheme(s.theme);
    const root = document.documentElement;
    root.setAttribute('data-theme', theme.id);
    root.setAttribute('data-mode', theme.mode);
    root.setAttribute('data-grain', s.grain ? 'on' : 'off');
    root.setAttribute('data-motion', s.motion ? 'on' : 'off');

    const style = root.style;
    const vars = Object.assign({}, theme.vars);
    // Custom typography
    const font = IW.FONTS[s.editorFont] || IW.FONTS.literary;
    style.setProperty('--font-editor', font.stack);
    style.setProperty('--editor-size', Number(s.editorSize) + 'px');
    style.setProperty('--editor-leading', String(Number(s.editorLeading)));
    style.setProperty('--page-width', Number(s.pageWidth) + 'px');

    // Corner personality
    const corners = IW.CORNERS[s.corners] || IW.CORNERS.soft;
    style.setProperty('--radius-lg', corners.lg);
    style.setProperty('--radius', corners.md);
    style.setProperty('--radius-sm', corners.sm);

    // Base palette
    Object.keys(vars).forEach((k) => style.setProperty(k, vars[k]));
    // Type + relation colors
    const types = Object.assign({}, TYPES_DARK, theme.types || {});
    Object.keys(types).forEach((k) => style.setProperty(k, types[k]));
    if (theme.mode === 'light') {
      // Slightly deepen relation hues for contrast on paper
      style.setProperty('--rel-parent', '#a8711b');
      style.setProperty('--rel-spouse', '#b0416a');
      style.setProperty('--rel-sibling', '#1f7a66');
      style.setProperty('--rel-mentor', '#6a45b8');
      style.setProperty('--rel-ally', '#2f7d4e');
      style.setProperty('--rel-rival', '#a45a1f');
      style.setProperty('--rel-enemy', '#b8452f');
      style.setProperty('--rel-member', '#7a641a');
      style.setProperty('--rel-located', '#1d6a7a');
      style.setProperty('--rel-bond', '#a8507a');
      style.setProperty('--rel-custom', '#7b7263');
    } else {
      style.setProperty('--rel-parent', '#e9b34f');
      style.setProperty('--rel-spouse', '#ef8b9f');
      style.setProperty('--rel-sibling', '#7fc9b3');
      style.setProperty('--rel-mentor', '#b79cf1');
      style.setProperty('--rel-ally', '#8fce9a');
      style.setProperty('--rel-rival', '#eda66a');
      style.setProperty('--rel-enemy', '#e5735f');
      style.setProperty('--rel-member', '#d9c27a');
      style.setProperty('--rel-located', '#7fb8c9');
      style.setProperty('--rel-bond', '#e8a0bf');
      style.setProperty('--rel-custom', '#9a8f7f');
    }
    if (theme.mode === 'light') {
      style.setProperty('--shadow', '0 18px 45px rgba(70, 48, 20, 0.16)');
      style.setProperty('--shadow-lg', '0 38px 90px rgba(70, 48, 20, 0.28)');
    } else {
      style.setProperty('--shadow', '0 18px 45px rgba(0, 0, 0, 0.35)');
      style.setProperty('--shadow-lg', '0 38px 90px rgba(0, 0, 0, 0.55)');
    }

    // Custom accent overrides (live preview friendly)
    const accent = s.accent;
    if (accent && /^#[0-9a-fA-F]{6}$/.test(accent)) {
      const rgb = IW.hexToRgb(accent);
      const accent2 = s.accent2 && /^#[0-9a-fA-F]{6}$/.test(s.accent2)
        ? s.accent2
        : IW.mix(accent, theme.mode === 'light' ? '#ffffff' : '#ffffff', theme.mode === 'light' ? 0.18 : 0.34);
      const contrast = IW.contrastInk(accent);
      style.setProperty('--accent', accent);
      style.setProperty('--accent-2', accent2);
      style.setProperty('--accent-contrast', contrast);
      style.setProperty('--accent-soft', `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${theme.mode === 'light' ? 0.11 : 0.13})`);
      style.setProperty('--glow', `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.24)`);
      style.setProperty('--selection', `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${theme.mode === 'light' ? 0.2 : 0.28})`);
      if (s.accent2 && /^#[0-9a-fA-F]{6}$/.test(s.accent2)) style.setProperty('--accent-2', s.accent2);
    }

    // Browser chrome colour
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', vars['--bg']);
    IW._activeSettings = s;
    IW._activeTheme = theme;
    return s;
  };
})();
