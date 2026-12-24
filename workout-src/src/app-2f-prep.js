  /* ================= warm-up and stretching ================= */
  /* Guidance at both ends of a workout. The moves and the rules that pick them are in prep.js. Nothing here counts
     toward sets, records or the weight lifted; the ramp-up sets are ordinary marked warm-up rows. */
  var prePrep = { w: false, s: false }, prePrepKey = null;
  /* the two switches on the session page start off every time that page opens */
  function prepPre() { if (prePrepKey !== preKey) { prePrepKey = preKey; prePrep = { w: false, s: false }; } return prePrep; }
  /* The exercises of a workout as the pickers read them. Live, the list follows the workout: the sets that are ticked,
     the full plan for the exercise in hand and for those still ahead, and nothing for an exercise that was passed over. */
  function prepItems(d, live) {
    var last = -1; if (live) d.items.forEach(function (it, i) { if (it.rows.some(function (x) { return x.d; })) last = i; });
    return d.items.map(function (it, i) {
      var n = it.rows.filter(function (x) { return x.d; }).length;
      return { e: exi(it.ex), sets: !live || i > last ? it.rows.length : i === last ? Math.max(n, it.rows.length) : n };
    });
  }
  /* Moves swapped out (23 Dec 2026): a drill or stretch he does not like is left out of every workout from then on and the
     picker fills its place. They are kept in settings.prepSkip and can be brought back from the Mobility list. */
  function prepSkip() { return state.settings.prepSkip || {}; }
  function prepWarm(its) { return PREP.warmFor(its, prepSkip()); }
  var prepK = null; /* which list sheet a move was opened from: 'w' or 's' */
  function prepAnyDone(d) { return d.items.some(function (it) { return it.rows.some(function (x) { return x.d; }); }); }
  function prepStretch(d) { return PREP.stretchFor(prepItems(d, true), prepSkip()); }
  function prepRow(m) {
    return '<button class="lib-row prep-row" type="button" data-act="prep-move" data-id="' + esc(m.id) + '"><span class="thumb">' + illoSvg(m.illo) + '</span><span><b>' + esc(m.name) + '</b><small>' + esc(m.dose) + '</small></span></button>';
  }
  /* in the Mobility list a move that was swapped out says so */
  function prepRowAll(m) {
    return prepSkip()[m.id] ? prepRow(m).replace('class="lib-row prep-row"', 'class="lib-row prep-row skipped"').replace('</small></span></button>', ' · left out</small></span></button>') : prepRow(m);
  }
  function prepRampText(r) { return r.how === 'easy' ? r.n + ' easy sets of ' + r.name : r.how === 'light' ? '1 light set of ' + r.name : r.n + ' ramp-up sets of ' + r.name; }
  function prepOpt(k, name, sec, on) {
    return '<div class="setting prep-opt"><button class="prep-name" type="button" data-act="prep-list" data-k="' + k + '"><b>' + name + '</b><small>' + PREP.mins(sec) + ' min</small></button>' +
      '<button class="switch" type="button" role="switch" data-act="prep-tog" data-k="' + k + '" aria-checked="' + (on ? 'true' : 'false') + '" aria-label="' + name + '"></button></div>';
  }
  /* the session page and the sheet of a running workout share these two rows */
  function prepOpts(d, p) {
    var its = prepItems(d), w = prepWarm(its), s = state.draft === d && !preOn() ? prepStretch(d) : PREP.stretchFor(its, prepSkip()), h = '';
    if (w.steps.length) h += prepOpt('w', 'Warm-up', w.sec, p.w);
    if (s.steps.length) h += prepOpt('s', 'Stretch after', s.sec, p.s);
    return h;
  }
  function prepPreRows(d) { var h = prepOpts(d, prepPre()); return h ? '<section class="card prep-pre">' + h + '</section>' : ''; }
  function prepOptSheet(d) { return head('Warm-up and stretch') + '<div class="prep-sheet">' + prepOpts(d, d.prep || {}) + '</div>'; }
  function prepListSheet(k, d) {
    var its = prepItems(d), w = k === 'w' ? prepWarm(its) : null, s = k === 's' ? (state.draft === d && !preOn() ? prepStretch(d) : PREP.stretchFor(its, prepSkip())) : null, res = w || s;
    var h = head(w ? 'Warm-up' : 'Stretch after', PREP.mins(res.sec) + ' min') + '<div class="prep-sheet">' + res.steps.map(prepRow).join('');
    if (w) w.ramp.forEach(function (r) { h += '<p class="prep-ramp">' + esc(prepRampText(r)) + '</p>'; });
    return h + '</div>';
  }
  function prepMoveSheet(id) {
    var m = PREP.byId[id]; if (!m) return '';
    return head(m.name, m.kind === 'stretch' ? 'Stretch' : 'Warm-up') + '<div class="illo big">' + illoSvg(m.illo, { live: 1 }) + '</div><dl><div><dt>How</dt><dd>' + esc(m.cue) + '</dd></div>' +
      '<div><dt>' + (m.kind === 'stretch' ? 'Hold' : 'Do') + '</dt><dd>' + esc(m.dose) + '</dd></div><div><dt>For</dt><dd>' + esc(PREP.forText(m)) + '</dd></div></dl>' + prepSkipBtn(m);
  }
  /* one button under a move: swap it out where a workout is in sight, leave it out from the Mobility list, or bring it back */
  function prepInSight() { return !!(state.draft && !state.draft.editing) || preOn(); }
  function prepSkipBtn(m) {
    if (m.id === 'easy-cardio') return '';
    var out = !!prepSkip()[m.id];
    return '<button class="btn block" type="button" data-act="prep-skip" data-id="' + esc(m.id) + '">' + (out ? 'Bring back' : prepInSight() ? 'Swap for another' : 'Leave out of workouts') + '</button>';
  }
  /* the lists a workout in sight shows now: what swapping a move changes */
  function prepNow() {
    var d = state.draft && !state.draft.editing ? state.draft : preOn() ? makeDraft(preKey) : null; if (!d) return null;
    var its = prepItems(d);
    return { w: prepWarm(its).steps.map(function (x) { return x.id; }), s: (state.draft === d ? prepStretch(d) : PREP.stretchFor(its, prepSkip())).steps.map(function (x) { return x.id; }) };
  }
  function prepSetSkip(id, on) {
    var m = Object.assign({}, prepSkip()); if (on) m[id] = 1; else delete m[id];
    state.settings.prepSkip = m; saveSettings(); histMemo = null;
  }
  /* the warm-up card sits above the first exercise until the first set is ticked or it is closed */
  function prepWarmCard(d) {
    var p = d.prep; if (!p || !p.w || p.wd || d.editing || (!p.wl && prepAnyDone(d))) return '';
    var w = prepWarm(prepItems(d)); if (!w.steps.length) return '';
    var h = '<section class="card prep-card" id="prep-warm"><div class="plan-head"><div><h3>Warm-up</h3></div><button class="btn quiet" type="button" data-act="prep-done">Done</button></div><div class="prep-rows">' + w.steps.map(prepRow).join('') + '</div>';
    w.ramp.forEach(function (r) { h += '<p class="prep-ramp">' + esc(prepRampText(r)) + '</p>'; });
    return h + '</section>';
  }
  /* the stretch card sits at the end, above Finish workout; one tap on a stretch's pill starts a hold */
  function prepStretchCard(d) {
    var p = d.prep; if (!p || !p.s || d.editing) return '';
    var s = prepStretch(d), sd = p.sd || {}; if (!s.steps.length) return '';
    return '<section class="card prep-card" id="prep-stretch"><div class="plan-head"><div><h3>Stretch</h3></div></div><div class="prep-rows">' + s.steps.map(function (m) {
      var tot = PREP.HOLDS * m.sides, n = Math.min(tot, sd[m.id] || 0);
      return '<div class="prep-hold-row' + (n >= tot ? ' done' : '') + '">' + prepRow(m) + '<button class="act prep-hold" type="button" data-act="prep-hold" data-id="' + esc(m.id) + '" aria-label="Hold ' + esc(m.name) + ' for ' + PREP.HOLD + ' seconds, ' + n + ' of ' + tot + ' done">' +
        (n >= tot ? IC.check : n ? n + '/' + tot : PREP.HOLD + ' s') + '</button></div>';
    }).join('') + '</div></section>';
  }
  /* with the warm-up on, the first big lift gets its marked ramp-up rows; a weight has to be known for them */
  function prepRamp(d) {
    prepWarm(prepItems(d)).ramp.forEach(function (r) {
      var it = d.items.filter(function (x) { return x.ex === r.ex; })[0]; if (!it || (it.warm && it.warm.length) || it.rows.some(function (x) { return x.d; })) return;
      var e = exi(it.ex), W = e.log === 'wr' ? workingWeight(it) : 0; if (!(W > 0)) return;
      var sets = warmups(W, e, r.how === 'light' ? false : r.n >= 3 ? true : 2);
      if (sets.length) it.warm = sets.map(function (x) { return { w: fmt(x.w), r: String(x.r), d: false }; });
    });
  }
  /* the catalogue: every warm-up move and stretch, in the last tab beside History and Exercises */
  function mobilityView() {
    var f = state.ui.mob || 'all', h = chipsHtml(f, 'mob', [], ['Warm-up', 'Stretch']) + '<div>';
    [['Warm-up', PREP.WARM], ['Stretch', PREP.STRETCH]].forEach(function (g) {
      if (f !== 'all' && f !== g[0]) return;
      h += '<div class="lib-head"><span>' + g[0] + '</span><small>' + g[1].length + '</small></div>' + g[1].map(prepRowAll).join('');
    });
    return h + '</div>';
  }
