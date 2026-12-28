import {Vector3 as V,Quaternion} from '@babylonjs/core/Maths/math.vector.js'
import {TransformNode} from '@babylonjs/core/Meshes/transformNode.js'

const {sin,cos,atan2,PI,exp,min,max}=Math
const tau=PI*2, down=new V(0,-1,0), pivot=new V(0,12,0)
const mix=(a,b,t)=>a+(b-a)*t
const limit=(x,m)=>max(-m,min(x,m))

// Stride lengths in model units. Contact is a fraction of a complete cycle.
// The run offsets stagger the hind pair and then the leading hands.
const gorilla={walk:23,run:36,contact:.65,fast:.43,lead:.21,delay:.49,lean:.14,bounce:.82,roll:.105}
const styles=[
 {walk:29,run:48,contact:.52,fast:.26,lead:.09,delay:.46,lean:.41,bounce:1.56,roll:.075},
 gorilla,
 {walk:25,run:37,contact:.66,fast:.50,lead:.44,delay:.67,lean:.20,bounce:.65,roll:.145},
 {...gorilla,walk:23,run:35,lean:.24,bounce:1.05}
]

export function makeLimb(root,part,id,s,hand,colors){
 const [coat,shade,tip,face,lip,dark]=colors
 const group=new TransformNode(hand?'Arm':'Leg',root.getScene())
 group.parent=root
 const w=hand?[2.7,6.65,4.7,3.95][id]:[3.75,5.45,5.2,4.9][id]
 const len=hand?7:4.5
 const upper=part(group,hand?'Shoulder':'Thigh',b=>{
  b(coat,0,-len*.48,0,w,len+1.6,w)
  b(hand&&id===0?face:hand?tip:coat,0,-len*.16,0,w+.19,len*.65,w+.16)
  if(hand&&id===2)for(let j=-1;j<=1;j++)b(j?tip:shade,s*2,-4.7,j*1.45,1.4,6+j,1.41)
 })
 const lower=part(group,hand?'Forearm':'Shin',b=>{
  b(shade,0,-len*.5,0,w*.83,len+1,w*.84)
  b(coat,0,-len*.36,.28,w*.92,len*.87,w*.89)
  if(hand&&id===2)b(tip,s*1.95,-3,.1,1,5.9,2.75)
 })
 const pad=hand?[1.1,1.72,1.55,1.37][id]:1
 const end=part(group,hand?'Hand':'Foot',b=>{
  const flat=!hand||id===0
  b(dark,0,.06,flat?.6:0,w*.91,pad*2+.12,flat?4:w*.89)
  for(let j=-1.5;j<=1.5;j++){
   const h=flat?1.26:pad*1.5
   b(id===0?lip:face,j*w*.208,h/2-pad,flat?2.8:w*.38,w*.19,h,flat?1.83:w*.32)
  }
  if(hand)b(shade,-s*w*.43,.12,.47,w*.27,pad*1.2,w*.47)
 })
 const x=hand?[4.4,8,8.15,6.5][id]:[3,4.7,4.25,4][id]
 const joint=new V(s*x,hand?15.4:8,hand?1:id===1?-5:-1.6)
 const track=hand?[6,9.3,9.75,7.6][id]:[3.1,4.8,4.6,4][id]
 const z=hand?6:id===1?-5:-3
 upper.rotationQuaternion=Quaternion.Identity()
 lower.rotationQuaternion=Quaternion.Identity()
 group.rig={s,hand,upper,lower,end,pad,len,joint,track,z,
  start:new V(),mid:new V(),dir:new V(),pole:new V()}
 return group
}

export function advance(d,id,dt,distance,grounded,yaw,facing,pitch){
 const profile=styles[id]
 const speed=grounded?distance/dt:0
 const running=max(0,min(1,(speed-d.walk)/(d.run-d.walk)))
 const k=1-exp(-dt*(d.mesh?5.7:13))
 d.runMix=mix(d.runMix||0,running,d.mesh?1-exp(-dt*5.6):k)
 if(d.mesh&&Math.abs(d.runMix-running)<.004)d.runMix=running
 d.motion=mix(d.motion||0,min(1,speed/.65),k)
 if(d.mesh&&d.motion>.996)d.motion=1
 d.span=mix(profile.walk,profile.run,d.runMix)
 // Ease the cadence separately so releasing a key carries the limbs
 // through the end of the stroke instead of freezing the phase.
 const rate=grounded?distance/(mix(profile.walk,profile.run,d.mesh?running:d.runMix)*d.scale):0
 if(d.mesh&&dt>0)d.cadence=speed>0?rate/dt:(d.cadence||0)*exp(-dt*15)
 d.phase=((d.phase||0)+(d.mesh?(d.cadence||0)*dt:rate))%1
 // Shortest signed bearing, limited to a comfortable neck rotation.
 const delta=yaw-facing
 const target=limit(atan2(sin(delta),cos(delta)),1.04)
 d.look=mix(d.look||0,target,1-exp(-dt*10))
 d.nod=mix(d.nod||0,limit(pitch*.65,.52),k)
}
export function link(mesh,a,b,leg){
 const dir=leg.dir
 b.subtractToRef(a,dir)
 const length=dir.length()
 mesh.position.copyFrom(a)
 mesh.scaling.y=length/leg.len
 Quaternion.FromUnitVectorsToRef(down,dir.scaleInPlace(1/length),mesh.rotationQuaternion)
}

function plant(d,id,rig,air,catching){
 const {s,hand,start,mid,upper,lower,end,track,z,pad,joint,pole,dir}=rig
 const {motion:m,runMix:r,phase,span,body}=d
 const style=styles[id]
 const stance=d.mesh?mix(8.8,9.2,r)/span:mix(style.contact,style.fast,r)
 const offset=(s>0?mix(.5,style.lead,r):0)+(hand?mix(.68,style.delay,r):0)
 // Center the changing left/right offsets around the same beat.
 const t=(phase-offset+2-(d.mesh?.31*r:0))%1
 const u=max(0,(t-stance)/(1-stance))
 // During stance the pad travels backward at exactly the root's forward speed.
 // Smoothstep's zero end slopes keep velocity continuous through toe-off.
 // Spread recovery across the swing, keeping the same velocity at
 // lift-off and landing while avoiding a fast whip through mid-stride.
 // Long chimp strides need a brief loaded phase. Match ground velocity
 // at both ends, then round off the backswing within anatomical reach.
 const v=u*(1-u)
 const recovery=u*u*(3-2*u)
 const step=d.mesh&&t>stance
  ?m*span*(stance*(recovery-.5)-(1-stance)*v*(1-2*u)*exp(-16*v))
  :(stance*.5-t+recovery)*span*m
 const lift=16*u*u*(1-u)*(1-u)*m
 rig.contact=t<=stance
 rig.push=d.mesh&&!hand&&rig.contact?m*Math.sin(.5*PI*max(0,(t/stance-.40)/.60))**2:0
 rig.swing=u
 rig.lift=lift
 joint.rotateByQuaternionToRef(body.rotationQuaternion,start)
 start.addInPlace(body.position)
 end.position.set(s*(track+.48*lift),pad+lift*(d.mesh?(hand?.57-.13*r:.50-.18*r):1)*(hand?2.6+2*r:2.1+1.6*r),z+step)
 end.rotation.x=lift*(1-2*u)*(hand?.46:.75)
 if(air){
  end.position.set(s*track,hand?(catching?25:12):4,hand?(catching?11:13):-4)
  end.rotation.x=hand?-1.3:.46
 }
 // Elbows fold behind the shoulder, knees tuck ahead of the hips.
 end.position.subtractToRef(start,dir)
 const distance=dir.length()
 dir.normalize()
 pole.set(s*(hand?.28:.16),0,hand?-1:1)
 pole.subtractInPlace(dir.scaleInPlace(V.Dot(dir,pole))).normalize()
 const fold=rig.fold??(hand?(id===1?.65:id===2?2.15:1.45):2.6)
 const bend=min(distance*.49,fold+lift*(hand?3.1:1.9)+(air?1.2:0))
 V.LerpToRef(start,end.position,.5,mid)
 mid.addInPlace(pole.scaleInPlace(bend))
 link(upper,start,mid,rig)
 link(lower,mid,end.position,rig)
}

export function animate(d,id,clock,air,catching,gripping,travel){
 const {body,head,tail,limbs,phase=0,runMix:r=0}=d
 const m=air||gripping?0:d.motion||0
 const a=tau*phase,style=styles[id]
 const gallop=id===2?0:r
 const roll=gripping?.08*sin(travel*tau):style.roll*m*sin(a)*(1-.52*gallop)
 const breath=sin(clock*2.17),rest=1-m
 const lean=gripping?.09:air?.12:d.mesh?
  style.lean+.035*gallop+mix(.042,.095,r)*m*sin(a)+.014*rest*breath:
  m*(style.lean*(.65+.35*r)+.095*gallop*sin(a))
 const bob=.14*sin(clock*2.7)+m*mix(-.38*cos(a*2),-style.bounce*cos(id===2?a*2:a),r)
 const twist=m*sin(a+.5)*(id===1||d.mesh?.15:.1)
 Quaternion.RotationYawPitchRollToRef(twist,lean,roll,body.rotationQuaternion)
 pivot.rotateByQuaternionToRef(body.rotationQuaternion,body.position)
 body.position.scaleInPlace(-1).addInPlace(pivot)
 body.position.y+=bob
 if(d.mesh&&gripping){body.position.z+=1.7;body.position.y+=1.55}
 if(d.mesh&&!gripping&&!air){
  // Keep the pelvis over the feet while leaning onto the palms.
  const hip=new V(0,9,-.94).rotateByQuaternionToRef(body.rotationQuaternion,new V())
  body.position.set(0,6.12+.13*breath*rest+.55*bob,-2.18+.11*rest*sin(clock*1.08)).subtractInPlace(hip)
 }
 body.position.x+=d.mesh?.54*m*sin(a)+rest*.11*sin(clock*1.08):m*sin(a)*.54
 head.position.z=d.restZ-(gripping&&!d.update?3:0)
 head.rotation.set((gripping?-.23:air?-.12:0)+(d.nod||0)-(d.mesh?.94:.8)*lean+(d.mesh?.023*rest*sin(clock*2.17-.43):0),(d.look||0)-twist,-roll*.45)
 if(!gripping)for(const {arm,leg} of limbs){
  plant(d,id,arm.rig,air,catching)
  plant(d,id,leg.rig,air,catching)
 }
 if(!gripping)d.update?.(false,false,m,air,d.surface)
 tail.forEach((mesh,j)=>{
  mesh.position.x=mesh.origin.x+j*.12*sin(clock*3-j*.2)
  mesh.position.y=mesh.origin.y+j*.12*m*cos(a-j*.13)
 })
}

// Reuse the voxel arm's two links while one hand is carrying food.
export function reachHand(rig,goal){
 const {start,mid,end,s,upper,lower}=rig
 end.position.copyFrom(goal)
 end.rotation.x=-.19
 V.LerpToRef(start,goal,.5,mid)
 const fold=Math.sqrt(max(0,rig.len**2-V.DistanceSquared(start,goal)*.25))
 mid.x+=s*fold*.52;mid.y-=fold*.74;mid.z-=fold*.38
 link(upper,start,mid,rig);link(lower,mid,goal,rig)
}
