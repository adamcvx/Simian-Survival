import {Vector3 as V} from '@babylonjs/core/Maths/math.vector.js'
import {reachHand} from './gait.js'

const {hypot,cos,sin,abs,max,min,round}=Math
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const range=(a,b)=>a.d.scale*16+b.d.scale*6+.15
const able=a=>a.health>35&&a.d.age>=65&&!a.tree&&!a.hand.item&&a.mode!=='flee'&&a.mode!=='sip'
const safe=(a,time)=>able(a)&&!(a.truce>time)&&!a.enemy
function facing(a,b){
 const x=b.p.x-a.p.x,z=b.p.z-a.p.z
 return x*sin(a.yaw)+z*cos(a.yaw)>=.48*hypot(x,z)
}
export function strikePose(d,time){
 const t=(time-d.strike)/.52
 if(!(t>=0&&t<1))return
 const arm=d.limbs[1].arm.rig
 const reach=Math.sin(Math.PI*min(1,t/.84))**2
 const hand=new V(arm.track*(1-.84*reach),14-3*reach,2+14*reach)
 reachHand(arm,V.Lerp(arm.end.position,hand,min(1,t*7,(1-t)*6)))
}

// A dispute belongs to the invaded territory. Breaking contact or leaving
// that territory ends the chase, even if the other troop still has health.
export function disputes(groups,trees,path,idle,move,player,flash){
 let next=0
 const fighters=groups.flat()
 const open=(a,b)=>!trees.some(t=>{
  const x=b.p.x-a.p.x,z=b.p.z-a.p.z
  const u=max(0,min(1,((t.x-a.p.x)*x+(t.z-a.p.z)*z)/(x*x+z*z||1)))
  return abs(t.x-a.p.x-u*x)<.84&&abs(t.z-a.p.z-u*z)<.84
 })
 function engage(a,b,territory,time){
  a.enemy=b;a.border=territory;a.until=time+8;a.route=[];a.mode='fight'
  a.routeTime=0;a.target=null
 }
 function withdraw(a,time,retreat){
  a.enemy=null;a.pending=null;a.truce=time+18
  idle(a,.5)
  if(retreat){
   const route=path(a.p,a.home)
   if(route.length){a.mode='flee';a.route=route}
  }
 }
 function hurt(a,attacker,time){
  const damage=round(7+attacker.d.scale*93)
  if(a===player||a.online){a.hurt(damage);return}
  a.health=max(0,a.health-damage);a.hurt=.32
  if(attacker===player||attacker.online){
   const player=attacker
   flash(a.d.name+' struck')
   if(able(a))engage(a,player,a.territory,time)
   else if(!a.tree&&!a.hand.item)withdraw(a,time,true)
   for(const guard of groups[a.group]){
    if(guard!==a&&safe(guard,time)&&gap(guard.p,a.p)<6&&gap(player.p,a.territory)<a.territory.radius)
     engage(guard,player,a.territory,time)
   }
  }
  if(!a.health){
   a.hand.reset();a.tree=a.enemy=null;a.respawn=time+30
  }
 }
 function connects(a,b){
  return b.health>0&&!b.tree&&gap(a.p,b.p)<=range(a,b)&&abs(a.p.y-b.p.y)<.66&&facing(a,b)&&open(a,b)
 }
 function start(time){
  if(player.cool>time||player.tree||player.hand.item)return false
  player.cool=time+.76;player.pending=time+.21;player.d.strike=time
  return true
 }
 function update(time){
  if(player.pending&&time>=player.pending){
   player.pending=0
   if(!player.tree&&!player.hand.item){
    const victim=fighters.filter(b=>connects(player,b)).sort((a,b)=>gap(a.p,player.p)-gap(b.p,player.p))[0]
    if(victim)hurt(victim,player,time)
   }
  }
  if(time<next)return
  next=time+.6
  for(const team of groups){
   const land=team[0].territory
   if(land.peace>time)continue
   const guards=team.filter(a=>safe(a,time)&&gap(a.p,land)<land.radius)
   if(!guards.length)continue
   const visitor=fighters.find(b=>b.group!==team[0].group&&safe(b,time)&&gap(b.p,land)<land.radius-1&&
    guards.some(a=>gap(a.p,b.p)<8&&open(a,b)))
   if(!visitor)continue
   const guard=guards.sort((a,b)=>gap(a.p,visitor.p)-gap(b.p,visitor.p))[0]
   engage(guard,visitor,land,time);engage(visitor,guard,land,time)
   land.peace=visitor.territory.peace=time+32
   for(const young of [...team,...groups[visitor.group]]){
    if(young.d.age<65&&!young.tree&&!young.hand.item&&gap(young.p,visitor.p)<7)withdraw(young,time,true)
   }
  }
 }
 function act(a,dt,time){
  const b=a.enemy
  if(!b)return false
  const delta=gap(a.p,b.p)
  if(!able(a)||b.disconnected||!b.health||b.tree||time>a.until||delta>10||
     gap(b.p,a.border)>a.border.radius+1||gap(a.p,a.border)>a.border.radius+1||
     (b!==player&&!b.online&&(!able(b)||b.enemy!==a))){
   withdraw(a,time,a.health<=35||a.border!==a.territory)
   return true
  }
  const angle=Math.atan2(b.p.x-a.p.x,b.p.z-a.p.z)-a.yaw
  a.yaw+=Math.atan2(sin(angle),cos(angle))*(1-Math.exp(-dt*13))
  if(a.pending&&time>=a.pending){
   a.pending=0
   if(connects(a,b))hurt(b,a,time)
  }
  if(delta>range(a,b)*.86||!open(a,b)){
   if(time>=a.routeTime){
    a.routeTime=time+.32
    a.route=open(a,b)?[b.p]:path(a.p,b.p)
   }
   if(a.route.length&&move(a,a.route.at(-1),dt,a.d.walk))a.route.pop()
  }else if(!(a.cool>time)&&connects(a,b)){
   a.cool=time+1.38;a.pending=time+.21;a.d.strike=time
  }
  return true
 }
 return {start,update,act,hit(a,time,others){
  const victim=fighters.concat(others).filter(b=>a!==b&&connects(a,b)).sort((b,c)=>gap(b.p,a.p)-gap(c.p,a.p))[0]
  if(victim)hurt(victim,a,time)
 }}
}
