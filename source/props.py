"""Props sculpts. python props.py [names]   writes out/prop_<name>.glb
One skinned mesh per material, so moving bits are free in draw calls."""
import sys,json,struct,os
from kit import *
import kit
# ---------------------------------------------------------------- tools
def R3(x=0,y=0,z=0):
    c,s=np.cos,np.sin;return A([[c(z),-s(z),0],[s(z),c(z),0],[0,0,1]])@A([[c(y),0,s(y)],[0,1,0],[-s(y),0,c(y)]])@A([[1,0,0],[0,c(x),-s(x)],[0,s(x),c(x)]])
def rt(p,c,x=0,y=0,z=0):return (p-A(c,float))@R3(x,y,z)          # points seen from a turned frame at c
def cyl(p,c,r,h,rd=.01,ax=1):
    q=p-A(c,float);o=[i for i in range(3) if i!=ax];a=np.hypot(q[...,o[0]],q[...,o[1]])-r+rd;b=np.abs(q[...,ax])-h+rd
    return np.hypot(np.maximum(a,0),np.maximum(b,0))+np.minimum(np.maximum(a,b),0)-rd
def tor(p,c,R,r,ax=1):
    q=p-A(c,float);o=[i for i in range(3) if i!=ax];return np.hypot(np.hypot(q[...,o[0]],q[...,o[1]])-R,q[...,ax])-r
def N(*d):return np.min(np.stack(d),0)
def rope(p,pts,r1,r2,k=.02):
    n=len(pts)-1;L=lambda i:r1+(r2-r1)*i/n;return U(k,*[cap(p,pts[i],pts[i+1],L(i),L(i+1)) for i in range(n)])
def wob(p,a=.004,f=22):return a*np.sin(X(p)*f+Y(p)*f*.7)*np.sin(Z(p)*f*.9+Y(p)*f*.5+1)
def star(x,y,r,k=.5):                                               # flat star distance
    a=(np.arctan2(x,y)+np.pi/5)%(2*np.pi/5)-np.pi/5;l=np.hypot(x,y);px=l*np.cos(a);py=np.abs(l*np.sin(a))
    e=A([r*k*np.cos(np.pi/5)-r,r*k*np.sin(np.pi/5)]);n=A([e[1],-e[0]])/np.hypot(*e);return (px-r)*n[0]+py*n[1]
def bones(**k):
    B={'root':(None,(0,0,0),(0,.05,0))}
    for n,v in k.items():
        if not isinstance(v[0],str):v=('root',)+(v if isinstance(v[0],tuple) else(v,))
        B[n]=(v[0],v[1],v[2] if len(v)>2 else tuple(A(v[1])+A([0,.05,0])))
    return B
S=[]
def put(mat,f,res,tris,bone='root'):S.append((mat,f,res,tris,[bone] if isinstance(bone,str) else bone))
def grid(f,lo,hi,res):
    """block sparse sampling: only fills blocks near the surface"""
    n=np.ceil((hi-lo)/res/8).astype(int);c=np.stack(np.meshgrid(*[lo[i]+(np.arange(n[i])*8+3.5)*res for i in range(3)],indexing='ij'),-1)
    m=f(c);g=np.repeat(np.repeat(np.repeat(m,8,0),8,1),8,2).astype(np.float32);ix=np.argwhere(np.abs(m)<res*8*1.35)
    off=np.stack(np.meshgrid(*[np.arange(8)]*3,indexing='ij'),-1)
    for a in range(0,len(ix),400):
        I=ix[a:a+400];v=f(lo+(I[:,None,None,None]*8+off)*res)
        for (i,j,k),b in zip(I*8,v):g[i:i+8,j:j+8,k:k+8]=b
    return g
def sculpt(f,res):
    lo,hi=A([-1.75,-.5,-1.3]),A([1.75,3.3,1.3]);h=.07;G=np.stack(np.meshgrid(*[np.arange(lo[i],hi[i],h) for i in range(3)],indexing='ij'),-1);d=f(G);q=G[d<h]
    lo,hi=q.min(0)-h*.9,q.max(0)+h*.9;v,t,_,_=marching_cubes(grid(f,lo,hi,res),0,spacing=[res]*3);return v+lo,t
SOLO={'shell','toast1','toast2','spring','gear','screw','knob','base','pg1','pg2','pg3','n1','n2','n3','p1','p2','p3','p4'}     # parts that fly free keep their own shade
def make(name,B,qual=1):
    bpy.ops.wm.read_factory_settings(use_empty=True);C=bpy.context;T=lambda v:(v[0],-v[2],v[1])
    if qual>20:qual/=sum(x[3] for x in S)
    ad=bpy.data.armatures.new('rig');arm=bpy.data.objects.new('rig',ad);C.collection.objects.link(arm);C.view_layer.objects.active=arm;bpy.ops.object.mode_set(mode='EDIT')
    for n,(par,h,*_) in B.items():
        b=ad.edit_bones.new(n);b.head=T(h);b.tail=(T(h)[0],T(h)[1]+.05,T(h)[2]);b.roll=0
        if par:b.parent=ad.edit_bones[par]
    bpy.ops.object.mode_set(mode='OBJECT');fs=[s[1] for s in S];by={};tot=0
    for i,(mat,f,res,tris,bn) in enumerate(S):
        v,t=sculpt(f,res);e=1e-3;G=np.stack([f(v+e*np.eye(3)[a])-f(v-e*np.eye(3)[a]) for a in range(3)],-1);G/=np.linalg.norm(G,axis=1,keepdims=True)+1e-9
        ao=np.zeros(len(v));near_=[x[1] for x in S if x[4]==bn] if not callable(bn) and bn[0] in SOLO else fs
        for h,w in((.02,.35),(.05,.35),(.11,.3)):ao+=w*np.clip((h-np.min([g_(v+G*h) for g_ in near_],0))/h,0,1)
        ao=np.clip(1-ao*.95,.78 if bn==['lids'] else .25,1);me=bpy.data.meshes.new('m%d'%i);me.from_pydata([T(x) for x in v],[],t.tolist());me.validate();me.update();o=bpy.data.objects.new('m%d'%i,me);C.collection.objects.link(o)
        me.materials.append(bpy.data.materials.get(mat) or bpy.data.materials.new(mat))
        ca=me.color_attributes.new('Col','BYTE_COLOR','POINT');ca.data.foreach_set('color_srgb',np.repeat(ao[:,None],4,1).ravel().astype(np.float32));me.color_attributes.active_color=ca
        W=bn(v) if callable(bn) else {bn[0]:np.ones(len(v))}
        for b,w in W.items():
            vg=o.vertex_groups.new(name=b)
            for q in range(1,21):
                ix=np.where(np.round(w*20)==q)[0]
                if len(ix):vg.add(ix.tolist(),q/20,'REPLACE')
        C.view_layer.objects.active=o;o.select_set(True)
        tris*=qual
        if tris<len(t):
            d=o.modifiers.new('d','DECIMATE');d.ratio=tris/len(t);bpy.ops.object.modifier_apply(modifier='d')
        bpy.ops.object.shade_smooth();o.select_set(False);tot+=len(o.data.polygons);by.setdefault(mat,[]).append(o)
    for mat,os_ in by.items():
        for o in os_:o.select_set(True)
        C.view_layer.objects.active=os_[0]
        if len(os_)>1:bpy.ops.object.join()
        o=C.view_layer.objects.active;o.name='m_'+mat;o.parent=arm;o.modifiers.new('a','ARMATURE').object=arm;o.select_set(False)
    path='out/prop_%s.glb'%name
    bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',export_yup=True,export_animations=False,export_all_vertex_colors=False,export_vertex_color='ACTIVE',export_materials='EXPORT',export_skins=True,export_influence_nb=4)
    slim(path);print('PROP',name,tot,'tris',len(by),'mats',os.path.getsize(path)//1024,'KB',flush=True);S.clear()
def slim(path):
    """normals, colours and weights as bytes: about 40% smaller"""
    d=open(path,'rb').read();n=struct.unpack('<I',d[12:16])[0];J=json.loads(d[20:20+n]);bn=d[28+n:];kind={}
    if J.get('skins') and all(k['joints']==J['skins'][0]['joints'] for k in J['skins']):
        J['skins']=J['skins'][:1]
        for o in J['nodes']:
            if 'skin' in o:o['skin']=0
    keep=[];mp=lambda i:keep.index(i) if i in keep else (keep.append(i),len(keep)-1)[1]
    for m in J['meshes']:
        for pr in m['primitives']:
            pr['indices']=mp(pr['indices']);pr['attributes']={k:mp(i) for k,i in pr['attributes'].items()}
    for k in J['skins']:k['inverseBindMatrices']=mp(k['inverseBindMatrices'])
    ac=J['accessors']=[J['accessors'][i] for i in keep]
    for m in J['meshes']:
        for pr in m['primitives']:
            for k,i in pr['attributes'].items():kind[i]=k
    DT={5120:'i1',5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16};G={}
    SC=max(max(map(abs,a['min']+a['max'])) for i,a in enumerate(ac) if kind.get(i)=='POSITION')*1.0001 if J.get('skins') else 0
    for i,a in enumerate(ac):
        bv=J['bufferViews'][a['bufferView']];c=NC[a['type']];dt=np.dtype(DT[a['componentType']]);x=np.frombuffer(bn,dt,a['count']*c,bv.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c);k=kind.get(i);v={'buffer':0}
        if k=='NORMAL':x=np.concatenate([np.round(np.clip(x,-1,1)*127),np.zeros((len(x),1))],1).astype('i1');a.update(componentType=5120,normalized=True);v['byteStride']=4
        elif k=='POSITION' and SC:
            x=np.round(x/SC*32767).astype('<i2');a.update(componentType=5122,normalized=True,min=x.min(0).tolist(),max=x.max(0).tolist());x=np.concatenate([x,np.zeros((len(x),1),'<i2')],1);v['byteStride']=8
        elif a['type']=='MAT4' and SC:x=x.copy();x[:,:12]*=SC
        elif k and k.startswith('COLOR'):x=np.round(x/(65535 if dt.kind=='u' and dt.itemsize==2 else 255 if dt.kind=='u' else 1)*255).astype('u1');a.update(componentType=5121,normalized=True)
        elif k=='WEIGHTS_0':
            w=np.round(x*255);w[np.arange(len(w)),w.argmax(1)]+=255-w.sum(1);x=w.astype('u1');a.update(componentType=5121,normalized=True)
        elif k=='JOINTS_0':x=x.astype('u1');a.update(componentType=5121)
        for z in('min','max'):
            if k!='POSITION':a.pop(z,None)
        t=G.setdefault(k or a['type']+str(a['componentType']),[len(G),v,b'']);a['bufferView']=t[0];a.pop('byteOffset',None)
        if len(t[2]):a['byteOffset']=len(t[2])
        t[2]+=x.tobytes();t[2]+=b'\0'*(-len(t[2])%4)
    views=[];buf=b''
    for _,v,b in G.values():v.update(byteOffset=len(buf),byteLength=len(b));buf+=b;views.append(v)
    J['bufferViews']=views;J['buffers']=[{'byteLength':len(buf)}];J['extensionsUsed']=['KHR_mesh_quantization']
    for o in J['nodes']:
        if 'mesh' in o and SC:o['scale']=[SC]*3
        for k in('translation','rotation','scale'):
            if k in o:o[k]=[round(x,5) for x in o[k]]
            if k=='scale' and k in o and max(abs(x-1) for x in o[k])<1e-4:o.pop(k)
    J['materials']=[{'name':m['name']} for m in J['materials']]
    j=json.dumps(J,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
    open(path,'wb').write(b'glTF'+struct.pack('<II',2,28+len(j)+len(buf))+struct.pack('<I',len(j))+b'JSON'+j+struct.pack('<I',len(buf))+b'BIN\0'+buf)
def eyes(c,r,lid=None,look=(0,0),pr=.42,tris=1.0,bone='eye',lidbone='lids',ry=0):
    """goggle eyes: bones eyeL/eyeR and one 'lids' bone that rolls forward (0 open, 1.1 half, 2.4 shut)"""
    c=A(c,float);ball=lambda p:np.linalg.norm(side(p)-c,axis=-1)
    dr=A([look[0]+np.sin(ry),look[1],1.]);dr/=np.linalg.norm(dr)
    put('white',lambda p:ball(p)-r,r/6,int(420*tris),LR(bone))
    put('ink',lambda p:np.maximum(ball(p)-r*1.055,np.linalg.norm(side(p)-c-dr*r,axis=-1)-r*pr),r/16,int(300*tris),LR(bone))
    if lid:put(lid,lambda p:smx(np.abs(ball(p)-r*1.11)-r*.085,-((Y(p)-c[1])*.5-(Z(p)-c[2])*.87),r*.06),r/11,int(640*tris),lidbone)
def eb(par,c):return {'eyeL':(par,tuple(c)),'eyeR':(par,(-c[0],c[1],c[2])),'lids':(par,(0,c[1],c[2]))}
P={}
def prop(f):P[f.__name__]=f;return f
# ================================================================ creatures
@prop
def dog():
    E_=(.066,.735,.165);B=bones(body=((0,.12,0),),head=('body',(0,.53,.05)),jaw=('head',(0,.60,.14)),tongue=('jaw',(0,.572,.25)),earL=('head',(.12,.80,.05)),earR=('head',(-.12,.80,.05)),tail1=('body',(0,.13,-.2),(0,.33,-.36)),tail2=('tail1',(0,.33,-.36),(0,.58,-.36)),**eb('head',E_))
    B['body']=('root',(0,.05,0),(0,.4,0))
    def tuft(p,L):return U(.018,*[cap(p,a,b,r,.006) for a,b,r in L])
    def body(p):
        q=side(p);d=U(.09,ell(p,(0,.21,-.07),(.165,.19,.17)),ell(p,(0,.37,.03),(.135,.17,.13)),cap(p,(0,.42,.03),(0,.56,.05),.1,.095));d=sm(d,ell(q,(.135,.13,.0),(.075,.125,.14)),.03)
        d=sm(d,cap(q,(.08,.36,.08),(.085,.06,.125),.05,.042),.04);d=sm(d,ell(q,(.18,.034,.12),(.048,.034,.08)),.03)
        d=sm(d,tuft(q,[((.09,.46,.0),(.17,.40,-.02),.04),((.1,.33,-.05),(.2,.27,-.08),.04),((.07,.5,-.05),(.13,.47,-.13),.04)]),.02)
        return smx(d+wob(p,.004,30),-Y(p)+.002,.01)
    put('fur',body,.009,1500,'body')
    def paw(p):
        q=side(p);d=ell(q,(.088,.036,.155),(.05,.037,.062))
        for i in(-1,1):d=smx(d,-cap(q,(.088+i*.017,.05,.19),(.088+i*.019,.0,.225),.006),.008)
        return d
    put('fur2',paw,.006,500,'body')
    put('fur2',lambda p:U(.03,ell(p,(0,.38,.125),(.085,.12,.05)),tuft(side(p),[((.03,.36,.15),(.05,.25,.175),.035),((.0,.33,.15),(0,.2,.18),.035),((.05,.43,.13),(.1,.33,.14),.03)])),.0075,500,'body')
    def head(p):
        q=side(p);d=U(.05,ell(p,(0,.71,.06),(.155,.135,.135)),ell(q,(.07,.655,.09),(.085,.075,.08)))
        d=sm(d,tuft(q,[((.12,.66,.06),(.215,.60,.03),.045),((.11,.62,.05),(.18,.53,.03),.045),((.09,.6,.08),(.12,.50,.08),.04)]),.03)
        d=sm(d,tuft(p,[((0,.82,.05),(.03,.95,.07),.04),((.03,.82,.03),(.11,.92,.03),.036),((-.03,.82,.04),(-.06,.93,.1),.036),((-.02,.82,0),(-.1,.90,-.03),.036)]),.03);return d+wob(p,.003,34)
    put('fur',head,.0078,1500,'head')
    def brow(p):q=side(p);return tuft(q,[((.035,.79,.2),(.12,.815,.17),.022),((.06,.80,.2),(.075,.845,.235),.02),((.09,.80,.19),(.125,.84,.215),.018)])
    put('fur2',brow,.006,400,'head')
    def muz(p):
        q=side(p);d=U(.04,ell(p,(0,.655,.18),(.085,.06,.07)),ell(q,(.035,.625,.255),(.05,.043,.065)),ell(p,(0,.665,.25),(.045,.035,.07)))
        d=sm(d,tuft(q,[((.06,.625,.25),(.115,.585,.27),.025),((.06,.615,.21),(.11,.56,.2),.03)]),.02);return smx(d,-cap(p,(0,.64,.32),(0,.58,.31),.006),.01)
    put('fur2',muz,.0065,900,'head')
    put('black',lambda p:smx(ell(p,(0,.69,.325),(.042,.03,.03)),-ell(side(p),(.017,.683,.352),(.007,.006,.01)),.004),.005,300,'head')
    put('fur2',lambda p:U(.03,cap(p,(0,.592,.14),(0,.578,.245),.045,.036),cap(p,(0,.57,.23),(0,.53,.25),.02,.006)),.0065,350,'jaw')
    put('tongue',lambda p:smx(rope(p,[(0,.603,.2),(0,.595,.285),(.008,.55,.315),(.014,.485,.315)],.034,.036,.02),np.abs(X(p)*.1+(Z(p)-.31)*(Y(p)<.57)+(Y(p)-.6)*(Y(p)>=.57)*.6)-.013,.012),.005,420,lambda v:{'jaw':(v[:,1]>=.585)*1.,'tongue':(v[:,1]<.585)*1.})
    def ear(p):
        l=smx(rope(p,[(.10,.80,.045),(.175,.845,.05),(.225,.74,.075),(.235,.65,.09)],.04,.045,.03),np.abs(X(rt(p,(.2,.74,.07),0,0,.35))*1.+0)*.0-1+.0*X(p),.01)
        r=U(.03,cap(p,(-.10,.80,.045),(-.155,.945,.03),.05,.034),cap(p,(-.155,.945,.03),(-.225,.945,.075),.034,.014));return N(l,r)
    put('fur2',ear,.0075,800,LR('ear'))
    put('fur',lambda p:U(.03,rope(p,B['tail1'][1:]and[(0,.12,-.18),(0,.2,-.33),(0,.36,-.37)],.038,.034),tuft(p,[((0,.34,-.37),(0,.62,-.33),.05),((0,.36,-.37),(.06,.55,-.38),.045),((0,.36,-.37),(-.05,.53,-.42),.045),((0,.33,-.37),(.03,.47,-.46),.04)])),.0075,700,near(B,['tail1','tail2']))
    put('red',lambda p:tor(rt(p,(0,.50,.045),.18),(0,0,0),.108,.02),.007,500,'body');put('gold',lambda p:U(.005,cyl(p,(0,.445,.172),.032,.007,.005,2),tor(p,(0,.478,.165),.011,.005,2)),.0045,300,'body')
    eyes(E_,.066,'fur',(-.18,0));make('dog',B,4000)
@prop
def cat():
    E_=(.078,.70,.135);B=bones(body=((0,.03,0),),head=('body',(0,.54,.02)),earL=('head',(.10,.80,.02)),earR=('head',(-.10,.80,.02)),paw=('body',(-.07,.33,.1)),t1=('root',(.14,.05,-.10),(.32,.06,.0)),t2=('t1',(.32,.06,0),(.36,.18,.1)),t3=('t2',(.36,.18,.1),(.30,.36,.12)),**eb('head',E_))
    def body(p):
        q=side(p);d=U(.1,ell(p,(0,.19,-.04),(.19,.19,.18)),ell(p,(0,.38,0),(.125,.17,.12)),cap(p,(0,.42,0),(0,.56,.02),.09,.08));d=sm(d,ell(q,(.14,.12,.03),(.075,.115,.13)),.025)
        d=sm(d,cap(q,(.06,.32,.07),(.06,.06,.12),.045,.04),.03)
        return smx(d,-Y(p),.012)
    put('grey',body,.0085,1400,'body')
    put('gwhite',lambda p:U(.03,ell(p,(0,.42,.095),(.07,.11,.04)),*[cap(p,(x,.42,.12),(x*1.4,.29+abs(x),.135),.03,.008) for x in(-.035,0,.035)]),.007,420,'body')
    def paws(p):
        q=side(p);d=ell(q,(.062,.034,.145),(.046,.034,.055))
        for i in(-1,1):d=smx(d,-cap(q,(.062+i*.015,.05,.18),(.062+i*.016,.0,.2),.0055),.008)
        return N(d,ell(q,(.17,.03,.13),(.04,.03,.06)))
    put('gwhite',paws,.006,600,'body')
    def head(p):
        q=side(p);return U(.05,ell(p,(0,.68,.02),(.185,.145,.145)),ell(q,(.10,.635,.05),(.09,.075,.08)),*[cap(q,(.17,.62+.0*i,.05),(.235,.66-i*.055,.04),.035,.006) for i in range(2)])
    put('grey',head,.008,1100,'head')
    def ear(p):
        q=side(p);d=U(.02,cap(q,(.095,.77,.02),(.155,.93,.02),.062,.012));return smx(d,-cap(q,(.105,.79,.085),(.15,.90,.045),.04,.008),.01)
    put('grey',ear,.0065,700,LR('ear'));put('pink',lambda p:cap(side(p),(.108,.79,.035),(.146,.88,.03),.032,.006),.0065,200,LR('ear'))
    def stripe(p):
        q=side(p);h=N(cap(p,(0,.845,.06),(0,.79,.145),.016,.006),cap(q,(.045,.84,.05),(.035,.795,.135),.013,.006),cap(q,(.02,.835,-.02),(.02,.80,-.12),.012,.006));return h
    put('dark',stripe,.005,420,'head')
    def muz(p):
        q=side(p);d=U(.02,ell(q,(.042,.618,.15),(.052,.04,.04)),ell(p,(0,.585,.13),(.04,.025,.04)))
        return d
    put('gwhite',muz,.006,500,'head');put('pink',lambda p:U(.012,ell(p,(0,.655,.186),(.022,.012,.014)),ell(p,(0,.645,.187),(.01,.012,.01))),.004,200,'head')
    def smile(p):
        q=side(p);z=lambda x:.193-(x/.12)**2*.06;pts=[(0,.627,.196),(.02,.604,z(.02)),(.055,.594,z(.055)),(.092,.608,z(.092)),(.112,.638,z(.112)-.012)];return rope(q,pts,.0065,.0055,.006)
    put('ink',smile,.0032,420,'head')
    put('ink',lambda p:N(*[cap(side(p),(.085,.622-i*.014,.155),(.27,.648-i*.045,.14),.0035,.002) for i in(0,1)]),.0028,240,'head')
    put('grey',lambda p:rope(p,[(.08,.06,-.12),(.2,.05,-.10),(.32,.06,.0),(.37,.13,.08),(.36,.24,.12),(.29,.33,.12)],.05,.036,.03),.0085,600,near(B,['t1','t2','t3']))
    put('dark',lambda p:U(.02,cap(p,(.305,.315,.12),(.27,.365,.115),.04,.022)),.007,200,'t3')
    eyes(E_,.066,'grey',(-.30,.02),.36);make('cat',B,3200)
@prop
def duck():
    E_=(.105,.86,.215);B=bones(body=((0,.06,0),),head=('body',(0,.62,.08)),jaw=('head',(0,.755,.25)),wingL=('body',(.27,.42,.0)),wingR=('body',(-.27,.42,0)),tuft=('head',(0,1.0,.05)),**eb('head',E_))
    def body(p):
        d=U(.12,ell(p,(0,.32,-.04),(.31,.255,.36)),ell(p,(0,.36,.14),(.24,.21,.2)));d=sm(d,cap(p,(0,.42,-.3),(0,.60,-.5),.12,.03),.1);d=sm(d,cap(p,(0,.45,.08),(0,.68,.09),.15,.13),.08);return smx(d+wob(p,.004,18),.07-Y(p),.03)
    put('yellow',body,.0125,1500,'body')
    put('yellow',lambda p:U(.05,ell(p,(0,.80,.09),(.205,.195,.195)),ell(side(p),(.1,.74,.15),(.09,.075,.09))),.0115,900,'head')
    put('yellow',lambda p:N(rope(p,[(0,.97,.06),(0,1.07,.04),(0,1.10,.11)],.03,.012),rope(p,[(.02,.97,.03),(.06,1.05,-.01),(.09,1.06,.04)],.026,.01),rope(p,[(-.02,.97,.03),(-.07,1.04,.0),(-.10,1.03,.05)],.026,.01)),.0075,450,'tuft')
    def wing(p):
        q=side(p);d=U(.04,ell(q,(.29,.36,-.03),(.055,.125,.18)),*[cap(q,(.3,.33+i*.055,-.12),(.325,.33+i*.07,-.27+i*.02),.045,.02) for i in range(3)]);return d
    put('yellow',wing,.0095,900,LR('wing'))
    def bU(p):
        q=side(p);d=U(.03,ell(p,(0,.785,.29),(.085,.04,.07)),ell(p,(0,.765,.385),(.105,.026,.085)));d=smx(d,.758-Y(p)+.10*np.maximum(Z(p)-.36,0)*0,.008);return smx(d,-ell(q,(.028,.805,.36),(.01,.012,.02)),.006)
    put('beak',bU,.0075,700,'head')
    put('beak',lambda p:smx(U(.03,ell(p,(0,.755,.29),(.07,.035,.06)),ell(p,(0,.75,.375),(.088,.022,.072))),Y(p)-.755,.006),.0075,500,'jaw')
    put('tongue',lambda p:ell(p,(0,.756,.34),(.05,.012,.075)),.007,160,'jaw')
    def foot(p):
        q=side(p);return U(.02,cap(q,(.14,.14,.0),(.14,.05,.03),.04,.035),*[cap(q,(.14,.035,.04),(.14+.17*np.sin(a),.026,.04+.2*np.cos(a)),.036,.03) for a in(-.5,0,.5)],smx(np.hypot(X(q)-.14,Z(q)-.04)-.17,np.maximum(np.abs(Y(p)-.026)-.016,np.abs(np.arctan2(X(q)-.14,Z(q)-.04))*.12-.06),.008))
    put('beak',foot,.0095,800,'root')
    put('pink',lambda p:ell(rt(side(p),(.175,.765,.205),0,.75,0),(0,0,0),(.035,.022,.012)),.006,160,'head')
    eyes(E_,.092,'yellow',(-.1,-.05),.40);make('duck',B,2800)
@prop
def goose():
    s=open('goose.py').read();s=s[:s.index("export('out/goose.glb'")];G={};exec(s,G);lim=dict(gbody=2300,wing=1300,beakU=420,beakD=260,gleg=500,gfoot=620,geye=330,gpup=130,glid=620)
    for q in kit.parts:put(q['mat'],q['f'],q['res'],lim[q['name']],q['bones'])
    kit.parts.clear();make('goose',G['GB'],4600)
@prop
def tree():
    E_=(.085,.72,.155);B=bones(body=((0,.02,0),(0,.8,0)),top=('body',(0,.95,0),(0,1.4,0)),armL=('body',(.12,.62,.02)),foreL=('armL',(.34,.70,.05)),armR=('body',(-.12,.62,.02)),foreR=('armR',(-.33,.60,.06)),jaw=('body',(0,.52,.16)),**eb('body',E_));B['body']=('root',(0,.02,0),(0,.8,0));B['top']=('body',(0,.95,0),(0,1.4,0))
    def grain(p):return .006*np.sin(np.arctan2(X(p),Z(p))*11+Y(p)*6+2*np.sin(Y(p)*9))*(1-g(Y(p),.62,.13)*(Z(p)>0))
    def SM(p):q=side(p);return smx(ell(p,(0,.565,.16),(.105,.082,.06)),Y(p)-.552-1.6*X(p)**2,.008)
    def trunk(p):
        d=U(.06,cap(p,(0,-.02,0),(0,.55,0),.17,.155),cap(p,(0,.55,0),(0,1.05,0),.155,.12))
        for a in(.5,1.8,3.1,4.3,5.6):d=sm(d,cap(p,(.1*np.sin(a),.11,.1*np.cos(a)),(.28*np.sin(a),.0,.28*np.cos(a)),.06,.03),.05)
        d=smx(d+grain(p),-SM(p),.01);return smx(d,-Y(p),.01)
    put('bark',trunk,.0095,1900,'body')
    put('mouth',lambda p:ell(p,(0,.54,.11),(.11,.065,.03)),.009,160,'body');put('tongue',lambda p:ell(p,(0,.505,.135),(.05,.022,.025)),.006,120,'body')
    put('bark',lambda p:U(.02,cap(p,(0,.635,.15),(.012,.625,.27),.034,.026)),.007,260,'body')
    put('bark',lambda p:N(*[rope(p,[(s*.03,.875,.15),(s*.085,.893+(s>0)*.025,.155),(s*.145,.845,.125)],.017,.012) for s in(1,-1)]),.0055,300,'body')
    put('pink',lambda p:ell(rt(side(p),(.112,.60,.118),0,.75,0),(0,0,0),(.03,.02,.012)),.0055,160,'body')
    def arm(s,E,H):
        def f(p):
            d=U(.02,cap(p,(s*.1,.62,.02),E,.042,.032),cap(p,E,H,.032,.022));H_=A(H)
            for a in(-.7,0,.7):d=sm(d,cap(p,H,H_+A([s*.10*np.sin(a+.4),.10*np.cos(a+.4),.02]),.018,.011),.012)
            return d+.003*np.sin(X(p)*60+Y(p)*50)
        return f
    put('bark',arm(1,(.34,.70,.05),(.42,.92,.09)),.0068,700,near(B|{'foreL':('armL',(.34,.70,.05),(.42,.92,.09)),'armL':('body',(.12,.62,.02),(.34,.7,.05))},['armL','foreL']))
    put('bark',arm(-1,(-.33,.60,.06),(-.40,.42,.10)) if 0 else (lambda p:U(.02,cap(p,(-.1,.62,.02),(-.31,.58,.06),.042,.032),cap(p,(-.31,.58,.06),(-.25,.42,.14),.032,.024),*[cap(p,(-.25,.42,.14),(-.25+dx,.42+dy,.17),.018,.011) for dx,dy in((.09,.02),(.07,-.05),(.0,-.08))])),.0068,600,'armR')
    put('leaf2',lambda p:N(*[smx(ell(rt(p,c,0,0,z),(0,0,0),(.035,.062,.03)),1+0*X(p)*0-1.0*(0),.001)if 0 else ell(rt(p,c,.3,0,z),(0,0,0),(.032,.06,.014)) for c,z in(((.52,.98,.11),-.9),((.47,1.05,.11),-.3))]),.006,260,'foreL')
    rng=np.random.RandomState(4);bl=[(A([.30*np.sin(i*2.4)*np.sqrt(i/11),1.17+.22*rng.rand()+.18*(1-i/11),.24*np.cos(i*2.4)*np.sqrt(i/11)]),.17+.07*rng.rand()) for i in range(12)]
    put('leaf',lambda p:U(.05,*[np.linalg.norm(p-c,axis=-1)-r for c,r in bl])+.014*np.sin(X(p)*32+Z(p)*9)*np.sin(Y(p)*34)*np.sin(Z(p)*30+X(p)*7),.017,3000,'top')
    put('leaf',lambda p:N(*[cap(p,(0,1.5,0),(x,1.70+y,.03),.05,.012) for x,y in((-.07,0),(.03,.05),(.1,-.03))]),.012,240,'top')
    eyes(E_,.078,'bark',(-.22,.0),.42);make('tree',B,3400)
@prop
def ghost():
    E_=(.082,.66,.165);B=bones(body=((0,.45,0),),t1=('body',(0,.34,0),(0,.18,-.02)),t2=('t1',(0,.18,-.02),(.06,.0,-.06)),armL=('body',(.19,.46,.05)),armR=('body',(-.19,.46,.05)),halo=('body',(0,.92,0)),**eb('body',E_));B['body']=('root',(0,.45,0),(0,.7,0))
    def body(p):
        th=np.arctan2(X(p),Z(p));y=Y(p);d=U(.08,ell(p,(0,.62,0),(.215,.22,.2)),ell(p,(0,.42,0),(.215,.22,.19)));d=sm(d,cap(p,(0,.34,0),(.03,.13,-.03),.16,.08),.08);d=sm(d,cap(p,(.03,.13,-.03),(.13,.0,-.06),.075,.018),.05);return d+.012*np.sin(th*6+y*10)*g(y,.2,.12)
    put('gwhite',body,.0105,1900,near(B,['body','t1','t2']))
    put('gwhite',lambda p:U(.03,cap(side(p),(.17,.47,.05),(.30,.42,.10),.055,.05),cap(side(p),(.29,.43,.1),(.30,.49,.13),.026,.02)),.0085,600,LR('arm'))
    put('ink',lambda p:rope(side(p),[(0,.535,.215),(.025,.538,.213),(.05,.555,.203)],.009,.0065,.006),.0038,220,'body')
    put('pink',lambda p:ell(rt(side(p),(.135,.56,.155),0,.75,0),(0,0,0),(.032,.02,.012)),.006,170,'body')
    put('gold',lambda p:tor(rt(p,(0,.945,0),.12,0,.1),(0,0,0),.15,.022),.0085,520,'halo')
    eyes(E_,.066,'gwhite',(-.05,.1),.46);make('ghost',B,2400)
# ================================================================ objects
@prop
def bus():                                                           # drives towards +x, side to the camera
    B=bones(body=((0,.2,0),),w1=('root',(.52,.17,.33)),w2=('root',(-.50,.17,.33)),sign=('body',(.27,.52,.40)),eyeL=('body',(-.62,.83,.36)),pipe=('body',(-.9,.2,.2)))
    wx=(.52,-.50)
    def body(p):
        d=box(p,(-.12,.66,0),(.78,.42,.38),.13);d=sm(d,box(p,(.74,.42,0),(.20,.2,.33),.09),.05)
        for w in wx:d=smx(d,-cyl(p,(w,.17,.36),.205,.2,.02,2),.015)
        d=smx(d,-Y(p)+.21,.02);return d+.003*np.sin(X(p)*14+Y(p)*9)
    zq=lambda p:np.stack([p[...,0],p[...,1],np.abs(p[...,2])],-1)
    put('yellow',body,.0145,1500,'body')
    put('glass',lambda p:N(*[box(zq(p),(-.62+i*.27,.83,.375),(.108,.125,.014),.012) for i in range(4)],box(p,(.655,.86,0),(.014,.13,.27),.012),box(p,(-.897,.86,0),(.014,.12,.24),.012)),.0105,520,'body')
    put('black',lambda p:N(cap(zq(p),(-.86,.60,.38),(.62,.60,.38),.014),cap(zq(p),(-.86,.52,.38),(.62,.52,.38),.014),cap(p,(.93,.27,-.3),(.93,.27,.3),.04),cap(p,(-.92,.27,-.33),(-.92,.27,.33),.04)),.0095,460,'body')
    for i,w in enumerate(wx):
        put('black',lambda p,w=w:U(.01,tor(zq(p),(w,.17,.33),.115,.056,2)),.011,340,'w%d'%(i+1))
        put('gwhite',lambda p,w=w:smx(cyl(zq(p),(w,.17,.33),.085,.045,.015,2),-N(*[np.linalg.norm(zq(p)-A([w+.052*np.cos(a),.17+.052*np.sin(a),.38]),axis=-1)-.017 for a in np.arange(5)*1.257]),.006),.008,260,'w%d'%(i+1))
    put('red',lambda p:N(ell(p,(-.915,.52,.24),(.03,.05,.05)),ell(p,(-.915,.52,-.24),(.03,.05,.05)),cap(p,(.2,1.10,.2),(.2,1.10,.21),.045)),.012,200,'body')
    def st(p):
        q=rt(p,(.27,.66,.47),0,0,.39);r=np.maximum(np.maximum(np.abs(X(q)),np.abs(Y(q))),(np.abs(X(q))+np.abs(Y(q)))*.7071)-.10;return smx(r,np.abs(Z(q))-.012,.008)
    put('red',st,.0085,260,'sign');put('white',lambda p:box(p,(.27,.66,.49),(.055,.016,.006),.005),.005,40,'sign')
    put('gwhite',lambda p:N(cap(p,(.62,.95,.40),(.69,.80,.46),.012),ell(p,(.69,.76,.46),(.03,.055,.025)),cap(p,(-.8,.2,.25),(-1.0,.2,.27),.03,.036)),.01,240,'body')
    put('gwhite',lambda p:ell(p,(.93,.45,.2),(.035,.055,.055)),.011,90,'body')
    e=lambda p,x:np.linalg.norm(p-A([x,.83,.385]),axis=-1)
    put('white',lambda p:N(e(p,-.66)-.052,e(p,-.57)-.052),.009,200,'eyeL');put('ink',lambda p:N(*[np.maximum(e(p,x)-.0555,np.linalg.norm(p-A([x+.012,.83,.435]),axis=-1)-.024) for x in(-.66,-.57)]),.004,130,'eyeL')
    make('bus',B,2600)
@prop
def trophy():
    B=bones(cup=((0,.52,0),),armL=('cup',(.13,.86,0)),armR=('cup',(-.13,.86,0)))
    put('wood2',lambda p:smx(U(.012,box(p,(0,.045,0),(.24,.045,.24),.018),box(p,(0,.27,0),(.19,.20,.19),.02),box(p,(0,.475,0),(.225,.035,.225),.018))+.002*np.sin(X(p)*60+3*np.sin(Y(p)*14)),-box(p,(0,.27,.2),(.13,.11,.018),.02),.008),.0085,700)
    put('gold',lambda p:box(p,(0,.27,.188),(.115,.075,.012),.012),.007,120)
    put('wood2',lambda p:N(*[box(p,(0,.27+.02-i*.04,.202),(.08-.02*i,.007,.004),.004) for i in(0,1)]),.004,80)
    def cup(p):
        y=Y(p);r=np.hypot(X(p),Z(p));d=U(.03,cyl(p,(0,.535,0),.115,.025,.02),cap(p,(0,.55,0),(0,.67,0),.05,.028),ell(p,(0,.655,0),(.052,.024,.052)));b=sm(ell(p,(0,.86,0),(.19,.2,.19)),cyl(p,(0,.94,0),.195,.09,.03),.05)
        b=smx(b,y-1.03,.012);b=sm(b,tor(p,(0,1.025,0),.186,.017),.012);b=smx(b,-ell(p,(0,1.02,0),(.165,.24,.165)),.012);return sm(d,b,.03)
    put('gold',cup,.0078,1100,'cup')
    s=lambda p:smx(star(X(p),Y(p)-.86,.085),np.abs(np.hypot(X(p),Z(p))-.186)-.02-0*Z(p),.008)+np.where(Z(p)<0,1,0)
    put('yellow',s,.0065,200,'cup')
    h=lambda p:U(.015,rope(side(p),[(.17,.97,0),(.25,.995,0),(.30,.93,0),(.27,.83,0),(.17,.76,0)],.024,.02,.02),ell(side(p),(.305,.92,0),(.032,.045,.03)))
    put('gold',h,.0075,500,LR('arm'))
    put('red',lambda p:N(smx(cyl(p,(0,.60,0),.052,.016,.008),-1,.001)if 0 else tor(p,(0,.605,0),.047,.013),U(.01,rope(p,[(.02,.60,.045),(.07,.54,.09),(.09,.45,.21),(.10,.36,.235)],.02,.024),rope(p,[(-.0,.60,.045),(.01,.53,.10),(.02,.46,.23),(.01,.40,.235)],.02,.022))),.0065,320)
    make('trophy',B,1500)
@prop
def trolley():
    B=bones(body=((0,.1,0),),w1=('body',(.27,.075,.19)),w2=('body',(-.27,.075,.19)),f1=('body',(-.12,.62,0)),f2=('body',(.08,.62,0)),f3=('body',(.2,.62,.05)),f4=('body',(0,.62,.1)))
    def bask(p):                                                     # basket walls of wire, handle at -x
        y=Y(p);k=(y-.38)/.36;hx=.27+.09*k;hz=.18+.05*k;xx=X(p)-.02;q=np.stack([np.abs(xx)-hx+.05,np.abs(Z(p))-hz+.05],-1);wall=np.abs(np.hypot(np.maximum(q[...,0],0),np.maximum(q[...,1],0))+np.minimum(q.max(-1),0)-.05)
        t=.0145;hor=N(*[np.abs(y-h) for h in(.38,.56,.74)]);u=np.where(np.abs(xx)/hx>np.abs(Z(p))/hz,Z(p),xx);s=.12;ver=np.abs((u+s/2)%s-s/2)
        d=np.hypot(wall,np.minimum(hor,ver))-t;d=np.maximum(d,np.maximum(y-.755,.367-y));fl=np.maximum(np.abs(y-.38)-.01,np.maximum(np.abs(xx)-.27,np.abs(Z(p))-.18));rim=np.hypot(wall,y-.745)-.018;return N(d,fl,rim)
    put('steel',bask,.0085,2700,'body')
    zq=lambda p:np.stack([p[...,0],p[...,1],np.abs(p[...,2])],-1)
    put('steel',lambda p:N(rope(zq(p),[(-.34,.74,.19),(-.42,.83,.19)],.016,.016),rope(zq(p),[(-.24,.38,.15),(-.30,.16,.19),(.30,.14,.19),(.27,.075,.19)],.016,.016,.02),cap(zq(p),(-.27,.16,.19),(-.27,.075,.19),.015)),.0085,420,'body')
    put('red',lambda p:cap(p,(-.42,.83,-.22),(-.42,.83,.22),.026),.009,140,'body')
    for i,x in enumerate((.27,-.27)):put('black',lambda p,x=x:smx(cyl(zq(p),(x,.075,.19),.073,.022,.015,2),-N(cyl(zq(p),(x+.035,.075,.215),.018,.02,.005,2),cyl(zq(p),(x-.03,.09,.215),.014,.02,.005,2)),.005),.0075,240,'w%d'%(i+1))
    q1=lambda p:rt(p,(-.13,.72,.02),0,.2,.25)
    put('crust',lambda p:(lambda q:smx(cap(q,(0,-.2,0),(0,.24,0),.055,.045),-N(*[cap(q,(-.05,.0+i*.08,.055),(.05,.04+i*.08,.055),.009) for i in range(3)]),.008))(q1(p)),.0085,300,'f1')
    put('green',lambda p:(lambda r:r+.002*np.sin(np.arctan2(X(p)-.1,Z(p))*8))(ell(p,(.1,.66,-.02),(.15,.13,.14))),.012,360,'f2')
    put('yellow',lambda p:N(*[rope(rt(p,(.27,.80,.1),0,.3,-.5+i*.35),[(0,-.1,0),(.035,-.02,0),(.03,.07,0),(-.005,.13,0)],.026,.012) for i in range(3)]),.007,360,'f3')
    def milk(p):q=rt(p,(-.02,.70,.12),0,.3,-.12);return U(.008,box(q,(0,0,0),(.06,.12,.055),.012),smx(box(q,(0,.13,0),(.058,.055,.055),.008),(np.abs(Z(q))+(Y(q)-.18)*.8)*.75,.004),box(q,(0,.195,0),(.056,.022,.008),.004))
    put('gwhite',milk,.0075,280,'f4');put('red',lambda p:box(rt(p,(-.02,.70,.12),0,.3,-.12),(0,.02,.0),(.064,.03,.059),.01),.0075,100,'f4')
    make('trolley',B,2500)
@prop
def pot():
    B=bones(pot=((0,.60,0),),lid=('pot',(0,1.0,0)),d1=('pot',(.23,.98,.1)),eye=('root',(0,.14,.25)))
    put('cream',lambda p:smx(smx(box(p,(0,.30,0),(.31,.27,.27),.045),-box(p,(0,.24,.29),(.21,.14,.05),.04),.01),-box(p,(0,.445,.30),(.29,.006,.05),.004),.008),.0095,700)
    put('dark',lambda p:N(box(p,(0,.24,.245),(.20,.13,.008),.01),box(p,(0,.582,0),(.27,.018,.235),.012),*[box(p,(x,.02,z),(.035,.035,.035),.012) for x in(-.24,.24) for z in(-.2,.2)]),.0095,380)
    put('orange',lambda p:N(*[U(.02,ell(p,(x,.165,.255),(.035,.04,.012)),cap(p,(x,.17,.255),(x+.012,.255+.02*(i%2),.255),.026,.006)) for i,x in enumerate((-.12,-.04,.04,.12))]),.007,280,'eye')
    put('dark',lambda p:N(cap(p,(-.15,.405,.30),(.15,.405,.30),.014),*[U(.008,cyl(p,(x,.50,.275),.032,.015,.008,2),box(p,(x,.50,.295),(.006,.026,.008),.004)) for x in(-.19,-.065,.065,.19)]),.0075,420)
    def pt(p):
        d=cyl(p,(0,.785,0),.262,.185,.06);d=sm(d,tor(p,(0,.955,0),.262,.02),.015);d=smx(d,-cyl(p,(0,.93,0),.235,.12,.04),.01)
        return sm(d,N(*[tor(rt(p,(s*.29,.86,0),.0,0,0),(0,0,0),.055,.018,1) for s in(1,-1)]),.02)
    put('red',pt,.0095,1000,'pot')
    def soup(p):
        d=U(.03,ell(p,(0,.955,0),(.245,.05,.245)),*[np.linalg.norm(p-A(c),axis=-1)-r for c,r in(((.1,.98,.1),.055),((-.12,.98,.06),.06),((0,.985,-.1),.06),((-.02,.98,.16),.05))])
        d=sm(d,np.maximum(tor(p,(0,.968,0),.268,.036),.955-.03*np.sin(np.arctan2(X(p),Z(p))*5+1)-Y(p)),.02)
        for a,l in((.3,.21),(-.35,.13),(.95,.12),(1.7,.17),(-1.1,.2)):
            x,z=np.sin(a)*.283,np.cos(a)*.283;d=sm(d,rope(p,[(x*.75,.965,z*.75),(x*.99,.972,z*.99),(x*1.02,.93-l*.5,z*1.02),(x*1.02,.93-l,z*1.02)],.036,.04,.02),.04)
        return d
    put('green',soup,.0095,1000,'pot')
    put('red',lambda p:U(.012,smx(ell(p,(0,1.0,0),(.262,.085,.262)),.992-Y(p),.006),tor(p,(0,1.0,0),.255,.014)),.009,400,'lid');put('dark',lambda p:U(.012,cap(p,(0,1.08,0),(0,1.115,0),.018),ell(p,(0,1.13,0),(.045,.028,.045))),.0085,120,'lid')
    make('pot',B,1950)
@prop
def drums():
    B=bones(kick=((0,.30,.0),),snare=('root',(-.42,.55,.05)),tom1=('root',(-.15,.70,.0)),tom2=('root',(.17,.70,0)),floor=('root',(.45,.30,.05)),cy1=('root',(-.50,.95,-.12)),cy2=('root',(.52,.95,-.12)),hat=('root',(-.66,.72,.1)))
    def drum(p,c,r,h,x=0,z=0):q=rt(p,c,x,0,z);return q,cyl(q,(0,0,0),r,h,.012)
    D=[('kick',(0,.30,.0),.27,.14,np.pi/2,0),('snare',(-.42,.55,.06),.135,.055,.3,-.12),('tom1',(-.155,.72,.0),.12,.07,.45,-.1),('tom2',(.165,.72,0),.13,.075,.45,.1),('floor',(.45,.36,.06),.165,.15,.12,0)]
    for n,c,r,h,x,z in D:
        put('red',lambda p,a=(c,r,h,x,z):(lambda q,d:d+.0)(*drum(p,*a)),.0095,260 if n!='kick' else 420,n)
        put('cream',lambda p,a=(c,r,h,x,z):(lambda q:smx(ell(q,(0,a[2],0),(a[1]*.95,.022,a[1]*.95)),1e-9-9+0*X(q),.001))(rt(p,a[0],a[3],0,a[4])),.0085,130 if n!='kick' else 300,n)
        put('steel',lambda p,a=(c,r,h,x,z):(lambda q:N(tor(q,(0,a[2],0),a[1],.014),*[cap(q,(a[1]*1.05*np.cos(t),-a[2]*.9,a[1]*1.05*np.sin(t)),(a[1]*1.05*np.cos(t),a[2],a[1]*1.05*np.sin(t)),.008) for t in np.arange(6)*np.pi/3+.3]))(rt(p,a[0],a[3],0,a[4])),.0068,460,n)
    put('yellow',lambda p:smx(star(X(p),Y(p)-.30,.135),np.abs(Z(p)-.16)-.012,.006),.0065,160,'kick')
    cym=lambda p,c,r,a,b:(lambda q:U(.01,smx(np.abs(Y(q)+.10*(np.hypot(X(q),Z(q)))**2)-.007,np.hypot(X(q),Z(q))-r,.004),ell(q,(0,.004,0),(.04,.03,.04))))(rt(p,c,a,0,b))
    put('gold',lambda p:cym(p,(-.50,.95,-.12),.20,.3,-.22),.006,340,'cy1');put('gold',lambda p:cym(p,(.52,.95,-.12),.22,.3,.2),.006,340,'cy2');put('gold',lambda p:N(cym(p,(-.66,.735,.1),.13,.08,0),cym(p,(-.66,.705,.1),.13,.08,0)),.006,300,'hat')
    st=lambda p,x,z,h:N(cap(p,(x,.12,z),(x,h,z),.0125),*[cap(p,(x,.16,z),(x+.13*np.sin(a),.012,z+.13*np.cos(a)),.011) for a in(0,2.1,4.2)])
    put('steel',lambda p:N(st(p,-.50,-.12,.99),st(p,.52,-.12,.99),st(p,-.66,.1,.78),st(p,-.42,.05,.5),cap(p,(0,.5,-.05),(0,.68,-.05),.014),cap(p,(-.1,.66,-.05),(.1,.66,-.05),.012),*[cap(p,(.45+.17*np.sin(a),.30,.06+.17*np.cos(a)),(.45+.18*np.sin(a),.01,.06+.18*np.cos(a)),.011) for a in(0,2.1,4.2)],*[cap(p,(s*.24,.25,.05),(s*.32,.01,.14),.012) for s in(1,-1)]),.0085,900)
    make('drums',B,2500)
@prop
def mic():
    B=bones(pole=((0,.05,0),),head=('pole',(0,1.12,0)),n1=('root',(0,1.3,.1)),n2=('root',(.0,1.3,.1)),n3=('root',(0,1.3,.1)))
    put('dark',lambda p:U(.03,cyl(p,(0,.022,0),.165,.022,.018),cyl(p,(0,.045,0),.07,.02,.015),cap(p,(0,.05,0),(0,.1,0),.024)),.0085,330)
    put('steel',lambda p:N(cap(p,(0,.08,0),(0,1.10,0),.0145),U(.006,cyl(p,(0,.66,0),.025,.045,.008)),),.0075,220,'pole')
    put('dark',lambda p:U(.01,cap(p,(0,1.08,0),(0,1.12,.0),.026),cap(rt(p,(0,1.13,0),-.95),(0,-.10,0),(0,.10,0),.022,.034)),.0065,360,'head')
    def grille(p):q=rt(p,(0,1.13,0),-.95)-A([0,.165,0]);return ell(q,(0,0,0),(.066,.072,.066))-.0035*np.sin(X(q)*230)*np.sin(Y(q)*230)*np.sin(Z(q)*230+1.5)
    put('steel',grille,.0045,900,'head');put('red',lambda p:tor(rt(p,(0,1.13,0),-.95),(0,.115,0),.05,.013),.0055,200,'head')
    def note(p,x,c,b):
        q=p-A([x*0,1.3,.1]);d=U(.01,ell(rt(q,(-.04,-.06,0),0,0,.4),(0,0,0),(.042,.03,.018)),cap(q,(-.005,-.05,0),(-.005,.07,0),.009));return N(d,U(.01,ell(rt(q,(.065,-.045,0),0,0,.4),(0,0,0),(.042,.03,.018)),cap(q,(.1,-.035,0),(.1,.09,0),.009),cap(q,(-.005,.068,0),(.1,.09,0),.014))) if b else U(.01,d,rope(q,[(-.005,.07,0),(.035,.045,0),(.045,.01,0)],.011,.006))
    put('purple',lambda p:note(p,0,0,1),.0055,300,'n1');put('pink',lambda p:note(p,0,0,0),.0055,220,'n2');put('purple',lambda p:note(p,0,0,0),.0055,220,'n3')
    make('mic',B,1300)
@prop
def book():                                                          # spine along y, opens towards +z
    B=bones(body=((0,0,0),),coverL=('body',(.0,0,-.02)),coverR=('body',(.0,0,-.02)),pg1=('body',(0,0,.02)),pg2=('body',(0,0,.02)),pg3=('body',(0,0,.02)))
    put('blue',lambda p:smx(box(side(p),(.155,0,-.026),(.155,.215,.013),.012),-0.02+0*X(p)-1,.001)if 0 else box(side(p),(.16,0,-.026),(.155,.215,.013),.012),.0075,420,LR('cover'))
    put('blue',lambda p:cap(p,(0,-.2,-.035),(0,.2,-.035),.022),.008,120,'body')
    put('gold',lambda p:N(smx(star(side(p)[...,0]-.16,Y(p),.06),np.abs(Z(p)+.04)-.008,.004),*[ell(side(p),(.30,s*.2,-.026),(.022,.022,.018)) for s in(1,-1)]),.0055,360,LR('cover'))
    sf=lambda x:.035*np.sin(np.clip(x/.28,0,1)*2.6)**.8+.018
    def blk(p):q=side(p);z=Z(p)-.035*np.sin(np.clip(X(q)/.28,0,1)*2.6)**.8*1.;d=box(np.stack([X(q),Y(p),z],-1),(.145,0,.0),(.142,.19,.016),.006);return d*.8+.0018*np.sin(Z(p)*500)*(X(q)>.27)
    put('cream',blk,.006,900,LR('cover'))
    put('grey',lambda p:N(*[np.maximum(np.hypot(Y(p)-.13+i*.043,(Z(p)-sf(X(side(p))))*.7)-.0062,np.abs(X(side(p))-.145+(i%3)*.012)-.10+(i%3)*.012) for i in range(7)]),.0045,620,LR('cover'))
    for i in(1,2,3):put('cream',lambda p,i=i:(lambda z:np.maximum(np.abs(z)-.005,np.maximum(np.abs(X(p)-.13)-.13,np.abs(Y(p))-.178))*.8)(Z(p)-.026-.03*np.sin(X(p)*11)),.0052,170,'pg%d'%i)
    put('red',lambda p:rope(p,[(.01,.19,.03),(.012,.0,.05),(.012,-.2,.045),(.02,-.27,.02),(.0,-.33,.03)],.009,.013),.0055,160,'body')
    make('book',B,1300)
@prop
def box_():                                                          # cardboard rocket
    B=bones(body=((0,.16,0),),f1=('body',(0,.2,0)),f2=('body',(0,.2,0)),flap=('body',(.23,.90,0)))
    def crd(p):
        d=box(p,(0,.55,0),(.24,.36,.22),.018)+.003*np.sin(Y(p)*13+X(p)*8)*np.sin(Z(p)*11+1);d=smx(d,-box(p,(0,.70,.24),(.0,.0,.0),.001),.001);d=smx(d,-(np.hypot(X(p),Y(p)-.66)-.115),.01)if 0 else smx(d,-cyl(p,(0,.66,.23),.112,.02,.01,2),.008)
        d=smx(d,-box(p,(0,.345,.225),(.25,.004,.02),.003),.005);return d
    put('cardboard',crd,.0095,900,'body')
    def fin(p):q=side(p);y=Y(p);x=X(q);d=smx(smx(box(p*A([0,1,0])+A([1,0,0])*(x[...,None]-.32)+A([0,0,1])*Z(p)[...,None],(0,.32,0),(.10,.20,.012),.01),(x-.22)*.72+(y-.50)*.72,.008),.0-1+0*x,.001);return d
    put('cardboard',fin,.0085,300,'body')
    put('red',lambda p:smx(smx((np.hypot(X(p),Z(p))-(1.36-Y(p))*.52)*.88,.905-Y(p),.012),-9+0*X(p),.001)+.003*np.sin(np.arctan2(X(p),Z(p))*5+Y(p)*30),.0095,420,'body')
    put('tan',lambda p:N(box(p,(0,.55,0),(.05,.372,.233),.008),box(p,(0,.84,0),(.253,.03,.233),.008),box(rt(p,(-.14,.42,.226),0,0,.5),(0,0,0),(.09,.024,.006),.004),box(rt(p,(.15,.36,.226),0,0,-.4),(0,0,0),(.07,.024,.006),.004)),.0085,420,'body')
    put('sky',lambda p:cyl(p,(0,.66,.215),.105,.02,.008,2),.0085,140,'body')
    def cray(p):
        th=np.arctan2(X(p),Y(p)-.66);r=np.hypot(X(p),Y(p)-.66);ring=np.hypot(r-.125-.006*np.sin(th*7),Z(p)-.236)-.0095
        return N(ring,cap(p,(-.10,.66,.236),(.10,.665,.236),.006),cap(p,(.0,.56,.236),(.004,.76,.236),.006),*[np.hypot(np.abs(X(p)-x-.012*np.sin(Y(p)*60+x*20)),Z(p)-.225)-.007+np.maximum(np.abs(Y(p)-.27)-.05,0) for x in(-.19,.19)])
    put('purple',cray,.0058,620,'body')
    put('yellow',lambda p:smx(star(X(p)+.165,Y(p)-.80,.045),np.abs(Z(p)-.226)-.01,.004),.0055,120,'body')
    def fl(p,n,r,l,h):return N(*[U(.02,ell(p,(r*np.sin(a),.17,r*np.cos(a)),(.055,.05,.018)),cap(p,(r*np.sin(a),.17,r*np.cos(a)),(r*1.25*np.sin(a),.17-l*(.8+.35*(i%2)),r*1.25*np.cos(a)),h,.006)) for i,a in enumerate(np.arange(n)*2*np.pi/n)])
    put('red',lambda p:fl(p,7,.15,.15,.05),.0095,520,'f1');put('yellow',lambda p:fl(p,5,.09,.10,.045),.0095,300,'f2')
    make('box',B,1850)
@prop
def toaster():
    n=['shell','toast1','toast2','spring','gear','screw','knob','lever'];B=bones(stool=((0,0,0),),base=('root',(0,.5,0)),**{k:('root',(0,.66,0)) for k in n})
    put('wood',lambda p:U(.012,cyl(p,(0,.475,0),.20,.024,.016),)+.0022*np.sin(X(p)*50+3*np.sin(Z(p)*20)),.0085,260);put('wood',lambda p:N(*[cap(p,(.12*np.sin(a),.46,.12*np.cos(a)),(.18*np.sin(a),.015,.18*np.cos(a)),.022,.017) for a in(.6,2.2,3.7,5.3)],*[cap(p,(.15*np.sin(a),.2,.15*np.cos(a)),(.15*np.sin(b),.2,.15*np.cos(b)),.011) for a,b in((.6,2.2),(2.2,3.7),(3.7,5.3),(5.3,.6))]),.0085,460)
    put('dark',lambda p:N(box(p,(0,.522,0),(.19,.022,.125),.012),box(p,(0,.60,0),(.004,.07,.09),.003),box(p,(-.12,.59,.06),(.008,.06,.008),.004),box(p,(.12,.59,.06),(.008,.06,.008),.004)),.0065,220,'base')
    put('orange',lambda p:N(*[rope(p,[(-.13+i*.055,.55,.03),(-.13+i*.055+.028,.63,.03),(-.13+i*.055+.055,.55,.03)],.008,.008,.006) for i in range(5)]),.0055,300,'base')
    def sh(p):
        c=(0,.66,0);d=box(p,c,(.20,.13,.125),.06);d=smx(d,-box(p,(0,.62,0),(.18,.135,.105),.05),.008);d=smx(d,-box(p,(0,.80,.045),(.135,.05,.02),.012),.006);return smx(d,-box(p,(0,.80,-.045),(.135,.05,.02),.012),.006)
    put('steel',sh,.0078,700,'shell');put('orange',lambda p:N(cap(p,(-.12,.64,.131),(.12,.64,.131),.016),cap(p,(-.12,.69,.131),(.02,.69,.131),.01)),.0075,220,'shell')
    def tst(p):c=A([0,.66,0]);return U(.02,box(p,c,(.085,.085,.028),.024),ell(p,c+A([0,.07,0]),(.105,.045,.029)))
    def crm(p):c=A([0,.66,0]);return U(.02,box(p,c-A([0,.002,0]),(.066,.068,.033),.02),ell(p,c+A([0,.066,0]),(.084,.030,.032)))
    for k in('toast1','toast2'):put('crust',tst,.0075,220,k);put('crumb',crm,.0072,170,k)
    put('ink',lambda p:N(*[ell(side(p),(.03,.685,.035),(.009,.013,.006)),rope(side(p),[(0,.635,.034),(.018,.638,.034),(.034,.65,.034)],.0055,.005)]),.0038,150,'toast1')
    t=np.arange(0,5*2*np.pi,.62);pts=[(.038*np.cos(a),.61+a*.0033,.038*np.sin(a)) for a in t]
    put('steel',lambda p:N(*[cap(p,pts[i],pts[i+1],.009) for i in range(len(pts)-1)]),.0058,560,'spring')
    def gr(p):q=p-A([0,.66,0]);a=np.arctan2(Y(q),X(q));r=np.hypot(X(q),Y(q));return smx(smx((r-.06-.012*np.tanh(3*np.sin(a*8)))*.8,np.abs(Z(q))-.014,.005),-(r-.022),.004)
    put('gold',gr,.0055,360,'gear');put('steel',lambda p:U(.004,cyl(p,(0,.69,0),.028,.01,.006),cap(p,(0,.69,0),(0,.62,0),.012,.006)),.005,150,'screw');put('orange',lambda p:cyl(p,(0,.66,0),.03,.018,.01,2),.006,120,'knob')
    make('toaster',B,1950)
@prop
def boat():                                                          # bow at +x
    B=bones(hull=((0,.0,0),),sail=('hull',(.02,.55,0)),flag=('hull',(.02,1.98,0)),eyeL=('hull',(.52,.36,.27)),eyeR=('hull',(.72,.36,.21)),lids=('hull',(.6,.36,.24)))
    w=lambda x:.30*np.sqrt(np.clip(1-np.clip((x-.1)/.93,-.0,1)**2.2,0.0001,1))*np.where(x<.1,1-.16*((.1-x)/.9)**2,1)
    def hull(p):
        x,y=X(p),Y(p);k=np.clip((y+.12)/.6,0,1);hw=w(x-.12*k+.06)*(.45+.55*k**.6);d=(np.abs(Z(p))-hw)*.75;d=smx(d,-.12-y,.06);top=.44+.10*np.clip(x,-1,1)**2;d=smx(d,y-top,.015);d=smx(d,-.80-x,.04);d=smx(d,x-1.05,.02)
        c=smx((np.abs(Z(p))-hw+.05)*.75,.32-y,.03);c=smx(c,-.74-x,.03);d=smx(d,-c,.015);return d+.004*np.sin(y*46)
    put('red',hull,.0165,1300,'hull')
    def rim(p):x,y=X(p),Y(p);hw=w(x-.06);return np.maximum(np.hypot((np.abs(Z(p))-hw)*.8,y-.45-.10*x**2)-.028,np.maximum(-.82-x,x-1.02))
    put('cream',rim,.0135,560,'hull')
    put('wood',lambda p:N(cap(p,(.02,.1,0),(.02,1.98,0),.032,.022),cap(p,(.02,.66,0),(-.72,.62,.03),.02),box(p,(-.35,.38,0),(.09,.02,.18),.012)),.0125,520,'hull')
    def tri(p,a,b,c,z0,bul):
        P2=np.stack([X(p),Y(p)],-1);d=np.full(X(p).shape,-9.);T_=[A(a),A(b),A(c)];u_,v_=T_[1]-T_[0],T_[2]-T_[0];area=u_[0]*v_[1]-u_[1]*v_[0]
        for i in range(3):e=T_[(i+1)%3]-T_[i];n=A([e[1],-e[0]])/np.linalg.norm(e)*np.sign(area);d=np.maximum(d,(P2-T_[i])@n)
        return smx(d,(np.abs(Z(p)-z0-bul*np.exp(-((X(p)-np.mean([a[0],b[0],c[0]]))**2+(Y(p)-np.mean([a[1],b[1],c[1]]))**2)/.12))-.014)*.85,.01)
    put('cream',lambda p:tri(p,(-.03,1.88),(-.03,.72),(-.74,.70),0,.13),.012,420,'sail');put('sky',lambda p:tri(p,(.07,1.72),(.07,.70),(.86,.62),0,.11),.012,360,'sail')
    put('red',lambda p:smx(box(p,(-.12,1.90,.01+0),(.13,.065,.01),.008),0*X(p)-1,.001)+0*X(p),.0095,120,'flag')
    e=lambda p,i:np.linalg.norm(p-A([(.52,.36,.27),(.72,.36,.21)][i]),axis=-1)
    for i,b in enumerate(('eyeL','eyeR')):
        put('white',lambda p,i=i:e(p,i)-.085,.013,200,b);put('ink',lambda p,i=i:np.maximum(e(p,i)-.0895,np.linalg.norm(p-A([(.545,.33,.352),(.745,.33,.29)][i]),axis=-1)-.036),.0055,110,b)
    put('ink',lambda p:rope(p,[(.55,.18,.265),(.62,.215,.255),(.69,.19,.215)],.016,.014),.0065,110,'hull')
    put('white',lambda p:smx(tor(rt(p,(-.35,.2,.265),.12,0,0),(0,0,0),.10,.035,2),9*0-1+0*X(p),.001),.012,260,'hull')
    make('boat',B,1700)
@prop
def ham():
    B=bones(body=((0,0,0),),bow=('body',(.02,.235,.03)))
    C0=lambda p:U(.09,ell(p,(-.06,0,0),(.25,.215,.19)),ell(p,(.12,.0,0),(.19,.155,.145)),cap(p,(.15,.0,0),(.31,.02,0),.10,.055))
    def glaze(p):
        d=C0(p);u=X(p)+Y(p)*.8+Z(p)*.35;v=X(p)-Y(p)*.8-Z(p)*.35;s=.145;gr=lambda a:np.abs((a+s/2)%s-s/2);d=smx(d,-(np.maximum(np.minimum(gr(u),gr(v))*.62-.009,-d-.014)),.012);return smx(d,-(X(p)+.235),.012)
    put('crust',glaze,.0088,2300,'body')
    put('pink',lambda p:smx(C0(p)+.030,np.abs(X(p)+.235)-.016,.008),.0085,300,'body');put('cream',lambda p:N(smx(C0(p)+.006,np.abs(X(p)+.236)-.014,.006),cyl(p,(-.252,.02,.02),.035,.014,.008,0)),.0075,520,'body')
    put('cream',lambda p:U(.02,cap(p,(.28,.02,0),(.42,.03,0),.036,.032),ell(p,(.445,.065,0),(.046,.04,.042)),ell(p,(.445,.0,0),(.042,.04,.042))),.0085,320,'body')
    def rib(p):return np.maximum(np.abs(C0(p)-.004)-.012,np.abs(X(p)-.02)-.036)
    put('red',rib,.0085,420,'body')
    def bow(p):
        q=side(p-A([.02,0,.03]));d=np.minimum(ell(rt(q,(.10,.285,0),0,0,.45),(0,0,0),(.095,.058,.045)),ell(q,(0,.245,0),(.035,.032,.035)));return U(.015,d,rope(q,[(.01,.235,.02),(.07,.22,.10),(.10,.15,.165)],.022,.028))
    put('red',bow,.0075,560,'bow');make('ham',B,1700)
@prop
def paint():
    B=bones(drips=((0,.0,0),),d1=('root',(-.92,1.35,.1)),d2=('root',(-.28,1.0,.1)),d3=('root',(.34,1.45,.1)),d4=('root',(.98,1.05,.1)),tin=('root',(0,0,0)))
    op=lambda p,d:smx(smx(d,-box(p,(-.05,.62,0),(.30,.72,.4),.05),.012),-N(box(p,(-.82,1.60,0),(.24,.27,.4),.04),box(p,(.78,1.60,0),(.24,.27,.4),.04)),.012)
    pl=lambda p:.010*np.abs(np.sin(Y(p)*np.pi/.19))
    put('cream',lambda p:op(p,smx(np.maximum(box(p,(0,1.05,0),(1.28,1.06,.08),.02),-9+0*X(p)),0*X(p)-1,.001)-pl(p)*.7),.021,1100)
    edge=lambda x:1.02+.20*np.sin(x*4.1+.6)+.09*np.sin(x*9.3)
    def coat(p):
        d=box(p,(0,1.9,.03),(1.30,1.5,.085),.03)-pl(p)*.6;d=smx(d,edge(X(p))-Y(p),.05);d=smx(d,Y(p)-2.12,.02);return op(p,d)
    put('orange',coat,.019,1500)
    for i,(x,y,r) in enumerate(((-.92,1.35,.06),(-.45,.95,.045),(.40,1.0,.05),(1.05,.90,.055))):
        yy=edge(A(x))+.05;B['d%d'%(i+1)]=('root',(x,float(yy),.1),(x,float(yy)-.1,.1));put('orange',lambda p,x=x,y=yy,r=r:U(.05,cap(p,(x,y,.095),(x,y-.32,.10),r*.7,r*.62),ell(p,(x,y-.35,.105),(r,r*1.3,r*.9))),.015,200,'d%d'%(i+1))
    put('teal',lambda p:smx(np.maximum((np.abs(X(p))*.52+(Y(p)-2.95))*.88,2.08-Y(p)),np.abs(Z(p)-.05)-.20,.03)+.012*np.sin(Y(p)*36+0*np.sin(X(p)*20)),.021,560)
    put('teal',lambda p:N(smx(box(p,(-.05,.60,.0),(.285,.70,.05),.03),-N(box(p,(-.05,.88,.05),(.18,.26,.025),.03),box(p,(-.05,.30,.05),(.18,.22,.025),.03)),.01),),.016,420);put('cream',lambda p:np.linalg.norm(p-A([.15,.6,.075]),axis=-1)-.035,.011,80)
    fr=lambda p,x:N(smx(box(p,(x,1.60,.06),(.275,.305,.07),.03),-box(p,(x,1.60,0),(.21,.24,.4),.02),.01),box(p,(x,1.60,.05),(.022,.25,.03),.01),box(p,(x,1.60,.05),(.22,.022,.03),.01),box(p,(x,1.27,.12),(.31,.03,.07),.015))
    put('cream',lambda p:N(fr(p,-.82),fr(p,.78)),.0145,900);put('glass',lambda p:N(*[box(p,(x,1.60,.055),(.24,.27,.02),.01) for x in(-.82,.78)]),.016,60)
    make('paint',B,2100)
    B=bones(tin=((0,0,0),),brush=('tin',(.02,.34,.02)))
    put('steel',lambda p:N(smx(U(.008,cyl(p,(0,.17,0),.135,.17,.012),tor(p,(0,.335,0),.133,.012),tor(p,(0,.02,0),.133,.011)),-cyl(p,(0,.30,0),.118,.08,.01),.006),rope(p,[(-.14,.31,.01),(-.17,.22,.09),(-.08,.12,.16),(.08,.12,.16),(.17,.22,.09),(.14,.31,.01)],.007,.007,.01)),.0065,900,'tin')
    def pt(p):
        d=U(.02,ell(p,(0,.315,0),(.12,.03,.12)),rope(p,[(.06,.325,.08),(.085,.35,.115),(.09,.25,.14),(.09,.13,.142)],.03,.034),rope(p,[(-.05,.325,.09),(-.055,.35,.13),(-.055,.27,.143)],.022,.026));return d
    put('orange',pt,.0075,500,'tin')
    sp=lambda p,x,z,r,s:U(.03,ell(p,(x,.004,z),(r,.012,r*.8)),*[cap(p,(x,.003,z),(x+r*1.25*np.sin(a*1.26+s),.0,z+r*np.cos(a*1.26+s)),.012,.010+.010*((a*7+int(s*3))%3)) for a in range(4)])
    put('orange',lambda p:N(sp(p,-.28,.16,.12,.3),sp(p,.12,.26,.14,1.1),sp(p,.27,.02,.08,2.)),.0085,900)
    put('wood',lambda p:U(.012,cap(p,(.03,.36,.0),(.11,.60,-.05),.018,.024)),.0085,150,'brush');put('steel',lambda p:box(rt(p,(.03,.35,0),-.2,0,-.31),(0,0,0),(.05,.035,.022),.008),.0075,100,'brush')
    make('tin',B,900)
@prop
def washer():
    B=bones(body=((0,0,0),),drum=('body',(0,.40,.26)),eyeL=('body',(.092,.80,.245)),eyeR=('body',(-.092,.80,.245)),lids=('body',(0,.80,.245)),hose=('root',(.28,.2,-.2)))
    def shell(p):
        d=box(p,(0,.47,0),(.31,.42,.27),.05);d=smx(d,-cyl(p,(0,.40,.25),.215,.10,.03,2),.012);return d
    put('gwhite',shell,.0095,1700,'body')
    put('steel',lambda p:N(tor(p,(0,.40,.272),.215,.032,2),box(p,(.225,.40,.31),(.018,.05,.018),.01),cap(p,(-.26,.81,.295),(-.215,.81,.295),.01),*[cyl(p,(x,.03,z),.035,.035,.01) for x in(-.24,.24) for z in(-.2,.2)]),.0095,620,'body')
    put('water',lambda p:cyl(p,(0,.40,.19),.21,.02,.01,2),.013,120,'body')
    put('water',lambda p:smx(cyl(p,(0,.40,.235),.198,.03,.015,2),Y(p)-.37-.02*np.sin(X(p)*28),.01),.0095,240,'body')
    def sock(p):q=rt(p,(.0,.40,.275),0,0,.0);return U(.03,rope(q,[(.10,.12,0),(.12,.0,0),(.10,-.07,0),(.0,-.115,0)],.036,.044,.03))
    put('red',sock,.0085,300,'drum');put('gwhite',lambda p:N(rope(p,[(.063,.49,.285),(.10,.497,.292),(.14,.487,.285)],.03,.03),ell(p,(-.01,.287,.285),(.036,.044,.036))),.0085,160,'drum')
    put('pink',lambda p:N(cap(p,(-.10,.47,.27),(-.13,.38,.27),.032,.026),cap(p,(-.10,.47,.27),(-.05,.50,.27),.03,.024)),.0085,170,'drum')
    put('steel',lambda p:rope(p,[(.27,.2,-.24),(.42,.22,-.24),(.47,.08,-.12),(.42,.03,.05),(.5,.03,.2)],.024,.024,.03)+.004*np.sin(X(p)*160+Z(p)*160),.0085,420,'hose')
    eyes((.092,.80,.245),.074,'gwhite',(0,-.02),.42,.7);make('washer',B,1950)
@prop
def fort():
    B=bones(wall=((0,0,0),),flag=('root',(.30,1.02,-.05)),eyeL=('root',(.066,.27,.16)),eyeR=('root',(-.066,.27,.16)),lids=('root',(0,.27,.16)),pil=('root',(0,.72,0)))
    def card(p):
        d=smx(box(p,(0,.34,0),(.46,.34,.28),.018)+.005*np.sin(X(p)*13)*np.sin(Y(p)*11+1),-box(p,(0,.36,-.05),(.43,.34,.27),.02),.006);d=smx(d,-U(.03,box(p,(0,.17,.28),(.17,.20,.1),.03),cyl(p,(0,.32,.28),.17,.1,.01,2)),.008)
        d=smx(d,-N(*[box(p,(-.46+.23*i,.70,.27),(.045,.05,.1),.008) for i in range(5)]),.008);fl=box(rt(p,(.25,.30,.36),0,-1.0,0),(0,0,0),(.095,.24,.012),.008);return N(d,fl)
    put('cardboard',card,.0098,1300,'wall')
    put('wood',lambda p:N(box(p,(-.33,.30,.284),(.028,.28,.008),.006),box(rt(p,(.36,.56,.286),0,0,.5),(0,0,0),(.09,.024,.008),.005),box(rt(p,(.36,.56,.286),0,0,-.6),(0,0,0),(.09,.024,.008),.005)),.0075,200,'wall')
    put('black',lambda p:box(p,(0,.27,.10),(.28,.27,.03),.03),.016,80,'wall')
    def pil(p,c,a,s):q=rt(p,c,*a);r=np.maximum(np.abs(X(q))/s[0],np.abs(Z(q))/s[2]);d=ell(q,(0,0,0),(s[0]*1.1,s[1],s[2]*1.1));return U(.02,d*.9,*[cap(q,(0,0,0),(i*s[0]*1.02,0,j*s[2]*1.02),.035,.02) for i in(-1,1) for j in(-1,1)])
    put('sky',lambda p:N(pil(p,(-.50,.13,.20),(.1,.5,.1),(.19,.12,.15)),pil(p,(-.22,.74,.05),(.35,.2,-.05),(.21,.08,.17))),.0125,700,'wall')
    put('pink',lambda p:N(pil(p,(-.46,.34,.18),(.2,-.3,-.25),(.17,.10,.13)),pil(p,(.22,.76,.02),(.3,-.3,.12),(.22,.085,.17)),pil(p,(.52,.12,.16),(.1,-.5,0),(.17,.11,.15))),.0125,900,'wall')
    put('wood',lambda p:cap(p,(.30,.6,-.05),(.30,1.27,-.05),.016,.013),.0085,120,'wall')
    def flg(p):x=X(p)-.31;d=np.maximum(np.maximum(np.abs(Y(p)-1.15+.0*x)-.10*(1-x/.36),-x),x-.33);return smx(d*.85,np.abs(Z(p)+.05-.02*np.sin(x*18))-.010,.006)
    B['flag']=('root',(.30,1.15,-.05));put('yellow',flg,.0075,240,'flag')
    eyes((.066,.27,.16),.062,'black',(0,0),.42,.8);make('fort',B,1800)
@prop
def potatoes():
    B=bones(pile=((0,0,0),),bucket=('root',(.40,0,.12)),face=('root',(-.02,.55,.1)),eyeL=('face',(.012+.03,.585,.175)),eyeR=('face',(-.052+.0,.585,.175)),lids=('face',(-.0,.585,.175)),**{'p%d'%i:('root',(0,2.0,0)) for i in range(1,5)})
    B['eyeL']=('face',(.018,.585,.175));B['eyeR']=('face',(-.058,.585,.175))
    rng=np.random.RandomState(5)
    def tat(p,c,a,s):q=rt(p,c,*a);d=U(.05,ell(q,(-.03,0,0),(.085,.068,.066)),ell(q,(.045,.008,0),(.072,.058,.058)))if s==1 else U(.05*s,ell(q,(-.03*s,0,0),(.085*s,.068*s,.066*s)),ell(q,(.045*s,.008,0),(.072*s,.058*s,.058*s)));return d
    dim=lambda p,c,r,n:N(*[np.linalg.norm(p-(A(c)+A(v)*r),axis=-1)-.013 for v in n])
    L=[]
    for lv,(n,R,y) in enumerate(((9,.27,.06),(7,.185,.16),(5,.115,.26),(3,.055,.36))):
        for i in range(n):a=i*2*np.pi/n+lv*.4;L.append(((R*np.sin(a)-.02,y+.015*rng.rand(),R*.85*np.cos(a)),(rng.rand()*3,rng.rand()*6,rng.rand()*.8),.95+.25*rng.rand()))
    put('tan',lambda p:smx(N(*[tat(p,*l) for l in L]),-.005-Y(p),.004),.0125,2300,'pile')
    def fc(p):return smx(tat(p,(-.02,.51,.09),(0,.0,1.35),1.35),-rope(p,[(-.055,.475,.178),(-.02,.462,.185),(.015,.475,.178)],.008,.008),.008)
    put('tan',fc,.0075,520,'face')
    nn=[(.5,.6,.6),(-.7,.5,.5),(.1,-.6,.8),(-.2,.9,-.4),(.8,-.2,-.5)]
    for i in range(1,5):put('tan',lambda p,i=i:smx(tat(p,(0,2.0,0),(0,0,.2*i),1.15),-dim(p,(0,2.0,0),.082,nn),.008),.0095,280,'p%d'%i)
    put('steel',lambda p:(lambda q:N(smx(U(.008,smx((np.hypot(X(q),Z(q))-.125-.11*Y(q))*.95,np.abs(Y(q)-.15)-.15,.01),np.hypot(np.hypot(X(q),Z(q))-.158,Y(q)-.295)-.012,np.hypot(np.hypot(X(q),Z(q))-.142,Y(q)-.18)-.008),-smx((np.hypot(X(q),Z(q))-.108-.11*Y(q))*.95,.03-Y(q),.01),.006),rope(q,[(-.16,.28,.0),(-.17,.2,.1),(-.08,.13,.17),(.08,.13,.17),(.17,.2,.1),(.16,.28,0)],.008,.008,.01)))(p-A([.40,0,.12])),.0075,900,'bucket')
    put('tan',lambda p:N(tat(p,(.37,.27,.12),(0,.5,.3),.9),tat(p,(.45,.28,.1),(1,.2,-.6),.9),tat(p,(.41,.34,.15),(.4,2,.2),.85)),.0115,380,'bucket')
    c=lambda p,s:np.linalg.norm(p-A([-.02+s*.038,.585,.175]),axis=-1)
    for s,b in((1,'eyeL'),(-1,'eyeR')):put('white',lambda p,s=s:c(p,s)-.036,.0058,150,b);put('ink',lambda p,s=s:np.maximum(c(p,s)-.038,np.linalg.norm(p-A([-.03+s*.038,.59,.210]),axis=-1)-.0155),.0024,110,b)
    make('potatoes',B,2100)
@prop
def tank():                                                          # gun towards +x
    B=bones(hull=((0,.3,0),),tur=('hull',(-.02,.62,0)),bar=('tur',(.22,.76,0)),fl=('bar',(.70,.80,0)),wh=('hull',(0,.25,.36)),lidd=('tur',(-.12,.96,0)),wf=('tur',(-.05,.98,0)),eyeL=('tur',(.10,.86,.21)),eyeR=('tur',(.10,.86,-.21)),lids=('tur',(.1,.86,0)))
    zq=lambda p:np.stack([p[...,0],p[...,1],np.abs(p[...,2])],-1)
    put('olive',lambda p:smx(U(.05,box(p,(0,.42,0),(.56,.15,.30),.08),box(p,(-.04,.54,0),(.42,.08,.27),.06)),-box(p,(-.05,.565,0),(.40,.006,.4),.004),.01)+wob(p,.004,14),.0145,600,'hull')
    def trk(p):
        q=zq(p);x=np.maximum(np.abs(X(p))-.38,0);r=np.hypot(x,Y(p)-.24);d=smx(np.abs(r-.19)-.035,np.abs(Z(q)-.37)-.105,.015);a=np.where(np.abs(X(p))<.38,X(p),np.sign(X(p))*(.38+.19*np.arctan2(x,np.abs(Y(p)-.24))));s=.095;return d-.016*np.maximum(np.cos(a*2*np.pi/s),0)*(r>.17)
    put('dark',trk,.0135,1700,'hull')
    put('olive',lambda p:N(*[U(.012,cyl(zq(p),(x,.24,.38),.105,.05,.025,2),cyl(zq(p),(x,.24,.44),.035,.02,.012,2)) for x in(-.36,-.12,.12,.36)]),.0135,760,'hull')
    put('olive',lambda p:U(.03,smx(ell(p,(-.04,.72,0),(.31,.25,.28)),.60-Y(p),.03),cyl(p,(-.12,.95,0),.12,.03,.015)),.0135,650,'tur')
    put('olive',lambda p:cyl(rt(p,(-.25,1.05,0),0,0,1.1),(0,0,0),.125,.02,.012),.0115,160,'lidd')
    put('olive',lambda p:smx(U(.02,cap(p,(.2,.76,0),(.62,.79,0),.065,.06),cyl(p,(.66,.793,0),.088,.055,.03,0)),-cap(p,(.6,.79,0),(.9,.80,0),.048),.008),.0095,460,'bar')
    put('green',lambda p:N(rope(p,[(.62,.79,0),(.8,.82,.01),(.93,.90,.0)],.016,.014),ell(rt(p,(.82,.86,.01),0,0,.9),(0,0,0),(.06,.022,.02))),.0085,180,'fl')
    fq=lambda p:rt(p,(.96,.93,0),1.0,0,-.6)
    put('pink',lambda p:(lambda q:U(.012,*[ell(q,(.068*np.cos(a),0,.068*np.sin(a)),(.045,.022,.045)) for a in np.arange(5)*1.257]))(fq(p)),.0085,360,'fl');put('gwhite',lambda p:ell(fq(p),(0,.012,0),(.04,.032,.04)),.0085,100,'fl')
    put('dark',lambda p:cap(p,(-.05,.9,0),(-.05,1.42,0),.015,.013),.0085,100,'wf');put('gwhite',lambda p:smx((np.maximum(np.abs(X(p)+.05+.17)-.17,np.abs(Y(p)-1.30)-.11))*.9,np.abs(Z(p)-.03*np.sin(X(p)*17))-.010,.008),.0085,220,'wf')
    make('tank',B,2550)
    def dirt(p):
        r=np.hypot(X(p),Z(p));a=np.arctan2(X(p),Z(p));d=sm(np.hypot((r-.60-.03*np.sin(a*5))*.8,Y(p)+.02)-.15-.02*np.sin(a*9+1),1+0*r,.001);d=U(.05,d,*[np.linalg.norm(p-A([.63*np.sin(t),.10,.60*np.cos(t)]),axis=-1)-s for t,s in((.3,.08),(1.3,.10),(2.6,.07),(4.1,.1),(5.3,.075))]);return smx(d,-.02-Y(p),.02)
    B=bones();put('brown',dirt,.0165,1100);make('hole',B,450)
P['box']=P.pop('box_')
# ----
if __name__=='__main__':
    import time
    for n in sys.argv[1:] or list(P):
        t=time.time();P[n]();print('   %.1fs'%(time.time()-t),flush=True)
