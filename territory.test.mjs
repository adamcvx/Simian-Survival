import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {grow,stage,maturity} from './growth.js'
const model={scale:1,root:{scaling:{setAll(){}}}}
for(const [delta,expected] of [[0,0],[.25,1],[.4,2],[.35,3],[.1,3]]){
 const before=model.scale
 grow(model,delta*maturity)
 assert.equal(stage(model.age),expected)
 if(delta&&before<1.12)assert(model.scale>before)
}
assert.equal(model.age,100)
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1150,height:800}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/game.js*',async route=>{
  const r=await route.fetch()
  await route.fulfill({response:r,body:await r.text()+'\nwindow.arena={engine,troop,step,pose,hud,view,scene,p,choose,cast,reset(){yaw=facing=0}}'})
 })
 await page.goto('http://127.0.0.1:5191/')
 await page.waitForFunction(()=>window.arena&&simian().clock>.25)
 const result=await page.evaluate(()=>{
  const {troop,engine,step,pose,choose,cast,reset}=arena
  engine.stopRenderLoop();choose(3);reset()
  const tick=n=>{for(let i=0;i<n;i++)step(1/90);pose()}
  const members=troop.animals
  for(const a of members){
   a.hand.reset();a.mode='idle';a.wait=100;a.tree=a.enemy=null;a.health=100
   a.truce=100;a.territory.peace=0
  }
  const [defender,rival]=members
  defender.territory.x=0;defender.territory.z=0
  defender.p.set(-.45,0,2);rival.p.set(.45,0,2)
  defender.truce=rival.truce=0
  tick(160)
  const struck=defender.health<100&&rival.health<100
  const fighting=defender.enemy===rival&&rival.enemy===defender
  rival.p.set(18,0,2)
  tick(4)
  const disengaged=!defender.enemy&&!rival.enemy
  for(const a of members){a.truce=100;a.p.copyFrom(a.home)}
  defender.p.set(0,0,.68);defender.health=100;defender.wait=40;defender.mode='idle'
  cast[3].age=32;choose(1);choose(3)
  tick(1)
  return {struck,fighting,disengaged,teams:new Set(members.map(b=>b.leader)).size}
 })
 console.log(result)
 assert.deepEqual(result,{struck:true,fighting:true,disengaged:true,teams:8})
 await page.keyboard.press('r')
 const health=await page.evaluate(()=>{
  for(let i=0;i<30;i++)arena.step(1/90)
  return arena.troop.animals[0].health
 })
 assert(health<100)
 await page.reload()
 await page.waitForFunction(()=>window.arena&&simian().clock>.25)
 await page.keyboard.press('v')
 assert(await page.evaluate(()=>simian().age>=32&&simian().age<33))
 assert.deepEqual(errors,[])
 console.log('Growth, local save, contested territory, disengagement and player strike passed')
}finally{await browser.close()}
