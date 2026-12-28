const {sin,cos,abs,max,min,floor,round,hypot,PI}=Math
export function noise(x,z){
 let n=Math.imul(x,374761393)+Math.imul(z,668265263)
 n=Math.imul(n^(n>>>13),1274126177)
 return ((n^(n>>>16))>>>0)/4294967296
}
export function trunk(put){
 for(let i=0;i<6;i++){
  const a=i*PI/3+.32
  for(let r=7;r<16;r++)for(let j=0;j<2+19*((16-r)/9)**2;j++){
   for(let w=-1;w<=1;w++)put(cos(a)*r+sin(a)*w,j,sin(a)*r-cos(a)*w,j<4?'51512f':'513a29')
  }
 }
 const bark=['382927','46332b','50382d','644735','72543d']
 for(let x=-12;x<=12;x++)for(let z=-12;z<=12;z++){
  const r=hypot(x,z),a=Math.atan2(z,x),flute=cos(a*10+sin(a*6))
  const ridge=noise(x,z)
  for(let j=0;j<50;j++){
   const root=max(0,1-j/16)**2
   const width=7.8+.45*flute+.52*ridge+root*(2.1+flute*2.6)
   if(r>width||max(abs(x),abs(z))>8+4*root)continue
   const col=floor(min(4,ridge*2.7+noise(x+floor(j/7),z)*1.3+.53*flute+.37))
   const moss=j<4+sin(6*a)*3&&r>7&&noise(z,j+x)>.34
   put(x,j,z,moss?(j<2?'3e482a':'677036'):bark[max(0,col)])
  }
 }
}

// The trunk is the same sculpt on every tree, stretched vertically.
// Store its actual occupied columns by height, including the buttress roots.
const layers=Array.from({length:50},()=>new Set())
trunk((x,y,z)=>layers[y].add(round(x)+64*round(z)))
const row=(t,y)=>layers[max(0,min(49,floor((y-t.y+.16)*50/(t.top-t.y+.15))))]
export function barkRadius(t,x,z,y){
 const r=hypot(x,z)||1
 if(!t.wood)return .81*r/max(.001,abs(x),abs(z))
 const cells=row(t,y)
 const u=x/r,v=z/r
 // Walk inward to the outermost occupied voxel, then find its face.
 for(let i=cells===layers[49]?39:68;i>0;i--){
  const a=round(i*u*.25),b=round(i*v*.25)
  if(cells.has(a+64*b))return min((abs(a)+.5)*.1/(abs(u)||1e-9),(abs(b)+.5)*.1/(abs(v)||1e-9))
 }
 return .8
}
export function trunkDistance(t,p,k){
 const x=p.x-t.x,z=p.z-t.z
 return hypot(x,z)-barkRadius(t,x,z,p.y+10*k)
}
export function canGrip(t,p,k){
 if(p.y>=t.top-.01||hypot(t.x-p.x,t.z-p.z)>2.5)return false
 if(!t.wood)return hypot(t.x-p.x,t.z-p.z)<2.05
 return p.y+21*k>=t.y-.16&&min(trunkDistance(t,p,k),trunkDistance(t,p,k*.35))<=max(.87,16*k)
}
export function resolveTrunk(t,p,k){
 const x=p.x-t.x,z=p.z-t.z,d=hypot(x,z)
 if(d>2.6||p.y>=t.top||p.y+24*k<=t.y-.16)return
 // Sweep a circular body against the voxel faces. Shift along the closest
 // normal so diagonal motion slides along the bark instead of sticking.
 const cells=row(t,p.y+min(4*k,.19)),r=9*k
 let X=x,Z=z
 if(d<.75||cells.has(round(10*x)+64*round(10*z))){
  const u=d?x/d:0,v=d?z/d:1
  const out=barkRadius(t,u,v,p.y+min(4*k,.19))+r
  X=out*u;Z=out*v
 }
 for(let pass=0;pass<3;pass++){
  const cx=round(10*X),cz=round(10*Z),span=Math.ceil(10*r)+1
  let deepest=0,dx=0,dz=0
  for(let i=cx-span;i<=cx+span;i++)for(let j=cz-span;j<=cz+span;j++){
   if(!cells.has(i+64*j))continue
   const u=X-max(i*.1-.05,min(i*.1+.05,X)),v=Z-max(j*.1-.05,min(j*.1+.05,Z))
   const l=hypot(u,v)
   if(l>0&&r-l>deepest){deepest=r-l;dx=u/l;dz=v/l}
  }
  if(deepest<.00001)break
  X+=dx*deepest;Z+=dz*deepest
 }
 p.x=t.x+X;p.z=t.z+Z
}
