// A question is a predicate (L/R = exit, T/U = a guard's identity)
// wrapped in zero or more "would this guard say yes?" clauses.
const levels=[
  ['猫说真话','true','L T'],['猫说假话','false','U R'],['换一扇门','true','T R U'],['倒着听','false','L T U'],
  ['谁在说谎','opposite','L BL T'],['问问自己','opposite','U AL R'],['另一扇门','opposite','BR L T U'],['再问一次','opposite','AT U R AR'],
  ['两人同类','same','L BL T'],['一起换岗','same','T R BR'],['身份不明','free','BL AR U'],['两人独立','free','L BR AT AL'],
  ['多问一层','opposite','BBL AAT L ABL AL'],['同类守卫','same','BBT R ABR BBL AR'],['三层转述','free','BBL ABL BABR AT'],['最后一问','free','ABAL BBR BBAR BU']
].map(([title,mode,line],j)=>({
  title,mode,options:line.split(' '),
  seed:Math.floor(j*2.37+3),opening:'只能问小猫一次。哪句话能帮你找到出口？'
}))
const roles={
  true:'小猫说真话，小狗说假话。',false:'小猫说假话，小狗说真话。',
  opposite:'一位总说真话，另一位总说假话。',same:'两位总说真话，或两位总说假话。',
  free:'每位各自固定说真话或假话，可能同类。'
}
const subjects={L:'左门是出口',R:'右门是出口',T:'小猫说真话',U:'小狗说真话'}
export function question(code){
  let text=subjects[code.at(-1)]
  for(const guard of [...code.slice(0,-1)].reverse())text=`${guard==='A'?'猫':'狗'}会说「${text}」对`
  return text+'吗？'
}
export function reply(code,{cat,dog,exit}){
  let yes={L:exit===0,R:exit===1,T:cat,U:dog}[code.at(-1)]
  for(const guard of [...code.slice(0,-1)].reverse())yes=yes===(guard==='A'?cat:dog)
  return yes===cat
}
export function cases(mode){
  const worlds=[]
  for(const cat of [false,true])for(const dog of [false,true]){
    if(!({true:cat&&!dog,false:!cat&&dog,same:cat===dog,opposite:cat!==dog,free:true})[mode])continue
    for(const exit of [0,1])worlds.push({cat,dog,exit})
  }
  return worlds
}
export function strategy(r,n){
  const worlds=cases(r.mode)
  const choices=[true,false].map(a=>new Set(worlds.filter(w=>reply(r.options[n],w)===a).map(w=>w.exit)))
  if(choices.every(s=>s.size===1))return choices.map(s=>[...s][0])
}
function rules(r){
  return ['两扇门只有一扇是出口，两位守卫都知道。'+roles[r.mode],
    '点一句话问小猫。它只会回答对或不对。',
    ...(r.options.some(s=>s.length>1)?['问到谁会说对，就要想那位守卫会怎样回答引号里的话。']:[]),
    ...(r.options.some(s=>s.length>2)?['有箭头时，从左往右读。每个头像表示，这位守卫会认同前面的说法。最后问小猫整句话对不对。']:[]),
    '听完答复，点左门或右门。问法必须保证每种情况下都能找到出口。重新挑战会多算一次。']
    .map(text=>({text}))
}
function round(r){
  const worlds=cases(r.mode),scene=worlds[r.seed%worlds.length]
  const history=[]
  let retries=0
  let index=null,door=null
  return {
    r,history,roles:roles[r.mode],optimal:1,
    get used(){return retries+history.filter(([a])=>a==='gateAsk').length},
    get index(){return index},
    get door(){return door},
    get yes(){return index===null?null:reply(r.options[index],scene)},
    get ambiguous(){return index!==null&&!strategy(r,index)},
    get won(){return door!==null&&!this.ambiguous&&door===scene.exit},
    get failed(){return door!==null&&!this.won},
    act(act,n){
      if(door!==null||!Number.isInteger(n)||n<0)return false
      if(act==='gateAsk'&&index===null&&r.options[n])index=n
      else if(act==='gatePick'&&index!==null&&n<=1)door=n
      else return false
      history.push([act,n])
      return true
    },
    undo(){
      if(!history.length)return
      history.pop()
      index=history.find(([a])=>a==='gateAsk')?.[1]??null
      door=history.find(([a])=>a==='gatePick')?.[1]??null
    },
    back(){if(this.failed){retries++;history.length=0;door=index=null}},
    guide(){
      if(index===null)return [['gateAsk',r.options.findIndex((_,n)=>strategy(r,n))]]
      if(this.ambiguous)return [['sgUndo']]
      return [['gatePick',strategy(r,index)[this.yes?0:1]]]
    }
  }
}
export const gate={id:'twinGates',no:22,name:'两扇门和两个守卫',type:'语言逻辑',icon:'dog',art:['cat','dog'],
  groups:['知道身份','一真一假','换个约定','层层转述'],levels,rules,round,verb:'已试'}
