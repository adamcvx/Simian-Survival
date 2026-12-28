// Ignore a face only if a single neighboring voxel covers its entire area.
// Partial overlaps keep the original quad to avoid tessellating the scales.
export function bakePart(batch,draw){
 const boxes=[]
 draw((color,x,y,z,w,h,d)=>{
  const r=[w/2,h/2,d/2]
  boxes.push({args:[color,x,y,z,w,h,d],bounds:[x,y,z].map((v,i)=>[v-r[i],v+r[i]])})
 })
 const eps=1e-7
 for(const {args,bounds} of boxes){
  let mask=0
  for(let a=0;a<3;a++)for(let side=0;side<2;side++){
   const plane=bounds[a][side]
   const hidden=boxes.some(({bounds:b})=>{
    if(b===bounds||b[a][0]>plane+eps||b[a][1]<plane-eps||Math.abs(b[a][side]-plane)<eps)return false
    return bounds.every(([lo,hi],i)=>i===a||(b[i][0]<=lo+eps&&b[i][1]>=hi-eps))
   })
   if(!hidden)mask|=1<<(2*a+side)
  }
  if(mask)batch.box(...args,false,mask)
 }
 return batch.bake()
}
