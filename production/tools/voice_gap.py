import subprocess,sys,numpy as np
def pcm(voice,back,fc):
    r=subprocess.run(['ffmpeg','-loglevel','error','-i',voice,'-i',back,'-filter_complex','[0:a]loudnorm=I=-15:TP=-1.5,aresample=48000,apad,asplit=2[n][k];[1:a]aresample=48000,volume='+fc+',pan=stereo|c0=c0|c1=c1[bd];[n]aformat=channel_layouts=mono[v];[bd]aformat=channel_layouts=mono[q];[v][q]amerge=inputs=2[o]','-map','[o]','-t','60','-f','f32le','-ar','48000','-'],capture_output=True); assert r.returncode==0,r.stderr[-400:]
    return np.frombuffer(r.stdout,'f4').reshape(-1,2)
def db(x): n=len(x)//9600; return 20*np.log10(np.sqrt((x[:n*9600].reshape(n,-1)**2).mean(1))+1e-7)
for d in sys.argv[1:]:
    for name,b,fc in [('sound','sfx.wav','-8dB[b];[b][k]sidechaincompress=threshold=0.02:ratio=5:attack=8:release=250')]:
        p=pcm(d+'/audio/narration.mp3',d+'/build/'+b,fc); V,B=db(p[:,0]),db(p[:,1]); k=V>-28; g=(V-B)[k]; i=np.argmin(np.where(k,V-B,99))
        print(d.split('/')[-1],name,'voice above the rest: usual %.0f dB, loudest-moment (worst 5%%) %.0f dB, worst %.0f dB at %.1fs'%(np.median(g),np.percentile(g,5),g.min(),i*.2))
