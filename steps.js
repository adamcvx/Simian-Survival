// Only filter grounded elevation changes. Preserve the trajectory of jumps.
export function stepHeight(){
 let last,offset=0,standing=false
 return (y,grounded,dt,reset=false)=>{
  if(reset||last===undefined||Math.abs(y-last)>2.5)offset=0
  else if(standing&&grounded)offset+=last-y
  last=y;standing=grounded
  offset*=Math.exp(-dt*(grounded?16:27))
  return y+offset
 }
}

// Start lifting the camera shortly before its near plane crosses a voxel face.
export function clearance(x,z,ground){
 const i=Math.round(x),j=Math.round(z)
 let h=ground(i,j)
 for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
  const d=Math.max(0,Math.abs(x-u)-.5,Math.abs(z-v)-.5)
  if(d>=.44)continue
  const k=1-d/.44
  h=Math.max(h,ground(i,j)+(ground(u,v)-ground(i,j))*k*k*(3-2*k))
 }
 return h+.32
}