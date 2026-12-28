import {game} from './netlify/server/game.js'
import {chromium} from 'playwright-core'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const origin='http://127.0.0.1:5191'
let id=0
const server=game({origin,auth:()=>String(++id),load:()=>({}),save:()=>{}})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
 const errors=[]
 const pages=await Promise.all([1,2].map(async()=>{
  const p=await browser.newPage({viewport:{width:800,height:500}})
  p.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)})
  await p.route('**/online.js*',async route=>{
   const r=await route.fetch()
   await route.fulfill({response:r,body:(await r.text()).replace("button.onclick=show","button.onclick=connect").replace("location.origin.replace(/^http/,'ws')","'ws://127.0.0.1:"+server.address().port+"'")})
  })
  await p.route('**/game.js*',async route=>{
   const r=await route.fetch()
   await route.fulfill({response:r,body:await r.text()+'\nwindow.peer=()=>[...peers.values()].map(b=>[b.id,b.p.z,b.d.runMix])'})
  })
  await p.goto(origin)
  await p.waitForFunction(()=>window.simian?.().clock>.1)
  await p.click('#network')
  await p.click('#creator .orb:nth-child(3)')
  await p.click('#creator .on')
  return p
 }))
 const [a,b]=pages
 await a.waitForFunction(()=>peer().length===1)
 await a.keyboard.press('v')
 await b.waitForFunction(()=>peer()[0]?.[0]===3)
 const z=await b.evaluate(()=>peer()[0][1])
 await a.keyboard.down('w')
 await b.waitForFunction(z=>peer()[0][1]>z+1,z)
 await a.keyboard.up('w')
 console.log(await b.evaluate(()=>peer()))
 assert.equal(errors.length,0)
}finally{await browser.close();server.close()}
