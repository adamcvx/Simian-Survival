import {network} from './online.js'
import {strikePose} from './melee.js'
import {grow,loadAge,saveAge} from './growth.js'
import {wildlife} from './wildlife.js'
import '@babylonjs/core/Rendering/outlineRenderer'
import {forage} from './forage.js'
import {actionBar} from './skills.js'
import {animate,advance} from './gait.js'
import {swing,release} from './swing.js'
import {aimLeap,climbingPose,catchEdge,onBranch} from './climbing.js'
import {Engine} from '@babylonjs/core/Engines/engine.js'
import {Scene} from '@babylonjs/core/scene.js'
import {Vector3 as V} from '@babylonjs/core/Maths/math.vector.js'
import {Color3,Color4} from '@babylonjs/core/Maths/math.color.js'
import {FreeCamera} from '@babylonjs/core/Cameras/freeCamera.js'
import {DirectionalLight} from '@babylonjs/core/Lights/directionalLight.js'
import {HemisphericLight} from '@babylonjs/core/Lights/hemisphericLight.js'
import {ShadowGenerator} from '@babylonjs/core/Lights/Shadows/shadowGenerator.js'
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent'
import {models} from './models.js'
import {grove} from './grove.js'
import {atlas,biome,ground,edge} from './world.js'

const $=id=>document.getElementById(id),canvas=$('world')
const engine=new Engine(canvas,true),scene=new Scene(engine)
scene.doNotHandleCursors=true
const cam=new FreeCamera('Follow',V.Zero(),scene)
cam.minZ=.04;cam.maxZ=100;cam.fov=.91
scene.clearColor=new Color4(.76,.89,.84,1)
scene.fogMode=Scene.FOGMODE_EXP2
scene.fogDensity=.039;scene.fogColor=new Color3(.78,.87,.72)
const sky=new HemisphericLight('Skylight',new V(0,1,0),scene)
sky.intensity=.83;sky.groundColor=new Color3(.58,.5,.41)
const sun=new DirectionalLight('Daylight',new V(-.48,-1,.38),scene)
sun.intensity=1.18;sun.shadowFrustumSize=40;sun.shadowMinZ=1;sun.shadowMaxZ=80
const shadows=new ShadowGenerator(1536,sun)
shadows.bias=.00045;shadows.normalBias=.025;shadows.usePercentageCloserFiltering=true;shadows.setDarkness(.19)
const {trees,fruit,stream}=grove(scene,shadows)
const drawMap=atlas(trees)
const make=models(scene,shadows)
const cast=[
 {name:'Capuchin',scale:.038,walk:3.3,run:6.7,jump:7.9,climb:2.35},
 {name:'Silverback gorilla',scale:.074,walk:2.8,run:5.8,jump:6.1,climb:2.4},
 {name:'Orangutan',scale:.061,walk:2.9,run:5.4,jump:7,climb:3.6},
 {name:'Chimpanzee',scale:.052,walk:3.2,run:6.25,jump:7.45,climb:3.2}
].map((stats,i)=>{
 const model=make(i)
 model.root.scaling.setAll(stats.scale)
 for(const m of model.tail)m.origin=m.position.clone()
 const d={...model,...stats,age:loadAge(i)}
 grow(d,0)
 return d
})

const {sin,cos,atan2,hypot,abs,min,max}=Math
const clamp=(x,a,b)=>max(a,min(x,b))
const p=V.Zero(),keys=new Set(),buttons=[...document.querySelectorAll('#picker button')]
let hero,id,yaw=0,pitch=.21,zoom=5,facing=0,vy=0,air=false,climb=null,angle=0,winded=false
let energy=100,food=86,clock=0,speed=0,mood='Idle',picked=0,leap=0,dx=0,dz=0
let vertical=0,hang=null,travel=0,catching=false,launchTree=null,perch=null
const actions=actionBar(useSkill)
let health=100,water=100,rushUntil=0,senseUntil=0,notice='',noticeUntil=0
let poison=0
const inventory=forage(scene,fruit,trees,p,(kind,value)=>{
 if(kind==='water'){
  water=min(100,water+10);flash('Drank water')
  return
 }
 food=min(100,food+value)
 if(kind==='fig'){picked++;energy=min(100,energy+17)}
 if(kind==='poo'){poison=12;flash('Sick · Poisoned for 12 seconds')}
 else flash('Ate '+kind)
})
const actor={p,hand:inventory,get d(){return hero},get yaw(){return facing},get tree(){return air||climb||hang||perch},
 get health(){return health},hurt(amount){health=max(0,health-amount);flash('Hit · −'+amount+' health')}}
const troop=wildlife(make,cast,trees,fruit,inventory,p,flash,actor)
const peers=new Map(),resources=[...fruit,...inventory.sources]
let snapshot=null
const net=network(()=>[[...keys],yaw,pitch],data=>{
 const previous=snapshot
 snapshot=data
 const [time,,me,own,near,npcs,hidden,items]=data
 clock=time
 if(!previous){
  inventory.reset()
  for(const [i,d] of cast.entries()){
   for(const mesh of d.base.getChildMeshes())shadows.removeShadowCaster(mesh,false)
   d.base.dispose()
   Object.assign(d,make(i,me[15]))
   for(const m of d.tail)m.origin=m.position.clone()
  }
 }
 if(!previous||id!==me[1])choose(me[1])
 ;[[health,food,water,energy,poison],,mood,picked,rushUntil,senseUntil,notice,noticeUntil]=own
 actions.timers.splice(0,5,...own[1])
 perch=trees[own[8]]
 ;[,,,,,,hero.age,air,,,travel,vertical,,hero.strike,catching]=me
 grow(hero,0)
 climb=trees[me[8]]
 hang=gripState(me)
 inventory.sync(me[12],time)
 resources.forEach(f=>f.ready=0)
 for(const i of hidden)resources[i].ready=time+1
 const loose=inventory.loose
 while(loose.length>items.length)loose.pop().mesh.dispose()
 items.forEach(([kind,x,y,z,flying,expires],i)=>{
  if(loose[i]?.kind!==kind){
   loose[i]?.mesh.dispose()
   loose[i]={kind,mesh:inventory.create(kind)}
  }
  Object.assign(loose[i],{x,y,z,flying,expires})
  loose[i].mesh.position.set(x,y,z)
 })
 npcs.forEach((v,i)=>{
  if(!v){npcs[i]=previous[5][i];return}
  const a=troop.animals[i]
  a.d.age=v[12]
  ;[,,,,a.mode,a.health,,a.travel,a.vertical,a.hurt,a.d.strike]=v
  a.tree=trees[v[6]];a.hand.sync(v[11],time)
 })
 for(const [key,b] of peers){
  if(!near.some(v=>v[0]===key&&v[1]===b.id)){
   b.hand.reset()
   for(const mesh of b.d.base.getChildMeshes())shadows.removeShadowCaster(mesh,false)
   b.d.base.dispose();peers.delete(key)
  }
 }
 for(const v of near){
  const [key,i,x,y,z]=v
  if(!peers.has(key)){
   const d={...make(i,v[15]),walk:cast[i].walk,run:cast[i].run,scale:cast[i].baseSize,age:v[6]}
   for(const m of d.tail)m.origin=m.position.clone()
   const pos=new V(x,y,z)
   peers.set(key,{id:i,d,p:pos,yaw:v[5],hand:inventory.hands(pos,()=>{})})
  }
  const b=peers.get(key)
  b.target=v;b.d.age=v[6];grow(b.d,0);b.d.strike=v[13];b.hand.sync(v[12],time)
 }
})
function gripState(v){return v[9]&&{...v[9],tree:trees[v[9].tree]}}
function onlineStep(dt){
 if(!snapshot||!dt)return
 clock=min(clock+dt,snapshot[0]+.15)
 yaw+=(held('ArrowRight')-held('ArrowLeft'))*dt*2
 const ease=1-Math.exp(-dt*18)
 function follow(pos,v,i,rot,d,index,onGround,local=false){
  const goal=new V(v[i],v[i+1],v[i+2]),diff=v[i+3]-rot
  const dist=V.Distance(pos,goal)
  V.LerpToRef(pos,goal,dist>3?1:ease,pos)
  rot+=atan2(sin(diff),cos(diff))*ease
  advance(d,index,dt,dist>3?0:dist*ease,onGround,local?yaw:rot,rot,local?pitch:0)
  return rot
 }
 facing=follow(p,snapshot[2],2,facing,hero,id,!air&&!hang&&!climb,true)
 troop.animals.forEach((a,i)=>{
  a.yaw=follow(a.p,snapshot[5][i],0,a.yaw,a.d,a.id,true)
  grow(a.d,0)
 })
 for(const {d,id,p:pos,hand,target:v} of peers.values()){
  const b=peers.get(v[0]),tree=trees[v[8]],grip=gripState(v)
  b.yaw=follow(pos,v,2,b.yaw,d,id,!v[7]&&!tree&&!grip)
  d.base.position.copyFrom(pos)
  if(!v[7]&&!tree&&!grip&&pos.y<0)d.base.position.y-=d.scale*5
  d.base.rotation.set(0,b.yaw,grip?.angle||0)
  animate(d,id,clock,v[7],v[14],!!(tree||grip),v[10])
  climbingPose(d,id,pos,b.yaw,tree,grip,v[10],v[11])
  if(!tree&&!grip&&!hand.item)strikePose(d,clock)
  hand.pose(d,!!(tree||grip))
 }
}
function flash(text){
 notice=text;noticeUntil=clock+1.45
}
function useSkill(i){
 if(!$('atlas').hidden)return
 if(net.online())return net.send('Digit'+(i+1))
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
function tracking(){
 if(clock>=senseUntil)return ''
 let closest,dist=Infinity
 for(const f of fruit)if(f.ready<=clock){
  const d=hypot(f.x-p.x,f.y-p.y,f.z-p.z)
  if(d<dist){dist=d;closest=f}
 }
 if(!closest)return 'No ripe fruit'
 const a=atan2(closest.x-p.x,closest.z-p.z)-yaw
 return 'Fig '+'↑↗→↘↓↙←↖'[(Math.round(a*4/Math.PI)+16)%8]+' '+Math.ceil(dist)+'m'+(closest.y>p.y+2?' above':'')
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
let nextSave=10
window.addEventListener('pagehide',()=>!snapshot&&!net.online()&&saveAge(id,hero))
function choose(i){
 if(hero&&!net.online())saveAge(id,hero)
 id=i;hero=cast[i]
 advance(hero,id,0,0,false,yaw,facing,pitch)
 for(const g of hero.grips)g.anchor=null
 cast.forEach((d,j)=>{d.base.setEnabled(i===j);buttons[j].classList.toggle('on',i===j)})

}
buttons.forEach((b,i)=>b.onclick=()=>{if(net.online())net.send('Key'+'ZXCV'[i]);else choose(i);capture()})
choose(0)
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
 if(air||hang||climb||!$('atlas').hidden)return
 noticeUntil=0
 const msg=inventory.interact(facing)
 if(msg)flash(msg)
}
function capture(){
 canvas.focus()
 try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}
}
const locked=()=>document.pointerLockElement===canvas
document.onpointerlockchange=()=>{$('dot').hidden=!locked();if(!locked())keys.clear()}
function strike(){
 if(energy<6){flash('Need 6 stamina');return}
 if(troop.strike(clock)){energy-=6;facing=yaw}
}
canvas.onpointerdown=e=>{
 if(e.button===0&&$('atlas').hidden){
  if(net.online()){if(locked()||inventory.item)net.send('click')}
  else if(inventory.item)inventory.toss(yaw,pitch)
  else if(locked())strike()
 }
 if(!locked()){canvas.setPointerCapture(e.pointerId);capture()}
}
canvas.onmousemove=e=>{
 if(locked()||e.buttons){yaw+=e.movementX*.004;pitch=clamp(pitch+e.movementY*.004,-.73,1.18)}
}
canvas.onwheel=e=>zoom=clamp(zoom+e.deltaY*.004,2.6,8)
window.onkeydown=e=>{
 if($('lobby').open||$('creator').open)return
 if(e.code==='Space')e.preventDefault()
 if(e.repeat)return
 keys.add(e.code)
 if(net.online()&&e.code!=='KeyM'&&e.code!=='Escape')return net.send(e.code)
 if(/^Digit[1-5]$/.test(e.code))useSkill(+e.code.slice(-1)-1)
 if(/^Key[ZXCV]$/.test(e.code))choose('ZXCV'.indexOf(e.code[3]))
 if(e.code==='Space')jump()
 if(e.code==='KeyR'&&$('atlas').hidden)strike()
 if(e.code==='KeyE'){
  if(inventory.item&&!hang&&!climb&&!air){
   if($('atlas').hidden){noticeUntil=0;inventory.eat()}
  }else grip()
 }
 if(e.code==='KeyM')$('atlas').hidden=!$('atlas').hidden
 if(e.code==='KeyQ')lowerToBranch()
 if(e.code==='KeyF')handleItem()
 if(e.code==='Escape'&&locked())document.exitPointerLock()
}
window.onkeyup=e=>keys.delete(e.code)
window.onblur=()=>keys.clear()
const held=k=>Number(keys.has(k))
function step(dt){
 clock+=dt
 grow(hero,dt)
 if(clock>=nextSave){saveAge(id,hero);nextSave=clock+10}
 const ascent=hero.climb*(clock<rushUntil?1.6:1)
 for(const f of fruit)if(f.ready&&clock>=f.ready){f.ready=0;f.mesh.setEnabled(true)}
 const forward=held('KeyW')-held('KeyS'),side=held('KeyD')-held('KeyA')
 const mag=hypot(forward,side)
 yaw+=(held('ArrowRight')-held('ArrowLeft'))*dt*2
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
 advance(hero,id,dt,hypot(p.x-old.x,p.z-old.z),!air&&!climb&&!hang,yaw,facing,pitch)
 energy=clamp(energy+dt*(hang?.swinging&&moving?-2:run&&moving?-6:climb&&moving?-3:air?0:7),0,100)
 survival(dt,moving)
 troop.step(dt,clock)
 food=max(0,food-dt*(moving?.12:.06))
}
function pose(){
 const {base}=hero
 base.position.copyFrom(p)
 if(!air&&!hang&&!climb&&p.y<0)base.position.y-=hero.scale*5
 base.rotation.y=facing;base.rotation.z=hang?.angle||0
 animate(hero,id,clock,air,catching,!!(climb||hang),travel)
 climbingPose(hero,id,p,facing,climb,hang,travel,vertical)
 if(!actor.tree&&!inventory.item)strikePose(hero,clock)
 inventory.pose(hero,!!(hang||climb))
 troop.pose(clock)
}
function view(){
 stream(p)
 const aim=new V(p.x,p.y+hero.scale*14,p.z)
 const distance=zoom*(.68+hero.scale*4.2)
 const back=new V(-sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch))
 let r=distance
 for(const t of trees){
  const x=t.x-aim.x,z=t.z-aim.z
  if(hypot(x,z)>distance+2)continue
  for(let k=.3;k<r;k+=.14){
   const h=aim.y+k*back.y
   if(h<t.top&&abs(x-k*back.x)<.95&&abs(z-k*back.z)<.95){r=k;break}
  }
 }
 cam.position.copyFrom(aim).addInPlace(back.scale(r))
 cam.position.y=max(cam.position.y,ground(cam.position.x,cam.position.z)+.32)
 cam.setTarget(aim)
 sun.position.set(p.x+14.4,p.y+30,p.z-11.4)
}
function hud(){
 drawMap(p,yaw,troop.animals)
 $('prompt').hidden=!$('atlas').hidden
 actions.render({age:hero.age,health,water,food,stamina:energy,clock})
 $('status').textContent=[poison>0?'Poisoned '+Math.ceil(poison)+'s':'',tracking(),clock<rushUntil?'Tree Rush '+Math.ceil(rushUntil-clock)+'s':'',mood,picked+' figs'].filter(Boolean).join(' · ')
 const itemHint=(!air&&!hang&&!climb)?inventory.prompt():''
 $('status').style.color=poison>0?'#c5ed62':''
 $('prompt').textContent=clock<noticeUntil?notice:itemHint?itemHint:hang?'Shift + A / D  Swing    •    Space  Launch    •    W  Pull up    •    E  Drop':
 air?(catching?'Reaching for a grip':'E  Reach for a branch or trunk'):perch?'Q  Hang from branch    •    E + direction + Space  Leap':
 climb?'W / S  Climb up or down    •    A / D  Circle trunk    •    Space  Leap away':
 nearest()?'E  Grab trunk':
 !locked()?'Click to capture mouse  •  Drag or use arrow keys to turn':p.y>2?'Jump between branches':'Approach a tree to climb'
}
window.onresize=()=>engine.resize()
pose();view();hud()
await scene.whenReadyAsync()
engine.runRenderLoop(()=>{
 let dt=min(engine.getDeltaTime()/1000,.1)
 // Once replicated actors replace solo AI, never run local AI during navigation.
 if(snapshot||net.online())onlineStep(dt)
 else while(dt>0){const h=min(dt,1/90);step(h);dt-=h}
 pose();view();hud();scene.render()
})
if(import.meta.env.DEV)window.simian=()=>({id,age:hero.age,scale:hero.scale,biome:biome(p.x,p.z),x:p.x,y:p.y,z:p.z,energy,food,health,water,poison,item:inventory.item,climbing:!!climb,hanging:!!hang,tree:(hang?.tree||climb||perch)?.x,mood,picked,clock})
