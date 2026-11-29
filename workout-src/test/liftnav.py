"""Lifts in three levels: a tile for each muscle, one muscle on one graph with its exercises as the legend,
and one exercise with arrows and a swipe that stay inside the muscle. Personal bests stay under the tiles."""
import json, sys, os, subprocess, time, datetime, re
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.abspath(__file__)); SH = os.path.join(ROOT, '..', 'shots'); PORT = 8801
PLAN = json.load(open(os.path.join(ROOT, '..', 'src', 'plan.json')))
exec('def seed' + open(os.path.join(ROOT, 'look.py')).read().split('def seed')[1].split('async def main')[0])
fails = []
def ok(c, m):
    print(('  ok   ' if c else '  FAIL ') + m)
    if not c: fails.append(m)
UI = "JSON.parse(localStorage.getItem('workout-log-v1')).ui"
ORDER = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'forearms', 'quads', 'hamstrings', 'glutes', 'calves', 'core']
# a control is too small when it is under 44 px and a tap 21 px from its middle lands on something else
SMALL = """[].filter.call(document.querySelectorAll('#view button, #view a, #view input, #view select'), function (b) {
  var r = b.getBoundingClientRect(); if (!r.width || b.disabled || b.closest('[hidden]') || b.hidden) return false;
  b.scrollIntoView({ block: 'center' }); r = b.getBoundingClientRect(); var x = r.left + r.width / 2, y = r.top + r.height / 2;
  function hit(dx, dy) { var e = document.elementFromPoint(x + dx, y + dy); return !!e && (e === b || b.contains(e)); }
  return (r.height < 44 && !(hit(0, -21) && hit(0, 21))) || (r.width < 44 && !(hit(-21, 0) && hit(21, 0)));
}).map(function (b) { var r = b.getBoundingClientRect(); return (b.dataset.act || b.id || b.className || b.tagName) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height); })"""
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=os.path.join(ROOT, '..', 'dist', 'pwa'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8); errs = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=__import__('_env').CHROME, args=['--no-sandbox'])
        for scheme, w in (('light', 390), ('dark', 390), ('light', 320)):
            st = seed(); st['settings'] = {'setupDone': True}; st['ui'] = dict(st.get('ui') or {}, prog='lifts')
            c = b.new_context(viewport={'width': w, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True, service_workers='block', color_scheme=scheme, locale='en-GB')
            c.add_init_script("if(!localStorage.getItem('workout-log-v1')) localStorage.setItem('workout-log-v1', %s)" % json.dumps(json.dumps(st)))
            pg = c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto('http://127.0.0.1:%d/index.html#progress' % PORT); pg.wait_for_timeout(700)
            tag = '%s-%d' % (scheme, w); wide = lambda: pg.evaluate("document.documentElement.scrollWidth") <= w
            js = lambda sel: (pg.evaluate("document.querySelector('%s').click()" % sel.replace("'", "\\'")), pg.wait_for_timeout(400))
            small = lambda: sorted(x for x in set(pg.evaluate(SMALL)) if not x.startswith('pb-week '))
            low = lambda sel: pg.locator(sel).first.inner_text().strip().lower()
            # ---- level one: every muscle
            if pg.evaluate(UI + ".prog") != 'lifts': js('[data-act="prog"][data-v="lifts"]')
            tiles = [t.lower() for t in pg.locator('.mgrid .mtile > b').all_inner_texts()]
            ok(len(tiles) >= 6 and tiles == [g for g in ORDER if g in tiles], '%s: Lifts opens on a tile for each muscle, in the library\'s order: %s' % (tag, tiles))
            ok(pg.locator('[data-act="prog"]').count() == 4 and pg.locator('.lv-back, .lift-nav, .seg [data-act="lift-mode"]').count() == 0, 'the section switch is there and nothing of one exercise is')
            ok(pg.locator('.lv-ctl').count() == 1 and pg.locator('.mbtn').inner_text().strip() == 'Top weight' and pg.locator('.lv-ctl [data-act="pick-lift"]').count() == 1, 'the settings are one row: what to measure and the search')
            tops = pg.evaluate("[].map.call(document.querySelector('.lv-ctl').children, function (e) { return Math.round(e.getBoundingClientRect().top + e.getBoundingClientRect().height / 2); })")
            ok(max(tops) - min(tops) <= 2, 'and it is one line: %s' % tops)
            subs = pg.locator('.mtile > small').all_inner_texts(); ok(all(re.fullmatch(r'\d+ exercises?|\d+ stalled', s) for s in subs) and pg.locator('.mtile .mspark').count() == len(tiles), 'each tile has a small graph and says how many exercises, or how many have stalled: %s' % subs)
            chg = pg.locator('.mtile > .chg').all_inner_texts(); ok(len(chg) >= 1 and all(re.fullmatch(r'[+−]?\d+%', x) for x in chg), 'and the average change of its exercises: %s' % chg)
            ok(pg.locator('.pbweeks').count() == 1 and pg.evaluate("document.querySelector('.pbweeks').getBoundingClientRect().top > document.querySelector('.mgrid').getBoundingClientRect().bottom"), 'Personal bests is still there, under the tiles')
            # new bests: a star and a count on the muscle tiles, the gain in Personal bests
            GAIN = r'\+[\d.,]+ (kg|lb|reps?|s|min)'
            nws = pg.locator('.mtile > .mnew').all_inner_texts(); fresh = pg.locator('.pb-new').count()
            ok(len(nws) >= 1 and all(re.fullmatch(r'\d+ new', x.strip()) for x in nws) and pg.locator('.mtile > .mnew svg').count() == len(nws), 'tiles with a new best carry a star and how many: %s' % nws)
            ok(sum(int(x.split()[0]) for x in nws) == fresh, 'and together they are the exercises under "New in the last two weeks": %d' % fresh)
            ok(pg.locator('.mtile:not(.hn) > .mnew').count() == 0 and pg.locator('.mtile.hn').count() == len(nws), 'a tile with none has no star')
            cards = pg.locator('.pb-new em').all_inner_texts(); ok(fresh >= 1 and all(re.fullmatch(GAIN + r' · \d+ \w+', x) for x in cards), 'each new record says what it added: %s' % cards[:4])
            sm = small(); ok(not sm, 'every control takes a tap over 44 px: %s' % sm[:6]); ok(wide(), 'nothing sticks out sideways')
            pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(1500); pg.screenshot(path=os.path.join(SH, 'LN-%s-home.png' % tag))
            # the measure is a menu
            js('[data-act="lift-menu"]'); ok(pg.locator('.mlist [role="menuitemradio"]').all_inner_texts() == ['Top weight', 'Est. 1RM', 'Total'] and pg.locator('.mbtn').get_attribute('aria-expanded') == 'true', 'the measure opens a menu of three')
            pg.screenshot(path=os.path.join(SH, 'LN-%s-menu.png' % tag))
            pg.evaluate("document.querySelector('#bar-title').click()"); pg.wait_for_timeout(200); ok(pg.locator('.mlist').count() == 0, 'a tap anywhere else closes it')
            js('[data-act="lift-menu"]'); js('.mlist [data-v="tot"]'); ok(pg.evaluate(UI + ".liftMode") == 'tot' and pg.locator('.mbtn').inner_text().strip() == 'Total' and pg.locator('.mlist').count() == 0, 'choosing Total closes it and is kept')
            js('[data-act="lift-menu"]'); js('.mlist [data-v="max"]')
            # personal bests, as before
            total = pg.evaluate("Object.keys(Object.values(JSON.parse(localStorage.getItem('workout-log-v1')).sessions).reduce(function (a, s) { (s.entries || []).forEach(function (e) { if (e.sets && e.sets.length) a[e.ex] = 1; }); return a; }, {})).length")
            ok(pg.locator('.pbweeks .pbw').count() == 8 and re.match(r'\d+ records? in the last four weeks', pg.inner_text('.pb-head').replace('\n', ' ')), 'records over eight weeks with a headline: %s' % pg.inner_text('.pb-head').replace('\n', ' '))
            hd = pg.locator('.pb-h').first.inner_text(); ok(hd == 'New in the last two weeks', 'the newest records come first: %d cards' % pg.locator('.pb-new').count())
            wk = pg.locator('.pbw:not(.none)').first
            if wk.count():
                n_w = int(wk.locator('b').inner_text()); wk.click(); pg.wait_for_timeout(300)
                ok(pg.locator('.pb-h').first.inner_text().startswith('Week of') and 1 <= pg.locator('.pb-new').count() <= n_w, 'tapping a week shows what was beaten that week: %s, %d cards for %d records' % (pg.locator('.pb-h').first.inner_text(), pg.locator('.pb-new').count(), n_w))
                pg.locator('.pbw[aria-pressed="true"]').click(); pg.wait_for_timeout(300); ok(pg.locator('.pb-h').first.inner_text() == 'New in the last two weeks', 'tapping it again goes back')
            nt = pg.locator('.pb-tile').count(); ok(1 <= nt <= 6, 'six tiles at most to begin with: %d' % nt)
            bd = pg.locator('.pb-tile .pb-badge').all_inner_texts(); ok(len(bd) >= 1 and all(re.fullmatch(GAIN, x) for x in bd) and 'New' not in bd, 'the orange pill on a tile is the gain, not "New": %s' % bd)
            clash = pg.evaluate("[...document.querySelectorAll('.pb-top')].filter(function (t) { var a = t.querySelector('b').getBoundingClientRect(), p = t.querySelector('.pb-badge').getBoundingClientRect(); return p.top < a.bottom - 4 && p.left < a.right; }).length")
            ok(clash == 0, 'and it never sits on the number')
            if pg.locator('[data-act="pb-all"]').count():
                js('[data-act="pb-all"]'); ok(pg.locator('.pb-tile').count() == total, 'Show all lists every exercise: %d of %d' % (pg.locator('.pb-tile').count(), total)); js('[data-act="pb-all"]')
            js('[data-act="pb-sort"][data-v="top"]')
            ws = [float(x.split('kg')[0]) for x in pg.locator('.pb-tile b').all_inner_texts() if 'kg' in x]; ok(ws == sorted(ws, reverse=True) and len(ws) > 1, 'Heaviest sorts by weight: %s' % ws)
            js('[data-act="pb-sort"][data-v="gain"]'); ok('%' in pg.locator('.pb-tile em').first.inner_text(), 'Biggest gain shows the gain: %s' % pg.locator('.pb-tile em').first.inner_text())
            g1 = pg.locator('[data-act="pb-grp"]').nth(1); gname = g1.inner_text(); g1.click(); pg.wait_for_timeout(300)
            ok(pg.locator('[data-act="pb-grp"][aria-pressed="true"]').inner_text() == gname and pg.locator('.pb-tile').count() >= 1 and pg.evaluate(UI + ".liftAt") in (None, ''), 'a muscle chip filters the best tiles and does not leave the page: %s, %d' % (gname, pg.locator('.pb-tile').count()))
            pg.evaluate("document.querySelector('.pb-head').scrollIntoView({block:'start'}); window.scrollBy(0, -110)"); pg.wait_for_timeout(600); pg.screenshot(path=os.path.join(SH, 'LN-%s-bests.png' % tag))
            pg.locator('[data-act="pb-grp"]').first.click(); js('[data-act="pb-sort"][data-v="new"]')
            # ---- level two: one muscle
            g = tiles[0]; nrow = pg.locator('.mtile').first.locator('small').inner_text(); m0 = pg.locator('.mtile').first.locator('.mnew'); new0 = int(m0.inner_text().split()[0]) if m0.count() else 0; js('.mgrid .mtile')
            ok(pg.evaluate(UI + ".liftAt") == 'mus' and low('.lv-head h2') == g and pg.evaluate("window.scrollY") == 0, 'tapping a tile opens that muscle at the top of the page: %s' % low('.lv-head h2'))
            ok(pg.locator('[data-act="prog"]').count() == 0 and low('.lv-back') == 'lifts' and pg.locator('.pbweeks').count() == 0, 'the way back replaces the section switch, and Personal bests stays on the first level')
            rows = pg.locator('.lrow .txt b').all_inner_texts(); ok(len(rows) >= 1 and (not nrow.endswith('exercises') or int(nrow.split()[0]) == len(rows)), 'its exercises are listed: %s' % rows)
            dots = lambda: pg.locator('.chart[data-chart="mus"] .mdot').count()
            ok(dots() == min(4, len(rows)), 'up to four of them are drawn, one end dot each: %d' % dots())
            cols = pg.evaluate("[...document.querySelectorAll('.chart[data-chart=\"mus\"] .mdot')].map(e => getComputedStyle(e).fill)"); ok(len(set(cols)) == len(cols), 'each line has its own colour: %s' % cols)
            leg = pg.evaluate("[...document.querySelectorAll('.lrow > i:not(.off)')].map(e => getComputedStyle(e).backgroundColor)"); ok(leg == cols, 'the list is the legend: the dots carry the line colours')
            ends = pg.locator('.chart[data-chart="mus"] text.val').all_text_contents(); ok(len(ends) >= 1 and all(re.fullmatch(r'[+−]?\d+%', x) for x in ends), 'the lines are the change in percent, so light and heavy lifts share the graph: %s' % ends)
            ys = sorted(pg.evaluate("[...document.querySelectorAll('.chart[data-chart=\"mus\"] text.val')].map(e => +e.getAttribute('y'))")); ok(all(b2 - a2 >= 13.9 for a2, b2 in zip(ys, ys[1:])), 'the numbers do not sit on top of each other: %s' % ys)
            ok(pg.locator('.lv-cap').inner_text().startswith('Change in top weight since '), 'the graph says what it shows: %s' % pg.locator('.lv-cap').inner_text())
            ok(pg.locator('.lrow .rnew').count() == new0, 'the exercises with a new best have the star in the list: %d of %d' % (pg.locator('.lrow .rnew').count(), new0))
            sub = pg.locator('.lrow .txt small').all_inner_texts(); ok(all(re.search(r'^[\d.,K]+ \w+, \d+ \w+$|^No better set in \d+ sessions$', s) for s in sub), 'each row has its latest value and date, or says it has stalled: %s' % sub)
            ok(pg.locator('.note').count() == 0, 'no explanation until asked'); js('[data-act="lift-info"]'); ok('One line per exercise' in pg.locator('.note').inner_text(), 'the info button explains the graph'); js('[data-act="lift-info"]')
            cb = pg.locator('.chart[data-chart="mus"] svg').bounding_box(); pg.touchscreen.tap(cb['x'] + cb['width'] * 0.6, cb['y'] + cb['height'] / 2); pg.wait_for_timeout(250)
            ok(pg.locator('#mus-t').is_visible() and pg.locator('#mus-t .trow').count() >= 1, 'tapping the graph shows that day for each exercise: %s' % pg.inner_text('#mus-t').replace('\n', ' | ')[:90])
            js('[data-act="lift-menu"]'); js('.mlist [data-v="e1rm"]'); ok(pg.evaluate(UI + ".liftMode") == 'e1rm' and pg.locator('.lv-cap').inner_text().startswith('Change in est. 1RM since ') and dots() == min(4, len(rows)), 'the same menu works here and redraws the lines')
            js('[data-act="lift-menu"]'); js('.mlist [data-v="max"]')
            sm = small(); ok(not sm, 'every control takes a tap over 44 px: %s' % sm[:6]); ok(wide(), 'nothing sticks out sideways')
            pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(1700); pg.screenshot(path=os.path.join(SH, 'LN-%s-mus.png' % tag))
            # ---- level three: one exercise
            pick = min(1, len(rows) - 1); js('.lrow:nth-child(%d)' % (pick + 1))
            name = lambda: low('.lv-head h2'); count = lambda: pg.inner_text('.lift-nav small').strip()
            ok(pg.evaluate(UI + ".liftAt") == 'one' and name() == rows[pick].lower() and low('.lv-back') == g and pg.evaluate("window.scrollY") == 0, 'tapping a row opens that exercise, with the muscle as the way back: %s' % name())
            n = len(rows); n0 = name(); ok(count() == '%d of %d' % (pick + 1, n), 'the count is inside the muscle: %s' % count())
            seen = [n0]
            for k in range(n - 1): js('.lift-nav [data-step="1"]'); seen.append(name())
            ok(sorted(seen) == sorted(r.lower() for r in rows), 'the right arrow steps through the muscle\'s exercises and no others: %s' % seen)
            js('.lift-nav [data-step="1"]'); ok(name() == n0 and count() == '%d of %d' % (pick + 1, n), 'and wraps round to where it started')
            js('.lift-nav [data-step="1"]'); n1 = name(); js('.lift-nav [data-step="-1"]'); ok(name() == n0, 'the left arrow goes back')
            ok(pg.locator('.chart[data-chart="exc"] svg').count() == 1, 'and its graph is drawn')
            box = pg.locator('.chart[data-chart="exc"]').bounding_box(); y = box['y'] + box['height'] / 2
            def swipe(x1, x2, dy=0):
                pg.evaluate("""([x1,x2,y,dy]) => { const el = document.querySelector('.chart[data-chart="exc"] svg'); const o = {bubbles:true, pointerType:'touch', pointerId:7, isPrimary:true};
                  el.dispatchEvent(new PointerEvent('pointerdown', Object.assign({clientX:x1, clientY:y}, o))); el.dispatchEvent(new PointerEvent('pointermove', Object.assign({clientX:(x1+x2)/2, clientY:y+dy/2}, o)));
                  document.querySelector('.chart[data-chart="exc"] svg').dispatchEvent(new PointerEvent('pointerup', Object.assign({clientX:x2, clientY:y+dy}, o))); }""", [x1, x2, y, dy]); pg.wait_for_timeout(400)
            swipe(box['x'] + box['width'] - 30, box['x'] + 40); ok(name() == n1, 'a swipe to the left goes to the next exercise: %s' % name())
            swipe(box['x'] + 40, box['x'] + box['width'] - 30); ok(name() == n0, 'a swipe to the right goes back')
            swipe(box['x'] + 100, box['x'] + 120); ok(name() == n0, 'a tap or a short drag does not switch')
            swipe(box['x'] + 200, box['x'] + 130, 160); ok(name() == n0, 'a mostly vertical drag does not switch')
            seg = pg.locator('#view .seg [data-act="lift-mode"]'); ok(seg.count() in (2, 3) and pg.locator('#view .seg [data-act="lift-mode"][aria-pressed="true"]').count() == 1, 'the measures are one switch above the graph, one chosen: %s' % seg.all_inner_texts())
            now = pg.locator('.lnow > b').inner_text().replace('\n', ' '); ok(re.fullmatch(r'[\d.,K]+ ?\w+', now), 'one large number, the latest workout: %s' % now)
            side = pg.locator('.lnow > span').inner_text().replace('\n', ' | '); ok(re.search(r'Personal best|Best [\d.,K]+ \w+, \d+ \w+', side) and re.search(r'[+−]?\d+% since \d+ \w+', side), 'beside it the best and the change: %s' % side)
            ok(pg.locator('.chart[data-chart="exc"] .bestdot').count() == 1 and pg.locator('.chart[data-chart="exc"] .bestline').count() == 1, 'the best is marked on the graph')
            ok(pg.locator('.opt-row [data-act="lift-sets"]').count() == 1, 'All sets is still there, as a pill under the graph')
            d0 = pg.locator('.chart[data-chart="exc"] .dot3').count(); js('.opt-row [data-act="lift-sets"]')
            ok(pg.locator('.opt-row [data-act="lift-sets"]').get_attribute('aria-pressed') == 'true' and pg.locator('.chart[data-chart="exc"] .dot3').count() >= d0, 'and it turns on')
            js('.opt-row [data-act="lift-sets"]')
            rec = pg.locator('.lrec:not(.prs) li').count(); ok(1 <= rec <= 3 and pg.locator('.lrec:not(.prs) li span').first.inner_text() == pg.evaluate("document.querySelector('[data-chart=\"exc\"] svg').lastElementChild.textContent"), 'the last workouts are listed under the graph, newest first: %d' % rec)
            # the records of this exercise: ringed on the graph, listed with what each added, before Recent workouts
            prs = pg.locator('.lrec.prs li'); ok(1 <= prs.count() <= 4, 'its records are listed, four at most to begin with: %d' % prs.count())
            ok(all(re.fullmatch(GAIN, x) for x in pg.locator('.lrec.prs li .pill').all_inner_texts()) and pg.locator('.lrec.prs li .pill').count() == prs.count(), 'each with the gain in the orange pill: %s' % pg.locator('.lrec.prs li').first.inner_text().replace('\n', ' | '))
            heads = [h.lower() for h in pg.locator('#view .card h3').all_inner_texts()]; ok(heads == ['records', 'recent workouts'], 'Records comes first, Recent workouts after it: %s' % heads)
            rd = pg.locator('.chart[data-chart="exc"] .recdot').count(); ok(rd >= 1, 'the workouts that set a record are ringed on the graph: %d' % rd)
            if pg.locator('[data-act="rec-all"]').count():
                alln = int(pg.locator('[data-act="rec-all"]').inner_text().split()[-1]); js('[data-act="rec-all"]'); ok(pg.locator('.lrec.prs li').count() == alln and alln > 4, 'Show all lists every record: %d' % alln); js('[data-act="rec-all"]')
            sm = small(); ok(not sm, 'every control takes a tap over 44 px: %s' % sm[:6]); ok(wide(), 'nothing sticks out sideways')
            pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(1700); pg.screenshot(path=os.path.join(SH, 'LN-%s-one.png' % tag))
            js('#view .seg [data-act="lift-mode"][data-v="tot"]')
            nb = pg.locator('.chart[data-chart="exc"] rect.bar').count(); ok(nb >= 1 and pg.locator('.chart[data-chart="exc"] path.ln').count() == 0, 'Total is drawn as one column per workout: %d' % nb)
            ok(pg.locator('.opt-row [data-act="lift-sets"]').count() == 0 and pg.locator('.chart[data-chart="exc"] .recdot').count() == 0, 'All sets and the record rings step aside while Total is shown')
            bx = pg.locator('.chart[data-chart="exc"] svg').bounding_box(); pg.touchscreen.tap(bx['x'] + bx['width'] * 0.5, bx['y'] + bx['height'] / 2); pg.wait_for_timeout(250)
            ok('Total' in pg.inner_text('#exc-t'), 'tapping a column shows the sets and the total: %s' % pg.inner_text('#exc-t').replace('\n', ' | ')[:80])
            pg.wait_for_timeout(1700); pg.screenshot(path=os.path.join(SH, 'LN-%s-one-tot.png' % tag))
            js('#view [data-act="lift-pct"]')
            ok(pg.locator('.chart[data-chart="exc"] rect.bar').count() == 0 and pg.locator('.chart[data-chart="exc"] text.val').first.text_content().endswith('%'), 'with % on it becomes a line of the change since the start')
            js('#view [data-act="lift-pct"]'); js('#view .seg [data-act="lift-mode"][data-v="max"]')
            ok(pg.locator('.opt-row [data-act="lift-sets"]').count() == 1, 'and All sets is back with top weight')
            # ---- the way back, the search, and getting here from elsewhere
            js('[data-act="lift-up"]'); ok(pg.evaluate(UI + ".liftAt") == 'mus' and low('.lv-head h2') == g, 'back goes up to the muscle')
            js('[data-act="lift-up"]'); ok(pg.evaluate(UI + ".liftAt") in (None, '') and pg.locator('.mgrid').count() == 1 and pg.locator('[data-act="prog"]').count() == 4, 'and back again to the muscles')
            js('.lv-ctl [data-act="pick-lift"]'); ok(pg.locator('#sheet [data-act="pick"]').count() >= total and pg.locator('#sheet #pick-q').count() == 1, 'the search opens the list of logged exercises')
            last = pg.locator('#sheet [data-act="pick"]').last; ln = last.locator('b').inner_text().lower(); last.click(); pg.wait_for_timeout(500)
            ok(pg.evaluate(UI + ".liftAt") == 'one' and name() == ln, 'and choosing one opens it straight away: %s' % ln)
            js('[data-act="lift-up"]'); js('[data-act="lift-up"]'); pg.locator('.pb-tile').last.click(); pg.wait_for_timeout(500)
            ok(pg.evaluate(UI + ".liftAt") == 'one' and pg.locator('.chart[data-chart="exc"]').count() == 1, 'tapping a personal best opens that exercise')
            pg.reload(); pg.wait_for_timeout(700); ok(pg.locator('.chart[data-chart="exc"]').count() == 1, 'the place is remembered after a reload')
            js('[data-tab="progress"]'); ok(pg.locator('.mgrid').count() == 1 and pg.evaluate(UI + ".liftAt") in (None, ''), 'tapping the Progress tab again returns to the muscles')
            # ---- stalled lifts: the same rule as Needs attention
            js('[data-act="prog"][data-v="overview"]'); att = [t[:-len(' has stalled')].lower() for t in pg.locator('.att-row b').all_inner_texts() if t.endswith(' has stalled')]
            js('[data-act="prog"][data-v="lifts"]'); flagged = {}; said = 0
            for i in range(len(tiles)):
                s = pg.locator('.mtile > small').nth(i).inner_text(); said += int(s.split()[0]) if s.endswith('stalled') else 0
                js('.mgrid .mtile:nth-child(%d)' % (i + 1))
                for r in pg.locator('.lrow').all(): flagged[r.locator('.txt b').inner_text().lower()] = r.locator('small.warn').count() == 1
                js('[data-act="lift-up"]')
            ok(all(flagged.get(a) for a in att), 'every lift Needs attention calls stalled is flagged in its muscle: %s' % att)
            ok(said == sum(1 for v in flagged.values() if v), 'and the tiles count them: %d' % said)
            c.close()
        b.close()
finally:
    srv.terminate()
ok(not errs, 'no page errors %s' % errs[:2])
print('FAILS:', len(fails)); sys.exit(1 if fails else 0)
