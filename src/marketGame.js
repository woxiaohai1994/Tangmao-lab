import {sentences} from './tileGame.js'
const titles=['第一件宝物','比一比','停一停','同价','等一手','不要追高','两次机会','先后顺序','留点筹码','两件宝物','换个次序','差一枚','连续三场','量入为出','四件宝物','集市收摊']
const sales=[
 [4,[4,0]],[5,[1,3]],[5,[6,2]],[5,[4,4]],[7,[7,4]],[7,[4,6]],
 [8,[4,2],[7,4]],[7,[7,5],[4,2]],[8,[5,4],[9,5]],[9,[7,4],[8,5]],[10,[8,6],[10,4]],[10,[9,5],[8,4]],
 [11,[8,4],[10,6],[6,3]],[12,[10,7],[9,5],[8,4]],[14,[8,5],[12,7],[6,3],[9,4]],[15,[11,6],[9,5],[12,7],[8,3]]
]
function saleLevels(down){
  return sales.map(([budget,...terms],i)=>{
    const lots=terms.map(([value,cap],j)=>({value,cap,priority:!!((i+j)%2),start:down?Math.min(budget,Math.max(value,cap)+1):1}))
    return {budget,lots,down,title:titles[i],opening:down?'先按停的人买到。等一格，还是现在买？':'每次加一枚。要继续出价，还是退出？'}
  })
}
export function saleTurn(r,s,j){
  const {price:p}=s,lot=r.lots[s.index]
  let bought
  if(r.down){
    if(j)bought=p>lot.cap||p===lot.cap&&lot.priority
    else if(p<=lot.cap||p===1)bought=false
    else return {...s,price:p-1}
  }else if(!j)bought=false
  else if(p+1<=lot.cap)return {...s,price:p+2}
  else bought=true
  const pay=bought?p:0,index=s.index+1
  return {index,price:r.lots[index]?.start,cash:s.cash-pay,assets:s.assets+(bought?lot.value:0),
    last:{pay,value:lot.value,bought,price:p}}
}
function saleRound(r){
  const history=[],start={index:0,cash:r.budget,assets:0,price:r.lots[0].start},memo=new Map()
  function solve(s){
    if(s.index===r.lots.length)return {value:s.cash+s.assets}
    const id=[s.index,s.cash,s.assets,s.price].join()
    if(memo.has(id))return memo.get(id)
    const skip=solve(saleTurn(r,s,0)).value
    const buy=s.price>s.cash?-1:solve(saleTurn(r,s,1)).value
    const result={j:Number(buy>skip),value:Math.max(buy,skip)}
    memo.set(id,result);return result
  }
  const optimal=solve(start).value,goal=Math.max(r.budget,optimal-2)
  return {r,history,optimal,goal,
    get state(){return history.at(-1)??start},
    get points(){return this.state.assets+this.state.cash},
    get done(){return this.state.index===r.lots.length},
    get won(){return this.done&&this.points>=goal},
    get failed(){return this.done&&!this.won},
    act(a,j){
      if(a!=='saleStep'||this.done||![0,1].includes(j)||j&&this.state.price>this.state.cash)return false
      history.push(saleTurn(r,this.state,j));return true
    },
    undo(){history.pop()},
    back(){do{this.undo()}while(history.length&&solve(this.state).value<goal)},
    guide(){return solve(this.state).value<goal?[['sgUndo']]:[['saleStep',solve(this.state).j]]}}
}
const common={type:'集市竞价',verb:'得分',unit:'分',maximize:true}
function publicSale(no,id,name,down){
  const levels=saleLevels(down)
  for(const r of levels)r.goal=saleRound(r).goal
  return {...common,no,id,name,levels,round:saleRound,icon:down?'diamond':'coin',art:down?['diamond','coin']:['coin','gift'],
    groups:['买还是等','看对手','留预算','多件宝物'],
    rules:r=>sentences(`有${r.budget}枚练习筹码，依次拍${r.lots.length}件宝物。每件都标着对你的价值和小狗的最高出价。`,
      down?'从高价往下降。点买下，或等价格降一枚。小狗到它的最高价就买。同价按画面上的优先顺序。降到一枚还没人要就结束。':
        '每件从一枚开始，你先出。每次加一枚，小狗能跟就跟。你退出就不再出价。最后出价的人买到。',
      '只有买到才付成交价。不能超过剩余筹码，宝物不能换回筹码。剩余筹码加宝物价值至少'+r.goal+'分就过关。没达到可以退回重选。')}
}
export const rising=publicSale(64,'rising','英式加价拍卖',false)
export const falling=publicSale(65,'falling','荷兰式降价拍卖',true)

const vouchers=[
 [3,1,1],[2,2,2],[4,2,3],[3,3,4],[5,3,4],[5,5,6],[6,6,6],[7,6,9],
 [10,8,10],[10,9,11],[10,10,12],[10,11,13],[10,8,14],[10,10,13],[10,12,14],[10,9,15]
].map(([value,high,cap],i)=>({title:['第一张券','留一枚','等它退出','别忘了付款','已经报过价','两边都付','再加一枚','追到哪里','十枚奖券','超过面值','第二名','收手时机','还剩几枚','两种损失','谁先停','十五枚上限'][i],
  value,high,cap,opening:'第一名和第二名都要付。退出还是再加一枚？'}))
function dollarRound(r){
  const history=[],all=[]
  for(let high=r.high;;high+=2){
    all.push({stop:15-(high-1),high})
    if(high>=15||high+2>r.cap)break
  }
  const last=all.at(-1)
  if(last.high<15)last.win=15+r.value-last.high-1
  const optimal=Math.max(all[0].stop,last.win??-1)
  return {r,history,optimal,
    get current(){return all[history.length-Number(this.done)]},
    get done(){return !!history.at(-1)?.done},
    get points(){return history.at(-1)?.value??all[0].stop},
    get won(){return this.done&&this.points===optimal},
    get failed(){return this.done&&!this.won},
    act(a,j){
      if(this.done||a!=='voucherBid'||![0,1].includes(j)||j&&this.current.high===15)return false
      const c=this.current
      const done=!j||c===last
      history.push({done,paid:j?c.high+1:c.high-1,got:!!j&&done,value:!j?c.stop:done?c.win:c.stop-2})
      return true
    },
    undo(){history.pop()},
    back(){do{this.undo()}while(history.length&&this.points<optimal&&(last.win??-1)<optimal)},
    guide(){
      if(this.points<optimal&&last.win!==optimal)return [['sgUndo']]
      return [['voucherBid',Number(this.current.stop<optimal)]]
    }}
}
export const dollar={...common,no:61,id:'dollar',name:'一美元拍卖',icon:'gift',art:['coin','gift','coin'],
  levels:vouchers,round:dollarRound,groups:['买券','两边都付','超过面值','少亏一点'],
  rules:r=>sentences('两人各有十五枚练习筹码。奖券值'+r.value+'枚。小狗暂时领先，它最多报到'+r.cap+'枚。',
    '你可以退出，或者比它多报一枚。小狗能再加一就一定跟。到十五枚不能再加。',
    '第一名拿券，两人都要付自己最后的报价。画面显示现在退出的余额和对方不再跟价时的结果。',
    '筹码余额加奖券价值最高就过关。有时最好的结果也是少亏。没达到可以退回重试。')}
