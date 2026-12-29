from kit import *
def num(im,ns,a=1): return txt(im,[(540,300,f'{ns:.1f}',120,AMB,a),(540,368,'billionths of a second',46,(1,1,1),a)])
R=1.25
def lb(im): return txt(im,[(540,1545,'calculated light, contrast raised',34,(.88,.9,.95),.9)])
def s0(u,t): return lb(txt(room('T2',3.2+R*u,1.12-.02*u,.36,.30,1),[(540,250,'800 MILLION TIMES SLOWER',62,(1,.85,.45),ez((u-2.4)/.4))]))
def fadeout(u,t):
    ns=mix(16,60,ez(u/1.1)) if u<1.1 else mix(60,330,(u-1.1)/1.6); p=100*left('T2',ns); im=room('T2',ns); a=1
    return txt(im,[(540,300,f'{p:.0f}%' if p>=1 else 'under 1%',120,AMB,a),(540,368,'of the light left',46,(1,1,1),a)])
SC=[(0,s0,0),(6.0,lambda u,t:lb(room('TE',-1 if u<.12 else .6+2.*(u-.12),1,.5,.5,0 if u<.12 else 1)),0),(9.55,lambda u,t:lb(room('TT',3.5+R*u,1,.5,.5,1)),.2),(13.0,lambda u,t:lb(room('T2',1.0+R*u,1.25,.36,.33,1)),.25),(19.4,lambda u,t:num(room('T2',2.2+2.1*u,1,.5,.5,1),min(10.4,2.2+2.1*u)),.25),
 (23.85,lambda u,t:room('TE',10.2+.5*u),.25),(26.4,lambda u,t:room('T2',11.5+.4*u),.25),(30.05,lambda u,t:room('TT',14+.5*u,1.0+.05*u,.5,.4),.25),(32.35,lambda u,t:bounce(cv2.convertScaleAbs(room('T2',22),alpha=.62),'T2',u,3.2),.25),(36.1,fadeout,.3),(38.95,lambda u,t:room('T2',mix(400,900,u/6),1.+.02*u,.55,.55),.0)]
SEG=[(0.02,2.18,"This is what|DARKNESS|looks like,"),(2.58,5.35,"slowed down|eight hundred|million times"),(6.11,7.41,"The lamp has|just gone off,"),(7.67,9.23,"but the room|is still BRIGHT,"),(9.69,12.60,"because the last|of the light|is still on its way|to the walls"),(13.08,13.60,"Behind it,"),(14.09,14.65,"there's|NOTHING,"),(15.22,17.65,"and that nothing|spreads out|from the lamp"),(17.95,18.75,"at the speed|of light"),(19.51,23.15,"It reaches|the farthest wall|in about|ten billionths|of a second"),(23.96,25.85,"And now comes|the strange part"),(26.51,27.25,"The lamp is off,"),(27.68,29.65,"the darkness has|reached every wall,"),(30.17,31.80,"and you could still|READ A BOOK|in here"),(32.45,33.60,"The light|is BOUNCING"),(33.95,35.76,"It loses a little|at every wall,"),(36.17,38.15,"until there's|too little left|to see"),(39.05,40.55,"So where did|ALL OF IT go?"),(41.50,42.20,"Tell me|your guess,"),(42.54,45.10,"because|the answer|isn't only|the walls")]
main('short3',SC,SEG,46.2,[.02,6.12],41.4)
