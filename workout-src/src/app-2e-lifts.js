  /* ================= Progress, Lifts: one number, one sentence, one line (23 Dec 2026) =================
     Built from the canvas "Hitit Lifts redesign", which Oleksandr chose with bars for the muscles, the map beside them
     and the graph of the volume kept. The pages: Lifts home -> one muscle -> one lift -> one session, and beside them
     every lift, Personal bests and "What your log says" (app-2h-lessons.js).
     ui.liftAt is '' (home), 'mus' (ui.liftGrp), 'one' (ui.ex), 'all', 'pb' or 'say'; ui.liftRange is how far back.

     What holds on every page
     - The top is the same: one large number, one sentence, one line that starts at 0. 0 is the first day in view.
     - The number in a row is the number on the page it opens. All pages read the same ranges (lfRange) for that.
     - A line is strength. A dot is something done: a rep, a set, a session. An open dot is one that is missing.
     - One colour, light for then and dark for now (bright in the dark theme). Orange is a record and nothing else.
       A hollow grey dot stands still. No red, no green, no filled areas, no grid.
     - Dragging on a graph reads it: the number, its date and the bars below follow the finger.

     How the numbers are made
     - A session counts as its best set turned into one number (setStr). A lift gets a line after three sessions.
     - The line of a lift is a local straight-line fit over about three weeks of sessions, so one good or bad day does
       not move it. After the last session it stays where it was; it never guesses ahead. Where the lines of several lifts are
       taken together each one is stretched a little, so that they all end today (lfReach).
     - A muscle moves by the average move of its lifts, the whole by the average move of the muscles. */
  var SETS_LO = 10, SETS_HI = 20, TREND_MIN = 3;
  var LF_N = 60, LF_NEAR = 10, LF_REST = 28, LF_MOVE = 1.75, LF_PAD = 20;
  var LF_DAYS = [['4w', '4 weeks', 28], ['3m', '3 months', 91], ['1y', '1 year', 365], ['all', 'All', 0]];
  var LF = null, lfFrom = null, lfRaf = 0, lfHold = 0, lfQ = '', sessAll = false;
  IC.go = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5.5l6.5 6.5L9 18.5"/></svg>';
  IC.to = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';

  /* ---- words and days ---- */
  function liftLevel() { var a = state.ui.liftAt; return a === 'mus' || a === 'one' || a === 'all' || a === 'pb' || a === 'say' ? a : ''; }
  function mean(a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; }
  function pct(v) { var r = Math.round(v * 10) / 10; return r === 0 ? '0%' : (r > 0 ? '+' : '−') + pctN(r); }
  function pctN(v) { v = Math.abs(v); return (v >= 100 ? String(Math.round(v)) : v.toFixed(1)) + '%'; }
  function lcFirst(s) { return s.length > 1 && s.charAt(1) === s.charAt(1).toLowerCase() ? s.charAt(0).toLowerCase() + s.slice(1) : s; }
  function ucFirst(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function numWord(n) { return n >= 0 && n <= 12 ? NUM_WORDS[n].toLowerCase() : String(n); }
  function halves(v) { return fmt(Math.round(v * 2) / 2); }
  function many(s) { return /s$/.test(s); }
  function dayGap(a, b) { return Math.round((toDate(b) - toDate(a)) / 864e5); }
  function dayNo(s) { return Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5; }
  function dayOf(n) { return new Date(Math.round(n) * 864e5).toISOString().slice(0, 10); }
  function dateY(d) { return fmtDate(d, true) + (d.slice(0, 4) !== today().slice(0, 4) ? ' ' + d.slice(2, 4) : ''); }
  function lfDay(n) { return dateY(dayOf(n)); }
  /* what a set was done with: "50 kg", "+10 kg", or nothing for a hold and for a move logged without weight */
  function loadText(e, w) { return w > 0 && (e.log === 'wr' || e.log === 'bw') ? (e.log === 'bw' ? '+' : '') + fmt(w) + ' ' + UW() : ''; }
  function loadX(e, w) { var t = loadText(e, w); return t ? t + ' × ' : ''; }
  function setOne(e, s) { return e.log === 'time' ? fmt(s.r) + ' s' : loadX(e, s.w || 0) + fmt(s.r) + (s.w > 0 ? '' : s.r === 1 ? ' rep' : ' reps'); }
  /* the sets of a session on one line, a weight written once for the sets it was used for: "50 kg × 10, 9 · 47.5 kg × 12" */
  function setsLine(e, sets) {
    if (e.log === 'time') return sets.map(function (s) { return fmt(s.r); }).join(', ') + ' s';
    var runs = []; sets.forEach(function (s) { var q = runs[runs.length - 1], w = s.w || 0; if (q && q.w === w) q.r.push(fmt(s.r)); else runs.push({ w: w, r: [fmt(s.r)] }); });
    return runs.map(function (q) { return loadX(e, q.w) + q.r.join(', '); }).join(' · ') + (runs.some(function (q) { return q.w > 0; }) ? '' : ' reps');
  }

  /* ---- what a set is worth ----
     Weights: weight x (1 + reps / 30), with reps counted up to 30, so the line rises with a rep at 14 as it does at 9.
     Records keep the stricter estimate that stops at 12 (metric). Body-weight moves: the same with the body weight added.
     Holds: four seconds count as one rep, so going from 30 to 45 seconds weighs about as much as going from 8 to 11 reps. */
  /* the body weight that body-weight moves are measured with: the latest weigh-in, or a round number when there is none */
  function liftBody() { var ks = Object.keys(state.body).filter(function (k) { return state.body[k].weight != null; }).sort(); return ks.length ? state.body[ks[ks.length - 1]].weight : (isLb() ? 155 : 70); }
  function setStr(e, s, bw, bare) {
    var r = s.r || 0; if (e.log === 'time') return r > 0 ? 1 + Math.min(r, 600) / 120 : 0;
    return (bare ? 1 : (s.w || 0) + (e.log === 'bw' ? bw : 0)) * (r > 0 ? 1 + Math.min(r, 30) / 30 : 0);
  }
  function strSet(e, sets, bw, bare) { return sets.reduce(function (a, s) { return setStr(e, s, bw, bare) > setStr(e, a, bw, bare) + 1e-9 ? s : a; }); }

  /* ---- sets per muscle group: a set counts once for the group, at the largest share any of the group's muscles has ---- */
  var MUS_GROUP = { chest: 'Chest', back: 'Back', traps: 'Back', frontDelts: 'Shoulders', sideDelts: 'Shoulders', rearDelts: 'Shoulders', biceps: 'Biceps', triceps: 'Triceps', forearms: 'Forearms', quads: 'Quads', hams: 'Hamstrings', glutes: 'Glutes', calves: 'Calves', abs: 'Core' };
  function groupShare(e) { var o = {}; Object.keys(e.muscles || {}).forEach(function (m) { var g = MUS_GROUP[m]; if (g) o[g] = Math.max(o[g] || 0, e.muscles[m]); }); return o; }
  function groupSetsIn(list, from, to) {
    var out = {};
    list.forEach(function (s) { if (s.date < from || s.date > to) return; (s.entries || []).forEach(function (en) { var e = exi(en.ex, en.name); if (e.log === 'cardio' || e.sport) return; var sh = groupShare(e), n = hardN(en.sets); Object.keys(sh).forEach(function (g) { out[g] = (out[g] || 0) + n * sh[g]; }); }); });
    return out;
  }
  function planGroups() {
    var t = {};
    routineList().forEach(function (r) { if (r.core === false) return; r.items.forEach(function (it) { var e = exi(it.ex); if (e.log === 'cardio') return; var sh = groupShare(e); Object.keys(sh).forEach(function (g) { t[g] = (t[g] || 0) + (it.sets || 0) * sh[g]; }); }); });
    return t;
  }
  /* how many weeks a window of n weeks really covers: a log younger than the window is not divided by all of it */
  function weeksCovered(list, n) { return list.length ? Math.max(1, Math.min(n, (dayGap(list[0].date, today()) + 1) / 7)) : n; }
  function liftGroupNames() { return GROUPS.filter(function (g) { return g !== 'Cardio' && g !== 'Endurance'; }); }
  function liftGroupOf(e) { return !e.gone && liftGroupNames().indexOf(e.group) >= 0 ? e.group : 'Other'; }
  function grpName(g) { return g === 'Other' ? 'Other lifts' : g; }
  function planItem(id, key) { var first = null, hit = null; routineList().forEach(function (r) { r.items.forEach(function (it) { if (it.ex !== id) return; if (!first) first = it; if (r.id === key) hit = it; }); }); return hit || first; }

  /* ================= the numbers ================= */
  /* every lift with its sessions, every muscle with its lifts and its sets a week over the last four weeks */
  function liftBook(list) {
    var bw = liftBody(), T = dayNo(today()), by = {}, nm = {}, order = [], work = [], names = liftGroupNames();
    list.forEach(function (s) {
      var d = dayNo(s.date), any = false;
      (s.entries || []).forEach(function (en) {
        if (!en.sets || !en.sets.length) return; var e = exi(en.ex, en.name); if (e.sport || e.log === 'cardio') return;
        if (!by[en.ex]) { by[en.ex] = []; order.push(en.ex); }
        by[en.ex].push({ date: s.date, d: d, key: s.key, id: s.id, sets: en.sets, warm: en.warm, easy: s.easy, wi: work.length }); nm[en.ex] = en.name; any = true;
      });
      if (any) work.push({ d: d, s: s });
    });
    if (work.length) T = Math.max(T, work[work.length - 1].d);
    var B = { list: list, T: T, first: work.length ? work[0].d : T, work: work, bw: bw, by: {}, gBy: {}, groups: [], rg: {} };
    B.lifts = order.map(function (id) {
      var e = exi(id, nm[id]), h = by[id], bare = e.log === 'wr' && !h.some(function (x) { return x.sets.some(function (s) { return s.w > 0; }); });
      h.forEach(function (x) { x.top = strSet(e, x.sets, bw, bare); x.v = setStr(e, x.top, bw, bare); });
      var o = { id: id, e: e, name: e.gone ? nm[id] : e.name, group: liftGroupOf(e), h: h, n: h.length, last: h[h.length - 1], tr: h.filter(function (x) { return x.v > 0; }) };
      o.on = o.tr.length >= TREND_MIN; o.idle = T - o.last.d > LF_REST; return B.by[id] = o;
    });
    if (B.lifts.some(function (o) { return o.group === 'Other'; })) names = names.concat(['Other']);
    var got = groupSetsIn(list, addDays(dayOf(T), -27), dayOf(T)), wk = weeksCovered(list, 4);
    names.forEach(function (g) {
      var ls = B.lifts.filter(function (o) { return o.group === g; }); if (!ls.length) return;
      var G = { name: g, lifts: ls, sets: (got[g] || 0) / wk, last: Math.max.apply(null, ls.map(function (o) { return o.last.d; })) };
      G.idle = T - G.last > LF_REST; B.groups.push(G); B.gBy[g] = G;
    });
    B.weeks = Math.floor((T - B.first) / 7) + 1; /* the week it is in: 1 on the first day */
    /* of the last four weeks, how many had a workout: a break is not the same as little work */
    var had = {}; work.forEach(function (w) { if (w.d > T - 28) had[Math.floor((T - w.d) / 7)] = 1; }); B.busy = Object.keys(had).length / 4;
    return B;
  }
  /* The strength at day t. Sessions count more the nearer they are to t; the window reaches about as far as the third
     nearest session, so the line stays smooth across a break. s: [{ d, v }], oldest first. */
  function trendAt(s, t) {
    var n = s.length, lo = 0, hi = n, m, i, j, k, far = 0, W = 0, X = 0, Y = 0, XX = 0, XY = 0;
    if (t > s[n - 1].d) t = s[n - 1].d;
    while (lo < hi) { m = (lo + hi) >> 1; if (s[m].d < t) lo = m + 1; else hi = m; }
    for (i = lo - 1, j = lo, k = 0; k < Math.min(3, n); k++) { if (i < 0 || (j < n && s[j].d - t <= t - s[i].d)) { far = s[j].d - t; j++; } else { far = t - s[i].d; i--; } }
    var h = Math.max(LF_NEAR, far * 0.8);
    function add(q) { var x = q.d - t, w = Math.exp(-0.5 * x * x / (h * h)); W += w; X += w * x; Y += w * q.v; XX += w * x * x; XY += w * x * q.v; }
    for (k = lo - 1; k >= 0 && t - s[k].d <= 3.5 * h; k--) add(s[k]);
    for (k = lo; k < n && s[k].d - t <= 3.5 * h; k++) add(s[k]);
    var den = W * XX - X * X; return n > 1 && den > 1e-6 ? (XX * Y - X * XY) / den : Y / W;
  }
  function lfIn(o, from) { var n = 0; o.tr.forEach(function (x) { if (x.d >= from) n++; }); return n; }
  /* a light smoothing that leaves both ends where they are; a line starts at i0 */
  function lfSmooth(v, i0) { var q = v.slice(); for (var k = 0; k < 3; k++) { var p = q.slice(); for (var i = i0 + 1; i < q.length - 1; i++) q[i] = (p[i - 1] + 2 * p[i] + p[i + 1]) / 4; } return q; }
  /* The day a lift's line is read at, where several lines are taken together. Lifts are trained on different days, so each line
     would stop on another day of the last week, and their average would seem to slow down there. The last four weeks of a lift
     are stretched instead: its last session stands for today, or for the day a week after it when that is earlier. */
  function lfReach(T, f, l) { var e = Math.min(T, l + 7), a = Math.max(f, e - 28); return function (t) { return t <= a || e <= l ? t : t >= e ? l : a + (t - a) * (l - a) / (e - a); }; }
  /* moves of several lines taken together: each step is the average step of the lines that have a value on both sides of it */
  function lfChain(ts, rows) {
    var x = 1, on = -1, v = ts.map(function (t, i) {
      if (i) { var s = 0, n = 0; rows.forEach(function (q) { var a = q.x[i - 1], b = q.x[i]; if (a > 0 && b > 0 && t <= q.to + 1e-6) { s += b / a; n++; } }); if (n) { x *= s / n; if (on < 0) on = i - 1; } }
      return (x - 1) * 100;
    });
    return { v: v, i0: Math.max(0, on) };
  }
  /* Everything one range needs: 61 points from its first day to today and every line as the change since that day.
     A lift is left out when it has fewer than two sessions in view, and a lift that is no longer trained stops at its last one. */
  function lfRange(B, r) {
    if (B.rg[r[0]]) return B.rg[r[0]];
    var a = Math.max(B.first, r[2] ? B.T - r[2] : B.first), b = Math.max(B.T, a + 1), ts = [], i, R = { r: r, a: a, b: b, lift: {}, grp: {}, all: null };
    for (i = 0; i <= LF_N; i++) ts.push(a + (b - a) * i / LF_N);
    function draw(c) { return { v: lfSmooth(c.v, c.i0), i0: c.i0, i1: c.i1 == null ? LF_N : c.i1 }; }
    B.lifts.forEach(function (o) {
      if (!o.on || lfIn(o, a) < 2) return;
      var f = Math.max(a, o.tr[0].d), l = o.tr[o.tr.length - 1].d, i0 = 0; while (i0 < LF_N && ts[i0] < f - 1e-6) i0++;
      var base = trendAt(o.tr, f), at = (l - a) / (b - a) * LF_N, reach = lfReach(B.T, f, l);
      function read(day) { return ts.map(function (t, j) { return j < i0 ? null : j === i0 ? base : trendAt(o.tr, day ? day(t) : t); }); }
      function part(x) { return lfSmooth(x.map(function (y) { return y == null ? 0 : (y / base - 1) * 100; }), i0); }
      /* x and v are for the pages above, one is for the page of the lift itself, where every dot stands on its own day */
      var x = read(o.idle ? null : reach);
      R.lift[o.id] = { v: part(x), one: function () { return part(read(null)); }, x: x, i0: i0, i1: o.idle ? Math.max(i0, at) : LF_N, end: Math.max(i0, at), base: base, from: f, to: o.idle ? l : Infinity };
    });
    B.groups.forEach(function (G) {
      var rows = G.lifts.map(function (o) { return R.lift[o.id]; }).filter(Boolean); if (!rows.length) return;
      var q = lfChain(ts, rows); q.i1 = G.idle ? Math.max(q.i0, (G.last - a) / (b - a) * LF_N) : LF_N; q = draw(q); q.to = G.idle ? G.last : Infinity; q.from = Math.min.apply(null, rows.map(function (x) { return x.from; })); R.grp[G.name] = q;
    });
    var gs = Object.keys(R.grp).map(function (g) { return { x: R.grp[g].v.map(function (y, j) { return j < R.grp[g].i0 ? null : 1 + y / 100; }), to: R.grp[g].to }; });
    if (gs.length) { R.all = draw(lfChain(ts, gs)); R.all.from = a; }
    return B.rg[r[0]] = R;
  }
  function lfEnd(q) { return q.v[LF_N]; }
  /* The ranges a page offers and the one it shows. A range is offered when the log is longer than it and one of the page's
     lifts has two sessions in it; when the chosen one is not, the next longer one is shown. */
  function lfRanges(B, ls) {
    if (!ls.some(function (o) { return o.on; })) return null;
    var opts = LF_DAYS.filter(function (r) { return !r[2] || (r[2] < B.T - B.first - 6 && ls.some(function (o) { return o.on && lfIn(o, B.T - r[2]) >= 2; })); }), at = 1;
    LF_DAYS.forEach(function (r, i) { if (r[0] === state.ui.liftRange) at = i; });
    return { opts: opts, cur: opts.filter(function (r) { return LF_DAYS.indexOf(r) >= at; })[0] };
  }
  function lfKey(B, k) { var hit = LF_DAYS.filter(function (r) { return r[0] === k; })[0]; return lfRange(B, hit); }
  /* a change smaller than this is drawn as standing still */
  function lfCalm(R) { return R.b - R.a <= 56 ? 0.45 : 0.95; }

  /* The working weight over time, for the strip under the graph: a new stretch when it goes up, and when it stays lower for
     three sessions. A single lighter day, or a second session a week with another rep range, does not start one. */
  function liftW(o, x) { var it = planItem(o.id, x.key) || { lo: o.e.lo }; return workSplit(o.e, it, x.sets).W; }
  function liftSpans(o) {
    var out = [], cur = null, low = [];
    o.tr.forEach(function (x) {
      var w = liftW(o, x); if (!(w > 0)) return;
      if (!cur || w > cur.w + 1e-9) { cur = { w: w, a: x.d }; out.push(cur); low = []; }
      else if (w < cur.w - 1e-9) { low.push({ w: w, d: x.d }); if (low.length === 3) { cur = { w: Math.max.apply(null, low.map(function (q) { return q.w; })), a: low[0].d }; out.push(cur); low = []; } }
      else low = [];
    });
    return out;
  }
  /* every weight that was a new high, with the sessions it took until the next one */
  function liftHighs(o) { var out = []; o.tr.forEach(function (x) { var w = liftW(o, x), q = out[out.length - 1]; if (!(w > 0) && !q) return; if (!q || w > q.w + 1e-9) out.push({ w: w, n: 1, d: x.d }); else q.n++; }); return out; }

  /* ---- what to do next time ----
     k: 'up' (every set reached the top of the range), 'reps' (miss are left), 'back' (the coach goes back or lighter after a
     break, two weak sessions or one bad day) or 'stuck'. head and cap are the words of the lift's page; the weights are the
     coach's own (targetFor, nextWeight, lighterWeight), so Train, Overview and this page say the same. */
  function liftNext(B, o) {
    if (o.next) return o.next;
    var e = o.e, last = o.last; if (last.easy) o.h.forEach(function (x) { if (!x.easy && x.key === o.last.key) last = x; });
    var it = planItem(o.id, last.key) || { ex: o.id, sets: Math.max(1, Math.min(last.sets.length, 4)), lo: e.lo, hi: e.hi }, hi = it.hi || e.hi || 12, lo = it.lo || e.lo || 1, n = it.sets || 1;
    var t = targetFor(it, e, o.last, o.h), W = workSplit(e, it, last.sets).W, got = last.sets.slice(0, n), kg = ' ' + UW(), pre = e.log === 'bw' ? '+' : '', secs = e.log === 'time', miss = 0, i;
    for (i = 0; i < n; i++) miss += Math.max(0, hi - (got[i] ? got[i].r || 0 : 0));
    var N = { it: it, lo: lo, hi: hi, n: n, W: W, got: got, last: last, miss: miss, k: 'reps', to: W > 0 ? nextWeight(e, o.id, W) : null }, up = N.to != null ? pre + fmt(N.to) + kg : '';
    var so = o.idle ? null : stuckOf(e, o.id, it, B.list), what = secs ? (miss === 1 ? ' second' : ' seconds') : miss === 1 ? ' rep' : ' reps', at = secs ? '' : 'Last time ' + (W > 0 ? 'at ' + pre + fmt(W) + kg : 'without extra weight') + '. ';
    if (so) {
      N.k = 'stuck'; N.flat = so.n; N.thin = lfThin(B, o.group); N.light = W > 0 ? lighterWeight(e, o.id, W, 0.9) : null;
      N.head = N.thin ? 'More sets first' : N.light != null ? 'Go lighter for two weeks' : 'Try something new for two weeks'; N.cap = 'No better set in the last ' + numWord(so.n) + ' sessions.';
    }
    else if (t.back) { N.k = 'back'; N.head = 'Next time: ' + setsLine(e, t.sets.slice(0, n)); N.cap = t.text; }
    else if (t.up) {
      N.k = 'up'; N.miss = t.easy ? miss : 0;
      N.head = up ? 'Next time: ' + up : secs ? 'Next time: make it harder' : 'Next time: add a little weight';
      N.cap = t.easy ? 'You had three or more reps left on every set. Same reps, more weight.' : secs ? 'Every hold reached ' + hi + ' s. One more set works too.' : 'Every set reached ' + hi + '. Start again from ' + lo + ' reps.';
    }
    else { N.head = ucFirst(numWord(miss)) + what + ' to go, then ' + (up || (secs ? 'harder' : 'add weight')); N.cap = at + 'Open dots are ' + (secs ? 'seconds' : 'reps') + ' still missing.'; }
    return o.next = N;
  }
  /* little work and no change: under eight hard sets in each week trained of the last four, and under 2 % in three months */
  function lfThin(B, g) {
    var G = B.gBy[g]; if (!G || g === 'Other' || G.idle || B.T - B.first < 28 || !B.busy || G.sets / B.busy >= 8 || B.T - B.work[B.work.length - 1].d >= 14) return false;
    var q = lfKey(B, '3m').grp[g]; return !!q && lfEnd(q) < 2;
  }
  /* the cards of "Do next", most useful first: lifts about to go up, the lift that has been flat longest, a muscle with little work */
  function liftTodo(B) {
    var out = [], kg = UW(), R4 = lfKey(B, '4w'), live = B.lifts.filter(function (o) { return o.on && !o.idle; });
    function move(o) { var q = R4.lift[o.id]; return q ? Math.round(lfEnd(q) * 10) / 10 : 0; }
    live.filter(function (o) { var N = liftNext(B, o); return N.k === 'up' || (N.k === 'reps' && N.miss <= 2); }).sort(function (a, b) { return a.next.miss - b.next.miss || move(b) - move(a); }).slice(0, 3).forEach(function (o) {
      var N = o.next, up = N.k === 'up', e = o.e, pre = e.log === 'bw' ? '+' : '', secs = e.log === 'time';
      out.push({ ex: o.id, k: up ? (N.miss ? 'Easy on every set' : 'Every ' + (secs ? 'hold' : 'set') + ' hit ' + N.hi) : ucFirst(numWord(N.miss)) + (secs ? (N.miss === 1 ? ' second' : ' seconds') : N.miss === 1 ? ' rep' : ' reps') + ' to go', n: o.name,
        a: N.W > 0 ? pre + fmt(N.W) : null, b: N.W > 0 ? pre + fmt(N.to) : secs ? 'Make it harder' : 'Add weight', u: N.W > 0 ? kg : '', s: up ? 'next time' : 'when ' + (N.n === 1 ? 'the set reaches ' : N.n === 2 ? 'both sets reach ' : 'all ' + numWord(N.n) + ' sets reach ') + N.hi });
    });
    live.filter(function (o) { return liftNext(B, o).k === 'stuck' && !o.next.thin; }).sort(function (a, b) { return b.next.flat - a.next.flat; }).slice(0, 1).forEach(function (o) {
      var N = o.next, pre = o.e.log === 'bw' ? '+' : '';
      out.push({ ex: o.id, k: move(o) <= -LF_MOVE ? 'Down ' + pctN(move(o)) + ' in four weeks' : 'Flat for ' + numWord(N.flat) + ' sessions', n: o.name, a: N.light != null ? pre + fmt(N.W) : null, b: N.light != null ? pre + fmt(N.light) : 'One more set', u: N.light != null ? kg : '', s: N.light != null ? 'for two weeks, then build back' : 'for two weeks' });
    });
    B.groups.filter(function (G) { return lfThin(B, G.name); }).slice(0, 1).forEach(function (G) { out.push({ grp: G.name, k: 'Little work, no change', n: G.name, a: halves(G.sets), b: String(SETS_LO), u: 'sets', s: 'a week, for the next month' }); });
    return out;
  }

  /* ================= the graph every level shares ================= */
  function lfW() { return Math.max(280, Math.min(640, view.clientWidth)); }
  function lfRing(x, y, r) { return 'M' + (x - r).toFixed(1) + ' ' + y.toFixed(1) + 'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + -2 * r + ' 0'; }
  /* a round number to mark on an axis that runs from 0 to max */
  function lfStep(max, low) { var s = 0, p = Math.pow(10, Math.floor(Math.log10(max || 1)) - 1); [1, 2, 5, 10, 20, 50].forEach(function (k) { var q = k * p; if (!s && q <= max * 0.92 && q > max * low) s = q; }); return s; }
  /* Puts together what the graph of a page needs. o: level ('home', 'mus' or 'one'), q (the line), parts [{ n, q }], beads (the sessions of a lift,
     [{ i, y, rec, x }]), read(hit) (number, date and sentence), rows (the lines of the bars below), bars { lo, hi, calm }, vol */
  function lfMake(B, R, o) {
    var W = lfW(), lo = 0, hi = 0.5; function fit(y) { if (y < lo) lo = y; if (y > hi) hi = y; }
    o.q.show = o.beads ? o.q.one() : o.q.v; o.q.show.forEach(fit); (o.parts || []).forEach(function (p) { p.q.v.forEach(fit); }); (o.beads || []).forEach(function (b) { fit(b.y); });
    LF = Object.assign({ R: R, W: W, H: W < 350 ? 190 : W > 500 ? 240 : 206, lo: lo, hi: hi, v: o.q.show, i0: o.q.i0, i1: o.beads ? o.q.end : o.q.i1, hit: null, shown: null, marks: lfMarks(B, R) }, o);
    return LF;
  }
  /* breaks of ten days and more, and easy weeks, as a thick stretch on the zero line */
  function lfBreaks(B) {
    var out = [], w = B.work, i;
    for (i = 1; i < w.length; i++) if (w[i].d - w[i - 1].d > 10) out.push({ a: w[i - 1].d + 1, b: w[i].d - 1 });
    if (w.length && B.T - w[w.length - 1].d >= 10) out.push({ a: w[w.length - 1].d + 1, b: B.T, open: 1 });
    out.forEach(function (q) { q.n = q.b - q.a + 1; q.t = q.n < 12 ? q.n + ' days off' : ucFirst(numWord(Math.round(q.n / 7))) + ' weeks off'; }); return out;
  }
  function lfMarks(B, R) {
    var ev = lfBreaks(B), ez = null; B.work.forEach(function (w) { if (!w.s.easy) return; var m = dayNo(weekStart(w.s.date)); if (ez && m <= ez.b + 1) ez.b = m + 6; else { ez = { a: m, b: m + 6, t: 'Easy week' }; ev.push(ez); } });
    return ev.filter(function (q) { return q.b > R.a && q.a < R.b; }).map(function (q) { return { a: (Math.max(q.a, R.a) - R.a) / (R.b - R.a), b: (Math.min(q.b, R.b) - R.a) / (R.b - R.a), t: q.t }; });
  }
  /* the drawing at t, from 0 (the line the page came from) to 1 */
  function lfDraw(L, t) {
    var F = t < 1 ? L.from : null, e = 1 - Math.pow(1 - t, 3), W = L.W, H = L.H, P = LF_PAD, n = LF_N;
    function mix(x, y) { return F ? x + (y - x) * e : y; }
    var lo = mix(F && F.lo, L.lo), hi = mix(F && F.hi, L.hi), line = L.v.map(function (y, i) { return mix(F && F.v[i], y); }); L.now = { lo: lo, hi: hi, v: line };
    function X(i) { return P + i / n * (W - 2 * P); }
    function Y(v) { return H - 12 - (v - lo) / (hi - lo) * (H - 30); }
    function at(v, i) { var k = Math.min(n - 1, Math.floor(i)); return v[k] + (v[k + 1] - v[k]) * (i - k); }
    function path(v, i0, i1) { var d = '', i, k = Math.floor(i1 + 1e-6); for (i = Math.min(i0, k); i <= k; i++) d += (d ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v[i]).toFixed(1); return i1 - k > 0.02 ? d + 'L' + X(i1).toFixed(1) + ' ' + Y(at(v, i1)).toFixed(1) : d; }
    var z = Y(0), bead = L.beads && L.hit != null ? L.beads[L.hit] : null, hx = L.hit == null ? L.i1 : bead ? bead.i : L.hit, hy = bead ? bead.y : at(line, hx), x = X(hx), y = Y(hy), neg = -lo > hi, big_ = neg ? -lo : hi, st = big_ > 1.1 ? lfStep(big_, 0.3) : 0, recs = '', h = '';
    h += '<defs><linearGradient id="lf-grad" gradientUnits="userSpaceOnUse" x1="' + P + '" y1="0" x2="' + (W - P) + '" y2="0"><stop offset="0" class="lf-s0"/><stop offset="0.55" class="lf-s1"/><stop offset="1" class="lf-s2"/></linearGradient></defs>';
    h += '<line class="lf-zero" x1="0" x2="' + W + '" y1="' + z.toFixed(1) + '" y2="' + z.toFixed(1) + '"/>';
    if (st) { var ty = Y(neg ? -st : st); h += '<line class="lf-zero" x1="' + P + '" x2="' + (P + 10) + '" y1="' + ty.toFixed(1) + '" y2="' + ty.toFixed(1) + '"/><text x="' + P + '" y="' + (ty - 6).toFixed(1) + '">' + (neg ? '−' : '+') + fmt(st) + '%</text>'; }
    L.marks.forEach(function (m) { h += '<path class="lf-mark" d="M' + X(m.a * n).toFixed(1) + ' ' + z.toFixed(1) + 'H' + X(m.b * n).toFixed(1) + '"/>'; });
    if (L.hit != null) h += '<line class="lf-hair" x1="' + x.toFixed(1) + '" x2="' + x.toFixed(1) + '" y1="4" y2="' + (H - 6) + '"/>';
    if (L.parts) h += '<path class="lf-thin" style="opacity:' + (F ? e : 1).toFixed(2) + '" d="' + L.parts.map(function (p) { return path(p.q.v, p.q.i0, p.q.i1); }).join('') + '"/>';
    h += '<path class="lf-line" style="stroke:url(#lf-grad)" d="' + path(line, L.i0, L.i1) + '"/>';
    if (L.beads) {
      var br = L.beads.length > 70 ? 2.4 : L.beads.length > 34 ? 3 : 3.6, plain = ''; L.beads.forEach(function (b) { var bx = X(b.i), by = Y(b.y); if (b.rec) recs += lfRing(bx, by, br + 1); else if (!(Math.abs(bx - x) < 10 && Math.abs(by - y) < 10)) plain += lfRing(bx, by, br); });
      h += '<path class="lf-bead" d="' + plain + '"/>';
    }
    /* records lie on top, so the one just set is not hidden by the end of the line */
    h += '<circle class="lf-end" r="7" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '"/>' + (recs ? '<path class="lf-rec" d="' + recs + '"/>' : '');
    if (L.parts && L.hit == null && !F) h += lfNames(L, X, Y, line);
    return h;
  }
  /* the best and the weakest part get their names at the end of their lines, where there is room for them */
  function lfNames(L, X, Y, line) {
    var ps = L.parts.filter(function (p) { return p.q.i1 >= LF_N; }), all = L.parts.map(function (p) { return p.q.v; }).concat([line]), used = null, h = '', n = LF_N; if (ps.length < 2) return '';
    [ps[0], ps[ps.length - 1]].forEach(function (p) {
      var w = p.n.length * 6.4 + 4, from = Math.max(0, Math.floor(n * (1 - w / (L.W - 2 * LF_PAD)))), v = p.q.v, end = Y(v[n]), top = end, i; if (from < p.q.i0) return;
      for (i = from; i <= n; i++) top = Math.min(top, Y(v[i])); var y = Math.max(12, top - 7); if (end - y > 32) return;
      if (all.some(function (q) { if (q === v) return false; for (var j = from; j <= n; j++) { var s = Y(q[j]); if (s > y - 11 && s < y + 4) return true; } return false; }) || (used != null && Math.abs(used - y) < 15) || Math.abs(y - 4 - Y(line[n])) < 13) return;
      h += '<text class="lf-name" x="' + (L.W - LF_PAD) + '" y="' + y.toFixed(1) + '" text-anchor="end">' + esc(p.n) + '</text>'; used = y;
    });
    return h;
  }
  /* ---- the top of a page: title, number, sentence, graph, dates, how far back ---- */
  function lfTop(L, o) {
    var r = L.read(null), R = L.R, W = L.W, w = W - 2 * LF_PAD, left = lfDay(R.a).length * 6.4 + 10, right = 44, taken = [[0, left], [w - right, w]];
    var names = L.marks.slice().sort(function (a, b) { return (b.b - b.a) - (a.b - a.a); }).map(function (m) { var half = m.t.length * 3.1 + 5, c = Math.max(Math.min((m.a + m.b) / 2 * w, w - right - half - 1), left + half + 1); if (c < m.a * w - 6 || c > m.b * w + 6 || taken.some(function (q) { return c - half < q[1] && c + half > q[0]; })) return ''; taken.push([c - half, c + half]); return '<span class="m" style="left:' + (c / w * 100).toFixed(1) + '%">' + m.t + '</span>'; }).join('');
    return '<section class="lf-hero"><div class="lf-top"' + (o.steps ? ' data-swipe="1"' : '') + '>' + o.title + '<p class="lf-num"><b id="lf-num">' + r.num + '</b><span id="lf-when">' + r.when + '</span></p><p class="lf-say" id="lf-say">' + r.say + '</p></div>' +
      '<div class="lf-g" id="lf-g" tabindex="0" role="slider" aria-label="' + esc(o.label) + ' over time. Drag, or use the arrow keys, to read a day." aria-valuemin="0" aria-valuemax="' + (L.beads ? L.beads.length - 1 : LF_N) + '" aria-valuenow="' + (L.beads ? L.beads.length - 1 : LF_N) + '" aria-valuetext="' + esc(r.num + ' ' + r.when) + '"><svg id="lf-svg" viewBox="0 0 ' + W + ' ' + L.H + '" width="' + W + '" height="' + L.H + '" aria-hidden="true"></svg></div>' +
      '<div class="lf-ax"><span>' + lfDay(R.a) + '</span>' + names + '<span class="r">Today</span></div>' + (o.strip || '') + lfPills(o.rg) + '</section>';
  }
  function lfPills(rg) { return rg.opts.length < 2 ? '' : '<div class="lf-pills" role="group" aria-label="How far back">' + rg.opts.map(function (r) { return '<button type="button" data-act="lift-range" data-v="' + r[0] + '" aria-pressed="' + (r === rg.cur) + '">' + r[1] + '</button>'; }).join('') + '</div>'; }
  /* ---- a part as a bar that starts at the same 0 as the line ---- */
  function lfBarVars(v, s) { var W = s.hi - s.lo, z = -s.lo / W * 100, x = (v - s.lo) / W * 100, a = Math.min(z, x); return '--z:' + z.toFixed(2) + '%;--a:' + a.toFixed(2) + '%;--w:' + Math.abs(x - z).toFixed(2) + '%;--x:' + x.toFixed(2) + '%'; }
  function lfBar(v, s) { return '<span class="lf-tr' + (v > s.calm ? '' : ' flat') + '" style="' + lfBarVars(v, s) + '"><i></i><b></b></span>'; }

  /* ---- putting it on the page: called at the end of render(). A page that is new gets its line moved into place ---- */
  function lfPaint(t) {
    var L = LF, g = document.getElementById('lf-svg'); if (!L || !g) return; if (t == null) t = 1;
    g.innerHTML = lfDraw(L, t);
    var r = L.read(L.hit), num = document.getElementById('lf-num'); num.innerHTML = t < 1 && !r.fixed ? pct(L.now.v[LF_N]) : r.num;
    document.getElementById('lf-when').innerHTML = r.when; document.getElementById('lf-say').innerHTML = r.say;
    var box = document.getElementById('lf-g'); box.setAttribute('aria-valuenow', L.hit == null ? box.getAttribute('aria-valuemax') : L.hit); box.setAttribute('aria-valuetext', (num.textContent + ' ' + document.getElementById('lf-when').textContent).trim());
    if (L.rows && L.shown !== L.hit) { L.shown = L.hit; view.querySelectorAll('.lf-row[data-k]').forEach(function (el) { var q = L.rows[+el.dataset.k]; if (!q) return; var v = q.v[L.hit == null ? LF_N : L.hit], tr = el.querySelector('.lf-tr'); el.querySelector('.lf-v').textContent = pct(v); tr.style.cssText = lfBarVars(v, L.bars); tr.classList.toggle('flat', !(v > L.bars.calm)); }); }
    if (L.vol) lfVolPaint(L);
  }
  function lfMount(fresh) {
    cancelAnimationFrame(lfRaf); lfRaf = 0; clearTimeout(lfHold); lfPtr = null; var from = lfFrom, L = LF; lfFrom = null;
    if (!L || !document.getElementById('lf-svg')) return;
    if (reduceMotion || (!from && !fresh)) { lfPaint(1); return; }
    L.from = from || { lo: L.lo, hi: L.hi, v: L.v.map(function () { return 0; }) }; lfPaint(0);
    var t0 = performance.now(); (function step() { lfRaf = requestAnimationFrame(function (now) { if (LF !== L) return; var t = Math.max(0, Math.min(1, (now - t0) / 480)); lfPaint(t); if (t < 1) step(); else lfRaf = 0; }); })();
  }
  /* the line a tapped row stands for becomes the bold line of the page it opens; between two pages of the same level, and
     on the way back, the line on the page turns into the next one */
  function lfMark(kind, id) {
    var L = LF; lfFrom = null; if (!L || !L.now) return; var q = kind === 'grp' && L.level === 'home' ? L.R.grp[id] : kind === 'lift' && L.level !== 'one' ? L.R.lift[id] : null;
    lfFrom = { lo: L.now.lo, hi: L.now.hi, v: q ? q.v : L.now.v };
  }
  function lfRead(h) { var L = LF; if (!L || L.hit === h) return; if (lfRaf) { cancelAnimationFrame(lfRaf); lfRaf = 0; } L.hit = h; lfPaint(1); }
  function lfReadAt(x, box) {
    var L = LF; if (!L) return; var r = box.getBoundingClientRect(), f = Math.max(0, Math.min(1, ((x - r.left) / r.width * L.W - LF_PAD) / (L.W - 2 * LF_PAD))) * LF_N;
    if (!L.beads) { lfRead(Math.max(L.i0, Math.min(Math.floor(L.i1), Math.round(f)))); return; }
    var k = 0; L.beads.forEach(function (b, i) { if (Math.abs(b.i - f) < Math.abs(L.beads[k].i - f)) k = i; }); lfRead(k);
  }

  /* ================= the pages ================= */
  function lfSec(head, cap, body, cls) { return '<section class="lf-sec' + (cls ? ' ' + cls : '') + '"><div class="lf-h">' + (head.charAt(0) === '<' ? head : '<h3>' + head + '</h3>') + (cap ? '<p>' + cap + '</p>' : '') + '</div>' + body + '</section>'; }
  function lfBack(to, nav) { return '<div class="lv-bar"><button class="lv-back" type="button" data-act="lift-up">' + IC.left + '<span>' + esc(to) + '</span></button>' + (nav || '') + '</div>'; }
  function lfNav(act, prev, next, at, n, what) {
    return n < 2 ? '' : '<div class="lift-nav"><button class="icon-btn" type="button" data-act="' + act[0] + '" data-' + act[1] + '="' + esc(prev) + '" data-step="-1" aria-label="Previous ' + what + '">' + IC.left + '</button><small>' + (at + 1) + ' of ' + n + '</small>' +
      '<button class="icon-btn" type="button" data-act="' + act[0] + '" data-' + act[1] + '="' + esc(next) + '" data-step="1" aria-label="Next ' + what + '">' + IC.right + '</button></div>';
  }
  function lfBig(t) { return '<div class="lv-head"><h2' + (t.length > 18 ? ' class="long"' : '') + '>' + esc(t) + '</h2></div>'; }
  function lfFromTo(a, b, u) { return '<span class="lf-ft">' + (a != null ? '<i>' + esc(a) + '</i>' + IC.to : '') + '<b' + (a == null ? ' class="w"' : '') + '>' + esc(b) + '</b>' + (u ? '<small>' + u + '</small>' : '') + '</span>'; }
  /* muscles and lifts from the best to the weakest; what has no number in view comes last */
  function lfOrder(names, val) { function at(n) { var v = val(n); return v == null ? -1e9 : Math.round(v * 10); } return names.slice().sort(function (a, b) { return at(b) - at(a); }); }
  function musOrder(B, R) { return lfOrder(B.groups.map(function (G) { return G.name; }), function (g) { return R.grp[g] ? lfEnd(R.grp[g]) : null; }); }
  function sibOrder(B, R, g) { return lfOrder(B.gBy[g].lifts, function (o) { return R.lift[o.id] ? lfEnd(R.lift[o.id]) : null; }); }
  /* why a lift or a muscle has no number: too new, or not trained in the range */
  function lfNone(o) { return o.on ? 'Last ' + lfDay(o.last.d) : o.n + ' of ' + TREND_MIN + ' sessions'; }

  /* ---- level 0: everything ---- */
  function homeSay(B, R, rk) {
    var o = lfEnd(R.all), w = B.work[B.work.length - 1].d, gone = B.T - w, four = lfKey(B, '4w'), r4 = four.all ? lfEnd(four.all) : 0, wk = (R.b - R.a) / 7;
    if (gone >= 14) return 'No workout since ' + lfDay(w) + '.' + (gone < 28 ? ' The next ones start from the same weights.' : ' Start about a tenth lighter.');
    if (rk === '4w') { var m = lfKey(B, '3m'), long = m.all ? lfEnd(m.all) / ((m.b - m.a) / 7) : null; return (Math.abs(o) < 0.75 ? 'Level over these four weeks.' : (o > 0 ? 'About ' : 'Down about ') + pctN(o / 4) + ' a week.') + (long != null ? (m.b - m.a > 88 ? ' Over three months it was ' : ' Since you started it was ') + (long < 0 ? '−' : '') + pctN(long) + (Math.abs(o) < 0.75 ? ' a week.' : '.') : ''); }
    if (lfYoung(B)) return 'Your first ' + (B.weeks < 2 ? 'week' : numWord(B.weeks) + ' weeks') + '. Early gains come fast, so expect this to slow down.';
    if (rk === 'all' || rk === '1y') { var br = lfBreak(B); if (br && br.a >= R.a && br.cost >= 0.5) return br.t + ' in ' + MONTHS_FULL[+dayOf(br.a).slice(5, 7) - 1] + ' cost ' + pctN(br.cost) + '.' + br.say; }
    var T = pct(r4) + ' in the last four weeks';
    if (r4 <= -0.75) return 'Down ' + pctN(r4) + ' in the last four weeks.';
    if (r4 < 0.75) return 'Level for the last four weeks.';
    if (o <= 0) return 'Coming back, with ' + T + '.';
    var pace = (r4 / 4) / (o / wk); return pace >= 0.85 ? 'Still climbing, with ' + T + '.' : pace >= 0.4 ? 'A little slower lately, with ' + T + '.' : 'Slowing down, with ' + T + '.';
  }
  /* the sentence over the muscles: which one leads, and which ones have not moved */
  function homeHead(R, srt) {
    function is(g, one, more) { return grpName(g) + (many(grpName(g)) ? more : one); }
    var val = function (g) { return lfEnd(R.grp[g]); }, top = srt[0], down = srt.filter(function (g) { return val(g) <= -LF_MOVE; }), still = srt.filter(function (g) { return Math.abs(val(g)) < LF_MOVE; });
    function names(a) { return a.map(function (g, i) { return i ? grpName(g).toLowerCase() : grpName(g); }).join(' and '); }
    if (srt.length === 1) return is(top, val(top) >= LF_MOVE ? ' is up.' : val(top) <= -LF_MOVE ? ' is down.' : ' has not moved.', val(top) >= LF_MOVE ? ' are up.' : val(top) <= -LF_MOVE ? ' are down.' : ' have not moved.');
    var tail = down.length > 2 ? ucFirst(numWord(down.length)) + ' muscles are down.' : down.length ? names(down) + (down.length > 1 || many(grpName(down[0])) ? ' are down.' : ' is down.') : still.length > 2 ? '' : still.length ? names(still) + (still.length > 1 || many(grpName(still[0])) ? ' have not moved.' : ' has not moved.') : 'Everything is up.';
    return val(top) < LF_MOVE ? (down.length ? tail : 'No muscle has moved much.') : (is(top, ' leads. ', ' lead. ') + tail).trim();
  }
  function lfHome(B) {
    var rg = lfRanges(B, B.lifts); if (!rg) return lfStart(B);
    var R = lfRange(B, rg.cur), srt = musOrder(B, R), on = srt.filter(function (g) { return R.grp[g]; }), off = srt.filter(function (g) { return !R.grp[g]; }), vals = on.map(function (g) { return lfEnd(R.grp[g]); }), hi = Math.max.apply(null, vals.concat([1])), S = { lo: Math.min.apply(null, vals.concat([-0.06 * hi])), hi: hi, calm: lfCalm(R) }, h;
    var L = lfMake(B, R, { level: 'home', q: R.all, parts: on.map(function (g) { return { n: grpName(g), q: R.grp[g] }; }), rows: on.map(function (g) { return R.grp[g]; }), bars: S, read: function (i) { return { num: pct(LF.v[i == null ? LF_N : i]), when: i == null ? 'since ' + lfDay(R.a) : 'by ' + lfDay(R.a + (R.b - R.a) * i / LF_N), say: esc(say) }; } }), say = homeSay(B, R, rg.cur[0]);
    h = '<div class="lf">' + lfTop(L, { title: '<div class="lf-t"><h3>Overall strength</h3><button class="info-btn" type="button" data-act="lift-info" aria-label="How strength is worked out">i</button></div>', label: 'Overall strength', rg: rg });
    var map = state.ui.liftMus === 'map' && on.length > 1, sw = on.length < 2 ? '' : '<div class="lf-sw" role="group" aria-label="Show the muscles as">' + [['', 'Bars'], ['map', 'Map']].map(function (k) { return '<button type="button" data-act="lift-mus" data-v="' + k[0] + '" aria-pressed="' + ((k[0] === 'map') === map) + '">' + k[1] + '</button>'; }).join('') + '</div>';
    var body = map ? lfMapBox(B, R) : '<div class="lf-rows">' + on.map(function (g, k) { var v = lfEnd(R.grp[g]); return '<button class="lf-row m" type="button" data-act="lift-grp" data-v="' + esc(g) + '" data-k="' + k + '" aria-label="' + esc(grpName(g)) + ', ' + pct(v) + '"><span class="lf-n">' + esc(grpName(g)) + '</span>' + lfBar(v, S) + '<span class="lf-v">' + pct(v) + '</span>' + IC.go + '</button>'; }).join('') + '</div>';
    if (off.length) body += '<div class="lf-off">' + off.map(function (g) { var G = B.gBy[g], o = G.lifts.slice().sort(function (a, b) { return b.last.d - a.last.d; })[0]; return '<button class="lf-row o" type="button" data-act="lift-grp" data-v="' + esc(g) + '"><span class="lf-n">' + esc(grpName(g)) + '</span><span class="lf-none">' + lfNone(o) + '</span>' + IC.go + '</button>'; }).join('') + '</div>';
    h += lfSec('<div class="lf-hr"><h3>' + esc(homeHead(R, on)) + '</h3>' + sw + '</div>', map ? 'Higher is stronger, further right is more work.' : '', body);
    var todo = liftTodo(B);
    if (todo.length) h += lfSec('Do next', '', '<div class="lf-todo">' + todo.map(function (c) { return '<button class="lf-do" type="button" ' + (c.ex ? 'data-act="lift" data-ex="' + esc(c.ex) + '"' : 'data-act="lift-grp" data-v="' + esc(c.grp) + '"') + '><small>' + esc(c.k) + '</small><strong>' + esc(c.n) + '</strong>' + lfFromTo(c.a, c.b, c.u) + '<span class="s">' + esc(c.s) + '</span></button>'; }).join('') + '</div>');
    return h + lfSayCard(B) + lfLinks(B) + '</div>';
  }
  function lfAllName(B) { return B.lifts.length === 1 ? 'Your lift' : 'All ' + B.lifts.length + ' lifts'; }
  function lfLinks(B) { return '<div class="lf-links"><button type="button" data-act="lift-all"><span>' + lfAllName(B) + '</span>' + IC.go + '</button><button type="button" data-act="lift-pb"><span>Personal bests</span>' + IC.go + '</button></div>'; }
  /* the first days: no lift has three sessions yet, so there is no line to draw. What each lift has so far, as dots */
  function lfStart(B) {
    LF = null; var ls = B.lifts.slice().sort(function (a, b) { return b.tr.length - a.tr.length || b.last.d - a.last.d; });
    return '<div class="lf"><section class="lf-hero plain"><div class="lf-top"><div class="lf-t"><h3>Overall strength</h3><button class="info-btn" type="button" data-act="lift-info" aria-label="How strength is worked out">i</button></div><p class="lf-lead">Your line starts soon</p><p class="lf-say">A lift gets its line after three sessions. The first one draws yours.</p></div></section>' +
      lfSec('Your lifts so far', 'One dot is one session.', '<div class="lf-rows free">' + ls.slice(0, 8).map(function (o) { return lfNewRow(o); }).join('') + '</div>') + lfLinks(B) + '</div>';
  }
  function lfNewRow(o) { return '<button class="lf-row n" type="button" data-act="lift" data-ex="' + esc(o.id) + '" aria-label="' + esc(o.name) + ', ' + lfNone(o) + '"><span class="lf-n">' + esc(o.name) + '</span><span class="lf-dots">' + [0, 1, 2].map(function (i) { return '<i' + (i < o.tr.length ? '' : ' class="o"') + '></i>'; }).join('') + '</span>' + IC.go + '</button>'; }
  /* how the number is made, in the words of the page */
  function lfInfoSheet() {
    var B = liftBook(finished()), hold = B.lifts.some(function (o) { return o.e.log === 'time'; }), body = B.lifts.some(function (o) { return o.e.log === 'bw'; });
    var rows = [['A lift', 'The best set of each session as the weight you could lift once: weight × (1 + reps ÷ 30). A trend line runs through them, so one good or bad day does not move it.' + (body ? ' Your body weight counts in moves like pull-ups.' : '') + (hold ? ' In a hold, four seconds count as one rep.' : '')], ['A muscle', 'The average of its lifts.'], ['Overall', 'The average of your muscles, each counting the same.'], ['Zero', 'The first day of the range you picked. Everything is the change since then.']];
    openSheet(head('What the line shows') + '<dl class="lf-dl">' + rows.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('') + '</dl>');
  }

  /* ---- the other way to show the muscles: work against gain. A name goes right of its dot, else left, above or below, wherever it touches nothing ---- */
  function lfMap(B, R, W, H) {
    var wk = Math.max(1, (R.b - R.a + 1) / 7), got = groupSetsIn(B.list, dayOf(R.a), dayOf(R.b)), pts = Object.keys(R.grp).filter(function (g) { return g !== 'Other'; }).map(function (g) { return { g: g, s: (got[g] || 0) / wk, v: lfEnd(R.grp[g]) }; });
    var ss = pts.map(function (q) { return q.s; }), vs = pts.map(function (q) { return q.v; }), s0 = Math.min.apply(null, ss.concat([SETS_LO])) - 0.8, s1 = Math.max.apply(null, ss.concat([SETS_LO])) + 1.7, hi = Math.max.apply(null, vs.concat([1])), lo = Math.min.apply(null, vs.concat([0]));
    function X(s) { return 8 + (s - s0) / (s1 - s0) * (W - 16); } function Y(v) { return H - 26 - (v - lo) / (hi - lo) * (H - 44); }
    var nine = X(SETS_LO), boxes = pts.map(function (q) { q.x = X(q.s); q.y = Y(q.v); return [q.x - 7.5, q.y - 7.5, q.x + 7.5, q.y + 7.5, 3]; }).concat([[nine - 2, 0, nine + 2, H, 0.5]]), names = '';
    function hits(b) { return boxes.reduce(function (n, o) { return n + (b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1] ? o[4] : 0); }, 0) + (b[0] < 0 || b[2] > W + 4 || b[1] < -4 ? 5 : 0); }
    pts.slice().sort(function (a, b) { return b.v - a.v; }).forEach(function (q) {
      var x = q.x, y = q.y, w = q.g.length * 6.6 + 2, best = null;
      [[x + 11, y + 4, 'start'], [x - 11, y + 4, 'end'], [x, y - 12, 'middle'], [x, y + 20, 'middle'], [x + 10, y - 7, 'start'], [x + 10, y + 15, 'start'], [x - 10, y - 7, 'end'], [x - 10, y + 15, 'end']].forEach(function (o, j) { var l = o[2] === 'start' ? o[0] : o[2] === 'end' ? o[0] - w : o[0] - w / 2, b = [l, o[1] - 9, l + w, o[1] + 2, 3], n = hits(b) + j * 0.15; if (!best || n < best.n) best = { n: n, o: o, b: b }; });
      boxes.push(best.b); names += '<text class="lf-name" x="' + best.o[0].toFixed(1) + '" y="' + best.o[1].toFixed(1) + '" text-anchor="' + best.o[2] + '">' + esc(q.g) + '</text>';
    });
    var z = Y(0).toFixed(1), room = nine > 92 && nine < W - 88;
    return { pts: pts, svg: '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" aria-hidden="true"><line class="lf-zero" x1="0" x2="' + W + '" y1="' + z + '" y2="' + z + '"/><line class="lf-ten" x1="' + nine.toFixed(1) + '" x2="' + nine.toFixed(1) + '" y1="0" y2="' + (H - 22) + '"/><path class="lf-dot" d="' + pts.map(function (q) { return lfRing(q.x, q.y, 6.5); }).join('') + '"/>' + names +
      '<text x="' + nine.toFixed(1) + '" y="' + (H - 4) + '" text-anchor="middle">' + SETS_LO + ' a week</text>' + (room || nine >= W - 88 ? '<text x="0" y="' + (H - 4) + '">Fewer sets</text>' : '') + (room || nine <= 92 ? '<text x="' + W + '" y="' + (H - 4) + '" text-anchor="end">More sets</text>' : '') + '</svg>' };
  }
  /* dots can lie close together, so a tap opens the nearest one; the keyboard goes from dot to dot */
  function lfMapBox(B, R) {
    var W = lfW() - 2 * LF_PAD, H = W > 460 ? 290 : 236, m = lfMap(B, R, W, H);
    return '<div class="lf-map" data-act="lift-map" style="width:' + W + 'px;height:' + H + 'px">' + m.svg + m.pts.map(function (q) { return '<button type="button" data-act="lift-grp" data-v="' + esc(q.g) + '" data-x="' + q.x.toFixed(1) + '" data-y="' + q.y.toFixed(1) + '" style="left:' + q.x.toFixed(1) + 'px;top:' + q.y.toFixed(1) + 'px" aria-label="' + esc(q.g) + ', ' + pct(q.v) + ', ' + halves(q.s) + ' sets a week"></button>'; }).join('') + '</div>';
  }

  /* ---- level 1: one muscle ---- */
  function lfMuscle(B, G) {
    var g = G.name, rg = lfRanges(B, G.lifts), all = lfRanges(B, B.lifts), R = lfRange(B, rg ? rg.cur : all ? all.cur : LF_DAYS[3]), names = musOrder(B, R), at = names.indexOf(g), nm = grpName(g), n = names.length;
    var h = '<div class="lf">' + lfBack('Lifts', lfNav(['lift-grp', 'v'], names[(at - 1 + n) % n], names[(at + 1) % n], at, n, 'muscle')), srt = sibOrder(B, R, g), on = srt.filter(function (o) { return R.lift[o.id]; }), off = srt.filter(function (o) { return !R.lift[o.id]; });
    if (!rg) { LF = null; h += '<section class="lf-hero plain"><div class="lf-top" data-swipe="1">' + lfBig(nm) + '<p class="lf-say">A lift gets its line after three sessions.</p></div></section>' + lfSec(off.length > 1 ? 'The ' + numWord(off.length) + ' lifts so far' : 'The lift so far', 'One dot is one session.', '<div class="lf-rows free">' + off.map(lfNewRow).join('') + '</div>') + lfWork(B, G); return h + '</div>'; }
    var q = R.grp[g], vals = on.map(function (o) { return lfEnd(R.lift[o.id]); }), S = { lo: Math.min.apply(null, vals.concat([0])), hi: Math.max.apply(null, vals.concat([1])), calm: lfCalm(R) }, since = 'since ' + lfDay(Math.max(R.a, q.from));
    var L = lfMake(B, R, { level: 'mus', q: q, parts: on.length > 1 ? on.map(function (o) { return { n: o.name, q: R.lift[o.id] }; }) : null, rows: on.map(function (o) { return R.lift[o.id]; }), bars: S, read: function (i) { return { num: pct(LF.v[i == null ? LF_N : i]), when: i == null ? since : 'by ' + lfDay(R.a + (R.b - R.a) * i / LF_N), say: esc(say) }; } }), say = musSay(B, R, G, on);
    h += lfTop(L, { title: lfBig(nm), label: nm, rg: rg, steps: 1 });
    h += lfSec(on.length + off.length > 1 ? 'The ' + numWord(on.length + off.length) + ' lifts behind it' : 'The lift behind it', '', '<div class="lf-rows free">' + on.map(function (o, k) {
      var v = lfEnd(R.lift[o.id]), s = o.tr.filter(function (x) { return x.d >= R.a; }), e = o.e;
      return '<button class="lf-row x" type="button" data-act="lift" data-ex="' + esc(o.id) + '" data-k="' + k + '" aria-label="' + esc(o.name) + ', ' + pct(v) + '"><span class="lf-a"><span class="lf-n">' + esc(o.name) + '</span><span class="lf-v">' + pct(v) + '</span>' + IC.go + '</span>' + lfBar(v, S) + '<span class="lf-c">' + (o.idle ? 'Last trained ' + lfDay(o.last.d) : esc(setOne(e, s[0].top)) + IC.to + '<b>' + esc(setOne(e, s[s.length - 1].top)) + '</b>') + '</span></button>';
    }).join('') + off.map(function (o) { return o.on ? '<button class="lf-row o" type="button" data-act="lift" data-ex="' + esc(o.id) + '"><span class="lf-n">' + esc(o.name) + '</span><span class="lf-none">' + lfNone(o) + '</span>' + IC.go + '</button>' : lfNewRow(o); }).join('') + '</div>');
    return h + lfWork(B, G) + '</div>';
  }
  function musSay(B, R, G, on) {
    if (G.idle) return 'Not trained since ' + lfDay(G.last) + '.';
    if (lfThin(B, G.name)) return 'Only ' + halves(G.sets) + ' hard sets a week. More sets is the first thing to try.';
    var live = on.filter(function (o) { return !o.idle; }), val = function (o) { return lfEnd(R.lift[o.id]); }, fl = {}; live.forEach(function (o) { var s = stallOf(o.e, o.id, B.list); if (s) fl[o.id] = s.n; });
    var flat = live.filter(function (o) { return fl[o.id]; }).sort(function (a, b) { return fl[b.id] - fl[a.id]; })[0], top = live[0], low = live[live.length - 1], say = !flat ? '' : val(flat) <= -LF_MOVE ? ' has had no better set in ' + numWord(fl[flat.id]) + ' sessions.' : ' has been flat for ' + numWord(fl[flat.id]) + ' sessions.'; if (!top) return '';
    if (G.lifts.length === 1) return flat ? top.name + say : liftFromTo(R, top);
    if (val(top) <= 1 && val(low) <= -LF_MOVE) return val(top) <= -LF_MOVE ? 'Every lift is down, ' + lcFirst(low.name) + ' the most.' : low.name + ' is down ' + pctN(val(low)) + '.';
    if (val(top) <= 1) return 'No lift has moved much.' + (flat ? ' ' + flat.name + say : '');
    return flat === top ? top.name + ' leads, but' + say : top.name + ' leads. ' + (flat ? flat.name + say : 'Nothing here is stuck.');
  }
  function liftFromTo(R, o) { var s = o.tr.filter(function (x) { return x.d >= R.a; }), a = setOne(o.e, s[0].top), b = setOne(o.e, s[s.length - 1].top); return a === b ? 'Still at ' + b + '.' : 'From ' + a + ' to ' + b + '.'; }
  /* Sets as dots: one column a week, Monday to Sunday, one dot a set, open dots for what is missing up to ten.
     Half a dot is half a set: a lift that only assists the muscle, or a set logged with three or more reps left. */
  function lfWeeks(B, g, n) { var mon = weekStart(dayOf(B.T)), out = [], k; for (k = n - 1; k >= 0; k--) { var a = addDays(mon, -7 * k); out.push({ a: a, v: groupSetsIn(B.list, a, addDays(a, 6))[g] || 0 }); } return out; }
  function lfWork(B, G) {
    if (G.name === 'Other') return '';
    var n = Math.max(1, Math.min(12, Math.round((dayNo(weekStart(dayOf(B.T))) - dayNo(weekStart(dayOf(B.first)))) / 7) + 1)), wk = lfWeeks(B, G.name, n), W = lfW() - 2 * LF_PAD, x0 = 34, px = Math.min(46, (W - x0) / n), top = Math.max(SETS_LO, Math.ceil(Math.max.apply(null, wk.map(function (w) { return Math.round(w.v * 2) / 2; })))), small = top > 18, py = small ? 8 : 11, r = small ? 3 : 4.2, H = (top - 1) * py + 14, full = '', open = '', now = '';
    function Y(j) { return H - 7 - j * py; }
    wk.forEach(function (w, k) {
      var x = x0 + px * (k + 0.5), v = Math.round(w.v * 2) / 2, j = 0, d = ''; for (; j < Math.floor(v); j++) d += lfRing(x, Y(j), r);
      if (v % 1) { d += 'M' + x.toFixed(1) + ' ' + (Y(j) - r).toFixed(1) + 'a' + r + ' ' + r + ' 0 0 0 0 ' + 2 * r + 'z'; open += lfRing(x, Y(j), r - 0.7); j++; }
      if (k === n - 1) now += d; else full += d; for (; j < SETS_LO; j++) open += lfRing(x, Y(j), r - 0.7);
    });
    var left = Math.max(0, SETS_LO - Math.round(wk[n - 1].v * 2) / 2), ok_ = G.sets >= SETS_LO - 0.25;
    return lfSec(G.sets < 0.25 ? 'No hard sets in the last four weeks' : (ok_ ? '' : 'Only ') + halves(G.sets) + ' hard set' + (halves(G.sets) === '1' ? '' : 's') + ' a week', (B.weeks > 4 && G.sets >= 0.25 ? 'The average of the last four weeks. ' : '') + 'One dot is one set, open dots are sets missing to ' + SETS_LO + '.', '<div class="lf-in"><svg role="img" aria-label="Hard sets in each of the last ' + plural(n, 'week') + ': ' + wk.map(function (w) { return halves(w.v); }).join(', ') + '" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '"><text x="0" y="' + (Y(SETS_LO - 1) + 4).toFixed(1) + '">' + SETS_LO + '</text><path class="lf-open" d="' + open + '"/><path class="lf-past" d="' + full + '"/><path class="lf-dot" d="' + now + '"/></svg>' +
      '<div class="lf-ax2" style="width:' + (x0 + px * n).toFixed(0) + 'px">' + (n > 2 ? '<span>' + dateY(wk[0].a) + '</span>' : '') + '<span class="r">This week' + (left ? ', ' + halves(left) + ' to go' : '') + '</span></div></div>', 'lf-work');
  }

  /* ---- level 2: one lift ----
     Orange marks the sessions that set a record at the time: the heaviest weight yet or the best set yet. They are the
     records listed at the end of the page; the third one, the biggest session, is orange in the graph of the volume. */
  function topW(x) { return Math.max.apply(null, x.sets.map(function (s) { return s.w || 0; })); }
  /* how good the best set of a session was: the app's own measure of a record, except for a body-weight move done with
     added weight, where that measure would only count the reps */
  function setScore(o, x) { return o.e.log === 'bw' && o.h.some(function (y) { return topW(y) > 0; }) ? x.v : metric(o.e, x.sets); }
  function liftRecs(o) {
    var w = null, m = null, e = o.e; o.h.forEach(function (x) { var a = topW(x), b = setScore(o, x); x.rec = w == null ? '' : a > w + 1e-9 ? 'The heaviest yet.' : b > m + 1e-9 ? (e.log === 'time' ? 'The longest hold yet.' : 'The best set yet.') : ''; w = Math.max(w || 0, a); m = Math.max(m || 0, b); });
  }
  function lfLift(B, o) {
    var from = state.ui.liftFrom, e = o.e, rg = lfRanges(B, [o]), all = lfRanges(B, B.lifts), R = lfRange(B, rg ? rg.cur : all ? all.cur : LF_DAYS[3]), sib = sibOrder(B, R, o.group), at = sib.indexOf(o), n = sib.length, N = liftNext(B, o);
    var h = '<div class="lf">' + lfBack(from === 'all' ? 'All lifts' : from === 'pb' ? 'Bests' : from === 'home' ? 'Lifts' : grpName(o.group), lfNav(['lift', 'ex'], sib[(at - 1 + n) % n].id, sib[(at + 1) % n].id, at, n, 'lift'));
    if (!rg) {
      LF = null; var one = o.last.top, left = TREND_MIN - o.tr.length;
      return h + '<section class="lf-hero plain"><div class="lf-top" data-swipe="1">' + lfBig(o.name) + '<p class="lf-num"><b class="sm">' + esc(e.log === 'time' ? fmt(one.r) + ' s' : loadX(e, one.w || 0) + fmt(one.r)) + '</b><span>on ' + lfDay(o.last.d) + '</span></p><p class="lf-say">' + (left > 0 ? 'The line starts after ' + (left === 1 ? 'one more session.' : numWord(left) + ' more sessions.') : 'Log a weight and the line starts.') + '</p></div></section>' + lfNext(B, o, N) + lfSessions(B, o) + '</div>';
    }
    var q = R.lift[o.id], beads = [], inR = o.tr.filter(function (x) { return x.d >= R.a; }), since = 'since ' + lfDay(q.from); liftRecs(o);
    inR.forEach(function (x) { beads.push({ i: (x.d - R.a) / (R.b - R.a) * LF_N, y: (x.v / q.base - 1) * 100, rec: x.rec, x: x }); });
    var recs = beads.some(function (b) { return b.rec; }), stall = stallOf(e, o.id, B.list), say = o.idle ? 'Last trained ' + lfDay(o.last.d) + '.' : lfEnd(q) <= 0.6 && stall ? 'No better set in the last ' + numWord(stall.n) + ' sessions.' : liftFromTo(R, o);
    var L = lfMake(B, R, { level: 'one', q: q, beads: beads, vol: lfVol(o, inR), read: function (k) { var b = k == null ? null : beads[k]; return b ? { num: pct(b.y), when: 'on ' + lfDay(b.x.d), say: esc(setsLine(e, b.x.sets)) + (b.rec ? '<br>' + b.rec : ''), fixed: 1 } : { num: pct(LF.v[LF_N]), when: since, say: esc(say) + (recs ? '<br>Orange marks a record.' : '') }; } });
    h += lfTop(L, { title: lfBig(o.name), label: o.name, rg: rg, steps: 1, strip: lfStrip(o, R, L.W) });
    return h + lfNext(B, o, N) + lfVolSec(L, o) + lfClimb(o, N) + lfSessions(B, o) + lfRecords(B, o) + '</div>';
  }
  /* the stretch of time at each weight, along the bottom of the graph */
  function lfStrip(o, R, W) {
    var sp = liftSpans(o); if (!sp.length) return ''; var w = W - 2 * LF_PAD, e = o.e, seen = [], h = sp.map(function (c, k) {
      var end = k < sp.length - 1 ? sp[k + 1].a : o.idle ? o.last.d : R.b; if (end <= R.a) return ''; var x0 = (Math.max(c.a, R.a) - R.a) / (R.b - R.a), x1 = (end - R.a) / (R.b - R.a), px = (x1 - x0) * w - 3, t = loadText(e, c.w), s = (e.log === 'bw' ? '+' : '') + fmt(c.w); if (px < 1) return ''; seen.push([t, px > s.length * 6.8 + 1]);
      return '<span style="left:' + (x0 * 100).toFixed(2) + '%;width:' + px.toFixed(1) + 'px">' + (px > t.length * 6.6 + 2 ? t : px > s.length * 6.8 + 1 ? s : '') + '</span>';
    }).join('');
    /* steps too short to name: the first and the last weight stand at the two ends */
    if (seen.length > 1 && !seen.some(function (q) { return q[1]; })) h += '<b>' + seen[0][0] + '</b><b class="r">' + loadText(e, sp[sp.length - 1].w) + '</b>';
    return '<div class="lf-strip">' + h + '</div>';
  }
  /* ---- the reps of the last session, and the ones still missing. Long sets and holds get one dot for five ---- */
  function lfUnit(e, max) { return e.log === 'time' || max > 30 ? 5 : 1; }
  /* a set is called by its number, or by its weight when the sets of a session differ in it. The names set the width of
     their column (c), and the dots share what is left of the row */
  function lfSetName(e, k, w, mixed) { return !mixed ? 'Set ' + (k + 1) : e.log === 'bw' ? (w ? '+' + fmt(w) + ' ' + UW() : 'Body') : fmt(w || 0) + ' ' + UW(); }
  function lfCol(names) { return Math.max(50, Math.ceil(Math.max.apply(null, names.map(function (t) { return t.length; })) * 7.2) + 8); }
  function lfDotRow(label, parts, val, max, c) {
    var p = Math.min(17, Math.floor((lfW() - 104 - c) / Math.max(1, max))), z = p - (p > 13 ? 5 : p > 9 ? 4 : 3);
    return '<div class="lf-set"><span>' + label + '</span><span class="lf-dots" style="--z:' + Math.max(3, z) + 'px;--g:' + (p - z) + 'px">' + parts.map(function (q) { var s = ''; for (var i = 0; i < q[1]; i++) s += '<i class="' + q[0] + '"></i>'; return s; }).join('') + '</span><b>' + val + '</b></div>';
  }
  function lfNext(B, o, N) {
    var e = o.e, body = '', pre = e.log === 'bw' ? '+' : '', cap = N.cap;
    if (N.k === 'stuck') {
      var G = B.gBy[o.group];
      body = '<div class="lf-card">' + (N.thin ? lfFromTo(halves(G.sets), String(SETS_LO), 'sets') + '<span class="s">a week for ' + esc(lcFirst(o.group)) + ', for the next month</span>' : N.light != null ? lfFromTo(pre + fmt(N.W), pre + fmt(N.light), UW()) + '<span class="s">' + N.hi + ' reps a set, then build back up</span>' : lfFromTo(null, 'One more set') + '<span class="s">or lower yourself more slowly</span>') + '</div>';
    } else if (N.k !== 'back') {
      var u = lfUnit(e, Math.max.apply(null, [N.hi].concat(N.got.map(function (s) { return s.r || 0; })))), max = Math.max.apply(null, [N.hi].concat(N.got.map(function (s) { return s.r || 0; }))) / u, i, mixed = N.got.some(function (s) { return (s.w || 0) !== (N.got[0].w || 0); }), names = [];
      for (i = 0; i < N.n; i++) names.push(lfSetName(e, i, N.got[i] && N.got[i].w, mixed && N.got[i])); var c = lfCol(names);
      for (i = 0; i < N.n; i++) { var s = N.got[i], r = s ? s.r || 0 : 0, on = Math.round(r / u); body += lfDotRow(names[i], [['', on], ['o', Math.max(0, Math.round(N.hi / u) - on)]], fmt(r), max, c); }
      body = '<div class="lf-card sets" style="--c:' + c + 'px">' + body + '</div>'; if (u > 1 && N.k === 'reps') cap += ' One dot is five.';
    }
    return lfSec(esc(N.head), esc(cap), body, 'lf-nx');
  }
  /* ---- volume: weight x reps of a session, each one a line from zero with a dot at its end ---- */
  function lfVol(o, inR) {
    var e = o.e, v = inR.map(function (x) { return liftVal(e, x.sets, 'tot', x.warm); }), best = 0, bx = null; o.h.forEach(function (x) { var y = liftVal(e, x.sets, 'tot', x.warm); if (y > best + 1e-9) { best = y; bx = x; } });
    if (!best) return null;
    return { v: v, rec: inR.length > 1 ? inR.indexOf(bx) : -1, max: Math.max.apply(null, v), u: e.log === 'wr' ? ' ' + UW() : e.log === 'time' ? ' s' : ' reps', H: 140 };
  }
  function lfVolSec(L, o) {
    if (!L.vol) return ''; var e = o.e, H = L.vol.H; return lfSec('<h3 id="lf-vh"></h3>', (e.log === 'wr' ? 'Weight × reps, all sets' + (perSide(o.id) ? ', both sides.' : '.') : e.log === 'time' ? 'All holds of a session.' : 'All reps of a session.') + (L.vol.rec >= 0 ? ' Orange is your biggest.' : ''),
      '<div class="lf-g vol" id="lf-vg"><svg id="lf-vs" viewBox="0 0 ' + L.W + ' ' + H + '" width="' + L.W + '" height="' + H + '" role="img" aria-label="Volume of ' + plural(L.beads.length, 'session') + '"></svg></div><div class="lf-ax"><span>' + lfDay(L.R.a) + '</span><span class="r">Today</span></div>', 'lf-vol');
  }
  function lfVolPaint(L) {
    var V = L.vol, g = document.getElementById('lf-vs'), hd = document.getElementById('lf-vh'); if (!g || !hd) return; var n = L.beads.length, W = L.W, H = V.H, P = LF_PAD, k = L.hit == null ? n - 1 : L.hit, gap = 1e9, h = '', base = H - 6;
    function X(i) { return P + i / LF_N * (W - 2 * P); } function Y(v) { return base - v / V.max * (H - 34); }
    L.beads.forEach(function (b, i) { if (i) gap = Math.min(gap, Math.max(1, X(b.i) - X(L.beads[i - 1].i))); }); if (n < 2) gap = 40;
    var r = Math.max(1.6, Math.min(4.6, gap * 0.42)), sw = Math.max(1.2, Math.min(3, gap * 0.34)), tall = V.v.indexOf(V.max), tx = V.max > 0 ? big(V.max) + V.u : '';
    h += '<line class="lf-zero" x1="0" x2="' + W + '" y1="' + base + '" y2="' + base + '"/>';
    L.beads.forEach(function (b, i) { var x = X(b.i).toFixed(1), y = Y(V.v[i]), c = i === V.rec ? ' top' : i === k ? ' now' : ''; h += '<path class="lf-stem' + c + '" style="stroke-width:' + sw.toFixed(1) + '" d="M' + x + ' ' + base + 'V' + y.toFixed(1) + '"/><circle class="lf-knob' + c + '" cx="' + x + '" cy="' + y.toFixed(1) + '" r="' + (i === k ? Math.max(r + 1.2, 4) : r).toFixed(1) + '"/>'; });
    /* no axis: the tallest session in view carries its own number */
    if (tall >= 0 && tx) { var tw = tx.length * 3.3 + 2, cx = Math.max(P + tw, Math.min(W - P - tw, X(L.beads[tall].i))); h += '<text class="lf-name" x="' + cx.toFixed(1) + '" y="' + (Y(V.max) - 10).toFixed(1) + '" text-anchor="middle">' + tx + '</text>'; }
    g.innerHTML = h; hd.textContent = 'Volume: ' + big(V.v[k]) + V.u + (L.hit == null ? ' last time' : ' on ' + lfDay(L.beads[k].x.d));
  }
  /* ---- how long each weight took ---- */
  function lfClimb(o, N) {
    var cl = liftHighs(o), e = o.e; if (!cl.length) return ''; var done = cl.slice(0, -1).map(function (c) { return c.n; }), cur = cl[cl.length - 1], avg = done.length ? mean(done) : 0, usual = Math.max(1, Math.round(avg)), now = liftW(o, o.last), long = done.length > 1 && cur.n >= Math.max(4, avg * 1.6), show = cl.slice(-4).reverse(), most = Math.max.apply(null, show.map(function (c) { return c.n; }));
    if (!done.length && now < cur.w * 0.97) return ''; /* it only went lighter: no step to count */
    function row(w, dots, t, cls) { return '<div class="lf-cl' + (cls || '') + '"><b>' + esc(w) + '</b><span class="lf-dots">' + dots + '</span><small>' + t + '</small></div>'; }
    return lfSec(!done.length ? 'Still on the first weight' : long ? 'Longer than usual at ' + loadText(e, cur.w) : usual === 1 ? 'A new weight almost every session' : 'A new weight every ' + numWord(usual) + ' sessions', long ? 'You usually move up after ' + (usual === 1 ? 'one session' : numWord(usual) + ' sessions') + '. One dot is one session.' : 'One dot is one session before the weight went up.',
      '<div class="lf-in' + (most > 24 ? ' tiny' : '') + '">' + (N.to != null && N.to > cur.w && (N.k === 'up' || N.k === 'reps') ? row(loadText(e, N.to), '<i class="o"></i>', 'next', ' nx') : '') + show.map(function (c, i) { var s = ''; for (var j = 0; j < Math.min(c.n, 80); j++) s += '<i' + (i ? ' class="p"' : '') + '></i>'; return row(loadText(e, c.w), s, plural(c.n, 'session'), i ? '' : ' cur'); }).join('') + '</div>');
  }
  /* ---- the last sessions, each against the one before it ---- */
  function sessDelta(o, i) {
    var x = o.h[i], y = o.h[i - 1], e = o.e; if (!y) return ['First', 0];
    function sum(q) { return q.sets.reduce(function (a, s) { return a + (s.r || 0); }, 0); }
    if (e.log !== 'time') { var d = r2(topW(x) - topW(y)); if (d) return [(d > 0 ? '+' : '−') + fmt(Math.abs(d)) + ' ' + UW(), d]; }
    if (x.sets.length !== y.sets.length) return [x.sets.length > y.sets.length ? 'More sets' : 'Fewer sets', 0];
    var r = r2(sum(x) - sum(y)); return r ? [(r > 0 ? '+' : '−') + (e.log === 'time' ? fmt(Math.abs(r)) + ' s' : plural(Math.abs(r), 'rep')), r] : ['Same', 0];
  }
  function lfSessions(B, o) {
    var h = o.h, n = h.length, from = sessAll ? 0 : Math.max(0, n - 4), rows = ''; for (var i = n - 1; i >= from; i--) { var d = sessDelta(o, i); rows += '<button class="lf-ses" type="button" data-act="lift-sess" data-ex="' + esc(o.id) + '" data-i="' + i + '"><span>' + lfDay(h[i].d) + '</span><b>' + setsLine(o.e, h[i].sets).split(' · ').map(function (t) { return t.length < 19 ? '<span>' + esc(t) + '</span>' : esc(t); }).join(' · ') + '</b><em' + (d[1] > 0 ? ' class="up"' : '') + '>' + d[0] + '</em>' + IC.go + '</button>'; }
    return lfSec(n === 1 ? 'First session' : 'Last sessions', '', '<div class="lf-rows free">' + rows + (n > 4 ? '<button class="lf-more" type="button" data-act="sess-all" aria-expanded="' + sessAll + '">' + (sessAll ? 'Show fewer' : 'All ' + n + ' sessions') + '</button>' : '') + '</div>');
  }
  function lfRecords(B, o) {
    var e = o.e, out = [], kg = ' ' + UW(); function top(f) { return o.h.reduce(function (a, x) { return f(x) > f(a) + 1e-9 ? x : a; }); }
    function add(v, t, x) { out.push('<div><b>' + esc(v) + '</b><span>' + t + '</span><small>' + lfDay(x.d) + '</small></div>'); }
    function vol(x) { return liftVal(e, x.sets, 'tot', x.warm); }
    var a = top(topW), b = top(function (x) { return setScore(o, x); }), bs = e.log === 'bw' ? b.top : topSet(e, b.sets), c = top(vol);
    if (topW(a) > 0) add(loadText(e, topW(a)), 'Heaviest', a);
    add(e.log === 'time' ? fmt(bs.r) + ' s' : e.log === 'wr' && bs.w > 0 ? fmt(bs.w) + ' × ' + fmt(bs.r) : (bs.w > 0 ? '+' + fmt(bs.w) + ' × ' + fmt(bs.r) : fmt(bs.r) + ' reps'), e.log === 'time' ? 'Longest hold' : 'Best set', b);
    if (vol(c) > 0) add(big(vol(c)) + (e.log === 'wr' ? kg : e.log === 'time' ? ' s' : ' reps'), e.log === 'time' ? 'Most in a session' : e.log === 'bw' ? 'Most in a session' : 'Biggest session', c);
    return lfSec('<h3 class="lf-rh">Records</h3>', '', '<div class="lf-recs">' + out.join('') + '</div>');
  }
  /* ---- level 3: one session of a lift, set by set against the one before ---- */
  function liftSessSheet(id, i) {
    var B = liftBook(finished().length ? finished() : demoSessions()), o = B.by[id]; if (!o || !o.h[i]) return;
    var x = o.h[i], y = o.h[i - 1], e = o.e, w = B.work[x.wi], pw = B.work[x.wi - 1], s = w.s, secs = e.log === 'time', up = 0, down = 0, rows = '', mw = x.sets.some(function (q) { return (q.w || 0) !== (x.sets[0].w || 0); });
    function r_(k) { return ucFirst(numWord(k)) + (secs ? (k === 1 ? ' second' : ' seconds') : k === 1 ? ' rep' : ' reps'); }
    var all = x.sets.concat(y ? y.sets : []).map(function (q) { return q.r || 0; }), most = Math.max.apply(null, all.concat([1])), u = lfUnit(e, most);
    var gone = y && !mw ? y.sets.slice(x.sets.length).filter(function (p) { return (p.w || 0) === (x.sets[0].w || 0); }) : [], names = x.sets.concat(gone).map(function (q, k) { return lfSetName(e, k, q.w, mw); }), c = lfCol(names);
    x.sets.forEach(function (q, k) {
      var p = y && y.sets[k], same = p && (p.w || 0) === (q.w || 0), a = Math.round((q.r || 0) / u), b = same ? Math.round((p.r || 0) / u) : 0; if (same) { up += Math.max(0, q.r - p.r); down += Math.max(0, p.r - q.r); }
      rows += lfDotRow(names[k], [['p', same ? Math.min(a, b) : 0], ['', same ? Math.max(0, a - b) : a], ['o', same ? Math.max(0, b - a) : 0]], fmt(q.r) + (secs ? ' s' : ''), Math.max(1, most / u), c);
    });
    /* a set of last time that was left out is a row of open dots */
    gone.forEach(function (p, k) { down += p.r || 0; rows += lfDotRow(names[x.sets.length + k], [['o', Math.round((p.r || 0) / u)]], '–', Math.max(1, most / u), c); });
    var dw = !y || secs ? 0 : r2(topW(x) - topW(y)), sum = y ? r2(all.slice(0, x.sets.length).reduce(function (a, b) { return a + b; }, 0) - all.slice(x.sets.length).reduce(function (a, b) { return a + b; }, 0)) : 0, high = Math.max.apply(null, [0].concat(o.h.slice(0, i).map(topW))), mine = topW(x), on = y ? ' than on ' + lfDay(y.d) + '.' : '';
    var say = !y ? 'The first session.' : dw > 0 ? (mine > high ? 'First time at ' + loadText(e, mine) + '.' : 'Heavier' + on) : dw < 0 ? 'Lighter' + on : sum > 0 ? r_(sum) + ' more' + on : sum < 0 ? r_(-sum) + ' fewer' + on : up ? 'As many reps as on ' + lfDay(y.d) + ', spread differently.' : 'The same as on ' + lfDay(y.d) + '.';
    var key = (up ? '<span><i></i>New since last time</span>' : '') + (down ? '<span><i class="o"></i>What you had last time</span>' : '') + (u > 1 ? '<span>One dot is five</span>' : ''), when = s.startedAt ? new Date(s.startedAt) : null, facts = [['Workout', s.name || 'Workout']];
    if (when && iso(when) === s.date) facts.push(['Started', pad(when.getHours()) + ':' + pad(when.getMinutes())]);
    if (pw) facts.push(['Rest days before', w.d - pw.d - 1 > 0 ? String(w.d - pw.d - 1) : 'None']);
    openSheet(head(fmtDate(x.date), o.name + (x.warm && x.warm.length ? ', warm-up ' + setsLine(e, x.warm) : '')) + '<p class="lf-sh">' + esc(say) + '</p><div class="lf-sets" style="--c:' + c + 'px">' + rows + '</div>' + (key ? '<p class="lf-key">' + key + '</p>' : '') +
      '<dl class="lf-facts">' + facts.map(function (f) { return '<div><dt>' + f[0] + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }).join('') + '</dl>' + (state.sessions[s.id] ? '<button class="btn block" type="button" data-act="open-session" data-id="' + esc(s.id) + '">See the whole workout</button>' : ''));
  }

  /* ---- every lift ---- */
  function lfAllRows(B, R) {
    var q = lfQ.trim().toLowerCase(), ls = lfOrder(B.lifts, function (o) { return R && R.lift[o.id] ? lfEnd(R.lift[o.id]) : o.on ? -1e8 : null; }), vals = ls.filter(function (o) { return R && R.lift[o.id]; }).map(function (o) { return lfEnd(R.lift[o.id]); }), S = { lo: Math.min.apply(null, vals.concat([0])), hi: Math.max.apply(null, vals.concat([1])), calm: R ? lfCalm(R) : 1 };
    var hit = ls.filter(function (o) { var t = (o.name + ' ' + grpName(o.group) + ' ' + (o.e.equip || '')).toLowerCase(); return !q || q.split(/\s+/).every(function (w) { return t.indexOf(w) >= 0; }); });
    return hit.length ? hit.map(function (o) {
      var x = R && R.lift[o.id]; if (!x) return o.on ? '<button class="lf-row o" type="button" data-act="lift" data-ex="' + esc(o.id) + '"><span class="lf-n">' + esc(o.name) + '</span><span class="lf-none">' + lfNone(o) + '</span>' + IC.go + '</button>' : lfNewRow(o);
      var v = lfEnd(x); return '<button class="lf-row x t" type="button" data-act="lift" data-ex="' + esc(o.id) + '" aria-label="' + esc(o.name) + ', ' + pct(v) + '"><span class="lf-a"><span class="lf-n">' + esc(o.name) + '</span><span class="lf-v">' + pct(v) + '</span>' + IC.go + '</span>' + lfBar(v, S) + '</button>';
    }).join('') : '<p class="lf-nil">No lift with that name.</p>';
  }
  function lfAll(B) {
    var rg = lfRanges(B, B.lifts), R = rg ? lfRange(B, rg.cur) : null;
    return '<div class="lf">' + lfBack('Lifts') + '<div class="lf-top">' + lfBig(lfAllName(B)) + '<p class="lf-cap">' + (R ? 'Change in strength since ' + lfDay(R.a) : 'A lift gets its number after three sessions.') + '</p></div>' + (rg ? lfPills(rg) : '') +
      '<div class="search lf-find">' + IC.search + '<input id="lift-q" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Find a lift or a muscle" aria-label="Find a lift or a muscle" value="' + esc(lfQ) + '"></div><div class="lf-rows free" id="lf-list">' + lfAllRows(B, R) + '</div></div>';
  }
  function lfFind() { var box = document.getElementById('lf-list'), list = finished(); if (!box) return; var B = liftBook(list.length ? list : demoSessions()), rg = lfRanges(B, B.lifts); box.innerHTML = lfAllRows(B, rg ? lfRange(B, rg.cur) : null); }
  function bestsPage(list) { return '<div class="lv-top">' + lfBack('Lifts') + '</div>' + (bestsCard(list) || '<p class="empty">Your first record shows up here.</p>'); }

  /* returns the page and whether it is one of the deeper levels, which carry their own way back in place of the section switch */
  function liftsView(list) {
    var at = liftLevel(), B = liftBook(list); LF = null;
    if (!B.lifts.length) return { deep: false, html: '<p class="empty">Log a strength exercise and your lifts appear here.</p>' };
    if (at === 'one' && B.by[state.ui.ex]) return { deep: true, html: lfLift(B, B.by[state.ui.ex]) };
    if (at === 'mus' && B.gBy[state.ui.liftGrp]) return { deep: true, html: lfMuscle(B, B.gBy[state.ui.liftGrp]) };
    if (at === 'all') return { deep: true, html: lfAll(B) };
    if (at === 'pb') return { deep: true, html: bestsPage(list) };
    if (at === 'say' && lfLessons(B).length) return { deep: true, html: lfSayPage(B) };
    return { deep: false, html: lfHome(B) };
  }

  /* ================= Overview: the muscle card's third view, which groups are on target (mock-up C, "The Map") ================= */
  /* sets a week against the target band */
  function bandBar(v, name) {
    var max = Math.max(24, Math.ceil(v / 4) * 4);
    function pc(x) { return (x / max * 100).toFixed(1) + '%'; }
    return '<span class="bbar' + (v < SETS_LO - 0.25 ? ' under' : '') + '" role="img" aria-label="' + esc(name) + ': ' + halves(v) + ' sets a week, target ' + SETS_LO + ' to ' + SETS_HI + (v < SETS_LO - 0.25 ? ': under target' : v > SETS_HI + 0.25 ? ': over the range' : ': in range') + '"><i class="bb-band" style="left:' + pc(SETS_LO) + ';width:' + pc(SETS_HI - SETS_LO) + '"></i><i class="bb-fill" style="width:' + (v > 0 ? pc(Math.min(v, max)) : '0') + '"></i></span>';
  }
  function targetView(list) {
    var td = today(), from = addDays(td, -27), gs = groupSetsIn(list, from, td), wk = weeksCovered(list, 4), plan = planGroups(), logged = {}, rows = [];
    list.forEach(function (s) { (s.entries || []).forEach(function (en) { var e = exi(en.ex, en.name); if (!e.sport && e.log !== 'cardio' && en.sets && en.sets.length) logged[liftGroupOf(e)] = 1; }); });
    liftGroupNames().forEach(function (g) { var v = (gs[g] || 0) / wk; if (plan[g] > 0 || v > 0) rows.push({ g: g, v: v, under: v < SETS_LO - 0.25, link: !!logged[g] }); });
    if (!rows.length) return '<p class="sub">Log a workout to see which muscle groups reach ' + SETS_LO + '–' + SETS_HI + ' sets a week.</p>';
    var st = {}; rows.forEach(function (r) { st[r.g] = r.under ? 'under' : 'in'; });
    var under = rows.filter(function (r) { return r.under; }).sort(function (a, b) { return a.v - b.v; }), on = rows.length - under.length;
    var h = '<div class="tgt"><div><p class="tgt-h">' + on + ' of ' + rows.length + ' muscle groups on target</p><p class="cap">Hard sets a week against your ' + SETS_LO + '–' + SETS_HI + ' target</p></div>' + muscleFigure(list, st) +
      '<div class="tgt-key"><span><i class="in"></i>In range</span><span><i class="under"></i>Under target</span><span><i></i>Not tracked</span></div>';
    if (under.length) h += '<div class="tgt-list"><div class="bd-h"><b>Under target</b><i>' + under.length + '</i></div>' + under.map(function (r) {
      var inner = '<b>' + esc(r.g) + '</b>' + bandBar(r.v, r.g) + '<small><b>' + halves(r.v) + '</b> sets</small>';
      return r.link ? '<button class="trow" type="button" data-act="lift-grp" data-v="' + esc(r.g) + '">' + inner + '<span class="chev" aria-hidden="true">' + IC.right + '</span></button>' : '<div class="trow">' + inner + '<span class="chev"></span></div>';
    }).join('') + '</div>';
    else h += '<p class="sub">Every muscle group you train is in range.</p>';
    return h + '</div>';
  }
