#!/usr/bin/env python3
"""The figure's colours in the extra themes. The default theme has them by hand (--il-… in src/app.css, light and dark); every other theme gets the same
lightness in its own hue, so a figure is as easy to read everywhere. Writes the il-… entries of src/palettes.json; run it after changing the default's colours.
Usage: python3 tools/figure_colors.py"""
import json, math, os, re
S = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'src')
def lin(c): return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
def gam(c): return 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055
def lch(h):
    r, g, b = [lin(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5)]
    l, m, s = [x ** (1 / 3) for x in (0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b, 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b, 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)]
    L, A, B = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
    return L, math.hypot(A, B), math.degrees(math.atan2(B, A)) % 360
def rgb(L, C, H):
    A, B = C * math.cos(math.radians(H)), C * math.sin(math.radians(H))
    l, m, s = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3, (L - 0.1055613458 * A - 0.0638541728 * B) ** 3, (L - 0.0894841775 * A - 1.291485548 * B) ** 3
    return [max(0, min(255, round(255 * gam(max(0, min(1, x)))))) for x in (4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)]
def hexa(c): return '#%02x%02x%02x' % tuple(c)
css = open(os.path.join(S, 'app.css'), encoding='utf-8').read(); dark = re.search(r'/\*@DARK\{\*/(.*?)/\*\}@DARK\*/', css, re.S)
def base(block): return dict(re.findall(r'--(il-[\w-]+):\s*([^;]+);', block))
BASE = {'light': base(css[:dark.start()]), 'dark': base(dark.group(1))}
# hue of the theme's greys, and how colourful they are next to the default's
TINT = {'graphite': (128, 0.42), 'violet': (291, 1.35), 'lime': (118, 1.0), 'blossom': (322, 0.95), 'rainbow': (289, 1.1)}
KEEP = {'il-warm', 'il-castw', 'il-floor', 'il-shade'}                      # orange, and see-through greys that suit every theme
f = os.path.join(S, 'palettes.json'); P = json.load(open(f, encoding='utf-8'))
for name, modes in P.items():
    hue, k = TINT[name]
    for mode, v in modes.items():
        for q in [q for q in v if q.startswith('il-')]: del v[q]
        for q, c in BASE[mode].items():
            if q in KEEP: continue
            m = re.match(r'rgba\((\d+), ?(\d+), ?(\d+), ?([\d.]+)\)', c); L, C, _ = lch(c if not m else hexa([int(m.group(i)) for i in (1, 2, 3)])); x = rgb(L, min(0.075, C * k), hue)
            v[q] = hexa(x) if not m else 'rgba(%d, %d, %d, %s)' % (x[0], x[1], x[2], m.group(4))
open(f, 'w', encoding='utf-8').write(json.dumps(P, indent=1, ensure_ascii=False) + '\n')
print({n: {m: sum(q.startswith('il-') for q in v) for m, v in p.items()} for n, p in P.items()})
