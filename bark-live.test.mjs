import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:980,height:580}})
 let me;const errors=[],modes=new Set()
 page.on('pageerror',e=>errors.push(e.message))
 page.on('websocket',ws=>ws.on('framereceived',({payload})=>{
  const data=JSON.parse(payload)
  if(Array.isArray(data[5]))me=data[2];if(Array.isArray(data[5]))for(const v of data[5])if(v)modes.add(v[4])
 }))
 await page.goto('http://127.0.0.1:5193/?player=7')
 await page.click('#join')
 await page.waitForSelector('#creator[open]')
 if(await page.isVisible('#naming input'))await page.fill('#naming input','Liana')
 await page.click('#creator .on')
 await page.waitForSelector('#study')

 const until=async f=>{
  for(let i=0;i<100;i++){if(me&&f())return;await page.waitForTimeout(60)}
  throw Error('Position '+JSON.stringify(me))
 }
 await until(()=>true)
 if(Math.abs(me[2])>.28){
  const k=me[2]<0?'d':'a'
  await page.keyboard.down(k)
  await until(()=>Math.abs(me[2])<.28)
  await page.keyboard.up(k)
 }
 await page.keyboard.down('w')
 await until(()=>me[4]>3.5)
 await page.waitForTimeout(350)
 console.log('contact',me.slice(2,5))
 await page.keyboard.press('e')
 await until(()=>me[8]>=0&&me[3]>1.25)
 await page.keyboard.up('w')
 await page.keyboard.down('ArrowRight')
 await page.waitForTimeout(650)
 await page.keyboard.up('ArrowRight')
 await page.waitForTimeout(500)
 console.log('climb',me.slice(2,9))
 assert(me[8]>=0)
 await page.addStyleTag({content:'#hud,#network,#study{display:none!important}'})
 await page.screenshot({path:'test-results/bark-climb.png'})
 assert.deepEqual(errors,[])
}finally{await browser.close()}
