import {existsSync} from 'node:fs'
import {join} from 'node:path'
import {spawn} from 'node:child_process'
import {createServer} from 'vite'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('./',import.meta.url))
const url='http://127.0.0.1:5191/'
if(process.argv.includes('--server')){
const existing=await fetch(url,{signal:AbortSignal.timeout(3000)}).catch(()=>null)
if(existing){
 if(!existing.ok||!(await existing.text()).includes('Simian Survival'))throw Error('Port 5191 is busy')
}else{
 const server=await createServer({root,server:{host:'127.0.0.1',port:5191,strictPort:true},cacheDir:'node_modules/.vite-simian'})
 await server.listen()
 console.log('Simian Survival running at '+url+' — keep this window open while playing.')
}
}else{
 const chrome=[process.env.ProgramFiles,process.env.LOCALAPPDATA,process.env['ProgramFiles(x86)']]
  .filter(Boolean).map(base=>join(base,'Google','Chrome','Application','chrome.exe')).find(path=>existsSync(path))
 if(!chrome)throw Error('Install Chrome for standalone mode')
 spawn(chrome,['--app=https://simian-survival.netlify.app/'],{detached:true,stdio:'ignore'}).unref()
}
