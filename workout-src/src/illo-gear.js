/* Exercise figures, 3 of 3: the gym. One kit of parts, so every machine is built from the same steel, pads and iron.
   A pose's props(J, t) returns layers of these: b behind everything, m over the far arm (or under arms that lie behind the body), n over the
   far leg, u over arms that lie behind the body, l over the legs of a figure seen from the front, f in front of the body and under the hand
   that holds it, t on top of all. */
(function () {
  'use strict';
  var U = ILLO._, G = U.G, RAD = U.RAD, n = ILLO.draw.n, end = false;
  function cl(c) { return c.split(' ').map(function (x) { return 'il-' + x; }).join(' '); }
  function ln(a, b, w, c) { return '<path class="' + cl(c) + '" stroke-width="' + n(w) + '" d="M' + n(a[0]) + ' ' + n(a[1]) + 'L' + n(b[0]) + ' ' + n(b[1]) + '"/>'; }
  function ci(p, r, c, w) { return '<circle class="' + cl(c) + '" cx="' + n(p[0]) + '" cy="' + n(p[1]) + '" r="' + n(r) + '"' + (w ? ' stroke-width="' + w + '"' : '') + '/>'; }
  function rc(x, y, w, h, r, c) { return '<rect class="' + cl(c) + '" x="' + n(x) + '" y="' + n(y) + '" width="' + n(w) + '" height="' + n(h) + '" rx="' + n(r) + '"/>'; }
  /* the lit edge of a tube faces the light, up and to the left; keep says which side, for tubes that turn */
  function off(a, b, k, keep) { var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, x = -dy / l, y = dx / l; if (keep ? keep < 0 : x * -0.5 + y * -0.86 < 0) { x = -x; y = -y; } return [[a[0] + x * k, a[1] + y * k], [b[0] + x * k, b[1] + y * k]]; }
  function shrink(a, b, k) { var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; if (l < 2 * k) k = l * 0.3; return [[a[0] + dx / l * k, a[1] + dy / l * k], [b[0] - dx / l * k, b[1] - dy / l * k]]; }
  function tube(a, b, w, keep) { var o = off(a, b, w * 0.24, keep), s = shrink(o[0], o[1], 0.5); return ln(a, b, w, 'gs') + ln(s[0], s[1], w * 0.26, 'gh'); }
  function bar(a, b, w, keep) { var o = off(a, b, w * 0.2, keep), s = shrink(o[0], o[1], 0.4); return ln(a, b, w, 'gw') + ln(s[0], s[1], w * 0.24, 'gl'); }
  /* a pad between two points, w thick, its bright edge up (or on the side keep says) */
  function pad(a, b, w, keep) {
    var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 0.1, x = dx / l, y = dy / l, e = w > 8 ? 2.6 : 1.9, h = w > 8 ? w : w * 0.92, L = l + e * 2, r = Math.min(h * 0.36, 2.3);
    if (keep ? keep < 0 : (-y * -0.5 + x * -0.86) > 0) { x = -x; y = -y; }
    return '<g transform="matrix(' + n(x) + ' ' + n(y) + ' ' + n(-y) + ' ' + n(x) + ' ' + n((a[0] + b[0]) / 2) + ' ' + n((a[1] + b[1]) / 2) + ')">' + rc(-L / 2 + 0.9, h * 0.1, L - 1.8, h * 0.52, 0.9, 'pd') + rc(-L / 2, -h / 2, L, h * 0.86, r, 'pf') + rc(-L / 2 + 1, -h / 2 + 0.7, L - 2, Math.min(1.1, h * 0.18), 0.55, 'ph') + '</g>';
  }
  function hexa(p, r, c) { var i, s = ''; for (i = 0; i < 6; i++) s += (i ? 'L' : 'M') + n(p[0] + Math.cos(i * 60 * RAD) * r) + ' ' + n(p[1] + Math.sin(i * 60 * RAD) * r); return '<path class="' + cl(c) + '" d="' + s + 'Z"/>'; }
  function foot(x) { return rc(x - 3.6, G - 2.4, 7.2, 2.6, 1.2, 'gd'); }
  function back(J, w) { return [-J.f2[0] * w, -J.f2[1] * w]; }

  var K = {
    tube: function (x1, y1, x2, y2, w, keep) { return tube([x1, y1], [x2, y2], w || 3.2, keep); },
    bar: function (x1, y1, x2, y2, w, keep) { return bar([x1, y1], [x2, y2], w || 3, keep); },
    pad: function (x1, y1, x2, y2, w, keep) { return pad([x1, y1], [x2, y2], w || 6.4, keep); },
    /* a post down to the floor on its own foot */
    post: function (x1, y1, x2, y2) { x2 = x2 == null ? x1 : x2; y2 = y2 == null ? G - 1 : y2; return tube([x1, y1], [x2, Math.min(y2, G - 1.6)], 3.2) + (y2 >= G - 1.2 ? foot(x2) : ''); },
    rail: function (x1, x2) { return rc(x1 - 1.4, G - 2.9, x2 - x1 + 2.8, 3.1, 1.3, 'gf') + rc(x1 - 0.4, G - 2.5, x2 - x1 + 0.8, 0.75, 0.4, 'gg') + rc(x1 - 1.4, G - 2.9, 3, 3.1, 1.2, 'gd') + rc(x2 - 1.6, G - 2.9, 3, 3.1, 1.2, 'gd'); },
    bench: function (x1, x2, y) { var a = x1 + 8, b = x2 - 8; return tube([a, y + 4], [a, G - 2], 3) + tube([b, y + 4], [b, G - 2], 3) + rc(a - 4, G - 2.5, 8, 2.7, 1.2, 'gd') + rc(b - 4, G - 2.5, 8, 2.7, 1.2, 'gd') + tube([x1 + 4, y + 4], [x2 - 4, y + 4], 2.4) + pad([x1, y], [x2, y], 6.4); },
    /* a pad that faces us, standing: a backrest */
    slab: function (x, y1, y2, w) { return rc(x - w / 2, y1, w, y2 - y1, 2.8, 'pf') + rc(x - w / 2 + 1.5, y1 + 1.4, w - 3, 1.1, 0.55, 'ph'); },
    box: function (x, y, w, h) { return rc(x, y, w, h, 2.2, 'pf') + rc(x + 1.2, y + 0.9, w - 2.4, 1.2, 0.6, 'ph'); },
    /* the pad behind a leaning or seated back; from and to run along the back from hip to shoulder */
    backPad: function (J, from, to, w) { var a = U.add(U.add(J.hip, back(J, 1), w || 9.4), J.d1, from), b = U.add(U.add(J.sh, back(J, 1), w || 9.4), J.d2, to); return pad(a, b, 6.4); },
    stack: function (x, y0) { var i, w = 10.4, l = x - 5.2, s = rc(l, y0 || 3, w, 104 - (y0 ? y0 - 3 : 0), 2.6, 'gt') + ln([l + 2.6, (y0 || 3) + 5], [l + 2.6, 103], 0.7, 'gh') + ln([l + w - 2.6, (y0 || 3) + 5], [l + w - 2.6, 103], 0.7, 'gh'); for (i = 0; i < 9; i++) s += rc(l + 1.1, 70 + i * 3.7, w - 2.2, 3.05, 0.7, 'wf' + (i % 2 ? ' lo' : '')); return s + rc(x - 0.5, 60, 1, 11, 0.4, 'wf') + rc(l - 2.4, G - 2.9, w + 4.8, 3.1, 1.3, 'gd'); },
    column: function (x, y) { var l = x - 5.2; return rc(l, y, 10.4, 107 - y, 2.6, 'gt') + ln([l + 2.6, y + 5], [l + 2.6, 103], 0.7, 'gh') + ln([l + 7.8, y + 5], [l + 7.8, 103], 0.7, 'gh') + rc(l - 2.4, G - 2.9, 15.2, 3.1, 1.3, 'gd'); },
    mast: function (x, y) { return tube([x, y || 4], [x, G - 2], 4.4) + rc(x - 6, G - 2.9, 12, 3.1, 1.3, 'gd'); },
    cable: function (a, b) { return ln(a, b, 0.95, 'gc'); },
    pulley: function (p) { return ci(p, 3.1, 'wf') + ci(p, 1.9, 'gl nf', 0.6) + ci(p, 0.8, 'lf'); },
    /* ---- what the hands hold; seen end-on it covers the hand ---- */
    plate: function (p, r) { end = true; r += 0.4; return ci(p, r - 3.2, 'gz') + ci(p, r - 1.75, 'gw nf', 3.5) + ci(p, r - 0.95, 'gl nf', 0.45) + ci(p, r - 3, 'gq nf', 0.5) + (r > 7.5 ? ci(p, r * 0.4, 'gw nf', 0.8) : '') + ci(p, 2.35, 'wf') + ci(p, 1.15, 'lf'); },
    dbEnd: function (p, r) { end = true; r = r || 4.5; return hexa(p, r, 'wf hx') + hexa(p, r * 0.69, 'gl nf hl') + ci(p, r * 0.28, 'lf'); },
    dbSide: function (p, deg, k) { k = k || 1; return '<g transform="translate(' + n(p[0]) + ' ' + n(p[1]) + ') rotate(' + n(deg || 0) + ')">' + '<path class="il-gw" stroke-width="' + n(2 * k) + '" d="M' + n(-3 * k) + ' 0H' + n(3 * k) + '"/>' + rc(-7.4 * k, -4.1 * k, 4.4 * k, 8.2 * k, 1.3, 'wf') + rc(3 * k, -4.1 * k, 4.4 * k, 8.2 * k, 1.3, 'wf') + '<path class="il-gl il-bt" stroke-width="0.7" d="M' + n(-6.3 * k) + ' ' + n(-2.9 * k) + 'V' + n(2.9 * k) + 'M' + n(4.1 * k) + ' ' + n(-2.9 * k) + 'V' + n(2.9 * k) + '"/></g>'; },
    grip: function (p, r) { end = true; r = r || 1.75; return ci(p, r, 'wf') + ci(p, r * 0.43, 'lf'); },
    ball: function (p, r) { return ci(p, r, 'pf') + ci([p[0] - r * 0.25, p[1] - r * 0.3], r * 0.42, 'ph'); },
    bell: function (p, deg) { return '<g transform="translate(' + n(p[0]) + ' ' + n(p[1]) + ') rotate(' + n(deg || 0) + ')"><path class="il-gw il-nf" stroke-width="1.9" d="M-2.9 5.2C-4.1 1.2 -2.6 -1.1 0 -1.1C2.6 -1.1 4.1 1.2 2.9 5.2"/>' + '<circle class="il-wf" cx="0" cy="8.4" r="5.3"/><path class="il-gl il-nf" stroke-width="0.6" d="M-3.4 6.4C-2.4 4.9 -1 4.5 0.4 4.6"/></g>'; },
    /* a barbell across the picture; over: how far it runs past the hands; pl: half the height of its plates, none when false */
    barFront: function (a, b, over, pl) {
      var x1 = a[0] - over, x2 = b[0] + over, y1 = a[1], y2 = b[1], h = pl || 8, s = bar([x1, y1], [x2, y2], 2); if (pl === false) return s;
      function pt(x, y, k) { return rc(x + (k < 0 ? 0.2 : -3), y - h, 2.8, h * 2, 1.1, 'wf') + rc(x + (k < 0 ? -2.5 : 0.1), y - h * 0.74, 2.4, h * 1.48, 1, 'wf') + '<path class="il-gl il-bt" stroke-width="0.5" d="M' + n(x + (k < 0 ? 1.1 : -2.1)) + ' ' + n(y - h + 1.4) + 'V' + n(y + h - 1.4) + '"/>'; }
      return s + pt(x1 + 3, y1, -1) + pt(x2 - 3, y2, 1);
    },
    /* the wheel of a cardio machine and its spokes, turning with a */
    wheel: function (c, r, a) { var s = ci(c, r, 'gt') + ci(c, r - 1.2, 'gs nf', 2.4), i; for (i = 0; i < 3; i++) { var q = (a || 0) + i * Math.PI / 3; s += ln([c[0] - Math.cos(q) * (r - 2.4), c[1] - Math.sin(q) * (r - 2.4)], [c[0] + Math.cos(q) * (r - 2.4), c[1] + Math.sin(q) * (r - 2.4)], 0.9, 'gs'); } return s + ci(c, 2.2, 'wf') + ci(c, 0.9, 'lf'); },
    /* the same thing in the far hand, set back like the far arm */
    far: function (s) { return '<g class="il-g2" transform="translate(2.3 -1.1)">' + s + '</g>'; },
    pair: function (s) { return { m: [K.far(s)], f: [s] }; }
  };
  ILLO.kit = K;
  ILLO.gear = function (F) {
    end = false; var ex = F.ex, p = ex.props ? ex.props(F.J, F.t, ex) || {} : {}, g = {};
    ['b', 'm', 'n', 'u', 'l', 'f', 't'].forEach(function (k) { g[k] = p[k] ? (p[k].join ? p[k].join('') : p[k]) : ''; });
    g.hold = p.hold != null ? p.hold : !!g.f && !end;
    /* seen from behind, a bar is on the far side of the head and the hands close over it */
    if (F.v === 'back' && g.f && !end) { g.b += g.f; g.f = ''; }
    return g;
  };
})();
