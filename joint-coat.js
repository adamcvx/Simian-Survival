import {jointSkin} from './joint-field.js'
import {Mesh} from '@babylonjs/core/Meshes/mesh.js'
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData.js'
import {Bone} from '@babylonjs/core/Bones/bone.js'
import {Skeleton} from '@babylonjs/core/Bones/skeleton.js'
import {Matrix,Vector3 as V} from '@babylonjs/core/Maths/math.vector.js'

// IK links are siblings under the root. Use independent bones in root space,
// with the head and curled tail inheriting the animated torso transform.
export function blendedModels(scene,shadows){
 const cache=new Map()
 return (d,id,colors)=>{
  const torso=d.body.getChildMeshes().filter(m=>m.name==='Barrel')
  const skin=new Mesh('Blended coat',scene)
  skin.parent=d.root;skin.receiveShadows=true;skin.isPickable=false
  const rig=skin.skeleton=new Skeleton('Simian joints',String(skin.uniqueId),scene)
  const nodes=[],origins=[],neighbors=[]
  function add(node,offset,contact,parent=false){
   const i=nodes.length
   nodes.push(node);neighbors.push([])
   if(i){neighbors[i].push(contact);neighbors[contact].push(i)}
   origins.push(offset)
   const bone=new Bone(node.name+i,rig,parent?rig.bones[0]:null,Matrix.Translation(offset.x,offset.y,offset.z))
   bone.linkTransformNode(node)
   return i
  }
  add(d.body,V.Zero())
  add(d.head,d.head.position.clone(),0,true)
  for(const {arm,leg} of d.limbs)for(const {rig:r} of [arm,leg]){
   const upper=add(r.upper,r.joint.clone(),0)
   add(r.lower,r.joint.add(new V(0,-r.len,0)),upper)
  }
  let previous=0
  for(const m of d.tail)previous=add(m,m.position.clone(),previous,true)
  for(const m of [...nodes,...torso,d.infant]){
   if(!m.geometry)continue
   m.isVisible=false
   shadows.removeShadowCaster?.(m,false)
  }
  const original=d.setYoung
  d.setYoung=young=>{
   original?.(young)
   const head=young?d.infant:d.adultHead
   rig.bones[1].linkTransformNode(head)
   const parts=nodes.slice()
   parts[0]=torso[Number(young)]||d.body
   parts[1]=head
   skin.material=parts[0].material
   const key=[id,young,...colors].join('/')
   skin.geometry?.releaseForMesh(skin,true)
   const shared=cache.get(key)
   if(shared&&!shared.isDisposed())shared.applyToMesh(skin)
   else{
    const data=new VertexData()
    Object.assign(data,{positions:[],indices:[],colors:[],normals:[],matricesIndices:[],matricesWeights:[]})
    jointSkin(parts,origins,data,neighbors)
    data.applyToMesh(skin)
    cache.set(key,skin.geometry)
   }
   skin.getBoundingInfo().reConstruct(new V(-29,-12,-26),new V(29,42,30))
  }
  skin.onDisposeObservable.addOnce(()=>{
   rig.dispose()
   for(const [key,g] of cache)if(g.isDisposed())cache.delete(key)
  })
  shadows.addShadowCaster(skin,false)
  d.jointMesh=skin
  return d
 }
}
