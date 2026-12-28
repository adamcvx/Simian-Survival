import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1100,height:700}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/game.js*',async route=>{
  const res=await route.fetch()
  await route.fulfill({response:res,body:await res.text()+
  '\nwindow.wild={engine,scene,step,pose,view,hud,inventory,troop,p,choose,useSkill}'})
 })
 await page.goto('http://127.0.0.1:5191/')
 await page.waitForFunction(()=>window.wild&&simian().clock>.3)
 const result=await page.evaluate(()=>{
  const {engine,scene,step,pose,view,hud,inventory,troop,p,choose,useSkill}=wild
  engine.stopRenderLoop()
  const a=troop.animals[1]
  choose(3)
  a.truce=simian().clock+3 // Isolate the projectile from territorial strikes.
  a.p.set(-.46,0,2.5);a.mode='idle';a.wait=9
  const tick=n=>{for(let i=0;i<n;i++){step(1/90);pose()}}
  const load=()=>{
   inventory.poop(0);tick(36);inventory.interact(0);pose()
   if(inventory.item!=='poo')throw Error('Missing projectile')
  }
  load();inventory.interact(0);tick(36)
  inventory.interact(0);pose()
  inventory.toss(-1.57,.21);tick(60)
  const miss=a.health
  load();inventory.toss(0,.21);tick(16)
  view();hud();scene.render()
  return [miss,a.health,a.mode]
 })
 console.log(result)
 assert.deepEqual(result,[100,85,'flee'])
 await page.screenshot({path:'test-results/troop.png'})
 const stats=await page.evaluate(()=>{
  const {step,troop,inventory}=wild
  const modes=new Set()
  for(let i=0;i<3600;i++){
   step(1/30)
   for(const a of troop.animals){
    modes.add(a.mode)
    if(!Number.isFinite(a.p.x+a.p.z+a.p.y))throw Error('invalid position')
   }
  }
  return {modes:[...modes],counts:troop.animals.map(a=>[a.meals,a.drinks,a.climbs])}
 })
 console.log(stats)
 for(const m of ['follow','roam','up','down','perch','feed','sip'])assert(stats.modes.includes(m))
 for(let id=0;id<4;id++)for(let j=0;j<2;j++)assert(stats.counts.some((row,i)=>i%4===id&&row[j]>0))
 assert.deepEqual(errors,[])
}finally{await browser.close()}
