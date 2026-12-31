/* The connection. connect() talks to the room server, offline() runs the same referee inside the page.
   Both give a link: send(msg), on(type,fn) (returns a function that stops it), id, now(), lag (round trip in ms), close().
   Events next to the room messages: {t:'open'} once connected, {t:'lost',why} once when it is over for good (never after close() or a 'no'). */
import {VERSION,CODE} from './rules.js';
import {Room} from './room.js';
const ntClock=()=>performance.now(),ntHidden=()=>typeof document!=='undefined'&&document.hidden;

function ntEvents(){const map=new Map();return{
 on(type,fn){if(!map.has(type))map.set(type,new Set());map.get(type).add(fn);return()=>map.get(type).delete(fn)},
 /* one broken listener must not stop the others, but its error still shows */
 emit(m){for(const k of[m.t,'*'])for(const fn of[...(map.get(k)||[])])try{fn(m)}catch(e){setTimeout(()=>{throw e})}}}}

export function connect({code='',create=false,name,server,socket=globalThis.WebSocket}){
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
export function offline({name,bots=3,level='normal',seed,ghost,clock=ntClock,timer=true}){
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
