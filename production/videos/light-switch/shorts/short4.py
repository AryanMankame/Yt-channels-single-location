from kit import *
def eye(u,beam=None,refl=0,phone=0,z=1.,star=0):  # 3D eye, pupil at (540,977)
    im=mv(img('sp_eye'),z,.5,977/1920); d=PD(img=im); X,Y=540,960; R_=190*z
    if star>0:
        p=1+.06*math.sin(u*9)*math.sin(u*5.3); d.glow(X,Y,300*z*p*star,(.45,.62,1),.8*star); d.glow(X,Y,85*z*p*star,(.9,.95,1),star); d.disc(X,Y,7*z*star,(1,1,1))
        for a in(0,PI/2): d.line([(X-R_*.72*p*math.cos(a),Y-R_*.72*p*math.sin(a)),(X+R_*.72*p*math.cos(a),Y+R_*.72*p*math.sin(a))],3,(.8,.9,1),.6*star,True)
    if beam is not None:
        k=cl(beam)
        if beam<1: x,y=mix(1250,X,k),mix(-160,Y,k); d.beam([(x+120,y-190),(x,y)],BLU,1,2.2); d.glow(x,y,mix(170,60,k),BLU,1)
        else: q=beam-1; d.glow(X,Y,R_*(1.0+1.6*q),BLU,.95*math.exp(-q*2.2))
    if phone>0:
        c=d.c; c.save(); c.translate(X+62*z,Y-52*z); c.rotate(-.06); c.scale(z,z); d.rr(-34,-64,68,128,10,(.75,.88,1),.92*phone); d.rr(-26,-50,52,50,4,(.30,.10,.45),.9*phone); d.disc(0,-22,13,(1,.65,.20),phone); d.rr(-26,8,52,9,2,(.2,.3,.45),.8*phone); d.rr(-26,24,38,9,2,(.2,.3,.45),.8*phone); c.restore(); d.glow(X+62*z,Y-52*z,420*z,(.55,.75,1),.34*phone)
    return d.out()
def trav(u,t): L=6.4; im=sc(lambda:f.travel(u,L,t),1.35,990,540); n=int(mix(0,235,ez(u/5.6))); return txt(im,[(540,300,f'{n}',140,BLU,1),(540,372,'trillion kilometres',50,(1,1,1),1)])
LI=[('the Moon','1 second ago'),('the Sun','8 minutes ago'),('Vega','25 years ago'),('Andromeda galaxy','2.5 million years ago')]
def lst(u,t):
    im=sc(lambda:f.vega(-9,6,t),1.2,960,940); d=PD(img=cv2.convertScaleAbs(im,alpha=.62)); 
    for i,(a,b) in enumerate(LI):
        q=ez((u-.05-i*.5)/.25); y=660+i*165; d.text(540,y,a,68,(1,1,1),q,al='c'); d.text(540,y+58,'its light left '+b,42,AMB,q,False,'c')
    return d.out()
SC=[(0,lambda u,t:eye(u,star=1,z=1.62-.05*u),0),(1.35,lambda u,t:sc(lambda:f.vega(u-2,9,t),1.45+.10*u,960,470),.3),(3.45,lambda u,t:eye(u,beam=u/1.95,z=1.0+.05*u),.25),(7.0,lambda u,t:sc(lambda:f.vega(u+1,9,t),1.55+.05*u,960,500),.3),(8.75,trav,.35),(15.35,lambda u,t:eye(u,beam=u/1.3,z=1.35+.10*u),.25),
 (17.4,lambda u,t:sc(lambda:f.molecule(u*1.7/2.75,9,t),1.08,900,620),.3),(24.0,lambda u,t:room('T2',-1,1.0+.03*u,.45,.5),.4),(26.9,lambda u,t:sc(lambda:f.side(u,9,t,99),1.25,1200,590),.3),(30.05,lambda u,t:sc(lambda:f.side(u+3,9,t,30.4),1.25+.02*u,1200,590),0),(34.2,lambda u,t:eye(u,phone=ez((u-.4)/.5),z=1.12+.08*u),.35),(38.6,lst,.4)]
SEG=[(0.02,3.33,"The light|from this STAR|travelled for|twenty-five|years,"),(3.65,6.15,"and it ended|inside|YOUR EYE"),(7.18,8.25,"The star|is Vega"),(8.89,12.6,"Its light crossed|more than|two hundred|trillion|kilometres|of space"),(12.6,14.90,"without being|stopped|by ANYTHING"),(15.57,17.26,"Then it went|through|your pupil,"),(17.54,20.80,"and one molecule|at the back|of your eye|ABSORBED it"),(21.67,23.25,"That was the end|of its journey"),(24.19,26.45,"And it isn't|only starlight"),(27.08,29.85,"Light that|passes by you|is INVISIBLE"),(30.12,32.74,"The only light|you ever see"),(32.88,33.80,"is the light that|ENDS IN YOU,"),(34.34,36.15,"and that includes|the light from|THIS SCREEN,"),(36.64,37.20,"right NOW"),(38.76,41.92,"So what's|the farthest thing|you have ever seen|with your|own eyes?"),(42.55,42.95,"Tell me")]
main('short4',SC,SEG,44.6,[],41.2)
