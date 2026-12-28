import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:960,height:710}})
 const errors=[]
 page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 await page.route('**/silverback-view.js*',async route=>{
  const response=await route.fetch()
  await route.fulfill({response,body:(await response.text())+'\nwindow.rigTest={make,grow,d,child}'})
 })
 await page.goto('http://127.0.0.1:5193/silverback.html?rig')
 await page.waitForFunction(()=>window.ready,null,{timeout:12000})
 const checks=await page.evaluate(()=>{
  const {make,grow,d,child}=window.rigTest
  const changed=(a,b)=>a.getVerticesData('color').some((x,i)=>x!==b.getVerticesData('color')[i])
  const result=[]
  for(const channel of [0,1,2]){
   const look=[0,0,0];look[channel]=6
   const avatar=make(1,look)
   result.push(changed(avatar.adultHead,d.adultHead),changed(avatar.infant,child.infant))
   result.push((avatar.limbs[0].arm.rig.upper.geometry===d.limbs[0].arm.rig.upper.geometry)===(channel===2))
   avatar.base.dispose()
  }
  const avatar={...make(1),scale:.074}
  for(const age of [0,25,64.99,65,100]){
   avatar.age=age;grow(avatar,0)
   result.push(avatar.head.isEnabled(),avatar.head===(age<65?avatar.infant:avatar.adultHead),
    avatar.body.getChildMeshes().filter(m=>m.name==='Barrel'&&m.isEnabled()).length===1)
  }
  avatar.base.dispose()
  return result
 })
 assert.ok(checks.every(Boolean),JSON.stringify(checks))
 for(const mode of ['Idle','Walk','Run','Jump','Climb','Hang','Strike','Idle']){
  await page.getByRole('button',{name:mode,exact:true}).click()
  await page.waitForTimeout(600)
  await page.locator('main').screenshot({path:'test-results/rig-'+mode+'.png'})
 }
 assert.deepEqual(errors,[])
 console.log('Silverback poses passed')
}finally{await browser.close()}
