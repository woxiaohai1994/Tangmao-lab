import {sentences} from './tileGame.js'
export const ops=['＋','−','×','÷']
const levels=[
 ['大数相加',0,20,4],['三八',2,3,8],['差一点',1,25,1],['分一半',3,48,2],
 ['三张牌',2,2,2,6],['先加后算',2,4,4,3],['小括号',2,9,5,6],['巧分',3,8,2,6],
 ['四张牌',3,1,2,3,4],['拆成两组',3,2,3,4,5],['绕个弯',3,1,5,6,7],['接近二十五',3,2,5,5,1],
 ['留个分数',3,1,3,4,6],['三个五',3,1,5,5,5],['两个八',3,3,3,8,8],['最后一题',3,4,4,7,7]
].map(([title,max,...cards])=>({title,cards,allowed:max===0?[0,1]:ops.map((_,j)=>j).slice(0,max+1),
  opening:'点一张牌，选运算，再点另一张。最后要剩二十四。'}))
function gcd(a,b){return b?gcd(b,a%b):a}
export function calc([a,b],[c,d],op){
  if(op===3&&!c)return null
  const [x,y]=[[a*d+c*b,b*d],[a*d-c*b,b*d],[a*c,b*d],[a*d,b*c]][op]
  const factor=gcd(Math.abs(x),Math.abs(y))*Math.sign(y)
  return [x/factor||0,y/factor]
}
export const show=([a,b])=>b===1?String(a):a+'/'+b
function next(cards,i,j,v){return cards.filter((_,k)=>k!==i&&k!==j).concat([v])}
function search(r,cards){
  if(cards.length===1)return cards[0][0]===24&&cards[0][1]===1?[]:null
  for(const op of r.allowed)for(let i=0;i<cards.length;i++)for(let j=0;j<cards.length;j++){
    if(i===j)continue
    const v=calc(cards[i],cards[j],op)
    if(v&&search(r,next(cards,i,j,v)))return [i,op,j]
  }
  return null
}
function round(r){
  const initial=r.cards.map(v=>[v,1]),history=[]
  return {r,history,first:null,op:null,optimal:r.cards.length-1,
    get cards(){return history.at(-1)?.cards??initial},
    get pending(){return this.first!==null},
    get won(){return this.cards.length===1&&show(this.cards[0])==='24'},
    get failed(){return this.cards.length===1&&!this.won},
    act(a,j){
      if(this.cards.length<=1||!Number.isInteger(j))return false
      if(a==='cardOp'&&this.pending&&r.allowed.includes(j)){
        this.op=this.op===j?null:j;return true
      }
      if(a!=='targetCard'||!this.cards[j])return false
      if(this.first===j||this.op==null){this.first=this.first===j?null:j;this.op=null;return true}
      const a1=this.cards[this.first],b=this.cards[j],v=calc(a1,b,this.op)
      if(!v)return '不能除以零，换个运算吧。'
      const line=`${show(a1)} ${ops[this.op]} ${show(b)} = ${show(v)}`
      history.push({cards:next(this.cards,this.first,j,v),line})
      this.first=this.op=null;return true
    },
    undo(){if(this.op!==null)this.op=null;else if(this.pending)this.first=null;else history.pop()},
    back(){do{this.undo()}while(history.length&&!search(r,this.cards))},
    guide(){
      const plan=search(r,this.cards)
      if(!plan)return [['sgUndo']]
      const [i,op,j]=plan
      if(this.first!=null&&this.first!==i)return [['targetCard',this.first]]
      return [...(this.first==null?[['targetCard',i]]:[]),...(this.op===op?[]:[['cardOp',op]]),['targetCard',j]]
    }}
}
export const target={no:76,id:'target',name:'24 点',icon:'math',art:['math','star','math'],type:'观察推理',
  levels,groups:['两张牌','三张牌','四张牌','分数'],round,verb:'已用',unit:'步',
  rules:r=>sentences('用完全部'+r.cards.length+'张牌，最后只剩二十四。每张只能用一次。点第一张，选运算，再点另一张，两张会合成一张新牌。',
    '按点选顺序计算。本关可以用'+r.allowed.map(k=>['加','减','乘','除'][k]).join('、')+'。'+(r.allowed.includes(3)?'可以得到分数，不能除以零。':''),
    '点原牌取消。每合并一次算一步。没算到二十四可以退回重算。')}
