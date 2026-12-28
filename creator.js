import {stage,stages,ageModel,sizeAt} from './growth.js'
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

export function createCharacter({characters,last,limit},submit,cancel){
 const dialog=document.getElementById('creator'),canvas=dialog.querySelector('canvas')
 let look,id,selected,creating
 const field=dialog.querySelector('input'),title=dialog.querySelector('h2'),enter=dialog.querySelector('.on'),back=dialog.querySelector('.back')
 const controls=dialog.querySelector('section')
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
  const age=characters[selected]?.age||0
  ageModel(d,age)
  for(const grip of d.grips)grip.end.setEnabled(false)
  d.root.scaling.setAll(.64+sizeAt(age)*.29)
  for(const m of d.tail)m.origin=m.position.clone()
  advance(d,id,.01,0,true,0,0,0)
  controls.replaceChildren()
  if(!creating)return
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
 const remove=dialog.querySelector('#remove')
 const confirm=document.getElementById('confirmDelete')
 remove.onclick=()=>{
  const name=characters[selected].name
  const word=name||'DELETE'
  confirm.querySelector('p').textContent='All growth, Knowledge and learned skills for '+(name||'this unnamed character')+' will be permanently lost. Type '+word+' to confirm.'
  const input=confirm.querySelector('input'),erase=confirm.querySelector('.erase')
  input.value='';erase.disabled=true
  input.oninput=()=>{erase.disabled=input.value!==word}
  confirm.querySelector('.cancel').onclick=()=>confirm.close()
  erase.onclick=()=>{
   if(input.value!==word)return
   confirm.close();dialog.close('enter')
   submit({op:'delete',slot:selected,name,confirm:word})
  }
  confirm.showModal()
 }
 function select(index){
  selected=index
  creating=index===characters.length;remove.hidden=creating
  const current=characters[index]
  id=current?.id??0
  look=current?.look.slice()||[0,0,0]
  field.value=current?.name||''
  field.parentElement.hidden=!!current?.name
  field.setCustomValidity('')
  title.textContent=creating?'Create character':'Your characters'
  enter.textContent=creating?'Create & enter':'Enter forest'
  back.textContent=creating&&characters.length?'Back':'Cancel'
  controls.classList.toggle('roster',!creating)
  draw()
  if(!creating){
   characters.forEach((c,i)=>{
    const row=document.createElement('button')
    row.className='slot'
    row.setAttribute('aria-pressed',String(i===index))
    const dot=document.createElement('i')
    const [fur,,,skin]=colors(c.id,c.look)
    dot.style.background='linear-gradient(135deg,#'+fur+' 55%,#'+skin+' 55%)'
    const text=document.createElement('span')
    text.textContent=c.name||'Choose a name'
    const desc=document.createElement('small')
    desc.textContent=species[c.id]+' · '+stages[stage(c.age)]+' · '+c.age.toFixed(2)+'%'
    text.append(desc);row.append(dot,text)
    row.onclick=()=>select(i)
    controls.append(row)
   })
   if(characters.length<limit){
    const add=document.createElement('button')
    add.className='add'
    add.textContent='+ New character   ·   '+characters.length+' / '+limit
    add.onclick=()=>select(characters.length)
    controls.append(add)
   }
  }
 }
 select(last)
 canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId)
 canvas.onpointermove=e=>{if(e.buttons)angle+=e.movementX*.015}
 engine.runRenderLoop(()=>{
  time+=Math.min(engine.getDeltaTime(),60)/1000
  d.base.rotation.y=angle
  animate(d,id,time,false,false,false,0)
  scene.render()
 })
 dialog.onclose=()=>{confirm.close();engine.dispose();if(dialog.returnValue!=='enter')cancel()}
 dialog.returnValue=''
 field.oninput=()=>field.setCustomValidity('')
 enter.onclick=()=>{
  const name=field.value.trim()
  if(!characters[selected]?.name){
   if(!/^[A-Za-z][A-Za-z0-9 '-]{1,17}$/.test(name))field.setCustomValidity('Use 2–18 characters starting with a letter. Letters, numbers, spaces, hyphens and apostrophes are allowed.')
   else if(characters.some(c=>c.name.toLowerCase()===name.toLowerCase()))field.setCustomValidity('You already have a character with this name.')
   if(!field.reportValidity())return
  }
  dialog.close('enter');submit({slot:selected,id,look,name})
 }
 back.onclick=()=>creating&&characters.length?select(last):dialog.close('')
}
