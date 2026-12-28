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
const primate=models(scene,shadows,true)
const cast=[0,1,2,3].map(primate)
cast.forEach((d,i)=>d.base.position.x=(1.5-i)*38)
let angle=.53,time=0,paused=false
const views=[.53,0,Math.PI/2,Math.PI]
const buttons=[...document.querySelectorAll('nav button')]
function turn(a){angle=a;buttons.forEach((button,i)=>button.classList.toggle('active',a===views[i]))}
buttons.forEach((b,i)=>b.onclick=()=>turn(views[i]))
canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId)
canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))turn(angle-e.movementX*.011)}
const idle=document.querySelector('#idle')
idle.onclick=()=>{paused=!paused;idle.textContent=paused?'Play idle':'Pause idle'}
window.onresize=()=>engine.resize()
engine.runRenderLoop(()=>{
 if(!paused)time+=Math.min(engine.getDeltaTime(),50)/1000
 cast.forEach(({root,head,body,tail,y},i)=>{
  const t=time*2+i*2
  root.rotation.y=angle*(i===0?-1:1)
  body.position.y=.12*Math.sin(t)
  head.position.y=y+.16*Math.sin(t-.36)
  head.rotation.y=paused?0:.085*Math.sin(t*.56)
  if(cast[i].mesh){
   const d=cast[i]
   d.phase=d.motion=d.runMix=0
   d.span=22;d.look=paused?0:.085*Math.sin(t*.56)
   head.position.y=y
   animate(d,i,time,false,false,false,0)
  }
  tail.forEach((m,j)=>m.position.x=(m.origin??=m.position.x)+.72*Math.sin(t-j*.22)*j/12)
 })
 scene.render()
})
