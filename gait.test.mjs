import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1260,height:380}})
 const errors=[]
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 await p.route('**/game.js*',async route=>{
  const response=await route.fetch()
  await route.fulfill({response,body:await response.text()+'\nwindow.study={engine,cast,scene,cam,animate,advance,V}'})
 })
 await p.goto('http://127.0.0.1:5191/')
 await p.waitForFunction(()=>window.study&&window.simian?.().clock>.35)
 const metrics=await p.evaluate(()=>{
  const {engine,cast,scene,cam,animate,advance,V}=study
  engine.stopRenderLoop()
  document.querySelector('#hud').hidden=true
  const results=[]
  for(const [id,d] of cast.entries()){
   d.base.setEnabled(true)
   for(const group of d.grips)for(const m of [group.upper,group.lower,group.end])m.setEnabled(false)
   const limbs=d.limbs.flatMap(pair=>[pair.leg.rig,pair.arm.rig])
   for(const speed of [d.walk,d.run]){
    const previous=new Map()
    let slip=0,planted=0,peak=0
    d.base.position.setAll(0)
    for(let frame=0;frame<480;frame++){
     const delta=speed/120
     d.base.position.z+=delta
     advance(d,id,1/120,delta,true,0,0,0)
     animate(d,id,frame/120,false,false,false,0)
     if(frame<120)continue
     for(const limb of limbs){
      const end=limb.end.computeWorldMatrix(true).getTranslation()
      peak=Math.max(peak,end.y-d.scale*limb.pad)
      if(!limb.contact){previous.delete(limb);continue}
      if(previous.has(limb)){
       planted++
       slip=Math.max(slip,V.Distance(previous.get(limb),end))
      }
      previous.set(limb,end)
     }
    }
    results.push({id,speed,slip,planted,peak})
   }
   for(const sign of [-1,1]){
    for(let j=0;j<100;j++)advance(d,id,1/120,0,true,sign*1.3,0,sign*.65)
    animate(d,id,0,false,false,false,0)
    if(d.head.parent!==d.body||sign*d.head.rotation.y<.8||sign*(d.head.rotation.x+(d.mesh?1.085*.94:0))<.29)throw Error('head tracking')
   }
  }
  scene.fogEnabled=false
  cam.mode=1;cam.position.set(15,102,0);cam.setTarget(new V(0,101,0))
  cam.orthoLeft=-4.35;cam.orthoRight=4.35;cam.orthoTop=1.31;cam.orthoBottom=-1.31
  window.shot=(run,phase)=>{
   cast.forEach((d,i)=>{
    const k=1.58/(26*d.scale)
    d.base.scaling.setAll(k)
    d.base.position.set(0,100,(i-1.5)*2)
    d.phase=phase;d.motion=1;d.runMix=+run;d.look=d.nod=0
    advance(d,i,.01,.01*(run?d.run:d.walk),true,0,0,0)
    animate(d,i,0,false,false,false,0)
   })
   scene.render()
  }
  return results
 })
 console.table(metrics)
 for(const [i,t] of [.15,.35,.64].entries()){
  await p.evaluate(([i,t])=>shot(i>0,t),[i,t])
  await p.screenshot({path:'test-results/stride'+i+'.png'})
 }
 assert(metrics.every(r=>r.slip<.0001&&r.planted>200&&r.peak>.065))
 assert.deepEqual(errors,[])
}finally{await b.close()}
