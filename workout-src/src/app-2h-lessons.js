  /* ================= Progress, Lifts: "What your log says" (23 Dec 2026) =================
     Patterns found in the whole log, each with a finding in its title, a small graph of the same dots and one sentence on
     what to make of it. They open after eight full weeks and are patterns, not proof: a difference is only called one when
     it is larger than chance would make it. Lifts home shows the first of them. Order: what a break cost, sets against
     gain, how long a weight takes, rest days before a workout. A lesson the log has too little for is left out. */
  var LF_WEEKS = 8, ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];

  /* What the latest break of ten days and more cost: every lift against its last two sessions before the break, averaged over
     the four weeks before it and the six after. null when there was none, or too little on one of its sides. */
  function lfBreak(B) {
    if (B.brk !== undefined) return B.brk; B.brk = null;
    lfBreaks(B).filter(function (q) { return !q.open; }).reverse().some(function (q) { B.brk = lfBreakOf(B, q); return B.brk; });
    return B.brk;
  }
  function lfBreakOf(B, q) {
    var pre = {}, post = {}, back = -1;
    B.lifts.forEach(function (o) {
      var p = o.tr.filter(function (x) { return x.d < q.a && x.d >= q.a - 28; }), two = p.slice(-2); if (two.length < 2 || o.last.d <= q.b) return; var base = (two[0].v + two[1].v) / 2;
      function put(m, k, x) { (m[k] = m[k] || []).push((x.v / base - 1) * 100); }
      p.forEach(function (x) { put(pre, Math.floor((x.d - q.a) / 7), x); });
      o.tr.forEach(function (x) { var k = Math.floor((x.d - q.b - 1) / 7); if (x.d > q.b && k < 6) put(post, k, x); });
    });
    function pts(m, from) { return Object.keys(m).map(Number).sort(function (a, b) { return a - b; }).filter(function (k) { return m[k].length > 1; }).map(function (k) { return { w: from + k, k: k, v: mean(m[k]) }; }); }
    var n = q.n / 7, A = pts(pre, 0), Z = pts(post, n); if (A.length < 2 || !Z.length || Z[0].k !== 0) return null;
    Z.some(function (p) { if (p.k && p.v >= -0.5) { back = p.k; return true; } return false; });
    var cost = -Z[0].v, soon = B.T - q.b < 42;
    return { a: q.a, b: q.b, n: n, t: q.t, pre: A, post: Z, cost: cost, back: back, say: back > 0 ? ' You had it back in the ' + ORD[back] + ' week.' : soon ? ' You are still coming back.' : ' The way back was slow.',
      head: q.t + (cost < 0.5 ? ' cost you nothing' : ' cost ' + pctN(cost) + (back === 1 ? ', and only for a week' : back > 0 ? ', back after ' + numWord(back) + ' weeks' : soon ? ', and you are still coming back' : ', with a slow way back')) };
  }
  function lfBreakSvg(q, W, H, r, foot) {
    var all = q.pre.concat(q.post), lo = Math.min.apply(null, all.map(function (p) { return p.v; }).concat([0])), hi = Math.max.apply(null, all.map(function (p) { return p.v; }).concat([0])), w0 = q.pre[0].w, w1 = q.post[q.post.length - 1].w; if (hi - lo < 2) hi = lo + 2;
    function X(w) { return r + 2 + (w - w0) / Math.max(1, w1 - w0) * (W - 2 * r - 4); } function Y(v) { return H - foot - r - (v - lo) / (hi - lo) * (H - foot - 2 * r - (foot ? 14 : 2)); }
    function ln(a) { return a.map(function (p, i) { return (i ? 'L' : 'M') + X(p.w).toFixed(1) + ' ' + Y(p.v).toFixed(1); }).join(''); }
    var g0 = q.pre[q.pre.length - 1], g1 = q.post[0], z = q.post[q.post.length - 1], y0 = Y(0), h = '<line class="lf-zero" x1="0" x2="' + W + '" y1="' + y0.toFixed(1) + '" y2="' + y0.toFixed(1) + '"/><path class="lf-gap" d="' + ln([g0, g1]) + '"/><path class="lf-l past" d="' + ln(q.pre) + '"/><path class="lf-l" d="' + ln(q.post) + '"/><path class="lf-node" d="' + all.map(function (p) { return lfRing(X(p.w), Y(p.v), r); }).join('') + '"/>';
    if (foot) {
      var gx = Math.max(46, Math.min(W - 46, (X(g0.w) + X(g1.w)) / 2)), right = X(g1.w) + 60 < W;
      h += '<text x="0" y="' + (y0 - 6).toFixed(1) + '">0%</text><text x="' + gx.toFixed(1) + '" y="' + (H - 3) + '" text-anchor="middle">' + q.t + '</text><text class="lf-name" x="' + (X(g1.w) + (right ? 9 : -9)).toFixed(1) + '" y="' + (Y(g1.v) + 4).toFixed(1) + '" text-anchor="' + (right ? 'start' : 'end') + '">' + pct(g1.v) + '</text>';
      if (q.post.length > 2) h += '<text class="lf-name" x="' + Math.min(W, X(z.w) + 2).toFixed(1) + '" y="' + (Y(z.v) + (Y(z.v) > H - foot - 26 ? -10 : 19)).toFixed(1) + '" text-anchor="end">' + pct(z.v) + '</text>';
    }
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" aria-hidden="true">' + h + '</svg>';
  }
  /* sets a week against the gain since the first workout, a dot a muscle. The advice needs two points between the two sides */
  function lfWorkLesson(B, W) {
    var R = lfKey(B, 'all'), m = lfMap(B, R, W, 196), hi = m.pts.filter(function (q) { return q.s >= SETS_LO - 0.25; }), lo = m.pts.filter(function (q) { return q.s < SETS_LO - 0.25; }); if (m.pts.length < 3) return null;
    function avg(a) { return Math.round(mean(a.map(function (q) { return q.v; }))); } function did(v) { return v < 0 ? 'lost ' + -v + '%' : 'gained ' + v + '%'; }
    var a = hi.length ? avg(hi) : 0, b = lo.length ? avg(lo) : 0, both = hi.length && lo.length, t = 'One dot is one muscle, higher is stronger since your first workout.';
    return { k: 'work', t: both ? 'Muscles with ten or more sets a week ' + did(a) + ', the others ' + (a >= 0 && b >= 0 ? b + '%' : did(b)) : hi.length ? 'Every muscle had ten or more sets a week' : 'No muscle had ten sets a week', cap: t + (both ? (a - b >= 2 ? ' Give the ones on the left more sets first.' : ' Here the number of sets does not decide it.') : hi.length ? '' : ' Ten a week is a good next step.'), body: m.svg,
      mini: lfMiniMap(m.pts) };
  }
  function lfMiniMap(pts) {
    var W = 118, H = 58, ss = pts.map(function (q) { return q.s; }).concat([SETS_LO]), vs = pts.map(function (q) { return q.v; }).concat([0]), s0 = Math.min.apply(null, ss), s1 = Math.max.apply(null, ss), lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs.concat([1]));
    function X(s) { return 5 + (s - s0) / Math.max(1, s1 - s0) * (W - 10); } function Y(v) { return H - 5 - (v - lo) / (hi - lo) * (H - 10); }
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" aria-hidden="true"><line class="lf-zero" x1="0" x2="' + W + '" y1="' + Y(0).toFixed(1) + '" y2="' + Y(0).toFixed(1) + '"/><line class="lf-ten" x1="' + X(SETS_LO).toFixed(1) + '" x2="' + X(SETS_LO).toFixed(1) + '" y1="0" y2="' + H + '"/><path class="lf-dot" d="' + pts.map(function (q) { return lfRing(X(q.s), Y(q.v), 3.4); }).join('') + '"/></svg>';
  }
  function lfRowDots(n) { var s = ''; for (var i = 0; i < Math.min(40, n); i++) s += '<i></i>'; return '<span class="lf-dots">' + s + '</span>'; }
  /* how many sessions a weight takes before the next one, big lifts (a usual rest of two minutes or more) against small ones */
  function lfPaceLesson(B) {
    var big_ = [], small = []; B.lifts.forEach(function (o) { if (!o.on || o.e.custom || o.e.gone) return; var c = liftHighs(o).slice(0, -1); if (c.length) (o.e.restSec >= 120 ? big_ : small).push({ o: o, n: mean(c.map(function (q) { return q.n; })) }); });
    function grp(name, a, down) { if (a.length < 2) return null; var m = Math.max(1, Math.round(mean(a.map(function (q) { return q.n; })))); a.sort(function (p, q) { return down ? q.n - p.n : p.n - q.n; }); return { t: name, n: m, s: 'Such as ' + lcFirst(a[0].o.name) }; }
    var a = grp('Big lifts', big_, false), b = grp('Small lifts', small, true), rows = [a, b].filter(Boolean); if (!rows.length) return null;
    function ev(n) { return n === 1 ? 'every session' : 'every ' + numWord(n) + ' sessions'; }
    var t = !a || !b ? rows[0].t + ' move up ' + ev(rows[0].n) : a.n === b.n ? 'Lifts move up ' + ev(a.n) + ', big or small' : 'Big lifts move up ' + ev(a.n) + ', small ones ' + ev(b.n).replace(' sessions', '');
    return { k: 'pace', t: t, cap: 'One dot is one session before the weight goes up.' + (a && b && b.n > a.n ? ' The next step is a bigger jump on a small lift, so give it time.' : ''),
      body: '<div class="lf-pace">' + rows.map(function (r) { return '<div><p><b>' + r.t + '</b><b>' + plural(r.n, 'session') + '</b></p>' + lfRowDots(r.n) + '<small>' + esc(r.s) + '</small></div>'; }).join('') + '</div>', mini: '<span class="lf-mini-d">' + rows.map(function (r) { return lfRowDots(Math.min(12, r.n)); }).join('') + '</span>' };
  }
  /* rest days before a workout: every dot is a workout, placed by how it went against the trend of each of its lifts */
  function lfForm(B) {
    var f = B.work.map(function () { return []; }); B.lifts.forEach(function (o) { if (o.on) o.tr.forEach(function (x) { f[x.wi].push((x.v / trendAt(o.tr, x.d) - 1) * 100); }); });
    return f.map(function (v, i) { return { v: v.length ? mean(v) : null, rest: i ? B.work[i].d - B.work[i - 1].d - 1 : null, easy: B.work[i].s.easy }; }).filter(function (q) { return q.v != null && !q.easy && q.rest != null && q.rest >= 0 && q.rest <= 6; });
  }
  function lfRestLesson(B, W) {
    var F = lfForm(B), gr = [['Day after', 0, 0, 'the day after a workout'], ['1 rest day', 1, 1, 'after one rest day'], ['2 or more', 2, 6, 'after two rest days']].map(function (o) { var v = F.filter(function (q) { return q.rest >= o[1] && q.rest <= o[2]; }).map(function (q) { return q.v; }); return { t: o[0], say: o[3], v: v, m: v.length ? mean(v) : 0 }; }), ok_ = gr.filter(function (g) { return g.v.length > 3; }); if (ok_.length < 2) return null;
    var a = ok_[0], b = ok_[ok_.length - 1], d = b.m - a.m; function spread(g) { return g.v.reduce(function (s, x) { return s + (x - g.m) * (x - g.m); }, 0) / Math.max(1, g.v.length - 1) / g.v.length; }
    var real = Math.abs(d) >= 1 && Math.abs(d) > 2 * Math.sqrt(spread(a) + spread(b)), reps = Math.round(Math.abs(d) / 2.5), lim = Math.max(3, Math.min(6, Math.max.apply(null, F.map(function (q) { return Math.abs(q.v); })))), x0 = 104;
    function RX(v) { return x0 + (Math.max(-lim, Math.min(lim, v)) + lim) / (2 * lim) * (W - x0 - 8); }
    var rows = gr.filter(function (g) { return g.v.length; }).map(function (g) {
      /* dots that would touch step aside, up and down in turn; many workouts get a taller row and smaller dots */
      var n = g.v.length, r = n > 90 ? 2.2 : 3, H = n > 30 ? 62 : 44, c = H / 2 - 2, gap = 2 * r + 0.2, most = 2 * Math.floor((c - r - 1) / (r + 0.4)), put = [];
      g.v.slice().sort(function (p, q) { return p - q; }).forEach(function (v) { var x = RX(v), k = 0; function off(j) { return (j % 2 ? -1 : 1) * Math.ceil(j / 2) * (r + 0.4); } while (k < most && put.some(function (o) { return Math.hypot(o[0] - x, o[1] - off(k)) < gap; })) k++; put.push([x, off(k)]); });
      return '<div class="lf-rest" style="height:' + H + 'px"><b>' + g.t + '</b><small>' + plural(n, 'workout') + '</small><svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" aria-hidden="true"><line class="lf-zero" x1="' + RX(0).toFixed(1) + '" x2="' + RX(0).toFixed(1) + '" y1="0" y2="' + H + '"/><path class="lf-past" d="' + put.map(function (o) { return lfRing(o[0], c + o[1], r); }).join('') + '"/><line class="lf-avg" x1="' + RX(g.m).toFixed(1) + '" x2="' + RX(g.m).toFixed(1) + '" y1="' + (c - 14) + '" y2="' + (c + 14) + '"/></svg></div>';
    }).join('');
    return { k: 'rest', t: real ? 'You lift ' + pctN(d) + (d > 0 ? ' more ' : ' less ') + b.say : 'Rest days make no real difference', cap: ucFirst(b.say) + ' you lifted ' + (Math.abs(d) < 0.05 ? 'the same as ' : pctN(d) + (d > 0 ? ' more than ' : ' less than ')) + a.say + '. ' + (real ? 'That is about ' + (reps < 2 ? 'one rep' : numWord(reps) + ' reps') + ' on a set of ten.' : reps < 1 ? 'That is less than one rep, so train when it suits you.' : 'It varies too much from day to day to count on, so train when it suits you.'),
      body: rows + '<div class="lf-ax2" style="padding-left:' + x0 + 'px"><span>Below your trend</span><span class="r">Above</span></div>', mini: '<svg viewBox="0 0 118 58" width="118" height="58" aria-hidden="true"><line class="lf-zero" x1="59" x2="59" y1="0" y2="58"/><path class="lf-dot" d="' + ok_.map(function (g, i) { return lfRing(59 + Math.max(-3, Math.min(3, g.m)) / 3 * 50, 10 + i * 19, 4); }).join('') + '"/></svg>' };
  }
  function lfYoung(B) { return B.T - B.first < 7 * LF_WEEKS; }
  function lfLessons(B) {
    if (B.les) return B.les; if (lfYoung(B) || !B.lifts.some(function (o) { return o.on; })) return B.les = [];
    var W = lfW() - 72, q = lfBreak(B);
    return B.les = [q ? { k: 'break', t: q.head, cap: 'Strength week by week, against the last sessions before it.' + (q.back > 0 || q.cost < 0.5 ? ' A break is nothing to worry about.' : ' It usually takes a few weeks.'), body: lfBreakSvg(q, W, 136, 3.6, 18), mini: lfBreakSvg(q, 118, 58, 2.6, 0) } : null, lfWorkLesson(B, W), lfPaceLesson(B), lfRestLesson(B, W)].filter(Boolean);
  }
  /* the card on Lifts home: the first lesson, or how many of the eight weeks have passed */
  function lfSayCard(B) {
    if (lfYoung(B)) { var n = Math.floor((B.T - B.first) / 7), s = ''; for (var i = 0; i < LF_WEEKS; i++) s += '<i' + (i < n ? '' : ' class="o"') + '></i>'; return lfSec('What your log says', '', '<div class="lf-card wait"><strong>The first patterns come after eight weeks</strong><span class="lf-dots" role="img" aria-label="' + n + ' of ' + LF_WEEKS + ' weeks">' + s + '</span></div>'); }
    var ls = lfLessons(B); if (!ls.length) return '';
    return lfSec('What your log says', '', '<button class="lf-card say" type="button" data-act="lift-say"><span class="t"><strong>' + esc(ls[0].t) + '</strong>' + (ls.length > 1 ? '<small>And ' + numWord(ls.length - 1) + ' more</small>' : '') + '</span>' + ls[0].mini + IC.go + '</button>');
  }
  function lfSayPage(B) {
    return '<div class="lf">' + lfBack('Lifts') + '<div class="lf-top">' + lfBig('What your log says') + '<p class="lf-cap">Found in your ' + plural(B.work.length, 'workout') + '. Patterns, not proof.</p></div>' +
      lfLessons(B).map(function (q) { return '<section class="lf-card les" data-k="' + q.k + '"><h3>' + esc(q.t) + '</h3><div class="lf-b">' + q.body + '</div><p>' + esc(q.cap) + '</p></section>'; }).join('') + '</div>';
  }
