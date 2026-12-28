import {Vector3} from '@babylonjs/core/Maths/math.vector.js'
import assert from 'node:assert/strict'
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js'
import {Scene} from '@babylonjs/core/scene.js'
import {models} from './models.js'
import {grow} from './growth.js'
import {advance,animate} from './gait.js'
import {climbingPose} from './climbing.js'
import {grove} from './grove.js'
import {resolveTrunk,canGrip,barkRadius} from './bark.js'
import {ground} from './world.js'
import {cast} from './netlify/server/player.js'
const engine=new NullEngine(),scene=new Scene(engine)
const make=models(scene,{addShadowCaster(){}})
for(let id=0;id<4;id++){
 const create=()=>({...make(id),...cast[id],age:0})
 const d=create(),other=create()
 for(const m of d.tail)m.origin=m.position.clone()
 grow(other,0)
 const g=other.jointMesh.geometry
 for(const age of [0,100,2]){
  d.age=age;grow(d,0)
  const mesh=d.jointMesh
  assert.equal(mesh.geometry===g,age<65)
  const data=mesh.getVerticesData('matricesWeights')
  let weighted=0
  for(let i=0;i<data.length;i+=4){
   assert(Math.abs(data[i]+data[i+1]+data[i+2]+data[i+3]-1)<.00001)
   if(data[i+1]>.05)weighted++
  }
  assert(weighted>100)
  for(let i=0;i<15;i++){
   advance(d,id,.03,.14,true,i*.16,0,0)
   animate(d,id,i*.03,i===3,false,i>8,i*.1)
   climbingPose(d,id,new Vector3(0,1,-1.1),0,i>8?{x:0,z:0,y:0,top:5,wood:true}:null,null,i*.1,1)
   mesh.skeleton.prepare(true)
   assert(mesh.skeleton.getTransformMatrices(mesh).every(Number.isFinite),[id,age,i,mesh.skeleton.bones.filter(b=>!b.getLocalMatrix().m.every(Number.isFinite)).map(b=>b.name)].join())
  }
 }
 other.base.dispose();d.base.dispose()
}
engine.dispose()
const {trees}=grove(null,null,false,true)
let banks=0
for(const t of trees){
 for(let i=0;i<32;i++){
  const x=Math.sin(i*Math.PI/16),z=Math.cos(i*Math.PI/16)
  const p={x:t.x+x*.4,y:t.y+.1,z:t.z+z*.4}
  resolveTrunk(t,p,.03)
  assert(Math.hypot(p.x-t.x,p.z-t.z)>.95)
  const q={x:t.x+x*2.8,y:ground(t.x+x*2.8,t.z+z*2.8),z:t.z+z*2.8}
  if(q.y<0)banks++
  assert(!canGrip(t,q,.08))
  assert(barkRadius(t,x,z,t.y+2)<1)
 }
}
console.log('Four species, shared infant and adult transitions, joint weights, trunk collision and',banks,'shoreline exclusions passed')
