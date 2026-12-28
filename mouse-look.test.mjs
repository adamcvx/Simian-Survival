import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
 for(const fallback of [true,false]){
  const p=await browser.newPage({viewport:{width:1050,height:680}})
  const errors=[],packets=[]
  p.setDefaultTimeout(18000)
  p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  p.on('websocket',ws=>{
   if(ws.url().endsWith('/world/play'))ws.on('framesent',e=>packets.push(JSON.parse(e.payload)))
  })
  if(fallback)await p.addInitScript(()=>{Element.prototype.requestPointerLock=()=>Promise.reject(new Error('blocked'))})
  await p.goto('http://127.0.0.1:5193/?player=9')
  await p.click('#join')
  await p.waitForSelector('#creator[open]')
  if(await p.isVisible('#naming input'))await p.fill('#naming input','Ridge')
  await p.click('#creator .on')
  await p.waitForSelector('#study')
  await p.mouse.click(510,310)
  await p.waitForSelector('#dot:visible')
  if(!fallback)await p.waitForFunction(()=>document.pointerLockElement===document.querySelector('#world'))
  await p.mouse.move(650,270,{steps:4})
  await p.mouse.click(650,270)
  await p.waitForTimeout(320)
  const hit=packets.find(v=>v[3]==='click')
  assert.ok(hit,'missing attack')
  assert.ok(Math.abs(hit[1])>.05,'no mouse yaw '+hit)
  assert.ok(Math.abs(hit[2]-.21)>.01,'no mouse pitch '+hit)
  await p.keyboard.press('Escape')
  await p.waitForFunction(()=>!document.pointerLockElement&&document.querySelector('#dot').hidden)
  await p.mouse.click(500,300)
  await p.keyboard.press('b')
  await p.waitForSelector('#book[open]')
  assert.equal(await p.isVisible('#dot'),false)
  assert.deepEqual(errors,[])
  console.log(fallback?'Blocked pointer lock':'Native lock','passed',hit)
  await p.close()
 }
}finally{await browser.close()}
