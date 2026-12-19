// null means leaving the crew, a worse outcome than staying with zero.
export function council(count,gold,strict=false,preferEarly=false){
  const needed=Math.floor((count+Number(strict)+1)/2)
  const fallback=count>1?council(count-1,gold,strict,preferEarly).outcome:[]
  const prices=fallback.map(value=>value===null?0:value+1)
  const order=prices.map((_,j)=>j).sort((a,b)=>prices[a]-prices[b]||(preferEarly?a-b:b-a))
  const offer=prices.map(()=>0)
  for(const j of order.slice(0,needed-1))offer[j]=prices[j]
  const keep=gold-offer.reduce((a,b)=>a+b,0)
  return {needed,fallback,offer,keep,outcome:keep<0?[null,...fallback]:[keep,...offer]}
}

const levels=[
  ['先找一票',3,3],['四人船',4,4],['两位帮手',5,5],['六人出海',6,6],
  ['谁来带队',3,5],['再多一人',4,7],['经典五人',5,100],['六人分宝',6,8],
  ['过半才算',3,4],['四人三票',4,6],['先选前排',5,8],['六人四票',6,9],
  ['七人船',7,10],['八人船',8,12],['金币不够',7,4],['最后四枚',9,4]
].map(([title,count,gold],j)=>{
  const strict=j>=8,early=[10,11,13,15].includes(j)
  const votes=Math.floor((count+Number(strict)+1)/2)
  return {title,count,gold,strict,early,open:j<4,
    opening:`你有1票，还要争取${votes-1}票。给谁分金币呢？`}
})

function rules({gold,count,strict,early,open}){
  return [
    {text:`你是船长，用加减号分${gold}枚金币，尽量多留一些。`},
    {text:`${count}人投票，你也投赞成。${strict?'超过一半':'至少一半'}就通过。`},
    {text:'没通过，船长离开，下一位按从左到右的顺序接任。'},
    {text:'伙伴先想留下，再想多拿。两种结果一样就反对。'},
    {text:open?'下方的数字，是你离开后每人能拿的金币。':'新船长也会尽量多留，代价相同时先争取靠'+(early?'前':'后')+'的人。'}
  ]
}
function round(r){
  const plan=council(r.count,r.gold,r.strict,r.early)
  const amounts=Array(r.count-1).fill(0),history=[]
  return {
    r,plan,amounts,history,optimal:plan.keep,
    get points(){return r.gold-amounts.reduce((a,b)=>a+b,0)},
    get votes(){return amounts.map((v,j)=>plan.fallback[j]===null||v>plan.fallback[j])},
    get yes(){return 1+this.votes.filter(Boolean).length},
    get voted(){return history.at(-1)==='vote'},
    get won(){return this.voted&&this.yes>=plan.needed},
    get failed(){return this.voted&&!this.won},
    act(act,j){
      if(this.voted)return false
      if(act==='vote'){history.push('vote');return true}
      if(!Number.isInteger(j)||j<0||j>=amounts.length)return false
      const delta=act==='give'?1:act==='returnGold'?-1:0
      if(!delta||amounts[j]+delta<0||this.points<delta)return false
      amounts[j]+=delta
      history.push({j,delta})
      return true
    },
    undo(){
      const move=history.pop()
      if(move&&move!=='vote')amounts[move.j]-=move.delta
    },
    back(){this.undo()},
    guide(){
      if(this.yes>=plan.needed&&this.points===this.optimal)return {act:'vote'}
      let j=amounts.findIndex((v,k)=>v>plan.offer[k])
      if(j>=0)return {act:'returnGold',j}
      j=amounts.findIndex((v,k)=>v<plan.offer[k])
      return {act:'give',j}
    }
  }
}
export const pirates={no:51,id:'pirates',name:'海盗分金币',speaker:'海盗爷爷',art:['coin','ship','coin'],icon:'ship',
  type:'策略博弈',groups:['看懂投票','换位想想','超过半数','倒推挑战'],levels,rules,round,maximize:true,unit:'枚',verb:'留给你'}
