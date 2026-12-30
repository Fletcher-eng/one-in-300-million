/* Acts: looping performances. Arms and legs are solved from where hands and feet should be (see hand, foot), so
   palms stay on hips, bellies and faces, and shoes stay on the floor, whatever the body does. All numbers are in
   adult rest pose metres: shoulder y 1.235, belly z .21, mouth (0,1.47,.2), eyes y 1.645, hip bone y .78, ankle y .09. */
(()=>{
const {sin,cos,abs,min,max,sqrt,floor,atan2,PI}=Math,{ss,cl,mix,hs,turn}=L3,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion;
const E=(x=0,y=0,z=0)=>Q().setFromEuler(new THREE.Euler(x,y,z)),inv=q=>q.clone().conjugate(),fr1=v=>v-floor(v),up=v=>max(0,v),REST={head:1.38,chest:1.1,hips:.78},SIDES=[1,-1],LAG=.07;
/* ---- skeleton helpers (viewer axes: x right, y up, z to camera) */
const off=b=>V(b.position.x,b.position.z,-b.position.y),sd=k=>k>0?'L':'R';
const hard=(p,n,q)=>{const b=p.b[n];p.hq[n]=q;delete p.to[n];b.quaternion.copy(b.userData.q).multiply(new THREE.Quaternion(q.x,-q.z,q.y,q.w))};
const set=(p,n,x=0,y=0,z=0)=>{delete p.hq[n];p.set(n,x,y,z)};
/* where bone n is aimed right now: origin o, turn q, size s, in the space of the model */
const at=(p,n)=>{const b=p.b[n],q=p.hq[n]||E(...(p.to[n]||[0,0,0]));if(n==='hips')return{o:b.position.clone(),q:q.clone(),s:1};const f=at(p,b.parent.name),r=b.userData.q;return{o:off(b).multiplyScalar(f.s).applyQuaternion(f.q).add(f.o),q:f.q.multiply(new THREE.Quaternion(r.x,r.z,-r.y,r.w)).multiply(q),s:f.s*b.scale.x}};
/* two bone solver: aims bones A,B so that the tip lands on T with the joint bending towards pole */
const solve=(p,A,B,tip,T,pole)=>{const F=at(p,p.b[A].parent.name),O=off(p.b[A]).multiplyScalar(F.s).applyQuaternion(F.q).add(F.o),d1=off(p.b[B]),k=F.s*p.b[A].scale.x,a=d1.length()*k,b=tip.length()*k*p.b[B].scale.x,n=T.clone().sub(O),D=cl(n.length(),abs(a-b)+.02,(a+b)*.998);n.normalize();
  const h=(a*a+D*D-b*b)/(2*D),e=pole.clone().addScaledVector(n,-pole.dot(n)).normalize().multiplyScalar(sqrt(up(a*a-h*h))).addScaledVector(n,h),w=n.multiplyScalar(D).sub(e).normalize(),u=e.normalize();
  const qa=Q().setFromUnitVectors(d1.normalize(),u.applyQuaternion(inv(F.q))),q=F.q.clone().multiply(qa),t=tip.clone().normalize(),qb=Q().setFromUnitVectors(t,w.clone().applyQuaternion(inv(q)));return{qa,qb,q:q.multiply(qb),w,t}};
/* arms chase their aim as whole rotations, so they trail softly and never spin the long way round */
const ease=(p,n,q)=>{const o=p.hq[n];hard(p,n,o&&p.k<1?o.clone().slerp(q,p.k):q)};
const fingers=(p,k,c,point)=>{const s=sd(k);set(p,'fing'+s,0,0,-k*c);set(p,'index'+s,0,0,point?k*.3:-k*c);set(p,'thumb'+s,c>.8?.5:0,0,0)};
/* body measures against the adult rest pose: leg l, foot f, torso t, arm a, shoulder w, belly b, hip bone height hip, shoulder height sh */
const size=p=>{const B=p.b,g=n=>B[n]?B[n].scale.x:1,leg=-B.shinL.position.z-B.footL.position.z,f=B.footL.scale.x,t=B.chest.position.z/.22,w=B.armL.position.x/.185,hip=leg+.09*f+.02;return{l:leg/.67,f,t,a:B.foreL.position.length()/.24,w,b:g('spineD'),hw:g('hipsD'),head:B.head.scale.x,foot:B.legL.position.x+B.shinL.position.x+B.footL.position.x,hip,sh:(hip+.455*t)/1.235}};
const fit=(p,on,x,y,z)=>{const m=p.m,h=REST[on];if(!on)return[x*m.sh,y*m.sh,z*m.sh];if(on==='head')return[x,y-h,z];return[min(x,.185)*m.w+up(x-.185)*m.a+up(m.head-1)*.24*ss(1.28,1.5,y),(min(y,1.235)-h)*m.t+up(y-1.235)*m.a,min(z,.22)*m.b+up(z-.22)*m.a]};
/* rubber arms: children have big heads and short arms, so limbs stretch a little when a target is out of reach */
const stretch=(p,s,T)=>{const F=at(p,'chest'),O=off(p.b['arm'+s]).applyQuaternion(F.q).add(F.o),B=[['fore','position'],['hand','position'],['armD','scale'],['foreD','scale']].map(([n,a])=>{const b=p.b[n==='armD'?'arm'+s+'D':n==='foreD'?'fore'+s+'D':n+s];if(!b)return 0;const u=b.userData;u.base=u.base||b[a].clone();return[b[a],u.base]});
  const len=B[0][1].length()+B[1][1].length()+.07,k=cl(T.distanceTo(O)/(len*.985),1,1.6);for(const e of B)e&&e[0].copy(e[1]).multiplyScalar(k)};
/* hand k (1 = L, -1 = R) goes to [x,y,z] measured in the rest pose and carried along by bone `on` ('' = the floor).
   x of pos, palm and pole count outwards from the body. o: palm = where the palm faces, pole = where the elbow goes, curl 0..1.5 */
const hand=(p,k,on,[x,y,z],o={})=>{const s=sd(k),f=on?at(p,on):{o:V(),q:Q(),s:1},v=fit(p,on,x,y,z),T=V(v[0]*k,v[1],v[2]).multiplyScalar(f.s).applyQuaternion(f.q).add(f.o),dir=a=>V(a[0]*k,a[1],a[2]).applyQuaternion(f.q),h=(stretch(p,s,T),off(p.b['hand'+s])),r=solve(p,'arm'+s,'fore'+s,h.clone().add(h.clone().normalize().multiplyScalar(.07)),T,dir(o.pole||[.6,-1,-.5]));
  if(o.palm){const m=V(-.766*k,-.643,0).applyQuaternion(r.q),g=dir(o.palm);for(const v of[m,g])v.addScaledVector(r.w,-v.dot(r.w));r.qb.multiply(Q().setFromAxisAngle(r.t,atan2(r.w.dot(V().crossVectors(m,g)),m.dot(g))))}
  ease(p,'arm'+s,r.qa);ease(p,'fore'+s,r.qb);const w=o.wrist||[0,0,0];set(p,'hand'+s,w[0],w[1]*k,w[2]*k);fingers(p,k,o.curl===undefined?.3:o.curl,o.point)};
/* foot k: ankle at [x,y,z] on the floor plan, toe pitch (+ = toes down) and toe out */
const foot=(p,k,x,y,z,pitch=0,out=.16)=>{const s=sd(k),m=p.m,r=solve(p,'leg'+s,'shin'+s,off(p.b['foot'+s]),V(x*k*m.foot/.11,.09*m.f+(y-.09)*m.l,z*m.l),V(k*.18,.1,1));hard(p,'leg'+s,r.qa);hard(p,'shin'+s,r.qb);hard(p,'foot'+s,inv(r.q).multiply(E(pitch,out*k,0)))};
const limb=(p,k,leg,shin,ft)=>{const s=sd(k);hard(p,'leg'+s,E(leg[0],(leg[1]||0)*k,(leg[2]||0)*k));hard(p,'shin'+s,E(shin));hard(p,'foot'+s,E(ft))};
/* torso. at: [x,y,z] hip shift, or y = hip bone height, hips: turn (angles or quaternion), the rest are angles. Older people stoop. breathe swells the belly */
let count=0;
const ready=p=>{if(!p.hq){p.hq={};p.sd=(count+=1)*3.7;p.m=size(p)}},body=(p,o={})=>{const h=p.b.hips,m=p.m,a=o.at||[0,0,0],old=o.flat?0:ss(56,78,p.age||0),A=(n,d,v=[0,0,0])=>set(p,n,v[0]+d*old,v[1]||0,v[2]||0);
  h.position.set(a[0],o.y===undefined?m.hip+(a[1]-.03*old)*m.l:o.y,a[2]-.03*old);hard(p,'hips',o.hips&&o.hips.isQuaternion?o.hips:E(...(o.hips||[])));A('spine',.15,o.spine);A('chest',.09,o.chest);A('neck',-.02,o.neck);A('head',-.18,o.head);
  const d=p.b.spineD;if(d){d.userData.sy=d.userData.sy||d.scale.y;d.scale.y=d.userData.sy*(1+(o.breathe||0))}};
const plant=(p,w=.115,z=0)=>{for(const k of SIDES)foot(p,k,w,.09,z*k)};
const hang=(p,k,t,z=.05)=>hand(p,k,'chest',[.30,.77,z+sin(t*1.7+k)*.015],{palm:[-1,0,0],pole:[.7,0,-1],curl:.45});
const tempo=(p,t)=>t*(p.age<13?1.22:p.age>60?.78:1),pep=p=>p.age<13?1.2:p.age>60?.6:1;
/* ---- face. o: mouth {close,smile,frown,shout}, lid, brow [tilt (+ worried, - angry),lift], one (extra lift of one brow), eye [down,right], dart 0..1, shut */
const MOODS=[{mouth:{close:.75,smile:1},lid:-.06,brow:[.05,.008]},{mouth:{close:.8,frown:1},lid:.34,brow:[.40,.006],eye:[.16,0]},{mouth:{shout:.8,frown:.15},lid:-.62,brow:[.34,.028]}];
L3.faceFor=(p,t,mood=0,o={})=>{ready(p);const m=Object.assign({},MOODS[mood]||MOODS[0],o),s=p.sd,n=floor(t/1.9),b=t-n*1.9-.35-hs(n+s)*1.2,two=hs(n+s+.5)>.7,bl=(b>0&&b<.13)||(two&&b>.24&&b<.36);
  const d=t/.85+hs(s),i=floor(d),k=ss(0,.12,d-i),D=m.dart===undefined?1:m.dart,g=(j,a)=>mix(hs(i-1+s+j)-.5,hs(i+s+j)-.5,k)*a*D,e=m.eye||[0,0];
  for(const k of SIDES){const q=sd(k);p.turn('lid'+q,m.shut||bl?1.42:m.lid+up(e[0])*.4,0,0);p.turn('eye'+q,(e[0]||0)+g(.3,.22),(e[1]||0)+g(.7,.62),0);p.turn('brow'+q,0,0,-k*m.brow[0]);p.lift('brow'+q,m.brow[1]+(k>0?m.one||0:0))}
  const jump=p.ft===undefined||t<p.ft||t-p.ft>.3;p.ft=t;p.face(m.mouth,jump?1:.35)};
const face=L3.faceFor,talk=t=>abs(sin(t*10.5)*sin(t*4.1+1)),yes=(m,a,b)=>m===0?a:b;
/* a hop: u 0..1, returns height, crouch and air time 0..1 */
const hop=(u,H)=>{const a=cl((u-.22)/.56),y=4*a*(1-a)*H,c=u<.22?sin(u/.22*PI):u>.78?sin((u-.78)/.22*PI):0;return{y,c,air:u>.22&&u<.78?sin(a*PI):0}};
/* four balls, two per hand, relative to the person root (pass p so the arcs fit children too). Hands are ready before the ball, eyes follow */
const JC=1.0,HOLD=.24,IN=.23,OUT=.42,flight=(u,k,g)=>{const a=(u-HOLD)/(1-HOLD);return u<HOLD?[(mix(OUT,IN,ss(0,HOLD,u))+g*.2)*k,1.03-.07*sin(u/HOLD*PI),.40]:[(mix(IN,OUT,a)+g*.2)*k,1.03+4*a*(1-a)*(1+g),.40]};
const big=p=>p&&p.m?up(p.m.head-1):0; /* children throw wider and higher, round their big heads */
L3.ballAt=(t,i,p)=>{if(p)ready(p);const k=i%2?-1:1,s=p?p.m.sh*(p.size||1):1;return flight(fr1(t/JC+floor(i/2)*.5+(i%2)*.25),k,big(p)).map(v=>v*s)};
const jugHand=(t,k,g)=>{const u=fr1((t/JC+(k<0?.25:0))*2)/2;return u<HOLD?flight(u,1,g):[mix(IN,OUT,ss(HOLD,.5,u))+g*.2,1.03-.04*sin((u-HOLD)/(.5-HOLD)*PI),.40]};
/* lying on the back, head to the left of the screen, rolled a little so the face shows */
const lie=roll=>Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0,0,-1),V(-1,0,0),V(0,1,0))).multiply(E(0,-roll,0));
const steps=(p,ph,len,high,kick,w=.1)=>{for(const k of SIDES){const a=ph+(k>0?0:PI),s=up(-sin(a));foot(p,k,w,.09+s*high+kick*up(-cos(a))*.06,len*cos(a)-kick*s*.18,s*kick*1.1+up(-cos(a))*.35-up(cos(a))*.12,.08)}};

Object.assign(L3.ACTS,{
idle(p,t,{mood=0}){t=tempo(p,t);const s=sin(t*1.7),b=sin(t*2.6);body(p,{at:[.028*s,-.012-.008*b,0],hips:[0,0,-.035*s],spine:[mood===1?.16:.02,0,.03*s],chest:[mood===1?.14:mood===2?-.12:b*.02,.05*s,.02*s],head:[mood===1?.22:b*.02,.14*sin(t*.9),-.06*s]});plant(p);
  if(mood===2)for(const k of SIDES)hand(p,k,'chest',[.27,1.27+sin(t*24+k)*.008,.30],{palm:[0,0,1],curl:-.1});else{hang(p,1,t);if(mood===1)hang(p,-1,t,.1);else hand(p,-1,'hips',[.215,.90,.05],{pole:[1,0,-.5],palm:[-1,0,0]})}face(p,t,mood)},
walk(p,t,{mood=0}){t=tempo(p,t);const e=mood===1?.6:1,ph=t*(mood===1?5.6:mood===2?10:8.2)+.6,c=cos(ph);body(p,{at:[-.02*sin(ph),-.062+.05*abs(sin(ph)),0],hips:[0,-.14*c,.05*sin(ph)],spine:[mood===1?.2:.03,.1*c,0],chest:[mood===1?.14:-.05,.2*c*e,-.03*sin(ph)],head:[(mood===1?.3:-.04)+.05*sin(ph*2),-.14*c*e,.07*sin(ph)]});steps(p,ph,.21*e,.27*e,.35);
  for(const k of SIDES){const f=-c*k*e;hand(p,k,'chest',[.31,.90+up(f)*.26,.06+f*.29],{palm:[-1,0,0],pole:[.3,-.5,-1],curl:1.1})}face(p,t,mood)},
run(p,t,{mood=0}){t=tempo(p,t);const ph=t*15,c=cos(ph);body(p,{at:[0,-.07+.07*abs(sin(ph)),-.03],hips:[.12,-.18*c,.06*sin(ph)],spine:[.12,.12*c,0],chest:[.06,.24*c,0],head:[-.18+.07*sin(ph*2),-.2*c,.10*sin(ph*.5)]});steps(p,ph,.27,.2,1.1);
  for(const k of SIDES){const a=ph*.75+(k>0?0:2.4);hand(p,k,'chest',[.44+.06*cos(a),1.40+.18*sin(a),.12+.16*cos(a)],{palm:[0,0,1],pole:[1,-.7,-.3],curl:-.1,wrist:[0,0,.4*sin(a*2)]})}face(p,t,mood,yes(mood,{mouth:{shout:.55,smile:.8},lid:-.35,brow:[.2,.02]}))},
sit(p,t,{mood=0}){t=tempo(p,t);const y=.45/(p.size||1)+.095*p.m.hw,g=(y-.09*p.m.f)/p.m.l+.09,s=sin(t*1.8),b=sin(t*2.6);body(p,{y,at:[0,0,-.02],hips:[-.04,0,.02*s],spine:[mood===1?.24:.06,0,.03*s],chest:[mood===1?.16:b*.02,.06*s,.02*s],head:[mood===1?.25:.02+b*.02,.14*sin(t),-.07*s]});
  for(const k of SIDES){const w=(mood===1?.25:.62)*up(sin(t*4.4+(k>0?0:PI)));foot(p,k,.12,max(.09,g-.43)+w*.22,.36+w*.26,-w*.6)}
  for(const k of SIDES)if(mood===2)hand(p,k,'head',[.175,1.53,.16],{palm:[-1,0,-.4],pole:[.5,-1,.1],curl:.1});else hand(p,k,'hips',[.15,.93+.012*sin(t*4.4+k),.27],{palm:[0,-1,0],pole:[1,-.2,-.6],curl:.35});face(p,t,mood)},
babysit(p,t,{mood=0}){const f=sin(t*13),w=sin(t*2.9),on=mix(.35,1,ss(-.3,.4,sin(t*2.3+1)));body(p,{y:.12*p.m.hw+.014*abs(sin(t*6.5))*on,at:[0,0,-.1],hips:[-.05,.08*w,.05*w],spine:[.1,0,-.05*w],chest:[.04*f*on,0,0],neck:[.05*sin(t*3.7),0,.09*w],head:[.02+.13*sin(t*3.7+.6),.16*sin(t*2.1),.17*sin(t*2.9+.7)]});
  for(const k of SIDES){const c=up(sin(t*6.5+k));limb(p,k,[-1.51-.12*c,0,.38],.12+.1*c,-.25+.3*c);hand(p,k,mood===1?'head':'chest',mood===1?[.12,1.62+.02*f,.25]:[.44,1.26+.24*f*on,.14],{palm:mood===1?[0,0,-1]:[0,-1,.2],pole:[1,-.6,-.2],curl:mood===1?1.2:0})}
  face(p,t,mood,yes(mood,{mouth:{shout:.25+.3*on,smile:1},lid:-.25,brow:[.12,.018]},mood===1?{mouth:{shout:.7,frown:1},shut:1,brow:[.45,.006]}:{}))},
cheer(p,t,{mood=0}){t=tempo(p,t);const e=pep(p)*(mood===1?.45:1),h=hop(fr1(t*1.55+.42),.25*e),f=sin(t*22),s=floor(t*1.55+.42)%2?1:-1;body(p,{at:[0,h.y-.13*h.c-.01,0],hips:[-.06*h.air,.12*s*h.air,0],spine:[.12*h.c-.08*h.air,0,0],chest:[-.12*h.air,0,.05*s*h.air],head:[.12*h.c-.16*h.air,0,.12*s*h.air]});
  for(const k of SIDES){foot(p,k,.12+.10*h.air,.09+h.y*(k===s?1.5:.9),-.16*h.air*(k===s?1.2:.4),.7*h.air);hand(p,k,'chest',[.40+.05*f*k-.03*h.c,1.71-.20*h.c+(mood===1?-.2:0),.10],{palm:[-.2,0,1],pole:[1,-.3,-.2],curl:mood===2?-.15:(k>0?1.35:.0),wrist:[0,0,.2*f]})}
  face(p,t,mood,yes(mood,{mouth:{shout:.55+.4*h.air,smile:1},lid:-.2,brow:[.14,.012+.014*h.air],dart:.3}))},
wave(p,t,{mood=0}){t=tempo(p,t);const e=mood===1?.35:1,f=sin(t*(mood===1?4.5:12)),s=sin(t*2.4);body(p,{at:[.05*e,-.03+.012*abs(sin(t*6))*e,0],hips:[0,-.06,-.05*e],spine:[mood===1?.16:0,0,.09*e+.02*s],chest:[mood===1?.12:-.05,0,.06*e+.03*f*e],head:[mood===1?.2:-.03,-.06,-.14*e-.05*s]});plant(p,.13);
  hand(p,-1,'chest',[.36+.13*f*e,mood===1?1.46:1.63,mood===1?.24:.17],{palm:[0,0,1],pole:[mood===1?.3:1,mood===1?-1:-.5,-.1],curl:mood===1?.5:-.05,wrist:[0,0,-.35*f*e]});if(mood===2)hand(p,1,'head',[.16,1.50,.18],{palm:[-1,0,-.4],curl:0});else hang(p,1,t);face(p,t,mood,yes(mood,{mouth:{shout:.3+.3*talk(t),smile:1},dart:.4}))},
sad(p,t,{mood=1}){t=tempo(p,t);const u=fr1(t/2.7+.12),sg=ss(0,.35,u)*(1-ss(.35,.55,u)),n=u>.7&&u<.92?up(sin((u-.7)/.22*PI*3)):0;body(p,{at:[.02*sin(t),-.045+.02*sg,0],hips:[.04,0,.03*sin(t)],spine:[.20-.10*sg,0,0],chest:[.20-.20*sg-.05*n,.03*sin(t*1.1),0],neck:[.10-.05*sg,0,0],head:[.10-.10*sg-.12*n,.12*sin(t*1.2),.09]});foot(p,1,.12,.09,0);foot(p,-1,.11,.10,.05+.05*sin(t*2.4),.15);
  for(const k of SIDES)hand(p,k,'chest',[.235,.76+.05*sg,.17+.02*sin(t*2+k)],{palm:[-1,0,-.4],pole:[.8,0,-1],curl:.35});face(p,t,1,{mouth:sg>.6?{shout:.18,frown:.7}:{close:.85,frown:1},lid:.34-.2*n,eye:[.24-.1*n,.12*sin(t*1.2)],brow:[.46,.004+.010*sg],dart:.4})},
cry(p,t){t=tempo(p,t);const q=sin(t*19),r=t*8,b=ss(-.2,.6,sin(t*2.3));body(p,{at:[0,-.05+.008*q,0],hips:[.03,0,0],spine:[.16+.02*q,0,0],chest:[.10+.045*q-.10*b,0,.02*sin(t*3)],neck:[.05,0,0],head:[.12-.20*b+.02*q,.05*sin(t*3),.09*sin(t*2.6)]});plant(p,.09);
  for(const k of SIDES)hand(p,k,'head',[.115+.018*cos(r+k),1.625+.022*sin(r+k),.278],{palm:[-.1,0,-1],pole:[.8,-1,.1],curl:1.35});face(p,t,1,{mouth:{shout:.35+.45*b+.08*q,frown:1},shut:1,brow:[.5,.004+.004*q]})},
work(p,t,{mood=0}){t=tempo(p,t);const u=fr1(t/2.75),ok=ss(.66,.73,u)*(1-ss(.95,1,u)),b=1-ok,f=t*15;body(p,{at:[.02*sin(t*3),-.03,0],hips:[.04*b,0,0],spine:[.09*b-.06*ok,.03*sin(t*4)*b,0],chest:[.10*b-.08*ok,.05*sin(t*7.5)*b,0],neck:[.04*b,0,0],head:[.10*b-.04*ok+.10*ok*sin(t*13),.08*sin(t*3.1)*b,.09*b*sin(t*1.7)-.12*ok]});plant(p,.13,.03);
  for(const k of SIDES)hand(p,k,'chest',ok>.5&&mood===0?[.20,.93,.27]:[.13+.05*sin(f*.5+k),1.10+.06*sin(f+k*1.57),.42+.03*cos(f*.7+k)],{palm:ok>.5?[-1,0,-.6]:[-.3,-1,0],pole:[1,-.4,-.6],curl:.75+.3*sin(f*1.3+k)*b});
  face(p,t,mood,ok>.4?yes(mood,{mouth:{close:.4,smile:1},lid:.05,brow:[.1,.02],one:.012,eye:[.2,0],dart:.2}):{mouth:{close:.9,frown:mood===1?1:.45},lid:.18,brow:mood===0?[-.32,-.014]:MOODS[mood].brow,eye:[.30,.10*sin(t*6)],dart:.2})},
juggle(p,t,{mood=0}){const s=sin(t*2*PI/JC*2),lead=[0,1,2,3].map(i=>L3.ballAt(t,i)).reduce((a,b)=>b[1]>a[1]?b:a);body(p,{at:[.02*sin(t*3.14),-.05+.018*s,0],spine:[-.02,0,.03*sin(t*3.14)],chest:[-.05,0,0],head:[-.16,lead[0]*.35,.05*sin(t*3.14)]});foot(p,1,.14,.09,.02);foot(p,-1,.14,.09,-.02);
  for(const k of SIDES){const q=jugHand(t+LAG,k,big(p));hand(p,k,'',[q[0],q[1]-.075,q[2]],{palm:[0,1,0],pole:[.5,-1,-.6],curl:.35})}face(p,t,mood,yes(mood,{mouth:{shout:.18,smile:.8},lid:-.3,brow:[.15,.018],eye:[-(lead[1]-1.45)*.55,lead[0]*1.1],dart:0}))},
dance(p,t,{mood=0}){t=tempo(p,t);const e=mood===1?.6:1,b=t*PI*2*1.05,s=sin(b),d=abs(cos(b)),B=fr1(t/2.75)>.55;body(p,{at:[.085*s*e,-.10+.06*d,0],hips:[0,.22*s*e,.13*s*e],spine:[0,-.12*s,-.16*s*e],chest:[-.04+.08*d,-.16*s,-.10*s*e],neck:[.10*d,0,0],head:[-.05+.13*d,.12*s,.20*s*e]});
  for(const k of SIDES){const l=up(-s*k-.35)*1.5;foot(p,k,.17+.05*l,.09+.08*l,.10*l,.55*l,.3);hand(p,k,'chest',B?[.27,1.19+.05*s*k,.22]:[.33+.10*s*k,1.35+.30*s*k*e,.20],{palm:B?[-.3,-.3,-1]:[0,0,1],pole:B?[1,.9*cos(b*2),-.1]:[1,-.6,-.2],curl:B?1.1:1.0,point:!B})}
  face(p,t,mood,yes(mood,{mouth:{shout:.35+.2*d,smile:1},lid:B?.1:-.1,brow:[.1,.014],one:B?.014:0,dart:.3}))},
fall(p,t,{mood=2}){const j=fr1(t/1.1),k=j<.4?sin(j*48)*(1-j/.4):0;body(p,{flat:1,y:.155*p.m.b,at:[.18*p.m.t,0,0],hips:lie(.5),spine:[.02,0,.05],chest:[.02+.015*sin(t*3),0,-.05],neck:[.16,-.3,0],head:[.06,-.62+.08*sin(t*3),.12*sin(t*3+1)]});limb(p,1,[-1.45+.12*k,0,.12],.55+.45*k,.15+.4*k);limb(p,-1,[-.06,.1,.24],.12,.35+.05*sin(t*2));
  hand(p,1,'chest',[.30,1.0,.26+.03*k],{palm:[-1,0,-.6],pole:[1,0,.1],curl:.2});hand(p,-1,'chest',[.56,1.42,.24],{palm:[0,0,1],pole:[0,-1,.2],curl:.1+.12*sin(t*7)});face(p,t,mood,{mouth:{shout:.35+.12*sin(t*3),frown:.6},lid:.12,brow:[.36,.02],dart:0});for(const k of SIDES)p.turn('eye'+sd(k),.30*sin(t*7+k*.9),.30*cos(t*7+k*.9),0)},
point(p,t,{mood=0}){t=tempo(p,t);const j=sin(t*15)*.5+sin(t*6.3)*.5,tk=talk(t),st=up(sin(t*7.5));body(p,{at:[.05,-.05+.014*st,.03],hips:[.05,.42,.02*j],spine:[.10+.03*j,.06*j,0],chest:[.10+.04*j,-.06+.05*j,0],head:[.02+.09*j,.08*j,.10*sin(t*5)]});foot(p,1,.13,.09,.13,-.25*st,.4);foot(p,-1,.14,.09,-.08,0,-.1);
  hand(p,1,'chest',[.52-.09*up(sin(t*13)),1.33+.10*sin(t*7.5),.33+.03*j],{palm:[-.4,-1,0],pole:[1,-.8,-.2],curl:.12});hand(p,-1,'hips',[.215,.90,.05+.03*j],{pole:[1,0,-.4],palm:[-1,0,0],curl:1.2});
  face(p,t,mood,yes(mood,{mouth:{shout:.15+tk*.95,close:(1-tk)*.35,frown:.45},lid:.10,brow:[-.42,-.022],eye:[.05,.2],dart:.3}))},
panic(p,t){t=tempo(p,t);const ph=t*21,q=sin(t*31);body(p,{at:[.05*sin(t*5),-.075+.045*abs(sin(ph)),0],hips:[.04,-.12*cos(ph),.05*sin(ph)],spine:[.03,0,.08*sin(t*5)],chest:[-.06,.1*cos(ph),0],head:[-.06,.34*sin(t*9),.07*q]});steps(p,ph,.10,.17,.6,.13);
  for(const k of SIDES)hand(p,k,'head',[.262,1.715+.008*q,.06],{palm:[-1,0,-.1],pole:[1,-.1,.2],curl:.15});face(p,t,2,{mouth:{shout:.95+.12*q,frown:.35},brow:[.42,.03],eye:[0,.35*sin(t*9+.8)],dart:.3})},
sleep(p,t){const b=sin(t*2.3),i=ss(-.6,.8,b);body(p,{flat:1,y:.15*p.m.b,at:[.18*p.m.t,0,0],hips:lie(.35),breathe:.17*i,chest:[-.03*i,0,0],neck:[.16,-.25,0],head:[.04-.05*i,-.5,.05]});limb(p,1,[-.10,.1,.10],.18,.3);limb(p,-1,[-.02,.15,.12],.04,.42+.04*b);
  hand(p,1,'chest',[.05,.93,.235+.035*i],{palm:[0,0,-1],pole:[1,0,.1],curl:.25});hand(p,-1,'chest',[.09,1.05,.20+.028*i],{palm:[0,0,-1],pole:[1,0,.1],curl:.25});const o=i+(b>.2?.10*sin(t*42):0);face(p,t,0,{mouth:{shout:.55*o,close:.85*(1-i),smile:.35},shut:1,brow:[.18,.006+.006*i]})},
proud(p,t,{mood=0}){t=tempo(p,t);const r=ss(.1,.7,sin(t*2.6)),s=sin(t*1.9);body(p,{at:[0,-.022+.055*r,.02],hips:[.04,.06*s,0],spine:[-.10,0,.02*s],chest:[-.17-.05*r,.07*s,0],neck:[-.02,0,0],head:[-.05-.09*r,.20*s,.07]});for(const k of SIDES){foot(p,k,.15,.09+.055*r,-.012*r,.42*r,.3);hand(p,k,'hips',[.215,.90,.05],{pole:[1,.1,-.3],palm:[-1,0,0],curl:.9})}
  face(p,t,mood,yes(mood,{mouth:{close:.95,smile:1},lid:.24,brow:[.0,.006],one:.022+.016*r,eye:[.1,.2*s],dart:.3}))},
sing(p,t,{mood=0}){t=tempo(p,t);const s=sin(t*2.9),n=ss(-.5,.5,sin(t*4.6+.8)),v=sin(t*34)*.06;body(p,{at:[.045*s,-.035+.012*n,0],hips:[0,.08*s,.06*s],spine:[-.05*n,0,-.07*s],chest:[-.08*n,.10*s,0],neck:[-.05*n,0,0],head:[.05-.18*n,.05*s,.13*s]});foot(p,1,.15,.09,.02,-.3*up(sin(t*9.2)));foot(p,-1,.14,.09,0);
  hand(p,-1,'head',[.10,1.34,.275],{palm:[.8,0,-.3],pole:[1,-.6,.2],curl:1.35});hand(p,1,'chest',[.45,1.24+.20*n,.20+.05*s],{palm:[0,.8,.6],pole:[.4,-1,-.2],curl:-.05+.15*sin(t*5)});face(p,t,mood,{mouth:mood===1?{shout:.2+.65*n+v,frown:.9}:{shout:.15+.95*n+v,smile:.45},lid:.25,shut:n>.75,brow:[mood===2?.34:.34*n,.010+.018*n],dart:.3})},
read(p,t,{mood=0}){t=tempo(p,t);const u=fr1(t/.92),x=mix(-1,1,min(1,u/.84))*(1-ss(.86,1,u)*2),f=ss(.78,.84,fr1(t/2.75))*(1-ss(.92,1,fr1(t/2.75)));body(p,{at:[.025*sin(t*1.5),-.03,0],hips:[0,0,-.03*sin(t*1.5)],spine:[-.02,0,.03*sin(t*1.5)],chest:[.02,0,0],neck:[.10,0,0],head:[.13+.03*sin(t*2),x*.09,.06*sin(t*1.5)]});plant(p,.12);
  hand(p,1,'chest',[.155-.08*f,1.07+.08*f,.36+.04*f],{palm:[-.6,.5,-.4],pole:[.8,-1,-.3],curl:.55});hand(p,-1,'chest',[.155,1.07,.36],{palm:[-.6,.5,-.4],pole:[.8,-1,-.3],curl:.55});face(p,t,mood,Object.assign({},MOODS[mood],{eye:[.32,x*.30],dart:0,lid:mood===2?-.6:0},mood?{}:{one:.012}))},
drum(p,t,{mood=0}){t=tempo(p,t);const b=t*PI*2*1.8,n=abs(cos(b)),d=k=>Math.pow(.5+.5*sin(b+(k>0?0:PI)),1.6);body(p,{at:[.03*sin(b*.5),-.06+.02*n,0],hips:[.03,.06*sin(b),0],spine:[.06+.05*n,0,0],chest:[.05+.05*n,.13*sin(b),0],neck:[.16*n,0,0],head:[-.12+.34*n,.05*sin(b),.12*sin(b*.5)]});foot(p,1,.17,.09,.04,-.35*n);foot(p,-1,.16,.09,0);
  for(const k of SIDES){const h=d(k);hand(p,k,'chest',[.20+.10*h,.96+.42*h,.40-.10*h],{palm:[-.6,-1,0],pole:[1,-.5,-.4],curl:1.35,wrist:[-.35*h,0,0]})}face(p,t,mood,yes(mood,{mouth:{shout:.35+.3*n,smile:.8},lid:.12,brow:[-.18,.004],dart:.3}))},
sip(p,t,{mood=0,chew=0}){t=tempo(p,t);const u=fr1(t/2.6+.17),a=ss(.02,.18,u)*(1-ss(.42,.6,u)),c=chew?sin(t*17):0,ch=u>.42?1:0;body(p,{at:[.02*sin(t*2),-.025,0],hips:[0,0,.02*sin(t*2)],spine:[-.02,0,-.02],chest:[-.04*a,.06*a,0],neck:[chew?.06*a:-.04*a,0,0],head:[chew?.05*a+.03*c*ch:-.20*a+.03,-.08*a,.06*a+.06*ch*sin(t*3)]});plant(p,.12);
  hand(p,-1,'head',[mix(.24,.075,a),mix(1.10,1.42,a),mix(.36,.295,a)],{palm:[-1,0,-.15],pole:[1,-.6,0],curl:1.0});if(mood===2)hand(p,1,'chest',[.30,1.25,.28],{palm:[0,0,1],curl:0});else hand(p,1,'hips',[.215,.90,.05],{pole:[1,0,-.4],palm:[-1,0,0]});
  face(p,t,mood,yes(mood,a>.6?{mouth:chew?{shout:.5}:{close:.55},lid:chew?-.2:.3,eye:[.25,-.05],brow:[.12,.018],dart:0}:chew?{mouth:{close:.72+.28*c,smile:.4+.4*c},brow:[.1,.010+.006*c]}:{mouth:{close:.9,smile:1},shut:u>.62&&u<.8}))},
hug(p,t,{mood=0}){t=tempo(p,t);const s=sin(t*3.2),q=ss(.2,.9,sin(t*3.2*.5+1));body(p,{at:[.05*s,-.03,.02],hips:[.02,.05*s,.05*s],spine:[.06,0,-.03*s],chest:[.09+.04*q,.05*s,-.04*s],neck:[.03,0,.05],head:[.06,.06*s,.20+.04*s]});for(const k of SIDES)foot(p,k,.14,.09+.03*up(-s*k),0,.25*up(-s*k));
  hand(p,1,'chest',[.06,1.23+.02*q,.44-.03*q],{palm:[0,0,-1],pole:[1,-.25,.2],curl:.4});hand(p,-1,'chest',[.07,1.12,.42-.03*q],{palm:[0,0,-1],pole:[1,-.25,.2],curl:.4+.2*sin(t*8)});face(p,t,mood,yes(mood,{mouth:{close:.7,smile:1},shut:fr1(t/2.75)<.72,brow:[.26,.014]},mood===1?{shut:1}:{}))},
laugh(p,t){t=tempo(p,t);const q=sin(t*24),r=ss(-.7,.7,sin(t*2.6+.9)),s=sin(t*1.3);body(p,{at:[0,-.075+.014*q*r,.05*r],hips:[-.05*r,0,.02*q],spine:[mix(.20,-.20,r)+.03*q,0,.04*s],chest:[mix(.16,-.14,r)+.05*q,0,.03*s],neck:[.05-.1*r,0,0],head:[mix(.10,-.18,r)+.05*q,.12*s,.10*sin(t*2.6)]});foot(p,1,.15,.09+.07*up(sin(t*5.2)),.03);foot(p,-1,.14,.09,0);
  for(const k of SIDES)hand(p,k,'chest',[.085,(k>0?1.01:1.11)+.012*q,.25],{palm:[0,0,-1],pole:[1,-.1,.1],curl:.3});face(p,t,0,{mouth:{shout:.75+.25*q,smile:1},shut:sin(t*2.6+.4)>-.75,lid:.3,brow:[.30,.016+.006*q],dart:0})}
});
/* every act: measure the person once, then note how far the arms may move this frame (k 1 = snap on the first frame or after a jump in time) */
for(const n in L3.ACTS){const f=L3.ACTS[n];L3.ACTS[n]=(p,t,o)=>{ready(p);const d=t-p.at;p.k=d>=0&&d<.3?1-Math.exp(-d/LAG):1;p.at=t;f(p,t,o||{})}}
L3.ACTS.eat=(p,t,o)=>L3.ACTS.sip(p,t,Object.assign({chew:1},o));
})();
