import assert from 'node:assert/strict'
import {grove} from './grove.js'
import {cast,body} from './netlify/server/player.js'
import {Vector3 as V} from '@babylonjs/core/Maths/math.vector.js'
import {explore,treetop} from './canopy-ai.js'
import {wildlife} from './wildlife.js'
import {forage} from './forage.js'
let seed=101
Math.random=()=>((seed=seed*16807%2147483647)/2147483647)
const {trees,fruit}=grove(null,null,false,true)
const reps=[...new Map(trees.map(t=>[t.wood.id,t])).values()]
let count=0
for(let id=0;id<4;id++){
 let jumps=0,swings=0,kicks=0
 for(const t of reps){
  for(const [i,node] of t.wood.nodes.entries()){
   if(node.next.length)continue
   const p=new V(t.x,t.top,t.z)
   const a={p,id,d:cast[id],tree:t,home:p.clone(),yaw:0}
   explore(a,i)
   let reached=false
   for(let j=0;j<750&&a.canopy;j++){
    const old=a.mode
    treetop(a,trees,1/30)
    if(a.canopy?.route.length===0)reached=true
    if(a.mode==='leap'&&old!=='leap'){jumps++;if(old==='swing')kicks++}
    if(a.mode==='swing'&&old!=='swing')swings++
    assert(Number.isFinite(p.y+a.yaw))
   }
   assert(reached&&a.mode==='down',id+' '+i+' '+a.mode)
   count++
  }
 }
 console.log(id,{jumps,swings,kicks})
 assert(jumps&&swings)
}
console.log(count,'canopy routes')
const far=new V(999,0,999)
const troop=wildlife(body,cast,trees,fruit,forage(null,fruit,trees,far,()=>{}),far,()=>{},{health:0})
const modes=new Set()
for(let i=0;i<3600;i++){
 troop.step(.05,i*.05)
 for(const a of troop.animals){
  assert(Number.isFinite(a.p.x+a.p.y+a.p.z+a.yaw))
  modes.add(a.mode)
 }
}
console.log([...modes])
for(const m of ['branch','swing','leap','vault','down','feed','sip'])assert(modes.has(m),m)
