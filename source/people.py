from kit import *
import kit,os,sys,json,struct
# ------------------------------------------------------------------ person
c40,s40=np.cos(np.radians(40)),np.sin(np.radians(40));SH=A([.185,1.235,0]);D=A([s40,-c40,0]);EL=SH+D*.24;WR=EL+D*.215+A([0,0,.015])
def mir(v,s):return A([v[0]*s,v[1],v[2]])
B={'hips':(None,(0,.78,0),(0,.86,0)),'spine':('hips',(0,.88,0),(0,1.08,0)),'chest':('spine',(0,1.1,0),(0,1.24,0)),'neck':('chest',(0,1.27,0),(0,1.36,0)),'head':('neck',(0,1.38,0),(0,1.75,0))}
for s,n in((1,'L'),(-1,'R')):
    fd=A([D[0]*s,D[1],0]);w=mir(WR,s)
    B.update({'arm'+n:('chest',mir(SH,s),mir(EL,s)),'fore'+n:('arm'+n,mir(EL,s),w),'hand'+n:('fore'+n,w,w+fd*.07),'fing'+n:('hand'+n,w+fd*.085,w+fd*.17),'index'+n:('hand'+n,w+fd*.085+A([0,0,.035]),w+fd*.17+A([0,0,.035])),'thumb'+n:('hand'+n,w+fd*.03+A([0,0,.045]),w+fd*.08+A([0,0,.09])),
     'leg'+n:('hips',(.09*s,.76,0),(.1*s,.43,.01)),'shin'+n:('leg'+n,(.1*s,.43,.01),(.105*s,.09,0)),'foot'+n:('shin'+n,(.105*s,.09,0),(.11*s,.03,.13)),
     'eye'+n:('head',(.078*s,1.645,.135),(.078*s,1.645,.2)),'lid'+n:('head',(.078*s,1.645,.135),(.078*s,1.7,.135)),'brow'+n:('head',(.085*s,1.765,.2),(.085*s,1.78,.2))})
# leaf bones named *D carry the skin. people.js scales them for body shape, so nothing further down the chain inherits the scale
for n in('hips','spine','chest','armL','armR','foreL','foreR','legL','legR','shinL','shinR'):B[n+'D']=(n,B[n][1],B[n][2])
def trunk(p):
    q=side(p);d=U(.09,ell(p,(0,1.15,0),(.18,.16,.125)),ell(p,(0,.965,.04),(.2,.2,.175)),ell(p,(0,.82,.01),(.19,.12,.155)))
    return sm(d,cap(q,(.03,1.235,-.005),(.175,1.23,0),.082,.075),.05)
def shirt(p):
    q=side(p);y=Y(p);th=np.arctan2(X(p),Z(p))
    d=U(.09,ell(p,(0,1.15,0),(.18,.16,.125)),ell(p,(0,.965,.04),(.2,.2,.175)),ell(p,(0,.82,.01),(.19,.12,.155)))
    d=sm(d,cap(q,(.03,1.235,-.005),(.175,1.23,0),.082,.075),.05)
    sl=cap(q,SH-D*.02,SH+D*.2,.074,.093);sl=smx(sl,(q-(SH+D*.165))@D,.012);d=sm(d,sl,.035)
    d=d+.0045*np.sin(y*62+X(q)*30)*g(y,1.09,.07)*g(X(q),.17,.06)+.004*np.sin(th*7+y*20)*g(y,.8,.07)
    d=smx(d,.768+.008*np.sin(th*5)-y,.012);d=smx(d,-ell(p,(0,1.335,.035),(.088,.06,.09)),.014);return d
def collar(p):
    r=np.hypot(X(p)/1.0,(Z(p)-.018)/1.0);return np.hypot(r-.083,Y(p)-1.3+.30*(Z(p)-.02)*(Z(p)>0)*.6)-.015
def pants(p):
    q=side(p);y=Y(p);d=ell(p,(0,.765,.005),(.178,.105,.142));L=cap(q,(.09,.74,0),(.1,.42,.012),.1,.08);L=sm(L,cap(q,(.1,.42,.012),(.106,.09,0),.08,.073),.03)
    L=L+.006*np.sin(y*85+Z(p)*30)*g(y,.16,.07)+.005*np.sin(y*70-Z(p)*40)*g(y,.43,.05);L=sm(L,np.hypot(np.hypot(X(q)-.106,Z(q))-.07,y-.095)-.017,.012)
    d=sm(d,L,.045);return smx(d,.075-y,.01)
def shoe(p):
    q=side(p);d=U(.05,ell(q,(.108,.075,0),(.06,.062,.075)),ell(q,(.112,.055,.095),(.066,.05,.085)));d=smx(d,.03-Y(p),.008);return sm(d,np.hypot(np.hypot(X(q)-.107,Z(q)+.002)-.050,Y(q)-.108)-.0135,.012)
def sole(p):
    q=side(p);r=np.minimum(np.hypot((X(q)-.108)/.072,(Z(q)-.005)/.092),np.hypot((X(q)-.112)/.077,(Z(q)-.098)/.095));return smx((r-1)*.07,np.abs(Y(p)-.02)-.018,.014)
def lace(p):
    q=side(p);return np.min([cap(q,(.085,.108-.013*i,.045+.026*i),(.138,.108-.013*i,.05+.026*i),.0075) for i in range(3)],axis=0)
def hand(s):
    def f(p):
        q=p*A([s,1,1]);w=WR;d=cap(q,EL-D*.06,EL+D*.06,.045,.044);d=sm(d,cap(q,EL+D*.06,w,.044,.034),.03)
        d=sm(d,ell(q-(w+D*.052),(0,0,0),(.036,.05,.05)),.03);n=A([c40,s40,0])
        for i,(z,l,r) in enumerate(((.035,.085,.0205),(0,.095,.021),(-.034,.078,.019))):
            a=w+D*.085+A([0,0,z]);m=a+D*l*.5+n*.004;b=a+D*l-n*.014;d=sm(d,np.minimum(cap(q,a,m,r),cap(q,m,b,r,r*.95)),.009)
        a=w+D*.03+A([0,0,.035]);return sm(d,cap(q,a,a+D*.05+A([0,0,.045]),.023,.02),.014)
    return f
def skull(p):
    q=side(p);d=U(.07,ell(p,(0,1.665,-.015),(.2,.215,.2)),ell(p,(0,1.525,.025),(.158,.135,.152)),ell(q,(.095,1.535,.085),(.072,.07,.07)),ell(p,(0,1.42,.085),(.075,.055,.065)))
    d=sm(d,cap(p,(0,1.24,-.005),(0,1.42,0),.062,.066),.045);d=sm(d,ell(p,(0,1.735,.13),(.13,.03,.06)),.05);return d
def headf(p):
    q=side(p);d=skull(p);n=U(.02,ell(p,(0,1.583,.225),(.041,.044,.062)),ell(q,(.027,1.572,.2),(.021,.02,.026)));d=sm(d,n,.022)
    e=ell(q,(.208,1.6,-.015),(.032,.064,.046));e=smx(e,-ell(q,(.236,1.603,-.004),(.017,.04,.026)),.01);d=sm(d,e,.016)
    d=smx(d,-ell(p,MC,MR),.012);d=smx(d,-ell(q,(.078,1.645,.135),(.088,.092,.09)),.012);return d
MC=(0,1.472,.2);MR=(.078,.040,.1)
def bag(p):return smx(ell(p,MC,A(MR)*1.12),skull(p)+.022,.006)
def teeth(p):return smx(smx(ell(p,MC,A(MR)*1.02),skull(p)+.006,.004),1.484-Y(p),.005)
def tongue(p):return smx(ell(p,(0,1.437,.165),(.048,.022,.05)),skull(p)+.004,.004)
def mk(fn):return lambda p:fn(p,X(p),Y(p)-1.472,np.exp(-(X(p)/.115)**2-((Y(p)-1.465)/.075)**2)*np.clip((Z(p)-.03)/.07,0,1))
def dy(v):o=np.zeros((len(v),3));o[:,1]=v;return o
def shout(p,x,y,w):o=dy(np.where(y<0,y*1.25-.012,y*.35)*w);o[:,0]=-x*.12*w;chin=np.exp(-(x/.12)**2-((Y(p)-1.41)/.05)**2)*np.clip((Z(p)-.0)/.07,0,1);o[:,1]-=.03*chin*(1-w);return o
KEYS={'close':mk(lambda p,x,y,w:dy(-y*.86*w)),'smile':mk(lambda p,x,y,w:dy((.036*(np.abs(x)/.075)**1.8-.008)*w)+np.stack([x*.18*w,0*x,0*x],1)),'frown':mk(lambda p,x,y,w:dy((-.040*(np.abs(x)/.075)**1.8+.014)*w)),'shout':mk(shout)}
def hair(p):
    q=side(p);s=ell(p,(0,1.69,-.03),(.216,.225,.212));s=smx(s,-(Y(p)-1.70+.95*(-Z(p)-.03)*(Z(p)<-.03)*1.0-.35*np.maximum(Z(p)-.05,0)*0),.02);s=smx(s,-ell(p,(0,1.63,.16),(.178,.222,.17)),.02)
    sb=ell(q,(.196,1.665,.045),(.02,.07,.032));s=sm(s,sb,.02);rng=np.random.RandomState(4);d=s
    for i in range(17):
        a=rng.uniform(-1.15,1.15);b=rng.uniform(-.9,.55);base=A([.17*np.sin(a),1.79+.075*np.cos(a),-.05+.15*b]);tip=base+A([.10*np.sin(a)+.05,.10+.05*rng.rand(),.07+.05*rng.rand()]);mid=(base+tip)/2+A([-.02,.03,-.015]);d=sm(d,np.minimum(cap(p,base,mid,.052,.036),cap(p,mid,tip,.036,.006)),.022)
    return d
def eyeb(p):return np.linalg.norm(side(p)-A([.078,1.645,.135]),axis=-1)-.083
def pup(p):
    q=side(p);e=np.linalg.norm(q-A([.078,1.645,.135]),axis=-1)-.0855;return smx(e,np.hypot(X(q)-.074,Y(q)-1.645)-.0175,.004)*1.0 if False else np.maximum(np.maximum(e,np.hypot(X(q)-.074,Y(q)-1.645)-.0185),.18-Z(q))
def lidf(p):
    q=side(p)-A([.078,1.645,.135]);r=np.linalg.norm(q,axis=-1);return smx(r-.0925,-(Y(q)-.002-Z(q)*.55)*.87,.005)
def s2(p,a,b,r1,r2=None):
    z=np.zeros(p.shape[:-1]+(3,));z[...,:2]=p[...,:2];return cap(z,(*a,0),(*b,0),r1,r2)
def plate(base,lo,hi,reg,k=.006):return smx(smx(base-hi,lo-base,k),reg,k)
def browf(p):
    q=side(p);d=np.minimum(s2(q,(.030,1.792),(.088,1.812),.0135,.0155),s2(q,(.088,1.812),(.150,1.788),.0155,.007));return smx(plate(skull(p),-.012,.017,d,.009),-Z(p),.01)

# ------------------------------------------------------------------ hair
def lines2(p,n,a=.004):return a*np.sin(np.arctan2(X(p),Z(p)+.03)*n)
def face(p,c=(0,1.60,.2),r=(.172,.25,.2)):return ell(p,c,r)
def crop(p):
    q=side(p);s=ell(p,(0,1.672,-.022),(.214,.222,.211));cut=1.70-.95*np.clip(-Z(p)-.03,0,.17)
    s=smx(s,cut-Y(p),.015);s=smx(s,-ell(p,(0,1.63,.16),(.178,.222,.17)),.02);s=sm(s,ell(q,(.196,1.665,.045),(.018,.065,.03)),.02);return s+.0025*np.sin(Y(p)*90+X(p)*40)*np.sin(X(p)*110+Z(p)*60)
def bob(p):
    q=side(p);s=U(.05,ell(p,(0,1.685,-.03),(.242,.235,.235)),ell(q,(.165,1.545,-.045),(.085,.12,.13)),ell(p,(0,1.55,-.12),(.17,.125,.115)))
    s=sm(s,ell(q,(.19,1.475,-.02),(.062,.05,.09)),.03);th=np.arctan2(X(p),Z(p)+.03);s=s+.0055*np.sin(th*17)*np.clip((1.93-Y(p))/.1,0,1)
    f=smx(ell(p,(0,1.6,.24),(.168,.26,.26)),Y(p)-(1.838+.009*np.abs(np.sin(X(p)*30+.6))),.012);s=smx(s,-f,.02);return smx(s,-cap(p,(0,1.2,.02),(0,1.5,.03),.13,.12),.03)
def curls(p,cut=None):
    rng=np.random.RandomState(7);d=ell(p,(0,1.80,-.05),(.275,.235,.235));n=64;i=np.arange(n)+.5;ph=np.arccos(1-2*i/n);t=np.pi*(1+5**.5)*i
    for a,b in zip(ph,t):
        c=A([.272*np.sin(a)*np.cos(b),1.80+.232*np.cos(a),-.05+.232*np.sin(a)*np.sin(b)]);d=sm(d,np.linalg.norm(p-c,axis=-1)-rng.uniform(.05,.072),.018)
    d=sm(d,ell(side(p),(.215,1.64,-.05),(.06,.09,.1)),.04);return smx(d,-ell(p,(0,1.58,.27),(.186,.292,.29)),.02)
def bun(p):
    q=side(p);s=ell(p,(0,1.675,-.022),(.217,.226,.213));s=smx(s,1.66-.6*np.clip(-Z(p)-.03,0,.17)-Y(p),.015);s=smx(s,-ell(p,(0,1.62,.17),(.176,.236,.17)),.02);s=sm(s,ell(q,(.198,1.65,.05),(.014,.075,.022)),.02)
    s=s+.0045*np.sin(np.arctan2(X(p),Z(p)+.04)*19);c=p-A([0,1.985,-.04]);r=np.linalg.norm(c/A([1.12,.92,1.05]),axis=-1);b=r-.098+.006*np.sin(np.arctan2(X(c),Z(c))*2+Y(c)*62+r*20)
    t=np.hypot(np.hypot(X(c),Z(c))-.055,Y(c)+.088)-.022;d=np.minimum(sm(s,b,.012),t);return np.min([d,cap(p,(.05,2.05,-.02),(.10,2.12,.01),.014,.005),cap(p,(-.03,2.05,-.05),(-.075,2.11,-.04),.013,.005)],axis=0)
def mohawk(p):
    d=smx(crop(p)+.002,1.60-Y(p),.01);rng=np.random.RandomState(3);m=None
    for i,a in enumerate(np.linspace(-.72,1.95,10)):
        u=A([0,np.cos(a),-np.sin(a)]);b=A([0,1.672,-.02])+u*.185;L=.225-.05*abs(a-.1)+.02*(i%2);t=b+u*L+A([.018*(-1)**i,0,.035]);k=np.minimum(cap(p*A([1.25,1,1]),b,(b+t)/2,.052,.042),cap(p*A([1.25,1,1]),(b+t)/2,t,.042,.008));m=k if m is None else sm(m,k,.02)
    return sm(d,m*.85,.02)
def strands(p):
    o=[]
    for x,t,h in((-.045,-.10,.13),(0,.03,.17),(.045,.13,.12)):
        a=A([x,1.87,-.02]);b=a+A([t*.25,h*.7,.01]);c=a+A([t*.9,h,.05]);e=a+A([t*1.25,h*.72,.085]);o+=[cap(p,a,b,.0125,.0105),cap(p,b,c,.0105,.0095),cap(p,c,e,.0095,.006)]
    return np.min(o,axis=0)
def beard(p):
    q=side(p);x=X(q);b=skull(p);top=1.49+.13*np.clip((x-.085)/.10,0,1)**1.3
    reg=smx(Y(p)-top,.004+.42*np.clip(1.58-Y(p),0,.3)-Z(p),.035);d=smx(b-.024-.004*np.sin(x*85)*np.sin(Y(p)*70),reg,.02);d=smx(d,-.03-b,.01);d=smx(d,-ell(p,(0,1.478,.19),(.098,.052,.14)),.012);return smx(d,1.358-Y(p),.035)
def tache(p):
    q=side(p);d=np.minimum(s2(q,(.012,1.531),(.062,1.526),.0175,.018),s2(q,(.062,1.526),(.118,1.499),.018,.006));d=plate(skull(p),-.01,.03,d,.014);return smx(d+.002*np.sin(X(q)*150+Y(q)*60),.0-Z(p),.01)
def glasses(p):
    q=side(p);zz=.208-1.1*X(q)**2;d=np.hypot(np.hypot(X(q)-.082,Y(q)-1.645)-.09,Z(q)-zz)-.0115
    return np.min([d,cap(q,(.168,1.66,.172),(.232,1.665,.02),.0095),cap(q,(.232,1.665,.02),(.236,1.635,-.05),.0095)],axis=0)
# ------------------------------------------------------------------ baby, bare legs, shorts, cast
def nappy(p):
    q=side(p);d=ell(p,(0,.765,-.005),(.225,.125,.19));d=sm(d,ell(p,(0,.67,-.01),(.14,.08,.14)),.07);d=smx(d,-cap(q,(.165,.655,0),(.27,.57,0),.075,.09),.03)
    d=smx(d,Y(p)-.86,.012);return d+.005*np.sin(X(p)*70)*g(Y(p),.845,.03)+.004*np.sin(Y(p)*60+X(q)*50)*g(X(q),.12,.05)
def pins(p):q=side(p);c=(.125,.742,.165);return np.minimum(ell(q,c,(.026,.026,.022)),cap(q,(.125,.742,.175),(.07,.725,.192),.009))
def legs(p):
    q=side(p);d=sm(cap(q,(.09,.76,0),(.1,.43,.01),.082,.06),cap(q,(.1,.43,.0),(.105,.09,-.002),.062,.043),.03);d=sm(d,ell(q,(.1,.435,.045),(.038,.045,.03)),.025);d=sm(d,ell(q,(.102,.29,-.022),(.05,.1,.05)),.03);return smx(d,.055-Y(p),.01)
def feet(p):
    q=side(p);d=U(.04,ell(q,(.106,.06,-.005),(.05,.062,.06)),ell(q,(.112,.042,.075),(.06,.042,.08)))
    for i,(x,z,r) in enumerate(((.075,.15,.027),(.11,.158,.022),(.140,.146,.02),(.163,.124,.0175))):d=sm(d,np.linalg.norm(q-A([x,.026,z]),axis=-1)-r,.008)
    return smx(d,.002-Y(p),.006)
def shorts(p):
    q=side(p);y=Y(p);d=ell(p,(0,.765,.005),(.18,.107,.144));L=cap(q,(.09,.74,0),(.108,.48,.012),.102,.108);L=L+.005*np.sin(np.arctan2(X(q)-.1,Z(q))*5)*g(y,.5,.06)
    L=smx(L,.50-y,.01);L=smx(L,-cap(q,(.106,.45,.012),(.103,.53,.012),.09,.08),.01);d=sm(d,L,.04);h=np.hypot(np.hypot(X(q)-.107,Z(q)-.012)-.1,y-.512)-.014;return sm(d,h,.008)
def castf(p):
    d=sm(cap(p,EL-D*.015,WR+D*.03,.083,.07),ell(p,WR+D*.055+A([0,0,.01]),(.06,.058,.066)),.02);d=smx(d,(p-(WR+D*.085))@D,.014);d=smx(d,-((p-(EL-D*.03))@D),.014);u=(p-EL)@D;return d+.0028*np.sin(u*110+Z(p)*25)
def onarm(p,u,z):
    """2D coordinates on the front of the left forearm"""
    n=A([c40,s40,0]);q=p-(EL+D*u);return q@D,q@n
def doodle(k):
    def f(p):
        o=[]
        if k==0:a,b=onarm(p,.07,0);h=np.minimum(np.hypot(a+.004,b-.014)-.0165,np.hypot(a+.004,b+.014)-.0165);h=sm(h,np.abs(a-.012)+np.abs(b)-.022,.01);o=h
        else:
            a,b=onarm(p,.155,0);o=np.min([np.hypot(np.hypot(a,b)-.027,0)-.0048,np.hypot(a+.008,b-.011)-.006,np.hypot(a+.008,b+.011)-.006,np.maximum(np.abs(np.hypot(a,b)-.014)-.004,.003-a)],axis=0)
        return smx(plate(castf(p),-.004,.0055,o,.002),-Z(p)+.02,.002)
    return f
# ------------------------------------------------------------------ outfits
def sleeve(q,r0=.088,r1=.074,r2=.062):
    u=(q-SH)@D;d=sm(cap(q,SH-D*.02,EL,r0,r1),cap(q,EL,WR-D*.012,r1,r2),.02);d=d+.005*np.sin(u*78+Z(q)*22)*g(u,.24,.07);d=np.minimum(d,1);c=cap(q,WR-D*.045,WR,r2+.007,r2+.004);d=sm(d,c,.006);return smx(d,(q-(WR-D*.004))@D,.01)
def neckhole(d,p):return smx(d,-ell(p,(0,1.345,.03),(.092,.07,.093)),.014)
def stand(p,h=1.35,r=.103,fl=.28,gap=.035,w=.0125):
    y=Y(p);R=np.hypot(X(p),Z(p)-.008);d=np.abs(R-(r+fl*(y-1.27)))-w;d=smx(d,np.maximum(y-h-.12*np.clip(-Z(p),0,.1)*1.5,1.235-y),.012);return smx(d,-np.maximum(np.abs(X(p))-gap-.3*np.clip(y-1.27,0,.1),-Z(p)),.012)
def jacket(p):
    q=side(p);y=Y(p);th=np.arctan2(X(p),Z(p));d=trunk(p)-.017;d=sm(d,sleeve(q),.035);d=d+.005*np.sin(y*58+X(q)*30)*g(y,1.02,.10)*g(X(q),.19,.06)
    d=sm(d,smx(trunk(p)-.026+.0025*np.sin(th*46),np.abs(y-.775)-.026,.01),.006);d=smx(d,.752-y,.012);d=neckhole(d,p);d=np.minimum(d,stand(p));return d+.013*g(X(p),0,.0055)*(Z(p)>0)*(y<1.3)
def lapel(p,base,w=.034,y0=1.01):
    q=side(p);r=np.minimum(s2(q,(.092,1.262),(.075,1.17),w*.75,w*1.15),s2(q,(.075,1.17),(.016,y0),w*1.15,.008));return smx(plate(base,-.004,.013,r,.005),-Z(p)+.0,.004)
def on(p,base,x,y,r,h=.012):return plate(base,-.006,h,np.maximum(np.hypot(X(p)-x,Y(p)-y)-r,-Z(p)),.005)
jb=lambda p:trunk(p)-.017
def rounded(p,x,y,a,b,r=.012):
    u=np.abs(X(p)-x)-a+r;v=np.abs(Y(p)-y)-b+r;return np.hypot(np.maximum(u,0),np.maximum(v,0))+np.minimum(np.maximum(u,v),0)-r
front=lambda p,d:np.maximum(d,-Z(p))
def tilt(p,a,c=(0,1.8,0)):
    q=p-A(c);C,S=np.cos(a),np.sin(a);o=q.copy();o[...,1]=q[...,1]*C-q[...,2]*S;o[...,2]=q[...,1]*S+q[...,2]*C;return o
# athlete
def band(p,r=0.):
    y=Y(p)-.22*Z(p)-1.803;d=ell(p,(0,1.672,-.022),(.250,.262,.247))-r;return smx(smx(d,np.abs(y)-(.024 if r==0 else .007),.008),-.055-d,.01)
def bibp(p):d=plate(shirt(p),-.006,.0115,front(p,rounded(p,0,1.045,.108,.092,.02)),.005);return smx(d,-np.min([np.hypot(np.abs(X(p))-.09,Y(p)-1.045-s*.074)-.006 for s in(1,-1)],axis=0),.003)
def seven(p):d=np.minimum(s2(p,(-.043,1.10),(.043,1.10),.0135),s2(p,(.043,1.10),(-.012,.99),.0135));return plate(shirt(p),.004,.0175,front(p,d),.003)
# stunt
def shell(p):return ell(p,(0,1.705,-.028),(.272,.262,.268))
def helm(p):
    d=sm(shell(p),ell(side(p),(.205,1.59,-.02),(.07,.115,.12)),.05);d=smx(d,1.50+.25*np.clip(Z(p),-.2,.1)-Y(p),.03);o=ell(p,(0,1.60,.27),(.192,.238,.30));d=smx(d,-o,.02);rim=np.hypot(shell(p)+.004,o)-.016;rim=np.maximum(rim,1.49-Y(p)-.0);d=sm(d,rim,.008);return smx(d,-cap(p,(0,1.2,.02),(0,1.5,.04),.13,.13),.03)
def hstripe(p):d=plate(shell(p),-.005,.011,np.maximum(np.abs(X(p))-.043,1.60-Y(p)-.6*np.clip(Z(p),0,.3)),.006);return smx(d,-ell(p,(0,1.60,.27),(.205,.25,.31)),.006)
def jstripe(p):
    q=side(p);a=plate(jb(p),-.004,.009,np.abs(Y(p)-1.10-.25*X(q))-.024,.005);a=smx(a,X(q)-.150,.006);return a
def armb(t,r,w,e=.012):
    def f(p):
        q=side(p);u=(q-(SH+D*t))@D;R=np.linalg.norm(q-(SH+D*t)-u[...,None]*D,axis=-1);return smx(np.abs(R-r)-e,np.abs(u)-w,.006)
    return f
def zipp(p):return plate(jb(p),-.012,.006,np.maximum(np.abs(X(p))-.0085,np.maximum(.76-Y(p),np.maximum(Y(p)-1.27,-Z(p)))),.004)
# chef
def cband(p):q=tilt(p,-.16,(0,1.83,-.03));r=np.hypot(X(q),Z(q));return smx(np.maximum(r-.206,.0-r),np.abs(Y(q)-.035)-.05,.014)
def chat(p):
    q=tilt(p,-.16,(0,1.83,-.03));d=cap(q,(0,.09,0),(0,.2,0),.175,.2)
    for i in range(8):a=i*np.pi/4+.2;d=sm(d,ell(q,(.165*np.sin(a),.235+.02*np.sin(i*2.3),.165*np.cos(a)),(.098,.10,.098)),.022)
    d=sm(d,ell(q,(.02,.315,0),(.17,.07,.17)),.03);d=d+.006*np.cos(np.arctan2(X(q),Z(q))*16)*g(Y(q),.12,.05);return smx(d,.07-Y(q),.01)
def cbtn(p):return np.min([on(p,jb(p),s*.062,y,.0165,.017) for s in(1,-1) for y in(1.135,1.05,.965,.88)],axis=0)
def cflap(p):return plate(jb(p),-.006,.0075,np.maximum(np.abs(X(p)-.01)-(.088+.10*np.clip(Y(p)-1.1,0,1)),np.maximum(.775-Y(p),np.maximum(Y(p)-1.225,-Z(p)))),.006)
def kerch(p):
    R=np.hypot(X(p),Z(p)-.012);d=np.hypot(R-.117,(Y(p)-1.312+.25*np.clip(Z(p),0,.2)))-.026+.004*np.sin(np.arctan2(X(p),Z(p))*9);k=ell(p,(0,1.262,.15),(.03,.027,.026));q=side(p);return np.minimum(sm(d,k,.01),smx(cap(q,(.01,1.255,.15),(.062,1.185,.165),.014,.032),1.178-Y(q),.01))
# detective
def coat(p):
    q=side(p);y=Y(p);th=np.arctan2(X(p),Z(p));b=trunk(p)-.021;h=np.clip(.86-y,0,.5);sk=(np.hypot(X(p)/(.205+.13*h),(Z(p)-.008)/(.178+.12*h))-1)*.17;sk=smx(sk,np.maximum(y-.92,.475+.008*np.sin(th*4)-y),.014);d=sm(b,sk,.05);d=d+.007*np.sin(th*9)*g(y,.5,.16)
    d=smx(d,.475+.006*np.sin(th*4)-y,.014);d=sm(d,sleeve(q,.094,.082,.07),.035);d=neckhole(d,p);gap=np.maximum(np.abs(X(p)-.012)-.004-.13*np.clip(.70-y,0,1),-Z(p));d=smx(d,-np.maximum(gap,y-.74),.012);return d+.012*g(X(p),.03,.006)*(Z(p)>0)*(y>.74)*(y<1.05)
cb=lambda p:trunk(p)-.021
def ccollar(p):return np.minimum(stand(p,1.385,.108,.5,.05,.014),lapel(p,cb(p),.038,1.0))
def cvee(p):return smx(plate(cb(p),-.004,.0075,np.maximum(np.abs(X(p))-.30*np.clip(Y(p)-1.0,0,1)-.002,Y(p)-1.285),.004),-Z(p),.004)
def ctie(p):q=p;d=np.minimum(s2(q,(0,1.225),(0,1.075),.013,.024),s2(q,(0,1.262),(0,1.235),.022,.015));return plate(cb(p),.0,.0145,np.maximum(d,-Z(p)),.004)
def cbelt2(p):return np.minimum(smx(np.minimum(cb(p),1)-.017,np.abs(Y(p)-.865)-.024,.006),cap(p,(.05,.86,.215),(.075,.74,.235),.017,.022))
def cbtns(p):return np.min([on(p,cb(p),x,y,.0155,.016) for x in(.078,-.035) for y in(.965,)]+[on(p,cb(p),-.05,.965,.001,.001)],axis=0)
def fed(p):
    q=tilt(p,-.10,(0,1.822,-.02));x,y,z=X(q),Y(q),Z(q);r=np.hypot(x/.292,z/.325);br=smx(np.abs(y-.030*np.abs(x/.29)**2.2+.035*np.clip(z/.3,0,1)**2-.02*np.clip(-z/.3,0,1))-.011,(r-1)*.29,.012)
    c=(np.hypot(x/(.217-.22*np.clip(y,0,.3)),z/(.232-.17*np.clip(y,0,.3)))-1)*.2;c=smx(c,np.maximum(y-.195-.02*np.cos(z*10),-.01-y),.04);c=smx(c,-ell(q,(0,.235,-.01),(.045,.07,.17)),.03);c=smx(c,-ell(side(q),(.165,.17,.15),(.05,.07,.09)),.03);return sm(br,c,.018)
def fband(p):
    q=tilt(p,-.10,(0,1.822,-.02));x,y,z=X(q),Y(q),Z(q);c=(np.hypot(x/(.217-.22*np.clip(y,0,.3)),z/(.232-.17*np.clip(y,0,.3)))-1)*.2;return smx(np.abs(c)-.009,np.abs(y-.038)-.022,.005)
# musician
def phband(p):
    r=np.hypot(X(p)/.258,(Y(p)-1.655)/.29);d=np.hypot((r-1)*.262,(Z(p)+.02)*.62)-.0165;d=smx(d,1.63-Y(p),.01);return d
def cups(p):q=side(p);d=ell(q,(.272,1.605,-.012),(.036,.078,.073));return sm(d,cap(q,(.262,1.66,-.02),(.258,1.72,-.02),.02,.016),.012)-.003*0
def cushion(p):q=side(p);return ell(q,(.238,1.604,-.010),(.03,.071,.066))
def cupdot(p):
    q=side(p);d=np.hypot(Y(q)-1.605,Z(q)+.012);return smx(np.abs(X(q)-.306)-.007,np.minimum(np.abs(d-.03)-.007,d-.011),.004)
def note(p):
    d=np.min([np.hypot(X(p)-.052,(Y(p)-1.07)*1.2)-.019,np.hypot(X(p)-.108,(Y(p)-1.082)*1.2)-.019,s2(p,(.066,1.075),(.066,1.142),.0055),s2(p,(.122,1.087),(.122,1.154),.0055),s2(p,(.066,1.14),(.122,1.152),.0095)],axis=0);return plate(jb(p),-.004,.009,front(p,d),.003)
# writer
def scarf(p):
    a=np.arctan2(X(p),Z(p)-.01);R=np.hypot(X(p),Z(p)-.01);y=Y(p)-1.315+.22*np.clip(Z(p),-.05,.2);d=np.minimum(np.hypot(R-.128-.1*np.clip(-Z(p),0,.12),y+.022)-.036,np.hypot(R-.122-.1*np.clip(-Z(p),0,.12),y-.026)-.034);d=d+.004*np.sin(a*13+y*70)
    t=np.minimum(cap(p,(.045,1.28,.155),(.07,1.12,.185),.034,.04),cap(p,(.07,1.12,.185),(.075,.985,.215),.04,.044));t=smx(t,trunk(p)-.05,.014);t=smx(t,.965+.012*np.abs(np.sin(X(p)*140))-Y(p),.006);return sm(d,t,.015)
def wbtn(p):return np.min([on(p,jb(p),.0,y,.0145,.014) for y in(1.03,.95,.87)],axis=0)
def pocket(p):q=side(p);r=rounded(q,.105,.885,.05,.042,.014);d=plate(jb(p),-.004,.009,front(p,r),.006);return d+.004*g(Y(p),.912,.004)
def patch(p):q=side(p);n=EL+A([.02,0,-.062]);return smx(ell(q,n,(.045,.058,.05)),sleeve(q)-.007,.008)
PA=A([.222,1.62,-.13]);PB=A([.262,1.70,.165]);PD=(PB-PA)/np.linalg.norm(PB-PA)
def pencil(p):return smx(cap(p,PA+PD*.035,PB-PD*.045,.0135),np.maximum((p-(PB-PD*.045))@PD,(PA+PD*.035-p)@PD),.003)
def ptip(p):return smx(cap(p,PB-PD*.047,PB,.0135,.004),(PB-PD*.047-p)@PD,.003)
def prub(p):return cap(p,PA+PD*.008,PA+PD*.036,.0135)
# astronaut
def suit(p):
    q=side(p);y=Y(p);u=(q-SH)@D;d=trunk(p)-.036;s=sm(cap(q,SH-D*.02,EL,.103,.09),cap(q,EL,WR-D*.012,.09,.074),.03);s=s+.0065*np.sin(u*85)*np.clip(g(u,.23,.09)+g(u,.04,.05),0,1);s=smx(s,(q-(WR-D*.004))@D,.012);d=sm(d,s,.03)
    d=smx(d,.735-y,.014);d=smx(d,-ell(p,(0,1.36,.02),(.105,.07,.1)),.014);return d+.006*np.sin(y*75)*g(y,.86,.05)
def sring(p):r=np.hypot(X(p),Z(p)-.012);return np.minimum(np.hypot(r-.158,Y(p)-1.318)-.024,smx(np.abs(r-.15)-.02,np.abs(Y(p)-1.30)-.03,.01))
def spanel(p):return sm(box(p,(0,1.075,.215),(.093,.068,.036),.018),box(p,(0,1.0,.21),(.06,.02,.03),.01),.01)
def sbt(x,y,r=.0165):return lambda p:ell(p,(x,y,.252),(r,r,.013))
def sscr(p):return box(p,(.035,1.098,.249),(.042,.026,.009),.006)
def spack(p):
    d=box(p,(0,1.10,-.215),(.165,.205,.082),.045);d=sm(d,box(p,(0,1.335,-.2),(.11,.04,.05),.02),.02);d=d+.008*g(Y(p),1.17,.006)+.008*g(np.abs(X(p)),.06,.005)*(Y(p)<1.17);q=side(p);return np.minimum(d,cap(q,(.115,.93,-.225),(.115,1.05,-.225),.062))
def sstrap(p):q=side(p);return plate(trunk(p)-.036,-.004,.012,np.maximum(np.abs(X(q)-.125-.02*np.sin(Y(p)*12))-.0165,np.maximum(.93-Y(p),-.6)),.005)
def sbelt(p):return smx(trunk(p)-.052,np.abs(Y(p)-.765)-.02,.008)
# soldier
def ahel(p):
    q=side(p);b=ell(p,(0,1.735,-.03),(.262,.225,.272));e=1.80-.125*np.clip((.09-Z(p))/.16,0,1)+.02*np.clip((-Z(p)-.15)/.1,0,1);d=smx(b,e-Y(p),.012);r=np.hypot(b-.004,Y(p)-e)-.0165;return sm(d,r,.012)+.0015*np.sin(X(p)*75)*np.sin(Y(p)*75)*np.sin(Z(p)*75)
def astrap(p):
    q=side(p);d=plate(skull(p),-.006,.010,np.abs(Z(p)-.035+.12*(Y(p)-1.45))-.0115,.004);d=smx(d,Y(p)-1.72,.004);return smx(d,1.35-Y(p),.004)
def abelt(p):return smx(np.abs(trunk(p)-.019)-.013,np.abs(Y(p)-.862)-.0245,.006)
def buckle(p):r=rounded(p,0,.862,.034,.031,.008);return plate(trunk(p)-.02,-.004,.021,front(p,np.maximum(r,-rounded(p,0,.862,.016,.013,.004))),.004)
def apock(p):q=side(p);r=rounded(q,.088,1.085,.043,.044,.01);d=plate(jb(p),-.004,.0105,front(p,r),.005);return d+.007*g(Y(p)-.25*np.abs(X(q)-.088),1.098,.0035)
def apbt(p):q=side(p);return np.min([on(q,jb(p),.088,1.092,.0095,.0165)]+[on(p,jb(p),.0,y,.0105,.012) for y in(1.17,1.06,.96)],axis=0)
def apad(p):q=side(p);return smx(sm(jb(p),sleeve(q),.035)-.011,np.maximum(np.abs(Z(p))-.027,np.maximum(np.abs(X(q)-.155)-.045,1.2-Y(p))),.006)
def ribbon(p):r=np.maximum(np.abs(X(p)-.09)-.021,np.abs(Y(p)-1.135)-.026);return plate(jb(p),.0,.019,front(p,r),.004)
def ribbon2(p):r=np.maximum(np.abs(X(p)-.09)-.007,np.abs(Y(p)-1.135)-.026);return plate(jb(p),.0,.0225,front(p,r),.003)
def medalf(p):
    a=np.arctan2(X(p)-.09,Y(p)-1.077);r=np.hypot(X(p)-.09,Y(p)-1.077);d=r-.034-.007*np.cos(a*5);return plate(jb(p),.004,.024,front(p,d),.006)+.004*g(r,.021,.003)
# inventor
def ib(p):return tilt(p,-.32,(0,2.035,-.02))
def bowl(p):
    q=ib(p);d=ell(q,(0,0,0),(.225,.205,.225));d=smx(d,Y(q)-.0,.006);d=smx(d,-ell(q,(0,.01,0),(.2,.18,.2)),.006);rim=np.hypot(np.hypot(X(q),Z(q))-.215,Y(q))-.0155;return np.minimum(sm(d,rim,.01),1)
def bstripe(p):q=ib(p);return smx(np.abs(ell(q,(0,0,0),(.225,.205,.225)))-.0065,np.abs(Y(q)+.055)-.013,.003)
def soup(p):q=ib(p);return smx(ell(q,(0,0,0),(.205,.19,.205)),Y(q)+.022+.004*np.sin(X(q)*45)*np.sin(Z(q)*40),.006)
def bits(k):
    def f(p):
        q=ib(p);o=[]
        for i in range(3):a=i*2.1+k*1.05+.4;r=.085+.045*((i+k)%2);o.append(ell(q,(r*np.sin(a),-.014,r*np.cos(a)),(.032,.017,.032)) if k==0 else cap(q,(r*np.sin(a)-.02,-.013,r*np.cos(a)),(r*np.sin(a)+.02,-.011,r*np.cos(a)+.018),.0125))
        return np.min(o,axis=0)
    return f
def spoon(p):q=ib(p);return np.minimum(cap(q,(-.05,-.03,.04),(-.27,.20,-.02),.0125,.0145),ell(q,(-.285,.215,-.022),(.03,.03,.022)))
def droop(p):q=ib(p);return np.minimum(cap(q,(.10,-.005,.19),(.105,-.07,.20),.0145,.018),cap(q,(.15,-.004,.155),(.155,-.03,.165),.012,.013))
def abase(p):
    y=Y(p);h=np.clip(.86-y,0,.5);sk=(np.hypot(X(p)/(.20+.09*h),(Z(p)-.008)/(.172+.10*h))-1)*.165;sk=np.maximum(sk,y-.92);return sm(trunk(p)-.004,sk,.05)
def apron(p):
    y=Y(p);w=.098+.115*np.clip((1.08-y)/.16,0,1);r=np.maximum(np.abs(X(p))-w,np.maximum(.49+.6*X(p)**2-y,y-1.175));d=plate(abase(p),-.004,.0135,np.maximum(r,-Z(p)-.02),.007);q=side(p)
    s=plate(trunk(p)-.004,-.004,.012,np.maximum(s2(q,(.085,1.16),(.078,1.33),.014),-1),.005);t=smx(np.abs(trunk(p)-.008)-.009,np.maximum(np.abs(y-.90)-.0135,Z(p)-.05),.004);return np.min([d,s,t],axis=0)
def apkt(p):r=rounded(p,0,.80,.10,.065,.02);d=plate(abase(p),.006,.021,front(p,r),.006);return d+.006*g(X(p),.02,.004)
def tools(p):
    b=abase(p);d=np.min([s2(p,(-.055,.83),(-.06,.915),.0095),np.maximum(np.hypot(X(p)+.061,Y(p)-.925)-.022,-(np.hypot(X(p)+.061,Y(p)-.938)-.011))],axis=0);return plate(b,.003,.018,front(p,d),.004)
def tools2(p):return plate(abase(p),.003,.019,front(p,s2(p,(.055,.83),(.062,.91),.0125)),.004)

# ------------------------------------------------------------------ skin weights
def wt(bn,mul,eps=.03,pw_=4,cut=.05):
    def f(v):
        d=np.stack([seg(v,B[b][1],B[b][2]) for b in bn],1)*A([mul.get(b,1) for b in bn])
        for i,b in enumerate(bn):
            if b[:3] in('leg','shi'):d[:,i]+=np.maximum(0,-v[:,0]*(1 if 'L' in b else -1))*6
        w=1/(d+eps)**pw_;w/=w.sum(1,keepdims=True);w[w<cut]=0;w/=w.sum(1,keepdims=True);return {b:w[:,i] for i,b in enumerate(bn)}
    return f
T3={'hipsD':.62,'spineD':.62,'chestD':.62};TR=['hipsD','spineD','chestD']
shw=wt(TR+['armLD','armRD'],T3)
jw=wt(TR+['armLD','armRD','foreLD','foreRD'],T3)
trw=wt(TR,{})
pw=wt(['hipsD','legLD','legRD','shinLD','shinRD'],{'hipsD':.8},.02,5,.04)
def lgw(v):t=np.clip((.47-v[:,1])/.08,0,1);L=v[:,0]>=0;return {k+s+'D':(t if k=='shin' else 1-t)*(L if s=='L' else ~L) for k in('leg','shin') for s in'LR'}
def apw(v):return coatw(v,.755,.085)
def coatw(v,hi=.84,ln=.17):
    W=jw(v);x,y,z=v.T;up=(y>.87)|(np.abs(x)>.33);arm=sum(W[k] for k in('armLD','armRD','foreLD','foreRD'))*up;t=np.clip((hi-y)/ln,0,1);t=t*t*(3-2*t);fr=np.clip((z+.07)/.14,0,1);lg=t*(.30+.70*fr)*~up;r=np.clip((x+.05)/.10,0,1);tor={k:W[k] for k in TR};s=sum(tor.values())+1e-9
    o={k:W[k]*up for k in('armLD','armRD','foreLD','foreRD')}
    for k in TR:o[k]=tor[k]/s*(1-arm)*(1-lg)
    o['hipsD']=o['hipsD']+(s<1e-6)*(1-lg)*(1-arm);o['legLD']=lg*r*(1-arm);o['legRD']=lg*(1-r)*(1-arm);S=sum(o.values())+1e-9;return {k:a/S for k,a in o.items()}
def headw(v):t=np.clip((v[:,1]-1.33)/.08,0,1);return {'neck':1-t,'head':t}
def near5(k):return ['fore'+k+'D','hand'+k,'fing'+k,'index'+k,'thumb'+k]
# kid: small round nose and chubby cheeks. old: longer nose and ears. people.js sets these once, they are not part of face()
def kid(p):
    c=A([0,1.583,.17]);w=np.exp(-(X(p)/.05)**2-((Y(p)-1.58)/.055)**2)*np.clip((Z(p)-.15)/.05,0,1);o=-(p-c)*.42*w[:,None];q=side(p);k=np.exp(-((X(q)-.135)/.06)**2-((Y(q)-1.53)/.06)**2)*np.clip((Z(q)+.02)/.08,0,1);o[:,0]+=np.sign(X(p))*.030*k;o[:,2]+=.012*k;o[:,1]+=.02*np.exp(-((Y(p)-1.36)/.04)**2)*np.clip(Z(p)/.06,0,1);return o
def old(p):
    w=np.exp(-(X(p)/.05)**2-((Y(p)-1.57)/.055)**2)*np.clip((Z(p)-.17)/.05,0,1);o=A([X(p)*.35*w,-.022*w,.026*w]).T.copy();e=np.clip((np.abs(X(p))-.195)/.03,0,1)*(np.abs(Y(p)-1.6)<.09);o[:,1]+=(Y(p)-1.61)*.35*e;o[:,0]+=np.sign(X(p))*.012*e;return o

# ------------------------------------------------------------------ parts
O_={}
def P(name,mat,f,lo,hi,res,tris,bones,keys=None,occ=()):O_[name]=dict(name=name,mat=mat,f=f,lo=lo,hi=hi,res=res,tris=tris,bones=bones,keys=keys,occ=occ)
HD=['head'];CH=['chestD'];FT=LR('foot')
P('shirt','shirt',shirt,(-.42,.72,-.24),(.42,1.38,.28),.0085,1750,shw,occ=(collar,pants))
P('collar','shirt2',collar,(-.12,1.24,-.11),(.12,1.35,.14),.0055,320,CH,occ=(shirt,))
P('pants','pants',pants,(-.24,.05,-.2),(.24,.9,.2),.0085,1400,pw,occ=(shoe,))
P('shoe','shoe',shoe,(-.2,.01,-.1),(.2,.16,.21),.006,760,FT,occ=(sole,pants));P('sole_','sole',sole,(-.21,-.01,-.11),(.21,.05,.22),.006,360,FT,occ=(shoe,));P('lace','sole',lace,(-.16,.06,.02),(.16,.13,.13),.004,200,FT,occ=(shoe,))
for s,k in((1,'L'),(-1,'R')):
    a=mir(EL-D*.12,s);b=mir(WR+D*.24,s);lo=np.minimum(a,b)-.07;hi=np.maximum(a,b)+.07;lo[2]=-.09;hi[2]=.14
    P('hand'+k,'skin',hand(s),lo,hi,.0058,800,near5(k));P('palm'+k,'skin',(lambda s:lambda p:smx(hand(s)(p),-((p*A([s,1,1])-(EL+D*.12))@D),.01))(s),lo,hi,.0058,610,near5(k))
HK=dict(KEYS,kid=kid,old=old)
P('head','skin',headf,(-.26,1.22,-.25),(.26,1.92,.31),.0072,3050,headw,HK,occ=(shirt,eyeb))
P('bag','mouth',bag,(-.12,1.4,.02),(.12,1.54,.22),.0045,300,HD,KEYS,occ=(teeth,tongue));P('teeth','teeth',teeth,(-.1,1.47,.05),(.1,1.53,.24),.0036,240,HD,KEYS);P('tongue','tongue',tongue,(-.08,1.4,.08),(.08,1.48,.23),.0045,160,HD,KEYS,occ=(teeth,))
P('eyes','white',eyeb,(-.18,1.54,.03),(.18,1.75,.24),.007,520,LR('eye'));P('pupils','ink',pup,(-.12,1.6,.17),(.12,1.69,.235),.0026,140,LR('eye'));P('crease','ink',lambda p:smx(np.hypot(Y(p)-1.645,Z(p)-.135)-.043,np.abs(X(p))-.0032,.002),(-.02,1.59,.08),(.02,1.70,.19),.0022,90,HD);P('lids','skin',lidf,(-.19,1.53,.02),(.19,1.76,.25),.0055,460,LR('lid'));P('brows','hair',browf,(-.19,1.75,-.03),(.19,1.85,.26),.005,340,LR('brow'))
P('hair0','hair',hair,(-.36,1.45,-.29),(.4,2.12,.26),.0085,1700,HD)
P('hair1','hair',bob,(-.3,1.38,-.3),(.3,1.97,.24),.0085,1600,HD,occ=(headf,));P('hair2','hair',curls,(-.4,1.46,-.4),(.4,2.13,.27),.0105,2100,HD)
P('hair3','hair',bun,(-.25,1.5,-.27),(.25,2.15,.22),.008,1700,HD);P('hair4','hair',mohawk,(-.25,1.45,-.5),(.25,2.2,.38),.009,1600,HD);P('hair5','hair',strands,(-.15,1.8,-.06),(.25,2.08,.12),.004,360,HD)
P('crop','hair',crop,(-.24,1.46,-.26),(.24,1.92,.2),.008,800,HD)
P('crop1','hair',lambda p:smx(bob(p),Y(p)-1.84,.01),(-.3,1.38,-.3),(.3,1.9,.24),.0085,1100,HD,occ=(headf,));P('crop2','hair',lambda p:smx(curls(p),Y(p)-1.80,.02),(-.4,1.46,-.4),(.4,1.86,.27),.0105,1300,HD)
P('beard','hair',beard,(-.24,1.33,-.08),(.24,1.68,.24),.007,900,HD,KEYS);P('tache','hair',tache,(-.15,1.47,.05),(.15,1.57,.28),.005,360,HD,KEYS)
P('glasses','blue',glasses,(-.27,1.52,-.08),(.27,1.77,.25),.005,740,HD)
P('nappy_','x',nappy,(-.25,.56,-.22),(.25,.9,.22),.0075,760,['hipsD']);P('pins','x',pins,(-.16,.68,.1),(.16,.80,.22),.0045,120,['hipsD'])
P('legs','skin',legs,(-.2,.04,-.1),(.2,.86,.12),.0075,900,lgw,occ=());P('feet','skin',feet,(-.2,-.01,-.09),(.2,.14,.2),.0055,900,FT)
P('shorts','pants',shorts,(-.25,.47,-.2),(.25,.9,.2),.0085,1100,pw,occ=(legs,))
E2=EL+A([0,0,0]);clo=np.minimum(EL,WR+D*.1)-.1;chi=np.maximum(EL,WR+D*.1)+.1
P('cast_','x',castf,clo,chi,.0065,600,['foreLD']);P('cast_a','x',doodle(0),clo,chi,.0038,130,['foreLD']);P('cast_b','x',doodle(1),clo,chi,.0032,320,['foreLD'])
TL,TH=(-.3,.70,-.24),(.3,1.42,.30)
def TP(n,f,tris,res=.0055,w=trw,lo=TL,hi=TH,occ=()):P(n,'x',f,lo,hi,res,tris,w,occ=occ)
def HP(n,f,tris,res=.007,lo=(-.4,1.4,-.42),hi=(.4,2.35,.44),occ=()):P(n,'x',f,lo,hi,res,tris,HD,occ=occ)
P('jacket','orange',jacket,(-.60,.72,-.24),(.60,1.42,.28),.0085,2000,jw,occ=(pants,))
HP('band_',band,560,.006,(-.26,1.68,-.28),(.26,1.92,.25));HP('band_r',lambda p:band(p,.005),420,.0045,(-.26,1.68,-.28),(.26,1.92,.25));TP('bib',bibp,420,.0055,lo=(-.15,.9,.05),hi=(.15,1.18,.28));TP('seven',seven,130,.0045,lo=(-.08,.95,.05),hi=(.08,1.14,.28))
HP('helm',helm,1200,.0085,occ=(headf,));HP('hstripe',hstripe,420,.006,occ=());TP('jstripe',jstripe,420,.0055,occ=());P('jarm','x',armb(.11,.088,.017),(-.42,1.0,-.12),(.42,1.28,.12),.0055,320,lambda v:{'armLD':(v[:,0]>=0)*1.,'armRD':(v[:,0]<0)*1.});TP('zip',zipp,160,.0045)
HP('cband',cband,360,.007);HP('chat',chat,1100,.0095,occ=(cband,));TP('cbtn',cbtn,480,.0045,lo=(-.1,.84,.05),hi=(.1,1.18,.28));TP('cflap',cflap,420,.006,occ=(cbtn,));TP('kerch',kerch,620,.006,lo=(-.17,1.14,-.16),hi=(.17,1.38,.24))
P('coat','x',coat,(-.62,.45,-.28),(.62,1.42,.30),.009,2350,coatw);TP('ccollar',ccollar,640,.0055,lo=(-.2,.96,-.2),occ=());TP('cvee',cvee,160,.0055);TP('ctie',ctie,160,.0045,lo=(-.05,1.03,.05),hi=(.05,1.32,.28));TP('cbelt',cbelt2,480,.0062,w=coatw);TP('cbtns',cbtns,140,.0045,lo=(-.1,.93,.05),hi=(.12,1.0,.30))
HP('fed',fed,1050,.0085,occ=(headf,));HP('fband',fband,360,.006)
HP('phband',phband,420,.007);HP('cups',cups,520,.007);HP('cushion',cushion,240,.007);HP('cupdot',cupdot,240,.0038,(-.33,1.55,-.07),(.33,1.66,.05));TP('note',note,300,.0038,lo=(.02,1.03,.05),hi=(.15,1.18,.28))
TP('scarf',scarf,950,.0065,lo=(-.22,.94,-.23),hi=(.22,1.42,.3),w=trw);TP('wbtn',wbtn,140,.0045,lo=(-.04,.84,.1),hi=(.04,1.06,.28));TP('pocket',pocket,300,.0055,lo=(-.2,.82,.02),hi=(.2,.95,.28));P('patch','x',patch,(-.46,.95,-.16),(.46,1.14,.02),.0055,240,jw)
HP('pencil',pencil,120,.0045,(.16,1.55,-.2),(.32,1.76,.24));HP('ptip',ptip,60,.0035,(.16,1.6,.08),(.32,1.76,.24));HP('prub',prub,60,.004,(.16,1.55,-.2),(.32,1.7,-.05))
P('suit','x',suit,(-.63,.70,-.26),(.63,1.42,.30),.0095,2100,jw,occ=(spanel,sring));P('sring','x',sring,(-.21,1.24,-.2),(.21,1.36,.22),.007,420,CH);TP('spanel',spanel,320,.006,w=CH,lo=(-.13,.95,.14),hi=(.13,1.17,.28))
for n,x,y in(('sb1',-.055,1.105),('sb2',-.055,1.055),('sb3',-.01,1.05),('sb4',.035,1.05)):TP(n,sbt(x,y),50,.0045,w=CH,lo=(x-.03,y-.03,.22),hi=(x+.03,y+.03,.28))
TP('sscr',sscr,60,.0045,w=CH,lo=(-.02,1.06,.22),hi=(.09,1.14,.28));P('spack','x',spack,(-.21,.83,-.33),(.21,1.41,-.1),.0075,680,CH);TP('sstrap',sstrap,360,.0055,w=CH);TP('sbelt',sbelt,320,.0065);P('sarm','x',armb(.13,.101,.017),(-.42,1.0,-.14),(.42,1.28,.14),.0055,320,lambda v:{'armLD':(v[:,0]>=0)*1.,'armRD':(v[:,0]<0)*1.})
HP('ahel',ahel,1000,.008);HP('astrap',astrap,260,.0055,lo=(-.3,1.32,-.2));TP('abelt',abelt,420,.0055);TP('buckle',buckle,120,.0045,lo=(-.06,.81,.1),hi=(.06,.91,.3));TP('apock',apock,320,.005,lo=(-.16,1.02,.02),hi=(.16,1.15,.28));TP('apbt',apbt,240,.004,lo=(-.12,.93,.05),hi=(.12,1.2,.28));TP('apad',apad,240,.0055,w=shw,hi=(.3,1.42,.1))
TP('ribbon',ribbon,60,.0045,lo=(.05,1.09,.05),hi=(.13,1.18,.28));TP('ribbon2',ribbon2,50,.0035,lo=(.07,1.09,.05),hi=(.11,1.18,.28));TP('medal_',medalf,260,.0038,lo=(.03,1.02,.05),hi=(.15,1.13,.28))
HP('bowl',bowl,800,.0065,occ=());HP('bstripe',bstripe,300,.0055);HP('soup',soup,260,.0065);HP('bit0',bits(0),160,.005,(-.2,1.9,-.22),(.2,2.14,.22));HP('bit1',bits(1),160,.005,(-.2,1.9,-.22),(.2,2.14,.22));HP('spoon',spoon,220,.005,(-.36,1.9,-.18),(0,2.36,.12));HP('droop',droop,140,.0055,(.04,1.82,.06),(.22,2.08,.28))
P('apron_','x',apron,(-.29,.45,-.26),(.29,1.36,.32),.0065,1100,apw,occ=(apkt,));P('apkt','x',apkt,(-.15,.7,.05),(.15,.9,.32),.0055,300,apw,occ=(tools,));P('tools','x',tools,(-.12,.8,.05),(.12,.98,.32),.0042,140,apw);P('tools2','x',tools2,(0,.8,.05),(.12,.98,.32),.0045,70,apw)

# meshes in the file: name -> [(part, colour)]. Colour None: tinted by its material in people.js. Otherwise colours are baked in the vertices (material "paint")
G={k:[(k,None)] for k in('shirt','collar','pants','shoe','head','eyes','pupils','lids','brows','hair0','hair1','hair2','hair3','hair4','hair5','crop','crop1','crop2','beard','tache','glasses','legs','feet','shorts','jacket')}
G.update(pupils=[('pupils',None),('crease',None)],hands=[('handL',None),('handR',None)],palms=[('palmL',None),('palmR',None)],sole=[('sole_',None),('lace',None)],mouth=[('bag','#5c1826'),('teeth','#fffaf0'),('tongue','#e0707a')],
 nappy=[('nappy_','#fbfaf4'),('pins','#ff86b6')],cast=[('cast_','#f7f3ea'),('cast_a','#e5483c'),('cast_b','#4a80e0')],
 athlete=[('band_','#ffffff'),('band_r','#e5483c'),('bib','#ffffff'),('seven','#262230')],
 stunt=[('helm','#e5483c'),('hstripe','#ffffff'),('jstripe','#ffffff'),('jarm','#ffffff'),('zip','#b9c3cf')],
 chef=[('cband','#ffffff'),('chat','#ffffff'),('cbtn','#3a3550'),('cflap','#ffffff'),('kerch','#e5483c')],
 detective=[('coat','#d9b27a'),('cvee','#ffffff'),('ctie','#b8433a'),('ccollar','#cfa468'),('cbelt','#a8763f'),('cbtns','#6b4226'),('fed','#8a5a3c'),('fband','#3a2a2a')],
 musician=[('phband','#ff6fa8'),('cups','#ff6fa8'),('cushion','#3a3550'),('cupdot','#ffffff'),('note','#ffd23f'),('zip','#ffd23f')],
 writer=[('scarf','#f0b03a'),('wbtn','#fbf0d8'),('pocket','#2f857b'),('patch','#a8693c'),('pencil','#ffd23f'),('ptip','#f0cf9c'),('prub','#ff86b6')],
 astronaut=[('suit','#f4f5f8'),('sring','#8b92a0'),('spanel','#cdd4de'),('sb1','#e5483c'),('sb2','#ffd23f'),('sb3','#5fb554'),('sb4','#4a80e0'),('sscr','#2c6f9e'),('spack','#dfe3ea'),('sstrap','#8b92a0'),('sbelt','#f08a2c'),('sarm','#f08a2c')],
 soldier=[('ahel','#747f45'),('astrap','#4a3a2c'),('abelt','#6b4a2e'),('buckle','#ffc933'),('apock','#8a9554'),('apbt','#ffc933'),('apad','#66713c')],
 medal=[('ribbon','#e5483c'),('ribbon2','#ffffff'),('medal_','#ffc933')],
 inventor=[('bowl','#ffffff'),('bstripe','#e5483c'),('soup','#f59a2c'),('bit0','#e0602a'),('bit1','#5fb554'),('spoon','#b9c3cf'),('droop','#f59a2c'),('apron_','#4a80e0'),('apkt','#3768c4'),('tools','#c6ced8'),('tools2','#e5483c')])
CD='/tmp/people_parts';kb=kit.build
def build2(P,aof):
    # start the grid off the round numbers: a flat face exactly on a grid plane gives broken triangles
    P=dict(P,lo=A(P['lo'],float)-P['res']*A([.37,.41,.33]));l=P['lo'];h=A(P['hi']);m=9
    for i in range(3):
        j,k=(i+1)%3,(i+2)%3;q=np.zeros((60,60,3));q[...,j]=np.linspace(l[j],h[j],60)[:,None];q[...,k]=np.linspace(l[k],h[k],60)
        for e in(l[i],h[i]):q[...,i]=e;m=min(m,P['f'](q).min())
    if m<0:print('CUT OPEN BY ITS BOUNDS:',P['name'],m)
    return kb(P,lambda p:np.min([f(p) for f in(P['f'],)+tuple(P['occ'])],axis=0))
kit.build=build2
def make(names):
    os.makedirs(CD,exist_ok=True)
    for n in names:export(f'{CD}/{n}.glb',B,[dict(O_[n])])
CT={5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def read(path):
    b=open(path,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);bn=b[28+n:]
    def acc(i):
        a=j['accessors'][i];c=NC[a['type']];o=np.zeros((a['count'],c),CT[a['componentType']])
        if 'bufferView' in a:
            v=j['bufferViews'][a['bufferView']];o=np.frombuffer(bn,CT[a['componentType']],a['count']*c,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c).copy()
        if 'sparse' in a:
            s=a['sparse'];vi=j['bufferViews'][s['indices']['bufferView']];vv=j['bufferViews'][s['values']['bufferView']];ix=np.frombuffer(bn,CT[s['indices']['componentType']],s['count'],vi.get('byteOffset',0)+s['indices'].get('byteOffset',0));o[ix]=np.frombuffer(bn,CT[a['componentType']],s['count']*c,vv.get('byteOffset',0)+s['values'].get('byteOffset',0)).reshape(-1,c)
        return o
    return j,acc
def pack(path='out/person.glb'):
    """joins the part files on one skeleton and stores normals, weights and colours as bytes"""
    j0=None;blob=bytearray();J=dict(asset={'version':'2.0','generator':'people.py'},extensionsUsed=['KHR_mesh_quantization'],extensionsRequired=['KHR_mesh_quantization'],accessors=[],bufferViews=[],meshes=[],materials=[]);tot={}
    def add(a,typ,ct,norm=False,target=None,mm=False):
        while len(blob)%4:blob.append(0)
        v=dict(buffer=0,byteOffset=len(blob),byteLength=a.nbytes)
        if target:v['target']=target
        blob.extend(a.tobytes());J['bufferViews'].append(v);d=dict(bufferView=len(J['bufferViews'])-1,componentType=ct,count=len(a),type=typ)
        if norm:d['normalized']=True
        if mm:d['min']=a.min(0).tolist();d['max']=a.max(0).tolist()
        J['accessors'].append(d);return len(J['accessors'])-1
    ml={};nodes=None;skin=None
    for g_,ps in G.items():
        V=[];N=[];C=[];JO=[];W=[];I=[];K={};off=0;names=[]
        for pn,col in ps:
            j,acc=read(f'{CD}/{pn}.glb');pr=j['meshes'][0]['primitives'][0];at=pr['attributes'];v=acc(at['POSITION']);sk=j['skins'][0]
            jn=[j['nodes'][x]['name'] for x in sk['joints']]
            if nodes is None:nodes=j;skin=sk;ref=jn;ibm=acc(sk['inverseBindMatrices'])
            assert jn==ref
            c=acc(at['COLOR_0']);ao=c[:,0]/(65535 if c.dtype==np.uint16 else 255 if c.dtype==np.uint8 else 1);cc=np.zeros((len(v),4),np.uint8)
            cc[:,:3]=(ao[:,None]*255).round() if col is None else [int(col[i:i+2],16) for i in(1,3,5)];cc[:,3]=(ao*255).round() if col else 255
            w=acc(at['WEIGHTS_0']).astype(float);w=np.round(w/w.sum(1,keepdims=True)*255);w[np.arange(len(w)),w.argmax(1)]+=255-w.sum(1)
            V.append(v);N.append(acc(at['NORMAL']));C.append(cc);JO.append(acc(at['JOINTS_0']).astype(np.uint8));W.append(w.astype(np.uint8));I.append(acc(pr['indices']).ravel().astype(np.uint32)+off)
            tn=j['meshes'][0].get('extras',{}).get('targetNames',[]);names=tn or names
            for q,t in zip(tn,pr.get('targets',[])):K.setdefault(q,[]).append(acc(t['POSITION']))
            off+=len(v)
        v=np.concatenate(V);n=np.concatenate(N);n4=np.zeros((len(v),4),np.int8);n4[:,:3]=np.round(n*127);i=np.concatenate(I);tot[g_]=len(i)//3
        mat='paint' if ps[0][1] and g_!='mouth' else 'mouth' if g_=='mouth' else O_[ps[0][0]]['mat']
        if mat not in ml:ml[mat]=len(ml);J['materials'].append({'name':mat})
        no=add(n4,'VEC3',5120,True,34962);J['bufferViews'][-1]['byteStride']=4
        pr=dict(attributes=dict(POSITION=add(v.astype(np.float32),'VEC3',5126,target=34962,mm=True),NORMAL=no,COLOR_0=add(np.concatenate(C),'VEC4',5121,True,34962),JOINTS_0=add(np.concatenate(JO),'VEC4',5121,target=34962),WEIGHTS_0=add(np.concatenate(W),'VEC4',5121,True,34962)),indices=add(i.astype(np.uint16)[:,None],'SCALAR',5123,target=34963),material=ml[mat])
        m=dict(name='m_'+g_,primitives=[pr])
        if names:
            T=[]
            for q in names:
                a=np.concatenate(K[q]).astype(np.float32);a[np.abs(a)<2e-5]=0;nz=np.where(a.any(1))[0];d=dict(componentType=5126,count=len(a),type='VEC3',min=a.min(0).tolist(),max=a.max(0).tolist())
                def raw(x):
                    while len(blob)%4:blob.append(0)
                    J['bufferViews'].append(dict(buffer=0,byteOffset=len(blob),byteLength=x.nbytes));blob.extend(x.tobytes());return len(J['bufferViews'])-1
                if len(nz) and len(nz)<len(a)*.8:d['sparse']=dict(count=len(nz),indices=dict(bufferView=raw(nz.astype(np.uint16)),componentType=5123),values=dict(bufferView=raw(a[nz])))
                else:d['bufferView']=raw(a)
                J['accessors'].append(d);T.append({'POSITION':len(J['accessors'])-1})
            pr['targets']=T;m['extras']={'targetNames':names};m['weights']=[0]*len(T)
        J['meshes'].append(m)
    old=nodes['nodes'];keep=[i for i,n in enumerate(old) if 'mesh' not in n];mp={o:i for i,o in enumerate(keep)};NN=[]
    for i in keep:
        n=dict(old[i]);n.pop('children',None);c=[mp[x] for x in old[i].get('children',[]) if x in mp]
        if c:n['children']=c
        NN.append(n)
    rig=[i for i,n in enumerate(NN) if n['name']=='rig'][0]
    for i,m in enumerate(J['meshes']):NN.append(dict(name=m['name'],mesh=i,skin=0));NN[rig]['children'].append(len(NN)-1)
    J['nodes']=NN;J['scenes']=[{'nodes':[rig]}];J['scene']=0;J['skins']=[dict(joints=[mp[x] for x in skin['joints']],inverseBindMatrices=add(ibm,'MAT4',5126))];J['buffers']=[{'byteLength':len(blob)}]
    while len(blob)%4:blob.append(0)
    t=json.dumps(J,separators=(',',':')).encode();t+=b' '*(-len(t)%4);J['buffers'][0]['byteLength']=len(blob);open(path,'wb').write(struct.pack('<III',0x46546C67,2,28+len(t)+len(blob))+struct.pack('<II',len(t),0x4E4F534A)+t+struct.pack('<II',len(blob),0x004E4942)+blob)
    print(path,os.path.getsize(path)/1024,'KB',sum(tot.values()),'triangles',tot)
if __name__=='__main__':
    """python people.py            rebuild everything
       python people.py coat fed   rebuild only these parts (the rest comes from /tmp/people_parts), then pack"""
    ask=sys.argv[1:];miss=[n for n in O_ if not os.path.exists(f'{CD}/{n}.glb')];make([n for n in O_ if n in ask or n in miss] if ask else list(O_));pack()
