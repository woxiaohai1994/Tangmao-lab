const levels=[
  ['两箱珍珠',2,3],['多拿几颗',2,4],['三箱轻珠',3,4],['少了几克',3,5,1,2],
  ['四个箱子',4,6],['五箱珍珠',5,5],['重量加倍',5,7,1,2],['六个箱子',6,8,1,3],
  ['两箱偏轻',3,4,2],['找一对',4,6,2],['两箱之和',5,10,2],['成双取样',6,16,2],
  ['不知几箱',3,6,0],['一箱或两箱',4,9,0],['不能撞数',5,14,0],['最后一秤',6,21,0]
].map(([title,count,cap,bad=1,delta=1],level)=>({
  title,count,cap,bad,delta,level,opening:`${bad?bad+'箱':'一箱或两箱'}珠子偏轻。每箱各拿几颗呢？`
}))
function rules({count,cap,bad,delta}){
  return [
    `${count}箱珠子，正常每颗10克，有${bad?bad+'箱':'一箱或两箱'}每颗只有${10-delta}克。`,
    `点加减号，每箱取1到${cap}颗。只称一次，尽量少取。`,
    '要让每种藏法称出来都不一样。如果撞数，就得重新取样。',
    '看少了几克，点出所有偏轻的箱子，再点确认。'
  ].map(text=>({text}))
}
const sum=values=>values.reduce((a,b)=>a+b,0)
function cases(count,bad){
  const sets=[]
  for(let j=0;j<count;j++){
    if(bad!==2)sets.push([j])
    if(bad!==1)for(let k=0;k<j;k++)sets.push([k,j])
  }
  return sets
}
const value=(set,amounts)=>sum(set.map(k=>amounts[k]))
function collision(sets,amounts){
  const seen=new Map()
  for(const set of sets){
    const key=value(set,amounts)
    if(seen.has(key))return [seen.get(key),set]
    seen.set(key,set)
  }
}
// All boxes are interchangeable. In these deals equal samples can never
// separate all cases, so search increasing sequences and prune collisions.
function minimum(r){
  const prefixes=Array.from({length:r.count+1},(_,n)=>cases(n,r.bad))
  let best=Infinity,plan
  function visit(chosen,total,last){
    const left=r.count-chosen.length
    if(total+left*last+left*(left+1)/2>=best)return
    if(!left){best=total;plan=chosen;return}
    for(let n=last+1;n<=r.cap-left+1;n++){
      const next=[...chosen,n]
      if(!collision(prefixes[next.length],next))visit(next,total+n,n)
    }
  }
  visit([],0,0)
  return plan
}
function round(r){
  const plan=minimum(r),sets=cases(r.count,r.bad)
  const secret=sets[(r.level*7+1)%sets.length]
  const history=[],amounts=Array(r.count).fill(0)
  let picks=[],weighed=false,answered=false
  return {
    r,amounts,history,optimal:sum(plan),
    get picks(){return picks},
    get used(){return sum(amounts)},
    get conflict(){return weighed?collision(sets,amounts):null},
    get weighed(){return weighed},
    get loss(){return weighed&&!this.conflict?r.delta*value(secret,amounts):null},
    get won(){return answered&&value(picks,amounts)*r.delta===this.loss},
    get failed(){return !!this.conflict||answered&&!this.won},
    act(act,n){
      if(this.won||this.failed)return false
      if(act==='sample'&&amounts.every(Boolean)&&!weighed)weighed=true
      else if(act==='identify'&&weighed&&picks.length&&(r.bad?picks.length===r.bad:picks.length<=2))answered=true
      else if(!Number.isInteger(n)||n<0||n>=r.count)return false
      else if(act==='pickBox'&&weighed){
        if(!picks.includes(n)&&picks.length===(r.bad||2))return '先点一下已选的箱子，再换一个。'
        picks=picks.includes(n)?picks.filter(k=>k!==n):[...picks,n]
      }else if(act==='more'&&!weighed&&amounts[n]<r.cap)amounts[n]++
      else if(act==='less'&&!weighed&&amounts[n]>0)amounts[n]--
      else return false
      history.push([act,n])
      return true
    },
    undo(){
      if(!history.length)return
      const [act,n]=history.pop()
      if(act==='identify')answered=false
      else if(act==='pickBox')picks=picks.includes(n)?picks.filter(k=>k!==n):[...picks,n]
      else if(act==='sample')weighed=false
      else amounts[n]+=act==='more'?-1:1
    },
    back(){this.undo()},
    guide(){
      if(!weighed){
        if(amounts.every(Boolean)&&!collision(sets,amounts)&&this.used===this.optimal)return [['sample']]
        const j=amounts.findIndex((v,k)=>v!==plan[k])
        return [[amounts[j]<plan[j]?'more':'less',j]]
      }
      const matching=sets.find(set=>value(set,amounts)*r.delta===this.loss)
      const n=picks.find(k=>!matching.includes(k))??matching.find(k=>!picks.includes(k))
      return n===undefined?[['identify']]:[['pickBox',n]]
    }
  }
}
export const sample={id:'sampleBoxes',no:13,name:'一次称出假货箱',icon:'moonShell',art:['math','moonShell','math'],type:'观察推理',
  groups:['读懂秤盘','一次称出','两箱一起','未知箱数'],levels,verb:'已取',unit:'颗',rules,round}
