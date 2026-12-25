  /* ================= sharing a workout, and the spreadsheet ================= */
  /* (23 Dec 2026) A finished workout as a picture to send or post, and the whole log as a spreadsheet file.
     Both are made on the phone from what is saved there; nothing is sent anywhere by the app itself. */
  /* hand files to the phone's share sheet, or save them where there is none. Only the files go: an iPhone saves a title given
     with them as a text file of its own (his report of 25 Dec), and sends it as a message next to a picture. */
  function giveFiles(files, done) {
    try { if (navigator.canShare && navigator.share && navigator.canShare({ files: files })) { navigator.share({ files: files }).then(done || function () {}, function () {}); return true; } } catch (e) {}
    try {
      files.forEach(function (f, i) {
        setTimeout(function () { var a = document.createElement('a'), url = URL.createObjectURL(f); a.href = url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 5000); }, i * 600);
      });
      if (done) done(); return true;
    } catch (e) { return false; }
  }
  /* the exercises of a saved workout that set a best on that day */
  function sessionBests(id) {
    var best = {}, out = {}, f = finished(), i;
    for (i = 0; i < f.length; i++) {
      var s = f[i], mine = s.id === id;
      (s.entries || []).forEach(function (en) {
        var e = exi(en.ex, en.name), m = metric(e, en.sets); if (m == null) return;
        if (mine && best[en.ex] != null && m > best[en.ex] + 1e-9) out[en.ex] = 1;
        if (best[en.ex] == null || m > best[en.ex]) best[en.ex] = m;
      });
      if (mine) break;
    }
    return out;
  }
  function shareName(s) { return 'hitit-' + s.date + '-' + String(s.name || 'workout').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) + '.jpg'; }
  /* The picture: 1080 by 1350, the size a phone shows whole. Its colours are the app icon's, the same in every theme. */
  function shareCanvas(s) {
    var W = 1080, H = 1350, P = 72, c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d'), cs = getComputedStyle(document.documentElement);
    var FD = (cs.getPropertyValue('--font-display') || '').trim() || '"Arial Narrow", Arial, sans-serif', FB = (cs.getPropertyValue('--font-body') || '').trim() || 'system-ui, Arial, sans-serif';
    var INK = '#0b2226', DEEP = '#12503f', MUTED = '#4d6468', HOT = '#f26a2e', HOT_INK = '#b4461a', HOT_SOFT = '#ffe9dd', LINE = 'rgba(18, 80, 63, 0.14)';
    function glow(cx, cy, r, col, a) { var g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(' + col + ',' + a + ')'); g.addColorStop(1, 'rgba(' + col + ',0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
    function rr(px, py, w, h, r) { x.beginPath(); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r); x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath(); }
    function fit(text, font, size, max, min) { x.font = font.replace('#', size); while (size > min && x.measureText(text).width > max) { size -= 2; x.font = font.replace('#', size); } return size; }
    function clip(text, max) { if (x.measureText(text).width <= max) return text; while (text.length > 1 && x.measureText(text + '…').width > max) text = text.slice(0, -1); return text.replace(/[\s,·×]+$/, '') + '…'; }
    function star(cx, cy, r, col) { x.beginPath(); for (var k = 0; k < 10; k++) { var a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.44 : r; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.closePath(); x.fillStyle = col; x.fill(); }
    /* ground */
    x.fillStyle = '#f8fdf2'; x.fillRect(0, 0, W, H);
    glow(60, H - 40, 900, '205,245,154', 0.9); glow(W - 40, 80, 820, '185,235,220', 0.9); glow(W * 0.6, H * 0.45, 560, '255,255,255', 0.85);
    /* the mark and the name of the app, the date */
    var m = 76, mx = P, my = P - 4;
    x.save(); x.translate(mx, my); x.scale(m / 512, m / 512);
    x.strokeStyle = DEEP; x.lineWidth = 22; x.lineCap = 'round'; x.beginPath(); x.arc(256, 256, 214, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * 0.75); x.stroke();
    x.translate(256, 256); x.scale(0.86, 0.86); x.translate(-256, -256); x.fillStyle = DEEP;
    [[170, 234, 172, 44, 10], [132, 170, 52, 172, 16], [328, 170, 52, 172, 16], [86, 200, 40, 112, 13], [386, 200, 40, 112, 13], [58, 234, 24, 44, 8], [430, 234, 24, 44, 8]].forEach(function (r) { rr(r[0], r[1], r[2], r[3], r[4]); x.fill(); });
    x.restore();
    x.textBaseline = 'alphabetic'; x.fillStyle = DEEP; x.font = '800 54px ' + FD; x.textAlign = 'left'; x.fillText('HITIT', mx + m + 20, my + 57);
    var dd = toDate(s.date); x.fillStyle = MUTED; x.font = '600 34px ' + FB; x.textAlign = 'right'; x.fillText(DAYS[dd.getDay()] + ' ' + dd.getDate() + ' ' + MONTHS[dd.getMonth()] + ' ' + dd.getFullYear(), W - P, my + 52);
    /* the workout's name, on one line or two */
    var name = String(s.name || 'Workout').toUpperCase(), y = 300, nf = '900 #px ' + FD, size = fit(name, nf, 168, W - 2 * P, 110), lines = [name];
    if (x.measureText(name).width > W - 2 * P && name.indexOf(' ') > 0) {
      var ws = name.split(' '), bestI = 1, bestW = 1e9;
      for (var i = 1; i < ws.length; i++) { x.font = nf.replace('#', 120); var wd = Math.max(x.measureText(ws.slice(0, i).join(' ')).width, x.measureText(ws.slice(i).join(' ')).width); if (wd < bestW) { bestW = wd; bestI = i; } }
      lines = [ws.slice(0, bestI).join(' '), ws.slice(bestI).join(' ')]; size = Math.min(fit(lines[0], nf, 132, W - 2 * P, 72), fit(lines[1], nf, 132, W - 2 * P, 72));
    }
    x.fillStyle = INK; x.textAlign = 'left'; x.font = nf.replace('#', size);
    lines.forEach(function (ln, li) { x.fillText(clip(ln, W - 2 * P), P, y + li * size * 0.96); });
    y += (lines.length - 1) * size * 0.96 + 56;
    /* three numbers */
    var du = durOf(s), vol = volOf(s), sets = countSets(s), sp = sessSports(s).filter(function (b) { return b.dist; }), tiles = [];
    if (du) { var mins = Math.round(du / 60); tiles.push(mins < 60 ? [String(mins), 'min'] : [Math.floor(mins / 60) + ':' + pad(mins % 60), 'hours']); }
    sp.slice(0, 1).forEach(function (b) {
      var se = { sport: b.sport }, pv = paceVal(se, b.dist, b.dmin);
      tiles.push([fmt(b.sport === 'swim' ? Math.round(b.dist) : Math.round(b.dist * 100) / 100), UD(se) + ' ' + sportWord(b.sport)]);
      if (pv != null) tiles.push([paceFmt(se, pv), paceUnit(se)]);
    });
    if (sets) tiles.push([String(sets), sets === 1 ? 'set' : 'sets']);
    if (vol) tiles.push(isLb() || vol < 1000 ? [compact(vol), UW() + ' lifted'] : [fmt(Math.round(vol / 100) / 10), 'tonnes lifted']);
    tiles = tiles.slice(0, 3);
    if (tiles.length) {
      var gap = 24, tw = (W - 2 * P - gap * (tiles.length - 1)) / tiles.length, th = 216;
      tiles.forEach(function (t, ti) {
        var tx = P + ti * (tw + gap);
        x.fillStyle = 'rgba(255,255,255,0.86)'; rr(tx, y, tw, th, 40); x.fill();
        x.fillStyle = INK; x.textAlign = 'left'; fit(t[0], '800 #px ' + FD, 112, tw - 64, 60); x.fillText(t[0], tx + 32, y + 126);
        x.fillStyle = MUTED; x.font = '600 32px ' + FB; x.fillText(clip(t[1], tw - 64), tx + 32, y + 178);
      });
      y += th + 44;
    }
    /* the exercises: name on the left, the best set on the right; a best of the day in orange with a star */
    var bests = sessionBests(s.id), nb = Object.keys(bests).length, ens = (s.entries || []).slice(), foot = 0;
    if (nb) {
      var pt = nb === 1 ? '1 new best' : nb + ' new bests'; x.font = '700 34px ' + FB; var pw = x.measureText(pt).width + 96;
      x.fillStyle = HOT_SOFT; rr(P, y, pw, 68, 34); x.fill(); star(P + 40, y + 34, 17, HOT); x.fillStyle = HOT_INK; x.textAlign = 'left'; x.fillText(pt, P + 68, y + 46);
      y += 68 + 36;
    }
    /* a long workout's rows sit closer, down to 62 px, before any are left out */
    var rowH = 82, room = H - P - y; if (ens.length * rowH > room) rowH = Math.max(62, Math.floor(room / ens.length));
    var small = rowH < 72, maxRows = Math.max(1, Math.floor(room / rowH)), more = ens.length > maxRows ? ens.length - (maxRows - 1) : 0, show = more ? ens.slice(0, maxRows - 1) : ens;
    show.forEach(function (en, ri) {
      var e = exi(en.ex, en.name), nm = e.gone ? en.name : e.name, right = setsText(e, [topSet(e, en.sets)]), ry = y + ri * rowH, hot = !!bests[en.ex];
      if (ri) { x.strokeStyle = LINE; x.lineWidth = 2; x.beginPath(); x.moveTo(P, ry); x.lineTo(W - P, ry); x.stroke(); }
      x.textAlign = 'right'; x.font = '800 ' + (small ? 40 : 46) + 'px ' + FD; x.fillStyle = hot ? HOT_INK : INK; right = clip(right, 420); var rw = x.measureText(right).width; x.fillText(right, W - P, ry + rowH * 0.5 + 15);
      if (hot) star(W - P - rw - 30, ry + rowH * 0.5 - 1, 15, HOT);
      x.textAlign = 'left'; x.font = '600 ' + (small ? 32 : 36) + 'px ' + FB; x.fillStyle = INK; x.fillText(clip(nm, W - 2 * P - rw - (hot ? 84 : 36)), P, ry + rowH * 0.5 + 13);
      foot = ry + rowH;
    });
    if (more) { x.textAlign = 'left'; x.font = '600 32px ' + FB; x.fillStyle = MUTED; x.fillText('and ' + more + ' more', P, foot + Math.min(48, rowH * 0.62)); }
    return c;
  }
  /* a JPEG: a fifth the size of a PNG for a picture that is mostly soft colour, and made at once, inside the tap, as sharing asks */
  function picFile(canvas, name) {
    var b64 = canvas.toDataURL('image/jpeg', 0.92).split(',')[1], bin = atob(b64), n = bin.length, u8 = new Uint8Array(n);
    for (var i = 0; i < n; i++) u8[i] = bin.charCodeAt(i);
    return new File([u8], name, { type: 'image/jpeg' });
  }
  /* In the home-screen app the picture goes to the share sheet (or is saved, on a computer). Inside Claude neither is
     allowed, so the picture is shown to be pressed and held. */
  function shareWorkout(id) {
    var s = state.sessions[id]; if (!s) return;
    var cv; try { cv = shareCanvas(s); } catch (e) { toast('The picture could not be made.'); return; }
    if (STANDALONE) { try { if (giveFiles([picFile(cv, shareName(s))], null)) return; } catch (e) {} }
    openSheet(head('Share', s.name || 'Workout') + '<img class="share-img" src="' + cv.toDataURL('image/jpeg', 0.92) + '" alt="' + esc(s.name || 'Workout') + ', ' + fmtDate(s.date) + '"><p class="foot">Press and hold the picture to save or copy it.</p>');
  }

  /* ---- the spreadsheet: one row for every set ---- */
  function csvCell(v) { if (v == null) return ''; v = String(v); return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function csvText(rows) { return '\ufeff' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n') + '\r\n'; }
  function setsCsv() {
    var w = UW(), rows = [['date', 'workout', 'exercise', 'muscle_group', 'set', 'warm_up', 'weight_' + w, 'weight_per_side', 'reps', 'seconds', 'minutes', 'distance', 'distance_unit', 'reps_left', 'exercise_note', 'workout_minutes', 'workout_note']];
    finished().forEach(function (s) {
      var du = durOf(s), wm = du ? Math.round(du / 60) : '';
      (s.entries || []).forEach(function (en) {
        var e = exi(en.ex, en.name), nm = e.gone ? en.name : e.name, lifts = e.log === 'wr' || e.log === 'bw', side = perSide(en.ex) ? 1 : 0;
        function row(x, n, warm) {
          rows.push([s.date, s.name || 'Workout', nm, e.gone ? '' : e.group, n, warm ? 1 : 0, lifts ? fmt(x.w || 0) : '', lifts ? side : '', lifts ? fmt(x.r) : '', e.log === 'time' ? fmt(x.r) : '',
            e.sport || e.log === 'cardio' ? fmt(x.r) : '', x.dist ? fmt(x.dist) : '', x.dist ? UD(e) : '', x.rir != null ? x.rir : '', en.note || '', wm, s.notes || '']);
        }
        (en.warm || []).forEach(function (x, i) { row(x, i + 1, true); });
        (en.sets || []).forEach(function (x, i) { row(x, i + 1, false); });
      });
    });
    return rows;
  }
  function bodyCsv() {
    var ms = measures(), rows = [['date'].concat(ms.map(function (m) { return m[0] + '_' + m[2]; }))];
    Object.keys(state.body).sort().forEach(function (k) { var b = state.body[k]; if (!b) return; var r = [b.date || k], any = false; ms.forEach(function (m) { var v = b[m[0]]; if (v != null) any = true; r.push(v != null ? fmt(v) : ''); }); if (any) rows.push(r); });
    return rows;
  }
  function exportCsv() {
    var sets = setsCsv(), body = bodyCsv(), t = today();
    if (sets.length < 2 && body.length < 2) { toast('Nothing to export yet.'); return; }
    var files = []; try {
      if (sets.length > 1) files.push(new File([csvText(sets)], 'hitit-sets-' + t + '.csv', { type: 'text/csv' }));
      if (body.length > 1) files.push(new File([csvText(body)], 'hitit-body-' + t + '.csv', { type: 'text/csv' }));
    } catch (e) { toast('This browser cannot save files.'); return; }
    if (!giveFiles(files, function () { toast(files.length > 1 ? 'Two files: your sets and your body measurements' : 'Spreadsheet saved'); })) toast('This browser cannot save files.');
  }
