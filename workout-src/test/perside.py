"""Weight is per side (8 Dec 2026). An exercise done with a dumbbell in each hand, or one side at a time, is marked once:
when it is created, in the session editor, or in its menu in a workout. From then on the weight typed is one side's and the
weight lifted counts double; targets, records and the graphs stay one side's."""
import json, sys, os, subprocess, time, datetime, re
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.abspath(__file__)); SH = os.path.join(ROOT, '..', 'shots'); PORT = 8812
fails = []
def ok(c, m):
    print(('  ok   ' if c else '  FAIL ') + m)
    if not c: fails.append(m)
LS = "JSON.parse(localStorage.getItem('workout-log-v1'))"
D = lambda n: (datetime.date.today() - datetime.timedelta(days=n)).isoformat()
IP = 'incline-dumbbell-press'
def state():
    S = {}
    for k in range(4):   # four Upper A workouts: incline dumbbell press 20 kg x 10, 10, 10 (600 kg one side) and pec deck 40 kg x 10 (400 kg)
        S['s%d' % k] = {'id': 's%d' % k, 'key': 'upperA', 'name': 'Upper A', 'date': D(2 + 7 * k), 'startedAt': 1, 'finishedAt': 2, 'dur': 3000, 'notes': '', 'updatedAt': 1, 'v': 1, 'entries': [
            {'n': '1', 'ex': IP, 'name': 'Incline dumbbell press', 'note': '', 'sets': [{'w': 20, 'r': 10} for _ in range(3)]}, {'n': '2', 'ex': 'pec-deck', 'name': 'Pec deck', 'note': '', 'sets': [{'w': 40, 'r': 10}]}]}
    return {'sessions': S, 'body': {}, 'draft': None, 'draftAt': 0, 'dirty': {}, 'settings': {'setupDone': True}, 'ui': {'tab': 'log', 'tips': {'t': 1, 's': 1, 'b': 1}, 'recapSeen': '2099-01-01'}}
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=os.path.join(ROOT, '..', 'dist', 'pwa'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8); errs = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=__import__('_env').CHROME, args=['--no-sandbox'])
        c = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True, service_workers='block', locale='en-GB')
        c.add_init_script("if(!localStorage.getItem('workout-log-v1')) localStorage.setItem('workout-log-v1', %s)" % json.dumps(json.dumps(state())))
        c.add_init_script("localStorage.setItem('hilo-backup-v1', JSON.stringify({ at: Date.now(), n: 9999, later: 0 }))")
        pg = c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto('http://127.0.0.1:%d/index.html' % PORT); pg.wait_for_timeout(700)
        js = lambda sel: (pg.evaluate("document.querySelector('%s').click()" % sel.replace("'", "\\'")), pg.wait_for_timeout(400))
        T = lambda sel: re.sub(r'\s+', ' ', pg.locator(sel).first.inner_text()).strip()
        hist = lambda: (pg.goto('http://127.0.0.1:%d/index.html#exercises' % PORT), pg.wait_for_timeout(500), re.sub(r'\s+', ' ', pg.locator('[data-act="hist-open"]').first.inner_text()))[2]
        h0 = hist(); ok('1 t lifted' in h0, 'before: a workout of 3 x 10 at 20 kg and 10 at 40 kg is 1,000 kg lifted: %s' % h0)

        # ---- in a workout: the menu of the exercise
        pg.goto('http://127.0.0.1:%d/index.html#log' % PORT); pg.wait_for_timeout(400); js('[data-act="pre"][data-key="upperA"]'); js('#wbar-fin')
        u = pg.evaluate(LS + ".draft.items.filter(function (x) { return x.ex === '%s'; })[0].u" % IP)
        if not pg.locator('#w-%s-0' % u).count(): js('[data-act="ex-open"][data-u="%s"]' % u)
        hd = lambda: pg.evaluate("[].map.call(document.getElementById('w-%s-0').closest('.exc').querySelectorAll('.set-cols span'), function (x) { return x.textContent.trim(); }).filter(Boolean)" % u)
        ok(hd()[1] == 'kg', 'the column over the weight says kg: %s' % hd())
        js('[data-act="ex-menu"][data-u="%s"]' % u); ok(pg.locator('#sheet [data-act="side-toggle"]').inner_text().strip() == 'Weight is per side · off', 'the menu of a weighted exercise has "Weight is per side", off to begin with')
        js('#sheet [data-act="side-toggle"]')
        ok(pg.evaluate(LS + ".settings.perSide")[IP] is True and hd()[1] == 'kg each', 'one tap turns it on, it is kept in settings, and the column now says "kg each": %s' % hd())
        tagc = lambda: pg.evaluate("(function () { var t = document.querySelector('#x-%s .side-tag'); return t ? [t.textContent, Math.round(parseFloat(getComputedStyle(t).fontSize))] : null; })()" % u)
        ok(tagc() == ['per side', 12], 'and a small grey "per side" follows the name of the exercise: %s' % tagc())
        tg = pg.locator('#w-%s-0' % u).get_attribute('placeholder'); ok(tg == '22', 'the target is still worked out on one side: 20 kg goes up one dumbbell step to 22, not to 44 (%s)' % tg)
        sm = pg.evaluate("(function () { var s = document.getElementById('w-%s-0').closest('.exc').querySelector('.set-cols'); return s.scrollWidth <= s.clientWidth + 1; })()" % u + ""); ok(sm, 'and the header still fits its row')
        pg.screenshot(path=os.path.join(SH, 'PS-workout.png'))
        js('[data-act="ex-menu"][data-u="%s"]' % u); ok(pg.locator('#sheet [data-act="side-toggle"]').inner_text().strip() == 'Weight is per side · on', 'the menu shows it is on'); js('[data-act="sheet-x"]')
        other = pg.evaluate(LS + ".draft.items[1].u"); js('[data-act="ex-open"][data-u="%s"]' % other); ok(tagc() == ['per side', 12] and pg.locator('.side-tag').count() == 1, 'folded to a line it still says so, and no other exercise does')
        js('[data-act="discard"]'); pg.wait_for_timeout(300)
        js('[data-act="pre"][data-key="upperA"]'); ok(pg.locator('.exc.pre .side-tag').count() == 1, 'the session shows it before starting too'); js('[data-act="pre-close"]')
        js('[data-act="plan-open"]'); ok(pg.locator('.pl-list .side-tag').count() >= 1 and pg.evaluate("document.documentElement.scrollWidth") <= 390, 'and so does the plan page'); pg.screenshot(path=os.path.join(SH, 'PS-plan.png')); js('[data-act="plan-close"]')

        # ---- what doubles and what does not
        h1 = hist(); ok('1.6 t lifted' in h1, 'the same workout now counts 2 x 600 + 400 = 1,600 kg, older workouts included: %s' % h1)
        pg.goto('http://127.0.0.1:%d/index.html#progress' % PORT); pg.wait_for_timeout(500)
        pg.evaluate("(function () { var s = %s; s.ui.tab = 'progress'; s.ui.prog = 'lifts'; s.ui.liftAt = 'one'; s.ui.ex = '%s'; s.ui.liftLens = 'vol'; localStorage.setItem('workout-log-v1', JSON.stringify(s)); })()" % (LS, IP)); pg.reload(); pg.wait_for_timeout(800)
        ok(T('.lens-h .num') == '1,200 kg' and T('.xh-big') == '20 kg × 10', 'on Lifts the Volume of a session is 1,200 kg, and the last session still reads 20 kg x 10: %s, %s' % (T('.lens-h .num'), T('.xh-big')))
        js('[data-act="lift-lens"][data-v="str"]'); ok(T('.lens-h .num') == '27 kg', 'Strength is still one side\'s: 20 x (1 + 10 / 30) = 27 kg (%s)' % T('.lens-h .num'))
        bests = pg.locator('.bests3 b').all_inner_texts(); ok(bests[:2] == ['20 kg', '20 × 10'] and bests[2] == '1,200 kg', 'Your bests: heaviest and best set per side, biggest session doubled: %s' % bests)

        # ---- the session editor
        pg.goto('http://127.0.0.1:%d/index.html#log' % PORT); pg.wait_for_timeout(400); js('[data-act="plan-open"]'); js('[data-act="ed-open"][data-key="upperA"]')
        sw = lambda ex: pg.locator('.ed-side [data-ex="%s"]' % ex).get_attribute('aria-checked')
        n_w = pg.locator('.ed-side').count(); ok(n_w >= 5 and sw(IP) == 'true' and sw('pec-deck') == 'false', 'the session editor has the switch under each weighted exercise (%d), on for the one just marked' % n_w)
        js('.ed-side [data-ex="pec-deck"]'); ok(sw('pec-deck') == 'true' and pg.evaluate(LS + ".settings.perSide")['pec-deck'] is True, 'a tap there turns it on for that exercise')
        js('.ed-side [data-ex="pec-deck"]'); ok(sw('pec-deck') == 'false' and 'pec-deck' not in pg.evaluate(LS + ".settings.perSide"), 'and off again')
        tall = pg.evaluate("[].every.call(document.querySelectorAll('.ed-side .switch'), function (b) { b.scrollIntoView({ block: 'center' }); var r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2 + 21), f = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2 - 21); return (e === b || b.contains(e)) && (f === b || b.contains(f)); })")
        ok(tall, 'each switch takes a tap 44 px high')
        nl = pg.locator('.ed-link').count(); n_it = pg.locator('.ed-item').count(); ok(nl == n_it - 1 and pg.locator('.ed-link b').first.inner_text() == 'Superset with the next exercise', 'every exercise but the last has a switch "Superset with the next exercise" (%d of %d)' % (nl, n_it))
        was = pg.locator('.ed-link .switch').first.get_attribute('aria-checked'); js('.ed-link .switch'); now_ = pg.locator('.ed-link .switch').first.get_attribute('aria-checked'); ok(was != now_ and (pg.locator('.ed-item.linked').count() >= 2) == (now_ == 'true') or pg.locator('.ed-item.linked').count() >= 2, 'a tap links it to the next one (%s to %s)' % (was, now_)); js('.ed-link .switch'); pg.screenshot(path=os.path.join(SH, 'PS-editor.png')); js('[data-act="ed-cancel"]')

        # ---- a new exercise of your own
        pg.goto('http://127.0.0.1:%d/index.html#exercises' % PORT); pg.wait_for_timeout(400); js('[data-act="lib3"][data-v="exercises"]'); js('[data-act="create-ex"]')
        ok(pg.locator('#cx-side').get_attribute('aria-checked') == 'false' and pg.locator('#cx-side-row').is_visible(), '"Your own exercise" has the switch "Weight is per side", off')
        pg.select_option('#cx-kind', 'T'); pg.wait_for_timeout(200); ok(not pg.locator('#cx-side-row').is_visible(), 'it goes away for an exercise logged in seconds')
        pg.select_option('#cx-kind', 'M'); pg.wait_for_timeout(200); pg.fill('#cx-name', 'Single-arm cable row'); js('#cx-side'); ok(pg.locator('#cx-side').get_attribute('aria-checked') == 'true', 'and comes back for weight and reps; a tap turns it on')
        pg.screenshot(path=os.path.join(SH, 'PS-create.png')); js('[data-act="cx-save"]')
        cid = pg.evaluate("Object.keys(%s.custom || {})[0]" % LS); ps = pg.evaluate(LS + ".settings.perSide")
        ok(cid and ps.get(cid) is True and ps.get(IP) is True, 'saving keeps it for the new exercise, beside the first one: %s' % sorted(ps))
        bk = pg.evaluate("(function () { var s = %s; return JSON.stringify(s.settings.perSide); })()" % LS); ok(IP in bk, 'it lives in settings, so the backup file carries it')
        ok(not errs, 'no script errors: %s' % errs[:2]); c.close(); b.close()
finally:
    srv.terminate()
print('\n%d checks failed' % len(fails) if fails else '\nall per-side checks pass'); sys.exit(1 if fails else 0)
