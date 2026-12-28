import {roster,list,select,removeCharacter} from './roster.js'
import {createServer} from 'node:http'
import {WebSocketServer} from 'ws'
import {grove} from '../../grove.js'
import {forage} from '../../forage.js'
import {wildlife} from '../../wildlife.js'
import {Vector3 as V} from '@babylonjs/core/Maths/math.vector.js'
import {spawn,cast,body} from './player.js'

export function game(store){
 const capacity=128, players=new Map(), pending=new Set(),writes=new Map()
 const sockets=new WebSocketServer({noServer:true,maxPayload:768,perMessageDeflate:{threshold:256,zlibDeflateOptions:{level:2,memLevel:5}}})
 let slot=0,time=0,interval,frame=0,last,world
 const server=createServer(async(req,res)=>{
  if(req.url!=='/world/status'){res.writeHead(404);res.end();return}
  const ready=await store.ready().then(()=>true,()=>false)
  res.writeHead(ready?200:503,{'Content-Type':'application/json','Cache-Control':'no-store'})
  res.end(JSON.stringify({capacity,online:players.size,ready}))
 })
 function persist(uid,a){
  const data=a.save()
  const w=(writes.get(uid)||Promise.resolve()).then(()=>store.save(uid,data)).catch(()=>console.error('Progress save failed'))
  writes.set(uid,w)
  w.then(()=>{if(writes.get(uid)===w)writes.delete(uid)})
 }
 function init(){
  const {trees,fruit}=grove(null,null,false,true),far=new V(999,0,999)
  const inventory=forage(null,fruit,trees,far,()=>{})
  const troop=wildlife(body,cast,trees,fruit,inventory,far,()=>{},{health:0})
  inventory.onImpact((start,end,owner)=>{
   const delta=end.subtract(start)
   for(const a of [...players.values()].map(m=>m.actor).concat(troop.animals)){
    if(!a.health||a.p===owner)continue
    const c=a.p.add(new V(0,a.d.scale*11,0))
    const u=Math.max(0,Math.min(1,V.Dot(c.subtract(start),delta)/(delta.lengthSquared()||1)))
    if(V.Distance(c,start.add(delta.scale(u)))>a.d.scale*10+.12)continue
    if(a.online)a.hurt(12)
    else {a.health=Math.max(0,a.health-12);a.hurt=.32;if(!a.health){a.respawn=time+30;a.hand.reset();a.tree=null}}
    return true
   }
   return false
  })
  return {trees,fruit,troop,inventory,food:[...fruit,...inventory.sources]}
 }
 server.on('upgrade',(req,socket,head)=>{
  if(req.url!=='/world/play'||req.headers.origin!==store.origin)return socket.destroy()
  sockets.handleUpgrade(req,socket,head,async ws=>{
   ws.on('error',()=>ws.terminate())
   let uid,reserved=false
   try{
    uid=await store.auth(req)
    if(!uid)return ws.close(4401,'Sign in required')
    if(pending.has(uid)||players.has(uid))return ws.close(4409,'Already playing')
    if(players.size+pending.size>=capacity)return ws.close(4413,'World full')
    pending.add(uid);reserved=true
    await writes.get(uid)
    const account=roster(await store.load(uid))
    if(ws.readyState!==1)return
    let choice
    do{
     choice=await new Promise(resolve=>{
     const closed=()=>{clearTimeout(timer);resolve(null)}
     const timer=setTimeout(()=>ws.close(4408,'Selection timed out'),300000)
     ws.once('close',closed)
     ws.once('message',raw=>{
      clearTimeout(timer);ws.off('close',closed)
      try{resolve(JSON.parse(raw.toString()))}catch{resolve(null)}
     })
     ws.send(JSON.stringify(list(account)))
    })
     if(choice?.op!=='delete')break
     if(!removeCharacter(account,choice))return ws.close(4400,'Deletion not confirmed')
     await store.save(uid,account)
     if(ws.readyState!==1)return
    }while(true)
    const save=select(account,choice)
    if(!save)return ws.close(4400,'Invalid character selection')
    await store.save(uid,account)
    if(ws.readyState!==1)return
    world??=init()
    const a=spawn(world.inventory,world.trees,time,save,++slot,false,store.scenario)
    const checkpoint=a.save
    a.save=()=>{
     account.characters[account.last]={name:save.name,...checkpoint()}
     return structuredClone(account)
    }
    a.slot=slot;a.ws=ws;a.last=Date.now();players.set(uid,a)
    ws.on('close',()=>{
     players.delete(uid);a.actor.disconnected=true
     persist(uid,a)
     if(!players.size){clearInterval(interval);interval=null}
    })
    let tokens=60
    a.ack=0;a.applied=time
    ws.on('message',raw=>{
     const now=Date.now()
     tokens=Math.min(60,tokens+(now-a.last)*.04);a.last=now
     if(--tokens<0)return ws.close(4429,'Input rate')
     try{
      const input=JSON.parse(raw.toString())
      a.input(input)
      if(Number.isSafeInteger(input[4])&&input[4]>a.ack){a.ack=input[4];a.applied=time}
     }catch{ws.close(4400,'Bad input')}
    })
    if(!interval){last=performance.now();interval=setInterval(tick,1000/30)}
   }catch{ws.close(4510,'Connection failed')}
   finally{if(reserved)pending.delete(uid)}
  })
 })
 function tick(){
  const now=performance.now(),dt=Math.min(.08,(now-last)/1000)
  last=now;time+=dt;frame++
  const {inventory,fruit,trees,troop,food}=world
  const all=[...players.values()],actors=all.map(m=>m.actor)
  for(const f of fruit)if(f.ready<=time)f.ready=0
  inventory.step(dt,time,false)
  for(const [uid,m] of players){
   if(Date.now()-m.last>1000)m.keys.clear()
   if(Date.now()-m.last>90000)m.ws.terminate()
   m.step(dt)
   m.mission?.step(dt)
   const a=m.actor
   if(a.pending&&time>=a.pending){
    a.pending=0
    if(!a.tree&&!a.hand.item&&!(store.scenario&&all.some(other=>other.mission.strike(a))))troop.hit(a,time,actors)
   }
   if(frame%900===0)persist(uid,m)
  }
  troop.step(dt,time)
  if(frame%3)return
  const pack=v=>JSON.stringify(v,(_,n)=>typeof n==='number'?Math.round(n*1000)/1000:n)
  const extension=store.scenario?.snapshot(all)
  const poses=all.map(m=>pack(m.pose()))
  const npc=troop.animals.map(a=>pack([a.p.x,a.p.y,a.p.z,a.yaw,a.mode,a.health,trees.indexOf(a.tree),a.travel,a.vertical,a.hurt,a.d.strike,a.hand.snapshot(),a.d.age,...(a.hang?[[a.hang.x,a.hang.y,a.hang.z,a.hang.angle,a.hang.pull]]:[])]))
  const hidden=[]
  food.forEach((f,i)=>{if(f.ready>time)hidden.push(i)})
  const items=pack(inventory.loose.map(f=>[f.kind,...f.mesh.position.asArray(),!!f.flying,f.expires]))
  const tail=','+pack(hidden)+','+items+']'
  all.forEach((m,i)=>{
   if(m.ws.readyState!==1||m.ws.bufferedAmount>64000)return
   const near=poses.filter((_,j)=>j!==i&&V.DistanceSquared(m.actor.p,actors[j].p)<32**2)
   // Refresh distant map markers once per second. Send nearby animations at 10 Hz.
   const wild=!m.synced||frame%30===0?npc:npc.map((v,j)=>V.DistanceSquared(m.actor.p,troop.animals[j].p)<34**2?v:'null')
   m.synced=true
   const extra=extension?','+pack(m.mission.view())+','+pack(extension(m)):''
   m.ws.send('['+time+','+all.length+','+poses[i]+','+pack([...m.own(),[m.ack,time-m.applied]])+',['+near.join(',')+'],['+wild.join(',')+']'+(extra?tail.slice(0,-1)+extra+']':tail))
  })
 }
 return server
}
