import {range,sentences} from './tileGame.js'
export const sum=a=>a.reduce((n,v)=>n+v,0)
export function parts(row,k){return [sum(row.slice(0,k)),sum(row.slice(k))]}
function split(r,j){
  const k=r.cut||j,me=parts(r.rows[0],k),other=parts(r.rows[1],k)
  const mine=r.cut?j:other[0]>=other[1]?1:0
  return {k,mine,points:me[mine],dog:other[1-mine]}
}
const levels=[
 ['选一块','13','11',1],['我爱草莓','421','211',1],['奶油派','1214','2222',2],['大块小块','45111','41111',1],
 ['第一刀','112','112'],['同样喜欢','1124','1124'],['各有一半','1322','1322'],['看分数','21315','21315'],
 ['同一块蛋糕','3114','1322',2],['口味不同','2215','5221'],['长蛋糕','512133','114123',3],['谁先挑','413332','112551'],
 ['聚会','3232123','4312112'],['苹果派','1542431','3325112'],['水果拼盘','41532131','22354112'],['生日宴','312435233','441215321']
].map(([title,me,dog,cut])=>{
  const rows=[me,dog].map(s=>Array.from(s,Number))
  const choices=cut?[0,1]:range(me.length-1).map(j=>j+1)
  return {title,cut,rows,choices,half:Math.ceil(sum(rows[0])/2),opening:cut?'小狗切好了，挑你更喜欢的一份。':'你来切，小狗先挑。点左份最后一块。'}
})
function round(r){
  const history=[],options=r.choices.map(j=>split(r,j).points),optimal=Math.max(...options)
  return {r,history,optimal,
    get result(){return history.length?split(r,history[0]):null},
    get points(){return this.result?.points??0},
    get won(){return this.points>=r.half},
    get failed(){return history.length>0&&!this.won},
    act(a,j){
      if(a!=='shareCake'||history.length||!r.choices.includes(j))return false
      history.push(j);return true
    },
    undo(){history.pop()},
    back(){this.undo()},
    guide(){return [['shareCake',r.choices[options.indexOf(optimal)]]]}}
}
export const fair={no:52,id:'fair',name:'你切我选',type:'分享合作',icon:'cake',art:['cat','cake','dog'],
  levels,round,groups:['我先选','我来切','口味不同','生日宴'],verb:'得分',unit:'分',maximize:true,
  rules:r=>sentences('小猫是你。每列是一块蛋糕，上排是你喜欢的分数，下排是小狗的。分数越大越喜欢。',
    r.cut?'小狗按自己的分数分成一样喜欢的两份。你先挑，点左份或右份。':'点左边这份的最后一块，在它后面切开。小狗先挑自己分数较高的那份，一样时挑左边。另一份归你。',
    '拿到自己总分的一半或更多，也就是至少'+r.half+'分就过关。试试能不能拿更多。没够一半可以重新选。')}

export function trimSteps(rows){
  let cut=0,owner=0
  const steps=[]
  const n=rows[0].length
  rows.forEach((row,p)=>{
    const target=sum(row)/3
    const prior=cut
    if(!p||parts(row,cut)[0]>target){
      cut=range(n).find(j=>parts(row,j)[0]===target)
      owner=p
    }
    steps.push({p,prior,target,choices:range(prior||n-1).map(j=>j+1),correct:[cut]})
  })
  const [a,b]=[0,1,2].filter(j=>j!==owner)
  const half=sum(rows[a].slice(cut))/2
  const split=range(n).find(j=>sum(rows[a].slice(cut,j))===half)
  steps.push({p:a,prior:cut,rest:true,target:half,owner,choices:range(n-cut-1).map(j=>j+cut+1),correct:[split]})
  const scores=parts(rows[b].slice(cut),split-cut)
  steps.push({p:b,prior:cut,choose:true,split,owner,choices:[0,1],correct:[0,1].filter(j=>scores[j]===Math.max(...scores))})
  return steps
}
const trimLevels=[
  ['留住一份','1122 1113 2223'],
  ['修小一点','1224 3231 2334'],
  ['一样多吗','3213 4422 3333'],
  ['甜甜圈','22323 42321 41232'],
  ['第一次切','1224 3231 2334'],
  ['三人传递','54123 33111 12333'],
  ['换个口味','141225 311331 223125'],
  ['最后一刀','141225 311331 223125'],
  ['剩下的蛋糕','141243 124542 541131'],
  ['两份一样多','2541522 3232335 2211453'],
  ['先挑哪份','3513345 3333354 3444231'],
  ['草莓花园','4123344 5252241 5311455'],
  ['周末野餐','34235532 44244132 11511552'],
  ['轮流尝尝','31424532 21141444 54145422'],
  ['三张心愿单','252254454 343211151 441115455'],
  ['生日派对','121115241 131142141 252412254']
].map(([title,code],k)=>{
  const rows=code.split(' ').map(s=>Array.from(s,Number))
  const first=k<4?1:0,last=k<4?1:k<8?2:4
  return {title,rows,steps:trimSteps(rows).slice(first,last+1),first,last,opening:'按头像看分数，判断要不要把左边这份修小。'}
})
function trimming(r){
  const history=[]
  let misses=0
  return {r,history,optimal:r.steps.length,
    get used(){return history.length+misses},
    get failed(){return history.length>0&&!r.steps[history.length-1].correct.includes(history.at(-1))},
    get won(){return history.length===r.steps.length&&!this.failed},
    get step(){return r.steps[history.length-Number(this.failed||this.won)]},
    act(a,j){
      if(this.failed||this.won||a!=='trimPiece'||!this.step.choices.includes(j))return false
      history.push(j);return true
    },
    undo(){history.pop()},
    back(){if(this.failed){misses++;this.undo()}},
    guide(){return [['trimPiece',this.step.correct[0]]]}}
}
export const trim={no:53,id:'trim',name:'最后修剪者',type:'分享合作',icon:'cake',art:['cat','dog','bunny'],
  levels:trimLevels,round:trimming,groups:['留还是修','传一圈','再分两份','三人野餐'],verb:'已用',unit:'步',
  rules:r=>sentences('同一块蛋糕，三位伙伴的喜欢分数各不相同。看亮起的一排，点左份最后一块。',
    r.first?'小猫切好了。帮小狗判断左边这一份要不要修小。':'先让小猫按自己的分数切出三分之一。小狗、兔子依次检查。',
    '超过自己的三分之一就修到刚好。没超过就点原来的末块，保留不动。修下来的放回右边。最后动刀的拿走左份。',
    r.last===4&&'余下两人中，先出场的把余下蛋糕按自己的分数平分，另一位选更喜欢的一份。一样多时任选。',
    '完成本关的判断就过关。每次判断算一步，选错可以退回重选。')}
