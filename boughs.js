// One node per control point of the very same sweeps used to fill wood voxels.
export function routes(paths,unit){
 const nodes=[],index=new Map()
 for(const path of paths){
  let parent=-1
  for(const point of path){
   if(!index.has(point)){
    const [x,y,z,r]=point.map(v=>v*unit)
    const a=nodes[parent],id=nodes.length
    const h=y+r+unit*.5
    const length=a?Math.hypot(x-a.x,h-a.h,z-a.z):0
    nodes.push({x,h,z,parent,length,next:[]})
    if(a)a.next.push(id)
    index.set(point,id)
   }
   parent=index.get(point)
  }
 }
 return nodes
}

export function catchLimb(trees,p,reach){
 let best,dist=reach
 for(const t of trees){
  if(!t.wood||Math.abs(t.x-p.x)>6||Math.abs(t.z-p.z)>7||p.y<t.top-1.6)continue
  const nodes=t.wood.nodes
  for(let i=1;i<nodes.length;i++){
   const b=nodes[i],a=nodes[b.parent]
   const x=p.x-t.x-a.x,y=p.y-t.top-a.h,z=p.z-t.z-a.z
   const u=b.x-a.x,v=b.h-a.h,w=b.z-a.z
   const f=Math.min(1,Math.max(0,(x*u+y*v+z*w)/(b.length*b.length)))
   const d=Math.hypot(x-u*f,y-v*f,z-w*f)
   if(d<dist){best={t,path:f<.04?[b.parent,1]:[i,f]};dist=d}
  }
 }
 return best
}

export function choose(nodes,id,yaw,pitch){
 // A modest camera tilt can target even the near-vertical crown leader.
 pitch=Math.max(-Math.PI/2,Math.min(Math.PI/2,pitch*2))
 const a=nodes[id]
 let best=-Infinity,pick
 for(const child of a.next){
  const b=nodes[child]
  const score=((Math.sin(yaw)*(b.x-a.x)+Math.cos(yaw)*(b.z-a.z))*Math.cos(pitch)-Math.sin(pitch)*(b.h-a.h))/b.length
  if(score>best){pick=child;best=score}
 }
 return pick
}

// [destination index, fraction along its incoming limb]. Reverse follows the same wood.
export function traverse(t,path,distance,yaw,pitch,p,dt){
 const nodes=t.wood.nodes
 let [id,f]=path
 while(distance>0){
  if(f>=1){
   const next=choose(nodes,id,yaw,pitch)
   if(next===undefined)break
   id=next;f=0
  }
  const step=Math.min(distance,(1-f)*nodes[id].length)
  f=Math.min(1,f+step/nodes[id].length)
  if(f>.999999)f=1
  distance-=step
 }
 while(distance<0&&id){
  const left=f*nodes[id].length+distance
  if(left>0){f=left/nodes[id].length;break}
  id=nodes[id].parent;f=1;distance=left
 }
 path[0]=id;path[1]=f
 const b=nodes[id],a=nodes[b.parent]||b
 const x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f
 let h=a.h+(b.h-a.h)*f
 // Use the visible tread where available. On steep faces the grip follows the sweep.
 let delta=.24
 for(const y of t.wood.columns.get(Math.round(x*8)+256*Math.round(z*8))||[]){
  if(Math.abs(y-h)<Math.abs(delta))delta=y-h
 }
 if(delta!==.24)h+=delta
 const ease=1-Math.exp(-dt*26)
 p.x+=(t.x+x-p.x)*ease;p.z+=(t.z+z-p.z)*ease;p.y+=(t.top+h-p.y)*ease
 return id?Math.atan2(b.x-a.x,b.z-a.z):yaw
}
