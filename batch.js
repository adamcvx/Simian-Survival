import {materialTile,faceUV,atlasWidth,atlasHeight} from './textures.js'
import {Mesh} from '@babylonjs/core/Meshes/mesh.js'
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData.js'
import {Color3} from '@babylonjs/core/Maths/math.color.js'
const palette=new Map()
const whole=[[-1,1,-1,1]]
export function batch(scene,mat,name,parent,clip=null,skin=null){
 const m=new Mesh(name,scene),p=[],i=[],colors=[]
 const uv=skin||mat.diffuseTexture?.name==='Vale pixel materials'?[]:null
 m.parent=parent||null
 function box(c,x,y,z,w,h,d,flat=false,faces=63){
  if(!palette.has(c))palette.set(c,Color3.FromHexString('#'+c))
  const col=skin?skin.color(c):palette.get(c),r=[w/2,h/2,d/2]
  const id=uv?materialTile(name,c,w,h,d):0
  for(let a=0;a<3;a++)for(const s of [-1,1]){
   if((flat&&a!==1)||!(faces & (1<<(2*a+(s>0?1:0)))))continue
   const u=(a+1)%3,v=(a+2)%3
   const l=(a===1?(s>0?1.04:.59):a===0?.92:.88)*(uv?1.13:1)
   const rect=uv&&faceUV(id,a,r,x,y,z)
   for(const [lo,hi,low,high] of clip?clip(a,s,r,x,y,z):whole){
    const k=p.length/3
    for(let n=0;n<4;n++){
     const j=n<2?lo:hi,t=((n===1||n===2)===(s>0))?high:low
     const q=[x,y,z];q[a]+=r[a]*s;q[u]+=r[u]*j;q[v]+=r[v]*t
     if(skin)skin.uv(c,a,s,q,uv)
     else if(uv){
      const right=a===2?j:t,up=a===2?t:j
      uv.push((rect[0]+(right+1)*.5*rect[2])/atlasWidth,(rect[1]+(up+1)*.5*rect[3])/atlasHeight)
     }
     p.push(...q);colors.push(col.r*l,col.g*l,col.b*l,1)
    }
    i.push(k,k+1,k+2,k,k+2,k+3)
   }
  }
 }
 function bake(){
  if(!p.length){m.setEnabled(false);return m}
  const v=new VertexData()
  if(uv)v.uvs=new Float32Array(uv)
  v.positions=p;v.indices=i;v.colors=colors;v.normals=[]
  VertexData.ComputeNormals(p,i,v.normals);v.applyToMesh(m)
  m.material=mat;m.receiveShadows=true;m.isPickable=false;return m
 }
 return {m,box,bake}
}
