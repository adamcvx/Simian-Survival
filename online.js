import {createCharacter} from './creator.js'
import {requestPasswordRecovery,recoverPassword,login,signup,logout,getUser,handleAuthCallback} from '@netlify/identity'
const $=id=>document.getElementById(id)
export function network(sample,receive){
 const button=$('network'),dialog=$('lobby'),form=$('account'),message=$('message')
 let lastInput=Date.now()
 for(const type of ['keydown','pointerdown','mousemove','visibilitychange'])document.addEventListener(type,()=>{lastInput=Date.now()})
 let sentAt=0,previous, socket,active=false,received=false,retries=0,last=0
 const online=()=>active
 function send(event){
  if(socket?.readyState!==1||!received)return
  const input=JSON.stringify([...sample(),event])
  if(!event&&input===previous&&Date.now()-sentAt<500)return
  socket.send(input);previous=input;sentAt=Date.now()
 }
 function connect(){
  active=true;received=false;dialog.close()
  button.textContent='Joining…'
  socket=new WebSocket(location.origin.replace(/^http/,'ws')+'/world/play')
  last=Date.now()
  socket.onmessage=e=>{
   const data=JSON.parse(e.data)
   if(data.create){
    last=Date.now()
    createCharacter(data.id,choice=>{last=Date.now();socket.send(JSON.stringify(choice))},()=>{
     active=false;socket.close();button.textContent='Play online';show()
    })
    return
   }
   last=Date.now();button.dataset.played='1';received=true;retries=0
   button.textContent=data[1]+' online · Leave'
   receive(data)
  }
  socket.onclose=e=>{
   if(!active)return
   if($('creator').open){$('creator').close();return}
   if(e.code===4401||e.code===4409||e.code===4413||++retries>5){
    active=false
    if(received||button.dataset.played){alert(e.reason||'World unavailable');location.replace(location.pathname);return}
    message.textContent=e.reason||'World unavailable. Try again shortly.'
    button.textContent='Play online';dialog.showModal();return
   }
   button.textContent='Reconnecting…'
   setTimeout(()=>{if(active)connect()},retries*1300)
  }
 }
 setInterval(()=>{
  if(!active)return
  if($('creator').open)return
  if(document.hidden&&Date.now()-lastInput>120000){active=false;socket.close();location.replace(location.pathname);return}
  if(Date.now()-last>15000)socket?.close()
  else send()
 },60)
 async function show(){
  if(active){active=false;socket?.close();location.replace(location.pathname);return}
  if(location.hostname!=='simian-survival.netlify.app'){
   window.open('https://simian-survival.netlify.app/?join','_blank','noopener');return
  }
  dialog.showModal()
  form.hidden=true;$('signed').hidden=true
  message.textContent='Checking session…'
  const user=await getUser()
  form.hidden=!!user;$('signed').hidden=!user
  message.textContent=user?'Signed in as '+user.email:'New here? Register, then confirm your email. Online progress is separate from solo play.'
 }
 button.onclick=show
 $('closeLobby').onclick=()=>dialog.close()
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
 else if(location.search==='?join')show()
 return {send,online}
}
