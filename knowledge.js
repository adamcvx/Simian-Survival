export const lessons=[
 ['Dash',0,'Burst forward on solid ground.','1'],
 ['Long Leap',6,'Leap farther and reach for a branch.','2'],
 ['Tree Rush',8,'Climb 60% faster for six seconds.','3'],
 ['Fruit Sense',4,'Track the nearest ripe fig for ten seconds.','4'],
 ['Defecate',0,'Spend five food to leave a throwable dropping.','5'],
 ['Second Wind',10,'Recover stamina 25% faster while grounded.','Passive'],
 ['Light Landing',12,'Take half damage from hard landings.','Passive'],
 ['Water Wise',8,'Lose 20% less water while active or resting.','Passive'],
 ['Canopy Runner',14,'Climb 15% faster, including during Tree Rush.','Passive']
]
export const quests=[
 ['First forage','Eat a fig, insect or meat.',4],
 ['Water break','Scoop and drink water.',3],
 ['Above the leaves','Reach the top of a tree.',5],
 ['Forest survey','Visit three distinct regions.',7],
 ['Across the canopy','Land on a different tree after a leap.',8]
]
export const knows=(state,i)=>lessons[i]?.[1]===0||!!(state.known & (1<<i))
export const windowMs=600000
export const events=[
 ['Canopy circuit','Reach the tops of two different trees.'],
 ['Foraging run','Eat three meals of fruit, meat or insects.']
]
export function journal(saved,flash){
 const state={points:0,known:0,done:0,regions:0,...saved}
 function gain(n,why){
  state.points+=n
  flash(why+' · +'+n+' Knowledge')
 }
 function finish(i){
  if(state.done&(1<<i))return
  state.done|=1<<i
  gain(quests[i][2],quests[i][0])
 }
 function event(now,action,tree){
  const cycle=Math.floor(now/windowMs)
  if(state.cycle!==cycle)Object.assign(state,{cycle,score:0,firstTree:-1})
  state.seconds=Math.ceil((windowMs-now%windowMs)/1000)
  if(cycle%2!==action||state.score>=2+action)return
  if(action===0){
   if(tree===state.firstTree)return
   state.firstTree=tree
  }
  if(++state.score===2+action)gain(5,events[action][0])
 }
 function explore(zone){
  if(state.regions&(1<<zone))return
  state.regions|=1<<zone
  gain(2,'Region discovered')
  if(count(state.regions)>=3)finish(3)
 }
 function consume(kind){
  if(kind==='poo')return
  const q=kind==='water'?1:0
  if(state.done&(1<<q)){
   if(!q)gain(1,'Foraging')
  }else finish(q)
 }
 function learn(i){
  const lesson=lessons[i]
  if(!Number.isInteger(i)||!lesson||knows(state,i))return
  if(state.points<lesson[1])return flash('Need more Knowledge')
  state.points-=lesson[1];state.known|=1<<i
  flash('Learned '+lesson[0])
 }
 return {state,event,explore,consume,finish,learn,has:i=>knows(state,i)}
}
export const count=bits=>bits.toString(2).split('1').length-1
