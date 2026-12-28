// A hanging animal rotates about the line between its hands.
// Torque comes from pumping along the branch. Gravity brings it back.
const strength=[1.22,.63,1.32,1]
export function swing(h,id,k,dt,drive){
 const length=27*k
 let a=h.angle||0,v=h.spin||0
 const gravity=12/length
 v+=(drive*strength[id]*gravity*.88*Math.cos(a)-gravity*Math.sin(a)-v*.68)*dt
 a+=v*dt
 if(Math.abs(a)>1.13){a=Math.sign(a)*1.13;v*=-.08}
 h.angle=a;h.spin=v
}
export function release(h,k){
 const v=h.spin*27*k
 return {along:v*Math.cos(h.angle),up:v*Math.sin(h.angle)}
}
