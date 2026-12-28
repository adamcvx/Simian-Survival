import {woodFloor} from './wood.js'
import {Vector3 as V,Quaternion} from '@babylonjs/core/Maths/math.vector.js'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial.js'
import {Color3} from '@babylonjs/core/Maths/math.color.js'
import {batch} from './batch.js'
import {ground,edge} from './world.js'
import {onBranch} from './climbing.js'
import {reachHand} from './gait.js'

const {sin,cos,min,max,abs,hypot}=Math
const ease=x=>{x=min(1,max(0,x));return x*x*(3-2*x)}
const nutrition={fig:24,meat:32,grub:8,beetle:6,poo:2,water:0}
export function forage(scene,fruit,trees,player,onConsume){
 const material=scene&&new StandardMaterial('Forage',scene)
 if(scene)material.specularColor=Color3.Black()
 const templates={}
 function create(kind){
  if(!scene)return {position:V.Zero(),rotation:{},setEnabled(){},dispose(){}}
  if(!templates[kind]){
   const part=batch(scene,material,kind),b=part.box
   if(kind==='fig'){
    b('ff5425',0,0,0,.36,.36,.36)
    b('ffa829',.13,0,.1,.21,.26,.25)
    b('b6df4c',-.08,.22,0,.32,.1,.17)
   }else if(kind==='meat'){
    b('ffe2bc',0,0,0,.57,.09,.1)
    for(const s of [-1,1])b('fff0c8',s*.27,0,0,.09,.16,.14)
    b('ac2835',0,0,0,.36,.29,.3)
    b('f65e54',0,.1,0,.38,.11,.31)
    b('ffe0a8',-.07,.16,0,.06,.025,.32)
   }else if(kind==='grub'){
    for(let j=-2;j<=2;j++)b(j===2?'ad5628':j%2?'ffe89a':'fffcca',j*.09,.06-.022*j*j,0,.087,.15,.16)
    b('372627',.2,.007,0,.04,.04,.17)
   }else if(kind==='beetle'){
    b('202433',0,0,0,.27,.13,.34)
    for(const s of [-1,1])b('1cb8a2',s*.078,.06,0,.135,.1,.26)
    for(let j=-1;j<=1;j++)b('352524',0,-.055,.11*j,.41,.045,.046)
    b('ffce53',0,.028,.17,.16,.064,.05)
   }else if(kind==='water'){
    b('53dce9',0,0,0,.25,.095,.25)
    b('bcffff',.04,.063,.03,.12,.04,.09)
    b('30a4cb',-.084,-.06,.08,.068,.1,.06)
   }else{
    b('512e1d',0,-.095,0,.43,.14,.36)
    b('794122',.02,.014,0,.33,.09,.29)
    b('95532a',-.017,.092,0,.21,.07,.21)
    b('ad6940',.03,.156,0,.1,.064,.11)
   }
   templates[kind]=part.bake()
   templates[kind].setEnabled(false)
  }
  const mesh=templates[kind].clone(kind)
  mesh.setEnabled(true)
  return mesh
 }
 const sources=[],loose=[]
 const half=k=>({fig:.18,meat:.145,grub:.104,beetle:.08,poo:.165}[k])
 function spawn(kind,x,z){
  const y=ground(x,z)
  if(y<0||abs(x)>edge||abs(z)>edge)return
  const mesh=create(kind)
  mesh.position.set(x,y+half(kind),z)
  sources.push({kind,mesh,x,y,z,ready:0})
 }
 spawn('grub',1.5,1.4);spawn('beetle',-1.8,.7);spawn('meat',3.4,2.6)
 trees.forEach((t,i)=>spawn(['grub','beetle','grub','meat'][i%4],t.x+2,t.z-1.65))
 // All inventories share the same sources, loose objects and respawn timers.
 let impact=()=>false
 function hands(p,consume,owner=false){
 let held=null,action=null,now=0,source=null
 function closest(){
  let best=null,dist=1.65
  for(const list of [loose,sources,fruit])for(const f of list){
   if(f.ready>now||f.flying)continue
   const d=hypot(f.x-p.x,f.y-p.y,f.z-p.z)
   if(d<dist){best=f;dist=d}
  }
  return best
 }
 function shore(){
  if(p.y>.38)return null
  let best=null,d=.86
  for(let x=Math.round(p.x)-1;x<=Math.round(p.x)+1;x++)for(let z=Math.round(p.z)-1;z<=Math.round(p.z)+1;z++){
   if(ground(x,z)>=0)continue
   const X=x+max(-.43,min(.43,p.x-x)),Z=z+max(-.43,min(.43,p.z-z))
   if(hypot(p.x-X,p.z-Z)<d){best=new V(X,-.17,Z);d=hypot(p.x-X,p.z-Z)}
  }
  return best
 }
 function interact(facing,choice){
  if(action)return
  if(held){
   release(held.kind,new V(p.x+.42*sin(facing),p.y+.42,p.z+.42*cos(facing)),new V(.6*sin(facing),0,.6*cos(facing)))
   reset()
   return
  }
  const f=choice===null?null:choice||closest()
  if(f){
   if(f.flying||f.ready>now||hypot(f.x-p.x,f.y-p.y,f.z-p.z)>1.65||
      (f.expires&&!loose.includes(f)))return 'Out of reach'
   const kind=f.kind||'fig'
   if(f.expires){loose.splice(loose.indexOf(f),1);f.mesh.dispose()}
   else{f.ready=now+40;f.mesh.setEnabled(false)}
   held={kind,mesh:create(kind),start:now}
   return
  }
  source=shore()
  if(!source)return 'Find food or move closer to water'
  held={kind:'water',mesh:create('water'),start:now}
  held.mesh.setEnabled(false)
  action='drink'
 }
 function eat(){
  if(!held||action)return
  action='eat';held.start=now
 }
 function release(kind,point,velocity,thrown=false){
  const mesh=create(kind)
  mesh.position.copyFrom(point)
  loose.push({kind,mesh,owner:p,flying:velocity,thrown,expires:now+30})
 }
 function poop(facing){
  release('poo',new V(p.x-.69*sin(facing),p.y+.42,p.z-.69*cos(facing)),new V(0,.4,0))
 }
 function toss(yaw,pitch){
  if(!held||action)return
  const a=.34-pitch,v=10*cos(a)
  const origin=!scene?V.Zero():held.mesh.computeWorldMatrix(true).getTranslation()
  if(!held.mesh.parent)origin.set(p.x,p.y+.8,p.z)
  release(held.kind,origin,new V(sin(yaw)*v,10*sin(a),cos(yaw)*v),true)
  held.mesh.dispose();held=null
 }
 function reset(){
  held?.mesh.dispose();held=action=source=null
 }
 function step(dt,time,gripping){
  now=time
  if(action==='drink'&&now-held.start<.39&&hypot(source.x-p.x,source.z-p.z)>1.1)reset()
  if(action&&gripping){
   if(action==='drink')reset()
   else action=null
  }
  if(action&&now-held.start>=(action==='drink'?1.12:.66)){
   consume(held.kind,nutrition[held.kind]);reset()
  }
  if(!owner)return
  for(let i=loose.length-1;i>=0;i--){
   const f=loose[i],v=f.flying,q=f.mesh.position
   if(now>f.expires){f.mesh.dispose();loose.splice(i,1);continue}
   if(!v)continue
   const last=q.y-half(f.kind)
   const start=f.thrown&&f.kind==='poo'?q.clone():null
   v.y-=17*dt
   q.addInPlace(v.scale(dt))
   q.x=max(-edge,min(edge,q.x));q.z=max(-edge,min(edge,q.z))
   let floor=ground(q.x,q.z)
   for(const t of trees){
    const x=q.x-t.x,z=q.z-t.z
    if(abs(x)>5||abs(z)>6)continue
    if(t.wood)floor=max(floor,woodFloor(t,x,z,last))
    else if(last>=t.top-.001&&onBranch(x,z))floor=max(floor,t.top)
    if(q.y<t.top&&abs(x)<.96&&abs(z)<.96){
     if(abs(x)>abs(z))q.x=t.x+Math.sign(x||1)*.97
     else q.z=t.z+Math.sign(z||1)*.97
     v.x=v.z=0
    }
   }
   if(start&&impact(start,q,f.owner)){
    f.mesh.dispose();loose.splice(i,1);continue
   }
   f.mesh.rotation.x+=dt*7
   if(q.y-half(f.kind)<=floor){
    q.y=floor+half(f.kind);f.mesh.rotation.x=0
    f.flying=null;f.x=q.x;f.y=floor;f.z=q.z
   }
  }
 }
 function pose(hero,gripping){
  if(owner)for(const f of sources)f.mesh.setEnabled(f.ready<=now&&hypot(p.x-f.x,p.z-f.z)<28)
  if(!held)return
  const {mesh,kind,start}=held,t=now-start
  const arm=hero.limbs[0].arm.rig
  const grip=hero.grips.find(g=>g.hand&&g.s===arm.s)
  const wrist=gripping?grip.end:arm.end
  if(mesh.parent!==wrist)mesh.parent=wrist
  mesh.setEnabled(true)
  mesh.scaling.setAll(kind==='water'?12:10)
  mesh.position.set(-.55,arm.pad+.85,1)
  if(gripping)return
  const goal=new V(-arm.track-2.6,11+.28*sin(now*4),5.5)
  if(action==='drink'){
   const dip=ease(t/.32)*(1-ease((t-.39)/.48))
   const local=V.TransformCoordinates(source,hero.root.computeWorldMatrix(true).clone().invert())
   if(local.length()>15)local.normalize().scaleInPlace(15)
   local.y-=arm.pad+.4
   V.LerpToRef(goal,local,dip,goal)
   mesh.setEnabled(t>=.34)
  }
  if(action){
   const bite=action==='eat'?ease(t/.44):ease((t-.39)/.48)
   const offset=hero.mouthOffset?.()??new V(0,-2.8,7.7)
   if(hero.mouthOffset)offset.multiplyInPlace(hero.head.scaling)
   const mouth=offset.rotateByQuaternionToRef(Quaternion.FromEulerVector(hero.head.rotation),new V())
   mouth.addInPlace(hero.head.position)
   if(hero.mouthOffset)mouth.multiplyInPlace(hero.body.scaling)
   mouth.rotateByQuaternionToRef(hero.body.rotationQuaternion,mouth).addInPlace(hero.body.position)
   mouth.y-=arm.pad+.8;mouth.z-=1
   V.LerpToRef(goal,mouth,bite,goal)
   mesh.scaling.scaleInPlace(1-.84*ease((t-(action==='eat'?.44:.90))/.22))
  }
  reachHand(arm,goal)
 }
 function prompt(){
  if(action)return action==='drink'?'Scooping water':'Eating '+held.kind
  if(held)return 'E  Eat '+held.kind+(held.kind==='poo'?' · Poison risk':'')+'   •   F  Drop   •   Left click  Throw'
  const f=closest()
  return f?'F  Pick up '+(f.kind||'fig')+(f.expires?' · '+Math.ceil(f.expires-now)+'s':''):shore()?'F  Scoop and drink water':''
 }
 return {snapshot:()=>held?[held.kind,action,held.start,source?.asArray()]:null,
 sync(data,time){
  now=time
  if(!data)return reset()
  if(held?.kind!==data[0]){reset();held={kind:data[0],mesh:create(data[0])};held.mesh.setEnabled(false)}
  action=data[1];held.start=data[2];source=data[3]?V.FromArray(data[3]):null
 },interact,eat,step,pose,poop,toss,prompt,reset,get item(){return held?.kind},get busy(){return !!action}}
 }
 return Object.assign(hands(player,onConsume,true),{create,hands,sources,loose,onImpact(fn){impact=fn}})
}
