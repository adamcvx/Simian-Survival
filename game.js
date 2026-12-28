import {canGrip,barkRadius} from './bark.js'
import {stepHeight,clearance} from './steps.js'
import {mouseLook} from './mouse-look.js'
import {sunlight} from './ridge-light.js'
import {skillBook} from './book.js'
import {predictor} from './prediction.js'
import {strikePose} from './melee.js'
import {grow} from './growth.js'
import {wildlife} from './wildlife.js'
import '@babylonjs/core/Rendering/outlineRenderer'
import {forage} from './forage.js'
import {actionBar} from './skills.js'
import {animate,advance} from './gait.js'
import {climbingPose} from './climbing.js'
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
import {atlas,ground} from './world.js'

const $=id=>document.getElementById(id),canvas=$('world')
export function start(net,first){
const id=first[2][1]
const engine=new Engine(canvas,true),scene=new Scene(engine)
scene.doNotHandleCursors=true
const cam=new FreeCamera('Follow',V.Zero(),scene)
cam.minZ=.075;cam.maxZ=100;cam.fov=.91
scene.clearColor=new Color4(.76,.89,.84,1)
scene.fogMode=Scene.FOGMODE_EXP2
scene.fogDensity=.039;scene.fogColor=new Color3(.78,.87,.72)
const sky=new HemisphericLight('Skylight',new V(0,1,0),scene)
sky.intensity=.83;sky.groundColor=new Color3(.58,.5,.41)
const sun=new DirectionalLight('Daylight',new V(-.48,-1,.38),scene)
sun.intensity=1.18;sun.shadowFrustumSize=40;sun.shadowMinZ=1;sun.shadowMaxZ=80
const shadows=new ShadowGenerator(1536,sun)
shadows.forceBackFacesOnly=true
shadows.bias=.00007;shadows.normalBias=.006;shadows.usePercentageCloserFiltering=true;shadows.setDarkness(.19)
const {trees,fruit,stream}=grove(scene,shadows,true,true)
const drawMap=atlas(trees)
const make=models(scene,shadows)
const cast=[
 {name:'Capuchin',scale:.038,walk:3.3,run:6.7,jump:7.9,climb:2.35},
 {name:'Silverback gorilla',scale:.074,walk:2.8,run:5.8,jump:6.1,climb:2.4},
 {name:'Orangutan',scale:.061,walk:2.9,run:5.4,jump:7,climb:3.6},
 {name:'Chimpanzee',scale:.052,walk:3.2,run:6.25,jump:7.45,climb:3.2}
]
const hero={...cast[id],...make(id,first[2][15])}
for(const m of hero.tail)m.origin=m.position.clone()
grow(hero,0)
const {sin,cos,atan2,hypot,abs,min,max}=Math
const clamp=(x,a,b)=>max(a,min(x,b))
const p=V.Zero(),keys=new Set()
let yaw=0,pitch=.21,zoom=5,facing=0,air=false,climb=null
let energy,food,clock=0,mood,picked,vertical,hang,travel,catching,perch
let health,water,rushUntil,senseUntil,notice,noticeUntil,poison
const study=skillBook(net.send,()=>{
 keys.clear();net.send();$('atlas').hidden=true
 mouse.release()
})
const actions=actionBar(i=>net.send('Digit'+(i+1)))
const inventory=forage(scene,fruit,trees,p,()=>{})
const troop=wildlife(make,cast,trees,fruit,inventory,p,()=>{},{health:0})
const peers=new Map(),resources=[...fruit,...inventory.sources]
const extraView=import.meta.env.DEV && first[8] ? window.localScenario?.view(scene,sky,sun,shadows,make,trees,resources) : null
const light=extraView?null:sunlight(scene,sky,sun,shadows)
let onLimb=false,feet=0
const lift=stepHeight()
const prediction=predictor(trees,id)
let snapshot=null
function receive(data){
 const previous=snapshot
 snapshot=data
 const [time,,me,own,near,npcs,hidden,items]=data
 clock=time
 study.update(own[9])
 prediction.reconcile(time,me,own,performance.now()/1000)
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
  a.tree=trees[v[6]]
  const h=v[13]
  a.hang=h&&{tree:a.tree,x:h[0],y:h[1],z:h[2],angle:h[3],pull:h[4]}
  a.hand.sync(v[11],time)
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
   const d={...make(i,v[15]),walk:cast[i].walk,run:cast[i].run,scale:cast[i].scale,age:v[6]}
   for(const m of d.tail)m.origin=m.position.clone()
   const pos=new V(x,y,z)
   peers.set(key,{id:i,d,p:pos,yaw:v[5],hand:inventory.hands(pos,()=>{})})
  }
  const b=peers.get(key)
  b.target=v;b.d.age=v[6];grow(b.d,0);b.d.strike=v[13];b.hand.sync(v[12],time)
 }
}
function gripState(v){return v[9]&&{...v[9],tree:trees[v[9].tree]}}
function onlineStep(dt){
 if(!snapshot||!dt)return
 clock=min(clock+dt,snapshot[0]+.15)
 mouse.step(dt)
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
 const {pos,view:v}=prediction.sample(dt,[[...keys],yaw,pitch])
 const distance=Math.hypot(pos.x-p.x,pos.z-p.z)
 p.copyFrom(pos);facing=v[5];air=v[7];climb=trees[v[8]];hang=gripState(v)
 onLimb=!!v[16]
 feet=lift(p.y,!air&&!hang&&!climb,dt,distance>2.5)
 travel=v[10];vertical=v[11];catching=v[14]
 advance(hero,id,dt,Math.min(onLimb?Math.hypot(distance,pos.y-hero.base.position.y):distance,hero.run*dt*2),!air&&!hang&&(!climb||onLimb),yaw,facing,pitch)
 troop.animals.forEach((a,i)=>{
  a.yaw=follow(a.p,snapshot[5][i],0,a.yaw,a.d,a.id,!a.hang&&a.mode!=="leap")
  grow(a.d,0)
 })
 for(const {d,id,p:pos,hand,target:v} of peers.values()){
  const b=peers.get(v[0]),tree=v[16]?null:trees[v[8]],grip=gripState(v)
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
function nearest(){
 return trees.find(t=>canGrip(t,p,hero.scale))
}
const mouse=mouseLook(canvas,$('dot'),(x,y)=>{
 yaw+=x*.004
 pitch=clamp(pitch+y*.004,-.73,1.18)
},()=>net.send('click'),()=>net.online()&&!study.panel.open&&$('atlas').hidden,()=>{
 keys.clear();net.send()
})
canvas.onwheel=e=>zoom=clamp(zoom+e.deltaY*.008,2.6,18)
window.onkeydown=e=>{
 if(e.repeat||!net.online())return
 if(e.code==='Escape'&&mouse.active())return mouse.release()
 if(e.code==='KeyB')return study.toggle()
 if(study.panel.open)return
 if(e.code==='Space')e.preventDefault()
 if(e.code==='KeyM'){mouse.release();$('atlas').hidden=!$('atlas').hidden;keys.clear();return}
 if(!$('atlas').hidden)return
 if(/^(Key[WASDEFRQG]|Digit[1-5]|Space|ShiftLeft|ShiftRight|ArrowLeft|ArrowRight)$/.test(e.code)){
  keys.add(e.code);net.send(e.code)
 }
}
window.onkeyup=e=>{if(keys.delete(e.code))net.send()}
window.onblur=()=>{keys.clear();net.send()}
const held=k=>Number(keys.has(k))
function pose(){
 const {base}=hero
 base.position.copyFrom(p);base.position.y=feet
 if(!air&&!hang&&!climb)base.position.y-=hero.scale*5*clamp(-feet/.2,0,1)
 base.rotation.y=facing;base.rotation.z=hang?.angle||0
 animate(hero,id,clock,air,catching,!!((climb&&!onLimb)||hang),travel)
 climbingPose(hero,id,p,facing,onLimb?null:climb,hang,travel,vertical)
 if(!air&&!climb&&!hang&&!perch&&!inventory.item)strikePose(hero,clock)
 inventory.pose(hero,!!(hang||climb&&!onLimb))
 troop.pose(clock)
}
function view(){
 stream(p)
 const aim=new V(p.x,feet+hero.scale*14,p.z)
 const distance=zoom*(.68+hero.scale*4.2)
 const back=new V(-sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch))
 let r=distance
 for(const t of trees){
  const x=t.x-aim.x,z=t.z-aim.z
  if(hypot(x,z)>distance+2)continue
  for(let k=.3;k<r;k+=.14){
   const h=aim.y+k*back.y
   const u=k*back.x-x,v=k*back.z-z
   if(h<t.top&&h>=t.y-.16&&hypot(u,v)<1.85&&hypot(u,v)<barkRadius(t,u,v,h)+.11){r=k;break}
  }
 }
 cam.position.copyFrom(aim).addInPlace(back.scale(r))
 cam.position.y=max(cam.position.y,clearance(cam.position.x,cam.position.z,ground))
 cam.setTarget(aim)
 light?.(p,clock)
}
function hud(){
 drawMap(p,yaw,troop.animals)
 $('prompt').hidden=!$('atlas').hidden
 actions.render({book:snapshot[3][9],age:hero.age,health,water,food,stamina:energy,clock})
 $('status').textContent=[poison>0?'Poisoned '+Math.ceil(poison)+'s':'',tracking(),clock<rushUntil?'Tree Rush '+Math.ceil(rushUntil-clock)+'s':'',mood,picked+' figs'].filter(Boolean).join(' · ')
 const itemHint=(!air&&!hang&&!climb)?inventory.prompt():''
 $('status').style.color=poison>0?'#c5ed62':''
 $('prompt').textContent=clock<noticeUntil?notice:itemHint?itemHint:hang?'Shift + A / D  Swing    •    Space  Launch    •    W  Pull up    •    E  Drop':
 onLimb?'W  Follow limb   •   Aim at forks / A D  Steer   •   S  Return   •   E  Release   •   Space  Leap':
 air?(catching?'Reaching for a grip':'E  Reach for a branch or trunk'):perch?.wood?'E  Climb limb    •    Q  Hang    •    Space  Leap':perch?'Q  Hang from branch    •    E + direction + Space  Leap':
 climb?'W / S  Climb    •    A / D  Circle    •    Hold E + W to continue at fork':climb?'W / S  Climb up or down    •    A / D  Circle trunk    •    Space  Leap away':
 nearest()?'E  Grab trunk':
 !mouse.active()?'Click to look around  •  Esc releases the cursor':p.y>2?'Jump between branches':'Approach a tree to climb'
}
window.onresize=()=>engine.resize()
receive(first)
p.set(...first[2].slice(2,5))
engine.runRenderLoop(()=>{
 if(!net.online()){keys.clear();return}
 onlineStep(min(engine.getDeltaTime()/1000,.1))
 pose();view();hud();extraView?.(snapshot,p,yaw,clock,inventory.item);scene.render()
})
return {receive,record:prediction.record,sample:()=>[[...keys],yaw,pitch]}
}
