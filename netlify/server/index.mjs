import {game} from './game.js'
const origin='https://simian-survival.netlify.app'
async function sql(sql,...args){
 const r=await fetch(process.env.TURSO_DATABASE_URL.replace('libsql:','https:')+'/v2/pipeline',{
  method:'POST',signal:AbortSignal.timeout(7000),
  headers:{Authorization:'Bearer '+process.env.TURSO_AUTH_TOKEN,'Content-Type':'application/json'},
  body:JSON.stringify({requests:[{type:'execute',stmt:{sql,args:args.map(value=>({type:'text',value}))}},{type:'close'}]})
 })
 if(!r.ok)throw Error('Database unavailable')
 return (await r.json()).results[0].response.result.rows
}
let schema
function ready(){
 return schema??=sql('CREATE TABLE IF NOT EXISTS simian_saves (user_id TEXT PRIMARY KEY, data TEXT NOT NULL, updated INTEGER)').catch(e=>{schema=null;throw e})
}
export default game({
 origin,ready,
 async auth(req){
  const jwt=req.headers.cookie?.match(/(?:^|;\s*)nf_jwt=([^;]+)/)?.[1]
  if(!jwt)return
  const r=await fetch(origin+'/.netlify/identity/user',{headers:{Authorization:'Bearer '+decodeURIComponent(jwt)},signal:AbortSignal.timeout(6500)})
  if(r.ok)return (await r.json()).id
 },
 async load(id){
  await ready()
  const rows=await sql('SELECT data FROM simian_saves WHERE user_id=?',id)
  return JSON.parse(rows[0]?.[0]?.value||'{}')
 },
 save:(id,data)=>sql('INSERT OR REPLACE INTO simian_saves VALUES(?,?,unixepoch())',id,JSON.stringify(data))
})
