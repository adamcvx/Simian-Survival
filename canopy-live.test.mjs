import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:980,height:580}})
 const errors=[],modes=new Set()
 page.on('pageerror',e=>errors.push(e.message))
 page.on('websocket',ws=>ws.on('framereceived',({payload})=>{
  const data=JSON.parse(payload)
  if(Array.isArray(data[5]))for(const v of data[5])if(v)modes.add(v[4])
 }))
 await page.goto('http://127.0.0.1:5193/?player=8')
 await page.click('#join')
 await page.waitForSelector('#creator[open]')
 if(await page.isVisible('#naming input'))await page.fill('#naming input','Liana')
 await page.click('#creator .on')
 await page.waitForSelector('#study')
 const expected=['branch','swing','leap','vault']
 for(let i=0;i<60&&!expected.every(m=>modes.has(m));i++)await page.waitForTimeout(1000)
 console.log([...modes],errors)
 assert.deepEqual(errors,[])
 for(const m of expected)assert(modes.has(m),m)
}finally{await browser.close()}
