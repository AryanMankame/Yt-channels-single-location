// Slow-motion light in a bedroom. Path tracing with travel times: each light path adds its brightness to the
// time bin of its length. Bulb on for ages, off at t=0: picture(t) = all paths that arrive later than t.
// The last leg to the camera is left out, so we see where the light IS, not when we would see it.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <omp.h>
typedef struct {float x,y,z;} V;
static inline V v(float x,float y,float z){V a={x,y,z};return a;}
static inline V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} static inline V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V mul(V a,float k){return v(a.x*k,a.y*k,a.z*k);} static inline V had(V a,V b){return v(a.x*b.x,a.y*b.y,a.z*b.z);}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static inline V norm(V a){return mul(a,1/sqrtf(dot(a,a)));}
static inline V cross(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
typedef struct {int type; V a,b; V col; float c,s;} O; // 0 box(min,max, turned round y by c,s about its centre) 1 ellipsoid(centre,radii)
static O o[96]; static int n=0;
static void box(float x0,float y0,float z0,float x1,float y1,float z1,V c,float deg){O q={0,v(x0,y0,z0),v(x1,y1,z1),c,cosf(deg*.0174533f),sinf(deg*.0174533f)};o[n++]=q;}
static void ell(float x,float y,float z,float rx,float ry,float rz,V c){O q={1,v(x,y,z),v(rx,ry,rz),c,1,0};o[n++]=q;}
static void cap(float x,float y,float z,float X,float Y,float Z,float r,V c){O q={2,v(x,y,z),v(X,Y,Z),c,r,0};o[n++]=q;}
#define RX 4.4f
#define RY 2.7f
#define RZ 4.6f
static const float wx0=2.75f,wx1=3.95f,wy0=1.0f,wy1=2.15f; // window in the back wall z=0
// ---- triangle mesh (person, pillows, blanket from blend/bed.py) in a tree of boxes
typedef struct {float p[9],n[9],c[3],t[3];} Tri; typedef struct {float lo[3],hi[3];int a,n;} Bx; // n>0 leaf: a first tri; n==0: children a,a+1
static Tri*TR=0;static int NT=0,NB=0;static Bx*BX=0;static _Thread_local float HT; static int AX;
static float ce(const Tri*t,int k){return t->p[k]+t->p[k+3]+t->p[k+6];}
static int cmpT(const void*a,const void*b){float x=ce(a,AX),y=ce(b,AX);return x<y?-1:x>y;}
static void build(int id,int a,int m){Bx*b=&BX[id];for(int k=0;k<3;k++){b->lo[k]=1e9f;b->hi[k]=-1e9f;}float cl[3]={1e9f,1e9f,1e9f},ch[3]={-1e9f,-1e9f,-1e9f};
  for(int i=a;i<a+m;i++)for(int k=0;k<3;k++){float c=ce(&TR[i],k);cl[k]=fminf(cl[k],c);ch[k]=fmaxf(ch[k],c);for(int j=0;j<3;j++){float q=TR[i].p[j*3+k];b->lo[k]=fminf(b->lo[k],q);b->hi[k]=fmaxf(b->hi[k],q);}}
  if(m<=4){b->a=a;b->n=m;return;} int x=0;for(int k=1;k<3;k++)if(ch[k]-cl[k]>ch[x]-cl[x])x=k; AX=x;qsort(TR+a,m,sizeof(Tri),cmpT);int h=m/2,c=NB;NB+=2;b->a=c;b->n=0;build(c,a,h);build(c+1,a+h,m-h);}
static void mesh(const char*f){FILE*q=fopen(f,"rb");if(!q){puts("no mesh");exit(1);}fseek(q,0,SEEK_END);NT=ftell(q)/sizeof(Tri);rewind(q);TR=malloc((size_t)NT*sizeof(Tri));if(fread(TR,sizeof(Tri),NT,q)!=(size_t)NT)exit(1);fclose(q);BX=malloc((size_t)(2*NT+2)*sizeof(Bx));NB=1;build(0,0,NT);}
static inline float bxt(const Bx*b,const float*o,const float*i,float far){float t0=0,t1=far;for(int k=0;k<3;k++){float a=(b->lo[k]-o[k])*i[k],c=(b->hi[k]-o[k])*i[k];t0=fmaxf(t0,fminf(a,c));t1=fminf(t1,fmaxf(a,c));}return t0<=t1?t0:1e30f;}
static int trav(V p,V d,float*best,V*N,V*C,int shadow){float O_[3]={p.x,p.y,p.z},I[3]={1/d.x,1/d.y,1/d.z};int st[64],k=0,r=-1;float U=0,W_=0;if(bxt(BX,O_,I,*best)>1e29f)return 0;st[k++]=0;
  while(k){Bx*b=&BX[st[--k]];
    if(b->n){for(int i=b->a;i<b->a+b->n;i++){float*q=TR[i].p;V a=v(q[0],q[1],q[2]),e1=v(q[3]-a.x,q[4]-a.y,q[5]-a.z),e2=v(q[6]-a.x,q[7]-a.y,q[8]-a.z),h=cross(d,e2);float g=dot(e1,h);if(fabsf(g)<1e-14f)continue;g=1/g;V s=sub(p,a);float u=dot(s,h)*g;if(u<0||u>1)continue;V w=cross(s,e1);float z=dot(d,w)*g;if(z<0||u+z>1)continue;float t=dot(e2,w)*g;if(t>3e-4f&&t<*best){if(shadow)return 1;*best=t;r=i;U=u;W_=z;}}}
    else{float x=bxt(&BX[b->a],O_,I,*best),y=bxt(&BX[b->a+1],O_,I,*best);int f=x>y;if((f?x:y)<1e29f)st[k++]=b->a+(f?0:1);if((f?y:x)<1e29f)st[k++]=b->a+(f?1:0);}}
  if(r<0)return 0;Tri*t=&TR[r];float w=1-U-W_;*N=norm(v(w*t->n[0]+U*t->n[3]+W_*t->n[6],w*t->n[1]+U*t->n[4]+W_*t->n[7],w*t->n[2]+U*t->n[5]+W_*t->n[8]));if(dot(*N,d)>0){V a=v(t->p[3]-t->p[0],t->p[4]-t->p[1],t->p[5]-t->p[2]),b=v(t->p[6]-t->p[0],t->p[7]-t->p[1],t->p[8]-t->p[2]);*N=norm(cross(a,b));if(dot(*N,d)>0)*N=mul(*N,-1);}
  *C=v(t->c[0],t->c[1],t->c[2]);HT=w*t->t[0]+U*t->t[1]+W_*t->t[2];return 1;}
static V LIGHT={1.95f,1.93f,1.75f};
static int hit(V p,V d,float *T,V *N,V *C,int shadow,float far){ // returns 0 none 1 surface 2 window
  float best=far; int r=0; V nn={0,0,0},cc={0,0,0};
  for(int i=0;i<n;i++){O*q=&o[i];
    if(q->type==0){V c=mul(add(q->a,q->b),.5f),h=mul(sub(q->b,q->a),.5f),e=sub(p,c);
      V P=v(e.x*q->c-e.z*q->s,e.y,e.x*q->s+e.z*q->c),D=v(d.x*q->c-d.z*q->s,d.y,d.x*q->s+d.z*q->c);
      float ix=1/D.x,iy=1/D.y,iz=1/D.z,ax=-P.x*ix,ay=-P.y*iy,az=-P.z*iz,kx=fabsf(ix)*h.x,ky=fabsf(iy)*h.y,kz=fabsf(iz)*h.z;
      float t0=fmaxf(fmaxf(ax-kx,ay-ky),az-kz),t1=fminf(fminf(ax+kx,ay+ky),az+kz);
      if(t0<t1&&t0>1e-4f&&t0<best){if(shadow)return 1;best=t0;r=1;cc=q->col;V m=v(0,0,0);
        if(t0==ax-kx)m.x=D.x>0?-1:1;else if(t0==ay-ky)m.y=D.y>0?-1:1;else m.z=D.z>0?-1:1;
        nn=v(m.x*q->c+m.z*q->s,m.y,-m.x*q->s+m.z*q->c);}
    }else if(q->type==2){V ba=sub(q->b,q->a),oa=sub(p,q->a);float r2=q->c,bb=dot(ba,ba),bd=dot(ba,d),bo=dot(ba,oa),rd=dot(d,oa),oo=dot(oa,oa);
      float a=bb-bd*bd,b=bb*rd-bo*bd,c=bb*oo-bo*bo-r2*r2*bb,h=b*b-a*c,t=-1;
      if(h>=0){t=(-b-sqrtf(h))/a;float y=bo+t*bd;if(!(y>0&&y<bb)){V oc=y<=0?oa:sub(p,q->b);b=dot(d,oc);c=dot(oc,oc)-r2*r2;h=b*b-c;t=h>0?-b-sqrtf(h):-1;}}
      if(t>1e-4f&&t<best){if(shadow)return 1;best=t;r=1;cc=q->col;V P=add(p,mul(d,t));float y=fminf(1,fmaxf(0,dot(sub(P,q->a),ba)/bb));nn=mul(sub(P,add(q->a,mul(ba,y))),1/r2);}
    }else{V e=sub(p,q->a),R=q->b; V P=v(e.x/R.x,e.y/R.y,e.z/R.z),D=v(d.x/R.x,d.y/R.y,d.z/R.z);
      float a=dot(D,D),b=dot(P,D),c=dot(P,P)-1,k=b*b-a*c; if(k<0)continue; k=sqrtf(k); float t=(-b-k)/a;
      if(t>1e-4f&&t<best){if(shadow)return 1;best=t;r=1;cc=q->col;V m=add(P,mul(D,t));nn=norm(v(m.x/R.x,m.y/R.y,m.z/R.z));}}
  }
  HT=-1; if(NT&&trav(p,d,&best,&nn,&cc,shadow)){if(shadow)return 1;r=1;} else HT=-1;
  if(shadow)return 0;
  float t; // the walls
  #define WALL(cond,tt,NX,NY,NZ,CC) if(cond){t=tt;if(t>1e-4f&&t<best){best=t;r=1;nn=v(NX,NY,NZ);cc=CC;}}
  V wall=v(.80f,.76f,.70f),side=v(.62f,.70f,.74f),ceilc=v(.86f,.85f,.82f),fl=v(.46f,.30f,.19f);
  float htk=HT,bk=best; WALL(d.x<0,-p.x/d.x,1,0,0,side) WALL(d.x>0,(RX-p.x)/d.x,-1,0,0,side) WALL(d.y<0,-p.y/d.y,0,1,0,fl) WALL(d.y>0,(RY-p.y)/d.y,0,-1,0,ceilc)
  WALL(d.z>0,(RZ-p.z)/d.z,0,0,-1,wall)
  if(d.z<0){t=-p.z/d.z;if(t>1e-4f&&t<best){best=t;r=1;nn=v(0,0,1);cc=wall;float x=p.x+d.x*t,y=p.y+d.y*t;if(x>wx0&&x<wx1&&y>wy0&&y<wy1)r=2;}}
  if(r==1&&nn.y==1&&cc.x==fl.x&&cc.y==fl.y){float x=p.x+d.x*best,z=p.z+d.z*best;int k=(int)(x/.17f);float g=.82f+.3f*(((k*7919)%17)/17.f);float f=x/.17f-k;if(f<.03f)g*=.55f;float zz=z+((k*31)%7)*.37f;if(fmodf(zz,1.5f)<.012f)g*=.55f;cc=mul(cc,g);}
  HT=best==bk?htk:-1; *T=best;*N=nn;*C=cc;return r;}
static inline float rnd(unsigned long long*s){*s^=*s<<13;*s^=*s>>7;*s^=*s<<17;return (*s>>40)*(1.f/16777216.f);}
static V hemi(V N,unsigned long long*s){float a=6.2831853f*rnd(s),r=rnd(s),q=sqrtf(r);V u=norm(fabsf(N.x)>.5f?cross(v(0,1,0),N):cross(v(1,0,0),N)),w=cross(N,u);return norm(add(add(mul(u,q*cosf(a)),mul(w,q*sinf(a))),mul(N,sqrtf(1-r))));}
int main(int c,char**g){
  int W=atoi(g[1]),H=atoi(g[2]),S=atoi(g[3]),B=atoi(g[4]);float NS=atof(g[5]);const char*out=g[6]; // B bins over NS nanoseconds
  float cx=atof(g[7]),cy=atof(g[8]),cz=atof(g[9]),lx=atof(g[10]),ly=atof(g[11]),lz=atof(g[12]),fov=atof(g[13]);
  if(B<51){puts("use more than 50 time steps");return 1;}
  V sheet=v(.80f,.78f,.76f),blanket=v(.16f,.30f,.47f),wood=v(.42f,.26f,.15f),dark=v(.10f,.10f,.11f);
  mesh("build/bed.tri"); box(2.34f,.12f,.34f,4.26f,.34f,2.76f,wood,0); box(2.40f,.34f,.40f,4.20f,.60f,2.70f,sheet,0);
  box(2.30f,.0f,.20f,4.30f,1.08f,.30f,wood,0); box(2.38f,0,2.62f,2.46f,.12f,2.70f,wood,0); box(4.14f,0,2.62f,4.22f,.12f,2.70f,wood,0);
  box(1.68f,.0f,.28f,2.14f,.52f,.72f,wood,0); box(1.80f,.52f,.40f,2.02f,.55f,.56f,v(.65f,.16f,.12f),14); box(1.79f,.55f,.41f,2.0f,.58f,.57f,v(.75f,.62f,.25f),-9);
  ell(1.78f,.59f,.60f,.045f,.07f,.045f,v(.85f,.85f,.82f));
  box(.05f,0,.12f,.95f,2.05f,.70f,v(.50f,.36f,.25f),0); box(.49f,.03f,.695f,.51f,2.02f,.705f,dark,0); box(.44f,1.0f,.70f,.46f,1.16f,.73f,dark,0); box(.54f,1.0f,.70f,.56f,1.16f,.73f,dark,0);
  box(1.22f,1.35f,.0f,2.02f,1.92f,.03f,dark,0); box(1.27f,1.40f,.03f,1.97f,1.87f,.035f,v(.80f,.52f,.24f),0); ell(1.62f,1.58f,.035f,.15f,.15f,.012f,v(.85f,.25f,.16f));
  box(wx0-.07f,wy0-.07f,0,wx1+.07f,wy0,.06f,sheet,0);box(wx0-.07f,wy1,0,wx1+.07f,wy1+.07f,.06f,sheet,0);box(wx0-.07f,wy0,0,wx0,wy1,.06f,sheet,0);box(wx1,wy0,0,wx1+.07f,wy1,.06f,sheet,0);
  box((wx0+wx1)/2-.02f,wy0,.0f,(wx0+wx1)/2+.02f,wy1,.04f,sheet,0);box(wx0,(wy0+wy1)/2-.02f,.0f,wx1,(wy0+wy1)/2+.02f,.04f,sheet,0);
  box(.95f,.0f,1.35f,2.15f,.018f,3.15f,v(.70f,.62f,.50f),0); box(1.03f,.018f,1.43f,2.07f,.02f,3.07f,v(.62f,.27f,.20f),0);
  box(1.94f,2.05f,1.74f,1.96f,2.70f,1.76f,dark,0); // the cord
  if(getenv("IR")){ // writes W*H floats: apparent temperature in C (typical values, not measured)
    float*Q=calloc((size_t)W*H,4);V E=v(cx,cy,cz),F=norm(sub(v(lx,ly,lz),E)),R=norm(cross(F,v(0,1,0))),U=cross(R,F);float k=tanf(fov*.00872665f);
    #pragma omp parallel for schedule(dynamic,4)
    for(int y=0;y<H;y++)for(int x=0;x<W;x++){unsigned long long s=88172645463325252ULL^((unsigned long long)(y*W+x+1)*0x9E3779B97F4A7C15ULL);for(int q=0;q<6;q++)rnd(&s);float acc=0;
      for(int a=0;a<S;a++){float sx=((x+rnd(&s))/W*2-1)*k*W/H,sy=(1-(y+rnd(&s))/H*2)*k;V p=E,d=norm(add(add(F,mul(R,sx)),mul(U,sy)));float w=1,sum=0;
        {V e=sub(LIGHT,p);float b=dot(e,d),q=dot(e,e)-b*b;if(q<.075f*.075f&&b>0){acc+=36;continue;}}
        for(int m=0;m<2;m++){float T;V nn,cc;int h=hit(p,d,&T,&nn,&cc,0,1e9f);V P=add(p,mul(d,T));float t=20.f+.7f*(P.y-1.3f);
          if(h==2)t=14.5f; else if(HT>0)t=HT; else {float gx=(P.x-2.86f)/.30f,gz=(P.z-1.4f)/1.0f;(void)gx;(void)gz;
            float lx2=P.x-LIGHT.x,lz2=P.z-LIGHT.z;if(P.y>2.6f)t+=4.f*expf(-(lx2*lx2+lz2*lz2)/.12f);
            if(P.z<.31f&&P.y<1.09f)t+=1.6f*expf(-((P.x-2.86f)*(P.x-2.86f)+(P.y-.85f)*(P.y-.85f))/.05f);}
          float c0=fabsf(dot(nn,d)),em=m?1.f:.94f-.22f*powf(1-c0,4);sum+=w*em*t;w*=1-em;if(m||w<=0)break;p=add(P,mul(nn,2e-4f));d=hemi(nn,&s);}
        acc+=sum;}
      Q[y*W+x]=acc/S;}
    FILE*f=fopen(out,"wb");fwrite(Q,4,(size_t)W*H,f);fclose(f);return 0;}
  int nb=B+1; size_t N=(size_t)W*H*3*(nb+1); float*I=calloc(N,4); if(!I){puts("no memory");return 1;}
  V E=v(cx,cy,cz),F=norm(sub(v(lx,ly,lz),E)),R=norm(cross(F,v(0,1,0))),U=cross(R,F); float k=tanf(fov*.00872665f);
  const float LC=0.299792458f; // metres per nanosecond
  #pragma omp parallel for schedule(dynamic,4)
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){unsigned long long s=88172645463325252ULL^((unsigned long long)(y*W+x+1)*0x9E3779B97F4A7C15ULL);for(int q=0;q<6;q++)rnd(&s);
    float*px=I+(size_t)(y*W+x)*3*(nb+1);
    for(int a=0;a<S;a++){float sx=((x+rnd(&s))/W*2-1)*k*W/H,sy=(1-(y+rnd(&s))/H*2)*k;V p=E,d=norm(add(add(F,mul(R,sx)),mul(U,sy))),th=v(1,1,1);float len=0;
      if(E.z<0){float t=-(E.z+2e-3f)/d.z,X=E.x+d.x*t,Y=E.y+d.y*t;int gl=X>wx0&&X<wx1&&Y>wy0&&Y<wy1;
        if(!gl){int fr=X>wx0-.09f&&X<wx1+.09f&&Y>wy0-.12f&&Y<wy1+.09f;float row=floorf(Y/.075f),u=X/.23f+(((int)row)&1)*.5f,g=(Y/.075f-row<.13f||u-floorf(u)<.05f)?.6f:.8f+.35f*((((int)(floorf(u)*37+row*91))&15)/15.f);if(fr)g=2.0f;
          px[3*nb]+=.0085f*g;px[3*nb+1]+=.0105f*g;px[3*nb+2]+=.0165f*g;continue;}
        p=add(E,mul(d,t));}
      {V e=sub(LIGHT,p);float b=dot(e,d),q=dot(e,e)-b*b;float rr=.075f*.075f; if(q<rr&&b>0){float T;V N2,C2;int h=hit(p,d,&T,&N2,&C2,0,1e9f);if(!h||T>b){px[0]+=14;px[1]+=12;px[2]+=8.5f;continue;}}} // the bulb itself, bin 0
      for(int m=0;m<14;m++){float T;V nn,cc;int h=hit(p,d,&T,&nn,&cc,0,1e9f);if(!h)break;
        if(m)len+=T;
        if(h==2){float*z=px+3*nb;z[0]+=th.x*.010f;z[1]+=th.y*.021f;z[2]+=th.z*.050f;break;} // night sky, always there
        p=add(add(p,mul(d,T)),mul(nn,2e-4f));th=had(th,cc);
        V e=sub(LIGHT,p);float r2=dot(e,e),r=sqrtf(r2);V l=mul(e,1/r);float co=dot(nn,l);
        if(co>0&&!hit(p,l,&T,&nn,&cc,1,r-.09f)){float w=co/(r2)*1.15f;float tn=(len+r)/LC;int b=tn<NS?(int)(tn/NS*(B-50)):B-50+(int)((tn-NS)/1.4f);if(b>=B)b=B;float*z=px+3*b;z[0]+=th.x*w*1.0f;z[1]+=th.y*w*.80f;z[2]+=th.z*w*.54f;}
        else if(0){}
        if(m>3){float qv=fmaxf(th.x,fmaxf(th.y,th.z));if(rnd(&s)>qv)break;th=mul(th,1/qv);}
        V N3=nn; // normal was overwritten only by shadow hits that report nothing
        d=hemi(N3,&s);}
    }
    for(int i=0;i<3*(nb+1);i++)px[i]/=S;
  }
  FILE*f=fopen(out,"wb");fwrite(I,4,N,f);fclose(f);printf("%d x %d, %d bins + sky\n",W,H,nb);return 0;}
