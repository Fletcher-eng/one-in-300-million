/* Race others: online and bot races for One in 300 Million */
(()=>{
const PVP_SERVER='';
const css=document.createElement('style');css.textContent="/* PvP screens. Colours, type and the tail marker come from the game's own styles */\n.pv{background:linear-gradient(8deg,#0b0203f2 25%,#0b0203b8 62%,#0b02034d);--dim:#ece6dcb8}\n.pv[hidden]{display:none!important}\n.pv p,.pv ol,.pv ul{text-wrap:pretty}\n.pv p b{font-weight:500;color:var(--you)}\n.pv p:empty{display:none}\n.pv ol,.pv ul{list-style:none;margin:0 0 12px;padding:0}\n.pg.pv nav button[aria-disabled=true]{color:var(--dim);cursor:default}\n#pvRules li{padding:5px 0;max-width:30em}\n#pvRules h1,#pvNote h1{font-size:clamp(52px,13vw,104px)}\n#pvSet{font-size:22px}\n\n/* rows of small choices */\n.pvrow{display:flex;flex-wrap:wrap;align-items:center;column-gap:26px;min-height:48px}\n.pvrow span{width:52px;color:var(--dim)}\n.pv .pvs{font-size:22px;min-height:48px;min-width:24px;color:var(--dim);text-decoration:underline transparent 1px;text-underline-offset:8px;transition:color .2s}\n.pv .pvs::before{content:none}\n.pv .pvs:hover,.pv .pvs:focus{color:var(--bone)}\n.pv .pvs[aria-pressed=true]{color:var(--you);text-decoration-color:var(--you)}\n.pv .pvs:focus-visible,#pvThrow:focus-visible{outline:2px solid var(--you);outline-offset:2px}\n#pvName .pvrow span{width:84px}\n#pvRoom,#pvEnd{background:linear-gradient(8deg,#0b0203f2 40%,#0b0203c4)}\n#pvHear{position:absolute;opacity:0;pointer-events:none}\n#pvE{column-gap:22px}#pvE .pvs{font-size:20px}\n\n/* four letters */\n.pv .pvcode{position:relative;display:flex;gap:12px;width:auto;justify-content:flex-start;flex-wrap:nowrap;margin:6px 0 14px}\n.pvcode i{width:64px;height:78px;border-bottom:1px solid #ece6dc80;font:200 60px/78px Spectral,Georgia,serif;text-align:center}\n.pvcode input{position:absolute;inset:0;width:100%;height:100%;background:none;border:0;padding:0;opacity:0;font-size:24px;cursor:text}\n.pvcode input:focus~.at{border-bottom:2px solid var(--you)}\n\n/* the room */\n#pvRoom h1{font-size:clamp(72px,21vw,132px);letter-spacing:.1em;margin:0 0 4px;line-height:1}\n#pvSay{margin:0}\n#pvP{margin-top:10px}#pvWhy{margin-top:8px}\n#pvLink{user-select:text;-webkit-user-select:text;overflow-wrap:anywhere}\n#pvP li{display:grid;grid-template-columns:20px minmax(150px,auto) 1fr;align-items:baseline;min-height:34px}\n#pvP i,#pvO i{width:9px;height:9px;border-radius:50%;background:currentColor;align-self:center;margin-top:-4px}\n#pvP b,#pvO b{font:300 22px/1.3 Spectral,Georgia,serif}\n#pvP span{color:var(--dim);padding-left:16px}\n#pvP .none b{color:var(--dim)}#pvP .none i{background:none;border:1px solid}\n.pva,.pvb{width:min(560px,100%)}\n\n/* results */\n#pvO li{display:grid;grid-template-columns:38px 20px auto 1fr;align-items:baseline;padding:4px 0}\n#pvO em{font-style:normal;color:var(--dim)}#pvO span{padding-left:14px}\n#pvO small{grid-column:3/5;font-size:15px;color:var(--dim)}\n#pvEnd h1{font-size:clamp(38px,10vw,84px);max-width:none}\n@media(max-height:680px){#pvEnd h1{margin-bottom:10px}#pvEnd p{margin-bottom:6px}#pvO li{padding:1px 0}#pvE .pvs,#pvE{min-height:44px}#pvEnd nav{margin-top:0}}\n\n/* in the race */\n#pvTrack,#pvLines,#pvCount,#pvCharge,#hud:not(.racing) #pvThrow{display:none}\n.racing #pvTrack,.racing #pvLines{display:block}\n.eggs #pvTrack,.racing #layers,.racing #card,.hunt #hp,.hunt #en,.hunt #look{display:none}\n#pvTrack{left:28px;top:80px;bottom:136px;width:1px;max-height:420px;background:#ece6dc59}\n#pvTrack em{position:absolute;left:-6px;top:-15px;width:13px;height:15px;border:1px solid var(--bone);border-radius:50%}\n#pvTrack i{position:absolute;left:-4px;width:9px;height:9px;margin-bottom:-4px;border-radius:50%;background:currentColor;box-shadow:0 0 0 1px #0b0203;transition:bottom .15s linear}\n#pvTrack .hunter{background:#0b0203;border:2px solid}\n#pvTrack .you{left:-6px;width:13px;height:13px;margin-bottom:-6px;z-index:1;box-shadow:0 0 0 1px #0b0203,0 0 0 2px var(--bone)}\n#pvLines{left:56px;right:64px;top:60px;max-width:20em}\n#pvLines p{margin:0 0 4px;line-height:1.3;text-shadow:0 0 3px #000,0 1px 8px #000,0 0 14px #000}\n#pvLines p:not(:last-child){opacity:.85}\n#pvCount.on{display:block;left:0;right:0;top:11vh;text-align:center}\n#pvCount b{display:block;font:200 clamp(64px,17vh,150px)/1 Spectral,Georgia,serif;font-variant-numeric:lining-nums}\n#pvCount p{margin:0}\n.hunt #pvCharge{display:block}\n#pvCharge b{background:var(--you)}\n.hunt #ring{stroke-dashoffset:var(--left)!important}\n#pvThrow{right:20px;bottom:126px;width:88px;height:88px;border-radius:50%;pointer-events:auto;touch-action:none;text-align:center;font:500 15px/1.15 Commissioner,sans-serif;text-shadow:inherit;background:#0b020366;border:1.5px solid var(--you)}\n#pvThrow:active{background:#a9d5f733}\n#pvThrow i{display:block;height:40px;overflow:hidden;margin:2px auto 0;width:40px}#pvThrow b{display:block;will-change:transform}#pvThrow svg{display:block;width:40px;height:40px;fill:var(--bone)}#pvThrow svg.acid{fill:#c3de4c}#pvThrow svg.mucus{fill:#ead9a0}#pvThrow svg.scent{fill:#ff9d92}\n#pvThrow span{display:block;line-height:1.1}#pvThrow.spin{border-color:var(--bone);pointer-events:none}#pvThrow.spin i{height:40px;margin-top:22px}\n#pvThrow.acid{border-color:#b9d44a}#pvThrow.mucus{border-color:#ead9a0}#pvThrow.scent{border-color:#ff9d92}\n#pvThrow small{display:none;position:absolute;right:-2px;top:-2px;width:26px;height:26px;border-radius:50%;background:#0b0203;border:1px solid currentColor;line-height:24px;font-size:13px;color:var(--bone);opacity:.8}\n@media(hover:hover) and (pointer:fine){#pvThrow{bottom:26px}#pvTrack{bottom:60px}}\n\n@media(hover:none){.racing #mid{width:min(300px,calc(100vw - 236px))}}\n\n/* phones on their side: two columns, Throw sits beside Sprint */\n@media(max-height:560px){\n.pg.pv{padding-top:12px;padding-bottom:12px}\n#pvRules h1,#pvNote h1,.pg.pv h1{font-size:46px;margin-bottom:6px}.pg.pv p{margin-bottom:4px}.pg.pv nav{margin-top:4px}\n#pvThrow{right:120px;bottom:26px}\n.racing #mid{width:min(300px,30vw)}\n#pvRules li{padding:1px 0}}\n@media(max-height:560px) and (hover:hover) and (pointer:fine){#pvThrow{right:26px}}\n@media(max-height:560px) and (min-width:560px){\n#pvHome nav,#pvMenu nav,#pvNote nav{grid-template-columns:repeat(2,290px)}\n#pvRoom:not([hidden]),#pvEnd:not([hidden]){display:grid;grid-template-columns:1fr 1fr;gap:0 32px;align-content:safe end}\n#pvEnd:not([hidden]){grid-template-columns:1.35fr 1fr}\n#pvRoom::before,#pvEnd::before{content:none}\n#pvRoom h1{font-size:76px}\n#pvEnd h1{font-size:36px}\n#pvP{margin-top:0}#pvP li{min-height:25px}#pvP b,#pvO b{font-size:18px}#pvO li{padding:0}#pvO small{font-size:14px;line-height:1.3}\n.pvrow,.pg.pv .pvs,.pg.pv nav button{min-height:44px}\n.pg.pv nav button{font-size:24px}\n.pvrow{column-gap:20px}.pv .pvs{font-size:20px}#pvE .pvs{font-size:18px}\n#pvRoom nav{display:flex;gap:26px;margin:0}#pvRoom nav button::before{content:none}\n#pvRoom nav button:focus-visible{outline:2px solid var(--you);outline-offset:2px}\n.eggs #pvLines{left:150px;top:26px}.eggs #pvLines p:not(:last-child){display:none}}\n\n.kb #pvThrow:not(.spin) small{display:block}\n";document.head.append(css);
const begin=()=>{const Game=window.Game;
/* ===== rules.js ===== */
/* Numbers and helpers every part of PvP shares. Change balance here only. */
const VERSION=2,SLOTS=4;
const SPEED={base:34,sprint:53,throatDrag:4.6,eggRush:26,follow:32,followStart:-55,catchUp:.03};
/* the thing behind you moves on the race clock, so it is in the same place for everyone. t: seconds since the start */
const followAt=t=>SPEED.followStart+SPEED.follow*Math.max(0,t);
/* gentle help: up to 3% faster when far behind the leader. No help ever slows a leader */
const pace=behind=>1+SPEED.catchUp*Math.min(1,Math.max(0,behind-18)/100);
const ITEMS={
 mucus:{name:'Mucus bomb',hint:'Slows whoever it lands on',flight:.9,radius:5.8,slow:1.8,power:.5},
 acid:{name:'Acid cloud',hint:'Leaves a burning cloud on the track',flight:.7,radius:5.6,life:8,burn:.30,ahead:50,safe:1.2},
 scent:{name:'Scent tag',hint:'Hunters go for the player you tag',flight:.6,life:7,shake:1.3,anger:1.5}};
/* chance of each item by race place (0 leader, 1 last): leaders get traps, stragglers get the scent */
const odds=k=>({mucus:.45,acid:.45-.3*k,scent:.10+.3*k});
const rollItem=(k,r)=>{const o=odds(k),t=o.mucus+o.acid+o.scent;r*=t;return r<o.mucus?'mucus':r<o.mucus+o.acid?'acid':'scent'};
const HUNTER={ahead:90,drift:23,lunge:58,lungeTime:.55,cooldown:2.4,range:4,bite:.40,lost:38,burrow:1.6,reborn:.6,safe:2.5,eggTaps:16,eggBite:.10};
const EGGFIGHT={tap:.04,decay:.06,decayGrow:.05,slots:[-3.9,-1.3,1.3,3.9]};
/* heal: health a second while swimming */
const RACE={heal:.015,countdown:4,limit:200,stateHz:12,idle:10,lobbyIdle:600};
const COLORS=[[.45,.74,1],[1,.42,.36],[.62,.92,.40],[1,.78,.30]],CSSCOLORS=['#7fc3ff','#ff8074','#a5ea70','#ffcc58'];
/* players pick from these words, so nobody can type anything rude or private */
const FIRST=['Turbo','Wobbly','Sneaky','Mighty','Soggy','Speedy','Grumpy','Lucky','Dizzy','Brave','Sleepy','Spicy','Fuzzy','Jolly','Silent','Cosmic'],LAST=['Noodle','Tadpole','Pickle','Rocket','Wiggler','Biscuit','Comet','Bean','Torpedo','Goblin','Muffin','Eel','Nugget','Wizard','Turnip','Legend'];
const nameOf=n=>FIRST[n[0]&15]+' '+LAST[n[1]&15];
const CODE='ABCDEFGHJKMNPQRSTVWXYZ';
const EMOTES=['Good race','Oops','Ha ha','Nice throw','Rematch'];

/* ===== track.js ===== */
/* The race track, the same on every player's screen because it grows from one shared seed. Pure code: runs in the browser, on the server and in tests. */
const LEN=[390,390,490,390,270,440,60],RAD=[16,15,22,14.5,17,12,25],START=LEN.map((_,i)=>LEN.slice(0,i).reduce((a,b)=>a+b,0));
const EGG=START[6]+58,STOP=EGG-14-1.6,FORK=START[4]+215;
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ss=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)},mix=(a,b,k)=>a+(b-a)*k;
/* wall radius at distance s */
const radius=s=>{let r=RAD[0];for(let i=1;i<7;i++)r=mix(r,RAD[i],ss(START[i]-28,START[i]+22,s));return r};
/* furthest a swimmer can be from the middle */
const reach=s=>Math.max(1.5,radius(s)*.84-.6);
const layer=s=>{let i=0;while(i<6&&s>=START[i+1])i++;return i};
const random=seed=>{let h=seed|0;return()=>{h=h+0x6D2B79F5|0;let q=Math.imul(h^h>>>15,1|h);q=q+Math.imul(q^q>>>7,61|q)^q;return((q^q>>>14)>>>0)/4294967296}};
/* s: distance along the tunnel, x and y: offset from its middle */
function makeTrack(seed){const R=random(seed),rnd=(a,b)=>a+R()*(b-a),spot=(s,k)=>{const a=R()*6.283,r=Math.sqrt(R())*radius(s)*k;return{s,x:Math.cos(a)*r,y:Math.sin(a)*r}};
 const T={seed,side:R()<.5?-1:1,acid:[],strand:[],cell:[],food:[],caps:[]},cell=(s,r)=>T.cell.push({...spot(s,.7),r:r||rnd(2,3),q:rnd(0,50),m:.2,f:0,go:0,w:s>START[2]+60&&R()<.5?1:0});
 for(let s=80;s<START[1];s+=rnd(10,15))T.acid.push({...spot(s,.85),r:rnd(3.4,5.5),q:rnd(0,50)});
 for(let s=START[1]+30;s<START[2]-12;s+=rnd(25,33)){const n=3+(s>START[1]+180)+(R()<.35);for(let i=0;i<n;i++)T.strand.push({s:s+i*1.5,a:rnd(0,Math.PI),o:rnd(-10,10)})}
 cell(300);cell(START[1]+220);for(let s=START[2]+45;s<START[3]-10;s+=rnd(24,34))cell(s,rnd(2.6,4.2));for(let s=START[3]+50;s<START[4];s+=rnd(42,56))cell(s);for(let s=START[5]+50;s<START[6]-25;s+=rnd(48,62))cell(s,rnd(1.8,2.5));
 for(let s=40;s<START[6]-10;s+=rnd(30,44)){if(s>START[4]+20&&s<FORK+15)continue;T.food.push({...spot(s,.6),q:rnd(0,9)})}
 for(let i=0;i<13;i++){const k=i/12;T.food.push({s:FORK-95+i*8,x:T.side*7.5*ss(0,.6,k),y:Math.sin(i*.8)*1.5*(1-k),q:i})}
 /* item capsules: gates of three across the tunnel, so a leader can't take them all */
 for(let s=85;s<START[6]-60;s+=rnd(115,145)){if(s>FORK-60&&s<FORK+20)s=FORK+25;const a=R()*6.283,r=reach(s)*.62;for(let i=0;i<3;i++)T.caps.push({id:T.caps.length,s,x:Math.cos(a+i*2.094)*r,y:Math.sin(a+i*2.094)*r})}
 return T}

/* ===== room.js ===== */
/* The referee. Pure logic: no timers, no network. The same class runs in the Cloudflare server and inside the page for bot races.
   Every message is checked here, a client is never trusted, and nothing a client sends can make it throw.
   Extra to the contract: code (set by the owner), nextId(), empty, idle(), save() and load() so an idle lobby can sleep on the server. */


const rmClamp=(v,a,b)=>Math.min(b,Math.max(a,v)),rmNum=v=>typeof v==='number'&&Number.isFinite(v),rmInt=(v,n)=>Number.isInteger(v)&&v>=0&&v<n,rmCut=v=>Math.round(v*1000)/1000;
const rmName=n=>Array.isArray(n)&&n.length===2&&rmInt(n[0],FIRST.length)&&rmInt(n[1],LAST.length)?[n[0],n[1]]:null;
const RM_LEVELS=['easy','normal','hard'],RM_WHYS=['acid','strand','cell','tail','fork','bite'];
/* top honest speed (sprint with the catch up help) plus 10% for clocks and frame hiccups */
const RM_FAST=SPEED.sprint*(1+SPEED.catchUp)*1.1,RM_RUSH=(SPEED.sprint+SPEED.eggRush)*(1+SPEED.catchUp)*1.1;
const RM_BACK=6000,RM_DRILL=EGGFIGHT.tap*24;

class Room{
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

/* ===== net.js ===== */
/* The connection. connect() talks to the room server, offline() runs the same referee inside the page.
   Both give a link: send(msg), on(type,fn) (returns a function that stops it), id, now(), lag (round trip in ms), close().
   Events next to the room messages: {t:'open'} once connected, {t:'lost',why} once when it is over for good (never after close() or a 'no'). */


const ntClock=()=>performance.now(),ntHidden=()=>typeof document!=='undefined'&&document.hidden;

function ntEvents(){const map=new Map();return{
 on(type,fn){if(!map.has(type))map.set(type,new Set());map.get(type).add(fn);return()=>map.get(type).delete(fn)},
 /* one broken listener must not stop the others, but its error still shows */
 emit(m){for(const k of[m.t,'*'])for(const fn of[...(map.get(k)||[])])try{fn(m)}catch(e){setTimeout(()=>{throw e})}}}}

function connect({code='',create=false,name,server,socket=globalThis.WebSocket}){
 const ev=ntEvents(),base=String(server||'').replace(/^http/,'ws').replace(/\/+$/,'');code=String(code).toUpperCase();
 let ws=null,ended=false,joined=false,retried=false,phase='lobby',key='',queue=[],timer=0,batching=0,heard=0,asked=0,openTimer=0,beat=0,lastBeat=0,since=0;
 /* room clock = local clock + off. Pings give samples, the quickest round trip is the best one, and off slides there so time never jumps back */
 let off=0,goal=0,synced=false,slid=0,samples=[],nextPing=0,burst=0;
 const link={id:null,lag:0,on:ev.on,now(){const t=ntClock(),d=goal-off;if(Math.abs(d)>400)off=goal;else{const most=(t-slid)*.05;off+=Math.max(-most,Math.min(most,d))}slid=t;return t+off},
  send(m){if(ended||!m)return;const bot=m.t==='as',state=(bot?m.m&&m.m.t:m.t)==='p';
   /* on a jammed line old positions are worthless, so skip them */
   if(state&&ws&&ws.bufferedAmount>16000)return;
   if(bot)batching=ntClock();queue.push(m);
   /* many messages in one packet count as one on the server's free plan. A host waits 25 ms with positions, so its own and its bots' go together */
   if(state){if(!timer)timer=setTimeout(flush,ntClock()-batching<2000?25:0)}else flush()},
  close(){end()}};
 function flush(){clearTimeout(timer);timer=0;if(!ws||ws.readyState!==1||!joined)return;
  while(queue.length){let n=0,size=2;while(n<queue.length&&n<30){const l=JSON.stringify(queue[n]).length+1;if(n&&size+l>3500)break;size+=l;n++}const part=queue.splice(0,n);ws.send(JSON.stringify(n===1?part[0]:part))}}
 function end(why){if(ended)return;ended=true;clearInterval(beat);clearTimeout(timer);clearTimeout(openTimer);const w=ws;ws=null;if(w)try{w.close(1000)}catch(e){}if(why)ev.emit({t:'lost',why})}
 function broken(why){clearTimeout(openTimer);const w=ws;ws=null;if(w)try{w.close()}catch(e){}
  /* one quiet try to get back, only between races: a running race can't be joined */
  if(joined&&!retried&&phase==='lobby'&&code){retried=true;joined=false;queue=[];const again=()=>{if(!ended)open(base+'/room/'+code+'?back=1')};
   if(ntHidden())document.addEventListener('visibilitychange',again,{once:true});else setTimeout(again,600)}
  else end(why)}
 function open(url){let w;try{w=new socket(url)}catch(e){return end('unreachable')}ws=w;heard=ntClock();asked=0;
  openTimer=setTimeout(()=>{if(ws===w)broken('timeout')},8000);
  w.onopen=()=>{if(ws===w)w.send(JSON.stringify({t:'hi',v:VERSION,name,...(key?{key}:{})}))};
  w.onclose=()=>{if(ws===w)broken(joined?'closed':'unreachable')};w.onerror=()=>{};
  w.onmessage=e=>{if(ws!==w)return;heard=ntClock();asked=0;if(e.data==='k')return;let m;try{m=JSON.parse(e.data)}catch(x){return}for(const q of Array.isArray(m)?m:[m])if(q&&typeof q.t==='string'&&!ended)hear(q)}}
 function hear(m){
  if(m.t==='pong'){const t=ntClock(),rtt=Math.max(0,t-m.c);samples.push({rtt,off:m.now+rtt/2-t,at:t});if(samples.length>12)samples.shift();
   const best=samples.reduce((a,b)=>b.rtt<a.rtt?b:a);goal=best.off;link.lag=Math.round(link.lag?link.lag*.7+rtt*.3:rtt);if(!synced){synced=true;off=goal;slid=t}}
  if(m.t==='you'){clearTimeout(openTimer);const first=!link.id;link.id=m.id;key=m.key||'';joined=true;since=ntClock();samples=[];synced=false;off=goal=m.now-ntClock();slid=ntClock();burst=5;nextPing=0;if(first)ev.emit({t:'open'});ev.emit(m);flush();return}
  if(m.t==='room'){phase=m.phase;code=m.code||code}
  if(m.t==='go'){phase='race';burst=5;nextPing=0}
  if(m.t==='over')phase='over';
  if(m.t==='no'){end();ev.emit(key?{t:'lost',why:m.why}:m);return}
  ev.emit(m)}
 /* pings: a few after joining and at the start, then every 3 s in a race. An idle lobby only sends a 'k', which the server answers without waking up */
 beat=setInterval(()=>{const t=ntClock();
  /* after a frozen page wakes up, give the waiting replies time to arrive */
  if(asked&&t-lastBeat>2000)asked=t;lastBeat=t;if(retried&&joined&&t-since>10000)retried=false;
  if(!ws||!joined||ws.readyState!==1)return;const race=phase==='race';
  if(asked&&t-asked>8000&&!ntHidden())return broken('timeout');
  if(burst>0||race&&t>=nextPing){if(burst>0)burst--;nextPing=t+3000;link.send({t:'ping',c:t});if(!asked)asked=t}
  else if(!race&&t-heard>20000&&!asked){asked=t;ws.send('k')}},200);
 if(!base||!create&&!(code.length===4&&[...code].every(c=>CODE.includes(c))))setTimeout(()=>{if(ended)return;if(!base)end('unreachable');else{end();ev.emit({t:'no',why:'badcode'})}});
 else open(base+(create?'/new':'/room/'+code));
 return link}

/* A race against bots with no network. Messages arrive at once and in order: a send made while others are being delivered waits its turn.
   The clock and the referee stop while the page is hidden. Tests may pass clock (ms) and call link.tick() themselves with timer:false. */
function offline({name,bots=3,level='normal',seed,ghost,clock=ntClock,timer=true}){
 const ev=ntEvents(),out=[];let busy=false,ended=false,skip=0,since=ntHidden()?clock():0,beat=0;
 const now=()=>Math.round((since||clock())-skip);
 const room=new Room({now,send:(id,m)=>out.push(m),random:Math.random});
 const drain=()=>{if(busy)return;busy=true;while(out.length&&!ended)ev.emit(out.shift());busy=false};
 const hide=()=>{if(ntHidden()){if(!since)since=clock()}else if(since){skip+=clock()-since;since=0}};
 const link={id:'p1',lag:0,room,on:ev.on,now,
  send(m){if(ended)return;room.message('p1',m);drain()},tick(){if(ended||since)return;room.tick();drain()},
  close(){if(ended)return;ended=true;clearInterval(beat);if(typeof document!=='undefined')document.removeEventListener('visibilitychange',hide);room.leave('p1')}};
 if(typeof document!=='undefined')document.addEventListener('visibilitychange',hide);
 out.push({t:'open'});room.join('p1',{t:'hi',v:VERSION,name});room.fixed=seed;room.message('p1',{t:'bots',n:bots,level});if(ghost)room.ps.get('b1').name=ghost.name;
 /* the first messages wait a moment so the caller can add its listeners */
 setTimeout(drain);if(timer)beat=setInterval(link.tick,1000/5);
 return link}

/* ===== bots.js ===== */
/* Bot brains. Each bot swims by the same rules as a player and is worse than a machine on purpose: it looks late, misjudges and hesitates */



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

class Bots{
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

/* ===== ghost.js ===== */
/* A swim small enough to fit in a link: two bytes a step for the path sideways, one for the distance, twice a second */


const GHOST_LEVELS=['easy','normal','hard'],GHOST_ENDS=['egg','cut','acid','strand','cell','tail','fork','bite'],GHOST_STEP=.5;
const ghB=v=>Math.max(0,Math.min(255,Math.round(v))),gh16=v=>{v=Math.max(0,Math.min(65535,Math.round(v)));return[v>>8,v&255]};
/* g: {name,level,seed,end,egg,done,path:[[s,x,y]..]} */
function packGhost(g){const o=[VERSION,g.name[0]<<4|g.name[1],GHOST_LEVELS.indexOf(g.level),GHOST_ENDS.indexOf(g.end),...gh16(g.seed>>>16),...gh16(g.seed&65535),...gh16((g.egg||0)*20),...gh16(g.done*20)];
 let s=0;for(const p of g.path.slice(0,420)){const d=ghB((p[0]-s)*6);s+=d/6;o.push(d,ghB(p[1]*5+128),ghB(p[2]*5+128))}
 return btoa(String.fromCharCode(...o)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
/* a link can hold anything, so every value is checked. Gives a ghost, 'old' for another version, or null */
function readGhost(t){try{if(typeof t!=='string'||t.length>1800||!/^[\w-]+$/.test(t))return null;const b=[...atob(t.replace(/-/g,'+').replace(/_/g,'/'))].map(c=>c.charCodeAt(0));if(b[0]!==VERSION)return'old';
 const n=(b.length-12)/3;if(n<4||n%1||!GHOST_LEVELS[b[2]]||!GHOST_ENDS[b[3]])return null;const w=i=>b[i]*256+b[i+1],g={name:[b[1]>>4,b[1]&15],level:GHOST_LEVELS[b[2]],end:GHOST_ENDS[b[3]],seed:(w(4)*65536+w(6))%2147483647,egg:w(8)/20,done:w(10)/20,path:[]};
 let s=0;for(let i=12;i<b.length;i+=3){s=Math.min(STOP,s+Math.min(b[i]/6,42));g.path.push([s,(b[i+1]-128)/5,(b[i+2]-128)/5])}
 if(g.end==='egg'&&!(g.egg>30&&g.done>g.egg+.4&&g.done<200))return null;return g}catch(e){return null}}
/* where the ghost is t seconds into the race */
function ghostAt(g,t){const l=g.path,k=Math.max(0,t/GHOST_STEP),i=Math.min(l.length-1,k|0),a=l[i],b=l[Math.min(l.length-1,i+1)],f=Math.min(1,k-i),q=j=>a[j]+(b[j]-a[j])*f;return{s:q(0),x:q(1),y:q(2),v:(b[0]-a[0])/GHOST_STEP,over:k>=l.length-1}}

/* ===== race.js ===== */
/* Everything that happens inside the 3D race against other players. The game (game.html) does the tunnel, the swarm and my own swimming;
   this file adds the rivals, capsules, thrown items, hunter mode and the shared egg fight. All positions: s along the tunnel, x and y from its middle. */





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
function startRace({link,players,me,seed,at,level,ui,ghost}){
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

/* ===== ui.js ===== */
/* Every PvP screen: menus, lobby, race HUD, results. One export; everything else stays inside it. */



function initUI({Game,connect,offline,startRace}){
const {$,open}=Game,mk=(h,to=document.body)=>{to.insertAdjacentHTML('beforeend',h);return to.lastElementChild};
const text=(e,q)=>{if(e.textContent!==q)e.textContent=q};
const ORD=['','1st','2nd','3rd','4th'],LEVELS=['easy','normal','hard'],cap=q=>q[0].toUpperCase()+q.slice(1);
const times=n=>n===1?'once':n===2?'twice':n+' times';

/* ---------- what we remember on this device ---------- */
const word=(q,l)=>Number.isInteger(q)&&q>=0&&q<l.length?q:Math.floor(Math.random()*l.length);
let mem={};try{mem=JSON.parse(localStorage.getItem('one300pvp'))||{}}catch(e){}
mem={name:[word(mem.name&&mem.name[0],FIRST),word(mem.name&&mem.name[1],LAST)],bots:[1,2,3].includes(mem.bots)?mem.bots:3,level:LEVELS.includes(mem.level)?mem.level:'easy'};
const save=()=>{try{localStorage.setItem('one300pvp',JSON.stringify(mem))}catch(e){}};save();

/* ---------- which server ---------- */
/* ?server= is for tests: only this computer's own address counts, so a shared link can't send anyone to a stranger's server */
const server=(()=>{const fixed=typeof PVP_SERVER==='string'?PVP_SERVER:'';try{const u=new URL(new URLSearchParams(location.search).get('server'));if(/^wss?:$/.test(u.protocol)&&['localhost','127.0.0.1'].includes(u.hostname))return(u.origin+u.pathname).replace(/\/$/,'')}catch(e){}return fixed})();

/* ---------- pages ---------- */
const btn=(id,q,x='')=>`<button id="${id}" ${x}>${q}</button>`;
const pick=(id,label,list)=>`<div class="pvrow" id="${id}" role="group" aria-label="${label}"><span>${label}</span>${list.map(q=>`<button class="pvs" data-v="${q}">${cap(''+q)}</button>`).join('')}</div>`;
const page=(id,inside)=>mk(`<section class="pg pv" id="${id}" hidden>${inside}</section>`);
page('pvHome',`<h1>Race others</h1><p>You are <b id="pvMe"></b></p><nav>${btn('pvBot','Race bots now')}${btn('pvTurn','Take turns with a friend')}${btn('pvMake','Make a room')}${btn('pvJoinB','Join a room')}${btn('pvNameB','Your name')}${btn('pvSet','Bots')}${btn('pvHow','How racing works')}${btn('pvOut','Back')}</nav>`);
page('pvName',`<h1 id="pvBig" aria-live="polite"></h1>${['First','Last'].map((q,i)=>`<div class="pvrow" role="group" aria-label="${q} word"><span>${q} word</span><button class="pvs" data-w="${i}" data-d="15">Previous</button><button class="pvs" data-w="${i}" data-d="1">Next</button></div>`).join('')}<nav>${btn('pvMix','Surprise me')}${btn('pvNameOk','Done')}</nav>`);
page('pvBots',`<h1>Race bots</h1>${pick('pvN','Rivals',[1,2,3])}${pick('pvL','Level',LEVELS)}<nav>${btn('pvGo','Start')}${btn('pvBotsBack','Back')}</nav>`);
page('pvRules','<h1>How racing works</h1><ol><li>First to reach the egg and break in wins.</li><li>Touch a capsule to pick up something to throw.</li><li>Press Throw. It aims at the racer ahead of you.</li><li>If something is coming at you, swerve.</li><li>If you die, you hunt. Bite a racer to swap places.</li><li>At the egg, tap as fast as you can.</li></ol><nav>'+btn('pvRulesBack','Back')+'</nav>');
page('pvJoin',`<h1>Join a room</h1><p id="pvJoinP">Type the 4 letters your friend reads out.</p><label class="pvcode"><input id="pvCode" type="text" aria-label="Room code, 4 letters" aria-describedby="pvJoinS" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go"><i></i><i></i><i></i><i></i></label><p id="pvJoinS" role="status"></p><nav>${btn('pvJoinBack','Back')}</nav>`);
page('pvRoom',`<div class="pva"><p id="pvSay">Read this code out loud, or send the link.</p><h1 id="pvC"></h1>${btn('pvCopy','Copy link')}<p id="pvLink" hidden></p></div><div class="pvb"><ul id="pvP" aria-label="Racers"></ul><div id="pvHost">${pick('pvRN','Bots',[0,1,2,3])}${pick('pvRL','Level',LEVELS)}</div><p id="pvWhy" role="status"></p><nav>${btn('pvStart','Start','aria-describedby="pvWhy"')}${btn('pvReady','Ready','aria-pressed="false"')}${btn('pvLeave','Leave the room')}</nav></div>`);
page('pvNote','<h1></h1><p role="alert"></p><nav></nav>');
page('pvMenu',`<h1>Still racing</h1><p id="pvMenuP"></p><nav id="pvM1">${btn('pvKeep','Keep racing')}${btn('pvMSet','Settings')}${btn('pvQuit','Leave the race')}</nav><nav id="pvM2" hidden>${btn('pvNo','Stay in the race')}${btn('pvYes','Leave now')}</nav>`);
page('pvEnd',`<div class="pva"><h1></h1><p id="pvHowWon"></p><ol id="pvO"></ol></div><div class="pvb"><div class="pvrow" id="pvE" role="group" aria-label="Say something">${EMOTES.map((q,i)=>`<button class="pvs" data-i="${i}">${q}</button>`).join('')}</div><p id="pvEndP" role="status"></p><span id="pvHear" role="log"></span><nav>${btn('pvNext','')}${btn('pvLife','See the life you won')}${btn('pvAgain','Race again')}${btn('pvSend','Send a friend your ghost')}${btn('pvChange','Change setup')}${btn('pvEndOut','Leave')}</nav></div>`);
const on=(id,f)=>$(id).onclick=f,shown=()=>document.querySelector('.pv:not([hidden])');
/* where Escape goes on each page */
page('pvSwap',`<h1></h1><p></p><nav>${btn('pvGoNow','')}${btn('pvSwapOut','Back')}</nav>`);
const back={pvSwap:leave,pvHome:()=>open('menu'),pvName:home,pvBots:home,pvRules:home,pvJoin:leave,pvRoom:leave,pvNote:leave,pvMenu:()=>$('pvM2').hidden?keep():confirm(false),pvEnd:leave};
function go(id,first){film=false;Game.lifeOff&&Game.lifeOff();open(id);$(id).scrollTop=0;if(first)$(first).focus({preventScroll:true})}
function home(){text($('pvMe'),nameOf(mem.name));go('pvHome','pvBot')}
const mark=(id,q)=>{for(const b of $(id).querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.v===''+q)};
const showBots=()=>{mark('pvN',mem.bots);mark('pvL',mem.level);text($('pvSet'),'Bots: '+mem.bots+', '+mem.level)};
$('pvN').onclick=e=>{const q=e.target.dataset.v;if(q){mem.bots=+q;save();showBots()}};
$('pvL').onclick=e=>{const q=e.target.dataset.v;if(q){mem.level=q;save();showBots()}};
const showName=()=>text($('pvBig'),nameOf(mem.name));
for(const b of $('pvName').querySelectorAll('[data-w]'))b.onclick=()=>{const w=b.dataset.w;mem.name[w]=mem.name[w]+ +b.dataset.d&15;save();showName()};
on('pvMix',()=>{const was=''+mem.name;do mem.name=[word(-1,FIRST),word(-1,LAST)];while(''+mem.name===was);save();showName()});
on('pvNameB',()=>{showName();go('pvName','pvMix')});on('pvNameOk',home);
on('pvSet',()=>go('pvBots','pvGo'));on('pvBotsBack',home);on('pvHow',()=>go('pvRules'));on('pvRulesBack',home);on('pvOut',back.pvHome);
on('pvBot',raceBots);on('pvGo',raceBots);showBots();

/* our own keys while one of our pages is open, so the race behind the menu doesn't steer or tap */
addEventListener('keydown',e=>{const p=shown();if(!p)return;
 e.stopPropagation();const all=[...p.querySelectorAll('button,input')].filter(q=>q.offsetParent),at=all.indexOf(document.activeElement);
 const row=at>=0&&all[at].closest('.pvrow'),side=e.code==='ArrowRight'?1:e.code==='ArrowLeft'?-1:0,d=e.code==='ArrowDown'?1:e.code==='ArrowUp'?-1:0;
 if(d){e.preventDefault();let i=at;do i=(i+d+all.length)%all.length;while(row&&all[i].closest('.pvrow')===row);const r=all[i].closest('.pvrow');(r&&r.querySelector('[aria-pressed=true]')||all[i]).focus()}
 else if(side&&row){e.preventDefault();const l=all.filter(q=>q.closest('.pvrow')===row);l[(l.indexOf(all[at])+side+l.length)%l.length].focus()}
 else if(e.code==='Escape'){e.preventDefault();back[p.id]()}},true);

/* ---------- messages with a next step ---------- */
function note(title,body,steps){const p=$('pvNote'),n=p.querySelector('nav');text(p.children[0],title);n.textContent='';for(const[q,f]of steps)mk('<button></button>',n).append(q),n.lastElementChild.onclick=f;go('pvNote');text(p.children[1],body)}
const BOTS=['Race bots now',raceBots],BACK=['Back',home];
function fail(why){const wasNew=making,c=code,retry=wasNew?['Try again',make]:['Try again',()=>join(c)],other=['Type another code',()=>joinPage()];drop();
 if(why==='full')note('Room full','Four racers are already in that room.',[other,['Make a room',make],BOTS,BACK]);
 else if(why==='started')note('Already racing','That room is in the middle of a race. Races take about a minute and a half, so try again soon.',[retry,BOTS,BACK]);
 else if(why==='badcode'){if(wasNew)return fail('server');joinPage();text($('pvJoinS'),'There is no room called '+c+'. Check the letters with your friend.')}
 else if(why==='version')note('Old page','You and the room have different versions of the game. Load the page again to get the new one.',[['Load again',()=>location.reload()],BOTS,BACK]);
 else if(why==='lost')note('Connection lost','You dropped out of the room. Check your internet, then go back in.',[retry,BOTS,BACK]);
 else if(why==='off')note('Not open yet','Online rooms are not switched on yet. You can still race bots.',[BOTS,BACK]);
 else note('No connection','The room server did not answer. Some schools block it. Bots work without it.',[BOTS,retry,BACK])}

/* ---------- the connection ---------- */
let ghost=null,turns=null,tape=null,film=false,lived='',link=null,room=null,race=null,solo=false,making=false,code='',level='normal',wait=0,people={},thrower='',result=null,poll=0,asked=false,again=false,dead=false;
const me=()=>room&&room.players.find(q=>q.id===link.id),nameFor=id=>people[id]?nameOf(people[id].name):'Someone';
function drop(){clearTimeout(wait);clearInterval(poll);stopRace();const l=link;link=room=result=null;asked=again=dead=false;if(l)try{l.close()}catch(e){}}
function leave(){ghost=turns=null;drop();if(location.hash)history.replaceState(null,'',location.href.split('#')[0]);home()}
/* listen to a link; messages from a link we already left are ignored */
function use(l){link=l;const hear=(t,f)=>l.on(t,m=>{if(link===l)f(m||{})});
 hear('no',m=>fail(m.why));hear('lost',()=>{if(solo)return;if(result){dead=true;if(!race){ending();$('pvEndOut').focus()}return}
  if(race){line('Connection lost');clearTimeout(wait);wait=setTimeout(()=>fail('lost'),2500)}else fail(room?'lost':'server')});
 hear('room',m=>{clearTimeout(wait);room=m;level=m.level||level;for(const q of m.players)people[q.id]=q;if(race)return;
  if(solo){if(m.phase==='lobby'&&!asked){asked=true;l.send({t:'start'})}return}
  if(m.code)code=m.code;if(m.phase==='lobby'){result=null;lobby()}else if(result)ending()});
 hear('go',m=>{clearTimeout(wait);if(race)stopRace();result=null;asked=false;for(const q of m.players||[])people[q.id]=q;hudOn();open('');race=startRace({ghost,link:l,players:m.players||room.players,me:l.id,seed:m.seed,at:m.at,level,ui})||{}});
 hear('throw',m=>thrower=nameFor(m.id));hear('left',m=>{if(race&&m.id!==l.id)line(nameFor(m.id)+' left. A bot took over.')});
 hear('over',over);hear('emote',m=>emote(m.id,m.i))}
function online(o){if(!server)return fail('off');drop();solo=false;people={};making=!!o.create;
 wait=setTimeout(()=>fail('server'),9000);try{use(connect({...o,name:mem.name,server}))}catch(e){fail('server')}}
function make(){code='';if(server)note('Making a room','One moment.',[['Cancel',leave]]);online({create:true})}
function raceBots(){ghost=turns=null;solorace(mem.level)}
function solorace(l){drop();solo=true;making=false;people={};level=l;Game.audio();use(offline({name:racer(),bots:ghost?3:mem.bots,level:l,ghost,seed:ghost?ghost.seed:undefined}))}
/* ---------- play a friend without a server: hand over the device, or send them your ghost in a link ---------- */
const racer=()=>turns?turns.names[turns.at]:mem.name;
function swap(){const n=nameOf(racer()),p=$('pvSwap');text(p.children[0],n+', you are up');text(p.children[1],ghost?'Beat the ghost of '+nameOf(ghost.name)+' on the same track. It swims exactly the way they did.':'You swim first. Then hand over the device, and your friend races your ghost on the same track.');text($('pvGoNow'),'I am '+n+', go');go('pvSwap','pvGoNow')}
function takeTurns(){let b;do b=[word(-1,FIRST),word(-1,LAST)];while(b[0]===mem.name[0]);turns={names:[mem.name,b],at:0,wins:[0,0]};ghost=null;swap()}
on('pvTurn',takeTurns);on('pvGoNow',()=>solorace(ghost?ghost.level:mem.level));on('pvSwapOut',leave);
/* the best swim so far stays the one to beat */
on('pvNext',()=>{if(!turns)return;const beat=!ghost||ahead();turns.at^=1;if(beat&&tape)ghost=tape;else if(ghost&&''+ghost.name===''+racer())turns.at^=1;swap()});
/* a ghost that died is judged by how far it got, not by the bot that carries on in its body */
const ahead=()=>{const far=g=>g.end==='egg'?1e9:g.path[g.path.length-1][0];return ghost.end==='egg'?result.order.indexOf(link.id)<result.order.indexOf('b1'):!!tape&&far(tape)>far(ghost)};
on('pvSend',async()=>{if(!tape)return;const url=location.href.split('#')[0]+'#G'+packGhost(tape),say='Beat my swim in One in 300 Million';try{if(navigator.share&&matchMedia('(pointer:coarse)').matches){await navigator.share({title:say,url});return text($('pvEndP'),'Sent.')}await navigator.clipboard.writeText(url);text($('pvEndP'),'Link copied. Paste it to a friend. It opens a race against your ghost.')}catch(e){if(e&&e.name==='AbortError')return;prompt('Copy this link for your friend',url)}});
on('pvMake',make);on('pvJoinB',()=>server?joinPage():fail('off'));

/* ---------- join ---------- */
const box=$('pvCode'),cells=[...$('pvJoin').querySelectorAll('i')];
const clean=q=>{const l=/#([a-z]{4})\b/i.exec(q);return[...(l?l[1]:q).toUpperCase()].filter(c=>CODE.includes(c)).join('').slice(0,4)};
const cellsShow=()=>{const q=clean(box.value);cells.forEach((c,i)=>{text(c,q[i]||'');c.className=i===Math.min(3,q.length)?'at':''})};
function joinPage(q=''){box.value=q;box.readOnly=false;text($('pvJoinS'),'');cellsShow();go('pvJoin','pvCode')}
function join(q){joinPage(q);box.readOnly=true;code=q;text($('pvJoinS'),'Looking for room '+q+'.');online({code:q})}
box.oninput=()=>{const raw=box.value,q=clean(raw);if(raw.toUpperCase()!==q)box.value=q;cellsShow();text($('pvJoinS'),/^[a-z]*[ilou][a-z]*$/i.test(raw)?'Codes never use I, L, O or U.':'');if(q.length===4&&!box.readOnly)join(q)};
on('pvJoinBack',leave);
const fromLink=()=>{if(/^#G/.test(location.hash)&&!race){const g=readGhost(location.hash.slice(2));if(g&&g!=='old'){turns=null;ghost=g;const p=$('pvSwap'),n=nameOf(g.name);text(p.children[0],n+' dares you');text(p.children[1],'Race their ghost on the same track. It swims exactly the way they did, and two bots join in.');text($('pvGoNow'),'Race the ghost');return go('pvSwap','pvGoNow')}return note('That link does not work',g==='old'?'It was made with another version of the game. Ask your friend to load the page again and send a new one.':'Part of it may be missing. Ask your friend to send it again.',[BOTS,BACK])}
 const q=clean(location.hash.slice(1));if(/^#[a-z]{4}$/i.test(location.hash)&&q.length===4&&!race&&q!==code)server?join(q):fail('off')};
addEventListener('hashchange',fromLink);

/* ---------- the room before a race ---------- */
const places=[0,1,2,3].map(()=>mk('<li><i></i><b></b><span></span></li>',$('pvP')));
function lobby(){const m=me(),host=m&&m.host,here=$('pvRoom').hidden,people4=room.players.filter(q=>!q.bot).length,bots=room.players.length-people4,late=room.players.find(q=>!q.bot&&!q.host&&!q.ready),alone=room.players.length<2;
 if(host&&making){making=false;return setBots(4-people4,mem.level)} /* a new room starts full of bots, friends take their places */
 if(again){again=false;if(host&&!late&&!alone)return link.send({t:'start'})}
 if(location.hash!=='#'+code)history.replaceState(null,'','#'+code);
 text($('pvC'),code);$('pvC').setAttribute('aria-label','Room code '+[...code].join(' '));
 places.forEach((e,i)=>{const q=room.players.find(q=>q.slot===i);e.className=q?'':'none';e.children[0].style.color=CSSCOLORS[i];text(e.children[1],q?nameOf(q.name):'Empty');
  text(e.children[2],!q?'':q.bot?'Bot, '+q.bot:q.id===link.id?'You, '+(q.host?'host':q.ready?'ready':'not ready'):q.host?'Host':q.ready?'Ready':'Not ready')});
 mark('pvRN',bots);for(const b of $('pvRN').querySelectorAll('button'))b.hidden=+b.dataset.v>4-people4;mark('pvRL',room.level||mem.level);$('pvHost').hidden=!host;$('pvStart').hidden=!host;$('pvReady').hidden=!!host;
 const why=host?late?'Waiting for '+nameOf(late.name)+' to press Ready.':alone?'Add a bot, or wait for a friend to join.':people4<2&&bots?'Start now, or wait. Friends take the place of bots.':'':m&&m.ready?'You are ready. The host starts the race.':'Press Ready when you want to race.';
 text($('pvWhy'),why);$('pvStart').setAttribute('aria-disabled',!!(late||alone));$('pvReady').setAttribute('aria-pressed',!!(m&&m.ready));text($('pvReady'),m&&m.ready?'Not ready':'Ready');
 if(here){$('pvLink').hidden=true;text($('pvCopy'),'Copy link');go('pvRoom',host?people4<2?'pvCopy':'pvStart':'pvReady')}}
const setBots=(n,l)=>link.send({t:'bots',n,level:l});
$('pvRN').onclick=e=>{const q=e.target.dataset.v;if(q)setBots(+q,room.level||mem.level)};
$('pvRL').onclick=e=>{const q=e.target.dataset.v;if(q){mem.level=q;save();showBots();setBots(room.players.filter(p=>p.bot).length,q)}};
on('pvStart',()=>{if($('pvStart').getAttribute('aria-disabled')!=='true'){Game.audio();link.send({t:'start'})}});
on('pvReady',()=>{Game.audio();const m=me();if(m)link.send({t:'ready',on:!m.ready})});on('pvLeave',leave);
on('pvCopy',async()=>{const url=location.href.split('#')[0]+'#'+code,b=$('pvCopy');let ok=false;try{await navigator.clipboard.writeText(url);ok=true}catch(e){const a=mk('<textarea readonly></textarea>');a.value=url;a.select();try{ok=document.execCommand('copy')}catch(x){}a.remove();b.focus()}
 text(b,ok?'Link copied':'Copy link');$('pvLink').hidden=ok;text($('pvLink'),ok?'':url);if(ok)setTimeout(()=>text(b,'Copy link'),2500)});

/* ---------- race HUD ---------- */
const hudBox=$('hud'),track=mk('<div id="pvTrack" aria-hidden="true"><em></em></div>',hudBox),lines=mk('<div id="pvLines" role="log" aria-live="polite"></div>',hudBox),count=mk('<div id="pvCount" aria-live="assertive"><b></b><p></p></div>',hudBox);
/* item pictures, drawn here so nothing has to load */
const ART={mucus:'<path d="M12 9c5-5 15-5 19 0 5 1 6 9 2 12l-1 9c0 4-5 4-5 0l-1-6-3 0-1 11c0 4-6 4-6 0l-1-10-2-1-1 6c0 4-5 4-5 0l0-9c-5-4-2-12 5-12z"/>',acid:'<path d="M11 30a7 7 0 0 1-1-14 9 9 0 0 1 16-5 7 7 0 0 1 8 6 7 7 0 0 1-2 13z"/><circle cx="14" cy="36" r="2.2"/><circle cx="22" cy="38" r="1.6"/><circle cx="29" cy="35.500" r="2.400"/>',scent:'<circle cx="22" cy="22" r="7"/><circle cx="22" cy="7" r="2.600"/><circle cx="22" cy="37" r="2.600"/><circle cx="7" cy="22" r="2.600"/><circle cx="37" cy="22" r="2.600"/><circle cx="11.500" cy="11.500" r="2"/><circle cx="32.500" cy="32.500" r="2"/><circle cx="32.500" cy="11.500" r="2"/><circle cx="11.500" cy="32.500" r="2"/>'},pic=k=>`<svg class="${k}" viewBox="0 0 44 44" aria-hidden="true">${ART[k]}</svg>`;
const toss=mk('<button id="pvThrow" tabindex="-1" hidden><i><b></b></i><span></span><small>E</small></button>',hudBox),reel=toss.querySelector('b'),charge=mk('<div class="line" id="pvCharge"><b></b></div>',$('mid'));
const dots=[0,1,2,3].map(()=>mk('<i hidden></i>',track));let countT=0;
const act=k=>{const a=ui.actions;if(a&&a[k])a[k]()};
/* pointerdown so a second thumb works while the first one steers; plain clicks cover screen readers */
toss.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();act('throwItem')});toss.addEventListener('click',e=>{if(!e.detail)act('throwItem')});toss.addEventListener('contextmenu',e=>e.preventDefault());
$('go').addEventListener('pointerdown',()=>{if(race&&hudBox.classList.contains('hunt')&&!hudBox.classList.contains('eggs'))act('lunge')});
function hudOn(){hudBox.classList.add('racing');hudBox.classList.remove('hunt','eggs');lines.textContent='';toss.hidden=true;text($('tail'),'');text($('alive'),'');for(const d of dots)d.hidden=true;text(count.firstChild,'');text(count.lastChild,'Reach the egg first');count.className='on'}
function hudOff(){hudBox.classList.remove('racing','hunt','eggs');lines.textContent='';toss.hidden=true;count.className='';clearTimeout(countT);text($('tail'),'');$('tail').style.color='';text($('alive'),'');Game.label('Sprint')}
/* pictures race past and slow down onto the one you got */
function spin(k){const l=Object.keys(ART),n=l.indexOf(k),N=12;reel.innerHTML=[...Array(N+1)].map((_,i)=>pic(l[(n+N-i)%3])).reverse().join('');toss.hidden=false;toss.className='spin';text(toss.children[1],'');
 const still=matchMedia('(prefers-reduced-motion:reduce)').matches;if(reel.animate&&!still)reel.animate([{transform:`translateY(-${N*40}px)`},{transform:'translateY(0)'}],{duration:1250,easing:'cubic-bezier(.16,.62,.3,1)'})}
function line(q){const old=[...lines.children].find(e=>e.textContent===q);if(old)old.remove();const e=mk('<p></p>',lines);e.textContent=q;while(lines.children.length>2)lines.firstChild.remove();setTimeout(()=>e.remove(),4200)}
const GOT={mucus:'You have mucus. It slows whoever it hits.',acid:'You have acid. It leaves a burning cloud.',scent:'You have scent. Hunters chase whoever you tag.'};
const DIED={acid:'The acid got you',strand:'The web got you',cell:'You were eaten',tail:'It caught you',fork:'Wrong tunnel',bite:'You were bitten'};
/* race.js tells a moment as kind, a, b. What a and b mean is written next to each line */
function say(kind,a,b){if(a&&typeof a==='object'){b=a.name;a=a.kind||a.why||a.n||a.name}
 if(kind==='count'){clearTimeout(countT);text(count.firstChild,a>0?''+a:'Swim');text(count.lastChild,a>0?'Reach the egg first':'');count.className='on';if(!(a>0))countT=setTimeout(()=>count.className='',900);return}
 if(kind==='spin')return spin(a);if(kind==='item'){reel.innerHTML=pic(a);toss.classList.remove('spin');if(toss.animate)toss.animate([{transform:'scale(1.22)'},{transform:'scale(1)'}],{duration:260,easing:'ease-out'})}
 const who=typeof b==='string'&&b||'',by=who?', thanks to '+who:'',q={
  item:()=>GOT[a],incoming:()=>(who||thrower||'Someone')+' threw '+a+' at you',
  hit:()=>a==='acid'?'The acid burns. Get out of it.':'Mucus hit you. You are slow for a moment.',
  landed:()=>a==='bite'?'You bit '+who:'Your '+a+' hit '+who,
  tagged:()=>'Hunters can smell you. Hide in the swarm.',clean:()=>'The scent is gone',
  hunter:()=>(a==='bite'&&who?who+' bit you':(DIED[a]||'You died')+by)+'. Now you hunt.',
  reborn:()=>'You are racing again',bitten:()=>(a||'A hunter')+' bit you',layer:()=>a,
  egg:()=>hudBox.classList.contains('hunt')?'They reached the egg. Tap to bite.':'You reached the egg. Tap fast.',
  winner:()=>b===true?'You won':a?a+' won':'',
  lost:()=>'They all got past. You dig ahead.',back:()=>'You are ahead of them again'}[kind],t=q&&q();if(t)line(t)}
function hud(h){if(!race)return;const hunt=h.state==='hunt',egg=!!h.egg,mine=h.players.find(p=>p.you)||{s:0};
 hudBox.classList.toggle('hunt',hunt);hudBox.classList.toggle('eggs',egg);text($('alive'),hunt?'Hunting':(ORD[h.place]||h.place)+' of '+h.total);
 dots.forEach((e,i)=>{const p=h.players.find(p=>p.slot===i);e.hidden=!p||p.state==='gone';if(e.hidden)return;e.className=(p.state==='hunt'?'hunter':'')+(p.you?' you':'');e.style.color=CSSCOLORS[i];e.style.bottom=Math.min(1,Math.max(0,p.s/EGG))*100+'%'});
 const show=!!(h.item||h.spin)&&!hunt;if(toss.hidden===show)toss.hidden=!show;if(show){toss.setAttribute('aria-label',h.item?'Throw '+h.item:'Picking an item');text(toss.children[1],h.item?'Throw':'');toss.className=h.item||'spin';if(h.item&&!reel.firstChild)reel.innerHTML=pic(h.item)}
 const c=hunt?egg?h.gnaw||0:h.lunge||0:0;charge.firstChild.style.width=c*100+'%';hudBox.style.setProperty('--left',1-c);
 const T=$('tail'),warn=hunt||egg||h.state==='over'?'':h.behind<14?'Right behind you':h.tagged||mine.tagged?'They smell you':h.warn||'';T.style.color=warn&&warn!=='Hidden'?'#ff9d92':'';
 text(T,h.state==='over'?'':hunt?egg?'Tap to bite the leader':c>=1?'Bite a racer to swap places':'Catch your breath':egg?'':warn?warn:mine.s<95&&h.hp>.02?Game.S.fine?'Arrow keys to steer, Space to sprint, E to throw':'Push your thumb to steer, hold Sprint':'')}

/* ---------- menu during a race: the race goes on behind it ---------- */
function menu(){if(!race||result)return;text($('pvMenuP'),'The race does not stop while you are here.');confirm(false);go('pvMenu','pvKeep')}
function confirm(q){$('pvM1').hidden=q;$('pvM2').hidden=!q;if(q){text($('pvMenuP'),solo?'This race will be over.':'A bot will swim on in your place.');$('pvNo').focus()}else if(!$('pvMenu').hidden){text($('pvMenuP'),'The race does not stop while you are here.');$('pvKeep').focus()}}
function keep(){open('');if(Game.S.st==='dying'&&Game.S.cause==='win')hudBox.hidden=true;document.activeElement&&document.activeElement.blur()}
on('pvKeep',keep);on('pvNo',keep);on('pvMSet',()=>Game.show('set'));on('pvQuit',()=>confirm(true));on('pvYes',leave);

/* ---------- after a race ---------- */
function stopRace(){if(!race)return;const r=race;race=null;clearInterval(poll);try{r.stop&&r.stop()}finally{Game.quit();hudOff()}}
/* race.js plays its ending, then puts the game back to its menu state: that is the moment for the results. The time limit is only for safety */
function over(m){tape=race&&race.record?race.record(m):null;if(tape)tape.name=solo?racer():mem.name;result=m;lived='';if(!race)return ending();if(m.why==='egg'&&(shown()||!$('set').hidden))keep();clearInterval(poll);const t0=performance.now();poll=setInterval(()=>{if(Game.S.st==='menu'||performance.now()-t0>20000)done()},60)}
function done(){if(!race||!result)return;stopRace();Game.S.fade=1;if(!solo&&room.phase==='lobby'){result=null;lobby()}else ending()}
const deeds=q=>{q=q||{};const a=[];a.push(q.thrown?'Threw '+q.thrown+(q.landed?', '+q.landed+' hit':', none hit'):'Threw nothing');if(q.bites)a.push('bit '+times(q.bites));a.push(q.deaths?'died '+times(q.deaths):'never died');return a.join(', ')};
function ending(){if(film)return;const m=result,won=m.winner===link.id,h=$('pvEnd').querySelector('h1'),here=$('pvEnd').hidden,mine=me(),host=solo||mine&&mine.host;text(h,won?'You won':m.winner?nameFor(m.winner)+' won':'Nobody won');
 $('pvLife').hidden=!(won&&m.why==='egg')||!!lived;$('pvNext').hidden=!solo||!turns||!tape;$('pvSend').hidden=!solo||!tape;if(turns)text($('pvNext'),'Hand it over. Next racer');
 const duel=solo&&ghost&&m.order.includes('b1')?ahead()?'You beat the ghost of '+nameFor('b1')+'. ':'The ghost of '+nameFor('b1')+' was faster. ':'';text($('pvHowWon'),lived?lived:duel+(m.why==='egg'?won?'You broke into the egg first.':'They broke into the egg first.':m.why==='time'?'Time ran out. The furthest swimmer wins.':'Every racer died. The furthest swimmer wins.'));
 if(here){$('pvO').textContent='';m.order.forEach((id,i)=>{const e=mk('<li><em></em><i></i><b></b><span></span><small></small></li>',$('pvO'));e.dataset.id=id;e.children[0].textContent=ORD[i+1];e.children[1].style.color=CSSCOLORS[(people[id]||{}).slot]||'';e.children[2].textContent=nameFor(id)+(solo&&ghost&&id==='b1'?' (ghost)':'');e.children[3].textContent=id===link.id?'You':'';e.children[4].textContent=deeds(m.stats&&m.stats[id])})}
 $('pvE').hidden=solo;const set=mine&&mine.ready,late=room&&room.players.find(q=>!q.bot&&!q.host&&!q.ready);text($('pvEndP'),solo?'':!host?set?'You are in. The host starts the race.':'The host starts the next race.':late?nameFor(late.id)+' is not ready yet.':'');text($('pvAgain'),host||!set?'Race again':'Waiting for the host');$('pvAgain').setAttribute('aria-disabled',!host&&!!set);
 if(dead){$('pvAgain').hidden=$('pvChange').hidden=$('pvE').hidden=true;text($('pvEndP'),'The connection was lost.')}
 else $('pvAgain').hidden=false;$('pvChange').hidden=!host;
 if(here)go('pvEnd',dead?'pvEndOut':turns&&tape?'pvNext':'pvAgain')}
function emote(id,i){const e=[...$('pvO').children].find(q=>q.dataset.id===id);if(!e||!EMOTES[i])return;const b=e.children[3];text(b,EMOTES[i]);text($('pvHear'),nameFor(id)+' says '+EMOTES[i]);clearTimeout(e.t);e.t=setTimeout(()=>text(b,link&&id===link.id?'You':''),5000)}
$('pvE').onclick=e=>{const i=e.target.dataset.i;if(i)link.send({t:'emote',i:+i})};
on('pvAgain',()=>{if(solo)return ghost||turns?solorace(ghost?ghost.level:mem.level):raceBots();again=!!(me()&&me().host);link.send({t:'again'})});
on('pvLife',()=>{film=true;Game.life(q=>{film=false;lived=q;ending()})});
on('pvChange',()=>{if(solo){ghost=turns=null;drop();go('pvBots','pvGo')}else link.send({t:'again'})});on('pvEndOut',leave);

const ui={hud,say,menu,actions:{}};
$('pvMake').hidden=$('pvJoinB').hidden=!server; /* no dead ends: rooms show up once there is a server */
const b=$('pvpBtn');b.hidden=false;b.onclick=home;fromLink();
return ui}

if(typeof initUI==='function')initUI({Game,connect,offline,startRace});
};
if(window.Game)begin();else addEventListener('gameready',begin,{once:true})})();
