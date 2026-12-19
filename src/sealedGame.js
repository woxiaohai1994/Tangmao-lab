import {range,sentences} from './tileGame.js'
import {sum} from './fairGame.js'

const lots=[
 [4,[1]],[2,[3]],[5,[2]],[3,[3]],
 [6,[3,2]],[7,[4,5]],[4,[4,6]],[8,[6,3]],
 [6,[1],[4]],[7,[2,1],[5,4]],[5,[3,4],[6,2]],[8,[1,3],[4,6],[2,5]],
 [9,[2,4],[3,5],[7,6]],[8,[1,2],[3,1],[5,7],[7,4]],
 [10,[1,3],[4,6],[3,5],[7,2],[8,4]],[9,[1,2],[1,3],[3,6],[4,5],[7,8],[6,2]]
]
export function settle(r,bid){
  const markets=r.markets.map(({opponents,value,priority})=>{
    const high=Math.max(...opponents),got=bid>high||priority&&bid===high
    const pay=r.kind==='all'?bid:got?r.kind==='second'?high:bid:0
    return {got,pay,high,value,net:(got?value:0)-pay}
  })
  return {bid,markets,points:10*markets.length+sum(markets.map(m=>m.net))}
}
function sealedRound(r){
  const history=[],values=r.options.map(j=>settle(r,j).points)
  const optimal=Math.max(...values),goal=10*r.markets.length+Math.ceil((optimal-10*r.markets.length)/2)
  return {r,history,optimal,goal,
    get result(){return history[0]},
    get points(){return this.result?.points??10*r.markets.length},
    get won(){return !!this.result&&this.points>=goal},
    get failed(){return !!this.result&&!this.won},
    act(a,j){
      if(a!=='sealedBid'||history.length||!r.options.includes(j))return false
      history.push(settle(r,j));return true
    },
    undo(){history.pop()},
    back(){this.undo()},
    guide(){return [['sealedBid',r.options[values.indexOf(optimal)]]]}}
}
function game(no,id,name,kind,icon){
  const jar=kind==='jar',all=kind==='all'
  const levels=lots.map(([estimate,...samples],index)=>{
    const markets=samples.map((sample,k)=>{
      const opponents=all&&sample.length===1?[...sample,Math.max(0,sample[0]-1)]:sample
      const priority=index%4===3||index>=12&&k%2===0
      const error=jar?Math.min(estimate-1,1+Math.floor(index/5)):0
      const value=jar?estimate+((index+3*k)%(2*error+1))-error:estimate
      return {opponents,value,priority,error}
    })
    const options=range(index<2?4:index<8?9:11)
    const title=['第一口价','不一定要赢','同价怎么办','轮到你优先','三个买家','最高对手','值不值得','差一枚','两场比较','两种行情','一低一高','三次结算','多种选择','四场合计','五场竞价','六场考验'][index]
    const r={title,markets,options,kind,estimate,opening:jar?'估计可能有误。出一个价，揭开罐子。':all?'每人都付自己报的数。想投入多少？':kind==='second'?'赢了只付对方最高价，你会报多少？':'赢了付自己报的数。你会报多少？'}
    r.goal=sealedRound(r).goal
    return r
  })
  return {no,id,name,type:'集市竞价',icon,art:[icon,'dog',icon],levels,round:sealedRound,verb:'得分',unit:'分',maximize:true,
    groups:['试出价','看对手','一价多场','合计收益'],
    rules:r=>sentences('每一排是一场独立竞价，各有十点本金。对方已封好报价，这次训练可以看报价记录。同一张数字牌用于所有场次。最高价获胜，同价按每排标记。',
      jar?'显示的是你估计的贝壳数和最大误差。出价后揭开每罐真实数量。赢了拿到真值，付自己的报价，没赢不付。':
      all?'每个人无论输赢都要扣掉自己投入的体力，只有第一名拿到锦旗分。':
      kind==='second'?'赢了拿到宝物，只付其他人里最高的报价。没赢不付。':'赢了拿到宝物，付自己的报价。没赢不付。',
      '零也可以报。剩余本金加所得，合计至少'+r.goal+'分就过关。没达到可以重试。')}
}
export const firstPrice=game(66,'firstPrice','第一价格密封拍卖','first','gift')
export const secondPrice=game(67,'secondPrice','第二价格密封拍卖','second','diamond')
export const allPay=game(68,'allPay','全支付拍卖','all','star')
export const jarBid=game(70,'jarBid','罐子里有多少钱','jar','shell')

export function single(numbers){
  return [...numbers].sort((a,b)=>a-b).find(n=>numbers.indexOf(n)===numbers.lastIndexOf(n))
}
const levels=[
 '2','11','113','223','11334','41331','1133225','4452112',
 '22 33','1124 2211','112233 221133','113445 221134 331144',
 '1122334 1123355 1114422','112234 221344 1122335 55122','11223344 11334455 112233 22331144 66551122',
 '22114433 11553322 44112236 33221144 11225566 33112244'
].map((text,j)=>{
  const markets=text.split(' ').map(s=>Array.from(s,Number))
  return {title:['最小号','两个一','谁落单','占住号码','碰头','找单号','排一排','小摊主','两条街','一次挑选','新集市','三轮','谁最小','四条街','生意兴隆','集市节'][j],
    markets,options:range(j<2?2:j<4?4:9).map(k=>k+1),opening:'选一个号码。只出现一次的号码里，最小的赢。'}
})
function uniqueRound(r){
  const history=[]
  const tally=j=>r.markets.map(m=>single([...m,j]))
  const score=j=>tally(j).filter(v=>v===j).length
  const values=r.options.map(score),optimal=Math.max(...values)
  return {r,history,optimal,
    get results(){return history.length?tally(history[0]):null},
    get points(){return history.length?score(history[0]):0},
    get won(){return this.points>=Math.ceil(optimal*.75)},
    get failed(){return history.length&&!this.won},
    act(a,j){
      if(a!=='stallNumber'||history.length||!r.options.includes(j))return false
      history.push(j);return true
    },
    undo(){history.pop()},back(){this.undo()},
    guide(){return [['stallNumber',r.options[values.indexOf(optimal)]]]}}
}
export const unique={no:69,id:'unique',name:'最低唯一数',type:'集市竞价',icon:'basket',art:['basket','coin','basket'],
  levels,round:uniqueRound,verb:'得分',unit:'分',maximize:true,groups:['找号码','去重复','两条街','多场合计'],
  rules:r=>sentences('每排是一次集市，别人已经写好号码。你选一个正整数，每排都加上你这个号码。',
    '重复的号码都划掉。剩下最小的号码赢一分。没有剩下就打平，没人得分。',
    '赢下至少'+Math.ceil(uniqueRound(r).optimal*.75)+'场就过关。没达到可以换个数再试。')}
