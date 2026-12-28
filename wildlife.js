import {barkRadius,resolveTrunk,canGrip} from './bark.js'
import {explore,treetop} from './canopy-ai.js'
import {woodFloor} from './wood.js'
import {disputes,strikePose} from './melee.js'
import {grow} from './growth.js'
import {Vector3 as V} from '@babylonjs/core/Maths/math.vector.js'
import {Color3} from '@babylonjs/core/Maths/math.color.js'
import {ground,edge} from './world.js'
import {animate,advance} from './gait.js'
import {climbingPose} from './climbing.js'

const {hypot,abs,min,max,round,sin,cos,atan2}=Math
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const clamp=(n,lo,hi)=>min(hi,max(lo,n))

// Reuse one walkability grid for the whole troop. Search only when choosing
// a destination. The last few steps onto the trunk are handled by climbing IK.
function trails(trees){
 const w=2*edge+1,N=w*w
 const key=(x,z)=>(round(z)+edge)*w+round(x)+edge
 const point=i=>({x:i%w-edge,z:Math.floor(i/w)-edge})
 const blocked=new Uint8Array(N),wet=new Uint8Array(N)
 for(let i=0;i<N;i++){
  const {x,z}=point(i)
  wet[i]=+(ground(x,z)<0)
  blocked[i]=+(abs(x)>=edge||abs(z)>=edge)
 }
 for(const t of trees)for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++){
  if(abs(t.x+x)<edge&&abs(t.z+z)<edge)blocked[key(t.x+x,t.z+z)]=1
 }
 const parent=new Int32Array(N),queue=new Int32Array(N)
 const steps=[1,-1,w,-w,w+1,w-1,1-w,-w-1]
 return (p,goal)=>{
  const start=key(p.x,p.z)
  if(goal&&(abs(goal.x)>=edge||abs(goal.z)>=edge))return []
  const end=goal?key(goal.x,goal.z):-1
  parent.fill(-1);parent[start]=start;queue[0]=start
  let n=1
  for(let i=0;i<n;i++){
   const j=queue[i]
   if(goal?j===end:wet[j]){
    const route=[]
    for(let h=j;h!==start;h=parent[h])route.push(point(h))
    if(!route.length)route.push(point(j))
    if(goal)route[0]={x:goal.x,z:goal.z}
    return route
   }
   for(const step of steps){
    const k=j+step
    if(blocked[k]||parent[k]!==-1||wet[k]&&goal&&!wet[j])continue
    if(abs(step)>1&&abs(step)!==w){
     const row=Math.sign(step)*w
     if(blocked[j+row]||blocked[k-row])continue
    }
    parent[k]=j;queue[n++]=k
   }
  }
  return []
 }
}

// Sweep a small projectile through visible, animated body-part bounds.
function entry(a,b,box){
 let near=0,far=1
 for(const axis of ['x','y','z']){
  const v=b[axis]-a[axis],lo=box.minimumWorld[axis]-.115-a[axis],hi=box.maximumWorld[axis]+.115-a[axis]
  if(abs(v)<1e-7){if(lo>0||hi<0)return Infinity;continue}
  near=max(near,min(lo/v,hi/v));far=min(far,max(lo/v,hi/v))
  if(near>far)return Infinity
 }
 return near
}

export function wildlife(make,cast,trees,fruit,inventory,player,flash,actor){
 const path=trails(trees)
 const food=[...fruit,...inventory.sources]
 const canopy=new Map()
 for(const t of trees){
  const f=t.wood?.fruit||{x:2.56,z:0}
  canopy.set((t.x+f.x)+','+(t.z+f.z),t)
 }
 const treeOf=f=>canopy.get(f.x+','+f.z)
 const animals=[]
 const homes=[[-12,6],[-28,17],[-23,-11],[5,6],[47,18],[-63,60],[-49,48],[44,1]].map(([x,z])=>({x,z,radius:12}))
 const starts=Array.from({length:homes.length*4},(_,i)=>{
  const {x,z}=homes[i%4+4*Math.floor(i/16)],slot=Math.floor(i/4)%4
  return [x+[-2,1,3,-1][slot],z+[0,3,-2,-3][slot]]
 })
 for(const [i,[x,z]] of starts.entries()){
  const id=i%4,{name,scale,walk,run,climb,jump}=cast[id]
  const d={...make(id),name,scale,walk,run,climb,jump}
  const slot=Math.floor(i/4)%4,group=id+4*Math.floor(i/16)
  d.age=[100,76,43,9][slot]
  grow(d,0)
  for(const m of d.tail)m.origin=m.position.clone()
  const p=new V(x,ground(x,z),z)
  for(let j=0;j<10&&(!path(p,p).length||ground(p.x,p.z)<0||trees.some(t=>dist(t,p)<2));j++){
   p.x+=1;p.y=ground(p.x,p.z)
  }
  const a={id,d,p,slot,group,territory:homes[group],home:p.clone(),yaw:Math.PI,mode:'idle',wait:.5+i%5*.6,health:100,
   food:slot===1?44:72+i%15,water:slot===2?43:78,travel:0,vertical:0,
   tree:null,route:[],hurt:0,meals:0,drinks:0,climbs:0,parts:d.root.getChildMeshes()}
  a.hand=inventory.hands(p,(kind,value)=>{
   if(kind==='water'){a.water=min(100,a.water+10);a.drinks++}
   else{a.food=min(100,a.food+value);a.meals++}
  })
  animals.push(a)
 }
 const groups=homes.map((_,i)=>animals.filter(a=>a.group===i))
 const combat=disputes(groups,trees,path,idle,move,actor,flash)
 // Stable seniority breaks ties when the whole troop has matured.
 function coordinate(group){
  const living=group.filter(a=>a.health>0)
  const leader=living.reduce((old,a)=>!old||old.d.age<a.d.age?a:old,null)
  if(!leader)return
  for(const a of living){
   a.leader=leader
   const gap=dist(a.p,leader.p)
   a.waiting=false
   if(a!==leader&&a.mode==='roam'&&gap>(a.d.age<65?6:10))idle(a,.05)
  }
  const children=living.filter(a=>a.d.age<65&&a!==leader)
  const far=children.some(a=>dist(a.p,leader.p)>9)
  leader.waiting=far&&leader.mode==='roam'
  leader.pace=children.length?.57:.76
 }
 function follow(a){
  const leader=a.leader
  const gap=dist(a.p,leader.p)
  if(a===leader||gap<(a.d.age<65?3.5:5.5))return false
  const goal=leader.route.length?leader.route[0]:leader.p
  for(let i=0;i<6;i++){
   const angle=a.slot*2.1+i*.9+leader.yaw
   const r=a.d.age<65?2:3
   const x=round(goal.x+r*sin(angle)),z=round(goal.z+r*cos(angle))
   if(ground(x,z)<0||trees.some(t=>hypot(x-t.x,z-t.z)<1.8))continue
   a.route=path(a.p,{x,z})
   if(a.route.length){a.mode='follow';a.chase=.95;return true}
  }
  return false
 }
 function idle(a,wait=1+Math.random()*3){
  a.visit=null;a.mode='idle';a.wait=wait;a.route=[];a.target=null
 }
 function plan(a,time){
  const {p}=a
  a.visit=null
  if(a.water<52){
   a.route=path(p,null)
   if(a.route.length){a.mode='water';return}
  }
  if(a.food>35&&dist(p,a.leader.p)>8&&follow(a))return
  const hungry=a.food<56
  const climb=!hungry&&Math.random()<.22
  if(climb&&trees[0]?.wood){
   const nearby=trees.filter(t=>dist(t,a.leader.p)<13&&dist(t,p)<14&&abs(t.x)<edge-2&&abs(t.z)<edge-2)
   while(nearby.length){
    const [t]=nearby.splice(Math.floor(Math.random()*nearby.length),1)
    for(const [x,z] of [[2,0],[-2,0],[0,2],[0,-2]]){
     const route=path(p,{x:t.x+x,z:t.z+z})
     if(route.length){
      a.route=route;a.mode='approach';a.target=null;a.visit=t;a.side=[x/2,z/2];return
     }
    }
   }
  }
  if(hungry||climb){
   let best=Infinity,target
   for(const list of [food,inventory.loose])for(const f of list){
    if(f.ready>time||f.flying||f.kind==='poo'||(f.expires&&abs(f.y-ground(f.x,f.z))>.35))continue
    const t=treeOf(f)
    if(climb&&(!t||dist(f,a.leader.p)>9))continue
    if(animals.some(b=>b!==a&&b.target===f))continue
    const score=dist(p,f)+(t?1.2:0)
    if(score<best){best=score;target=f}
   }
   if(target){
    const t=treeOf(target)
    a.route=path(p,t?{x:t.x+2,z:t.z}:target)
    if(a.route.length){a.target=target;a.mode=t?'approach':'food';return}
   }
  }
  if(follow(a))return
  if(a!==a.leader&&Math.random()<.58){idle(a,.8);return}
  for(let i=0;i<5;i++){
   const angle=Math.random()*6.283,range=a===a.leader?4+Math.random()*6:1.8+Math.random()*2.2
   const c=a!==a.leader?a.leader.p:dist(p,a.home)>18?a.home:p
   a.route=path(p,{x:round(c.x+sin(angle)*range),z:round(c.z+cos(angle)*range)})
   if(a.route.length){a.mode='roam';return}
  }
  idle(a)
 }
 function move(a,target,dt,speed){
  const {p}=a,r=dist(p,target)
  if(r<.001)return true
  const f=min(1,dt*speed/r)
  const diff=atan2(target.x-p.x,target.z-p.z)-a.yaw
  a.yaw+=atan2(sin(diff),cos(diff))*(1-Math.exp(-dt*10))
  p.x+=(target.x-p.x)*f;p.z+=(target.z-p.z)*f
  return f===1
 }
 function act(a,dt,time){
  const {p,d,hand,tree}=a
  if(a.canopy){treetop(a,trees,dt);return}
  if(a.mode==='idle'){
   a.wait-=dt
   if(a.wait<=0)plan(a,time)
  }else if(a.mode==='feed'){
   a.wait-=dt
   if(hand.item){if(a.wait<=0&&!hand.busy)hand.eat();return}
   if(tree)a.mode='return'
   else idle(a)
  }else if(a.mode==='sip'){
   if(hand.busy)return
   if(a.water<78&&ground(p.x,p.z)<0)hand.interact(a.yaw,null)
   else idle(a)
  }else if(a.mode==='up'||a.mode==='down'){
   const up=a.mode==='up'
   a.vertical=up?1:-1
   const distY=d.climb*dt
   a.travel+=distY/(d.scale*16)
   p.y=clamp(p.y+a.vertical*distY,ground(p.x,p.z),tree.top)
   if(tree.wood){
    const radius=(barkRadius(tree,...a.side,p.y+9*d.scale)+9*d.scale)*clamp((tree.top-p.y)/.76,0,1)
    p.x=tree.x+a.side[0]*radius;p.z=tree.z+a.side[1]*radius
   }
   if(up&&p.y>=tree.top){
    a.climbs++
    if(a.visit){a.visit=null;explore(a)}
    else a.mode='perch'
   }
   if(!up&&p.y<=ground(p.x,p.z)){
    a.tree=null;a.mode='roam';a.route=[{x:tree.x+2,z:tree.z}]
   }
  }else if(a.mode==='perch'){
   if(move(a,a.target,dt,d.walk)){
    hand.interact(a.yaw,a.target);a.mode='feed';a.wait=.55
   }
  }else if(a.mode==='return'){
   if(move(a,{x:tree.x+.83+10*d.scale,z:tree.z},dt,d.walk)){
    a.side=[1,0];a.mode='down';a.travel=0;a.yaw=-Math.PI/2
   }
  }else{
   if(a.waiting&&a.mode==='roam'){
    if(a.food<50||a.water<50)idle(a,0)
    return
   }
   if(a.mode==='follow'){
    a.chase-=dt
    if(a.chase<=0||dist(p,a.leader.p)<2.25){idle(a,.15);return}
   }
   if(a.mode==='approach'&&a.route.length<=1){
    const t=a.visit||treeOf(a.target)
    if(t.wood&&canGrip(t,p,d.scale)){
     const r=dist(t,p)||1
     a.side=[(p.x-t.x)/r,(p.z-t.z)/r]
     a.tree=t;a.mode='up';a.travel=0;a.route=[];a.yaw=atan2(t.x-p.x,t.z-p.z)
     return
    }
   }
   const goal=a.route.at(-1)
   if(move(a,goal,dt,a.mode==='flee'||(a.mode==='follow'&&dist(p,a.leader.p)>9)?d.run:d.walk*(a.mode==='roam'&&a===a.leader?a.pace:.76)))a.route.pop()
   p.y=ground(p.x,p.z)
   if(a.route.length)return
   if(a.mode==='approach'){
    const t=a.visit||treeOf(a.target)
    if(a.visit){
     const [x,z]=a.side,r=.83+10*d.scale
     if(!move(a,{x:t.x+r*x,z:t.z+r*z},dt,d.walk)){
      a.route=[{x:t.x+r*x,z:t.z+r*z}];return
     }
    }else if(p.x>t.x+.83+10*d.scale+.001){
     a.route=[{x:t.x+.83+10*d.scale,z:t.z}];return
    }
    if(!a.visit)a.side=[1,0]
    a.tree=t;a.mode='up';a.travel=0;a.yaw=atan2(t.x-p.x,t.z-p.z)
   }else if(a.mode==='food'){
    hand.interact(a.yaw,a.target);a.mode='feed';a.wait=.5
   }else if(a.mode==='water'){
    hand.interact(a.yaw,null);a.mode='sip'
   }else idle(a)
  }
  if(tree?.wood&&a.tree&&['perch','return','feed'].includes(a.mode)){
   const y=woodFloor(tree,p.x-tree.x,p.z-tree.z,p.y+.26)
   if(Number.isFinite(y))p.y=y
   else {a.mode='down';a.travel=0}
  }
 }
 let nextDecision=0
 function step(dt,time){
  if(time>=nextDecision){
   groups.forEach(coordinate)
   nextDecision=time+.32
  }
  combat.update(time)
  for(const a of animals){
   if(a.health<=0){
    if(time<a.respawn)continue
    a.hang=a.canopy=a.tree=null;a.p.copyFrom(a.home);a.health=100;a.water=a.food=78;idle(a);coordinate(groups[a.group])
   }
   grow(a.d,dt)
   a.time=time
   const {p,d}=a,x=p.x,z=p.z
   a.hurt=max(0,a.hurt-dt)
   a.food=max(0,a.food-dt*.38);a.water=max(0,a.water-dt*.48)
   a.hand.step(dt,time,false)
   if(combat.act(a,dt,time))p.y=ground(p.x,p.z)
   else act(a,dt,time)
   if(!a.tree&&trees[0]?.wood){
    for(const t of trees)if(abs(t.x-p.x)<2.6&&abs(t.z-p.z)<2.6)resolveTrunk(t,p,d.scale)
    p.y=ground(p.x,p.z)
    // Replan when a flared root blocks the grid's last waypoint.
    a.blocked=a.route.length&&!a.waiting&&hypot(p.x-x,p.z-z)<.005?(a.blocked||0)+dt:0
    if(a.blocked>.55&&!a.enemy){a.blocked=0;idle(a,.1)}
   }
   if(dist(p,player)<36)advance(d,a.id,dt,hypot(p.x-x,p.z-z),true,a.yaw,a.yaw,0)
  }
 }
 function pose(time){
  for(const a of animals){
   const {p,d}=a,visible=a.health>0&&dist(p,player)<32
   if(d.base.isEnabled()!==visible)d.base.setEnabled(visible)
   if(!visible)continue
   const grip=a.mode==='up'||a.mode==='down'||!!a.hang,air=a.mode==='leap'
   d.base.position.copyFrom(p)
   d.base.rotation.set(0,a.yaw,(a.hang?.angle||0)+.23*sin(a.hurt*15))
   animate(d,a.id,time,air,air,grip,a.travel)
   climbingPose(d,a.id,p,a.yaw,grip?a.tree:null,a.hang,a.travel,a.vertical)
   if(!grip&&!a.hand.item)strikePose(d,time)
   a.hand.pose(d,grip)
   for(const part of a.parts)if(part.renderOverlay!==(a.hurt>.14)){
    part.renderOverlay=a.hurt>.14;part.overlayColor=new Color3(1,.22,.1);part.overlayAlpha=.54
   }
  }
 }
 inventory.onImpact((from,to)=>{
  let best=Infinity,hit
  for(const a of animals){
   if(a.health<=0||dist(a.p,to)>2)continue
   for(const part of a.parts){
    if(!part.isEnabled())continue
    part.computeWorldMatrix(true)
    const t=entry(from,to,part.getBoundingInfo().boundingBox)
    if(t<best){best=t;hit=a}
   }
  }
  if(!hit)return false
  hit.health=max(0,hit.health-15);hit.hurt=.32
  hit.enemy=null;hit.pending=null;hit.truce=hit.time+10
  flash(hit.d.name+' hit')
  if(!hit.health){
   hit.hand.reset();hit.tree=null;hit.respawn=hit.time+30
  }else if(!hit.tree&&!hit.hand.item){
   const dir=atan2(hit.p.x-player.x,hit.p.z-player.z)
   const route=path(hit.p,{x:round(hit.p.x+6*sin(dir)),z:round(hit.p.z+6*cos(dir))})
   if(route.length){hit.route=route;hit.mode='flee'}
  }
  // A hit scatters nearby family members. The young head to the adult.
  for(const member of groups[hit.group]){
   if(member.enemy||member===hit||member.health<=0||member.tree||member.hand.item||dist(member.p,hit.p)>10)continue
   if(member.d.age<65&&member.leader?.health>0){idle(member,.1);follow(member);continue}
   const dir=atan2(member.p.x-player.x,member.p.z-player.z)
   const r=path(member.p,{x:round(member.p.x+4*sin(dir)),z:round(member.p.z+4*cos(dir))})
   if(r.length){member.route=r;member.mode='flee'}
  }
  return true
 })
 return {animals,step,pose,hit:combat.hit,strike:combat.start}
}
