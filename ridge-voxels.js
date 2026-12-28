import {noise,trunk} from './bark.js'
import {unit} from './wood.js'
import {Mesh} from '@babylonjs/core/Meshes/mesh.js'
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData.js'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial.js'
import {Color3} from '@babylonjs/core/Maths/math.color.js'
import {ground,biome} from './world.js'
const {sin,cos,abs,max,min,floor,round,hypot,PI}=Math
const palette=new Map()
function quadMesh(scene,mat,name){
 const positions=[],normals=[],colors=[],indices=[]
 function face(x,y,z,w,h,d,a,s,tint,light,ao){
  if(!palette.has(tint))palette.set(tint,Color3.FromHexString('#'+tint))
  const c=palette.get(tint),base=positions.length/3,u=(a+1)%3,v=(a+2)%3
  const p=[x,y,z],size=[w,h,d],n=[0,0,0]
  n[a]=s
  if(s>0)p[a]+=size[a]
  for(let i=0;i<4;i++){
   const hi=i>1,up=(i===1||i===2)===(s>0)
   p[u]=(u===0?x:u===1?y:z)+(hi?size[u]:0)
   p[v]=(v===0?x:v===1?y:z)+(up?size[v]:0)
   positions.push(...p);normals.push(...n)
   const l=light*(ao?ao(hi?1:-1,up?1:-1):1)
   colors.push(c.r*l,c.g*l,c.b*l,1)
  }
  indices.push(base,base+1,base+2,base,base+2,base+3)
 }
 function bake(){
  const m=new Mesh(name,scene),data=new VertexData()
  Object.assign(data,{positions:new Float32Array(positions),normals:new Float32Array(normals),colors:new Float32Array(colors),indices:positions.length/3>65535?new Uint32Array(indices):new Uint16Array(indices)})
  data.applyToMesh(m);m.material=mat;m.receiveShadows=true;m.isPickable=false
  return m
 }
 return {face,bake}
}

// Bake the same exposed-face, corner-occlusion treatment as Silverback.
export function sculpt(scene,mat,name,unit,paint){
 const cells=new Map(),stride=[1,256,65536]
 function put(x,y,z,c){
  x=round(x);y=round(y);z=round(z)
  cells.set(x+y*256+z*65536,[x,y,z,c])
 }
 paint(put)
 const mesh=quadMesh(scene,mat,name)
 for(const [id,[x,y,z,c]] of cells){
  const l=.88+.21*noise(x+13*y,z)
  for(let a=0;a<3;a++)for(const s of [-1,1]){
   const out=id+s*stride[a]
   if(cells.has(out))continue
   const u=stride[(a+1)%3],v=stride[(a+2)%3]
   mesh.face((x-.5)*unit,y*unit,(z-.5)*unit,unit,unit,unit,a,s,c,l*(a===1?s>0?1.11:.56:.94),(i,j)=>
    1-.14*(Number(cells.has(out+i*u))+Number(cells.has(out+j*v))+Number(cells.has(out+i*u+j*v))))
  }
 }
 return mesh.bake()
}

function fork(put){
 for(let x=-32;x<=32;x++)for(let z=-7;z<=30;z++){
  const lateral=abs(z)<=6,run=lateral?abs(x):z,across=lateral?abs(z):abs(x)
  if(!lateral&&z<0||across>6||run>32)continue
  const k=noise(x,z)
  if(across===6&&k<.19)continue
  const depth=round(6+(1-run/32)**3*12-across*.32+k*1.5)
  for(let j=1;j<=depth;j++){
   let col=j===1?(k>.57?'89663e':'765334'):j>depth-2?'392a23':k>.5?'513929':'60422d'
   if(j<3&&across>3&&sin(x*.52+z*.35)+k>.83)col=j===1?'858645':'4b592c'
   put(x,-j,z,col)
  }
 }
}
function crown(put,kind,lod,seed){
 const f=lod?.5:1
 let state=seed
 const rnd=()=>((state=state*16807%2147483647)/2147483647)
 const pine=kind==='fir',palm=kind==='palm',wide=kind==='acacia'
 const count=pine?8:4
 const tones=pine?['132f2a','1f4430','345a36','547638','839848']:wide?['413f23','646029','8b8434','aca63d','cabb57']:['133b2b','205438','41763e','659143','9eb952']
 for(let y=-1;y<(pine?65:26)*f;y++){
  const w=round((pine?2.1-y/(32*f):1.9)*f)
  for(let i=-w;i<=w;i++)for(let j=-w;j<=w;j++)put(i,y,j,'493429')
 }
 for(let tier=0;tier<count;tier++){
  const t=tier/count,Y=pine?12+tier*7.1:19+tier*1.7
  const length=pine?16*(1-t)+2:wide?23-tier*3:palm?19-tier*3:18-tier*2
  for(let j=0;j<10;j++){
   const angle=j*PI/5+tier*2.37+rnd()*.22,dx=cos(angle),dz=sin(angle)
   const len=length*(.67+.47*rnd()),rise=rnd()*2
   for(let i=0;i<=len*f;i++){
    const u=i/(len*f),x=i*dx,z=i*dz
    const y=(Y+rise+(pine?-7*u*u+1.5*u:palm?4*sin(u*3.6):2*u))*f
    put(x,y,z,'493526')
    const w=round((palm?1.9:pine?2.7:4.8)*(1-u*.7)*f)
    for(let n=-w;n<=w;n++){
     const X=x-n*dz,Z=z+n*dx
     const drop=abs(n)*.65+rnd()*1.25*f
     const shade=round(min(4,.55+t+u+rnd()*1.5))
     put(X,y-drop,Z,tones[0])
     put(X,y+1-drop,Z,tones[shade-1])
     put(X,y+2-drop,Z,tones[shade])
     if(!lod&&rnd()<.36)put(X,y-1-drop,Z,tones[1])
     if(!lod&&rnd()<.18)put(X,y+3-drop,Z,tones[min(4,shade+1)])
    }
   }
  }
 }
}

const pathAt=(x,z)=>abs(x-2.8*sin(z*.25))<1.3||abs(z-5-1.4*sin(x*.12))<1.25
function patch(scene,mat,cx,cz){
 const mesh=quadMesh(scene,mat,'Forest floor'),N=8,W=8*N+2
 const height=new Float32Array(W*W),paint=[],tone=[]
 const sand=['8d6d48','b08d5c','c29d69','b6986e','a7885f']
 const stone=['545759','68675e','77756b','827f70','666359']
 const moss=['485431','576636','687541','748044','586331']
 const straw=['907432','a38440','b99c50','c0a054','a48d4a']
 const step=1/N
 for(let i=0;i<W;i++)for(let j=0;j<W;j++){
  const X=cx*64+i-1,Z=cz*64+j-1,x=floor(X/N),z=floor(Z/N),id=i*W+j
  const y=ground(x,z)
  if(y<0){
   const wave=sin(.31*X+sin(.08*Z)*3)+cos(.77*Z+.43*sin(.24*X))
   height[id]=y+.01+round(wave)*.003
   paint[id]=wave>1.76?'79a6a0':wave>.7?'477e87':wave>-.7?'396e7a':'306376'
   tone[id]=.96+.09*noise(X,Z)
   continue
  }
  const zone=biome(x,z),u=(X+.5)/N-.5,v=(Z+.5)/N-.5
  const grain=noise(X,Z),n=noise(floor(X/3),floor(Z/3))
  const clump=sin(u*2+sin(v*3))+cos(v*2.4-u)+n*.8
  const track=zone===0&&pathAt(u+(grain-.5)*.45,v+(n-.5)*.4)
  const rock=y>4||zone===3||clump>2.25||grain>.992
  const colors=rock?stone:track||zone===5?sand:zone===4||zone===8?straw:moss
  const band=round(min(4,grain*2+n*1.4+.5))
  paint[id]=colors[band]
  tone[id]=.85+grain*.19+n*.11
  height[id]=y+.005+.008*floor(1.25*grain+n)+(rock&&clump>2.25?.013*band:!track&&grain>.973?.029:0)
 }
 for(let i=1;i<W-1;i++)for(let j=1;j<W-1;j++){
  const id=i*W+j,y=height[id]
  if(y<0){mesh.face(cx*8+(i-1)*step-.5,y,cz*8+(j-1)*step-.5,step,0,step,1,1,paint[id],tone[id]);continue}
  const x=cx*8+(i-1)*step-.5,z=cz*8+(j-1)*step-.5
  mesh.face(x,y,z,step,0,step,1,1,paint[id],tone[id],(a,b)=>
   1-.086*(Number(height[id+a]>y+.01)+Number(height[id+b*W]>y+.01)+Number(height[id+a+b*W]>y+.01)))
  for(const a of [0,2])for(const s of [-1,1]){
   const low=height[id+(a?1:W)*s]
   if(low>=y-.001)continue
   const base=max(low,ground(x+.06,z+.06))
   mesh.face(x,base,z,step,y-base,step,a,s,paint[id],tone[id]*.82)
  }
 }
 return mesh.bake()
}
function rainforest(put,form,kind,lod){
 const scale=lod?4:2
 const colors=kind==='palm'?['184630','346326','699538','afbb48']:kind==='acacia'?['46481f','666f29','898e32','b6b852']:
  [['173e30','295931','537933','879c3d'],['163b32','225537','3c793d','74a045'],['153833','315838','56783a','96ab4d']][form.id%3]
 for(const [X,Y,Z,R] of form.leaves){
  const r=R/scale
  for(let i=0;i<5;i++){
   const a=i*2.4+X,h=i?0:.32
   const x=round(X/scale+r*.54*cos(a)*(i?1:0)),z=round(Z/scale+r*.54*sin(a)*(i?1:0)),y=round(Y/scale+r*h)
   const w=r*(.56+noise(X+i,Z)*.26),b=max(1,w*(kind==='acacia'?.34:.57)),n=Math.ceil(w)
   for(let u=-n;u<=n;u++)for(let v=-n;v<=n;v++){
    const l=1-(u*u+v*v)/(w*w)+.28*(noise(x+u,z+v)-.47)
    if(l<=0)continue
    const depth=round(Math.sqrt(l)*b)
    for(let j=-depth;j<=depth;j++){
     const grain=noise(x+u+31*j,z+v)
     const tone=j===depth?(grain>.77?3:2):j<0?0:1
     put(x+u,y+j,z+v,colors[tone])
    }
   }
  }
 }
 if(lod)return
 for(const [X,Y,Z] of form.vines){
  const len=min(round(Y/2)+8,7+round(noise(round(X),round(Z))*10))
  for(let i=0;i<len;i++){
   const x=round(X/2+.6*sin(i*.57)),z=round(Z/2)
   put(x,round(Y/2)-i,z,'394529')
   if(i%3===1)put(x+(i%2?1:-1),round(Y/2)-i,z,'577537')
  }
 }
}
function timber(put,form){
 for(const [x,j,z] of form.voxels){
  const r=noise(x+77*j,z)
  const exposed=form.columns.get(x+256*z)?.includes((j+1)*unit)
  const moss=exposed&&sin(z*.44+x*.21)+r>.97
  put(x,j,z,moss?'697438':exposed?(r>.4?'866345':'75523a'):r<.3?'443027':r<.75?'533a2a':'694832')
 }
}
export function forest(scene,shadows){
 const mat=new StandardMaterial('Hand-cut timber',scene)
 mat.specularColor=Color3.Black()
 const library=new Map(),woods=[],tiles=new Map()
 function shape(key,unit,draw){
  if(!library.has(key)){
   const mesh=sculpt(scene,mat,key,unit,draw)
   mesh.setEnabled(false);library.set(key,mesh)
  }
  return library.get(key)
 }
 function place(group,key,unit,draw,x,y,z,w=1,h=w){
  const m=shape(key,unit,draw).clone(key,null,true)
  m.position.set(x,y,z);m.scaling.set(w,h,w)
  m.setEnabled(false);m.freezeWorldMatrix()
  group.push(m)
  return m
 }
 function tree(x,z,y,h,zone,form){
  const near=[],far=[],top=y+h
  const kind=zone===5?'palm':zone===4||zone===8?'acacia':zone===6?'broad':'fir'
  const seed=noise(x,z),v=seed>.48?1:0
  place(near,'Fluted bole',.1,trunk,x,y-.16,z,1,(h+.15)/5)
  if(form){
   for(const group of [near,far]){
    place(group,'Rain tree '+form.id,unit,put=>timber(put,form),x,top,z)
    const lod=group===far
    place(group,'Leaves '+kind+form.id+lod,lod?.5:.25,put=>rainforest(put,form,kind,lod),x,top,z)
   }
   place(far,'Fluted bole',.1,trunk,x,y-.16,z,1,(h+.15)/5)
   woods.push({near,far,x,z})
   return
  }
  place(near,'Mossy fork',.1,fork,x,top,z)
  for(const lod of [false,true]){
   const unit=lod?.32:.16
   const draw=put=>crown(put,kind,lod,143+v*99)
   place(lod?far:near,kind+v+lod,unit,draw,x,top,z+2.7,.95+seed*.22,.86+noise(z,x)*.44)
   if(kind==='fir'&&hypot(x,z)>6){
    const X=x+sin(x+z)*1.6,Z=z+1.68
    place(lod?far:near,'fir'+v+true,.32,put=>crown(put,'fir',true,143+v*99),X,ground(X,Z),Z,.27+seed*.17,.23+seed*.31)
   }
  }
  place(far,'Timber',.4,put=>{
   for(let i=0;i<13;i++)for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
    if(hypot(a,b)<2.1||i===0&&hypot(a,b)<2.8)put(a,i,b,abs(a+b)%2?'422d24':'5d3c2b')
   }
   for(let i=-8;i<=8;i++)for(let j=-1;j<=1;j++)for(let y=11;y<=12;y++)put(i,y,j,y===11?'503828':'765138')
   for(let i=0;i<=7;i++)for(let j=-1;j<=1;j++)put(j,12,i,'593726')
   for(let i=-5;i<=5;i++)for(let j=abs(i);j<=6;j++)put(i,5+j,0,'553d2a')
  },x,y-.15,z,.95,(h+.15)/5.2)
  woods.push({near,far,x,z})
 }
 let lastX,lastZ,queue=[]
 function stream(p){
  const x=floor(p.x),z=floor(p.z)
  function next(){
   const job=queue.shift()
   if(!job)return
   const {key,i,j}=job
   tiles.set(key,{i,j,mesh:patch(scene,mat,i,j)})
  }
  if(x===lastX&&z===lastZ)return next()
  const first=lastX===undefined
  lastX=x;lastZ=z
  for(const t of woods){
   const d=hypot(p.x-t.x,p.z-t.z)
   const active=d<(t.active===t.near?19:17)?t.near:d<55?t.far:null
   if(active===t.active)continue
   for(const m of t.active||[]){m.setEnabled(false);shadows.removeShadowCaster(m,false)}
   t.active=active
   for(const m of active||[]){m.setEnabled(true);shadows.addShadowCaster(m,false)}
  }
  const X=floor((x+.5)/8),Z=floor((z+.5)/8)
  queue=[]
  for(const [key,t] of tiles)if(abs(t.i-X)>2||abs(t.j-Z)>2){t.mesh.dispose();tiles.delete(key)}
  for(let i=X-1;i<=X+1;i++)for(let j=Z-1;j<=Z+1;j++){
   const key=i*100+j
   if(!tiles.has(key))queue.push({i,j,key,d:hypot(i*8+3.5-x,j*8+3.5-z)})
  }
  queue.sort((a,b)=>a.d-b.d)
  if(first)while(queue.length)next()
  else next()
 }
 return {tree,stream}
}
