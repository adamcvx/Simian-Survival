import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
 const page=await b.newPage({viewport:{width:1100,height:700}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/game.js*',async route=>{
  const res=await route.fetch()
  await route.fulfill({response:res,body:await res.text()+`
  window.test={step,pose,view,hud,scene,keys,engine,p,trees,move:(x,z)=>{hang=climb=perch=null;air=false;mood="Idle";p.set(x,ground(x,z),z);yaw=0;facing=Math.PI},run(i,t){
   keys.clear();choose(i);energy=100;air=winded=false;leap=vy=dx=dz=0;climb=hang=null
   perch=trees[trees.findIndex(o=>o.x===0&&o.z===5)]
   p.set(2,perch.top,5);yaw=0;lowerToBranch()
   keys.add('ShiftLeft');keys.add('KeyD')
   const frame=()=>{step(1/120);pose()}
   frame()
   for(let j=0;j<t;j++)frame()
   if(i===3){
    if(hero.mesh||hero.grips.length!==4)throw Error('Expected voxel chimp')
    for(const g of hero.grips.filter(g=>g.hand)){
     const wrist=g.end.computeWorldMatrix(true).getTranslation()
     if(!g.curl.isEnabled()||Math.abs(wrist.y-hang.tree.top)>.001)throw Error('Missed branch grip')
    }
   }
   const angle=hang.angle,spin=hang.spin
   if(t<0)return
   jump()
   const vx=dx,up=vy
   keys.clear()
   for(let j=0;j<240&&air;j++)frame()
   return {angle,spin,vx,up,x:p.x,grab:hang?.tree.x??climb?.x,land:perch?.x}
  }}`})
 })
 await page.goto('http://127.0.0.1:5191/')
 await page.waitForFunction(()=>window.test&&simian().clock>.3)
 const data=await page.evaluate(()=>{
  test.engine.stopRenderLoop()
  return [0,1,2,3].map(i=>[0,16,28,36,48,59,70,88].map(t=>{
   const r=test.run(i,t)
   return [t,+r.vx.toFixed(1),+r.x.toFixed(1),r.grab??r.land??'-']
  }))
 })
 for(const [i,samples] of data.entries()){
  const peak=Math.max(...samples.map(s=>s[1]))
  assert(peak>samples[0][1]+1)
  assert(samples.some(s=>s[3]===8&&s[1]>samples[0][1]+1))
  console.log(i,'release speed',samples[0][1],'to',peak,'with successful transfer')
 }
 assert(data[0][2][1]>data[1][2][1]&&data[2][2][1]>data[1][2][1])
 await page.evaluate(()=>{test.run(3,-1);test.keys.clear();test.move(0,0);test.pose();test.view();test.hud();test.scene.render()})
 await page.screenshot({path:'test-results/chimp.png'})
 await page.keyboard.press('m')
 await page.evaluate(()=>test.hud())
 await page.screenshot({path:'test-results/map.png'})
 await page.keyboard.press('m')
 for(const [x,z,name] of [[20,0,'river'],[-39,56,'mountains'],[48,-47,'savanna'],[58,29,'coast']]){
  await page.evaluate(([x,z])=>{test.move(x,z);test.pose();test.view();test.hud();test.scene.render()},[x,z])
  await page.screenshot({path:'test-results/'+name+'.png'})
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
