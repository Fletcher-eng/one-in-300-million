# Sculpts smooth cartoon models from blended shapes, then rigs and exports them with Blender.
# Axes while sculpting: x right, y up, z towards the viewer.
import numpy as np, bpy, sys
from skimage.measure import marching_cubes
A=np.array
def ell(p,c,r):
    r=A(r,float);q=(p-A(c));k0=np.linalg.norm(q/r,axis=-1);k1=np.linalg.norm(q/(r*r),axis=-1)+1e-9;return k0*(k0-1)/k1
def cap(p,a,b,ra,rb=None):
    a=A(a,float);b=A(b,float);rb=ra if rb is None else rb;ab=b-a;h=np.clip(((p-a)@ab)/(ab@ab),0,1);return np.linalg.norm(p-a-h[...,None]*ab,axis=-1)-(ra+(rb-ra)*h)
def box(p,c,s,r=.01):
    q=np.abs(p-A(c))-(A(s)-r);return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
def sm(a,b,k=.04):h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def smx(a,b,k=.01):return -sm(-a,-b,k)
def U(k,*d):
    o=d[0]
    for x in d[1:]:o=sm(o,x,k)
    return o
g=lambda x,m,s:np.exp(-((x-m)/s)**2)
X=lambda p:p[...,0]
Y=lambda p:p[...,1]
Z=lambda p:p[...,2]
def side(p):q=p.copy();q[...,0]=np.abs(q[...,0]);return q
parts=[]
def part(name,mat,f,lo,hi,res,tris,bones,keys=None):parts.append(dict(name=name,mat=mat,f=f,lo=lo,hi=hi,res=res,tris=tris,bones=bones,keys=keys))
def build(P,aof):
    lo,hi=A(P['lo'],float),A(P['hi'],float);n=np.ceil((hi-lo)/P['res']).astype(int)+1
    gr=np.stack(np.meshgrid(*[lo[i]+np.arange(n[i])*P['res'] for i in range(3)],indexing='ij'),-1)
    v,f,_,_=marching_cubes(P['f'](gr),0,spacing=[P['res']]*3);v=v+lo
    e=1e-3;G=np.stack([P['f'](v+e*np.eye(3)[i])-P['f'](v-e*np.eye(3)[i]) for i in range(3)],-1);G/=np.linalg.norm(G,axis=1,keepdims=True)+1e-9
    ao=np.zeros(len(v))
    for h,w in((.02,.35),(.05,.35),(.11,.3)):ao+=w*np.clip((h-aof(v+G*h))/h,0,1)
    return v,f,np.clip(1-ao*.95,.25,1)
def seg(p,a,b):
    a=A(a,float);b=A(b,float);ab=b-a;h=np.clip(((p-a)@ab)/(ab@ab+1e-9),0,1);return np.linalg.norm(p-a-h[...,None]*ab,axis=-1)
def export(path,bones=None,parts=None):
    parts=globals()['parts'] if parts is None else parts
    bpy.ops.wm.read_factory_settings(use_empty=True);C=bpy.context;T=lambda v:(v[0],-v[2],v[1])
    arm=None
    if bones:
        ad=bpy.data.armatures.new('rig');arm=bpy.data.objects.new('rig',ad);C.collection.objects.link(arm);C.view_layer.objects.active=arm;bpy.ops.object.mode_set(mode='EDIT')
        for n,(par,h,_) in bones.items():
            b=ad.edit_bones.new(n);b.head=T(h);b.tail=(T(h)[0],T(h)[1]+.05,T(h)[2]);b.roll=0
            if par:b.parent=ad.edit_bones[par]
        bpy.ops.object.mode_set(mode='OBJECT')
    fs=[P['f'] for P in parts if P['name']!='bag']
    aof=lambda p:np.min([f(p) for f in fs],axis=0)
    tot=0
    for P in parts:
        v,f,ao=build(P,aof);me=bpy.data.meshes.new('m_'+P['name']);me.from_pydata([T(x) for x in v],[],f.tolist());me.update();o=bpy.data.objects.new('m_'+P['name'],me);C.collection.objects.link(o)
        m=bpy.data.materials.get(P['mat']) or bpy.data.materials.new(P['mat']);me.materials.append(m)
        ca=me.color_attributes.new('Col','BYTE_COLOR','POINT');ca.data.foreach_set('color_srgb',np.repeat(ao[:,None],4,1).ravel().astype(np.float32)) if hasattr(ca.data[0],'color_srgb') else None
        me.color_attributes.active_color=ca;me.color_attributes.render_color_index=0
        if bones:
            bn=P['bones'](v) if callable(P['bones']) else P['bones']
            if isinstance(bn,dict):W=bn
            elif len(bn)==1:W={bn[0]:np.ones(len(v))}
            else:
                D=np.stack([seg(v,bones[b][1],bones[b][2]) for b in bn],1);w=1/(D+.012)**5;w/=w.sum(1,keepdims=True);w[w<.03]=0;w/=w.sum(1,keepdims=True);W={b:w[:,i] for i,b in enumerate(bn)}
            for b,w in W.items():
                vg=o.vertex_groups.new(name=b)
                for q in range(1,21):
                    ix=np.where(np.round(w*20)==q)[0]
                    if len(ix):vg.add(ix.tolist(),q/20,'REPLACE')
        C.view_layer.objects.active=o;o.select_set(True)
        r=P['tris']/len(f)
        if r<1:
            d=o.modifiers.new('d','DECIMATE');d.ratio=r;bpy.ops.object.modifier_apply(modifier='d')
        bpy.ops.object.shade_smooth()
        if P['keys']:
            o.shape_key_add(name='Basis');co=np.zeros(len(o.data.vertices)*3);o.data.vertices.foreach_get('co',co);co=co.reshape(-1,3);p=np.stack([co[:,0],co[:,2],-co[:,1]],1)
            for k,fn in P['keys'].items():
                q=p+fn(p);s=o.shape_key_add(name=k);s.data.foreach_set('co',np.stack([q[:,0],-q[:,2],q[:,1]],1).ravel())
        if arm:
            o.parent=arm;o.modifiers.new('a','ARMATURE').object=arm
        o.select_set(False);tot+=len(o.data.polygons)
    bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',export_yup=True,export_animations=False,export_morph_normal=False,export_all_vertex_colors=False,export_vertex_color='ACTIVE',export_materials='EXPORT',export_skins=True,export_influence_nb=4)
    import os;print(path,tot,'triangles',os.path.getsize(path)//1024,'KB');P_=list(parts);globals()['parts'].clear()
def LR(*n):
    """weights for a mirrored pair: each half follows its own bone (nameL for x>0, nameR for x<0)"""
    def f(v):
        o={}
        for s,k in((1,'L'),(-1,'R')):
            for b in n:o[b+k]=(v[:,0]*s>=0).astype(float)
        return o
    return f
def near(B,names,eps=.02,p=5):
    """smooth weights by distance to bone segments"""
    def f(v):
        D=np.stack([seg(v,B[b][1],B[b][2]) for b in names],1);w=1/(D+eps)**p;w/=w.sum(1,keepdims=True);w[w<.04]=0;w/=w.sum(1,keepdims=True);return {b:w[:,i] for i,b in enumerate(names)}
    return f
