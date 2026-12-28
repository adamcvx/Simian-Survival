import {RawTexture} from '@babylonjs/core/Materials/Textures/rawTexture.js'
import {Texture} from '@babylonjs/core/Materials/Textures/texture.js'

// Same normalized tile layout as the pixel atlas, with 256px material tiles.
// Local noise never consumes world generation state.
export function landscapeMaps(scene,mat){
 const W=1024,H=512
 const rgb=new Uint8ClampedArray(W*H*4),height=new Float32Array(W*H)
 const normal=new Uint8ClampedArray(rgb.length)
 let state=1381
 const rand=()=>(state=Math.imul(state,1664525)+1013904223>>>0)/4294967296
 const field=Float32Array.from({length:65536},()=>rand()-.5)
 const val=(x,y)=>field[(x&255)+256*(y&255)]
 function noise(x,y){
  const i=Math.floor(x),j=Math.floor(y)
  x-=i;y-=j;x*=x*(3-2*x);y*=y*(3-2*y)
  return (1-y)*((1-x)*val(i,j)+x*val(i+1,j))+y*((1-x)*val(i,j+1)+x*val(i+1,j+1))
 }
 const paint=(p,l,t,h)=>{
  rgb[4*p]=l+t;rgb[4*p+1]=l;rgb[4*p+2]=l-t*1.6;rgb[4*p+3]=255
  height[p]=h
 }
 for(let tile=0;tile<8;tile++){
  const start=256*(tile%4)+W*256*(tile>>2)
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
   const p=start+y*W+x
   if(!tile||tile>5){paint(p,226,0,0);continue}
   const a=noise(x/37,y/37),b=noise(x/11,y/11),c=noise(x/3,y/3),grit=rand()-.5
   const mottling=50*a+36*b+22*c
   if(tile<3){
    paint(p,(tile===1?207:178)+mottling+grit*17,12*b,.4*b+.3*c+.18*grit)
   }else if(tile===3){
    const u=x+6*noise(x/25,y/31)+2*noise(x/8,y/12)
    const furrow=Math.abs(noise(u/8,y/58))
    const ridge=Math.min(1,furrow*6)
    const grain=noise(u/2,y/19)
    paint(p,145+78*ridge+grain*53+mottling*.72+grit*21,10*ridge,ridge*1.55+grain*.63+grit*.17)
   }else if(tile===4){
    const ripple=Math.sin(y*.38+2.2*Math.sin(x*.064)+a*3)
    const pebble=grit>.46?-.45:0
    paint(p,224+27*a+18*b+17*c+grit*24+7*ripple+pebble*87,4+b*7,.3*ripple+.21*grit+.18*c+pebble)
   }else{
    const fissure=Math.max(0,1-18*Math.abs(noise((x+3*c)/30,(y+4*b)/19)))
    const shelf=noise(x/17,y/3+b*2)
    paint(p,215+mottling+34*shelf+grit*19-63*fissure,13*a+6*b,a+b*.76+.41*c+.36*shelf-fissure*1.26)
   }
  }
  if(tile!==1&&tile!==2)continue
  // Tapered grass blades and overlapping leaves with lighter midribs.
  const grass=tile===1
  for(let k=0;k<(grass?6100:1550);k++){
   const x=rand()*256,y=rand()*256,angle=rand()*Math.PI
   const dx=Math.cos(angle),dy=Math.sin(angle)
   const length=grass?3+rand()*8:6+rand()*10
   const width=grass?.65+rand()*.85:2+rand()*3.6
   const light=208+rand()*45+noise(x/30,y/30)*33
   const tint=rand()*19-6
   for(let j=-length;j<=length;j++)for(let i=-width;i<=width;i++){
    const u=i/width,v=j/length
    if(Math.abs(u)>1-v*v)continue
    const px=Math.round(x+dx*j-dy*i),py=Math.round(y+dy*j+dx*i)
    if(px<0||py<0||px>255||py>255)continue
    const h=1-u*u-v*v
    paint(start+py*W+px,light+13*h+v*10+(Math.abs(i)<.5?9:0),tint,(grass?.32:.86)*h+.19)
   }
  }
 }
 for(let p=0;p<height.length;p++){
  const dx=height[p-1]-height[p+1]||0,dy=height[p-W]-height[p+W]||0
  const k=127/Math.hypot(dx,dy,1)
  normal.set([128+k*dx,128+k*dy,128+k,255],p*4)
 }
 const texture=data=>RawTexture.CreateRGBATexture(new Uint8Array(data.buffer),W,H,scene,true,false,Texture.TRILINEAR_SAMPLINGMODE)
 mat.diffuseTexture=texture(rgb)
 mat.diffuseTexture.name='Vale pixel materials'
 mat.bumpTexture=texture(normal)
 mat.bumpTexture.name='Landscape relief'
 mat.bumpTexture.gammaSpace=false
 mat.bumpTexture.level=.54
}