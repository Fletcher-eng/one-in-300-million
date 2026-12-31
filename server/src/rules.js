/* Copy of ../../rules.js, made by sync.mjs. Do not edit here. */
/* Numbers and helpers every part of PvP shares. Change balance here only. */
export const VERSION=1,SLOTS=4;
export const SPEED={base:23.5,sprint:35,throatDrag:3.2,eggRush:18,follow:22,followStart:-38,catchUp:.03};
/* the thing behind you moves on the race clock, so it is in the same place for everyone. t: seconds since the start */
export const followAt=t=>SPEED.followStart+SPEED.follow*Math.max(0,t);
/* gentle help: up to 3% faster when far behind the leader. No help ever slows a leader */
export const pace=behind=>1+SPEED.catchUp*Math.min(1,Math.max(0,behind-12)/70);
export const ITEMS={
 mucus:{name:'Mucus bomb',hint:'Slows whoever it lands on',flight:.9,radius:4.4,slow:1.8,power:.5},
 acid:{name:'Acid cloud',hint:'Leaves a burning cloud on the track',flight:.7,radius:4.2,life:8,burn:.30,ahead:34,safe:1.2},
 scent:{name:'Scent tag',hint:'Hunters go for the player you tag',flight:.6,life:7,shake:1.3,anger:1.5}};
/* chance of each item by race place (0 leader, 1 last): leaders get traps, stragglers get the scent */
export const odds=k=>({mucus:.45,acid:.45-.3*k,scent:.10+.3*k});
export const rollItem=(k,r)=>{const o=odds(k),t=o.mucus+o.acid+o.scent;r*=t;return r<o.mucus?'mucus':r<o.mucus+o.acid?'acid':'scent'};
export const HUNTER={ahead:62,drift:16,lunge:40,lungeTime:.55,cooldown:2.4,range:3.1,bite:.40,lost:26,burrow:1.6,reborn:.6,safe:2.5,eggTaps:16,eggBite:.10};
export const EGGFIGHT={tap:.04,decay:.06,decayGrow:.05,slots:[-3.9,-1.3,1.3,3.9]};
/* heal: health a second while swimming */
export const RACE={heal:.015,countdown:4,limit:200,stateHz:12,idle:10,lobbyIdle:600};
export const COLORS=[[.45,.74,1],[1,.42,.36],[.62,.92,.40],[1,.78,.30]],CSSCOLORS=['#7fc3ff','#ff8074','#a5ea70','#ffcc58'];
/* players pick from these words, so nobody can type anything rude or private */
export const FIRST=['Turbo','Wobbly','Sneaky','Mighty','Soggy','Speedy','Grumpy','Lucky','Dizzy','Brave','Sleepy','Spicy','Fuzzy','Jolly','Silent','Cosmic'],LAST=['Noodle','Tadpole','Pickle','Rocket','Wiggler','Biscuit','Comet','Bean','Torpedo','Goblin','Muffin','Eel','Nugget','Wizard','Turnip','Legend'];
export const nameOf=n=>FIRST[n[0]&15]+' '+LAST[n[1]&15];
export const CODE='ABCDEFGHJKMNPQRSTVWXYZ';
export const EMOTES=['Good race','Oops','Ha ha','Nice throw','Rematch'];
