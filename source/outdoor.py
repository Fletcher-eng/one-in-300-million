"""Outdoor set models. Run: python outdoor.py [names...]   (no names = all)"""
from kit import *
import time
S=lambda v:np.sin(v)
C=lambda v:np.cos(v)
def rot(p,ax,a,c=(0,0,0)):
    """the point p seen from a shape that was turned by a around axis ax through c"""
    q=p-A(c,float);i,j={'x':(1,2),'y':(2,0),'z':(0,1)}[ax];o=q.copy();o[...,i]=q[...,i]*np.cos(a)+q[...,j]*np.sin(a);o[...,j]=-q[...,i]*np.sin(a)+q[...,j]*np.cos(a);return o+A(c,float)
def cyl(p,c,r,h,rd=.02,ax='y',r2=None):
    q=p-A(c,float);k='xyz'.index(ax);o=[i for i in range(3) if i!=k];l=np.hypot(q[...,o[0]],q[...,o[1]]);rr=r if r2 is None else r+(r2-r)*np.clip((q[...,k]+h)/(2*h),0,1);a=l-(rr-rd);b=np.abs(q[...,k])-(h-rd);return np.hypot(np.maximum(a,0),np.maximum(b,0))+np.minimum(np.maximum(a,b),0)-rd
def tor(p,c,R,r,ax='y'):
    q=p-A(c,float);k='xyz'.index(ax);o=[i for i in range(3) if i!=k];return np.hypot(np.hypot(q[...,o[0]],q[...,o[1]])-R,q[...,k])-r
mn=lambda *d:np.min(np.stack(d),axis=0)
mx=lambda *d:np.max(np.stack(d),axis=0)
fr=lambda v:v-np.floor(v)
groove=lambda v,w:np.exp(-((fr(v+.5)-.5)/w)**2)
def bend(p,a=.06,b=.03,l=0):
    q=p.copy();q[...,0]=p[...,0]+a*S(Y(p)*1.7+.6)-l*Y(p);q[...,1]=p[...,1]+b*S(X(p)*2.3+.4);return q
grain=lambda p,k=.002:k*S(X(p)*41+S(Y(p)*9)*2)*S(Y(p)*37+Z(p)*29)

_export=export
def export(path):
    _export(path);slim(path)
def slim(path):
    """store normals as signed bytes and AO as plain bytes: about a third smaller, three.js reads it natively"""
    import json,struct,os
    b=open(path,'rb').read();n=struct.unpack('<I',b[12:16])[0];J=json.loads(b[20:20+n]);B=b[28+n:];out=bytearray();views=[];done={}
    def put(ai,kind):
        if ai in done:return
        done[ai]=1;a=J['accessors'][ai];v=J['bufferViews'][a['bufferView']];ty={5120:'i1',5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']];w={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);d=np.frombuffer(B,ty,a['count']*w,o).reshape(-1,w)
        nv={}
        if kind=='NORMAL':d=np.concatenate([np.round(np.clip(d,-1,1)*127),np.zeros((len(d),1))],1).astype('i1');a.update(componentType=5120,normalized=True);nv={'byteStride':4}
        if kind=='COLOR_0':d=(d/(65535. if ty=='<u2' else 255. if ty=='u1' else 1.)*255).round().astype('u1');a.update(componentType=5121,normalized=True)
        a.pop('byteOffset',None);a['bufferView']=len(views)
        while len(out)%4:out.append(0)
        views.append(dict(buffer=0,byteOffset=len(out),byteLength=d.nbytes,**nv,target=34963 if kind=='i' else 34962));out.extend(d.tobytes())
    for m in J['meshes']:
        for q in m['primitives']:
            q['attributes'].pop('TEXCOORD_0',None);put(q['indices'],'i')
            for k,i in q['attributes'].items():put(i,k)
    keep=sorted(done);J['accessors']=[J['accessors'][i] for i in keep];mp={i:k for k,i in enumerate(keep)}
    for m in J['meshes']:
        for q in m['primitives']:q['indices']=mp[q['indices']];q['attributes']={k:mp[i] for k,i in q['attributes'].items()}
    while len(out)%4:out.append(0)
    J['bufferViews']=views;J['buffers']=[{'byteLength':len(out)}];e=['KHR_mesh_quantization'];J['extensionsUsed']=e;J['extensionsRequired']=e
    for m in J['materials']:
        for k in list(m):
            if k!='name':m.pop(k)
    j=json.dumps(J,separators=(',',':')).encode();j+=b' '*(-len(j)%4);open(path,'wb').write(struct.pack('<III',0x46546C67,2,28+len(j)+len(out))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(out),0x004E4942)+out);print('  slimmed to',os.path.getsize(path)//1024,'KB')
_part=part;LUMP=[.0016]
def part(name,mat,f,*a):
    # a hint of hand made lumpiness, which also keeps big flat faces easy to simplify
    k=LUMP[0];_part(name,mat,lambda p:f(p)+k*S(X(p)*13+S(Y(p)*7)*2+1)*S(Y(p)*12+S(Z(p)*9)+2)+k*.5*S(Z(p)*17+X(p)*5),*a)
# ---------------------------------------------------------------- street
def house():
    B=lambda p:bend(p,.07,.035,.03);R=lambda q:(np.abs(X(q))+Y(q)-2.55)*.707
    wins=[(-.5,.95,.27,.3),(0,1.9,.19,.22)]
    def wall(p):
        q=B(p);d=smx(box(q,(0,1.2,0),(1,1.25,.72),.05),R(q)+.05,.03)+.011*groove(Y(q)/.165,.10)
        for x,y,w,h in wins:d=smx(d,-box(q,(x,y,.72),(w,h,.1),.03),.02)
        return smx(d,-box(q,(.46,.62,.72),(.25,.47,.1),.03),.02)
    def roof(p):
        q=B(p);d0=R(q);s=(np.abs(X(q))-(Y(q)-2.55))*.707;row=np.floor(s/.21);sc=.022*groove(Z(q)/.24+.5*(row%2),.1)
        d=np.abs(d0-.035)-(.035+.045*fr(s/.21)-sc);return smx(smx(d,np.abs(Z(q))-.92,.03),s-1.88+.03*S(Z(q)*13),.03)
    def trim(p):
        q=B(p);o=[]
        for x,y,w,h in wins:
            o+=[mx(box(q,(x,y,.74),(w+.075,h+.075,.05),.03),-box(q,(x,y,.74),(w-.005,h-.005,.2),.02)),box(q,(x,y,.72),(.022,h,.03),.01),box(q,(x,y,.72),(w,.022,.03),.01)]
        o+=[box(q,(-.5,.57,.79),(.4,.035,.1),.025),mx(box(q,(.46,.64,.74),(.33,.53,.05),.03),-box(q,(.46,.55,.74),(.245,.55,.2),.02))]
        s=(np.abs(X(q))-(Y(q)-2.55))*.707;o+=[smx(smx(np.abs(R(q)+.05)-.055,np.abs(Z(q)-.88)-.045,.02),s-1.8,.02)]
        return mn(*o)
    def glass(p):q=B(p);return mn(*[box(q,(x,y,.69),(w+.02,h+.02,.02),.01) for x,y,w,h in wins],np.linalg.norm(rot(q,'x',0)-A([.46,.88,.735]),axis=-1)-.085)
    def door(p):q=B(p);return box(q,(.46,.6,.7),(.26,.48,.035),.02)+.012*groove((X(q)-.46)/.17,.09)
    def chim(p):
        q=rot(p,'z',.13,(.62,2,-.1))-A([.62,0,-.1]);y=Y(q);row=np.floor(y/.13);b=box(q,(0,2.35,0),(.17,.62,.17),.03);b=sm(b,box(q,(0,2.93,0),(.225,.07,.225),.03),.02)
        return b+.012*np.maximum(groove(y/.13,.11),groove(X(q)/.17+.5*(row%2),.09))
    def pots(p):q=rot(p,'z',.13,(.62,2,-.1));return mn(cyl(q,(.55,3.09,-.1),.065,.12,.02),cyl(q,(.71,3.05,-.1),.055,.09,.02))
    def porch(p):
        q=B(p);o=[]
        for x in(.0,.95):o.append(cap(q,(x,.1,1.12),(x+.02,1.17,1.1),.05,.04)+.007*S(Y(q)*30))
        o+=[box(q,(.47,.1,.98),(.62,.05,.3),.03)+.01*groove(X(q)/.2,.08),box(q,(.47,.03,1.3),(.4,.045,.12),.03)]
        return mn(*o)
    def proof(p):
        q=rot(B(p),'x',.42,(.47,1.3,.95));s=Z(q)-.6;row=np.floor(s/.17);return box(q,(.47,1.3,.95),(.68,.035,.34),.03)-.03*fr(s/.17)+.018*groove(X(q)/.22+.5*(row%2),.09)
    r=.023
    part('wall','wall',wall,(-1.35,-.08,-.85),(1.35,2.8,.85),r,700,0);part('roof','roof',roof,(-1.7,.9,-1.05),(1.7,2.9,1.05),r,1150,0);part('trim','cream',trim,(-1.55,.0,.6),(1.6,2.8,1.05),.0165,1000,0)
    part('glass','lit',glass,(-1,.5,.6),(.85,2.3,.85),.018,90,0);part('door','door',door,(.05,.0,.6),(.95,1.2,.8),.016,120,0);part('chim','brick',chim,(.2,1.6,-.5),(1.1,3.2,.3),.02,450,0);part('pots','clay',pots,(.3,2.8,-.3),(1.0,3.35,.1),.016,120,0)
    part('porch','wood',porch,(-.35,-.06,.55),(1.3,1.35,1.55),.018,450,0);part('proof','roof',proof,(-.4,.95,.45),(1.35,1.6,1.4),.018,350,0);export('out/out_house.glb')
def town():
    def shop():
        B=lambda p:bend(p,.09,.04,-.03);W=[(x,y,.22,.3) for y in(1.75,2.65) for x in(-.48,.48)]
        def wall(p):
            q=B(p);d=box(q,(0,1.65,0),(.98,1.7,.6),.05)+.012*groove(Y(q)/.21,.08)*(Y(q)<1.15)
            for x,y,w,h in W:d=smx(d,-box(q,(x,y,.6),(w,h,.09),.03),.02)
            d=smx(d,-box(q,(-.3,.6,.6),(.5,.38,.09),.03),.02);return smx(d,-box(q,(.62,.5,.6),(.2,.5,.09),.03),.02)
        def trim(p):
            q=B(p);o=[box(q,(0,3.3,.03),(1.1,.09,.7),.04),box(q,(0,3.46,.0),(1.02,.09,.62),.04)]+[box(q,(-.85+i*.34,3.17,.62),(.05,.08,.07),.025) for i in range(6)]
            for x,y,w,h in W:o+=[mx(box(q,(x,y,.61),(w+.06,h+.06,.045),.03),-box(q,(x,y,.6),(w-.01,h-.01,.2),.02)),box(q,(x,y,.59),(.02,h,.025),.008),box(q,(x,y-h-.07,.66),(w+.1,.03,.08),.02)]
            o+=[mx(box(q,(-.3,.6,.61),(.56,.44,.045),.03),-box(q,(-.3,.6,.6),(.49,.37,.2),.02))];return mn(*o)
        def glass(p):q=B(p);return mn(*[box(q,(x,y,.56),(w+.02,h+.02,.02),.01) for x,y,w,h in W],box(q,(-.3,.6,.56),(.5,.4,.02),.01))
        def door(p):q=B(p);return box(q,(.62,.48,.57),(.21,.5,.03),.02)+.01*groove((Y(q))/.45,.05)
        def awn(p,k=0):
            q=rot(B(p),'x',.62,(0,1.22,.75));i=np.floor((X(q)+1.02)/.204);d=box(q,(0,1.22,.8),(1.02,.03,.33),.025)-.022*np.abs(S((X(q)+1.02)/.204*np.pi))
            return mx(d,(np.abs(((X(q)+1.02)/.204-k)%2-.5)-.5)*.204)
        r=.026
        part('wall','wall',wall,(-1.3,-.08,-.7),(1.3,3.5,.7),r,420,0);part('trim','cream',trim,(-1.4,.05,-.8),(1.4,3.7,.95),.02,1000,0);part('glass','lit',glass,(-1.1,.1,.45),(1.1,3.1,.65),.02,80,0);part('door','door',door,(.2,-.08,.45),(1.0,1.15,.7),.018,70,0)
        part('awn','awning',lambda p:awn(p,0),(-1.3,.8,.4),(1.3,1.6,1.3),.018,280,0);part('awn2','cream',lambda p:awn(p,1),(-1.3,.8,.4),(1.3,1.6,1.3),.018,280,0);export('out/out_shop.glb')
    def tower():
        B=lambda p:bend(p,-.10,.03,.04);W=[(x,y,.17,.27) for y in(.75,1.6,2.45) for x in(-.4,.4)]
        def arch(q,x,y,w,h,z,t):return np.minimum(box(q,(x,y,z),(w,h,t),.02),cyl(q,(x,y+h,z),w,t,.02,'z'))
        def wall(p):
            q=B(p);row=np.floor(Y(q)/.15);d=box(q,(0,1.6,0),(.8,1.65,.55),.05)+.009*np.maximum(groove(Y(q)/.15,.09),groove(X(q)/.3+.5*(row%2),.05))*(S(X(q)*3.1+Y(q)*2.3)>.25)
            for w in W:d=smx(d,-arch(q,*w,.55,.09),.02)
            return d
        def trim(p):
            q=B(p);o=[box(q,(0,3.25,0),(.92,.07,.66),.04)]
            for x,y,w,h in W:o+=[mx(arch(q,x,y,w+.05,h,.56,.045),-arch(q,x,y,w-.01,h,.56,.2)),box(q,(x,y,.54),(w,.018,.025),.008),box(q,(x,y-h-.04,.6),(w+.09,.03,.08),.02)]
            return mn(*o)
        def glass(p):q=B(p);return mn(*[arch(q,x,y,w+.02,h+.02,.51,.02) for x,y,w,h in W])
        def roof(p):
            q=B(p);t=np.clip((Y(q)-3.3)/1.1,0,1);k=.86*(1-t)**.62+.1;d=np.maximum(np.maximum(np.abs(X(q))/1-k,(np.abs(Z(q))-k*.68)),np.maximum(3.28-Y(q),Y(q)-4.32))*.75
            return d-.03*fr(-(Y(q))/.2)+.012*groove(X(q)/.2+.5*(np.floor(Y(q)/.2)%2),.09)
        def dorm(p):q=B(p);return mx(arch(q,0,3.6,.2,.12,.62,.12),-arch(q,0,3.6,.13,.1,.75,.1))
        def dg(p):q=B(p);return arch(q,0,3.6,.14,.11,.64,.02)
        part('wall','wall',wall,(-1.1,-.08,-.65),(1.15,3.45,.65),.025,520,0);part('trim','cream',trim,(-1.15,.3,-.8),(1.2,3.5,.8),.019,850,0);part('glass','lit',lambda p:np.minimum(glass(p),dg(p)),(-.8,.35,.4),(.9,4.0,.75),.02,130,0);part('roof','roof',roof,(-1.15,3.15,-.8),(1.2,4.5,.8),.025,500,0);part('dorm','cream',dorm,(-.35,3.3,.4),(.45,4.1,.85),.018,130,0);export('out/out_tower.glb')
    LUMP[0]=.005;shop();tower();LUMP[0]=.0016
def bits():
    # lamp post
    def post(p):
        y=Y(p);d=U(.03,cyl(p,(0,.1,0),.15,.1,.04),cyl(p,(0,.3,0),.095,.14,.03),cap(p,(0,.3,0),(.02,2.3,0),.045,.034),tor(p,(.01,.62,0),.045,.028),tor(p,(.01,1.75,0),.035,.025))
        for s in(1,-1):d=sm(d,cap(p,(0,2.05,0),(.2*s,2.16,0),.025,.02),.03)
        return U(.02,d,cyl(p,(.02,2.36,0),.13,.035,.02),cyl(p,(.02,2.79,0),.21,.045,.02,'y',.09),ell(p,(.02,2.88,0),(.05,.06,.05)))
    part('post','iron',post,(-.3,-.02,-.3),(.3,3.0,.3),.014,850,0);part('bulb','lit',lambda p:cyl(p,(.02,2.57,0),.115,.19,.05,'y',.16),(-.2,2.3,-.2),(.25,2.85,.2),.018,140,0);export('out/out_lamp.glb')
    # bus stop: round sign with a chubby bus face, little timetable that sags
    def pole(p):return U(.02,cap(p,(0,0,0),(.03,2.05,0),.034,.03),cyl(p,(0,.03,0),.17,.035,.025))
    c=(.04,2.05,.0)
    bus=lambda p:mx(box(p,(.04,2.06,.05),(.19,.13,.03),.025),-box(p,(-.06,2.1,.05),(.05,.045,.1),.012),-box(p,(.06,2.1,.05),(.05,.045,.1),.012),-box(p,(.17,2.1,.05),(.04,.045,.1),.012))
    wh=lambda p:mn(cyl(p,(-.06,1.93,.05),.042,.035,.01,'z'),cyl(p,(.14,1.93,.05),.042,.035,.01,'z'))
    part('pole','iron',pole,(-.22,-.02,-.22),(.22,2.12,.22),.014,260,0);part('sign','blue',lambda p:cyl(p,c,.33,.035,.02,'z'),(-.35,1.65,-.08),(.45,2.45,.08),.015,220,0);part('rim','white',lambda p:np.minimum(tor(p,c,.325,.03,'z'),bus(p)),(-.38,1.62,-.08),(.46,2.48,.12),.0115,560,0);part('wh','ink',wh,(-.15,1.85,-.02),(.25,2.0,.12),.012,80,0)
    part('time','cream',lambda p:box(rot(p,'z',.12,(.03,1.3,.05)),(.05,1.28,.05),(.15,.2,.018),.012)+.004*groove(Y(p)/.07,.15)*(np.abs(X(p)-.05)<.1),(-.2,1.0,-.02),(.3,1.6,.12),.0125,140,0);export('out/out_stop.glb')
    # post box: a fat purple pillar with a surprised letter mouth, mushroom cap and a tiny flag
    def body(p):
        a=np.arctan2(X(p),Z(p));d=U(.05,cyl(p,(0,.42,0),.27,.4,.07,'y',.29),cyl(p,(0,.06,0),.32,.06,.03));d=smx(d,-box(p,(0,.68,.3),(.17,.045,.1),.035),.02);return d+.01*np.exp(-((np.abs(X(p))-.17)/.02)**2)*(Z(p)>0)*(Y(p)<.55)*(Y(p)>.14)
    part('body','box',body,(-.37,-.02,-.37),(.37,.95,.4),.0165,520,0)
    part('capp','boxcap',lambda p:mn(smx(ell(p,(0,.84,0),(.41,.27,.41)),.82-Y(p),.05),mx(box(p,(0,.68,.29),(.22,.085,.05),.04),-box(p,(0,.68,.3),(.165,.04,.2),.03))),(-.45,.55,-.45),(.45,1.15,.45),.0165,430,0)
    part('hole','ink',lambda p:box(p,(0,.68,.21),(.18,.05,.02),.01),(-.22,.6,.15),(.22,.76,.26),.015,30,0)
    part('let','white',lambda p:box(rot(p,'z',.2,(.03,.68,.3)),(.03,.68,.33),(.1,.02,.09),.012),(-.12,.6,.2),(.18,.76,.46),.011,70,0);export('out/out_post.glb')
    # sitting cat, loaf of judgement
    def cat(p):
        d=U(.07,ell(p,(0,.17,0),(.15,.18,.17)),ell(p,(0,.33,.05),(.1,.12,.1)));q=side(p);d=U(.03,d,cap(q,(.06,.2,.12),(.055,.03,.17),.045,.04),ell(q,(.13,.08,.02),(.06,.08,.11)))
        h=U(.03,ell(p,(0,.5,.08),(.155,.125,.12)),ell(q,(.045,.46,.18),(.05,.04,.04)),cap(q,(.095,.57,.07),(.125,.68,.06),.045,.012));d=sm(d,h,.04);return sm(d,U(.03,cap(p,(.1,.06,-.14),(.3,.06,-.1),.04),cap(p,(.3,.06,-.1),(.42,-.14,.02),.04,.035),cap(p,(.42,-.14,.02),(.36,-.3,.06),.035,.03)),.04)+.006*np.maximum(S(Y(p)*42),0)*(Z(p)<.08)
    part('cat','cat',cat,(-.25,-.38,-.25),(.5,.74,.3),.0145,800,0);part('eye','lit',lambda p:mn(*[ell(p,(s*.062,.525,.175),(.042,.036,.03)) for s in(1,-1)]),(-.13,.47,.12),(.13,.58,.23),.011,100,0);part('pup','ink',lambda p:mn(*[ell(p,(s*.062,.525,.2),(.011,.03,.012)) for s in(1,-1)],ell(p,(0,.475,.217),(.02,.013,.012))),(-.1,.44,.17),(.1,.57,.24),.0065,70,0);export('out/out_cat.glb')
    # garden wall
    def gw(p):
        q=p.copy();q[...,1]=Y(p)+.02*S(X(p)*3);row=np.floor(Y(q)/.16);d=box(q,(0,.36,0),(1.1,.38,.13),.03)
        return d+.014*np.maximum(groove(Y(q)/.16,.09),groove(X(q)/.36+.5*(row%2),.045))
    part('gw','brick',gw,(-1.2,-.08,-.2),(1.2,.85,.2),.0185,620,0);part('top','stone',lambda p:box(p,(0,.76,0),(1.17,.05,.19),.03)+.016*groove(X(p)/.46,.03),(-1.25,.65,-.25),(1.25,.87,.25),.02,220,0);export('out/out_wall.glb')
# ---------------------------------------------------------------- trees shared
def trees():
    rng=np.random.RandomState(3);bl=[(A([.6*np.cos(i*2.4)*np.sqrt(i/11),1.8+.75*rng.rand()+.3*(1-i/11),.5*np.sin(i*2.4)*np.sqrt(i/11)]),.4+.16*rng.rand()) for i in range(11)]
    part('leaf','leaf',lambda p:U(.08,*[np.linalg.norm(p-c,axis=-1)-r for c,r in bl])+.02*S(X(p)*11)*S(Y(p)*12)*S(Z(p)*11),(-1.3,1.0,-1.2),(1.3,3.2,1.2),.06,850,0)
    part('trunk','bark',lambda p:U(.07,cap(p,(0,-.05,0),(.03,.8,0),.17,.12),cap(p,(.03,.8,0),(-.02,1.7,0),.12,.09),cap(p,(.02,1,0),(.42,1.6,.05),.07,.045),cap(p,(.02,1.15,0),(-.4,1.65,-.05),.065,.04)),(-.5,-.02,-.3),(.55,1.85,.3),.03,260,0);export('out/out_tree.glb')
    def pine(p):
        a=np.arctan2(X(p),Z(p));l=np.hypot(X(p),Z(p));o=[]
        for i,(y,r,h) in enumerate([(.55,.78,1.0),(1.2,.6,.9),(1.8,.42,.85)]):
            t=np.clip((Y(p)-y)/h,0,1);o.append(np.maximum(l-(r*(1-t)**.85*(1+.07*S(a*7+i*2))+.02),np.maximum(y+.06*S(a*7+i*2+1.6)-Y(p),Y(p)-y-h))*.7)
        return U(.03,*o)
    part('leaf','leaf',pine,(-.95,.4,-.95),(.95,2.75,.95),.045,700,0);part('trunk','bark',lambda p:cap(p,(0,-.05,0),(0,.8,0),.13,.1),(-.2,-.02,-.2),(.2,.9,.2),.03,70,0);export('out/out_pine.glb')
    part('bush','leaf2',lambda p:smx(U(.07,*[np.linalg.norm(p-A(c),axis=-1)-r for c,r in(((0,.2,0),.3),((.3,.14,.03),.23),((-.32,.15,0),.24),((.1,.34,-.05),.22),((-.14,.33,.05),.2))])+.016*S(X(p)*17)*S(Y(p)*19)*S(Z(p)*17),-Y(p)-.02,.02),(-.65,-.05,-.4),(.65,.65,.4),.034,520,0);export('out/out_bush.glb')
    part('cloud','cloud',lambda p:smx(U(.16,*[np.linalg.norm((p-A(c))*A([1,1,1.3]),axis=-1)-r for c,r in(((0,.25,0),.52),((.62,.1,0),.38),((-.66,.08,0),.36),((.28,.42,0),.36),((-.3,.36,0),.33),((1.05,-.02,0),.22))]),-.12-Y(p),.12),(-1.2,-.25,-.55),(1.4,.95,.55),.07,480,0);export('out/out_cloud.glb')
# ---------------------------------------------------------------- arena
def arena():
    q_=side
    def skin(p):
        q=side(p);return U(.03,ell(p,(0,.62,0),(.19,.235,.18)),cap(p,(0,.4,0),(0,.3,0),.07),ell(q,(.2,.6,0),(.045,.06,.035)),ell(p,(0,.6,.19),(.05,.045,.05)),cap(q,(.33,.5,.03),(.36,.74,.05),.05,.045),ell(q,(.365,.82,.05),(.07,.075,.055)))
    part('skin','skin',skin,(-.48,.25,-.25),(.48,.95,.3),.03,215,0)
    part('shirt','shirt',lambda p:U(.04,ell(p,(0,.1,0),(.25,.28,.17)),cap(side(p),(.17,.27,0),(.33,.46,.03),.075,.07)),(-.45,-.1,-.25),(.45,.6,.25),.035,90,0)
    part('hair','hair',lambda p:smx(ell(p,(0,.69,-.03),(.215,.215,.205))+.02*S(X(p)*32)*S(Z(p)*20),-ell(p,(0,.56,.2),(.24,.18,.2)),.02),(-.27,.42,-.28),(.27,.95,.2),.028,90,0)
    part('mouth','mouth',lambda p:ell(p,(0,.485,.15),(.075,.055,.04)),(-.1,.4,.08),(.1,.56,.21),.02,34,0);export('out/out_fan.glb')
    # winners podium with carved numbers
    def num(p,n,x,y,z):
        s=.1;L={1:[((-.05,.06),(0,.1)),((0,.1),(0,-.1)),((-.06,-.1),(.06,-.1))],2:[((-.055,.06),(0,.1)),((0,.1),(.055,.05)),((.055,.05),(-.06,-.1)),((-.06,-.1),(.065,-.1))],3:[((-.05,.09),(.03,.1)),((.03,.1),(.045,.05)),((.045,.05),(-.01,.01)),((-.01,.01),(.055,-.04)),((.055,-.04),(.02,-.1)),((.02,-.1),(-.055,-.09))]}[n]
        return mn(*[cap(p,(x+a[0],y+a[1],z),(x+b[0],y+b[1],z),.021) for a,b in L])
    H=[(0,.26,1),(-.62,.18,2),(.62,.12,3)]
    part('pod','pod',lambda p:mn(*[box(p,(x,h,0),(.3,h,.28),.035)+grain(p) for x,h,_ in H]),(-1,-.03,-.33),(1,.6,.33),.02,420,0);part('top','podtop',lambda p:mn(*[box(p,(x,h*2,0),(.325,.035,.31),.025) for x,h,_ in H]),(-1,.15,-.36),(1,.62,.36),.017,330,0)
    part('num','podtop',lambda p:mn(*[num(p,n,x,h-.02,.285) for x,h,n in H]),(-.8,.0,.24),(.8,.45,.33),.0105,420,0);export('out/out_podium.glb')
    # floodlight tower
    def tw(p):
        q=side(p);z=np.abs(Z(p));q=np.stack([X(q),Y(q),z],-1);o=[cap(q,(.3,0,.2),(.14,3.6,.1),.045,.035)]
        for i in range(5):y=.5+i*.7;k=.3-.16*y/3.6;o+=[cap(p,(-k,y,.1),(k,y+.5,.1),.022),cap(p,(k,y,.1),(-k,y+.5,.1),.022)]
        return mn(*o,box(p,(0,3.95,.06),(.85,.5,.06),.04))
    part('tw','iron',tw,(-.95,-.02,-.28),(.95,4.55,.28),.026,700,0);part('lamp','lit',lambda p:mn(*[ell(p,(-.56+i*.56,3.74+j*.42,.13),(.2,.165,.07)) for i in range(3) for j in range(2)]),(-.85,3.5,.02),(.85,4.4,.25),.03,330,0);export('out/out_flood.glb')
# ---------------------------------------------------------------- moon
def moon():
    pr=lambda y:.52*np.sin(np.clip((y+.05)/2.75,0,1)**.8*np.pi)**.62
    def body(p):
        l=np.hypot(X(p),Z(p));y=Y(p)-.45;d=smx((l-pr(y)-.02)*.8,np.maximum(.08-y,y-2.0),.05);d=smx(d,-cyl(p,(0,1.72,.5),.2,.2,.02,'z'),.02);a=np.arctan2(X(p),Z(p));return d+.009*groove(y/.62+.3,.03)+.006*groove(a/np.pi*3+.5,.02)
    def nose(p):
        l=np.hypot(X(p),Z(p));y=Y(p)-.45;return U(.02,smx((l-pr(y)-.03)*.8,1.98-y,.03),cap(p,(0,3.15,0),(0,3.36,0),.03,.02),ell(p,(0,3.42,0),(.06,.06,.06)))
    def fins(p):
        o=[]
        for a in(0,2.094,4.189):
            q=rot(p,'y',-a-.6);x,y,z=X(q),Y(q),Z(q);f=U(.06,cap(q,(.4,1.15,0),(.82,.6,0),.09,.1),cap(q,(.82,.6,0),(.9,.08,0),.1,.075),cap(q,(.4,.75,0),(.75,.55,0),.12,.1));o.append(sm(f,ell(q,(.9,.05,0),(.13,.06,.13)),.04))
        return mn(*o)
    part('body','hull',body,(-.65,.45,-.65),(.65,2.6,.65),.024,850,0);part('nose','fin',nose,(-.55,2.3,-.55),(.55,3.55,.55),.022,350,0);part('fins','fin',fins,(-1.1,-.03,-1.1),(1.1,1.35,1.1),.026,700,0)
    part('ring','gold',lambda p:np.minimum(tor(p,(0,1.72,.44),.215,.045,'z'),cyl(p,(0,.42,0),.27,.13,.04,'y',.2)),(-.32,.25,-.32),(.32,2.02,.55),.017,360,0);part('win','glass',lambda p:ell(p,(0,1.72,.36),(.205,.205,.1)),(-.24,1.46,.22),(.24,1.98,.5),.02,120,0);export('out/out_rocket.glb')
    def sock(p):
        d=U(.05,cap(p,(0,.3,0),(0,.02,.0),.075,.07),cap(p,(0,.0,.0),(.17,-.05,0),.078,.07));d=np.maximum(d,Y(p)-.3)+.004*S(Y(p)*60);return smx(d,-ell(p,(.0,.32,0),(.055,.07,.055)),.01)
    st=lambda p:(fr(Y(p)/.13+.12*S(X(p)*9))-.5)
    toe=lambda p:np.minimum(ell(p,(.2,-.055,0),(.075,.08,.08)),np.minimum(ell(p,(-.04,-.03,0),(.065,.07,.07)),smx(U(.01,tor(p,(0,.285,0),.062,.026)),np.abs(Y(p)-.285)-.05,.01)))
    part('sock','sock',sock,(-.13,-.18,-.13),(.3,.36,.13),.013,420,0);part('toe','sock2',toe,(-.13,-.18,-.13),(.32,.36,.13),.013,300,0);export('out/out_sock.glb')
    def rock(p):return U(.05,ell(p,(0,.12,0),(.32,.24,.26)),ell(p,(.22,.06,.05),(.17,.13,.16)))+.03*S(X(p)*11+1)*S(Y(p)*13)*S(Z(p)*12+2)
    part('rock','rock',lambda p:np.maximum(rock(p),-Y(p)-.03),(-.45,-.06,-.4),(.5,.45,.4),.028,260,0);export('out/out_rock.glb')
# ---------------------------------------------------------------- wedding
def wedding():
    pts=[(-1.24,0),(-1.3,.7),(-1.27,1.4),(-1.05,2.05),(-.58,2.5),(0,2.65),(.58,2.5),(1.05,2.05),(1.27,1.4),(1.3,.7),(1.24,0)]
    def arch(p):
        d=U(.05,*[cap(p,(*a,0),(*b,0),.115+.05*abs(np.sin(i*2.1)),.115+.05*abs(np.sin(i*2.1+2.1))) for i,(a,b) in enumerate(zip(pts,pts[1:]))]);return d+.03*S(X(p)*19+Z(p)*7)*S(Y(p)*18)*S(Z(p)*17+X(p)*5)
    part('leaf','leaf',arch,(-1.6,-.02,-.3),(1.6,2.95,.3),.034,2300,0);export('out/out_arch.glb')
    def rose(p):
        a=np.arctan2(X(p),Y(p));l=np.hypot(X(p),Y(p));d=ell(p,(0,0,.0),(.1,.1,.07))-.016*S(a*5);return d+.018*groove((l+a*.0065)/.041,.2)
    part('rose','rose',rose,(-.14,-.14,-.1),(.14,.14,.12),.0135,150,0);export('out/out_rose.glb')
    def chair(p):
        q=side(p);o=[cap(q,(.17,0,.19),(.17,.44,.17),.022),cap(q,(.17,0,-.2),(.17,.44,-.17),.022),cap(q,(.17,.44,-.17),(.18,.93,-.23),.022),box(p,(0,.45,0),(.21,.026,.21),.02),ell(q,(.18,.955,-.235),(.035,.035,.035))]
        a=[cap(p,(-.18,y,z),(.18,y,z),.02) for y,z in((.9,-.225),(.62,-.19))]+[cap(p,(x,.62,-.19),(x,.9,-.225),.016) for x in(-.07,.07)];return mn(*o,*a)
    part('chair','white',chair,(-.26,-.03,-.3),(.26,1.02,.26),.0145,470,0);part('cush','cushion',lambda p:box(p,(0,.495,.0),(.18,.035,.18),.032),(-.22,.43,-.22),(.22,.56,.22),.018,90,0);export('out/out_chair.glb')
    T=[(.62,.12,.31),(.86,.11,.23),(1.07,.1,.155)];bite=lambda p:mn(*[np.linalg.norm(p-A(c),axis=-1)-r for c,r in(((.2,.93,.18),.115),((.1,.86,.25),.085),((.24,.8,.14),.08))])
    y0=.24
    def cake(p):
        a=np.arctan2(X(p),Z(p));l=np.hypot(X(p),Z(p));o=[]
        for y,h,r in T:y+=y0;o.append(U(.012,cyl(p,(0,y,0),r,h,.035),tor(p,(0,y-h+.02,0),r,.02+.008*S(a*round(r*62)))));dr=y+h-.035-.045*(.5+.5*S(a*round(r*34)));o.append(np.maximum(cyl(p,(0,y,0),r+.016,h+.01,.03),dr-Y(p)))
        return smx(mn(*o),-bite(p-A([0,y0,0])),.008)
    sp=lambda p:np.maximum(mn(*[cyl(p,(0,y+y0,0),r-.014,h-.014,.02) for y,h,r in T]),-bite(p-A([0,y0-.0,0]))+.0)
    part('cake','icing',cake,(-.4,.68,-.4),(.4,1.46,.4),.0125,1000,0);part('sponge','crumb',lambda p:mx(sp(p),np.linalg.norm(p-A([.17,1.13,.2]),axis=-1)-.24),(-.1,.85,-.05),(.4,1.4,.42),.013,150,0)
    def top(p):q=side(p-A([0,y0,0]));return U(.02,ell(q,(.045,1.27,0),(.05,.055,.035)),cap(q,(.035,1.25,0),(.0,1.19,0),.03,.012))
    part('heart','red',top,(-.13,1.38,-.06),(.13,1.6,.06),.0125,90,0)
    def cloth(p):a=np.arctan2(X(p),Z(p));l=np.hypot(X(p),Z(p));t=np.clip((.7-Y(p))/.7,0,1);r=.44+.1*t+.035*t*S(a*9)+.012*S(a*17)*t;return smx((l-r)*.85,np.maximum(Y(p)-.7,.03-Y(p)),.04)
    part('cloth','cloth',cloth,(-.66,-.01,-.66),(.66,.76,.66),.026,560,0);export('out/out_cake.glb')
# ---------------------------------------------------------------- lake
def lake():
    n=11;w=.32
    def deck(p):
        i=np.clip(np.floor((X(p)+1.76)/w),0,n-1);x=-1.6+i*w;j=S(i*7.3)
        q=p.copy();q[...,0]=X(p)-x;q[...,2]=Z(p)-.05*j;d=box(q,(0,.02,.3),(.145,.04,.87),.022)
        return d+.004*S(X(p)*90+S(Z(p)*5+i)*2.5)+.012*np.exp(-((X(q)-.03)**2+(Z(p)-.2-.4*j)**2*.4)/.0009)
    part('deck','wood',deck,(-1.85,-.05,-.72),(1.85,.1,1.3),.0165,1250,0)
    def posts(p):
        o=[]
        for x,z,h in((-1.62,-.6,.5),(1.62,-.6,.44),(-1.62,1.15,.2),(1.62,1.15,.2),(0,-.58,-.04)):o.append(cyl(p,(x+.0,h/2-.35,z),.085,h/2+.35,.03)+.006*S(np.arctan2(X(p)-x,Z(p)-z)*7+Y(p)*4))
        return mn(*o,box(p,(0,-.1,-.5),(1.66,.055,.05),.02),box(p,(0,-.1,1.0),(1.66,.055,.05),.02))
    part('posts','wood2',posts,(-1.8,-.7,-.75),(1.8,.55,1.3),.024,750,0)
    rope=lambda p:mn(*[tor(p,(s*1.62,y,-.6),.09,.025) for s in(1,-1) for y in(.3,.345)],cap(p,(1.62,.3,-.5),(1.5,.09,-.3),.022))+.006*S(X(p)*70+Y(p)*70+Z(p)*70);part('rope','sand',rope,(-1.78,.02,-.78),(1.78,.42,-.25),.0165,300,0);export('out/out_jetty.glb')
    def duck(p):
        q=side(p);d=U(.06,ell(p,(0,.12,0),(.16,.13,.24)),cap(p,(0,.17,-.18),(0,.27,-.31),.06,.02),cap(p,(0,.18,.14),(0,.34,.17),.07,.065));return U(.02,d,ell(p,(0,.4,.19),(.095,.09,.1)))
    part('duck','duck',lambda p:np.maximum(duck(p),-Y(p)-.02),(-.22,-.05,-.36),(.22,.53,.33),.0165,420,0);part('wing','duckwing',lambda p:ell(side(p),(.15,.16,-.03),(.035,.08,.15))+.006*S(Z(p)*50),(-.22,.05,-.21),(.22,.27,.15),.014,160,0)
    part('beak','beak',lambda p:U(.02,ell(p,(0,.385,.3),(.05,.018,.07)),ell(p,(0,.36,.28),(.04,.014,.05))),(-.08,.32,.2),(.08,.43,.39),.0105,80,0);part('eye','white',lambda p:ell(side(p),(.052,.435,.255),(.032,.034,.026)),(-.1,.39,.21),(.1,.48,.3),.0095,80,0);part('pup','ink',lambda p:ell(side(p),(.055,.435,.278),(.014,.015,.01)),(-.08,.41,.26),(.08,.46,.3),.0055,40,0);export('out/out_duck.glb')
    def lily(p):a=np.arctan2(X(p),Z(p)-.03);l=np.hypot(X(p),Z(p));return np.maximum(cyl(p,(0,.012,0),.3,.022,.018)+.01*groove(a/np.pi*4.5,.05),-(np.abs(a-.7)-.23)*np.maximum(l,.05))
    part('pad','lily',lily,(-.34,-.03,-.34),(.34,.06,.34),.0125,190,0)
    def lf(p):
        o=[]
        for k,(n_,r,h) in enumerate(((7,.12,.09),(5,.065,.14))):
            for i in range(n_):a=i*2*np.pi/n_+k*.4;o.append(cap(p,(-.08+.02*np.cos(a),.04,-.05+.02*np.sin(a)),(-.08+r*np.cos(a),h,-.05+r*np.sin(a)),.03,.014))
        return U(.008,*o)
    part('flow','pink',lf,(-.26,.0,-.23),(.1,.19,.13),.0125,220,0);export('out/out_lily.glb')
# ---------------------------------------------------------------- ramp
def ramp():
    # a kicker that goes up from left to right, curved
    top=lambda x:.08+1.15*np.clip((x+1.2)/2.3,0,1)**1.75
    def deck(p):
        t=top(X(p));sl=np.hypot(1,1.15*1.75/2.3*np.clip((X(p)+1.2)/2.3,0.01,1)**.75);d=np.abs(Y(p)-t)/sl-.04;s=(X(p)+1.2)*sl;return smx(smx(d+.013*groove(s/.27,.07)+.003*S(Z(p)*60+X(p)*5),np.abs(Z(p)+.02*S(np.floor(s/.27+.5)*5))-.56,.02),np.abs(X(p)+.05)-1.15,.02)
    def frame(p):
        o=[];z=np.abs(Z(p));q=np.stack([X(p),Y(p),z],-1)
        for x in(-.35,.2,.72,1.02):o.append(cap(q,(x,0,.46),(x,top(x)-.05,.46),.045))
        o+=[cap(q,(-.35,.05,.47),(.2,top(.2)-.12,.47),.032),cap(q,(.2,.05,.47),(1.02,top(1.02)-.18,.47),.032),cap(q,(-1.0,.05,.46),(1.04,.05,.46),.045),cap(p,(1.02,.2,-.46),(1.02,.95,.46),.035),cap(p,(1.02,.95,-.46),(1.02,.2,.46),.035)];return mn(*o)+grain(p)
    part('deck','wood',deck,(-1.3,-.03,-.65),(1.2,1.45,.65),.021,1000,0);part('frame','wood2',frame,(-1.1,-.05,-.56),(1.12,1.25,.56),.021,750,0);export('out/out_ramp.glb')
    def hoop(p):
        a=np.arctan2(X(p),Y(p)-1.55);return tor(p,(0,1.55,0),.82,.062,'z')
    st=lambda p:(np.floor(np.arctan2(X(p),Y(p)-1.55)/(np.pi/7))%2)-.5
    seg_=lambda k:lambda p:np.maximum(hoop(p),k*(np.abs(((np.arctan2(X(p),Y(p)-1.55)/(np.pi/7))%2)-1)-.5)*.35)
    part('a','red',seg_(1),(-.95,.6,-.1),(.95,2.5,.1),.0205,330,0);part('b','cream',seg_(-1),(-.95,.6,-.1),(.95,2.5,.1),.0205,330,0)
    part('leg','iron',lambda p:mn(U(.02,cap(p,(0,.74,0),(0,.35,0),.05),cap(side(p),(0,.4,0),(.42,.03,0),.045),cap(p,(0,.4,0),(0,.03,-.4),.045),cap(p,(0,.4,0),(0,.03,.35),.045))),(-.52,-.03,-.5),(.52,.8,.45),.022,260,0);export('out/out_hoop.glb')
    def tyre(p):
        a=np.arctan2(X(p),Z(p));l=np.hypot(X(p),Z(p));d=U(.02,cyl(p,(0,.12,0),.36,.115,.05),);d=smx(d,-cyl(p,(0,.12,0),.2,.3,.02),.03);return d+.016*groove(a/np.pi*11+(Y(p)>.12)*.5,.16)*(l>.32)+.01*np.exp(-((l-.27)/.012)**2)
    part('tyre','tyre',tyre,(-.42,-.02,-.42),(.42,.27,.42),.0185,460,0);export('out/out_tyre.glb')
    def hay(p):
        d=box(p,(0,.25,0),(.48,.25,.28),.06)+.008*S(X(p)*50+S(Y(p)*31)*2)*S(Y(p)*55+Z(p)*20);
        for x in(-.24,.24):d=d+.03*np.exp(-((X(p)-x)/.026)**2)
        for i in range(12):r=hs(i),hs(i+20),hs(i+40);d=np.minimum(d,cap(p,(-.45+.9*r[0],.44+.04*r[1],.24-.4*r[2]),(-.5+.98*r[0]+.1*(r[1]-.5),.55+.05*r[2],.32-.5*r[2]),.016,.008))
        return d
    part('hay','hay',hay,(-.58,-.03,-.36),(.58,.66,.42),.0165,620,0);part('twine','red',lambda p:mn(*[mx(box(p,(x,.25,0),(.016,.243,.273),.012),-box(p,(x,.25,0),(.03,.21,.24),.01)) for x in(-.24,.24)]),(-.3,-.03,-.32),(.3,.54,.32),.0135,160,0);export('out/out_hay.glb')
    # scoreboard: happy face column, plaster column (tallies are drawn in the viewer)
    part('fr','wood2',lambda p:mn(mx(box(p,(0,1.75,0),(.95,.62,.07),.04),-box(p,(0,1.75,.09),(.85,.52,.08),.02)),cap(side(p),(.7,0,-.02),(.68,1.3,-.02),.055))+grain(p,.004),(-1.02,-.03,-.12),(1.02,2.42,.12),.022,520,0);part('bd','board',lambda p:box(p,(0,1.75,.0),(.87,.54,.03),.01),(-.92,1.15,-.06),(.92,2.35,.06),.025,40,0);export('out/out_score.glb')
def hs(i):v=np.sin(i*127.1)*43758.5;return v-np.floor(v)
# ---------------------------------------------------------------- camp
def camp():
    # tent: sagging ridge, open flaps, patch and pegs
    R=lambda p:1.32-.1*np.exp(-(Z(p)/.45)**2)*1+.07*np.abs(Z(p))
    def shell(p):
        h=R(p);t=np.clip(Y(p)/h,0,1);w=.98*(1-t)**1.0+.03+.05*S(t*np.pi)*-1.2;return np.maximum(np.maximum((np.abs(X(p))-w)*.72,-Y(p)),np.abs(Z(p))-.95)
    def tent(p):
        d=smx(shell(p),Y(p)-1.33,.05)+.010*S(Z(p)*9+Y(p)*4)*S(Y(p)*5+1)+.008*groove(Z(p)/.63,.03);o=np.maximum((np.abs(X(p))-(.42*(1-np.clip(Y(p)/1.05,0,1))+.0)),.3-Z(p));return smx(d,-o,.02)
    flap=lambda p:mn(*[U(.03,cap(p,(s*.05,1.08,.97),(s*.34,.55,1.0),.03,.06),cap(p,(s*.34,.55,1.0),(s*.55,.06,.99),.06,.075))+.008*S(Y(p)*40) for s in(1,-1)])
    part('tent','tent',tent,(-1.12,-.04,-1.02),(1.12,1.42,1.02),.028,900,0);part('flap','tent2',flap,(-.7,-.04,.85),(.7,1.2,1.12),.021,300,0);part('in','ink2',lambda p:np.maximum(shell(p)+.05,Z(p)-.36),(-1.05,-.03,.1),(1.05,1.35,.4),.04,40,0)
    part('pole','wood2',lambda p:mn(cap(p,(0,0,.97),(0,1.5,.97),.032),*[cap(p,(s*1.25,.0,z),(s*1.2,.16,z),.03,.022) for s in(1,-1) for z in(.7,-.7)],*[cap(p,(s*1.22,.12,z),(s*.7,.42,z),.0145) for s in(1,-1) for z in(.7,)]),(-1.35,-.03,-.78),(1.35,1.6,1.05),.018,260,0)
    part('patch','patch',lambda p:mx(np.abs(shell(p))-.03,box(p,(.62,.5,.2),(.3,.15,.17),.03)),(.3,.3,-.02),(1.0,.72,.42),.021,70,0);export('out/out_tent.glb')
    part('sack','sack',lambda p:U(.03,ell(p,(0,.09,0),(.27,.105,.17)),box(p,(0,.09,0),(.2,.075,.12),.06),ell(p,(.27,.1,0),(.05,.05,.09)))+.006*S(X(p)*30)*S(Z(p)*33),(-.32,-.03,-.2),(.36,.22,.2),.0195,240,0);export('out/out_sack.glb')
    def crate(p):
        o=[box(p,(0,.05+.115*0+i*.132+.03,0),(.3,.056,.27),.014) for i in range(4)]+[box(p,(s*.265,.28,z*.275),(.045,.285,.022),.014) for s in(1,-1) for z in(1,-1)]+[box(rot(p,'z',.7,(0,.28,.28)),(0,.28,.283),(.3,.042,.02),.012)];return mx(mn(*o),box(p,(0,.28,0),(.33,.3,.32),.01))+grain(p,.003)
    part('crate','wood',crate,(-.36,-.04,-.34),(.36,.62,.34),.0155,640,0);export('out/out_crate.glb')
    def pants(p):
        q=side(p);z=Z(p)-.035*S(X(p)*7+Y(p)*2);w=.42+.05*np.clip((.55-Y(p)),0,1);d=U(.05,np.maximum(np.abs(X(p))-w,np.abs(Y(p)-.34)-.24),);leg=cap(np.stack([X(q),Y(q),0*z],-1),(.27,.2,0),(.3,.02,0),.19,.2);d=sm(d,np.maximum(leg,-.1-Y(p)),.04);return smx(d,np.abs(z)-.035-.03*np.exp(-((Y(p)-.3)/.2)**2),.03)
    part('pants','undies',pants,(-.62,-.17,-.16),(.62,.66,.16),.019,420,0);part('band','red',lambda p:box(np.stack([X(p),Y(p),Z(p)-.035*S(X(p)*7+Y(p)*2)],-1),(0,.57,0),(.43,.045,.06),.03),(-.5,.48,-.15),(.5,.66,.15),.019,130,0)
    def hearts(p):
        o=[];zz=Z(p)-.035*S(X(p)*7+Y(p)*2)
        for x,y in((-.25,.38),(.02,.28),(.28,.4),(-.32,.1),(.33,.12)):q=np.stack([np.abs(X(p)-x),Y(p)-y,zz-.055],-1);o.append(np.minimum(cap(q,(.028,.02,0),(0,-.045,0),.034,.01),1))
        return mn(*o)
    part('hearts','red',hearts,(-.45,.0,-.02),(.45,.5,.16),.0135,230,0);export('out/out_pants.glb')
ALL=dict(house=house,town=town,bits=bits,trees=trees,arena=arena,moon=moon,wedding=wedding,lake=lake,ramp=ramp,camp=camp)
if __name__=='__main__':
    import traceback
    for n in sys.argv[1:] or ALL:
        t=time.time()
        try:ALL[n]();print(n,round(time.time()-t,1),'s')
        except Exception as e:globals()['parts'].clear();print('FAIL',n,repr(e)[:150],[f.lineno for f in traceback.extract_tb(e.__traceback__) if 'outdoor' in f.filename])
