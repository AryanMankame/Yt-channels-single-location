from kit import *
G0=json.load(open('build/grain.json')) if os.path.exists('build/grain.json') else [[700,500],[700,1500]]
B=cam('T2',(1.95,1.93,1.75))
def heater(u,t):
    k=ez((u-.25)/1.2); a=room('T2',-1,1.25-.05*u,.33,.27); return cv2.addWeighted(a,1-k,ir('IRt2',t,1.25-.05*u,.33,.27),k,0) if k>0 else a
def sand(u,t):
    im=mv(img('tall_legs'),1.0+.02*u,.5,.5); s=1.0+.02*u; Q=lambda p:(p[0]*s+540-540*s,p[1]*s+960-960*s); (gx,ky),(_,g1)=Q(G0[0]),Q(G0[1]); d=PD(img=im)
    for i in range(30): d.line([(60+i*32,ky),(76+i*32,ky)],3.5,(1,1,1),.6*ez(u/.4))
    d.text(1010,ky-28,'knee height',46,al='r'); tf=.62
    for n in range(3):
        q=u-.75-n*1.35
        if q<-.35 or q>1.4: continue
        k=cl(q/tf); y=mix(ky,g1,k*k); al=cl((q+.35)*5)*cl((1.35-q)*3)
        if 0<q<tf: d.line([(gx,y-k*110),(gx,y)],12,(1,.9,.7),.75*al)
        if q>=tf: b=q-tf; y=g1-40*max(0,math.sin(min(PI,b*9)))*math.exp(-b*3)
        d.glow(gx,y,95,(1,.85,.55),.75*al); d.disc(gx,y,13,(.95,.83,.62),al); d.disc(gx-3,y-4,5,(1,.97,.88),al)
    return d.out()
def refill(u,t):
    d=PD(img=cv2.convertScaleAbs(room('T2',-1),alpha=.80))
    for i in range(7):
        r=(u*1.5+i/7)%1; d.c.save(); d.c.set_operator(C.OPERATOR_ADD)
        for w,a in((70,.06),(26,.10),(7,.22)): d.c.new_path(); d.c.arc(B[0],B[1],60+r*1500,0,2*PI); d.c.set_source_rgba(1,.82,.5,a*(1-r)**1.2*min(1,r*8)); d.c.set_line_width(w); d.c.stroke()
        d.c.restore()
    d.glow(*B,330,AMB,.7+.2*math.sin(u*30)); return d.out()
def evening(u,t): return warm('T2',.75*ez(u/5.),.42*ez(u/5.),1.+.012*u)
def same(u,t):
    im=cv2.convertScaleAbs(ir('IRt2',t,1.+.02*u,.4,.35),alpha=.72); q=ez((u-2.6)/.4); return txt(im,[(540,780,'10 W lamp',104,(1,1,1),ez(u/.3)),(540,900,'=',110,AMB,q),(540,1030,'10 W heater',104,(1,1,1),q),(540,1100,'(almost)',44,(.9,.9,.95),q)])
def fridge(u,t):
    im=mv(img('tall_fridge'),1.0+.022*u,.5,.52); g=ez((u-3.8)/.5); m=1-.68*g*np.clip((860-np.arange(im.shape[0]))/160,0,1)[:,None,None]; im=np.clip(im*m,0,255).astype('u1'); q=ez((u-4.1)/.25); r=ez((u-5.5)/.25); return txt(im,[(300,640,'COLDER?',88,(.55,.80,1),q),(745,640,'WARMER?',88,(1,.62,.30),r)])
SC=[(0,heater,0),(3.65,lambda u,t:bounce(cv2.convertScaleAbs(room('T2',-1),alpha=.72),'T2',u+.1,3.4),.2),(6.05,lambda u,t:warm('T2',.95*ez(u/2.6),.75*ez(u/1.6),1.0+.02*u,.4,.4),.3),(10.2,lambda u,t:room('TE',-1,1.0+.03*u,.55,.55),.35),(13.75,sand,.25),(17.3,refill,.25),(21.4,evening,.3),(27.35,same,.35),(33.0,fridge,.3)]
SEG=[(0.02,3.25,"Every LAMP|in your house|is secretly|a HEATER"),(3.77,5.80,"The light|it gives out|hits the walls,"),(6.14,9.70,"the walls|absorb it,|and they become|very slightly|WARMER"),(10.33,11.3,"You never notice,"),(11.3,13.9,"because all the light|in a bedroom|at any one moment"),(13.9,17.05,"has less energy|than a|GRAIN OF SAND|falling from|your knee"),(17.29,21.20,"But the lamp|replaces that light|MILLIONS|of times|every second"),(21.66,23.1,"So by the end|of the evening,"),(23.1,26.12,"almost all|the electricity|it has used|is in your room,"),(26.55,27.15,"as HEAT"),(27.57,29.9,"A ten watt lamp|warms a room"),(29.9,32.40,"almost exactly|as much as a|ten watt heater"),(33.15,34.13,"So here's|one for you"),(34.42,36.60,"If you leave|the FRIDGE door|open,"),(37.12,38.41,"does the kitchen|get colder,"),(38.75,39.30,"or WARMER?"),(40.01,40.36,"Tell me")]
main('short5',SC,SEG,41.8,[],39.7)
