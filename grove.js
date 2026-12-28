import {branchForm} from './wood.js'
import {forest} from './ridge-voxels.js'
import {span} from './climbing.js'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial.js'
import {Color3} from '@babylonjs/core/Maths/math.color.js'
import {batch} from './batch.js'
import {landscapeMaps} from './landscape-maps.js'

import {ground,edge,biome} from './world.js'
export function grove(scene,shadows,detailed=false,natural=false){
 const material=scene&&new StandardMaterial('Grove',scene)
 if(scene)material.specularColor=Color3.Black()
 if(scene)landscapeMaps(scene,material)
 const detail=scene&&detailed?forest(scene,shadows):null
 const regions=new Map()
 const noop={box(){}}
 function tile(x,z){
  if(!scene)return {soil:noop,wood:noop}
  const i=Math.floor(x/16),j=Math.floor(z/16),key=i*100+j
  if(!regions.has(key))regions.set(key,{x:i*16+8,z:j*16+8,soil:batch(scene,material,'Vale'),wood:batch(scene,material,'Forest')})
  return regions.get(key)
 }
 const maxDrop=(x,z,y)=>Math.max(1.4,y-Math.min(ground(x-1,z),ground(x+1,z),ground(x,z-1),ground(x,z+1))+.08)
 const trees=[],fruit=[]
 let seed=191
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 const pick=a=>a[Math.floor(rand()*a.length)]
 const terrain=[['639d43','79a843','70a538'],['268b97','298f9b','278e95'],['5c9447','76a84e'],['738f6d','638271','617c79'],['c6ab50','b6a342','cfb45e'],['f0ca80','ecc77f'],['577f42','4f8653'],['329fa5','278490'],['a85832','bf7042','d48052'],['256e88','217e95']]
 for(let x=-edge-3;x<=edge+3;x++)for(let z=-edge-3;z<=edge+3;z++){
  const {soil,wood}=tile(x,z)
  const y=ground(x,z),zone=biome(x,z)
  const path=zone===0&&(Math.abs(x-2.8*Math.sin(z*.25))<1.3||Math.abs(z-5-1.4*Math.sin(x*.12))<1.25)
  let color=path?pick(['bd995d','c9a668','ba9759']):pick(terrain[zone])
  if(detailed){
   const n=Math.abs(x*71+z*31)%3
   if(path)color=['af8961','b99668','a68b67'][n]
   else if(zone===0||zone===2||zone===3)color=['536641','68744b','596c46'][n]
   if(y<0)color=['326275','346579','365f6c'][n]
   if(y>4)color=['69685e','777468','575d58'][n]

   if(!path&&y>=0&&Math.abs(x*37+z*17)%13===0){
    for(let i=0;i<3;i++)wood.box(i?'74736b':'575c55',x+.32*i-.25,y+.044+i*.015,z+.1*i,.26-i*.04,.105+i*.03,.23-i*.021)
   }
  }
  const mask=8|(ground(x-1,z)<y?1:0)|(ground(x+1,z)<y?2:0)|(ground(x,z-1)<y?16:0)|(ground(x,z+1)<y?32:0)
  const depth=maxDrop(x,z,y)
  soil.box(color,x,y-depth/2,z,1,depth,1,false,mask)
  if(y<0){
   if(rand()<.14)soil.box('82d4c2',x,y+.007,z,.18,.01,.62,true)
   if(x<0&&rand()<.12)wood.box('7fab40',x,y+.025,z,.64,.04,.51)
  }else if(!path&&rand()<(zone===5?.04:.18)){
   const h=.13+rand()*(zone===4?.8:.42)
   if(detailed){
    for(let j=-2;j<=2;j++){
     const u=Math.cos(x*z+j),v=Math.sin(x*z+j)
     const H=h*(.36+.055*j)
     wood.box(j<0?'596230':'83813e',x+u*.16,y+H*.5,z+v*.16,.068,H,.062)
     wood.box(j<0?'93823f':'af974e',x+u*.21,y+H,z+v*.21,.112,H*.52,.084)
    }
   }else for(let j=-1;j<=1;j++)wood.box(zone===4?'d4ba59':j?'45812c':'99c849',x+j*.13,y+h*.42,z+j*.09,.14,j?h*.85:h*1.4,.15)
   if(rand()<.11)wood.box(rand()<.5?'ff7332':'ffda88',x,y+h*(detailed?.62:1.1),z,detailed?.09:.19,detailed?.08:.16,detailed?.09:.2)
   if(zone===0&&rand()<.18&&!detailed)for(let i=0;i<5;i++){
    const a=i*1.257
    for(let n=1;n<=3;n++)wood.box(n===3?'72ac32':'338346',x+Math.sin(a)*n*.22,y+.16*n,z+Math.cos(a)*n*.22,.39,.21,.39)
   }
  }
 }
 function fig(x,y,z){
  if(!scene)return fruit.push({mesh:{setEnabled(){}},x,y,z,ready:0})
  const f=batch(scene,material,'Berries')
  f.box('ff5425',0,.2,0,.39,.39,.39)
  f.box('ffa829',.13,.2,.1,.21,.26,.25)
  f.box('b6df4c',-.09,.45,0,.32,.1,.17)
  const mesh=f.bake()
  mesh.position.set(x,y,z)
  fruit.push({mesh,x,y,z,ready:0})
 }
 function tree(x,z,h){
  const {wood}=tile(x,z),zone=biome(x,z)
  const y=ground(x,z),top=y+h
  const t={x,y,z,top}
  if(natural)Object.defineProperty(t,'wood',{value:branchForm(x,z)})
  trees.push(t)
  if(detail){
   // Consume the same randomized palette choice as the server.
   detail.tree(x,z,y,h,zone,t.wood)
   if(zone!==3&&zone!==4&&zone!==6)rand()
  }else{
   wood.box('714329',x,(top+y)/2-.25,z,1.62,h+.5,1.62)
   for(const s of [-1,1]){
    wood.box('855333',x+s*.7,y+h*.45,z+.23,.41,h*.91,.53)
    wood.box('583726',x+s*.36,y+h*.49,z-.79,.24,h*.98,.1)
    wood.box('765036',x+s*(span+.77)/2,top-.38,z,span-.77,.75,1.41)
    wood.box('583726',x+s*1.31,top-1.06,z,1.24,.7,1.1)
   }
   wood.box('855333',x,top-.41,z+1.91,1.31,.81,2.24)
   // Leave the south face unobstructed for a climb from the trail.
   wood.box('714329',x,top+1.67,z+2.7,.71,3.46,.62)
   if(zone===0||zone===2||zone===6){
    // Rainforest understory, climbing vines and split leaf fans.
    for(const side of [-1,1]){
     const a=x*.38+z*.62+side*1.8
     const X=x+Math.sin(a)*2.4,Z=z+Math.cos(a)*2.4,Y=ground(X,Z)
     for(let j=0;j<6;j++){
      const u=Math.cos(a+j*1.047),v=Math.sin(a+j*1.047)
      for(let n=1;n<=3;n++){
       wood.box(['206338','338137','76ad3b'][n-1],X+u*n*.33,Y+.21*n+.18*Math.sin(j),Z+v*n*.33,.54,.23,.54)
      }
     }
     const vineX=x+side*1.34,vineZ=z+.47
     wood.box('3b672e',vineX,top-1.6,vineZ,.095,3.08,.09)
     for(let n=0;n<6;n++)wood.box(n%2?'3b903b':'81ac3c',vineX+(n%2?.13:-.13),top-1.4-n*.32,vineZ,.31,.21,.19)
    }
   }
   if(zone===5){
    for(let j=0;j<9;j++)for(let k=0;k<5;k++){
     const a=j*.7
     wood.box(k<2?'428547':'649c34',x+Math.sin(a)*k*.81,top+3.6-.15*(k-2)**2,z+2.7+Math.cos(a)*k*.81,1.06,.45,1.09)
    }
   }
   if(zone===6||zone===2)for(const s of [-1,1])for(let k=1;k<=4;k++)wood.box('583726',x+s*k*.36,y+1.25-k*.29,z+.47,.58,.66,.51)
   if(zone===4||zone===8){
    // Broad, flat acacia crowns over the eastern grasslands.
    for(let j=0;j<6;j++){
     const a=j*Math.PI/3,X=x+2.45*Math.sin(a),Z=z+2.7+2.45*Math.cos(a)
     wood.box('765036',(x+X)/2,top+2.8,(z+2.7+Z)/2,Math.abs(X-x)+.42,.43,Math.abs(Z-z-2.7)+.42)
     wood.box('765036',X,top+3.2,Z,.47,1.2,.47)
     wood.box('62652a',X,top+3.9,Z,3.86,.81,3.83)
     wood.box(j%2?'9c9b35':'879039',X,top+4.52,Z,3.25,.54,3.2)
    }
   }
   const colors=zone===3?['184a41','2b6b52','659775']:zone===4?['645f22','938735','c8b14c']:zone===6?['19462c','296343','649142']:pick([['215a39','428842','89b942'],['175443','337b51','66a94c'],['376b2a','649638','acbe41']])
   for(let i=0;i<(zone===5?0:zone===4||zone===8?0:8);i++){
    const a=i*2.4,X=x+Math.sin(a)*1.92,Z=z+2.7+Math.cos(a)*1.86,Y=top+3.35+i%3*.48
    wood.box(colors[0],X,Y,Z,3.1,1.35,2.67)
    wood.box(colors[1],X,Y+.85,Z,2.67,1.12,2.58)
    wood.box(colors[2],X,Y+1.55,Z,2.2,.43,1.98)
    for(let j=0;j<4;j++)wood.box(colors[j%3],X+Math.sin(a+j)*1.65,Y+.35*j,Z+Math.cos(a+j)*1.64,1.41,.52,1.39)
    if(i%3===0)wood.box(colors[1],X,Y-1.9,Z+1.14,.17,3.5,.18)
   }
  }
  if(Math.max(Math.abs(x),Math.abs(z))<edge){
   const f=t.wood?.fruit
   if(f)fig(x+f.x,top+f.y,z+f.z)
   else fig(x+2.56,top,z)
   if(rand()<.65)fig(x-2,ground(x-2,z-2),z-2)
  }
 }
 // The first row is a short practice route with staggered branch heights.
 for(let n=-4;n<=2;n++){
  const x=n*8
  if(ground(x,5)>=0)tree(x,5,(n===0?4.8:n===1?5.7:5.1+.38*Math.sin(n))-ground(x,5))
 }
 for(let a=-edge/8;a<=edge/8;a++)for(let b=-edge/8;b<=edge/8;b++){
  const x=a*8+Math.round(rand()*4-2),z=b*8+Math.round(rand()*4-2)
  const zone=biome(x,z)
  if(ground(x,z)<0||(!a&&Math.abs(b)<=1)||trees.some(t=>Math.hypot(x-t.x,z-t.z)<5.8))continue
  if(rand()<[0,1,.06,.22,.69,.45,.18,1,.84,1][zone])continue
  tree(x,z,[5.3,0,4.7,5.7,3.7,5.1,4.1,0,4.5,0][zone]+rand()*1.48)
 }
 for(const region of regions.values()){
  region.soil=region.soil.bake()
  region.wood=region.wood.bake()
  shadows.addShadowCaster(region.wood,false)
 }
 function stream(p){
  detail?.stream(p)
  for(const region of regions.values()){
   const visible=Math.hypot(region.x-p.x,region.z-p.z)<51
   if(region.visible===visible)continue
   region.visible=visible
   region.soil.setEnabled(visible);region.wood.setEnabled(visible)
  }
  for(const f of fruit)f.mesh.setEnabled(!f.ready&&Math.hypot(f.x-p.x,f.z-p.z)<31)
 }
 return {trees,fruit,stream}
}
