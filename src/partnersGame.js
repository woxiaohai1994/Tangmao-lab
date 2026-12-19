import {sentences} from './tileGame.js'

const series=[
 ['第一轮',1,0,0,'constant'],['换个搭档',1,1,0,'constant'],['两人合计',1,0,1,'constant'],['一起试试',1,1,1,'constant'],
 ['你来我往',2,0,0,'copy'],['交换旗号',2,1,1,'opposite'],['三次选择',3,0,0,'alternate'],['换位',3,1,0,'copy'],
 ['轮流来',4,1,1,'copy'],['跟我相反',4,0,0,'opposite'],['再给机会',5,0,1,'twice'],['一路同行',5,1,0,'stay'],
 ['记住上次',6,0,0,'once'],['等两轮',7,0,0,'twice'],['得失之间',8,1,1,'stay'],['长久伙伴',9,0,0,'lag']
]
// Compute the partner's play only from public history before the current choice.
export function partner(r,past){
  if(!past.length)return r.start
  const prev=past.at(-1)
  switch(r.policy){
    case 'constant':return r.start
    case 'alternate':return 1-prev.dog
    case 'copy':return prev.me
    case 'opposite':return 1-prev.me
    case 'once':return Number(past.some(s=>s.me===1))
    case 'twice':return Number(prev.me===1&&past.at(-2)?.me===1)
    case 'stay':return prev.gain[1]>=r.threshold?prev.dog:1-prev.dog
    case 'lag':return past.at(-2)?.me??r.start
  }
}
function policyText(r){
  const [a,b]=r.labels
  const first='小狗开头选'+r.labels[r.start]
  return ({
    constant:'小狗会选'+r.labels[r.start]+'。',
    alternate:first+'，以后每轮换一种。',
    copy:first+'，以后跟你上一轮一样。',
    opposite:first+'，以后跟你上一轮相反。',
    once:'小狗先选'+a+'，你一旦选过'+b+'，它以后就一直选'+b+'。',
    twice:'你连续两次选'+b+'，小狗下一轮选'+b+'，其他时候选'+a+'。',
    stay:first+'，它上轮得到至少'+r.threshold+'分就不换，否则换一种。',
    lag:'小狗头两轮选'+a+'，从第三轮开始照你两轮前的选择做。'
  })[r.policy]
}
export function result(r,past,me){
  const dog=partner(r,past),gain=r.pay[me*2+dog]
  return {me,dog,gain,score:gain[0]+(r.team?gain[1]:0)}
}
function round(r){
  const history=[]
  function best(past){
    if(past.length===r.turns)return {value:0}
    const scores=r.labels.map((_,j)=>{
      const outcome=result(r,past,j)
      return outcome.score+best([...past,outcome]).value
    })
    return {value:Math.max(...scores),j:Number(scores[1]>scores[0])}
  }
  const optimal=best([]).value
  return {r,history,optimal,goal:Math.ceil(optimal*.8),
    get points(){return history.reduce((sum,s)=>sum+s.score,0)},
    get totals(){return [0,1].map(j=>history.reduce((sum,s)=>sum+s.gain[j],0))},
    get done(){return history.length===r.turns},
    get won(){return this.done&&this.points>=this.goal},
    get failed(){return this.done&&!this.won},
    act(a,j){
      if(a!=='choosePlan'||this.done||![0,1].includes(j))return false
      history.push(result(r,history,j));return true
    },
    undo(){history.pop()},
    back(){do{this.undo()}while(history.length&&this.points+best(history).value<this.goal)},
    guide(){return this.points+best(history).value<this.goal?[['sgUndo']]:[['choosePlan',best(history).j]]}}
}
function match(no,id,name,icon,labels,pay,threshold,intro,art){
  const levels=series.map(([title,turns,start,team,policy])=>{
    const r={title,turns,start,team,policy,labels,pay,threshold}
    if(id==='netFish'&&policy==='once')r.team=1
    r.strategy=policyText(r)
    r.opening=`共${turns}轮，比${r.team?'两人总分':'你的得分'}。${r.strategy}`
    r.goal=round(r).goal
    return r
  })
  return {no,id,name,icon,art,type:'分享合作',levels,round,verb:'得分',unit:'分',maximize:true,
    groups:['看结果','下一轮','连续选择','长远打算'],
    rules:r=>sentences(intro,'每轮同时决定。你选左边一行，小狗选上面一列。交叉格左边是你的分，右边是小狗的分。',
      r.labels.map((label,j)=>`你选${label}时，小狗选${r.labels[0]}得${pay[2*j].join('和')}分，选${r.labels[1]}得${pay[2*j+1].join('和')}分。`).join(''),
      r.strategy,`一共${r.turns}轮，${r.team?'两人的总分':'你自己的分数'}达到${r.goal}分就过关。分数只代表这次任务。没达到可以退回重选。`)}
}
export const dilemma=match(55,'dilemma','囚徒困境','wood',['帮忙','偷懒'],[[3,3],[0,5],[5,0],[1,1]],3,
  '你和小狗一起修船坞，可以帮忙，也可以偷懒。',['cat','wood','dog'])
export const narrow=match(58,'narrow','狭桥让路','duck',['让路','先过'],[[2,2],[3,5],[5,3],[0,0]],3,
  '两条船在狭窄的桥洞相遇。一起抢就都退回，一起让会等一会儿。',['duck','water','duck'])
export const netFish=match(59,'netFish','合捕大鱼','water',['拉网','小鱼'],[[5,5],[0,2],[2,0],[2,2]],3,
  '捞小鱼总有两分，大网要两人一起拉才能各得五分。',['cat','water','dog'])
