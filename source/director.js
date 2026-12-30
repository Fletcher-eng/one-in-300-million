/* Stages one moment of a life: set, cast, prop, acting and camera. Returns {step(dt,p)} like the game expects */
L3.stage=(life,i,{last,CL,TR,calm})=>{
const {S,ACTS,PROPS,SETS,mix,cl,ss}=L3,[ag,raw]=life.ev[i],[spec,tx]=raw.split('|'),[pl,act0,pr]=spec.split('.'),mood=tx[0]==='!'?2:tx[0]==='-'?1:0,baby=ag<2;
S.traverse(o=>o.isSkinnedMesh&&o.skeleton.dispose());L3.clear();const g=new THREE.Group;S.add(g);const an=[],cast=[],add=f=>typeof f==='function'&&an.push(f);
add(SETS[pl](g,life.cols));if(pr&&PROPS[pr])add(PROPS[pr](g));
/* sharper acting than the plain spec, picked from what the moment is about */
const act=baby?'babysit':pr==='drums'?'drum':pr==='goose'?'point':pr==='mic'&&act0==='cheer'?'sing':pr==='book'&&act0==='wave'?'read':pl==='bed'&&act0==='fall'?'sleep':/crayon|biscuit/.test(tx)?'eat':/alarm/.test(tx)?'panic':/Won gold|star\. |medal|Sold the company/.test(tx)?'proud':/helmet to school|big coat/.test(tx)?'proud':act0;
const who=(look,age,job,x,y,z,ry,a,md,off)=>{const p=L3.person(look,age,job);p.root.position.set(x,y,z);p.root.rotation.y=ry;g.add(p.root);const f=ACTS[a]||ACTS.idle;f(p,off,{mood:md});p.snap&&p.snap();cast.push([p,f,md,off]);return p};
const solo=!pr||pr==='drums'||pr==='bench',bed=pl==='bed'&&(act==='sleep'||act==='sit'),sofa=pl==='home'&&act==='sit',me=Object.assign({},life.me,{moustache:/moustache/.test(tx),cast:/Broke an arm/.test(tx)});
let x=solo?0:-.3,y=0,z=0,ry=solo?-.12:.25;if(bed){x=pr?-.3:0;y=act==='sleep'?.5:.05;z=act==='sleep'?-1.15:-.78;if(act==='sleep')ry=0}const lie=act==='fall'||act==='sleep';if(act==='fall'){x=0;z=.25;ry=0}const lift=pl==='lake'?.06:0;y+=lift;if(sofa)z=-.95;if(last){x=.12;z=-1.62;y=-.03}
const lead=who(me,ag,life.job,x,y,z,ry,last?'sit':act,mood,0);
const fam=/home|park|lake|wedding|nursery/.test(pl)&&ag>=life.wed;
if(fam&&life.mate){const a=last?'sit':act==='fall'||act==='sleep'||act==='cry'||act==='point'?'laugh':act==='sad'?'idle':sofa?'wave':act;who(life.mateLook,Math.max(18,ag-1),'',last?-.62:lie?-.75:-1.0,last?-.03:lift,last?-1.62:lie?-.75:-.28,last?.12:.35,a,mood===1?0:mood,.7)}
if(fam&&life.kid&&!last&&ag>=life.wed+4){const ka=ag-life.wed-4,gk=ag>66,a=gk?7:Math.max(1,ka);who(life.kidLook,a,'',lie?.8:solo?.85:-1.3,lift,lie?-.7:solo?.25:.45,solo?-.35:.4,a<2?'babysit':/taller/.test(tx)?'proud':'cheer',0,1.4)}
if(life.dog&&PROPS.dog&&ag>life.wed&&ag<life.wed+45&&pr!=='dog'&&!last&&/home|park|street/.test(pl)){const d=new THREE.Group;d.position.set(solo&&!life.kid?0:-1.85,0,solo?.1:.15);g.add(d);add(PROPS.dog(d))}
if(act==='juggle'&&PROPS.balls){const f=PROPS.balls(lead.root);an.push(t=>f(t,lead))}
let ghost,gg;if(last&&PROPS.ghost){gg=new THREE.Group;gg.position.set(.02,.62,-1.3);gg.scale.setScalar(.72);gg.visible=false;g.add(gg);ghost=PROPS.ghost(gg)}
const bits=last?Array.from({length:44},(_,k)=>L3.shape(g,'box',['#e8463c','#ffd93b','#4a7fe0','#ff7ab8','#8bd450'][k%5],0,-9,0,.05,.012,.03)):[];
const sd=i%2?1:-1,ox=last?-.2:solo?0:.26;let t=0;
return{three:1,step(dt,p){t+=dt;for(const[w,f,md,o]of cast){f(w,t+o,{mood:md});w.step&&w.step(dt)}for(const f of an)f(t);
 if(ghost){const k=t-2.4;gg.visible=k>0;if(k>0)ghost(k);bits.forEach((b,j)=>{if(k<0)return;b.position.set(-2+L3.hs(j)*4,4.4-((k*.9+L3.hs(j+50)*4.4)%4.8),-1.5+L3.hs(j+9)*2);b.rotation.set(k*4+j,k*3+j,j)})}
 const as=innerWidth/innerHeight,tall=as<.85,close=baby?.62:ag<8?.8:last?.86:1,d=(tall?9.6+(.5-as)*7:5.9)*close*mix(1.08,.94,ss(0,CL,t)),whip=calm?0:1,th=sd*mix(.32,-.10,ss(0,CL+.4,t))+Math.pow(cl(1-t/TR),2)*-1.0*sd*whip+(last?0:Math.pow(cl((p-CL+TR)/TR),2)*1.1*sd*whip),c=L3.cam;
 c.aspect=as;c.fov=32;c.position.set(ox+Math.sin(th)*d,1.5*Math.sqrt(close)+.2*Math.sin(t*.8),Math.cos(th)*d-.2+(last?-1.2:0));c.lookAt(ox,(tall?.55:.66)*close+(last?Math.max(0,t-2.8)*.10:0),last?-1.4:-.2);c.updateProjectionMatrix()}}};
/* load models a little at a time so the swim never stutters, then say we are ready */
L3.begin=async()=>{for(const n of Object.keys(GLB)){await L3.load([n]);await new Promise(r=>setTimeout(r,120))}L3.ready=1;return 1};
