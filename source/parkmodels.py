from kit import *
# ------------------------------------------------------------------ park
def park():
    rng=np.random.RandomState(7);bl=[(A([.62*np.cos(i*2.4)*np.sqrt(i/15),1.75+.75*rng.rand()+.35*(1-i/15),.55*np.sin(i*2.4)*np.sqrt(i/15)]),.36+.16*rng.rand()) for i in range(16)]
    def leaf(p):d=U(.09,*[np.linalg.norm(p-c,axis=-1)-r for c,r in bl]);return d+.018*np.sin(X(p)*17+Z(p)*5)*np.sin(Y(p)*19)*np.sin(Z(p)*16+X(p)*4)
    def trunk(p):
        d=U(.07,cap(p,(0,-.05,0),(.03,.8,0),.17,.12),cap(p,(.03,.8,0),(-.02,1.6,0),.12,.09),cap(p,(.02,1.0,0),(.42,1.55,.05),.07,.045),cap(p,(.02,1.15,0),(-.4,1.62,-.05),.065,.04))
        for a in(.4,1.9,3.3,4.9):d=sm(d,cap(p,(.08*np.cos(a),.12,.08*np.sin(a)),(.34*np.cos(a),-.03,.34*np.sin(a)),.075,.03),.06)
        return smx(d+.009*np.sin(np.arctan2(X(p),Z(p))*9+Y(p)*5),-ell(p,(.02,.72,.16),(.05,.075,.06)),.025)
    part('leaf','leaf',leaf,(-1.25,1.1,-1.15),(1.25,3.1,1.15),.042,4200,0);part('trunk','bark',trunk,(-.5,-.02,-.42),(.55,1.8,.42),.022,2200,0);export('out/tree.glb')
    def plank(p):
        o=[box(p,(0,.42+.006*np.sin(i*3),-.16+i*.11),(.82,.022,.046),.014) for i in range(4)]+[box(p,(0,.62+i*.13,-.225-i*.03),(.82,.05,.018),.013) for i in range(3)];return np.min(o,axis=0)+.0022*np.sin(X(p)*40+Y(p)*60+Z(p)*50)
    def iron(p):
        q=side(p)-A([.62,0,0]);return U(.02,cap(q,(0,0,.2),(0,.38,.17),.026),cap(q,(0,0,-.26),(0,.38,-.18),.026),cap(q,(0,.385,.2),(0,.385,-.2),.024),cap(q,(0,.385,-.2),(0,.95,-.31),.024),cap(q,(0,.42,.18),(0,.62,.2),.02),cap(q,(0,.62,.2),(0,.64,-.23),.022))
    part('plank','wood',plank,(-.86,.36,-.34),(.86,.95,.24),.0125,3000,0);part('iron','iron',iron,(-.68,-.02,-.36),(.68,1.0,.26),.0125,1800,0);export('out/bench.glb')
    def bush(p):return smx(U(.07,*[np.linalg.norm(p-A(c),axis=-1)-r for c,r in(((0,.2,0),.3),((.3,.14,.03),.23),((-.32,.15,0),.24),((.1,.34,-.05),.22),((-.14,.33,.05),.2))])+.014*np.sin(X(p)*24)*np.sin(Y(p)*26)*np.sin(Z(p)*23),-Y(p)-.02,.02)
    part('bush','leaf2',bush,(-.65,-.05,-.4),(.65,.65,.4),.024,1800,0);export('out/bush.glb')
    def cloud(p):return smx(U(.16,*[np.linalg.norm((p-A(c))*A([1,1,1.3]),axis=-1)-r for c,r in(((0,.25,0),.52),((.62,.1,0),.38),((-.66,.08,0),.36),((.28,.42,0),.36),((-.3,.36,0),.33),((1.05,-.02,0),.22))]),-.12-Y(p),.12)
    part('cloud','cloud',cloud,(-1.2,-.25,-.55),(1.4,.95,.55),.045,1500,0);export('out/cloud.glb')
    def bread(p):d=box(p,(0,0,0),(.085,.085,.03),.028);return U(.02,d,ell(p,(0,.07,0),(.1,.045,.031)))
    part('bread','crust',bread,(-.14,-.12,-.06),(.14,.15,.06),.008,500,0);part('crumb','crumb',lambda p:smx(bread(p)+.012,np.abs(Z(p))-.034,.004)if False else box(p,(0,.015,0),(.072,.08,.0335),.02),(-.1,-.09,-.05),(.1,.12,.05),.007,400,0);export('out/bread.glb')
park()
