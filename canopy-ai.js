import {ground} from './world.js'
import {catchLimb,traverse} from './boughs.js'
import {lip,nearestLip} from './wood.js'
import {swing,release} from './swing.js'
const {sin,cos,hypot,atan2,min,max,abs}=Math

// Pick a destination, then steer the same fork solver used by players.
export function explore(a,goal){
 const nodes=a.tree.wood.nodes
 const tips=nodes.flatMap((n,i)=>n.next.length?[]:[i])
 goal??=tips[Math.floor(Math.random()*tips.length)]
 const route=[]
 for(let i=goal;i;i=nodes[i].parent)route.push(i)
 a.canopy={route,path:[0,1],pause:.18,trySwing:Math.random()<[.85,.34,.92,.66][a.id]}
 a.mode='branch'
}
function turn(a,yaw,dt){
 const d=yaw-a.yaw
 a.yaw+=atan2(sin(d),cos(d))*(1-Math.exp(-dt*12))
}
function arc(a,trees,boost){
 const {p,d,tree}=a,k=d.scale
 const vy=d.jump+(boost?max(0,boost.up)*[1.28,.8,1.36,1.1][a.id]:0)
 const speed=boost?d.run*.62:d.run
 let best,cost=Infinity
 for(const t of trees){
  if(t===tree||!t.wood||hypot(p.x-t.x,p.z-t.z)>16||hypot(t.x-a.home.x,t.z-a.home.z)>24)continue
  for(const e of t.wood.edges){
   const x=t.x+e.x+10*k*e.nx-p.x,z=t.z+e.z+10*k*e.nz-p.z
   const disc=vy*vy-34*(t.top+e.y-27*k-p.y)
   if(disc<0||x*e.nx+z*e.nz>=0)continue
   const time=(vy+Math.sqrt(disc))/17,r=hypot(x,z)
   if(time<.24||r<1||r>speed*time+abs(boost?.along||0)*time)continue
   const vx=x/time,vz=z/time
   if(boost&&hypot(vx-cos(a.yaw)*boost.along,vz+sin(a.yaw)*boost.along)>speed)continue
   const score=r+.8*time+Math.abs(t.top+e.y-p.y)*.3
   if(score>=cost)continue
   // Reject arcs through a trunk or into rising terrain.
   let clear=true
   for(let j=1;j<10;j++){
    const u=j*time/10,X=p.x+vx*u,Z=p.z+vz*u,Y=p.y+u*(vy-8.5*u)
    if(Y<ground(X,Z)||trees.some(q=>Y<q.top&&abs(X-q.x)<.82&&abs(Z-q.z)<.82)){clear=false;break}
   }
   if(!clear)continue
   cost=score;best={vx,vz,vy,time,h:lip(t,e)}
  }
 }
 if(!best)return false
 a.canopy.flight=best;a.mode='leap';a.hang=null
 return true
}
function hangPosition(a){
 const h=a.hang,u=h.pull,k=a.d.scale,r=10*k*(1-u*u)-.064*u*u
 const arc=27*k*sin(h.angle)
 a.p.set(h.x+h.nx*r+cos(a.yaw)*arc,h.y-27*k*((1-u)**2+cos(h.angle)-1),h.z+h.nz*r-sin(a.yaw)*arc)
}
export function treetop(a,trees,dt){
 const {canopy:c,p,d,tree:t}=a
 const nodes=t.wood.nodes
 if(a.mode==='leap'){
  const f=c.flight,u=min(dt,f.time)
  turn(a,atan2(f.vx,f.vz),dt)
  p.x+=f.vx*u;p.z+=f.vz*u;p.y+=u*(f.vy-8.5*u)
  f.vy-=17*u;f.time-=u
  if(f.time<=0){
   a.tree=f.h.tree;a.hang=f.h;a.mode='vault';c.pause=.17
   a.yaw=atan2(-f.h.nx,-f.h.nz);c.crossed=true
  }
  return
 }
 if(a.hang){
  const h=a.hang
  if(a.mode==='lower'){
   h.pull=max(0,h.pull-2*dt)
   if(!h.pull){a.mode='swing';c.elapsed=0;c.drive=cos(a.yaw)*(p.x-t.x)-sin(a.yaw)*(p.z-t.z)>0?1:-1}
  }else if(a.mode==='swing'){
   c.elapsed+=dt
   swing(h,a.id,d.scale,dt,c.elapsed<.48?-c.drive:c.drive)
   hangPosition(a)
   if(c.elapsed>.5&&h.spin*c.drive>0&&h.angle*c.drive>0&&!c.tried){
    c.tried=true
    if(arc(a,trees,release(h,d.scale)))return
   }
   if(c.elapsed>1.24){a.mode='vault';c.pause=0}
  }else{
   h.angle*=Math.exp(-dt*10)
   c.pause-=dt
   if(c.pause<=0)h.pull=min(1,h.pull+2*dt)
  }
  hangPosition(a)
  if(h.pull===1&&a.mode==='vault'){
   a.hang=null;c.path=catchLimb([t],p,Infinity).path
   if(!c.crossed&&arc(a,trees))return
   a.mode='retrace'
  }
  return
 }
 const back=a.mode==='retrace'
 const [id,f]=c.path
 if(back&&!id){
  if(p.x<t.x+.83+10*d.scale-.01){
   p.x=min(t.x+.83+10*d.scale,p.x+d.walk*dt)
   turn(a,Math.PI/2,dt);return
  }
  a.side=[1,0];a.mode='down';a.canopy=null;a.travel=0;a.yaw=-Math.PI/2;return
 }
 const target=c.route.at(-1)
 if(!back&&target===undefined){
  c.pause-=dt
  if(c.pause>0)return
  if(!c.trySwing&&arc(a,trees))return
  a.mode='retrace'
 }
 if(a.mode==='retrace'&&c.trySwing&&!c.crossed&&!c.tried){
  const edge=nearestLip(t,p,d.scale,true)
  if(edge&&hypot(edge.x-p.x,edge.z-p.z)<.45){
   a.hang=edge;edge.pull=1;a.yaw=atan2(-edge.nx,-edge.nz)
   c.trySwing=false;a.mode='lower';return
  }
 }
 const n=nodes[target??id],parent=nodes[n.parent]||n
 const yaw=atan2(n.x-parent.x,n.z-parent.z)
 const step=a.mode==='retrace'?-dt*d.climb:min(dt*d.climb,n.length*(target===id?1-f:1))
 const dir=traverse(t,c.path,step,yaw,-Math.asin((n.h-parent.h)/n.length)*.5,p,dt)
 turn(a,dir+(step<0?Math.PI:0),dt)
 if(c.path[0]===target&&c.path[1]===1)c.route.pop()
}
