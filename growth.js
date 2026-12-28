export const stages=['Infant','Juvenile','Subadult','Adult']
export const thresholds=[0,25,65,100]
export const maturity=48*3600
export const stage=g=>g>=100?3:g>=65?2:g>=25?1:0
export function grow(d,dt){
 if(d.baseSize===undefined)d.baseSize=d.scale
 d.age=Math.min(100,(d.age||0)+100*dt/maturity)
 if(d.age>99.999999)d.age=100
 d.scale=d.baseSize*(.72+.40*d.age/100)
 d.root.scaling.setAll(d.scale)
}
// One local save per species. Only active time counts.
const key='simian.age.v1.'
export function loadAge(id){
 try{
  const age=Number(localStorage.getItem(key+id))
  return Number.isFinite(age)?Math.max(0,Math.min(100,age)):0
 }catch{return 0}
}
export function saveAge(id,d){
 try{localStorage.setItem(key+id,String(d.age))}catch{}
}
