"""Blocks 4-8. Run like film.py: sheet t... | part A B out.mp4 (absolute seconds)."""
import sys, math, subprocess
here=sys.path[0]; src=open(here+'/film.py').read()
exec(src.split("if sys.argv[1]=='sheet':")[0])
S4,S5,S5B,S6,S7,S8,FIN=176.8,259.84,348.18,408.93,449.1,476.99,514.5
RED2,ORG=(252,98,85),(255,165,70)
def arrow(d,a,b,c,w=6,al=255):
    a,b=V(*a),V(*b); u=unit(b-a); n=V(-u[1],u[0]); ln(d,a,b-u*14,c,w,al)
    d.polygon([tuple((b)*S),tuple((b-u*26+n*13)*S),tuple((b-u*26-n*13)*S)],fill=c+(int(al),))
def gauge(d,x,y,h,v,label,col):
    d.rectangle([x*S,y*S,(x+70)*S,(y+h)*S],outline=(255,255,255,170),width=3)
    d.rectangle([(x+7)*S,(y+h-7-(h-14)*max(v,0.02))*S,(x+63)*S,(y+h-7)*S],fill=col+(255,))
    text(d,x+35,y+h+30,label,F_S,col)
def shot3d(t,eye,at,jet=None,mis=None,burn=True,fov=42,jroll=0,line=False):
    cam=Cam(eye,at,fov); img,d=sky(cam)
    if jet:
        p,f=jet; draw(d,cam,place(JET,p,f,jroll),(170,188,215),(90,140,210)); flame(d,cam,p-unit(f)*3.0,f,.55,t)
    if mis:
        p,f=mis; draw(d,cam,place(MIS,p,f,0,1.2),(225,225,230) if burn else (150,152,165))
        if burn: flame(d,cam,p-unit(f)*2.3,f,.45,t)
    if line and jet and mis: seg(d,cam,mis[0],jet[0],(255,235,60),3)
    return img,d,cam
# ---- block 4: turning
def turns(u,t):   # top view, jet weaves and missile bends after it
    def J(x): return V(8*x,0,7*math.sin(x*.75))
    def M(x): return V(8*x-17,0,7*math.sin((x-1.3)*.75)*.9)
    jp,mp=J(u),M(u); mid=(jp+mp)/2
    return shot3d(t,mid+V(-3,30,13),mid,(jp,J(u+.05)-jp),(mp,M(u+.05)-mp),line=True,jroll=-math.cos(u*.75))
def ball(t):
    img,d=page(); u=t; C=V(400,390)
    big=ease((u-52)/2.5); R=170+70*big; sp=1.6+1.6*ease((u-45)/1.5)*(1-.5*big)
    # angle keeps smooth while speed changes
    a=1.6*u+1.6*max(u-45,0)*(1-.5*big)
    P=C+V(math.cos(a),math.sin(a))*R; tv=V(-math.sin(a),math.cos(a))
    for i in range(90):
        q=i/90*2*math.pi; dot(d,C+V(math.cos(q),math.sin(q))*R,2,GRY)
    ln(d,C,P,WHT,3,150); dot(d,C,12,WHT); dot(d,P,22,BLU)
    k=ease((u-19.1)/.7); arrow(d,P,P+tv*(95+70*ease((u-45)/1.5)*(1-.6*big)),TEA,6,255*k); text(d,*(P+tv*190),'velocity',F_M,TEA,k)
    k=ease((u-33.4)/.7); L=(75+155*ease((u-45)/2)*(1-.7*big)); arrow(d,P,P-unit(P-C)*min(L,R-20),ORG,9,255*k)
    term(d,'Velocity = speed + direction',t,19.3,32.8,TEA); term(d,'Centripetal acceleration',t,34,44.4,ORG)
    term(d,'Speed × 2  means  push × 4',t,45,51.6); term(d,'Less push  means  bigger circle',t,52.3,56.2)
    text(d,960,330,'push needed',F_M,ORG,k); n=1+3*ease((u-45)/2)*(1-big)
    d.rectangle([840*S,370*S,(840+80*n)*S,410*S],fill=ORG+(int(255*k),))
    cap(d,'Changing direction needs a push to the centre',t,28,44,y=672); cap(d,'Turn radius = size of your circle',t,52.5,56.2,YEL)
    return fin(img)
def pilot(t):
    img,d=page(); k=ease((t-57)/5); g=1+8*k
    d.line([(300*S,190*S),(380*S,540*S),(640*S,540*S)],fill=(90,95,115,255),width=int(34*S),joint='curve')
    sq=14*k
    ln(d,(430,500),(385,330+sq*3),BLU,62); ln(d,(430,505),(590,505),BLU,46); ln(d,(590,505),(620,640),BLU,38)
    head=V(375,255+sq*3); dot(d,head,52,(225,230,240))
    heart=V(408,385+sq*3); dot(d,heart,17+4*math.sin(t*(6+6*k)),RED2)
    for i in range(6):   # blood struggling upward
        q=(t*.7*(1-.8*k)+i/6)%1; p=heart+(head-heart)*q*(1-.55*k); dot(d,p,6,RED2,230)
    arrow(d,(520,250),(520,250+45+22*g),ORG,12); text(d,560,285,f'{g:.0f} g',F_B,ORG,1,'lm')
    text(d,880,360,'weight on you',F_S,GRY); text(d,880,420,f'× {g:.0f}',F_B,WHT)
    img=fin(img)
    v=ease((t-63)/5)*(1-ease((t-70.3)/.8))
    if v>0:
        m=Image.new('L',(W,H),0); r=720-470*v; ImageDraw.Draw(m).ellipse([420-r,330-r,420+r,330+r],fill=255)
        img=Image.composite(img,Image.new('RGB',(W,H)),m.filter(ImageFilter.GaussianBlur(70)))
    d=ImageDraw.Draw(img,'RGBA')
    for w_,a_,b_,c_ in (('g-force = load factor',56.8,65,YEL),('G-LOC  (blackout)',66,70.4,RED2)):
        if ease((t-a_)/.5)*(1-ease((t-b_)/.4))>.02: d.text((640,62),w_,font=ImageFont.truetype(FD%700,52),fill=c_+(int(255*ease((t-a_)/.5)*(1-ease((t-b_)/.4))),),anchor='mm')
    d=ImageDraw.Draw(img,'RGBA'); a=ease((t-70.6)/.6)
    if a>0: d.text((640,650),'A missile has no pilot: it can pull several times more',font=ImageFont.truetype(FD%500,30),fill=(255,230,90,int(255*a)),anchor='mm')
    return img
def block4(u,T):
    if u<15.7:
        img,d,_=turns(u*.75,T); cap(d,'You turn. It bends to a new meeting point.',u,4,15.4,YEL); return fin(img)
    if u<56.4: return ball(u)
    if u<75.4: return pilot(u)
    img,d,_=turns(u*.75,T); cap(d,'It survives turns you cannot. But...',u,75.6,81.5,YEL); return fin(img)
# ---- block 5: energy
def coast(u,T,burn,eye=V(-4,3,13),at=V(0,0,0)):
    a=u*.04; return shot3d(T,V(eye[0]+a*8,eye[1],eye[2]),at,mis=(V(0,0,0),V(1,0,0)),burn=burn)
def stores(u,t):
    img,d=page(); ke=1-.55*ease((u-33)/12); pe=1-.25*ease((u-41)/5)
    gauge(d,420,190,360,ke,'kinetic energy (speed)',ORG); gauge(d,790,190,360,pe,'potential energy (height)',TEA)
    a=ease((u-40.5)/.6)*(1-ease((u-45.8)/.4))
    arrow(d,(770,400),(520,400),TEA,5,255*a); text(d,645,370,'dive: height = speed',F_S,TEA,a)
    term(d,'Two stores of energy',u,31.8,45.8); cap(d,'Nothing is refilling them',u,35,45.8,YEL)
    return fin(img)
def drag(u,t):
    img,d=page(); sp=1+ease((u-59)/3)
    for i in range(130):
        r=(i*0.618)%1; x=1180-((u*260*(1+.5*(sp-1))+i*97)%1100); y=230+r*300
        dy=(y-380); push=math.exp(-((x-430)/90)**2)
        y2=y+(1 if dy>0 else -1)*max(0,80-abs(dy))*push
        dot(d,(x,y2),4,(120,160,220),200)
    d.polygon([(int(a*S),int(b*S)) for a,b in ((260,355),(470,355),(520,380),(470,405),(260,405))],fill=(235,232,245,255))
    term(d,'Parasitic drag',u,53,57.3,ORG); term(d,'Drag equation',u,57.8,62.3); term(d,'Dynamic pressure',u,62.8,68.3,TEA)
    cap(d,'It hands some of its momentum (mass × velocity) to the air',u,46.6,57)
    a=ease((u-59)/.6)
    text(d,900,150,'twice the speed',F_S,GRY,a); text(d,900,190,'≈ 4× the drag',F_B,ORG,a)
    cap(d,'air density × speed² = how hard the air presses',u,63,68.3,TEA); return fin(img)
def wave(u,t):
    img,d=page(); m=.5+1.3*ease((u-69)/10); sx=200+((u-68.5)*0)%1
    P=V(760,390); c=70.0; v=c*m
    for i in range(1,11):
        age=i*.55-(t*1.0%.55); 
        if age<=0: continue
        cx=P[0]-v*age; r=c*age
        d.ellipse([(cx-r)*S,(390-r)*S,(cx+r)*S,(390+r)*S],outline=(110,190,235,int(220*(1-i/12))),width=int(3*S))
    d.polygon([(int(a*S),int(b*S)) for a,b in ((690,372),(770,376),(800,390),(770,404),(690,408))],fill=(235,232,245,255))
    term(d,'Wave drag',u,72.9,81.8,ORG); term(d,'Mach number',u,82.4,88)
    text(d,1080,170,f'Mach {m:.1f}',F_B,YEL if m>=1 else WHT)
    cap(d,'Near the speed of sound, shock waves form',u,69,81.8); cap(d,'your speed ÷ speed of sound',u,82.4,88,YEL)
    return fin(img)
def block5(u,T):
    if u<31.5:
        burn=u<19.2 and u>2.5 or u<1.2
        img,d,_=coast(u,T,burn)
        cap(d,'Its engine has already stopped.',u,.4,2.4,YEL,y=620)
        if 2.5<=u<19.2:
            a=ease((u-8)/.6); arrow(d,(470,520),(250,520),ORG,9,255*a); text(d,360,560,'hot gas thrown back',F_S,ORG,a)
            a=ease((u-10.6)/.6); arrow(d,(820,200),(1040,200),TEA,9,255*a); text(d,930,165,'thrust',F_M,TEA,a)
            term(d,"Newton's third law",u,10.8,16); term(d,'Boost phase',u,16.3,19.1,ORG)
        term(d,'Coast: no thrust at all',u,19.6,31.2,TEA); cap(d,'It flies on the speed it already has',u,22,31.2)
        return fin(img)
    if u<46.1: return stores(u,T)
    if u<68.5: return drag(u,T)
    return wave(u,T)
# ---- block 5b: lift, induced drag, energy-manoeuvrability
def aoa(u,t):
    img,d=page(); a=math.radians(16*ease((u-3.7)/1.5)); C=V(560,390)
    ex=V(math.cos(a),-math.sin(a)); ey=V(math.sin(a),math.cos(a))
    for i in range(8):
        y=200+i*55; off=(u*220+i*70)%160
        for x in range(int(150+off),1000,160): arrow(d,(x,y),(x+70,y),(90,140,200),3,130)
    pts=[C+ex*x+ey*y for x,y in ((-190,0),(-120,-22),(150,-10),(200,0),(150,12),(-120,20))]
    d.polygon([tuple((p*S).astype(int)) for p in pts],fill=(235,232,245,255))
    ln(d,C-V(220,0),C+V(240,0),GRY,2,150)
    k=ease((u-6)/.8); arrow(d,C,C-ey*190,TEA,11,255*k); text(d,*(C-ey*225),'lift',F_M,TEA,k)
    k=ease((u-19)/.8); arrow(d,C,C+V(40+110*ease((u-19)/2),0),RED2,11,255*k); text(d,790,430,'induced drag',F_M,RED2,k)
    term(d,'Angle of attack',u,3.9,16.4); term(d,'Lift',u,17,18.9,TEA); term(d,'Induced drag',u,21,26)
    cap(d,'Like your flat hand tilted out of a car window',u,9,16.6)
    a2=ease((u-26.5)/.6)
    if a2>0:
        for x,n,h,c in ((1060,'lift ×2',80,TEA),(1160,'drag ×4',160,RED2)):
            d.rectangle([x*S,(560-h*a2)*S,(x+60)*S,560*S],fill=c+(255,)); text(d,x+30,590,n,F_S,c,a2)
    return fin(img)
def em(u,t):
    img,d=page(); n=min(int(max(u-37,0)/3.4),6); v=max(.08,1-.15*n-.0)
    cx,cy=470,390; a=min(u-33,26)*1.0
    pts=[]; 
    for i in range(int(max(u-37,0)*30)+1):
        x=i/30; pts.append((180+x*30,390+90*math.sin(x*1.85)*math.exp(-x*.03)))
    path2(d,pts[-700:],RED2,5); 
    if pts: dot(d,pts[-1],11,RED2)
    gauge(d,1020,190,360,v,'missile energy',ORG)
    term(d,'Energy-manoeuvrability',u,33.5,46.2)
    cap(d,'John Boyd and Thomas Christie',u,34,39,y=600); cap(d,'Can you turn without losing speed or height?',u,39.5,46)
    cap(d,'You have an engine. The missile does not.',u,46.6,52,TEA); cap(d,'Every turn costs it energy it cannot earn back',u,52.3,59.5,YEL)
    return fin(img)
def block5b(u,T): return aoa(u,T) if u<32.9 else em(u,T)
# ---- block 6: no-escape zone, air density
def block6(u,T):
    img,d=page()
    if u<21.5:
        J=V(760,380)
        k=ease((u-11)/1)
        d.pieslice([(J[0]-300)*S,(J[1]-300)*S,(J[0]+300)*S,(J[1]+300)*S],150,210,fill=(255,80,60,int(90*k)),outline=(255,90,70,int(230*k)),width=3)
        g=ease((u-2.6)/6)
        M=V(150,380)+(J-V(150,380))*g*.45 if u<8 else V(560,380)+(J-V(560,380))*ease((u-8)/2.6)
        dot(d,J,13,BLU); text(d,J[0],J[1]-36,'jet',F_M,BLU); dot(d,M,12,RED2); text(d,M[0],M[1]+38,'missile',F_M,RED2)
        gauge(d,1060,220,300,1-.7*g*.45/.45 if u<8 else .9,'energy left',ORG)
        term(d,'No-escape zone',u,11.3,21.2,RED2)
        cap(d,'Fired from far: there is time to drain it',u,3,7.8); cap(d,'Fired from close: it arrives with plenty of energy',u,8,11,YEL)
        cap(d,'Its size changes with height, speed and direction (simplified)',u,16.5,21.3)
    else:
        v=u-21.5
        for x0,name,n,spd,col in ((140,'about 10 km up',38,.93,TEA),(700,'sea level',115,.55,ORG)):
            d.rectangle([x0*S,170*S,(x0+440)*S,470*S],outline=(255,255,255,90),width=2)
            for i in range(n):
                dot(d,(x0+15+(i*137.5)%410,185+(i*71.3)%270),4,(120,160,220),190)
            x=x0+20+360*ease(v/(14 if spd>.7 else 9))*spd
            d.polygon([(int(a*S),int(b*S)) for a,b in ((x,308),(x+44,308),(x+60,320),(x+44,332),(x,332))],fill=(235,232,245,255))
            text(d,x0+220,505,name,F_M,col)
            d.rectangle([(x0+40)*S,545*S,(x0+40+360*(1-(1-spd)*ease(v/12)))*S,568*S],fill=col+(255,))
        text(d,640,600,'speed kept',F_S,GRY)
        term(d,'Air density',u,22,38.5,TEA); cap(d,'Up there: only about a third as much air',u,25,38.5,YEL)
    return fin(img)
# ---- block 7: flares
def block7(u,T):
    if u<13.7:
        jp=V(u*14,0,0); cam=Cam(jp+V(-13,5,15),jp+V(-5,-1,0),44); img,d=sky(cam)
        for i in range(12):
            born=2.2+i*.55; age=u-born
            if 0<age<3.5:
                p=V(born*14-3+age*6,-age*age*1.1-age,(i%2*2-1)*age*1.8); s=cam.p(p)
                if s is not None:
                    r=cam.k*.55/max((p-cam.e)@cam.f,1)*(1-age/4)
                    for m,c in ((2.4,(255,120,40,70)),(1.3,(255,190,80,170)),(.6,(255,250,220,255))):
                        d.ellipse([s[0]-r*m,s[1]-r*m,s[0]+r*m,s[1]+r*m],fill=c)
        draw(d,cam,place(JET,jp,V(1,0,0)),(170,188,215),(90,140,210)); flame(d,cam,jp-V(3,0,0),V(1,0,0),.55,T)
        term(d,'Flares: burning decoys',u,4,13.4,ORG); cap(d,'When there is no time, try to lie to it',u,.4,4,YEL)
        return fin(img)
    img,d=page(); v=u-13.7
    for x0,title in ((90,'older seeker: a hot dot'),(690,'newer seeker: a heat picture')):
        d.rounded_rectangle([x0*S,160*S,(x0+500)*S,540*S],24*S,outline=(255,255,255,170),width=4); text(d,x0+250,575,title,F_S,GRY)
    a=(v*.35)%1
    dot(d,(300-60*a,330),24,(255,230,180)); dot(d,(330+110*a,340+150*a),28,(255,250,230)); dot(d,(330+110*a,340+150*a),46,RED2,255,True)
    img2=fin(img); d2=ImageDraw.Draw(img,'RGBA')
    pl=[(820,330),(900,312),(960,240),(985,240),(975,315),(1080,330),(975,345),(985,420),(960,420),(900,348)]
    d2.polygon([(int(x*S),int(y*S)) for x,y in pl],fill=(255,170,80,255))
    dot(d2,(1010+90*a,360+130*a),11,(255,250,230)); d2.rectangle([800*S,215*S,1100*S,445*S],outline=(90,230,150,255),width=4)
    text(d2,1105,500,'not an aircraft',F_S,GRY,ease((v-4)/.6),'rm')
    term(d2,'Much harder to fool',u,14,26.4,TEA)
    return fin(img)
# ---- block 8: ending
def block8(u,T):
    if u<20.8:
        jp=V(u*10,0,0); mp=jp+V(-14-u*2.2,-max(u-3,0)*.9,3)
        img,d,_=shot3d(T,jp+V(9,4,19),jp+V(-9,-2,0),(jp,V(1,0,0)),(mp,V(1,-.05-u*.012,0)),burn=False)
        cap(d,'Make it spend speed it cannot replace',u,7,20.5,ORG,y=610); cap(d,'or change what it sees',u,10.5,20.5,TEA,y=660)
        cap(d,'Sometimes neither one is enough',u,17.2,20.5,GRY,y=130)
        return fin(img)
    img,d=page()
    if u<30.3:
        g=ease((u-21)/6)*.7; X=V(420,330); A=V(420,650)+(X-V(420,650))*g; B=V(60,330)+(X-V(60,330))*g
        d.rectangle([40*S,296*S,760*S,364*S],fill=(30,32,40,255)); d.rectangle([386*S,100*S,454*S,690*S],fill=(30,32,40,255))
        for p,wd,hg,c in ((A,34,58,BLU),(B,58,34,RED2)): d.rounded_rectangle([(p[0]-wd/2)*S,(p[1]-hg/2)*S,(p[0]+wd/2)*S,(p[1]+hg/2)*S],10*S,fill=c+(255,))
        ln(d,A,B,YEL,3)
        a=ease((u-27)/.5); text(d,A[0]+110,A[1],'BRAKE',F_B,RED2,a,'lm')
        text(d,1010,330,'same spot in your window',F_M,WHT,ease((u-22.5)/.6)); text(d,1010,390,'you can choose to stop',F_M,YEL,ease((u-27)/.6))
    else:
        for i,(w,f,c) in enumerate((('Where else have you seen something',F_M,WHT),('hold still in your view while it got closer?',F_M,WHT),('Tell me in the comments.',F_B,YEL))):
            text(d,640,270+i*70+(30 if i==2 else 0),w,f,c,ease((u-30.4-i*.5)/.7))
    return fin(img)
BLOCKS=[(S4,block4,(0,15.7,56.4,75.4)),(S5,block5,(0,31.5,46.1,68.5)),(S5B,block5b,(0,32.9)),(S6,block6,(0,21.5)),(S7,block7,(0,13.7)),(S8,block8,(0,20.8,30.3))]
def movie(T):
    if T<S4: return film(T)
    for s,fn,cuts in reversed(BLOCKS):
        if T>=s:
            u=T-s; im=fn(u,T); k=min(ease((u-c)/.3) if u>=c else 1 for c in cuts)
            return im if k>=1 else Image.blend(Image.new('RGB',(W,H)),im,max(k,.12))
if sys.argv[1]=='sheet':
    ims=[movie(float(a)).resize((426,240)) for a in sys.argv[2:]]
    sh=Image.new('RGB',(1278,240*((len(ims)+2)//3)))
    for i,m in enumerate(ims): sh.paste(m,(426*(i%3),240*(i//3)))
    sh.save('/home/claude/render/sheet.jpg',quality=85)
else:
    a,b,out=float(sys.argv[2]),float(sys.argv[3]),sys.argv[4]
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-crf','22','-pix_fmt','yuv420p',out],stdin=subprocess.PIPE)
    for i in range(round(a*FPS),round(b*FPS)): p.stdin.write(movie(i/FPS).tobytes())
    p.stdin.close(); p.wait()
