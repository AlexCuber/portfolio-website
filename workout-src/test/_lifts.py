"""Shared by the tests of Progress, Lifts: the numbers of those pages worked out a second time, from their description and
not from the app's code. A page that is off by a tenth of a percent fails.

  strength of a session   the best set: (weight + body weight in body-weight moves) x (1 + reps / 30), reps counted to 30
  line of a lift          a straight line fitted around each day, sessions weighing less the further they are (a bell with a
                          width of 10 days, or 0.8 of the way to the third nearest session); after the last session it stays
  a range                 61 days from its first day to today, every line as the change since that day
  a muscle, the whole     each step is the average step of the lifts, and of the muscles. Lifts are trained on different days,
                          so here the last four weeks of each line are stretched to end today, or a week after the lift's
                          last session when that is earlier
  how it is drawn         a light 1-2-1 smoothing, ends untouched"""
import math, datetime, re
N = 60
day = lambda iso: datetime.date.fromisoformat(iso).toordinal()
E = lambda w, r, body=0: (w + body) * (1 + min(r, 30) / 30)
def pct(v):
    r = math.floor(v * 10 + 0.5) / 10
    return '0%' if r == 0 else ('+' if r > 0 else '−') + ('%d' % math.floor(abs(r) + 0.5) if abs(r) >= 100 else '%.1f' % abs(r)) + '%'
def trend(s, t):
    t = min(t, s[-1][0]); near = sorted(abs(d - t) for d, v in s)[:3]; h = max(10, 0.8 * near[-1])
    p = [(d - t, v, math.exp(-((d - t) / h) ** 2 / 2)) for d, v in s if abs(d - t) <= 3.5 * h]
    W = sum(w for x, v, w in p); mx = sum(w * x for x, v, w in p) / W; my = sum(w * v for x, v, w in p) / W
    sxx = sum(w * (x - mx) ** 2 for x, v, w in p); sxy = sum(w * (x - mx) * (v - my) for x, v, w in p)
    return my - mx * sxy / sxx if W * sxx > 1e-6 else my
def smooth(v, i0):
    for _ in range(3): v = [v[i] if i <= i0 or i == N else (v[i - 1] + 2 * v[i] + v[i + 1]) / 4 for i in range(N + 1)]
    return v
def reach(t, T, first, last):
    end = min(T, last + 7); a = max(first, end - 28)
    if t <= a or end <= last: return t
    return last if t >= end else a + (t - a) * (last - a) / (end - a)
def ranges(lifts, first, T, days):
    """lifts: {id: (group, [(day, strength)])}. Returns {'lift': {id: change}, 'grp': {group: change}, 'all': change} in percent"""
    a = max(first, T - days) if days else first; b = max(T, a + 1); ts = [a + (b - a) * i / N for i in range(N + 1)]; raw = {}; out = {'lift': {}, 'grp': {}, 'a': a}
    for ex, (g, s) in lifts.items():
        s = sorted(s)
        if len(s) < 3 or sum(1 for d, v in s if d >= a) < 2: continue
        f = max(a, s[0][0]); i0 = next(i for i, t in enumerate(ts) if t >= f - 1e-6)
        gone = T - s[-1][0] > 28; raw[ex] = (i0, [None if i < i0 else trend(s, f if i == i0 else ts[i] if gone else reach(ts[i], T, f, s[-1][0])) for i in range(N + 1)], s[-1][0] if gone else 1e9); out['lift'][ex] = (raw[ex][1][N] / raw[ex][1][i0] - 1) * 100
    def chain(rows):
        x = 1; v = [0.0]; start = None
        for i in range(1, N + 1):
            st = [r[i] / r[i - 1] for i0, r, to in rows if i > i0 and ts[i] <= to + 1e-6]
            if st: x *= sum(st) / len(st); start = i - 1 if start is None else start
            v.append((x - 1) * 100)
        i0 = start or 0; return i0, smooth(v, i0)
    drawn = []
    for g in sorted({g for g, s in lifts.values()}):
        ids = [ex for ex in lifts if lifts[ex][0] == g and ex in raw]
        if not ids: continue
        i0, v = chain([raw[ex] for ex in ids]); out['grp'][g] = v[N]; last = max(max(d for d, x in lifts[ex][1]) for ex in lifts if lifts[ex][0] == g)
        drawn.append((i0, [1 + y / 100 for y in v], last if T - last > 28 else 1e9))
    if drawn: out['all'] = chain(drawn)[1][N]
    return out
