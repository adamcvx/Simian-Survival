import {Mesh} from '@babylonjs/core/Meshes/mesh.js'
import {TransformNode} from '@babylonjs/core/Meshes/transformNode.js'
import {Vector3 as V,Quaternion} from '@babylonjs/core/Maths/math.vector.js'
import {Color3} from '@babylonjs/core/Maths/math.color.js'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial.js'
import {bake} from './silverback.js'
import {rig} from './climbing.js'
import {makeLimb} from './gait.js'

// Sculpt on a fine lattice in the local frame of each animated joint.
const resolution=2.5
function brush(cells){
 return (color,X,Y,Z,w,h,d,n=2.4)=>{
  const [x,y,z,a,b,c]=[X,Y,Z,w,h,d].map(v=>v*resolution)
  for(let i=Math.ceil(x-a);i<=x+a;i++)
   for(let j=Math.ceil(y-b);j<=y+b;j++)
    for(let k=Math.ceil(z-c);k<=z+c;k++){
     if(Math.abs((i-x)/a)**n+Math.abs((j-y)/b)**n+Math.abs((k-z)/c)**n<=1)
      cells.set(i+128*j+16384*k,[i,j,k,color])
    }
 }
}
export function detailedFactory(scene,shadows,part){
 const cache=new Map(),material=new StandardMaterial('Canopy fur',scene)
 material.specularColor.set(.025,.025,.03)
 return (id,colors)=>{
  const [coat,shade,tip,face,lip,dark,eye]=colors
  const monkey=id===0,orang=id===2
  const node=(name,parent)=>{const n=new TransformNode(name,scene);n.parent=parent;return n}
  const base=node(['Capuchin','','Orangutan','Chimpanzee'][id],null)
  const root=node('Body pivot',base)
  function piece(parent,name,draw){
   const key=[id,name,...colors.slice(0,name.includes('head')?7:6)].join('/')
   const m=new Mesh(name,scene)
   const geo=cache.get(key)
   if(geo&&!geo.isDisposed())geo.applyToMesh(m)
   else{
    const cells=new Map()
    draw(brush(cells))
    bake(m,cells,p=>{p[0]/=resolution;p[1]=(p[1]-.5)/resolution;p[2]/=resolution},c=>Color3.FromHexString('#'+c))
    cache.set(key,m.geometry)
   }
   const g=m.geometry
   m.onDisposeObservable.addOnce(()=>{if(g.isDisposed()&&cache.get(key)===g)cache.delete(key)})
   m.parent=parent;m.material=material;m.receiveShadows=true
   shadows.addShadowCaster(m,false)
   return m
  }
  const radius=monkey?3.8:orang?6.65:5.65
  const body=piece(root,'Mantle',b=>{
   b(shade,0,9,-1.35,radius*.82,5.25,radius*.81)
   b(coat,0,12,-.4,radius*.91,6.15,radius*.88)
   b(coat,0,14.8,.15,radius*1.07,4.2,radius*.82)
   b(tip,0,16,-1,radius,2.7,radius*.68)
   b(coat,0,17,1,radius*.76,3.4,3.3)
   b(monkey?face:shade,0,11,monkey?2:3.55,radius*.65,5.1,1.52)
   for(const s of [-1,1]){
    b(monkey?face:orang?shade:tip,s*radius*.37,14.25,monkey?2:3.6,radius*.45,2.7,1.45)
    b(monkey?face:coat,s*radius*.89,15,.6,radius*.45,3.2,3.15)
    for(let j=0;j<5;j++){
     const x=s*(.5+j)*radius*.18
     b(j%2?coat:tip,x,14-j*.23,-.7-radius*(.8-.024*j*j),.96,orang?5.9-j*.21:3.5,1.1)
     if(orang)b(j%2?tip:coat,s*(4.6+j*.42),12-j*.48,3-j*.88,1.1,4.9-j*.52,1.2)
    }
   }
  })
  body.rotationQuaternion=Quaternion.Identity()
  const portrait=baby=>piece(body,baby?'Infant head':'Adult head',b=>{
   const w=(monkey?4.4:orang?5.2:4.9)+(baby?.35:0)
   const hair=monkey?shade:coat
   b(shade,0,.35,-.6,w,5,4.5)
   b(hair,0,1,-.9,w,4.9,4.55)
   b(hair,0,3.65,-.36,w*.85,2.65,3.82)
   for(let j=-2;j<=2;j++){
    b(monkey?shade:j%2?coat:tip,j*1.13,4.55-.28*Math.abs(j),1,1.31,orang?2.6-.33*Math.abs(j):1.9,2.7)
   }
   b(face,0,.1,2.8,w*.85,3.8,2.06)
   for(const s of [-1,1]){
    const ear=orang?1.6:monkey?1.88:2.14
    b(shade,s*w,.05,-.3,ear,ear*1.2,1.31)
    b(lip,s*(w+.28),.08,.24,ear*.8,ear*.96,1.14)
    b(dark,s*(w+.45),.12,.88,ear*.54,ear*.66,.75)
    b(face,s*(w+.18),-.37,1.12,.56,.69,.59)
    if(orang&&!baby){
     b(shade,s*4.45,-.4,2.2,2.1,4.15,2.28)
     b(face,s*4.55,-.24,2.96,1.89,3.82,1.9)
     b(dark,s*4.64,-.18,3.66,1.36,3.1,1.34)
    }
    for(let j=0;j<3;j++){
     b(monkey?face:j===1?tip:coat,s*(w-.54-j*.27),-.6-j*.85,monkey?1.95:1.42,1.42,orang?3.95:2.6,1.86)
    }
    const x=s*(baby?1.92:1.77),r=baby?1.3:1.04
    b(monkey?face:lip,x,.52,3.66,2.13,2.32,1.34)
    b(dark,x,.63,4.42,r*1.45,r*1.25,.91)
    b('1d1516',x,.65,4.92,r,r,.69)
    b(eye,x,.6,5.38,r*.86,r*.9,.42)
    b('180f11',x,.7,5.65,r*.55,r*.64,.46)
    b('ffe9b9',x-.3,1.12,5.94,.27,.29,.28)
    b(monkey?face:orang?face:shade,x,2.03,4.19,1.94,baby?.53:.8,1.12)
   }
   b(monkey?shade:coat,0,3.96,2.98,1.05,1.4,1.35)
   if(orang&&!baby){
    b(shade,0,-3.79,2.3,3.7,3.5,2.7)
    for(let j=-2;j<=2;j++)b(j%2?tip:coat,j*1.14,-4.45,3.49,1,3.1-.52*Math.abs(j),1.45)
   }
   const width=monkey?2.36:orang?3.48:3.04
   const z=monkey?4.48:5.01
   b(face,0,-2.15,z-.5,width,2.4,1.94)
   b(lip,0,-2.68,z,width*.91,1.42,1.56)
   b(dark,0,-2.26,z+.4,width*.88,.34,1.33,3.2)
   b(monkey?face:lip,0,-1.62,z+.28,width*.94,.96,1.45)
   b(monkey?dark:face,0,-.6,z+.37,monkey?.9:1.54,.88,1.18)
   for(const s of [-1,1])b('23161a',s*.56,-.68,z+1.47,.38,.31,.33)
  })
  const head=portrait(false),infant=portrait(true)
  head.position.set(0,20,monkey?1:orang?2:3);infant.position.copyFrom(head.position);infant.setEnabled(false)
  const limbs=[-1,1].map(s=>{
   function limb(hand){
    const w=hand?(monkey?1.54:orang?2.69:2.12):(monkey?1.85:orang?2.56:2.42)
    const len=hand?7:4.5
    const pad=hand?(monkey?1.1:orang?1.55:1.37):1
    return makeLimb(root,(parent,name)=>piece(parent,s+name,b=>{
     if(name==='Hand'||name==='Foot'){
      const flat=!hand||monkey
      b(dark,0,.04,flat?.5:0,w,pad,flat?2.34:w)
      b(face,0,.36,.35,w*.92,pad*.79,flat?1.95:w*.94)
      for(let j=-1.5;j<=1.5;j++){
       const z=(flat?2.78:w*.91)-.2*Math.abs(j)
       b(monkey?lip:face,j*w*.47,flat?-.4:0,z,w*.24,flat?.65:pad,flat?1.25:.83,3)
       b(dark,j*w*.47,-pad*.49,z+(flat?.97:.62),w*.19,.42,.36)
      }
      if(hand)b(face,-s*w*.93,.14,.65,.66,.84,1.13)
     }else{
      const upper=name==='Shoulder'||name==='Thigh'
      const r=upper?w:w*.87
      b(shade,0,-len*.57,0,r,len*.58+.48,r)
      b(coat,0,-len*.34,.15,r*1.04,len*.52+.53,r)
      b(upper&&monkey&&hand?face:upper?tip:coat,0,-len*.08,0,r*1.13,r*1.09,r*1.14)
      for(let j=-1;j<=1;j++)b(orang&&j?tip:coat,s*r*.76,-len*.44+.42*j,j*r*.61,r*.46,orang?len*.61:len*.41,r*.46)
     }
    }),id,s,hand,colors)
   }
   return {s,leg:limb(false),arm:limb(true)}
  })
  const tail=[]
  if(monkey){
   const path=[[0,7,-4],[1,6,-6],[3,5,-7],[5,4,-8],[7,4,-8],[9,5,-8],[10,7,-8],[11,9,-8],[11,11,-8],[10,13,-8],[8,14,-8],[6,14,-8],[5,12,-8]]
   path.forEach((p,i)=>{
    const r=1.61-i*.027
    const m=piece(body,'Curl '+i,b=>b(i>9?shade:coat,0,0,0,r,r,r))
    m.position.set(...p);tail.push(m)
   })
  }
  const grips=rig(root,part,colors,id,limbs)
  return {base,root,head,adultHead:head,infant,body,tail,limbs,grips,restZ:head.position.z,y:head.position.y}
 }
}
