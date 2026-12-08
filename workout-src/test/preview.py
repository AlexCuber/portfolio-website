"""Looking before starting, the plan page, the strip's place on Train and the supplement ticks (pull request #41)."""
import json, sys, os, subprocess, time, datetime, re, tempfile
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.abspath(__file__)); SH = os.path.join(ROOT, '..', 'shots'); PORT = 8807
PLAN = json.load(open(os.path.join(ROOT, '..', 'src', 'plan.json')))
exec('def seed' + open(os.path.join(ROOT, 'look.py')).read().split('def seed')[1].split('async def main')[0])
fails = []
def ok(c, m):
    print(('  ok   ' if c else '  FAIL ') + m)
    if not c: fails.append(m)
LS = "JSON.parse(localStorage.getItem('workout-log-v1'))"
D = lambda n: (datetime.date.today() - datetime.timedelta(days=n)).isoformat()
SMALL = """[].filter.call(document.querySelectorAll(SEL), function (b) {
  var r = b.getBoundingClientRect(); if (!r.width || b.disabled || b.closest('[hidden]') || b.type === 'hidden' || b.hidden) return false;
  b.scrollIntoView({ block: 'center' }); r = b.getBoundingClientRect(); var x = r.left + r.width / 2, y = r.top + r.height / 2;
  function hit(dx, dy) { var e = document.elementFromPoint(x + dx, y + dy); return !!e && (e === b || b.contains(e) || (e.closest && e.closest('label') && e.closest('label').contains(b)) || (e.tagName === 'LABEL' && e.contains(b))); }
  return (r.height < 44 && !(hit(0, -21) && hit(0, 21))) || (r.width < 44 && !(hit(-21, 0) && hit(21, 0)));
}).map(function (b) { var r = b.getBoundingClientRect(); return (b.dataset.act || b.id || b.className || b.tagName) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height); })"""
def small(pg, where='view'):
    sel = "'#sheet button, #sheet label.btn, #sheet input, #sheet select'" if where == 'sheet' else "'#view button, #view a, #view input, #view select, #view label.btn, header button, .tabs button, #tabs button'"
    # the eight week bars on Personal bests share one row: 37 px wide each, 104 px tall, nothing between them
    return sorted(x for x in set(pg.evaluate(SMALL.replace('SEL', sel))) if not x.startswith('pb-week '))
OVER = "document.documentElement.scrollWidth - innerWidth"
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=os.path.join(ROOT, '..', 'dist', 'pwa'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8); errs = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=__import__('_env').CHROME, args=['--no-sandbox'])
        def page(st, w=390, scheme='light'):
            c = b.new_context(viewport={'width': w, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True, service_workers='block', color_scheme=scheme, locale='en-GB', accept_downloads=True)
            c.add_init_script("if(!localStorage.getItem('workout-log-v1')) localStorage.setItem('workout-log-v1', %s)" % json.dumps(json.dumps(st)))
            c.add_init_script("localStorage.setItem('hilo-backup-v1', JSON.stringify({ at: Date.now(), n: 999, later: 0 }))")
            pg = c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto('http://127.0.0.1:%d/index.html' % PORT); pg.wait_for_timeout(600)
            return c, pg
        td = datetime.date.today()
        def state(**sett):
            s = seed(); s['settings'] = {'setupDone': True}; s['settings'].update(sett); s['ui'] = {'recapSeen': (td - datetime.timedelta(days=td.weekday())).isoformat()}
            s['body'] = {D(n): {'date': D(n), 'weight': 76 + n * 0.1} for n in (1, 2, 4)}
            return s

        # ---- a session opens first and starts only from the bar
        c, pg = page(state())
        nk = pg.locator('.btn.start').get_attribute('data-key'); n0 = len(pg.evaluate(LS + '.sessions'))
        pg.locator('.btn.start').tap(); pg.wait_for_timeout(400)
        ok(pg.evaluate(LS + '.draft') is None and pg.locator('.exc.pre').count() >= 4, 'Start on Train opens the session and starts nothing (%d exercises listed)' % pg.locator('.exc.pre').count())
        ok(pg.locator('#wbar').is_visible() and pg.locator('#wbar-fin').inner_text().strip().lower() == 'start' and not pg.locator('#wbar-clock').is_visible(), 'the bar shows Start where Finish will be, and no clock')
        sub = pg.locator('#wbar-sub').inner_text(); ok(re.match(r'^\d+ exercises · about \d+ min$', sub) is not None, 'under the name: %s' % sub)
        ok(not pg.locator('.tabbar, #tabs, nav.tabs').first.is_visible() if pg.locator('.tabbar, #tabs, nav.tabs').count() else True, 'the tabs are out of the way')
        ok(pg.locator('#view input').count() == 0 and pg.locator('#view [data-act="tick"]').count() == 0, 'nothing to fill in or tick before the start')
        ok(pg.evaluate(OVER) <= 0 and not small(pg), 'preview: no sideways scroll, 44 px targets: %s' % small(pg)[:6])
        pg.screenshot(path=os.path.join(SH, 'PV-preview.png'))
        pg.locator('.wbar-min').tap(); pg.wait_for_timeout(300)
        ok(pg.evaluate(LS + '.draft') is None and pg.locator('.btn.start').count() == 1 and not pg.locator('#wbar').is_visible(), 'back leaves nothing behind: Train again, no workout in progress')
        pg.locator('.sess').nth(1).tap(); pg.wait_for_timeout(300); k1 = pg.locator('#wbar-fin').get_attribute('data-key')
        ok(pg.evaluate(LS + '.draft') is None and k1 and k1 != nk, 'a tile in Your plan opens that session the same way')
        pg.reload(); pg.wait_for_timeout(500); ok(pg.evaluate(LS + '.draft') is None and pg.locator('.btn.start').count() == 1, 'a reload while looking: still nothing started')
        pg.locator('.sess').nth(1).tap(); pg.wait_for_timeout(300); pg.locator('#wbar-fin').tap(); pg.wait_for_timeout(500)
        ok(pg.evaluate(LS + '.draft.key') == k1 and not pg.locator('#wbar-fin').is_visible() and pg.locator('#wbar-state').inner_text().strip().lower() == 'go' and pg.locator('#wbar-clock').is_visible(), 'Start on the bar starts it; in its place the bar now says Go')
        ok(pg.locator('#view [data-act="tick"]').count() > 0, 'the running workout has its sets to tick')
        pg.evaluate('window.scrollTo(0, 400)'); pg.wait_for_timeout(200); wt = pg.evaluate("document.querySelector('#wbar').getBoundingClientRect().top"); ok(abs(wt) < 1 and pg.locator('#wbar-state').is_visible(), 'the bar of a workout still stays at the top when the page scrolls (%d)' % wt); pg.evaluate('window.scrollTo(0, 0)')
        pg.locator('.wbar-min').tap(); pg.wait_for_timeout(300); pg.locator('.sess').first.tap(); pg.wait_for_timeout(300)
        ok('in progress' in pg.locator('#toast').inner_text() and pg.evaluate(LS + '.draft.key') == k1, 'with a workout in progress another session does not open')
        ok(len(pg.evaluate(LS + '.sessions')) == n0, 'no workout was saved by any of this')
        c.close()

        # ---- Empty workout still starts at once
        c, pg = page(state()); pg.locator('[data-act="start"][data-key="free"]').tap(); pg.wait_for_timeout(400)
        ok(pg.evaluate(LS + '.draft.key') == 'free', 'Empty workout starts at once, as before'); c.close()

        # ---- the strip sits above Next up, and Your plan follows Next up
        c, pg = page(state())
        yw = pg.locator('.weigh').bounding_box()['y']; ys = pg.locator('.btn.start').bounding_box()['y']; yp = pg.locator('.plan-head').first.bounding_box()['y']
        between = pg.evaluate("(function () { var a = document.querySelector('.btn.start').closest('.card'), n = a.nextElementSibling, m = n && n.nextElementSibling; return [n ? n.className : 'none', m && m.querySelector('.plan-head') ? 'plan' : m ? m.className : 'none']; })()")
        ok(yw < ys < yp and between == ['train-more', 'plan'], 'Log weight is above Next up; after it come the two pills (since 8 Dec) and then Your plan (%d < %d < %d, %s)' % (yw, ys, yp, between))
        ok(pg.locator('.plan-head [data-act="plan-open"]').inner_text().strip() == 'Open' and pg.locator('.plan-head h3').first.inner_text().lower() == 'your plan' and pg.locator('[data-act="plan-edit"]').count() == 0, 'the card is "Your plan" with Open in place of Edit')
        # ---- the page header scrolls away; only a workout's bar stays
        top = lambda sel: pg.evaluate("document.querySelector('%s').getBoundingClientRect().bottom" % sel)
        op = pg.evaluate("getComputedStyle(document.querySelector('#bar')).opacity + ' ' + getComputedStyle(document.querySelector('#bar')).position"); ok(op == '1 static', 'the header is solid and not pinned (%s)' % op)
        pg.evaluate('window.scrollTo(0, 300)'); pg.wait_for_timeout(200); ok(top('#bar') < 0, 'scrolling Train moves the header off the screen (its lower edge is at %d)' % top('#bar'))
        pg.evaluate('window.scrollTo(0, 0)'); pg.wait_for_timeout(150)

        # ---- the plan page
        pg.locator('[data-act="plan-open"]').tap(); pg.wait_for_timeout(300)
        names = pg.locator('.pl .pl-head b').all_inner_texts(); rows = pg.locator('.pl').first.locator('.pl-list li').count()
        ok(len(names) == 5 and names[0] == 'Upper A' and rows == pg.evaluate("document.querySelectorAll('.pl')[0].querySelectorAll('.pl-list li').length") and rows >= 5, 'the plan page lists the five sessions in order, each with its exercises (%s, %d in the first)' % (names, rows))
        li = pg.locator('.pl').first.locator('.pl-list li').first.inner_text().replace('\n', ' | '); ok(re.search(r'\d+ × \d', li) is not None, 'an exercise line has its sets and reps: %s' % li)
        ok(pg.locator('.pl [data-act="pre"]').count() == 5 and pg.locator('.pl [data-act="ed-open"]').count() == 5 and pg.locator('.train-more [data-act="ed-new"]').count() == 1 and pg.locator('.train-more [data-act="tpl-open"]').count() == 1, 'each session has Start and an edit pencil; New session and templates are at the end')
        ok(pg.evaluate(OVER) <= 0 and not small(pg), 'plan page: no sideways scroll, 44 px targets: %s' % small(pg)[:6])
        one = pg.evaluate("[].every.call(document.querySelectorAll('.pl-list li b'), function (e) { return e.getClientRects().length <= 1 && e.scrollWidth <= e.clientWidth + 1 || getComputedStyle(e).textOverflow === 'ellipsis'; })"); ok(one, 'exercise names stay on one line')
        pg.screenshot(path=os.path.join(SH, 'PV-plan.png'), full_page=True)
        pg.locator('.pl [data-act="ed-open"]').nth(1).tap(); pg.wait_for_timeout(300); ok(pg.locator('#ed-name').count() == 1, 'the pencil opens that session in the editor')
        pg.locator('[data-act="ed-cancel"]').tap(); pg.wait_for_timeout(300); ok(pg.locator('.pl').count() == 5, 'leaving the editor comes back to the plan page')
        pg.locator('[data-act="plan-edit"]').tap(); pg.wait_for_timeout(250)
        ok(pg.locator('.plan-row').count() == 5 and pg.locator('[data-act="plan-done"]').count() == 1 and pg.locator('.pl').count() == 0, 'Reorder shows the list with move and remove')
        pg.locator('[data-act="plan-down"][data-key="upperA"]').tap(); pg.locator('[data-act="plan-done"]').tap(); pg.wait_for_timeout(250)
        ok(pg.locator('.pl .pl-head b').all_inner_texts()[:2] == ['Lower A', 'Upper A'] and pg.evaluate(LS + '.settings.planOrder')[:2] == ['lowerA', 'upperA'], 'Done comes back to the plan in its new order')
        pg.locator('.pl [data-act="pre"]').nth(2).tap(); pg.wait_for_timeout(300); k2 = pg.locator('#wbar-fin').get_attribute('data-key')
        ok(pg.evaluate(LS + '.draft') is None and pg.locator('.exc.pre').count() >= 4 and k2 == 'upperB', 'Start on the plan page opens the session first')
        pg.locator('.wbar-min').tap(); pg.wait_for_timeout(300); ok(pg.locator('.pl').count() == 5, 'back from there returns to the plan page')
        pg.locator('[data-act="plan-close"]').tap(); pg.wait_for_timeout(300); ok(pg.locator('.btn.start').count() == 1 and pg.locator('.pl').count() == 0, 'Train on the plan page goes back to Train')
        pg.locator('[data-act="plan-open"]').tap(); pg.wait_for_timeout(200); pg.locator('[data-tab="progress"]').tap(); pg.wait_for_timeout(300); pg.locator('[data-tab="log"]').tap(); pg.wait_for_timeout(300)
        ok(pg.locator('.pl').count() == 0 and pg.locator('.btn.start').count() == 1, 'changing tabs closes the plan page')
        c.close()

        # ---- reminders: off unless switched on
        c, pg = page(state())
        ok(pg.locator('[data-act="supp-tick"]').count() == 0, 'no supplement tick until one is switched on')
        pg.locator('[data-act="settings"]').tap(); pg.wait_for_timeout(350)
        ok(pg.locator('.sheet [data-act="supp-on"]').count() == 2 and pg.locator('.sheet [data-act="supp-ev"]').count() == 0, 'settings has a switch for creatine and one for protein, both off')
        pg.locator('.sheet [data-act="supp-on"][data-k="creatine"]').tap(); pg.wait_for_timeout(250)
        ok(pg.locator('.sheet [data-act="supp-on"][data-k="creatine"]').get_attribute('aria-checked') == 'true' and pg.locator('.sheet [data-act="supp-ev"]').count() == 2 and 'Every day' in pg.locator('.sheet .sub-set').inner_text(), 'switching creatine on shows how often: every day to begin with')
        ok(pg.locator('.sheet [data-act="supp-ev"][data-d="-1"]').is_disabled(), 'it cannot go below every day')
        pg.locator('.sheet [data-act="supp-ev"][data-k="creatine"][data-d="1"]').tap(); pg.wait_for_timeout(200)
        ok('Every 2 days' in pg.locator('.sheet .sub-set').inner_text() and pg.evaluate(LS + '.settings.supp.creatine') == {'on': True, 'every': 2}, 'plus makes it every 2 days, and that is saved')
        for _ in range(8): pg.locator('.sheet [data-act="supp-ev"][data-k="creatine"][data-d="1"]').tap(force=True); pg.wait_for_timeout(60)
        ok('Every week' in pg.locator('.sheet .sub-set').inner_text() and pg.locator('.sheet [data-act="supp-ev"][data-k="creatine"][data-d="1"]').is_disabled(), 'it stops at every week')
        for _ in range(5): pg.locator('.sheet [data-act="supp-ev"][data-k="creatine"][data-d="-1"]').tap(); pg.wait_for_timeout(60)
        pg.locator('.sheet [data-act="supp-on"][data-k="protein"]').tap(); pg.wait_for_timeout(250)
        ok(pg.evaluate(LS + '.settings.supp') == {'creatine': {'on': True, 'every': 2}, 'protein': {'on': True, 'every': 1}} and pg.locator('.sheet .sub-set').count() == 2, 'protein is set on its own: creatine every 2 days, protein every day')
        ok(not small(pg, 'sheet'), 'settings: 44 px targets: %s' % small(pg, 'sheet')[:6])
        pg.locator('.sheet .sub-set').first.scroll_into_view_if_needed(); pg.screenshot(path=os.path.join(SH, 'PV-settings.png'))
        pg.locator('[data-act="sheet-x"]').tap(); pg.wait_for_timeout(300)
        t = pg.locator('.supp-row .act').all_inner_texts(); ok([x.strip() for x in t] == ['Creatine', 'Protein'], 'both ticks are on Train, in the strip with Log weight: %s' % t)
        ok(pg.locator('.weigh .supp-row').count() == 1 and pg.locator('.weigh').bounding_box()['y'] < pg.locator('.btn.start').bounding_box()['y'], 'the ticks are above Next up')
        ok(pg.evaluate(OVER) <= 0 and not small(pg), 'Train with ticks: no sideways scroll, 44 px targets: %s' % small(pg)[:6])
        pg.screenshot(path=os.path.join(SH, 'PV-ticks.png'))
        pg.locator('[data-act="supp-tick"][data-k="creatine"]').tap(); pg.wait_for_timeout(300)
        ok(pg.evaluate(LS + '.settings.suppLog') == {'creatine': [D(0)]} and [x.strip() for x in pg.locator('.supp-row .act').all_inner_texts()] == ['Protein'], 'ticking creatine records today and takes that tick away')
        pg.locator('#toast [data-act="undo"], #toast button').first.tap(); pg.wait_for_timeout(300)
        ok(pg.evaluate(LS + '.settings.suppLog.creatine') == [] and pg.locator('.supp-row .act').count() == 2, 'Undo takes the tick back')
        pg.locator('[data-act="supp-tick"][data-k="creatine"]').tap(); pg.wait_for_timeout(200); pg.locator('[data-act="supp-tick"][data-k="protein"]').tap(); pg.wait_for_timeout(300)
        ok(pg.locator('.supp-row').count() == 0 and pg.evaluate(LS + '.settings.suppLog') == {'creatine': [D(0)], 'protein': [D(0)]}, 'both ticked: nothing more to tick today')
        pg.reload(); pg.wait_for_timeout(500); ok(pg.locator('.supp-row').count() == 0, 'still gone after a reload')
        # the backup file carries them
        pg.locator('[data-act="settings"]').tap(); pg.wait_for_timeout(350)
        with pg.expect_download() as dl: pg.locator('.sheet [data-act="backup-save"]').tap()
        path = os.path.join(tempfile.mkdtemp(), 'b.json'); dl.value.save_as(path); bk = json.load(open(path))
        ok(bk['settings'].get('suppLog') == {'creatine': [D(0)], 'protein': [D(0)]} and bk['settings']['supp']['creatine']['every'] == 2, 'the backup file has the ticks and the two settings')
        c.close()

        # ---- only when due
        def due(sett): c, pg = page(state(**sett)); r = [x.strip() for x in pg.locator('.supp-row .act').all_inner_texts()]; c.close(); return r
        on = lambda ce, pe: {'creatine': {'on': True, 'every': ce}, 'protein': {'on': True, 'every': pe}}
        ok(due({'supp': on(2, 1), 'suppLog': {'creatine': [D(1)], 'protein': [D(1)]}}) == ['Protein'], 'creatine every 2 days, taken yesterday: not shown today; protein every day is')
        ok(due({'supp': on(2, 1), 'suppLog': {'creatine': [D(2)], 'protein': [D(0)]}}) == ['Creatine'], 'two days after the last one creatine is back; protein ticked today is not')
        ok(due({'supp': on(3, 7), 'suppLog': {'creatine': [D(9), D(2)], 'protein': [D(6)]}}) == [], 'every 3 days after 2, every week after 6: nothing')
        ok(due({'supp': on(3, 7), 'suppLog': {'creatine': [D(9), D(3)], 'protein': [D(7)]}}) == ['Creatine', 'Protein'], 'every 3 days after 3, every week after 7: both')
        ok(due({'supp': {'creatine': {'on': False, 'every': 1}}, 'suppLog': {'creatine': [D(5)]}}) == [], 'switched off: never shown, the old ticks stay stored')
        # with the weight logged today the strip is only the ticks; with nothing due there is no strip
        s = state(supp=on(1, 1)); s['body'][D(0)] = {'date': D(0), 'weight': 76}
        c, pg = page(s); ok(pg.locator('.weigh').count() == 1 and pg.locator('[data-act="weigh-open"]').count() == 0 and pg.locator('.supp-row .act').count() == 2, 'weight logged today: the strip holds only the ticks')
        pg.locator('[data-act="supp-tick"]').first.tap(); pg.wait_for_timeout(200); pg.locator('[data-act="supp-tick"]').first.tap(); pg.wait_for_timeout(300); ok(pg.locator('.weigh').count() == 0, 'and goes once both are ticked'); c.close()

        # ---- restoring a backup into a log that has workouts keeps both sets of ticks
        s = state(supp=on(1, 1), suppLog={'creatine': [D(3), D(1)]})
        c, pg = page(s)
        bk = {'app': 'workout-log', 'v': 2, 'sessions': {}, 'body': {}, 'routines': {}, 'custom': {}, 'settings': {'suppLog': {'creatine': [D(5), D(3)], 'protein': [D(0)]}}}
        path = os.path.join(tempfile.mkdtemp(), 'r.json'); json.dump(bk, open(path, 'w'))
        pg.locator('[data-act="settings"]').tap(); pg.wait_for_timeout(300); pg.set_input_files('#backup-file', path); pg.wait_for_timeout(600)
        lg = pg.evaluate(LS + '.settings.suppLog'); ok(lg == {'creatine': [D(5), D(3), D(1)], 'protein': [D(0)]}, 'a restore adds the file\'s ticks to the ones here, each day once: %s' % lg)
        c.close()

        # ---- narrow and dark
        for w_, sch in [(320, 'dark'), (360, 'light')]:
            s = state(supp=on(1, 1)); c, pg = page(s, w=w_, scheme=sch)
            ok(pg.evaluate(OVER) <= 0 and not small(pg), '%d px %s, Train with ticks: fits, 44 px targets: %s' % (w_, sch, small(pg)[:6]))
            one = pg.evaluate("[].every.call(document.querySelectorAll('.supp-row .act'), function (e) { return e.getBoundingClientRect().height < 60; })"); ok(one, '%d px: the tick labels are on one line' % w_)
            pg.screenshot(path=os.path.join(SH, 'PV-train-%d-%s.png' % (w_, sch)))
            pg.locator('.btn.start').tap(); pg.wait_for_timeout(300); ok(pg.evaluate(OVER) <= 0 and not small(pg), '%d px, preview: fits: %s' % (w_, small(pg)[:6])); pg.screenshot(path=os.path.join(SH, 'PV-preview-%d-%s.png' % (w_, sch)))
            pg.locator('.wbar-min').tap(); pg.wait_for_timeout(250); pg.locator('[data-act="plan-open"]').tap(); pg.wait_for_timeout(300)
            ok(pg.evaluate(OVER) <= 0 and not small(pg), '%d px, plan page: fits: %s' % (w_, small(pg)[:6])); pg.screenshot(path=os.path.join(SH, 'PV-plan-%d-%s.png' % (w_, sch)), full_page=True)
            pg.locator('[data-act="plan-edit"]').tap(); pg.wait_for_timeout(250); ok(pg.evaluate(OVER) <= 0 and not small(pg), '%d px, reorder: fits: %s' % (w_, small(pg)[:6]))
            pg.locator('[data-act="settings"]').tap(); pg.wait_for_timeout(300)
            ok(pg.locator('.sheet .sub-set').count() == 2 and pg.evaluate(OVER) <= 0 and not small(pg, 'sheet'), '%d px, settings with reminders on: fits: %s' % (w_, small(pg, 'sheet')[:6]))
            c.close()
        ok(not errs, 'no page errors: %s' % errs[:3])
finally: srv.send_signal(15); time.sleep(0.3)
print('\nFAILED: %d' % len(fails) if fails else '\nALL PASSED'); [print('  -', f) for f in fails]
sys.exit(1 if fails else 0)
