#!/usr/bin/env python3
"""Generates the bundled sample map for Inkwood."""
import base64
import math
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FONT = ROOT / "resources/web/fonts/fraunces-latin.woff2"
OUT = ROOT / "resources/seed/assets/emberwing-map.svg"

font_b64 = base64.b64encode(FONT.read_bytes()).decode()
rng = random.Random(41)

W, H = 1600, 1000

land_path = (
    "M 352 386 "
    "C 342 330, 372 280, 430 238 "
    "C 468 208, 486 192, 520 196 "
    "C 536 170, 590 156, 656 152 "
    "C 760 130, 900 130, 1000 158 "
    "C 1080 180, 1120 196, 1160 228 "
    "C 1225 260, 1258 292, 1290 330 "
    "C 1330 360, 1352 400, 1340 448 "
    "C 1328 470, 1300 470, 1290 500 "
    "C 1310 540, 1348 548, 1352 590 "
    "C 1360 650, 1320 700, 1290 740 "
    "C 1268 770, 1240 808, 1196 820 "
    "C 1140 858, 1040 872, 950 870 "
    "C 900 868, 860 852, 830 838 "
    "C 790 820, 760 800, 720 790 "
    "C 680 780, 660 800, 630 824 "
    "C 600 848, 552 858, 510 850 "
    "C 470 842, 430 824, 402 794 "
    "C 370 760, 350 730, 336 700 "
    "C 320 668, 320 636, 334 608 "
    "C 316 576, 300 548, 304 512 "
    "C 308 480, 332 458, 344 430 Z"
)

peaks = [
    # Emberfall range (centre)
    (742, 404, 1.20), (778, 418, 1.42), (818, 400, 1.02), (858, 414, 1.30),
    (898, 397, 0.95), (934, 412, 1.12), (706, 438, 0.85), (808, 448, 1.16),
    (892, 442, 0.82), (952, 452, 0.92),
    # Highreach (north-east)
    (1044, 314, 1.10), (1082, 296, 1.48), (1124, 312, 1.02), (1162, 325, 1.32),
    (1200, 302, 0.92), (1072, 348, 0.78), (1132, 358, 0.90), (1188, 352, 0.74),
]

tree_positions = []
for _ in range(40):
    a = rng.uniform(0, math.tau)
    r = math.sqrt(rng.uniform(0, 1))
    x = 524 + math.cos(a) * r * 152
    y = 572 + math.sin(a) * r * 92
    if y < 690 and 360 < x < 700:
        tree_positions.append((round(x, 1), round(y, 1), round(rng.uniform(0.72, 1.18), 2)))

tree_positions += [(682, 512, 0.8), (704, 538, 0.72), (650, 500, 0.9), (722, 578, 0.78)]

waves = [
    (130, 430, 1.0, 0), (250, 330, 0.8, -4), (150, 655, 0.9, 3), (120, 820, 1.05, 0),
    (1440, 250, 0.9, 2), (1500, 395, 1.0, 0), (1465, 545, 0.75, -3), (1510, 790, 0.95, 2),
    (300, 120, 0.8, 1), (1320, 120, 0.85, -2), (1000, 930, 1.1, 0), (1230, 955, 0.8, 3),
    (420, 70, 0.6, 0), (730, 946, 0.7, -2),
]

islands = [
    "M 1402 610 C 1416 592, 1450 590, 1466 608 C 1482 628, 1472 652, 1452 658 C 1428 666, 1400 644, 1396 630 C 1394 622, 1396 616, 1402 610 Z",
    "M 1462 730 C 1472 716, 1500 718, 1510 734 C 1520 750, 1506 766, 1488 764 C 1470 762, 1456 746, 1462 730 Z",
    "M 1322 892 C 1334 876, 1364 878, 1372 896 C 1380 914, 1360 926, 1342 920 C 1328 916, 1316 904, 1322 892 Z",
    "M 144 592 C 154 580, 178 582, 184 596 C 190 612, 172 622, 156 618 C 142 614, 136 602, 144 592 Z",
]

def star_points(cx, cy, outer, inner, points=8):
    coords = []
    for i in range(points * 2):
        r = outer if i % 2 == 0 else inner
        a = -math.pi / 2 + i * math.pi / points
        coords.append((cx + math.cos(a) * r, cy + math.sin(a) * r))
    return " ".join(f"{round(x,1)},{round(y,1)}" for x, y in coords)

mountain_svg = []
for (x, y, s) in peaks:
    mountain_svg.append(
        f'<g transform="translate({x} {y}) scale({s})">'
        '<path d="M0 0 L37 -52 L74 0 Z" fill="#cdb78e" stroke="#6f5b3d" stroke-width="1.7" stroke-linejoin="round"/>'
        '<path d="M37 -52 L74 0 L48 0 Z" fill="#b49c73" opacity="0.55"/>'
        '<path d="M37 -52 L48 -31 L42 -34 L36 -24 L29 -35 L24 -30 Z" fill="#f4ead6" stroke="#6f5b3d" stroke-width="0.8" stroke-linejoin="round"/>'
        '<path d="M9 0 L18 -12 M58 0 L50 -13" stroke="#7c6849" stroke-width="1" opacity="0.5"/>'
        "</g>"
    )
mountains = "\n".join(mountain_svg)

trees_svg = []
for (x, y, s) in tree_positions:
    trees_svg.append(
        f'<g transform="translate({x} {y}) scale({s})">'
        '<path d="M0 0 L0 -12" stroke="#6e6047" stroke-width="2"/>'
        '<path d="M0 -6 C -11 -10, -14 -24, -6 -30 C 0 -35, 10 -31, 10 -22 C 10 -13, 5 -7, 0 -6 Z" fill="#8ea887" stroke="#657d60" stroke-width="1.3"/>'
        '<circle cx="-6" cy="-25" r="7" fill="#93ad8b" opacity="0.9"/>'
        '<circle cx="5" cy="-27" r="6" fill="#829e7c" opacity="0.9"/>'
        "</g>"
    )
trees = "\n".join(trees_svg)

waves_svg = []
for (x, y, s, rot) in waves:
    waves_svg.append(
        f'<g transform="translate({x} {y}) rotate({rot}) scale({s})" fill="none" stroke="#6e8d86" stroke-width="1.6" opacity="0.42">'
        '<path d="M0 0 q 16 -10 32 0 t 32 0"/>'
        '<path d="M8 10 q 16 -10 32 0 t 32 0" opacity="0.7"/>'
        '<path d="M0 20 q 16 -10 32 0 t 32 0" opacity="0.4"/>'
        "</g>"
    )
waves_svg = "\n".join(waves_svg)

islands_svg = "\n".join(
    f'<path d="{d}" fill="#e6d5b2" stroke="#7a6749" stroke-width="2"/>' for d in islands
)

cinder_dots = []
for _ in range(46):
    x = rng.uniform(1080, 1300)
    y = rng.uniform(610, 790)
    if ((x - 1185) / 120) ** 2 + ((y - 700) / 95) ** 2 < 1:
        cinder_dots.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{rng.uniform(0.8, 2.0):.1f}" fill="#7d6a53" opacity="{rng.uniform(0.14, 0.38):.2f}"/>')
cinder_dots = "\n".join(cinder_dots)

dead_trees = []
for (x, y, s) in [(1100, 660, 0.9), (1165, 735, 0.8), (1240, 665, 0.75), (1220, 755, 0.95), (1135, 780, 0.65)]:
    dead_trees.append(
        f'<g transform="translate({x} {y}) scale({s})" stroke="#7e6a52" stroke-width="1.8" fill="none" opacity="0.75">'
        '<path d="M0 0 L0 -22 M0 -15 L-9 -24 M0 -11 L8 -19 M-9 -24 L-12 -30 M8 -19 L11 -26"/>'
        "</g>"
    )
dead_trees = "\n".join(dead_trees)

svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">
<defs>
  <style>@font-face {{ font-family: 'Fraunces'; src: url(data:font/woff2;base64,{font_b64}) format('woff2'); font-weight: 300 800; font-style: normal; }}</style>
  <linearGradient id="sea" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#c9dad1"/><stop offset="0.55" stop-color="#bfd2c8"/><stop offset="1" stop-color="#aec7bd"/>
  </linearGradient>
  <linearGradient id="land" x1="0" y1="0" x2="0.7" y2="1">
    <stop offset="0" stop-color="#f3e7cd"/><stop offset="0.6" stop-color="#ecdcbb"/><stop offset="1" stop-color="#e5d2ab"/>
  </linearGradient>
  <radialGradient id="vignette" cx="0.5" cy="0.45" r="0.75">
    <stop offset="0.55" stop-color="#4a3a22" stop-opacity="0"/>
    <stop offset="1" stop-color="#4a3a22" stop-opacity="0.15"/>
  </radialGradient>
  <filter id="grain" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" result="n"/>
    <feColorMatrix in="n" type="saturate" values="0"/>
    <feComponentTransfer><feFuncA type="linear" slope="0.55"/></feComponentTransfer>
    <feBlend in="SourceGraphic" mode="multiply"/>
  </filter>
  <filter id="rough" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="3" seed="7" result="t"/>
    <feDisplacementMap in="SourceGraphic" in2="t" scale="6" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <filter id="soft" x="-30%" y="-30%" width="160%" height="160%">
    <feDropShadow dx="0" dy="7" stdDeviation="9" flood-color="#4c3b22" flood-opacity="0.22"/>
  </filter>
</defs>

<rect width="{W}" height="{H}" fill="url(#sea)"/>
<g opacity="0.5">
  <ellipse cx="790" cy="500" rx="640" ry="430" fill="none" stroke="#9fb8ae" stroke-width="1.4"/>
  <ellipse cx="790" cy="500" rx="720" ry="470" fill="none" stroke="#9fb8ae" stroke-width="1"/>
</g>
{waves_svg}
<g filter="url(#rough)">
  <path d="{land_path}" fill="none" stroke="#f7f0dd" stroke-width="16" opacity="0.5"/>
  <path d="{land_path}" fill="url(#land)" stroke="#6f5b3d" stroke-width="3.2"/>
</g>
<path d="{land_path}" fill="none" stroke="#6f5b3d" stroke-width="9" stroke-dasharray="1 10" opacity="0.45"/>
<g filter="url(#rough)">
{islands_svg}
</g>

<!-- terrain -->
<g opacity="0.28" fill="none" stroke="#8c7652" stroke-width="1.4">
  <path d="M 430 470 C 500 440, 580 450, 650 430"/>
  <path d="M 390 690 C 500 720, 600 700, 700 742"/>
  <path d="M 930 560 C 1030 540, 1120 560, 1220 540"/>
</g>
{mountains}
{trees}
<g opacity="0.9">
  <g transform="translate(1090 640)">
    <path d="M0 0 C 40 -50, 130 -66, 190 -34 C 226 -14, 246 40, 224 92 C 204 138, 130 160, 64 144 C -6 128, -44 76, -32 34 C -26 14, -14 6, 0 0 Z" fill="#d8c2a7" stroke="#8c7652" stroke-width="2" stroke-dasharray="7 5" opacity="0.85"/>
    {cinder_dots}
    {dead_trees}
    <text x="92" y="88" font-family="Fraunces, Georgia, serif" font-size="22" letter-spacing="7" fill="#6b5a42" opacity="0.7" text-anchor="middle">CINDERWASTE</text>
  </g>
</g>

<!-- rivers -->
<path d="M 872 372 C 812 448, 760 470, 700 502 C 638 536, 604 606, 566 666 C 534 716, 496 742, 458 770" fill="none" stroke="#7d9f99" stroke-width="7" stroke-linecap="round" opacity="0.85"/>
<path d="M 872 372 C 812 448, 760 470, 700 502 C 638 536, 604 606, 566 666 C 534 716, 496 742, 458 770" fill="none" stroke="#a8c3bb" stroke-width="2.6" stroke-linecap="round" opacity="0.9"/>
<path d="M 1116 292 C 1160 330, 1184 366, 1232 386 C 1272 402, 1302 446, 1338 512" fill="none" stroke="#7d9f99" stroke-width="5" stroke-linecap="round" opacity="0.7"/>
<path d="M 704 520 C 694 546, 706 570, 692 596" fill="none" stroke="#7d9f99" stroke-width="3" stroke-linecap="round" opacity="0.7"/>
<ellipse cx="672" cy="616" rx="26" ry="13" fill="#aec9bf" stroke="#7d9f99" stroke-width="2" opacity="0.85"/>

<!-- roads -->
<g fill="none" stroke="#7e6747" stroke-width="2" stroke-dasharray="2 8" stroke-linecap="round" opacity="0.65">
  <path d="M 832 372 C 900 344, 990 320, 1078 274"/>
  <path d="M 818 390 C 744 428, 660 470, 574 528"/>
  <path d="M 548 592 C 520 640, 486 692, 462 728"/>
  <path d="M 866 392 C 940 470, 1020 548, 1120 650"/>
  <path d="M 574 528 C 636 566, 686 590, 700 612" stroke-width="1.5" opacity="0.45"/>
</g>

<!-- the little things -->
<g transform="translate(196 792)" stroke="#6f5b3d" fill="none" stroke-width="2" opacity="0.7">
  <path d="M-38 10 C -20 24, 22 24, 42 6 L 30 2 C 10 12, -16 12, -34 2 Z" fill="#e9d9b8"/>
  <path d="M0 4 L0 -44 L26 -16 L0 -16"/>
  <path d="M0 -44 C -22 -30, -28 -12, -22 0" />
  <path d="M-50 18 q 50 14 100 0" stroke-dasharray="2 6"/>
</g>

<!-- compass rose -->
<g transform="translate(198 214)">
  <circle r="66" fill="#efe3c8" fill-opacity="0.72" stroke="#7d6849" stroke-width="1.5"/>
  <circle r="56" fill="none" stroke="#7d6849" stroke-width="0.8" stroke-dasharray="2 4"/>
  <polygon points="{star_points(0, 0, 52, 13, 8)}" fill="#e3cfa6" stroke="#7d6849" stroke-width="1.2"/>
  <polygon points="{star_points(0, 0, 52, 0, 4)}" fill="#c9a76e" stroke="#7d6849" stroke-width="1.2"/>
  <circle r="5" fill="#6f5b3d"/>
  <text x="0" y="-72" font-family="Fraunces, Georgia, serif" font-size="20" fill="#6f5b3d" text-anchor="middle">N</text>
</g>

<!-- cartouche -->
<g filter="url(#soft)">
  <rect x="430" y="50" width="740" height="104" rx="4" fill="#f4e9d1" stroke="#7d6849" stroke-width="2"/>
  <rect x="439" y="59" width="722" height="86" rx="2" fill="none" stroke="#a58c63" stroke-width="0.9"/>
  <path d="M 430 102 L 406 102 M 1170 102 L 1194 102" stroke="#7d6849" stroke-width="1.4"/>
  <circle cx="398" cy="102" r="3.5" fill="#a97f3c" stroke="#7d6849"/>
  <circle cx="1202" cy="102" r="3.5" fill="#a97f3c" stroke="#7d6849"/>
  <text x="800" y="100" font-family="Fraunces, Georgia, serif" font-size="33" font-weight="600" letter-spacing="7" fill="#4f4028" text-anchor="middle">THE SHATTERED COAST</text>
  <text x="800" y="125" font-family="Fraunces, Georgia, serif" font-size="10.5" letter-spacing="3.6" fill="#7c6a4c" text-anchor="middle">A CARTOGRAPHER&#8217;S SURVEY OF THE EMBERWING REALMS</text>
</g>

<!-- region labels -->
<g font-family="Fraunces, Georgia, serif" fill="#5f5038" text-anchor="middle">
  <text x="522" y="470" font-size="23" letter-spacing="7" opacity="0.62">THE GLASSWOOD</text>
  <text x="1132" y="184" font-size="19" letter-spacing="6" opacity="0.58">HIGHREACH PEAKS</text>
  <text x="876" y="480" font-size="15" letter-spacing="4.5" opacity="0.45" font-style="italic">Emberfall Range</text>
  <text x="604" y="644" font-size="12" letter-spacing="2.6" opacity="0.5" font-style="italic" transform="rotate(54 604 644)">the glass river</text>
  <text x="372" y="884" font-size="14" letter-spacing="4.2" opacity="0.55" font-style="italic">Saltmire Bay</text>
  <text x="984" y="942" font-size="17" letter-spacing="7" opacity="0.38" font-style="italic">The Shattered Sea</text>
  <text x="296" y="108" font-size="12" letter-spacing="4" opacity="0.5" font-style="italic">Here be embers</text>
</g>

<!-- scale -->
<g transform="translate(1180 906)" stroke="#6f5b3d" fill="#6f5b3d" opacity="0.7">
  <path d="M0 0 L220 0 M0 -5 L0 5 M110 -4 L110 4 M220 -5 L220 5" stroke-width="1.4" fill="none"/>
  <rect x="0" y="0" width="55" height="4" fill="#6f5b3d"/>
  <rect x="110" y="0" width="55" height="4" fill="#6f5b3d"/>
  <text x="0" y="20" font-family="Fraunces, Georgia, serif" font-size="10" letter-spacing="2">0</text>
  <text x="98" y="20" font-family="Fraunces, Georgia, serif" font-size="10" letter-spacing="2">50</text>
  <text x="203" y="20" font-family="Fraunces, Georgia, serif" font-size="10" letter-spacing="2">100 LEAGUES</text>
</g>

<!-- border -->
<rect x="22" y="22" width="1556" height="956" fill="none" stroke="#5f4f36" stroke-width="3"/>
<rect x="33" y="33" width="1534" height="934" fill="none" stroke="#8a7450" stroke-width="1"/>
<g fill="none" stroke="#7d6849" stroke-width="1.6" opacity="0.8">
  <path d="M 33 76 L 33 33 L 76 33 M 33 49 L 49 49 L 49 33"/>
  <path d="M 1524 33 L 1567 33 L 1567 76 M 1567 49 L 1551 49 L 1551 33"/>
  <path d="M 33 924 L 33 967 L 76 967 M 33 951 L 49 951 L 49 967"/>
  <path d="M 1567 924 L 1567 967 L 1524 967 M 1567 951 L 1551 951 L 1551 967"/>
</g>

<rect width="{W}" height="{H}" fill="url(#vignette)"/>
<rect width="{W}" height="{H}" filter="url(#grain)" opacity="0.18" style="mix-blend-mode:multiply"/>
</svg>
'''

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(svg)
print(f"wrote {OUT} ({OUT.stat().st_size/1024:.1f} KB)")
