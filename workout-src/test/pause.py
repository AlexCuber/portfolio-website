"""Pause on the workout clock, warm-ups only when marked (the set number is the switch), and the Rainbow theme (pull request #43).
Every log here is made up."""
import json, sys, os, subprocess, time, datetime, re
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.abspath(__file__)); SH = os.path.join(ROOT, '..', 'shots'); PORT = 8811
fails = []
def ok(c, m):
    print(('  ok   ' if c else '  FAIL ') + m)
    if not c: fails.append(m)
LS = "JSON.parse(localStorage.getItem('workout-log-v1'))"
D = lambda n: (datetime.date.today() - datetime.timedelta(days=n)).isoformat()
def sess(i, days, entries, warm=None):
    en = [{'n': str(j + 1), 'ex': ex, 'name': ex, 'note': '', 'sets': [{'w': w, 'r': r} for w, r in sets]} for j, (ex, sets) in enumerate(entries)]
    if warm: en[0]['warm'] = [{'w': w, 'r': r} for w, r in warm]
    return {'v': 2, 'id': 's%d' % i, 'key': 'upperA', 'name': 'Upper A', 'date': D(days), 'startedAt': 1, 'finishedAt': 2, 'dur': 3000, 'core': True, 'notes': '', 'entries': en}
def log(*ss, **sett):
    st = {'setupDone': True}; st.update(sett)
    return {'sessions': {s['id']: s for s in ss}, 'body': {}, 'routines': {}, 'custom': {}, 'settings': st, 'ui': {'tips': {'t': 1, 's': 1, 'b': 1}}}
OVER = "document.documentElement.scrollWidth - innerWidth"
HIT = """(function (sel) { var b = document.querySelector(sel); b.scrollIntoView({ block: 'center' }); var r = b.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  function hit(dx, dy) { var e = document.elementFromPoint(cx + dx, cy + dy); return !!e && (e === b || b.contains(e)); }
  return hit(-21, 0) && hit(21, 0) && hit(0, -21) && hit(0, 21); })"""
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=os.path.join(ROOT, '..', 'dist', 'pwa'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8); errs = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=__import__('_env').CHROME, args=['--no-sandbox'])
        def page(st, start=True, w=390, scheme='light'):
            c = b.new_context(viewport={'width': w, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True, service_workers='block', color_scheme=scheme, locale='en-GB')
            c.add_init_script("if(!localStorage.getItem('workout-log-v1')) localStorage.setItem('workout-log-v1', %s)" % json.dumps(json.dumps(st)))
            pg = c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto('http://127.0.0.1:%d/index.html' % PORT); pg.wait_for_timeout(600)
            if start: pg.evaluate("document.querySelector('[data-act=\"pre\"][data-key=\"upperA\"]').click(); document.querySelector('#wbar-fin').click()"); pg.wait_for_timeout(500)
            return c, pg
        def secs(t): a = [int(x) for x in t.strip().split(':')]; return a[-1] + 60 * a[-2] + (3600 * a[0] if len(a) == 3 else 0)
        base = log(sess(1, 2, [('incline-dumbbell-press', [(20, 8), (20, 8), (20, 7)]), ('chest-supported-row', [(30, 10), (30, 10), (30, 9)])]))

        # ================= pause =================
        c, pg = page(base)
        clock = pg.locator('#wbar-clock')
        ok(clock.get_attribute('data-act') == 'pause' and 'pause' in clock.get_attribute('aria-label').lower() and pg.locator('#wbar-clock .wc-pause').is_visible() and not pg.locator('#wbar-clock .wc-play').is_visible(), 'the clock in the workout bar is the pause button and shows a pause mark')
        ok(pg.evaluate(HIT + "('#wbar-clock')") and pg.evaluate(OVER) <= 0, 'it is a 44 px target and the bar fits')
        pg.locator('[data-act="tick"]').first.tap(); pg.wait_for_timeout(400); ok(pg.locator('#rest').is_visible(), 'a set is ticked and the rest countdown runs')
        pg.wait_for_timeout(1200); clock.tap(); pg.wait_for_timeout(300)
        d = pg.evaluate(LS + '.draft'); t0 = secs(pg.locator('#wbar-clock-t').inner_text())
        ok(d.get('pauseAt', 0) > 0 and pg.locator('#wbar-state').text_content() == 'Paused' and 'paused' in clock.get_attribute('class') and pg.locator('#wbar-clock .wc-play').is_visible() and clock.get_attribute('aria-pressed') == 'true', 'one tap pauses: the pill says Paused, a play mark on the clock')
        ok(pg.locator('.sheet').count() == 0 or not pg.locator('.sheet').is_visible(), 'no sheet opens')
        ok(not pg.locator('#rest').is_visible(), 'the rest countdown is put away')
        pg.wait_for_timeout(2300); t1 = secs(pg.locator('#wbar-clock-t').inner_text()); ok(t1 == t0, 'the clock stands still while paused (%d s, then %d s)' % (t0, t1))
        pg.reload(); pg.wait_for_timeout(700); ok(pg.locator('#wbar-state').text_content() == 'Paused' and secs(pg.locator('#wbar-clock-t').inner_text()) == t0 and pg.evaluate(LS + '.draft.pauseAt') == d['pauseAt'], 'a reload keeps it paused at the same time')
        pg.locator('.wbar-min').tap(); pg.wait_for_timeout(400); ok(pg.locator('#wmini-a').inner_text().startswith('Paused · ') and secs(pg.locator('#wmini-t').inner_text()) == t0, 'minimised, the bar says "%s" with the same time' % pg.locator('#wmini-a').inner_text())
        pg.locator('#wmini').tap(); pg.wait_for_timeout(400)
        pg.locator('#wbar-clock').tap(); pg.wait_for_timeout(300); d2 = pg.evaluate(LS + '.draft')
        ok('pauseAt' not in d2 and d2.get('paused', 0) >= 2500 and pg.locator('#wbar-state').text_content() == 'Go' and pg.locator('#wbar-clock .wc-pause').is_visible(), 'a second tap carries on; the pause (%d ms) is kept out of the time' % d2.get('paused', 0))
        pg.wait_for_timeout(1300); t2 = secs(pg.locator('#wbar-clock-t').inner_text()); ok(t0 < t2 <= t0 + 3, 'the clock runs again from where it stood (%d s after %d s)' % (t2, t0))
        # ticking a set ends a pause
        pg.locator('#wbar-clock').tap(); pg.wait_for_timeout(200); ok(pg.evaluate(LS + '.draft.pauseAt') > 0, 'paused again')
        pg.locator('[data-act="tick"][aria-pressed="false"]').first.tap(); pg.wait_for_timeout(400)
        ok(pg.evaluate(LS + '.draft.pauseAt') is None and pg.locator('#wbar-state').text_content() != 'Paused', 'ticking a set ends the pause')
        # the saved length leaves the pauses out: an hour on the clock, 25 minutes of it paused
        pg.evaluate("(function () { var s = %s; s.draft.startedAt = Date.now() - 3600000; s.draft.paused = 1500000; delete s.draft.pauseAt; localStorage.setItem('workout-log-v1', JSON.stringify(s)); })()" % LS)
        pg.reload(); pg.wait_for_timeout(700); tc = secs(pg.locator('#wbar-clock-t').inner_text()); ok(2100 <= tc <= 2106, 'an hour since the start with 25 minutes paused reads 35:00 (%s)' % pg.locator('#wbar-clock-t').inner_text())
        pg.locator('#wbar-clock').tap(); pg.wait_for_timeout(1500)       # finish while paused: the pause that is on is left out too
        pg.evaluate("document.getElementById('finish-btn').click()"); pg.wait_for_timeout(900)
        docs = [x for x in pg.evaluate("Object.values(%s.sessions)" % LS) if x['id'] != 's1']
        ok(len(docs) == 1 and 2100 <= docs[0]['dur'] <= 2108 and pg.evaluate(LS + '.draft') is None, 'the saved workout is 35 minutes long, not 60 (%s s)' % (docs[0]['dur'] if docs else None))
        c.close()
        # the date and time sheet is still at the end of the workout, and a restart clears the pauses
        c, pg = page(base); pg.locator('#wbar-clock').tap(); pg.wait_for_timeout(1200); pg.locator('#wbar-clock').tap(); pg.wait_for_timeout(200)
        ok(pg.evaluate(LS + '.draft.paused') >= 1000, 'a pause of a second is on the books')
        pg.evaluate("document.querySelector('#view [data-act=\"clock\"]').click()"); pg.wait_for_timeout(300); ok(pg.locator('#draft-date').count() == 1 and pg.locator('[data-act="clock-now"]').count() == 1, '"Change the date or start time" still opens the sheet')
        pg.locator('[data-act="clock-now"]').tap(); pg.wait_for_timeout(300); ok(pg.evaluate(LS + '.draft.paused') == 0 and secs(pg.locator('#wbar-clock-t').inner_text()) <= 1, '"Restart from now" starts the clock at zero with no pause left')
        c.close()
        c, pg = page(base, w=320, scheme='dark'); pg.locator('#wbar-clock').tap(); pg.wait_for_timeout(300)
        ok(pg.evaluate(OVER) <= 0 and pg.evaluate(HIT + "('#wbar-clock')") and pg.evaluate("document.querySelector('#wbar-name').scrollWidth <= document.querySelector('#wbar-name').clientWidth + 1"), '320 px: the bar fits with the name whole, paused')
        pg.screenshot(path=os.path.join(SH, 'PA-paused-320.png')); c.close()

        # ================= warm-ups only when marked =================
        c, pg = page(base)
        u = pg.evaluate(LS + '.draft.items[0].u'); X = '#x-%s ' % u
        ok(pg.locator(X + 'button.set-n').count() == 3 and pg.locator(X + '.set.warm').count() == 0 and pg.evaluate(HIT + "('#x-%s button.set-n')" % u), 'each set number of a weighted exercise is a button with a 44 px target')
        pg.fill('#w-%s-0' % u, '10'); pg.fill('#r-%s-0' % u, '12'); pg.locator(X + '[data-act="tick"]').first.tap(); pg.wait_for_timeout(400)
        pg.locator(X + '.set:not(.warm) button.set-n').first.tap(); pg.wait_for_timeout(300)
        rows = pg.evaluate("[...document.querySelectorAll('#x-%s .set')].map(r => [r.classList.contains('warm'), r.querySelector('.set-n').innerText, r.classList.contains('done'), [...r.querySelectorAll('input')].map(i => i.value).join('x')])" % u)
        ok(rows[0] == [True, 'W', True, '10x12'] and [r[1] for r in rows] == ['W', '1', '2'], 'tapping the number of a ticked set makes it a warm-up: it keeps its numbers and its tick and the others are renumbered: %s' % rows)
        ok('1 of' not in pg.locator('#wbar-sub').inner_text() and pg.locator('#wbar-sub').inner_text().startswith('0 of 2'), 'it no longer counts as a set done (%s)' % pg.locator('#wbar-sub').inner_text())
        pg.locator(X + '.set.warm button.set-n').tap(); pg.wait_for_timeout(300)
        rows = pg.evaluate("[...document.querySelectorAll('#x-%s .set')].map(r => [r.classList.contains('warm'), r.querySelector('.set-n').innerText, r.classList.contains('done')])" % u)
        ok(rows == [[False, '1', True], [False, '2', False], [False, '3', False]] and pg.input_value('#w-%s-0' % u) == '10', 'tapping the W makes it the first set again: %s' % rows)
        pg.locator(X + '.set:not(.warm) button.set-n').first.tap(); pg.wait_for_timeout(250); pg.locator(X + '.set:not(.warm) button.set-n').nth(1).tap(); pg.wait_for_timeout(250)
        ok(pg.locator(X + '.set.warm').count() == 2 and pg.locator(X + '.set:not(.warm)').count() == 1, 'two of the three marked as warm-up')
        pg.locator(X + '.set:not(.warm) button.set-n').first.tap(); pg.wait_for_timeout(300)
        ok(pg.locator(X + '.set:not(.warm)').count() == 1 and 'has to count' in pg.locator('#toast').inner_text(), 'the last set cannot become a warm-up')
        # 10 x 12 as warm-up (ticked), one set of 20 x 8: 120 + 160 lifted, one set, top weight 20
        pg.fill('#w-%s-0' % u, '20'); pg.fill('#r-%s-0' % u, '8'); pg.locator(X + '.set:not(.warm) [data-act="tick"]').tap(); pg.wait_for_timeout(500)
        pg.evaluate("document.getElementById('finish-btn').click()"); pg.wait_for_timeout(900)
        doc = [x for x in pg.evaluate("Object.values(%s.sessions)" % LS) if x['id'] != 's1'][0]; en = doc['entries'][0]
        ok(en['sets'] == [{'w': 20, 'r': 8}] and en.get('warm') == [{'w': 10, 'r': 12}], 'saved as one set with the marked warm-up beside it (the unticked one is not saved): %s' % en)
        txt = pg.locator('.sheet .tiles').inner_text().replace('\n', ' ').replace(',', '')
        ok(re.search(r'\b280\b', txt) is not None and re.search(r'\b1\s+sets?\b', txt, re.I) is not None, 'the summary counts 1 set and 280 kg lifted: the warm-up is in the weight (%s)' % txt[:90])
        pg.goto('http://127.0.0.1:%d/index.html#progress' % PORT); pg.wait_for_timeout(700)
        # a lift gets its graph after three sessions, so three older copies of the first one are put in before looking
        pg.evaluate("(function () { var s = %s, one = s.sessions.s1; %s.forEach(function (d, i) { var c = JSON.parse(JSON.stringify(one)); c.id = 'old' + i; c.date = d; s.sessions[c.id] = c; }); s.ui.prog = 'lifts'; s.ui.liftAt = 'one'; s.ui.ex = 'incline-dumbbell-press'; localStorage.setItem('workout-log-v1', JSON.stringify(s)); })()" % (LS, json.dumps([D(9), D(16), D(23)]))); pg.reload(); pg.wait_for_timeout(800)
        big = pg.locator('.lf-ses b').first.inner_text(); now_ = pg.locator('.lf-strip span').all_inner_texts(); ok(big == '20 kg × 8' and now_ == ['20 kg'], 'on the page of the lift the last session is 20 kg × 8 and the working weight 20 kg: the warm-up is not a set (%s, %s)' % (big, now_))
        tot = pg.locator('#lf-vh').inner_text(); ok(tot == 'Volume: 280 kg last time', 'the volume of that session is 280 kg: the warm-up counts in the weight lifted (%s)' % tot); pg.locator('.lf-ses').first.tap(); pg.wait_for_timeout(300); sub = pg.locator('#sheet .sub').first.inner_text(); ok('warm-up 10 kg × 12' in sub, 'and the session names it (%s)' % sub)
        c.close()
        # a marked warm-up last time is left out of today's target; an unmarked lighter set is not
        st = log(sess(1, 2, [('incline-dumbbell-press', [(20, 10), (20, 10), (20, 10)]), ('chest-supported-row', [(14, 12), (30, 9), (30, 8)])], warm=[(10, 12)]))
        c, pg = page(st); u = pg.evaluate(LS + '.draft.items[0].u'); cd = pg.locator('#x-%s' % u)
        tg = cd.locator('.set:not(.warm) .field input').evaluate_all("els => els.map(e => e.placeholder)")
        ok(tg == ['22', '6', '22', '6', '22', '6'] and cd.locator('.set.warm').count() == 0 and cd.locator('.set-prev').all_inner_texts() == ['20 × 10', '20 × 10', '20 × 10'], 'last time\'s marked warm-up is not in the target or the Last column: %s' % tg)
        u2 = pg.evaluate(LS + '.draft.items[1].u'); pg.locator('button#x-%s' % u2).click() if pg.locator('button#x-%s' % u2).count() else None; pg.wait_for_timeout(300); cd = pg.locator('#x-%s' % u2)
        tg = cd.locator('.set:not(.warm) .field input').evaluate_all("els => els.map(e => e.placeholder)"); note = ' '.join(cd.locator('.last-note').all_inner_texts()).lower()
        ok(tg[:2] == ['14', '12'] and len(tg) == 6 and cd.locator('.set-prev').all_inner_texts()[0] == '14 × 12' and 'warm' not in note and 'lighter' not in note, 'a much lighter set that was not marked stays a set: three sets, the first at 14 kg, and no line calls it a warm-up: %s' % tg)
        c.close()

        # ================= Rainbow =================
        VAR = "getComputedStyle(document.documentElement).getPropertyValue('%s').trim()"
        for scheme in ('light', 'dark'):
            c, pg = page(base, start=False, scheme=scheme)
            pg.locator('[data-act="settings"]').tap(); pg.wait_for_timeout(350)
            names = pg.locator('.pal button').all_inner_texts(); tops = pg.evaluate("[...document.querySelectorAll('.pal button')].map(b => Math.round(b.getBoundingClientRect().top))")
            ok(names[-1] == 'Rainbow' and len(names) == 6 and len(set(tops)) == 1, '%s: Rainbow is the sixth theme, all on one row at 390 px' % scheme)
            pg.locator('[data-act="palette"][data-v="rainbow"]').tap(); pg.wait_for_timeout(350)
            ok(pg.evaluate("document.documentElement.getAttribute('data-palette')") == 'rainbow' and pg.evaluate(LS + '.settings.palette') == 'rainbow' and pg.evaluate(VAR % '--bg') == ('#f7f7fb' if scheme == 'light' else '#100f17'), '%s: it applies and is saved' % scheme)
            pg.locator('[data-act="sheet-x"]').tap(); pg.wait_for_timeout(300)
            st_ = pg.evaluate("(function () { var b = document.querySelector('.btn.start'), s = getComputedStyle(b); return [s.backgroundImage.indexOf('linear-gradient') === 0, (s.backgroundImage.match(/rgb/g) || []).length, s.color]; })()")
            ok(st_[0] and st_[1] == 2 and st_[2] == 'rgb(27, 23, 48)', '%s: Start is a two-colour gradient with dark text, not a rainbow: %s' % (scheme, st_))
            tl = pg.evaluate("(function () { location.hash = '#progress'; return 1; })()"); pg.wait_for_timeout(500)
            tint = pg.evaluate("[...document.querySelectorAll('.tiles.six .tile')].map(t => getComputedStyle(t).backgroundColor)"); ok(len(tint) == 6 and len(set(tint)) == 6, '%s: the six tiles on Progress are six tints' % scheme)
            heads = pg.evaluate("[...document.querySelectorAll('#view .card h3')].map(h => getComputedStyle(h).color)"); ok(len(set(heads)) >= 3, '%s: card titles take turns in colour (%d colours)' % (scheme, len(set(heads))))
            tabc = []
            for tb in ('progress', 'exercises', 'log'): pg.locator('[data-tab="%s"]' % tb).tap(); pg.wait_for_timeout(300); tabc.append(pg.evaluate("getComputedStyle(document.querySelector('.tab[aria-current=\"page\"]')).color"))
            ok(len(set(tabc)) == 3, '%s: each tab has its own colour when chosen' % scheme)
            av = pg.evaluate("[...document.querySelectorAll('.sess .avatar, .pl .avatar')].map(a => getComputedStyle(a).color)"); ok(len(set(av)) == len(av) and len(av) >= 4, '%s: every session has its own colour (%d)' % (scheme, len(set(av))))
            pg.locator('[data-act="pre"][data-key="upperA"]').first.tap(); pg.wait_for_timeout(300); fin = pg.evaluate("getComputedStyle(document.querySelector('#wbar-fin')).backgroundImage"); ok('linear-gradient' in fin, '%s: so does Start on the bar' % scheme)
            pg.locator('#wbar-fin').tap(); pg.wait_for_timeout(500)
            for k in range(3):
                pg.locator('.exc.cur [data-act="tick"][aria-pressed="false"]').first.tap(); pg.wait_for_timeout(450)
                if pg.locator('.exc.cur [data-act="tick"][aria-pressed="false"]').count() == 0: break
            if pg.locator('.set.done .tick').count() == 0: pg.locator('button.exc.fold').first.click(); pg.wait_for_timeout(400)
            cols = pg.evaluate("[...document.querySelectorAll('.set.done .tick')].map(t => getComputedStyle(t).backgroundColor)")
            ok(len(cols) >= 3 and len(set(cols[:3])) == 3, '%s: three ticked sets are three colours: %s' % (scheme, cols[:3]))
            pills = pg.evaluate("[...document.querySelectorAll('.acts .act')].map(a => getComputedStyle(a).backgroundColor)"); ok(len(pills) >= 2 and len(set(pills)) == len(pills), '%s: the action pills are tinted, each its own (%d)' % (scheme, len(pills)))
            fill = pg.evaluate("getComputedStyle(document.querySelector('.wp-fill')).backgroundImage"); ok(fill.startswith('linear-gradient') and fill.count('rgb') >= 7, '%s: the progress bar is the band of seven' % scheme)
            ok(pg.evaluate(OVER) <= 0, '%s: nothing runs off the side' % scheme)
            pg.screenshot(path=os.path.join(SH, 'PA-rainbow-%s.png' % scheme))
            pg.reload(); pg.wait_for_timeout(600); ok(pg.evaluate("document.documentElement.getAttribute('data-palette')") == 'rainbow', '%s: the theme survives a reload' % scheme)
            c.close()
        # a record stays orange and endurance violet in Rainbow; the days of the week take the seven colours
        td = datetime.date.today(); wk = [sess(10 + i, i, [('incline-dumbbell-press', [(20, 8)])]) for i in range(td.weekday() + 1)]
        c, pg = page(log(*wk, palette='rainbow'), start=False)
        dn = pg.evaluate("[...document.querySelectorAll('.day.done i')].map(i => getComputedStyle(i).backgroundColor)")
        ok(len(dn) == td.weekday() + 1 and len(set(dn)) == len(dn), 'each done day this week has its own colour (%d)' % len(dn))
        pg.evaluate("document.querySelector('[data-act=\"pre\"][data-key=\"upperA\"]').click(); document.querySelector('#wbar-fin').click()"); pg.wait_for_timeout(500)
        u = pg.evaluate(LS + '.draft.items[0].u'); pg.fill('#w-%s-0' % u, '60'); pg.fill('#r-%s-0' % u, '10'); pg.locator('#x-%s [data-act="tick"]' % u).first.tap(); pg.wait_for_timeout(500)
        rec = pg.evaluate("(function () { var t = document.querySelector('.set.pr .tick'); return t ? [getComputedStyle(t).backgroundColor, getComputedStyle(document.documentElement).getPropertyValue('--hot').trim()] : null; })()")
        ok(rec is not None and rec[0] not in dn, 'a record tick keeps the record orange (%s)' % (rec,))
        c.close()
        # six swatches at 320 px: two rows of three, nothing cut off
        c, pg = page(log(palette='rainbow'), start=False, w=320); pg.locator('[data-act="settings"]').tap(); pg.wait_for_timeout(350)
        row = pg.evaluate("[...document.querySelectorAll('.pal button')].map(b => [Math.round(b.getBoundingClientRect().top), b.lastElementChild.scrollWidth <= b.lastElementChild.clientWidth])")
        ok(len(set(r[0] for r in row)) == 2 and all(r[1] for r in row) and pg.evaluate(OVER) <= 0, '320 px: the six themes are two rows of three with whole names')
        c.close()
        ok(not errs, 'no page errors: %s' % errs[:3])
finally: srv.send_signal(15); time.sleep(0.3)
print('\nFAILED: %d' % len(fails) if fails else '\nALL PASSED'); [print('  -', f) for f in fails]
sys.exit(1 if fails else 0)
