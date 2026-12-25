import subprocess,sys,numpy as np
def pcm(voice,back,fc):
    r=subprocess.run(['ffmpeg','-loglevel','error','-i',voice,'-i',back,'-filter_complex','[0:a]loudnorm=I=-15:TP=-1.5,aresample=48000,apad,asplit=2[n][k];[1:a]aresample=48000,volume='+fc+',pan=stereo|c0=c0|c1=c1[bd];[n]aformat=channel_layouts=mono[v];[bd]aformat=channel_layouts=mono[q];[v][q]amerge=inputs=2[o]','-map','[o]','-t','60','-f','f32le','-ar','48000','-'],capture_output=True); assert r.returncode==0,r.stderr[-400:]
    return np.frombuffer(r.stdout,'f4').reshape(-1,2)
# one part of a long film: voice_gap.py --part <folder> <start> <length> <sfx.wav> [sfx dB]
if len(sys.argv)>1 and sys.argv[1]=='--part':
    d,a,l,b=sys.argv[2:6]; v=sys.argv[6] if len(sys.argv)>6 else '-7'
    r=subprocess.run(['ffmpeg','-loglevel','error','-ss',a,'-t',l,'-i',d+'/audio/narration.wav','-i',b,'-filter_complex','[0:a]loudnorm=I=-15:TP=-1.5:LRA=9,aresample=48000,asplit=2[n][k];[1:a]aresample=48000,volume='+v+'dB,pan=stereo|c0=c0|c1=c1[b];[b][k]sidechaincompress=threshold=0.02:ratio=5:attack=8:release=260[bd];[n]pan=stereo|c0=c0|c1=0*c0[x];[bd]pan=stereo|c0=0*c0|c1=.5*c0+.5*c1[y];[x][y]amix=inputs=2:normalize=0:duration=shortest','-f','f32le','-ac','2','-ar','48000','-'],capture_output=True); p=np.frombuffer(r.stdout,'f4').reshape(-1,2)
    q=lambda x:(lambda n:20*np.log10(np.sqrt((x[:n*9600].reshape(n,-1)**2).mean(1))+1e-7))(len(x)//9600); V,B=q(p[:,0]),q(p[:,1]); k=V>-28; g=(V-B)[k]; i=np.where(k)[0]; o=np.argsort(g)[:6]; print('voice above effects: usual %.0f dB, worst 5%% %.0f dB; tightest: %s; loudest effect in the gaps %.0f dB'%(np.median(g),np.percentile(g,5),', '.join('%.1fs %.0f dB'%(float(a)+i[j]*.2,g[j]) for j in o),B[~k].max())); sys.exit()
def db(x): n=len(x)//9600; return 20*np.log10(np.sqrt((x[:n*9600].reshape(n,-1)**2).mean(1))+1e-7)
for d in sys.argv[1:]:
    for name,b,fc in [('sound','sfx.wav','-8dB[b];[b][k]sidechaincompress=threshold=0.02:ratio=5:attack=8:release=250')]:
        p=pcm(d+'/audio/narration.mp3',d+'/build/'+b,fc); V,B=db(p[:,0]),db(p[:,1]); k=V>-28; g=(V-B)[k]; i=np.argmin(np.where(k,V-B,99))
        print(d.split('/')[-1],name,'voice above the rest: usual %.0f dB, loudest-moment (worst 5%%) %.0f dB, worst %.0f dB at %.1fs'%(np.median(g),np.percentile(g,5),g.min(),i*.2))
