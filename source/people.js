/* People: one kit (out/person.glb), any look, any age, any job.
   L3.person(look,age,job) -> L3.rig object plus {root,age,job,look,size,height}
   look = {skin,hs:0-5,hc,shirt,pants,beard,moustache,fat:.85-1.35,cast}
   size = body scale against an adult (rig.lift distances are scaled by it too), height = top of the skull in metres */
(()=>{
const {mix,cl,ss}=L3,lin=[...Array(256)].map((_,i)=>{const v=i/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}),paints={};
/* proportions by age. S body, H head (absolute), l leg length, t torso length, a arms, w torso width, lw leg width, n neck, h hands, f feet, e eyes, k childish face */
const K=['S','H','l','t','a','w','lw','n','h','f','e','k'],AGES=[
[0,  .37,.74,.50,.92,.80,1.22,1.55,.30,1.12,1.05,1.05,1],
[2,  .47,.80,.62,.94,.84,1.12,1.18,.42,1.10,1.12,1.05,1],
[5,  .57,.85,.76,.95,.90,1.00,1.04,.55,1.08,1.14,1.04,.95],
[9,  .70,.90,.90,.96,.96,.91,.95,.70,1.06,1.14,1.03,.7],
[12, .79,.92,.98,.96,1.0,.86,.90,.85,1.07,1.16,1.02,.45],
[15, .905,.94,1.07,.98,1.05,.82,.84,1.12,1.10,1.17,1.0,.15],
[18, .97,.97,1.04,1,1.02,.92,.92,1.05,1.03,1.05,1,0],
[22, 1,1,1,1,1,1,1,1,1,1,1,0],
[40, 1,1,1,1,1,1.05,1.02,1,1,1,1,0],
[60, .97,1,.97,.99,1,1.10,1.02,.92,1.02,1,1,0],
[78, .92,1,.93,.95,1,1.08,.98,.80,1.04,1.02,1,0],
[100,.88,1,.90,.93,1,1.04,.94,.72,1.05,1.03,1,0]];
const body=age=>{let i=0;while(i<AGES.length-2&&age>AGES[i+1][0])i++;const a=AGES[i],b=AGES[i+1],q=cl((age-a[0])/(b[0]-a[0])),o={};K.forEach((k,j)=>o[k]=mix(a[j+1],b[j+1],q));return o};
/* jobs: jk jacket colour, coat replaces the shirt, hat 1 swaps hair for a short crop (bob and afro keep their sides), 3 is a tight helmet, 2 sits on top, tints for shared parts */
const JOB={athlete:{shorts:1,shoe:'#f7f3ea',pants:'#3a3550'},stunt:{jk:'#f08a2c',hat:3,pants:'#3a3550'},chef:{jk:'#fbfaf4',hat:1,pants:'#5a6478'},detective:{full:1,hat:1,shoe:'#6b4226'},musician:{jk:'#8d5ad0'},writer:{jk:'#3fa79a'},astronaut:{full:1,pants:'#f4f5f8',shoe:'#8b92a0',glove:'#f08a2c'},soldier:{jk:'#848f50',hat:1,pants:'#676f3e',shoe:'#6b4a2e'},inventor:{hat:2}};
const grey=(h,q)=>'#'+new THREE.Color(h).lerp(new THREE.Color('#ece9e6'),q).getHexString();
/* painted parts carry colour in rgb and shade in alpha; turn both into the numbers the engine shader expects, once */
const decode=g=>{if(g.userData.ao)return;const a=g.attributes.color,s=a.array,f=new Float32Array(a.count*3);for(let i=0;i<a.count;i++){const v=Math.pow(s[i*4+3]/255,.62);f[i*3]=v*lin[s[i*4]];f[i*3+1]=(v*.97+.02)*lin[s[i*4+1]];f[i*3+2]=(v*.94+.05)*lin[s[i*4+2]]}g.setAttribute('color',new THREE.BufferAttribute(f,3));g.userData.ao=1};
const paint=m=>{const k=''+m.skinning+m.morphTargets;if(!paints[k]){const c=paints[k]=m.clone();c.emissive.set(0);c.onBeforeCompile=m.onBeforeCompile}return paints[k]};
const NOSHADOW={mouth:1,pupils:1,eyes:1,lids:1,brows:1,collar:1,sole:1,glasses:1,tache:1,medal:1};
let bubGeo,bubMat;
const bubble=head=>{if(!bubGeo){bubGeo=new THREE.SphereBufferGeometry(.415,28,20);bubMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{},vertexShader:'varying vec3 n,v;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',fragmentShader:'varying vec3 n,v;void main(){float r=1.-max(dot(normalize(n),normalize(v)),0.);vec3 N=normalize(n);float s=smoothstep(.055,.035,abs(length(N.xy-vec2(.12,-.12))-.86))*smoothstep(.35,.6,dot(normalize(N.xy),normalize(vec2(-.75,.66)))*.5+.1);float d=smoothstep(.075,.055,length(N.xy-vec2(.42,.62)));float e=smoothstep(.77,.83,r);vec3 c=mix(vec3(.70,.90,1.),vec3(.16,.13,.27),e);gl_FragColor=vec4(mix(c,vec3(1.),max(s,d)*(1.-e)),max(mix(.10,.42,pow(r,2.5)),max(e*.95,max(s,d)*.85)));}'})}
 const m=new THREE.Mesh(bubGeo,bubMat);m.position.set(0,.02,.335);m.renderOrder=5;m.frustumCulled=false;head.add(m)};
L3.person=(look={},age=30,job='')=>{
 look=Object.assign({skin:'#e2a277',hs:0,hc:'#5b3524',shirt:'#e5533f',pants:'#3f5487',beard:false,moustache:false,fat:1,cast:false},look);
 const j=age>=21&&age<=62&&JOB[job]||{},on=j===JOB[job],b=body(age),hs=look.hs|0,baby=age<1.5,old=age>=60,fat=mix(1,look.fat,ss(1,14,age)*.7+.3);
 const hc=age>=48?grey(look.hc,age<60?(age-48)/12*.45:cl(.72+(age-60)/40)):look.hc,skin=look.skin;
 const hair=baby?'hair5':hs===5?(j.hat&&j.hat!==2?0:'hair5'):j.hat===2?(hs===1?'hair1':'crop'):j.hat?(hs===1||hs===2&&j.hat===1?'crop'+hs:'crop'):'hair'+hs;
 const show={head:skin,[j.jk||j.full?'palms':'hands']:j.glove||skin,eyes:0,pupils:0,lids:skin,brows:hc,mouth:'#ffffff'};
 if(hair)show[hair]=hc;
 const pants=on&&j.pants||look.pants,shoe=on&&j.shoe||'#e9b53a',shorts=j.shorts||age>=1.5&&age<=6;
 if(baby)Object.assign(show,{shirt:look.shirt,nappy:1,legs:skin,feet:skin});
 else{Object.assign(show,{shoe,sole:0});if(shorts)Object.assign(show,{shorts:pants,legs:skin});else show.pants=pants;
  if(j.jk)show.jacket=j.jk;else if(!j.full){show.shirt=look.shirt;show.collar=0}}
 if(on)show[job]=1;if(on&&job==='soldier'&&age>=38)show.medal=1;
 if(age>24&&look.beard)show.beard=hc;if(age>24&&look.moustache)show.tache=hc;
 if(old&&!(on&&job==='astronaut'))show.glasses='#4a80e0';if(look.cast)show.cast=1;
 /* copy, drop what is not worn, then colour */
 if(!L3.raw.person)throw Error('person.glb is not loaded yet: await L3.load() first');
 const m=THREE.SkeletonUtils.clone(L3.raw.person),B={},drop=[],keep=[];
 m.traverse(o=>{if(o.isBone)B[o.name]=o;if(o.isMesh)(o.name.slice(2)in show?keep:drop).push(o)});drop.forEach(o=>o.parent.remove(o));
 for(const o of keep){const n=o.name.slice(2),c=show[n],mt=o.material.name,pt=mt==='paint'||mt==='mouth';if(pt)decode(o.geometry);
  L3.dress(o,pt?{[mt]:'#ffffff'}:c?{[mt]:c}:{},n==='eyes'?0:undefined);if(pt)o.material=paint(o.material);if(NOSHADOW[n])o.castShadow=false;
  if(o.morphTargetInfluences){const d=o.morphTargetDictionary,f=o.morphTargetInfluences;f.fill(0);if('kid'in d){f[d.kid]=b.k;f[d.old]=ss(48,75,age);delete d.kid;delete d.old}}}
 /* proportions. Scale sits on leaf bones (nameD) and on head, hands, feet, so nothing passes a stretched scale down */
 const kid=ss(16,3,age),W=b.w*(1+(fat-1)*.85),belly=W*(1+(fat-1)*.45+ss(35,55,age)*.07+kid*.10),hw=mix(b.w,W,.75),lw=b.lw*(1+(fat-1)*.55),aw=b.a*(1+(fat-1)*.30),sc=(n,x,y,z)=>B[n].scale.set(x,y===undefined?x:y,z===undefined?x:z),pz=(n,v)=>{B[n].position.z=v};
 B.hips.position.y=.09*b.f+.67*b.l+.02;/* the hips node is the only one whose own y is up */sc('hipsD',hw,hw,b.t);pz('spine',.10*b.t);sc('spineD',belly,belly,b.t);pz('chest',.22*b.t);sc('chestD',W,mix(W,1,.3),b.t);pz('neck',.17*b.t);pz('head',.11*b.n);sc('head',b.H/b.S);
 for(const s of'LR'){const q=s==='L'?1:-1,ew=1+(b.a*(1+(fat-1)*.3)-b.a);
  B['arm'+s].position.x*=W;pz('arm'+s,B['arm'+s].position.z*b.t);sc('arm'+s+'D',aw);B['fore'+s].position.multiplyScalar(b.a);sc('fore'+s+'D',aw);B['hand'+s].position.multiplyScalar(b.a);sc('hand'+s,b.h*(ew+b.a)/2);
  B['leg'+s].position.x*=mix(1,hw,.8);sc('leg'+s+'D',lw,lw,b.l);pz('shin'+s,-.33*b.l);sc('shin'+s+'D',lw,lw,b.l);pz('foot'+s,-.34*b.l);sc('foot'+s,b.f);
  sc('eye'+s,b.e);sc('lid'+s,b.e);if(old)sc('brow'+s,1.12,1.15,1.35);else if(b.k)sc('brow'+s,mix(1,.72,b.k),1,mix(1,.72,b.k))}
 if(on&&job==='astronaut')bubble(B.head);
 const root=new THREE.Group,g=new THREE.Group;g.scale.setScalar(b.S);g.add(m);root.add(g);
 const r=L3.rig(m),height=b.S*(.09*b.f+.67*b.l+.02+.49*b.t+.11*b.n)+b.H*.505;
 /* arms hang down until an act says otherwise */
 r.set('armL',0,0,-.45);r.set('armR',0,0,.45);r.snap();r.face({close:.6,smile:1},1);
 return Object.assign(r,{root,age,job,look,size:b.S,height})};
})();
