import {CreateSphere} from '@babylonjs/core/Meshes/Builders/sphereBuilder.js'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial.js'
import {Color3} from '@babylonjs/core/Maths/math.color.js'
import {batch} from './batch.js'

export function sunlight(scene,sky,sun,shadows){
 sky.diffuse.set(.61,.79,1);sky.groundColor.set(.46,.44,.46);sky.intensity=.68
 sun.diffuse.set(1,.748,.39);sun.direction.set(-.92,-.52,.43)
 sun.shadowMaxZ=98;sun.shadowFrustumSize=38
 shadows.setDarkness(.08)
 scene.imageProcessingConfiguration.contrast=1.23
 scene.imageProcessingConfiguration.exposure=1.09
 scene.clearColor.set(.77,.86,.94,1);scene.fogColor.set(.61,.714,.78);scene.fogDensity=.028
 scene.activeCamera.maxZ=310
 const dome=CreateSphere('Late afternoon',{diameter:540,segments:48},scene)
 dome.infiniteDistance=true;dome.applyFog=false;dome.isPickable=false
 const skyMat=new StandardMaterial('Sun haze',scene)
 skyMat.backFaceCulling=false;skyMat.disableLighting=true
 skyMat.emissiveColor=Color3.White();skyMat.disableDepthWrite=true
 dome.material=skyMat
 const p=dome.getVerticesData('position'),colors=[]
 for(let i=0;i<p.length;i+=3){
  const x=p[i]/270,y=p[i+1]/270,z=p[i+2]/270
  const v=Math.min(1,Math.max(0,y*1.6))
  const halo=Math.max(0,(.92*x+.52*y-.43*z)/1.141)**16
  colors.push(.86-.60*v+.61*halo,.88-.30*v+.29*halo,.84-.02*v+.04*halo,1)
 }
 dome.setVerticesData('color',colors)
 const mat=new StandardMaterial('Blue granite',scene)
 mat.specularColor=Color3.Black();mat.emissiveColor.set(.475,.576,.642);mat.diffuseColor.set(.102,.095,.078)
 const rock=batch(scene,mat,'Columnar ridge')
 for(let i=0;i<590;i++){
  const a=i*Math.PI/295,r=152+5*Math.cos(i*.37)
  const base=21+14*Math.sin(a*11)+7*Math.cos(a*17)+3*Math.sin(i*.61)
  for(let j=0;j<5;j++){
   const h=base+3*j+Math.sin(i*127)*4
   if(h<1)continue
   const d=r+j*3.2
   rock.box(['263435','394240','414444','555249','73644c'][j],Math.sin(a)*d,h/2-40,Math.cos(a)*d,4.8,h+80,4.9)
  }
 }
 // The foothills extend below the view from the highest reachable branch.
 for(let i=0;i<370;i++){
  const a=i*Math.PI/185,r=126+6*Math.cos(i*.21)
  const h=5+8*Math.sin(a*8)+4*Math.sin(a*19)
  rock.box('888888',Math.sin(a)*r,h-51,Math.cos(a)*r,6.8,102,6.6)
 }
 const cliffs=rock.bake();cliffs.applyFog=false;cliffs.useVertexColors=false
 // Keep the shadow projection aligned to a fixed world texel grid.
 const axis=sun.direction.clone().normalize()
 const right=axis.constructor.Cross(scene.activeCamera.upVector,axis).normalize()
 const up=axis.constructor.Cross(axis,right)
 const texel=sun.shadowFrustumSize/shadows.getShadowMap().getSize().width
 return (p,phase)=>{
  sun.position.set(p.x+36.8,p.y+20.8,p.z-17.2)
  for(const v of [right,up]){
   const d=sun.position.dot(v)
   v.scaleAndAddToRef(Math.round(d/texel)*texel-d,sun.position)
  }
  sun.intensity=2.15+.32*Math.sin(phase/600*Math.PI)
 }
}
