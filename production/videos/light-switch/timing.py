# finds when each sentence starts (letters counted, snapped to the pauses) -> timing.json
import re,subprocess,json,os
H=os.path.dirname(os.path.abspath(__file__)); V=H+'/../../../out/light-voice'
GAP=[1.2,3.2,1.4,1.4,3.2,1.6,1.8,1.6]  # quiet before each part (seconds)
INS={(1,2):1.3,(5,5):1.7,(6,6):.8,(7,7):.6,(8,7):.7}  # extra quiet before a sentence (part, sentence)
t=open(H+'/SCRIPT.md').read(); out=[]; T=0
for i,b in enumerate(re.split(r'## BLOCK \d\n',t)[1:]):
    f=f'{V}/s{i+1}.wav'; D=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f]))
    r=subprocess.run(['ffmpeg','-hide_banner','-i',f,'-af','silencedetect=-42dB:d=0.3','-f','null','-'],capture_output=True,text=True).stderr
    sil=[(float(e)-float(d),float(e)) for e,d in re.findall(r'silence_end: ([\d.]+) \| silence_duration: ([\d.]+)',r)]
    txt=' '.join(l for l in b.split('\n') if not l.startswith('PICTURE') and l.strip()); S=re.split(r'(?<=[.?!]) ',txt.strip())
    chars=[len(s)+14 for s in S]; tot=sum(chars); sp=D-.4
    # dynamic programme: sentence boundary j -> silence, close to expected spot, longer silences preferred
    exp=[];c=0
    for x in chars[:-1]: c+=x; exp.append(c/tot*sp)
    INF=1e9; best=[[INF]*len(sil) for _ in exp]; back=[[0]*len(sil) for _ in exp]
    rate=sp/tot
    for j in range(len(exp)):
        for k,(a,e) in enumerate(sil):
            pause=-1.6*min(e-a,1.1)
            if j==0: best[j][k]=abs(a-chars[0]*rate)/max(1,chars[0]*rate)**.5+pause
            else:
                for q in range(k):
                    want=chars[j]*rate; v=best[j-1][q]+abs((a-sil[q][1])-want)/max(1,want)**.5+pause
                    if v<best[j][k]: best[j][k]=v; back[j][k]=q
    st=[0.]
    if exp:
        want=chars[-1]*rate; k=min(range(len(sil)),key=lambda k:best[-1][k]+abs(D-sil[k][1]-want)/want**.5); ks=[k]
        for j in range(len(exp)-1,0,-1): k=back[j][k]; ks.append(k)
        st+=[sil[k][1] for k in reversed(ks)]
    if i==3: st[5]=21.3
    T+=GAP[i]; add=0; seg=[]; last=0.; se=[]
    for j,(s,x) in enumerate(zip(st,S)):
        if (i+1,j) in INS: cut=s-.12; seg.append([last,cut,round(T+last+add,3)]); last=cut; add+=INS[(i+1,j)]
        se.append([round(T+s+add,2),x])
    seg.append([last,D,round(T+last+add,3)]); D+=add
    out.append(dict(start=round(T,3),dur=D,sent=se,seg=seg)); T+=D
json.dump(dict(end=round(T,2),parts=out),open(H+'/timing.json','w'),indent=0)
for i,p in enumerate(out):
    for j,(s,x) in enumerate(p['sent']): 
        nx=p['sent'][j+1][0] if j+1<len(p['sent']) else p['start']+p['dur']; print(i+1,j,s,round(len(x)/(nx-s),1),x[:60])
print('end',T)
