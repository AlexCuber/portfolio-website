"""Eight additions of 23 Dec 2026: the pill says Paused; Return on the keyboard walks a set's fields and ticks it; the phone's
back gesture closes a sheet or steps back a page; a sheet is pulled down by its top; a tapped day in History shows its
workouts without the calendar leaving; a note that stays with an exercise; a drill or stretch swapped for another;
a workout shared as a picture and the log exported as spreadsheet files."""
import json, sys, os, subprocess, time, datetime, re, csv, io, struct, tempfile
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.abspath(__file__)); SH = os.path.join(ROOT, '..', 'shots'); PORT = 8823
PLAN = json.load(open(os.path.join(ROOT, '..', 'src', 'plan.json')))
exec('def seed' + open(os.path.join(ROOT, 'look.py')).read().split('def seed')[1].split('async def main')[0])
fails = []
def ok(c, m):
    print(('  ok   ' if c else '  FAIL ') + m)
    if not c: fails.append(m)
LS = "JSON.parse(localStorage.getItem('workout-log-v1'))"
HELP = """
window.q = function (s) { return document.querySelector(s); };
window.clk = function (s, i) { var e = document.querySelectorAll(s)[i || 0]; if (!e) throw new Error('no ' + s); e.click(); };
window.txt = function (s) { return [].map.call(document.querySelectorAll(s), function (e) { return e.textContent; }); };
"""
BAR = "(function(){var o={};['.wbar-min','.wbar-main','#wbar-clock','#wbar-state'].forEach(function(s){var r=q(s).getBoundingClientRect();o[s]=[Math.round(r.left*10)/10,Math.round(r.top*10)/10,Math.round(r.width*10)/10,Math.round(r.height*10)/10];});return o;})()"
HIST = "[history.length, !!(history.state && history.state.hd), location.hash]"
TMP = tempfile.mkdtemp()
def jpeg_size(b):
    """width and height from a JPEG's frame header"""
    i = 2
    while i < len(b) - 9:
        if b[i] != 0xFF: return None
        m = b[i + 1]; n = struct.unpack('>H', b[i + 2:i + 4])[0]
        if 0xC0 <= m <= 0xCF and m not in (0xC4, 0xC8, 0xCC): h, w = struct.unpack('>HH', b[i + 5:i + 9]); return w, h
        i += 2 + n
    return None

srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=os.path.join(ROOT, '..', 'dist', 'pwa'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
srv2 = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT + 1), '--bind', '127.0.0.1'], cwd=os.path.join(ROOT, '..', 'dist', 'artifact'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.9); errs = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=__import__('_env').CHROME, args=['--no-sandbox'])
        def page(st, w=390, h=844, init='', port=PORT):
            c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=True, is_mobile=True, service_workers='block', color_scheme='light', locale='en-GB', accept_downloads=True)
            c.add_init_script("if(!localStorage.getItem('workout-log-v1')) localStorage.setItem('workout-log-v1', %s)" % json.dumps(json.dumps(st)))
            pg = c.new_page(); pg.add_init_script(HELP + init); pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto('http://127.0.0.1:%d/index.html' % port); pg.wait_for_timeout(500); return c, pg
        def js(pg, code, wait=260): r = pg.evaluate(code); pg.wait_for_timeout(wait); return r
        def fresh(): st = seed(); st['settings'] = {'setupDone': True}; return st
        def start(pg, key='upperA'): js(pg, "clk('[data-act=\"pre\"][data-key=\"%s\"]')" % key); js(pg, "clk('#wbar-fin')", 500)
        def back(pg, wait=400): pg.go_back(); pg.wait_for_timeout(wait)
        def touch(pg, x, y0, y1, steps=6, hold=30, up=True):
            cdp = pg.context.new_cdp_session(pg)
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y0}]})
            for i in range(1, steps + 1):
                pg.wait_for_timeout(hold); cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y0 + (y1 - y0) * i / steps}]})
            if up: cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            return cdp

        # ---- 1. the pill's third state
        print('the pill says Paused')
        for w in (390, 320):
            c, pg = page(fresh(), w); start(pg); go = pg.evaluate(BAR)
            js(pg, "clk('#wbar-clock')", 400); s = pg.evaluate("(function(){var e=q('#wbar-state'),cs=getComputedStyle(e);return {t:e.textContent,c:e.className,fit:e.scrollWidth<=e.clientWidth,bg:cs.backgroundColor,sub:q('#wbar-sub').textContent};})()")
            ok(s['t'] == 'Paused' and 'wpause' in s['c'] and 'resting' not in s['c'] and s['fit'], '%d px: with the clock paused the pill says Paused and the word fits (%s)' % (w, s['c']))
            ok(pg.evaluate(BAR) == go, 'nothing in the bar has moved')
            ok(re.match(r'^\d+ of \d+ sets$', s['sub']) is not None, 'the line under the name keeps the set count: %s' % s['sub'])
            if w == 390:
                lime = pg.evaluate("(function(){var d=document.createElement('i');d.style.background='var(--lime)';document.body.appendChild(d);var c=getComputedStyle(d).backgroundColor;d.remove();return c;})()")
                ok(s['bg'] != lime, 'and it is not the lime of Go (%s)' % s['bg'])
                pg.screenshot(path=os.path.join(SH, 'X-paused.png'), clip={'x': 0, 'y': 0, 'width': 390, 'height': 110})
            js(pg, "clk('#wbar-clock')", 300); ok(pg.evaluate("[q('#wbar-state').textContent, q('#wbar-state').className]") == ['Go', 'wbar-state'], 'carrying on: Go again')
            js(pg, "clk('#view .set:not(.done) [data-act=\"tick\"]')", 500); ok(pg.evaluate("q('#wbar-state').textContent") == 'Rest', 'a ticked set: Rest')
            js(pg, "clk('#wbar-clock')", 400); ok(pg.evaluate("[q('#wbar-state').textContent, q('#rest').hidden]") == ['Paused', True] and pg.evaluate(BAR) == go, 'pausing during a rest: Paused, the countdown put away, nothing moved')
            js(pg, "clk('#view .set:not(.done) [data-act=\"tick\"]')", 500); ok(pg.evaluate("q('#wbar-state').textContent") == 'Rest' and pg.evaluate(LS + ".draft.pauseAt") is None, 'ticking the next set ends the pause')
            c.close()

        # ---- 2. Return on the keyboard
        print('Return on the keyboard')
        c, pg = page(fresh()); start(pg)
        hints = pg.evaluate("[q('#view .set input[data-f=\"w\"]').getAttribute('enterkeyhint'), q('#view .set input[data-f=\"r\"]').getAttribute('enterkeyhint')]")
        ok(hints == ['next', 'done'], 'the keyboard is told: Next on the weight, Done on the reps (%s)' % hints)
        u = pg.evaluate(LS + ".draft.items[0].u")
        pg.click('#w-%s-0' % u); pg.keyboard.type('62.5'); pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
        ok(pg.evaluate("document.activeElement.id") == 'r-%s-0' % u, 'Return in the weight goes to the reps of the same set')
        pg.keyboard.type('9'); pg.keyboard.press('Enter'); pg.wait_for_timeout(500)
        r0 = pg.evaluate(LS + ".draft.items[0].rows[0]")
        ok(r0['w'] == '62.5' and r0['r'] == '9' and r0['d'] is True and pg.evaluate("q('#wbar-state').textContent") == 'Rest', 'Return in the reps ticks the set with what was typed, and the rest starts')
        ok(pg.evaluate("document.activeElement.tagName") != 'INPUT', 'the keyboard is let go')
        pg.click('#r-%s-1' % u); pg.keyboard.press('Enter'); pg.wait_for_timeout(500); r1 = pg.evaluate(LS + ".draft.items[0].rows[1]")
        ok(r1['d'] is True and float(r1['r']) > 0 and float(r1['w']) > 0, 'Return in empty reps takes the grey numbers, as the tick does (%s x %s)' % (r1['w'], r1['r']))
        pg.click('#r-%s-1' % u); pg.keyboard.press('Enter'); pg.wait_for_timeout(300); ok(pg.evaluate(LS + ".draft.items[0].rows[1].d") is True, 'Return in a set that is ticked leaves it ticked')
        js(pg, "clk('[data-act=\"rest-skip\"]')", 300)
        # the warm-up row and the fields of a sheet
        js(pg, "clk('#x-%s [data-act=\"warm-one\"]')" % u, 300)
        pg.click('#x-%s .set.warm input[data-wf="w"]' % u); pg.keyboard.press('Control+A'); pg.keyboard.type('20'); pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
        ok(pg.evaluate("document.activeElement.dataset.wf") == 'r', 'in a warm-up row Return goes from weight to reps')
        pg.keyboard.press('Control+A'); pg.keyboard.type('8'); pg.keyboard.press('Enter'); pg.wait_for_timeout(400)
        wr = pg.evaluate(LS + ".draft.items[0].warm[0]"); ok(wr['w'] == '20' and wr['r'] == '8' and wr['d'] is True, 'and from the reps it ticks the warm-up set')
        c.close()
        today = datetime.date.today().isoformat(); st = fresh(); st['body'].pop(today, None)
        c, pg = page(st); js(pg, "clk('[data-key=\"out-run\"]')", 500); u = pg.evaluate(LS + ".draft.items[0].u")
        pg.click('#d-%s-0' % u); pg.keyboard.type('5.2'); pg.keyboard.press('Enter'); pg.wait_for_timeout(150); a1 = pg.evaluate("document.activeElement.id")
        pg.keyboard.type('27'); pg.keyboard.press('Enter'); pg.wait_for_timeout(150); a2 = pg.evaluate("document.activeElement.id")
        pg.keyboard.type('30'); pg.keyboard.press('Enter'); pg.wait_for_timeout(500); rr = pg.evaluate(LS + ".draft.items[0].rows[0]")
        ok(a1 == 'r-%s-0' % u and a2 == 's-%s-0' % u and rr['dist'] == '5.2' and rr['r'] == '27' and rr['sec'] == '30' and rr['d'] is True, 'a run: distance, minutes, seconds, then the tick')
        js(pg, "clk('[data-act=\"wmin\"]')", 400); js(pg, "clk('[data-act=\"weigh-open\"]')", 400); pg.keyboard.type('76.4'); pg.keyboard.press('Enter'); pg.wait_for_timeout(400)
        ok(pg.evaluate("q('#scrim').hidden") and pg.evaluate(LS + ".body['%s'].weight" % today) == 76.4, 'Return in the Log weight sheet saves the weight')
        c.close()

        # ---- 3. the phone's back gesture
        print('back closes a sheet or steps back one page')
        c, pg = page(fresh()); h0 = pg.evaluate(HIST)
        ok(h0[2] == '#log' and h0[1] is False, 'the first page carries its tab in the address (%s)' % h0[2])
        js(pg, "clk('[data-act=\"settings\"]')", 300); h1 = pg.evaluate(HIST); ok(h1[1] is True and h1[0] == h0[0] + 1, 'an open sheet adds one step to go back from')
        back(pg); ok(pg.evaluate("q('#scrim').hidden") and pg.evaluate(HIST)[1] is False and pg.evaluate(LS + ".ui.tab") == 'log', 'back closes the sheet and stays on the page')
        for i in range(6): js(pg, "clk('[data-act=\"settings\"]')", 120); js(pg, "clk('[data-act=\"sheet-x\"]')", 160)
        h2 = pg.evaluate(HIST); ok(h2[0] == h1[0] and h2[1] is False, 'closing by the button takes the step away again: six sheets later the history is no longer (%d)' % h2[0])
        js(pg, "clk('[data-act=\"settings\"]')", 200); js(pg, "clk('#sheet [data-act=\"theme\"][data-v=\"dark\"]')", 200); js(pg, "clk('#sheet [data-act=\"theme\"][data-v=\"light\"]')", 200)
        ok(pg.evaluate(HIST)[0] == h1[0], 'a sheet drawn again is still one step'); back(pg); ok(pg.evaluate("q('#scrim').hidden"), 'and one back closes it')
        js(pg, "clk('[data-act=\"plan-open\"]')", 300); ok(pg.evaluate("!!q('[data-act=\"plan-close\"]')") and pg.evaluate(HIST)[1], 'the plan page is a step')
        back(pg); ok(pg.evaluate("!q('[data-act=\"plan-close\"]') && !!q('[data-act=\"plan-open\"]')"), 'back from the plan returns to Train')
        js(pg, "window.scrollTo(0, 300)", 150); js(pg, "clk('[data-act=\"pre\"][data-key=\"lowerA\"]')", 300); js(pg, "clk('[data-act=\"prep-list\"]')", 300)
        back(pg); ok(pg.evaluate("q('#scrim').hidden && q('#wbar').classList.contains('pre')"), 'on a session page with a sheet open, back closes the sheet first')
        back(pg); ok(pg.evaluate("q('#wbar').hidden") and abs(pg.evaluate("window.scrollY") - 300) <= 2, 'then the session page, back to where Train was scrolled')
        # the editor: out without a word when nothing changed, with an undo when something did
        js(pg, "clk('[data-act=\"plan-open\"]')", 300); js(pg, "clk('[data-act=\"ed-open\"]')", 400)
        ok(pg.evaluate("!!q('#ed-name')"), 'the editor is open'); back(pg)
        ok(pg.evaluate("!q('#ed-name') && !!q('[data-act=\"plan-close\"]')") and pg.evaluate("q('#toast').hidden || q('#toast').textContent.indexOf('Undo') < 0"), 'back leaves an untouched editor without a word, to the plan')
        js(pg, "clk('[data-act=\"ed-open\"]')", 400); nm = pg.evaluate("q('#ed-name').value"); pg.fill('#ed-name', 'Upper A changed'); pg.wait_for_timeout(150); back(pg)
        ok(pg.evaluate("!q('#ed-name')") and 'Changes not saved' in pg.evaluate("q('#toast').textContent") and pg.evaluate("!!q('#toast [data-act=\"undo\"]')"), 'back from an editor with a change in it: "Changes not saved", with Undo')
        js(pg, "clk('#toast [data-act=\"undo\"]')", 400); ok(pg.evaluate("q('#ed-name') && q('#ed-name').value") == 'Upper A changed', 'Undo brings the editor back with the change (was "%s")' % nm)
        js(pg, "clk('[data-act=\"ed-cancel\"]')", 300); back(pg); ok(pg.evaluate("!!q('[data-act=\"plan-open\"]')"), 'and back from the plan to Train')
        # the running workout, Lifts, tabs
        start(pg); js(pg, "clk('#view .set:not(.done) [data-act=\"tick\"]')", 400); js(pg, "clk('[data-act=\"ex-menu\"]')", 300); back(pg)
        ok(pg.evaluate("q('#scrim').hidden && document.body.classList.contains('in-workout')"), 'in a workout back closes the open menu first')
        back(pg); ok(pg.evaluate("document.body.classList.contains('has-mini') && !document.body.classList.contains('in-workout')") and pg.evaluate(LS + ".draft.items[0].rows[0].d") is True, 'then it minimises the workout; nothing is lost')
        js(pg, "clk('#wmini')", 400); ok(pg.evaluate("document.body.classList.contains('in-workout')"), 'the workout opens again')
        js(pg, "clk('[data-tab=\"progress\"]')", 500); js(pg, "clk('[data-act=\"prog\"][data-v=\"lifts\"]')", 400); js(pg, "clk('[data-act=\"lift-all\"]')", 400); js(pg, "clk('#view [data-act=\"lift\"]')", 500)
        ok(pg.evaluate(LS + ".ui.liftAt") == 'one', 'Lifts: home, All lifts, one lift'); back(pg); a = pg.evaluate(LS + ".ui.liftAt"); back(pg); bb = pg.evaluate(LS + ".ui.liftAt")
        ok(a == 'all' and bb == '' and pg.evaluate(LS + ".ui.tab") == 'progress', 'back goes up one level at a time: All lifts, then Lifts home (%s, %s)' % (a, bb or 'home'))
        back(pg, 600); ok(pg.evaluate(LS + ".ui.tab") == 'log' and pg.evaluate("document.body.classList.contains('has-mini')"), 'at the first page of a tab, back returns to the tab before (Train, the workout still minimised)')
        js(pg, "clk('[data-tab=\"exercises\"]')", 500); js(pg, "clk('[data-tab=\"progress\"]')", 500); back(pg, 600); t1 = pg.evaluate(LS + ".ui.tab"); back(pg, 600); t2 = pg.evaluate(LS + ".ui.tab")
        ok(t1 == 'exercises' and t2 == 'log', 'tabs come back in the order they were visited (%s, %s)' % (t1, t2))
        # a reload in the middle of a workout
        js(pg, "clk('#wmini')", 400); pg.reload(); pg.wait_for_timeout(700); ok(pg.evaluate("document.body.classList.contains('in-workout')"), 'reloaded in a workout')
        js(pg, "clk('[data-act=\"ex-menu\"]')", 300); back(pg); s1 = pg.evaluate("q('#scrim').hidden && document.body.classList.contains('in-workout')"); back(pg)
        ok(s1 and pg.evaluate("document.body.classList.contains('has-mini')") and pg.evaluate(LS + ".draft") is not None, 'after a reload back still closes the menu, then minimises')
        js(pg, "clk('#wmini')", 400); pg.reload(); pg.wait_for_timeout(700); back(pg)
        ok(pg.evaluate("document.body.classList.contains('has-mini')") and pg.evaluate(LS + ".ui.tab") == 'log', 'and straight after a reload, before anything is touched, back minimises too')
        c.close()
        # a saved workout being edited is not left by a back gesture
        c, pg = page(fresh()); js(pg, "clk('[data-tab=\"exercises\"]')", 500); js(pg, "clk('.hcard .hc-head')", 300); js(pg, "clk('.hcard.open [data-act=\"open-session\"]')", 300); js(pg, "clk('#sheet [data-act=\"edit-session\"]')", 500)
        ok(pg.evaluate(LS + ".draft.editing") is True, 'editing a saved workout'); back(pg, 600)
        ok(pg.evaluate(LS + ".draft.editing") is True, 'back does not throw the edit away: it is still there (now on %s)' % pg.evaluate(LS + ".ui.tab"))
        c.close()
        # inside Claude the history is left alone
        c, pg = page(fresh(), port=PORT + 1); pg.wait_for_timeout(600); ha = pg.evaluate("history.length"); js(pg, "clk('[data-act=\"settings\"]')", 400)
        ok(pg.evaluate("history.length") == ha and pg.evaluate("history.state") is None and not pg.evaluate("q('#scrim').hidden"), 'the copy inside Claude adds nothing to the history when a sheet opens')
        ok(pg.evaluate("!q('#sheet [data-act=\"csv\"]')"), 'and has no spreadsheet button, as it has no backup-file button')
        c.close()

        # ---- 4. pulling a sheet down
        print('a sheet is pulled down by its top')
        c, pg = page(fresh()); js(pg, "clk('[data-act=\"settings\"]')", 500); top = pg.evaluate("q('#sheet').getBoundingClientRect().top")
        cdp = touch(pg, 195, top + 20, top + 80, up=False); mid = pg.evaluate("q('#sheet').style.transform")
        ok(mid == 'translateY(60px)', 'held by the handle, the sheet follows the finger (%s)' % mid)
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); pg.wait_for_timeout(500)
        ok(pg.evaluate("[q('#scrim').hidden, q('#sheet').style.transform]") == [False, ''], 'let go after a short, slow pull it goes back up')
        touch(pg, 195, top + 20, top + 190); pg.wait_for_timeout(500); ok(pg.evaluate("q('#scrim').hidden") and pg.evaluate(HIST)[1] is False, 'pulled further it closes, and the back step goes with it')
        js(pg, "clk('[data-act=\"settings\"]')", 500); ok(pg.evaluate("q('#sheet').style.transform") == '' and round(pg.evaluate("q('#sheet').getBoundingClientRect().top")) == round(top), 'the next sheet opens in its place')
        touch(pg, 195, top + 320, top + 520); pg.wait_for_timeout(300); ok(not pg.evaluate("q('#scrim').hidden") and pg.evaluate("q('#sheet').style.transform") == '', 'a pull that starts lower down does nothing')
        touch(pg, 195, top + 520, top + 220); pg.wait_for_timeout(400); st = pg.evaluate("q('#sheet').scrollTop"); ok(st > 100, 'the sheet scrolls as before (%d px)' % st)
        touch(pg, 195, top + 20, top + 60); pg.wait_for_timeout(400); ok(not pg.evaluate("q('#scrim').hidden"), 'a scrolled sheet is not closed from its top edge')
        js(pg, "q('#sheet').scrollTop = 0", 150); touch(pg, 195, top + 30, top + 90, steps=3, hold=15); pg.wait_for_timeout(500); ok(pg.evaluate("q('#scrim').hidden"), 'a quick flick down closes it')
        js(pg, "clk('[data-act=\"settings\"]')", 500); touch(pg, 195, top + 30, top + 31, steps=1); pg.wait_for_timeout(100)
        xb = pg.evaluate("(function(){var r=q('#sheet [data-act=\"sheet-x\"]').getBoundingClientRect();return [r.left+r.width/2, r.top+r.height/2];})()")
        cdp = touch(pg, xb[0], xb[1], xb[1] + 40, up=False); mv = pg.evaluate("q('#sheet').style.transform"); cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); pg.wait_for_timeout(300)
        ok(mv == '' and not pg.evaluate("q('#scrim').hidden"), 'a finger that slides on the Close button does not drag the sheet')
        pg.tap('#sheet [data-act="sheet-x"]'); pg.wait_for_timeout(300); ok(pg.evaluate("q('#scrim').hidden"), 'and Close is still a tap')
        c.close()

        # ---- 5. History: a tapped day
        print('a tapped day in History')
        c, pg = page(fresh()); js(pg, "clk('[data-tab=\"exercises\"]')", 600)
        M = "(function(){var c=q('.hist-grid').closest('.card').getBoundingClientRect(),f=q('#hist-list .hc-head b').getBoundingClientRect(),t=q('.tabs-in').getBoundingClientRect();return {cal:Math.round(c.top),calB:Math.round(c.bottom),first:Math.round(f.bottom),tabs:Math.round(t.top),y:Math.round(scrollY),h:q('.hist-h').textContent};})()"
        m0 = pg.evaluate(M); js(pg, "clk('.hist-grid .hd.on')", 900); m1 = pg.evaluate(M)
        ok(m1['y'] == m0['y'] and m1['cal'] == m0['cal'] and m1['h'] != m0['h'] and m1['first'] < m1['tabs'], 'tall screen: the day opens under the calendar and the page does not move (%s)' % m1['h'])
        c.close()
        for hgt in (620, 520):
            c, pg = page(fresh(), 390, hgt); js(pg, "clk('[data-tab=\"exercises\"]')", 600); js(pg, "clk('.hist-grid .hd.on')", 900); m = pg.evaluate(M)
            ok(m['cal'] >= 0 and m['y'] > 0, '%d px high: the page moves (%d px) and the top of the calendar stays on the screen (at %d)' % (hgt, m['y'], m['cal']))
            if hgt == 620: ok(m['first'] <= m['tabs'] + 1, 'and the name of the day\'s first workout is in sight above the tabs (%d against %d)' % (m['first'], m['tabs']))
            js(pg, "clk('.hist-grid .hd.on', 3)", 900); m2 = pg.evaluate(M)
            ok(m2['y'] == m['y'] and m2['h'] != m['h'], 'another day can be tapped straight away: the calendar has not gone anywhere')
            c.close()

        # ---- 6. the note that stays
        print('a note that stays with an exercise')
        c, pg = page(fresh()); start(pg); ex0 = pg.evaluate(LS + ".draft.items[0].ex")
        js(pg, "clk('[data-act=\"ex-menu\"]')", 300); ok('Pinned note' in pg.evaluate("txt('#sheet .menu button')"), 'the exercise menu has Pinned note')
        js(pg, "clk('#sheet [data-act=\"pin-open\"]')", 300); ok(pg.evaluate("[q('#sheet h2').textContent, document.activeElement.id, !!q('[data-act=\"pin-clear\"]')]") == ['Pinned note', 'pin-in', False], 'its sheet opens ready to type')
        pg.keyboard.type('  Seat 4,   pin 7 '); pg.keyboard.press('Enter'); pg.wait_for_timeout(400)
        ok(pg.evaluate("q('#scrim').hidden") and pg.evaluate("q('.pin-note span').textContent") == 'Seat 4, pin 7' and pg.evaluate(LS + ".settings.exNotes") == {ex0: 'Seat 4, pin 7'}, 'Return saves it, tidied, and it shows in the exercise\'s card')
        pg.screenshot(path=os.path.join(SH, 'X-pin.png'), clip={'x': 0, 'y': 60, 'width': 390, 'height': 420})
        js(pg, "clk('.thumb[data-act=\"open-ex\"]')", 300); ok('Pinned note' in pg.evaluate("txt('#sheet dt')") and 'Change note' in pg.evaluate("txt('#sheet .row .btn')"), 'How to do it shows the note and has Change note'); js(pg, "clk('[data-act=\"sheet-x\"]')", 300)
        # it is there in the next workout too
        js(pg, "window.scrollTo(0, 99999)", 200); js(pg, "clk('[data-act=\"discard\"]')", 500); start(pg)
        ok(pg.evaluate("q('.pin-note span') && q('.pin-note span').textContent") == 'Seat 4, pin 7', 'a new workout shows the same note')
        js(pg, "clk('.pin-note')", 300); ok(pg.evaluate("[q('#pin-in').value, !!q('[data-act=\"pin-clear\"]')]") == ['Seat 4, pin 7', True], 'tapping the note opens it to change, with Remove')
        pg.fill('#pin-in', 'x' * 200); js(pg, "clk('[data-act=\"pin-save\"]')", 400); ok(len(pg.evaluate(LS + ".settings.exNotes")[ex0]) == 140, 'a note is at most 140 characters')
        fit = pg.evaluate("(function(){var c=q('.card.exc.cur');return c.scrollWidth<=c.clientWidth && document.documentElement.scrollWidth<=innerWidth;})()"); ok(fit, 'a long note wraps inside the card')
        js(pg, "clk('[data-act=\"settings\"]')", 300); js(pg, "clk('[data-act=\"backup-show\"]')", 300); bk = json.loads(pg.evaluate("q('#backup-text').value"))
        ok(bk['settings'].get('exNotes', {}).get(ex0, '').startswith('xxx'), 'the note is in the backup')
        # restoring into a log that has workouts: notes it lacks come along, its own are kept
        bk['settings']['exNotes'] = {ex0: 'from the backup', 'lat-pulldown': 'Thigh pad 3'}; pg.fill('#backup-text', json.dumps(bk)); js(pg, "clk('[data-act=\"backup-restore\"]')", 600)
        en = pg.evaluate(LS + ".settings.exNotes"); ok(en.get('lat-pulldown') == 'Thigh pad 3' and en.get(ex0, '').startswith('xxx'), 'restoring a backup adds the notes this log lacks and keeps its own')
        js(pg, "clk('.pin-note')", 300); js(pg, "clk('[data-act=\"pin-clear\"]')", 400); ok(pg.evaluate("!q('#x-' + %s.draft.items[0].u + ' .pin-note')" % LS) and ex0 not in pg.evaluate(LS + ".settings.exNotes"), 'Remove takes the note away')
        c.close()

        # ---- 7. swapping a drill or a stretch
        print('a drill or stretch swapped for another')
        c, pg = page(fresh()); js(pg, "clk('[data-act=\"pre\"][data-key=\"upperA\"]')", 300); js(pg, "clk('[data-act=\"prep-list\"][data-k=\"w\"]')", 300)
        l0 = pg.evaluate("txt('#sheet .prep-row b')"); js(pg, "clk('#sheet .prep-row', 1)", 300)
        ok(pg.evaluate("txt('#sheet .btn.block')") == ['Swap for another'], 'a drill opened from a session\'s list has Swap for another (%s)' % l0[1])
        js(pg, "clk('[data-act=\"prep-skip\"]')", 400); l1 = pg.evaluate("txt('#sheet .prep-row b')"); tt = pg.evaluate("q('#toast').textContent")
        new = [x for x in l1 if x not in l0]
        ok(pg.evaluate("q('#sheet h2').textContent") == 'Warm-up' and l0[1] not in l1 and len(l1) == len(l0) and len(new) == 1 and ('Swapped for ' + new[0]) in tt, 'the list comes back with another drill in its place: %s for %s' % (new, l0[1]))
        ok(pg.evaluate(LS + ".settings.prepSkip") == {'arm-circles': 1}, 'the swap is remembered')
        js(pg, "clk('#toast [data-act=\"undo\"]')", 400); ok(pg.evaluate("txt('#sheet .prep-row b')") == l0 and pg.evaluate(LS + ".settings.prepSkip") == {}, 'Undo puts the drill back')
        js(pg, "clk('#sheet .prep-row', 0)", 300); ok(pg.evaluate("[q('#sheet h2').textContent, !!q('[data-act=\"prep-skip\"]')]") == ['Easy cardio', False], 'easy cardio cannot be swapped out')
        js(pg, "clk('[data-act=\"sheet-x\"]')", 300)
        # a stretch, from the card of a running workout
        js(pg, "clk('[data-act=\"prep-tog\"][data-k=\"s\"]')", 200); js(pg, "clk('#wbar-fin')", 500); js(pg, "window.scrollTo(0, 99999)", 200)
        s0 = pg.evaluate("txt('#prep-stretch .prep-row b')"); js(pg, "clk('#prep-stretch .prep-row')", 300); js(pg, "clk('[data-act=\"prep-skip\"]')", 400); s1 = pg.evaluate("txt('#prep-stretch .prep-row b')")
        ok(pg.evaluate("q('#scrim').hidden") and s0[0] not in s1 and len(s1) >= 1, 'a stretch swapped from the card of a workout: the sheet closes and the card has changed (%s out; now %s)' % (s0[0], ', '.join(s1)))
        skipped = list(pg.evaluate(LS + ".settings.prepSkip").keys())
        # the Mobility list knows, and brings it back
        js(pg, "clk('[data-act=\"wmin\"]')", 300); js(pg, "clk('[data-tab=\"exercises\"]')", 400); js(pg, "clk('[data-act=\"lib3\"][data-v=\"mobility\"]')", 400)
        out = pg.evaluate("[].map.call(document.querySelectorAll('.prep-row.skipped'), function (r) { return [r.dataset.id, r.querySelector('small').textContent]; })")
        ok(len(out) == 1 and out[0][0] == skipped[0] and out[0][1].endswith('left out'), 'Mobility marks the move as left out (%s)' % out)
        js(pg, "clk('.prep-row.skipped')", 300); ok(pg.evaluate("txt('#sheet .btn.block')") == ['Bring back'], 'its sheet has Bring back'); js(pg, "clk('[data-act=\"prep-skip\"]')", 400)
        ok(pg.evaluate("!q('.prep-row.skipped')") and pg.evaluate(LS + ".settings.prepSkip") == {} and 'is back' in pg.evaluate("q('#toast').textContent"), 'and it is back')
        js(pg, "clk('#wmini')", 400); js(pg, "window.scrollTo(0, 99999)", 200); ok(pg.evaluate("txt('#prep-stretch .prep-row b')") == s0, 'the workout\'s stretch card is as it was')
        c.close()
        c, pg = page(fresh()); js(pg, "clk('[data-tab=\"exercises\"]')", 400); js(pg, "clk('[data-act=\"lib3\"][data-v=\"mobility\"]')", 400); js(pg, "clk('.prep-row', 3)", 300)
        ok(pg.evaluate("txt('#sheet .btn.block')") == ['Leave out of workouts'], 'with no workout in sight the button says Leave out of workouts')
        c.close()

        # ---- 8. share and the spreadsheet
        print('a workout as a picture, the log as a spreadsheet')
        st = fresh(); s9 = sorted([s for s in st['sessions'].values() if len(s['entries']) >= 3], key=lambda s: s['date'])[-1]; s9['entries'][0]['note'] = 'He said "go", then left'; s9['notes'] = 'Line one\nline two'
        s9['entries'][1]['warm'] = [{'w': 10, 'r': 8}]; st['settings']['perSide'] = {s9['entries'][0]['ex']: True}
        c, pg = page(st); js(pg, "clk('[data-tab=\"exercises\"]')", 600); js(pg, "clk('.hcard .hc-head')", 300)
        row = pg.evaluate("[].map.call(document.querySelectorAll('.hcard.open .row .btn'), function (x) { var r = x.getBoundingClientRect(); return [x.textContent || x.getAttribute('aria-label'), Math.round(r.top), Math.round(r.right)]; })")
        ok(len(row) == 3 and 'Share' in row[2][0] and len(set(r[1] for r in row)) == 1 and row[2][2] <= 390 - 16, 'an open workout in History has a share button on the row of its buttons')
        with pg.expect_download() as dl: js(pg, "clk('.hcard.open [data-act=\"share\"]')", 600)
        f1 = os.path.join(TMP, 'a.jpg'); dl.value.save_as(f1); data = open(f1, 'rb').read(); dim = jpeg_size(data)
        ok(re.match(r'^hitit-\d{4}-\d\d-\d\d-[a-z0-9-]+\.jpg$', dl.value.suggested_filename) is not None and data[:3] == b'\xff\xd8\xff' and dim == (1080, 1350) and 60000 < len(data) < 600000, 'it saves a picture: %s, %s, %d KB' % (dl.value.suggested_filename, dim, len(data) // 1024))
        import base64
        px = pg.evaluate("""(async function (b64) { var im = new Image(); im.src = 'data:image/jpeg;base64,' + b64; await im.decode(); var c = document.createElement('canvas'); c.width = 1080; c.height = 1350; var x = c.getContext('2d'); x.drawImage(im, 0, 0);
            var d = x.getImageData(0, 0, 1080, 1350).data, dark = 0, hot = 0; for (var i = 0; i < d.length; i += 4) { if (d[i] < 60 && d[i + 1] < 90 && d[i + 2] < 90) dark++; if (d[i] > 225 && d[i + 1] > 85 && d[i + 1] < 130 && d[i + 2] < 75) hot++; }
            var e = x.getImageData(6, 6, 1, 1).data; return { dark: dark, hot: hot, corner: [e[0], e[1], e[2]] }; })""", base64.b64encode(data).decode())
        ok(px['dark'] > 25000 and min(px['corner']) > 200, 'the picture has the name, the numbers and the exercises drawn on a light ground (%d dark pixels)' % px['dark'])
        pg.screenshot(path=os.path.join(SH, 'X-histrow.png')); __import__('shutil').copy(f1, os.path.join(SH, 'X-share.jpg'))
        js(pg, "clk('.hcard.open [data-act=\"open-session\"]')", 300)
        hr = pg.evaluate("(function(){var s=q('#sheet .sheet-head [data-act=\"share\"]'),x=q('#sheet .sheet-head [data-act=\"sheet-x\"]');if(!s)return null;var a=s.getBoundingClientRect(),b=x.getBoundingClientRect();return [a.right<=b.left+1, Math.abs((a.top+a.bottom)/2-(b.top+b.bottom)/2)<4, a.width>=40];})()")
        ok(hr == [True, True, True], 'the saved workout\'s sheet has it in the heading, beside Close: %s' % hr)
        rowb = pg.evaluate("[].map.call(document.querySelectorAll('#sheet .row .btn'), function (x) { return Math.round(x.getBoundingClientRect().top); })"); ok(len(rowb) == 3 and len(set(rowb)) == 1, 'and Do this again, Edit, Delete stay on one line')
        js(pg, "clk('[data-act=\"sheet-x\"]')", 300)
        # the spreadsheet
        js(pg, "clk('[data-act=\"settings\"]')", 400); downs = []; pg.on('download', lambda d: downs.append(d)); js(pg, "clk('#sheet [data-act=\"csv\"]')", 2400)
        names = sorted(d.suggested_filename for d in downs); t = datetime.date.today().isoformat()
        ok(names == ['hitit-body-%s.csv' % t, 'hitit-sets-%s.csv' % t], 'Export spreadsheet saves two files: %s' % names)
        files = {}
        for d in downs: fp = os.path.join(TMP, d.suggested_filename); d.save_as(fp); files[d.suggested_filename[:10]] = open(fp, 'rb').read()
        raw = files.get('hitit-sets', b''); text = raw.decode('utf-8'); rows = list(csv.reader(io.StringIO(text.lstrip('\ufeff'), newline='')))
        want = sum(len(e['sets']) + len(e.get('warm', [])) for s in st['sessions'].values() for e in s['entries'])
        ok(raw[:3] == b'\xef\xbb\xbf' and '\r\n' in text and len(rows) == want + 1 and all(len(r) == len(rows[0]) for r in rows), 'the sets file has a heading and one row for every set, warm-ups too (%d rows, %d columns)' % (len(rows) - 1, len(rows[0])))
        hd = rows[0]; ok(hd[:9] == ['date', 'workout', 'exercise', 'muscle_group', 'set', 'warm_up', 'weight_kg', 'weight_per_side', 'reps'], 'its columns: %s' % ', '.join(hd))
        mine = [dict(zip(hd, r)) for r in rows[1:] if r[0] == s9['date'] and r[1] == s9['name']]; e0 = s9['entries'][0]; e1 = s9['entries'][1]
        a0 = [r for r in mine if r['exercise'] == e0['name']]; a1 = [r for r in mine if r['exercise'] == e1['name']]
        ok(len(a0) == len(e0['sets']) and float(a0[0]['weight_kg']) == e0['sets'][0]['w'] and int(a0[0]['reps']) == e0['sets'][0]['r'] and a0[0]['set'] == '1' and a0[0]['warm_up'] == '0' and a0[0]['weight_per_side'] == '1', 'a set is written as it was logged, with the per-side mark')
        ok(a0[0]['exercise_note'] == 'He said "go", then left' and a0[0]['workout_note'] == 'Line one\nline two' and a0[0]['workout_minutes'] == str(round(s9['dur'] / 60)), 'notes with commas, quotes and line breaks come through whole')
        ok(len(a1) == len(e1['sets']) + 1 and a1[0]['warm_up'] == '1' and float(a1[0]['weight_kg']) == 10 and a1[0]['reps'] == '8' and a1[1]['warm_up'] == '0' and a1[0]['weight_per_side'] == '0', 'a warm-up set is its own row, marked')
        rb = list(csv.reader(io.StringIO(files.get('hitit-body', b'').decode('utf-8').lstrip('\ufeff'), newline='')))
        ok(rb[0] == ['date', 'weight_kg', 'waist_cm', 'chest_cm', 'arm_cm', 'thigh_cm'] and len(rb) == len(st['body']) + 1 and float(rb[1][1]) == st['body'][rb[1][0]]['weight'], 'the body file has one row for every day measured (%d)' % (len(rb) - 1))
        ok('Two files' in pg.evaluate("q('#toast').textContent"), 'and says that there are two')
        c.close()
        # the share sheet of the phone, where there is one
        c, pg = page(fresh(), init="window.__sh = []; navigator.canShare = function (d) { return !!(d && d.files && d.files.length); }; navigator.share = function (d) { window.__sh.push({ n: d.files.length, name: d.files[0].name, type: d.files[0].type, size: d.files[0].size, keys: Object.keys(d).join() }); return Promise.resolve(); };")
        start(pg)
        for i in range(30):
            if not pg.evaluate("!!q('#view .set:not(.done) [data-act=\"tick\"]')"): break
            js(pg, "clk('#view .set:not(.done) [data-act=\"tick\"]')", 160)
        js(pg, "window.scrollTo(0, 99999)", 200); js(pg, "clk('#finish-btn')", 900)
        sb = pg.evaluate("txt('#sheet .btn.block')"); ok(sb[-2:] == ['Share', 'Done'], 'the finish summary has Share above Done')
        js(pg, "clk('#sheet [data-act=\"share\"]')", 500); sh = pg.evaluate("window.__sh")
        ok(len(sh) == 1 and sh[0]['type'] == 'image/jpeg' and sh[0]['name'].endswith('.jpg') and sh[0]['size'] > 60000 and not pg.evaluate("q('#scrim').hidden"), 'on a phone the picture goes to the share sheet, and the summary stays open (%s)' % (sh[0]['name'] if sh else sh))
        js(pg, "clk('#sheet [data-act=\"sheet-x\"]')", 300); js(pg, "clk('[data-act=\"settings\"]')", 300); js(pg, "clk('#sheet [data-act=\"csv\"]')", 500); sh = pg.evaluate("window.__sh")
        ok(len(sh) == 2 and sh[1]['n'] == 2 and sh[1]['type'] == 'text/csv', 'and the spreadsheet files go there together')
        # an iPhone saves a title that is shared with a file as a second file of its own (his report of 25 Dec): only files are handed over
        js(pg, "clk('#sheet [data-act=\"backup-save\"]')", 500); sh = pg.evaluate("window.__sh")
        ok(len(sh) == 3 and sh[2]['n'] == 1 and re.match(r'hitit-backup-\d{4}-\d\d-\d\d\.json$', sh[2]['name']) and 'Backup saved' in pg.evaluate("q('#toast').textContent"), 'a backup is one file (%s)' % (sh[2]['name'] if len(sh) > 2 else sh))
        ok([x['keys'] for x in sh] == ['files'] * len(sh), 'and nothing else goes with it, nor with the picture or the spreadsheet: no title, no text (%s)' % [x['keys'] for x in sh])
        c.close()
        st0 = {'sessions': {}, 'body': {}, 'draft': None, 'draftAt': 0, 'dirty': {}, 'ui': {'tab': 'log'}, 'settings': {'setupDone': True}}
        c, pg = page(st0); js(pg, "clk('[data-act=\"settings\"]')", 300); js(pg, "clk('#sheet [data-act=\"csv\"]')", 400); ok('Nothing to export yet' in pg.evaluate("q('#toast').textContent"), 'an empty log has nothing to export, and says so')
        c.close()
        # inside Claude the picture is shown to be saved by hand
        c, pg = page(fresh(), port=PORT + 1); pg.wait_for_timeout(600); js(pg, "clk('[data-tab=\"exercises\"]')", 600); js(pg, "clk('.hcard .hc-head')", 300); js(pg, "clk('.hcard.open [data-act=\"share\"]')", 700)
        im = pg.evaluate("(function(){var i=q('#sheet .share-img');return i?[i.src.slice(0,23), i.naturalWidth, i.naturalHeight, Math.round(i.getBoundingClientRect().width)]:null;})()")
        ok(im is not None and im[0] == 'data:image/jpeg;base64,' and im[1:3] == [1080, 1350] and im[3] > 300, 'inside Claude, where nothing can be saved or shared, the picture is shown in a sheet: %s' % im)
        c.close()
        b.close()
finally:
    srv.terminate(); srv2.terminate()
print('errors:', errs)
print('SOME FAILED: %d' % len(fails) if fails else 'extras: all passed')
sys.exit(1 if fails or errs else 0)
