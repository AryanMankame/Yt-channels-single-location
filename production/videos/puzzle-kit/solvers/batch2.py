"""Brute-force answers for puzzle batch 2 (Shorts 7 to 11). Run: python3 batch2.py"""
import heapq
from functools import lru_cache
from itertools import combinations, product

# Fake coin: n coins, exactly one is lighter. Fewest weighings that always find it.
@lru_cache(None)
def weigh(n, good=0):            # n suspects, good = coins known to be real
    if n == 1: return 0
    best = 99
    for a in range(n + 1):
        for b in range(a, n + 1 - a):
            if a + b == 0 or b - a > good: continue
            rest = n - a - b
            best = min(best, 1 + max([weigh(k, good + n - k) for k in (a, b, rest) if 0 < k < n] or [98]))
    return best
print('coins  9 ->', weigh(9), 'weighings   (splitting in halves: 4-4-1 needs', 1 + weigh(4, 5), ')')

# Hotel: 20 lights off, ghost k flips every k-th switch
on = [r for r in range(1, 21) if sum(r % k == 0 for k in range(1, 21)) % 2]
print('hotel 20 ->', len(on), 'lights on: rooms', on)

# Chocolate block: 4x4x4, top and four sides coated, bottom dry
clean = [c for c in product(range(4), repeat=3) if c[0] in (1, 2) and c[1] in (1, 2) and c[2] != 3]   # z=3 is the top
print('choco 4x4x4 ->', len(clean), 'clean pieces   (obvious answer, as if the bottom were coated too:', 2 ** 3, ')')

# Tunnel: one torch, at most two at a time, pair walks at the slower pace
def tunnel(t):
    n = len(t); q = [(0, tuple(range(n)), 0, ())]; seen = {}
    while q:
        c, near, side, path = heapq.heappop(q)
        if not near: return c, path
        if seen.get((near, side), 1e9) <= c: continue
        seen[near, side] = c
        here = near if side == 0 else tuple(i for i in range(n) if i not in near)
        for k in (1, 2):
            for g in combinations(here, k):
                nn = tuple(i for i in near if i not in g) if side == 0 else tuple(sorted(near + g))
                heapq.heappush(q, (c + max(t[i] for i in g), nn, 1 - side, path + (('over' if side == 0 else 'back') + ' ' + '+'.join('ABCD'[i] for i in g),)))
t = (1, 2, 7, 9); print('tunnel', t, '->', *tunnel(t), '  (Ava walks everyone through:', 9 + 1 + 7 + 1 + 2, ')')

# Bus: name, off, on
bus = [('bakery', 0, 5), ('market', 2, 4), ('school', 0, 0), ('park', 3, 1), ('beach', 4, 0)]
p, log = 0, []
for n, off, up in bus: assert off <= p; p += up - off; log.append(p)
print('bus ->', len(bus), 'stops after the station; passengers', log)
