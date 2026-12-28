import {animate} from './gait.js'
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

const canvas=document.querySelector('canvas'),engine=new Engine(canvas,true,{preserveDrawingBuffer:true})
const scene=new Scene(engine),cam=new FreeCamera('view',new V(0,41,155),scene)
scene.clearColor=new Color4(16/255,39/255,36/255,1)
cam.mode=1
cam.setTarget(new V(0,13,0))
cam.orthoLeft=-76;cam.orthoRight=76;cam.orthoTop=21.59;cam.orthoBottom=-21.59
const sky=new HemisphericLight('sky',new V(0,1,0),scene)
sky.groundColor=new Color3(.56,.5,.48);sky.intensity=.86
const sun=new DirectionalLight('sun',new V(-.48,-1,-.53),scene)
sun.position.set(65,148,70);sun.intensity=1.06
sun.shadowFrustumSize=174;sun.shadowMinZ=1;sun.shadowMaxZ=320
const shadows=new ShadowGenerator(2048,sun)
shadows.bias=.0002;shadows.normalBias=.05;shadows.usePercentageCloserFiltering=true;shadows.setDarkness(.22)
import {silverback} from './silverback.js'
import {advance} from './gait.js'
import {CreateGround} from '@babylonjs/core/Meshes/Builders/groundBuilder.js'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial.js'
import {strikePose} from './melee.js'
import {grow} from './growth.js'
import {climbingPose} from './climbing.js'
const live=location.search.includes('rig')
const make=models(scene,shadows,false,!live)
const d={...make(1),walk:2.8,run:5.8,scale:1}
advance(d,1,.02,0,true,0,0,0)
animate(d,1,0,false,false,false,0)
d.base.position.x=38
d.base.scaling.setAll(2.24)
const child=live?{...make(1),age:0,scale:1,walk:2.8,run:5.8}:null
const study=live?child.base:silverback(scene)
study.position.x=-38
if(!live)shadows.addShadowCaster(study,false)
const ground=CreateGround('Studio',{width:1000,height:1000},scene)
ground.material=new StandardMaterial('Linen',scene)
ground.material.diffuseColor=new Color3(.525,.547,.53)
ground.material.specularColor=Color3.Black()
ground.receiveShadows=true
scene.clearColor=new Color4(.906,.902,.87,1)
cam.position.set(0,70,220);cam.setTarget(new V(0,29,0))
cam.orthoLeft=-76;cam.orthoRight=76;cam.orthoTop=37.47;cam.orthoBottom=-37.47
sun.direction.set(-.55,-1,-.48);sun.position.set(85,178,76);sun.intensity=.88
sun.shadowFrustumSize=218;sun.shadowMaxZ=400
sky.intensity=.87;sky.groundColor.set(.62,.56,.65)
shadows.setDarkness(.27);shadows.bias=.00008;shadows.normalBias=.08
let yaw=-.55
const buttons=[...document.querySelectorAll('button')]
function rotate(a){yaw=a;study.rotation.y=d.base.rotation.y=a;buttons.forEach((b,i)=>b.classList.toggle('on',a===[0,-.55,-Math.PI/2,Math.PI][i]))}
buttons.forEach((b,i)=>b.onclick=()=>rotate([0,-.55,-Math.PI/2,Math.PI][i]))
canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId)
canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))rotate(yaw-e.movementX*.012)}
rotate(yaw)
let mode='Idle',time=0
if(live){
 document.querySelector('footer').innerHTML='<b><span>ADULT</span>Silverback V1</b><b><span>INFANT</span>Gorilla</b>'
 const bar=document.createElement('div')
 bar.style='text-align:center;padding-bottom:10px'
 document.querySelector('main').append(bar)
 for(const action of ['Idle','Walk','Run','Jump','Climb','Hang','Strike']){
  const b=document.createElement('button')
  b.textContent=action
  b.classList.toggle('on',mode===action)
  b.onclick=()=>{mode=action;for(const x of bar.children)x.classList.toggle('on',x===b)}
  bar.append(b)
 }
 d.age=100
 for(const actor of [d,child]){
  actor.scale=.074
  grow(actor,0)
  actor.base.scaling.setAll(2.24/1.12/.074)
  actor.base.position.x=actor===d?25:-34
 }
}
engine.runRenderLoop(()=>{
 if(live){
  const dt=Math.max(.001,Math.min(.05,engine.getDeltaTime()/1000))
  const wide=mode==='Climb'||mode==='Hang'||mode==='Jump'
  const height=wide?45:37.47
  cam.orthoTop=height;cam.orthoBottom=-height
  cam.orthoLeft=-height*144/71;cam.orthoRight=-cam.orthoLeft
  time+=dt
  for(const actor of [d,child]){
   const speed=mode==='Walk'?actor.walk:mode==='Run'?actor.run:0
   const air=mode==='Jump',tree=mode==='Climb'?{x:0,y:0,z:10*actor.scale+.81,top:50}:null
   const hang=mode==='Hang'?{x:0,z:8*actor.scale,tree:{top:27*actor.scale},angle:.3*Math.sin(time*3)}:null
   const travel=time*.7
   if(tree)tree.top=1000
   actor.base.rotation.z=hang?.angle||0
   actor.base.position.y=air?5*Math.abs(Math.sin(time*3)):hang?3:tree?7:0
   advance(actor,1,dt,speed*dt,true,0,0,0)
   if(mode==='Strike')actor.strike=Math.floor(time)
   animate(actor,1,time,air,false,!!(tree||hang),travel)
   climbingPose(actor,1,new V(0,tree?travel*16*actor.scale:0,0),0,tree,hang,travel,1)
   if(mode==='Strike')strikePose(actor,time)
  }
 }
 scene.render()
})
await scene.whenReadyAsync()
window.ready=true
