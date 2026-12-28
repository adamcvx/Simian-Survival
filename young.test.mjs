import {chromium} from 'playwright-core'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1440,height:748}})
 page.on('pageerror',e=>console.error(e.message))
 await page.route('**/young.html',r=>r.fulfill({contentType:'text/html',body:`<!DOCTYPE html><body style="background:#102820;color:#ffdda2;font:bold 15px system-ui;text-align:center;margin:0"><h3>INFANT &nbsp; / &nbsp; ADULT</h3><canvas width="1440" height="650"></canvas><div style="display:grid;grid-template-columns:repeat(4,1fr)"><span>CAPUCHIN</span><span>GORILLA</span><span>ORANGUTAN</span><span>CHIMPANZEE</span></div><script type="module" src="/primates.js"></script>`}))
 await page.route('**/primates.js*',async route=>{
 const response=await route.fetch()
 const script=(await response.text()).split('const primate=')[0]+`
 import {grow} from '/growth.js'
 import {climbingPose} from '/climbing.js'
 import {advance} from '/gait.js'
 const make=models(scene,shadows)
 cam.position.set(0,13,140);cam.setTarget(new V(0,3,0))
 cam.orthoLeft=-85;cam.orthoRight=85;cam.orthoTop=39;cam.orthoBottom=-39
 for(let i=0;i<4;i++)for(const age of [0,100]){
  const d={...make(i),age,scale:1,walk:3,run:6}
  d.base.position.set((1.5-i)*42.5,age?-27:13,0)
  for(const m of d.tail)m.origin=m.position.clone()
  grow(d,0)
  if(d.infant.isEnabled()!==(age===0))throw Error('Wrong model')
  advance(d,i,.01,0,true,0,0,0)
  animate(d,i,0,false,false,false,0)
  climbingPose(d,i,d.base.position,0,null,null,0,0)
  d.base.rotation.y=.32
 }
 engine.runRenderLoop(()=>scene.render())
 await scene.whenReadyAsync()
 window.ready=true
 `
 await route.fulfill({response,body:script})
 })
 await page.goto('http://127.0.0.1:5193/young.html')
 await page.waitForFunction(()=>window.ready,null,{timeout:12000})
 await page.waitForTimeout(600)
 await page.screenshot({path:'test-results/young.png'})
}finally{await browser.close()}