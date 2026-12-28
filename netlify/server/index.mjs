import {createServer} from 'node:http'
export default createServer((req,res)=>{
 if(req.url!=='/world/status')res.statusCode=404
 res.end('Simian Survival')
})
