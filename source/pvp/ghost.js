/* A swim small enough to fit in a link: two bytes a step for the path sideways, one for the distance, twice a second */
import {VERSION} from './rules.js';
import {STOP} from './track.js';
export const GHOST_LEVELS=['easy','normal','hard'],GHOST_ENDS=['egg','cut','acid','strand','cell','tail','fork','bite'],GHOST_STEP=.5;
const ghB=v=>Math.max(0,Math.min(255,Math.round(v))),gh16=v=>{v=Math.max(0,Math.min(65535,Math.round(v)));return[v>>8,v&255]};
/* g: {name,level,seed,end,egg,done,path:[[s,x,y]..]} */
export function packGhost(g){const o=[VERSION,g.name[0]<<4|g.name[1],GHOST_LEVELS.indexOf(g.level),GHOST_ENDS.indexOf(g.end),...gh16(g.seed>>>16),...gh16(g.seed&65535),...gh16((g.egg||0)*20),...gh16(g.done*20)];
 let s=0;for(const p of g.path.slice(0,420)){const d=ghB((p[0]-s)*6);s+=d/6;o.push(d,ghB(p[1]*5+128),ghB(p[2]*5+128))}
 return btoa(String.fromCharCode(...o)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
/* a link can hold anything, so every value is checked. Gives a ghost, 'old' for another version, or null */
export function readGhost(t){try{if(typeof t!=='string'||t.length>1800||!/^[\w-]+$/.test(t))return null;const b=[...atob(t.replace(/-/g,'+').replace(/_/g,'/'))].map(c=>c.charCodeAt(0));if(b[0]!==VERSION)return'old';
 const n=(b.length-12)/3;if(n<4||n%1||!GHOST_LEVELS[b[2]]||!GHOST_ENDS[b[3]])return null;const w=i=>b[i]*256+b[i+1],g={name:[b[1]>>4,b[1]&15],level:GHOST_LEVELS[b[2]],end:GHOST_ENDS[b[3]],seed:(w(4)*65536+w(6))%2147483647,egg:w(8)/20,done:w(10)/20,path:[]};
 let s=0;for(let i=12;i<b.length;i+=3){s=Math.min(STOP,s+Math.min(b[i]/6,42));g.path.push([s,(b[i+1]-128)/5,(b[i+2]-128)/5])}
 if(g.end==='egg'&&!(g.egg>30&&g.done>g.egg+.4&&g.done<200))return null;return g}catch(e){return null}}
/* where the ghost is t seconds into the race */
export function ghostAt(g,t){const l=g.path,k=Math.max(0,t/GHOST_STEP),i=Math.min(l.length-1,k|0),a=l[i],b=l[Math.min(l.length-1,i+1)],f=Math.min(1,k-i),q=j=>a[j]+(b[j]-a[j])*f;return{s:q(0),x:q(1),y:q(2),v:(b[0]-a[0])/GHOST_STEP,over:k>=l.length-1}}
