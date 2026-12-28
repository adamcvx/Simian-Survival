import {Vector3 as V} from '@babylonjs/core/Maths/math.vector.js'
import {grow} from '../../growth.js'
import {ground,edge} from '../../world.js'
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

export function spawn(shared,trees,start,save,slot){
 const p=V.Zero(), keys=new Set()
 let hero,id,yaw=0,pitch=.21,zoom=5,facing=0,vy=0,air=false,climb=null,angle=0,winded=false
let energy=100,food=86,clock=0,speed=0,mood='Idle',picked=0,leap=0,dx=0,dz=0
let vertical=0,hang=null,travel=0,catching=false,launchTree=null,perch=null
const actions=actionBar()
let health=100,water=100,rushUntil=0,senseUntil=0,notice='',noticeUntil=0
let poison=0
const inventory=shared.hands(p,(kind,value)=>{
 if(kind==='water'){
  water=min(100,water+10);flash('Drank water')
  return
 }
 food=min(100,food+value)
 if(kind==='fig'){picked++;energy=min(100,energy+17)}
 if(kind==='poo'){poison=12;flash('Sick · Poisoned for 12 seconds')}
 else flash('Ate '+kind)
})
const actor={online:true,p,hand:inventory,get d(){return hero},get yaw(){return facing},get tree(){return air||climb||hang||perch},
 get health(){return health},hurt(amount){health=max(0,health-amount);flash('Hit · −'+amount+' health')}}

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
 water=max(0,water-dt*(moving?.16:.08))
 if(!water||!food)health=max(0,health-dt*2)
 if(health<=0){
  inventory.reset();poison=0
  p.setAll(0);climb=perch=hang=launchTree=null;air=catching=false
  dx=dz=vy=leap=0;food=water=75;health=energy=100
  flash('Exhausted · Back at the grove')
 }
}

 function nearest(){
 return trees.find(t=>p.y<t.top-.01&&hypot(t.x-p.x,t.z-p.z)<2.05)
}
const gripRadius=()=>.83+hero.scale*10
function reach(){
 catching=true
 if(!launchTree)return
 const aim=aimLeap(trees,p,hero,launchTree,dx,dz,vy)
 if(aim){dx=aim.vx;dz=aim.vz;leap=aim.time+.1}
}
function grip(){
 if(climb||hang){
  launchTree=climb||hang.tree;climb=hang=null;air=true;vy=dx=dz=0;catching=false;return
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
  leap=.38;climb=hang=perch=null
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

 const ascent=hero.climb*(clock<rushUntil?1.6:1)

 const forward=held('KeyW')-held('KeyS'),side=held('KeyD')-held('KeyA')
 const mag=hypot(forward,side)

 if(energy<=1)winded=true
 if(energy>=18)winded=false
 const run=(held('ShiftLeft')||held('ShiftRight'))&&!winded&&mag&&!climb&&!hang
 const old=p.clone()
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
  const u=hang.pull,r=hero.scale*10*(1-u*u)-.22*u*u
  p.set(hang.x+hang.nx*r,hang.tree.top-hero.scale*27*(1-u)**2,hang.z+hang.nz*r)
  if(hang.swinging){
   const arc=hero.scale*27
   p.x+=cos(facing)*arc*sin(hang.angle)
   p.z-=sin(facing)*arc*sin(hang.angle)
   p.y+=arc*(1-cos(hang.angle))
  }
  mood=hang.swinging?'Swinging':u?'Pulling up':'Hanging'
  if(u===1){perch=hang.tree;hang=null}
 }else if(climb){
  const t=climb
  angle-=side*dt*1.7
  p.y+=forward*ascent*dt
  // Slide onto the top over the last part of the ascent.
  const r=gripRadius()*clamp((t.top-p.y)/.76,0,1)/max(abs(sin(angle)),abs(cos(angle)))
  const ease=1-Math.exp(-dt*24)
  p.x+=(t.x+r*sin(angle)-p.x)*ease
  p.z+=(t.z+r*cos(angle)-p.z)*ease
  facing=angle+Math.PI
  if(p.y>=t.top){p.y=t.top;perch=t;climb=null}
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
   if(abs(x)>4.2||abs(z)>3.6)continue
   if(old.y>=t.top-.001){
    if(onBranch(x,z)&&t.top>floor){floor=t.top;support=t}
    continue
   }
   const r=gripRadius()
   if(abs(x)<r&&abs(z)<r){
    if(abs(x)>abs(z))p.x=t.x+Math.sign(x)*r
    else p.z=t.z+(Math.sign(z)||1)*r
   }
  }
  vy-=17*dt;p.y+=vy*dt
  perch=null
  if(vy<=0&&p.y<=floor+(air?0:.23)){
   if(air&&vy< -13){
    const loss=Math.round((-vy-13)*3)
    health=max(0,health-loss);flash('Hard landing · −'+loss+' health')
   }
   p.y=floor;vy=0;air=false;perch=support;catching=false;launchTree=null
  }else air=true
  if(air&&vy<0&&catching){
   hang=catchEdge(trees,p,hero.scale,launchTree)
   if(hang){
    dx=dz=vy=leap=0;air=catching=false
    facing=atan2(-hang.nx,-hang.nz)
    p.set(hang.x+hang.nx*hero.scale*10,hang.tree.top-27*hero.scale,hang.z+hang.nz*hero.scale*10)
   }else{
    const t=trees.find(t=>t!==launchTree&&max(abs(t.x-p.x),abs(t.z-p.z))<gripRadius()+.32)
    if(t&&t!==launchTree&&p.y<t.top-hero.scale*22){
     climb=t;angle=atan2(p.x-t.x,p.z-t.z)
     for(const g of hero.grips)g.anchor=null
     dx=dz=vy=leap=travel=0;air=catching=false
    }
   }
  }
  mood=hang?'Hanging':climb?'Holding':air?(vy>0?'Jumping':'Falling'):mag?(run?'Running':'Walking'):floor>2?'Perched':'Idle'
 }
 speed=V.Distance(old,p)/dt
 if(climb&&mag){
  vertical=forward
  travel+=dt*hypot(forward*ascent,side*2.3)/(hero.scale*16)
 }
 const moving=!air&&speed>.06

 energy=clamp(energy+dt*(hang?.swinging&&moving?-2:run&&moving?-6:climb&&moving?-3:air?0:7),0,100)
 survival(dt,moving)

 food=max(0,food-dt*(moving?.12:.06))
}

 let swap=0
 function input([buttons,dir,tilt,event]){
  if(!Array.isArray(buttons)||!Number.isFinite(dir)||!Number.isFinite(tilt))return
  keys.clear();buttons.forEach(k=>keys.add(k));yaw=dir%6.283185307179586;pitch=clamp(tilt,-.73,1.18)
  if(typeof event!=='string')return
  if(/^Digit[1-5]$/.test(event))useSkill(+event[5]-1)
  if(/^Key[ZXCV]$/.test(event)&&clock>=swap&&!actor.tree){
   id='ZXCV'.indexOf(event[3]);hero=models[id];grow(hero,0);swap=clock+1
  }
  if(event==='Space')jump()
  if(event==='KeyQ')lowerToBranch()
  if(event==='KeyE'){
   if(inventory.item&&!hang&&!climb&&!air)inventory.eat()
   else grip()
  }
  if(event==='KeyF')handleItem()
  if(event==='click'&&inventory.item)inventory.toss(yaw,pitch)
  else if((event==='click'||event==='KeyR')&&!actor.tree&&!inventory.item&&energy>=6&&!(actor.cool>clock)){
   energy-=6;actor.cool=clock+.76;actor.pending=clock+.21;hero.strike=clock;facing=yaw
  }
 }
 const stats=()=>[health,food,water,energy,poison]
 return {actor,step,input,keys,
  save:()=>({look,ages:models.map(m=>m.age),id,pos:[p.x,p.z],stats:stats(),remaining:actions.timers.map(t=>max(0,t-clock))}),
  pose:()=>[slot,id,p.x,p.y,p.z,facing,hero.age,air,trees.indexOf(climb),hang&&{...hang,tree:trees.indexOf(hang.tree)},travel,vertical,inventory.snapshot(),hero.strike,catching,look],
  own:()=>[stats(),actions.timers,mood,picked,rushUntil,senseUntil,notice,noticeUntil,trees.indexOf(perch)]
 }
}
