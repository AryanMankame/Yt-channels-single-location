"""Soft story music + a few effects under the narration. Writes /home/claude/render/bed.wav"""
import numpy as np, wave
SR=48000; N=int(514.5*SR); out=np.zeros(N); R=np.random.default_rng(5)
hz=lambda m:440*2**((m-69)/12)
def pad(a,b,chords,level,pulse=0):
    step=8.0; t0=a; i=0
    while t0<b:
        d=min(step,b-t0)+1.5; n=int(d*SR); t=np.arange(n)/SR
        env=np.minimum(1,t/2.0)*np.minimum(1,(d-t)/2.0)
        x=sum(np.sin(2*np.pi*hz(m)*t)+.35*np.sin(2*np.pi*hz(m)*1.004*t)+.12*np.sin(4*np.pi*hz(m)*t) for m in chords[i%len(chords)])/4
        if pulse:
            beat=(t*pulse/60)%1; x=x+np.sin(2*np.pi*hz(chords[i%len(chords)][0]-12)*t)*np.exp(-beat*6)*.9
        s=int(t0*SR); e=min(N,s+n); out[s:e]+=(x*env*level)[:e-s]; t0+=step; i+=1
D=[[50,57,62,65],[46,53,58,62]]; C=[[53,60,65,69],[55,59,62,67]]; T=[[50,53,57,62],[49,53,56,61]]; W_=[[48,55,60,64],[53,57,60,65]]
pad(0,33.8,D,.5); pad(33.8,70.2,C,.4); pad(70.2,176.8,C,.35); pad(176.8,259.8,T,.45,96); pad(259.8,408.9,[[45,52,57,60],[43,50,55,58]],.38)
pad(408.9,449.1,D,.4); pad(449.1,477,T,.45,108); pad(477,514.5,W_,.5)
def add(t,x,g):
    s=int(t*SR); e=min(N,s+len(x)); out[s:e]+=x[:e-s]*g
def whoosh(d=.7):
    t=np.arange(int(d*SR))/SR; x=np.convolve(R.standard_normal(len(t)),np.ones(40)/40,'same'); return x*np.sin(np.pi*t/d)**3*4
def boom():
    t=np.arange(int(2.2*SR))/SR; return np.sin(2*np.pi*(60*t-9*t*t))*np.exp(-t*2)*np.minimum(1,t/.01)
for t in (6.4,23.3,33.8,58.2,70.2,85.5,102.4,113.5,124.8,176.8,192.5,233.2,252.2,291.3,305.9,328.3,408.9,430.4,449.1,477,497.8): add(t-.35,whoosh(),.35)
add(260.2,boom(),1.2); add(242.8,boom(),.8)
for i in range(12): add(449.1+2.2+i*.55,whoosh(.35),.45)
out=out/np.abs(out).max()*.8
w=wave.open('/home/claude/render/bed.wav','w'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out*32767).astype(np.int16).tobytes()); w.close()
