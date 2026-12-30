/* Indoor sets. Everything still in a set is merged into a few meshes with colours baked per vertex, so a whole room costs about ten draw calls. */
(()=>{
const {sin,cos,abs,min,max,PI,sqrt,floor}=Math,{SETS,ss,hs,mix,cl,COL}=L3,V3=THREE.Vector3,M4=THREE.Matrix4;
const lin={},rgb=h=>{if(Array.isArray(h))return h;if(!lin[h]){const c=new THREE.Color(COL[h]||h).convertSRGBToLinear();lin[h]=[c.r,c.g,c.b]}return lin[h]};
/* blend two colours, w 0..1 */
const bl=(a,b,w)=>'#'+new THREE.Color(COL[a]||a).lerp(new THREE.Color(COL[b]||b),w).getHexString(),pale=(c,w=.5)=>bl(c,'#fffaf0',w),deep=(c,w=.3)=>bl(c,'#3a1f3e',w);
/* ---- materials: the same toon look as the engine, colours from the vertices */
const rim=(m)=>{m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <dithering_fragment>','float rr=pow(1.-max(dot(normalize(vViewPosition),normalize(normal)),0.),3.);gl_FragColor.rgb+=vec3(.55,.62,.6)*rr*.28*gl_FragColor.rgb;\n#include <dithering_fragment>')};return m};
const SOLID=rim(new THREE.MeshToonMaterial({color:'#fff',vertexColors:true,gradientMap:L3.ramp})),FLAT=new THREE.MeshToonMaterial({color:'#fff',vertexColors:true,gradientMap:L3.ramp}),LIT=new THREE.MeshBasicMaterial({color:'#fff',vertexColors:true});
const LINE=new THREE.ShaderMaterial({side:THREE.BackSide,vertexColors:true,uniforms:{w:{value:.0019}},vertexShader:'uniform float w;varying vec3 k;void main(){k=mix(pow(color,vec3(.4545)),vec3(.165,.086,.188),.8);vec4 m=modelViewMatrix*vec4(position,1.);m.xyz-=normalize(normalMatrix*normal)*w*clamp(-m.z,1.,9.)*-1.;gl_Position=projectionMatrix*m;}',fragmentShader:'varying vec3 k;void main(){gl_FragColor=vec4(k,1.);}'});
const glowMat=o=>new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
/* free the memory of rooms built a while ago; three.js uploads them again if they are ever shown again */
const old=[],keep=g=>{old.push(g);while(old.length>60)old.shift().dispose();return g};
const src={},source=n=>src[n]||(src[n]=(()=>{const r=L3.model(n),o=[];r.updateMatrixWorld(true);r.traverse(m=>{if(m.isMesh&&!m.userData.line)o.push([m.geometry,m.userData.mat,m.matrixWorld.clone()])});return o})());
const arc=(x,y,rx,ry=rx,a=0,b=PI*2,n=22)=>Array.from({length:n+1},(_,i)=>[x+cos(a+(b-a)*i/n)*rx,y+sin(a+(b-a)*i/n)*ry]);
const star=(x,y,r,n=5,k=.45,a0=PI/2)=>Array.from({length:n*2},(_,i)=>{const a=a0+i*PI/n,q=i%2?r*k:r;return[x+cos(a)*q,y+sin(a)*q]});
const heart=(x,y,s)=>Array.from({length:22},(_,i)=>{const a=i/22*PI*2;return[x+s*.062*16*sin(a)**3,y+s*.062*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))]});
const moon=(x,y,r)=>[...arc(x,y,r,r,.9,5.4,16),...arc(x+r*.42,y,r*.72,r*.8,5.0,1.25,12)];
/* ---- the bag: collects shapes, build() turns them into meshes */
const bag=()=>{const L={},st=[];let M=new M4,NM=new THREE.Matrix3,flip=false,k=0,still=0,clip=null;const up=()=>{if(!still)k+=.0007};const cp=P=>clip?P.map(p=>[cl(p[0],-clip[0],clip[0]),cl(p[1],-clip[1],clip[1])]):P;const v=new V3,nn=new V3;
 const li=n=>L[n]||(L[n]={p:[],n:[],c:[],i:[]}),setM=m=>{M=m;NM.getNormalMatrix(M);flip=M.determinant()<0};
 const mk=(x,y,z,s=1,ry=0,rx=0,rz=0)=>{const a=Array.isArray(s)?s:[s,s,s];return new M4().compose(new V3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new V3(...a))};
 const push=(ln,P,N,C,I)=>{const l=li(ln),b=l.p.length/3,flat=ln==='F';for(let i=0;i<P.length;i++){v.set(...P[i]).applyMatrix4(M);l.p.push(v.x,v.y,v.z);nn.set(...N[i]).applyMatrix3(NM).normalize();l.n.push(nn.x,nn.y,nn.z);const t=flat&&B.tone?B.tone(v.x,v.y,v.z):1,c=C[i];if(typeof t==='number')l.c.push(c[0]*t,c[1]*t,c[2]*t);else l.c.push(c[0]*t[0],c[1]*t[1],c[2]*t[2])}
  for(let i=0;i<I.length;i+=3)flip?l.i.push(b+I[i],b+I[i+2],b+I[i+1]):l.i.push(b+I[i],b+I[i+1],b+I[i+2])};
 const B={tone:null,on:'O',
  at(x,y,z,s,ry,rx,rz,f){const m=M,q=k;setM(m.clone().multiply(mk(x,y,z,s,ry,rx,rz)));k=0;f(B);setM(m);k=q;return B},
  /* everything drawn inside shares one layer (patterns that never overlap) */
  hold(f){up();still++;f(B);still--;return B},clip(w,h,f){const o=clip;clip=[w,h];f(B);clip=o;return B},
  use(l,f){const o=B.on;B.on=l;f(B);B.on=o;return B},
  /* sculpted model */
  m(n,x,y,z,s=1,ry=0,rx=0,rz=0,cols={}){B.at(x,y,z,s,ry,rx,rz,()=>{const m0=M;for(const[g,mat,w]of source('in_'+n)){setM(m0.clone().multiply(w));const c=rgb(cols[mat]||COL[mat]||'#888888'),l=li(B.on),b=l.p.length/3,P=g.attributes.position,N=g.attributes.normal,A=g.attributes.color,I=g.index;
    for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(M);nn.fromBufferAttribute(N,i).applyMatrix3(NM).normalize();l.p.push(v.x,v.y,v.z);l.n.push(nn.x,nn.y,nn.z);l.c.push(c[0]*A.getX(i),c[1]*A.getY(i),c[2]*A.getZ(i))}
    for(let i=0;i<I.count;i+=3)flip?l.i.push(b+I.getX(i),b+I.getX(i+2),b+I.getX(i+1)):l.i.push(b+I.getX(i),b+I.getX(i+1),b+I.getX(i+2))}});return B},
  /* box with bevelled, slightly uneven edges */
  b(col,x,y,z,w,h,d,o={}){const r=min(o.r===undefined?.012:o.r,w*.4,h*.4,d*.4),c=rgb(col),P=[],N=[],C=[],I=[],id={},H=[w/2,h/2,d/2],j=o.j===undefined?.004:o.j,sd=x*7.3+y*3.1+z*5.7;
   for(let a=0;a<3;a++)for(const s of[-1,1])for(const u of[-1,1])for(const q of[-1,1]){const e=[0,0,0],g=[0,0,0];e[a]=s;e[(a+1)%3]=u;e[(a+2)%3]=q;const ci=(e[0]+1)/2*4+(e[1]+1)+(e[2]+1)/2;for(let t=0;t<3;t++)g[t]=e[t]*(H[t]-(t===a?0:r))+(hs(ci*3+t+sd)-.5)*2*j;id[a+'_'+e.join()]=P.length;P.push(g);const n=[0,0,0];n[a]=s;N.push(n);const q2=(e[1]<0?.8:1)*(o.sh||1);C.push([c[0]*q2,c[1]*q2,c[2]*q2])}
   const V=(a,e)=>id[a+'_'+e.join()],tri=(p,q,t,n)=>{const A=P[p],B2=P[q],D=P[t],ux=B2[0]-A[0],uy=B2[1]-A[1],uz=B2[2]-A[2],vx=D[0]-A[0],vy=D[1]-A[1],vz=D[2]-A[2];((uy*vz-uz*vy)*n[0]+(uz*vx-ux*vz)*n[1]+(ux*vy-uy*vx)*n[2])>0?I.push(p,q,t):I.push(p,t,q)};
   for(let a=0;a<3;a++){const b=(a+1)%3,g=(a+2)%3;for(const s of[-1,1]){const E=(u,q)=>{const e=[0,0,0];e[a]=s;e[b]=u;e[g]=q;return e},n=[0,0,0];n[a]=s;tri(V(a,E(-1,-1)),V(a,E(1,-1)),V(a,E(1,1)),n);tri(V(a,E(-1,-1)),V(a,E(1,1)),V(a,E(-1,1)),n);
     for(const t of[-1,1]){const E2=q=>{const e=[0,0,0];e[a]=s;e[b]=t;e[g]=q;return e},n2=[0,0,0];n2[a]=s;n2[b]=t;tri(V(a,E2(-1)),V(a,E2(1)),V(b,E2(1)),n2);tri(V(a,E2(-1)),V(b,E2(1)),V(b,E2(-1)),n2)}}}
   for(const e0 of[-1,1])for(const e1 of[-1,1])for(const e2 of[-1,1]){const e=[e0,e1,e2];tri(V(0,e),V(1,e),V(2,e),e)}
   B.at(x,y,z,1,o.ry||0,o.rx||0,o.rz||0,()=>push(o.l||B.on,P,N,C,I));return B},
  /* closed skin through a list of rings (each a list of [x,y,z]) */
  loft(col,R,o={}){const m=R[0].length,P=[],C=[],I=[],pick=typeof col==='function'?col:()=>col;R.forEach((r,i)=>r.forEach((p,j)=>{P.push(p);const c=rgb(pick(i,j,p)),s=o.sh?o.sh(i,j,p):1;C.push([c[0]*s,c[1]*s,c[2]*s])}));
   for(let i=0;i<R.length-1;i++)for(let j=0;j<m;j++){const a=i*m+j,b=i*m+(j+1)%m;I.push(a,b,a+m,b,b+m,a+m)}
   const e=(R.length-1)*m;if(o.cap===false);else if(o.tri)for(const t of o.tri){I.push(t[0],t[2],t[1],e+t[0],e+t[1],e+t[2])}else for(let j=1;j<m-1;j++)I.push(0,j+1,j,e,e+j,e+j+1);
   let vol=0;const N=P.map(()=>[0,0,0]);for(let i=0;i<I.length;i+=3){const a=P[I[i]],b=P[I[i+1]],c=P[I[i+2]];vol+=a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0])}
   if(vol<0)for(let i=0;i<I.length;i+=3){const t=I[i+1];I[i+1]=I[i+2];I[i+2]=t}
   for(let i=0;i<I.length;i+=3){const a=P[I[i]],b=P[I[i+1]],c=P[I[i+2]],x=(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),y=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),z=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);for(const q of[I[i],I[i+1],I[i+2]]){N[q][0]+=x;N[q][1]+=y;N[q][2]+=z}}
   push(o.l||B.on,P,N.map(n=>n[0]||n[1]||n[2]?n:[0,1,0]),C,I);return B},
  /* turned shape: profile [[radius,height],...] from bottom to top */
  lathe(col,pr,x,y,z,o={}){const n=o.n||16;return B.at(x,y,z,o.s||1,o.ry||0,o.rx||0,o.rz||0,()=>B.loft(col,pr.map(([r,h])=>Array.from({length:n},(_,j)=>{const a=j/n*PI*2,q=max(r,.0008)*(1+(o.w||0)*sin(a*(o.f||3)+h*9));return[cos(a)*q,h,sin(a)*q]})),o))},
  ball(col,x,y,z,rx,ry=rx,rz=rx,o={}){const n=o.v||9;return B.at(x,y,z,[rx,ry,rz],0,0,o.rz||0,()=>B.loft(col,Array.from({length:n+1},(_,i)=>{const a=-PI/2+PI*i/n;return Array.from({length:o.n||14},(_,j)=>{const b=j/(o.n||14)*PI*2;return[cos(b)*max(cos(a),.01),sin(a),sin(b)*max(cos(a),.01)]})}),o))},
  /* bent rod */
  rod(col,pts,r,o={}){const n=o.n||8,R=[];let up=new V3(.13,.2,1).normalize();const Q=pts.map(p=>new V3(...p));Q.forEach((p,i)=>{const t=new V3().subVectors(Q[min(i+1,Q.length-1)],Q[max(i-1,0)]).normalize(),a=new V3().crossVectors(t,up);if(a.lengthSq()<.02)a.crossVectors(t,new V3(1,.1,0));a.normalize();const b=new V3().crossVectors(a,t).normalize();up=b.clone();const q=Array.isArray(r)?r[min(i,r.length-1)]:r;R.push(Array.from({length:n},(_,j)=>{const g=j/n*PI*2;return[p.x+(a.x*cos(g)+b.x*sin(g))*q,p.y+(a.y*cos(g)+b.y*sin(g))*q,p.z+(a.z*cos(g)+b.z*sin(g))*q]}))});return B.loft(col,R,o)},
  /* cut-out plate from a 2D outline, thickness d */
  plate(col,pts,x,y,z,d,o={}){if(THREE.ShapeUtils.area(pts.map(p=>({x:p[0],y:p[1]})))<0)pts=pts.slice().reverse();let cx=0,cy=0;for(const p of pts){cx+=p[0];cy+=p[1]}cx/=pts.length;cy/=pts.length;const e=o.e===undefined?.92:o.e,sc=(p,q)=>[cx+(p[0]-cx)*q,cy+(p[1]-cy)*q],T=THREE.ShapeUtils.triangulateShape(pts.map(p=>new THREE.Vector2(...p)),[]);
   return B.at(x,y,z,o.s||1,o.ry||0,o.rx||0,o.rz||0,()=>B.loft(col,[[e,-d/2],[1,-d*.25],[1,d*.25],[e,d/2]].map(([q,h])=>pts.map(p=>[...sc(p,q),h])),Object.assign({tri:T},o)))},
  /* ---- flat drawing on a plane facing +z; every new shape sits a hair in front of the last */
  fan(col,pts,o={}){pts=cp(pts);up();const T=THREE.ShapeUtils.triangulateShape(pts.map(p=>new THREE.Vector2(...p)),[]),I=[];for(const t of T){const a=pts[t[0]],b=pts[t[1]],c=pts[t[2]],s=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);s>0?I.push(...t):I.push(t[0],t[2],t[1])}const c=rgb(col);push(o.l||'F',pts.map(p=>[p[0],p[1],k]),pts.map(()=>[0,0,1]),pts.map(()=>c),I);return B},
  q(col,x,y,w,h,o={}){up();const nx=o.nx||1,ny=o.ny||1,P=[],C=[],I=[];const a=rgb(col),b=o.top?rgb(o.top):a;for(let i=0;i<=ny;i++)for(let j=0;j<=nx;j++){P.push([x-w/2+w*j/nx,y-h/2+h*i/ny,k]);const f=i/ny;C.push([mix(a[0],b[0],f),mix(a[1],b[1],f),mix(a[2],b[2],f)]);if(i<ny&&j<nx){const e=i*(nx+1)+j;I.push(e,e+1,e+nx+2,e,e+nx+2,e+nx+1)}}push(o.l||'F',P,P.map(()=>[0,0,1]),C,I);return B},
  el(col,x,y,rx,ry=rx,o={}){return B.fan(col,arc(x,y,rx,ry,0,PI*2*(1-1/(o.n||20)),(o.n||20)-1),o)},
  st(col,pts,w=.012,o={}){pts=cp(pts);up();const n=pts.length,P=[],I=[],c=rgb(col);for(let i=0;i<n;i++){const a=pts[max(i-1,0)],b=pts[min(i+1,n-1)];let x=-(b[1]-a[1]),y=b[0]-a[0];const l=sqrt(x*x+y*y)||1,q=w/2*(.75+.5*hs(i+n));P.push([pts[i][0]+x/l*q,pts[i][1]+y/l*q,k],[pts[i][0]-x/l*q,pts[i][1]-y/l*q,k]);if(i<n-1)I.push(i*2,i*2+1,i*2+3,i*2,i*2+3,i*2+2)}push(o.l||'F',P,P.map(()=>[0,0,1]),P.map(()=>c),I);return B},
  build(g){const out={};for(const n in L){const l=L[n];if(!l.p.length)continue;const a=keep(new THREE.BufferGeometry);a.setAttribute('position',new THREE.Float32BufferAttribute(l.p,3));a.setAttribute('normal',new THREE.Float32BufferAttribute(l.n,3));a.setAttribute('color',new THREE.Float32BufferAttribute(l.c,3));a.setIndex(new(l.p.length/3>65535?THREE.Uint32BufferAttribute:THREE.Uint16BufferAttribute)(l.i,1));
    const m=out[n]=new THREE.Mesh(a,n==='F'?FLAT:n==='E'?LIT:SOLID);m.frustumCulled=false;m.receiveShadow=n!=='E';m.castShadow=n==='O';g.add(m);if(n==='O'||n==='N'){const e=new THREE.Mesh(a,LINE);e.frustumCulled=false;e.userData.line=1;g.add(e)}}return out}};
 return B};
/* a separate little group that can move */
const mover=(g,x,y,z,f)=>{const q=new THREE.Group;q.position.set(x,y,z);const b=bag();f(b);b.build(q);g.add(q);return q};
/* soft additive glow, fades to nothing at the edge */
const halo=(g,col,x,y,z,r,op=.5,o={})=>{const n=26,c=rgb(col),P=[0,0,0],C=[...c],I=[],K=[[.16,.62],[.32,.3],[.5,.115],[.7,.03],[.86,.006],[1,0]];K.forEach(([q,v],h)=>{for(let i=0;i<n;i++){const a=i/n*PI*2,b=1+h*n+i,d=1+h*n+(i+1)%n;P.push(cos(a)*r*q,sin(a)*r*q,0);C.push(c[0]*v,c[1]*v,c[2]*v);h?I.push(b-n,b,d,b-n,d,d-n):I.push(0,b,d)}});const a=keep(new THREE.BufferGeometry);a.setAttribute('position',new THREE.Float32BufferAttribute(P,3));a.setAttribute('color',new THREE.Float32BufferAttribute(C,3));a.setIndex(I);const m=new THREE.Mesh(a,glowMat(op));m.position.set(x,y,z);m.rotation.set(o.rx||0,o.ry||0,0);m.scale.set(o.sx||1,o.sy||1,1);m.renderOrder=3;g.add(m);return m};
/* light patch or beam through four corners, brighter at the first two */
const beam=(g,col,q,op=.3,far=0)=>{const c=rgb(col),a=keep(new THREE.BufferGeometry);a.setAttribute('position',new THREE.Float32BufferAttribute([].concat(...q),3));a.setAttribute('color',new THREE.Float32BufferAttribute([...c,...c,...c.map(v=>v*far),...c.map(v=>v*far)],3));a.setIndex([0,1,2,0,2,3]);const m=new THREE.Mesh(a,glowMat(op));m.renderOrder=3;g.add(m);return m};
/* ---- shared room parts */
const WZ=-2.1;
/* glow: [x,y,reach,colour,strength] warms the wall and floor paint near a lamp */
const tone=(glows,dark=.42)=>(x,y,z)=>{const e=1-dark*ss(1.9,4.4,y)-.16*ss(1.6,5,abs(x))-(z<-1.9?.14*ss(.5,0,y):0)-(y<.05&&z<-1.2?.25*ss(-1.2,-2.1,z):0);let r=e,gn=e,b=e;for(const[gx,gy,R,c,s]of glows){const d=sqrt((x-gx)**2+(y-gy)**2+((z-WZ)*.6)**2),w=s*(1-ss(0,R,d)),q=rgb(c);r+=w*q[0];gn+=w*q[1];b+=w*q[2]}return[r,gn,b]};
const wall=(B,col,o={})=>B.at(0,0,WZ,1,0,0,0,()=>{B.q(col,0,3,14,6,{nx:28,ny:12});
  if(o.stripe)B.hold(()=>{for(let i=0;i<24;i++)B.q(o.stripe,-6.9+i*.6,3,.3,6,{ny:12})});
  if(o.dots)B.hold(()=>{for(let i=0;i<150;i++){const r=floor(i/15),x=-4.9+(i%15)*.7+(r%2)*.35,y=.85+r*.36;o.dots(x,y,i)}});
  if(o.lower){const h=o.lh||.9;B.q(o.lower,0,h/2,14,h,{nx:28,ny:3});if(o.panel)for(let i=0;i<20;i++)B.use('N',()=>B.b(o.panel,-6.65+i*.7,h*.52,.012,.56,h*.62,.03,{r:.012}));B.use('N',()=>B.b(o.rail||o.skirt||'#fff8ea',0,h,.03,14,.06,.07))}
  B.use('N',()=>{if(o.skirt!==0)B.b(o.skirt||'#fff8ea',0,.085,.03,14,.17,.07,{r:.02});if(o.cove)B.b(o.cove,0,o.ch||3.05,.05,14,.12,.12,{r:.04})})});
const planks=(B,col,o={})=>B.at(0,0,0,1,0,-PI/2,0,()=>{const w=o.w||.34,n=floor(14/w),d=deep(col,.5);B.hold(()=>{for(let i=0;i<n;i++){const t=.86+.2*hs(i*3.3);B.q(rgb(col).map(v=>v*t),-7+w*(i+.5),-1.9,w,8.2,{ny:9})}});
  B.hold(()=>{for(let i=0;i<n;i++){const x=-7+w*i;B.q(d,x,-1.9,.013,8.2,{ny:7});const y=1.9-hs(i)*2.6;B.q(d,x+w/2,y,w-.02,.012);for(const e of[.2,.8])B.el(d,x+w*e,y-.05,.009,.009,{n:6})}})});
const checks=(B,a,b,s=.5)=>B.at(0,0,0,1,0,-PI/2,0,()=>{B.q(a,0,-1.9,14,8,{nx:28,ny:10});B.hold(()=>{for(let i=0;i<28;i++)for(let j=0;j<16;j++)if((i+j)%2)B.q(b,-7+s*(i+.5),2.1-s*(j+.5),s*.985,s*.985)})});
const rug=(B,x,z,rx,rz,a,b,c)=>{B.use('N',()=>B.lathe(a,[[.97,0],[1,.012],[.985,.024],[.9,.027]],x,.002,z,{s:[rx,1,rz],n:40,w:.008,f:7}));B.at(x,.031,z,1,0,-PI/2,0,()=>{B.el(b,0,0,rx*.86,rz*.86,{n:36});B.el(a,0,0,rx*.74,rz*.74,{n:36});B.el(c,0,0,rx*.45,rz*.45,{n:32});B.el(b,0,0,rx*.2,rz*.2,{n:24})})};
/* cloth panel hanging from (x,y), gathered at the tie towards side d */
const cloth=(B,col,x,y,z,w,h,d,o={})=>{const f=o.f||5,n=f*6,am=o.a||.035,tie=o.tie===undefined?.55:o.tie,R=[],rows=o.rows||14;for(let i=0;i<=rows;i++){const v=i/rows,pinch=tie?.3+.7*min(1,abs(v-tie)/(v<tie?tie:.55))**(v<tie?1.4:.75):1,ww=w*pinch,cx=x+(w-ww)/2*d,r=[];for(let j=0;j<=n;j++){const u=j/n;r.push([cx-ww/2+ww*u,y-h*v+(i===rows?.02*sin(u*f*PI*2):0)+(tie?(v>.12?-.10*w*(d>0?1-u:u)*sin(min(1,v/tie)*PI):0):0),z+am*(1+(o.g||0)*v)*sin(u*f*PI*2+.5*sin(v*5)+hs(floor(u*f))*.8)])}for(let j=n;j>=0;j-=3)r.push([cx-ww/2+ww*j/n,r[j][1],z-am*1.5-.012]);R.push(r)}
  B.loft(col,R,{sh:(i,j)=>j>n?.6:.72+.28*(.5+.5*sin(j/n*f*PI*2+.5*sin(i/rows*5)+hs(floor(j/n*f))*.8))-(i<2?.12:0)});
  if(tie&&o.band){const cx=x+(w*.7)/2*d;B.b(o.band,cx,y-h*tie-.03*w,z+.005,w*.36,.06,am*2+.09,{r:.02,rz:-.12*d})}};
const picture=(B,x,y,w,h,rz,fr,bg,f,o={})=>B.at(x,y,o.z===undefined?WZ+.03:o.z,1,o.ry||0,o.rx||0,rz,()=>{const t=o.t||.06;B.q(bg,0,0,w,h);B.clip(w/2,h/2,f);B.use('N',()=>{if(fr){B.b(fr,0,h/2,.01,w+t*2,t,.05,{r:.016,j:.008});B.b(fr,0,-h/2,.01,w+t*2,t,.05,{r:.016,j:.008});B.b(fr,-w/2-t*.1,0,.012,t,h+t*.6,.05,{r:.016,j:.008});B.b(fr,w/2+t*.1,0,.012,t,h+t*.6,.05,{r:.016,j:.008})}})});
const window_=(B,x,y,w,h,o={})=>B.at(x,y,WZ+.02,1,0,0,0,()=>{const E={l:'E'};B.q(o.low||'#d9f3ff',0,0,w,h,{l:'E',top:o.sky||'#79c8f5'});B.clip(w/2,h/2,()=>(o.view||(()=>{}))(B,E));const f=o.frame||'#fffaf0';B.use('N',()=>{for(const s of[-1,1]){B.b(f,s*w/2,0,.03,.075,h+.07,.08,{r:.016});B.b(f,0,s*h/2,.03,w+.07,.075,.08,{r:.016})}B.b(f,0,0,.02,.035,h,.04);B.b(f,0,h*.04,.02,w,.035,.04);B.b(f,0,-h/2-.05,.07,w+.26,.05,.18,{r:.016})})});
const cloud=(B,x,y,s,E,c='#ffffff')=>{B.el(c,x,y,s,s*.5,E);B.el(c,x+s*.7,y-s*.12,s*.6,s*.34,E);B.el(c,x-s*.7,y-s*.14,s*.55,s*.32,E);B.el(c,x+s*.2,y+s*.3,s*.55,s*.45,E)};
const rail=(B,col,x,y,w,z=WZ+.13)=>{B.rod(col,[[x-w/2,y,z],[x,y-.006,z],[x+w/2,y,z]],.018);B.ball(col,x-w/2,y,z,.042);B.ball(col,x+w/2,y,z,.042)};
const plant=(B,x,y,z,s,pot,o={})=>B.at(x,y,z,s,o.ry||0,0,0,()=>{B.lathe(pot,[[.09,0],[.1,.01],[.125,.19],[.155,.195],[.158,.25],[.135,.255],[.125,.225]],0,0,0,{n:16,w:.015});B.lathe('#5a3a2c',[[.13,.2],[.1,.235],[.001,.24]],0,0,0,{n:12});
  for(let i=0;i<(o.n||11);i++){const a=i*2.4+.4,tall=i>7,R=tall?.13:.2+.05*(i%3),H=(tall?.62:.36)+.05*(i%4),w=.05+.012*(i%2),Q=[],c=cos(a),e=sin(a);for(let q=0;q<=9;q++){const t=q/9,r=R*(t+.5*t*t),hh=.22+H*sin(t*(tall?1.75:2.35)),ww=w*(t<.14?.3:max(.02,sin(PI*min(1,.12+t*.88))**.75)),d=.02;Q.push([[-1,.45],[0,-.3],[1,.45],[0,.05]].map(([u,l])=>[c*r-e*u*ww,hh+l*d*2,e*r+c*u*ww]))}B.loft(q=>q>6?bl(o.leaf||'leaf','yellow',.16):o.leaf||'leaf',Q,{sh:(q,j)=>(.6+.4*min(1,q/4))*(j===3?.82:1)})}});
const book=(B,col,x,y,z,w,h,d,o={})=>B.b(col,x,y+h/2,z,w,h,d,Object.assign({r:.007,j:.003},o));
/* very cheap spine for the packed shelves: only the sides a viewer can see, plus a back for the outline */
const spine=(B,col,x,y,z,w,h,d,rz)=>{const r=.008,a=w/2,f=d/2,sq=(e,q)=>[[-a+e,0,q],[a-e,0,q],[a-e,h-e,q],[-a+e,h-e,q]];B.at(x,y,z,1,0,0,rz,()=>B.loft(col,[sq(0,-f),sq(0,f-r),sq(r,f)],{sh:(i,j)=>j<2?.72:1}))};
/* ================================================================= sets */
SETS.nursery=(g,c)=>{L3.light({fog:null,sky:pale(c[0]),key:.8,fill:.52,sun:'#fff3d6',top:'#fff2f6',bounce:'#f2cfa8',from:[3.4,5.2,4.4]});
 const B=bag(),w=pale(c[4],.62),a=pale(c[1],.35);B.tone=tone([[1.0,1.8,1.9,'#ffe9b0',.16]],.3);
 wall(B,w,{stripe:pale(c[4],.74),dots:(x,y,i)=>{if(y>1.05)i%3?B.el(pale(c[(i%5)],.25),x,y,.03,.03,{n:10}):B.fan(pale(c[3],.2),star(x,y,.055))},lower:pale(c[2],.45),lh:.8,cove:'#fff8ea',ch:3.1});planks(B,'#e0b07c');rug(B,0,-.1,1.35,.95,a,'#fff8ea',pale(c[3],.25));
 window_(B,1.0,1.72,.82,.92,{view:(B,E)=>{B.el('#fff2a8',.2,.24,.11,.11,E);cloud(B,-.14,.16,.12,E);B.el('#8fd27c',-.25,-.5,.42,.3,E);B.el('#77c46a',.25,-.52,.38,.26,E);
  /* a duck looks in */B.el('#ffd84a',-.17,-.33,.1,.08,E);B.el('#ffd84a',-.13,-.21,.066,.066,E);B.el('#1b1320',-.115,-.2,.012,.014,E);B.fan('#f08a2c',[[-.08,-.235],[.0,-.215],[-.075,-.19]],E)}});
 rail(B,'#d9a45a',1.0,2.3,1.35);
 picture(B,-1.12,1.62,.5,.58,.06,c[6],'#fff6dc',B=>{B.el(pale(c[2],0),0,-.2,.2,.05);B.el('#8b92a0',0,-.03,.17,.13);B.el('#8b92a0',.12,.09,.09,.085);B.el('#a9b0bd',.05,.09,.06,.085);B.st('#8b92a0',[[.19,.07],[.23,0],[.2,-.07],[.24,-.1]],.035);for(const x of[-.1,-.02,.07])B.q('#8b92a0',x,-.15,.045,.1);B.el('#1b1320',.15,.11,.012,.014)});
 B.m('cot',0,0,-1.12,1,0,0,0,{wood:'#fff3df',fabric:c[0],wheel:c[6]});
 B.m('bunny',1.14,0,-.72,.92,-.35,0,.05,{fur:c[1],fur2:'#fff0dc'});
 const bl3=[[-1.24,.13,-.75,.1,c[3]],[-.97,.13,-.68,-.25,c[2]],[-1.12,.385,-.73,.35,c[6]]];bl3.forEach(([x,y,z,ry,k],i)=>{B.b(k,x,y,z,.25,.25,.25,{ry,r:.03,j:.006});B.at(x,y,z,1,ry,0,0,()=>B.at(0,0,.129,1,0,0,0,()=>{B.q('#fff8ea',0,0,.18,.18);i===0?B.fan(c[4],star(0,0,.075)):i===1?B.fan(c[1],heart(0,.0,.07)):B.fan(c[0],moon(-.01,0,.07))}))});
 /* bunting */B.use('N',()=>{const Y=x=>2.72-.3*cos(x*1.15)**2+.04;B.rod('#fff8ea',Array.from({length:25},(_,i)=>{const x=-3.6+i*.3;return[x,Y(x),WZ+.06]}),.008,{n:5});for(let i=0;i<21;i++){const x=-3.4+i*.34;B.plate(c[i%7],[[-.12,0],[.12,0],[0,-.24]],x,Y(x),WZ+.075,.014,{rz:.18*sin(x*2.3)})}});
 /* toy shelf for wide screens */B.b('#fff3df',-2.45,1.35,-1.95,1.1,.05,.26);plant(B,-2.8,1.375,-1.95,.6,c[6]);[c[0],c[3],c[1]].forEach((k,i)=>B.ball(k,-2.45+i*.2,1.45-.01*i,-1.94,.08-.008*i));B.m('bunny',2.35,0,-1.4,1.25,-.5,0,0,{fur:c[2],fur2:'#fff0dc'});
 B.build(g);
 const cu=[-1,1].map(s=>mover(g,1.0+s*.42,2.27,WZ+.14,b=>cloth(b,c[1],0,0,0,.4,1.15,s,{f:4,band:c[3]})));
 const mo=mover(g,-.62,2.42,-1.08,b=>{b.rod('#fff3df',[[-.34,.02,0],[0,.05,0],[.34,.02,0]],.014);b.rod('#fff3df',[[0,.02,-.34],[0,.05,0],[0,.02,.34]],.014);b.ball(c[6],0,.06,0,.045);b.rod('#fff3df',[[0,.06,0],[0,1.6,0]],.006,{n:5});
   [[-.34,0,.3,'s'],[.34,0,.42,'m'],[0,.34,.36,'c'],[0,-.34,.26,'s']].forEach(([x,z,l,t],i)=>{b.rod('#fff3df',[[x,.02,z],[x,-l+.1,z]],.005,{n:5});t==='s'?b.plate(c[3],star(0,0,.13,5,.52),x,-l,z,.05,{ry:i}):t==='m'?b.plate(pale(c[3],.35),moon(0,0,.13),x,-l,z,.05):[[0,0,.08],[.08,-.015,.055],[-.08,-.015,.055]].forEach(q=>b.ball(pale(c[0],.4),x+q[0],-l+q[1],z,q[2],q[2],q[2]*.7))})});
 beam(g,'#ffe6a0',[[.3,.034,-.7],[1.15,.034,-.7],[.75,.034,.75],[-.35,.034,.75]],.3,.5);
 return t=>{mo.rotation.y=t*1.1;mo.rotation.z=.04*sin(t*2);cu.forEach((q,i)=>q.rotation.z=.018*sin(t*1.7+i))}};

SETS.home=(g,c)=>{L3.light({fog:null,sky:'#5b3a4a',key:.72,fill:.44,sun:'#ffdfb0',top:'#ffe9d2',bounce:'#c98a5c',from:[-3.4,4.8,4]});
 const B=bag(),so=c[0],w=bl(pale(c[2],.4),'#ffdca0',.25);B.tone=tone([[-1.35,1.75,1.9,'#ffa83a',.2]],.5);
 wall(B,w,{stripe:bl(w,'#ffffff',.22),dots:(x,y,i)=>{if(y>.9&&i%2)B.fan(bl(w,c[2],.45),star(x,y,.04,4,.35))},cove:'#fff3dc',ch:3.0,skirt:'#fff3dc'});planks(B,'#b9794a');rug(B,0,.05,1.5,.95,c[6],'#fff0d6',c[3]);
 B.m('sofa',0,0,-1.2,[.93,1,1],0,0,0,{fabric:so,fabric2:bl(so,'#ffffff',.22)});
 B.b(c[3],-.8,.66,-1.18,.34,.34,.13,{r:.055,rx:-.3,ry:.35,rz:.2,j:.012});
 B.at(-.8,.66,-1.18,1,.35,-.3,.2,()=>B.at(0,0,.074,1,0,0,0,()=>B.fan('#fff6dc',heart(0,.01,.085))));
 /* lamp */const lx=-1.36,lz=-1.62;B.lathe('gold',[[.17,0],[.175,.02],[.13,.045],[.03,.06],[.022,.12]],lx,0,lz,{n:18});B.rod('gold',[[lx,.05,lz],[lx-.02,.5,lz],[lx+.025,1,lz],[lx,1.55,lz]],.018);
 B.lathe('#ffe3a0',[[.27,0],[.275,.02],[.17,.34],[.16,.36]],lx,1.5,lz,{n:18,rz:.09,w:.012,f:6,l:'E'});B.use('N',()=>{B.lathe('gold',[[.272,0],[.285,.012],[.272,.03]],lx,1.495,lz,{n:18,rz:.09});B.lathe('gold',[[.163,0],[.175,.012],[.163,.025]],lx-.03,1.845,lz,{n:18,rz:.09})});
 /* side table and plant */B.lathe('#8f5f3a',[[.05,.0],[.2,.015],[.19,.035],[.035,.06],[.04,.25],[.03,.46],[.22,.49],[.235,.505],[.23,.53]],1.36,0,-1.18,{n:18});plant(B,1.36,.53,-1.18,.98,c[6]);
 /* portrait with eyes that follow you */const px=.88,py=1.78;
 picture(B,px,py,.66,.78,-.05,'gold','#5f8f86',B=>{B.fan('#8d5ad0',[[-.3,-.39],[.31,-.39],[.22,-.2],[.05,-.14],[-.2,-.17]]);B.q('#f0b48c',-.02,-.13,.1,.12);B.fan('#f4bd96',[[-.17,.02],[-.14,.2],[.0,.25],[.15,.21],[.2,.05],[.14,-.11],[.0,-.15],[-.13,-.1]]);B.fan('#c0562c',[[-.2,.08],[-.22,.22],[-.1,.33],[.05,.29],[.16,.34],[.23,.16],[.16,.14],[.1,.21],[-.02,.19],[-.12,.22],[-.15,.1]]);B.el('#fffdf4',-.065,.075,.058,.066);B.el('#fffdf4',.085,.09,.075,.06);B.el('#e88a6a',.01,-.0,.05,.04);B.st('#5c1826',[[-.09,-.06],[-.04,-.085],[.02,-.065],[.08,-.09],[.13,-.05]],.018);B.st('#5b3524',[[-.13,.15],[-.02,.17]],.02);B.st('#5b3524',[[.04,.19],[.16,.16]],.02);B.el('#c0562c',.2,.02,.03,.045)},{t:.08});
 const eyes=mover(g,px,py,WZ+.045,b=>{b.el('#1b1320',-.065,.075,.024,.026);b.el('#1b1320',.085,.09,.024,.026)});eyes.rotation.z=-.05;
 picture(B,-.82,1.62,.3,.36,.09,c[1],'#dff2ff',B=>{B.fan('#f08a2c',[[-.09,.0],[0,.07],[.08,.02],[.12,.07],[.12,-.07],[.08,-.02],[0,-.07]]);B.el('#1b1320',-.04,.015,.012,.012)});
 picture(B,-.72,2.12,.24,.24,-.07,'#fff3dc',c[3],B=>B.fan('#fff6dc',heart(0,.01,.07)));
 /* wide screens: television and bookcase */B.m('tv',2.35,0,-1.35,1.15,-.45,0,0,{});plant(B,-2.35,0,-1.55,1.5,c[4]);picture(B,2.35,1.85,.7,.5,.03,'#8f5f3a','#bfe6f5',B=>{B.el('#7fc26a',-.15,-.25,.35,.2);B.el('#5fae5a',.2,-.28,.3,.22);B.el('#ffd84a',.2,.12,.06,.06)});
 B.build(g);
 const cat=mover(g,-.42,1.05,-1.63,b=>b.m('cat',0,0,0,.95,.12,0,0,{fur:'#8b8fa3',fur2:'#fff'}));
 const h=halo(g,'#ffb648',lx,1.66,lz+.1,.8,.42),h2=halo(g,'#ff9c3c',lx,.036,lz+.45,.8,.4,{rx:-PI/2});halo(g,'#a8e4ff',2.28,.62,-1.05,.5,.35);
 return t=>{const f=1-.1*(sin(t*13)>.93)-.03*sin(t*4);h.material.opacity=.42*f;h2.material.opacity=.4*f;const e=ss(-.4,.4,sin(t*2.3))*2-1;eyes.position.x=px+.026*e;cat.scale.set(1,1+.035*sin(t*2.6),1)}};

SETS['class']=(g,c)=>{L3.light({fog:null,sky:'#cfe9e2',key:.82,fill:.5,sun:'#fff6dd',top:'#eaf6ff',bounce:'#d9b98a',from:[-3.6,5.4,4]});
 const B=bag();B.tone=tone([],.3);wall(B,pale(c[3],.6),{lower:bl(c[2],'#ffffff',.1),lh:.86,rail:'#c58a52',skirt:'#8f5f3a',cove:'#fff8ea'});planks(B,'#d6a066',{w:.26});
 const Y=1.47,H=1.2,Wd=3.05;B.at(0,Y,WZ+.05,1,0,0,0,()=>{B.q('#2f6b57',0,0,Wd,H,{nx:12,ny:5});const W='#f4fbf2',P='#ffb7cf',Ye='#ffe27a',Bl='#a5dcff';
  for(const[x,y,r]of[[-.4,.2,.26],[.5,-.2,.3],[1.0,.3,.24]])B.el('#38775f',x,y,r,r*.5);
  /* teacher with a huge nose */B.st(W,arc(-1.03,.1,.24,.27),.022);B.st(W,arc(-1.12,.18,.06),.016);B.st(W,arc(-.93,.19,.075),.016);B.el(W,-1.1,.17,.016);B.el(W,-.9,.18,.016);B.st(P,[[-1.05,.14],[-.86,.05],[-.68,.0],[-.72,-.07],[-.9,-.05],[-1.03,-.02]],.022);B.st(W,arc(-1.03,-.05,.13,.07,PI*1.1,PI*1.9,8),.018);for(let i=0;i<7;i++)B.st(Ye,[[-1.24+i*.07,.3+.05*sin(i*1.05)],[-1.27+i*.085,.46+.05*sin(i*2)]],.018);B.st(W,[[-1.03,-.17],[-1.03,-.5]],.02);B.st(W,[[-1.3,-.2],[-1.03,-.27],[-.76,-.38]],.02);B.st(Bl,[[-1.42,-.02],[-1.42,-.5]],.02);B.st(Bl,arc(-1.42,.04,.055),.018);
  /* duck plus duck is egg */const duck=(x,y,s)=>{B.st(Ye,arc(x,y,.1*s,.07*s),.018);B.st(Ye,arc(x+.09*s,y+.1*s,.05*s),.018);B.st(P,[[x+.14*s,y+.12*s],[x+.21*s,y+.095*s],[x+.14*s,y+.08*s]],.016);B.el(W,x+.1*s,y+.11*s,.01)};
  duck(.58,.3,1);B.st(W,[[.83,.33],[.93,.33]],.02);B.st(W,[[.88,.28],[.88,.38]],.02);duck(1.06,.3,1);B.st(W,[[.5,.03],[.62,.03]],.02);B.st(W,[[.5,-.02],[.62,-.02]],.02);B.st(W,arc(.84,.02,.1,.13),.022);B.st(W,[[.76,.05],[.8,.01],[.84,.05],[.88,.01],[.93,.05]],.014);
  B.st(P,arc(1.24,.02,.075,.075,0,PI*1.3,10),.018);B.st(P,[[1.195,-.055],[1.2,-.1]],.018);B.el(P,1.2,-.14,.013);
  /* rocket sausage */B.st(Bl,[[.55,-.42],[.55,-.3],[.68,-.2],[.95,-.2],[1.12,-.33],[.95,-.45],[.68,-.45],[.55,-.42]],.02);B.st(Bl,arc(.92,-.33,.045),.016);for(let i=0;i<3;i++)B.st(Ye,[[.48,-.25-i*.07],[.32-.05*(i%2),-.24-i*.08]],.018);
  B.st(W,[[-.6,-.42],[-.5,-.3],[-.42,-.42],[-.34,-.3],[-.26,-.42]],.018);B.fan(Ye,star(-.5,.42,.07));
  B.use('N',()=>{const f='#c58a52';for(const s of[-1,1]){B.b(f,s*Wd/2,0,.02,.09,H+.09,.07,{r:.02});B.b(f,0,s*H/2,.02,Wd+.09,.09,.07,{r:.02})}B.b(f,0,-H/2-.06,.08,Wd*.92,.035,.17);[['#fff',-.9],['#ffb7cf',-.7],['#ffe27a',.75]].forEach(([k,x])=>B.rod(k,[[x,-H/2-.025,.1],[x+.09,-H/2-.025,.11]],.014));B.b('#5b6aa8',1.0,-H/2-.01,.1,.2,.065,.08)})});
 const dk={wood:'#d99a58',iron:c[0]};B.m('desk',-1.1,0,-1.0,.94,.12,0,0,dk);B.m('desk',1.12,0,-1.0,.94,-.14,0,0,Object.assign({},dk,{iron:c[6]}));
 /* globe stand; the ball turns by itself */const gx=-1.14,gy=.69,gz=-1.02,gc=[gx,gy+.33,gz];B.lathe('gold',[[.12,0],[.125,.015],[.1,.035],[.03,.05],[.02,.1]],gx,gy,gz);B.rod('gold',Array.from({length:14},(_,i)=>{const a=-1.95+i/13*PI*1.1+PI;return[gc[0]+cos(a)*.215,gc[1]+sin(a)*.215,gz]}),.012);
 B.rod('#6fae4e',[[1.0,.8,-1.02],[1.01,.88,-1.02],[1.03,.92,-1.0]],.009);B.lathe('#e5483c',[[.03,0],[.07,.012],[.105,.07],[.108,.12],[.07,.165],[.03,.155],[.004,.14]],1.0,.69,-1.02,{s:1.05,n:18,w:.03,f:5});B.plate('#6fc95c',[[0,0],[.05,.035],[.1,.03],[.06,-.005]],1.02,.885,-1.0,.012);
 book(B,c[0],1.32,.7,-1.05,.3,.05,.22,{ry:.2});book(B,c[3],1.31,.75,-1.05,.27,.045,.2,{ry:-.15});
 /* paper plane stuck in the wall, children's art, bin */B.at(-.55,2.42,WZ+.16,1,.5,.25,.3,()=>B.plate('#ffffff',[[0,0],[-.26,.1],[-.2,0],[-.26,-.08]],0,0,0,.012));
 [[1.95,1.75,0],[2.5,1.5,1],[-2.0,1.8,2],[-2.55,1.45,3]].forEach(([x,y,i])=>picture(B,x,y,.42,.5,.08*(i%2?1:-1),null,'#fffdf4',B=>{B.q(c[i+1],0,-.18,.42,.13);i%2?(B.el(c[3],.0,.03,.11,.11),B.st('#3a3550',arc(0,.0,.05,.04,PI,PI*2,8),.012)):(B.fan(c[6],[[-.12,-.12],[.12,-.12],[.12,.04],[0,.16],[-.12,.04]]),B.q(c[0],0,-.06,.06,.12));B.el('#e5483c',0,.225,.014)}));
 B.build(g);
 const ball=mover(g,...gc,b=>{b.ball('#5cc3ec',0,0,0,.18,.18,.18,{n:20,v:12});b.at(0,-.33,0,1,0,0,0,()=>b.m('globe',0,0,0,1,0,0,0,{}))});
 const worm=mover(g,1.085,.79,-.95,b=>{b.rod('#a8d977',[[-.02,-.02,0],[.02,.0,.02],[.045,.04,.03],[.05,.085,.035]],[.02,.022,.022,.024]);b.ball('#fff',.04,.105,.055,.016);b.ball('#fff',.068,.103,.05,.016);b.ball('ink',.042,.105,.068,.008,.008,.006,{v:5,n:7});b.ball('ink',.071,.103,.063,.008,.008,.006,{v:5,n:7})});
 const cx=.98,cy=2.24;mover(g,cx,cy,WZ+.06,b=>{b.use('N',()=>b.lathe('#e5483c',[[.2,0],[.215,.03],[.2,.06],[.175,.065]],0,0,0,{n:28,rx:PI/2}));b.at(0,0,.068,1,0,0,0,()=>{b.el('#fffdf4',0,0,.178,.178,{n:28});for(let i=0;i<12;i++)b.el('#3a3550',cos(i*PI/6)*.145,sin(i*PI/6)*.145,i%3?.008:.015)})});
 const hand=(l,w,k)=>mover(g,cx,cy,WZ+.14,b=>b.plate(k,[[-w,-.03],[w,-.03],[w*.6,l],[-w*.6,l]],0,0,0,.012)),h1=hand(.085,.012,'#3a3550'),h2=hand(.135,.009,'#3a3550');
 beam(g,'#fff0b8',[[-3.2,.02,-.6],[-2.0,.02,-.6],[-.6,.02,1.2],[-2.4,.02,1.2]],.22,.6);
 return t=>{ball.rotation.set(0,t*.9,-.35);h2.rotation.z=-floor(t*2)*PI/30*5-.2*(1-ss(0,.12,t*2%1));h1.rotation.z=-1.1-t*.21;worm.scale.y=worm.scale.x=.75+.35*ss(-.2,.6,sin(t*2.2));worm.rotation.z=.15*sin(t*5)}};

SETS.bed=(g,c)=>{L3.light({fog:null,sky:'#4a3d6b',key:.66,fill:.5,sun:'#ffd9b4',top:'#e6dcff',bounce:'#c08a8a',from:[3.2,5,4.2]});
 const B=bag(),w=bl(pale(c[4],.25),'#7f8fe0',.15);B.tone=tone([[-1.3,1.5,1.4,'#ff9c3a',.2],[.95,1.75,1.5,'#ffc2a0',.14]],.5);
 wall(B,w,{dots:(x,y,i)=>{i%2?B.fan(bl(w,'#ffffff',.3),star(x,y,.045)):B.el(bl(w,'#ffffff',.22),x,y,.02,.02,{n:8})},skirt:'#f4e8ff',cove:'#f4e8ff'});planks(B,'#b98360');rug(B,.1,.05,1.3,.75,c[1],'#fff0e0',c[2]);
 window_(B,.92,1.82,.86,.96,{sky:'#7a8ee8',low:'#ffc59a',view:(B,E)=>{B.el('#ffe9a0',.18,-.2,.17,.17,E);cloud(B,-.18,.12,.13,E,'#ffd9d0');cloud(B,.24,.3,.09,E,'#ffe3dc');B.el('#6b6fb8',-.25,-.48,.4,.22,E);B.el('#5a5ea6',.3,-.5,.36,.2,E)}});rail(B,'#d9a45a',.92,2.42,1.4);
 B.m('bed',0,0,-1.2,1,0,0,0,{fabric:c[0],wood:'#c98a55',cream:'#ffffff'});
 /* rocket poster, one corner hanging */picture(B,-.78,1.98,.52,.68,-.05,null,'#2c3a78',B=>{for(let i=0;i<9;i++)B.fan('#ffe9a0',star(-.22+hs(i)*.44,-.28+hs(i+20)*.56,.018));B.el(c[3],.15,.22,.08);B.st('#fff0c0',arc(.15,.22,.13,.035),.012);B.fan('#e5483c',[[-.14,-.14],[-.05,-.02],[-.05,-.14]]);B.fan('#e5483c',[[.1,-.14],[.01,-.02],[.01,-.14]]);B.fan('#f7f3ea',[[-.07,-.15],[.03,-.15],[.045,.02],[-.02,.17],[-.085,.02]]);B.el('#58bfe8',-.02,.0,.03);B.fan('#ffb02c',[[-.06,-.16],[.02,-.16],[-.02,-.29]])});
 B.at(-.55,2.305,WZ+.07,1,0,0,-.6,()=>B.plate('#e9edff',[[-.06,.02],[.06,.03],[.02,-.07]],0,0,0,.01));
 /* shelf and lamp over the pillow */B.b('#c98a55',-1.3,1.2,WZ+.15,.5,.045,.28);const lx=-1.32,ly=1.222,lz=WZ+.16;B.lathe(c[6],[[.075,0],[.085,.02],[.05,.05],[.06,.1],[.02,.15],[.014,.2]],lx,ly,lz,{n:16});B.lathe('#ffe6a6',[[.15,0],[.155,.012],[.085,.2],[.08,.21]],lx,ly+.17,lz,{n:16,rz:-.08,l:'E'});B.use('N',()=>B.lathe(c[6],[[.15,0],[.16,.01],[.15,.022]],lx,ly+.165,lz,{n:16,rz:-.08}));
 B.b(c[2],-1.12,1.29,lz,.045,.14,.12);B.b(c[3],-1.075,1.28,lz,.04,.12,.12,{rz:.14});
 /* socks everywhere */B.m('sock',1.02,.02,-.46,1.15,.5,0,0,{fabric:c[6]});B.m('sock',-1.18,.02,-.44,1.15,2.3,0,0,{fabric:c[3]});B.m('sock',1.17,.74,-.69,1.05,.2,PI/2,.15,{fabric:c[2]});
 plant(B,2.2,0,-1.6,1.3,c[6]);B.b('#c98a55',-2.3,.55,-1.75,.95,1.1,.55,{r:.03});for(let i=0;i<3;i++){B.b('#dba06a',-2.3,.24+i*.34,-1.47,.84,.29,.04,{r:.02});for(const s of[-1,1])B.ball('gold',-2.3+s*.2,.24+i*.34,-1.43,.026)}B.m('bunny',-2.4,1.1,-1.7,.75,.3,0,0,{fur:c[1],fur2:'#fff0dc'});B.m('sock',-2.02,.66,-1.42,1,.2,PI/2,.1,{fabric:c[4]});
 B.q&&B.at(-.2,.13,-1.15,1,0,0,0,()=>B.q('#241733',0,0,2.1,.3));
 B.build(g);
 const cu=[-1,1].map(s=>mover(g,.92+s*.46,2.39,WZ+.14,b=>cloth(b,c[1],0,0,0,.42,1.22,s,{f:4,band:c[3]})));
 const ey=mover(g,-.76,.125,-.86,b=>{for(const s of[-1,1]){b.el('#ffe95a',s*.062,0,.044,.05,{l:'E'});b.el('#1b1320',s*.062+.01,-.004,.017,.028,{l:'E'})}});
 const h=halo(g,'#ffb040',lx,ly+.27,lz+.1,.6,.42);beam(g,'#ffc79a',[[.45,.036,-.55],[1.35,.036,-.55],[.8,.036,.8],[-.4,.036,.8]],.28,.5);
 return t=>{cu.forEach((q,i)=>q.rotation.z=.02*sin(t*1.5+i));const b=t*.9%1;ey.scale.y=b>.9?.1:1;ey.position.x=-.76+.02*sin(t*1.7);h.material.opacity=.42-.03*sin(t*5)}};

const pan=(B,col,x,y,z,r,l,o={})=>B.at(x,y,z,1,o.ry||0,o.rx||0,o.rz||0,()=>{B.lathe(col,[[r*.8,0],[r*.86,.008],[r,r*(o.h||.35)],[r*1.05,r*(o.h||.35)+.008],[r*.96,r*(o.h||.35)+.006],[r*.8,.02],[.001,.018]],0,0,0,{n:20});B.rod(o.hc||'dark',[[r*.95,r*(o.h||.35)*.8,0],[r+l*.5,r*(o.h||.35)+.015,0],[r+l,r*(o.h||.35)+.02,0]],[.014,.018,.024])});
SETS.kitchen=(g,c)=>{L3.light({fog:null,sky:'#fff0d0',key:.84,fill:.5,sun:'#fff2d0',top:'#f4f8ff',bounce:'#e0b07c',from:[-3,5.6,4.4]});
 const B=bag(),wd=bl(c[2],'#ffffff',.12);B.tone=tone([[-.8,1.45,1.0,'#ffd98a',.3]],.35);wall(B,pale(c[3],.42),{skirt:0,cove:'#fff8ea'});checks(B,'#fff3dd',bl(c[6],'#ffffff',.2));
 /* tiles */B.at(0,0,WZ+.012,1,0,0,0,()=>{B.q('#cdd8dc',0,1.24,14,.8,{nx:28});for(let i=0;i<56;i++)for(let j=0;j<4;j++){const x=-5.5+i*.2,y=.94+j*.2,k=hs(i*7+j*3);B.q(k>.86?c[1]:k>.74?c[0]:'#ffffff',x,y,.182,.182)}});B.use('N',()=>B.b('#fff8ea',0,1.66,WZ+.03,14,.045,.05));
 const Z=-1.74,cc={wood:wd,wood2:'#d9a566'};for(const x of[-.075,.625])B.m('counter',x,0,Z,[.865,1,1],0,0,0,cc);for(const x of[-1.63,-2.44,2.16,2.97])B.m('counter',x,0,Z,1,0,0,0,cc);
 const kx=-.84;B.m('cooker',kx,0,Z+.02,1,0,0,0,{cream:'#fff6e6',dark:'#4a4460'});B.at(kx,.43,Z+.32,1,0,0,0,()=>B.q('#ff9a3c',0,0,.36,.15,{l:'E',top:'#8a3a30'}));
 /* extractor hood */const sq=(w,d,y,z)=>{const r=.03;return[[-w+r,-d],[w-r,-d],[w,-d+r],[w,d-r],[w-r,d],[-w+r,d],[-w,d-r],[-w,-d+r]].map(p=>[p[0],y,p[1]+z])};
 B.at(kx,1.72,Z,1,0,0,0,()=>{B.loft('#c9d3dd',[sq(.4,.28,0,.02),sq(.41,.29,.012,.02),sq(.41,.29,.1,.02),sq(.4,.28,.112,.02),sq(.17,.14,.4,-.1),sq(.16,.13,.42,-.1),sq(.155,.125,2.2,-.1)]);B.b('gold',0,.055,.31,.7,.03,.02);for(let i=0;i<3;i++)B.ball(['#e5483c','#ffd23f','#5fb554'][i],-.12+i*.12,.055,.33,.018,.018,.012)});
 /* fridge */const fx=1.36;B.m('fridge',fx,0,Z+.06,[.94,1,1],0,0,0,{sky:c[1]});B.at(fx,0,Z+.38,1,0,0,0,()=>{B.at(.08,1.0,0,1,0,0,.07,()=>{B.q('#fffdf4',0,0,.32,.36);B.st('#e5483c',arc(0,.03,.09,.1),.014);B.el('#3a3550',-.03,.06,.012);B.el('#3a3550',.04,.05,.012);B.st('#3a3550',arc(0,.02,.05,.04,PI,PI*2,8),.01);B.st('#4a80e0',[[0,-.07],[0,-.14]],.012);B.st('#4a80e0',[[-.08,-.08],[.08,-.11]],.012)});B.use('N',()=>{B.plate(c[3],star(0,0,.055),.06,1.19,.02,.03);B.plate('#5fb554',heart(0,0,.045),.2,1.43,.02,.03);B.plate('#4a80e0',arc(0,0,.045,.045,0,PI*1.85,11),-.04,1.5,.02,.03);B.plate('#f08a2c',moon(0,0,.055),.1,1.54,.02,.03);B.plate('#8d5ad0',star(0,0,.045,4,.5),.24,.72,.02,.03)})});
 B.b(c[3],fx+.14,1.8,Z+.02,.2,.25,.12,{ry:-.2});
 /* things on the counter */const T=.875;B.lathe('#fff6e6',[[.1,0],[.12,.02],[.13,.12],[.11,.18],[.12,.19]],.86,T,Z-.02,{n:16});for(let i=0;i<4;i++)B.rod(['#c58a52','#8f5f3a','#c58a52','#b9c3cf'][i],[[.83+i*.02,T+.1,Z-.02],[.76+i*.065,T+.42+.03*(i%2),Z-.04]],.013);B.ball('#c58a52',.76,T+.44,Z-.04,.035,.05,.018);B.ball('#b9c3cf',.955,T+.47,Z-.04,.03,.055,.03);
 B.lathe(c[6],[[.11,0],[.13,.015],[.145,.12],[.125,.2],[.06,.24],[.03,.25],[.035,.275],[.001,.285]],-.4+.98,T,Z+.05,{s:.9,n:18});
 B.lathe('#b9c3cf',[[.14,0],[.15,.01],[.15,.16],[.158,.17],[.15,.178]],kx+.18,.895,Z-.14,{n:18,s:.95});B.lathe('#d9e1e9',[[.15,.17],[.14,.2],[.03,.225],[.02,.24],[.035,.265],[.001,.275]],kx+.18,.895,Z-.14,{n:18,s:.95,rz:.06});
 pan(B,'#e5483c',kx-.17,.895,Z+.13,.135,.2,{h:.55,ry:2.6});B.lathe('#8fd94f',[[.12,.0],[.09,.012],[.001,.016]],kx-.17,.955,Z+.13,{n:14,w:.05});
 /* hanging pans */B.rod('#8b92a0',[[.38,2.36,-1.72],[.95,2.35,-1.72],[1.55,2.36,-1.72]],.016);for(const x of[.42,1.5])B.rod('#8b92a0',[[x,2.36,-1.72],[x,4,-1.72]],.008,{n:5});
 for(const x of[-1.38,-3.6])B.b('#d9a566',x-.75,1.95,WZ+.17,1.2,.05,.3);['#ffb3cf','#ffcf5c','#8fd3c8','#ff9b85'].forEach((k,i)=>{B.lathe(k,[[.09,0],[.1,.01],[.1,.2],[.07,.23]],-2.6+i*.25,1.975,WZ+.17,{n:14});B.lathe('#8f5f3a',[[.075,.23],[.08,.28],[.07,.285]],-2.6+i*.25,1.975,WZ+.17,{n:14})});plant(B,2.2,.875,Z,.85,c[0]);
 window_(B,2.45,1.95,.9,.6,{view:(B,E)=>{cloud(B,-.1,.1,.14,E);B.el('#8fd27c',.1,-.32,.5,.18,E)}});
 B.build(g);
 const hp=[[.55,.15,'#8a84a6'],[.9,.17,'#c9d3dd'],[1.24,.12,'#e0954f']].map(([x,r,k],i)=>mover(g,x,2.36,-1.7,b=>{b.rod('#8b92a0',[[0,.02,0],[0,-.05,.01]],.008);pan(b,k,0,-.24-r,-.02,r,.2,{ry:PI/2,rz:PI/2,h:.3})}));
 const te=mover(g,kx-.17,.95,Z+.13,b=>{const p=[];for(let i=0;i<=12;i++){const s=i/12;p.push([.05*sin(s*5.2)+.03*s,s*.4,.03*sin(s*4)])}b.rod('#9a6be0',p,p.map((_,i)=>.042*(1-i/15)),{n:10});for(let i=1;i<9;i++)b.ball('#ffb3dc',p[i][0]-.005,p[i][1],p[i][2]+.036*(1-i/15),.016*(1-i/16),.016*(1-i/16),.012,{v:5,n:8});b.ball('#fff',.12,.05,.06,.032);b.ball('ink',.125,.052,.088,.014,.014,.008,{v:5,n:8})});
 const stm=[0,1,2].map(i=>halo(g,'#ffffff',kx+.2,1.3,Z,.1,.3));
 return t=>{hp.forEach((q,i)=>q.rotation.z=.05*sin(t*2+i*1.3));te.rotation.z=.16*sin(t*2.8);te.scale.y=.85+.2*sin(t*2.1);te.rotation.y=.5*sin(t*1.3);stm.forEach((s,i)=>{const p=(t*.45+i/3)%1;s.position.set(kx+.2+.05*sin(t*3+i*2),1.12+p*.6,Z+.0);s.scale.setScalar(.7+p*1.4);s.material.opacity=.3*sin(p*PI)})}};

SETS.library=(g,c)=>{L3.light({fog:null,sky:'#3a2432',key:.7,fill:.42,sun:'#ffdca6',top:'#ffe6c4',bounce:'#a8643c',from:[-3,5,4.6]});
 const B=bag();B.tone=tone([[1.2,.9,1.7,'#ffb850',.4]],.5);wall(B,'#7a4a4e',{stripe:'#84525a',skirt:'#5a3428',cove:'#5a3428',ch:3.15});planks(B,'#a86a42');rug(B,0,.05,1.45,.85,bl(c[6],'#a03040',.45),'#f2d79a',bl(c[0],'#28406a',.4));
 const pal=[...c.map(k=>bl(k,'#30203a',.12)),'#c8453c','#3f7f74','#e0a83a','#4a62b0','#f0e2c0','#7a4a90'];
 const unit=(x,z,rz,sd,skip={})=>B.at(x,0,z,1,0,0,rz,()=>{B.m('shelf',0,0,0,1,0,0,0,{wood2:'#9c643c'});B.at(0,1.34,-.13,1,0,0,0,()=>B.q('#3c2230',0,0,1.12,2.5));
  B.use('N',()=>{for(let s=0;s<5;s++){const y=(s?.161+.49*s:.14);let q=-.53,i=0;const lim=skip[s]||[9,9];while(q<.5){const h0=hs(sd*31+s*7+i),w=.052+.05*h0,h=.27+.135*hs(sd*17+s*11+i*3);i++;if(q+w>.53)break;if(q+w>lim[0]&&q<lim[1]){q=lim[1];continue}const lean=hs(i*5+s+sd)>.93?-.13:0;const zz=.03+.02*hs(i);spine(B,pal[floor(hs(sd*13+s*5+i*1.7)*pal.length)],q+w/2+(lean?.02:0),y,zz,w-.004,h,.2,lean);if(h0>.35)B.at(q+w/2+(lean?.02:0),y,zz+.101,1,0,0,lean,()=>{B.q('#f6e0a0',0,h*.76,w*.72,.02);if(h0>.6)B.q('#f6e0a0',0,h*.2,w*.72,.035)});q+=w+(lean?.05:0)}}})});
 const Z=-1.86;unit(-1.22,Z,0,1,{2:[-.32,.53]});unit(0,Z,0,2);unit(1.235,Z+.02,-.045,3,{3:[-.1,.22]});unit(-2.46,Z,0,4);unit(2.62,Z,0,5);
 B.b('#c8453c',1.235-.02,2.74,Z,.42,.07,.24,{ry:.2});B.b('#3f7f74',1.22,2.81,Z,.36,.06,.22,{ry:-.15});plant(B,-1.25,2.7,Z,.8,c[3]);B.ball('#5cc3ec',.1,2.88,Z,.15);
 /* ladder */B.at(.62,0,-1.42,1,0,-.115,-.05,()=>{for(const s of[-1,1])B.b('#d99a58',s*.19,1.33,0,.055,2.66,.045,{r:.012});for(let i=0;i<8;i++)B.rod('#c58a52',[[-.2,.27+i*.31,0],[.2,.27+i*.31+.01*sin(i*3),0]],.02)});
 /* reading table */const tx=1.2,tz=-.82;B.lathe('#7a4630',[[.04,0],[.2,.012],[.19,.035],[.04,.07],[.05,.3],[.035,.55],[.28,.58],[.3,.6],[.295,.63]],tx,0,tz,{n:20});B.lathe('gold',[[.085,0],[.09,.015],[.05,.035],[.014,.05],[.014,.3]],tx+.1,.63,tz-.06,{n:14});B.lathe('#3f9f74',[[.17,0],[.175,.01],[.13,.09],[.05,.125],[.001,.13]],tx+.1,.89,tz-.06,{n:18,rz:.06});B.ball('#fff0b0',tx+.1,.89,tz-.06,.06,.05,.06,{l:'E'});
 B.at(tx-.1,.66,tz+.09,1,.2,-1.25,0,()=>{for(const s of[-1,1]){B.b('#c8453c',s*.095,0,-.012,.19,.25,.012,{ry:-s*.18});B.b('#fff8e4',s*.09,0,.004,.17,.225,.024,{ry:-s*.18})}});
 /* pile of books with a mug on top */let y=0;[[.42,.075,.3,.1],[.38,.06,.28,-.2],[.4,.085,.27,.25],[.33,.055,.25,-.05],[.3,.07,.22,.4]].forEach(([w,h,d,r],i)=>{B.b(pal[(i*3+7)%pal.length],-1.15+.02*sin(i*2),y+h/2,-.85,w,h,d,{ry:r,r:.01});B.b('#f6ead0',-1.15+.02*sin(i*2)+.012,y+h/2,-.85+.006,w-.02,h*.66,d+.004,{ry:r,r:.004,j:0});y+=h});B.lathe(c[2],[[.05,0],[.058,.01],[.06,.11],[.052,.112],[.045,.09]],-1.17,y,-.86,{n:14});B.rod(c[2],[[-1.11,y+.085,-.86],[-1.07,y+.08,-.86],[-1.07,y+.04,-.86],[-1.115,y+.03,-.86]],.01);
 B.build(g);
 const cat=mover(g,-1.08,1.142,Z+.1,b=>b.m('cat',0,0,0,.95,0,0,0,{fur:'#f0a050'}));
 const mouse=mover(g,1.215,1.64,Z+.08,b=>{b.ball('#b9b6c4',0,.06,0,.07,.06,.07);for(const s of[-1,1]){b.ball('#b9b6c4',s*.06,.125,0,.045,.045,.018);b.ball('#ffb3cf',s*.06,.125,.013,.028,.028,.012);b.ball('ink',s*.026,.08,.062,.011,.014,.008,{v:5,n:8})}b.ball('#ff86b6',0,.052,.075,.013)});
 const h=halo(g,'#ffb648',tx+.1,.86,tz+.05,.75,.7);for(let i=0;i<1;i++)halo(g,'#ff9c3c',.9,.037,-.3,1,.25,{rx:-PI/2});
 const du=[0,1,2,3,4].map(i=>halo(g,'#ffe6a0',0,0,0,.022,.8));
 return t=>{cat.scale.set(1,1+.05*sin(t*2.4),1);mouse.position.x=1.215+.03*sin(t*1.6);mouse.position.y=1.64-.075*ss(.55,.9,sin(t*1.8+2));h.material.opacity=.7-.05*sin(t*6);du.forEach((d,i)=>d.position.set(.65+.5*sin(t*.4+i*2.1),.95+.35*sin(t*.5+i*1.3)+i*.1,-.75+.1*i))}};

SETS.garage=(g,c)=>{L3.light({fog:null,sky:'#4b5a6a',key:.78,fill:.46,sun:'#ffeccb',top:'#dbe8ff',bounce:'#b0937a',from:[-2.6,5.4,4.6]});
 const B=bag(),w=bl(pale(c[0],.25),'#8b97a6',.4);B.tone=tone([[.95,2.1,1.9,'#ffc060',.16]],.5);
 wall(B,w,{skirt:0});B.at(0,0,WZ+.004,1,0,0,0,()=>{B.q(deep(w,.2),0,1.8,11,3.6,{nx:22,ny:8});B.hold(()=>{for(let r=0;r<13;r++)for(let i=0;i<18;i++){const t=.88+.2*hs(r*9+i);B.q(rgb(w).map(v=>v*t),-5.1+i*.6+(r%2)*.3,.14+r*.27,.57,.24)}})});
 B.at(0,0,0,1,0,-PI/2,0,()=>{B.q('#a7a4ad',0,-1.9,14,8.2,{nx:14,ny:9});B.st('#85828e',[[-3,.6],[-1.6,.35],[-1.1,-.2],[.2,-.35],[.9,-.9],[2.6,-1]],.016);B.st('#85828e',[[-1.1,-.2],[-1.3,-.9],[-.9,-1.6]],.012);B.fan('#4b4658',arc(.55,-.35,.34,.2,0,PI*1.92,18).map(([x,y],i)=>[x+.05*sin(i*2.1),y+.03*sin(i*3)]));B.el('#6d6a92',.5,-.3,.13,.06);B.el('#4b4658',1.02,-.2,.05,.03)});
 /* pegboard */const py=1.86;B.at(0,py,WZ+.05,1,0,0,0,()=>{B.q(bl('#e2b478',c[3],.2),0,0,3.1,1.12,{nx:12,ny:4});B.hold(()=>{for(let i=0;i<30;i++)for(let j=0;j<10;j++)B.el('#a87a48',-1.45+i*.1,-.45+j*.1,.011,.011,{n:5})});B.use('N',()=>{for(const s of[-1,1]){B.b('#8f5f3a',s*1.55,0,.02,.07,1.2,.06);B.b('#8f5f3a',0,s*.57,.02,3.16,.07,.06)}})});
 const ham=[[-.03,-.3],[.03,-.3],[.028,.12],[.13,.13],[.15,.18],[.12,.24],[-.06,.24],[-.17,.2],[-.16,.16],[-.028,.12]],spn=[[-.028,-.2],[.028,-.2],[.03,.12],[.08,.17],[.085,.25],[.035,.29],[.035,.21],[0,.18],[-.035,.21],[-.035,.29],[-.085,.25],[-.08,.17],[-.03,.12]],saw=[[-.36,-.02],[.3,-.09],[.3,.1],[-.36,.05]],shad=(p,x,y,rz=0,s=1.12)=>B.at(x,y,WZ+.062,s,0,0,rz,()=>B.fan('#8a5a34',p));
 B.use('N',()=>{const Zt=WZ+.1;B.plate('#c9d3dd',saw,-1.0,2.14,Zt,.02);B.plate('#e5483c',[[.0,-.12],[.2,-.13],[.24,.0],[.2,.13],[.02,.12]],-.76,2.145,Zt+.01,.05);for(let i=0;i<9;i++)B.b('#8b97a6',-1.33+i*.066,2.105-i*.0062,Zt,.03,.03,.016,{rz:PI/4,r:.004});
  B.plate('#58a7e8',ham.slice(0,3).concat([ham[9]]),.62,2.0,Zt,.05,{rz:.05});B.plate('#6a7484',[[.13,.13],[.15,.18],[.12,.24],[-.06,.24],[-.17,.2],[-.16,.16],[-.028,.12],[.028,.12]],.62,2.0,Zt+.01,.075,{rz:.05});
  shad(spn,.95,1.98);/* the spanner is gone, a fish hangs in its neighbour's place */
  B.plate('#ff9b6a',[[-.02,.25],[.06,.18],[.085,.06],[.055,-.08],[.02,-.14],[.09,-.25],[0,-.215],[-.09,-.25],[-.02,-.14],[-.075,-.05],[-.09,.08],[-.06,.19]],1.27,2.0,Zt,.05);B.ball('#fff',1.295,2.15,Zt+.025,.028,.028,.014);B.ball('ink',1.3,2.15,Zt+.04,.013,.013,.008,{v:5,n:8});B.rod('#fff3df',[[1.27,2.24,Zt+.01],[1.27,2.32,Zt-.02]],.007,{n:5});
  B.plate('#c9d3dd',spn,-1.3,1.72,Zt,.035,{rz:.06,s:.85});B.rod('gold',[[-1.02,1.88,Zt],[-1.02,1.74,Zt]],[.026,.03]);B.rod('#c9d3dd',[[-1.02,1.74,Zt],[-1.02,1.54,Zt]],.01);B.rod('#e5483c',[[-.86,1.88,Zt],[-.86,1.76,Zt]],[.026,.03]);B.rod('#c9d3dd',[[-.86,1.76,Zt],[-.86,1.6,Zt]],.01)});
 B.m('bench',0,0,-1.62,[1.12,1,1],0,0,0,{wood:'#c98f58'});const T=.885;
 B.m('vice',.98,T,-1.5,.95,-.25,0,0,{blue:'#4a80e0'});/* banana in the vice */B.at(.985,T+.2,-1.49,1,-.25,0,.25,()=>B.rod((i)=>i<1||i>7?'#7a5a2a':'#ffd93f',Array.from({length:10},(_,i)=>{const a=-.35+i/9*3.0;return[.17*cos(a),-.02+.17*sin(a),0]}).reverse(),[.012,.024,.036,.042,.044,.043,.038,.03,.018,.014],{n:7}));
 /* oil can, jar, paint */B.lathe('#e5483c',[[.075,0],[.085,.01],[.085,.11],[.05,.17],[.022,.19],[.02,.22]],.6,T,-1.52,{n:16});B.rod('gold',[[.6,T+.2,-1.52],[.61,T+.27,-1.51],[.7,T+.36,-1.5]],[.018,.014,.007]);B.rod('#e5483c',[[.525,T+.12,-1.52],[.46,T+.13,-1.52],[.47,T+.03,-1.52],[.52,T+.03,-1.52]],.011);
 [[-.35,c[1],.0],[.28,c[2],0],[.1,c[3],0]].forEach(([x,k],i)=>{B.lathe('#c9d3dd',[[.11,0],[.115,.01],[.115,.21],[.12,.22],[.11,.225]],x,.262,-1.58,{n:16});B.lathe(k,[[.117,.05],[.12,.06],[.12,.17],[.117,.18]],x,.262,-1.58,{n:16});B.lathe(k,[[.1,.222],[.09,.235],[.001,.236]],x,.262,-1.58,{n:14})});B.b('#d3a368',.75,.40,-1.6,.42,.27,.3,{r:.012,ry:.1});
 const ru={black:'#544e66'};B.m('tyre',-1.2,0,-.92,.86,0,0,0,ru);B.m('tyre',-1.17,.17,-.94,.86,.5,0,.02,ru);B.m('tyre',-1.24,.345,-.92,.86,1,0,-.02,ru);B.m('tyre',1.3,.31,-1.02,.86,0,PI/2-.16,0,ru);B.lathe('#c9d3dd',[[.17,0],[.19,.03],[.12,.06],[.06,.05],[.05,.08],[.001,.09]],1.3,.31,-.98,{n:18,rx:PI/2-.16});
 /* roller door, left half open */B.at(3.05,0,WZ+.06,1,0,0,0,()=>{B.q('#9fdcff',0,.3,2.0,.6,{l:'E',top:'#d9f3ff'});B.el('#8fd27c',.3,0,.9,.22,{l:'E'});B.use('N',()=>{for(let i=0;i<13;i++)B.b(i%2?'#dfe5ea':'#ccd5dc',0,.6+i*.17,.02,2.0,.165,.05,{r:.03});for(const s of[-1,1])B.b('#6a7484',s*1.03,1.4,.04,.1,2.8,.1)})});
 for(let i=0;i<2;i++)B.b('#8f5f3a',-2.5,1.0+i*.65,-1.9,1.1,.05,.35);[c[6],c[2],c[4]].forEach((k,i)=>B.lathe(k,[[.12,0],[.13,.01],[.13,.24],[.12,.25]],-2.85+i*.32,1.025,-1.9,{n:14}));B.b('#d3a368',-2.6,1.86,-1.9,.5,.34,.3);
 /* hanging light */B.on='N';B.rod('#3a3550',[[.95,2.62,-1.35],[.95,5,-1.35]],.009,{n:5});B.lathe(c[6],[[.27,0],[.275,.012],[.2,.1],[.07,.17],[.04,.22]],.95,2.42,-1.35,{n:20});B.on='O';B.ball('#fff3b8',.95,2.42,-1.35,.075,.075,.075,{l:'E'});
 B.build(g);
 const ix=-.74,inv=mover(g,ix,T,-1.5,b=>{b.m('invention',0,0,0,1.08,.18,0,0,{steel:'#d5dde6'});b.at(0,0,0,1.08,.18,0,0,()=>{for(const[x,r]of[[-.075,.052],[.07,.04]]){b.ball('#fff',x,.37,.12,r,r,.025);b.ball('ink',x+.012,.365,.143,.017,.017,.008,{v:5,n:8})}b.rod('#5c1826',[[-.07,.265,.122],[-.02,.25,.124],[.03,.262,.124],[.075,.245,.122]],.008,{n:5});b.rod('#5fb554',[[.12,.46,.05],[.2,.6,.05],[.27,.48,.0]],.009,{n:5});b.rod('#8b92a0',[[0,.46,0],[0,.6,0]],.012);b.plate('#e8b070',[[-.1,.0],[.1,.0],[.1,.13],[.05,.17],[-.05,.17],[-.1,.13]],-.02,.45,.045,.03);b.rod('#3a3550',[[-.14,.46,0],[-.16,.62,0]],.008,{n:5})})});
 const pr=mover(g,ix,T+.65,-1.5,b=>{b.ball('#e5483c',0,0,0,.03);for(const s of[-1,1])b.plate(c[3],[[0,-.012],[.08,-.035],[.2,-.03],[.2,.03],[.08,.035],[0,.012]],0,0,0,.014,{rx:PI/2+.3*s,rz:s>0?0:PI})});
 const bu=mover(g,ix-.175,T+.7,-1.47,b=>b.ball('#ff4a3a',0,0,0,.036,.036,.036,{l:'E'})),h=halo(g,'#ff5a3a',ix-.175,T+.7,-1.42,.3,.9);halo(g,'#ffd070',.95,2.36,-1.2,.75,.35);
 return t=>{const on=t*2.4%1<.5;h.visible=on;bu.scale.setScalar(on?1.15:.8);pr.rotation.y=t*9*(.6+.4*sin(t*2));inv.position.y=T+.012*abs(sin(t*9));inv.rotation.z=.025*sin(t*18)}};

SETS.stage=(g,c)=>{L3.light({fog:null,sky:'#1d1026',key:.86,fill:.36,sun:'#fff0cc',top:'#ffd9d0',bounce:'#a05a3c',from:[-1.6,6,4.6]});
 const R='#c9283c',R2='#a81e34',B=bag();B.tone=(x,y,z)=>{const d=sqrt(x*x+(z*1.1)**2),q=1.12-.62*ss(.7,3.3,d);return[q,q*.96,q*.9]};
 B.at(0,0,0,1,0,-PI/2,0,()=>{B.hold(()=>{for(let i=0;i<16;i++){const y=2.1-i*.24;B.q(rgb('#cf8f54').map(v=>v*(.84+.24*hs(i*3.7))),0,y-.12,14,.24,{nx:36})}});B.hold(()=>{for(let i=0;i<16;i++){const y=2.1-i*.24;B.q('#6e3f2c',0,y,14,.013,{nx:8});for(let j=0;j<4;j++)B.q('#6e3f2c',-3.2+j*2+hs(i+j)*1.4,y-.12,.012,.24)}})});
 B.tone=null;B.use('N',()=>{B.b('#8a5232',0,-.06,1.74,14,.12,.1,{r:.02});B.b('#5a2f2c',0,-.6,1.7,14,1,.1)});
 /* back curtain: one long folded sheet */B.use('N',()=>{const n=132,rows=5,Rr=[];for(let i=0;i<=rows;i++){const v=i/rows,r=[];for(let j=0;j<=n;j++){const u=j/n;r.push([-4.4+8.8*u,4.2-4.19*v,-1.98+(.055+.03*v)*sin(u*n*.95+.35*sin(v*3+j*.2))])}r.push([4.4,4.2-4.19*v,-2.2],[-4.4,4.2-4.19*v,-2.2]);Rr.push(r)}B.loft(R2,Rr,{sh:(i,j)=>{const x=-4.4+8.8*j/n,s=.5+.5*sin(j*.95+.35*sin(i/rows*3+j*.2));return(.5+.5*s)*(1.15-.5*ss(.5,3,abs(x)))*(1-.35*ss(2.2,4,4.2-4.19*i/rows))}})});
 for(const s of[-1,1]){const x=s*1.62;B.m('speaker',s*1.2,0,-.86,[.82,.86,.82],-s*.32,0,s*.012,{dark:'#4a4266',grey:'#a3abb8'});B.m('speaker',s*1.22,1.095,-.9,[.6,.42,.6],-s*.4,0,-s*.03,{dark:'#574e78',grey:'#a3abb8'});B.use('N',()=>cloth(B,R,x+s*.3,3.5,-1.3,1.5,3.5,s,{f:8,a:.075,tie:.58,rows:16,band:'gold'}));B.use('N',()=>cloth(B,R2,s*3.2,3.5,-1.1,1.6,3.5,s,{f:7,a:.08,tie:0,rows:5}))}
 /* top swags with gold fringe */B.use('N',()=>{for(let k=-3;k<=3;k++){const n=18,Rr=[],w=1.16,x0=k*1.08;for(let i=0;i<=9;i++){const v=i/9,r=[];for(let j=0;j<=n;j++){const u=j/n,sag=sin(u*PI);r.push([x0-w/2+w*u,3.75-(1.02+.36*sag)*v,-1.08+.075*sag*sin(v*21)+.05*sag+(k%2?.03:0)])}for(let j=n;j>=0;j-=3)r.push([x0-w/2+w*j/n,r[j][1],-1.2]);Rr.push(r)}B.loft(R,Rr,{cap:false,sh:(i,j)=>j>n?.5:.74+.26*sin(i/9*21)});B.rod('gold',Array.from({length:13},(_,j)=>{const u=j/12;return[x0-w/2+w*u,3.75-1.02-.36*sin(u*PI),-1.05+.05*sin(u*PI)+(k%2?.03:0)]}),.03,{n:7});B.lathe('gold',[[.045,0],[.055,.02],[.03,.12],[.045,.15],[.001,.18]],x0-w/2+.04,2.56,-1.0,{n:10})}});
 /* cardboard scenery on strings */B.use('N',()=>{const s1=[-.72,1.95],m1=[.74,1.98];B.plate('#ffe27a',star(0,0,.2,5,.5),s1[0],s1[1],-1.75,.03,{rz:.15});B.rod('#fff3df',[[s1[0],2.12,-1.75],[s1[0],4,-1.75]],.006,{n:5});B.plate('#fff0b8',moon(0,0,.24),m1[0],m1[1],-1.75,.03,{rz:-.2});B.rod('#fff3df',[[m1[0],2.18,-1.75],[m1[0],4,-1.75]],.006,{n:5})});
 /* footlights */for(let i=0;i<9;i++){const x=-2.4+i*.6;B.lathe('gold',[[.1,0],[.13,.02],[.12,.1],[.1,.105]],x,0,1.42,{n:14,s:[1,1,.6]});B.ball('#fff3b0',x,.1,1.36,.075,.06,.05,{l:'E'})}
 /* audience */B.use('A',()=>{const H='#1c1128',O={v:6,n:14};[-1.5,-.95,-.42,.12,.66,1.2,1.7,-2.05,2.2].forEach((x,i)=>{const y=-.22-.05*hs(i),q=.17;B.ball(H,x,y,2.4,q,q*1.05,q,O);B.ball(H,x,y-.36,2.4,.3,.22,.2,O);if(i===1){B.ball(H,x-.09,y+.24,2.4,.04,.12,.03,Object.assign({rz:.15},O));B.ball(H,x+.1,y+.23,2.4,.04,.12,.03,Object.assign({rz:-.3},O))}else if(i===2)B.ball(H,x,y+.2,2.4,.09,.08,.08,O);else if(i===4)for(const s of[-1,1])B.ball(H,x+s*.15,y+.12,2.4,.07,.07,.05,O);else if(i===5){B.b(H,x,y+.13,2.4,.46,.03,.3);B.b(H,x,y+.2,2.4,.26,.16,.24)}else if(i===3)for(let j=0;j<7;j++)B.ball(H,x+cos(j*.52)*.15,y+sin(j*.52)*.16,2.4,.06,.06,.05,O)})});
 const m=B.build(g);if(m.A)m.A.material=LIT;
 /* the hook that drags bad acts away */const hk=mover(g,-1.7,1.74,-.8,b=>{b.rod('#fff3df',[[-1.4,0,0],[-.4,.01,0],[.15,0,0],...arc(.15,.1,.1,.1,-PI/2,PI*.95,11).map(p=>[...p,0])],.026);for(let i=0;i<5;i++)b.rod('#e5483c',[[-.5+i*.14,.008,0],[-.45+i*.14,.008,0]],.0285)});
 /* spotlights */const sp=[[-2.3,'#fff0c0',.22],[2.3,'#ffd9e8',.18]].map(([x,k,o],i)=>{const n=20,P=[],C=[],I=[],q=rgb(k);for(let j=0;j<=n;j++){const a=j/n*PI*2;P.push(cos(a)*.1,0,sin(a)*.1,cos(a)*.85,-1,sin(a)*.85);C.push(...q,...q.map(v=>v*.12));if(j<n){const e=j*2;I.push(e,e+1,e+3,e,e+3,e+2)}}const a=keep(new THREE.BufferGeometry);a.setAttribute('position',new THREE.Float32BufferAttribute(P,3));a.setAttribute('color',new THREE.Float32BufferAttribute(C,3));a.setIndex(I);const u=new THREE.Mesh(a,glowMat(o));u.material.side=THREE.BackSide;u.position.set(x,4,-1.05);u.renderOrder=3;u.scale.set(1,4.7,1);g.add(u);return u});
 halo(g,'#fff0c0',0,.012,-.1,1.6,.75,{rx:-PI/2,sy:.75});const fl=halo(g,'#ffcf70',0,.1,1.45,2.6,.3,{sy:.12});
 return t=>{sp.forEach((s,i)=>{const d=i?-1:1;s.rotation.z=d*(.5+.05*sin(t*1.3+i));s.rotation.x=-.03});hk.position.x=-1.75+.5*ss(-.1,.9,sin(t*2.1));hk.rotation.z=.05*sin(t*6);fl.material.opacity=.3+.03*sin(t*9)}};
})();
