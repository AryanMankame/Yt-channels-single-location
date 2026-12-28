import re,sys
for f in sys.argv[1:]:
    t=open(f).read(); t='\n'.join(l for l in t.split('\n') if not re.match(r'^(#|PICTURE|Style|Made by|<)',l)); t=re.sub(r'<[^>]+>','',t)
    s=[x.strip() for x in re.split(r'(?<=[.!?])\s+',t) if len(x.strip())>1]; L=sorted(len(x.split()) for x in s); w=len(t.split())
    print(f,'words',w,'sent',len(s),'median',L[len(L)//2],'p90',L[int(len(L)*.9)],'under5 %',round(100*sum(x<5 for x in L)/len(L)),'questions %',round(100*sum(x.endswith('?') for x in s)/len(s)),'but/so/and %',round(100*sum(bool(re.match(r'(But|So|And|Yet)\b',x)) for x in s)/len(s)),'min at 145wpm',round(w/145,1))
