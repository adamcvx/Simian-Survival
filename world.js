export const edge=96
const {sin,cos,abs,min,max,hypot,round}=Math
export const names=['Heartwood','Jade River','Floodplain','Cloudspine','Sungrass Plains','Palm Strand','Reed Delta','Crown Lake','Red Bluff','Sapphire Sea']
export const colors=['#34754c','#399fa6','#689966','#859778','#c9a456','#e3ca89','#47846e','#308a9e','#ae6746','#236c84']
const lake=(x,z)=>hypot((x+43)*.85,z-34)-14+1.4*sin(x*.28)*cos(z*.26)
const coast=(x,z)=>75+4*sin(z*.13)+5*cos(z*.075)-x
const bluff=(x,z)=>hypot((x-46)*.85,z+38)-12+1.6*cos(z*.35)
function river(x,z){
 const main=abs(x-20-9*sin(z*.082)-3*cos(z*.18))-3.6-1.3*cos(z*.15)
 const fork=max(abs(z+29-7*sin(x*.09))-2.7,x-20-9*sin(z*.082)-3*cos(z*.18))
 const outlet=max(abs(z-34+5*sin((x+43)*.13))-2.3,-43-x,x-24)
 const delta=hypot((x+45)*.66,z+38)-13+2*sin(x*.32)
 return min(main,fork,outlet,delta,lake(x,z),coast(x,z))
}
export function biome(x,z){
 const d=river(x,z)
 if(coast(x,z)<=0)return 9
 if(lake(x,z)<0)return 7
 if(d<=0)return 1
 if(coast(x,z)<9)return 5
 if(bluff(x,z)<3)return 8
 if(x<-19+5*cos(z*.28)&&z<-20+4*sin(x*.16)&&z>-62+5*cos(x*.18))return 6
 if(d<4)return 2
 if(z>45+sin(x*.13)*7||x<-63+6*sin(z*.17)&&z>4+5*cos(x*.21))return 3
 if(x>30+5*cos(z*.12)||z<-50+sin(x*.15)*5)return 4
 return 0
}
function elevation(x,z){
 const d=river(x,z)
 if(d<=0)return -.2
 const hills=1.7+sin(x*.15)+.8*cos(z*.18)+.4*sin((x+z)*.25)
 const spine=max(0,min(1,(z-38)/22))+max(0,min(1,(-x-55)/23,z/22))
 const peaks=spine*(6+3*sin(x*.13)+2*cos(z*.22))
 const rim=max(0,7-abs(lake(x,z)-8)*.86)*min(1,max(0,(-x-26)/12))
 const mesa=max(0,min(10,-bluff(x,z)*1.7))
 return round(min(d*.69,max(0,(hypot(x,z)-9)*.24),max(0,hills*.71+peaks+rim+mesa))*5)/5
}
const w=edge*2+1
const terrain=new Int16Array(w*w)
for(let z=-edge;z<=edge;z++)for(let x=-edge;x<=edge;x++)
 terrain[(z+edge)*w+x+edge]=round(5*elevation(x,z))
export function ground(x,z){
 x=round(x);z=round(z)
 return abs(x)>edge||abs(z)>edge?elevation(x,z):terrain[(z+edge)*w+x+edge]/5
}
export function atlas(trees){
 const map=document.getElementById('atlas'),ctx=map.getContext('2d')
 const paper=document.createElement('canvas'),S=5
 map.width=map.height=paper.width=paper.height=w*S
 const g=paper.getContext('2d')
 const X=x=>(x+edge+.5)*S,Y=z=>(edge-z+.5)*S
 for(let z=-edge;z<=edge;z++)for(let x=-edge;x<=edge;x++){
  const u=X(x)-2.5,v=Y(z)-2.5,h=ground(x,z),k=biome(x,z)
  g.fillStyle=colors[k];g.fillRect(u,v,S,S)
  const slope=ground(x+1,z-1)-ground(x-1,z+1)
  g.fillStyle=slope>0?'rgba(18,31,30,'+min(.45,slope*.13)+')':'rgba(255,243,194,'+min(.42,h*.014-slope*.12)+')'
  if(h>=0)g.fillRect(u,v,S,S)
  if(h>=0&&(ground(x+1,z)<0||ground(x-1,z)<0||ground(x,z-1)<0||ground(x,z+1)<0)){
   g.fillStyle='#e2db9b';g.fillRect(u,v,S,S)
  }
 }
 for(const t of trees){
  const u=X(t.x),v=Y(t.z)
  g.fillStyle='#123c3366';g.beginPath();g.arc(u,v,6,0,6.29);g.fill()
  g.fillStyle='#bde48166';g.fillRect(u-3,v-4,4,4)
 }
 g.textAlign='center';g.lineJoin='round'
 function label(name,x,z,size){
  g.font='bold '+size+'px Georgia'
  g.lineWidth=5;g.strokeStyle='#132c26db';g.fillStyle='#fff3c9'
  g.strokeText(name,X(x),Y(z));g.fillText(name,X(x),Y(z))
 }
 for(const [i,x,z] of [[0,-24,5],[1,18,-8],[2,-6,-25],[3,-21,72],[4,44,14],[5,67,37],[6,-48,-55],[7,-43,34],[8,46,-38],[9,78,-71]])
  label(names[i],x,z,26)
 label('N',88,85,24)
 g.strokeStyle='#ffe4a0';g.lineWidth=4;g.strokeRect(3,3,w*S-6,w*S-6)
 let region
 return (p,yaw,animals=[])=>{
  region??=document.getElementById('region')
  region.textContent=names[biome(round(p.x),round(p.z))]
  if(map.hidden)return
  ctx.drawImage(paper,0,0)
  const hues=['#ffe978','#c1d6ff','#ff944b','#f5a3bc']
  for(const a of animals)if(!a.slot){
   const t=a.territory
   ctx.beginPath();ctx.arc(X(t.x),Y(t.z),S*t.radius,0,Math.PI*2)
   ctx.strokeStyle=hues[a.id];ctx.lineWidth=2;ctx.setLineDash([7,4])
   ctx.fillStyle=hues[a.id]+'22';ctx.fill();ctx.stroke();ctx.setLineDash([])
  }
  for(const a of animals)if(a.health>0){
   const u=X(a.p.x),v=Y(a.p.z)
   ctx.fillStyle=a.enemy?'#ff4336':hues[a.id]
   ctx.strokeStyle='#162c28';ctx.lineWidth=2
   ctx.beginPath();ctx.arc(u,v,a.leader===a?9:5,0,6.29);ctx.fill();ctx.stroke()
  }
  ctx.save();ctx.translate(X(p.x),Y(p.z));ctx.rotate(yaw)
  ctx.fillStyle='#fff';ctx.strokeStyle='#15272a';ctx.lineWidth=4
  ctx.beginPath();ctx.moveTo(0,-19);ctx.lineTo(13,14);ctx.lineTo(0,8);ctx.lineTo(-13,14);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()
  ctx.fillStyle='#0d2624e6';ctx.fillRect(10,w*S-50,w*S-20,40)
  ctx.font='bold 20px system-ui';ctx.textAlign='center'
  ;['Capuchin','Gorilla','Orangutan','Chimp','▲ You'].forEach((s,i)=>{
   ctx.fillStyle=['#ffe978','#c1d6ff','#ff944b','#f5a3bc','#fff'][i];ctx.fillText(s,(i+.5)*w,w*S-23)
  })
 }
}
