"""Full film, built block by block on test30.py (block 1).
python3 film.py sheet t1 t2 ... | python3 film.py part A B out.mp4   (seconds)"""
import sys, math, subprocess
src=open(sys.path[0]+'/test30.py').read(); exec(src.split("if len(sys.argv)>1:")[0])
P2,P3,END=33.8,70.2,175.6
# ---- clouds under the chase
_sky=sky
CL=np.random.default_rng(3).uniform((-90,-26,-90),(90,-14,90),(70,3))
puff=Image.new('L',(256,128),0); _d=ImageDraw.Draw(puff)
for x,y,r in ((70,78,40),(118,62,52),(170,74,44),(205,86,28),(45,90,26)): _d.ellipse([x-r,y-r,x+r,y+r],fill=150)
puff=puff.filter(ImageFilter.GaussianBlur(9))
def sky(cam):
    img,d=_sky(cam); layer=Image.new('L',(BW,BH),0)
    for q in CL:
        c=cam.e+V(((q[0]-cam.e[0]+90)%180)-90,0,((q[2]-cam.e[2]+90)%180)-90); c[1]=q[1]
        s=cam.p(c); z=(c-cam.e)@cam.f
        if s is None or z<8: continue
        w=int(min(cam.k*16/z,BW)); h=max(w//2,2)
        if w>8 and -w<s[0]<BW+w and -h<s[1]<BH+h: layer.paste(255,(int(s[0]-w/2),int(s[1]-h/2)),puff.resize((w,h)).point(lambda v:int(v*max(0,1-z/130))))
    img.paste((92,108,158),(0,0),layer); return img,ImageDraw.Draw(img,'RGBA')
# ---- flat (maths) helpers, coords 1280x720
def page():
    img=Image.new('RGB',(BW,BH),(0,0,0)); return img,ImageDraw.Draw(img,'RGBA')
def ln(d,a,b,c,w=4,al=255): d.line([(a[0]*S,a[1]*S),(b[0]*S,b[1]*S)],fill=c+(int(al),),width=max(1,int(w*S)))
def path2(d,pts,c,w=4,al=255):
    if len(pts)>1: d.line([(x*S,y*S) for x,y in pts],fill=c+(int(al),),width=int(w*S),joint='curve')
def dot(d,p,r,c,al=255,outline=False):
    b=[(p[0]-r)*S,(p[1]-r)*S,(p[0]+r)*S,(p[1]+r)*S]
    if outline: d.ellipse(b,outline=c+(int(al),),width=int(3*S))
    else: d.ellipse(b,fill=c+(int(al),))
def term(d,word,t,a,b,col=YEL,y=62):
    k=ease((t-a)/.5)*(1-ease((t-b)/.4)); text(d,W/2,y,word,F_B,col,k)
def cap(d,word,t,a,b,col=(255,255,255),y=672,x=W/2): text(d,x,y,word,F_M,col,ease((t-a)/.5)*(1-ease((t-b)/.4)))
WHT,GRY=(235,235,235),(130,130,140)
# ---- block 2: chase vs cut the corner
def sim(lead):
    J=V(330,200); M=V(250,620); v=V(95,0); sm=165.0; out=[(J.copy(),M.copy())]
    for i in range(400):
        if lead:
            r=J-M; a=v@v-sm*sm; b=2*r@v; c=r@r; tg=(-b-math.sqrt(b*b-4*a*c))/(2*a); aim=J+v*tg
        else: aim=J
        J=J+v/60; M=M+unit(aim-M)*sm/60; out.append((J.copy(),M.copy()))
        if np.linalg.norm(J-M)<6: break
    return out
CHASE,LEAD=sim(False),sim(True)
def race(d,tr,g,col,ghost=0):
    n=max(1,int(g*(len(tr)-1))); J,M=tr[n]
    path2(d,[p[0] for p in tr[:n+1]],BLU); path2(d,[p[1] for p in tr[:n+1]],col)
    dot(d,J,10,BLU); dot(d,M,10,col); text(d,J[0],J[1]-28,'jet',F_M,BLU); text(d,M[0]+40,M[1]+8,'missile',F_M,col)
    return J,M
def block2(t):
    if t<24.4:
        img,d=page()
        if t<14.8:
            g=ease((t-.6)/9.5) if t<10.5 else 1
            J,M=race(d,CHASE,g,RED); ln(d,M,J,TEA,2,150)
            term(d,'Chasing',t,.5,14.4,RED); cap(d,'It follows you, like an angry dog',t,3,8)
            cap(d,'It always heads for where you USED to be',t,9.5,14.5,YEL)
        else:
            u=t-14.8; path2(d,[p[1] for p in CHASE],RED,3,70)
            J,M=race(d,LEAD,ease((u-.5)/5.5),TEA)
            X=LEAD[-1][0]; dot(d,X,18,YEL,255*ease(u/.8),True); term(d,'Aim ahead',t,15,24,TEA)
            k=ease((u-4.5)/.6)
            if k>0:  # footballer and pass
                g=ease((u-5)/3); A,B=V(930,560),V(1150,470); ball=V(960,420)+(B-V(960,420))*g
                run=A+(B-A)*g; d.rectangle([880*S,370*S,1230*S,620*S],outline=(255,255,255,int(90*k)),width=2)
                ln(d,(960,420),ball,WHT,2,120*k); ln(d,A,run,TEA,3,220*k); dot(d,ball,7,WHT,255*k); dot(d,run,12,TEA,255*k)
                text(d,1055,598,'run to where the ball will be',F_S,WHT,k)
        return fin(img)
    u=t-24.4; a=2.4+u*.05
    cam=Cam(V(math.cos(a)*12,2.6,math.sin(a)*12),V(0,.2,0),40); img,d=sky(cam)
    draw(d,cam,place(MIS,V(0,0,0),V(1,0,0),u*.2,1.2),(225,225,230)); flame(d,cam,V(-2.2,0,0),V(1,0,0),.35,t)
    for i,(w,x,y) in enumerate((('Where is the jet going?  ?',330,150),('How far away is it?  ?',950,210),('Where is the meeting point?  ?',640,620))):
        text(d,x,y,w,F_M,(255,235,150),ease((u-.6-i*2.2)/.6))
    return fin(img)
# ---- block 3: how it sees and steers
def thermal(t):   # jet from behind, warm glow
    a=math.pi+.5-.03*t; cam=Cam(V(math.cos(a)*10,2.2,math.sin(a)*10),V(0,0,0),40); img,d=sky(cam)
    draw(d,cam,place(JET,V(0,0,0),V(1,0,0)),(95,110,150),(120,160,220))
    s=cam.p(V(-3.0,0,0)); g=Image.new('RGB',(BW,BH),0); gd=ImageDraw.Draw(g)
    k=ease((t-1.5)/1.5)*(1+.06*math.sin(t*9))
    for r,c in ((150,(90,10,30)),(95,(190,45,20)),(55,(255,140,30)),(24,(255,240,200))):
        rr=r*S*k; gd.ellipse([s[0]-rr,s[1]-rr,s[0]+rr,s[1]+rr],fill=c)
    img=ImageChops.screen(img,g.filter(ImageFilter.GaussianBlur(18))); d=ImageDraw.Draw(img,'RGBA')
    for i in range(5):
        u=(t*.45+i/5)%1; dot(d,(s[0]/S,s[1]/S),30+u*260,(255,120,60),150*(1-u)*k,True)
    return img,d
def planck(x,T): l=x*1e-6; return 1/(l**5*(math.exp(.0143877/(l*T))-1))
XS=np.linspace(1,20,200)
def wien(t):
    img,d=page(); ln(d,(160,560),(1150,560),GRY,3); ln(d,(160,560),(160,150),GRY,3)
    d.rectangle([160*S,150*S,(160+990*(0))*S,560*S])
    text(d,655,610,'wavelength (longer to the right)',F_S,GRY); text(d,170,130,'glow (each curve scaled to fit)',F_S,GRY,1,'lm')
    for T,col,name,when,ht in ((310,TEA,'person: long infrared',9.5,230),(900,RED,'hot engine gas: shorter',11.8,370)):
        g=ease((t-15.3-(when-9.5)*1.6)/2.0)
        if g<=0: continue
        y=np.array([planck(x,T) for x in XS]); y/=y.max(); n=int(g*199)+1
        pts=[(160+(x-1)/19*990,560-v*ht) for x,v in zip(XS[:n],y[:n])]; path2(d,pts,col,5)
        i=int(y.argmax()); text(d,160+(XS[i]-1)/19*990+10,560-ht-24,name,F_M,col,g,'lm')
    term(d,"Wien's law",t,15.6,31.8); cap(d,'Hotter  means  shorter wavelength',t,19,25.5,YEL)
    h=ease((t-25.5)/1)
    if h>0:
        for i in range(60):
            u=i/59; d.rectangle([(820+u*300)*S,190*S,(820+u*300+6)*S,212*S],fill=mix((70,60,60),mix((200,30,0),(255,190,60),ease((u-.6)/.4)),ease(u*h))+(int(255*h),))
        text(d,970,240,'a rod in a fire starts to glow',F_S,WHT,h)
    return fin(img)
def window(t):
    img,d=page(); u=t-32.2; term(d,'Atmospheric windows',t,32.6,42.9)
    for i in range(16):
        x=180+i*58; open_=i in (3,4,9,10,11); g=ease((u-.4-i*.09)/.5)
        col=TEA if open_ else (80,85,100); d.rectangle([x*S,(470-(250 if open_ else 55)*g)*S,(x+48)*S,470*S],fill=col+(235,))
    text(d,640,505,'infrared wavelengths  →',F_S,GRY); text(d,640,545,'tall = the air lets it through  (simplified picture)',F_S,GRY,ease(u/1))
    k=ease((u-4)/.8); dot(d,(180+10*58+24,190),34,YEL,255*k,True); cap(d,'The heat seeker looks through one window',t,36,42.8,YEL)
    return fin(img)
def sight(t):
    u=t-43.3; cam=Cam(V(-17+u*.25,7,17),V(2,0,0),44); img,d=sky(cam)
    N,J=V(-6,0,3),V(12,1.5,-4)
    draw(d,cam,place(MIS,N-unit(J-N)*2.2,J-N,0,1.3),(225,225,230)); flame(d,cam,N-unit(J-N)*4.6,J-N,.55,t)
    draw(d,cam,place(JET,J+V(3,0,0),V(1,0,0)),(160,180,210),(90,140,210)); flame(d,cam,J,V(1,0,0),.7,t)
    g=ease((u-1)/2.5); seg(d,cam,N,N+(J-N)*g,(255,235,60),3)
    term(d,'Line of sight',t,45,54.2); cap(d,'Only one question: is this line turning?',t,49.6,54.3,YEL)
    return fin(img)
def cars(t):
    img,d=page(); u=t-54.6
    g=ease((u-1)/14)*.93; X=V(420,330); A0,B0=V(420,650),V(60,330)
    A=A0+(X-A0)*g; B=B0+(X-B0)*g
    d.rectangle([40*S,296*S,760*S,364*S],fill=(30,32,40,255)); d.rectangle([386*S,100*S,454*S,690*S],fill=(30,32,40,255))
    def car(p,w,h,c): d.rounded_rectangle([(p[0]-w/2)*S,(p[1]-h/2)*S,(p[0]+w/2)*S,(p[1]+h/2)*S],10*S,fill=c+(255,))
    car(A,34,58,BLU); car(B,58,34,RED); text(d,A[0]+40,A[1],'you',F_M,BLU,1,'lm')
    ln(d,A,B,YEL,3)
    for i in range(1,5):
        gg=g*i/5; ln(d,A0+(X-A0)*gg,B0+(X-B0)*gg,YEL,2,70)
    # your window: same spot, bigger and bigger
    d.rounded_rectangle([820*S,190*S,1230*S,500*S],22*S,outline=(255,255,255,200),width=int(5*S)); text(d,1025,165,'your side window',F_S,GRY)
    ln(d,(830,385),(1220,385),GRY,2); s=.35+2.6*g**2
    car((930,385-17*s),90*s,34*s,RED)
    term(d,'Constant bearing',t,72.5,81.4); cap(d,'Same spot + getting bigger = collision',t,62.3,72,YEL)
    cap(d,'The line between you is not turning',t,75.2,81.5,TEA)
    return fin(img)
def pn():
    J=V(300,180); vj=V(75,0); M=V(520,640); h=math.radians(-95); sm=170; out=[]; old=None
    for i in range(900):
        r=J-M; los=math.atan2(r[1],r[0]); rate=0 if old is None else (los-old)*120; old=los
        h+=max(-2,min(2,3*rate))/120; J=J+vj/120; M=M+V(math.cos(h),math.sin(h))*sm/120; out.append((J.copy(),M.copy(),rate))
        if np.linalg.norm(J-M)<7: break
    return out
PN=pn()
def nav(t):
    img,d=page(); u=t-81.8; n=max(2,int(ease((u-.8)/14)*(len(PN)-1))); J,M,rate=PN[n]
    for i in range(0,n,len(PN)//12): ln(d,PN[i][1],PN[i][0],YEL,2,75)
    path2(d,[p[0] for p in PN[:n]],BLU); path2(d,[p[1] for p in PN[:n]],RED); ln(d,M,J,YEL,3)
    dot(d,J,10,BLU); dot(d,M,10,RED)
    text(d,950,520,'line swinging',F_M,WHT); w=min(abs(PN[max(n,8)][2])*900,260)
    d.rectangle([820*S,548*S,1080*S,570*S],outline=(255,255,255,120),width=2); d.rectangle([820*S,548*S,(820+w)*S,570*S],fill=RED+(255,))
    cap(d,'Faster swing = harder turn',t,83,89,y=672); cap(d,'No distance needed. No plan needed.',t,93,98.4,TEA)
    term(d,'Proportional navigation',t,89.3,98.4)
    return fin(img)
def loop(t):
    img,d=page(); u=t-98.7; C=V(640,390); term(d,'Feedback loop',t,99.2,106)
    for i in range(72):
        a=i/72*2*math.pi; dot(d,C+V(math.cos(a),math.sin(a))*180,2,GRY)
    a=-math.pi/2+u*u*.35+u*2.4; dot(d,C+V(math.cos(a),math.sin(a))*180,14,YEL)
    for i,(w,c) in enumerate((('LOOK',BLU),('CORRECT',RED),('LOOK AGAIN',TEA))):
        q=-math.pi/2+i*2*math.pi/3; p=C+V(math.cos(q),math.sin(q))*180; dot(d,p,66,(10,10,16)); dot(d,p,66,c,255,True); text(d,p[0],p[1],w,F_S,c)
    cap(d,'Many times every second',t,100.5,107)
    return fin(img)
def block3(t):
    if t<15.3:
        img,d=thermal(t); term(d,'Infrared',t,3,8.8,(255,170,90)); term(d,'Thermal radiation',t,9.8,15,(255,170,90))
        cap(d,'Light your eyes cannot see',t,3.5,9); cap(d,'Hotter object, more of it',t,9.8,15); return fin(img,False)
    if t<32.2: return wien(t)
    if t<43.3: return window(t)
    if t<54.6: return sight(t)
    if t<81.8: return cars(t)
    if t<98.7: return nav(t)
    return loop(t)
def film(T):
    if T<P2: return frame(min(T,32.9))
    im,u,cuts=(block2(T-P2),T-P2,(0,14.8,24.4)) if T<P3 else (block3(T-P3),T-P3,(0,15.3,32.2,43.3,54.6,81.8,98.7))
    k=min(ease((u-c)/.3) if u>=c else 1 for c in cuts)
    return im if k>=1 else Image.blend(Image.new('RGB',(W,H)),im,max(k,.12))
if sys.argv[1]=='sheet':
    ims=[film(float(a)).resize((426,240)) for a in sys.argv[2:]]
    sh=Image.new('RGB',(1278,240*((len(ims)+2)//3)))
    for i,m in enumerate(ims): sh.paste(m,(426*(i%3),240*(i//3)))
    sh.save('/home/claude/render/sheet.jpg',quality=85)
else:
    a,b,out=float(sys.argv[2]),float(sys.argv[3]),sys.argv[4]
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-crf','22','-pix_fmt','yuv420p',out],stdin=subprocess.PIPE)
    for i in range(round(a*FPS),round(b*FPS)): p.stdin.write(film(i/FPS).tobytes())
    p.stdin.close(); p.wait()
