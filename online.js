import {start} from './game.js'
import {createCharacter} from './creator.js'
import {requestPasswordRecovery,recoverPassword,login,signup,logout,getUser,handleAuthCallback} from '@netlify/identity'
const $=id=>document.getElementById(id)
const playtest=import.meta.env.DEV&&['http://127.0.0.1:5193','http://127.0.0.1:5194','http://127.0.0.1:5195','http://127.0.0.1:5196','http://127.0.0.1:5197','http://127.0.0.1:5198'].includes(location.origin)
function network(){
 const button=$('network'),dialog=$('lobby'),form=$('account'),message=$('message')
 let lastInput=Date.now()
 for(const type of ['keydown','pointerdown','mousemove','visibilitychange'])document.addEventListener(type,()=>{lastInput=Date.now()})
 let sentAt=0,previous, socket,active=false,received=false,retries=0,last=0
 const online=()=>active&&received
 let game,slot,name,sequence=0
 function send(event){
  if(socket?.readyState!==1||!online()||!game)return
  const input=JSON.stringify([...game.sample(),event])
  if(!event&&input===previous&&Date.now()-sentAt<500)return
  const packet=[...game.sample(),event,++sequence]
  socket.send(JSON.stringify(packet))
  game.record(packet,performance.now()/1000)
  previous=input;sentAt=Date.now()
 }
 function connect(){
  active=true;received=false;previous=null;dialog.close()
  $('waiting').textContent='Loading your characters…'
  socket=new WebSocket(location.origin.replace(/^http/,'ws')+'/world/play')
  last=Date.now()
  socket.onmessage=e=>{
   const data=JSON.parse(e.data)
   last=Date.now()
   if(data.characters){
    if(game){
     if(data.characters[slot]?.name!==name)return location.reload()
     socket.send(JSON.stringify({slot}))
     return
    }
    createCharacter(data,choice=>{
     last=Date.now();slot=choice.slot;name=choice.name
     if(choice.op==='delete'){$('waiting').textContent='Updating characters…';socket.send(JSON.stringify(choice));return}
     $('waiting').textContent='Entering the forest…'
     socket.send(JSON.stringify(choice))
    },()=>{
     active=false;socket.close();show()
    })
    return
   }
   received=true;retries=0
   button.textContent=name+' · '+data[1]+' online · Leave'
   if(game)game.receive(data)
   else{
    document.body.classList.add('playing')
    game=start({online,send},data)
   }
  }
  socket.onclose=e=>{
   if(!active)return
   received=false
   document.exitPointerLock?.()
   if($('creator').open){$('creator').close();return}
   if(e.code>=4400&&e.code<4500||++retries>5){
    active=false
    if(game){alert(e.reason||'World unavailable');location.reload();return}
    show().then(()=>message.textContent=e.reason||'World unavailable. Try again shortly.')
    return
   }
   button.textContent=$('waiting').textContent='Reconnecting…'
   setTimeout(()=>{if(active)connect()},retries*1300)
  }
 }
 setInterval(()=>{
  if(!active)return
  if($('creator').open)return
  if(document.hidden&&Date.now()-lastInput>120000){active=false;socket.close();location.replace(playtest?location.href:location.pathname);return}
  if(Date.now()-last>15000)socket?.close()
  else send()
 },60)
 async function show(){
  if(active){active=false;socket?.close();location.replace(playtest?location.href:location.pathname);return}

  if(playtest){
   const id=new URLSearchParams(location.search).get('player')||'1'
   document.cookie='playtest='+(/^[1-9]$/.test(id)?id:'1')+'; Path=/; SameSite=Strict'
   $('signed').hidden=false;form.hidden=true
   $('signout').hidden=true
   message.textContent=(window.localScenario?.title||'Local multiplayer test')+' · Temporary saves · Player '+id
   dialog.showModal()
   return
  }
  dialog.showModal()
  form.hidden=true;$('signed').hidden=true
  message.textContent='Checking session…'
  const user=await getUser()
  form.hidden=!!user;$('signed').hidden=!user
  message.textContent=user?'Signed in as '+user.email:'New here? Register, then confirm your email. Choose your character after signing in.'
 }
 button.onclick=show
 dialog.oncancel=e=>e.preventDefault()
 $('signout').onclick=async()=>{await logout();await show()}
 $('join').onclick=connect
 form.onsubmit=async e=>{
  e.preventDefault()
  const email=$('mail').value.trim(),password=$('pass').value
  message.textContent='Please wait…'
  try{
   if(e.submitter?.value==='register'){
    await signup(email,password)
    message.textContent='Check your email to confirm your account.'
   }else{
    await login(email,password)
    connect()
   }
   form.reset()
  }catch(err){message.textContent=err.message}
 }
 $('forgot').onclick=async()=>{
  if(!$('mail').reportValidity())return
  try{
   await requestPasswordRecovery($('mail').value.trim())
   message.textContent='Check your inbox for a reset link.'
  }catch(err){message.textContent=err.message}
 }
 const recovery=new URLSearchParams(location.hash.slice(1)).get('recovery_token')
 if(recovery){
  history.replaceState(null,'',location.pathname)
  dialog.showModal();form.hidden=true;$('reset').hidden=false
  dialog.addEventListener('close',()=>{$('reset').hidden=true},{once:true})
  $('reset').onsubmit=async e=>{
   e.preventDefault()
   try{
    await recoverPassword(recovery,$('newPass').value)
    $('reset').reset();$('reset').hidden=true
    await show()
   }catch(err){message.textContent=err.message}
  }
 }else if(location.hash.includes('token'))handleAuthCallback().then(show).catch(()=>{dialog.showModal();message.textContent='Invalid or expired link.'})
 else show()
}
if(location.hostname==='simian-survival.netlify.app')network()
else if(playtest)network()
else location.replace('https://simian-survival.netlify.app/')
