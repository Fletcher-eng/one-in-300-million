/* Everything that happens inside the 3D race against other players. The game (game.html) does the tunnel, the swarm and my own swimming;
   this file adds the rivals, capsules, thrown items, hunter mode and the shared egg fight. All positions: s along the tunnel, x and y from its middle. */
import {ghostAt} from './ghost.js';
import {SPEED,ITEMS,HUNTER,EGGFIGHT,RACE,COLORS,CSSCOLORS,nameOf,followAt,pace} from './rules.js';
import {makeTrack,START,STOP,EGG,FORK,layer,reach} from './track.js';
import {Bots} from './bots.js';

/* ---------- models and shaders, built once per page and only in the scene during a race ---------- */
let rcKit=null,rcLive=null;
function rcBuild(G){
 const {THREE,scene,mat,blobs,add}=G,glow={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending},soft={transparent:true,depthWrite:false};
 /* flat cards: at (x,y,z,size) and c (four numbers the shader explains) */
 const cards=(N,vs,fs,p)=>{const g=new THREE.InstancedBufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
  const at=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4),c=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4);for(const a of[at,c])a.setUsage(THREE.DynamicDrawUsage);g.setAttribute('at',at);g.setAttribute('c',c);g.instanceCount=0;
  const m=add(g,mat(vs,fs,{p}));Object.assign(m,{N,at,c,n:0,put(x,y,z,r,a,b,d,e){if(this.n>=N)return;const i=this.n++;at.setXYZW(i,x,y,z,r);c.setXYZW(i,a,b,d,e)},flush(){g.instanceCount=this.n;m.visible=this.n>0;this.n=0;at.needsUpdate=c.needsUpdate=true}});return m};
 const spark=cards(90,`attribute vec4 at,c;varying vec2 u;varying vec4 k;void main(){u=position.xy;k=c;vec4 m=viewMatrix*vec4(at.xyz,1.);float d=length(m.xyz),q=1.-min(at.w*.7,d*.5)/d;m.xyz*=q;k.a*=exp(-d*d*.00012)*smoothstep(1.,5.,d);m.xy+=position.xy*at.w*q;gl_Position=projectionMatrix*m;}`,
  `varying vec2 u;varying vec4 k;void main(){float d=1.-length(u);if(d<=0.)discard;gl_FragColor=vec4(k.rgb+vec3(.5)*pow(d,6.),(d*d*.55+pow(d,7.))*k.a);}`,glow);
 /* landing ring. c: progress 0..1, aimed at me, fade, kind (0 mucus, 1 acid) */
 const ring=cards(8,`attribute vec4 at,c;varying vec2 u;varying vec4 k;void main(){u=position.xy*1.3;k=c;gl_Position=projectionMatrix*viewMatrix*vec4(at.xyz+vec3(position.xy*at.w*1.3,0.),1.);}`,
  `varying vec2 u;varying vec4 k;void main(){float a=atan(u.y,u.x),wb=(ns(vec3(cos(a)*2.,sin(a)*2.,T*1.6))-.5)*.12,r=length(u)+wb;vec3 cold=mix(vec3(.86,.94,.74),vec3(.72,.95,.16),k.w),hot=mix(vec3(1.35,.46,.26),vec3(1.3,1.1,.10),k.w*.7),col=mix(cold,hot,k.y);
  float w=mix(.035,.06,k.y),line=smoothstep(w,w*.35,abs(r-1.)),dark=smoothstep(w*3.4,w,abs(r-1.))*.55;float run=smoothstep(.05,.02,abs(r-(1.-k.x)*.96))*.8;float dash=smoothstep(.42,.5,abs(fract(a*1.2732+T*.35)-.5))*smoothstep(.16,.13,abs(r-.84))*k.y;
  float fill=smoothstep(1.,.2,r)*(.05+.16*k.x*k.y);float al=max(max(line,run),max(dash,fill));vec3 o=mix(vec3(.03,.01,.01),col*(1.05+.35*k.y*sin(T*22.)),clamp((line+run+dash+fill*2.)/(line+run+dash+fill*2.+dark+.001),0.,1.));gl_FragColor=vec4(o,clamp(max(al,dark),0.,1.)*k.z);}`,Object.assign({depthTest:false},soft));
 ring.renderOrder=5;
 /* item capsules: a soap thin living skin around drifting nuclei. A.z: 1 when I can take it, less when my hands are full */
 const caps=blobs(12,9,undefined,`varying vec3 w,n,vn,ob;varying vec4 a;varying float h;void main(){vec3 N=normalize(n),v=normalize(cameraPosition-w);float z=length(cameraPosition-w),r=1.-max(dot(N,v),0.);vec2 u=normalize(vn).xy;
  float th=ns(ob*1.6+vec3(0.,T*.5,a.y));vec3 film=.6+.4*cos(6.283*(th*1.2+r*.8+vec3(0.,.30,.55)));float k=0.,rm=0.;for(int i=0;i<3;i++){float q=a.y+float(i)*2.1+T*1.1,d=length(u-vec2(cos(q),sin(q*1.13))*.34)+(ns(ob*3.)-.5)*.10;k=max(k,smoothstep(.27,.08,d));rm+=smoothstep(.07,.0,abs(d-.24));}
  vec3 L=normalize(v+vec3(-.35,.9,.1));float sp=pow(max(dot(N,L),0.),70.)+.35*pow(max(dot(N,normalize(v+vec3(.5,-.8,0.))),0.),30.);
  vec3 c=mix(vec3(.62,.80,1.),film*vec3(1.,.85,1.),.6)*(.14+2.3*pow(r,1.6))+vec3(1.,.50,.72)*k*(1.05+.35*sin(T*4.+a.y))+vec3(1.,.8,.9)*rm*.25+sp;float al=clamp(.14+pow(r,1.4)*1.05+k*.72+sp,0.,1.)*mix(.32,1.,a.z);gl_FragColor=vec4(mix(Fog,c,exp(-z*z*.00010)),al*smoothstep(1.5,5.,z));}`,soft);
 /* wet blobs: mucus (A.z 0) and acid (A.z 1) on their way, and splats */
 const goo=blobs(44,7,undefined,`varying vec3 w,n,vn,ob;varying vec4 a;varying float h;void main(){vec3 v=normalize(cameraPosition-w),N=bump(normalize(n),nd(ob+vec3(0.,T*.8,a.y),1.1,.5),.35);float f=1.-max(dot(N,v),0.),z=length(cameraPosition-w);vec3 b=mix(vec3(.66,.72,.50),vec3(.50,.80,.05),a.z);
  float q=ns(ob*1.7+vec3(0.,T*.3,a.y)),df=dot(N,normalize(vec3(-.35,.85,.4)))*.5+.5;vec3 c=mix(b*.30,b*1.05,df*df)*(.7+.5*q)+mix(vec3(.95,1.,.80),vec3(.85,1.,.25),a.z)*pow(f,2.4)*.6+vec3(1.,1.,.94)*(pow(max(dot(N,normalize(v+vec3(-.4,1.1,.1))),0.),60.)*.9+pow(max(dot(N,normalize(v+vec3(.7,.3,0.))),0.),24.)*.14);c*=.35+.65*min(Li,1.)+.3*a.z;gl_FragColor=vec4(mix(Fog,c,exp(-z*z*.00014)),1.);}`);
 /* burning cloud: many soft rolling puffs. A.w: fade */
 const cloud=blobs(36,7,undefined,`varying vec3 w,n,vn,ob;varying vec4 a;varying float h;void main(){vec3 v=normalize(cameraPosition-w);float f=max(dot(normalize(n),v),0.),z=length(cameraPosition-w),q=ns(w*.55+vec3(0.,-T*.7,a.y))*.65+ns(w*1.5+vec3(T*.4,-T*1.3,0.))*.35;
  vec3 c=mix(vec3(.10,.14,.01),vec3(.78,.92,.14),smoothstep(.25,.75,q))*(.75+.25*sin(T*3.+a.y))+vec3(.5,.42,.05)*pow(1.-f,3.);gl_FragColor=vec4(mix(Fog,c,exp(-z*z*.00005)),smoothstep(.05,.8,f)*(.26+.60*q)*a.w*smoothstep(1.,7.,z));}`,soft);
 /* sticky strings between two points */
 const NR=24,rg=new THREE.InstancedBufferGeometry,rb=new THREE.CylinderBufferGeometry(1,1,1,6,12,true).translate(0,.5,0),rA=['O','V','W'].map((k,i)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(NR*(i<2?3:2)),i<2?3:2);a.setUsage(THREE.DynamicDrawUsage);rg.setAttribute(k,a);return a});rg.index=rb.index;rg.attributes.position=rb.attributes.position;rg.instanceCount=0;
 const rope=add(rg,mat(`attribute vec3 O,V;attribute vec2 W;varying vec3 w,n;void main(){float y=position.y;vec3 d=normalize(V+1e-4),a=normalize(cross(d,vec3(.3,.9,.2))),b=cross(d,a);float r=W.x*(.28+.9*pow(abs(y*2.-1.),3.)+.22*ns(vec3(y*9.,W.y,T*.7)));vec3 c=O+V*y-vec3(0.,y*(1.-y)*length(V)*.35,0.)+a*sin(T*3.+y*5.+W.y)*.12*y;n=normalize(a*position.x+b*position.z);w=c+n*r;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  `varying vec3 w,n;void main(){vec3 v=normalize(cameraPosition-w),N=normalize(n);vec3 b=vec3(.66,.72,.50);float f=1.-max(dot(N,v),0.),z=length(cameraPosition-w);vec3 c=(b*(.35+.6*max(N.y,0.))+vec3(.78,.90,.66)*f*f*.5+vec3(1.)*pow(max(dot(N,normalize(v+vec3(-.4,1.1,.1))),0.),30.)*.7)*(.35+.65*min(Li,1.));gl_FragColor=vec4(mix(Fog,c,exp(-z*z*.00014)),1.);}`,{p:{side:THREE.DoubleSide}}));
 Object.assign(rope,{n:0,put(x,y,z,vx,vy,vz,r,q){if(this.n>=NR)return;const i=this.n++;rA[0].setXYZ(i,x,y,z);rA[1].setXYZ(i,vx,vy,vz);rA[2].setXY(i,r,q)},flush(){rg.instanceCount=this.n;rope.visible=this.n>0;this.n=0;for(const a of rA)a.needsUpdate=true}});
 /* goo on my eyes: grows at the edge of the screen, then slides off */
 const eye={amt:{value:0},age:{value:0},seed:{value:0},asp:{value:1}},lens=add(new THREE.PlaneBufferGeometry(2,2),mat('varying vec2 u;void main(){u=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
  `varying vec2 u;uniform float amt,age,seed,asp;float H(vec2 p){float sl=age*age*.13;vec2 q=vec2(p.x*max(asp,.6)*1.5,p.y*1.5+sl*3.);float e=smoothstep(.30,1.12,length(vec2(abs(p.x)*mix(.95,1.05,step(1.,asp)),abs(p.y)*.98)));
   float g=ns(vec3(q.x*2.1,q.y*1.15,seed))*.62+ns(vec3(q.x*5.2,q.y*2.6,seed+4.))*.30+ns(vec3(q.x*12.,q.y*9.,seed+9.))*.05;return e*1.0+g*1.75-1.98+amt*.80-smoothstep(-.2,1.1,p.y)*age*.10;}
  void main(){if(length(u)<.42)discard;float h=H(u);if(h<.0)discard;const float E=.016;vec2 g=vec2(H(u+vec2(E,0.))-h,H(u+vec2(0.,E))-h)/E;vec3 N=normalize(vec3(-g*mix(.9,.28,smoothstep(0.,.30,h)),1.));float r=1.-N.z,f=smoothstep(0.,.05,h);
  vec3 b=mix(vec3(.27,.31,.17),vec3(.68,.74,.50),clamp(N.y*.6+.45,0.,1.));b+=vec3(.75,.88,.62)*pow(r,1.6)*.7+vec3(1.,1.,.92)*(pow(max(dot(N,normalize(vec3(-.45,.75,.62))),0.),30.)*.9+pow(max(dot(N,normalize(vec3(.6,-.35,.7))),0.),14.)*.12);
  gl_FragColor=vec4(b*(.6+.4*min(Li,1.)),f*(.55+.30*smoothstep(0.,.4,h)+.3*r)*min(1.,amt*3.));}`,{u:eye,p:{transparent:true,depthWrite:false,depthTest:false}}));
 lens.renderOrder=9;
 const all=[spark,ring,caps,goo,cloud,rope,lens];for(const m of all)scene.remove(m);
 return{spark,ring,caps,goo,cloud,rope,lens,eye,all}}

/* ---------- one race ---------- */
export function startRace({link,players,me,seed,at,level,ui,ghost}){
 const tape=[];let tapeEnd=null,eggT=0,ps0=[];
 if(rcLive)rcLive.clean();
 const G=window.Game,{S,THREE,scene,cam,U,Z,cx,cy,Rj,put,burst,COL,thump,wet,scream,chime,clamp,mix,ss,rnd,$,O}=G,K=rcKit||(rcKit=rcBuild(G));
 ui=ui||{};me=me&&me.id||me;const T=makeTrack(seed),MU=ITEMS.mucus,AC=ITEMS.acid,SC=ITEMS.scent,PINK=[.95,.36,.92],SICK=[.62,.78,.12],EYE=[1,.10,.05];
 const say=(k,a,b)=>{try{ui.say&&ui.say(k,a,b)}catch(e){console.error(e)}},send=m=>{try{link.send(m)}catch(e){console.error(e)}};
 const lane=i=>EGGFIGHT.slots[i&3]*(innerWidth>innerHeight?1:.5);   /* closer together on an upright phone, so everyone is in view */
 let live=true,mode='ready',now=link.now(),t=(now-at)/1000,said=9,over=null,ended=false,item=null,pend=null,pendT=0,tickT=0,lastTake=0,lastThrow=0,sendT=0,drillT=0,host=false,bots=null,bug=0,tick=0;
 let tagEnd=0,tagBy=null,rub=0,gooT=0,gooBy=null,gooEnd=0,burnBy=null,burnEnd=0,burnSaid=-1e9,safeT=0,safeHp=0,eyeT=9,deadT=-1,dead=null,oddTap=false,zone=-1,eggWait=0;
 /* hunter mode */
 let hs=0,lungeT=0,cool=0,dig=0,dug=false,held=false,bitten=null,myCell=null,gnaw=0,gnawT=9,eggHunt=false,lonely=0;
 const P={},list=[],flights=[],clouds=[],splats=[],gone=new Float64Array(T.caps.length),tmp=new THREE.Vector3,right=new THREE.Vector3,up=new THREE.Vector3,world={t:0,players:{}};

 /* ---------- players ---------- */
 const tags=document.createElement('div');tags.id='rcTags';tags.setAttribute('aria-hidden','true');tags.style.cssText='position:absolute;inset:0;overflow:hidden;pointer-events:none';$('hud').prepend(tags);
 function addPlayer(p){let o=P[p.id];if(!o){o=P[p.id]={id:p.id,you:p.id===me,slot:p.slot&3,name:nameOf(p.name),color:COLORS[p.slot&3],state:'swim',s:p.s||0,x:p.s>1?p.x:lane(p.slot),y:p.y||0,v:0,hp:1,f:0,t:now,drill:0,tagged:false,place:1,
    /* the last 16 states heard, for smooth drawing */ T:new Float64Array(16),A:new Float32Array(64),n:0,ds:p.s||0,dx:p.s>1?p.x:lane(p.slot),dy:p.y||0,vx:0,vy:0,dd:0,die:9,hit:9,goo:0,tagT:0,bite:9,lag:0,cell:null,el:null,ex:0,ey:0,eo:-1,k:list.length,
    pose:{s:0,x:0,y:0,size:.92,rx:0,ry:0,rz:0,boost:0,color:COLORS[p.slot&3]},hud:{id:p.id,name:nameOf(p.name),slot:p.slot&3,s:0,state:'swim',drill:0,tagged:false,you:p.id===me}};
   list.push(o);world.players[p.id]=o;if(!o.you){const e=o.el=document.createElement('span');e.textContent=o.name;e.style.cssText='position:absolute;left:0;top:0;font:500 13px/1 Commissioner,system-ui,sans-serif;white-space:nowrap;opacity:0;will-change:transform,opacity;color:'+CSSCOLORS[o.slot];tags.append(e)}}
  o.bot=p.bot;if(o.state==='gone'&&mode!=='ghost')o.state=p.state;return o}
 for(const p of players)addPlayer(p);const I=P[me];
 const racing=o=>o.state==='swim',eff=o=>o.you?S.s:o.s+o.v*Math.min(.4,Math.max(0,now-o.t)/1000),atEgg=o=>racing(o)&&(o.you?mode==='egg':o.s>=STOP-1||o.drill>0),score=o=>racing(o)?atEgg(o)?1e4+o.drill:eff(o):eff(o)-1e5;
 const order=[...list];function rank(){order.length=0;for(const o of list)if(o.state!=='gone')order.push(o);order.sort((a,b)=>score(b)-score(a));order.forEach((o,i)=>o.place=i+1);return order}
 const front=()=>{let b=null,q=-1e9;for(const o of list)if(racing(o)){const e=score(o);if(e>q){q=e;b=o}}return b};
 function heard(o,m){const i=(o.n++&15);o.T[i]=now;o.A[i*4]=m.s;o.A[i*4+1]=m.x;o.A[i*4+2]=m.y;o.A[i*4+3]=m.v;o.s=m.s;o.x=m.x;o.y=m.y;o.v=m.v;if(m.hp!=null)o.hp=m.hp;o.f=m.f|0;o.t=now;o.tagged=!!(o.f&8)||now<o.tagT}
 /* where to draw somebody: a moment behind what was heard, guessing onward if the next message is late */
 const at4=[0,0,0,0];function sample(o,rt){if(!o.n){at4[0]=o.s;at4[1]=o.x;at4[2]=o.y;return}const newest=o.n-1;let j=newest,lo=Math.max(0,o.n-16);while(j>lo&&o.T[j&15]>rt)j--;const a=(j&15),b=((j+1)&15);
  if(j===newest){const e=Math.min(.4,Math.max(0,rt-o.T[a])/1000),g=e*(1-e);at4[0]=o.A[a*4]+o.A[a*4+3]*e;if(j>lo){const c=(j-1)&15,h=Math.max(40,o.T[a]-o.T[c])/1000;at4[1]=o.A[a*4+1]+clamp((o.A[a*4+1]-o.A[c*4+1])/h,-12,12)*g*.6;at4[2]=o.A[a*4+2]+clamp((o.A[a*4+2]-o.A[c*4+2])/h,-12,12)*g*.6}else{at4[1]=o.A[a*4+1];at4[2]=o.A[a*4+2]}return}
  const k=clamp((rt-o.T[a])/Math.max(1,o.T[b]-o.T[a]));for(let i=0;i<3;i++)at4[i]=mix(o.A[a*4+i],o.A[b*4+i],k)}
 const spot=o=>o.you?[S.s,S.x,S.y]:[o.ds,o.dx,o.dy];

 /* ---------- a white blood cell steered by a player ---------- */
 const cellFor=o=>{const L=S.H.cell;if(!o.cell)o.cell={pl:1,s:0,x:0,y:0,r:2.1,q:7+o.slot*13,m:1,f:0,go:0,w:0};if(!L.includes(o.cell))L.push(o.cell);return o.cell},dropCell=o=>{if(!o.cell)return;const L=S.H.cell,i=L.indexOf(o.cell);if(i>=0)L.splice(i,1);o.cell=null};
 const reachOut=(c,k)=>{if(c.arm)c.arm.forEach((m,i)=>{const a=i*1.571+.8,q=Math.min(1,k);m.h=m.t=null;m.cd=1;m.x=mix(m.x,Math.cos(a)*.42,q);m.y=mix(m.y,Math.sin(a)*.42,q);m.z=mix(m.z,-.9,q);m.L=mix(m.L,c.r+4.2,q)})};

 /* ---------- items ---------- */
 function target(){const e=eff(I);let f=null,b=null,fs=1e9,bs=-1e9;for(const o of list){if(o.you||!racing(o)||ghost&&o.id==='b1')continue;const q=score(o);if(q>=score(I)){if(q<fs){fs=q;f=o}}else if(q>bs){bs=q;b=o}}return f?{o:f,ahead:true}:b?{o:b,ahead:false}:null}
 function throwItem(){if(!live||!item||over||!(mode==='play'||mode==='egg')||deadT>=0||now-lastThrow<700)return false;const q=target();if(!q)return false;lastThrow=now;const o=q.o;let s=eff(o),x=o.x,y=o.y;
  if(item==='mucus')s+=o.v*MU.flight;else if(item==='acid'){if(q.ahead)s+=AC.ahead;else{s=S.s-9;x=S.x;y=S.y}}
  s=Math.max(2,Math.min(STOP-.5,s));if(atEgg(o)&&!(item==='acid'&&!q.ahead)){x=EGGFIGHT.slots[o.slot];y=0}if(item==='acid'&&Math.abs(s-FORK)<8)s=FORK-9;send({t:'throw',to:o.id,s:+s.toFixed(2),x:+x.toFixed(2),y:+y.toFixed(2)});return true}
 function thrown(m){const by=P[m.id],to=P[m.to];if(!by||!ITEMS[m.kind])return;const[a,b,c]=spot(by);flights.push({kind:m.kind,by:m.id,to:m.to,s0:a,x0:b,y0:c,s:+m.s||0,x:+m.x||0,y:+m.y||0,t0:now,at:Math.min(m.at,now+2500),q:rnd(50)});
  if(m.id===me){item=null;G.sfx('swish',.9)}else if(Math.abs(a-S.s)<50)wet(.35,600,.2);if(m.to===me&&(mode==='play'||mode==='egg')){say('incoming',m.kind,by.name);wet(.5,1500,.3)}}
 function land(f){const L=G.world(f.s,f.x,f.y),near=Math.abs(f.s-S.s)<60,who=P[f.by],inRing=(s,x,y,r)=>Math.hypot((s-f.s)*.7,x-f.x,y-f.y)<r,swims=(mode==='play'||mode==='egg')&&deadT<0;
  if(f.kind==='scent'){const o=P[f.to];if(!o||!racing(o))return;if(o.you){if(!swims||safeT>0)return;tagEnd=now+SC.life*1000;tagBy=f.by;rub=0;say('tagged');wet(.5,1900,.5)}else{o.tagT=now+500;if(f.by===me)say('landed','scent',o.name)}return}
  if(f.kind==='acid'){clouds.push({s:f.s,x:f.x,y:f.y,by:f.by,t0:now,end:now+AC.life*1000,q:f.q});if(near){burst(26,...L,9,SICK,.12,0,1,0,1.1);wet(.7,1600,.6)}return}
  splats.push({s:f.s,x:f.x,y:f.y,t:0,q:f.q});if(near){burst(46,...L,15,COL.GOO,.17,0,2,0,1.3);wet(1,520,.5);thump(.5)}
  for(const o of list){if(!racing(o)||o.you||o.id===f.by)continue;if(inRing(o.ds,o.dx,o.dy,MU.radius)||o.id===f.to&&inRing(eff(o),o.x,o.y,MU.radius)){o.goo=MU.slow;o.spinAt=now;if(f.by===me)say('landed','mucus',o.name)}}
  if(swims&&safeT<=0&&f.by!==me&&inRing(S.s,S.x,S.y,MU.radius)){S.spinT=1;gooT=S.slow=MU.slow;gooBy=f.by;gooEnd=now+MU.slow*1000+2200;eyeT=0;K.eye.seed.value=rnd(40);S.shake=.55;S.v*=.6;if(navigator.vibrate)try{navigator.vibrate(90)}catch(e){}say('hit','mucus')}}

 /* ---------- death, hunting and coming back ---------- */
 function died(why){if(deadT>=0||over||!(mode==='play'||mode==='egg'))return;let by=null;if(why==='bite')by=bitten;else if(why==='acid'&&now<burnEnd)by=burnBy;else if(now<gooEnd&&why!=='fork')by=gooBy;else if(why==='cell'&&now<tagEnd)by=tagBy;if(by===me)by=null;
  if(!tapeEnd&&!eggT)tapeEnd={end:why,done:t};dead={why,by};deadT=0;item=pend=null;tagEnd=0;I.state='hunt';I.drill=0;send({t:'dead',why,by});scream(.3);S.shake=1;S.flash=1;S.hp=.01;const c=G.world(S.s,S.x,S.y);burst(44,...c,13,COL.RED,.15,0,0,-4,1.3);burst(26,...c,9,COL.DUST,.12,0,0,-4,1.2)}
 function toHunt(){deadT=-1;mode='hunt';S.st='hunt';S.cause='';S.hp=1;S.en=1;S.flash=0;gooT=0;eyeT=9;safeT=0;eggHunt=false;gnaw=0;cool=.8;lungeT=0;held=true;$('drill').hidden=$('look').hidden=true;G.label('Lunge');I.state='hunt';myCell=cellFor(I);surface();S.fade=1;say('hunter',dead&&dead.why,dead&&P[dead.by]?P[dead.by].name:'')}
 /* pop out of the wall ahead of the leader */
 function surface(){const o=front(),lead=o?eff(o):S.s;hs=clamp(lead+HUNTER.ahead,20,STOP-14);S.s=hs;const a=rnd(6.283),r=Rj(hs)*.8;S.x=Math.cos(a)*r;S.y=Math.sin(a)*r;S.tx=S.ty=0;dig=0;dug=false;lonely=0;flock(-72,-4);burst(40,...G.world(hs,S.x,S.y),12,COL.RED,.2,0,0,0,1.4);wet(.9,350,.5)}
 /* move the swarm to where the camera is now */
 function flock(a,b){for(const q of S.sw){if(!q.on)continue;q.d=0;q.c=q.ar=null;q.s=S.s+rnd(a,b);const k=rnd(6.283),r=Math.sqrt(Math.random())*Rj(q.s)*.8;q.x=Math.cos(k)*r;q.y=Math.sin(k)*r;q.vx=q.vy=0}}
 const regrow=()=>{for(const o of S.H.cell)if(o.r0){o.r=o.r0;o.r0=0}};
 function reborn(m){dropCell(I);regrow();for(const o of S.H.cell)if(!o.pl&&Math.abs(o.s-m.s)<16)o.s=m.s-20;myCell=null;deadT=-1;mode='play';I.state='swim';I.drill=0;Object.assign(S,{st:'play',s:Math.min(m.s,STOP-3),x:m.x,y:m.y,tx:m.x,ty:m.y,v:32,hp:HUNTER.reborn,en:1,slow:0,inv:HUNTER.safe,drill:0,cause:'',flash:0});I.s=S.s;safeT=HUNTER.safe;safeHp=HUNTER.reborn;item=pend=null;tagEnd=gooT=0;eyeT=9;eggHunt=false;$('look').hidden=false;$('drill').hidden=true;G.label('Sprint');flock(-14,66);S.fade=.75;chime();burst(50,...G.world(S.s,S.x,S.y),12,COL.SHARD,.1,0,0,-10,1.2);say('reborn')}
 function lunge(){if(!live||mode!=='hunt'||over)return false;if(eggHunt)return true;if(cool>0||lungeT>0||dig>0)return false;lungeT=HUNTER.lungeTime;cool=HUNTER.cooldown;bitten=null;S.shake=.25;G.sfx('swish',1,.8);wet(.6,420,.4);return true}
 function bite1(){if(gnawT<.45)return true;gnaw=Math.min(1,gnaw+1/HUNTER.eggTaps);wet(.35,700+gnaw*700,.1);if(gnaw>=1){gnaw=0;gnawT=0;send({t:'gnaw'});S.shake=.3}return true}
 function hunt(dt){const lead=front();if(!over&&lead&&atEgg(lead)&&!eggHunt){eggHunt=true;gnaw=0;S.st='egg';S.s=STOP;S.v=2;S.EX=EGGFIGHT.slots[lead.slot];$('drill').hidden=$('look').hidden=true;G.label('Bite');S.fade=.8;flock(-14,4);say('egg')}
  const c=myCell=cellFor(I);if(eggHunt){gnaw=Math.max(0,gnaw-.05*dt);gnawT+=dt;I.bite=gnawT;return}
  const now2=S.lunge;if(now2&&!held)lunge();held=now2;cool=Math.max(0,cool-dt);
  if(dig>0){dig-=dt;S.v=0;S.fade=Math.max(S.fade,clamp((HUNTER.burrow-dig)*3.2));if(dig<=0){surface();S.fade=1;cool=.4;say('back')}}
  else{
   if(lungeT>0){lungeT-=dt;hs-=HUNTER.lunge*dt;S.v=62;let hit=null,bd=HUNTER.range;if(!bitten)for(const o of list)if(!o.you&&racing(o)){const d=Math.hypot(o.ds-hs,o.dx-S.x,o.dy-S.y);if(d<bd){bd=d;hit=o}}
    if(hit){bitten=hit.id;send({t:'bite',to:hit.id});lungeT=Math.min(lungeT,.12);S.shake=.6;thump(1);wet(1,500,.4);burst(34,...G.world(hit.ds,hit.dx,hit.dy),11,COL.RED,.14,0,0,6,1.1);say('landed','bite',hit.name)}}
   else{hs+=HUNTER.drift*dt;S.v=HUNTER.drift}
   if(hs>FORK-10&&hs<FORK+10){const k=Math.min(1,dt*6),h=S.tx<0?-1:1;S.tx=mix(S.tx,h*7.5,k);S.ty=mix(S.ty,0,k)}
   hs=clamp(hs,4,STOP-10);
   /* nobody left to catch: dig in and come up ahead again */
   let near=1e9;for(const o of list)if(!o.you&&racing(o)){const d=hs-o.ds;if(d>-2&&d<near)near=d}const ahead=lead?eff(lead)-hs:0;lonely=lungeT<=0&&lead&&(near>135||ahead>HUNTER.lost&&near>65)?lonely+dt:0;if(lonely>.35){dig=HUNTER.burrow;say('lost');burst(26,...G.world(hs,S.x,S.y),9,COL.RED,.16);wet(.7,300,.5)}}
  S.s=hs;c.s=hs;c.x=S.x;c.y=S.y-.9;c.r=dig>0?Math.max(.01,1.05*(1-(HUNTER.burrow-dig)*2.5)):1.05;c.m=0;if(lungeT>0)reachOut(c,dt*16);
  const eye0=hs+8.5+3*clamp(1.25-cam.aspect,0,.8);for(const o of S.H.cell)if(!o.pl){const a=eye0-o.s;if(a>-30&&a<40){if(!o.r0)o.r0=o.r;o.r=o.r0*clamp((Math.abs(a)-7)/8,.001)}}
  /* keep the swarm rushing at me */
  for(const q of S.sw){if(!q.on||q.ar)continue;/* leave a clear view down the middle */const a=q.s-hs;if(a>-22&&a<9){const d=Math.hypot(q.x-S.x,q.y-S.y)+.1,k=Math.max(0,4.2-d)*dt*9;q.x+=(q.x-S.x)/d*k;q.y+=(q.y-S.y)/d*k}if(a>7||a<-85){q.d=0;q.c=null;q.s=hs-rnd(46,74);const k=rnd(6.283),r=Math.sqrt(Math.random())*Rj(q.s)*.8;q.x=Math.cos(k)*r;q.y=Math.sin(k)*r}}}

 /* ---------- messages from the room ---------- */
 function hear(m){if(!live||!m)return;now=link.now();if(bots&&m.t!=='pong')try{bots.hear(m)}catch(e){oops(e)}const o=P[m.id];switch(m.t){
  case'p':if(o&&!o.you&&!(bots&&mine.has(o.id)))heard(o,m);break;
  case'took':{const c=T.caps[m.i];if(!c)break;if(!(gone[m.i]>now))pops(c);gone[m.i]=1e15;o.rollAt=now;if(m.id===me){/* the roulette: the item is known, but it has to stop spinning first */pend=m.kind;pendT=now+1300;tickT=0;say('spin',m.kind)}break}
  case'back':if(m.i in gone)gone[m.i]=0;break;
  case'throw':thrown(m);break;
  case'hunter':if(!o)break;if(o.you){if(deadT<0&&mode!=='hunt'){dead={why:m.why,by:m.by};deadT=0}break}falls(o);break;
  case'bitten':{const b=P[m.by],v=P[m.to];if(b)b.bite=0;if(v&&!v.you){v.hit=0;burst(30,...G.world(v.ds,v.dx,v.dy),10,COL.RED,.13,0,0,0,1);break}if(v&&v.you&&(mode==='play'||mode==='egg')&&deadT<0&&safeT<=0){bitten=m.by;S.inv=0;say('bitten',b?b.name:'');G.hurt(HUNTER.bite,'bite',.6);S.flash=1;S.shake=1;scream(.16);burst(40,...G.world(S.s,S.x,S.y),13,COL.RED,.15,0,0,-6,1.2)}break}
  case'swap':{const out=P[m.out];if(out&&!out.you)falls(out);if(out&&out.you&&mode!=='hunt'&&deadT<0){dead={why:'bite',by:m.id};deadT=0}if(!o)break;if(o.you)reborn(m);else{dropCell(o);o.state='swim';o.n=0;o.die=9;o.drill=0;o.hp=HUNTER.reborn;o.s=o.ds=m.s;o.x=o.dx=m.x;o.y=o.dy=m.y;o.v=20;o.t=now;burst(40,...G.world(m.s,m.x,m.y),11,COL.SHARD,.1,0,0,0,1)}break}
  case'drill':if(o&&!o.you){o.drill=clamp(+m.d||0);o.t=now}break;
  case'gnawed':{const b=P[m.by],v=P[m.to];if(b)b.bite=0;if(!v)break;v.hit=0;if(v.you){S.drill=Math.max(0,S.drill-HUNTER.eggBite);S.flash=.8;S.shake=.8;wet(1,500,.4);thump(1);say('bitten',b?b.name:'')}else v.drill=Math.max(0,v.drill-HUNTER.eggBite);burst(36,...G.world(STOP+.4,EGGFIGHT.slots[v.slot],.4),11,COL.RED,.13,0,2,8,1);break}
  case'room':if(m.phase==='race')roster(m.players||[]);break;
  case'left':if(o&&!o.you&&!(o.bot)){o.lag=1}break;
  case'over':finish(m);break}}
 function falls(o){if(o.state==='hunt')return;o.state='hunt';o.drill=0;o.die=0;o.n=0;o.goo=0;o.tagged=false;o.wx=o.ds;const c=G.world(o.ds,o.dx,o.dy);if(Math.abs(o.ds-S.s)<70){burst(36,...c,11,COL.RED,.14,0,0,0,1.2);burst(20,...c,8,o.color,.12,0,0,0,1.1);wet(.6,600,.35)}}
 const pops=c=>{if(Math.abs(c.s-S.s)<60){const w=G.world(c.s,c.x,c.y);burst(22,...w,9,[.8,.88,1],.09,0,1,-S.v*.4,.9);burst(9,...w,6,[1,.5,.72],.13,0,0,-S.v*.5,.9);wet(.4,1500,.18)}};

 /* ---------- bots: the host's page runs them ---------- */
 const mine=new Set,oops=e=>{if(!bug++)console.error(e)};
 function roster(ps){if(over)return;ps0=ps;for(const p of ps)addPlayer(p);for(const o of list)if(!o.you&&!ps.some(p=>p.id===o.id)){o.state='gone';dropCell(o)}
  const m=ps.find(p=>p.id===me);host=!!(m&&m.host);if(m&&m.bot&&!host&&mode!=='ghost'){mode='ghost';S.st='ready';S.flash=0;I.state='gone';dropCell(I);$('drill').hidden=true;say('layer','You were away. A bot is racing for you.')}
  if(!host){bots=null;mine.clear();return}
  for(const p of ps){if(!p.bot||p.id===me){if(mine.delete(p.id)&&bots)bots.remove(p.id);continue}if(mine.has(p.id)||ghost&&p.id==='b1')continue;if(!bots)try{bots=new Bots({track:T,level:p.bot===true?level:p.bot||level,random:Math.random})}catch(e){oops(e);return}
   const o=P[p.id];try{bots.add(p.id,{s:eff(o),x:o.x,y:o.y,v:o.v,hp:o.hp,state:o.state,drill:o.drill,slot:o.slot,item:p.item||null,level:p.bot});mine.add(p.id)}catch(e){oops(e)}}}
 /* the friend's ghost replays its own swim. When that ends early a bot takes the body: as a hunter if it died */
 let ghT=0;function runGhost(dt){if(!ghost||over||t<0||!host)return;const o=P.b1;if(!o)return;const as=m=>send({t:'as',id:'b1',m}),end=()=>{ghost=null;roster(ps0)};if((ghT-=dt)>0)return;ghT=1/RACE.stateHz;const q=ghostAt(ghost,t),m={t:'p',s:q.s,x:q.x,y:q.y,v:q.v,hp:1,f:0};
  if(ghost.end==='egg'&&t>=ghost.egg){m.s=STOP;m.x=m.y=0;heard(o,m);as(m);const d=clamp((t-ghost.egg)/(ghost.done-ghost.egg));o.drill=d;as({t:'drill',d});return}
  heard(o,m);as(m);if(q.over&&ghost.end!=='egg'){const e=ghost.end;if(e!=='cut')as({t:'dead',why:e,by:null});end()}}
 function record(m){const won=m&&m.winner===me,g=tapeEnd||(eggT?{end:'egg',egg:eggT,done:Math.min(199,won?t:eggT+(t-eggT)/Math.max(.08,S.drill))}:{end:'cut',done:t});return tape.length>5?{...g,seed,level,path:tape}:null}
 function runBots(dt){runGhost(dt);if(!bots||over)return;I.s=S.s;I.x=S.x;I.y=S.y;I.v=S.v;I.hp=S.hp;I.t=now;I.drill=mode==='egg'?S.drill:0;rank();world.t=t;let out;try{out=bots.step(dt,now,world)}catch(e){oops(e);return}
  if(out)for(const{id,m}of out){const o=P[id];if(!o||!m)continue;if(m.t==='p')heard(o,m);else if(m.t==='drill')o.drill=m.d;send({t:'as',id,m})}}

 /* ---------- the end ---------- */
 function finish(m){if(over)return;over=m;const w=P[m.winner];for(const o of list)o.tagged=false;tagEnd=0;eyeT=9;deadT=-1;ui.actions=null;
  if(m.why==='egg'&&w){const away=mode!=='egg'&&!eggHunt;if(I.state==='swim'&&mode!=='egg')I.dx=99;S.EX=EGGFIGHT.slots[w.slot];if(away){S.s=STOP;S.x=S.tx=S.EX;flock(-14,6);S.fade=1}else if(!w.you){S.x=S.tx=S.EX}G.mine(w.color);S.hp=S.en=1;S.slow=0;S.flash=0;$('drill').hidden=true;mode='win';G.winNow()}
  else{if(mode!=='hunt')S.st='ready';mode='end';S.v=0;eggWait=0}say('winner',w?w.name:'',!!(w&&w.you))}
 function closeUp(){if(ended)return;ended=true;mode='done';for(const o of list){dropCell(o);G.swimmer(o.k,null)}G.reset(Z[2].s+45);G.mine(I.color);S.st='menu';S.EX=-2.3;$('gold').style.opacity=0;S.fade=1;$('hud').hidden=true;flights.length=clouds.length=splats.length=0;if(ui.finished)setTimeout(()=>{if(live)ui.finished()})}

 /* ---------- every step, after the game moved me ---------- */
 function step(dt){if(!live||mode==='done')return;now=link.now();t=(now-at)/1000;tick++;
  if(mode==='ready'){const n=Math.ceil(-t);S.v=0;S.s=0;if(n<said&&n<=3&&n>0){said=n;say('count',n);thump(.9)}if(t>=0){mode='play';S.st='play';S.v=30;say('count',0);wet(1,900,.5);thump(1)}}
  else if(mode==='play'){if(S.st==='egg'){mode='egg';I.drill=0;say('egg')}if(deadT<0&&S.s<tail()){died('tail')}}
  if(mode==='play'||mode==='egg'){if(deadT>=0){/* one more frame of play lets the game forget the follower, then the death scene */if(deadT>0&&S.st!=='dying'){S.st='dying';S.endT=0;S.cause=dead.why==='bite'?'cell':dead.why;$('drill').hidden=true}deadT+=dt;if(deadT>1.5)toHunt()}else swim(dt)}
  else if(mode==='hunt')hunt(dt);else if(mode==='end'&&(eggWait+=dt)>2.6)closeUp();
  const z=layer(S.s);if(z!==zone&&mode!=='ready'&&mode!=='win'){zone=z;say('layer',Z[z].n)}
  if(!tapeEnd&&!eggT&&!over&&t>=tape.length*.5&&(mode==='play'||mode==='egg')){if(mode==='egg')eggT=t;else tape.push([S.s,S.x,S.y])}
  others(dt);things(dt);runBots(dt);
  if(pend){const k=clamp(1-(pendT-now)/1300);if(now>=pendT){item=pend;pend=null;say('item',item);chime()}else if((tickT-=dt)<=0){tickT=.05+k*k*.2;G.sfx('pick',.3,1.9-k*.6,0)}}
  if(mode==='ghost'){/* the room does not send me my own bot, so watch the leader */const l=front();if(l){if(Math.abs(l.ds-S.s)>60){S.s=l.ds-4;flock(-12,66);S.fade=.8}S.s=mix(S.s,l.ds-4,Math.min(1,dt*8));S.tx=l.dx;S.ty=l.dy;for(const q of S.sw)if(q.on&&!q.d)q.s+=20*dt}return}
  if(!over){sendT-=dt;if(sendT<=0){sendT=Math.max(-.05,sendT)+1/RACE.stateHz;const h=mode==='hunt',f=h?(lungeT>0?4:0):(S.lunge&&S.v>40?1:0)|(S.hidden?2:0)|(now<tagEnd?8:0);if(mode!=='ready'&&!(h&&dig>0))send({t:'p',s:+S.s.toFixed(2),x:+S.x.toFixed(2),y:+S.y.toFixed(2),v:+(h?(lungeT>0?-HUNTER.lunge:dig>0?0:HUNTER.drift):S.v).toFixed(1),hp:+clamp(S.hp).toFixed(3),f})}
   if(mode==='egg'&&deadT<0&&(drillT-=dt)<=0){drillT=.1;send({t:'drill',d:+clamp(S.drill).toFixed(3)})}}}
 const tail=()=>followAt(t);
 function swim(dt){if(safeT>0){safeT-=dt;S.hp=Math.max(S.hp,safeHp)}gooT=Math.max(0,gooT-dt);if(mode==='play'&&S.hp>0)S.hp=Math.min(1,S.hp+(RACE.heal||0)*dt);
  /* scent rubs off inside the swarm */
  if(tagEnd){if(now>tagEnd||rub>=SC.shake){tagEnd=0;rub=0;say('clean')}else rub=S.crowd>=5?rub+dt:Math.max(0,rub-dt*.5)}
  /* the game's own decay is .06 + .1 of the drilling: make it what the rules say */
  if(mode==='egg')S.drill=Math.max(0,S.drill+(.06-EGGFIGHT.decay+(.1-EGGFIGHT.decayGrow)*S.drill)*(S.drill>0?dt:0));
  if(eggWait>0&&mode==='egg'){S.drill=1;if((eggWait-=dt)<=0){send({t:'drill',d:1});eggWait=.5}}
  if(!item&&!pend&&mode==='play'&&now-lastTake>250)for(const c of T.caps)if(!(gone[c.id]>now)&&Math.abs(c.s-S.s)<3.4&&Math.hypot(c.s-S.s,c.x-S.x,c.y-S.y)<3.4){lastTake=now;pops(c);S.rollT=1;G.sfx('swish',.6,1.2);gone[c.id]=now+1200;send({t:'take',i:c.id});break}
  for(const c of clouds){const own=c.by===me&&now-c.t0<AC.safe*1000;if(own||now>c.end-300||Math.hypot(c.s-S.s,c.x-S.x,c.y-S.y)>AC.radius)continue;$('acid').o=1;if(S.inv>0||safeT>0)continue;burnBy=c.by;burnEnd=now+1500;
   if(mode==='egg'){S.drill=Math.max(0,S.drill-.05);S.inv=.9;S.flash=.5;wet(.5,2400,.2)}else{G.hurt(AC.burn*.5,'acid',S.slow);S.inv=Math.min(S.inv,.5)}if(now-burnSaid>2500)say('hit','acid');burnSaid=now}}
 function others(dt){const k=1-Math.exp(-14*dt),rt=now-120;for(const o of list){o.die+=dt;o.hit+=dt;if(o!==I||mode!=='hunt')o.bite+=dt;o.goo=Math.max(0,o.goo-dt);if(o.you||o.state==='gone')continue;sample(o,rt);const far=Math.abs(at4[0]-o.ds)>14;
   if(far){o.ds=at4[0];o.dx=at4[1];o.dy=at4[2];o.vx=o.vy=0;if(o.state==='hunt'&&o.n>1){const l=Math.hypot(o.dx,o.dy)||1;if(Math.abs(o.ds-S.s)<80)burst(20,...G.world(o.ds,o.dx/l*Rj(o.ds)*.8,o.dy/l*Rj(o.ds)*.8),10,COL.RED,.18,0,0,0,1.2)}}
   else{const ox=o.dx,oy=o.dy;if(o.n)o.ds+=o.v*dt;o.ds+=(at4[0]-o.ds)*k;o.dx+=(at4[1]-o.dx)*k;o.dy+=(at4[2]-o.dy)*k;o.vx=mix(o.vx,(o.dx-ox)/dt,k);o.vy=mix(o.vy,(o.dy-oy)/dt,k)}
   o.dd+=(o.drill-o.dd)*Math.min(1,dt*10);
   if(o.state==='hunt'&&o.die>.7&&(o.n||eggTime())){const c=cellFor(o),under=now-o.t>450&&!eggTime();c.s=o.ds;c.x=o.dx;c.y=o.dy;c.r=mix(c.r,under?.01:2.1,Math.min(1,dt*7));c.m=1;if(o.f&4)reachOut(c,dt*14)}else if(o.state!=='hunt'&&o.cell)dropCell(o)}
  if(eggTime())eggCells()}
 const eggTime=()=>mode==='egg'||eggHunt||mode==='win';
 /* hunters circle the drillers and dash in to bite */
 function eggCells(){const l=front(),T0=U.T.value;let i=0;for(const o of list){if(o.state!=='hunt'||(o.you?!eggHunt:o.die<.7))continue;const c=cellFor(o),h=i++,wide=clamp(cam.aspect,.5,1.5),bx=o.you?0:[-1,1,0][h%3]*(3.6+wide*3.4),by=o.you?6.6:[3.4,3.8,7][h%3],b=o.bite<.6?Math.sin(o.bite/.6*Math.PI):0,tx=l?EGGFIGHT.slots[l.slot]:0;c.s=mix(STOP-1.5,STOP-.6,b)+Math.sin(T0*1.1+h)*.3;c.x=mix(bx+Math.sin(T0*.9+h*2)*.5,tx,b);c.y=mix(by+Math.cos(T0*1.2+h)*.4,1.5,b);c.r=o.you?1.35:1.7;c.m=1;o.ds=c.s;o.dx=c.x;o.dy=c.y}}
 function things(dt){for(let i=flights.length;i--;){if(now>=flights[i].at){const f=flights[i];flights.splice(i,1);land(f)}}for(let i=clouds.length;i--;)if(now>clouds[i].end)clouds.splice(i,1);else if(Math.random()<dt*5&&Math.abs(clouds[i].s-S.s)<40){const c=clouds[i];burst(1,cx(c.s)+c.x+rnd(-3,3),cy(c.s)+c.y+rnd(-3,3),-c.s,1.5,SICK,.10,0,3,0,1.3)}
  for(let i=splats.length;i--;)if((splats[i].t+=dt)>1.5)splats.splice(i,1);eyeT+=dt;
  if(eggHunt&&!over){const l=front();if(l){S.EX=EGGFIGHT.slots[l.slot];S.drill=l.dd}}}

 /* ---------- drawing ---------- */
 function draw(){if(!live||mode==='done')return;const T0=U.T.value,s=S.s,z=K.spark;if(mode==='ready'||t<1.6&&mode==='play'){const k=1-ss(0,1.6,t);cam.position.x-=S.x*.72*k;cam.position.z+=1.2*k;cam.rotateY(-S.x*.012*k)}cam.updateMatrixWorld();right.setFromMatrixColumn(cam.matrixWorld,0);up.setFromMatrixColumn(cam.matrixWorld,1);
  if(eggHunt&&mode==='hunt'||S.st==='dying'&&mode!=='win'&&deadT>.18||mode==='end'&&I.state==='hunt'||mode==='ghost')G.swimmer(-2,null);
  for(const o of list){const q=o.pose,winner=mode==='win'&&over.winner===o.id;let show=o.state==='swim'&&(!o.you||mode==='win'&&I.dx!==99)&&!winner;
   if(show){const e=mode==='win'?atEgg(o)||o.you:atEgg(o);if(e){const sx=EGGFIGHT.slots[o.slot],bl=mode==='win'?ss(.45,2.4,S.endT):0,rb=.45*Math.max(0,Math.sin(T0*11+o.slot*2)),dir=sx<S.EX?-1:1;if(!o.you){o.dx=mix(o.dx,sx,.3);o.dy=mix(o.dy,0,.3);o.ds=Math.max(o.ds,STOP-.5)}const x=o.you?sx:o.dx;q.s=STOP+(o.you?S.drill:o.dd)*1.1+rb-bl*8;q.x=x+dir*bl*5;q.y=(o.you?0:o.dy)-bl*2;q.rx=Math.sin(T0*5.5+o.slot)*.1+bl*4;q.ry=Math.sin(T0*5.1+o.slot)*.26+bl*3;q.rz=Math.sin(T0*3+o.slot)*.3;q.boost=2.2}
    else{q.s=o.ds;q.x=o.dx;q.y=o.dy;q.rx=clamp(o.vy*.05,-.5,.5)+Math.sin(T0*3.1+o.slot)*.05;q.ry=-clamp(o.vx*.06,-.6,.6)+Math.sin(T0*4.3+o.slot*2)*.06;q.rz=-clamp(o.vx*.06,-.6,.6)+Math.sin(T0*2.3+o.slot)*.12;q.boost=clamp((o.v-22)/12)*2;if(o.hit<.6){q.rz+=(1-o.hit/.6)*Math.sin(o.hit*30)*.9;q.rx+=(1-o.hit/.6)*.5}
     if(now-o.rollAt<650)q.rz+=ss(0,1,(now-o.rollAt)/650)*6.283;if(now-o.spinAt<1050)q.ry+=ss(0,1,(now-o.spinAt)/1050)*12.566}
    q.size=.92;if(Math.abs(q.s-s)>120)show=false}
   if(show){G.swimmer(o.k,q);const c=o.color;z.put(cx(q.s)+q.x,cy(q.s)+q.y,-q.s,mode==='hunt'&&!eggHunt?3.4:2.1,c[0],c[1],c[2],mode==='ready'?.22:mode==='hunt'&&!eggHunt?.95:.4)}else G.swimmer(o.k,null);
   if(o.state==='swim'&&(o.you?now<tagEnd:o.tagged)&&!over){const a=o.you?s:o.ds,b=o.you?S.x:o.dx,c=o.you?S.y:o.dy;spores(a,b,c,o.slot,mode==='hunt'&&!o.you)}
   if((o.you?gooT:o.goo)>0)strings(o.you?s:o.ds,o.you?S.x:o.dx,o.you?S.y:o.dy,o.you?gooT:o.goo,o.slot);
   /* a hunter with a mind of its own: burning eyes in the holes of its face */
   if(o.cell&&(!o.you||eggHunt)&&o.cell.r>.6&&o.cell.s-s<110&&(o.cell.s-s>-6||mode==='hunt'))eyes(o.cell,o.f&4||o.bite<.5?1.5:1);label(o,show)}
  /* ordinary hunters light up when I carry the scent */
  if(now<tagEnd&&mode==='play')for(const c of S.H.cell)if(!c.pl&&c.s-s<70&&c.s-s>-2)eyes(c,.7);
  /* capsules */
  let n=0;for(const c of T.caps){const a=c.s-s;if(a<-20||a>125||gone[c.id]>now||n>11||mode==='win')continue;const w=mode==='hunt'?.5:1,k=w*(1+.06*Math.sin(T0*2.4+c.id));put(K.caps,n,cx(c.s)+c.x,cy(c.s)+c.y+Math.sin(T0*1.6+c.id*2)*.18,-c.s,1.75*k);K.caps.A.setXYZW(n++,2,c.id*3.7,item||pend?.25:1,0);if(!item&&!pend&&mode!=='hunt')z.put(cx(c.s)+c.x,cy(c.s)+c.y,-c.s,4.2,.62,.62,1,.62)}
  K.caps.count=n;K.caps.visible=n>0;K.caps.instanceMatrix.needsUpdate=K.caps.A.needsUpdate=true;
  /* thrown things */
  n=0;const G1=K.goo,C=cam.position,far=(x,y,q)=>clamp((Math.hypot(x-C.x,y-C.y,-q-C.z)-4.5)/7);for(const f of flights){const q=clamp((now-f.t0)/Math.max(1,f.at-f.t0)),sc=f.kind==='scent',o=sc&&P[f.to],es=o?o.you?s:o.ds:f.s,ex=o?o.you?S.x:o.dx:f.x,ey=o?o.you?S.y:o.dy:f.y,mineT=f.to===me;
   for(let i=0;i<(sc?9:6);i++){const u=clamp(q-i*(sc?.035:.045)),qs=mix(f.s0,es,u),h=Math.sin(u*Math.PI)*Math.min(3.6,Rj(qs)*.4),wb=sc?Math.sin(T0*9+i*2.3)*.5:0,X=cx(qs)+mix(f.x0,ex,u)+wb,Y=cy(qs)+mix(f.y0,ey,u)+h+(sc?Math.cos(T0*8+i*1.7)*.5:0);if(u<=0&&i)continue;
    if(sc)z.put(X,Y,-qs,.7,PINK[0],PINK[1],PINK[2],1);else if(n<44){const r=far(X,Y,qs)*(i?.50-i*.07:.72)*(1+.12*Math.sin(T0*14+i));tmp.set(r,r,r*(i?1.3:1.15));put(G1,n,X,Y,-qs,tmp);G1.A.setXYZW(n++,2,f.q+i*3,f.kind==='acid'?1:0,0)}}
   if(!sc)K.ring.put(cx(f.s)+f.x,cy(f.s)+f.y,-f.s,f.kind==='acid'?AC.radius:MU.radius,q,mineT?1:0,(mineT?1:.6)*Math.min(1,(now-f.t0)/90),f.kind==='acid'?1:0);
   if(f.kind==='acid')z.put(cx(f.s)+f.x,cy(f.s)+f.y,-f.s,3+3*q,.5,.8,.1,.3*q)}
  for(const p of splats){const u=p.t/1.5,g=1-Math.pow(1-Math.min(1,p.t*2.6),3);for(let i=0;i<9&&n<44;i++){const a=i*2.4+p.q,r=(i?.55+.45*Math.sin(i*5.1)**2:0)*MU.radius*g,k=(i?.42+.22*Math.sin(i*3.3):.62)*(1-u*u)*far(cx(p.s)+p.x+Math.cos(a)*r,cy(p.s)+p.y+Math.sin(a)*r,p.s);tmp.set(k*(1+u*.4),k*(1+u*1.6),k*.6);put(G1,n,cx(p.s)+p.x+Math.cos(a)*r,cy(p.s)+p.y+Math.sin(a)*r-u*u*2.4,-p.s,tmp);G1.A.setXYZW(n++,2,p.q+i,0,0)}
   if(u<.8)for(let i=0;i<5;i++){const a=i*2.4+p.q+2.4,r=(.55+.45*Math.sin((i+1)*5.1)**2)*MU.radius*g;K.rope.put(cx(p.s)+p.x,cy(p.s)+p.y-u*u*2.4,-p.s,Math.cos(a)*r,Math.sin(a)*r,0,.16*(1-u)*far(cx(p.s)+p.x,cy(p.s)+p.y,p.s),i+p.q)}}
  /* goo still on a body */
  for(const o of list){const g=o.you?gooT:o.goo;if(g<=0)continue;const a=o.you?s:o.ds,b=o.you?S.x:o.dx,c=o.you?S.y:o.dy,k=Math.min(1,g);for(let i=0;i<5&&n<44;i++){const h=i*2.2+T0*.6,r=.36*k*(1+.2*Math.sin(T0*6+i));put(G1,n,cx(a)+b+Math.cos(h)*.5,cy(a)+c+Math.sin(h)*.4-(1-k)*.8,-a+(i-2)*.42,r);G1.A.setXYZW(n++,2,o.slot*9+i,0,0)}}
  G1.count=n;G1.visible=n>0;G1.instanceMatrix.needsUpdate=G1.A.needsUpdate=true;
  /* burning clouds */
  n=0;for(const c of clouds){if(c.s-s<-45||c.s-s>120)continue;const age=(now-c.t0)/1000,k=Math.min(1,age*2.2)*clamp((c.end-now)/900),R=AC.radius;z.put(cx(c.s)+c.x,cy(c.s)+c.y,-c.s,R*2.1,.46,.68,.06,.85*k);
   for(let i=0;i<9&&n<36;i++){const a=i*2.4+T0*(.35+.1*(i%3))+c.q,r=i?R*(.46+.20*Math.sin(i*4.7)):0,q=R*(i?.50+.10*Math.sin(T0*1.3+i*2):.62)*(.4+.6*k);put(K.cloud,n,cx(c.s)+c.x+Math.cos(a)*r,cy(c.s)+c.y+Math.sin(a)*r,-c.s+Math.sin(a*1.3+i)*R*.45,q,T0*.4+i,a,0);K.cloud.A.setXYZW(n++,2,c.q+i*5,0,k)}}
  K.cloud.count=n;K.cloud.visible=n>0;K.cloud.instanceMatrix.needsUpdate=K.cloud.A.needsUpdate=true;
  const g=eyeT<3.2?ss(0,.12,eyeT)*(1-ss(1.3,3.1,eyeT)):0;K.lens.visible=g>.01;K.eye.amt.value=g;K.eye.age.value=eyeT;K.eye.asp.value=cam.aspect;
  z.flush();K.ring.flush();K.rope.flush()}
 function eyes(c,k){const x=cx(c.s)+c.x,y=cy(c.s)+c.y,r=c.r*.92,L=tmp.set(cam.position.x-x,cam.position.y-y,cam.position.z+c.s).normalize(),R=right,Q=up,fl=k*(.8+.2*Math.sin(U.T.value*13+c.q));for(let i=0;i<2;i++){const a=i?.31:-.33,b=i?.24:.20;K.spark.put(x+(R.x*a+Q.x*b+L.x*.9)*r,y+(R.y*a+Q.y*b+L.y*.9)*r,-c.s+(R.z*a+Q.z*b+L.z*.9)*r,c.r*.42,EYE[0],EYE[1],EYE[2],1.25*fl)}K.spark.put(x,y,-c.s,c.r*2.3,EYE[0],EYE[1],EYE[2],.32*fl)}
 function spores(s,x,y,q,big){const T0=U.T.value;for(let i=0;i<9;i++){const a=i*2.4+T0*(1.6+i%3*.4),r=.75+.35*Math.sin(T0*2+i*1.9);K.spark.put(cx(s)+x+Math.cos(a)*r,cy(s)+y+Math.sin(a)*r,-s+Math.sin(i*1.7+T0)*1.1,.34+.12*Math.sin(T0*7+i),PINK[0],PINK[1],PINK[2],1)}K.spark.put(cx(s)+x,cy(s)+y,-s,big?6:2.6,PINK[0],PINK[1],PINK[2],big?.75:.4)}
 function strings(s,x,y,g,q){const L=(MU.slow-g)*7+1.6,k=Math.min(1,g*1.4);for(let i=0;i<4;i++){const a=i*1.57+q+.6;K.rope.put(cx(s)+x,cy(s)+y,-s+.3,Math.cos(a)*(1.2+L*.18),Math.sin(a)*(1.2+L*.18)-.4,L,.17*k/(1+L*.10),i+q)}}
 /* small quiet names. They fade with distance and in the middle of the view */
 function label(o,shown){const e=o.el;if(!e)return;let k=0;const c=o.cell,cellOn=c&&c.r>.6;if((shown||cellOn&&!eggTime())&&mode!=='win'){const s=cellOn?c.s:o.pose.s,x=cellOn?c.x:o.pose.x,y=cellOn?c.y:o.pose.y;tmp.set(cx(s)+x,cy(s)+y+(cellOn?c.r+.7:1.15),-s);const d=tmp.distanceTo(cam.position);tmp.project(cam);
   if(tmp.z<1&&Math.abs(tmp.x)<1.05&&Math.abs(tmp.y)<1.05){const m=Math.hypot(tmp.x*Math.min(1.4,cam.aspect+.35),tmp.y);k=.9*(1-ss(22,78,d))*ss(2,5,d)*(mode==='ready'?1:ss(.10,.24,m));o.ex=(tmp.x+1)*.5*innerWidth;o.ey=(1-tmp.y)*.5*innerHeight}}
  k=k<.04?0:Math.round(k*20)/20;o.ek=k;
  /* names never print over each other: a later one moves up */
  if(k){if(!o.ew)o.ew=e.offsetWidth||o.name.length*7.5;for(let n=0;n<3;n++)for(const q of list){if(q===o)break;if(q.ek&&Math.abs(q.ex-o.ex)<(q.ew+o.ew)/2+8&&Math.abs(q.ey-o.ey)<17)o.ey=q.ey-17}}
  if(k)e.style.transform='translate('+o.ex.toFixed(1)+'px,'+o.ey.toFixed(1)+'px) translate(-50%,-100%)';if(k!==o.eo)e.style.opacity=o.eo=k}

 /* ---------- numbers for the screen, about 12 times a second ---------- */
 const H={place:1,total:0,players:[],item:null,hp:1,en:1,state:'ready',lunge:1,gnaw:0,behind:40,warn:'',egg:false,hidden:false,tagged:false};
 function hud(){if(!live||!ui.hud)return;rank();H.players.length=0;H.total=0;for(const o of order){const h=o.hud;h.s=eff(o);h.state=o.state;h.drill=o.you?mode==='egg'?S.drill:0:o.drill;h.tagged=o.you?now<tagEnd:o.tagged;h.bot=!!o.bot;H.players.push(h);H.total++}
  let near=0;for(const c of S.H.cell){const a=c.s-S.s;if(a>-2&&a<(c.pl?55:42)&&c.r>.6)near=Math.max(near,c.pl?2:1)}const run=mode==='play'||mode==='egg';
  H.place=I.place;H.item=item;H.spin=!!pend;H.hp=clamp(S.hp);H.en=S.en;H.state=mode==='hunt'?'hunt':mode==='play'?'swim':mode==='egg'?'egg':mode==='ready'?'ready':'over';H.egg=eggHunt||mode==='egg';H.lunge=lungeT>0||dig>0?0:clamp(1-cool/HUNTER.cooldown);H.gnaw=gnaw;H.behind=run?Math.max(0,S.gapNow):40;H.hidden=!!S.hidden;H.tagged=now<tagEnd;/* shown as it is; the screen has its own words for the follower and the scent */H.warn=mode!=='play'||S.s<95?'':near>1?'Hunter ahead':near?H.hidden?'Hidden':'Exposed':'';ui.hud(H)}

 /* ---------- what the game asks of a mode ---------- */
 const M={track:T,died,step,draw,hud,
  menu(){if(!document.hidden&&ui.menu)ui.menu()},
  broke(){if(!eggWait){eggWait=.5;send({t:'drill',d:1})}},
  /* true: I dealt with this tap myself. Mucus at the egg eats every second tap */
  tap(){if(!live||over||deadT>=0)return true;if(mode==='hunt')return eggHunt?bite1():true;if(mode==='egg'){if(eggWait>0)return true;if(gooT>0&&(oddTap=!oddTap))return true;/* the game adds .032 a tap, the rules decide the rest */S.drill+=EGGFIGHT.tap-.032}return false},
  hidden:h=>h&&!(now<tagEnd),
  gap:s=>deadT>=0?40:Math.max(.01,s-tail()),
  pace(s){let q=s;for(const o of list)if(!o.you&&racing(o))q=Math.max(q,eff(o));return pace(q-s)*(gooT>0?MU.power/.42:1)},
  rival(){let b=0;for(const o of list)if(!o.you&&racing(o)&&!(eggHunt&&EGGFIGHT.slots[o.slot]===S.EX))b=Math.max(b,o.dd);return Math.min(.999,b)},
  rivalX(){let b=-1,x=9;for(const o of list)if(!o.you&&racing(o)&&atEgg(o)&&o.drill>b&&!(eggHunt&&EGGFIGHT.slots[o.slot]===S.EX)){b=o.drill;x=EGGFIGHT.slots[o.slot]}return x},
  anger:()=>now<tagEnd?SC.anger:1,
  won:closeUp,
  closed:clean};
 /* ---------- controls and clean up ---------- */
 const key=e=>{if(!e.repeat&&(e.code==='KeyE'||e.code==='KeyF')&&$('hud').hidden===false)throwItem()},mouse=e=>{if(e.button===2&&e.pointerType==='mouse')throwItem()},noMenu=e=>e.preventDefault(),cv=$('c');
 addEventListener('keydown',key);cv.addEventListener('pointerdown',mouse);cv.addEventListener('contextmenu',noMenu);
 /* a hidden tab gets no frames: keep the bots and the follower going */
 let was=0;const idle=setInterval(()=>{if(!document.hidden||!live||mode==='done'){was=0;return}const n=link.now(),gone=was?Math.min(1.5,(n-was)/1000):0;was=n;now=n;t=(now-at)/1000;if(!over&&deadT<0&&(mode==='play')&&S.s<tail())died('tail');for(let q=gone;q>0;q-=.1)runBots(Math.min(.1,q))},400);
 const off=link.on('*',hear);
 function clean(){if(!live)return;live=false;if(rcLive===api)rcLive=null;if(typeof off==='function')off();else if(link.off)link.off('*',hear);removeEventListener('keydown',key);cv.removeEventListener('pointerdown',mouse);cv.removeEventListener('contextmenu',noMenu);clearInterval(idle);tags.remove();
  for(const m of K.all)scene.remove(m);for(const o of list){dropCell(o);G.swimmer(o.k,null)}for(let i=0;i<4;i++)G.swimmer(i,null);G.mine();scene.onBeforeRender=()=>{};S.EX=-2.3;S.cause='';if(ui.actions===acts)ui.actions=null;if(ui.onThrow===throwItem)ui.onThrow=null;bots=null}
 const acts={throwItem,lunge},api={clean,record,stop(){if(live)G.quit()}};rcLive=api;ui.actions=acts;ui.onThrow=throwItem;
 for(const m of K.all)scene.add(m);G.enter(M,'ready');S.x=S.tx=lane(I.slot);S.y=S.ty=0;S.EX=EGGFIGHT.slots[I.slot];G.mine(I.color);roster(players);
 return api}
