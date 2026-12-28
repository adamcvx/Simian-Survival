// Loopback-only multiplayer playground. No production services or credentials.
import {createServer} from 'vite'
import {game} from './netlify/server/game.js'
const scenario=process.env.LOCAL_SCENARIO?(await import(process.env.LOCAL_SCENARIO)).scenario:null
const port=scenario?.port||5193
const origin='http://127.0.0.1:'+port
const saves=new Map()
const world=game({
 scenario,origin,ready:async()=>true,
 auth:req=>req.headers.cookie?.match(/(?:^|; *)playtest=([1-9])(?:;|$)/)?.[1],
 load:id=>structuredClone(saves.get(id)||{}),
 save:(id,data)=>saves.set(id,structuredClone(data))
})
world.listen(0,'127.0.0.1',async()=>{
 const vite=await createServer({
  plugins:scenario?[{name:"local-scenario",transformIndexHtml:()=>[{tag:"script",attrs:{type:"module",src:scenario.client},injectTo:"head"}]}]:[],
  cacheDir:'node_modules/.vite-playtest'+port,
  server:{host:'127.0.0.1',port,strictPort:true,proxy:{
   '/world/':{target:'http://127.0.0.1:'+world.address().port,ws:true}
  }}
 })
 await vite.listen()
 console.log('Local test world running at '+origin)
})
