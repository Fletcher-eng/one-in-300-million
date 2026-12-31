/* Copy of ../../room.js, made by sync.mjs. Do not edit here. */
/* The referee. Pure logic: no timers, no network. The same class runs in the Cloudflare server and inside the page for bot races.
   Every message is checked here, a client is never trusted, and nothing a client sends can make it throw.
   Extra to the contract: code (set by the owner), nextId(), empty, idle(), save() and load() so an idle lobby can sleep on the server. */
import {VERSION,SLOTS,SPEED,ITEMS,HUNTER,EGGFIGHT,RACE,FIRST,LAST,EMOTES,rollItem} from './rules.js';
import {EGG,STOP,START,radius,layer,makeTrack} from './track.js';
const rmClamp=(v,a,b)=>Math.min(b,Math.max(a,v)),rmNum=v=>typeof v==='number'&&Number.isFinite(v),rmInt=(v,n)=>Number.isInteger(v)&&v>=0&&v<n,rmCut=v=>Math.round(v*1000)/1000;
const rmName=n=>Array.isArray(n)&&n.length===2&&rmInt(n[0],FIRST.length)&&rmInt(n[1],LAST.length)?[n[0],n[1]]:null;
const RM_LEVELS=['easy','normal','hard'],RM_WHYS=['acid','strand','cell','tail','fork','bite'];
/* top honest speed (sprint with the catch up help) plus 10% for clocks and frame hiccups */
const RM_FAST=SPEED.sprint*(1+SPEED.catchUp)*1.1,RM_RUSH=(SPEED.sprint+SPEED.eggRush)*(1+SPEED.catchUp)*1.1;
const RM_BACK=6000,RM_DRILL=EGGFIGHT.tap*24;

export class Room{
 constructor({now,send,random}){this.now=now;this.out=send;this.random=random||Math.random;this.code='';this.count=0;this.bug=null;this.clear()}
 clear(){this.ps=new Map();this.phase='lobby';this.host=null;this.level='normal';this.act=this.now();this.track=null;this.at=0;this.taken=new Map();this.air=[];this.clouds=[]}

 /* ---- helpers ---- */
 send(id,m){try{this.out(id,m)}catch(e){}}
 all(m,not){for(const p of this.ps.values())if(p.human&&p.id!==not)this.send(p.id,m)}
 humans(){return[...this.ps.values()].filter(p=>p.human)}
 get empty(){return!this.humans().length}
 idle(){return this.phase!=='race'&&this.now()-this.act>RACE.lobbyIdle*1000}
 nextId(){let id;do id='p'+ ++this.count;while(this.ps.has(id));return id}
 pick(n){return Math.min(n-1,Math.floor(this.random()*n))}
 slot(){const used=new Set([...this.ps.values()].map(p=>p.slot));for(let i=0;i<SLOTS;i++)if(!used.has(i))return i;return -1}
 swimmers(){return[...this.ps.values()].filter(p=>p.state==='swim')}
 /* best first: the living, then drilling, then distance */
 rank(list){const far=p=>p.state==='swim'?p.s:p.best;return list.sort((a,b)=>(b.state==='swim')-(a.state==='swim')||b.drill-a.drill||far(b)-far(a)||a.slot-b.slot)}
 list(){const place=new Map(this.rank([...this.ps.values()]).map((p,i)=>[p.id,i+1]));
  return[...this.ps.values()].sort((a,b)=>a.slot-b.slot).map(p=>({id:p.id,name:[...p.name],slot:p.slot,bot:p.bot,host:p.id===this.host,ready:p.ready,state:p.state,s:p.s,x:p.x,y:p.y,v:p.v,hp:p.hp,drill:p.drill,item:p.item,place:place.get(p.id)}))}
 tell(id){const m=()=>({t:'room',code:this.code,phase:this.phase,host:this.host,players:this.list(),level:this.level});if(id)this.send(id,m());else for(const p of this.humans())this.send(p.id,m())}
 add(id,name,bot,slot=this.slot()){const p={id,name:name||[this.pick(FIRST.length),this.pick(LAST.length)],slot,bot,human:!bot,away:false,ready:!!bot,key:bot?'':Array.from({length:4},()=>this.pick(1<<24).toString(36)).join('')};
  this.fresh(p);this.ps.set(id,p);return p}
 fresh(p){const now=this.now();Object.assign(p,{state:'swim',s:0,x:EGGFIGHT.slots[p.slot]||0,y:0,v:0,hp:1,f:0,drill:0,item:null,best:0,seen:now,stats:{thrown:0,landed:0,bites:0,deaths:0},
  lim:40,limT:0,reborn:-1e9,bitBy:new Map(),bite:-1e9,gnaw:-1e9,emote:-1e9,threw:-1e9,egg:0,want:0,seenP:0,tokP:130,tokE:150,tokT:now})}
 /* the host is the first active human; the host runs the bots and never has to press ready */
 pickHost(){const h=this.ps.get(this.host);if(h&&h.human&&!h.away)return;const n=this.humans().find(p=>!p.away);this.host=n?n.id:null;if(n&&this.phase!=='over')n.ready=true}

 /* ---- coming and going ---- */
 join(id,m){try{return this.enter(id,m)}catch(e){this.bug=e;return false}}
 enter(id,m){
  if(typeof id!=='string'||!id||!m||typeof m!=='object'||m.t!=='hi'||this.ps.has(id))return false;
  const no=why=>{this.send(id,{t:'no',why});return false};
  if(m.v!==VERSION)return no('version');
  if(this.phase!=='lobby')return no('started');
  /* somebody whose connection dropped takes their old place again */
  const old=typeof m.key==='string'&&m.key?this.humans().find(p=>p.key===m.key):null;let slot,wasHost=false,ready=false;
  if(old){slot=old.slot;wasHost=old.id===this.host;ready=old.ready;this.ps.delete(old.id);this.all({t:'left',id:old.id});if(this.onReplace)this.onReplace(old.id)}
  else if(this.humans().length>=SLOTS)return no('full');
  else if(this.ps.size>=SLOTS){const bot=[...this.ps.values()].reverse().find(p=>p.bot);this.ps.delete(bot.id)}
  const p=this.add(id,rmName(m.name),false,slot);p.ready=ready;if(wasHost){this.host=id;p.ready=true}
  this.act=this.now();this.pickHost();this.send(id,{t:'you',id,now:this.now(),key:p.key});this.tell();return true}
 leave(id){const p=this.ps.get(id);if(!p||!p.human)return;
  if(this.phase==='lobby')this.ps.delete(id);else{p.human=false;p.away=false;p.bot='normal';p.ready=true}
  if(this.empty)return this.clear();
  this.pickHost();this.all({t:'left',id});this.tell()}

 /* ---- messages ---- */
 message(id,m){try{this.read(id,m)}catch(e){this.bug=e}}
 read(id,m){
  if(!m||typeof m!=='object'||Array.isArray(m))return;
  const p=this.ps.get(id);if(!p){if(m.t==='hi')this.join(id,m);return}
  if(!p.human||!this.allow(p,m.t))return;
  const now=this.now();
  if(m.t==='ping'){if(rmNum(m.c))this.send(id,{t:'pong',c:m.c,now});return}
  this.act=now;const host=id===this.host;
  if(m.t==='emote')return this.emote(p,m,now);
  if(this.phase==='race'){
   if(p.away)return;p.seen=now;
   if(m.t==='as'){const b=typeof m.id==='string'&&this.ps.get(m.id),q=m.m;if(!host||!b||!b.bot||!q||typeof q!=='object'||!this.allow(b,q.t))return;if(q.t==='emote')this.emote(b,q,now);else this.play(b,q,now)}
   else this.play(p,m,now);
   return}
  if(this.phase==='over'){if(m.t==='again'){p.ready=true;if(host||this.humans().every(q=>q.ready))this.lobby();else this.tell()}return}
  switch(m.t){
   case'name':{const n=rmName(m.name);if(n){p.name=n;this.tell()}break}
   case'ready':if(typeof m.on==='boolean'&&!host&&p.ready!==m.on){p.ready=m.on;this.tell()}break;
   case'bots':if(host&&rmInt(m.n,SLOTS)&&RM_LEVELS.includes(m.level))this.bots(m.n,m.level);break;
   case'start':if(host&&this.humans().every(q=>q.ready))this.start(now)}}
 /* two buckets each: states and everything else. Big enough for the burst after a few seconds of lag */
 allow(p,t){const now=this.now(),d=Math.max(0,now-p.tokT)/1000;p.tokT=now;p.tokP=Math.min(130,p.tokP+d*20);p.tokE=Math.min(150,p.tokE+d*25);
  if(t==='as')return true;const k=t==='p'?'tokP':'tokE';if(p[k]<1){if(p.human&&!p.away)p.seen=now;return false}p[k]--;return true}
 emote(p,m,now){if(!rmInt(m.i,EMOTES.length)||now-p.emote<700)return;p.emote=now;this.all({t:'emote',id:p.id,i:m.i})}
 bots(n,level){this.level=level;n=Math.min(n,SLOTS-this.humans().length);const bots=[...this.ps.values()].filter(p=>p.bot);
  while(bots.length>n)this.ps.delete(bots.pop().id);for(const b of bots)b.bot=level;
  while(bots.length<n){let i=1;while(this.ps.has('b'+i))i++;
   const names=[...this.ps.values()].map(p=>p.name.join());let name;for(let k=0;k<9;k++){name=[this.pick(FIRST.length),this.pick(LAST.length)];if(!names.includes(name.join()))break}
   bots.push(this.add('b'+i,name,level))}
  this.tell()}
 lobby(){for(const p of[...this.ps.values()])if(!p.human&&!p.id.startsWith('b'))this.ps.delete(p.id);for(const p of this.ps.values()){const ready=p.ready;this.fresh(p);p.ready=ready||p.id===this.host}this.phase='lobby';this.act=this.now();this.tell()}
 start(now){const seed=this.fixed===undefined?Math.floor(this.random()*2147483647):this.fixed;this.track=makeTrack(seed);this.at=now+RACE.countdown*1000;this.phase='race';this.taken.clear();this.air=[];this.clouds=[];
  for(const p of this.ps.values()){this.fresh(p);p.seen=this.at;p.limT=this.at}
  for(const p of this.humans())this.send(p.id,{t:'go',seed,at:this.at,players:this.list()})}

 /* ---- the race ---- */
 play(p,m,now){this.flights(now);const swim=p.state==='swim';
  switch(m.t){
   case'p':return this.move(p,m,now);
   case'take':if(swim)this.take(p,m,now);return;
   case'throw':if(swim&&p.item)this.toss(p,m,now);return;
   case'dead':if(swim&&RM_WHYS.includes(m.why))this.die(p,m,now);return;
   case'bite':if(!swim)this.bite(p,m,now);return;
   case'drill':if(swim&&rmNum(m.d))this.drill(p,rmClamp(m.d,0,1),now);return;
   case'gnaw':if(!swim)this.gnaw(p,now)}}
 /* how far a swimmer may be by now: it grows at top speed all the time, so messages that come late in one bunch still fit. Up to idle seconds can be saved */
 reach(p,now){const from=Math.max(p.limT,this.at),rate=p.s>START[6]-150?RM_RUSH:RM_FAST;if(now>from){p.lim=Math.min(p.lim+rate*(now-from)/1000,p.s+rate*RACE.idle+40);p.limT=now}return p.lim}
 spot(s,x,y){s=rmClamp(s,-60,EGG+20);const r=radius(s),d=Math.hypot(x,y),k=d>r?r/d:1;return{s:rmCut(s),x:rmCut(x*k),y:rmCut(y*k)}}
 move(p,m,now){if(![m.s,m.x,m.y,m.v,m.hp,m.f].every(rmNum))return;let s=m.s;
  if(p.state==='swim'){const lim=this.reach(p,now);if(s>lim){if(now-p.reborn<1500)return;s=lim}} /* just reborn: that was an old hunter position still on its way */
  const before=p.seenP||now;p.seenP=now;Object.assign(p,this.spot(s,m.x,m.y));p.v=rmCut(rmClamp(m.v,-80,80));p.hp=rmCut(rmClamp(m.hp,0,1));p.f=rmClamp(m.f,0,15)&15;
  if(p.state==='swim'){p.best=Math.max(p.best,p.s);if(!p.egg&&p.s>STOP-25)p.egg=before;
   for(const c of this.clouds)if(!c.hit&&c.by!==p.id&&now<c.end&&this.near(p,c,ITEMS.acid.radius+1)){c.hit=true;this.landed(c.by)}}
  /* the host also hears its bots, so what everyone sees is the checked state */
  this.all({t:'p',id:p.id,s:p.s,x:p.x,y:p.y,v:p.v,hp:p.hp,f:p.f},p.id)}
 near(p,c,r){return Math.hypot(p.s-c.s,p.x-c.x,p.y-c.y)<r}
 landed(id){const p=this.ps.get(id);if(p)p.stats.landed++}
 /* only for the "landed" number in the results: the players' own pages decide what a hit does */
 flights(now){for(let i=this.air.length;i--;){const a=this.air[i];if(a.at>now)continue;this.air.splice(i,1);
   if(a.kind==='scent'){const q=this.ps.get(a.to);if(q&&q.state==='swim')this.landed(a.by)}
   else if(a.kind==='acid')this.clouds.push({...a,end:a.at+ITEMS.acid.life*1000,hit:false});
   else if(this.swimmers().some(q=>q.id!==a.by&&this.near(q,a,ITEMS.mucus.radius*1.5)))this.landed(a.by)}
  if(this.clouds.length)this.clouds=this.clouds.filter(c=>c.end>now)}
 give(now){for(const[i,t]of this.taken)if(now>=t){this.taken.delete(i);this.all({t:'back',i})}}
 take(p,m,now){this.give(now);const caps=this.track.caps;if(!rmInt(m.i,caps.length)||p.item||this.taken.has(m.i))return;
  const c=caps[m.i];if(now<this.at||Math.abs(c.s-p.s)>25||Math.hypot(c.x-p.x,c.y-p.y)>8)return;
  const row=this.rank(this.swimmers()),k=row.length>1?row.indexOf(p)/(row.length-1):0;
  p.item=rollItem(k,Math.min(.999999,this.random()));this.taken.set(m.i,now+RM_BACK);this.all({t:'took',i:m.i,id:p.id,kind:p.item})}
 toss(p,m,now){const q=typeof m.to==='string'&&this.ps.get(m.to),kind=p.item;if(!q||q===p)return;let at;
  if(kind==='scent')at=this.spot(q.s,q.x,q.y);
  else{if(![m.s,m.x,m.y].every(rmNum))return;let s=m.s;const fly=ITEMS[kind].flight;
   /* it has to land near the target, or near the thrower when it is dropped behind */
   if(Math.abs(s-q.s)>90&&Math.abs(s-p.s)>60)s=q.s+rmClamp(q.v,0,60)*fly;at=this.spot(s,m.x,m.y)}
  p.item=null;p.threw=now;p.stats.thrown++;const when=now+Math.round(ITEMS[kind].flight*1000);
  this.air.push({by:p.id,to:q.id,kind,...at,at:when});this.all({t:'throw',id:p.id,to:q.id,kind,...at,at:when})}
 bite(p,m,now){const q=typeof m.to==='string'&&this.ps.get(m.to);if(!q||q.state!=='swim'||now-p.bite<1500||now-q.reborn<HUNTER.safe*1000)return;
  /* both move towards each other at up to 75 a second, so half a second of lag is a long way */
  if(Math.abs(p.s-q.s)>45||Math.hypot(p.x-q.x,p.y-q.y)>HUNTER.range+6)return;
  p.bite=now;p.stats.bites++;q.bitBy.set(p.id,now);this.all({t:'bitten',to:q.id,by:p.id})}
 die(p,m,now){let by=typeof m.by==='string'&&m.by!==p.id?this.ps.get(m.by):null,why=m.why;
  /* a bite only counts if this hunter really bit this swimmer a moment ago */
  if(why==='bite'&&!(by&&now-(p.bitBy.get(by.id)??-1e9)<5000)){why='cell';by=null}
  else if(why!=='bite'&&by&&now-by.threw>15000)by=null;
  const{s,x,y,egg}=p;p.stats.deaths++;Object.assign(p,{state:'hunt',item:null,drill:0,want:0,egg:0,hp:1,f:0});p.bitBy.clear();
  if(why==='bite'&&by.state==='hunt'){
   Object.assign(by,{state:'swim',s,x,y,v:0,hp:1,f:0,drill:0,want:0,item:null,egg:egg?now:0,best:Math.max(by.best,s),lim:s+15,limT:now,reborn:now});by.bitBy.clear();
   this.all({t:'swap',id:by.id,out:p.id,s,x,y})}
  else{this.all({t:'hunter',id:p.id,why,by:by?by.id:null,s});if(!this.swimmers().length)this.finish('distance')}}
 /* nobody taps faster than 24 a second. A claim above that waits until it is possible */
 drill(p,d,now){if(!p.egg)return;p.want=d;const most=.3+RM_DRILL*(now-p.egg)/1000;p.drill=rmCut(Math.min(d,most));this.all({t:'drill',id:p.id,d:p.drill},p.id);if(p.drill>=1)this.finish('egg',p)}
 gnaw(p,now){if(now-p.gnaw<600)return;const q=this.swimmers().filter(q=>q.egg).sort((a,b)=>b.drill-a.drill)[0];if(!q)return;
  p.gnaw=now;q.drill=rmCut(Math.max(0,q.drill-HUNTER.eggBite));q.want=Math.min(q.want,q.drill);this.all({t:'gnawed',to:q.id,by:p.id})}
 finish(why,win){const row=this.rank([...this.ps.values()]);if(win){row.splice(row.indexOf(win),1);row.unshift(win)}const stats={};
  for(const p of row)stats[p.id]={...p.stats,layer:layer(Math.max(0,p.best))};
  this.phase='over';this.act=this.now();this.all({t:'over',winner:row[0].id,order:row.map(p=>p.id),why,stats});
  /* quiet players who are still connected get their place back */
  for(const p of this.ps.values())if(p.human){p.away=false;p.bot=false;p.ready=false}
  this.pickHost();this.tell()}
 tick(){try{this.beat()}catch(e){this.bug=e}}
 beat(){const now=this.now();if(this.phase!=='race'||now<this.at)return;
  this.flights(now);this.give(now);
  if(now>=this.at+RACE.limit*1000)return this.finish('time');
  for(const p of this.swimmers())if(p.want>=1&&p.egg){this.drill(p,p.want,now);if(this.phase!=='race')return}
  /* a silent human is played by the host until the race ends. The last active human is never replaced: nobody could run the bot */
  let changed=false;for(const p of this.humans())if(!p.away&&now-p.seen>RACE.idle*1000&&this.humans().some(q=>q!==p&&!q.away&&now-q.seen<=RACE.idle*1000)){p.away=true;p.bot='normal';changed=true}
  if(changed){this.pickHost();this.tell()}}

 /* ---- sleep: only between races. A small plain copy, kept on the open sockets, never on disk ---- */
 save(){return{code:this.code,count:this.count,phase:this.phase,host:this.host,level:this.level,act:this.act,players:[...this.ps.values()].map(p=>({id:p.id,name:p.name,slot:p.slot,bot:p.bot,human:p.human,ready:p.ready,key:p.key}))}}
 load(o){this.clear();Object.assign(this,{code:o.code,count:o.count,phase:o.phase,host:o.host,level:o.level,act:o.act});for(const q of o.players){const p=this.add(q.id,q.name,q.bot,q.slot);p.human=q.human;p.ready=q.ready;p.key=q.key}}
}
