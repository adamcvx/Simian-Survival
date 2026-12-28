// Keep look and attacks usable in embedded browsers without Pointer Lock.
export function mouseLook(canvas,dot,turn,attack,enabled,stop){
 let active=false,x=0,y=0,edge=0
 const locked=()=>document.pointerLockElement===canvas
 function toggle(on){
  active=on
  dot.hidden=!on
  edge=0
  document.body.classList.toggle('looking',on)
  if(!on)stop()
 }
 function release(){
  if(active)toggle(false)
  if(locked())document.exitPointerLock()
 }
 document.addEventListener('pointerlockchange',()=>{
  if(locked()){
   if(!active||!enabled())document.exitPointerLock()
   else edge=0
  }else if(active)toggle(false)
 })
 canvas.addEventListener('pointerdown',e=>{
  if(!enabled()||e.button!==0)return
  if(active){attack();return}
  canvas.focus({preventScroll:true})
  x=e.clientX;y=e.clientY
  toggle(true)
  // Begin with screen deltas immediately. Switch to relative motion on lock.
  try{canvas.requestPointerLock?.()?.catch(()=>{ /* stay in screen mode */ })}
  catch{ /* unsupported in some embedded browsers */ }
 })
 document.addEventListener('mousemove',e=>{
  if(!active||!enabled())return
  if(locked()){turn(e.movementX,e.movementY);return}
  turn(e.clientX-x,e.clientY-y)
  x=e.clientX;y=e.clientY
  edge=x<24?x/24-1:x>innerWidth-24?1-(innerWidth-x)/24:0
 })
 document.addEventListener('mouseleave',()=>{edge=0})
 window.addEventListener('blur',release)
 return {release,active:()=>active,step(dt){
  if(!active)return
  if(!enabled())return release()
  if(edge&&!locked())turn(edge*690*dt,0)
 }}
}
