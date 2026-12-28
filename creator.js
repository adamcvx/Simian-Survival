import {Engine} from '@babylonjs/core/Engines/engine.js'
import {Scene} from '@babylonjs/core/scene.js'
import {FreeCamera} from '@babylonjs/core/Cameras/freeCamera.js'
import {Vector3 as V} from '@babylonjs/core/Maths/math.vector.js'
import {Color4} from '@babylonjs/core/Maths/math.color.js'
import {HemisphericLight} from '@babylonjs/core/Lights/hemisphericLight.js'
import {DirectionalLight} from '@babylonjs/core/Lights/directionalLight.js'
import {models} from './models.js'
import {advance,animate} from './gait.js'
import {species,palettes,colors} from './appearance.js'

export function createCharacter(id,submit,cancel){
 const dialog=document.getElementById('creator'),canvas=dialog.querySelector('canvas')
 const look=[0,0,0],controls=dialog.querySelector('section')
 dialog.showModal()
 const engine=new Engine(canvas,true),scene=new Scene(engine)
 const cam=new FreeCamera('Portrait',new V(0,20,58),scene)
 cam.setTarget(new V(0,12,0));cam.fov=.65
 scene.clearColor=new Color4(0,0,0,0)
 new HemisphericLight('Sky',new V(0,1,0),scene).intensity=.93
 new DirectionalLight('Key',new V(.55,-.8,-1),scene).intensity=1.15
 const make=models(scene,{addShadowCaster(){}})
 let d,time=0,angle=.3
 function draw(){
  d?.base.dispose()
  d={...make(id,look),walk:3,run:6,scale:1}
  for(const m of d.tail)m.origin=m.position.clone()
  advance(d,id,.01,0,true,0,0,0)
  controls.replaceChildren()
  const base=colors(id)
  for(let i=-1;i<3;i++){
   const row=document.createElement('div')
   const label=document.createElement('strong')
   label.textContent=['Species','Fur','Skin','Eyes'][i+1]
   controls.append(label,row)
   const values=i<0?species:[base[i*3],...palettes[i]]
   values.forEach((value,n)=>{
    const b=document.createElement('button')
    if(i<0)b.textContent=value
    else{
     b.className='orb'
     b.style.setProperty('--tone','#'+value)
     b.title=label.textContent+' '+(n?'#'+value:'default')
     b.setAttribute('aria-label',b.title)
    }
    b.setAttribute('aria-pressed',String((i<0?id:look[i])===n))
    b.onclick=()=>{if(i<0)id=n;else look[i]=n;draw();controls.querySelectorAll('div')[i+1].children[n].focus()}
    row.append(b)
   })
  }
 }
 draw()
 canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId)
 canvas.onpointermove=e=>{if(e.buttons)angle+=e.movementX*.015}
 engine.runRenderLoop(()=>{
  time+=Math.min(engine.getDeltaTime(),60)/1000
  d.base.rotation.y=angle
  animate(d,id,time,false,false,false,0)
  scene.render()
 })
 dialog.onclose=()=>{engine.dispose();if(dialog.returnValue!=='enter')cancel()}
 dialog.returnValue=''
 dialog.querySelector('.on').onclick=()=>{dialog.close('enter');submit({id,look})}
 dialog.querySelector('.back').onclick=()=>dialog.close('')
}
