import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
 const page=await b.newPage({viewport:{width:940,height:610}})
 page.on('pageerror',e=>console.error(e))
 await page.route('**/game.js*',async route=>{
  const res=await route.fetch()
  await route.fulfill({response:res,body:await res.text()+'\nwindow.rigTest={hero:()=>hero,step,pose,keys,choose,jump,grip,p,view,scene,engine,hud,reset:()=>{climb=hang=perch=null;air=false;dx=dz=vy=leap=travel=0;p.set(0,0,3.4);keys.clear()}}'})
 })
 await page.goto('http://127.0.0.1:5191/')
 await page.waitForFunction(()=>window.rigTest&&simian().clock>.4)
 for(const drop of [false,true])for(let i=0;i<4;i++){
  const result=await page.evaluate(i=>{
   const {engine,scene,hero,pose,step,keys,choose,jump,grip,reset,p,view,hud}=rigTest
   engine.stopRenderLoop()
   reset();choose(i);grip();keys.add('KeyW')
   const frame=()=>{step(1/120);pose()}
   let last,planted=0
   for(let n=0;n<360&&simian().climbing;n++){
    frame()
    const points=hero().grips.map(g=>g.end.computeWorldMatrix(true).getTranslation())
    if(last&&p.y>.6&&p.y<2.6){
     const still=points.filter((q,j)=>Math.abs(q.y-last[j].y)<.0001&&Math.abs(q.z-4.19)<.001)
     if(still.length>=2)planted++
    }
    last=points
   }
   keys.clear()
   const top=simian()
   keys.add('KeyD')
   for(let n=0;n<150&&p.x<1.85;n++)frame()
   keys.add('KeyE');jump()
   for(let n=0;n<170&&!simian().hanging;n++)frame()
   keys.clear();view();hud();scene.render()
   return {top,planted,grab:simian()}
  },i)
  console.log(i,result.planted,'frames with planted grips, caught tree',result.grab.tree)
  assert(result.planted>25)
  assert(result.grab.hanging&&result.grab.tree===8)
  if(drop){
   const after=await page.evaluate(()=>{
    const {grip,step,pose}=rigTest
    grip()
    for(let n=0;n<130;n++){step(1/120);pose()}
    return simian()
   })
   assert(!after.hanging&&after.mood==='Idle'&&after.y<1.5)
   continue
  }
  if(i===3)await page.screenshot({path:'test-results/chimp-hang.png'})
  if(i===1)await page.screenshot({path:'test-results/branch-grab.png'})
  const landed=await page.evaluate(()=>{
   const {keys,step,pose}=rigTest
   keys.add('KeyW')
   for(let n=0;n<61;n++){step(1/120);pose()}
   return simian()
  })
  assert.equal(landed.tree,8)
  assert.equal(landed.y,5.7)
  assert(!landed.hanging)

 }
}finally{await b.close()}
