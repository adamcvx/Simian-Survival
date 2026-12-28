// Weight the original textured face corners in bind space. The coarse lattice
// is only used to find contact bands, never to resample a voxel or its UV.
const cell=1.32
function sample(point,visit){
 const x=point.x/cell,y=point.y/cell,z=point.z/cell
 const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z)
 for(let a=i;a<=i+1;a++)for(let b=j;b<=j+1;b++)for(let c=k;c<=k+1;c++){
  const w=(1-Math.abs(x-a))*(1-Math.abs(y-b))*(1-Math.abs(z-c))
  visit(a+b*128+c*16384,w)
 }
}

export function jointSkin(nodes,origins,data,neighbors){
 const field=new Map(),parts=[]
 for(const [id,node] of nodes.entries()){
  const pos=node.getVerticesData('position'),normal=node.getVerticesData('normal')
  const unique=new Map(),corners=[]
  for(let i=0;i<pos.length;i+=3){
   // A binary grid keeps the rotated links away from rounding boundaries,
   // so neighboring faces agree on each corner and its skin weights.
   const hash=Math.round(pos[i]*512)+8192*Math.round(pos[i+1]*512)+67108864*Math.round(pos[i+2]*512)
   let p=unique.get(hash)
   if(!p){
    p={x:pos[i]+origins[id].x,y:pos[i+1]+origins[id].y,z:pos[i+2]+origins[id].z,
       nx:0,ny:0,nz:0,links:new Set()}
    unique.set(hash,p)
    sample(p,(key,w)=>{
     let bin=field.get(key)
     if(!bin)field.set(key,bin=new Float32Array(nodes.length))
     bin[id]+=w
    })
   }
   p.nx+=normal[i];p.ny+=normal[i+1];p.nz+=normal[i+2]
   corners.push(p)
  }
  // Each source face has four distinct vertices for directional lighting.
  for(let i=0;i<corners.length;i+=4)for(let j=0;j<4;j++){
   const a=corners[i+j],b=corners[i+(j+1)%4]
   a.links.add(b);b.links.add(a)
  }
  parts.push({unique,corners})
 }
 data.uvs=[]
 for(const [id,node] of nodes.entries()){
  const {unique,corners}=parts[id]
  const near=[id,...neighbors[id]]
  for(const p of unique.values()){
   const weights=near.map(()=>0)
   sample(p,(key,w)=>{
    const bin=field.get(key)
    for(let i=0;i<near.length;i++)weights[i]+=w*bin[near[i]]
   })
   const sum=weights.reduce((a,b)=>a+b,0)
   p.motion=weights.map(w=>w/sum)
   p.blend=Math.min(1,2.7*(1-Math.max(...p.motion)))
   p.blend=p.blend*p.blend*(3-2*p.blend)
  }
  // Relax motion weights along the surface, leaving the geometric
  // rounding mask narrow so flexion doesn't soften the nearby fur.
  const points=Array.from(unique.values())
  for(let k=0;k<points.length;k++){
   const p=points[k]
   p.slot=k*near.length
  }
  const next=new Float32Array(points.length*near.length)
  if(near.length>1)for(let pass=0;pass<7;pass++){
   for(const p of points){
    const k=.68/p.links.size
    for(let j=0;j<near.length;j++)next[p.slot+j]=.32*p.motion[j]
    for(const q of p.links)for(let j=0;j<near.length;j++)next[p.slot+j]+=k*q.motion[j]
   }
   for(const p of points)for(let j=0;j<near.length;j++)p.motion[j]=next[p.slot+j]
  }
  for(const p of points){
   p.ids=[0,0,0,0];p.weights=[0,0,0,0]
   const order=near.map((_,j)=>j).sort((a,b)=>p.motion[b]-p.motion[a]).slice(0,4)
   const total=order.reduce((sum,j)=>sum+p.motion[j],0)
   order.forEach((j,i)=>{p.weights[i]=p.motion[j]/total;p.ids[i]=near[j]})
  }
  const base=data.positions.length/3
  for(const i of node.getIndices())data.indices.push(base+i)
  for(const c of node.getVerticesData('color'))data.colors.push(c)
  for(const uv of node.getVerticesData('uv')??[])data.uvs.push(uv)
  const normals=node.getVerticesData('normal')
  for(let j=0;j<corners.length;j++){
   const p=corners[j],t=p.blend
   let x=p.x,y=p.y,z=p.z
   if(t>0){
    const k=.76*t/p.links.size
    for(const q of p.links){
     x+=k*(q.x-p.x);y+=k*(q.y-p.y);z+=k*(q.z-p.z)
    }
   }
   data.positions.push(x,y,z)
   const r=Math.hypot(p.nx,p.ny,p.nz),m=r?.74*t:0
   const nx=normals[3*j]*(1-m)+m*p.nx/(r||1)
   const ny=normals[3*j+1]*(1-m)+m*p.ny/(r||1)
   const nz=normals[3*j+2]*(1-m)+m*p.nz/(r||1)
   const len=Math.hypot(nx,ny,nz)||1
   data.normals.push(nx/len,ny/len,nz/len)
   data.matricesIndices.push(...p.ids)
   data.matricesWeights.push(...p.weights)
  }
 }
 if(!data.uvs.length)data.uvs=null
}
