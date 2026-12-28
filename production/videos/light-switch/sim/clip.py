# turns the simulation into the test clip: python3 clip.py a.f32 out.mp4 [still seconds]
import numpy as np, cv2, sys, subprocess, wave
from PIL import Image, ImageDraw, ImageFont
W,H,B,NS=960,540,200,12.; FPS=30; L=17.0
a=np.fromfile(sys.argv[1],'f4').reshape(H,W,B+2,3)
sky=a[:,:,B+1].copy(); c=a[:,:,:B+1]; bulb=c[:,:,0].copy()
rem=np.empty((B+2,H,W,3),'f4'); rem[B+1]=0
acc=np.zeros((H,W,3),'f4')
for k in range(B,-1,-1): acc+=c[:,:,k]; rem[k]=acc
del a,c
def denoise(x): # smooth in log brightness, edges kept
    y=np.log1p(x*20)/np.log(400); return (np.exp(cv2.bilateralFilter(y.astype('f4'),0,.035,2.2)*np.log(400))-1)/20
SKY=cv2.GaussianBlur(cv2.medianBlur(sky,5),(0,0),1.2)
def light(ns):
    if ns<0: return rem[0]
    k=ns/NS*(B-50) if ns<NS else B-50+(ns-NS)/1.4
    k=min(k,B+.999); i=int(k); f=k-i; i=max(i,1) if ns>0 else i
    return rem[i]*(1-f)+rem[min(i+1,B+1)]*f
def ns_at(t): # film seconds -> nanoseconds after the click
    if t<2.5: return -1
    if t<10.5: return 10*(t-2.5)/8
    u=t-10.5; return 10+1.25*u+3.6*u*u
def tone(x):
    x=x*1.02; y=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); return (np.clip(y,0,1)**(1/2.2)*255).astype('u1')
F=lambda s,m=0: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('Mono' if m else '')+'-Bold.ttf',s)
f1,f2=F(44,1),F(30)
yy,xx=np.mgrid[0:1080,0:1920]; vig=(1-.38*(((xx-960)/1150)**2+((yy-540)/760)**2)).clip(.35,1)[...,None].astype('f4')
def pic(t):
    ns=ns_at(t); x=denoise(light(ns))+SKY
    img=cv2.resize(tone(x),(1920,1080),interpolation=cv2.INTER_CUBIC); z=1+.035*t/L
    img=cv2.warpAffine(img,np.float32([[z,0,960*(1-z)],[0,z,540*(1-z)]]),(1920,1080),flags=cv2.INTER_LINEAR)
    img=(img*vig).astype('u1')
    al=min(1,max(0,(t-2.9)/.6))*min(1,max(0,(16.2-t)/.6))
    if al>0:
        im=Image.fromarray(img).convert('RGBA'); o=Image.new('RGBA',im.size,(0,0,0,0)); d=ImageDraw.Draw(o); A=int(255*al)
        d.rounded_rectangle((70,934,800,1034),18,fill=(8,10,16,int(150*al)))
        d.text((100,944),f'{ns*1e-9:.10f} s',font=f1,fill=(255,255,255,A)); txt='slowed down 800 million times' if t<10.5 else 'after the click'
        d.text((100,994),txt,font=F(24),fill=(170,185,205,A)); img=np.array(Image.alpha_composite(im,o).convert('RGB'))
    return img
if len(sys.argv)>3:
    r=[cv2.resize(pic(float(s)),(640,360),interpolation=cv2.INTER_AREA) for s in sys.argv[3].split(',')]
    cv2.imwrite(sys.argv[2],np.vstack([np.hstack(r[i:i+3]) for i in range(0,len(r),3)])[:,:,::-1]); sys.exit()
# sound: a lamp hum and a clock in a quiet room, the click, then everything drops low and fades
R=48000; n=int(L*R); T=np.arange(n)/R; rg=np.random.default_rng(3); s=np.zeros(n)
lp=lambda x,k: np.convolve(x,np.ones(k)/k,'same')
s+=lp(rg.standard_normal(n),60)*.05*np.where(T<2.5,1,.35)
s+=(np.sin(2*np.pi*100*T)+.4*np.sin(2*np.pi*200*T))*.012*(T<2.5)
def tick(at,g=1): 
    i=int(at*R); m=int(.03*R); q=np.arange(m)/R; s[i:i+m]+=g*np.exp(-q*400)*np.sin(2*np.pi*2600*q)*.12
tick(.5); tick(1.5)
i=int(2.46*R); m=int(.09*R); q=np.arange(m)/R; s[i:i+m]+=.55*np.exp(-q*160)*lp(rg.standard_normal(m),3)+.5*np.exp(-q*90)*np.sin(2*np.pi*900*q)
u=np.clip(T-2.5,0,None); ph=np.cumsum(2*np.pi*(38+75*np.exp(-u*1.6)))/R; s+=.42*np.sin(ph)*np.exp(-u*.33)*(T>=2.5)*np.minimum(1,u*30)
env=np.clip((T-2.8)/2.5,0,1)*np.clip((16.3-T)/5,0,1)
for fr,g in((110,.05),(164.8,.04),(220.5,.03),(329.6,.018)): s+=g*env*np.sin(2*np.pi*fr*T+1.5*np.sin(2*np.pi*.13*T+fr))
s*=np.minimum(1,(L-T)/.5); s=np.tanh(s*1.4)*.7
st=np.stack([s,np.roll(s,190)],1); w=wave.open('../build/s.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((st*32767).astype('<i2').tobytes()); w.close()
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','1920x1080','-r',str(FPS),'-i','-','-i','../build/s.wav','-c:v','libx264','-crf','18','-preset','fast','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',sys.argv[2]],stdin=subprocess.PIPE)
for k in range(int(L*FPS)): p.stdin.write(pic(k/FPS).tobytes())
p.stdin.close(); p.wait()
