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
 const pages=await Promise.all([1,2].map(async i=>{
  const p=await browser.newPage({viewport:{width:800,height:500}})
  p.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)})
  await p.route('**/online.js*',async route=>{
   const r=await route.fetch()
   await route.fulfill({response:r,body:(await r.text()).replace("if(location.hostname==='simian-survival.netlify.app')","if(true)").replace("else show()","else connect()").replace("location.origin.replace(/^http/,'ws')","'ws://127.0.0.1:"+server.address().port+"'")})
  })
  await p.route('**/game.js*',async route=>{
   const r=await route.fetch()
   await route.fulfill({response:r,body:(await r.text()).replace('let snapshot=null','let snapshot=null;window.peer=()=>[...peers.values()].map(b=>[b.id,b.p.z,b.d.runMix])')})
  })
  p.setDefaultTimeout(30000);await p.goto(origin)
  await p.fill('#naming input','Player'+i)
  assert.equal(await p.isVisible('#world'),false)
  await p.locator('#creator section div').first().locator('button').nth(i).click()
  await p.click('#creator .orb:nth-child(3)')
  await p.click('#creator .on')
  return p
 }))
 const [a,b]=pages
 await a.waitForFunction(()=>window.peer?.().length===1)
 await a.keyboard.press('v')
 await b.waitForFunction(()=>window.peer?.()[0]?.[0]===1)
 const z=await b.evaluate(()=>peer()[0][1])
 await a.keyboard.down('w')
 await b.waitForFunction(z=>peer()[0][1]>z+1,z)
 await a.keyboard.up('w')
 await a.keyboard.press('b')
 await a.waitForSelector('#book[open]')
 await a.click('#book nav button:nth-child(2)')
 await a.waitForSelector('#book article')
 await a.keyboard.press('Escape')
 const roster=await browser.newPage({viewport:{width:1100,height:710}})

 await roster.route('**/online.js*',async route=>{
  const r=await route.fetch()
  await route.fulfill({response:r,body:(await r.text()).split("if(location.hostname===")[0]+`createCharacter({last:0,limit:5,characters:[{name:'Saffron',id:2,look:[0,0,0],age:37},{name:'Juniper',id:0,look:[2,3,4],age:5}]},()=>{},()=>{})`})
 })
 await roster.goto(origin)
 await roster.waitForSelector('.slot')
 await roster.waitForTimeout(850)
 await roster.screenshot({path:'test-results/characters.png'})
 await roster.click('#remove')
 await roster.fill('#confirmDelete input','Wrong')
 assert(await roster.isDisabled('.erase'))
 await roster.click('#confirmDelete .cancel')
 await roster.click('.add')
 await roster.click('.back')
 assert.equal(await roster.locator('.slot').count(),2)
 assert.equal(errors.length,0)
}finally{await browser.close();server.close()}
