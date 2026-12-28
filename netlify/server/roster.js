import {validLook,species} from '../../appearance.js'

export const limit=5
export function roster(data){
 if(Array.isArray(data.characters))return data
 // Retain the original save, including growth earned before species locking.
 return {characters:Number.isInteger(data.id)?[{...data,name:'',look:data.look||[0,0,0]}]:[],last:0}
}
export function list(account){
 return {limit,last:account.last,characters:account.characters.map(({name,id,look,ages})=>({
  name,id,look,age:ages?.[id]||0
 }))}
}
export function select(account,choice){
 const {characters}=account
 if(!Number.isInteger(choice?.slot))return
 const slot=choice.slot
 if(slot<0||slot>characters.length||slot>=limit)return
 const existing=characters[slot]
 if(!existing&&(!Number.isInteger(choice.id)||!species[choice.id]||!validLook(choice.look)))return
 if(!existing?.name){
  const name=typeof choice.name==='string'?choice.name.trim():''
  if(!/^[A-Za-z][A-Za-z0-9 '-]{1,17}$/.test(name)||characters.some(c=>c.name.toLowerCase()===name.toLowerCase()))return
  characters[slot]={...(existing||{id:choice.id,look:choice.look}),name}
 }
 account.last=slot
 return characters[slot]
}

export function removeCharacter(account,choice){
 const {slot,confirm}=choice
 if(!Number.isInteger(slot)||!account.characters[slot])return false
 const target=account.characters[slot]
 if(confirm!==(target.name||'DELETE')||choice.name!==target.name)return false
 account.characters.splice(slot,1)
 if(slot<account.last)account.last--
 account.last=Math.max(0,Math.min(account.last,account.characters.length-1))
 return true
}
