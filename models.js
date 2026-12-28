import {blendedModels} from './joint-coat.js'
import {detailedFactory} from './canopy-models.js'
import {silverbackFactory} from './silverback.js'
import {colors as palette} from './appearance.js'
import {makeLimb} from './gait.js'
import {Quaternion} from '@babylonjs/core/Maths/math.vector.js'
import {rig} from './climbing.js'
import {Engine} from '@babylonjs/core/Engines/engine.js'
import {Color3} from '@babylonjs/core/Maths/math.color.js'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial.js'
import {RawTexture} from '@babylonjs/core/Materials/Textures/rawTexture.js'
import {TransformNode} from '@babylonjs/core/Meshes/transformNode.js'
import {batch} from './batch.js'
import {bakePart} from './voxel-part.js'

export function models(scene,shadows,display=false,legacy=false){
const mat=new StandardMaterial('Fur',scene)
mat.specularColor=Color3.Black()
let seed=376
function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
const tex=new Uint8Array(128*128*4)
for(let i=0;i<128*128;i++){
 const v=211+rnd()*44
 tex.set([v,v,v,255],4*i)
}
mat.diffuseTexture=RawTexture.CreateRGBATexture(tex,128,128,scene,true,false,Engine.TEXTURE_NEAREST_NEAREST_MIPLINEAR)
mat.diffuseTexture.wrapU=mat.diffuseTexture.wrapV=1
const skin={color:c=>Color3.FromHexString('#'+c),uv(c,a,s,[x,y,z],uv){uv.push(.5+(a===2?x:z)/32,.1+(a===1?x:y)/39)}}
const sides=[-1,1]
function part(parent,name,draw){
 const m=bakePart(batch(scene,mat,name,parent,null,skin),draw)
 shadows.addShadowCaster(m,false)
 return m
}
function island(root){
 part(root,'Moss',b=>{
  for(let i=-3;i<=3;i++){
   const d=[10,17,21,23][3-Math.abs(i)]
   b('574433',4*i,-1.4,0,4,2.1,d)
   b(i%2?'647839':'708342',4*i,-.27,0,4,.54,d+.2)
   for(let n=0;n<13;n++){
    const x=4*i+rnd()*3-1.5,z=(rnd()-.5)*(d-1.5)
    b(n%2?'819446':'586e34',x,.025+n*.001,z,.6+rnd(),.055,.55+rnd())
   }
  }
  for(const s of sides)for(let i=0;i<4;i++){
   const x=s*(9+rnd()*3),z=rnd()*8-5
   for(let j=-1;j<=1;j++)b(j?'829938':'a4b849',x+j*.57,.55,z+j*.22,.62,1+rnd()*2,.68)
  }
 })
}
const blend=blendedModels(scene,shadows)
const detailed=detailedFactory(scene,shadows,part)
const gorilla=silverbackFactory(scene,shadows,part)
function primate(id,look){
 if(!display&&!legacy){
  const colors=palette(id,look)
  const d=id===1?gorilla(colors):detailed(id,colors)
  return blend(d,id,colors)
 }
 const monkey=id===0,ape=id===1,chimp=id===3
 const [coat,shade,tip,face,lip,dark,eye]=palette(id,look)
 const base=new TransformNode('Island',scene)
 if(display){base.position.x=(1-id)*38;island(base)}
 const root=new TransformNode('Body pivot',scene);root.parent=base
 root.scaling.setAll(monkey?.91:ape?1:.96)
 const limbs=[]
 const body=part(root,'Torso',b=>{
  if(monkey){
   b(coat,0,7,-1,7,7,7)
   b(coat,0,12,0,7.6,8,6)
   b('dfb578',0,12,2.45,6,8,2)
   b(face,0,15,2,7,4,3.5)
   b('a5794a',0,9,2.7,4,3,1)
  }else if(chimp){
   b(coat,0,8,-1.7,9,9,9)
   b(coat,0,14,.4,12,8,9)
   b(shade,0,12,4.2,8,9,2)
   b(tip,0,16,-1,10,4,8)
   for(const s of sides)b('4a3932',s*2.3,14,5,4.4,5,1.3)
  }else if(ape){
   b(coat,0,11,-3,11,11,13)
   b('858692',0,13,-5.6,11.6,8,8.3)
   b('a7a5a9',0,16,-4,10,4,10)
   b(coat,0,16,1,16,10,11)
   b(shade,0,14,6,11,8,2)
   b(tip,0,20,0,13,4,9)
   for(const s of sides){
    b('696a79',s*5.8,14,-5.5,1.1,6.4,6.2)
    b('9899a1',s*4.3,14.4,-9.6,2.2,5.5,1)
   }
   for(const s of sides)b('49414a',s*3.5,16,6.3,6.8,4.7,2)
  }else{
   b(shade,0,9,-1,11,13,10)
   b(coat,0,14,0,14,9,10.5)
   b('6d3427',0,12,4.6,9,9,2)
   for(let j=-4;j<=4;j++)b(j%2?coat:'92391c',j*1.34,12.5,-5.1,1.4,12-Math.abs(j)+rnd()*3,1.5+rnd())
   for(const s of sides)for(let j=0;j<3;j++)b(j%2?shade:coat,s*(4+j),13-j,5-j,1.65,10-j,2)
  }
 })
 if(!display){
  body.rotationQuaternion=Quaternion.Identity()
  part(body,'Neck',b=>{
   b(coat,0,16.6,ape?3:1,monkey?5:7.6,6,ape?8:6)
   b(monkey?face:shade,0,16.4,ape?5:2.7,monkey?4:6,4.3,3.6)
  })
 }
 const head=part(body,'Head',b=>{
  const w=monkey?9:ape?10:11
  b(coat,0,0,0,w,9,8.5)
  b(monkey?shade:coat,0,4,0,w-1,3,7)
  b(monkey?shade:coat,0,5,0,w-4,ape?4:2.8,5)
  b(face,0,0,3.9,w-1,6.4,2)
  b(lip,0,-2.1,5,monkey?4.5:6.5,3,2.6)
  b(ape?face:lip,0,-3.5,4.8,monkey?4:6,1.6,2.4)
  b(dark,0,-2.78,6.31,monkey?2.5:ape?5:3.4,.29,.16)
  b(monkey?'9c5538':dark,0,-.8,6,monkey?2:4,1.44,1.45)
  for(const s of sides){
   b('160f13',s*(monkey?.48:1),-.94,6.73,monkey?.49:.94,.52,.16)
   b(ape?shade:coat,s*w*.51,0,0,2,3,2)
   b(monkey&&!look?.[1]?'d58c62':face,s*w*.54,0,.7,1.55,2,1)
   if(monkey){
    b(face,s*3.9,.65,3,2,6,3)
    b('ffdc95',s*3,-2,3.9,2,3,1.6)
    b(shade,s*2.65,3.65,3.8,3.9,1.45,2)
   }else if(chimp){
    b(coat,s*4.3,-.1,3.7,2.6,6.8,2)
    b(shade,s*3.8,-2.5,4.5,1.4,4,1.4)
    b('422923',s*6.1,.25,1.7,2.65,4.6,1.8)
    b(look?.[1]?face:'cf8360',s*6.25,.25,2.7,2.15,3.5,.6)
    b('874735',s*6.25,.18,3.05,1.1,2,.3)
    b(coat,s*2,3.6,4,3.45,1.84,2.21)
   }else if(ape){
    b(shade,s*4.2,-1,3.4,2.4,6,3)
    b(coat,s*4.4,-3,3,1.5,4,2.6)
   }else{
    b(tip,s*5.3,0,1.2,2.8,8,5)
    b(face,s*4.7,-.15,4,3.5,8.1,2.6)
    b('684e46',s*6.2,0,4.2,2.1,5.7,2.4)
    b('745240',s*5.3,2.7,4.3,2.6,1.9,2.3)
    b('893014',s*1.3,-5,3,2.8,4.5,3)
    b(coat,s*3.5,-4.1,3.3,2,4.4,2.5)
    b(tip,s*2.3,-5.1,3.4,1.6,3.2,2)
   }
   const x=s*(monkey?2.25:2)
   b(monkey?'b97845':dark,x,1,4.94,monkey?2.6:3.3,2.45,.55)
   b('180f13',x,.92,5.28,monkey?1.72:1.55,monkey?2:1.23,.44)
   b(eye,x,.86,5.52,.89,monkey?1.31:.81,.12)
   b('160e10',x,.99,5.6,.52,.74,.1)
   b('fff5ce',x+.24,1.25,5.67,.32,.3,.09)
   b(monkey?'ffe2a8':ape?'322c35':'795548',x,monkey?2.48:2.15,5,monkey?3.1:3.85,ape?1.48:1,1.35)
   if(ape)b(shade,s*.76,1.72,5.3,1.5,1.02,1)
  }
  if(!ape&&!monkey&&!chimp)for(let i=-2;i<=2;i++)b(i%2?coat:tip,i*1.6,4.7,2.4,1.8,3.6-Math.abs(i)*.73,2.6)
 })
 head.position.set(0,monkey?20:ape?21:20,monkey?1:ape?6:chimp?3:2)
 // Juvenile head uses the same neck pivot as the adult rig.
 const infant=part(body,'Infant head',b=>{
  const w=[10,11,11,10.5][id]
  b(coat,0,.1,-.2,w,8.2,8.2)
  b(coat,0,3.7,0,w-1.6,2.5,6.5)
  b(face,0,-.25,3.75,w-1.2,6.25,1.5)
  b(lip,0,-1.95,4.7,monkey?4.1:5.5,2.45,1.45)
  b(dark,0,-2.25,5.46,2.1,.26,.12)
  b(ape?shade:dark,0,-.95,5.29,ape?3.3:2.25,1.1,.86)
  for(const s of sides){
   b('140f10',s*(ape?.75:.48),-.92,5.74,.42,.36,.08)
   const x=s*2.13
   b(dark,x,.67,4.59,2.48,2.45,.4)
   b(eye,x,.55,4.83,1.89,1.84,.18)
   b('180f12',x,.72,4.96,1.2,1.35,.14)
   b('fff8db',x-.38,1.17,5.07,.57,.59,.1)
   b(monkey?face:tip,x,2.35,4.49,2.87,.52,.5)
   const ear=chimp?3.86:monkey?3.2:2.65
   b(coat,s*w*.54,.18,.55,ear,ear+1,1.65)
   b(face,s*w*.56,.18,1.45,ear-.68,ear-.37,.61)
   b(lip,s*w*.56,.08,1.82,ear-1.52,ear-1.24,.25)
   if(monkey)b(face,s*4.25,.18,3.31,1.6,5.6,2.22)
   if(ape)b(shade,s*4.65,-1.21,3.66,1.27,4.8,1.64)
   if(id===2){
    b(tip,s*5.1,-.88,2.3,1.84,6.12,3.57)
    b(coat,s*4.55,-3.4,2.08,1.34,2.25,2.55)
   }
   if(chimp)b(tip,s*4.59,-1.86,3.25,1.29,3.81,1.16)
  }
  if(monkey)b(shade,0,4.35,.6,6,2.45,5.3)
  if(ape)b(tip,0,4.51,.32,4.1,1.67,4.42)
  if(chimp)b(coat,-.72,4.8,.03,3.45,1.85,4.14)
  if(id===2)for(let i=-1;i<=1;i++)b(i?coat:tip,i*1.66,4.82,.7,1.6,i?1.96:3.6,3.7)
 })
 infant.position.copyFrom(head.position)
 infant.setEnabled(false)
 for(const s of sides){
  if(!display){
   const colors=[coat,shade,tip,face,lip,dark]
   limbs.push({s,leg:makeLimb(root,part,id,s,false,colors),arm:makeLimb(root,part,id,s,true,colors)})
   continue
  }
  const leg=part(root,'Hind leg',b=>{
   const x=s*(monkey?3.5:ape?4.8:5)
   b(coat,x,6.1,ape?-5:0,monkey?4:5.5,7,7)
   b(shade,x,3,ape?-6:1,monkey?3:4.8,5,4.4)
   const z=ape?-4:2.6
   b(dark,x,1,z,monkey?3.1:4.7,2,5)
   for(let i=-1;i<=1;i++)b(face,x+i*(monkey?.86:1.3),.67,z+2.56,monkey?.8:1.16,1.34,2)
  })
  const arm=part(root,'Forelimb',b=>{
   const x=monkey?5:ape?8.6:chimp?6.7:8.85
   const r=monkey?2.6:ape?6.8:chimp?3.9:4.6
   b(coat,s*x,14,1,r,monkey?5:9,r)
   b(ape?tip:monkey?face:tip,s*x,16,1,r+.15,monkey?2.7:5,r+.1)
   b(coat,s*(x+.7),10,2.1,r-.27,7,r-.43)
   b(shade,s*(x+1),6.6,4,r-.46,7,r-.54)
   b(coat,s*(x+1),7.2,4.5,r-.28,6,r-.56)
   if(!ape&&!monkey&&!chimp)for(let j=0;j<3;j++){
    b(j===1?coat:'d05c1f',s*(x+.5+j*1.1),11.7,4.1+j*.15,1.21,9-j*1.3,1.48)
    b(j===1?shade:coat,s*(x+1.6-j*1.2),7,6.43+j*.1,1.26,6+j*.85,1.01)
   }
   if(!monkey&&!chimp)for(let j=0;j<4;j++)b(j%2?coat:ape?shade:tip,s*(x+r*.41),10-j*1.6,2.35+j*.86,1.5,ape?3:5,1.58)
   b(dark,s*(x+1),2.91,5.6,r-.36,3.9,r-.48)
   for(let j=-1.5;j<=1.5;j++)b(monkey?lip:face,s*(x+1)+j*r*.2,1.36,monkey?6.4:7,r*.18,2.72,r*.62)
  })
  limbs.push({s,leg,arm})
 }
 const tail=[]
 if(monkey){
  const path=[[0,7,-4],[1,6,-6],[3,5,-7],[5,4,-8],[7,4,-8],[9,5,-8],[10,7,-8],[11,9,-8],[11,11,-8],[10,13,-8],[8,14,-8],[6,14,-8],[5,12,-8]]
  for(let i=0;i<path.length;i++){
   const m=part(body,'Curled tail',b=>b(i>9?shade:coat,0,0,0,2.58-i*.04,2.57-i*.036,2.51-i*.034))
   m.position.set(...path[i]);tail.push(m)
  }
 }
 const grips=display?[]:rig(root,part,[coat,shade,tip,monkey?lip:face],id)
 return {base,infant,adultHead:head,restZ:head.position.z,grips,limbs,root,head,body,tail,y:head.position.y}
}
return primate
}
