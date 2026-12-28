import assert from 'node:assert/strict'
import {grove} from './grove.js'
import {spawn} from './netlify/server/player.js'
import {woodFloor,nearestLip} from './wood.js'
import {catchEdge} from './climbing.js'
const {trees}=grove(null,null,false,true)
const variants=[...new Map(trees.map(t=>[t.wood.id,t.wood])).values()]
const shared={hands:()=>({step(){},snapshot:()=>null})}
for(const wood of variants){
 const tree={x:0,z:0,y:0,top:5,wood}
 const f=wood.fruit
 assert.equal(woodFloor(tree,f.x,f.z,6),5+f.y)
 const cells=new Set(wood.voxels.map(v=>v.join()))
 for(const e of wood.edges){
  const x=Math.round(8*e.x-.5*e.nx),z=Math.round(8*e.z-.5*e.nz),y=e.y*8-1
  assert(cells.has([x,y,z].join()))
  assert(!cells.has([x+e.nx,y,z+e.nz].join()))
 }
 for(let id=0;id<4;id++){
  const sim=spawn(shared,[tree],0,{id},0)
  const p=sim.actor.p
  p.set(0,0,-1.6)
  sim.input([['KeyW'],0,0,'KeyE'])
  for(let i=0;i<100&&sim.own()[8]<0;i++)sim.step(1/30)
  assert.equal(sim.own()[8],0)
  p.set(f.x,5+f.y,f.z)
  sim.input([[],0,0,'KeyQ'])
  assert(sim.pose()[9])
  const h=sim.pose()[9],k=sim.actor.d.scale
  assert(catchEdge([tree],{x:h.x,y:h.y-27*k,z:h.z},k,null))
  sim.input([['KeyW'],0,0])
  for(let i=0;i<20&&sim.pose()[9];i++)sim.step(1/30)
  assert.equal(sim.own()[8],0)
  assert.equal(woodFloor(tree,p.x,p.z,p.y),p.y)
  const gap=Array.from({length:49},(_,i)=>[-3+i*.125,-.625]).find(([x,z])=>Math.abs(x)>1.9&&woodFloor(tree,x,z,5.25)===-Infinity)
  assert(gap)
  p.set(gap[0],5,gap[1])
  sim.input([[],0,0])
  sim.step(1/30)
  assert(sim.pose()[7]&&sim.own()[8]<0)
 }
}
console.log(variants.length,'forms × four species: climb, grip, pull-up, fruit support and gap falls passed')