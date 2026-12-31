/* Bot brains. Each bot swims by the same rules as a player and is worse than a machine on purpose: it looks late, misjudges and hesitates */
import {SPEED,followAt,pace,ITEMS,HUNTER,EGGFIGHT,RACE} from './rules.js';
import {START,STOP,FORK,radius,reach,layer,random,makeTrack} from './track.js';

/* look: units seen ahead. think: seconds between choices. miss: chance a danger goes unseen. lapse: chance a second to stop paying attention for a moment. err: misjudged distance. hand: steering speed. dodge: chance to react to a mucus bomb.
   react: delay to that reaction. wait: seconds an item is held. dash: how much energy is spent. wrong: chance of the wrong fork. taps: a second. aim: how well a hunter lines up */
const BOT_LEVEL={
 easy:{look:32,think:.38,miss:.22,err:1.35,lapse:.09,hand:15.5,dodge:.30,react:.55,wait:[3,8],dash:.2,wrong:.12,taps:5.2,aim:4.5,pull:.6},
 normal:{look:41,think:.28,miss:.16,err:1.0,lapse:.05,hand:18.5,dodge:.55,react:.38,wait:[1,4],dash:.75,wrong:.03,taps:6.7,aim:1.5,pull:.9},
 hard:{look:56,think:.2,miss:.07,err:.6,lapse:.02,hand:24,dodge:.72,react:.27,wait:[.5,2.5],dash:1,wrong:.005,taps:7.4,aim:.8,pull:1.1}};
/* how thick the swarm is in each layer: chance to be hidden and to be in someone's wake when level with it. Measured from the real swarm */
const BOT_CROWD=[1,.95,.32,.26,.28,.2,.1],BOT_WAKE=[.75,.8,.4,.35,.35,.3,.15];
const BOT_TOUCH=3.4,botClamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),botRound=v=>Math.round(v*100)/100;
/* first index with s at or past q */
const botFrom=(l,q)=>{let a=0,b=l.length;while(a<b){const m=a+b>>1;l[m].s<q?a=m+1:b=m}return a};
/* steady 0..1 noise for one bot and one thing */
const botHash=(a,b)=>{let h=Math.imul(a^b*0x9E3779B1,0x85EBCA6B);h^=h>>>13;h=Math.imul(h,0xC2B2AE35);return((h^h>>>16)>>>0)/4294967296};

class Brain{
 constructor(B,id,start={}){
  this.B=B;this.id=id;this.R=random(B.random()*2**31|0);this.key=B.random()*2**31|0;
  this.level=BOT_LEVEL[start.level]?start.level:B.level;const L=this.L={...BOT_LEVEL[this.level],...start.traits},vary=k=>1+(this.R()-.5)*k;
  for(const k of['look','think','err','hand','react','dash','aim','pull'])L[k]*=vary(.5);
  L.taps*=vary(.08);L.dodge=botClamp(L.dodge*vary(.4));this.brave=this.R();
  this.slot=start.slot??(+String(id).replace(/\D/g,'')||1)-1&3;this.reset(start)}
 reset(o={}){
  Object.assign(this,{s:+o.s||0,x:Number.isFinite(o.x)?o.x:EGGFIGHT.slots[this.slot]*.5,y:+o.y||0,v:o.v??0,hp:o.hp>0?+o.hp:1,en:o.en??1,item:o.item||null,drill:+o.drill||0});
  this.tx=this.x;this.ty=this.y;this.send=this.R()/RACE.stateHz;this.drillT=0;this.mode='swim';this.life();
  if(o.state==='hunt')this.hunt()}
 /* everything that starts fresh with a new life */
 life(){Object.assign(this,{inv:0,safe:0,slow:0,mud:0,tag:0,rub:0,hid:false,wake:false,off:30,crowdT:0,cx:0,cy:0,cells:new Map(),ate:new Set(),asked:new Map(),scare:null,wave:-999,waveT:2,armT:1,arm:null,
  plan:0,want:null,dash:false,tired:false,rest:0,fork:0,useT:0,dodge:null,tap:0,odd:false,gooBy:null,gooEnd:0,tagBy:null,clock:0,told:0})}
 die(why,by=null){if(this.mode!=='swim'&&this.mode!=='egg')return;if(!by&&why!=='fork')by=this.clock<this.gooEnd?this.gooBy:why==='cell'&&this.tag>0?this.tagBy:null;if(by===this.id)by=null;this.mode='dead';this.told=0;this.why=why;this.by=by;this.item=null}
 reborn(m){this.life();Object.assign(this,{mode:'swim',s:m.s,x:m.x,y:m.y,tx:m.x,ty:m.y,v:32,hp:HUNTER.reborn,en:1,safe:HUNTER.safe,drill:0,item:null})}
 hurt(d,why,slow,by=null){if(this.inv>0||this.safe>0)return;this.hp-=d;this.inv=.9;this.slow=slow;this.B.note(this,'hurt',why);if(this.hp<=0)this.die(why,by)}
 burn(d,why,by=null){if(this.safe>0)return;this.hp-=d;if(this.hp<=0)this.die(why,by)}

 hear(m,now){const me=this.id;switch(m.t){
  case'took':if(m.id===me){this.item=m.kind;const w=this.L.wait;this.useT=this.clock+1.3+w[0]+this.R()*(w[1]-w[0])}break;
  case'throw':if(this.mode==='swim'&&(m.to===me||m.kind==='mucus')){const late=this.L.react*(.75+this.R()*.7);
   if(m.kind==='mucus'&&this.R()<this.L.dodge)this.dodge={x:m.x,y:m.y,s:m.s,at:m.at,go:now+late*1000};
   if(m.kind==='mucus')this.B.note(this,'aimed',m)}break;
  case'bitten':if(m.to===me&&this.mode==='swim'&&!(this.safe>0)){this.hp-=HUNTER.bite;this.slow=.6;this.inv=.9;this.B.note(this,'hurt','bite');if(this.hp<=0)this.die('bite',m.by)}break;
  case'gnawed':if(m.to===me)this.drill=Math.max(0,this.drill-HUNTER.eggBite);break;
  case'hunter':if(m.id===me&&this.mode!=='hunt')this.hunt();break;
  case'swap':if(m.id===me)this.reborn(m);else if(m.out===me&&this.mode!=='hunt')this.hunt();break}}

 /* ---------- swimming ---------- */
 swim(dt,now,t,W,out){
  const L=this.L,T=this.B.track,z=layer(this.s),R=this.R;
  this.crowd(dt,z);this.things(dt,now,t,W);if(this.mode!=='swim')return;
  /* sprint in bursts, more when something is wrong */
  const gap=this.s-followAt(t),scared=gap<24||this.tag>0&&!this.hid&&this.brave>.35;
  if(this.en<=.03)this.tired=true;if(this.en>.25)this.tired=false;
  if((this.rest-=dt)<0){this.rest=.4+R()*.8;this.dash=this.dash?this.en>.08+(1-L.dash)*.35:this.en>.45+(1-L.dash)*.4&&R()<.35+L.dash*.5}
  const fast=(this.dash||scared||this.s>STOP-100)&&!this.tired&&this.en>.02;this.fast=fast;
  this.en=botClamp(this.en+(fast?-.27:this.wake?.26:.13)*dt);
  const goal=((fast?SPEED.sprint:SPEED.base)-(z===5?SPEED.throatDrag:0)+(z===6?SPEED.eggRush:0))*pace(W.lead-this.s);
  this.slow=Math.max(0,this.slow-dt);this.mud=Math.max(0,this.mud-dt);
  if(t<.1&&this.v<30)this.v=30;
  const drag=Math.min(this.slow>0?.42:1,this.mud>0?ITEMS.mucus.power:1);
  this.v+=(goal*drag-this.v)*Math.min(1,dt*4);const was=this.s;this.s+=this.v*dt;this.hp=botClamp(this.hp+(.008+(RACE.heal||0))*dt,-1);
  if(gap<=0)return this.die('tail');
  /* steer: a hand moves the aim point, the body follows it */
  if((this.plan-=dt)<0){this.plan=R()<L.lapse*L.think?1+R():L.think*(.7+R()*.6);this.choose(t,W)}
  this.dodging(now);this.move(dt,L.hand*(this.dodge&&this.dodge.on||this.near?1.35:1));
  if(this.s>FORK-34&&this.s<FORK){const k=botClamp((this.s-FORK+34)/28),e=k*k*(3-2*k)*Math.min(1,dt*7),h=(this.tx||-T.side*.01)>0?1:-1;this.tx+=(h*7.5-this.tx)*e;this.ty-=this.ty*e}
  if(this.s>=FORK&&was<FORK&&this.x*T.side<0)return this.die('fork');
  if(this.s>=STOP){this.s=STOP;this.mode='egg';this.tap=.5+R()*.4;return}
  this.gather(now,out);if(this.item&&this.clock>this.useT)this.use(W,out)}

 move(dt,hand){const w=this.want;
  if(w){const dx=w.x-this.tx,dy=w.y-this.ty,d=Math.hypot(dx,dy);if(d>.05){const k=Math.min(1,hand*dt/d);this.tx+=dx*k;this.ty+=dy*k}}
  const lim=reach(this.s),l=Math.hypot(this.tx,this.ty);if(l>lim){this.tx*=lim/l;this.ty*=lim/l}
  const k=Math.min(1,dt*15);this.x+=(this.tx-this.x)*k;this.y+=(this.ty-this.y)*k}

 /* the swarm, as one drifting crowd: it settles 32 ahead of a steady swimmer and a sprint catches it up */
 crowd(dt,z){
  this.off+=(Math.max(29,this.v>41?35.5:this.v)*(1-botClamp((this.off-32)/90,-.12,.3))-this.v)*dt;this.off=Math.max(-12,this.off);
  if((this.crowdT-=dt)<0){const R=this.R,k=Math.exp(-this.off*this.off/900),a=R()*6.283,r=reach(this.s)*.6*R();this.crowdT=.4+R()*.8;this.cx=Math.cos(a)*r;this.cy=Math.sin(a)*r;
   const seek=this.tag>0||this.near?1.35:1;this.hid=R()<BOT_CROWD[z]*k*seek;this.wake=R()<BOT_WAKE[z]*k}
  this.cover=this.hid&&!(this.tag>0);
  if(this.tag>0){this.rub=this.hid?this.rub+dt:Math.max(0,this.rub-dt*.5);this.tag=this.rub>ITEMS.scent.shake?0:Math.max(0,this.tag-dt);if(!this.tag)this.B.note(this,this.rub>ITEMS.scent.shake?'shaken':'faded')}}

 /* everything that can hurt */
 things(dt,now,t,W){
  const T=this.B.track,s=this.s,R=this.R,B=this.B,z=layer(s);this.inv-=dt;this.safe=Math.max(0,this.safe-dt);
  for(let i=botFrom(T.acid,s-5);i<T.acid.length;i++){const o=T.acid[i];if(o.s>s+5)break;if(Math.hypot(o.s-s,o.x-this.x,o.y-this.y)<o.r*1.05){this.burn(.42*dt,'acid');if(this.mode!=='swim')return}}
  for(let i=botFrom(T.strand,s-1);i<T.strand.length;i++){const o=T.strand[i];if(o.s>s+1)break;if(Math.abs(-Math.sin(o.a)*this.x+Math.cos(o.a)*this.y-o.o)<.95)this.hurt(.17,'strand',.7)}
  for(const c of B.clouds){if(now<c.at||c.by===this.id&&now<c.at+ITEMS.acid.safe*1000)continue;if(Math.hypot(c.s-s,c.x-this.x,c.y-this.y)<ITEMS.acid.radius){c.hit.add(this.id);if(this.inv<=0&&this.safe<=0){this.inv=.5;this.burn(ITEMS.acid.burn*.5,'acid',c.by);if(this.mode!=='swim')return}}}
  /* white blood cells drift at whoever is not hidden */
  const anger=this.tag>0?ITEMS.scent.anger:1;
  for(let i=botFrom(B.cells,s-30);i<B.cells.length;i++){const o=B.cells[i];if(o.s>s+85)break;let c=this.cells.get(i);if(!c)this.cells.set(i,c={x:o.x,y:o.y,s:o.s,r:o.r,w:o.w,go:0,n:i,cd:R()<.5?9:0,L:o.r+2,ax:0,ay:0,az:1});this.cell(c,dt,anger)}
  if(z===3&&!this.scare&&s>START[3]+.42*(START[4]-START[3])&&s<START[3]+.6*(START[4]-START[3]))this.scare={x:this.x*.4,y:this.y*.4,s:s+62,r:4.2,w:0,go:32,n:999,cd:9,L:3,ax:0,ay:0,az:1};
  if(this.scare&&this.scare.s>s-30)this.cell(this.scare,dt,anger);
  /* arms from the wall strike where you were a moment ago */
  if((this.armT-=dt)<0&&z<6){this.armT=(.35+R()*.65)*(z===2||z===3?.6:1);if(!this.cover&&!this.arm&&R()<.1)this.arm={x:this.x,y:this.y,t:.22}}
  if(this.arm&&(this.arm.t-=dt)<0){if(!this.cover&&Math.hypot(this.arm.x-this.x,this.arm.y-this.y)<1.6)this.hurt(.1,'cell',.4);this.arm=null}
  /* muscle waves slow whoever hugs the wall */
  if((z===3||z===2)&&this.waveT<=0){this.wave=s+100;this.waveT=z===3?5.5:8}this.waveT-=dt;
  if(this.wave>0){this.wave-=16*dt;if(this.wave<s-45)this.wave=-999;else if(Math.abs(this.wave-s)<4&&Math.hypot(this.x,this.y)>radius(s)*.62&&this.slow<=0)this.slow=.5}}

 cell(c,dt,anger){const a=c.s-this.s,hide=this.cover||a<-2;
  if(!hide){const dx=this.x-c.x,dy=this.y-c.y,l=Math.hypot(dx,dy)||1,sp=Math.min((a<62?8.2:2)*anger*dt,l);c.x+=dx/l*sp;c.y+=dy/l*sp}
  if(a>-3)c.s-=c.go*dt;if(c.w&&a<120)c.w=Math.max(0,c.w-dt*1.1);
  const R=radius(c.s),lm=Math.max(1,R-c.r*.7+c.w*c.r*2.3),l=Math.hypot(c.x,c.y)||1;if(l>lm||c.w){c.x*=lm/l;c.y*=lm/l}
  const dx=this.x-c.x,dy=this.y-c.y,d=Math.hypot(a,dx,dy);
  if(d<c.r+.45)return this.hurt(c.go?.34:.24,'cell',.8);
  c.cd-=dt;if(c.cd<0&&!hide&&a>-1&&d<c.r+7.5){const k=Math.min(1,dt*9);c.ax+=(dx/d-c.ax)*k;c.ay+=(dy/d-c.ay)*k;c.az+=(-a/d-c.az)*k;c.L=Math.min(c.L+dt*22,c.r+6.5,d+.2);
   if(Math.hypot(c.ax*c.L-dx,c.ay*c.L-dy,c.az*c.L+a)<.9){c.cd=2.4;c.L=c.r+1;this.hurt(.13,'cell',.55)}}}

 /* pick a lane: score a handful of places to be and take the best */
 choose(t,W){
  const L=this.L,B=this.B,T=B.track,s=this.s,R=this.R,v=Math.max(12,this.v),lim=reach(s+12)*.97,see=[];
  const eye=(o,k,n,x,y,r,w,go=0)=>{const a=o-s;if(a<-1||a>L.look)return;const h=botHash(this.key,k*1000+n);if(h<L.miss)return;see.push({a,x,y,r:r+.35+(botHash(this.key+7,k*1000+n)-.5)*2*L.err,w,go,k})};
  for(let i=botFrom(T.acid,s-3);i<T.acid.length&&T.acid[i].s<s+L.look;i++){const o=T.acid[i];eye(o.s,1,i,o.x,o.y,o.r*1.05,1.6)}
  for(let i=botFrom(T.strand,s-1);i<T.strand.length&&T.strand[i].s<s+L.look;i++){const o=T.strand[i],a=o.s-s,h=botHash(this.key,2000+i);if(h>=L.miss)see.push({a,line:1,sn:Math.sin(o.a),cs:Math.cos(o.a),o:o.o,r:1.25+(botHash(this.key+7,2000+i)-.5)*L.err,w:2.4})}
  for(const c of this.cells.values())eye(c.s,3,c.n,c.x,c.y,c.r+.6,3.2,this.cover?0:9*(this.tag>0?1.5:1));
  if(this.scare)eye(this.scare.s-4,4,1,this.scare.x,this.scare.y,4.6,3.4,8);
  for(const c of B.clouds)eye(c.s,5,c.n,c.x,c.y,ITEMS.acid.radius+.2,1.6);
  this.near=false;for(const q of W.hunters)if(q.id!==this.id&&q.s>s-1&&q.s<s+L.look*1.2){eye(q.s,6,q.n*50+(t*.4|0),q.x,q.y,HUNTER.range+.7,3,5);if(q.s<s+44)this.near=true}
  const spots=[[this.tx,this.ty,.25],[0,0,0]],turn=R()*.785;
  for(let i=0;i<8;i++){const a=turn+i*.785,r=lim*(i&1?.9:.5);spots.push([Math.cos(a)*r,Math.sin(a)*r,0])}
  if(!this.item)for(let i=botFrom(T.caps,s+3);i<T.caps.length&&T.caps[i].s<s+L.look*1.5;i++){const c=T.caps[i];if(!B.gone.has(c.id))spots.push([c.x,c.y,1.7*L.pull,c.s-s])}
  for(let i=botFrom(T.food,s+3);i<T.food.length&&T.food[i].s<s+L.look;i++){const c=T.food[i];if(!this.ate.has(i))spots.push([c.x,c.y,(this.en<.65||this.hp<.6?1.2:.6)*L.pull,c.s-s])}
  if(this.tag>0||this.near&&this.hp<.5)spots.push([this.cx,this.cy,.8]);
  /* the fork: food marks the right side, some don't read it */
  let side=0;if(s>FORK-125&&s<FORK){if(!this.fork)this.fork=R()<L.wrong?-T.side:T.side;side=this.fork}
  let best=null,bs=-99;
  for(const p of spots){const dx=p[0]-this.x,dy=p[1]-this.y,d=Math.hypot(dx,dy);let q=p[2]-.032*d-.014*Math.hypot(p[0],p[1])+R()*.12;
   if(p[3]){const T=p[3]/v-.12;if(d-1.8>L.hand*T)continue}
   if(side)q+=p[0]*side>1.5?1.5:-2*(1-(FORK-s)/150);
   for(const o of see){const T=o.a/v,k=d<.1?1:Math.min(1,L.hand*Math.max(0,T-.11)/d),x=this.x+dx*k,y=this.y+dy*k;
    const c=(o.line?Math.abs(-o.sn*x+o.cs*y-o.o):Math.hypot(x-o.x,y-o.y)-o.go*Math.max(0,T)*.45)-o.r;if(c<0)q-=o.w*Math.min(1,.45-c*.5)*(1-.55*o.a/L.look)}
   if(q>bs){bs=q;best=p}}
  this.want={x:best[0],y:best[1]}}

 /* swerve out of the ring once it has been noticed */
 dodging(now){const d=this.dodge;if(!d)return;if(now>d.at){this.dodge=null;return}if(now<d.go)return;
  if(!d.on){d.on=true;const left=(d.at-now)/1000,ahead=this.s+this.v*left;if(Math.abs(ahead-d.s)>ITEMS.mucus.radius+2){this.dodge=null;return}
   const lim=reach(d.s);let far=-1;for(let i=0;i<8;i++){const a=i*.785,x=d.x+Math.cos(a)*8,y=d.y+Math.sin(a)*8,q=-Math.max(0,Math.hypot(x,y)-lim)*2-Math.hypot(x-this.x,y-this.y)*.5;if(far===-1||q>far){far=q;d.wx=x;d.wy=y}}}
  this.want={x:d.wx,y:d.wy}}

 gather(now,out){const T=this.B.track,s=this.s;
  for(let i=botFrom(T.food,s-3);i<T.food.length&&T.food[i].s<s+3;i++){const o=T.food[i];if(!this.ate.has(i)&&Math.hypot(o.s-s,o.x-this.x,o.y-this.y)<3.3){this.ate.add(i);this.en=botClamp(this.en+.35);this.hp=botClamp(this.hp+.07)}}
  if(!this.item)for(let i=botFrom(T.caps,s-3);i<T.caps.length&&T.caps[i].s<s+3;i++){const o=T.caps[i];if(!this.B.gone.has(o.id)&&!(this.asked.get(o.id)>now)&&Math.hypot(o.s-s,o.x-this.x,o.y-this.y)<BOT_TOUCH){this.asked.set(o.id,now+800);out.push({id:this.id,m:{t:'take',i:o.id}});break}}}

 /* same aiming as a player: nearest racer ahead, or behind when leading */
 use(W,out){let to=null,lead=true;const far=this.s+(this.mode==='egg'?this.drill:0);for(const q of W.swim)if(q.id!==this.id&&q.far>=far&&(!to||q.far<to.far))to=q,lead=false;
  if(!to)for(const q of W.swim)if(q.id!==this.id&&(!to||q.far>to.far))to=q;
  if(!to){this.useT=this.clock+1;return}
  const k=this.item,I=ITEMS[k];if(lead&&this.s-to.s>100&&this.clock<this.useT+8&&k!=='scent')return;
  /* good players wait for the target to swim straight or to be busy */
  if(this.level==='hard'&&!lead&&to.s-this.s>130&&this.clock<this.useT+4)return;
  let s=to.s+to.v*I.flight,x=to.x,y=to.y;if(k==='acid')if(lead){s=this.s-9;x=this.x;y=this.y}else s+=I.ahead;
  s=Math.min(STOP-.5,s);if(to.s>=STOP-1&&!(k==='acid'&&lead)){x=EGGFIGHT.slots[to.slot]??to.x;y=0}if(k==='acid'&&Math.abs(s-FORK)<8)s=FORK-9;
  out.push({id:this.id,m:{t:'throw',to:to.id,s:botRound(Math.max(0,s)),x:botRound(x),y:botRound(y)}});this.item=null}

 /* ---------- at the egg ---------- */
 egg(dt,now,W,out){const e=EGGFIGHT;this.mud=Math.max(0,this.mud-dt);this.inv-=dt;
  for(const c of this.B.clouds)if(this.inv<=0&&now>c.at&&Math.hypot(c.s-this.s,c.x-this.x,c.y-this.y)<ITEMS.acid.radius){c.hit.add(this.id);this.drill=Math.max(0,this.drill-.05);this.inv=.9}
  if(this.item&&this.clock>this.useT)this.use(W,out);this.v+=(2-this.v)*Math.min(1,dt*4);this.drill=Math.max(0,this.drill-(e.decay+e.decayGrow*this.drill)*dt);
  this.want={x:e.slots[this.slot],y:0};this.move(dt,20);
  if((this.tap-=dt)<0){this.tap=(.65+this.R()*.7)/(this.L.taps*(this.clock%9>7.5?.85:1));if(!(this.mud>0&&(this.odd=!this.odd)))this.drill=Math.min(1,this.drill+e.tap)}
  if(this.drill>=1&&!this.won||(this.drillT-=dt)<0){this.drillT=.12;if(this.drill>=1)this.won=1;out.push({id:this.id,m:{t:'drill',d:Math.round(this.drill*1000)/1000}})}}

 /* ---------- as a white blood cell ---------- */
 hunt(){this.mode='hunt';this.item=null;this.drill=0;this.hp=1;this.under=1.5;this.first=true;this.lonely=0;this.taste=this.R();this.lunge=0;this.cd=.8;this.taps=0;this.tap=.6;this.bit=null;this.prey=null;this.tag=0;this.dodge=null}
 prowl(dt,now,W,out){const H=HUNTER,L=this.L,R=this.R;if(!W.swim.length)return;
  if(this.under>0){this.under-=dt;if(this.under<=0){this.s=botClamp(W.lead+H.ahead,20,STOP-14);const l=reach(this.s)*.6;this.x=this.tx=(R()*2-1)*l;this.y=this.ty=(R()*2-1)*l;this.v=H.drift;this.cd=this.first?.8:.4;this.first=false;this.lonely=0}return}
  if(W.lead>=STOP-1){this.s+=(STOP-5-this.s)*Math.min(1,dt*2);this.v=0;this.taps=Math.max(0,this.taps-.05*H.eggTaps*dt);if((this.tap-=dt)<0){this.tap=(.65+R()*.7)/L.taps;this.taps++;if(this.taps>=H.eggTaps){this.taps=0;this.tap=.45;out.push({id:this.id,m:{t:'gnaw'}})}}return}
  const was=this.s;this.cd-=dt;this.v=this.lunge>0?-H.lunge:H.drift;this.lunge-=dt;this.s=botClamp(this.s+this.v*dt,4,STOP-10);
  /* nobody left to catch: dig in and come up ahead again */
  let near=1e9;for(const o of W.swim)if(this.s-o.s>-2)near=Math.min(near,this.s-o.s);
  this.lonely=this.lunge<=0&&(near>135||W.lead-this.s>H.lost&&near>65)?this.lonely+dt:0;if(this.lonely>.35){this.under=H.burrow;return}
  /* follow someone still coming: the nearest, the easiest to line up with or the weakest, depending on taste. Always a little late and a little off */
  let q=null,qs=-1e9;for(const o of W.swim)if(o.s<this.s-1&&o.s>this.s-130){const k=o.s+(this.taste>.5&&o.hp<=HUNTER.bite?30:0)-(this.taste>.75?0:Math.abs(o.x-this.x)+Math.abs(o.y-this.y))+(o.id===this.prey?6:0);if(k>qs){qs=k;q=o}}
  if(!q){if(this.lunge<=0)this.want=null}else if((this.plan-=dt)<0||q.id!==this.prey){this.plan=L.think*(.6+R()*.5);this.prey=q.id;const l=R()*6.283,e=L.aim*R();this.want={x:q.x+Math.cos(l)*e,y:q.y+Math.sin(l)*e};this.jump=18+R()*17+L.aim}
  this.move(dt,L.hand*(this.lunge>0?.5:.85)*(q&&W.tagged.has(q.id)?ITEMS.scent.anger:1));
  if(Math.abs(this.s-FORK)<10){const k=Math.min(1,dt*6);this.tx+=((this.tx<0?-7.5:7.5)-this.tx)*k;this.ty-=this.ty*k}
  if(q&&this.cd<=0&&this.lunge<=0&&this.s-q.s<this.jump&&this.s-q.s>3&&Math.hypot(q.x-this.x,q.y-this.y)<H.range*.7+L.aim*.4){this.lunge=H.lungeTime;this.cd=H.cooldown;this.bit=null;this.B.note(this,'lunge')}
  if(this.lunge>0&&!this.bit)for(const o of W.swim){const a=o.s-Math.min(was,this.s),b=o.s-Math.max(was,this.s),ds=a>=0&&b<=0?0:Math.min(Math.abs(a),Math.abs(b));
   if(Math.hypot(ds,o.x-this.x,o.y-this.y)<H.range){this.bit=o.id;this.lunge=Math.min(this.lunge,.12);out.push({id:this.id,m:{t:'bite',to:o.id}});break}}}

 step(dt,now,t,W,out){this.clock+=dt;
  if(this.mode==='swim')this.swim(dt,now,t,W,out);else if(this.mode==='egg')this.egg(dt,now,W,out);else if(this.mode==='hunt')this.prowl(dt,now,W,out);
  /* tell the room once, and again if it never answers */
  if(this.mode==='dead'){if((this.told-=dt)<0){this.told=2;out.push({id:this.id,m:{t:'dead',why:this.why,by:this.by}})}return}
  if((this.send+=dt)>=1/RACE.stateHz){this.send%=1/RACE.stateHz;if(this.mode==='hunt'&&this.under>0)return;
   const f=(this.mode==='swim'&&this.fast?1:0)|(this.mode==='swim'&&this.cover?2:0)|(this.mode==='hunt'&&this.lunge>0?4:0)|(this.tag>0?8:0);
   out.push({id:this.id,m:{t:'p',s:botRound(this.s),x:botRound(this.x),y:botRound(this.y),v:botRound(this.v),hp:botRound(botClamp(this.hp)),f}})}}
}

export class Bots{
 constructor({track,level='normal',random=Math.random}){this.level=BOT_LEVEL[level]?level:'normal';this.random=random;this.list=new Map();this.now=0;this.setTrack(track);this.note=()=>{}}
 setTrack(T){this.track=T;this.cells=[...T.cell].sort((a,b)=>a.s-b.s);this.clean()}
 clean(){this.gone=new Set();this.clouds=[];this.fly=[];this.tags=new Map();this.done=false}
 add(id,start){const b=new Brain(this,id,start||{});this.list.set(id,b);return b}
 remove(id){this.list.delete(id)}
 hear(m){if(!m||typeof m!=='object')return;
  switch(m.t){
   case'go':if(Number.isFinite(m.seed)&&m.seed!==this.track.seed)this.setTrack(makeTrack(m.seed));this.clean();for(const b of this.list.values()){const p=(Array.isArray(m.players)?m.players:[]).find(p=>p.id===b.id);if(p&&p.slot>=0)b.slot=p.slot&3;b.won=0;b.reset()}return;
   case'took':this.gone.add(m.i);break;
   case'back':this.gone.delete(m.i);break;
   case'throw':if(!ITEMS[m.kind])return;this.fly.push({...m,by:m.id});break;
   case'over':this.done=true;break;
   case'left':this.tags.delete(m.id)}
  for(const b of this.list.values())b.hear(m,this.now)}
 land(m){
  if(m.kind==='acid')this.clouds.push({s:m.s,x:m.x,y:m.y,by:m.by,at:m.at,n:this.clouds.length+(m.at|0)%997,hit:new Set()});
  else if(m.kind==='scent')this.tags.set(m.to,m.at+ITEMS.scent.life*1000);
  for(const b of this.list.values())if(b.mode==='swim'||b.mode==='egg'){
   if(m.kind==='mucus'){const hit=!(b.safe>0)&&Math.hypot((m.s-b.s)*.7,m.x-b.x,m.y-b.y)<ITEMS.mucus.radius&&b.id!==m.by;if(hit){b.mud=ITEMS.mucus.slow;b.v*=.6;b.gooBy=m.by;b.gooEnd=b.clock+b.mud+2.2}this.note(b,hit?'mud':'dry',m)}
   else if(m.kind==='scent'&&m.to===b.id&&!(b.safe>0)&&b.mode==='swim'){b.tagBy=m.by;b.tag=ITEMS.scent.life;b.rub=0;this.note(b,'tag',m)}}}
 /* now: room time in ms. world.t: race seconds. Returns [{id,m}] to send with as */
 step(dt,now,world){this.now=now;const out=[],t=+world.t||0;if(this.done||!(dt>0))return out;
  this.fly=this.fly.filter(m=>m.at>now||(this.land(m),false));this.clouds=this.clouds.filter(c=>{if(now<c.at+ITEMS.acid.life*1000)return true;this.note(null,'cloud',c);return false});
  const W={swim:[],hunters:[],lead:0,tagged:new Set()};let n=0;
  for(const id in world.players){const p=world.players[id],b=this.list.get(id),st=b?b.mode==='egg'?'swim':b.mode:p.state;n++;const q=b?{id,n,s:b.s,x:b.x,y:b.y,v:b.v,hp:b.hp,under:b.under>0}:{id,n,s:+p.s||0,x:+p.x||0,y:+p.y||0,v:+p.v||0,hp:p.hp??1};
   if(st==='swim'){W.swim.push(q);W.lead=Math.max(W.lead,q.s);q.far=q.s+(q.s>=STOP-1?b?b.drill:+p.drill||0:0);q.slot=b?b.slot:p.slot;if(this.tags.get(id)>now)W.tagged.add(id)}else if(st==='hunt'&&!q.under)W.hunters.push(q)}
  const k=Math.min(8,Math.ceil(dt/.04)),h=Math.min(dt,.32)/k;
  if(t>0)for(let i=0;i<k;i++)for(const b of this.list.values())b.step(h,now,t,W,out);
  return out}
}
