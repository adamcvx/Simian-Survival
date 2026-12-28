import {stage,stages,thresholds} from './growth.js'
function gauge(parent,label,path){
 const meter=document.createElement('div')
 meter.setAttribute('role','meter')
 meter.setAttribute('aria-label',label)
 meter.setAttribute('aria-valuemin','0')
 meter.setAttribute('aria-valuemax','100')
 // The path contains two half-rings. Each needs 100 units of dash length.
 const arcs='<path pathLength="200" d="M21 44.8 A21 21 0 0 1 21 3.2 M27 44.8 A21 21 0 0 0 27 3.2"/>'
 meter.innerHTML='<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6">'+
  '<g opacity=".23">'+arcs+'</g><g class="reserve">'+arcs+'</g>'+
  '<path d="'+path+'" fill="currentColor" fill-opacity=".24" stroke-linejoin="round" stroke-width="1.8"/></svg>'
 const reserve=meter.querySelector('.reserve')
 parent.append(meter)
 let last=-1
 return value=>{
  const n=Math.max(0,Math.min(100,Math.round(value)))
  if(n===last)return
  last=n
  meter.title=label+' '+n+'%'
  meter.setAttribute('aria-valuenow',n)
  meter.classList.toggle('low',n<=20)
  reserve.style.strokeDasharray=n+' 100'
 }
}

function segmentedMeter(parent,label){
 const meter=document.createElement('div')
 meter.setAttribute('role','meter')
 meter.setAttribute('aria-label',label)
 meter.setAttribute('aria-valuemin','0')
 meter.innerHTML=label+'<span></span><div class="segments">'+'<div></div>'.repeat(10)+'</div>'
 parent.append(meter)
 const value=meter.firstElementChild
 const segments=meter.lastElementChild.children
 let previous=-1,maximum=-1
 return (current,max)=>{
  const n=Math.min(max,Math.max(0,Math.ceil(current)))
  if(n===previous&&max===maximum)return
  previous=n;maximum=max
  value.textContent=n+' / '+max
  meter.setAttribute('aria-valuenow',n)
  meter.setAttribute('aria-valuemax',max)
  meter.classList.toggle('low',n<=max*.2)
  const filled=10*n/max
  for(let i=0;i<segments.length;i++){
   segments[i].style.setProperty('--filled',Math.min(1,Math.max(0,filled-i))*100+'%')
  }
 }
}

export function survivalHud(bar){
 const side=document.createElement('div')
 side.id='reserves'
 const food=gauge(side,'Hunger','M16 12 L20 12 Q20 15 23 15 C26 7 36 11 37 20 C39 32 31 41 21 36 C17 34 16 29 11 32 L9 29 Q13 23 18 27 C23 31 25 26 23 20 Q16 19 16 12Z')
 const water=gauge(side,'Water','M24 9 C21 15 14 23 14 29 A10 10 0 0 0 34 29 C34 23 27 15 24 9Z')
 side.className='gaugePair'
 const panel=document.createElement('div')
 panel.id='progressPanel'
 const condition=document.createElement('div')
 condition.id='condition'
 const health=segmentedMeter(condition,'Health')
 const stamina=segmentedMeter(condition,'Stamina')

 const context=document.createElement('div')
 context.id='context'
 context.innerHTML='<span id="region"></span><span id="status"></span>'
 const growth=document.createElement('div')
 growth.id='growthTrack'
 growth.setAttribute('role','progressbar')
 growth.setAttribute('aria-label','Growth')
 growth.innerHTML=stages.map((name,i)=>{
  const n=((thresholds[i+1]??100)-thresholds[i])/5
  return n?'<div style="flex:'+n+'">'+name+'<div class="growthTicks">'+'<div></div>'.repeat(n)+'</div></div>':'<div class="adultFlag">◆ Adult</div>'
 }).join('')
 const ticks=growth.querySelectorAll('.growthTicks div')
 let last=-1
 panel.append(context,growth,condition)
 bar.append(side,panel)
 return stats=>{
  const v=Math.floor(stats.age*100)/100
  if(v!==last){
   last=v
   growth.setAttribute('aria-valuenow',v)
   growth.setAttribute('aria-valuetext',stages[stage(v)]+' '+v+'%')
   Array.from(growth.children).forEach((el,i)=>el.classList.toggle('current',i===stage(v)))
   ticks.forEach((el,i)=>el.style.setProperty('--filled',Math.max(0,Math.min(100,(v-i*5)*20))+'%'))
   growth.lastChild.textContent='◆ Adult · '+v.toFixed(2)+'%'
  }
  health(stats.health,100)
  stamina(stats.stamina,100)
  food(stats.food)
  water(stats.water)
 }
}
