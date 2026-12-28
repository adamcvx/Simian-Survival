import {knows} from './knowledge.js'
import {survivalHud} from './survival-hud.js'

export const skills=[
 ['Dash','#6ce3cd',8,12,'Burst forward for a short dash. Use on solid ground.',
  'M1 3h6v1H1zM0 6h7v1H0zM2 9h5v1H2zM7 1h3v2h2v2h2v3h-2v2h-2v2H7v-2h2V8h2V5H9V3H7zM14 1h3v2h2v2h2v3h-2v2h-2v2h-3v-2h2V8h2V5h-2V3h-2z'],
 ['Long Leap','#ffda7a',10,15,'Launch in your movement direction and reach for a branch. Start from ground or a perch.',
  'M0 10h5v3H0zM16 7h6v6h-6zM4 7h2v2H4zM6 5h2v2H6zM8 3h2v2H8zM10 2h4v2h-4zM14 1h2v2h-2zM16 0h2v6h-6V4h4z'],
 ['Tree Rush','#b4e783',18,10,'Climb 60% faster for 6 seconds. Start before or during a climb.',
  'M9 0h4v2h2v2h2v2h-2v1h3v2H4V7h3V6H5V4h2V2h2zM10 9h2v4h-2zM19 4h2v2h-2zM1 4h2v2H1z'],
 ['Fruit Sense','#f7a4a1',15,0,'Track the closest ripe fig for 10 seconds. Turn until the arrow points up.',
  'M10 4V2h2V0h6v2h-3v1h-3v2h3v1h2v5h-2v2H7v-2H5V6h2V5h3zM7 7v3h2V7z'],
 ['Defecate','#e1a671',12,0,'Spend 5 food to leave poo behind. Pick it up to throw it. Eating it causes poisoning.',
  'M10 0h3v2h2v2H8V2h2zM6 5h10v1h2v2H4V6h2zM3 9h16v1h2v3H1v-3h2z']
]
export function actionBar(use){
 const bar=use&&document.getElementById('actions')
 const buttons=use&&skills.map(([name,color,cd,cost,tip,path],i)=>{
  const el=document.createElement('button')
  el.style.setProperty('--skill',color)
  el.setAttribute('aria-label',name)
  el.innerHTML='<kbd>'+(i+1)+'</kbd><svg class="skill" viewBox="0 0 22 13" fill="currentColor" fill-rule="evenodd" shape-rendering="crispEdges"><path d="'+path+'"/></svg><strong>'+name+'</strong><output></output><i></i><aside>'+tip+'<br>'+cd+'s cooldown'+(cost?' · '+cost+' stamina':'')+'</aside>'
  el.onclick=()=>{el.blur();use(i)}
  bar.append(el)
  return el
 })
 const meters=use&&survivalHud(bar)
 const timers=skills.map(()=>0)
 return {
  timers,activate(i,time,energy,apply){
   const [name,,cd,cost]=skills[i]
   if(timers[i]>time)return name+' ready in '+Math.ceil(timers[i]-time)+'s'
   if(energy<cost)return 'Need '+cost+' stamina'
   const error=apply()
   if(error)return error
   timers[i]=time+cd
   return cost
  },
  render(stats){
   meters(stats)
   buttons.forEach((b,i)=>{
    const locked=!knows(stats.book,i)
    b.classList.toggle('locked',locked)
    const remaining=Math.max(0,timers[i]-stats.clock)
    const label=locked?'Learn · B':remaining?String(Math.ceil(remaining)):''
    const output=b.querySelector('output')
    if(output.textContent!==label)output.textContent=label
    b.classList.toggle('dim',remaining>0||stats.stamina<skills[i][3])
    b.querySelector('i').style.width=(100-100*remaining/skills[i][2])+'%'
   })
  }
 }
}
