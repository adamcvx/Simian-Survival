import {game} from './netlify/server/game.js'
import {WebSocket} from 'ws'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const origin='http://localhost:5191',saves=new Map()
const server=game({origin,auth:r=>r.headers['x-player'],load:id=>saves.get(id)||{},save:(id,v)=>saves.set(id,v),ready:async()=>true})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const url='ws://127.0.0.1:'+server.address().port+'/world/play'
const connect=id=>new WebSocket(url,{origin,headers:id?{'x-player':String(id)}:{}})
assert.equal((await once(connect(),'close'))[0],4401)
const clients=Array.from({length:100},(_,i)=>{
 const socket=connect(i+1)
 socket.frames=0;socket.startBytes=0
 socket.on('message',raw=>{
  if(!socket.startBytes)socket.startBytes=socket._socket.bytesRead
  const packet=JSON.parse(raw)
  if(packet.characters)return socket.send(JSON.stringify({slot:0,name:"Player"+i,id:i%4,look:[1,2,3]}))
  const [time,count,me,,near]=packet
  if(count===100&&near.length===99)socket.frames++
  socket.me=me
 })
 return socket
})
await Promise.all(clients.map(c=>once(c,'open')))
const timer=setInterval(()=>clients.forEach((c,i)=>c.me&&c.send(JSON.stringify([['KeyW'],i*.06+performance.now()/1000,0]))),50)
await new Promise(r=>setTimeout(r,6500))
clearInterval(timer)
const min=Math.min(...clients.map(c=>c.frames))
console.log('100 clients, minimum snapshots with 99 peers',min)
console.log('Average downstream kB/s per player',clients.reduce((sum,c)=>sum+c._socket.bytesRead-c.startBytes,0)/650000)
assert(min>=45)
assert(clients.every(c=>c.me[6]>0))
await Promise.all(clients.map(c=>{c.close();return once(c,'close')}))
await new Promise(r=>setTimeout(r,100))
assert.equal(saves.size,100)
const c=connect(1)
const roster=JSON.parse((await once(c,'message'))[0])
assert.equal(roster.characters[0].name,'Player0')
c.send(JSON.stringify({slot:0}))
assert(JSON.parse((await once(c,'message'))[0])[2][6]>=clients[0].me[6])
c.close()
server.close()
