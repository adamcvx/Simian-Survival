import {spawn} from './netlify/server/player.js'
import {Vector3 as V} from '@babylonjs/core/Maths/math.vector.js'

// Keep only control changes, never client positions, on the wire.
// Replay the time since the server applied our last acknowledged controls.
export function predictor(trees,id){
 const sim=spawn({hands:()=>({snapshot:()=>null})},trees,0,{id},0,true)
 const correction=V.Zero(),output=V.Zero()
 let history=[],active=false,previousTime=0,session
 function advance(seconds){
  while(seconds>0){
   const dt=Math.min(1/30,seconds)
   sim.step(dt);seconds-=dt
  }
 }
 function record(input,now){
  history.push({input,now})
  if(history.length>100)history.shift()
  sim.input(input)
 }
 function reconcile(time,me,own,now){
  const reset=!active||session!==me[0]||time<previousTime
  previousTime=time;session=me[0]
  if(reset){history=[];sim.keys.clear()}
  sim.restore(time,me,own)
  const [ack,elapsed]=own[11]
  while(history.length>1&&history[1].input[4]<=ack)history.shift()
  let cursor=Math.max(now-.32,history[0]?.now??now)
  for(const {input,now:sent} of history){
   if(input[4]<=ack){
    sim.input(input.slice(0,3))
    cursor=Math.max(cursor,sent+elapsed)
   }else{
    advance(sent-cursor)
    sim.input(input)
    cursor=Math.max(cursor,sent)
   }
  }
  if(history.length)advance(now-cursor)
  output.subtractToRef(sim.actor.p,correction)
  if(reset||correction.length()>2.5){correction.setAll(0);output.copyFrom(sim.actor.p)}
  active=true
 }
 function sample(dt,controls){
  sim.input(controls)
  advance(dt)
  correction.scaleInPlace(Math.exp(-dt*17))
  sim.actor.p.addToRef(correction,output)
  return {pos:output,view:sim.pose()}
 }
 return {record,reconcile,sample}
}
