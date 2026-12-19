import {range,sentences} from './tileGame.js'
const levels=[
 ['两个金币',2,1],['分三枚',3,1],['四枚金币',4,2],['宝箱',6,2],
 ['换个位置',4,2,1],['刚好够',6,3,3],['接不接受',8,2,3],['各有想法',10,4,3],
 ['第一条记录',6,2],['再看一条',8,3],['十枚金币',10,4],['刚好对半',12,6],
 ['底线范围',10,5],['两份记录',12,4],['三位伙伴',16,7],['稳妥的提议',20,9]
].map(([title,total,low,offer],i)=>{
  const uncertain=i>=12,receive=offer!=null
  const people=i>=14?3:1
  const notes=range(people).map(j=>{
    const high=low-j*2
    return [Math.max(0,high-(uncertain?3+j:1)),high]
  })
  if(i===15)notes.reverse()
  const choices=receive?[0,1]:range(total+1)
  return {title,total,low,offer,receive,notes,choices,uncertain,records:i>=8,
    opening:receive?'按约定的底线，选接受还是拒绝。':uncertain?'让所有可能的伙伴都接受，你能留几枚？':'点给小狗的枚数，让它接受分法。'}
})
function round(r){
  const history=[]
  const target=r.receive?Number(r.offer>=r.low):r.low
  return {r,history,optimal:r.receive?1:r.total-r.low,
    get choice(){return history[0]},
    get won(){return history.length>0&&(r.receive?this.choice===target:this.choice>=r.low)},
    get failed(){return history.length>0&&!this.won},
    get points(){return this.won?r.receive?1:r.total-this.choice:0},
    act(a,j){
      if(a!=='offerGold'||history.length||!r.choices.includes(j))return false
      history.push(j);return true
    },
    guide(){return [['offerGold',target]]},
    undo(){history.pop()},
    back(){this.undo()}}
}
export const offer={no:54,id:'offer',name:'最后通牒',type:'分享合作',icon:'coin',art:['coin','cat','coin'],
  levels,round,verb:'得分',unit:'分',maximize:true,groups:['提一次','我来决定','看记录','底线范围'],
  rules:r=>sentences('一共'+r.total+'枚金币。只能提一次分法。接受就照分，拒绝两人都得零。',
    r.receive?'你演收钱的人。按角色的约定，拿到至少'+r.low+'枚就接受，少了就拒绝。遵守约定得一分。每个人可以有不同的底线。':
    '你来提议。点给对方的枚数，对方拿到自己的底线或更多就接受。',
    r.records&&'叉是曾经拒绝的枚数，勾是曾经接受的枚数。每位伙伴自己的底线固定。',
    r.uncertain&&'底线可能在记录允许的任何位置。你要保证任意一位伙伴都肯接受。',
    !r.receive&&'满足条件就通过。每留下一个金币得一分。没有通过可以重试。')}
