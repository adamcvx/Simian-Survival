import {barkRadius} from './bark.js'
import {nearestLip} from './wood.js'
import {link as poseLink} from './gait.js'
import {Vector3 as V} from '@babylonjs/core/Maths/math.vector.js'

// Branch bounds are shared by landing, grabbing and rendering.
export const span=3.25
export const branches=[
 [-span,span,-.705,.705],[-.655,.655,.705,3.03],[-.81,.81,-.81,.81]
]
export const onBranch=(x,z)=>branches.some(([l,r,b,f])=>x>=l&&x<=r&&z>=b&&z<=f)
const {min,max,abs,sin,cos,hypot}=Math
const clip=(v,a,b)=>max(a,min(b,v))

// Catch an exposed lip from below. The outward normal sets the hang and vault direction.
export function catchEdge(trees,p,k,ignore){
 let best=null,dist=Infinity
 for(const tree of trees){
  const {x,z,top}=tree
  if(tree.wood){
   if(tree===ignore||abs(p.x-x)>6||abs(p.z-z)>7)continue
   const e=nearestLip(tree,p,k)
   if(e){
    const d=hypot(e.x-p.x,e.z-p.z)
    if(d<dist){best=e;dist=d}
   }
   continue
  }
  if(tree===ignore||top-p.y<23*k||top-p.y>32*k||abs(p.x-x)>span+1||abs(p.z-z)>4)continue
  for(const [l,r,b,f] of branches.slice(0,2)){
   const u=p.x-x,v=p.z-z
   const gapX=abs(u-(l+r)/2)-(r-l)/2,gapZ=abs(v-(b+f)/2)-(f-b)/2
   const nx=gapX>gapZ?Math.sign(u-(l+r)/2):0,nz=nx?0:Math.sign(v-(b+f)/2)
   const a=nx?(nx>0?r:l):clip(u,l+6*k,r-6*k)
   const c=nz?(nz>0?f:b):clip(v,b+6*k,f-6*k)
   if(onBranch(a+nx*.04,c+nz*.04)||max(abs(a),abs(c))<1.2)continue
   const d=hypot(a-u,c-v)
   if(d>k*12+.26||d>=dist)continue
   best={tree,x:x+a,z:z+c,nx,nz,pull:0}
   dist=d
  }
 }
 return best
}

// Two links meet at an elbow or knee, with the palm or sole at a fixed bark contact.
function link(mesh,a,b){
 const delta=b.subtract(a),length=delta.length()
 mesh.position.copyFrom(a).addInPlace(b).scaleInPlace(.5)
 mesh.scaling.z=length+.85
 mesh.rotation.set(-Math.atan2(delta.y,hypot(delta.x,delta.z)),Math.atan2(delta.x,delta.z),0)
}
export function rig(root,part,colors,id,limbs){
 const [coat,shade,tip,skin]=colors
 const grips=[]
 for(const s of [-1,1])for(const hand of [true,false]){
  const w=hand?[2.6,6,4.5,3.8][id]:[3.1,4.8,4.2,3.9][id]
  const group=limbs?.find(l=>l.s===s)[hand?'arm':'leg']
  const upper=group?.rig.upper??part(root,'Upper',b=>{
   b(coat,0,0,0,w,w,1)
   b(tip,s*w*.39,0,-.12,w*.27,w*.79,.55)
  })
  const lower=group?.rig.lower??part(root,'Lower',b=>{
   b(shade,0,0,0,w*.8,w*.84,1)
   b(coat,0,w*.2,-.06,w*.83,w*.52,.88)
  })
  const end=part(root,hand?'Grip':'Sole',b=>{
   b(skin,0,0,-1.05,w*.91,2.75,2.08)
   for(let j=-1.5;j<=1.5;j++){
    b(skin,j*w*.205,1.65,-.65,w*.18,1.64,1.23)
    b(shade,j*w*.205,2.25,-.28,w*.174,.62,.74)
   }
   b(skin,-s*w*.49,.42,-.59,w*.25,1.83,1.17)
  })
  // Knuckles roll over the top surface while the palm stays against bark.
  const curl=hand?part(end,'Finger curl',b=>{
   for(let j=-1.5;j<=1.5;j++){
    b(skin,j*w*.205,.28,.75,w*.18,.73,2.1)
    b(shade,j*w*.205,.07,1.72,w*.17,.6,.63)
   }
  }):null
  grips.push({group,upper,lower,end,curl,hand,s,offset:(s>0)===hand?0:.5})
 }
 return grips
}
export function climbingPose(hero,id,p,facing,tree,hang,stride,vertical){
 const active=!!(tree||hang)
 if(!hero.grips[0]?.group)for(const {leg,arm} of hero.limbs){arm.setEnabled(!active);leg.setEnabled(!active)}
 const k=hero.scale,c=cos(facing),s=sin(facing)
 for(const g of hero.grips){
  const {upper,lower,end,hand,s:side}=g
  if(g.group){
   g.group.rig.end.setEnabled(!active)
  }else{upper.setEnabled(active);lower.setEnabled(active)}
  end.setEnabled(active)
  if(!active){g.anchor=null;continue}
  const spread=side*(hand?[4,7,7,5][id]:3.7)
  const origin=new V(spread,hand?15:8,hand?1:-1)
  const target=end.position
  if(g.curl)g.curl.setEnabled(!!hang)
  end.rotation.z=0
  g.brace=0
  g.free=0
  g.yaw=0
  if(hang){
   g.anchor=null
   if(hero.mesh){
    // Inverse pendulum transform keeps the knuckle line on the lip.
    const a=hang.angle||0,x=side*3.4,y=((hang.y??hang.tree.top)-p.y)/k+.56
    const dx=((hang.x-p.x)*c-(hang.z-p.z)*s)/k+x
    if(hand)target.set(dx*cos(a)+y*sin(a),y*cos(a)-dx*sin(a),((hang.x-p.x)*s+(hang.z-p.z)*c)/k-.36)
    else{
     // Curl over the lower rim at rest. Release before pumping the swing
     // so a stationary foot can't pin the pendulum to the branch.
     const b=clip(1-abs(a)*2.6-abs(hang.spin||0)*.58-hang.pull*4,0,1)
     g.brace=b*b*(3-2*b)
     const rim=abs(hang.x-hang.tree.x)>.81?.75:.81
     const ry=y-.56-rim/k-.42
     target.set(dx*cos(a)+ry*sin(a),ry*cos(a)-dx*sin(a),((hang.x-p.x)*s+(hang.z-p.z)*c)/k-.34)
    }
    end.rotation.z=-a
   }else{
   target.set(side*(hand?5:3),hand?((hang.y??hang.tree.top)-p.y)/k:4,hand?((hang.x-p.x)*s+(hang.z-p.z)*c)/k:5)
   if(hand&&hang.angle){
    const a=hang.angle
    target.x=side*5*cos(a)
    target.y=27-side*5*sin(a)
    end.rotation.z=-a
   }
   }
  }else{
   // Alternate diagonal pairs. During support the target stays in world space.
   const phase=(stride+g.offset)%1
   const reset=!g.anchor||stride<g.last||stride-g.last>.5
   if(reset||phase<g.phase){
    g.from=g.anchor;g.anchor=null
   }
   if(!g.anchor){
    const x=p.x+spread*k*c,z=p.z-spread*k*s
    const y=p.y+(hero.mesh?(hand?20:11.5)+(reset?0:vertical*6):(hand?21:5)+(reset?0:vertical*9))*k
    g.anchor=new V(tree.x+clip(x-tree.x,-.81,.81),clip(y,tree.y+.08,tree.top),tree.z+clip(z-tree.z,-.81,.81))
    if(tree.wood){
     const ax=x-tree.x,az=z-tree.z
     const ratio=barkRadius(tree,ax,az,g.anchor.y)/max(.001,hypot(ax,az))
     g.anchor.x=tree.x+ax*ratio;g.anchor.z=tree.z+az*ratio
    }else if(hero.mesh){
     // Project onto the actual square trunk, even across corners.
     const ax=x-tree.x,az=z-tree.z,r=.81/max(.001,abs(ax),abs(az))
     g.anchor.x=tree.x+ax*r;g.anchor.z=tree.z+az*r
    }
    if(reset)g.from=g.anchor
   }
   const t=clip(phase/.4,0,1),ease=t*t*(3-2*t)
   const v=V.Lerp(g.from,g.anchor,ease).subtract(p).scaleInPlace(1/k)
   target.set(v.x*c-v.z*s,v.y,v.x*s+v.z*c-1.8*sin(t*Math.PI))
   if(hero.mesh){
    g.free=sin(t*Math.PI)**2
    const bark=V.Lerp(g.from,g.anchor,ease)
    const x=bark.x-tree.x,z=bark.z-tree.z
    const nx=-Math.sign(x)*abs(x)**8,nz=-Math.sign(z)*abs(z)**8
    g.yaw=Math.atan2(nx*c-nz*s,nx*s+nz*c)
   }
   g.phase=phase;g.last=stride
  }
  const axis=target.subtract(origin)
  const reach=axis.length()
  axis.normalize()
  const pole=new V(side,hand?-.64:.7,hand?-.42:.28)
  pole.subtractInPlace(axis.scale(V.Dot(axis,pole))).normalize()
  const bend=Math.sqrt(max(.64,(hand?8.4:g.group?4.7:6.6)**2-reach*reach*.25))
  const joint=V.Lerp(origin,target,.5).addInPlace(pole.scale(bend))
  if(g.group){
   poseLink(upper,origin,joint,g.group.rig)
   poseLink(lower,joint,target,g.group.rig)
  }else{link(upper,origin,joint);link(lower,joint,target)}
 }
 if(active)hero.update?.(true,!!hang)
}

// Steer an intentional grab jump toward a reachable edge while keeping
// the original launch height and gravity. No attraction on ordinary jumps.
export function aimLeap(trees,p,hero,source,dx,dz,vy){
 const speed=hypot(dx,dz)
 if(speed<.1)return null
 let best=null,score=Infinity
 for(const tree of trees){
  if(tree===source)continue
  if(tree.wood){
   if(hypot(tree.x-p.x,tree.z-p.z)>16)continue
   for(const e of tree.wood.edges){
    if(e.nx*dx+e.nz*dz>=0)continue
    const x=tree.x+e.x+hero.scale*10*e.nx-p.x,z=tree.z+e.z+hero.scale*10*e.nz-p.z
    const range=hypot(x,z),disc=vy*vy-34*(tree.top+e.y-hero.scale*27-p.y)
    if(disc<0||range<.6)continue
    const time=(vy+Math.sqrt(disc))/17,alignment=(x*dx+z*dz)/(range*speed)
    const cost=range+8*(1-alignment)
    if(time<.2||alignment<.8||range>hero.run*time||cost>=score)continue
    best={vx:x/time,vz:z/time,time};score=cost
   }
   continue
  }
  const rise=tree.top-hero.scale*27-p.y
  const disc=vy*vy-34*rise
  if(disc<0)continue
  const time=(vy+Math.sqrt(disc))/17
  if(time<.2)continue
  for(const [l,r,b,f] of branches.slice(0,2)){
   const u=clip(p.x-tree.x,l,r),v=clip(p.z-tree.z,b,f)
   const x=tree.x+u-p.x,z=tree.z+v-p.z
   const range=hypot(x,z)
   if(range<.8||range>hero.run*time+hero.scale*10)continue
   const alignment=(x*dx+z*dz)/(range*speed)
   if(alignment<.8)continue
   const sample={x:p.x+x,y:tree.top-hero.scale*27,z:p.z+z}
   const edge=catchEdge([tree],sample,hero.scale,null)
   if(!edge||edge.nx*dx+edge.nz*dz>=0)continue
   const vx=(edge.x+edge.nx*hero.scale*10-p.x)/time
   const vz=(edge.z+edge.nz*hero.scale*10-p.z)/time
   const cost=range+8*(1-alignment)
   if(cost<score&&hypot(vx,vz)<=hero.run){
    best={vx,vz,time};score=cost
   }
  }
 }
 return best
}
