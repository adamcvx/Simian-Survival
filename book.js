import {lessons,quests,events,knows,count} from './knowledge.js'
import {skills} from './skills.js'
import './book.css'

export function skillBook(send,release){
 const launch=document.createElement('button'),panel=document.createElement('dialog')
 launch.id='study';panel.id='book'
 document.body.append(launch,panel)
 panel.innerHTML=`<header><div><small>FIELD GUIDE</small><h2>Skill Book</h2></div><strong></strong><button aria-label="Close">×</button></header>
 <nav><button>Skills</button><button>Quests</button></nav>
 <main><section></section><article></article></main>`
 const list=panel.querySelector('section'),info=panel.querySelector('article')
 const tabs=panel.querySelectorAll('nav button')
 let state,tab=0,selected=1,revision=''
 const icon=i=>i<5?'<svg viewBox="0 0 22 13" shape-rendering="crispEdges"><path fill="#'+skills[i][1].slice(1)+'" fill-rule="evenodd" d="'+skills[i][5]+'"/></svg>':['✦','▽','◈','↟'][i-5]
 function draw(){
  panel.querySelector('strong').textContent=state.points+' Knowledge'
  tabs.forEach((b,i)=>b.classList.toggle('on',tab===i))
  list.replaceChildren()
  const event=state.cycle%2||0
  const entries=tab?[...quests,[...events[event],5]]:lessons
  entries.forEach(([name,cost],i)=>{
   const b=document.createElement('button'),done=tab?(i===quests.length?state.score>=2+event:state.done&(1<<i)):knows(state,i)
   b.innerHTML='<i>'+(tab?(done?'✓':i===quests.length?'◷':i+1):icon(i))+'</i>'+name+'<small>'+(tab?(done?'Done':'+'+entries[i][2]):done?'Learned':cost+' K')+'</small>'
   b.setAttribute('aria-pressed',String(i===selected))
   b.onclick=()=>{selected=i;draw();list.children[i].focus()}
   list.append(b)
  })
  const [name,cost,desc,type]=entries[selected]
  if(tab){
   if(selected===quests.length){
    info.innerHTML='<small>FOREST EVENT</small><h3>'+name+'</h3><p>'+cost+'</p><b>'+state.score+' / '+(2+event)+' · '+(state.score>=2+event?'Completed':'Reward')+' · +5 Knowledge</b><p>Next event in <time></time></p>'
    timer()
    return
   }
   info.innerHTML='<small>FIELD QUEST</small><h3>'+name+'</h3><p>'+cost+'</p><b>'+(state.done&(1<<selected)?'Completed':selected===3?count(state.regions)+' / 3 regions':'In progress')+' · +'+desc+' Knowledge</b><hr>Discover a new region for 2 Knowledge. Each meal of fruit, meat or insects after your first earns 1 more.'
   return
  }
  const learned=knows(state,selected)
  info.innerHTML='<i>'+icon(selected)+'</i><small>'+(selected<5?'ACTIVE · KEY '+type:'PASSIVE')+'</small><h3>'+name+'</h3><p>'+desc+'</p>'
  if(selected<5)info.innerHTML+='<p>'+skills[selected][2]+'s cooldown · '+skills[selected][3]+' stamina</p>'
  if(learned)info.innerHTML+='<b>✓ Learned</b>'
  else{
   const buy=document.createElement('button')
   buy.className='on';buy.disabled=state.points<cost
   buy.textContent=buy.disabled?'Need '+(cost-state.points)+' more':'Learn for '+cost+' Knowledge'
   buy.onclick=()=>{buy.disabled=true;send('Learn'+selected)}
   info.append(buy)
   if(buy.disabled)info.insertAdjacentHTML('beforeend','<p>Complete quests or explore new regions to earn Knowledge.</p>')
  }
 }
 function timer(){
  const el=info.querySelector('time'),s=state.seconds||0
  if(el)el.textContent=Math.floor(s/60)+'m '+s%60+'s'
 }
 function toggle(){
  if(panel.open)return panel.close()
  if(!state)return
  release();draw();panel.showModal()
 }
 launch.onclick=toggle
 panel.querySelector('header button').onclick=toggle
 tabs.forEach((b,i)=>b.onclick=()=>{tab=i;selected=0;draw()})
 return {panel,toggle,update(data){
  const next=JSON.stringify({...data,seconds:0})
  state=data
  if(revision===next){timer();return}
  revision=next
  const task=quests.find((_,i)=>!(state.done&(1<<i)))
  launch.innerHTML='<kbd>B</kbd> Skill Book · '+state.points+' K'+(task?'<span>'+task[0]+' · +'+task[2]+' K</span>':'')
  if(panel.open)draw()
 }}
}
