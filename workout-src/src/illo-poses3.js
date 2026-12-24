/* Poses, 3 of 4: everything that goes round: running, walking, machines, and the figures for outdoors.
   A foot on the ground stays where it was put: the ground (or the belt) carries it back at one speed, and only then does it lift and swing. */
(function () {
  'use strict';
  var EX = ILLO.EX, U = ILLO._, K = ILLO.kit, D = ILLO.draw, n = D.n, dir = U.dir, add = U.add, smooth = U.smooth, G = U.G, RAD = U.RAD, AN = 105.8, TAU = Math.PI * 2;
  function mix(a, b, t) { return a + (b - a) * t; }
  function frac(x) { return x - Math.floor(x); }
  function soft(x) { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (x * 6 - 15) + 10); }
  /* a closed curve through rows of [moment, value, value, …]: speed and change of speed both run on without a break, also from the end to the start */
  function ring(T) {
    var m = T.length, w = T[0].length - 1, H = T.map(function (r, i) { return frac(T[(i + 1) % m][0] - r[0]) || 1; }), Z = [], q, i, j, k, f;
    for (q = 1; q <= w; q++) {
      var A = T.map(function (r, i) { var e = (i + m - 1) % m, z = (i + 1) % m, o = []; for (j = 0; j < m; j++) o.push(0); o[e] += H[e]; o[i] += 2 * (H[e] + H[i]); o[z] += H[i]; o.push(6 * ((T[z][q] - r[q]) / H[i] - (r[q] - T[e][q]) / H[e])); return o; });
      for (i = 0; i < m; i++) for (j = 0; j < m; j++) if (j !== i) { f = A[j][i] / A[i][i]; if (f) for (k = i; k <= m; k++) A[j][k] -= f * A[i][k]; }
      Z.push(A.map(function (r, i) { return r[m] / r[i]; }));
    }
    return function (t) {
      t = frac(t); var i = m - 1, z, a, b, h; while (i > 0 && T[i][0] > t) i--; if (T[i][0] > t) i = m - 1; z = (i + 1) % m; h = H[i]; b = frac(t - T[i][0]) / h; a = 1 - b;
      return Z.map(function (M, q) { return a * T[i][q + 1] + b * T[z][q + 1] + ((a * a * a - a) * M[i] + (b * b * b - b) * M[z]) * h * h / 6; });
    };
  }
  /* the ankle of a foot whose ball is at x on the ground, with the heel up by a degrees, or the toes when a is negative */
  function plant(x, a, y) { var c = Math.cos(a * RAD), s = Math.sin(a * RAD); y = y || 108.8; return a < 0 ? [x - 9.3 + 2.4 * c + 3 * s, y + 2.4 * s - 3 * c, a] : [x - 6.9 * c + 3 * s, y - 6.9 * s - 3 * c, a]; }
  /* One foot through a stride, from [moment, ankle, height, angle] rows. On the ground (the share s) the ball of the foot goes back at one speed from x0 to x1
     while the heel comes up; in the air the leg folds and unfolds as it does in people: rows of [moment, thigh forward, knee bent, foot angle]. */
  function stride(o, hip) {
    var R = o.heel.map(function (h) { var p = plant(mix(o.x0, o.x1, h[0] / o.s), h[1]); return [h[0], p[0], p[1], p[2]]; });
    o.air.forEach(function (r) { var h = r[1] * RAD, k = (r[1] - r[2]) * RAD; R.push([r[0], 24 * Math.sin(h) + 23.5 * Math.sin(k), hip(r[0]) + 24 * Math.cos(h) + 23.5 * Math.cos(k), r[3]]); });
    return ring(R);
  }
  function feet(foot, t, x) { return [t, t + 0.5].map(function (q) { var f = foot(q); return [x + f[0], f[1], -1, f[2]]; }); }
  function swing(t, k, amp, bend, mid) { var a = Math.sin(TAU * t) * amp; return ['fk', mid - a, mid - a - bend - k * Math.sin(TAU * t)]; }

  /* ================= RUNNING AND WALKING ================= */
  /* the hips: running, lowest in the middle of a step and highest when both feet are off the ground; walking, the other way round */
  var bounce = ring([[0, 59.6], [0.15, 61.2], [0.31, 57.9], [0.42, 56.7], [0.5, 59.6], [0.65, 61.2], [0.81, 57.9], [0.92, 56.7]]);
  function runY(t) { return bounce(t)[0]; }
  function walkY(t) { return 59.3 + 0.7 * Math.cos(2 * TAU * (t - 0.06)); }
  var RUN = { s: 0.32, x0: 17.1, x1: -13.62, heel: [[0, -5], [0.04, 0], [0.1, 0], [0.16, 2], [0.22, 12], [0.28, 34], [0.32, 50]], air: [[0.41, -11, 38, 74], [0.5, 3, 66, 82], [0.58, 18, 90, 82], [0.66, 31, 100, 72], [0.74, 39, 87, 47], [0.82, 40, 58, 17], [0.9, 34, 27, -3]] };
  var WALK = { s: 0.62, x0: 19.5, x1: -11, heel: [[0, -17], [0.08, -3], [0.15, 0], [0.24, 0], [0.33, 2], [0.42, 9], [0.5, 21], [0.57, 37], [0.62, 48]], air: [[0.7, 12, 60, 46], [0.8, 25, 45, 10], [0.9, 24, 15, -13]] };
  var runFoot = stride(RUN, runY), walkFoot = stride(WALK, walkY);
  function runner(x, lean) {
    return function (t) { return { hip: [x, runY(t)], t: lean, head: 4, hands: [swing(t + 0.75, 14, 33, 92, 97), swing(t + 0.25, 14, 33, 92, 97)], feet: feet(runFoot, t, x) }; };
  }
  function walker(x, lean, arms) {
    return function (t) { return { hip: [x, walkY(t)], t: lean, hands: arms || [swing(t + 0.75, 8, 20, 22, 92), swing(t + 0.25, 8, 20, 22, 92)], feet: feet(walkFoot, t, x) }; };
  }
  /* the belt: its marks travel with the foot that stands on it */
  function belt(t, o, x1, x2) { var v = (o.x0 - o.x1) / o.s, s = '', step = v / 4, x; for (x = x2 + 2 - frac(t * 4) * step; x > x1; x -= step) s += 'M' + n(Math.min(x, x2 - 2)) + ' ' + n(G + 1) + 'H' + n(Math.max(x1, Math.min(x2 - 2, x - 4))); return '<path class="il-gh il-bt" stroke-width="1" d="' + s + '"/>'; }
  function treadmill(t, o) { return K.tube(8, G + 1.6, 100, G + 1.6, 3.4) + belt(t, o, 10, 98) + K.tube(94, G + 0.6, 101, 56, 3.2) + K.bar(101, 56, 88, 52.6, 3) + K.tube(100.4, 60, 84, 60, 2.4); }
  EX['run'] = { v: 'side', hot: ['quads', 'calves'], period: 760, el: [-1, -1], fn: runner(50, -81), props: function (J, t) { return { b: treadmill(t, RUN) }; } };
  EX['walk'] = { v: 'side', hot: ['glutes', 'calves'], period: 1240, rot: -7, el: [-1, -1], box: [-7, 0, 121], fn: walker(50, -77), props: function (J, t) { return { b: treadmill(t, WALK) }; } };
  EX['farmer-walk'] = { v: 'side', hot: ['forearms', 'traps'], period: 1240, el: [-1], fn: walker(56, -89, [['fk', 91, 89]]),
    props: function (J) { return K.pair(K.dbSide(add(J.hand[0], [0, 1], 1.5), 0)); } };
  /* Walking lunges: step, sink until the back knee is just above the floor, rise and bring the back foot through. His hips stay in the middle of the picture. */
  var sway = ring([[0, 0], [0.1, -2], [0.3, -9], [0.44, -13.3], [0.76, -11.3], [0.92, -0.6]]), sink = ring([[0, 66.4], [0.12, 73.6], [0.3, 80], [0.42, 80], [0.6, 69], [0.76, 59.6], [0.88, 60]]);
  function lungeX(g) { return -20.5 + 41 * g + sway(g)[0]; }                         /* how far the hips are along one step of 41 */
  function lungeFoot(t) {                                                          /* t runs over two steps: in front, then behind, then through the air to the front */
    if (t < 1.44) return plant(t < 1 ? 6.9 : -34.1, -8 * (1 - soft(t / 0.14)) + 70 * soft((t - 0.72) / 0.5));
    var q = (t - 1.44) / 0.56, s = soft(q), p = plant(-34.1, 70), e = plant(47.9, -8), u = 4 * q * (1 - q);
    return [mix(p[0], e[0], s), mix(p[1], e[1], s) - 8 * u * u * u, mix(70, -8, s)];
  }
  EX['walking-lunge'] = { v: 'side', hot: ['quads', 'glutes'], period: 4400, still: 0.18, el: [-1],
    fn: function (t) { var h = frac(t) * 2, g = frac(h), x = lungeX(g), a = lungeFoot(h < 1 ? g : g + 1), b = lungeFoot(h < 1 ? g + 1 : g); return { hip: [54, sink(g)[0]], t: -87, hands: [['fk', 91, 88]], feet: [a, b].map(function (f) { return [54 + f[0] - x, f[1], -1, f[2]]; }) }; },
    props: function (J, t) { var g = frac(t * 2), d = K.pair(K.dbEnd(J.hand[0])), o = 54 - lungeX(g), s = '', x; for (x = o - 82; x < 140; x += 20.5) if (x > -30) s += 'M' + n(x) + ' 113.4H' + n(x + 8) + 'V114.6H' + n(x) + 'Z'; d.b = '<path class="il-gg" d="' + s + '"/>'; return d; } };

  /* ================= MACHINES ================= */
  /* the steps come down like an escalator; the standing foot rides one down, the other climbs two higher */
  var SX = 14, SY = 11;
  function stairFoot(t) { t = frac(t); var s = 0.6, k; if (t < s) { k = t / s; return [72 - 2 * SX * s * k, 75.6 + 2 * SY * s * k, k > 0.72 ? 26 * smooth(0.72, 1, k) : 0]; } k = (t - s) / (1 - s); var q = smooth(0, 1, k); return [mix(72 - 2 * SX * s, 72, q), mix(75.6 + 2 * SY * s, 75.6, q) - 7.5 * Math.sin(Math.PI * Math.pow(q, 0.8)), 26 * (1 - smooth(0, 0.5, k)) + 10 * Math.sin(Math.PI * q)]; }
  EX['stairs'] = { v: 'side', hot: ['quads', 'glutes'], period: 1700, el: [-1],
    fn: function (t) { return { hip: [52, 45.6 + 0.8 * Math.cos(2 * TAU * (t - 0.05))], t: -80, hands: [[81, 34, 1]], feet: [stairFoot(t), stairFoot(t + 0.5)].map(function (f) { return [f[0], f[1], -1, f[2]]; }) }; },
    props: function (J, t) {
      var o = frac(t * 2), s = '', i, x, y; for (i = 0; i < 7; i++) { x = 97 + SX - (i + o) * SX; y = 57.9 - SY + (i + o) * SY; s += (i ? 'V' : 'M112 ') + n(Math.min(108.6, Math.max(50, y))) + 'H' + n(Math.min(112, Math.max(30, x))); }
      return { b: K.tube(108, 58, 97, 22, 3.2) + K.bar(97, 22, 86, 27, 3) + K.tube(80, 35.4, 103, 41.6, 2.8) + '<path class="il-pf" d="' + s + 'V108.6H112Z"/>' + K.rail(30, 112) + K.tube(111, 54, 111, G - 2, 3.2) };
    } };
  /* two long arms: the pedals ride on them between the wheel in front and the ramp behind, the handles swing against the feet */
  function crank(t) { var a = t * TAU, c = [92 + 11.5 * Math.cos(a), 86 + 11.5 * Math.sin(a)], r = [18 + 13 * Math.cos(a) * 0.95, 101], k = 0.46; return { c: c, r: r, p: [mix(r[0], c[0], k), mix(r[1], c[1], k)] }; }
  EX['elliptical'] = { v: 'side', hot: ['quads', 'glutes'], period: 1500, el: [-1, -1],
    fn: function (t) { var a = crank(t).p, b = crank(t + 0.5).p, s = Math.cos(t * TAU); return { hip: [50, 49.4 + 0.7 * Math.cos(2 * t * TAU)], t: -86, hands: [[72.6 - 7.4 * s, 39, 1], [72.6 + 7.4 * s, 39, 1]], feet: [a, b].map(function (p, i) { var q = plant(p[0] + 6.9, 17 + 14 * Math.sin((t + i * 0.5) * TAU + 4.2), p[1] - 2.4); return [q[0], q[1], -1, q[2]]; }) }; },
    props: function (J, t) {
      var a = crank(t), b = crank(t + 0.5); function arm(q) { return K.tube(q.r[0], q.r[1], q.c[0], q.c[1], 2.6, 1) + K.bar(q.p[0] - 8, q.p[1] - 0.8, q.p[0] + 10, q.p[1] - 1.6, 2.4, 1); } function handle(h) { return K.tube(h[0], h[1], 82, 74, 2.6, 1); }
      return { b: K.rail(12, 106) + K.tube(8, 103.2, 40, 103.2, 2.4) + K.tube(82, 78, 88, G - 2, 3.2) + K.tube(82, 76, 90, 30, 3) + K.wheel([92, 86], 15, t * TAU) + arm(b) + handle(J.hand[1]), n: arm(a), f: handle(J.hand[0]), hold: true };
    } };
  /* the foot on a pedal: flat on the way down, the heel up on the way back */
  function cycle(hx, hy, c, r, t, lift) { var a = t * TAU; return [0, Math.PI].map(function (o) { var p = [c[0] + r * Math.cos(a + o), c[1] + r * Math.sin(a + o)], f = 21 + 14 * Math.sin(a + o + 4.3), q = plant(p[0], f, p[1] - (lift || 1.4)); return [q[0], q[1], -1, q[2]]; }); }
  function pedal(c, r, t, i) { var a = t * TAU + i * Math.PI, p = [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; return K.bar(c[0], c[1], p[0], p[1], 2.2, 1) + K.bar(p[0] - 3.4, p[1], p[0] + 3.4, p[1], 1.9, 1); }
  var BC = [62, 91];
  EX['bike'] = { v: 'side', hot: ['quads'], period: 1150, el: [-1],
    fn: function (t) { return { hip: [45, 57.4], t: -57, head: -18, hands: [[84.6, 46.6, 1]], feet: cycle(45, 57.4, BC, 8.6, t) }; },
    props: function (J, t) { return { b: K.rail(32, 108) + K.tube(46, 68, 52, 91, 3.2) + K.tube(52, 91, 90, 91, 3.2) + K.tube(68, 91, 86, 62, 3.2) + K.tube(86, 62, 84.6, 48, 3.2) + K.tube(47, 90, 41, G - 2, 3.2) + K.wheel([92, 91], 13, t * TAU * 2) + K.pad(38, 66, 51, 66, 4.6) + K.bar(80, 47.4, 91, 48.6, 3) + pedal(BC, 8.6, t, 1), f: pedal(BC, 8.6, t, 0) + K.ball(BC, 3), hold: false }; } };
  /* the same bike with arms: a handle comes back while the foot on its side pushes down */
  EX['air-bike'] = { v: 'side', hot: ['quads', 'back'], period: 1000, el: [-1, -1],
    fn: function (t) { var s = -Math.sin(t * TAU); return { hip: [45, 57.4], t: -72, head: -4, hands: [[74 + 7.5 * s, 42, 1], [74 - 7.5 * s, 42, 1]], feet: cycle(45, 57.4, BC, 8.6, t) }; },
    props: function (J, t) { function handle(h) { return K.tube(h[0], h[1], 80, 88, 2.8, 1); } return { b: K.rail(32, 110) + K.tube(46, 68, 52, 91, 3.2) + K.tube(52, 91, 92, 91, 3.2) + K.tube(47, 90, 41, G - 2, 3.2) + K.wheel([92, 87], 17, t * TAU * 2) + K.pad(38, 66, 51, 66, 4.6) + handle(J.hand[1]) + pedal(BC, 8.6, t, 1), f: handle(J.hand[0]) + pedal(BC, 8.6, t, 0) + K.ball(BC, 3), hold: true }; } };
  /* legs, then back, then arms; and the other way round on the way forward */
  EX['rower'] = { v: 'side', hot: ['back', 'quads'], still: 0.86, el: [-1],
    at: function (t) {
      var l = smooth(0, 0.66, t), b = smooth(0.22, 0.9, t), a = soft((t - 0.42) / 0.58), hip = [mix(59, 38.5, l), 87.6], back = mix(-67, -108, b), s = add(hip, dir(back), 30.5), h = [mix(s[0] + 31.2, s[0] + 13.4, a), 0]; h[1] = mix(mix(72.5, 71.6, l), 74.4, a);
      return { hip: hip, t: back, head: mix(-10, 6, b), sx: mix(1.6, -1, a), hands: [[h[0], h[1], 1]], feet: [[84, 95.6, -1, -48]] };
    }, props: function (J) { var h = J.hand[0]; return { b: K.tube(16, 97.8, 96, 97.8, 3.2) + K.tube(22, 98, 22, G - 2, 3) + K.rail(14, 30) + K.wheel([107, 88], 14, 0) + K.tube(96, 97.8, 107, G - 2, 3.2) + K.rail(98, 118) + K.cable(h, [104, 77]) + K.tube(91, 87, 86, 101.4, 4.6) + K.bar(J.hip[0] - 7, J.hip[1] + 7.6, J.hip[0] + 7, J.hip[1] + 7.6, 3.6), f: K.grip(h, 2) }; } };
  /* the rope passes under the feet at the top of the hop: behind him on its way up, in front of him on its way down */
  var NONE = '<path class="il-gc il-nf" stroke-width="1.5" d="M0 0"/>';
  EX['jump-rope'] = { v: 'front', mirror: true, z: 0.9, hot: ['calves'], period: 620, box: [-3, -4.2, 125],
    fn: function (t) { var c = Math.max(0, Math.cos(t * TAU) + 0.35) / 1.35, hop = 4.6 * c * c * c * (c * (c * 6 - 15) + 10), k = 0.5 - 0.5 * Math.cos(t * TAU); k = k * k * 1.5; return { hip: [60, 58.9 - hop + k], hands: [['fk', 118 + 3 * Math.sin(t * TAU), 146 + 6 * Math.sin(t * TAU)]], feet: [['z', 1.4, AN - 58.9 - k, 0, 0.06, 0, 1]] }; },
    props: function (J, t) {
      var a = J.hand[0], b = J.hand[1], c = Math.cos(t * TAU), y = a[1] + (109.6 - a[1]) * c, w = 9 + 7 * Math.abs(c), p = '<path class="il-gc il-nf" stroke-width="1.5" d="M' + n(a[0]) + ' ' + n(a[1]) + 'C' + n(a[0] - w) + ' ' + n(mix(a[1], y, 0.75)) + ' ' + n(a[0] - w * 0.3) + ' ' + n(y) + ' 60 ' + n(y) + 'C' + n(b[0] + w * 0.3) + ' ' + n(y) + ' ' + n(b[0] + w) + ' ' + n(mix(b[1], y, 0.75)) + ' ' + n(b[0]) + ' ' + n(b[1]) + '"/>';
      return frac(t) < 0.5 ? { b: p, f: NONE, hold: true } : { b: NONE, f: p, hold: true };
    } };
  /* hands and shoulders still, one knee to the chest while the other leg goes back */
  var climbFoot = ring([[0, 9.8, 101.5, 78], [0.08, 10.6, 101.2, 80], [0.24, 28, 94.4, 88], [0.4, 46.6, 96.6, 66], [0.47, 47.8, 97.2, 63], [0.55, 45.6, 96.4, 66], [0.72, 26.5, 94.6, 88], [0.88, 10.8, 101, 80]]);
  function climb(t) { var f = climbFoot(t); return [f[0], f[1], -1, f[2]]; }
  EX['mountain-climber'] = { v: 'side', hot: ['abs'], period: 1100, still: 0.42, flat: [0], el: [-1],
    fn: function (t) { var y = 78.6 + 0.6 * Math.cos(2 * TAU * t), x = 81.6 - Math.sqrt(30.5 * 30.5 - (y - 75.4) * (y - 75.4)); return { hip: [x, y], t: Math.atan2(75.4 - y, 81.6 - x) / RAD, head: -14, hands: [[81.6, 106.5, 1]], feet: [climb(t), climb(t + 0.5)] }; } };

  /* ================= OUTDOORS: under a sky with a sun, on a road that moves or in water ================= */
  function L(a, b, w, c) { return '<path class="' + c + '" stroke-width="' + w + '" d="M' + n(a[0]) + ' ' + n(a[1]) + 'L' + n(b[0]) + ' ' + n(b[1]) + '"/>'; }
  /* The sky follows the clock: the app sets data-tod (morning, day, evening, night) on the page and the stylesheet
     moves and recolours the sun, or swaps it for the moon and stars. Everything is drawn; CSS picks what shows. */
  var STARS = [[-12, 14, 0.9], [4, 34, 0.7], [16, 9, 1.1], [31, 24, 0.7], [44, 12, 0.9], [63, 7, 0.7], [76, 18, 1], [88, 42, 0.7], [112, 11, 0.9], [118, 38, 0.8], [130, 22, 1.1], [136, 46, 0.7], [22, 46, 0.8], [124, 6, 0.7]];
  var NIGHT = '<g class="stars">' + STARS.map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '"/>'; }).join('') + '</g><path class="moon" d="M100 16.3A8 8 0 1 0 104.7 26.5A6.4 6.4 0 0 1 100 16.3Z"/>';
  function sky(low) { return NIGHT + '<g style="--sd:' + (low - 74) + 'px"><circle class="sun-h" cx="97" cy="24" r="15"/><circle class="sun" cx="97" cy="24" r="9"/></g>' + '<path class="hill" d="M-24 ' + (low - 3) + 'C-14 ' + (low + 5) + ' -7 ' + (low + 9) + ' 0 ' + (low + 4) + 'C18 ' + (low - 12) + ' 34 ' + (low - 10) + ' 52 ' + (low - 2) + 'C68 ' + (low - 16) + ' 92 ' + (low - 20) + ' 120 ' + (low - 4) + 'C130 ' + (low + 2) + ' 137 ' + (low + 5) + ' 144 ' + (low + 5) + 'V120H-24Z"/>'; }
  /* the road: a ground line and lane dashes that slide back at the speed of the foot on the ground (v: how far in one round, a whole number of dashes) */
  function road(t, v) { var s = L([-24, G + 0.5], [144, G + 0.5], 1, 'rd'), i, x, d = 24, o = frac(t * v / d) * d; for (i = 0; i < 9; i++) { x = -36 + i * d - o; s += L([x, G + 6], [x + 10, G + 6], 2, 'dash'); } return s; }
  EX['out-run'] = { v: 'side', hot: ['quads', 'calves'], period: 760, ground: false, box: [0, 0, 120], el: [-1, -1], fn: runner(56, -79), props: function (J, t) { return { b: sky(96) + road(t, 96) }; } };
  var BB = [57, 92], RW = [29, 92.4], FW = [93, 92.4], HT = [81, 65], ST = [47.6, 68.6], WR = 16, CR = 8;
  function wheel(c, t) { var s = '<circle class="il-gw il-nf" stroke-width="2.3" cx="' + c[0] + '" cy="' + c[1] + '" r="' + WR + '"/>', i; for (i = 0; i < 4; i++) { var d = t * TAU + i * Math.PI / 4, x = Math.cos(d) * (WR - 1.4), y = Math.sin(d) * (WR - 1.4); s += L([c[0] - x, c[1] - y], [c[0] + x, c[1] + y], 0.6, 'il-gc'); } return s + '<circle class="il-wf" cx="' + c[0] + '" cy="' + c[1] + '" r="1.8"/>'; }
  EX['out-ride'] = { v: 'side', hot: ['quads', 'glutes'], period: 900, ground: false, box: [0, 0, 120], el: [-1],
    fn: function (t) { return { hip: [45.6, 56.6], t: -36, head: -30, hands: [[88.6, 60.6, 1]], feet: cycle(45.6, 56.6, BB, CR, t, 1.2) }; },
    props: function (J, t) {
      var f = K.bar(ST[0], ST[1], BB[0], BB[1], 2.6) + K.bar(ST[0], ST[1], HT[0], HT[1], 2.6) + K.bar(HT[0], HT[1], BB[0], BB[1], 2.6) + K.bar(BB[0], BB[1], RW[0], RW[1], 2.1) + K.bar(ST[0], ST[1], RW[0], RW[1], 2) + K.bar(HT[0], HT[1], FW[0], FW[1], 2.4) + K.bar(HT[0], HT[1], 83.4, 60, 2.4) + '<path class="il-gw il-nf" stroke-width="2.3" d="M82 59.8H88C92 59.8 92.6 65.6 88.6 66.6"/>' + K.bar(39.6, 65.8, 51.6, 65.8, 3.6);
      return { b: sky(96) + road(t, 192) + wheel(RW, t * 2) + wheel(FW, t * 2) + pedal(BB, CR, t, 1), n: f, f: pedal(BB, CR, t, 0) + '<circle class="il-wf" cx="' + BB[0] + '" cy="' + BB[1] + '" r="3.2"/>', hold: false };
    } };
  /* front crawl: the arms turn over one after the other, the legs flutter, and the water line crosses the body */
  function water(t, y) { var d = 'M-24 ' + y, x; for (x = -24; x <= 144; x += 6) d += 'L' + x + ' ' + n(y + 1.4 * Math.sin(x / 120 * TAU * 3 - t * TAU)); return '<path class="wa" d="' + d + 'V120H-24Z"/><path class="wl" d="' + d.replace('M-24 ' + y + 'L', 'M') + '"/>'; }
  /* how far the elbow is bent: long in front, bent under the body, nearly straight at the hip, high and bent on the way over the water */
  var crook = ring([[0, 5], [0.12, 12], [0.28, 38], [0.42, 24], [0.52, 12], [0.64, 44], [0.76, 58], [0.88, 28]]);
  function crawl(d) { return ['fk', d, d + crook(d / 360)[0]]; }
  EX['out-swim'] = { v: 'side', hot: ['back', 'delts'], period: 1900, ground: false, still: 0.06, box: [0, 0, 120], el: [1, 1],
    fn: function (t) { var a = t * TAU, k = 9 * Math.sin(3 * a), q = 9 * Math.sin(3 * a - 0.9); return { hip: [52, 75 + 0.6 * Math.sin(2 * a)], t: -5, head: 4, hands: [crawl(360 * t), crawl(360 * t + 180)], feet: [['fk', 177 + k, 187 + 1.5 * q, 167 + 1.5 * q, 0.94, 0.94], ['fk', 177 - k, 187 - 1.5 * q, 167 - 1.5 * q, 0.94, 0.94]] }; },
    props: function (J, t) { return { b: sky(74), t: water(t, 71.5) }; } };
})();
