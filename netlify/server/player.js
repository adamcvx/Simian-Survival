import {canGrip,barkRadius,resolveTrunk} from '../../bark.js'
import {catchLimb,traverse} from '../../boughs.js'
import {nearestLip,woodFloor} from '../../wood.js'
import {journal} from '../../knowledge.js'
import {Vector3 as V} from '@babylonjs/core/Maths/math.vector.js'
import {grow} from '../../growth.js'
import {ground,edge,biome} from '../../world.js'
import {aimLeap,catchEdge,onBranch} from '../../climbing.js'
import {swing,release} from '../../swing.js'
import {actionBar} from '../../skills.js'
export function body(){return {root:{scaling:{setAll(){}},getChildMeshes:()=>[]},tail:[],grips:[]}}
export const cast=[
 {name:'Capuchin',scale:.038,walk:3.3,run:6.7,jump:7.9,climb:2.35},
 {name:'Silverback gorilla',scale:.074,walk:2.8,run:5.8,jump:6.1,climb:2.4},
 {name:'Orangutan',scale:.061,walk:2.9,run:5.4,jump:7,climb:3.6},
 {name:'Chimpanzee',scale:.052,walk:3.2,run:6.25,jump:7.45,climb:3.2}
]
const {sin,cos,atan2,hypot,abs,min,max}=Math
const clamp=(x,a,b)=>max(a,min(x,b))

export function spawn(shared,trees,start,save,slot,predicting=false,scenario=null){
 const p=V.Zero(), keys=new Set()
 let hero,id,yaw=0,pitch=.21,zoom=5,facing=0,vy=0,air=false,climb=null,angle=0,winded=false
let energy=100,food=86,clock=0,speed=0,mood='Idle',picked=0,leap=0,dx=0,dz=0
let path=null,vertical=0,hang=null,travel=0,catching=false,launchTree=null,perch=null
const actions=actionBar()
let health=100,water=100,rushUntil=0,senseUntil=0,notice='',noticeUntil=0
let poison=0
const book=journal(save.book,flash)
const inventory=shared.hands(p,(kind,value)=>{
 mission?.eat(kind)
 if(kind==='water'){
  water=min(100,water+10);book.consume(kind)
  return
 }
 if(scenario&&kind!=='poo')health=min(100,health+scenario.mealHealing)
 food=min(100,food+value)
 if(kind==='fig'){picked++;energy=min(100,energy+17)}
 if(kind==='poo'){poison=12;flash('Sick · Poisoned for 12 seconds')}
 else {book.consume(kind);book.event(Date.now(),1)}
})
const actor={online:true,p,hand:inventory,get d(){return hero},get yaw(){return facing},get tree(){return air||climb||hang||perch},
 get sheltered(){return !!(perch||hang||climb)&&p.y-ground(p.x,p.z)>1.7},
 get health(){return health},hurt(amount){health=max(0,health-amount);flash('Hit · −'+amount+' health')}}

 const mission=scenario?scenario.create(save[scenario.key],actor,n=>book.state.points+=n,flash,trees):null
 const look=save.look||[0,0,0]
 const models=cast.map((c,i)=>({...c,...body(),age:save.ages?.[i]||0}))
 clock=start;id=save.id||0;hero=models[id];grow(hero,0)
 if(save.pos){
  p.set(save.pos[0],ground(...save.pos),save.pos[1])
  ;[health,food,water,energy,poison]=save.stats
  actions.timers.splice(0,5,...save.remaining.map(t=>start+t))
 }else{
  const r=Math.sqrt(slot%128)*.58
  p.set(r*sin(slot*2.4),0,r*cos(slot*2.4));p.y=ground(p.x,p.z)
 }
 function flash(text){
 notice=text;noticeUntil=clock+1.45
}
function useSkill(i){
 if(!book.has(i))return flash('Open the Skill Book with B to learn this skill')

 const result=actions.activate(i,clock,energy,()=>{
  if(i<=1){
   if(air||hang||climb||leap>0)return 'Start from solid ground'
   const f=held('KeyW')-held('KeyS'),r=held('KeyD')-held('KeyA')
   const dir=yaw+(f||r?atan2(r,f):0)
   const power=hero.run*(i===0?1.85:1.28)
   dx=sin(dir)*power;dz=cos(dir)*power
   leap=i===0?.29:.52
   if(i===1){
    launchTree=perch;perch=null;air=true;vy=hero.jump*1.26;catching=true
   }
  }else if(i===2)rushUntil=clock+6
  else if(i===3)senseUntil=clock+10
  else{
   if(air||climb||hang)return 'Find a place to stand'
   if(food<5)return 'Need 5 food'
   food-=5;inventory.poop(facing)
  }
 })
 if(typeof result==='string')flash(result)
 else energy-=result
}

 function survival(dt,moving){
 inventory.step(dt,clock,!!(hang||climb||air))
 if(poison>0){
  health=max(0,health-min(dt,poison)*1.5)
  poison=max(0,poison-dt)
 }
 water=max(0,water-dt*(moving?.16:.08)*(book.has(7)?.8:1))
 if(!water||!food)health=max(0,health-dt*2)
 if(health<=0){
  mission?.fallen()
  inventory.reset();poison=0
  p.setAll(0);path=null;climb=perch=hang=launchTree=null;air=catching=false
  dx=dz=vy=leap=0;food=water=75;health=energy=100
  flash('Exhausted · Back at the grove')
 }
}

 function nearest(){
 return trees.find(t=>canGrip(t,p,hero.scale))
}
const gripRadius=()=>.83+hero.scale*10
function reach(){
 catching=true
 if(!launchTree)return
 const aim=aimLeap(trees,p,hero,launchTree,dx,dz,vy)
 if(aim){dx=aim.vx;dz=aim.vz;leap=aim.time+.1}
}
function grip(){
 if(path&&climb){
  const t=climb,h=woodFloor(t,p.x-t.x,p.z-t.z,p.y+.24)
  path=climb=null;vy=dx=dz=0;catching=false
  if(p.y-h<=.27){perch=t;p.y=h;air=false}
  else{launchTree=t;air=true}
  return
 }
 if(climb||hang){
  launchTree=climb||hang.tree;climb=hang=null;air=true;vy=dx=dz=0;catching=false;return
 }
 if((air||perch)&&trees[0]?.wood&&!trees.legacy){
  const caught=catchLimb(trees,p,air?hero.scale*18+.22:.96)
  if(caught){
   climb=caught.t;path=caught.path;perch=hang=launchTree=null
   air=catching=false;vy=dx=dz=leap=0;angle=facing
   return
  }
 }
 if(air){reach();return}
 if(perch)return
 const t=nearest()
 if(!t)return
 climb=t;angle=atan2(p.x-t.x,p.z-t.z)
 for(const g of hero.grips)g.anchor=null
 vy=leap=dx=dz=travel=0;air=false;perch=null
}
function lowerToBranch(){
 if(!perch||hang||climb||air)return
 if(perch.wood){
  hang=nearestLip(perch,p,hero.scale,true)
  if(!hang)return flash('Move closer to a branch edge')
  facing=atan2(-hang.nx,-hang.nz)
  perch=null;dx=dz=vy=0
  return
 }
 const x=clamp(abs(p.x-perch.x),1.35,2.82)*Math.sign(p.x-perch.x||1)
 hang={tree:perch,x:perch.x+x,z:perch.z-.705,nx:0,nz:-1,pull:0,angle:0,spin:0}
 perch=null;dx=dz=vy=0
}
function jump(){
 if(air||energy<6)return
 launchTree=climb||hang?.tree||perch
 catching=keys.has('KeyE')
 const f=held('KeyW')-held('KeyS'),r=held('KeyD')-held('KeyA')
 const dir=f||r?yaw+atan2(r,f):hang?atan2(hang.nx,hang.nz):climb?angle:facing
 if(hang&&hang.swinging){
  const kick=release(hang,hero.scale)
  const boost=[1.28,.8,1.36,1.1][id]
  const push=hero.run*.62
  dx=sin(dir)*push+cos(facing)*kick.along*boost
  dz=cos(dir)*push-sin(facing)*kick.along*boost
  // Stay outside the branch line during a lateral release so the hands
  // can hook the next limb instead of landing inside its trunk.
  const lateral=abs(sin(dir-facing))>.8
  if(lateral){
   dx+=hang.nx*.19;dz+=hang.nz*.19
  }
  vy=hero.jump+kick.up*.72
  leap=.88;air=true;energy-=6;hang=null;catching=true
  return
 }
 if(launchTree){
  dx=sin(dir)*hero.run;dz=cos(dir)*hero.run
  leap=.38;path=null;climb=hang=perch=null
 }
 air=true;vy=hero.jump;energy-=6
 if(catching)reach()
}
function handleItem(){
 if(air||hang||climb)return
 noticeUntil=0
 const msg=inventory.interact(facing)
 if(msg)flash(msg)
}

 const held=k=>Number(keys.has(k))
function step(dt){
 clock+=dt
 grow(hero,dt)

 const ascent=hero.climb*(book.has(8)?1.15:1)*(clock<rushUntil?1.6:1)

 const forward=held('KeyW')-held('KeyS'),side=held('KeyD')-held('KeyA')
 const mag=hypot(forward,side)

 if(energy<=1)winded=true
 if(energy>=18)winded=false
 const run=(held('ShiftLeft')||held('ShiftRight'))&&!winded&&mag&&!climb&&!hang
 const old=p.clone(),from=launchTree,wasPerched=perch
 if(hang){
  // Pull up over the lip before transferring weight onto the branch.
  facing=atan2(-hang.nx,-hang.nz)
  const pumping=(held('ShiftLeft')||held('ShiftRight'))&&!winded&&!hang.pull
  const drive=side*cos(yaw-facing)+forward*sin(yaw-facing)
  if(pumping)hang.swinging=true
  if(hang.swinging){
   swing(hang,id,hero.scale,dt,pumping?clamp(drive,-1,1):0)
   if(!pumping&&forward>0){hang.angle=hang.spin=0;hang.swinging=false}
  }
  if(!hang.swinging&&(forward>0||hang.pull>0))hang.pull=min(1,hang.pull+dt*2)
  const u=hang.pull,r=hero.scale*10*(1-u*u)-(hang.tree.wood?.064:.22)*u*u
  p.set(hang.x+hang.nx*r,(hang.y??hang.tree.top)-hero.scale*27*(1-u)**2,hang.z+hang.nz*r)
  if(hang.swinging){
   const arc=hero.scale*27
   p.x+=cos(facing)*arc*sin(hang.angle)
   p.z-=sin(facing)*arc*sin(hang.angle)
   p.y+=arc*(1-cos(hang.angle))
  }
  mood=hang.swinging?'Swinging':u?'Pulling up':'Hanging'
  if(u===1){perch=hang.tree;hang=null}
 }else if(path&&climb){
  angle=traverse(climb,path,forward*ascent*dt,yaw+side*Math.PI/3,pitch,p,dt)
  const diff=angle-facing
  facing+=atan2(sin(diff),cos(diff))*(1-Math.exp(-dt*13))
  mood=forward?'Climbing limb':'Gripping limb'
  if(path[0]===0&&forward<0){path=null;angle=yaw+Math.PI}
 }else if(climb){
  const t=climb
  angle-=side*dt*1.7
  p.y+=forward*ascent*dt
  // Slide onto the top over the last part of the ascent.
  const radius=t.wood?barkRadius(t,sin(angle),cos(angle),p.y+9*hero.scale)+9*hero.scale:gripRadius()/max(abs(sin(angle)),abs(cos(angle)))
  const r=radius*clamp((t.top-p.y)/.76,0,1)
  const ease=1-Math.exp(-dt*24)
  p.x+=(t.x+r*sin(angle)-p.x)*ease
  p.z+=(t.z+r*cos(angle)-p.z)*ease
  facing=angle+Math.PI
  if(p.y>=t.top){
   p.y=t.top
   if(t.wood&&!trees.legacy&&held('KeyE')&&forward>0){path=[0,1]}
   else{perch=t;climb=null}
  }
  else if(forward<0&&p.y<=ground(p.x,p.z)){p.y=ground(p.x,p.z);climb=null}
  mood=climb?(mag?'Climbing':'Holding'):'Perched'
 }else{
  const pace=run?hero.run:hero.walk
  const rate=pace*(!air&&ground(p.x,p.z)<0?.64:1)
  const normalized=rate/max(1,mag)
  const vx=(sin(yaw)*forward+cos(yaw)*side)*normalized,vz=(cos(yaw)*forward-sin(yaw)*side)*normalized
  if(leap>0)leap-=dt
  else if(!air){dx=vx;dz=vz}
  else if(mag){dx+=(vx-dx)*dt*6;dz+=(vz-dz)*dt*6}
  if(hypot(dx,dz)>.1){
   const diff=atan2(dx,dz)-facing
   const turn=atan2(sin(diff),cos(diff))*(1-Math.exp(-dt*15))
   facing+=turn
  }
  p.x=clamp(p.x+dx*dt,-edge,edge);p.z=clamp(p.z+dz*dt,-edge,edge)
  let floor=ground(p.x,p.z),support=null
  for(const t of trees){
   const x=p.x-t.x,z=p.z-t.z
   if(abs(x)>5||abs(z)>6)continue
   if(t.wood){
    if(old.y<t.top-.001&&wasPerched!==t)resolveTrunk(t,p,hero.scale)
    const level=woodFloor(t,p.x-t.x,p.z-t.z,old.y+(wasPerched===t?.25:0))
    if(level>floor&&vy<=0){floor=level;support=t}
    continue
   }else if(old.y>=t.top-.001){
    if(onBranch(x,z)&&t.top>floor){floor=t.top;support=t}
    continue
   }
   const r=gripRadius()
   if(abs(x)<r&&abs(z)<r){
    if(abs(x)>abs(z))p.x=t.x+Math.sign(x)*r
    else p.z=t.z+(Math.sign(z)||1)*r
   }
  }
  floor=max(floor,ground(p.x,p.z))
  vy-=17*dt;p.y+=vy*dt
  perch=null
  if(vy<=0&&(p.y<=floor+(air?0:.23)||support?.wood&&support===wasPerched&&old.y-floor<=.25)){
   if(air&&vy< -13){
    const loss=Math.round((-vy-13)*(book.has(6)?1.5:3))
    health=max(0,health-loss);flash('Hard landing · −'+loss+' health')
   }
   p.y=floor;vy=0;air=false;perch=support;catching=false;launchTree=null
  }else air=true
  if(air&&vy<0&&catching){
   hang=catchEdge(trees,p,hero.scale,launchTree)
   if(hang){
    dx=dz=vy=leap=0;air=catching=false
    facing=atan2(-hang.nx,-hang.nz)
    p.set(hang.x+hang.nx*hero.scale*10,(hang.y??hang.tree.top)-27*hero.scale,hang.z+hang.nz*hero.scale*10)
   }else{
    const t=trees.find(t=>t!==launchTree&&canGrip(t,p,hero.scale))
    if(t&&t!==launchTree&&p.y<t.top-hero.scale*22){
     climb=t;angle=atan2(p.x-t.x,p.z-t.z)
     for(const g of hero.grips)g.anchor=null
     dx=dz=vy=leap=travel=0;air=catching=false
    }
   }
  }
  mood=hang?'Hanging':climb?'Holding':air?(vy>0?'Jumping':'Falling'):mag?(run?'Running':'Walking'):floor>2?'Perched':'Idle'
 }
 if(!predicting){
  book.event(Date.now())
  book.explore(biome(p.x,p.z))
  if((perch&&!wasPerched)||(path&&path[0]===0&&old.y<climb.top&&p.y===climb.top)){
   const landed=perch||climb
   mission?.perch(trees.indexOf(landed))
   book.finish(2)
   book.event(Date.now(),0,trees.indexOf(landed))
   if(from&&from!==landed)book.finish(4)
  }
 }
 speed=V.Distance(old,p)/dt
 if(climb&&mag){
  vertical=forward
  travel+=dt*hypot(forward*ascent,side*2.3)/(hero.scale*16)
 }
 const moving=!air&&speed>.06

 energy=clamp(energy+dt*(hang?.swinging&&moving?-2:run&&moving?-6:climb&&moving?-3:air?0:book.has(5)?8.75:7),0,100)
 if(!predicting)survival(dt,moving)

 food=max(0,food-dt*(moving?.12:.06))
}


 function input([buttons,dir,tilt,event]){
  if(!Array.isArray(buttons)||!Number.isFinite(dir)||!Number.isFinite(tilt))return
  keys.clear();buttons.forEach(k=>keys.add(k));yaw=dir%6.283185307179586;pitch=clamp(tilt,-.73,1.18)
  if(typeof event!=='string'||predicting&&!/^(Digit[123]|Space|Key[EQ])$/.test(event))return
  if(!predicting&&/^Learn[0-8]$/.test(event))return book.learn(+event[5])
  if(/^Digit[1-5]$/.test(event))useSkill(+event[5]-1)
  if(event==='Space')jump()
  if(event==='KeyQ')lowerToBranch()
  if(event==='KeyE'){
   if(inventory.item&&!hang&&!climb&&!air)inventory.eat?.()
   else grip()
  }
  if(event==='KeyG')mission?.supply()
  if(event==='KeyF')handleItem()
  if(event==='click'&&inventory.item)inventory.toss(yaw,pitch)
  else if((event==='click'||event==='KeyR')&&!actor.tree&&!inventory.item&&energy>=6&&!(actor.cool>clock)){
   energy-=6;actor.cool=clock+.76;actor.pending=clock+.21;hero.strike=clock;facing=yaw
  }
 }
 // Only the local predictor restores snapshots. Live clients can only send controls.
 function restore(time,v,own){
  if(!predicting)throw Error('Not a predictor')
  clock=time
  keys.clear()
  p.set(v[2],v[3],v[4]);facing=v[5];hero.age=v[6];grow(hero,0)
  path=v[16]?.slice()||null;air=v[7];climb=trees[v[8]];hang=v[9]&&{...v[9],tree:trees[v[9].tree]}
  travel=v[10];vertical=v[11];catching=v[14]
  energy=own[0][3];rushUntil=own[4];perch=trees[own[8]]
  Object.assign(book.state,own[9])
  actions.timers.splice(0,5,...own[1])
  ;[dx,dz,vy,leap,angle,winded]=own[10]
  launchTree=trees[own[10][6]]
  inventory.item=v[12]?.[0]
 }
 const stats=()=>[health,food,water,energy,poison]
 return {actor,mission,step,input,keys,restore,
  save:()=>({...mission&&{[scenario.key]:mission.s},book:book.state,look,ages:models.map(m=>m.age),id,pos:[p.x,p.z],stats:stats(),remaining:actions.timers.map(t=>max(0,t-clock))}),
  pose:()=>[slot,id,p.x,p.y,p.z,facing,hero.age,air,trees.indexOf(climb),hang&&{...hang,tree:trees.indexOf(hang.tree)},travel,vertical,inventory.snapshot(),hero.strike,catching,look,...(path?[path.slice()]:[])],
  own:()=>[stats(),actions.timers,mood,picked,rushUntil,senseUntil,notice,noticeUntil,trees.indexOf(perch),book.state,[dx,dz,vy,leap,angle,winded,trees.indexOf(launchTree)]]
 }
}
