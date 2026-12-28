import {routes} from './boughs.js'
// Local wood coordinates. The top of voxel j is (j+1)*unit above the first fork.
export const unit=.125
const {sin,cos,round,abs,min,max,hypot,PI}=Math
const key=(x,z)=>x+256*z
const templates=new Map()
export function branchForm(x,z){
 const id=Math.abs((x*71+z*37)^(x*113-z*73))%7
 if(!templates.has(id))templates.set(id,build(id))
 return templates.get(id)
}
function build(id){
 let seed=371+id*1367
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const blocks=new Map(),leaves=[],columns=new Map(),edges=[],vines=[]
 const put=(x,j,z)=>blocks.set(key(x,z)+65536*j,[x,j,z])
 function ball(X,Y,Z,r){
  for(let x=round(X-r);x<=round(X+r);x++)for(let j=round(Y-r);j<=round(Y+r);j++)
   for(let z=round(Z-r);z<=round(Z+r);z++)
    if((x-X)**2+(j-Y)**2+(z-Z)**2<=r*r)put(x,j,z)
 }
 const paths=[]
 function limb(path){
  paths.push(path)
  for(let i=1;i<path.length;i++){
   const [x,y,z,r]=path[i-1],[a,b,c,w]=path[i]
   const n=Math.ceil(hypot(a-x,b-y,c-z)*1.8)
   for(let j=0;j<=n;j++){
    const t=j/n
    ball(x+t*(a-x),y+t*(b-y),z+t*(c-z),r+t*(w-r))
   }
  }
 }
 const root=[0,-6,0,5.88]
 // The lower boughs diverge before rising. The leading bough bears fruit.
 const bend=id%2?1:-1
 const fruitZ=bend*(2+id%4)
 for(const s of [-1,1]){
  const dz=s===1?fruitZ:round(rand()*12-6)+bend*8
  const h=s===1?round(rand()*3)-2:round(rand()*7)-1
  const elbow=[s*17,h-2,dz,3.05]
  const end=[s*(27+round(rand()*4)),h+1,dz+round(rand()*5-2),1.65]
  limb([root,[8*s,-4,0,3.98],[12*s,-3,round(dz*.35),3.45],elbow,end])
  const tip=[s*31,h+7,end[2]+bend*s*7,1.15]
  limb([end,tip,[s*33,h+11,tip[2]+bend*s*3,1]])
  leaves.push([s*33,h+12,tip[2]+bend*s*3,6])
  const twig=[s*24,h+5,dz-s*bend*12,1.14]
  limb([elbow,[s*22,h+1,dz-s*bend*6,1.8],twig])
  leaves.push([...twig.slice(0,3),6])
  vines.push(twig)
 }
 // Offset the leaders to leave the climb out of the trunk open.
 const elbow=[bend*3,3,14,3.8],leader=[bend*5,16,16,3]
 limb([root,[0,-4,7,4.5],elbow,leader])
 // Some leaders fork toward the clearing, leaving an irregular side route.
 if(id%3!==1){
  const tip=[bend*13,6+id,-21,1.45]
  limb([root,[bend*4,-3,-7,3.45],[bend*6,0,-14,2.55],tip])
  limb([tip,[bend*20,10+id,-23,1]])
  leaves.push([bend*20,12+id,-23,7])
 }
 const H=32+id*3
 for(let i=0;i<6;i++){
  const a=i*PI/3+rand()*.57+id,d=17+rand()*8
  const dir=(l,h,w,angle=a)=>[cos(angle)*l,h,7+sin(angle)*l,w]
  const fork=dir(d*.59,H*.68+rand()*5,2.1)
  const mid=dir(d,H-6+rand()*6,1.65)
  limb([leader,fork,mid])
  for(const side of [-1,1]){
   const end=dir(d+5+rand()*5,mid[1]+3+rand()*6,1.04,a+side*.31)
   limb([mid,end])
   leaves.push([...end.slice(0,3),9+rand()*5])
   if(rand()<.27)vines.push(end)
  }
 }
 limb([leader,[0,H-8,7,2],[bend*5,H+4,5,1.4]])
 leaves.push([bend*5,H+5,5,14])
 const voxels=[...blocks.values()]
 for(const [x,j,z] of voxels){
  if(blocks.has(key(x,z)+65536*(j+1)))continue
  const k=key(x,z)
  if(!columns.has(k))columns.set(k,[])
  columns.get(k).push((j+1)*unit)
 }
 for(const [k,ys] of columns){
  const z=round(k/256),x=k-z*256
  if(hypot(x,z)<9)continue
  for(const y of ys)for(const [nx,nz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const j=round(y/unit)-1
   if(blocks.has(key(x+nx,z+nz)+65536*j)||blocks.has(key(x+nx,z+nz)+65536*(j+1)))continue
   if(!blocks.has(key(x,z)+65536*(j-1)))continue
   edges.push({x:(x+nx*.5)*unit,z:(z+nz*.5)*unit,y,nx,nz})
  }
 }
 const fruit={x:18*unit,z:fruitZ*unit,y:min(...columns.get(key(18,fruitZ)))}
 return {id,nodes:routes(paths,unit),voxels,leaves,vines,columns,edges,fruit}
}
export function woodFloor(t,x,z,ceiling){
 const ys=t.wood.columns.get(key(round(x/unit),round(z/unit)))
 let floor=-Infinity
 if(ys)for(const y of ys)if(t.top+y<=ceiling+.001)floor=max(floor,t.top+y)
 return floor
}
export function lip(t,e){
 return {tree:t,x:t.x+e.x,y:t.top+e.y,z:t.z+e.z,nx:e.nx,nz:e.nz,pull:0,angle:0,spin:0}
}
export function nearestLip(t,p,k,lower=false){
 let best,cost=Infinity
 for(const e of t.wood.edges){
  const dy=t.top+e.y-p.y-(lower?0:27*k)
  if(abs(dy)>(lower?.26:5*k))continue
  const x=p.x-t.x-e.x,z=p.z-t.z-e.z,d=hypot(x,z)
  if(d>(lower?.92:k*12+.22)||!lower&&x*e.nx+z*e.nz<-.06)continue
  const score=d+abs(dy)
  if(score<cost){best=e;cost=score}
 }
 return best&&lip(t,best)
}
