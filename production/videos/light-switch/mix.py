"""Voice + music + effects -> build/mix.wav (48 kHz). Music: the four tracks of the last film, in out/music."""
import numpy as np,subprocess,re,film as f
R=48000; S=f.S; n=int(f.TOTAL*R); O='../../../out/'; rg=np.random.default_rng(3)
def pcm(p,ss=0,t=None,af='anull',ch=2): 
    r=subprocess.run(['ffmpeg','-loglevel','error','-ss',str(ss)]+(['-t',str(t)] if t else [])+['-i',p,'-af',af,'-ar',str(R),'-ac',str(ch),'-f','f32le','-'],capture_output=True,check=True).stdout; return np.frombuffer(r,'f4').reshape(-1,ch).copy()
def run(y,af,c=1): return np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-f','f32le','-ar',str(R),'-ac',str(c),'-i','-','-af',af,'-ar',str(R),'-f','f32le','-'],input=y.astype('f4').tobytes(),capture_output=True,check=True).stdout,'f4').copy()
def lufs(y,c=1): return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',subprocess.run(['ffmpeg','-hide_banner','-f','f32le','-ar',str(R),'-ac',str(c),'-i','-','-af','ebur128','-f','null','-'],input=y.astype('f4').tobytes(),capture_output=True).stderr.decode())[-1])
v=np.zeros(n,'f4')
for i,p in enumerate(f.P):
    x=pcm(f'{O}light-voice/s{i+1}.wav',ch=1)[:,0]; x=x*10**((-20-lufs(x))/20)
    for a,b,at in p['seg']:
        y=x[int(a*R):int(b*R)].copy(); m=int(.02*R); y[:m]*=np.linspace(0,1,m); y[-m:]*=np.linspace(1,0,m); k=int(at*R); v[k:k+len(y)]+=y[:n-k]
v=run(v,'highpass=f=75,equalizer=f=280:t=q:w=1:g=-1.5,equalizer=f=3200:t=q:w=1:g=2,acompressor=threshold=0.09:ratio=2.5:attack=6:release=140:knee=4,deesser=i=0.25')[:n]; v=np.pad(v,(0,n-len(v))); v*=10**((-14.5-lufs(v))/20)
K=480; m=n//K+1; sm=lambda x,w:np.convolve(np.pad(x,(w,w),'edge'),np.hanning(w*2+1)/np.hanning(w*2+1).sum(),'same')[w:-w]
e=np.array([np.abs(v[i*K:(i+1)*K]).max(initial=0) for i in range(m)])>.02; talk=np.convolve(e,np.ones(91),'same')>0; talk=sm(talk.astype(float),25)
# music
CL,C2=f.CL1,f.CLICK2; esc=S(6,1)+3.0
CUE=[('infinity',2,0,CL,1.5,.04,-1),('nowhere',68,CL+1.0,S(2,0)-.3,2.5,1.2,-1),('nowhere',104,S(2,1)-1,S(3,0)+4,3,5,-1),
 ('infinity',236,S(3,0)+.5,S(4,0)+1,3,2,-2),('infinity',20,S(4,0)-1,S(5,0)+1.5,2,2.5,0),('infinity',172,S(5,0)-1,S(5,5)+.6,2,1.2,0),('swans',2,S(5,5)-.1,esc+2,.6,3,0),
 ('swans',75.5-(S(6,9)+.8-esc),esc,S(6,10)+7.5,2.5,4,1),('infinity',96,S(7,0)-4.5,S(7,7)+2,3.5,3,-1),('hopeful',.9,S(7,7)+1.5,C2,1.5,.05,0),('infinity',290,C2+.9,f.TOTAL,1.5,2.5,-3)]
mus=np.zeros((n,2),'f4')
for tr,s,a,b,fi,fo,db in CUE:
    s=max(0,s); EQ='highpass=f=36,lowshelf=g=-4:f=110,equalizer=f=2600:t=q:w=.8:g=-3.5'; x=pcm(f'{O}music/{tr}.mp3',s,b-a,EQ); L=min(len(x),n-int(a*R)); x=x[:L]; q=max(1,L//K); d=(x[:q*K].reshape(q,-1)**2).mean(1); lv=10*np.log10(sm(d,min(150,q//2-1))+1e-7)
    env=10**(np.interp(np.arange(L),np.arange(q)*K,np.clip((-27-lv)*.62,-16,13)+db)/20); A,Z=int(fi*R),int(fo*R); env[:A]*=np.sin(np.linspace(0,np.pi/2,A)); env[-Z:]*=np.cos(np.linspace(0,np.pi/2,Z)); i=int(a*R); mus[i:i+L]+=(x*env[:,None]).astype('f4')
mus*=(10**((np.interp(np.arange(n),np.arange(m)*K,-9.5*talk)+1)/20))[:,None].astype('f4')
# effects
fx=np.zeros((n,2),'f4'); tt=lambda d:np.arange(int(d*R))/R; lp=lambda x,k:np.convolve(x,np.ones(k)/k,'same')
def put(at,y,g=1,pan=0): i=int(at*R); y=y[:max(0,n-i)]; fx[i:i+len(y),0]+=y*g*(1-max(0,pan)); fx[i:i+len(y),1]+=y*g*(1+min(0,pan))
def click(at,g=1): T=tt(.12); put(at,(.55*np.exp(-T*170)*lp(rg.standard_normal(len(T)),3)+.5*np.exp(-T*95)*np.sin(2*np.pi*880*T)+.35*np.exp(-T*60)*np.sin(2*np.pi*190*T)),g)
def boom(at,d=6,g=.4): T=tt(d); put(at,np.sin(np.cumsum(2*np.pi*(36+70*np.exp(-T*1.4)))/R)*np.exp(-T*2.2/d)*np.minimum(1,T*30)*np.minimum(1,(d-T)*2),g)
def ping(at,fr,g=.06,d=2.2,pan=0): T=tt(d); put(at,(np.sin(2*np.pi*fr*T)+.35*np.sin(2*np.pi*fr*2.01*T))*np.exp(-T*3.2)*np.minimum(1,T*250),g,pan)
def whoosh(at,d,g=.10,lo=30): T=tt(d); x=lp(rg.standard_normal(len(T)),lo); x-=lp(x,lo*9); put(at,x/np.abs(x).max()*np.sin(np.pi*T/d)**2,g)
def hum(a,b,g=.010): T=tt(b-a); h=(np.sin(2*np.pi*100*T)+.4*np.sin(2*np.pi*200*T))*g+lp(rg.standard_normal(len(T)),60)*g*2.2; h*=np.minimum(1,T*20)*np.minimum(1,(b-a-T)*200); put(a,h)
hum(0,CL); click(CL,.8)
boom(S(1,6)+1.2,7,.30); T0=S(2,1)-.3; click(T0,.45); boom(T0,9,.46)
for a in(S(2,4)-.1,S(2,6)-.1): boom(a,4,.16)
for k in(.5,5.1): whoosh(S(2,8)+k,3.6,.05,14)
for i in range(16): ping(S(3,1)+.35+i*.62,[523,659,784,988,587][i%5],.028,1.4,[-.5,.5,0][i%3])
for i in range(10): ping(S(3,4)-1.4+.35+i*.1+.85,440+i*22,.016,.6,-.4); ping(S(3,5)+.35+i*.1+.85,220+i*9,.022,.6,.4)
a=S(3,8)-.1; hum(a,a+1.5,.016); click(a+1.5,.5); hum(a+2.6,a+4.1,.016); click(a+4.1,.5)
for i in range(18): ping(S(4,0)+.3+i*.62,196*[1,1.125,1.25,1.5][i%4],.03,1.,rg.uniform(-.6,.6))
for i in range(4):
    q=S(4,6)-.2+1.5+i*1.75+.62
    if q<S(4,7)-.2: ping(q,1900,.030,.25)
whoosh(S(5,1)+.4,2.4,.03); boom(S(5,5)-.1,7,.30); whoosh(S(5,8)+.5,3.6,.04)
whoosh(S(6,1)+3,6,.05,60); ping(S(6,2)+.4+.45+1.28,659,.07,2.5,.5); boom(S(6,3)+1.3,5,.22); whoosh(S(6,8)+.4,5,.03,40); ping(S(6,9)+.9,784,.07,3,.4)
whoosh(S(7,1),6.5,.06,24); ping(S(7,2)+1.25,880,.07,2.5); ping(S(7,3)+1.6,1046,.08,3); boom(S(7,3)+1.6,3,.16); ping(S(7,6)+1.4,659,.05,2)
hum(C2-4.5,C2,.011); click(C2,.95)
fx*=(10**(np.interp(np.arange(n),np.arange(m)*K,-4.*talk)/20))[:,None].astype('f4')
x=(np.repeat(v[:,None],2,1)+mus+fx).astype('f4'); g=10**((-14-lufs(x.reshape(-1),2))/20); print('gain',g); y=run((x*g).reshape(-1),'aresample=192000,alimiter=limit=0.80:attack=4:release=60:level=false,aresample=48000',2)
db=lambda q:10*np.log10((q**2).mean()+1e-9); t2=np.repeat(talk>.9,K)[:n]; 
if len(t2)<n: t2=np.pad(t2,(0,n-len(t2)))
print('voice over music while speaking %.1f dB, over effects %.1f'%(db(v[t2])-db(mus[t2]),db(v[t2])-db(fx[t2]))); print('final loudness',lufs(y,2),'peak',np.abs(y).max())
open('build/mix.f32','wb').write(y.astype('f4').tobytes()); subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(R),'-ac','2','-i','build/mix.f32','-c:a','pcm_s16le','build/mix.wav'],check=True)
