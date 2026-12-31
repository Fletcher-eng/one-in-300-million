/* Room server. One Durable Object per room code holds up to 4 players and runs the referee (room.js).
   GET /            small ok JSON
   GET /new         websocket, makes a room with a free code
   GET /room/ABCD   websocket, joins that room. ?back=1 may open it again if it emptied a moment ago (everyone lost their connection)
   Internet addresses are never read, logged or passed on. */
import {DurableObject} from 'cloudflare:workers';
import {Room} from './room.js';
import {VERSION,CODE,SLOTS} from './rules.js';

const LIMIT={bytes:4096,batch:32,sockets:SLOTS+4,rate:150,burst:1200,sweep:90e3,quiet:180e3,hello:15e3};
const isSocket=q=>(q.headers.get('Upgrade')||'').toLowerCase()==='websocket';
const chance=()=>crypto.getRandomValues(new Uint32Array(1))[0]/2**32;

/* only browsers send Origin, so this stops other websites, not hand made programs. An entry without a port allows every port on this computer's own names */
function allowed(origin,list){if(!origin)return true;const all=String(list||'https://fletcher-eng.github.io,http://localhost,http://127.0.0.1').split(',').map(q=>q.trim().replace(/\/+$/,'')).filter(Boolean);
 return all.includes('*')||all.includes(origin)||all.some(q=>/^http:\/\/(localhost|127\.0\.0\.1)$/.test(q)&&origin.startsWith(q+':')&&/^\d+$/.test(origin.slice(q.length+1)))}

export default{async fetch(req,env){
 const url=new URL(req.url),path=url.pathname;
 if(req.method!=='GET')return new Response('Not allowed',{status:405});
 if(path==='/')return Response.json({ok:true,game:'One in 300 Million',version:VERSION},{headers:{'access-control-allow-origin':'*'}});
 const room=/^\/room\/([A-Za-z]{4})$/.exec(path);
 if(path!=='/new'&&!room)return new Response('Not found',{status:404});
 if(!isSocket(req))return new Response('Websocket only',{status:426});
 if(!allowed(req.headers.get('Origin'),env.ALLOWED_ORIGINS))return new Response('This page may not use this server',{status:403});
 /* a new clean request, so nothing about the player goes further than here */
 const ask=(code,how)=>env.ROOMS.get(env.ROOMS.idFromName(code)).fetch('https://room/'+how+'/'+code,{headers:{Upgrade:'websocket'}});
 if(room)return ask(room[1].toUpperCase(),url.searchParams.get('back')==='1'?'back':'join');
 for(let i=0;i<6;i++){const code=Array.from({length:4},()=>CODE[Math.floor(chance()*CODE.length)]).join(''),r=await ask(code,'new');if(r.status!==409)return r}
 return new Response('Busy',{status:503})}};

/* Sleeping or awake? Both.
   Lobby and results: nothing happens for minutes, so the sockets use the hibernation API. Cloudflare may drop the object from memory and
   charges no duration. What the referee needs to go on is a small copy of the lobby attached to the open sockets.
   Race: positions change 12 times a second and the referee needs a clock, so a timer runs from start to end, which keeps the object in memory.
   That is about 90 seconds a race. When the race ends the timer stops and it may sleep again.
   An alarm every 90 s closes dead or idle rooms. It is the only thing written to storage, and it holds no player data. */
export class RaceRoom extends DurableObject{
 constructor(ctx,env){super(ctx,env);this.timer=null;this.rates=new Map();this.saved='';
  ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('k','k'));
  this.room=new Room({now:()=>Date.now(),random:chance,send:(id,m)=>{const ws=this.socket(id);if(ws)ws.send(JSON.stringify(m))}});
  this.room.onReplace=id=>this.shut(this.socket(id),1000);
  /* awake again: read the lobby back from the newest copy */
  let best=null;for(const ws of ctx.getWebSockets()){const a=ws.deserializeAttachment();if(a&&a.room&&(!best||a.n>best.n))best=a}
  this.n=best?best.n:0;
  if(best){if(best.room.phase==='race')for(const ws of ctx.getWebSockets())this.shut(ws,1012);else{this.room.load(best.room);this.saved=JSON.stringify(best.room)}}}
 socket(id){return this.ctx.getWebSockets(id).find(ws=>ws.readyState===1)}
 open(){return this.ctx.getWebSockets().filter(ws=>ws.readyState===1)}
 shut(ws,code){if(ws)try{ws.close(code)}catch(e){}}

 async fetch(req){const[,how,code]=new URL(req.url).pathname.split('/'),open=this.open();
  if(how==='new'&&open.length)return new Response(null,{status:409});
  const[client,server]=Object.values(new WebSocketPair()),why=how==='join'&&this.room.empty?'badcode':open.length>=LIMIT.sockets?'full':'';
  if(why){server.accept();server.send(JSON.stringify({t:'no',why}));server.close(1000)}
  else{if(this.room.empty)this.room.code=code;const id=this.room.nextId();this.ctx.acceptWebSocket(server,[id]);server.serializeAttachment({id,at:Date.now(),n:0});this.settle();
   if(!open.length||await this.ctx.storage.getAlarm()===null)await this.ctx.storage.setAlarm(Date.now()+LIMIT.sweep)}
  return new Response(null,{status:101,webSocket:client})}

 webSocketMessage(ws,data){const a=ws.deserializeAttachment();if(!a)return this.shut(ws,1008);const now=Date.now();
  if(typeof data!=='string'||data.length>LIMIT.bytes)return this.shut(ws,1009);
  if(data==='k')return ws.send('k');
  let m;try{m=JSON.parse(data)}catch(e){return this.shut(ws,1007)}
  const list=Array.isArray(m)?m.slice(0,LIMIT.batch):[m],r=this.rates.get(a.id)||{left:LIMIT.burst,at:now};
  r.left=Math.min(LIMIT.burst,r.left+(now-r.at)*LIMIT.rate/1000)-list.length;r.at=now;this.rates.set(a.id,r);if(r.left<0)return this.shut(ws,1008);
  for(const q of list){if(this.room.ps.has(a.id))this.room.message(a.id,q);else if(!this.room.join(a.id,q)){this.shut(ws,1000);break}}
  this.settle()}
 webSocketClose(ws){this.gone(ws)}
 webSocketError(ws){this.gone(ws)}
 gone(ws){const a=ws.deserializeAttachment();this.shut(ws,1000);if(!a)return;this.rates.delete(a.id);this.room.leave(a.id);this.settle()}

 /* after every event: timer on only in a race, otherwise keep the copy on the sockets fresh */
 settle(){const race=this.room.phase==='race'&&!this.room.empty;
  if(race&&!this.timer)this.timer=setInterval(()=>{this.room.tick();this.settle()},200);
  if(!race&&this.timer){clearInterval(this.timer);this.timer=null}
  if(race){this.saved='';return}
  const room=this.room.save(),text=JSON.stringify(room);if(text===this.saved)return;this.saved=text;this.n++;
  for(const ws of this.open()){const a=ws.deserializeAttachment();ws.serializeAttachment({id:a.id,at:Date.now(),n:this.n,room})}}

 async alarm(){const now=Date.now(),open=this.open();if(!open.length)return this.ctx.storage.deleteAll();
  if(this.room.phase!=='race'||this.room.empty)for(const ws of open){const a=ws.deserializeAttachment()||{at:0},k=this.ctx.getWebSocketAutoResponseTimestamp(ws),in_=this.room.ps.has(a.id);
   if(this.room.idle()||!in_&&now-a.at>LIMIT.hello||now-Math.max(a.at,k?+k:0)>LIMIT.quiet){this.shut(ws,1001);if(in_)this.gone(ws)}}
  await this.ctx.storage.setAlarm(now+LIMIT.sweep)}
}
