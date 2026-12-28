export const species=['Capuchin','Gorilla','Orangutan','Chimpanzee']
export const defaults=[
 ['594032','332623','816047','f2c88d','cc885b','45251f'],
 ['373641','22202b','5c5964','514952','6a5b58','211c23'],
 ['b84a21','7b311e','eb7828','54403c','91705c','301e21'],
 ['352e2a','211d20','53463d','a16b50','d59a70','35201e']]
export const palettes=[
 ['251e20','413632','694638','97542c','bb7738','dbaf72','8e8980','494857','ece1c9'],
 ['463838','685350','81513a','a57051','c28665','d8a075','eeb88e','f4ce96','9c8271'],
 ['422a18','875230','d79a30','f2cc61','93aa55','47b6a2','71acdc','a498ce','db784b']]
export const validLook=v=>Array.isArray(v)&&v.length===3&&v.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=palettes[i].length)
export function colors(id,look){
 const base=[...defaults[id],'cd812a']
 if(!validLook(look))return base
 const [fur,skin,eyes]=look.map((n,i)=>palettes[i][n-1])
 const shade=(color,k)=>color.replace(/../g,x=>Math.min(255,Math.round(parseInt(x,16)*k)).toString(16).padStart(2,'0'))
 if(fur)base.splice(0,3,fur,shade(fur,.64),shade(fur,1.38))
 if(skin)base.splice(3,3,skin,shade(skin,.82),shade(skin,.4))
 if(eyes)base[6]=eyes
 return base
}
