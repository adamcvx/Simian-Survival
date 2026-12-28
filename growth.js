export const stages=['Infant','Juvenile','Subadult','Adult']
export const thresholds=[0,25,65,100]
export const maturity=48*3600
export const stage=g=>g>=100?3:g>=65?2:g>=25?1:0
// Length follows continuous growth, with the fastest gain in infancy.
export const sizeAt=age=>age<25?.47+.23*age/25:age<65?.70+.24*(age-25)/40:.94+.18*(age-65)/35
export function ageModel(d,age){
 if(!d.infant)return
 const young=age<thresholds[2],amount=Math.max(0,1-age/65)
 if(d.young!==young){
  d.young=young
  d.setYoung?.(young)
  d.infant.setEnabled(young)
  d.adultHead.setEnabled(!young)
  d.head=young?d.infant:d.adultHead
 }
 d.infant.scaling.setAll(1.04+.23*amount)
 d.body.scaling.set(1-.08*amount,1-.08*amount,1-.1*amount)
}
export function grow(d,dt){
 if(d.baseSize===undefined)d.baseSize=d.scale
 d.age=Math.min(100,(d.age||0)+100*dt/maturity)
 if(d.age>99.999999)d.age=100
 d.scale=d.baseSize*sizeAt(d.age)
 ageModel(d,d.age)
 d.root.scaling.setAll(d.scale)
}
