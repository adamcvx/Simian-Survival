import {RawTexture} from '@babylonjs/core/Materials/Textures/rawTexture.js'
import {Texture} from '@babylonjs/core/Materials/Textures/texture.js'
// Eight 128px tiles, four across. One atlas shared by terrain and animated parts.
export const atlasWidth=512,atlasHeight=256
// Deterministic, independent from the terrain RNG.
export function createAtlas(scene){
 const pixels=new Uint8Array(atlasWidth*atlasHeight*4)
 let seed=781
 const int=n=>Math.floor(n*(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let id=0;id<=7;id++){
  function dot(x,y,w,h,l,t=0){
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=4*((Math.floor(id/4)*128+((y+j)&127))*atlasWidth+id%4*128+((x+i)&127))
    pixels[k]=l;pixels[k+1]=l-t;pixels[k+2]=l-t*2;pixels[k+3]=255
   }
  }
  dot(0,0,128,128,226)
  if(!id)continue
  for(let n=0;n<1100;n++)dot(int(128),int(128),2+int(6),2+int(4),210+int(31),int(7)-3)
  if(id>=6){
   const w=id===6?6:8,h=id===6?4:6
   for(let y=0;y<128;y+=h)for(let x=0;x<128;x+=w){
    const u=x+(y/h%2)*w/2,l=199+int(40)
    dot(u,y,w,h,180+int(24))
    dot(u+1,y+1,w-1,h-1,l);dot(u+2,y,w-3,1,l-3)
    dot(u+1,y+h-1,w-3,1,Math.min(255,l+24),4)
   }
   continue
  }
  for(let n=0;n<(id===2?750:460);n++){
   const x=int(128),y=int(128)
   if(id===1){
    const l=int(2)?192:247
    dot(x,y,3,1,l);dot(x+1,y+1,1,1,l);dot(x+3,y+1,1,2,l)
    if(n%3===0)dot(x-1,y+2,2,1,253,13)
   }else if(id===2){
    const l=175+int(60)
    dot(x,y,4,2,l);dot(x+1,y+2,2,1,l);dot(x+2,y+1,3,2,l+20,7)
   }else if(id===3){
    dot(x,y,1+int(3),6+int(17),175+int(76))
    dot(x+1,y,1,4+int(6),244,6)
   }else{
    const w=1+int(id===4?4:7)
    dot(x,y,w,1,178+int(43));dot(x+1,y+1,w,1,250)
   }
  }
 }
 const texture=RawTexture.CreateRGBATexture(pixels,atlasWidth,atlasHeight,scene,true,false,Texture.NEAREST_NEAREST_MIPLINEAR)
 texture.name='Vale pixel materials'
 return texture
}
const bark=new Set(['714329','583726','855333','765036'])
const sand=new Set(['f0ca80','e9c178','ecc77f'])
const stone=new Set(['927c67','b1a18a','617c79','8a5144','aa6047','bd744c','db9158','bd714d','ecaa66','bd7650','7c9c84','89a389','829982','78988b'])
const skin=new Set(['Flanks','Foot','Ankle','Head','Jaw','Tail'])
export function materialTile(name,c,w,h,d){
 if(skin.has(name)){
  if(Math.max(w,h,d)<.235||['ffebbd','ffefcc','ffeac0','d9af79','ebcc99','f3dbad','e0b57c'].includes(c))return 0
  return name==='Head'||name==='Jaw'?6:7
 }
 if(name==='Vale')return stone.has(c)?5:w!==1?0:sand.has(c)?4:1
 if(name==='Forest')return bark.has(c)?3:stone.has(c)?5:c.startsWith('fff')?0:2
 return name==='Heartfruit'?2:name==='Berries'?4:0
}
export function faceUV(id,a,r,x,y,z){
 const scale=id===6?40:id===7?36:id===2?44:id===3?25:id===4?48:id===5?43:40
 const width=Math.min(112,Math.round(2*r[a===0?2:0]*scale))
 const height=Math.min(112,Math.round(2*r[a===1?2:1]*scale))
 const seed=Math.abs(Math.round(x*1777+z*3041+y*337))
 return [id%4*128+8+seed%(113-width),Math.floor(id/4)*128+8+(seed*37)%(113-height),width,height]
}
