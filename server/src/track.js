/* Copy of ../../track.js, made by sync.mjs. Do not edit here. */
/* The race track, the same on every player's screen because it grows from one shared seed. Pure code: runs in the browser, on the server and in tests. */
export const LEN=[390,390,490,390,270,440,60],RAD=[16,15,22,14.5,17,12,25],START=LEN.map((_,i)=>LEN.slice(0,i).reduce((a,b)=>a+b,0));
export const EGG=START[6]+58,STOP=EGG-14-1.6,FORK=START[4]+215;
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ss=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)},mix=(a,b,k)=>a+(b-a)*k;
/* wall radius at distance s */
export const radius=s=>{let r=RAD[0];for(let i=1;i<7;i++)r=mix(r,RAD[i],ss(START[i]-28,START[i]+22,s));return r};
/* furthest a swimmer can be from the middle */
export const reach=s=>Math.max(1.5,radius(s)*.84-.6);
export const layer=s=>{let i=0;while(i<6&&s>=START[i+1])i++;return i};
export const random=seed=>{let h=seed|0;return()=>{h=h+0x6D2B79F5|0;let q=Math.imul(h^h>>>15,1|h);q=q+Math.imul(q^q>>>7,61|q)^q;return((q^q>>>14)>>>0)/4294967296}};
/* s: distance along the tunnel, x and y: offset from its middle */
export function makeTrack(seed){const R=random(seed),rnd=(a,b)=>a+R()*(b-a),spot=(s,k)=>{const a=R()*6.283,r=Math.sqrt(R())*radius(s)*k;return{s,x:Math.cos(a)*r,y:Math.sin(a)*r}};
 const T={seed,side:R()<.5?-1:1,acid:[],strand:[],cell:[],food:[],caps:[]},cell=(s,r)=>T.cell.push({...spot(s,.7),r:r||rnd(2,3),q:rnd(0,50),m:.2,f:0,go:0,w:s>START[2]+60&&R()<.5?1:0});
 for(let s=80;s<START[1];s+=rnd(10,15))T.acid.push({...spot(s,.85),r:rnd(3.4,5.5),q:rnd(0,50)});
 for(let s=START[1]+30;s<START[2]-12;s+=rnd(25,33)){const n=3+(s>START[1]+180)+(R()<.35);for(let i=0;i<n;i++)T.strand.push({s:s+i*1.5,a:rnd(0,Math.PI),o:rnd(-10,10)})}
 cell(300);cell(START[1]+220);for(let s=START[2]+45;s<START[3]-10;s+=rnd(24,34))cell(s,rnd(2.6,4.2));for(let s=START[3]+50;s<START[4];s+=rnd(42,56))cell(s);for(let s=START[5]+50;s<START[6]-25;s+=rnd(48,62))cell(s,rnd(1.8,2.5));
 for(let s=40;s<START[6]-10;s+=rnd(30,44)){if(s>START[4]+20&&s<FORK+15)continue;T.food.push({...spot(s,.6),q:rnd(0,9)})}
 for(let i=0;i<13;i++){const k=i/12;T.food.push({s:FORK-95+i*8,x:T.side*7.5*ss(0,.6,k),y:Math.sin(i*.8)*1.5*(1-k),q:i})}
 /* item capsules: gates of three across the tunnel, so a leader can't take them all */
 for(let s=85;s<START[6]-60;s+=rnd(115,145)){if(s>FORK-60&&s<FORK+20)s=FORK+25;const a=R()*6.283,r=reach(s)*.62;for(let i=0;i<3;i++)T.caps.push({id:T.caps.length,s,x:Math.cos(a+i*2.094)*r,y:Math.sin(a+i*2.094)*r})}
 return T}
