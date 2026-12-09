"""Warm-up and stretching: the pickers (node test/prep_rules.js), the two switches on the session page, the two
cards in a workout, the hold countdown, the Mobility list (9 Dec 2026)."""
import json, sys, os, subprocess, time, datetime, re
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.abspath(__file__)); SH = os.path.join(ROOT, '..', 'shots'); PORT = 8821
PLAN = json.load(open(os.path.join(ROOT, '..', 'src', 'plan.json')))
exec('def seed' + open(os.path.join(ROOT, 'look.py')).read().split('def seed')[1].split('async def main')[0])
fails = []
def ok(c, m):
    print(('  ok   ' if c else '  FAIL ') + m)
    if not c: fails.append(m)
LS = "JSON.parse(localStorage.getItem('workout-log-v1'))"
D = lambda n: (datetime.date.today() - datetime.timedelta(days=n)).isoformat()
exec('SMALL = """' + open(os.path.join(ROOT, 'preview.py')).read().split('SMALL = """')[1].split('"""')[0] + '"""')
def small(pg, where='view'):
    sel = "'#sheet button, #sheet label.btn, #sheet input, #sheet select'" if where == 'sheet' else "'#view button, #view a, #view input, #view select, #view label.btn, header button, .tabs button, #tabs button'"
    return sorted(set(pg.evaluate(SMALL.replace('SEL', sel))))
OVER = "document.documentElement.scrollWidth - innerWidth"

# ---- the rules, without a browser
r = subprocess.run(['node', os.path.join(ROOT, 'prep_rules.js')], capture_output=True, text=True)
print(r.stdout.rstrip()); ok(r.returncode == 0 and 'rules: all passed' in r.stdout, 'the pickers pass their own checks (%d lines)' % r.stdout.count('  ok '))

srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=os.path.join(ROOT, '..', 'dist', 'pwa'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8); errs = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=__import__('_env').CHROME, args=['--no-sandbox'])
        def page(st, w=390, scheme='light'):
            c = b.new_context(viewport={'width': w, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True, service_workers='block', color_scheme=scheme, locale='en-GB')
            c.add_init_script("if(!localStorage.getItem('workout-log-v1')) localStorage.setItem('workout-log-v1', %s)" % json.dumps(json.dumps(st)))
            c.add_init_script("localStorage.setItem('hilo-backup-v1', JSON.stringify({ at: Date.now(), n: 999, later: 0 }))")
            pg = c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto('http://127.0.0.1:%d/index.html' % PORT); pg.wait_for_timeout(600)
            return c, pg
        td = datetime.date.today()
        def state(**sett):
            s = seed(); s['settings'] = {'setupDone': True}; s['settings'].update(sett); s['ui'] = {'recapSeen': (td - datetime.timedelta(days=td.weekday())).isoformat()}
            return s
        def open_pre(pg, key):
            pg.locator('[data-act="pre"][data-key="%s"]' % key).first.tap(); pg.wait_for_timeout(400)
        def tap_js(pg, sel):
            pg.evaluate("(s) => { var e = document.querySelector(s); e.scrollIntoView({ block: 'center' }); }", sel); pg.wait_for_timeout(120); pg.locator(sel).first.tap(); pg.wait_for_timeout(300)
        def close_sheet(pg):
            pg.keyboard.press('Escape'); pg.wait_for_timeout(250)
            if pg.evaluate("!document.getElementById('scrim').hidden"): pg.evaluate("document.querySelector('#sheet .sheet-head button').click()"); pg.wait_for_timeout(250)

        # ---- the session page: two switches, off
        c, pg = page(state())
        open_pre(pg, 'upperA')
        rows = pg.locator('.prep-pre .prep-opt')
        ok(rows.count() == 2 and [x.strip().split('\n')[0] for x in pg.locator('.prep-pre .prep-name').all_inner_texts()] == ['Warm-up', 'Stretch after'], 'the session page has two rows: Warm-up and Stretch after')
        mins = pg.locator('.prep-pre .prep-name small').all_inner_texts()
        ok(mins == ['9 min', '8 min'], 'each says how long it takes: %s' % mins)
        ok(pg.locator('.prep-pre .switch[aria-checked="true"]').count() == 0, 'both are off when the page opens')
        ok(pg.evaluate("document.querySelector('.prep-pre').getBoundingClientRect().top < document.querySelector('.exc.pre').getBoundingClientRect().top"), 'they sit above the exercises')
        ok(pg.evaluate(OVER) <= 0 and not small(pg), 'session page: no sideways scroll, 44 px targets: %s' % small(pg)[:6])
        pg.screenshot(path=os.path.join(SH, 'PR-session.png'))
        pg.locator('.prep-pre .prep-name').first.tap(); pg.wait_for_timeout(300)
        sheet = pg.locator('#sheet').inner_text()
        ok('Easy cardio' in sheet and 'Arm circles' in sheet and 'Band pull-apart' in sheet and '3 ramp-up sets of Incline dumbbell press' in sheet, 'a tap on Warm-up lists its moves and the ramp-up sets')
        ok(pg.locator('#sheet .prep-row .thumb svg').count() == 5 and pg.evaluate("[].every.call(document.querySelectorAll('#sheet .prep-row .thumb svg'), function (s) { return s.innerHTML.length > 400; })"), 'every move in the list has its figure')
        ok(not small(pg, 'sheet'), 'the list: 44 px targets: %s' % small(pg, 'sheet')[:4])
        pg.screenshot(path=os.path.join(SH, 'PR-warm-list.png'))
        pg.locator('#sheet .prep-row').nth(2).tap(); pg.wait_for_timeout(350)
        sheet = pg.locator('#sheet').inner_text()
        ok('band pull-apart' in sheet.lower() and 'How' in sheet and 'Do' in sheet and '15' in sheet and 'For' in sheet and 'Rows' in sheet and pg.locator('#sheet .illo.big svg').count() == 1, 'a tap on a move shows its figure, how to do it, the dose and what it is for')
        pg.screenshot(path=os.path.join(SH, 'PR-move.png')); close_sheet(pg)
        pg.locator('.prep-pre .prep-name').nth(1).tap(); pg.wait_for_timeout(300); sheet = pg.locator('#sheet').inner_text()
        ok('Doorway chest stretch' in sheet and 'Overhead triceps stretch' in sheet and '2 × 30 s each side' in sheet and '2 × 30 s\n' in sheet + '\n', 'a tap on Stretch after lists the stretches with their holds'); close_sheet(pg)
        # start with both off: nothing changes
        pg.locator('#wbar-fin').tap(); pg.wait_for_timeout(500)
        ok(pg.evaluate(LS + '.draft.prep') is None and pg.locator('.prep-card').count() == 0 and pg.evaluate(LS + ".draft.items.every(function (i) { return !(i.warm && i.warm.length); })"), 'started with both off: no card, no warm-up rows, nothing saved about it')
        ok(pg.locator('.wtop .act').all_inner_texts() == ['Warm-up and stretch', 'Workout notes'], 'the workout has one pill for both: %s' % pg.locator('.wtop .act').all_inner_texts())
        pg.evaluate("document.querySelector('[data-act=\"discard\"]').click()"); pg.wait_for_timeout(400)
        # ---- both on
        open_pre(pg, 'upperA')
        ok(pg.locator('.prep-pre .switch[aria-checked="true"]').count() == 0, 'opened again: both off again')
        pg.locator('.prep-pre .switch').nth(0).tap(); pg.wait_for_timeout(200); pg.locator('.prep-pre .switch').nth(1).tap(); pg.wait_for_timeout(200)
        ok(pg.locator('.prep-pre .switch[aria-checked="true"]').count() == 2 and pg.evaluate(LS + '.draft') is None, 'both switched on; still nothing started')
        pg.locator('#wbar-fin').tap(); pg.wait_for_timeout(500)
        ok(pg.evaluate(LS + '.draft.prep') == {'w': 1, 's': 1}, 'Start carries the two choices into the workout')
        wc = pg.locator('#prep-warm')
        ok(wc.count() == 1 and wc.locator('.prep-row').count() == 5 and '3 ramp-up sets of Incline dumbbell press' in wc.inner_text() and pg.evaluate("document.querySelector('#prep-warm').getBoundingClientRect().top < document.querySelector('.exc').getBoundingClientRect().top"), 'the warm-up card sits above the first exercise: cardio, four drills, the ramp-up line')
        warm = pg.evaluate(LS + ".draft.items[0].warm"); others = pg.evaluate(LS + ".draft.items.slice(1).filter(function (i) { return i.warm && i.warm.length; }).length")
        ok(warm and len(warm) >= 3 and all(not x['d'] for x in warm) and others == 0, 'the first big lift got its marked ramp-up rows by itself (%s), no other exercise did' % [(x['w'], x['r']) for x in (warm or [])])
        ww = [float(x['w']) for x in warm]; ok(ww == sorted(ww) and [x['r'] for x in warm][-3:] == ['8', '5', '2'], 'they climb to the working weight: 8, 5 and 2 reps')
        ok(pg.evaluate("document.querySelector('#wbar-state').textContent.trim()") == 'Go' and pg.evaluate(LS + ".draft.items[0].rows.filter(function (r) { return r.d; }).length") == 0, 'nothing is ticked by the card; the bar says Go')
        ok(pg.evaluate(OVER) <= 0 and not small(pg), 'workout with the cards: no sideways scroll, 44 px targets: %s' % small(pg)[:6])
        pg.evaluate('window.scrollTo(0, 0)'); pg.wait_for_timeout(150); pg.screenshot(path=os.path.join(SH, 'PR-warm-card.png'))
        sc = pg.locator('#prep-stretch')
        ok(sc.count() == 1 and sc.locator('.prep-hold-row').count() == 4 and pg.evaluate("document.querySelector('#prep-stretch').getBoundingClientRect().top < document.querySelector('#finish-btn').getBoundingClientRect().top && document.querySelector('#prep-stretch').getBoundingClientRect().top > document.querySelector('.add-ex').getBoundingClientRect().top"), 'the stretch card sits at the end, above Finish workout: four stretches')
        ok(sc.locator('.prep-hold').all_inner_texts() == ['30 s'] * 4, 'each stretch has a 30 s pill')
        # tick the first working set: the warm-up card folds away
        pg.evaluate("document.querySelector('#view [data-act=\"tick\"]').scrollIntoView({ block: 'center' })"); pg.wait_for_timeout(150); pg.locator('#view [data-act="tick"]').first.tap(); pg.wait_for_timeout(500)
        ok(pg.locator('#prep-warm').count() == 0 and pg.locator('#prep-stretch').count() == 1, 'the first ticked set folds the warm-up card away; the stretch card stays')
        pg.evaluate("if (document.querySelector('#rest [data-act=\"rest-skip\"]')) document.querySelector('#rest [data-act=\"rest-skip\"]').click()"); pg.wait_for_timeout(200)
        # the stretch list follows what was done: only the incline press so far
        st1 = pg.locator('#prep-stretch .prep-row b').all_inner_texts()
        ok(st1 == ['Doorway chest stretch', 'Bench lat stretch', 'Biceps wall stretch', 'Overhead triceps stretch'], 'with the rest of the session still ahead the list is the plan\'s: %s' % st1)
        # a hold
        tap_js(pg, '#prep-stretch .prep-hold')
        ok(pg.locator('#prep-stretch .prep-hold').first.inner_text() == '1/4' and pg.evaluate(LS + ".draft.prep.sd['doorway-chest']") == 1, 'a tap starts a hold and counts it: 1/4')
        ok(pg.locator('#rest').is_visible() and 'Doorway chest stretch' in pg.locator('#rest').inner_text() and pg.evaluate("document.querySelector('#wbar-state').textContent.trim()") == 'Hold', 'the countdown runs under the stretch\'s name and the bar says Hold')
        t1 = pg.evaluate("document.querySelector('#rest-t, .rest-t') ? document.querySelector('#rest-t, .rest-t').textContent : ''"); ok(re.search(r'0:(2\d|30)', pg.locator('#rest').inner_text()) is not None, 'it counts down from 30 s: %s' % pg.locator('#rest').inner_text().replace('\n', ' ')[:60])
        ok(pg.locator('#rest-step').is_hidden() and pg.evaluate("document.querySelector('#rest-l').scrollWidth <= document.querySelector('#rest-l').clientWidth + 1"), 'a hold has no plus and minus, and the name fits on its line')
        pg.screenshot(path=os.path.join(SH, 'PR-hold.png'))
        for i in range(3): tap_js(pg, '#prep-stretch .prep-hold')
        ok(pg.locator('#prep-stretch .prep-hold-row.done').count() == 1 and pg.locator('#prep-stretch .prep-hold svg').count() == 1, 'four holds done: the stretch is ticked')
        sets0 = pg.evaluate(LS + ".draft.items.reduce(function (n, i) { return n + i.rows.filter(function (r) { return r.d; }).length; }, 0)")
        ok(sets0 == 1, 'holds add no sets (%d set ticked)' % sets0)
        # the sheet of the running workout: the same two switches
        pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(150); pg.locator('[data-act="prep-open"]').tap(); pg.wait_for_timeout(300)
        ok(pg.locator('#sheet .prep-opt').count() == 2 and pg.locator('#sheet .switch[aria-checked="true"]').count() == 2 and not small(pg, 'sheet'), 'the pill opens the same two switches, both on')
        pg.locator('#sheet .switch').nth(1).tap(); pg.wait_for_timeout(300)
        ok(pg.evaluate(LS + '.draft.prep.s') == 0 and pg.locator('#prep-stretch').count() == 0 and pg.locator('#sheet .switch[aria-checked="true"]').count() == 1, 'switching Stretch after off takes the card away')
        pg.locator('#sheet .switch').nth(1).tap(); pg.wait_for_timeout(300); close_sheet(pg)
        ok(pg.locator('#prep-stretch').count() == 1 and pg.evaluate(LS + ".draft.prep.sd['doorway-chest']") == 4, 'and on again brings it back with its holds')
        # the last exercise is done and the ones between were passed over: the list is what was worked
        pg.evaluate("(function () { var t = document.querySelectorAll('#view .exc'), last = t[t.length - 1]; last.scrollIntoView({ block: 'center' }); (last.querySelector('[data-act=\"open\"], .fold-t, button') || last).click(); })()"); pg.wait_for_timeout(400)
        pg.evaluate("(function () { var t = document.querySelectorAll('#view [data-act=\"tick\"]'); t[t.length - 1].scrollIntoView({ block: 'center' }); })()"); pg.wait_for_timeout(150); pg.locator('#view [data-act="tick"]').last.tap(); pg.wait_for_timeout(500)
        ok(pg.locator('#rest').is_visible() and pg.locator('#rest-step').is_visible() and pg.evaluate("document.querySelector('#wbar-state').textContent.trim()") == 'Rest', 'an ordinary rest after a hold has its plus and minus back and says Rest')
        pg.evaluate("if (document.querySelector('#rest [data-act=\"rest-skip\"]')) document.querySelector('#rest [data-act=\"rest-skip\"]').click()"); pg.wait_for_timeout(200)
        st2 = pg.locator('#prep-stretch .prep-row b').all_inner_texts(); done_ex = pg.evaluate(LS + ".draft.items.filter(function (i) { return i.rows.some(function (r) { return r.d; }); }).map(function (i) { return i.ex; })")
        ok(done_ex == ['incline-dumbbell-press', 'incline-dumbbell-curl'] and st2 == ['Biceps wall stretch'], 'only the curls were done after that: the list is their stretch (%s, %s)' % (done_ex, st2))
        # finish: the workout remembers the cards and counts nothing from them
        pg.evaluate("document.getElementById('finish-btn').click()"); pg.wait_for_timeout(700)
        last = pg.evaluate("(function () { var s = %s.sessions, k = Object.keys(s).sort(function (a, b) { return s[b].finishedAt - s[a].finishedAt; })[0]; return s[k]; })()" % LS)
        ok(last.get('prep') == {'w': 1, 's': 1} and len(last['entries']) == 2 and len(last['entries'][0]['sets']) == 1 and not last['entries'][0].get('warm'), 'the finished workout keeps one mark for each card; unticked ramp-up rows and the holds leave no trace (%s)' % last.get('prep'))
        c.close()

        # ---- a session that needs general stretches, and one with no big lift
        c, pg = page(state())
        open_pre(pg, 'lowerA'); pg.locator('.prep-pre .prep-name').nth(1).tap(); pg.wait_for_timeout(300); sheet = pg.locator('#sheet').inner_text()
        ok('Downward dog' in sheet and 'Deep squat hold' in sheet and pg.locator('#sheet .prep-row').count() == 5 and pg.locator('.prep-pre .prep-name small').nth(1).inner_text() == '7 min', 'Lower A works five muscles: general stretches keep it at 7 min'); close_sheet(pg)
        pg.locator('.wbar-min').tap(); pg.wait_for_timeout(300)
        open_pre(pg, 'day5')
        ok(pg.locator('.prep-pre .prep-name small').all_inner_texts() == ['1 min', '3 min'], 'Day 5: a short warm-up after the cardio and a short stretch list: %s' % pg.locator('.prep-pre .prep-name small').all_inner_texts())
        pg.locator('.wbar-min').tap(); pg.wait_for_timeout(300)
        # an empty workout: the pill switches the cards on once there is an exercise
        pg.evaluate("document.querySelector('[data-act=\"start\"][data-key=\"free\"]').click()"); pg.wait_for_timeout(500)
        ok(pg.locator('[data-act="prep-open"]').count() == 0 and pg.locator('.prep-card').count() == 0, 'an empty workout has nothing to warm up for yet')
        pg.locator('[data-act="add-ex"]').tap(); pg.wait_for_timeout(400); pg.locator('#sheet input[type="search"]').fill('back squat'); pg.wait_for_timeout(400); pg.locator('#sheet .lib-row').first.tap(); pg.wait_for_timeout(500)
        ok(pg.locator('[data-act="prep-open"]').count() == 1, 'with an exercise added the pill is there')
        pg.locator('[data-act="prep-open"]').tap(); pg.wait_for_timeout(300); pg.locator('#sheet .switch').nth(0).tap(); pg.wait_for_timeout(300); close_sheet(pg)
        wt = pg.locator('#prep-warm').inner_text() if pg.locator('#prep-warm').count() else ''
        ok('Paused body-weight squat' in wt and 'Ankle rock' in wt and '3 ramp-up sets of Back squat' in wt, 'the warm-up is built for the squat that was added')
        ok(pg.evaluate(LS + ".draft.items[0].warm") in (None, []), 'no weight is known for a first-time lift, so no rows are invented')
        pg.locator('#prep-warm [data-act="prep-done"]').tap(); pg.wait_for_timeout(300)
        ok(pg.locator('#prep-warm').count() == 0 and pg.evaluate(LS + '.draft.prep.wd') == 1, 'Done closes the card')
        pg.evaluate("document.querySelector('[data-act=\"discard\"]').click()"); pg.wait_for_timeout(400)

        # ---- Mobility in the last tab
        pg.locator('.tabs button, #tabs button').nth(2).tap(); pg.wait_for_timeout(400)
        seg = pg.locator('.seg button').all_inner_texts(); ok(seg == ['History', 'Exercises', 'Mobility'], 'the last tab has three views: %s' % seg)
        pg.locator('.seg button').nth(2).tap(); pg.wait_for_timeout(400)
        ok(pg.locator('#bar-title').inner_text().lower() == 'mobility' and pg.locator('#bar-date').inner_text() == '41 moves', 'Mobility, 41 moves (%s, %s)' % (pg.locator('#bar-title').inner_text(), pg.locator('#bar-date').inner_text()))
        heads = [x.replace('\n', ' ') for x in pg.locator('.lib-head').all_inner_texts()]
        ok(len(heads) == 2 and heads[0].lower().startswith('warm-up') and heads[0].endswith('20') and heads[1].lower().startswith('stretch') and heads[1].endswith('21') and pg.locator('#view .prep-row').count() == 41, 'two groups: 20 warm-up moves and 21 stretches (%s)' % heads)
        ok(pg.evaluate("[].every.call(document.querySelectorAll('#view .prep-row .thumb svg'), function (s) { return s.innerHTML.length > 400; })"), 'all 41 have a figure')
        ok(pg.evaluate(OVER) <= 0 and not small(pg), 'Mobility: no sideways scroll, 44 px targets: %s' % small(pg)[:6])
        pg.screenshot(path=os.path.join(SH, 'PR-mobility.png'))
        pg.locator('.chip', has_text='Stretch').tap(); pg.wait_for_timeout(300)
        ok(pg.locator('#view .prep-row').count() == 21 and pg.locator('.lib-head').count() == 1, 'the Stretch filter shows the 21 stretches')
        pg.locator('#view .prep-row', has_text='Downward dog').tap(); pg.wait_for_timeout(350); sheet = pg.locator('#sheet').inner_text()
        ok('downward dog' in sheet.lower() and 'Hold' in sheet and '2 × 30 s' in sheet and 'Calves, Hamstrings, Back' in sheet, 'a stretch opens with its hold and the muscles it reaches'); pg.screenshot(path=os.path.join(SH, 'PR-stretch.png')); close_sheet(pg)
        pg.reload(); pg.wait_for_timeout(600)
        ok(pg.locator('#bar-title').inner_text().lower() == 'mobility' and pg.locator('#view .prep-row').count() == 21, 'the view and its filter survive a reload')
        c.close()

        # ---- narrow and dark
        c, pg = page(state(), w=320, scheme='dark')
        open_pre(pg, 'upperB'); pg.locator('.prep-pre .switch').nth(0).tap(); pg.wait_for_timeout(150); pg.locator('.prep-pre .switch').nth(1).tap(); pg.wait_for_timeout(150)
        ok(pg.evaluate(OVER) <= 0 and not small(pg), '320 px session page: no sideways scroll, 44 px targets: %s' % small(pg)[:6])
        pg.locator('#wbar-fin').tap(); pg.wait_for_timeout(500)
        ok('2 easy sets of Pull-up' in pg.locator('#prep-warm').inner_text() and 'Scapular pull-up' in pg.locator('#prep-warm').inner_text(), 'Upper B opens with pull-ups: scapular pull-ups and two easy sets')
        ok(pg.evaluate(LS + ".draft.items.every(function (i) { return !(i.warm && i.warm.length); })"), 'a body-weight lift gets no weighted rows')
        ok(pg.evaluate(OVER) <= 0 and not small(pg), '320 px workout with both cards: no sideways scroll, 44 px targets: %s' % small(pg)[:6])
        one = pg.evaluate("[].every.call(document.querySelectorAll('.prep-row b, .prep-ramp, .wtop .act'), function (e) { var cs = getComputedStyle(e), lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.25; return e.getBoundingClientRect().height < lh * 2.6; })")
        ok(one, 'no name runs past two lines at 320 px: %s' % pg.evaluate("[].filter.call(document.querySelectorAll('.prep-row b, .prep-ramp, .wtop .act'), function (e) { var cs = getComputedStyle(e), lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.25; return e.getBoundingClientRect().height >= lh * 2.6; }).map(function (e) { return e.className + ':' + e.textContent + ':' + Math.round(e.getBoundingClientRect().height); })"))
        pg.screenshot(path=os.path.join(SH, 'PR-320-dark.png'), full_page=True)
        c.close(); b.close()
finally:
    srv.terminate()
ok(not errs, 'no page errors: %s' % errs[:3])
print('SOME FAILED: %d' % len(fails) if fails else 'prep: all passed')
sys.exit(1 if fails else 0)
