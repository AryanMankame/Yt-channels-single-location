# Proves the Night Ferry answer: minimum one-way trips (breadth-first search).
from collections import deque
from itertools import combinations
def solve(items,bad,cap=1):
    n=len(items);full=frozenset(items)
    ok=lambda s: not any(a in s and b in s for a,b in bad)
    st=(full,0);D={st:0};W={st:1};P={st:[]};q=deque([st])
    while q:
        s=q.popleft();L,side=s
        here=L if side==0 else full-L
        for k in range(cap+1):
            for c in combinations(sorted(here),k):
                c=frozenset(c);L2=L-c if side==0 else L|c
                left=here-c
                if not ok(left): continue
                t=(L2,1-side)
                if t not in D: D[t]=D[s]+1;W[t]=W[s];P[t]=P[s]+[tuple(c)];q.append(t)
                elif D[t]==D[s]+1: W[t]+=W[s]
    g=(frozenset(),1)
    return D.get(g),W.get(g),P.get(g)
print(solve(['cat','fish','parrot','melon'],[('cat','fish'),('cat','parrot')]))
