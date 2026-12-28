// Crown detail uses a separate seed so resource locations still match the server.
export function cedar(wood,x,y,z){
 let seed=1717+Math.abs(x*731+z*923)
 const roll=()=>((seed=seed*16807%2147483647)/2147483647)
 const height=5.4+roll()*5
 wood.box('47332c',x,y+height*.5,z,.49,height,.48)
 // Low needle skirts behind the climbable fork.
 for(let i=0;i<13;i++){
  const a=i*2.4,dx=Math.cos(a),dz=Math.sin(a)
  const h=y-1.25+i*.17
  for(let n=1;n<=3;n++){
   const r=n*.55
   wood.box(n===1?'203932':n===2?'354d31':'556734',x+dx*r,h-.23*n,z+dz*r,.71,.56,.69)
   if(n===3)wood.box('748041',x+dx*(r+.26),h-.94,z+dz*(r+.26),.43,.39,.37)
  }
 }
 for(let layer=0;layer<7;layer++){
  const t=layer/7,h=y+t*height,r=(1-t)*2.42+.23
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3+layer*1.62
   const dx=Math.cos(a),dz=Math.sin(a),w=r*(.65+roll()*.31)
   const X=x+dx*w*.7,Z=z+dz*w*.7
   wood.box(layer<3?'173933':'224738',X,h,Z,.48+Math.abs(dx)*w,.58+roll()*.39,.48+Math.abs(dz)*w)
   wood.box(roll()<.5?'395d3e':'476641',X+.018,h+.49,Z,.38+Math.abs(dx)*w,.35,.38+Math.abs(dz)*w)
   wood.box(roll()<.7?'284836':'627741',x+dx*w*1.23,h-.33,z+dz*w*1.23,.47,.7,.46)
  }
 }
 wood.box('66783e',x,y+height-.17,z,.48,1.22,.51)
}

export function sapling(wood,x,y,z,h){
 wood.box('543a2a',x,y+h*.42,z,.16,h*.85,.15)
 for(let i=0;i<5;i++){
  const w=h*(.35-.056*i),Y=y+h*(.28+.154*i)
  for(let j=0;j<4;j++){
   const a=j*1.571+i*1.3,dx=Math.cos(a),dz=Math.sin(a)
   wood.box(['183c36','234637','32513b','486740','778048'][i],x+w*dx*.46,Y+.014*j,z+w*dz*.46,w*(.47+.68*Math.abs(dx)),h*.19,w*(.47+.68*Math.abs(dz)))
   wood.box(j%2?'627438':'425936',x+w*dx*.81,Y-h*.055,z+w*dz*.81,w*.43,h*.17,w*.41)
  }
 }
 wood.box('8d904d',x,y+h,z,.19,h*.17,.21)
}
