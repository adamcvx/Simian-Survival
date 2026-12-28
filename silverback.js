import {Vector3 as V,Quaternion} from '@babylonjs/core/Maths/math.vector.js'
import {TransformNode} from '@babylonjs/core/Meshes/transformNode.js'
import {makeLimb} from './gait.js'
import {rig} from './climbing.js'
import {Mesh} from '@babylonjs/core/Meshes/mesh.js'
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData.js'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial.js'
import {Color3} from '@babylonjs/core/Maths/math.color.js'

// Unit lattice. The last brush touching a cell determines its pigment.
function sculpt(split){
 const groups=new Map()
 let cells
 function use(name){
  if(!split)name='whole'
  if(!groups.has(name))groups.set(name,new Map())
  cells=groups.get(name)
 }
 use('Barrel')
 const key=(x,y,z)=>x+128*y+16384*z
 function fill(c,x,y,z,w,h,d,n=2.4){
  for(let i=Math.ceil(x-w);i<=x+w;i++)
   for(let j=Math.max(0,Math.ceil(y-h));j<=y+h;j++)
    for(let k=Math.ceil(z-d);k<=z+d;k++){
     const a=Math.abs((i-x)/w),b=Math.abs((j-y)/h),f=Math.abs((k-z)/d)
     if(a**n+b**n+f**n>1)continue
     if(c)cells.set(key(i,j,k),[i,j,k,c])
     else cells.delete(key(i,j,k))
    }
 }
 const fur='343341',deep='252432',black='1c1c26',tip='474654',silver='797986',light='999aa5'
 const skin='55505a',nose='39343b',lip='6e6361',dark='201c25'
 // Barrel, shoulder girdle, silver saddle and neck.
 fill(deep,0,19,-5,12,16,11)
 fill(fur,0,29,-3,14,14,11.8)
 fill(silver,0,31,-8,14.4,13,8.66,3.3)
 fill(light,0,36,-9,13.7,8.3,6.51,3.5)
 fill(tip,0,39,-2,13,7.2,10)
 fill(fur,0,39,3,11,8,9)
 fill(black,0,21,5,10,11,5.1)
 fill('46404a',0,21,6,9.3,8.8,4.5)
 fill('57505a',0,23,7,8.4,5.5,4.1)
 for(const s of [-1,1]){
  const b=(c,x,...args)=>fill(c,s*x,...args)
  use(s+'Thigh')
  // Folded haunches, flat heels and four separated toes.
  b(fur,11,12,-9,8.1,split?8.2:10.8,split?8.5:10)
  b(tip,13,13,-10,6.6,split?7.5:9,split?8:9)
  use(s+'Shin')
  if(split)b(deep,11.5,6,-5,5.7,5.65,6.1)
  else b(deep,12,7,-5,7.4,7.4,8.6)
  use(s+'Foot')
  b(black,11,2,-4,6.1,3.2,8,3)
  b(nose,10,2,1,5.6,2.7,7.3,3)
  for(let i=0;i<4;i++){
   b(dark,5.5+i*2.6,1,7-i*.58,1.48,1.95,3.25,3.6)
   b(skin,5.5+i*2.6,2,7-i*.58,1.26,1.32,2.55,3.4)
  }
  use('Barrel')
  // Pectoral plates and collar.
  b(deep,6,32,6,6.8,6.3,5.4)
  b('5e5660',6,32,7.3,5.91,5.4,4.38,3.7)

  b(tip,10,38,3.5,6.5,4,6)
  use(s+'Shoulder')
  // The upper arm hangs back at the elbow then sweeps forward to the wrist.
  b(fur,17,34,1,8.6,9,9)
  b(tip,17,36,1,8.45,7,8.75)
  b(silver,16,39,-1,7.55,4.2,7.3)
  b('626271',20,37,.5,5.2,4.8,6.6)
  b(deep,19,27,1,6.65,9.2,7)
  b(fur,19,27,3,6.6,8,6.3)
  b(tip,18,28,6,5,6.3,3.8)
  use(s+'Forearm')
  b(black,20,21,3,6.1,6,6.9)
  for(let j=0;j<=9;j++)b(j<7?fur:deep,20+.15*j,21-j*1.38,4+j*1.26,6.35-.18*j,5.8-.13*j,6.3-.13*j)
  for(let j=0;j<6;j++)b(tip,20+.18*j,21-j*1.52,7+j*1.34,5.3-.23*j,3.4,4.25)
  use(s+'Hand')
  b(black,21,7,16,5.5,5.5,5.2,3)
  b(nose,21,5,17,5.4,4.6,4.3,3)
  for(let i=0;i<4;i++){
   b(dark,17.5+i*2.55,2,19-.36*i,1.45,3.2,3.2,4)
   b(skin,17.5+i*2.55,3,19-.36*i,1.3,2.6,3.5,3)
  }
  b('453f48',16,4,16,2.3,3.1,2.7)
 }
 use('Head')
 // Sagittal crest, dark chin and short, broad muzzle.
 fill(deep,0,47,5,10.1,11,10)
 fill(fur,0,51,4,9,9.8,9)
 fill('3d3b47',0,55,3,7.2,6.6,7.3)
 fill(black,0,44,10,9,8.2,7)
 fill(nose,0,43,14,7.4,6.1,5.2,2.8)
 fill(dark,0,41,16,6.5,3.4,4.75,3)
 fill('504651',0,41,16.4,6,1.84,4.9,3)
 fill('16131b',0,42,17.3,5.65,.66,4.25,4)
 fill(lip,0,44,17,6.2,2.25,4.6,3)
 fill(skin,0,46,17.4,5.1,2.15,4.4,3)
 fill(nose,0,46,19,4.45,1.8,3.5)
 fill(skin,0,49,15,1.85,2.8,3)
 for(const s of [-1,1]){
  const b=(c,x,...args)=>fill(c,s*x,...args)
  b(black,9.6,47,6,1.9,3.1,2.4)
  b(skin,10.5,47,6,1.2,2.1,1.9)
  b(deep,10.9,47,6,1,1.1,1.1)
  b(tip,7.5,45,11,2.65,5.2,3.8)
  b('62606d',7.7,43.5,12,1.9,3.2,2.4)
  b('100f17',2,46,22,1.18,1.1,1.2,3)
  b('15131b',4,50,15,3.5,2.27,2.7,3)
  b('965422',3.5,49.5,17.7,1.44,.81,.8,4)
  b('231914',3,49.5,18,.72,.93,.7)
  b('e7bf84',4,50,18,.54,.54,.54)
  b('393742',3.5,52,15,4.8,1.62,3.57,4)
  b('514e59',3.5,53,16,4.32,.89,2.57,4)
 }
 if(!split)return cells
 use('Infant head')
 fill(deep,0,49,5,10.45,10.1,10)
 fill(fur,0,52,5,9.9,7.5,9.6)
 fill(tip,0,57,5,5.1,2.9,5)
 fill(fur,0,58,6,3,2.35,3)
 fill(black,0,47,10,9.6,8.6,7)
 fill(skin,0,47,13,8.7,6.9,4.8)
 fill(nose,0,43,15,6.3,4.8,4.8)
 fill(lip,0,43,16,5.5,3.2,4.4)
 fill('16131b',0,42,18,4.4,.7,2.8)
 fill(nose,0,45,18,3.7,1.95,3)
 for(const s of [-1,1]){
  const b=(c,x,...args)=>fill(c,s*x,...args)
  b(deep,10,47,6,3.25,4.25,2.8)
  b(lip,10.6,47,7,2.4,3.3,2.3)
  b(nose,11,47,8,1.6,2.2,1.7)
  b('100f17',1.6,45,20,1,1,1)
  b('15131b',4,49,16,3.2,2.95,2.3)
  b('965422',4,49,18,2.1,2.1,1)
  b('231914',4,49,19,1.15,1.25,.85)
  b('e7bf84',5,50,19,.6,.6,.6)
  b('393742',4,52,15,4.35,1.15,2.9)
 }
 return groups
}
export function bake(m,cells,frame,colorFor){
 // Exposed faces only. Shade shared corners from adjoining solid voxels.
 const positions=[],indices=[],colors=[],normals=[]
 const steps=[1,128,16384],palette=new Map()
 for(const [idx,[x,y,z,c]] of cells){
  if(!palette.has(c))palette.set(c,colorFor(c))
  const color=palette.get(c)
  for(let a=0;a<3;a++)for(const s of [-1,1]){
   const outside=idx+s*steps[a]
   if(cells.has(outside))continue
   const u=(a+1)%3,v=(a+2)%3,start=positions.length/3
   for(const [du,dv] of [[-1,-s],[-1,s],[1,s],[1,-s]]){
    const point=[x,y+.5,z],normal=[0,0,0]
    point[a]+=s*.5;point[u]+=du*.5;point[v]+=dv*.5;normal[a]=s
    const h=du*steps[u],k=dv*steps[v]
    const ao=Number(cells.has(outside+h))+Number(cells.has(outside+k))+Number(cells.has(outside+h+k))
    const l=(1-.145*ao)*(a===1?1.09:1)*(.992+.016*((Math.imul(idx^(idx>>>11),0x9e3779b1)>>>24)/255))
    frame?.(point,normal)
    positions.push(...point);normals.push(...normal);colors.push(color.r*l,color.g*l,color.b*l,1)
   }
   indices.push(start,start+1,start+2,start,start+2,start+3)
  }
 }
 const data=new VertexData()
 Object.assign(data,{positions,indices,normals,colors});data.applyToMesh(m)
}

export function silverback(scene){
 const m=new Mesh('Silverback · V1',scene)
 bake(m,sculpt(false),null,c=>Color3.FromHexString('#'+c))
 m.material=new StandardMaterial('Charcoal',scene)
 m.material.specularColor=new Color3(.025,.025,.03)
 m.receiveShadows=true
 return m
}
const k=1/2.24
const fur={343341:1,252432:.7,'1c1c26':.48,474654:1.3,'3d3b47':1.14,393742:1.08,'514e59':1.37}
const skin={'55505a':1,'39343b':.68,'6e6361':1.23,'504651':.94,'453f48':.85,'5e5660':1.1,'57505a':1.04,'46404a':.83,'62606d':1.17}
function pigment(c,look,baby){
 const [coat,,,face,,,eye]=look
 const rgb=x=>Color3.FromHexString('#'+x)
 if(c==='965422'&&eye!=='cd812a')return rgb(eye)
 if(c==='797986'||c==='999aa5'||c==='626271'){
  if(baby)return rgb(coat).scale(c==='999aa5'?1.23:1.06)
  if(coat!=='373641')return Color3.Lerp(rgb(c),rgb(coat),.33)
 }
 if(fur[c]&&coat!=='373641')return rgb(coat).scale(fur[c])
 if(skin[c]&&face!=='514952')return rgb(face).scale(skin[c])
 return rgb(c)
}

// Rotate the long axis of each sculpted link onto the gait solver's local -Y.
function localFrame(a,b,len){
 const origin=new V(...a),q=Quaternion.Identity(),p=new V()
 let ratio=k
 if(b){
  const axis=new V(...b).subtract(origin)
  ratio=len/axis.length()
  Quaternion.FromUnitVectorsToRef(axis.normalize(),new V(0,-1,0),q)
 }
 return (xyz,n)=>{
  p.copyFromFloats(...xyz).subtractInPlace(origin).rotateByQuaternionToRef(q,p)
  xyz[0]=p.x*k;xyz[1]=p.y*ratio;xyz[2]=p.z*k
  p.copyFromFloats(...n).rotateByQuaternionToRef(q,p)
  p.y*=k/ratio;p.normalize().toArray(n)
 }
}

let sections
export function silverbackFactory(scene,shadows,part){
 const material=new StandardMaterial('Silverback fur',scene)
 material.specularColor=new Color3(.025,.025,.03)
 const cache=new Map()
 return look=>{
  sections??=sculpt(true)
  const node=(name,parent)=>{
   const d=new TransformNode(name,scene);d.parent=parent;return d
  }
  const base=node('Silverback V1',null),root=node('Body pivot',base),body=node('Torso',root)
  body.rotationQuaternion=Quaternion.Identity()
  function piece(parent,name,frame,baby=false){
   const id=[name,baby,look[0],look[3],name.endsWith('ead')?look[6]:''].join('/')
   const m=new Mesh(name,scene)
   const geo=cache.get(id)
   if(geo&&!geo.isDisposed())geo.applyToMesh(m)
   else{
    bake(m,sections.get(name),frame,c=>pigment(c,look,baby))
    cache.set(id,m.geometry)
   }
   const shared=m.geometry
   m.onDisposeObservable.addOnce(()=>{if(shared.isDisposed()&&cache.get(id)===shared)cache.delete(id)})
   m.parent=parent;m.material=material;m.receiveShadows=true
   shadows.addShadowCaster(m,false)
   return m
  }
  const adultBody=piece(body,'Barrel',localFrame([0,0,0]))
  const infantBody=piece(body,'Barrel',localFrame([0,0,0]),true)
  const headFrame=localFrame([0,46.5,8])
  const head=piece(body,'Head',headFrame),infant=piece(body,'Infant head',headFrame,true)
  head.position.set(0,46.5*k,8*k);infant.position.copyFrom(head.position)
  infant.setEnabled(false);infantBody.setEnabled(false)
  const limbs=[-1,1].map(s=>{
   function limb(hand){
    const a=hand?[s*17,35,1]:[s*10,17,-10]
    const b=hand?[s*20,21,3]:[s*12,10,-6]
    const c=hand?[s*21,4,17]:[s*11,2,-4]
    const len=hand?7:4.5
    const frames=hand?{Shoulder:localFrame(a,b,len),Forearm:localFrame(b,c,len),Hand:localFrame(c)}
     :{Thigh:localFrame(a,b,len),Shin:localFrame(b,c,len),Foot:localFrame(c)}
    const group=makeLimb(root,(parent,name)=>piece(parent,s+name,frames[name]),1,s,hand,look)
    Object.assign(group.rig,{joint:new V(...a).scale(k),track:Math.abs(c[0])*k,z:c[2]*k,pad:c[1]*k,fold:hand?2.25:.75})
    return group
   }
   return {s,arm:limb(true),leg:limb(false)}
  })
  const grips=rig(root,part,look,1,limbs)
  return {base,root,body,head,adultHead:head,infant,limbs,grips,restZ:head.position.z,y:head.position.y,tail:[],
   mouthOffset(){return new V(0,-4*k,(this.young?13:14)*k)},
   setYoung(young){adultBody.setEnabled(!young);infantBody.setEnabled(young)}}
 }
}
