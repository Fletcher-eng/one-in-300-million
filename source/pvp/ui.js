/* Every PvP screen: menus, lobby, race HUD, results. One export; everything else stays inside it. */
import {CSSCOLORS,FIRST,LAST,nameOf,CODE,EMOTES} from './rules.js';
import {EGG} from './track.js';
import {packGhost,readGhost} from './ghost.js';
export function initUI({Game,connect,offline,startRace}){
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
