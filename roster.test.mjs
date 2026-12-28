import {game} from './netlify/server/game.js'
import {WebSocket} from 'ws'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const origin='http://localhost:5191'
let data={id:2,look:[1,2,4],ages:[0,0,37,0],pos:[1,1],stats:[91,70,55,100,0],remaining:[0,0,0,0,0]}
const server=game({origin,auth:()=>1,load:()=>structuredClone(data),save:(_,v)=>{data=structuredClone(v)}})
server.listen(0,'127.0.0.1')
await once(server,'listening')
async function play(choice,expected){
 const c=new WebSocket('ws://127.0.0.1:'+server.address().port+'/world/play',{origin})
 const receive=async()=>JSON.parse((await once(c,'message'))[0])
 const {characters}=await receive()
 assert.equal(characters[0].age>=37,true)
 c.send(JSON.stringify(choice))
 if(expected===null){assert.equal((await once(c,'close'))[0],4400);return}
 const frame=await receive()
 assert.equal(frame[2][1],expected)
 if(expected===2){
  assert.deepEqual(frame[2][15],[1,2,4])
  assert.equal(frame[3][0][0],91)
  assert.equal(frame[2][2],1)
 }else assert.equal(frame[3][0][0],100)
 c.send(JSON.stringify([[],0,0,'KeyX']))
 assert.equal((await receive())[2][1],expected)
 c.close();await once(c,'close')
}
await play({slot:0,name:'Saffron',id:1,look:[2,2,2]},2)
await play({slot:1,name:'saffron',id:0,look:[0,0,0]},null)
await play({slot:1,name:'Juniper',id:0,look:[0,0,1]},0)
await play({slot:0,id:3,name:'Attempt'},2)
await play({slot:1},0)
assert.deepEqual(data.characters.map(c=>c.name),['Saffron','Juniper'])
server.close()
console.log('Migration, names, isolated progress and species lock passed')
