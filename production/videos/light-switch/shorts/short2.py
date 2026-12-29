from kit import *
def moonV(u,t):  # Earth to Moon, sizes and distance to scale, real speed, seen from the side
    d=sky(t); x,y0,y1=540,1240,330; f.ball(d,x,y0,15.2,(.45,.70,1),(.04,.12,.32)); d.glow(x,y0,75,(.2,.45,1),.45); f.ball(d,x,y1,4.2,(.95,.93,.9),(.5,.49,.48)); d.glow(x,y1,34,(.9,.9,1),.4); k=(u-.25)/1.28
    if k>0: f.shell(d,x,y0,(y0-y1)*k,cl(3.2-k)); d.glow(x,y1,mix(210,330,cl(k-1)),AMB,.95*cl(1-(1-k)*2.4) if k<1 else .95-.25*cl((k-1)/1.2))
    d.text(x+60,y0+12,'Earth',44); d.text(x+60,y1+14,'Moon',44); d.text(790,800,f'{min(1.3,max(0,k)*1.28):.1f} s',120,AMB,al='c'); d.text(540,1545,'real speed, true to scale',34,(.8,.86,.94),.9,False,'c'); return d.out()
SP=np.stack([rs.random(420)*1080,rs.random(420)*1920,rs.random(420)**4*2.8+.9,rs.random(420)],1)
def star(d,t,a=1,dy=0):
    for x,y,r,h in SP: d.disc(x,(y+dy)%1920,r,(.82+.18*h,.88,1-.2*h),a*(.45+.5*h)*(1-.18*math.sin(t*2+h*40)))
AG=[(4.25,'nearest star','4'),(25,'Vega','25'),(65,'Aldebaran','65')]
def climb(u,t):
    d=PD(bg=(.006,.008,.018)); star(d,t,.6,u*5); yb,yt=1235,330; Y=lambda ly:yb-(yb-yt)*(ly/65)**.62
    age=np.interp(t,[22.9,24.6,26.5,28.3,29.3,31.3],[0,4.2,4.2,25,25,65]); d.line([(540,yb),(540,yt)],3,(.6,.7,.85),.35); y=Y(max(age,.001)); d.beam([(540,yb),(540,y)],AMB,.75,1.5); d.glow(540,y,150,AMB,1); d.glow(540,yb,90,AMB,.8); d.text(540,yb+70,'home',40,al='c')
    for ly,n,a in AG:
        on=ez((age-ly*.93)/(ly*.07)); c=(1,.72,.45) if n=='Aldebaran' else (.75,.86,1); d.glow(540,Y(ly),mix(45,190,on),c,mix(.4,.9,on)); d.disc(540,Y(ly),mix(4,10,on),(1,1,1)); d.text(500-35,Y(ly)+15,n,mix(40,54,on),(1,1,1),mix(.35,1,on),al='r'); d.text(620,Y(ly)+15,f'age {a}',mix(40,54,on),AMB,mix(.0,1,on))
    return d.out()
def ask(u,t):
    d=PD(bg=(.006,.008,.018)); f.fly(d,.10*u) if False else star(d,t,.9,u*22); n=int(5+(u*11)%72) if u<2.0 else None; d.glow(540,900,520,AMB,.30); s='?' if n is None else str(n); k=1+.04*math.sin(u*5); d.text(540,1000,s,330*k,AMB,al='c'); d.text(540,650,'YOUR AGE',74,al='c'); d.text(540,1140,'light-years away',62,a=1,al='c'); return d.out()
def layer(bg,n,M):  # 3D picture with see-through sky over a drawn sky
    if n not in P: q=cv2.imread(f'build/{n}.png',-1); P[n]=np.dstack([cv2.multiply(q[:,:,:3],cv2.merge([q[:,:,3]]*3),scale=1/255),q[:,:,3]])
    q=cv2.warpAffine(P[n],np.float32(M),(W,H),flags=cv2.INTER_LINEAR); return cv2.add(cv2.multiply(bg,cv2.merge([255-q[:,:,3]]*3),scale=1/255),q[:,:,:3])
def sky(t,dy=0,a=1,glow=0):
    d=PD(bg=(.006,.009,.022)); d.c.set_source(d.grad((0,0),(0,H),[(0,(.008,.011,.030)),(.7,(.022,.034,.085)),(1,(.05,.07,.15))])); d.c.paint(); star(d,t,a,dy); return d
def rays(d,x,y,u,a,far=1500,n=4,sp=.55,c=(1,.80,.48)):
    for i in range(n):
        r=(u*sp+i/n)%1; f.shell(d,x,y,60+r*far,a*(1-r)**1.1*min(1,r*7)*1.5,c)
def home(u,t,z0=1.,z1=1.,L=4.5,lift=0,ring=1.):
    z=mix(z0,z1,ez(u/L)); wx,wy=530,1188; px,py=540,900; M=[[z,0,px-wx*z],[0,z,py-wy*z+lift]]; M[0][2]=cl(M[0][2],W-W*z,0); M[1][2]=max(M[1][2],H-H*z) if lift==0 else M[1][2]; X,Y=wx*z+M[0][2],wy*z+M[1][2]
    d=sky(t,lift*.25); d.glow(X,Y,1300,AMB,.30); im=layer(d.out(),'sp_house',M); d=PD(img=im); rays(d,X,Y,u,ring); d.glow(X,Y,430*z,AMB,.42); return d.out()
def earth(u,t):
    d=sky(t,-u*10); d=PD(bg=(.004,.006,.014)); star(d,t,.9,-u*10); z=1.04-.012*u; M=[[z,0,540-540*z],[0,z,1920-1920*z+u*16]]; cx,cy,r=540*z+M[0][2],2030*z+M[1][2],925*z
    g=C.RadialGradient(cx,cy,r*.985,cx,cy,r*1.13); [g.add_color_stop_rgba(o,*q) for o,q in((0,(.25,.55,1,.75)),(.12,(.16,.40,.95,.42)),(.45,(.07,.18,.55,.12)),(1,(0,0,0,0)))]; d.c.set_source(g); d.c.paint(); im=layer(d.out(),'sp_earth',M); d=PD(img=im); x,y=500*z+M[0][2],1330*z+M[1][2]
    for i in range(4):
        r2=(u*.42+i/4+.12)%1; f.shell(d,x,y,40+r2*1500,(1-r2)**.8*min(1,r2*6)*1.5)
    d.glow(x,y,230,AMB,.9); d.disc(x,y,6,(1,.95,.85)); return d.out()
def nep(u,t):
    d=PD(bg=(.004,.006,.014)); star(d,t,.8,0); z=.98+.03*u; im=layer(d.out(),'sp_neptune',[[z,0,540-540*z+60-u*16],[0,z,900-1010*z]]); d=PD(img=im); k=u/2.4; f.shell(d,-1500,900,1500+mix(60,1350,k),cl(2.4-k)*1.2); d.text(540,300,'about 4 hours',76,AMB,ez(u/.4),al='c'); return d.out()
def grow(u,t):  # light spreading out, with a year / distance counter
    n=int(np.interp(u,[.9,2.0,4.4],[1,2.5,20.9])); a=ez((u-.7)/.3); im=sc(lambda:f.empty(u,6.,t)); k=1+.05*math.exp(-6*((np.interp(u,[.9,2.0,4.4],[1,2.5,20.9]))%1)); d=PD(img=im); d.glow(540,560,430,(0,0,0),0)
    d.text(540,420,'YEAR',62,(1,1,1),a,al='c'); d.text(540,640,str(n),240*k,AMB,a,al='c'); d.text(540,750,f'{n} light-year'+('s' if n>1 else '')+' away',66,(1,1,1),a,al='c'); return d.out()
SC=[(0,lambda u,t:home(u+.8,t,1.55,1.25,2.6),0),(2.35,earth,.3),(4.75,lambda u,t:home(u,t,1.9,2.25,4.),.3),(8.75,lambda u,t:home(u+1,t,1.25,1.,2.6,lift=1500*ez((u-.5)/2.6)**1.5,ring=1.4),.3),(11.25,moonV,.3),(14.2,nep,.3),
 (18.0,grow,.35),(23.0,climb,.4),(33.15,ask,.3)]
SEG=[(0,4.1,"Light|from the|FIRST NIGHT|of your life|is still travelling|through space"),(4.95,6.56,"If a lamp was on|near a window,"),(6.85,8.50,"a little of|its light got out,"),(8.96,10.70,"and nothing|has stopped it since"),(11.37,12.88,"A little over|one second later,"),(13.09,13.95,"it passed|the MOON"),(14.37,15.56,"About|four hours later,"),(15.75,17.85,"it was|as far away|as NEPTUNE"),(18.12,18.94,"It has kept going"),(19.09,19.80,"ever since,"),(20.05,22.70,"one light-year|for EVERY YEAR|that you've|been alive"),(23.23,24.29,"So if you're FOUR,"),(24.43,26.25,"it's as far away|as the|nearest star"),(26.64,27.59,"If you're|TWENTY-FIVE,"),(27.80,28.95,"it's as far|as Vega"),(29.45,30.52,"And if you're|SIXTY-FIVE,"),(30.80,32.40,"it's as far|as Aldebaran"),(33.34,33.60,"So,"),(33.89,34.65,"how old|ARE YOU?"),(35.17,37.75,"Tell me,|and I'll tell you|which star|your light|has reached")]
main('short2',SC,SEG,39.0,[],36.4)
