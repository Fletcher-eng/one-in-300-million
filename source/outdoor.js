/* Outdoor sets. Owned by the outdoor worker.
   Each set is glued into a few big meshes with the colours baked into the points, so a whole set costs about a dozen draw calls. */
(()=>{
const T=THREE,{S,COL,SETS,ss,hs,light,raw,ramp}=L3,{sin,cos,PI,floor,abs,min,max,pow,hypot,sqrt}=Math;
const add={wall:'#ffd9a0',roof:'#c8553d',lit:'#ffe27a',door:'#3fa79a',brick:'#d08463',clay:'#d98a5a',awning:'#e5483c',box:'#9a6be0',boxcap:'#ffc933',cat:'#6a6184',pod:'#4a80e0',podtop:'#fbf0d8',hull:'#fff6e6',fin:'#ff6b5e',sock:'#ff86b6',sock2:'#8fd6f2',rock:'#a9a4b8',rose:'#ff86b6',cushion:'#ffb3cf',icing:'#fff3f6',cloth:'#cfe6ff',duck:'#fff6e0',duckwing:'#f0dcb4',lily:'#4fae5c',tyre:'#4a4658',hay:'#f0c64f',board:'#2f5d50',tent:'#8fa857',tent2:'#a9bf6c',ink2:'#4a5236',patch:'#ffb347',sack:'#d9bf8a',undies:'#fff6ee'};
for(const k in add)if(!COL[k])COL[k]=add[k];
const lin={},LC=h=>lin[h]||(lin[h]=new T.Color(h).convertSRGBToLinear()),mixc=(a,b,k)=>LC(a).clone().lerp(LC(b),k);
/* ---------- materials ---------- */
const RIM='float rr=pow(1.-max(dot(normalize(vViewPosition),normalize(normal)),0.),3.);gl_FragColor.rgb+=vec3(.55,.62,.6)*rr*.28*gl_FragColor.rgb;\n#include <dithering_fragment>';
const M={};
const toon=(lift=.06,rim=1)=>M['t'+lift+rim]||(M['t'+lift+rim]=(()=>{const m=new T.MeshToonMaterial({color:'#ffffff',vertexColors:true,gradientMap:ramp});m.customProgramCacheKey=()=>'od'+lift+rim;m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vColor*'+lift.toFixed(3)+';');if(rim)s.fragmentShader=s.fragmentShader.replace('#include <dithering_fragment>',RIM)};return m})());
const glowm=()=>M.glow||(M.glow=new T.MeshBasicMaterial({vertexColors:true}));
const skym=()=>M.sky||(M.sky=new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.BackSide,depthWrite:false}));
/* same outline as the engine, but it takes its tint from the points and fades into the haze */
const linem=(w=.0019)=>{const f=S.fog,k='l'+w+(f?f.color.getHexString()+f.near+f.far:'');return M[k]||(M[k]=new T.ShaderMaterial({side:T.BackSide,uniforms:{w:{value:w},fc:{value:f?f.color.clone():new T.Color},fa:{value:f?f.near:1e4},fb:{value:f?f.far:2e4}},vertexShader:'uniform float w;attribute vec3 color;varying vec3 vC;varying float vD;void main(){vC=color;vec4 m=modelViewMatrix*vec4(position,1.);vD=-m.z;m.xyz+=normalize(normalMatrix*normal)*w*clamp(-m.z,1.,9.);gl_Position=projectionMatrix*m;}',fragmentShader:'uniform vec3 fc;uniform float fa,fb;varying vec3 vC;varying float vD;void main(){vec3 c=mix(pow(vC,vec3(.4545)),vec3(.165,.086,.188),.8);gl_FragColor=vec4(mix(c,fc,smoothstep(fa,fb,vD)*.9),1.);}'}))};
/* ---------- gluing ---------- */
const BR=LC('#ffe07a').clone().multiplyScalar(1.9),ICE=LC('#ffeef2').clone().multiplyScalar(1.5),NOLINE={ink:1,mouth:1,teeth:1,ink2:1},PG={},V=new T.Vector3,N3=new T.Matrix3;
const pieces=n=>PG[n]||(PG[n]=(()=>{const o=[];if(!raw[n])throw Error('No model called '+n);raw[n].updateMatrixWorld(true);raw[n].traverse(m=>{if(!m.isMesh)return;const g=m.geometry,c=g.attributes.color,k=g.attributes.position.count,ao=new Float32Array(k),nn=new Float32Array(k*3),d=g.attributes.normal;for(let i=0;i<k;i++){if(!c)ao[i]=1;else if(g.userData.ao)ao[i]=c.getX(i);else{const t=c.array instanceof Uint16Array?65535:c.array instanceof Uint8Array?255:1;ao[i]=pow(c.getX(i)/t,.62)}const s=d.normalized&&d.array instanceof Int8Array?127:1;nn[i*3]=d.getX(i)/s;nn[i*3+1]=d.getY(i)/s;nn[i*3+2]=d.getZ(i)/s}o.push({n:m.material.name,p:g.attributes.position,d:new T.BufferAttribute(nn,3),i:g.index,ao})});return o})());
const mtx=(x=0,y=0,z=0,s=1,ry=0,rx=0,rz=0)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),Array.isArray(s)?new T.Vector3(...s):new T.Vector3(s,s,s));
const DONE={};
/* bat(key): collect things, then done() glues them. Same key = same result, so it is only glued once */
const bat=key=>{const L=[];let base=null;const mul=m=>base?base.clone().multiply(m):m;const B={
 at(...a){base=a.length?mtx(...a):null;return B},
 m(n,x,y,z,s,ry,rx,rz,cols={},line=1){const X=mul(mtx(x,y,z,s,ry,rx,rz));for(const q of pieces(n))L.push({p:q.p,d:q.d,i:q.i,ao:q.n==='lit'?null:q.ao,X,c:q.n==='lit'?BR:q.n==='icing'?ICE:LC(cols[q.n]||COL[q.n]||'#ff00ff'),l:line&&!NOLINE[q.n]});return B},
 g(geo,col,x,y,z,s,ry,rx,rz,line=1){L.push({p:geo.attributes.position,d:geo.attributes.normal,i:geo.index,X:mul(mtx(x,y,z,s,ry,rx,rz)),c:typeof col==='function'?null:LC(col),f:typeof col==='function'?col:null,l:line});return B},
 geo(){if(key&&DONE[key])return DONE[key];let nv=0,ni=0,nl=0;for(const q of L){nv+=q.p.count;ni+=q.i.count;if(q.l)nl+=q.i.count}const P=new Float32Array(nv*3),D=new Float32Array(nv*3),C=new Float32Array(nv*3),U=nv>65535?Uint32Array:Uint16Array,I=new U(ni),O=new U(nl);let v=0,a=0,b=0;
  for(const q of L){N3.getNormalMatrix(q.X);const flip=q.X.determinant()<0;for(let i=0;i<q.p.count;i++){const j=(v+i)*3;V.set(q.p.getX(i),q.p.getY(i),q.p.getZ(i));const c=q.f?q.f(V.x,V.y,V.z):q.c,o=q.ao?q.ao[i]:1;C[j]=c.r*o;C[j+1]=c.g*(o*.97+.02*(o<1));C[j+2]=c.b*(o*.94+.05*(o<1));if(!q.ao)C[j+1]=c.g,C[j+2]=c.b;V.applyMatrix4(q.X);P[j]=V.x;P[j+1]=V.y;P[j+2]=V.z;V.set(q.d.getX(i),q.d.getY(i),q.d.getZ(i)).applyMatrix3(N3).normalize();D[j]=V.x;D[j+1]=V.y;D[j+2]=V.z}
   for(let i=0;i<q.i.count;i+=3){const t=[q.i.getX(i),q.i.getX(i+(flip?2:1)),q.i.getX(i+(flip?1:2))];for(const e of t){I[a++]=v+e;if(q.l)O[b++]=v+e}}v+=q.p.count}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(D,3));g.setAttribute('color',new T.BufferAttribute(C,3));const h=new T.BufferGeometry;for(const k in g.attributes)h.setAttribute(k,g.attributes[k]);g.setIndex(new T.BufferAttribute(I,1));h.setIndex(new T.BufferAttribute(O,1));const r=[g,nl?h:null];if(key)DONE[key]=r;return r},
 done(par,o={}){const[g,h]=B.geo(),m=new T.Mesh(g,o.glow?glowm():toon(o.lift,o.rim===undefined?1:o.rim));m.castShadow=!!o.cast;m.receiveShadow=o.recv!==0&&!o.glow;m.frustumCulled=false;if(h&&o.line!==0){const l=new T.Mesh(h,linem(o.w));l.userData.line=1;l.frustumCulled=false;m.add(l)}par.add(m);return m},
 /* many copies in one call; put(i,o) as in L3.many. move(fn) sets them again each frame */
 inst(par,n,put,o={}){const m=new T.InstancedMesh(B.geo()[0],o.glow?glowm():toon(o.lift,o.rim===undefined?1:o.rim),n),h=new T.Object3D;m.frustumCulled=false;m.receiveShadow=!!o.recv;m.castShadow=!!o.cast;m.move=f=>{for(let i=0;i<n;i++){h.position.set(0,0,0);h.rotation.set(0,0,0);h.scale.set(1,1,1);f(i,h);h.updateMatrix();m.setMatrixAt(i,h.matrix)}m.instanceMatrix.needsUpdate=true};m.move(put);par.add(m);return m}};return B};
/* ---------- small shapes made in the viewer ---------- */
const G={},geo=(k,f)=>G[k]||(G[k]=f());
const withIndex=g=>{if(!g.index){const a=new Uint16Array(g.attributes.position.count);for(let i=0;i<a.length;i++)a[i]=i;g.setIndex(new T.BufferAttribute(a,1))}return g};
const rb=(w,h,d,r=.03)=>geo('rb'+[w,h,d,r],()=>{const g=new T.BoxBufferGeometry(1,1,1,3,3,3),p=g.attributes.position,n=g.attributes.normal,H=[w/2,h/2,d/2];for(let i=0;i<p.count;i++){const q=[p.getX(i),p.getY(i),p.getZ(i)].map((v,a)=>abs(v)>.3?Math.sign(v)*H[a]:Math.sign(v)*(H[a]-r)),e=q.map((v,a)=>max(-H[a]+r,min(H[a]-r,v))),u=q.map((v,a)=>v-e[a]),l=hypot(...u)||1;p.setXYZ(i,...e.map((v,a)=>v+u[a]/l*r));n.setXYZ(i,...u.map(v=>v/l))}return g});
const ball=(a=12,b=8)=>geo('b'+a+b,()=>new T.SphereBufferGeometry(1,a,b));
const lathe=(pts,seg=12)=>geo('l'+pts+seg,()=>{const g=new T.LatheBufferGeometry(pts.map(p=>new T.Vector2(max(p[0],.0001),p[1])),seg);g.computeVertexNormals();const p=g.attributes.position,n=g.attributes.normal,k=pts.length;for(let j=0;j<k;j++){const a=j,b=seg*k+j;n.setXYZ(b,n.getX(a),n.getY(a),n.getZ(a))}let s=0;for(let i=0;i<p.count;i++)s+=p.getX(i)*n.getX(i)+p.getZ(i)*n.getZ(i);if(s<0){for(let i=0;i<n.count;i++)n.setXYZ(i,-n.getX(i),-n.getY(i),-n.getZ(i));const I=g.index;for(let i=0;i<I.count;i+=3){const t=I.getX(i);I.setX(i,I.getX(i+1));I.setX(i+1,t)}}return g});
const stick=(r1,r2,h,seg=8)=>lathe([[0,0],[r1*.9,0],[r1,.02*h],[(r1+r2)/2*1.02,h*.5],[r2,h*.98],[r2*.8,h],[0,h]],seg);
const tubeAlong=(pts,r,n=20,s=5)=>new T.TubeBufferGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),n,r,s);
/* flat patch with a wobbly edge. inner..1 of the edge, so it can also be a ring */
const patch=(rx,rz,wob=.05,seed=1,inner=0,n=44)=>geo('p'+[rx,rz,wob,seed,inner],()=>{const P=[],I=[];for(let i=0;i<=n;i++){const a=i/n*2*PI,k=1+wob*(sin(a*3+seed*2)+.6*sin(a*5+seed*5)+.4*sin(a*8+seed));for(const q of[inner,1])P.push(cos(a)*rx*k*q,0,sin(a)*rz*k*q);if(i<n){const v=i*2;I.push(v,v+3,v+1,v,v+2,v+3)}}const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(P.map((v,i)=>i%3===1?1:0),3));g.setIndex(I);return g});
const noise=(x,z)=>sin(x*.9+sin(z*.7)*1.3)*.5+sin(z*1.7+x*.6)*.3+sin(x*3.1-z*2.3)*.2;
/* big ground. f(x,z) gives the height, c(x,z,y) the colour */
const land=(k,c,f=()=>0,R=42,nr=26,na=56)=>geo('g'+k,()=>{const P=[],C=[],I=[];for(let j=0;j<=nr;j++){const r=R*pow(j/nr,2.1);for(let i=0;i<=na;i++){const a=i/na*2*PI,x=cos(a)*r,z=sin(a)*r;P.push(x,f(x,z),z)}}for(let j=0;j<nr;j++)for(let i=0;i<na;i++){const v=j*(na+1)+i,w=v+na+1;I.push(v,v+1,w,w,v+1,w+1)}const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();g.userData.c=c;return g});
/* ---------- things most sets share ---------- */
const sky=(g,stops)=>{const q=geo('sky'+stops,()=>{const s=new T.SphereBufferGeometry(70,20,24),p=s.attributes.position,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const y=p.getY(i)/70;let k=0;while(k<stops.length-2&&y>stops[k+1][0])k++;const[a,b]=[stops[k],stops[k+1]],e=mixc(a[1],b[1],min(1,max(0,(y-a[0])/(b[0]-a[0]))));e.toArray(c,i*3)}s.setAttribute('color',new T.BufferAttribute(c,3));return s});const m=new T.Mesh(q,skym());m.frustumCulled=false;m.renderOrder=-9;g.add(m)};
const clouds=(g,o={})=>{const n=o.n||5,m=bat('cloud'+(o.col||'')).m('out_cloud',0,0,0,1,0,0,0,{cloud:o.col||'#ffffff'}).inst(g,n,()=>{},{lift:o.lift||.2,rim:0}),X=o.xs||[-8.5,-3.4,1.6,6.2,10.5,-12],put=t=>m.move((i,h)=>{const s=(o.s||1)*(1+hs(i)*.6);h.position.set((X[i]+t*(.16+.05*(i%2))+13)%26-13,(o.y||4.6)+hs(i+3)*2.2,-16-i%3*2);h.scale.set(s,s*.85,s)});put(0);return put};
const hills=(b,list,c1,c2)=>list.forEach(([x,z,rx,ry,rz],i)=>{const k=i%2?c1:c2,dk=mixc(k,'#2b5a6a',.22),lt=LC(k);b.g(ball(26,14),(X,Y)=>dk.clone().lerp(lt,ss(.05,.8,Y+.07*sin(X*9+i*2))),x,-ry*.34,z,[rx,ry,rz||5],hs(i)*3,0,0,0)});
const blade=()=>geo('blade',()=>{const g=new T.ConeBufferGeometry(.02,.15,3,1,true);g.translate(0,.07,0);return g});
const grass=(g,n,col,skip,o={})=>{const m=new T.InstancedMesh(blade(),toonI(),n),h=new T.Object3D;let k=0;const W=o.w||13,z0=o.z0===undefined?-6.5:o.z0,z1=o.z1===undefined?4.4:o.z1,c1=LC(col),c2=mixc(col,'#d8f27a',.35),c3=mixc(col,'#1f6b4a',.3),c=new T.Color;for(let i=0;k<n&&i<n*3;i++){const x=(hs(i)-.5)*W,z=z0+hs(i+.5)*(z1-z0);if(skip&&skip(x,z))continue;h.position.set(x,0,z);h.rotation.set((hs(i+7)-.5)*.7,hs(i)*6,(hs(i+9)-.5)*.7);h.scale.setScalar((.65+hs(i+3)*.95)*(o.s||1));h.updateMatrix();m.setMatrixAt(k,h.matrix);const u=hs(i+21);c.copy(u<.3?c2:u<.55?c3:c1);m.setColorAt(k,c);k++}m.count=k;m.receiveShadow=true;m.frustumCulled=false;g.add(m);return m};
const toonI=()=>M.ti||(M.ti=new T.MeshToonMaterial({color:'#ffffff',gradientMap:ramp}));
const PET=['#ff7ab8','#ffd93b','#ffffff','#b78af0'];
const flower=(b,x,z,c,s=1,y=0)=>{b.g(blade(),'#5a9a3c',x,y,z,[s*.5,s*.95,s*.5],0,0,0,0);for(let k=0;k<5;k++)b.g(ball(5,3),c,x+cos(k*1.257)*.038*s,y+.135*s,z+sin(k*1.257)*.038*s,[.031*s,.014*s,.031*s],0,0,0,0);b.g(ball(5,3),c==='#ffd93b'?'#e0702c':'#f2a52c',x,y+.147*s,z,.023*s,0,0,0,0)};
const flowers=(b,n,skip,o={})=>{for(let i=0,k=0;k<n&&i<n*4;i++){const x=(hs(i+70)-.5)*(o.w||8),z=-3.2+hs(i+90)*(o.d||5.6);if(skip&&skip(x,z))continue;flower(b,x,z,PET[i%4],1+hs(i)*.35);k++}};
const paint=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.lineJoin=x.lineCap='round';f(x,w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;return t},TX={};
const picture=(g,key,w,h,px,py,f,x,y,z,ry=0,rx=0,rz=0,basic)=>{const t=TX[key]||(TX[key]=paint(px,py,f)),m=new T.Mesh(geo('pl',()=>new T.PlaneBufferGeometry(1,1)),M['pic'+key]||(M['pic'+key]=new T.MeshToonMaterial({map:t,gradientMap:ramp,emissive:'#ffffff',emissiveMap:t,emissiveIntensity:basic||.08,side:T.DoubleSide})));m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.scale.set(w,h,1);m.receiveShadow=true;g.add(m);return m};
/* cloth flag fixed at its left edge */
const flag=(g,key,w,h,px,py,f,x,y,z,o={})=>{const t=TX[key]||(TX[key]=paint(px,py,(c,W,H)=>{f(c,W,H);c.strokeStyle='#2f1b35';c.lineWidth=H*.035;c.strokeRect(0,0,W,H)})),q=new T.PlaneBufferGeometry(w,h,14,6);q.translate(w/2,0,0);const m=new T.Mesh(q,M['fl'+key]||(M['fl'+key]=new T.MeshToonMaterial({map:t,gradientMap:ramp,side:T.DoubleSide,emissive:'#ffffff',emissiveMap:t,emissiveIntensity:.1}))),p=q.attributes.position,b=p.array.slice();m.position.set(x,y,z);m.rotation.y=o.ry||0;m.castShadow=true;m.frustumCulled=false;g.add(m);const go=t=>{for(let i=0;i<p.count;i++){const X=b[i*3]/w,Y=b[i*3+1];p.setXYZ(i,b[i*3]*(1-.06*X),Y-X*X*(o.sag===undefined?.1:o.sag)*h+sin(X*5-t*6)*.02*X*h*2,sin(X*7-t*7+Y*1.5)*.11*w*X*(o.amp||1))}p.needsUpdate=true;q.computeVertexNormals()};go(0);return go};
const bunting=(b,p,q,sag,n,cols=['#e5483c','#ffd23f','#4a80e0','#5fb554','#ff86b6'],s=.2)=>{const at=k=>[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k-sag*4*k*(1-k),p[2]+(q[2]-p[2])*k],tri=geo('tri',()=>{const g=new T.ConeBufferGeometry(.56,1,4,1);g.rotateY(PI/4);g.rotateX(PI);g.translate(0,-.5,0);g.scale(1,1,.12);return g});b.g(tubeAlong([0,.25,.5,.75,1].map(at),.012,16,4),'#fbf0d8',0,0,0,1,0,0,0,0);for(let i=0;i<n;i++)b.g(tri,cols[i%cols.length],...at((i+.5)/n),[s,s*1.25,s],0,-.25,sin(i*2.7)*.12,0)};
const fluff=(o={})=>bat('puff'+(o.col||'')).g(ball(8,6),o.col||'#ffffff',0,0,0);
const ANIM=(...f)=>t=>{for(const q of f)q&&q(t)};
const HL=[[-15,-20,6.5,5,5],[-9,-24,6.5,6,5],[-3,-20,6.5,4.6,5],[3,-24,6.5,5.6,5],[9,-20,6.5,5.2,5],[15,-24,6.5,6.4,5]];
const ground=(b,key,c1,c2,f)=>{const A=LC(c1),Bc=LC(c2);b.g(land(key,null,f),(x,y,z)=>A.clone().lerp(Bc,ss(-.25,.75,noise(x*.8,z*.8))),0,0,0,1,0,0,0,0)};
const COLS=c=>c&&c.length?c:['#7fb6f0','#ffb3cf','#8fd3c8','#ffcf5c','#b9a2ee','#a8d977','#ff9b85'];

/* ================================ park ================================ */
SETS.park=g=>{
 light({});sky(g,[[-.1,'#c9eef6'],[.02,'#bfe8f2'],[.16,'#8fd6f2'],[.6,'#6fc3ee']]);
 const off=(k=1)=>(x,z)=>(x/(2.6*k))**2+((z-.25)/(1.32*k))**2<1;
 const fl=bat('park.floor');ground(fl,'flat','#7abf48','#88c94e');fl.g(patch(2.58,1.3,.012,2),'#c9b07a',0,.006,.25,1,0,0,0,0).g(patch(2.5,1.24,.012,2),'#e2c68c',0,.010,.25,1,0,0,0,0);for(let i=0;i<9;i++)fl.g(patch(.09,.045,.1,i),'#d3b478',(hs(i)-.5)*4,.014,-.5+hs(i+4)*1.6,1,hs(i)*3,0,0,0);fl.done(g,{line:0,rim:0,lift:.05});
 const far=bat('park.far');hills(far,HL,'#79c566','#92d584');far.done(g,{line:0,recv:0,rim:0});
 const b=bat('park.near').m('tree',-2.5,0,-3.4,1.25,.4).m('tree',2.3,0,-4.6,1.45,2);
 for(const[x,z,s,r]of[[.2,-7.5,1.4,4],[-5,-7,1.6,1],[5.4,-7.8,1.6,3],[-8,-11,1.9,2],[8.5,-12,2,5]])b.m('out_tree',x,0,z,s,r);
 b.m('bench',-.1,0,-1.75,.96,.06).m('out_bush',1.75,0,-2.1,.85,.6).m('out_bush',-1.95,0,-2,.8,2.2).m('out_bush',3.4,0,-3,1.1,3);
 /* the kite nobody could get down */
 b.at(-1.38,2.55,-2.35,.42,.25,0,.5).g(geo('kite',()=>{const q=new T.OctahedronBufferGeometry(1,0);q.scale(.62,.85,.1);return withIndex(q)}),'#ff6b5e',0,0,0).g(rb(1.2,.05,.05,.02),'#fbf0d8',0,.0,.1,1,0,0,0,0).g(rb(.05,1.6,.05,.02),'#fbf0d8',0,0,.1,1,0,0,0,0).g(tubeAlong([[0,-.8,0],[.25,-1.1,.1],[-.05,-1.45,.15],[.2,-1.8,.1]],.022,14,4),'#fbf0d8');for(let i=0;i<3;i++)b.g(ball(6,4),['#ffd23f','#4a80e0','#ff86b6'][i],[.22,.0,.15][i],-1.12-i*.3,.12,[.13,.06,.05],0,0,.4);b.at();
 flowers(b,30,off(1.08));b.done(g,{cast:1});
 grass(g,1500,'#6fb944',off());
 return ANIM(clouds(g))};

/* ================================ street ================================ */
const sign=(txt,bg,fg,size=70)=>(c,w,h)=>{c.fillStyle='#2f1b35';c.fillRect(0,0,w,h);c.fillStyle=bg;c.fillRect(7,7,w-14,h-14);c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';c.font='900 '+size+'px "Arial Rounded MT Bold","Trebuchet MS",sans-serif';c.fillText(txt,w/2,h/2+4,w-34)};
SETS.street=(g,cols)=>{const c=COLS(cols);
 light({sky:'#ffd9b0',fog:'#ffdcb8',near:12,far:40,top:'#fff0dc',bounce:'#b99aa8',sun:'#ffe6b8',key:.78,fill:.47,from:[-2.9,4.9,6.3]});sky(g,[[-.1,'#ffe6c4'],[.03,'#ffdcb4'],[.14,'#ffc9b8'],[.3,'#b9c4f0'],[.7,'#8fb0ee']]);
 const fl=bat('street.floor');ground(fl,'low','#9ccb62','#a9d470',()=>-.045);
 fl.g(rb(34,.1,9.4,.03),'#d9cfd6',0,-.05,3.85,1,0,0,0,0).g(rb(34,.1,.16,.04),'#f4ecea',0,-.035,-.88,1,0,0,0,0).g(rb(34,.06,1.75,.01),'#6d6880',0,-.06,-1.83,1,0,0,0,0).g(rb(34,.13,1.4,.03),'#d9cfd6',0,-.045,-3.4,1,0,0,0,0).g(rb(34,.14,.14,.04),'#f4ecea',0,-.035,-2.72,1,0,0,0,0);
 for(let i=-9;i<10;i++){fl.g(rb(.018,.004,1.55,.002),'#bfb3bf',i*.85+.3,.001,-.02,1,0,0,0,0).g(rb(.6,.01,.07,.004),'#fff3d6',i*1.25+.2,-.028,-1.8,1,0,0,sin(i)*.0,0)}for(const z of[.76,2.2])fl.g(rb(34,.004,.018,.002),'#bfb3bf',0,.001,z,1,0,0,0,0);
 fl.g(patch(.3,.12,.1,3),'#57536a',-1.4,-.026,-1.95,1,0,0,0,0).g(patch(.13,.13,.0,1),'#a89db0',1.0,.004,.95,1,0,0,0,0).g(patch(.11,.11,.0,1),'#8f8598',1.0,.006,.95,1,0,0,0,0);fl.done(g,{line:0,rim:0});
 const far=bat('street.far'),sk=['#e8b3a8','#dba6b4','#f0c2a4','#cfa2bd'];for(let i=0;i<15;i++){const h=2.4+hs(i+2)*2.4,x=-13+i*1.9;far.g(rb(1.7,h,1,.08),sk[i%4],x,h/2,-13-i%3,1,0,0,(hs(i)-.5)*.08,0);if(i%2)far.g(geo('cone4',()=>{const q=new T.ConeBufferGeometry(1,1,4);q.rotateY(PI/4);return q}),'#b9809a',x,h+.4,-13-i%3,[1.25,.9,.8],0,0,(hs(i)-.5)*.08,0);for(let k=0;k<5;k++)if(hs(i*7+k)>.45)far.g(rb(.2,.28,.04,.01),'#ffe9a0',x-.45+(k%3)*.45,h-.6-floor(k/3)*.6,-12.46-i%3,1,0,0,0,0)}hills(far,[[-14,-22,8,5],[0,-24,9,5],[13,-22,8,5.5]],'#a9c98a','#b8d296');far.done(g,{line:0,recv:0,rim:0});
 const b=bat('street.near'+c.join()).m('out_house',-1.3,0,-3.75,1.12,.2,0,0,{wall:'#'+mixc(c[3],'#ffffff',.2).convertLinearToSRGB().getHexString(),door:c[2],roof:'#e06a50'}).m('out_shop',1.5,0,-5.1,1.0,-.1,0,0,{wall:c[1],door:'#4a80e0',awning:'#3fa79a'}).m('out_tower',3.75,0,-5.0,1.04,-.2,0,0,{wall:c[0],roof:'#7a5a9a'}).m('out_tower',-4.2,0,-5.2,.98,.25,0,0,{wall:c[2],roof:'#b0506a'}).m('out_shop',-6.6,0,-5.6,.95,.2,0,0,{wall:c[4],awning:'#f08a2c'}).m('out_shop',6.2,0,-5.4,1,-.25,0,0,{wall:c[5],awning:'#e5483c'});
 b.m('out_lamp',-1.36,0,-.72,1.03,0).m('out_post',2.05,0,-.78,1.0,-.3).m('out_stop',1.2,0,-.74,.97,-.12).m('out_post',-1.5,0,-2.95,.78,.3).m('out_wall',1.62,.0,-3.05,.95,-.02).m('out_cat',.78,.76,-3.05,.98,-.2).m('out_wall',4.1,0,-3.05,1,0).m('out_tree',-3.1,0,-3.4,.95,2).m('out_tree',3.1,0,-3.9,.9,1).m('out_bush',-2.45,0,-3.1,.55,1);
 b.done(g,{cast:1});
 picture(g,'shopsign',1.25,.27,460,100,sign('SOCKS & SOUP','#ffcf5c','#43264a',62),1.5-.06,1.5,-4.42,-.1,0,.02);picture(g,'half',.32,.2,160,100,sign('OPEN-ISH','#fff6e6','#c8402f',34),1.18,.66,-4.38,-.1,0,-.1);
 { const m=picture(g,'chalk',.95,2.5,190,500,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle='#eadfe2';c.fillRect(0,0,w,h);c.strokeStyle='#e0719c';c.fillStyle='#4f86d6';c.lineWidth=7;c.textAlign='center';c.textBaseline='middle';c.font='900 54px "Trebuchet MS",sans-serif';const q=(x,y,n,k=1)=>{c.beginPath();c.moveTo(x-40,y-39);c.lineTo(x+41,y-41);c.lineTo(x+39,y+40);c.lineTo(x-41,y+38);c.closePath();c.stroke();c.fillText(n,x,y+3)};q(95,452,'1');q(95,368,'2');q(52,284,'3');q(138,284,'4');q(95,200,'5');q(95,116,'9');c.beginPath();c.arc(95,42,30,0,7);c.stroke();for(const e of[84,106]){c.beginPath();c.arc(e,36,3,0,7);c.stroke()}c.beginPath();c.arc(95,42,16,.4,2.7);c.stroke()},-.75,.0075,2.2,0,-PI/2,.12);m.material.transparent=true;m.material.blending=T.MultiplyBlending;m.material.emissiveIntensity=.35;m.material.toneMapped=false}
 /* chimney smoke */
 const P=fluff().inst(g,7,()=>{},{lift:.3,rim:0});const smoke=t=>P.move((i,h)=>{const k=(t*.28+i/7)%1;h.position.set(-.58+k*.55+sin(k*6+i)*.08,3.5+k*1.25,-3.95);h.scale.setScalar((.08+.2*k)*ss(0,.12,k)*(1-ss(.75,1,k))+.0001)});
 return ANIM(clouds(g,{col:'#fff0e6',y:5}),smoke)};

/* ================================ arena ================================ */
SETS.arena=g=>{
 light({sky:'#7fc8f5',fog:'#c4e6f7',near:13,far:40,sun:'#fff6dc',key:.8,from:[-3,6,4.2]});sky(g,[[-.1,'#d6f0fb'],[.05,'#bfe6fa'],[.25,'#7cc6f6'],[.7,'#4f9fe6']]);
 const fl=bat('arena.floor');ground(fl,'flat','#6fbe4e','#80cb58');fl.g(rb(40,.1,8.6,.02),'#dd7350',0,-.045,3.1,1,0,0,0,0).g(rb(40,.1,.1,.03),'#fbf0d8',0,-.035,-1.2,1,0,0,0,0);for(const z of[-.62,.42,1.6,3])fl.g(rb(40,.004,.05,.002),'#fff3e4',0,.007,z,1,0,0,0,0);for(let i=0;i<26;i++)fl.g(patch(.1,.03,.2,i),i%2?'#c96342':'#e88763',(hs(i)-.5)*9,.007,-.9+hs(i+5)*3.6,1,0,0,0,0);
 for(let i=-6;i<7;i++)if(i%2)fl.g(rb(1.5,.006,2.7,.002),'#64b045',i*1.5,.004,-2.6,1,0,0,0,0);for(let i=0;i<4;i++)fl.g(rb(.05,.005,.98,.002),'#fff3e4',-1.75+i*.0,.007,-.1+i*1.1,1,0,0,0,0);fl.done(g,{line:0,rim:0});
 /* stand */
 const b=bat('arena.near');for(let i=0;i<3;i++)b.g(rb(9.7,.5+i*.5,.8,.04),['#7a86c8','#8f9ad8','#a5aee6'][i],0,(.5+i*.5)/2,-4.7-i*.75);b.g(rb(15.2,.62,.12,.04),'#3f5fb0',0,.31,-4.2).g(rb(15.3,.07,.18,.03),'#ffd23f',0,.64,-4.2).g(rb(9.9,2.4,.2,.05),'#6d78b8',0,1.2,-7);
 for(const s of[1,-1]){b.m('out_flood',s*2.15,-.75,-6.95,1.0,-s*.18)}
 for(const[x,z,q]of[[-6.3,-5.6,1.2],[6.2,-5.4,1.15]])b.m('out_tree',x,0,z,q,x);b.m('out_podium',0,0,-1.0,1.12,0);
 bunting(b,[-2.15,3.0,-6.4],[2.15,3.0,-6.4],.28,11);bunting(b,[2.15,3,-6.4],[6.4,3.0,-6.2],.35,9);bunting(b,[-6.4,3,-6.2],[-2.15,3,-6.4],.35,9);
 for(const s of[1,-1]){for(let i=0;i<3;i++)b.g(lathe([[0,0],[.13,0],[.13,.03],[.055,.05],[.02,.3],[0,.31]],8),i%2?'#ffd23f':'#f08a2c',s*(1.75+i*.55),0,-1.35)}
 b.done(g,{cast:1});
 /* crowd: four groups that jump at different moments */
 const SK=['#f2c29b','#c98a5c','#8a5638','#e2a277','#6b4630'],HA=['#5b3524','#262230','#e0a83c','#b5502c','#8d5ad0','#d8d2dc'],SH=['#e5483c','#ffd23f','#4a80e0','#5fb554','#ff86b6','#f08a2c','#8d5ad0','#fbf0d8'],F=[0,1,2,3].map(k=>bat('arena.fans'+k));let k=0;
 for(let r=0;r<3;r++)for(let i=0;i<13;i++){const x=(i-6)*.66+(r%2)*.33-.1+(hs(k)-.5)*.1,q=F[(i*3+r*2+(hs(k+3)>.6?1:0))%4];if(r===1&&i===8){/* one very calm duck */q.m('out_duck',x,.98,-5.3,1.75,0);k++;continue}q.at(x,.42+r*.5,-4.62-r*.75,1.02+hs(k)*.14,(hs(k+9)-.5)*.3,0,(hs(k+5)-.5)*.16);q.m('out_fan',0,0,0,1,0,0,0,{skin:SK[floor(hs(k+1)*5)],hair:HA[floor(hs(k+2)*6)],shirt:SH[(k*3+r)%8]});for(const s of[1,-1])q.g(ball(7,5),'#ffffff',s*.075,.665,.155,[.072,.08,.05],0,0,0,1).g(ball(5,4),'#1b1320',s*.07+(hs(k+13)-.5)*.05,.655+(hs(k+17)-.5)*.03,.2,.024,0,0,0,0);q.at();k++}
 const W=F.map((q,i)=>q.done(g,{recv:0}));
 const CF=['#e5483c','#ffd23f','#4a80e0','#5fb554','#ff86b6','#ffffff'].map(LC),cf=bat('confetti').g(rb(.075,.012,.05,.004),'#ffffff',0,0,0).inst(g,60,()=>{},{lift:.21/* own material: three r128 mixes up shared ones when only some copies have colours */,rim:0});for(let i=0;i<60;i++)cf.setColorAt(i,CF[i%6]);const snow=t=>cf.move((i,h)=>{if(i>38){h.position.set((hs(i)-.5)*6,.012,-.9+hs(i+5)*4.6);h.rotation.y=i;return}const k=(t*(.16+hs(i)*.1)+hs(i+11))%1;h.position.set((hs(i+3)-.5)*5.4+sin(t*2+i)*.15,3.6-k*3.6,-2.6+hs(i+7)*2.2);h.rotation.set(t*4+i,i,t*3+i*2)});snow(0);
 const mum=picture(g,'mum',.78,.42,260,140,sign('HI MUM','#ffffff','#e5483c',66),-1.0,2.18,-5.1,0,0,.08,.3);
 const jump=t=>W.forEach((m,i)=>{m.position.y=abs(sin(t*6.2+i*1.7))*.17;m.position.x=sin(t*3.1+i)*.03}),wave=t=>{mum.position.y=2.14+abs(sin(t*6.2))*.12;mum.rotation.z=sin(t*6.2)*.12};
 return ANIM(clouds(g,{y:5}),jump,wave,snow)};

/* ================================ moon ================================ */
SETS.moon=g=>{
 light({sky:'#2b1650',fog:'#4a2f78',near:14,far:46,top:'#b9a6ff',bounce:'#6a5a9a',sun:'#fff4dc',key:.95,fill:.42,from:[4.2,4.6,3.6]});sky(g,[[-.2,'#6a3f96'],[.02,'#57348a'],[.16,'#3a2168'],[.5,'#1f1142']]);
 const CR=[[-.6,-2.0,.5],[1.7,-2.9,.75],[-2.9,-1.4,.6],[2.6,-.9,.42],[-4.2,-4.5,1.2],[.4,-5.2,1.1],[4.6,-4.2,1.0],[-1.7,-7.5,1.4],[3.6,-8.5,1.5]];
 const H=(x,z)=>{let y=-(max(0,hypot(x,z)-3)**2)*.0105,n=noise(x*1.3,z*1.3)*.09*ss(1.7,3.4,hypot(x*.85,min(z*1.0,0)*1.1));for(const[a,b,r]of CR){const d=hypot(x-a,(z-b))/r;if(d<1.6)y+=r*.24*(ss(1.5,1.02,d)*ss(.7,1.02,d)*1.1-(1-ss(.3,.98,d))*.95)}return y+n};
 const fl=bat('moon.floor'),A=LC('#a7a0c0'),B2=LC('#8c84ab'),D=LC('#5f5685'),LT=LC('#cfc8e6');fl.g(geo('moonland',()=>{const P=[],I=[],nx=110,nz=84;for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const u=i/nx*2-1,v=j/nz,x=Math.sign(u)*pow(abs(u),1.7)*24,z=6-pow(v,1.6)*30;P.push(x,H(x,z),z)}for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const v=j*(nx+1)+i,w=v+nx+1;I.push(v,v+1,w,w,v+1,w+1)}const q=new T.BufferGeometry;q.setAttribute('position',new T.Float32BufferAttribute(P,3));q.setIndex(I);q.computeVertexNormals();return q}),(x,y,z)=>{let k=0,rm=0;for(const[a,b,r]of CR){const d=hypot(x-a,z-b)/r;k=max(k,1-ss(.6,.95,d));rm=max(rm,ss(.92,1.08,d)*(1-ss(1.15,1.45,d)))}return A.clone().lerp(B2,ss(-.2,.7,noise(x,z))).lerp(D,k*.9).lerp(LT,rm*.75)},0,0,0,1,0,0,0,0);
 for(const[x,z,q]of[[.62,2.15,.46],[-.95,2.95,.62],[1.25,.95,.24],[-1.15,1.25,.3],[2.6,1.7,.5],[-2.5,2.0,.45],[.2,3.6,.3]])fl.g(patch(1.16,.92,.05,q*9),'#cfc8e6',x,.008-(z>3?.01:0),z,q,0,0,0,0).g(patch(1,.76,.05,q*9),'#5f5685',x,.012-(z>3?.01:0),z,q,0,0,0,0).g(patch(.86,.56,.05,q*7),'#82799f',x+q*.04,.016-(z>3?.01:0),z+q*.12,q,0,0,0,0);
 for(let i=0;i<6;i++)for(const s of[0,1])fl.g(patch(.055,.1,.03,1),'#6b628f',-.5+(s?.1:-.1)-i*.07,.016,-.5-i*.3-s*.15,.9,.2,0,0,0);fl.done(g,{line:0,rim:0});
 /* our own planet: striped sweet with a ring */
 const pl=bat('moon.planet'),band=['#ff9f8a','#ffd9a0','#5cc8c0','#fff0c8','#ff86b6','#5cc8c0'].map(LC);pl.g(ball(44,60),(x,y)=>{const v=(y+1)*3.2+.28*sin(x*4+y*3)+6,i=floor(v);return band[(i+5)%6].clone().lerp(band[i%6],ss(0,.16,v-i))},0,0,0,1.55).g(ball(12,8),'#fff6e0',.52,.35,1.28,[.3,.17,.12],.4,0,0,0).g(ball(12,8),'#ff9f8a',-.55,-.45,1.3,[.22,.13,.1],-.4,0,0,0);for(const[r,w,c]of[[2.3,.2,'#ffd23f'],[2.72,.12,'#ff9b5e']])pl.g(geo('tor'+r,()=>{const q=new T.TorusBufferGeometry(r,w,6,56);q.rotateX(PI/2);q.scale(1,.16,1);return q}),c,0,0,0);
 const PL=pl.done(g,{recv:0});PL.position.set(2.05,3.35,-15);PL.rotation.set(.32,0,.3);PL.material=M.pl||(M.pl=Object.assign(toon(.17,1).clone(),{fog:false,onBeforeCompile:toon(.17,1).onBeforeCompile,customProgramCacheKey:()=>'odpl'}));
 const st=bat('star').g(geo('star4',()=>{const P=[0,0,.02],I=[];for(let i=0;i<8;i++){const a=i*PI/4,r=i%2?.32:1;P.push(cos(a)*r,sin(a)*r,0);I.push(0,i+1,(i+1)%8+1)}const q=new T.BufferGeometry;q.setAttribute('position',new T.Float32BufferAttribute(P,3));q.setIndex(I);q.computeVertexNormals();return q}),'#fff3c4',0,0,0).inst(g,110,()=>{},{glow:1});st.material=M.st||(M.st=new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide}));const tw=t=>st.move((i,h)=>{const u=hs(i)*2-1;h.position.set(u*17,.3+hs(i+40)*10,-24+hs(i+80)*3);h.scale.setScalar((i%9?.045+.05*hs(i+5):.2)*(1+.45*sin(t*3+i*2.1)));h.rotation.z=hs(i)*.5});
 const b=bat('moon.near').m('out_rocket',-1.42,H(-1.42,-2.4)-.02,-2.4,.82,.55,0,.05);for(const[x,z,s,r]of[[1.05,-1.75,.42,1],[2.5,-2.2,1.1,2],[-3.3,-2.6,1.2,4],[3.9,-3.4,1.5,.6],[-2.4,.7,.6,3],[2.35,.9,.7,1],[.55,-3.6,.8,3],[-5.2,-5.5,2.2,1],[1.9,2.9,.55,2],[-1.75,3.1,.5,5]])b.m('out_rock',x,H(x,z)-.03,z,s,r);
 b.g(stick(.024,.02,1.75,7),'#e9e4f4',1.2,0,-1.25,1,0,0,-.05).g(ball(8,6),'#ffd23f',1.287,1.77,-1.25,.045);b.done(g,{cast:1});
 const fg=flag(g,'cheese',.66,.44,300,200,(c,w,h)=>{c.fillStyle='#ff6b5e';c.fillRect(0,0,w,h);c.beginPath();c.moveTo(60,140);c.lineTo(235,140);c.lineTo(235,98);c.lineTo(150,52);c.closePath();c.fillStyle='#ffd23f';c.fill();c.lineWidth=9;c.strokeStyle='#2f1b35';c.stroke();c.fillStyle='#e09a20';for(const[x,y,r]of[[115,118,11],[165,95,14],[205,122,9]]){c.beginPath();c.arc(x,y,r,0,7);c.fill()}},1.27,1.48,-1.25,{ry:PI,sag:0,amp:.55});
 const so=bat('moon.sock').m('out_sock',0,-.1,0,1.15,0).done(g,{cast:1}),drift=t=>{so.position.set(-.66+sin(t*.8)*.06,2.12+sin(t*1.3)*.07,-.7);so.rotation.set(sin(t*.9)*.25,sin(t*.6)*.5,.45+sin(t*.8)*.4);PL.rotation.y=t*.12;tw(t)};
 return ANIM(fg,drift)};

/* ================================ wedding ================================ */
SETS.wedding=g=>{
 light({sky:'#ffc4c9',fog:'#ffd3c4',near:12,far:40,top:'#ffe9ee',bounce:'#b8a77f',sun:'#ffe0a8',key:.76,fill:.52,from:[.4,6.0,5.6]});sky(g,[[-.1,'#ffe9c4'],[.03,'#ffd7b4'],[.13,'#ffb7bd'],[.32,'#c9a4e6'],[.7,'#8f8fe0']]);
 const off=(x,z)=>abs(x)<.98&&z>-9||hypot(x,z)<1.0;
 const fl=bat('wed.floor');ground(fl,'flat','#8fc963','#a3d670');fl.g(rb(1.92,.03,16,.012),'#eadfe6',0,-.006,-.5,1,0,0,0,0).g(rb(1.78,.03,16,.012),'#eadbe2',0,0,-.5,1,0,0,0,0);for(let i=0;i<60;i++)fl.g(patch(.045,.03,.15,i%5),['#ff9ab8','#ffc2d2','#ff7a9c'][i%3],(hs(i)-.5)*2.6,.02,-5+hs(i+30)*8,1,hs(i)*6,0,0,0);for(let i=-16;i<16;i++)fl.g(rb(.05,.004,.05,.001),'#eccfda',i%2?.8:.72,.016,i*.25,1,PI/4,0,0,0).g(rb(.05,.004,.05,.001),'#eccfda',i%2?-.8:-.72,.016,i*.25,1,PI/4,0,0,0);fl.done(g,{line:0,rim:0});
 const far=bat('wed.far');hills(far,HL,'#a9cf86','#bcd996');far.done(g,{line:0,recv:0,rim:0});
 const b=bat('wed.near');for(const[x,z,s,r]of[[-3.6,-6.4,1.4,1],[3.9,-6.9,1.5,3],[-7,-9,1.8,2],[7.4,-9.5,1.8,4]])b.m('out_tree',x,0,z,s,r,0,0,{leaf:'#79c06a'});
 b.at(0,0,-.92,[1,.92,1]).m('out_arch',0,0,0,1);
 /* roses along the arch, thickest at the corners */
 const pt=[[-1.24,0],[-1.3,.7],[-1.27,1.4],[-1.05,2.05],[-.58,2.5],[0,2.65],[.58,2.5],[1.05,2.05],[1.27,1.4],[1.3,.7],[1.24,0]],cv=new T.CatmullRomCurve3(pt.map(p=>new T.Vector3(p[0],p[1],0))),RC=['#ff86b6','#fff3e6','#ff6f7d','#ffb347','#c9a0f0','#ffc2d8'];for(let i=0;i<40;i++){const u=i<30?.03+i/30*.95:[.28,.31,.34,.36,.5,.48,.64,.66,.69,.72][i-30],p=cv.getPoint(u),a=hs(i)*6;b.m('out_rose',p.x+cos(a)*.1,p.y+sin(a)*.09,.15+hs(i+3)*.05,.85+hs(i+8)*.75,(hs(i+2)-.5)*.9,(hs(i+4)-.5)*.8,hs(i)*6,{rose:RC[i%6]})}b.at();
 for(const s of[1,-1])for(const[z,k]of[[-2.35,.0],[-3.35,.1],[.1,1.15]])for(let i=0;i<(z>0?1:2+(z>-3));i++)b.m('out_chair',s*(1.42+k+i*.56),0,z,.95,-s*.5+(hs(i+z*3)-.5)*.2,0,0,{cushion:['#ffb3cf','#c9a0f0','#a8dcd4'][i]});
 /* cake with a bite missing, and the one who did it */
 b.m('out_cake',.86,0,-1.75,.96,-.1,0,0,{red:'#ff6474'}).m('out_duck',.72,0,-1.02,.95,.35,0,0,{beak:'#ff86b6'});for(const[x,y,z]of[[.95,.0,-.95],[.52,0,-.9],[1.02,.0,-.8]])b.g(ball(6,4),'#f6dfae',x,.02,z,.03);
 for(const s of[1,-1]){b.g(stick(.045,.035,2.95),'#c58a52',s*2.35,0,-3.9).g(ball(10,8),'#ffc933',s*2.35,2.98,-3.9,.08);b.m('out_bush',s*2.6,0,-4.5,1,s)}
 flowers(b,18,off);b.done(g,{cast:1});
 /* string lights */
 const w=bat('wed.wire'),gl=bat('wed.glow'),str=(p,q,sag,n)=>{const at=k=>[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k-sag*4*k*(1-k),p[2]+(q[2]-p[2])*k];w.g(tubeAlong([0,.25,.5,.75,1].map(at),.011,16,4),'#5a4468',0,0,0,1,0,0,0,0);for(let i=0;i<n;i++){const a=at((i+.5)/n);gl.g(ball(6,5),'#fff2b0',a[0],a[1]-.06,a[2],[.06,.075,.06],0,0,0,0)}};str([-2.35,2.95,-3.9],[2.35,2.95,-3.9],.24,13);str([-2.35,2.95,-3.9],[-6,3.2,-2.5],.3,9);str([2.35,2.95,-3.9],[6,3.2,-2.5],.3,9);w.done(g,{line:0});gl.done(g,{glow:1});
 const P=bat('petal').g(ball(5,3),'#ff9fc0',0,0,0,[.045,.012,.032]).inst(g,44,()=>{},{lift:.25}),fall=t=>P.move((i,h)=>{const k=(t*(.13+hs(i)*.08)+hs(i+11))%1;h.position.set((hs(i+3)-.5)*4.4+sin(t*1.6+i)*.22,3.1-k*3.1,-2.6+hs(i+7)*3.6);h.rotation.set(t*2+i,i,t*1.5+i*2);h.scale.setScalar(.8+hs(i)*.7)});
 return ANIM(clouds(g,{col:'#fff0ea'}),fall)};

/* ================================ lake ================================ */
const WM={},water=(g,c1,c2,hl,y)=>{const k=c1+c2+hl,u=WM[k]||(WM[k]=(()=>{const U={value:0},m=new T.MeshToonMaterial({color:'#ffffff',gradientMap:ramp});m.customProgramCacheKey=()=>'odwater';m.onBeforeCompile=s=>{s.uniforms.uT=U;s.uniforms.a1={value:LC(c1)};s.uniforms.a2={value:LC(c2)};s.uniforms.a3={value:LC(hl)};
 s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <fog_vertex>','#include <fog_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
 s.fragmentShader='uniform float uT;uniform vec3 a1,a2,a3;varying vec3 vW;\n'+s.fragmentShader.replace('#include <color_fragment>','vec2 q=vW.xz;float far_=smoothstep(3.,-10.,q.y);vec3 c=mix(a1,a2,far_);q.y*=1.6;q.x+=.35*sin(q.y*1.7+uT*.9);q.y+=.28*sin(q.x*1.5-uT*.7)+.14*sin(q.x*3.7+uT*1.2);float s1=sin(q.y*3.4+uT*.8),s2=sin(q.x*2.1+floor(q.y*3.4/6.2832+.25)*2.4-uT*.55);float b1=smoothstep(.80,.88,s1*(.62+.38*s2)),b2=smoothstep(.55,.62,sin(q.y*1.7-uT*.6+1.)*sin(q.x*.9+uT*.3));c=mix(c,a1*.82,b2*.5*(1.-far_*.6));c=mix(c,a3,b1*.85);diffuseColor.rgb*=c;')};return{U,m}})()),p=new T.Mesh(geo('wat',()=>new T.PlaneBufferGeometry(80,40).rotateX(-PI/2)),u.m);p.position.set(0,y,-8);p.receiveShadow=true;p.frustumCulled=false;g.add(p);return t=>{u.U.value=t}};
SETS.lake=g=>{const Y=-.2;
 light({sky:'#a8def0',fog:'#d8eef0',near:12,far:42,top:'#e6f6ff',bounce:'#6fa8b0',sun:'#ffeabf',key:.78,from:[-3.8,5,3.6]});sky(g,[[-.1,'#fff0d0'],[.03,'#ffe9c8'],[.12,'#cfeaf0'],[.3,'#8fd2f0'],[.7,'#62b4ea']]);
 const wv=water(g,'#3fa9cf','#8fd8e6','#e4fbff',Y);
 const far=bat('lake.far');hills(far,[[-15,-26,8,7],[-8,-29,7,9],[0,-28,8,6.6],[8,-29,7.5,8.6],[15,-26,8,7]],'#8cc48c','#a4d29a');far.g(ball(40,10),(x,y,z)=>mixc('#cfc07c','#86c45c',ss(.12,.35,y)),0,Y-.35,-13.5,[22,.95,3.6],0,0,0,0);far.done(g,{line:0,recv:0,rim:0});
 const b=bat('lake.near');for(const[x,z,s,r,n]of[[-5.4,-12,1.5,1,'tree'],[-3.9,-12.6,1.7,2,'pine'],[-2.7,-12.1,1.3,3,'pine'],[-1.2,-12.8,1.35,1,'tree'],[.75,-12.6,1.5,2,'pine'],[3.5,-12.9,1.3,4,'pine'],[4.0,-12.6,1.6,5,'tree'],[5.8,-12,1.7,1,'pine'],[7.2,-12.8,1.5,2,'tree'],[-7,-12.6,1.8,3,'pine'],[9.2,-12.4,1.7,3,'pine'],[-9.4,-12.6,1.5,3,'tree']])b.m('out_'+n,x,.18,z,s,r,0,0,{leaf:n==='pine'?'#4fa06a':'#7cc45e'});
 b.at(2.05,.2,-11.6,.62,-.25).m('out_house',0,0,0,1,0,0,0,{wall:'#ff9b85',roof:'#5a6fb0',door:'#ffd23f'}).at();
 b.m('out_jetty',0,0,0,1);
 /* reeds with fat brown tops */
 const reed=(x,z,n,s)=>{for(let i=0;i<n;i++){const a=x+(hs(i+x*9)-.5)*.6*s,c=z+(hs(i+z*7)-.5)*.35*s,h=(.75+hs(i+x)*.65)*s,l=(hs(i*3+x)-.5)*.35;b.at(a,Y-.05,c,1,hs(i)*6,0,l);if(i%3===0){b.g(stick(.012,.009,h*1.15,5),'#6da04a',0,0,0,1,0,0,0,0).g(lathe([[0,0],[.04,.03],[.045,.12],[.035,.2],[0,.23]],7),'#8a5a3c',0,h*1.05,0)}else b.g(geo('reedleaf',()=>{const q=new T.ConeBufferGeometry(.032,1,4,4,true);const p=q.attributes.position;for(let k=0;k<p.count;k++){const y=p.getY(k)+.5;p.setXYZ(k,p.getX(k)+y*y*.16,y,p.getZ(k)*.45)}q.computeVertexNormals();return q}),i%2?'#7fb84f':'#5f9f48',0,0,0,[1.2,h,1.2],0,0,0,0)}b.at()};
 reed(-2.35,-1.35,13,1.05);reed(-2.6,-2.2,14,1.3);reed(2.5,-1.7,15,1.2);reed(3.5,-3,12,1.4);reed(-3.8,-3.4,12,1.4);reed(2.15,1.5,9,.8);reed(-2.2,1.6,9,.85);
 for(const[x,z,s,r]of[[1.55,-1.35,1,1],[2.0,-2.4,1.1,3],[1.3,-3.5,.9,5],[-1.0,-1.3,.8,2],[-2.3,-1.0,1,4],[-.75,2.0,.9,2],[.85,2.3,1.05,5],[2.2,.4,.9,1]])b.m('out_lily',x,Y+.0,z,s,r,0,0,{pink:s>1?'#ff9ec4':'#fff0f6'});
 b.done(g,{cast:1});
 /* duck family, with a cousin who prefers to stay below */
 const D=[bat('lake.mum').m('out_duck',0,0,0,1.5).done(g,{cast:1})];for(let i=0;i<3;i++)D.push(bat('lake.kid').m('out_duck',0,0,0,.72,0,0,0,{duck:'#ffd84a',duckwing:'#f5bd2e'}).done(g,{cast:1}));
 D.push(bat('lake.snork').g(tubeAlong([[0,-.1,0],[0,.24,0],[-.01,.33,0],[.07,.37,.0]],.03,14,7),'#ff6b5e',0,0,0).g(lathe([[0,0],[.035,.01],[.045,.06],[.03,.07],[0,.05]],8),'#ffd23f',.06,.355,0,1,0,0,-1.2).g(ball(10,7),'#4a80e0',-.14,.0,.02,[.11,.055,.075]).g(ball(10,7),'#bfeaff',-.14,.01,.06,[.08,.04,.06]).done(g,{}));
 const rg=bat('lake.ring').g(geo('foam',()=>new T.TorusBufferGeometry(1,.05,4,22).rotateX(PI/2)),'#effcff',0,0,0,[1,.12,1]).inst(g,5,()=>{},{lift:.3}),X=[],swim=t=>{D.forEach((d,i)=>{const u=t*.16-i*.0,x=i>3?1.22+sin(t*.5)*.14:-1.14+sin(u)*.22-i*.4-(i?.12:0),z=i>3?-2.75:-2.75+sin(i*2.2)*.12;X[i]=[x,z];d.position.set(x,Y-.02+sin(t*2.6+i*1.3)*.022,z);if(i>3)d.scale.setScalar(1.35);d.rotation.set(sin(t*2.6+i)*.05,i>3?sin(t*.8)*.6:1.25+sin(t*1.1+i)*.1,0)});rg.move((i,h)=>{const s=(i===0?.36:i>3?.12:.2)*(1+.1*sin(t*3+i));h.position.set(X[i][0],Y+.012,X[i][1]);h.scale.set(s*1.35,1,s)})};
 return ANIM(clouds(g,{y:5}),wv,swim)};

/* ================================ ramp ================================ */
SETS.ramp=g=>{
 light({sky:'#8fd0f0',fog:'#ffe2b0',near:12,far:40,top:'#fff3dc',bounce:'#c98f5a',sun:'#ffedb8',key:.84,from:[-3.4,5.4,4.2]});sky(g,[[-.1,'#ffe9b8'],[.04,'#ffe0a6'],[.13,'#c9e6dc'],[.3,'#7fcdf0'],[.7,'#4fa8e6']]);
 const fl=bat('ramp.floor');ground(fl,'flat','#dba968','#cf9656');for(let i=0;i<26;i++)fl.g(patch(.1+hs(i)*.14,.04+hs(i+2)*.05,.12,i%6),i%2?'#c28748':'#e6bb80',(hs(i+6)-.5)*9,.006,-3+hs(i+12)*6.5,1,hs(i),0,0,0);for(const z of[-1.35,-1.62])fl.g(tubeAlong([[-8,0,z-.5],[-3,0,z],[0,0,z+.18],[4,0,z-.1],[9,0,z-.6]],.055,50,5),'#c98d54',0,.0,0,[1,.12,1],0,0,0,0);for(let i=0;i<22;i++)for(const q of[0,1]){const a=.25+i*.105,R=2.5+q*.17;fl.g(rb(.16,.004,.09,.002),'#b57d42',-2.35+sin(a)*R*1.15,.008,4.1-cos(a)*R*.9+q*.0,1,a+.9,0,0,0)}for(const[x,z]of[[1.0,2.5]]){fl.at(x,.012,z,1,.5);for(const q of[1,-1])fl.g(rb(.44,.012,.13,.006),'#f0b98a',0,0,0,1,q*PI/4,0,0,0);fl.g(rb(.13,.02,.13,.006),'#fff6e0',0,0,0,1,PI/4,0,0,0).at()}fl.done(g,{line:0,rim:0});
 const far=bat('ramp.far'),me=geo('mesa',()=>lathe([[0,0],[1.35,0],[1.1,.35],[1.02,.8],[.9,.86],[.86,1.4],[.78,1.5],[0,1.52]],14)),ma=['#e08a5c','#f0a878','#c9704e'].map(LC);for(const[x,z,s,h]of[[-9,-19,3,2.6],[-3.6,-22,2.2,3.6],[2.6,-23,3,2.5],[8.5,-20,2.6,3.4],[15,-22,3.6,2.8],[-15,-22,3.4,3]])far.g(me,(X,Y)=>ma[floor(Y*6+.6)%3],x,-.2,z,[s,h,s],x,0,0,0);hills(far,[[-10,-16,7,2.4],[4,-17,9,2.0],[14,-16,7,2.6]],'#e6b070','#eebd80');far.done(g,{line:0,recv:0,rim:0});
 const b=bat('ramp.near').m('out_ramp',-1.42,0,-2.55,1.02,-.16).m('out_hoop',.74,0,-3.0,1.0,-.3);
 for(const[x,z,n,c]of[[2.3,-2.1,3,0],[2.95,-2.5,2,1],[-3.2,-1.7,2,1],[1.75,-4.6,3,1],[-2.75,.9,1,0]])for(let i=0;i<n;i++)b.m('out_tyre',x+sin(i*4+x)*.05,i*.235,z,1,i*2+x,0,0,{tyre:(i+c)%2?'#5a5570':['#e5483c','#fbf0d8'][c]});
 b.m('out_hay',-2.65,0,-3.6,1.05,.3).m('out_hay',-3.6,0,-3.3,1.05,-.2).m('out_hay',-3.1,.53,-3.5,1.0,.1).m('out_hay',3.7,0,-3.3,1.1,-.4).m('out_hay',2.75,0,.7,.8,.7);
 b.m('out_score',-.98,.55,-5.2,1.05,.12).g(stick(.06,.055,.62),'#8f5f3a',-1.71,0,-5.1).g(stick(.06,.055,.62),'#8f5f3a',-.26,0,-5.3);
 for(const s of[1,-1]){b.g(stick(.045,.035,3.1),'#fbf0d8',s*2.55,0,-5.6).g(ball(8,6),'#e5483c',s*2.55,3.12,-5.6,.09)}bunting(b,[-2.55,3.05,-5.6],[2.55,3.05,-5.6],.22,13,['#e5483c','#fbf0d8','#ffd23f'],.22);bunting(b,[2.55,3.05,-5.6],[7.5,2.9,-5],.4,11,['#e5483c','#fbf0d8','#ffd23f'],.22);bunting(b,[-7.5,2.9,-5],[-2.55,3.05,-5.6],.4,11,['#e5483c','#fbf0d8','#ffd23f'],.22);
 for(let i=0;i<6;i++)b.g(lathe([[0,0],[.15,0],[.15,.035],[.07,.05],[.022,.36],[0,.37]],9),'#f08a2c',-1.95+i*.0+[0,.9,3.2,4.0,-.9,5][i],0,[-1.3,-1.45,-1.35,-1.2,-1.0,-1.6][i]);
 /* cactus who has seen everything */
 b.at(3.35,0,-4.7,1).g(lathe([[0,0],[.2,0],[.24,.5],[.22,1.3],[.12,1.55],[0,1.6]],10),'#5fae62',0,0,0).g(tubeAlong([[.15,.7,0],[.5,.72,0],[.55,1.15,0]],.1,10,8),'#5fae62',0,0,0).g(ball(8,6),'#5fae62',.55,1.17,0,.1).g(ball(8,6),'#ff86b6',0,1.62,0,.09).at();
 b.done(g,{cast:1});
 picture(g,'tally',1.76,1.06,528,318,(c,w,h)=>{c.fillStyle='#2f5d50';c.fillRect(0,0,w,h);c.strokeStyle=c.fillStyle='#fff6e0';c.lineWidth=9;c.beginPath();c.moveTo(205,18);c.lineTo(200,300);c.stroke();c.lineWidth=8;c.beginPath();c.arc(103,72,44,0,7);c.stroke();c.beginPath();c.arc(103,76,24,.2,2.95);c.stroke();for(const x of[87,119]){c.beginPath();c.arc(x,60,6,0,7);c.fill()}
  c.save();c.translate(365,72);c.rotate(-.35);c.fillStyle='#f0b98a';for(const r of[.0,PI/2]){c.save();c.rotate(r+PI/4);c.beginPath();c.moveTo(-50,-15);c.lineTo(50,-15);c.arc(50,0,15,-PI/2,PI/2);c.lineTo(-50,15);c.arc(-50,0,15,PI/2,-PI/2);c.fill();c.restore()}c.fillStyle='#fff6e0';c.fillRect(-12,-12,24,24);c.restore();
  const ty=(x,y,n)=>{for(let i=0;i<n;i++){c.beginPath();c.moveTo(x+i*15,y);c.lineTo(x+i*15-3,y+50);c.stroke()}if(n===4){c.beginPath();c.moveTo(x-12,y+42);c.lineTo(x+56,y+8);c.stroke()}};c.lineWidth=6;ty(85,165,2);for(let r=0;r<2;r++)for(let i=0;i<3;i++)ty(228+i*98,150+r*78,r===1&&i===2?3:4)},-.98,.55+1.84,-5.12,.12,0,0,.25);
 /* cartoon fire: three nested tongues per flame */
 const tongue=()=>lathe([[0,0],[.13,.03],[.2,.16],[.17,.32],[.07,.52],[0,.72]],8),fire=(c,s,z)=>{const m=bat('fire'+c).g(tongue(),c,0,0,0).inst(g,18,()=>{},{glow:1});return t=>m.move((i,h)=>{const a=i/18*2*PI,w=sin(t*13+i*2.3),v=sin(t*9.5+i*1.7);const rx=sin(a)*.83,cy=1.55+cos(a)*.83;h.position.set(.74+rx*cos(.3),cy-.06,-3+rx*sin(.3)+z);h.rotation.set(0,0,-sin(a)*.42+w*.14);const k=s*(.62+.12*hs(i)+(i%3?0:.14));h.scale.set(k*(1-.1*v),k*(1+.28*v+.12*w)*(cos(a)<-.6?.75:1),k*.5)})};
 const sm=fluff({col:'#8d8296'}).inst(g,6,()=>{},{lift:.1}),smk=t=>sm.move((i,h)=>{const k=(t*.35+i/6)%1;h.position.set(.74+sin(i*3)*.35+k*.35,2.75+k*1.1,-3.15);h.scale.setScalar(.15*ss(0,.25,k)*(1-ss(.55,1,k))+.0001)});
 return ANIM(clouds(g,{y:5.2,n:4}),fire('#e8402c',1.15,0),fire('#ff9a2e',.88,.07),fire('#ffe46a',.52,.14),smk)};

/* ================================ camp ================================ */
SETS.camp=g=>{
 light({sky:'#a9d8ea',fog:'#dce8c4',near:12,far:40,top:'#f0f6e6',bounce:'#a39a62',sun:'#fff0c4',key:.78,from:[-3.6,5.2,4.2]});sky(g,[[-.1,'#f2f0cc'],[.04,'#e6eecb'],[.16,'#b3dde6'],[.5,'#7cc0ea']]);
 const off=(x,z)=>(x/3.4)**2+((z+.6)/2.2)**2<1;
 const fl=bat('camp.floor');ground(fl,'flat','#a9bf62','#b9ca70');fl.g(patch(3.5,2.25,.03,4),'#c9ab6c',0,.005,-.6,1,0,0,0,0).g(patch(3.35,2.1,.03,4),'#dcc081',0,.009,-.6,1,0,0,0,0);for(let i=0;i<16;i++)fl.g(patch(.1,.045,.1,i%5),'#cdae6e',(hs(i)-.5)*5,.013,-1.9+hs(i+4)*2.6,1,hs(i)*2,0,0,0);fl.done(g,{line:0,rim:0});
 const far=bat('camp.far');hills(far,HL,'#94ae62','#a9bf74');far.done(g,{line:0,recv:0,rim:0});
 const b=bat('camp.near').m('out_tent',-1.38,0,-3.35,1.22,.3).m('out_tent',2.75,0,-3.9,1.25,-.35,0,0,{tent:'#7f9a5c',tent2:'#9db56c',patch:'#ff86b6'}).m('out_tent',-4.4,0,-4.4,1.25,.45,0,0,{tent:'#9aa860'});
 for(const[x,z,s,r]of[[-6.4,-8,1.7,1],[-4.8,-9.2,1.9,2],[-2.2,-9,1.6,4],[.2,-10,1.9,3],[5,-8.6,1.8,2],[6.8,-9.4,2,1],[8.6,-8.4,1.7,4]])b.m('out_pine',x,0,z,s,r,0,0,{leaf:'#6f9a55'});
 const wall=(x,z,n,h,ry)=>{b.at(x,0,z,1,ry);for(let r=0;r<h;r++)for(let i=0;i<n-r;i++)b.m('out_sack',(i-(n-r-1)/2)*.52,r*.165,hs(i+r)*.03,1,(hs(i*3+r)-.5)*.25,0,0,{sack:(i+r)%3?'#d9bf8a':'#cbae78'});b.at()};wall(-2.45,-1.35,3,3,.35);wall(2.75,-1.75,4,3,-.3);wall(-.15,-2.55,3,2,.05);
 b.m('out_crate',-2.35,0,.45,.9,.5).m('out_crate',3.2,0,-.6,1,-.3).m('out_crate',3.15,.57,-.62,.85,.2).m('out_crate',-3.0,0,-.2,1,.1);
 /* potatoes, the reason everybody is here */
 const po=(x,y,z,s,r)=>b.g(ball(9,7),'#e0b878',x,y,z,[.085*s,.062*s,.065*s],r,0,r*.3);for(let i=0;i<9;i++)po(-2.35+(hs(i)-.5)*.36,.53+hs(i+2)*.07,.45+(hs(i+4)-.5)*.34,1.1,i);po(-2.0,.06,.85,1.1,1);po(-1.75,.05,-.75,1,2);
 /* flag pole */
 b.g(stick(.045,.032,3.0),'#fbf0d8',1.62,0,-3.0).g(ball(10,8),'#ffc933',1.62,3.03,-3.0,.07).g(lathe([[0,0],[.2,0],[.17,.1],[.06,.13],[0,.13]],10),'#b9b6c4',1.62,0,-3);
 /* washing line */
 b.g(stick(.05,.04,2.85),'#8f5f3a',-2.95,0,-4.25,1,0,0,.04).g(stick(.05,.04,2.85),'#8f5f3a',.25,0,-4.25,1,0,0,-.05).g(tubeAlong([[-3.05,2.75,-4.25],[-2.0,2.62,-4.25],[-1.35,2.57,-4.25],[-.6,2.62,-4.25],[.38,2.75,-4.25]],.013,20,4),'#fbf0d8',0,0,0,1,0,0,0,0);
 flowers(b,12,off);b.done(g,{cast:1});
 const w=bat('camp.wash').m('out_pants',0,-.66,0,1.12);for(const s of[1,-1])w.g(rb(.045,.15,.05,.015),'#ffc933',s*.37,.0,.02);const PA=w.done(g,{cast:1});PA.position.set(-1.35,2.6,-4.2);
 const so=bat('camp.socks');for(const[x,c]of[[-.25,'#e5483c'],[-2.45,'#4a80e0'],[-.55,'#e5483c']])so.m('out_sock',x,2.27,-4.22,.95,0,0,0,{sock:c,sock2:'#fbf0d8'});so.done(g,{});
 grass(g,1000,'#93ad4e',off);
 const fg=flag(g,'potato',1.12,.74,420,280,(c,w,h)=>{c.fillStyle='#ffd23f';c.fillRect(0,0,w,h);c.strokeStyle='#2f1b35';c.lineWidth=11;c.fillStyle='#c98f54';c.beginPath();c.moveTo(120,150);c.bezierCurveTo(100,70,190,45,240,68);c.bezierCurveTo(320,70,335,150,300,195);c.bezierCurveTo(265,245,150,240,120,150);c.fill();c.stroke();for(const x of[185,245]){c.fillStyle='#fff';c.beginPath();c.ellipse(x,125,25,29,0,0,7);c.fill();c.lineWidth=7;c.stroke();c.fillStyle='#1b1320';c.beginPath();c.arc(x+6,130,9,0,7);c.fill()}c.lineWidth=8;c.beginPath();c.arc(215,170,28,.25,2.9);c.stroke();c.fillStyle='#a06c3a';for(const[x,y]of[[140,130],[290,165],[270,90],[165,200]]){c.beginPath();c.arc(x,y,6,0,7);c.fill()}},1.6,2.5,-3.0,{ry:PI,sag:.08});
 const blow=t=>{PA.rotation.set(sin(t*2.3)*.2+.06,sin(t*1.4)*.1,sin(t*2.9)*.04)};
 return ANIM(clouds(g,{col:'#fffdf2'}),fg,blow)};
})();
