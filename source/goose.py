from kit import *
# ------------------------------------------------------------------ goose
NK=[A([0,.60,.20]),A([0,.76,.27]),A([0,.93,.265]),A([0,1.08,.26])]
GB={'body':(None,(0,.45,0),(0,.5,-.15)),'neck1':('body',NK[0],NK[1]),'neck2':('neck1',NK[1],NK[2]),'neck3':('neck2',NK[2],NK[3]),'ghead':('neck3',NK[3],(0,1.13,.3)),'jaw':('ghead',(0,1.085,.31),(0,1.06,.42))}
for s,n in((1,'L'),(-1,'R')):GB.update({'wing'+n:('body',(.17*s,.58,.1),(.24*s,.5,-.25)),'gleg'+n:('body',(.09*s,.33,0),(.09*s,.05,.0)),'gfoot'+n:('gleg'+n,(.09*s,.04,0),(.09*s,.02,.1)),'geye'+n:('ghead',(.052*s,1.135,.3),(.052*s,1.14,.33))})
def gbody(p):
    d=U(.12,ell(p,(0,.47,-.02),(.215,.2,.3)),ell(p,(0,.5,.13),(.17,.17,.17)));d=sm(d,cap(p,(0,.54,-.22),(0,.66,-.43),.1,.018),.09)
    for a,b,r,t in((NK[0]-A([0,.06,.03]),NK[0],.115,.085),(NK[0],NK[1],.085,.062),(NK[1],NK[2],.062,.054),(NK[2],NK[3],.054,.058)):d=sm(d,cap(p,a,b,r,t),.045)
    d=sm(d,ell(p,(0,1.115,.285),(.072,.07,.095)),.035);d=sm(d,ell(side(p),(.045,1.09,.31),(.035,.035,.04)),.02)
    y=Y(p);return d+.004*np.sin(y*70+np.arctan2(X(p),Z(p)-.2)*3)*g(y,.72,.1)
def wing(p):
    q=side(p);d=ell(q,(.205,.52,-.06),(.045,.125,.22));d=sm(d,cap(q,(.215,.5,-.2),(.2,.53,-.40),.055,.014),.04);z=Z(p)
    for i in range(3):d=smx(d,-(np.hypot((Y(p)-(.415+i*.055+.02*np.sin(z*9)-.12*(z+.2))),(X(q)-.262))-.011+.03*np.maximum(z+.02,0)*3),.012)
    return d
def beakU(p):q=side(p);d=U(.03,ell(p,(0,1.105,.36),(.044,.03,.06)),ell(p,(0,1.09,.435),(.038,.016,.045)));return smx(smx(d,1.088-Y(p)-.0*Z(p),.006),-ell(q,(.022,1.122,.405),(.007,.006,.012)),.004)
def beakD(p):return smx(U(.03,ell(p,(0,1.083,.36),(.038,.022,.055)),ell(p,(0,1.08,.42),(.031,.013,.04))),Y(p)-1.085,.005)
def gleg(p):q=side(p);return U(.02,cap(q,(.09,.36,-.01),(.09,.19,-.02),.042,.02),cap(q,(.09,.19,-.02),(.09,.035,0),.018,.017),np.linalg.norm(q-A([.09,.19,-.02]),axis=-1)-.026)
def gfoot(p):
    q=side(p);o=[]
    for a in(-.5,0,.5):o.append(cap(q,(.09,.025,-.005),(.09+.13*np.sin(a),.014,.13*np.cos(a)),.017,.014))
    web=smx(np.hypot(X(q)-.09,Z(q)+.0)-.118,np.abs(Y(p)-.013)-.008,.005);web=smx(web,np.abs(np.arctan2(X(q)-.09,Z(q)+.012))*.1-.053,.005);return U(.012,*o,web,cap(q,(.09,.025,0),(.09,.016,-.045),.014,.01))
def geye(p):return np.linalg.norm(side(p)-A([.05,1.142,.315]),axis=-1)-.035
def gpup(p):q=side(p);return np.maximum(np.linalg.norm(q-A([.05,1.142,.315]),axis=-1)-.0372,np.linalg.norm(q-A([.062,1.143,.349]),axis=-1)-.0145)
def glid(p):q=side(p)-A([.05,1.142,.315]);r=np.linalg.norm(q,axis=-1);return smx(np.abs(r-.0385)-.004,-(Y(q)-.006-(X(q))*.65)*.8,.003)
def gw(v):
    bn=['body','neck1','neck2','neck3','ghead'];D_=np.stack([seg(v,GB[b][1],GB[b][2]) for b in bn],1);D_[:,0]=np.maximum(0,D_[:,0]-.17);w=1/(D_+.025)**5;w/=w.sum(1,keepdims=True);w[w<.04]=0;w/=w.sum(1,keepdims=True);return {b:w[:,i] for i,b in enumerate(bn)}
part('gbody','gwhite',gbody,(-.27,.2,-.52),(.27,1.24,.46),.0098,6000,gw);part('wing','gwhite',wing,(-.3,.33,-.46),(.3,.7,.22),.0072,3400,LR('wing'))
part('beakU','beak',beakU,(-.06,1.07,.28),(.06,1.16,.5),.0045,900,['ghead']);part('beakD','beak',beakD,(-.06,1.04,.28),(.06,1.1,.48),.0045,600,['jaw'])
part('gleg','beak',gleg,(-.15,.01,-.08),(.15,.42,.06),.006,1100,LR('gleg'));part('gfoot','beak',gfoot,(-.19,-.01,-.08),(.19,.055,.17),.005,1300,LR('gfoot'))
part('geye','white',geye,(-.1,1.09,.26),(.1,1.2,.37),.0045,700,LR('geye'));part('gpup','ink',gpup,(-.09,1.11,.31),(.09,1.17,.37),.0022,260,LR('geye'));part('glid','gwhite',glid,(-.11,1.09,.25),(.11,1.2,.37),.0036,700,LR('geye'))
export('out/goose.glb',GB)
