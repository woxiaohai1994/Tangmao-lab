import {range,sentences} from './tileGame.js'
import {sum} from './fairGame.js'

export function share(r,previous,give){
  const others=r.gifts.map(v=>previous==null?v:r.policy==='follow'?previous:
    r.policy==='match'?Math.min(r.budget,previous+v):r.policy==='pledge'?previous>=v?r.budget:0:v)
  const pool=sum(others)+give
  // Score in half-stars so sharing the doubled pool never needs rounding.
  const mine=2*(r.budget-give)+pool
  const total=8*r.budget+2*pool
  return {give,others,pool,mine,total,score:r.team?total:mine}
}
function round(r){
  const history=[],cache=new Map()
  function best(n,previous){
    if(!n)return {score:0}
    const key=n+':'+previous
    if(!cache.has(key)){
      const options=range(r.budget+1).map(j=>share(r,previous,j).score+best(n-1,j).score)
      const score=Math.max(...options)
      cache.set(key,{score,j:options.indexOf(score)})
    }
    return cache.get(key)
  }
  const optimal=best(r.turns).score,goal=Math.ceil(optimal*.9)
  return {r,history,optimal,goal,
    get points(){return sum(history.map(h=>h.score))},
    get done(){return history.length===r.turns},
    get won(){return this.done&&this.points>=goal},
    get failed(){return this.done&&!this.won},
    get next(){return best(r.turns-history.length,history.at(-1)?.give)},
    act(a,j){
      if(a!=='poolGive'||this.done||!Number.isInteger(j)||j<0||j>r.budget)return false
      history.push(share(r,history.at(-1)?.give,j));return true
    },
    undo(){history.pop()},
    back(){do{this.undo()}while(history.length&&this.points+this.next.score<goal)},
    guide(){return this.points+this.next.score<goal?[['sgUndo']]:[['poolGive',this.next.j]]}}
}
const levels=[
 ['点小灯',1,'111',1],['自己留下',1,'111',0],['两颗星',2,'102',1],['不同心愿',2,'210',0],
 ['海风',3,'302',0],['四人同心',4,'021',1],['自己的仓',5,'134',0],['整座灯塔',5,'253',1],
 ['跟我来',2,'110',0,2,'follow'],['互相照亮',3,'302',1,3,'follow'],['再投一轮',4,'201',0,3,'follow'],['看上轮',5,'333',0,4,'follow'],
 ['多投一点',4,'012',0,3,'match'],['不同回应',5,'123',0,4,'match'],['约定门槛',5,'134',0,4,'pledge'],['守望整夜',5,'235',0,6,'pledge']
].map(([title,budget,gifts,team,turns=1,policy])=>{
  const r={title,budget,gifts:Array.from(gifts,Number),turns,team,policy}
  const extra={follow:'之后三人都跟你上轮投的一样多。',match:'之后三人各投你上轮的数加自己首轮的数，最多投完。',pledge:'以后你上轮投的达到谁的首轮数，谁就全投，没达到的投零。'}
  r.extra=extra[policy]
  r.goal=round(r).goal
  r.opening=`投几颗星？这一关看${team?'全队':'你自己'}的得分。`
  return r
})
export const pool={no:56,id:'pool',name:'合力修灯塔',type:'分享合作',icon:'star',art:['star','house','star'],
  levels,round,verb:'得分',unit:'分',maximize:true,groups:['小灯','平分','跟随','约定'],
  rules:r=>sentences('四人一起修灯塔。每轮每人有'+r.budget+'颗星。点你要投的颗数。留下的归自己。投入的合起来翻倍，再平分给四人。',
    '半颗星算一分。自己每留一颗得两分。池子里每投一颗，每人都能分到一分。',
    '其他三位第一轮分别投'+r.gifts.join('、')+'颗。',r.extra,
    `共${r.turns}轮，${r.team?'全队':'你自己'}累计${r.goal}分就通过。没达到可以退回重选。`)}
