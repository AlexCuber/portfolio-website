  /* ================= Progress, Lifts: the flow of December 2026 (pull request #45) =================
     Built from Oleksandr's mock-ups "Lift progress redesign". Lifts home says how the lifts are doing and what to do
     next, then goes deeper: home -> one muscle -> one exercise. "All lifts" is every lift on one board, and the new
     bests link opens Personal bests. ui.liftAt is '' (home), 'mus' (ui.liftGrp), 'one' (ui.ex), 'all' or 'pb'.
     Every statement on these pages carries a number and, where there is one, the next thing to do.

     The words. A lift is NEW until it has three sessions (four until 3 Dec 2026). After that its strength in the last P weeks (ui.liftPer: 4, 8
     or 12) is compared with the P weeks before: CLIMBING from +1.75 %, SLIPPING from -1.75 %, STUCK when its last three
     sessions did not beat the one before them (stallOf), otherwise HOLDING. A lift not trained in the last P weeks is
     left out of the counts. A muscle group is on target at 10 to 20 hard sets a week. */
  var SETS_LO = 10, SETS_HI = 20, TREND_MIN = 3, TREND_PCT = 1.75, PERIODS = [4, 8, 12], IDX_WEEKS = 12;
  var ST = { climb: ['Climbing', 'stUp'], hold: ['Holding', 'stEq'], stuck: ['Stuck', 'stPause'], slip: ['Slipping', 'stDn'], 'new': ['New lift', 'plus'], idle: ['Resting', 'stEq'] };
  IC.stUp = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>';
  IC.stDn = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 9v8H9"/></svg>';
  IC.stEq = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5h12M6 14.5h12"/></svg>';
  IC.stPause = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12M15 6v12"/></svg>';
  var liftMenu = false, attAll = false, sessAll = false, boardOpen = {};
  function liftPer() { var p = +state.ui.liftPer; return PERIODS.indexOf(p) >= 0 ? p : 4; }
  function liftLevel() { var a = state.ui.liftAt; return a === 'mus' || a === 'one' || a === 'all' || a === 'pb' ? a : ''; }
  function mean(a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; }
  function signPct(v) { var r = Math.round(v * 10) / 10; return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r).toFixed(1) + '%'; }
  function signed(v, unit) { var r = Math.round(v * 10) / 10; return r ? (r > 0 ? '+' : '−') + big(Math.abs(r)) + (unit || '') : 'No change'; }
  function lcFirst(s) { return s.length > 1 && s.charAt(1) === s.charAt(1).toLowerCase() ? s.charAt(0).toLowerCase() + s.slice(1) : s; }
  function numWord(n) { return n >= 0 && n <= 12 ? NUM_WORDS[n].toLowerCase() : String(n); }
  function halves(v) { return fmt(Math.round(v * 2) / 2); }
  function dayGap(a, b) { return Math.round((toDate(b) - toDate(a)) / 864e5); }
  function dateY(d) { return fmtDate(d, true) + (d.slice(0, 4) !== today().slice(0, 4) ? ' ' + d.slice(2, 4) : ''); }
  /* the body weight that body-weight moves are measured with: the latest weigh-in, or a round number when there is none */
  function liftBody() { var ks = Object.keys(state.body).filter(function (k) { return state.body[k].weight != null; }).sort(); return ks.length ? state.body[ks[ks.length - 1]].weight : (isLb() ? 155 : 70); }
  /* What the trend of a lift is measured in. Weights: weight x (1 + reps / 30) of the best set, with reps counted up to
     30, so the line rises with a rep at 14 as it does at 9. Records keep the stricter estimate that stops at 12 (metric).
     Body-weight moves: the same with the body weight added to the load. Holds: the longest one, in seconds. */
  function strVal(e, x, bw) {
    if (e.log === 'time') return Math.max.apply(null, x.sets.map(function (s) { return s.r || 0; }));
    var add = e.log === 'bw' ? bw : 0;
    return Math.max.apply(null, x.sets.map(function (s) { return ((s.w || 0) + add) * (1 + Math.min(s.r || 0, 30) / 30); }));
  }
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
  function planItem(id, key) { var first = null, hit = null; routineList().forEach(function (r) { r.items.forEach(function (it) { if (it.ex !== id) return; if (!first) first = it; if (r.id === key) hit = it; }); }); return hit || first; }

  /* ---- the model: every lift with its history, strength, change and status; every muscle group with its lifts and sets ---- */
  function liftModel(list) {
    var P = liftPer(), td = today(), cutA = addDays(td, -7 * P + 1), cutB = addDays(cutA, -7 * P), by = {}, nm = {}, order = [], bw = liftBody(), rank = {}, rk = 0;
    list.forEach(function (s) {
      (s.entries || []).forEach(function (en) {
        if (!en.sets || !en.sets.length) return; var e = exi(en.ex, en.name); if (e.sport || e.log === 'cardio') return;
        if (!by[en.ex]) { by[en.ex] = []; order.push(en.ex); }
        by[en.ex].push({ date: s.date, key: s.key, id: s.id, sets: en.sets, warm: en.warm, easy: s.easy }); nm[en.ex] = en.name;
      });
    });
    routineList().forEach(function (r) { r.items.forEach(function (it) { if (rank[it.ex] == null) rank[it.ex] = rk++; }); });
    var names = liftGroupNames(), lifts = order.map(function (id) {
      var e = exi(id, nm[id]), h = by[id], vals = h.map(function (x) { return strVal(e, x, bw); }), n = h.length, last = h[n - 1];
      var o = { id: id, e: e, name: e.gone ? nm[id] : e.name, group: names.indexOf(e.group) >= 0 ? e.group : 'Other', h: h, vals: vals, n: n, last: last, active: last.date >= cutA, chg: null, st: 'idle', stall: null };
      if (!o.active) return o;
      if (n < TREND_MIN) { o.st = 'new'; return o; }
      var cur = [], prev = [], before = null;
      h.forEach(function (x, i) { if (x.date >= cutA) cur.push(vals[i]); else { before = vals[i]; if (x.date >= cutB) prev.push(vals[i]); } });
      var now = mean(cur), base = prev.length ? mean(prev) : before;
      if (base == null) { var k = Math.floor(cur.length / 2); base = mean(cur.slice(0, k)); now = mean(cur.slice(cur.length - k)); } /* everything is inside the window: its later half against its earlier half */
      o.chg = base > 0 ? (now / base - 1) * 100 : 0;
      o.stall = stallOf(e, id, list);
      o.st = o.chg <= -TREND_PCT ? 'slip' : o.stall ? 'stuck' : o.chg >= TREND_PCT ? 'climb' : 'hold';
      return o;
    });
    lifts.sort(function (a, b) { var ra = rank[a.id] == null ? 1e6 : rank[a.id], rb = rank[b.id] == null ? 1e6 : rank[b.id]; return ra - rb || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0); });
    var byId = {}; lifts.forEach(function (o) { byId[o.id] = o; });
    var gs = groupSetsIn(list, cutA, td), wk = weeksCovered(list, P), plan = planGroups(), groups = [], gBy = {};
    if (lifts.some(function (o) { return o.group === 'Other'; })) names = names.concat(['Other']);
    names.forEach(function (g) {
      var ls = lifts.filter(function (o) { return o.group === g; }), act = ls.filter(function (o) { return o.active; }), ch = act.filter(function (o) { return o.chg != null; }), chg = ch.length ? mean(ch.map(function (o) { return o.chg; })) : null;
      var G = { name: g, lifts: ls, act: act, sets: (gs[g] || 0) / wk, plan: plan[g] || 0, chg: chg, st: chg == null ? (act.length ? 'new' : 'idle') : chg <= -TREND_PCT ? 'slip' : chg >= TREND_PCT ? 'climb' : 'hold' };
      G.under = G.sets < SETS_LO - 0.25;
      groups.push(G); gBy[g] = G;
    });
    return { P: P, list: list, lifts: lifts, byId: byId, groups: groups, gBy: gBy, act: lifts.filter(function (o) { return o.active; }) };
  }
  /* the strength of a group week by week, chained: each week moves by the average move of the lifts that have a number in
     both weeks, so a lift that joins or leaves does not bend the line. The first week with a number is 100. */
  function groupIndex(G) {
    var td = today(), pts = [], prev = null, idx = null;
    for (var w = IDX_WEEKS; w >= 0; w--) {
      var t = addDays(td, -7 * w), lo = addDays(t, -13), cur = {}, any = false;
      G.lifts.forEach(function (o) {
        var s = 0, n = 0, bf = null;
        o.h.forEach(function (x, i) { if (x.date > t) return; bf = o.vals[i]; if (x.date >= lo) { s += o.vals[i]; n++; } });
        var v = n ? s / n : bf; if (v != null && v > 0) { cur[o.id] = v; any = true; }
      });
      if (idx == null) { if (any) idx = 100; }
      else { var rs = []; Object.keys(cur).forEach(function (id) { if (prev[id]) rs.push(cur[id] / prev[id]); }); if (rs.length) idx *= mean(rs); }
      if (idx != null) pts.push({ x: t, y: Math.round(idx * 10) / 10 });
      prev = cur;
    }
    return pts;
  }
  /* hard sets of a group in each of the last n seven-day windows; the last one ends today */
  function groupWeeks(list, g, n) {
    var td = today(), out = [];
    for (var w = n - 1; w >= 0; w--) { var to = addDays(td, -7 * w), from = addDays(to, -6); out.push({ from: from, to: to, v: groupSetsIn(list, from, to)[g] || 0 }); }
    return out;
  }
  /* What to do next time, in one sentence, and whether the lift is about to go up in weight.
     ready: at most two reps short of the top of the range on every planned set, or already there. */
  function liftNext(o) {
    if (o.next) return o.next;
    var e = o.e, it = planItem(o.id, o.last.key) || { ex: o.id, sets: Math.max(1, Math.min(o.last.sets.length, 4)), lo: e.lo, hi: e.hi };
    var t = targetFor(it, e, o.last, o.h), sp = workSplit(e, it, o.last.sets), n = it.sets || 1, planned = o.last.sets.slice(0, n), kg = ' ' + UW();
    var res = { it: it, t: t, text: t.text, line: t.sets ? setsText(e, [topSet(e, t.sets, 'top')]) : t.short, ready: false, miss: null, W: sp.W, nextW: null, n: n };
    if (e.log === 'wr' && it.hi && sp.W > 0 && !t.back) {
      var same = planned.length >= n && planned.every(function (s) { return Math.abs((s.w || 0) - sp.W) < 1e-9; });
      res.nextW = nextWeight(e, o.id, sp.W);
      if (t.up && t.step) { res.ready = true; res.miss = 0; res.text = 'Every set reached ' + it.hi + ' reps. Move up to ' + fmt(res.nextW) + kg + ' and build back from ' + it.lo + '.'; res.line = fmt(res.nextW) + kg + ' × ' + it.lo; }
      else if (same && !t.up) {
        res.miss = planned.reduce(function (a, s) { return a + Math.max(0, it.hi - s.r); }, 0);
        res.text = it.hi + ' reps on ' + (n === 1 ? 'the set' : n === 2 ? 'both sets' : 'all ' + numWord(n) + ' sets') + ' at ' + fmt(sp.W) + kg + ', then move up to ' + fmt(res.nextW) + kg + '.';
        res.ready = res.miss > 0 && res.miss <= 2;
        if (res.ready) res.line = it.hi + ' on ' + (n === 1 ? 'the set' : 'all ' + n + ' sets') + ', then ' + fmt(res.nextW) + kg;
      }
    }
    /* a lift with no better session for a while gets the same advice whether it reads Stuck or, when it also lost ground, Slipping */
    if (o.stall && (o.st === 'stuck' || o.st === 'slip')) {
      var tip = stallTip(e, o.id, it, o.last.sets); res.tip = true;
      res.line = o.stall.n + ' sessions flat. ' + tip.s;
      res.text = 'No better session in the last ' + numWord(o.stall.n) + '. ' + tip.l + '.';
    }
    o.next = res; return res;
  }
  /* things worth a look on Lifts home, most useful first: a lift about to go up, lifts that are stuck or slipping, a muscle falling behind */
  function liftAttention(M) {
    var out = [], P = M.P, kg = ' ' + UW();
    M.act.filter(function (o) { return o.st !== 'stuck' && o.st !== 'slip' && liftNext(o).ready; }).sort(function (a, b) { return a.next.miss - b.next.miss; }).slice(0, 2).forEach(function (o) {
      var nx = o.next, what = nx.n + ' × ' + nx.it.hi + ' at ' + fmt(nx.W) + kg;
      out.push({ k: 'climb', ex: o.id, t: o.name + ' is ready to move up', s: nx.miss ? plural(nx.miss, 'rep') + ' short of ' + what : 'Hit ' + what + '. Next: ' + fmt(nx.nextW) + kg });
    });
    M.act.filter(function (o) { return o.st === 'stuck'; }).sort(function (a, b) { return b.stall.n - a.stall.n; }).forEach(function (o) {
      out.push({ k: 'stuck', ex: o.id, t: o.name + ' is stuck', s: 'Flat for ' + o.stall.n + ' sessions · ' + setsText(o.e, [topSet(o.e, o.last.sets, 'top')]) });
    });
    M.act.filter(function (o) { return o.st === 'slip'; }).sort(function (a, b) { return a.chg - b.chg; }).forEach(function (o) {
      out.push({ k: 'slip', ex: o.id, t: o.name + ' is slipping', s: 'Down ' + Math.abs(o.chg).toFixed(1) + '% in ' + P + ' weeks' });
    });
    M.groups.filter(function (G) { return G.act.length && G.under && G.st === 'slip'; }).forEach(function (G) {
      out.push({ k: 'slip', grp: G.name, t: G.name + (/s$/.test(G.name) ? ' are' : ' is') + ' falling behind', s: halves(G.sets) + ' sets a week, strength down ' + Math.abs(G.chg).toFixed(1) + '%' });
    });
    return out;
  }

  /* ---- small pieces ---- */
  function stChip(st, label) { var s = ST[st] || ST.hold; return '<span class="stc st-' + st + '">' + IC[s[1]] + '<span>' + (label || s[0]) + '</span></span>'; }
  function stIcon(st) { var s = ST[st] || ST.hold; return '<span class="sti st-' + st + '" role="img" aria-label="' + s[0] + '">' + IC[s[1]] + '</span>'; }
  /* a line with a dot at its end; no axes */
  function trendSpark(vals) {
    var W = 72, H = 24, p = 4;
    if (vals.length < 2) return '<svg class="tsp" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"></svg>';
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), span = Math.max(hi - lo, Math.abs(hi) * 0.12, 1e-9), base = (hi + lo) / 2 - span / 2;
    var P = vals.map(function (v, i) { return [p + i / (vals.length - 1) * (W - 2 * p), H - p - (v - base) / span * (H - 2 * p)]; }), e = P[P.length - 1];
    return '<svg class="tsp" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"><path d="' + P.map(function (q, i) { return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('') + '"/><circle cx="' + e[0].toFixed(1) + '" cy="' + e[1].toFixed(1) + '" r="3"/></svg>';
  }
  /* the strength of one lift over the last twelve weeks, for its small line */
  function liftSpark(o) { var from = addDays(today(), -7 * IDX_WEEKS), v = []; o.h.forEach(function (x, i) { if (x.date >= from) v.push(o.vals[i]); }); return trendSpark(v); }
  /* sets a week against the target band */
  function bandBar(v, name) {
    var max = Math.max(24, Math.ceil(v / 4) * 4);
    function pc(x) { return (x / max * 100).toFixed(1) + '%'; }
    return '<span class="bbar' + (v < SETS_LO - 0.25 ? ' under' : '') + '" role="img" aria-label="' + esc(name) + ': ' + halves(v) + ' sets a week, target ' + SETS_LO + ' to ' + SETS_HI + (v < SETS_LO - 0.25 ? ': under target' : v > SETS_HI + 0.25 ? ': over the range' : ': in range') + '"><i class="bb-band" style="left:' + pc(SETS_LO) + ';width:' + pc(SETS_HI - SETS_LO) + '"></i><i class="bb-fill" style="width:' + (v > 0 ? pc(Math.min(v, max)) : '0') + '"></i></span>';
  }
  function perMenu() {
    var P = liftPer(), open = liftMenu === 'per';
    return '<div class="mmenu per"><button class="mbtn" type="button" data-act="lift-menu" data-v="per" aria-haspopup="menu" aria-expanded="' + open + '" aria-label="Compare over ' + P + ' weeks">' + P + ' weeks' + IC.down + '</button>' +
      (open ? '<div class="mlist" role="menu">' + PERIODS.map(function (p) { return '<button type="button" role="menuitemradio" aria-checked="' + (p === P) + '" data-act="lift-per" data-v="' + p + '">' + p + ' weeks</button>'; }).join('') + '</div>' : '') + '</div>';
  }
  function secHead(t, cap) { return '<div class="sec-h"><h3>' + t + '</h3>' + (cap ? '<span>' + cap + '</span>' : '') + '</div>'; }
  function topSetText(o) { return setsText(o.e, [topSet(o.e, o.last.sets)]); }
  /* one lift as a row: name, status, last best set, what is next; its small line and change at the right */
  function liftRow(o, M, board) {
    var nx = o.active ? liftNext(o) : null, sub;
    if (!o.active) sub = 'Last trained ' + dateY(o.last.date);
    else if (o.st === 'new') sub = o.n + ' of ' + TREND_MIN + ' sessions logged';
    else sub = (nx.tip ? '' : '<b>Next:</b> ') + esc(nx.line);
    if (board) return '<button class="brow" type="button" data-act="lift" data-ex="' + esc(o.id) + '">' + stIcon(o.st) + '<span class="txt"><b>' + esc(o.name) + '</b><small>' + esc(o.group) + ' · ' + esc(topSetText(o)) + '</small></span>' + liftSpark(o) + '<em class="dlt">' + (o.chg != null ? signPct(o.chg) : o.st === 'new' ? 'new' : '–') + '</em></button>';
    return '<button class="xrow" type="button" data-act="lift" data-ex="' + esc(o.id) + '"><span class="txt"><b>' + esc(o.name) + '</b><span class="xr-m">' + stChip(o.st) + '<small>' + esc(topSetText(o)) + '</small></span><span class="xr-n">' + sub + '</span></span>' +
      '<span class="xr-r">' + liftSpark(o) + '<em class="dlt">' + (o.chg != null ? signPct(o.chg) : '') + '</em></span></button>';
  }

  /* ---- level 0: Lifts home ---- */
  function liftsHome(list, M) {
    var act = M.act, n = act.length, P = M.P, c = { climb: 0, hold: 0, stuck: 0, slip: 0, 'new': 0 }, h = '';
    act.forEach(function (o) { c[o.st]++; });
    var trend = n - c['new'], keys = [['climb', 'climbing'], ['hold', 'holding'], ['stuck', 'stuck'], ['slip', 'slipping'], ['new', 'new']].filter(function (k) { return c[k[0]]; });
    var nb = recordEvents(list).filter(function (x) { return x.date >= addDays(today(), -29); }).length;
    h += '<section class="card lsum"><p class="cap">Last ' + P + ' weeks, compared with the ' + P + ' before</p>';
    h += '<h2>' + (!n ? 'No lifts in the last ' + P + ' weeks' : trend ? 'Stronger on ' + c.climb + ' of ' + n + ' lifts' : plural(n, 'lift') + ' under way') + '</h2>';
    if (n) h += '<div class="lsum-bar" role="img" aria-label="' + plural(n, 'lift') + ': ' + keys.map(function (k) { return c[k[0]] + ' ' + k[1]; }).join(', ') + '">' + keys.map(function (k) { return '<i class="st-' + k[0] + '" style="flex:' + c[k[0]] + ' 1 0"></i>'; }).join('') + '</div>' +
      '<div class="lsum-leg">' + keys.map(function (k) { return '<span><i class="st-' + k[0] + '"></i>' + c[k[0]] + ' ' + k[1] + '</span>'; }).join('') + '</div>';
    if (n && !trend) h += '<p class="sub">A lift gets its trend after ' + TREND_MIN + ' sessions.</p>';
    h += '<button class="lsum-link" type="button" data-act="lift-pb">' + (nb ? plural(nb, 'new best') + ' this month' : 'Personal bests') + IC.right + '</button></section>';
    var att = liftAttention(M);
    if (att.length) {
      var shown = attAll ? att : att.slice(0, 3);
      h += secHead('Worth your attention') + '<section class="card flush">' + shown.map(function (a) {
        return '<button class="arow" type="button" ' + (a.ex ? 'data-act="lift" data-ex="' + esc(a.ex) + '"' : 'data-act="lift-grp" data-v="' + esc(a.grp) + '"') + '>' + stIcon(a.k) + '<span class="txt"><b>' + esc(a.t) + '</b><small>' + esc(a.s) + '</small></span><span class="chev" aria-hidden="true">' + IC.right + '</span></button>';
      }).join('') + (att.length > 3 ? '<button class="more-row" type="button" data-act="att-all" aria-expanded="' + attAll + '">' + (attAll ? 'Show fewer' : 'Show all ' + att.length) + '</button>' : '') + '</section>';
    }
    var gs = M.groups.filter(function (G) { return G.lifts.length; });
    h += secHead('Muscles', 'strength, ' + IDX_WEEKS + ' weeks · sets a week') + '<section class="card flush">' + gs.map(function (G) {
      var idx = groupIndex(G).map(function (p) { return p.y; });
      return '<button class="mrow" type="button" data-act="lift-grp" data-v="' + esc(G.name) + '" aria-label="' + esc(G.name) + (G.chg != null ? ': ' + ST[G.st][0].toLowerCase() + ', ' + signPct(G.chg) : '') + ', ' + halves(G.sets) + ' sets a week">' +
        '<span class="mr-a"><b>' + esc(G.name) + '</b>' + (G.chg != null ? stChip(G.st) : G.st === 'new' ? stChip('new', 'New') : '') + '<span class="spc"></span>' + trendSpark(idx) + '<em class="dlt">' + (G.chg != null ? signPct(G.chg) : '') + '</em></span>' +
        '<span class="mr-b">' + bandBar(G.sets, G.name) + '<small><b>' + halves(G.sets) + '</b> sets a week</small></span></button>';
    }).join('') + '</section>';
    h += '<p class="bb-key"><i></i>Shaded band is your target of ' + SETS_LO + '–' + SETS_HI + ' sets a week</p>';
    h += '<button class="btn dark block" type="button" data-act="lift-all">All ' + plural(M.lifts.length, 'lift') + IC.right + '</button>';
    return h;
  }

  /* ---- charts of the muscle page ---- */
  /* sets in each of the last twelve weeks against the band */
  function setsChart(id, weeks) {
    var W = chartW(), H = 150, m = { l: 30, r: 30, t: 10, b: 22 }, max = Math.max(SETS_HI, Math.ceil(Math.max.apply(null, weeks.map(function (w) { return w.v; })) / 5) * 5), band = (W - m.l - m.r) / weeks.length, bw = Math.min(22, band * 0.62);
    function Y(v) { return H - m.b - v / max * (H - m.t - m.b); }
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Hard sets in each of the last ' + weeks.length + ' weeks against the target of ' + SETS_LO + ' to ' + SETS_HI + '">';
    s += '<rect class="sc-band" x="' + m.l + '" y="' + Y(SETS_HI).toFixed(1) + '" width="' + (W - m.l - m.r) + '" height="' + (Y(SETS_LO) - Y(SETS_HI)).toFixed(1) + '" rx="4"/>';
    [SETS_LO, SETS_HI].forEach(function (t) { s += '<text x="' + (m.l - 6) + '" y="' + (Y(t) + 4).toFixed(1) + '" text-anchor="end">' + t + '</text>'; });
    s += '<line class="grid" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + Y(0) + '" y2="' + Y(0) + '"/>';
    weeks.forEach(function (w, i) {
      w.cx = m.l + band * (i + 0.5); w.top = Y(w.v);
      if (w.v > 0) s += '<rect class="sc-bar' + (w.v < SETS_LO - 0.25 ? ' under' : '') + '" x="' + (w.cx - bw / 2).toFixed(1) + '" y="' + w.top.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + (Y(0) - w.top).toFixed(1) + '" rx="3"/>';
    });
    var lw = weeks[weeks.length - 1];
    s += '<text class="val" x="' + lw.cx.toFixed(1) + '" y="' + (lw.top - 6).toFixed(1) + '" text-anchor="middle">' + halves(lw.v) + '</text>';
    s += '<text x="' + m.l + '" y="' + (H - 5) + '">' + fmtDate(weeks[0].from, true) + '</text><text x="' + (W - m.r) + '" y="' + (H - 5) + '" text-anchor="end">' + fmtDate(lw.to, true) + '</text></svg><div class="tip" id="' + id + '-t" hidden></div>';
    charts[id] = { type: 'cols', W: W, m: m, band: band, weeks: weeks, tip: function (w) { return '<b>' + fmtDate(w.from, true) + ' to ' + fmtDate(w.to, true) + '</b><br>' + halves(w.v) + ' hard sets'; } };
    return s;
  }
  /* what a muscle group is doing, in a headline and up to three short sentences */
  function groupStory(G, P) {
    var t, out = [];
    if (G.chg == null) t = G.act.length ? 'Trend after ' + TREND_MIN + ' sessions of a lift' : 'Not trained in the last ' + P + ' weeks';
    else t = Math.abs(G.chg) < 0.05 ? G.name + ' strength is level' : G.name + ' strength is ' + (G.chg > 0 ? 'up ' : 'down ') + Math.abs(G.chg).toFixed(1) + '%';
    var up = G.act.filter(function (o) { return o.st === 'climb'; }).sort(function (a, b) { return b.chg - a.chg; }).slice(0, 2), stuck = G.act.filter(function (o) { return o.st === 'stuck'; }), slip = G.act.filter(function (o) { return o.st === 'slip'; });
    if (up.length && G.chg > 0) out.push(up[0].name + (up[1] ? ' and ' + lcFirst(up[1].name) + ' are' : ' is') + ' driving it.');
    if (stuck.length) out.push(stuck[0].name + ' hasn\'t moved in ' + stuck[0].stall.n + ' sessions.');
    if (slip.length) out.push(slip[0].name + ' is down ' + Math.abs(slip[0].chg).toFixed(1) + '%.');
    if (G.act.length && G.under) out.push(halves(G.sets) + ' sets a week is under your ' + SETS_LO + '–' + SETS_HI + ' target.');
    return { t: t, s: out.slice(0, 3).join(' ') };
  }
  /* ---- level 1: one muscle group ---- */
  function musclePage(list, M, G) {
    var P = M.P, st = groupStory(G, P), idx = groupIndex(G), weeks = groupWeeks(list, G.name, IDX_WEEKS), h = '';
    h += '<div class="lv-top"><div class="lv-bar"><button class="lv-back" type="button" data-act="lift-up">' + IC.left + '<span>Lifts</span></button>' + perMenu() + '</div><div class="lv-head"><h2>' + esc(G.name) + '</h2></div>' +
      '<p class="cap">' + plural(G.lifts.length, 'lift') + ' · ' + halves(G.sets) + ' hard sets a week</p></div>';
    h += '<section class="card story">' + (G.chg != null ? '<div>' + stChip(G.st) + '</div>' : '') + '<h2>' + esc(st.t) + '</h2>' + (st.s ? '<p>' + esc(st.s) + '</p>' : '') + '</section>';
    if (idx.length > 1) {
      var from = addDays(today(), -7 * P), si = 0; idx.forEach(function (p, i) { if (p.x <= from) si = i; });
      h += '<section class="card"><div><h4 class="ch-h">Strength across ' + (G.lifts.length === 1 ? 'the one lift' : 'all ' + G.lifts.length + ' lifts') + '</h4><p class="cap">Indexed: ' + (idx.length > IDX_WEEKS ? IDX_WEEKS + ' weeks ago' : fmtDate(idx[0].x, true)) + ' = 100</p></div>' +
        '<div class="chart" data-chart="gix">' + lineChart('gix', idx.map(function (p) { return { x: p.x, y: p.y, tip: '<b>' + fmtDate(p.x, true) + '</b><br>' + p.y.toFixed(1) }; }), null, { h: 170, up: true, shade: si, shadeLabel: 'Last ' + P + ' weeks', end: function (v) { return v.toFixed(1); } }) + '</div></section>';
    }
    var where = G.sets < SETS_LO - 0.25 ? 'under' : G.sets > SETS_HI + 0.25 ? 'over' : 'inside';
    h += '<section class="card"><div><h4 class="ch-h">Hard sets a week</h4><p class="cap">' + halves(G.sets) + ' on average, ' + where + ' your ' + SETS_LO + '–' + SETS_HI + ' target (shaded)</p></div><div class="chart" data-chart="gsw">' + setsChart('gsw', weeks) + '</div></section>';
    if (G.lifts.length) h += secHead('Lifts', 'change over ' + P + ' weeks') + '<section class="card flush">' + G.lifts.map(function (o) { return liftRow(o, M); }).join('') + '</section>';
    return h;
  }

  /* ---- level 2: one exercise ---- */
  var XRANGES = [['3m', '3M', 92, 'in 3 months'], ['1y', '1Y', 366, 'in a year'], ['all', 'All', 0, '']];
  function xRange(first) {
    var span = dayGap(first, today()), opts = XRANGES.filter(function (r) { return !r[2] || r[2] < span; }), cur = state.ui.liftRange;
    if (!opts.some(function (r) { return r[0] === cur; })) cur = opts[0][0];
    return { opts: opts, cur: opts.filter(function (r) { return r[0] === cur; })[0] };
  }
  function lensesOf(o) {
    var e = o.e;
    if (e.log === 'wr') return [['str', 'Strength'], ['wt', 'Weight'], ['reps', 'Reps'], ['vol', 'Volume']];
    if (e.log === 'time') return [['str', 'Longest'], ['reps', 'Total']];
    return bwLoaded(o) ? [['str', 'Strength'], ['wt', 'Weight'], ['reps', 'Reps']] : [['str', 'Best set'], ['reps', 'Reps']];
  }
  /* a body-weight move that was done with added weight at least once: its strength is an estimate too, with the body weight in it */
  function bwLoaded(o) { return o.e.log === 'bw' && o.h.some(function (x) { return x.sets.some(function (s) { return s.w > 0; }); }); }
  /* the sets of a session on one line: a body-weight move with one added weight reads like a machine does, "+35 kg × 6, 5, 5" */
  function setsLine(e, sets) {
    if (e.log === 'bw' && sets.length > 1 && sets[0].w > 0 && sets.every(function (s) { return s.w === sets[0].w; })) return '+' + fmt(sets[0].w) + ' ' + UW() + ' × ' + sets.map(function (s) { return fmt(s.r); }).join(', ');
    return setsText(e, sets);
  }
  function sumReps(sets) { return sets.reduce(function (a, s) { return a + (s.r || 0); }, 0); }
  /* the reps of the last session against the rep range, one row of marks per set */
  function repGrid(o, nx) {
    var it = nx.it, lo = it.lo, hi = it.hi, e = o.e; if (e.log === 'time' || !lo || !hi || hi <= lo || hi - lo > 7) return '';
    var cols = [], v, sets = o.last.sets.slice(0, 5); for (v = lo; v <= hi; v++) cols.push(v);
    var tpl = 'grid-template-columns:44px repeat(' + cols.length + ',minmax(0,1fr)) 26px 14px';
    return '<div class="rgrid" style="' + tpl + '"><span class="rg-l">Reps</span>' + cols.map(function (c) { return '<span class="rg-h">' + c + '</span>'; }).join('') + '<span></span><span></span>' +
      sets.map(function (s, i) {
        return '<span class="rg-l" role="img" aria-label="Set ' + (i + 1) + ': ' + s.r + ' reps, range ' + lo + ' to ' + hi + '">Set ' + (i + 1) + '</span>' + cols.map(function (c) { return '<i' + (s.r >= c ? ' class="on"' : '') + '></i>'; }).join('') + '<b>' + fmt(s.r) + '</b><span class="rg-ok">' + (s.r >= hi ? IC.check : '') + '</span>';
      }).join('') + '</div>';
  }
  /* how a session went against the one before it */
  function sessDelta(o, it, a, b) {
    var e = o.e, kg = ' ' + UW(); if (!b) return { t: 'First', c: 'eq' };
    if (e.log === 'time') { var ds = Math.max.apply(null, a.sets.map(function (s) { return s.r; })) - Math.max.apply(null, b.sets.map(function (s) { return s.r; })); return ds > 0 ? { t: '+' + fmt(ds) + ' s', c: 'up' } : ds < 0 ? { t: '−' + fmt(-ds) + ' s', c: 'dn' } : { t: 'Same', c: 'eq' }; }
    var wa = workSplit(e, it, a.sets).W, wb = workSplit(e, it, b.sets).W;
    if (wa > wb + 1e-9) return { t: 'Up ' + fmt(r2(wa - wb)) + kg, c: 'up' };
    if (wa < wb - 1e-9) return { t: 'Down ' + fmt(r2(wb - wa)) + kg, c: 'dn' };
    var d = sumReps(a.sets) - sumReps(b.sets);
    return d > 0 ? { t: '+' + plural(d, 'rep'), c: 'up' } : d < 0 ? { t: '−' + plural(-d, 'rep'), c: 'dn' } : { t: 'Same', c: 'eq' };
  }
  function deltaTag(d) { return '<em class="dtag ' + d.c + '">' + (d.c === 'up' ? IC.stUp : d.c === 'dn' ? IC.stDn : d.t === 'First' ? '' : IC.stEq) + d.t + '</em>'; }
  /* the last session next to the one before it, set by set, for a lift that has no trend yet */
  function vsCard(o) {
    var a = o.h[o.n - 1], b = o.h[o.n - 2], e = o.e, n = Math.max(a.sets.length, b.sets.length), max = 1, rows = '', i, kg = ' ' + UW(), unit = e.log === 'time' ? 's' : 'reps';
    a.sets.concat(b.sets).forEach(function (s) { if (s.r > max) max = s.r; });
    for (i = 0; i < n; i++) {
      var x = a.sets[i], y = b.sets[i], d = x && y ? (e.log !== 'time' && (x.w || 0) !== (y.w || 0) ? { t: ((x.w || 0) > (y.w || 0) ? '+' : '−') + fmt(Math.abs(r2((x.w || 0) - (y.w || 0)))) + kg, c: (x.w || 0) > (y.w || 0) ? 'up' : 'dn' } : x.r > y.r ? { t: '+' + plural(x.r - y.r, e.log === 'time' ? 's' : 'rep').replace(/ ss$/, ' s'), c: 'up' } : x.r < y.r ? { t: '−' + plural(y.r - x.r, e.log === 'time' ? 's' : 'rep').replace(/ ss$/, ' s'), c: 'dn' } : { t: 'Same', c: 'eq' }) : { t: x ? 'New set' : 'Left out', c: 'eq' };
      rows += '<div class="vs-set"><div class="vs-top"><b>Set ' + (i + 1) + ((x || y).w ? ' · ' + (e.log === 'bw' ? '+' : '') + fmt((x || y).w) + kg : '') + '</b>' + (d.c === 'eq' ? '<small>' + d.t + '</small>' : deltaTag(d)) + '</div>' +
        (y ? '<div class="vs-bar"><i class="old" style="width:' + (y.r / max * 86).toFixed(1) + '%" role="img" aria-label="' + fmtDate(b.date, true) + ': ' + fmt(y.r) + ' ' + unit + '"></i><b>' + fmt(y.r) + '</b></div>' : '') +
        (x ? '<div class="vs-bar"><i style="width:' + (x.r / max * 86).toFixed(1) + '%" role="img" aria-label="' + fmtDate(a.date, true) + ': ' + fmt(x.r) + ' ' + unit + '"></i><b>' + fmt(x.r) + '</b></div>' : '') + '</div>';
    }
    return secHead('This session vs last') + '<section class="card vs"><div class="vs-leg"><span><i class="old"></i>' + fmtDate(b.date, true) + '</span><span><i></i>' + fmtDate(a.date, true) + '</span><span class="spc"></span><small>' + unit + '</small></div>' + rows + '</section>';
  }
  /* one sentence on the last session against the one before, for a new lift */
  function vsLine(o) {
    if (o.n < 2) return 'First session logged.';
    var a = o.h[o.n - 1].sets, b = o.h[o.n - 2].sets, e = o.e, heavier = [], more = [], i, d = sumReps(a) - sumReps(b);
    for (i = 0; i < Math.min(a.length, b.length); i++) { if ((a[i].w || 0) > (b[i].w || 0) + 1e-9) heavier.push(i + 1); else if ((a[i].w || 0) === (b[i].w || 0) && a[i].r > b[i].r) more.push([i + 1, a[i].r - b[i].r]); }
    if (heavier.length) return 'Heavier on ' + (heavier.length === 1 ? 'set ' + heavier[0] : heavier.length + ' sets') + ' than last time.';
    if (more.length === 1 && d === more[0][1]) return (d === 1 ? 'One more rep' : numWord(d).charAt(0).toUpperCase() + numWord(d).slice(1) + ' more ' + (e.log === 'time' ? 'seconds' : 'reps')) + ' on set ' + more[0][0] + ' than last time.';
    if (d > 0) return plural(d, e.log === 'time' ? 'second' : 'rep') + ' more than last time.';
    if (d < 0) return plural(-d, e.log === 'time' ? 'second' : 'rep') + ' fewer than last time.';
    return 'The same as last time.';
  }
  function exHeader(M, o) {
    var G = M.gBy[o.group], sib = (G ? G.lifts : [o]).map(function (x) { return x.id; }), at = sib.indexOf(o.id), n = sib.length;
    return '<div class="lv-top"><div class="lv-bar"><button class="lv-back" type="button" data-act="lift-up">' + IC.left + '<span>' + esc(state.ui.liftFrom === 'all' ? 'All lifts' : state.ui.liftFrom === 'pb' ? 'Bests' : state.ui.liftFrom === 'home' || !G ? 'Lifts' : G.name) + '</span></button>' + (n > 1 ? '<div class="lift-nav">' +
      '<button class="icon-btn" type="button" data-act="lift" data-ex="' + esc(sib[(at - 1 + n) % n]) + '" data-step="-1" aria-label="Previous lift">' + IC.left + '</button><small>' + (at + 1) + ' of ' + n + '</small>' +
      '<button class="icon-btn" type="button" data-act="lift" data-ex="' + esc(sib[(at + 1) % n]) + '" data-step="1" aria-label="Next lift">' + IC.right + '</button></div>' : '') + '</div>' +
      '<div class="lv-head"><h2' + (o.name.length > 18 ? ' class="long"' : '') + '>' + esc(o.name) + '</h2><button class="info-btn" type="button" data-act="lift-info" aria-expanded="' + liftInfo + '" aria-label="How these numbers are worked out">i</button></div></div>' +
      (liftInfo ? '<p class="note">A lift gets a trend after ' + TREND_MIN + ' sessions. Its strength in the last ' + M.P + ' weeks is compared with the ' + M.P + ' before: climbing from +' + TREND_PCT + '%, slipping from −' + TREND_PCT + '%, stuck when the last three sessions did not beat the one before them. Strength is ' + (o.e.log === 'time' ? 'your longest hold' : o.e.log === 'bw' ? '(body weight + added weight) × (1 + reps ÷ 30) of your best set' : 'weight × (1 + reps ÷ 30) of your best set') + '. Orange rings on the graph are the sessions that set a record.</p>' : '');
  }
  function exercisePage(list, M, o) {
    var e = o.e, nx = liftNext(o), last = o.last, kg = ' ' + UW(), h = exHeader(M, o), wr = e.log === 'wr', est = wr || bwLoaded(o), sameW = last.sets.every(function (s) { return s.w === last.sets[0].w; }), sameR = last.sets.every(function (s) { return s.r === last.sets[0].r; });
    var bigTop = esc(topSetText(o)).replace(' × ', ' <i>×</i> ');
    if (o.n < TREND_MIN) {
      /* no trend yet: the last session, how far to a trend, the last two sessions set by set */
      h += '<section class="card xhead"><div class="xh-top"><div><p class="cap">Last session · ' + dateY(last.date) + '</p><p class="xh-big num">' + bigTop + '</p></div>' + stChip('new') + '</div><p class="xh-line">' + esc(vsLine(o)) + '</p>' +
        '<div class="segs" role="img" aria-label="' + o.n + ' of ' + TREND_MIN + ' sessions logged">' + PERIODS.slice(0, TREND_MIN).map(function (x, i) { return '<i' + (i < o.n ? ' class="on"' : '') + '></i>'; }).join('') + '</div><p class="cap">' + o.n + ' of ' + TREND_MIN + ' sessions logged. Your trend line starts after ' + TREND_MIN + '.</p></section>';
      if (o.n >= 2) h += vsCard(o);
      return h + '<section class="nextp solo"><h3>Next session</h3><p>' + esc(nx.text) + '</p></section>';
    }
    h += '<section class="card xhead"><div class="xh-top"><div><p class="cap">Last session · ' + dateY(last.date) + '</p><p class="xh-big num">' + bigTop + '</p></div>' +
      '<div class="xh-st">' + stChip(o.st, o.active ? null : 'Resting') + (o.chg != null ? '<p><b>' + signPct(o.chg) + '</b> in ' + M.P + ' weeks</p>' : '') + '</div></div>' +
      '<p class="xh-sets">' + esc(sameW && e.log !== 'time' && last.sets.length > 1 ? (sameR ? last.sets.length + ' sets of ' + fmt(last.sets[0].r) + ' reps' : 'Sets of ' + last.sets.map(function (s) { return fmt(s.r); }).join(', ').replace(/, ([^,]*)$/, ' and $1') + ' reps') : setsText(e, last.sets)) + '</p>' +
      '<div class="nextp"><h3>Next session</h3><p>' + esc(nx.text) + '</p>' + repGrid(o, nx) + '</div></section>';
    /* the graph: one of the lenses over the chosen range */
    var ls = lensesOf(o), lens = ls.filter(function (l) { return l[0] === state.ui.liftLens; })[0] || ls[0], lk = lens[0], rg = xRange(o.h[0].date), cut = rg.cur[2] ? addDays(today(), -rg.cur[2]) : null;
    var ix = []; o.h.forEach(function (x, i) { if (!cut || x.date >= cut) ix.push(i); }); if (ix.length < 2) ix = [o.n - 2, o.n - 1];
    function val(i) {
      var x = o.h[i];
      if (lk === 'wt') return wr ? workSplit(e, nx.it, x.sets).W : Math.max.apply(null, x.sets.map(function (s) { return s.w || 0; }));
      if (lk === 'reps') return sumReps(x.sets);
      if (lk === 'vol') return liftVal(e, x.sets, 'tot', x.warm);
      return est ? o.vals[i] : Math.max.apply(null, x.sets.map(function (s) { return s.r || 0; }));
    }
    var V = ix.map(val), first = V[0], lastV = V[V.length - 1], prevV = V[V.length - 2], span = rg.opts.length > 1 && rg.cur[3] ? rg.cur[3] : 'since ' + dateY(o.h[ix[0]].date), u = e.log === 'time' ? ' s' : '';
    var head = lk === 'wt' ? [fmt(lastV) + kg, wr ? 'working weight' : 'added weight', signed(lastV - first, kg) + ' ' + span, 'The weight on your working sets. The flat stretches are where your reps were building.']
      : lk === 'reps' ? [big(lastV) + u, e.log === 'time' ? 'held across ' + plural(last.sets.length, 'set') : 'reps across ' + plural(last.sets.length, 'set'), signed(lastV - prevV, u) + ' vs last session', e.log === 'time' ? 'Total time held in each session.' : 'Total reps in each session. They climb at one weight, then reset when you move up.']
      : lk === 'vol' ? [big(lastV) + kg, 'lifted in the session', signed(lastV - prevV, kg) + ' vs last session', 'Weight × reps across all sets, marked warm-ups included, shown from zero.' + (perSide(o.id) ? ' Both sides are counted.' : '')]
      : est ? [big(Math.round(lastV)) + kg, wr ? 'estimated 1-rep max' : 'estimated 1-rep max, body weight included', signPct((lastV / first - 1) * 100) + ' ' + span, 'What you could lift once, ' + (wr ? '' : 'your body weight included, ') + 'estimated from your best set. It rises when you add reps or weight. Ticks under the line mark each weight increase.']
      : [big(lastV) + (e.log === 'time' ? ' s' : ''), e.log === 'time' ? 'longest hold' : 'reps in your best set', signed(lastV - first, u) + ' ' + span, e.log === 'time' ? 'Your longest hold in each session.' : 'The most reps you did in one set in each session.'];
    var recOn = {}, marks = [], wticks = [];
    recordEvents(list).forEach(function (x) { if (x.id === o.id) recOn[x.date] = gainText(e, x.sets, x.prev) || ' '; });
    ix.forEach(function (i, k) { if (recOn[o.h[i].date]) marks.push(k); if (est && k && workSplit(e, nx.it, o.h[i].sets).W > workSplit(e, nx.it, o.h[ix[k - 1]].sets).W + 1e-9) wticks.push(k); });
    var bars = lk === 'reps' || lk === 'vol';
    h += '<section class="card"><div class="seg" role="group" aria-label="What the graph shows">' + ls.map(function (l) { return '<button type="button" data-act="lift-lens" data-v="' + l[0] + '" aria-pressed="' + (l[0] === lk) + '">' + l[1] + '</button>'; }).join('') + '</div>' +
      '<div class="lens-h"><p><b class="num">' + head[0] + '</b><span>' + head[1] + '</span></p><p class="lens-d">' + head[2] + '</p><p class="lens-x">' + head[3] + '</p></div>';
    h += '<div class="chart" data-chart="exc">' + lineChart('exc', ix.map(function (i, k) {
      var x = o.h[i];
      return { x: x.date, y: V[k], tip: '<b>' + fmtDate(x.date) + '</b><br>' + esc(setsText(e, x.sets)) + ((lk === 'vol' && wr) || (lk === 'str' && est) ? '<br>' + big(lk === 'str' ? Math.round(V[k]) : V[k]) + kg + (lk === 'str' ? ' estimated' : ' lifted') : '') + (recOn[x.date] && lk === 'str' ? '<br>Record' + (recOn[x.date] === ' ' ? '' : ', ' + recOn[x.date]) : '') };
    }), null, { h: 190, up: true, bars: bars, step: lk === 'wt', marks: lk === 'str' ? marks : null, wticks: lk === 'str' && est ? wticks : null, fmt: function (t) { return t >= 1000 ? compact(t) : fmt(t); }, end: function (v) { return big(lk === 'str' && est ? Math.round(v) : v); } }) + '</div>';
    if (rg.opts.length > 1) h += '<div class="rseg" role="group" aria-label="How far back">' + rg.opts.map(function (r) { return '<button class="opt" type="button" data-act="lift-range" data-v="' + r[0] + '" aria-pressed="' + (r[0] === rg.cur[0]) + '">' + r[1] + '</button>'; }).join('') + '</div>';
    h += '</section>';
    /* bests: the heaviest weight, the best set, the biggest session; a pill says what the newest one added */
    var fresh = addDays(today(), -13), stats = [];
    function stat(label, value, date, since, gain) { stats.push('<div><span>' + label + '</span><b class="num">' + value + '</b><small>' + (since ? 'since ' : '') + dateY(date) + (gain && date >= fresh ? '<em class="pill hot">' + gain + '</em>' : '') + '</small></div>'); }
    function bestOf(f) { var bi = 0, pv = null, b = -Infinity; o.h.forEach(function (x, i) { var v = f(x); if (v > b + 1e-9) { pv = b; b = v; bi = i; } }); return { v: b, i: bi, prev: pv > -Infinity ? pv : null }; }
    if (wr || o.h.some(function (x) { return x.sets.some(function (s) { return s.w > 0; }); })) { var bw_ = bestOf(function (x) { return Math.max.apply(null, x.sets.map(function (s) { return s.w || 0; })); }); stat('Heaviest', (e.log === 'bw' ? '+' : '') + fmt(bw_.v) + kg, o.h[bw_.i].date, true, bw_.prev != null && bw_.prev > 0 ? '+' + fmt(r2(bw_.v - bw_.prev)) + kg : ''); }
    var bs = bestOf(function (x) { return metric(e, x.sets); }), bset = topSet(e, o.h[bs.i].sets), ev = null; recordEvents(list).forEach(function (x) { if (x.id === o.id) ev = x; });
    stat(e.log === 'time' ? 'Longest hold' : 'Best set', wr ? fmt(bset.w) + ' × ' + fmt(bset.r) : e.log === 'bw' && bset.w > 0 ? '+' + fmt(bset.w) + ' × ' + fmt(bset.r) : fmt(bset.r) + (e.log === 'time' ? ' s' : ' reps'), o.h[bs.i].date, false, ev && ev.date === o.h[bs.i].date ? gainText(e, ev.sets, ev.prev) : '');
    var bv = bestOf(function (x) { return liftVal(e, x.sets, 'tot', x.warm); });
    stat('Biggest session', big(bv.v) + (wr ? kg : e.log === 'time' ? ' s' : ' reps'), o.h[bv.i].date, false, bv.prev != null && bv.prev > 0 ? '+' + (wr ? big(bv.v - bv.prev) + kg : e.log === 'time' ? big(bv.v - bv.prev) + ' s' : plural(bv.v - bv.prev, 'rep')) : '');
    h += secHead('Your bests') + '<section class="card bests3">' + stats.join('') + '</section>';
    var rows = (sessAll ? o.h.slice() : o.h.slice(-5)).reverse(), off = o.n - 1;
    h += secHead('Recent sessions', (e.log === 'time' ? 'seconds' : 'reps') + ' vs the session before') + '<section class="card flush">' + rows.map(function (x, k) {
      var i = off - k; return '<div class="srow"><span>' + dateY(x.date) + '</span><b>' + esc(setsLine(e, x.sets)) + '</b>' + deltaTag(sessDelta(o, nx.it, x, i > 0 ? o.h[i - 1] : null)) + '</div>';
    }).join('') + (o.n > 5 ? '<button class="more-row" type="button" data-act="sess-all" aria-expanded="' + sessAll + '">' + (sessAll ? 'Show the last 5' : 'All ' + o.n + ' sessions') + IC.right + '</button>' : '') + '</section>';
    return h;
  }

  /* ---- every lift on one board ---- */
  var BOARD_SORTS = [['att', 'Needs attention first'], ['chg', 'Biggest change first'], ['mus', 'By muscle'], ['az', 'A to Z']];
  function boardPage(list, M) {
    var sort = BOARD_SORTS.filter(function (s) { return s[0] === state.ui.boardSort; })[0] || BOARD_SORTS[0], open = liftMenu === 'sort', P = M.P, h = '', secs = [];
    function pick(f) { return M.lifts.filter(f); }
    function byChg(a, b) { return (b.chg == null ? -1e9 : b.chg) - (a.chg == null ? -1e9 : a.chg); }
    if (sort[0] === 'att') secs = [['Stuck or slipping', pick(function (o) { return o.st === 'stuck' || o.st === 'slip'; }).sort(function (a, b) { return a.chg - b.chg; })], ['Holding', pick(function (o) { return o.st === 'hold'; }).sort(byChg)], ['Climbing', pick(function (o) { return o.st === 'climb'; }).sort(byChg)], ['New', pick(function (o) { return o.st === 'new'; })], ['Not trained in the last ' + P + ' weeks', pick(function (o) { return o.st === 'idle'; })]];
    else if (sort[0] === 'mus') secs = M.groups.map(function (G) { return [G.name, G.lifts]; });
    else secs = [['', sort[0] === 'chg' ? M.lifts.slice().sort(function (a, b) { return (a.active ? 0 : 1) - (b.active ? 0 : 1) || byChg(a, b); }) : M.lifts.slice().sort(function (a, b) { return a.name < b.name ? -1 : 1; })]];
    h += '<div class="lv-top"><div class="lv-bar"><button class="lv-back" type="button" data-act="lift-up">' + IC.left + '<span>Lifts</span></button><span class="lv-r"><button class="icon-btn" type="button" data-act="pick-lift" aria-label="Find a lift">' + IC.search + '</button>' + perMenu() + '</span></div><div class="lv-head"><h2>All lifts</h2></div></div>';
    h += '<div class="bd-ctl"><p><b>' + plural(M.lifts.length, 'lift') + '</b><span> · strength change</span></p><div class="mmenu per"><button class="mbtn plain" type="button" data-act="lift-menu" data-v="sort" aria-haspopup="menu" aria-expanded="' + open + '" aria-label="Order: ' + sort[1] + '">' + sort[1] + IC.down + '</button>' +
      (open ? '<div class="mlist" role="menu">' + BOARD_SORTS.map(function (s) { return '<button type="button" role="menuitemradio" aria-checked="' + (s[0] === sort[0]) + '" data-act="board-sort" data-v="' + s[0] + '">' + s[1] + '</button>'; }).join('') + '</div>' : '') + '</div></div>';
    secs.forEach(function (sc) {
      var ls = sc[1]; if (!ls.length) return;
      var cap = sc[0] && sort[0] === 'att' && ls.length > 5, all = !cap || boardOpen[sc[0]], shown = all ? ls : ls.slice(0, 4);
      h += '<section class="card flush">' + (sc[0] ? '<div class="bd-h"><b>' + esc(sc[0]) + '</b><i>' + ls.length + '</i>' + (cap ? '<button class="bd-all" type="button" data-act="board-more" data-v="' + esc(sc[0]) + '" aria-expanded="' + !!all + '">' + (all ? 'Show fewer' : 'Show all') + '</button>' : '') + '</div>' : '') + shown.map(function (o) { return liftRow(o, M, true); }).join('') + '</section>';
    });
    return h;
  }
  function bestsPage(list) {
    return '<div class="lv-top"><div class="lv-bar"><button class="lv-back" type="button" data-act="lift-up">' + IC.left + '<span>Lifts</span></button></div></div>' + (bestsCard(list) || '<p class="empty">Your first record shows up here.</p>');
  }
  /* returns the page and whether it is one of the deeper levels, which carry their own way back in place of the section switch */
  function liftsView(list) {
    var at = liftLevel(), M = liftModel(list);
    if (!M.lifts.length) return { deep: false, html: '<p class="empty">Log a strength exercise and your lifts appear here.</p>' };
    if (at === 'one' && M.byId[state.ui.ex]) return { deep: true, html: exercisePage(list, M, M.byId[state.ui.ex]) };
    if (at === 'mus' && M.gBy[state.ui.liftGrp] && M.gBy[state.ui.liftGrp].lifts.length) return { deep: true, html: musclePage(list, M, M.gBy[state.ui.liftGrp]) };
    if (at === 'all') return { deep: true, html: boardPage(list, M) };
    if (at === 'pb') return { deep: true, html: bestsPage(list) };
    return { deep: false, html: liftsHome(list, M) };
  }

  /* ---- Overview: the muscle card's third view, which groups are on target (mock-up C, "The Map") ---- */
  function targetView(list) {
    var td = today(), from = addDays(td, -27), gs = groupSetsIn(list, from, td), wk = weeksCovered(list, 4), plan = planGroups(), logged = {}, rows = [];
    list.forEach(function (s) { (s.entries || []).forEach(function (en) { var e = exi(en.ex, en.name); if (!e.sport && e.log !== 'cardio' && en.sets && en.sets.length) logged[e.group] = 1; }); });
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
