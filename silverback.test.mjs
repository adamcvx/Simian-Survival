import {chromium} from 'playwright-core'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1050,height:750}})
 page.on('pageerror',e=>console.log(e.message))
 await page.goto('http://127.0.0.1:5193/silverback.html')
 await page.waitForFunction(()=>window.ready,null,{timeout:12000})
 for(const i of [1,0,2,3]){
  await page.locator('button').nth(i).click()
  await page.waitForTimeout(320)
  await page.locator('main').screenshot({path:'test-results/silverback-'+i+'.png'})
 }
}finally{await browser.close()}