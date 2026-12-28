import assert from 'node:assert/strict'
import {grove} from './grove.js'
import {spawn} from './netlify/server/player.js'
import {choose} from './boughs.js'
import {stepHeight,clearance} from './steps.js'
const {trees}=grove(null,null,false,true)
const forms=new Set(trees.map(t=>t.wood))
const shared={hands:()=>({step(){},snapshot:()=>null})}
let count=0
for(const wood of forms){
 const tree={x:0,z:0,y:0,top:5,wood},nodes=wood.nodes
 const controls=nodes.map(b=>{
  if(b.parent<0)return
  const a=nodes[b.parent]
  const yaw=Math.atan2(b.x-a.x,b.z-a.z)
  const pitch=-Math.asin((b.h-a.h)/b.length)/2
  assert.equal(choose(nodes,b.parent,yaw,pitch),nodes.indexOf(b))
  return [yaw,pitch]
 })
 for(let id=0;id<4;id++)for(const tip of nodes.filter(n=>!n.next.length)){
  const chain=[]
  for(let i=nodes.indexOf(tip);i;i=nodes[i].parent)chain.unshift(i)
  const sim=spawn(shared,[tree],0,{id},0)
  const p=sim.actor.p
  p.set(0,0,-1.6)
  sim.input([['KeyW','KeyE'],0,0,'KeyE'])
  for(let i=0;i<100&&!sim.pose()[16];i++)sim.step(1/30)
  for(const target of chain){
   sim.input([['KeyW'],...controls[target]])
   for(let i=0;i<120&&sim.pose()[16][0]!==target;i++)sim.step(1/30)
   assert.equal(sim.pose()[16][0],target)
  }
  for(let i=0;i<60;i++)sim.step(1/30)
  assert(Math.hypot(p.x-tip.x,p.z-tip.z,p.y-tree.top-tip.h)<.25)
  const clone=spawn(shared,[tree],0,{id},0,true)
  clone.restore(0,sim.pose(),sim.own())
  sim.input([['KeyS'],0,0]);clone.input([['KeyS'],0,0])
  for(let i=0;i<240&&sim.pose()[8]>=0;i++){
   sim.step(1/30);clone.step(1/30)
   assert(Math.abs(clone.actor.p.y-p.y)<.001)
  }
  assert.equal(sim.pose()[8],-1)
  count++
 }
}
const height=stepHeight()
height(0,true,1/60)
let prev=0
for(let i=0;i<32;i++){
 const h=height(1,true,1/60)
 assert(h>prev&&h-prev<.25)
 prev=h
}
assert(prev>.999)
assert(Math.abs(clearance(.499,0,x=>x)-clearance(.501,0,x=>x))<.001)
console.log(count,'full crown ascents, predicted returns and step smoothing passed')
