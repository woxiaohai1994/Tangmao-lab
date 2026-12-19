import {sentences} from './tileGame.js'
export const hues=['红','黄','蓝']
export function meet(counts,j){
  if(![0,1,2].includes(j)||counts.some((n,k)=>k!==j&&!n))return null
  return counts.map((n,k)=>n+(j===k?2:-1))
}
export function pathToOne(counts){
  const queue=[{counts,path:[]}],seen=new Set([counts.join()])
  for(const s of queue){
    if(s.counts.filter(Boolean).length===1)return s.path
    for(let j=0;j<3;j++){
      const next=meet(s.counts,j)
      if(!next||seen.has(next.join()))continue
      seen.add(next.join());queue.push({counts:next,path:s.path.concat(j)})
    }
  }
  return null
}
const levels=[
 ['变一变',1,1,0],['三个颜色',2,1,1],['两对',2,2,0],['同色伙伴',1,2,2],
 ['三对',3,1,3],['多两步',4,4,1],['小聚会',3,5,2],['不同数量',5,4,1],
 ['排成行',4,7,3],['换个顺序',7,2,5],['长长的队伍',5,9,8],['一起变色',9,6,8],
 ['能变哪色',4,5,7],['找不到吗',5,7,9],['大聚会',10,13,15],['十三十五十七',13,15,17]
].map(([title,...counts],i)=>({title,counts,predict:i>=12,
  opening:i>=12?'想一想，最后可以全变成哪种颜色？':'选两种颜色，各一只变成第三色。让大家同色。'}))
export function reachable(counts){
  const targets=[0,1,2].filter(j=>(counts[(j+1)%3]-counts[(j+2)%3])%3===0)
  return targets.length?targets:[3]
}
function round(r){
  const history=[]
  let misses=0
  return {r,history,optimal:r.predict?1:pathToOne(r.counts)?.length,
    get used(){return history.length+misses},
    get counts(){return r.predict?r.counts:history.at(-1)??r.counts},
    get won(){return r.predict?reachable(r.counts).includes(history[0]):this.counts.filter(Boolean).length===1},
    get failed(){return r.predict&&history.length>0&&!this.won},
    act(a,j){
      if(this.won||this.failed||a!=='mixPair'||![0,1,2,3].includes(j))return false
      if(r.predict)history.push(j)
      else{
        const next=meet(this.counts,j)
        if(!next)return '这两种颜色要各有一只。'
        history.push(next)
      }
      return true
    },
    undo(){history.pop()},
    back(){if(this.failed){misses++;this.undo()}},
    guide(){return [['mixPair',r.predict?reachable(r.counts)[0]:pathToOne(this.counts)[0]]]}}
}
export const lizard={no:74,id:'lizard',name:'三色变色龙',icon:'parrot',art:['parrot','fox','parrot'],type:'观察推理',
  levels,groups:['选两色','再相遇','长队伍','能变同色吗'],round,verb:'已用',unit:'步',
  rules:r=>sentences('红黄蓝三种变色龙。每次选不同颜色的两只，它们一起变成第三色。比如一红一黄都变蓝。',
    r.predict?'这一关不动手。选一个可能的最终颜色，或者判断根本不能同色。判断一次算一步，错了可以重选。':
    '点有两种颜色的牌，每种各出一只。每次相遇算一步，全部变成同一种颜色就赢。')}
