"""Progress, Lifts, as of December 2026: what the pages say about a log whose answers can be worked out by hand.

The log is twelve weekly workouts. Six lifts, one for each thing a lift can be doing:
  Pec deck             40 kg, 12 sets, one rep more every week (4 ... 15)   climbing, and ready to go up
  Chest-supported row  50 kg x 10, 10, 10 every week                        stuck
  Leg extension        60 kg x 14, then 12, 11, 10, 9 in the last four      slipping
  Seated leg curl      40 kg x 12 and 13 in turn                            holding
  Cable lateral raise  only the last two workouts                           new
  Standing calf raise  only the first eight workouts                        not trained in the last four weeks
Strength is weight x (1 + reps / 30) of the best set. The workouts are 3, 10, 17 ... days ago, so a run that passes
midnight still has four of them in the last 28 days."""
import json, sys, os, subprocess, time, datetime, re
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.abspath(__file__)); SH = os.path.join(ROOT, '..', 'shots'); PORT = 8769
fails = []
def ok(c, m):
    print(('  ok   ' if c else '  FAIL ') + m)
    if not c: fails.append(m)
UI = "JSON.parse(localStorage.getItem('workout-log-v1')).ui"
# a control is too small when it is under 44 px and a tap 21 px from its middle lands on something else
SMALL = """[].filter.call(document.querySelectorAll('#view button, #view a, #view input, #view select, #bar button'), function (b) {
  var r = b.getBoundingClientRect(); if (!r.width || b.disabled || b.closest('[hidden]') || b.hidden) return false;
  b.scrollIntoView({ block: 'center' }); r = b.getBoundingClientRect(); var x = r.left + r.width / 2, y = r.top + r.height / 2;
  function hit(dx, dy) { var e = document.elementFromPoint(x + dx, y + dy); return !!e && (e === b || b.contains(e)); }
  return (r.height < 44 && !(hit(0, -21) && hit(0, 21))) || (r.width < 44 && !(hit(-21, 0) && hit(21, 0)));
}).map(function (b) { var r = b.getBoundingClientRect(); return (b.dataset.act || b.id || b.className || b.tagName) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height); })"""
def craft():
    td = datetime.date.today(); S = {}
    for i in range(12):                                   # i = 0 is the oldest workout, 80 days ago; i = 11 was 3 days ago
        d = td - datetime.timedelta(days=3 + 7 * (11 - i)); ents = []
        def add(ex, name, sets): ents.append({'n': str(len(ents) + 1), 'ex': ex, 'name': name, 'note': '', 'sets': sets})
        add('pec-deck', 'Pec deck', [{'w': 40, 'r': 4 + i} for _ in range(12)])
        add('chest-supported-row', 'Chest-supported row', [{'w': 50, 'r': 10} for _ in range(3)])
        add('leg-extension', 'Leg extension', [{'w': 60, 'r': 14 if i < 8 else 20 - i} for _ in range(3)])
        add('seated-leg-curl', 'Seated leg curl', [{'w': 40, 'r': 12 + i % 2} for _ in range(3)])
        if i >= 10: add('cable-lateral-raise', 'Cable lateral raise', [{'w': 10, 'r': 2 + i} for _ in range(3)])
        if i <= 7: add('standing-calf-raise', 'Standing calf raise', [{'w': 80, 'r': 10} for _ in range(3)])
        t = int(time.mktime(d.timetuple())) * 1000 + 17 * 3600000
        S['c%02d' % i] = {'id': 'c%02d' % i, 'key': 'upperA', 'name': 'Upper A', 'date': d.isoformat(), 'startedAt': t, 'finishedAt': t + 3600000, 'dur': 3600, 'entries': ents, 'notes': '', 'updatedAt': t, 'v': 1}
    return {'sessions': S, 'body': {}, 'draft': None, 'draftAt': 0, 'dirty': {}, 'settings': {'setupDone': True}, 'ui': {'tab': 'progress', 'prog': 'lifts', 'tips': {'t': 1, 's': 1, 'b': 1}, 'recapSeen': '2099-01-01'}}
pct = lambda now, base: (now / base - 1) * 100
sp = lambda v: ('+' if round(v, 1) > 0 else '−' if round(v, 1) < 0 else '') + '%.1f%%' % abs(round(v, 1))
E = lambda w, r: w * (1 + r / 30)
PEC4 = pct(E(40, 13.5), E(40, 9.5)); PEC8 = pct(E(40, 11.5), E(40, 5.5)); LEG4 = pct(E(60, 10.5), E(60, 14)); LEG8 = pct(E(60, 12.25), E(60, 14))
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=os.path.join(ROOT, '..', 'dist', 'pwa'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8); errs = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=__import__('_env').CHROME, args=['--no-sandbox'])
        for scheme, w in (('light', 390), ('dark', 390), ('light', 320)):
            c = b.new_context(viewport={'width': w, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True, service_workers='block', color_scheme=scheme, locale='en-GB')
            c.add_init_script("if(!localStorage.getItem('workout-log-v1')) localStorage.setItem('workout-log-v1', %s)" % json.dumps(json.dumps(craft())))
            c.add_init_script("localStorage.setItem('hilo-backup-v1', JSON.stringify({ at: Date.now(), n: 9999, later: 0 }))")
            pg = c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto('http://127.0.0.1:%d/index.html' % PORT); pg.wait_for_timeout(700)
            tag = '%s-%d' % (scheme, w); wide = lambda: pg.evaluate("document.documentElement.scrollWidth") <= w
            js = lambda sel: (pg.evaluate("document.querySelector('%s').click()" % sel.replace("'", "\\'")), pg.wait_for_timeout(400))
            small = lambda: sorted(set(pg.evaluate(SMALL)))
            T = lambda sel: re.sub(r'\s+', ' ', pg.locator(sel).first.inner_text()).strip()
            A = lambda sel: [re.sub(r'\s+', ' ', t).strip() for t in pg.locator(sel).all_inner_texts()]
            shot = lambda n: (pg.evaluate("window.scrollTo(0, 0)"), pg.wait_for_timeout(1300), pg.screenshot(path=os.path.join(SH, 'LF-%s-%s.png' % (tag, n)), full_page=True))
            print('--- ' + tag)

            # ---- Lifts home: the answer first
            ok(T('.lsum .cap') == 'Last 4 weeks, compared with the 4 before' and T('.lsum h2') == 'Stronger on 1 of 5 lifts', 'the page opens on its answer: %s / %s' % (T('.lsum .cap'), T('.lsum h2')))
            ok(A('.lsum-leg span') == ['1 climbing', '1 holding', '1 stuck', '1 slipping', '1 new'], 'under it, how the five trained lifts split: %s' % A('.lsum-leg span'))
            segs = pg.evaluate("[].map.call(document.querySelectorAll('.lsum-bar i'), function (i) { return [i.className, Math.round(i.getBoundingClientRect().width)]; })")
            ok([s[0] for s in segs] == ['st-climb', 'st-hold', 'st-stuck', 'st-slip', 'st-new'] and max(s[1] for s in segs) - min(s[1] for s in segs) <= 1 and segs[0][1] > 30, 'and one bar with a stretch for each, as wide as its share: %s' % segs)
            ok(re.fullmatch(r'\d+ new bests? this month', T('.lsum-link')), 'the records of the month are one line that leads to Personal bests: %s' % T('.lsum-link'))
            ok(pg.locator('#bar .mbtn').count() == 1 and T('#bar .mbtn') == '4 weeks' and not pg.evaluate("document.getElementById('bar').hidden"), 'the period is in the page header: %s' % T('#bar .mbtn'))
            at = A('.arow .txt b'); asub = A('.arow .txt small')
            ok(at == ['Pec deck is ready to move up', 'Chest-supported row is stuck', 'Leg extension is slipping'], 'Worth your attention leads with the lift about to go up, then the stuck one, then the slipping one: %s' % at)
            ok(re.fullmatch(r'Hit 3 × 15 at 40 kg\. Next: [\d.]+ kg', asub[0]) and asub[1] == 'Flat for 11 sessions · 50 kg × 10' and asub[2] == 'Down %s in 4 weeks' % sp(LEG4)[1:], 'each with its number: %s' % asub)
            ok(T('[data-act="att-all"]') == 'Show all 4', 'three are shown and the rest is one tap away'); js('[data-act="att-all"]')
            ok(A('.arow .txt b')[3] == 'Quads are falling behind' and A('.arow .txt small')[3] == '3 sets a week, strength down %s' % sp(LEG4)[1:] and T('[data-act="att-all"]') == 'Show fewer', 'the fourth is the muscle group that is both under its sets and losing strength: %s' % A('.arow .txt small')[3])
            js('[data-act="att-all"]')
            rows = pg.evaluate("""[].map.call(document.querySelectorAll('.mrow'), function (r) { var c = r.querySelector('.stc'), f = r.querySelector('.bb-fill'), bd = r.querySelector('.bb-band'), bar = r.querySelector('.bbar');
              return [r.querySelector('.mr-a > b').textContent, c ? c.textContent : '', r.querySelector('.dlt').textContent, r.querySelector('.mr-b small').textContent, bar.classList.contains('under'),
                Math.round(f.getBoundingClientRect().width / bar.getBoundingClientRect().width * 24 * 2) / 2, Math.round(bd.getBoundingClientRect().left - bar.getBoundingClientRect().left) / bar.getBoundingClientRect().width * 24, r.querySelectorAll('.tsp path').length]; })""")
            want = [['Chest', 'Climbing', sp(PEC4), '12 sets a week', False], ['Back', 'Holding', '0.0%', '3 sets a week', True], ['Shoulders', 'New', '', '3 sets a week', True],
                    ['Quads', 'Slipping', sp(LEG4), '3 sets a week', True], ['Hamstrings', 'Holding', '0.0%', '3 sets a week', True], ['Calves', '', '', '0 sets a week', True]]
            ok([r[:5] for r in rows] == want, 'Muscles: every group with a lift, what it is doing, its change and its sets a week: %s' % [r[:4] for r in rows])
            ok([r[5] for r in rows] == [12, 3, 3, 3, 3, 0] and all(abs(r[6] - 10) < 0.6 for r in rows), 'the bar is that many sets long on a scale of 24, and the shaded band starts at 10: %s' % [r[5:7] for r in rows])
            ok(all(r[7] == 1 for r in rows[:5]), 'each trained group has its small line')
            ok(T('.bb-key') == 'Shaded band is your target of 10–20 sets a week' and T('[data-act="lift-all"]') == 'All 6 lifts', 'the band is explained once, and every lift is one button away')
            sm = small(); ok(not sm, 'every control takes a tap over 44 px: %s' % sm[:6]); ok(wide(), 'nothing sticks out sideways'); shot('home')

            # ---- the period
            js('#bar [data-act="lift-menu"]'); ok(A('.mlist [role="menuitemradio"]') == ['4 weeks', '8 weeks', '12 weeks'] and pg.locator('#bar .mbtn').get_attribute('aria-expanded') == 'true', 'the period opens a menu: 4, 8 or 12 weeks')
            js('.lsum h2'); ok(pg.locator('.mlist').count() == 0, 'a tap anywhere else closes it')
            js('#bar [data-act="lift-menu"]'); js('.mlist [data-v="8"]')
            ok(pg.evaluate(UI + ".liftPer") == 8 and T('.lsum .cap') == 'Last 8 weeks, compared with the 8 before' and T('#bar .mbtn') == '8 weeks', '8 weeks is kept and the page says so')
            ok(T('.lsum h2') == 'Stronger on 1 of 6 lifts' and A('.lsum-leg span') == ['1 climbing', '2 holding', '1 stuck', '1 slipping', '1 new'], 'over eight weeks the calf raise counts again, as holding: %s' % A('.lsum-leg span'))
            d8 = A('.mrow .dlt'); ok(d8[0] == sp(PEC8) and d8[3] == sp(LEG8), 'and the changes are worked out over eight weeks: chest %s, quads %s' % (d8[0], d8[3]))
            js('#bar [data-act="lift-menu"]'); js('.mlist [data-v="4"]')

            # ---- one muscle group
            js('.mrow[data-v="Chest"]')
            ok(pg.evaluate("document.getElementById('bar').hidden") and pg.evaluate("document.body.classList.contains('lv-deep')") and pg.locator('[data-act="prog"]').count() == 0, 'a muscle group is its own page: no app header and no section switch')
            ok(T('.lv-back') == 'Lifts' and T('.lv-head h2').lower() == 'chest' and T('.lv-top > .cap') == '1 lift · 12 hard sets a week' and T('.lv-bar .mbtn') == '4 weeks', 'its head: back to Lifts, the period, the name, lifts and sets')
            ok(T('.story .stc') == 'Climbing' and T('.story h2') == 'Chest strength is up %s' % sp(PEC4)[1:] and T('.story p') == 'Pec deck is driving it.', 'the story is a headline with a number and a reason: %s. %s' % (T('.story h2'), T('.story p')))
            ok(T('.ch-h') == 'Strength across the one lift' and re.fullmatch(r'Indexed: .+ = 100', A('.card .cap')[0]), 'the strength graph is an index that starts at 100')
            lab = pg.locator('[data-chart="gix"] svg').get_attribute('aria-label'); ok(lab.endswith('latest %.1f' % (E(40, 14.5) / E(40, 4) * 100)), 'and ends at the two-week average now over the first one: %s' % lab)
            nm = pg.locator('[data-chart="gix"] text.shade-t').all_text_contents(); ok(pg.locator('[data-chart="gix"] rect.shade').count() == 1 and nm == (['Last 4 weeks'] if w >= 390 else []), 'the compared weeks are shaded, and named where the name fits (not at 320 px): %s' % nm)
            ok(A('.card .cap')[1] == '12 on average, inside your 10–20 target (shaded)' and pg.locator('[data-chart="gsw"] .sc-bar').count() == 12 and pg.locator('[data-chart="gsw"] .sc-bar.under').count() == 0 and pg.locator('[data-chart="gsw"] .sc-band').count() == 1, 'Hard sets a week: twelve weeks of bars against the band, none under it')
            x = A('.xrow .txt > b'); ok(x == ['Pec deck'] and T('.xrow .stc') == 'Climbing' and T('.xrow .xr-m small') == '40 kg × 15' and re.fullmatch(r'Next: [\d.]+ kg × 10', T('.xrow .xr-n')) and T('.xrow .dlt') == sp(PEC4), 'its lift is a row with status, last best set, what is next and the change: %s' % T('.xrow'))
            sm = small(); ok(not sm, 'every control takes a tap over 44 px: %s' % sm[:6]); ok(wide(), 'nothing sticks out sideways'); shot('muscle')
            js('[data-act="lift-up"]'); js('.mrow[data-v="Back"]')
            ok(T('.story h2') == 'Back strength is level' and T('.story p') == 'Chest-supported row hasn\'t moved in 11 sessions. 3 sets a week is under your 10–20 target.', 'a group that stands still says which lift and that its sets are short: %s' % T('.story p'))
            ok(pg.locator('[data-chart="gsw"] .sc-bar.under').count() == 12 and A('.card .cap')[1] == '3 on average, under your 10–20 target (shaded)', 'and all its weeks are under the band')
            ok(T('.xrow .stc') == 'Stuck' and T('.xrow .xr-n') == '11 sessions flat. Try 45 kg × 12 for 2 weeks', 'the stuck lift carries what to try: %s' % T('.xrow .xr-n'))
            js('[data-act="lift-up"]')

            # ---- one exercise
            js('.mrow[data-v="Chest"]'); js('.xrow[data-ex="pec-deck"]')
            ok(T('.lv-back') == 'Chest' and T('.lv-head h2').lower() == 'pec deck' and pg.locator('.lift-nav').count() == 0, 'the exercise page leads back to its muscle group; a group of one has no arrows')
            ok(T('.xhead .cap').startswith('Last session · ') and T('.xh-big') == '40 kg × 15' and T('.xh-sets') == '12 sets of 15 reps' and T('.xh-st .stc') == 'Climbing' and T('.xh-st p') == '%s in 4 weeks' % sp(PEC4), 'the last session is the biggest thing on it, with status and change: %s, %s' % (T('.xh-big'), T('.xh-st p')))
            ok(re.fullmatch(r'Every set reached 15 reps\. Move up to [\d.]+ kg and build back from 10\.', T('.nextp p')), 'Next session says what to do: %s' % T('.nextp p'))
            ok(A('.rg-h') == ['10', '11', '12', '13', '14', '15'] and pg.locator('.rgrid i').count() == 30 and pg.locator('.rgrid i.on').count() == 30 and pg.locator('.rg-ok svg').count() == 5, 'and shows the reps of up to five sets against the range, with a tick on each that reached the top')
            ok(A('[data-act="lift-lens"]') == ['Strength', 'Weight', 'Reps', 'Volume'] and T('[data-act="lift-lens"][aria-pressed="true"]') == 'Strength', 'the graph has four lenses and opens on Strength')
            ok(T('.lens-h .num') == '60 kg' and T('.lens-h span') == 'estimated 1-rep max' and re.fullmatch(re.escape(sp(pct(E(40, 15), E(40, 4)))) + r' since \d+ \w+', T('.lens-d')) and 'Ticks under the line' in T('.lens-x'), 'Strength: the number, what it is, the change and one line of explanation: %s, %s' % (T('.lens-h .num'), T('.lens-d')))
            ok(pg.locator('[data-chart="exc"] svg').count() == 1 and pg.locator('[data-chart="exc"] rect.bar').count() == 0 and pg.locator('[data-act="lift-range"]').count() == 0, 'it is a line, and under three months of history there is no range switch')
            js('[data-act="lift-lens"][data-v="wt"]'); ok(pg.evaluate(UI + ".liftLens") == 'wt' and T('.lens-h .num') == '40 kg' and T('.lens-h span') == 'working weight' and T('.lens-d').startswith('No change since '), 'Weight: %s, %s' % (T('.lens-h .num'), T('.lens-d')))
            js('[data-act="lift-lens"][data-v="reps"]'); ok(T('.lens-h .num') == '180' and T('.lens-h span') == 'reps across 12 sets' and T('.lens-d') == '+12 vs last session' and pg.locator('[data-chart="exc"] rect.bar').count() == 12, 'Reps: the total of the session as bars: %s, %s' % (T('.lens-h .num'), T('.lens-d')))
            js('[data-act="lift-lens"][data-v="vol"]'); ok(T('.lens-h .num') == '7,200 kg' and T('.lens-h span') == 'lifted in the session' and T('.lens-d') == '+480 kg vs last session' and pg.locator('[data-chart="exc"] rect.bar').count() == 12, 'Volume: weight × reps as bars from zero: %s, %s' % (T('.lens-h .num'), T('.lens-d')))
            if w == 390 and scheme == 'light': shot('volume')
            js('[data-act="lift-lens"][data-v="str"]')
            ok(A('.bests3 span') == ['Heaviest', 'Best set', 'Biggest session'] and A('.bests3 b') == ['40 kg', '40 × 15', '7,200 kg'], 'Your bests: heaviest weight, best set, biggest session: %s' % A('.bests3 b'))
            ok(A('.bests3 .pill.hot') == ['+1 rep', '+480 kg'] and pg.locator('.bests3 .pill').count() == 2, 'a best of the last two weeks carries what it added, in the record colour: %s' % A('.bests3 .pill'))
            ok(pg.locator('.srow').count() == 5 and A('.srow b')[0] == '40 kg × 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15' and A('.srow .dtag') == ['+12 reps'] * 5, 'Recent sessions: the last five, each with what changed since the one before: %s' % A('.srow .dtag'))
            ok(T('[data-act="sess-all"]') == 'All 12 sessions', 'and a row that opens them all'); js('[data-act="sess-all"]')
            ok(pg.locator('.srow').count() == 12 and A('.srow .dtag')[-1] == 'First' and T('[data-act="sess-all"]') == 'Show the last 5', 'all twelve, the oldest marked as the first'); js('[data-act="sess-all"]')
            ok(pg.locator('.note').count() == 0, 'how the numbers are worked out stays closed until asked for'); js('[data-act="lift-info"]')
            ok('climbing from +1.75%' in T('.note') and 'weight × (1 + reps ÷ 30)' in T('.note'), 'the i button explains status and strength'); js('[data-act="lift-info"]')
            sm = small(); ok(not sm, 'every control takes a tap over 44 px: %s' % sm[:6]); ok(wide(), 'nothing sticks out sideways'); shot('exercise')
            js('[data-act="lift-up"]'); ok(T('.lv-head h2').lower() == 'chest', 'back goes to the muscle group'); js('[data-act="lift-up"]'); ok(pg.locator('.lsum').count() == 1, 'and from there to Lifts')

            # ---- from Worth your attention, and back
            js('.arow[data-ex="chest-supported-row"]')
            ok(T('.lv-head h2').lower() == 'chest-supported row' and T('.lv-back') == 'Lifts' and T('.xh-st .stc') == 'Stuck', 'a row of Worth your attention opens the lift, and its way back says Lifts')
            ok(T('.nextp p') == 'No better session in the last eleven. Try 45 kg × 12 for 2 weeks, then build back up.', 'a stuck lift is told what to try: %s' % T('.nextp p'))
            ok(A('.srow .dtag') == ['Same'] * 5, 'its sessions all read Same')
            js('[data-act="lift-up"]'); ok(pg.locator('.lsum').count() == 1, 'back returns to Lifts home')

            # ---- every lift on one board
            js('[data-act="lift-all"]')
            ok(T('.lv-head h2').lower() == 'all lifts' and T('.bd-ctl p') == ('6 lifts · strength change' if w >= 390 else '6 lifts') and T('.bd-ctl .mbtn') == 'Needs attention first', 'All lifts: every lift, the ones that need attention first')
            ok(A('.bd-h b') == ['Stuck or slipping', 'Holding', 'Climbing', 'New', 'Not trained in the last 4 weeks'] and A('.bd-h i') == ['2', '1', '1', '1', '1'], 'in groups with their counts: %s' % list(zip(A('.bd-h b'), A('.bd-h i'))))
            ok(A('.brow .txt b') == ['Leg extension', 'Chest-supported row', 'Seated leg curl', 'Pec deck', 'Cable lateral raise', 'Standing calf raise'] and A('.brow .dlt') == [sp(LEG4), '0.0%', '0.0%', sp(PEC4), 'new', '–'], 'worst first, each with its change: %s' % A('.brow .dlt'))
            ok(A('.brow .txt small')[0] == 'Quads · 60 kg × 9' and pg.locator('.brow .sti').count() == 6, 'and its muscle group, last best set and a status icon')
            js('.bd-ctl [data-act="lift-menu"]'); ok(A('.mlist [role="menuitemradio"]') == ['Needs attention first', 'Biggest change first', 'By muscle', 'A to Z'], 'the order is a menu of four'); js('.mlist [data-v="az"]')
            ok(pg.evaluate(UI + ".boardSort") == 'az' and A('.brow .txt b') == ['Cable lateral raise', 'Chest-supported row', 'Leg extension', 'Pec deck', 'Seated leg curl', 'Standing calf raise'] and pg.locator('.bd-h').count() == 0, 'A to Z is one list by name')
            js('.bd-ctl [data-act="lift-menu"]'); js('.mlist [data-v="mus"]'); ok(A('.bd-h b') == ['Chest', 'Back', 'Shoulders', 'Quads', 'Hamstrings', 'Calves'], 'By muscle groups them as the body does')
            js('.bd-ctl [data-act="lift-menu"]'); js('.mlist [data-v="chg"]'); ch = A('.brow .txt b'); ok(ch[0] == 'Pec deck' and ch[-1] == 'Standing calf raise' and ch.index('Leg extension') == 3, 'Biggest change first runs from the biggest gain to the biggest loss, lifts without a number last: %s' % ch)
            js('.bd-ctl [data-act="lift-menu"]'); js('.mlist [data-v="att"]')
            sm = small(); ok(not sm, 'every control takes a tap over 44 px: %s' % sm[:6]); ok(wide(), 'nothing sticks out sideways'); shot('board')

            # ---- a lift with under three sessions (four until 3 Dec 2026)
            js('.brow[data-ex="cable-lateral-raise"]')
            ok(T('.lv-back') == 'All lifts' and T('.xh-top .stc') == 'New lift' and T('.xh-big') == '10 kg × 13' and T('.xh-line') == '3 reps more than last time.', 'a new lift compares its two sessions in a sentence: %s' % T('.xh-line'))
            ok(pg.locator('.segs i').count() == 3 and pg.locator('.segs i.on').count() == 2 and T('.xhead > .cap') == '2 of 3 sessions logged. Your trend line starts after 3.', 'and shows how far it is from a trend: %s' % T('.xhead > .cap'))
            ok(pg.locator('.vs-set').count() == 3 and A('.vs-top b') == ['Set 1 · 10 kg', 'Set 2 · 10 kg', 'Set 3 · 10 kg'] and A('.vs-top .dtag') == ['+1 rep'] * 3 and A('.vs-bar b') == ['12', '13'] * 3, 'This session vs last: each set as two bars with the difference: %s' % A('.vs-top .dtag'))
            wd = pg.evaluate("[].map.call(document.querySelector('.vs-set').querySelectorAll('.vs-bar i'), function (i) { return i.getBoundingClientRect().width; })"); ok(abs(wd[0] / wd[1] - 12 / 13) < 0.02, 'the bars are as long as the reps: %s' % [round(x) for x in wd])
            ok(pg.locator('.nextp.solo').count() == 1 and pg.locator('[data-act="lift-lens"], [data-chart="exc"], .bests3, .srow').count() == 0, 'it has a Next session and no trend graph yet')
            sm = small(); ok(not sm, 'every control takes a tap over 44 px: %s' % sm[:6]); ok(wide(), 'nothing sticks out sideways'); shot('new')
            js('[data-act="lift-up"]'); ok(pg.locator('.bd-ctl').count() == 1, 'back returns to All lifts')
            js('.brow[data-ex="standing-calf-raise"]'); ok(T('.xh-st .stc') == 'Resting' and pg.locator('.xh-st p').count() == 0, 'a lift not trained in the period reads Resting and has no change'); js('[data-act="lift-up"]'); js('[data-act="lift-up"]')

            # ---- Personal bests moved behind the line on the summary
            js('[data-act="lift-pb"]'); ok(pg.locator('.pbweeks').count() == 1 and T('.lv-back') == 'Lifts' and pg.locator('.lsum').count() == 0, 'the line on the summary opens Personal bests on its own page')
            ok(wide(), 'nothing sticks out sideways'); js('[data-act="lift-up"]'); ok(pg.locator('.lsum').count() == 1, 'and back')

            # ---- Overview: which muscle groups are on target
            js('[data-act="prog"][data-v="overview"]')
            ok(A('[data-act="mus-win"]') == ['Last 7 days', '4-week average', 'On target'] and T('[data-act="mus-win"][aria-pressed="true"]') == 'Last 7 days', 'Hard sets per muscle has one switch of three; it opens on the sets as before')
            fit = pg.evaluate("[].every.call(document.querySelectorAll('[data-act=\"mus-win\"]'), function (b) { return b.scrollWidth <= b.clientWidth + 1; })"); ok(fit, 'the three names fit their buttons')
            js('[data-act="mus-win"][data-v="tgt"]')
            ok(pg.evaluate(UI + ".musWin") == 'tgt' and T('.tgt-h') == '1 of 10 muscle groups on target' and T('.tgt .cap') == 'Hard sets a week against your 10–20 target', 'On target counts the groups inside 10–20 sets a week: %s' % T('.tgt-h'))
            fig = pg.evaluate("document.querySelector('.mm.solo svg').innerHTML")
            ok('var(--bb-fill)' in fig and 'var(--st-under)' in fig and A('.tgt-key span') == ['In range', 'Under target', 'Not tracked'], 'the figure is coloured by in range and under target, with a key')
            names = A('.tgt-list .trow > b'); sets = A('.tgt-list .trow small')
            ok(T('.tgt-list .bd-h') == 'Under target 9' and names[:5] == ['Triceps', 'Glutes', 'Calves', 'Core', 'Biceps'] and set(names[5:]) == {'Back', 'Shoulders', 'Quads', 'Hamstrings'} and sets[:4] == ['0 sets'] * 4, 'the groups under target are listed, the furthest behind first: %s' % list(zip(names, sets)))
            ok(dict(zip(names, sets))['Biceps'] == '1.5 sets' and dict(zip(names, sets))['Shoulders'] == '3 sets', 'a set counts for a helping muscle by its share: biceps %s, shoulders %s' % (dict(zip(names, sets))['Biceps'], dict(zip(names, sets))['Shoulders']))
            ok(pg.locator('.tgt-list button.trow').count() == 5 and pg.locator('.tgt-list div.trow').count() == 4, 'a group with logged lifts opens its page; one without is only listed')
            sm = small(); ok(not sm, 'every control takes a tap over 44 px: %s' % sm[:6]); ok(wide(), 'nothing sticks out sideways')
            pg.evaluate("document.querySelector('.tgt').scrollIntoView({ block: 'start' })"); pg.wait_for_timeout(1300); pg.screenshot(path=os.path.join(SH, 'LF-%s-target.png' % tag))
            js('.tgt-list button.trow[data-v="Quads"]')
            ok(pg.evaluate(UI + ".prog") == 'lifts' and T('.lv-head h2').lower() == 'quads' and T('.story h2') == 'Quads strength is down %s' % sp(LEG4)[1:], 'a tap on Quads opens its page on Lifts: %s' % T('.story h2'))
            ok(T('.story p') == 'Leg extension is down %s. 3 sets a week is under your 10–20 target.' % sp(LEG4)[1:], 'where the story names the lift and the sets: %s' % T('.story p'))
            pg.reload(); pg.wait_for_timeout(700); ok(T('.lv-head h2').lower() == 'quads', 'the place is remembered after a reload')
            js('[data-act="lift-up"]'); js('[data-act="prog"][data-v="overview"]'); ok(pg.locator('.tgt').count() == 1, 'and so is On target')
            c.close()
        # ---- other kinds of lift: a pull-up with added weight (body weight 80 kg) and a hold
        td = datetime.date.today(); S = {}
        for i in range(4):
            d = (td - datetime.timedelta(days=3 + 7 * (3 - i))).isoformat()
            S['k%d' % i] = {'id': 'k%d' % i, 'key': 'upperB', 'name': 'Upper B', 'date': d, 'startedAt': 1, 'finishedAt': 2, 'dur': 1800, 'notes': '', 'updatedAt': 1, 'v': 1, 'entries': [
                {'n': '1', 'ex': 'pull-up', 'name': 'Pull-up', 'note': '', 'sets': [{'w': 10, 'r': 6 + i} for _ in range(3)]}, {'n': '2', 'ex': 'plank', 'name': 'Plank', 'note': '', 'sets': [{'w': 0, 'r': 30 + 5 * i} for _ in range(2)]}]}
        wd = (td - datetime.timedelta(days=5)).isoformat()
        st = {'sessions': S, 'body': {wd: {'date': wd, 'weight': 80}}, 'draft': None, 'draftAt': 0, 'dirty': {}, 'settings': {'setupDone': True}, 'ui': {'tab': 'progress', 'prog': 'lifts', 'liftAt': 'one', 'ex': 'pull-up', 'tips': {'t': 1, 's': 1, 'b': 1}, 'recapSeen': '2099-01-01'}}
        c = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True, service_workers='block', locale='en-GB')
        c.add_init_script("if(!localStorage.getItem('workout-log-v1')) localStorage.setItem('workout-log-v1', %s)" % json.dumps(json.dumps(st)))
        c.add_init_script("localStorage.setItem('hilo-backup-v1', JSON.stringify({ at: Date.now(), n: 9999, later: 0 }))")
        pg = c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto('http://127.0.0.1:%d/index.html' % PORT); pg.wait_for_timeout(700); print('--- other kinds')
        T = lambda sel: re.sub(r'\s+', ' ', pg.locator(sel).first.inner_text()).strip(); A = lambda sel: [re.sub(r'\s+', ' ', t).strip() for t in pg.locator(sel).all_inner_texts()]
        js = lambda sel: (pg.evaluate("document.querySelector('%s').click()" % sel.replace("'", "\\'")), pg.wait_for_timeout(400))
        ok(T('.xh-big') == '+10 kg × 9' and T('.xh-sets') == '3 sets of 9 reps' and T('.xh-st .stc') == 'Climbing' and T('.xh-st p') == '%s in 4 weeks' % sp(pct(90 * (1 + 8.5 / 30), 90 * (1 + 6.5 / 30))), 'a pull-up with +10 kg at 80 kg body weight: the later two sessions against the earlier two: %s' % T('.xh-st p'))
        ok(A('[data-act="lift-lens"]') == ['Strength', 'Weight', 'Reps'] and T('.lens-h .num') == '117 kg' and T('.lens-h span') == 'estimated 1-rep max, body weight included', 'its Strength is (80 + 10) × (1 + 9 ÷ 30): %s, %s' % (T('.lens-h .num'), T('.lens-h span')))
        js('[data-act="lift-lens"][data-v="wt"]'); ok(T('.lens-h .num') == '10 kg' and T('.lens-h span') == 'added weight', 'Weight is the added weight')
        ok(A('.bests3 span') == ['Heaviest', 'Best set', 'Biggest session'] and A('.bests3 b') == ['+10 kg', '+10 × 9', '27 reps'] and A('.bests3 .pill.hot') == ['+1 rep', '+3 reps'], 'its bests carry the added weight, and a gain in reps says reps: %s %s' % (A('.bests3 b'), A('.bests3 .pill.hot')))
        ok(A('.srow b')[0] == '+10 kg × 9, 9, 9' and pg.evaluate("document.querySelector('.srow b').getBoundingClientRect().height") < 30, 'a session with one added weight is one line: %s' % A('.srow b')[0])
        js('[data-act="lift-info"]'); ok('(body weight + added weight) × (1 + reps ÷ 30)' in T('.note'), 'and the i button says how it is worked out')
        pg.evaluate("(function () { var s = JSON.parse(localStorage.getItem('workout-log-v1')); s.ui.ex = 'plank'; s.ui.liftLens = 'str'; localStorage.setItem('workout-log-v1', JSON.stringify(s)); })()"); pg.reload(); pg.wait_for_timeout(700)
        ok(T('.xh-big') == '45 s' and A('[data-act="lift-lens"]') == ['Longest', 'Total'] and T('.lens-h .num') == '45 s' and T('.lens-h span') == 'longest hold' and pg.locator('.rgrid').count() == 0, 'a hold is measured in seconds: Longest and Total, no rep grid: %s' % T('.lens-h .num'))
        ok(A('.bests3 span') == ['Longest hold', 'Biggest session'] and A('.bests3 b') == ['45 s', '90 s'] and A('.bests3 .pill.hot') == ['+5 s', '+10 s'], 'its bests are the longest hold and the most time in a session: %s %s' % (A('.bests3 b'), A('.bests3 .pill.hot')))
        ok(A('.srow .dtag')[0] == '+5 s' and T('.sec-h span') == 'seconds vs the session before' or A('.sec-h span')[-1] == 'seconds vs the session before', 'and its sessions compare in seconds: %s' % A('.srow .dtag')[0])
        c.close()
        ok(not errs, 'no script errors: %s' % errs[:2])
        b.close()
finally:
    srv.terminate()
print('\n%d checks failed' % len(fails) if fails else '\nall lifts checks pass'); sys.exit(1 if fails else 0)
