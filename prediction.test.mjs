import assert from 'node:assert/strict'
import {predictor} from './prediction.js'
import {spawn} from './netlify/server/player.js'
import {journal,windowMs} from './knowledge.js'
import {sizeAt,stage} from './growth.js'
const shared={hands:()=>({step(){},snapshot:()=>null})}
const player=spawn(shared,[],0,{id:0},1)
const pred=predictor([],0)
const forward=[['KeyW'],0,0],stop=[[],0,0]
const packet=(ack,elapsed)=>[player.pose(),[...player.own(),[ack,elapsed]]]
pred.reconcile(0,...packet(0,0),0)
const start=player.actor.p.z
pred.record([...forward,null,1],0)
assert(pred.sample(.016,forward).pos.z>start)
pred.sample(.084,forward)
player.input(forward)
player.step(.1)
const delayed=structuredClone(packet(1,.1))
pred.sample(.1,forward)
pred.record([...stop,null,2],.2)
pred.sample(.1,stop)
pred.reconcile(.1,...delayed,.30)
const stopped=pred.sample(.01,stop).pos.z
assert(Math.abs(stopped-start-.66)<.02)
player.step(.1)
player.input(stop)
player.step(.1)
pred.reconcile(.3,...packet(2,.1),.4)
assert(Math.abs(pred.sample(.03,stop).pos.z-player.actor.p.z)<.02)
pred.record([...stop,'Space',3],.43)
assert(pred.sample(.016,stop).pos.y>0)
const j=journal({},()=>{})
j.event(0,0,5);j.event(1,0,5)
assert.equal(j.state.score,1)
j.event(2,0,6);j.event(3,0,7)
assert.equal(j.state.points,5)
j.learn(1);assert(!j.has(1))
j.consume('grub');j.learn(1);j.learn(1)
assert(j.has(1));assert.equal(j.state.points,3)
for(let i=0;i<6;i++)j.event(windowMs+i,1)
assert.equal(j.state.points,8)
const restored=journal(j.state,()=>{})
assert(restored.has(1))
assert.equal(stage(65),2)
for(let i=1;i<=100;i++)assert(sizeAt(i)>sizeAt(i-1))
console.log('Delayed movement, stopping, jumping, event caps, purchases and growth passed')
