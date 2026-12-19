const levels=[
  ['谁跑得快',2,2,1],['三匹一组',2,3,1],['三组冠军',3,3,1],['五个小组',5,3,1],
  ['找前两名',2,2,2],['两排小马',2,3,2],['三组争先',3,3,2],['四组争先',4,4,2],
  ['两组选三',2,4,3],['三组选三',3,3,3],['四组赛马',4,3,3],['十六匹马',4,4,3],
  ['决赛名单',3,5,3],['草地挑战',4,5,3],['五组四匹',5,4,3],['七场争先',5,5,3]
].map(([title,groups,size,k],j)=>({
  title,groups,size,k,j,lanes:Math.max(groups,size,k===3?5:2),limit:j>=12?groups+2:0,
  opening:`每排是一次预赛，左边更快。点出每排最快的马。`
}))
const rules=r=>[
  `选出最快的${r.k}匹马，顺序不限。每匹马速度不变，没有并列。`,
  `已经分组跑了${r.groups}场。每排从左到右，由快到慢。先点每排第一匹，举行冠军赛。`,
  `再自己选马加赛，每次2到${r.lanes}匹。看右边的比赛记录，最左边跑得最快。`,
  '确定了就点清空，选出要领奖的马，点领奖。必须有足够的比赛记录来证明。',
  r.limit?`加上预赛最多${r.limit}场。`:'加上预赛，场数越少越好。'
].map(text=>({text}))

// Construct a fixed total order by interleaving first-place horses and
// their teammates. Only the results of the races actually run are shown.
function makeField(r){
  let seed=r.j+71
  function take(a){
    seed=seed*16807%2147483647
    return a.splice(seed%a.length,1)[0]
  }
  const ids=Array.from({length:r.groups*r.size},(_,j)=>j)
  const rows=Array.from({length:r.groups},()=>Array.from({length:r.size},()=>take(ids)))
  const order=rows.map(a=>a.slice()),finish=[]
  while(order.length){
    const row=take(order)
    finish.push(row.shift())
    if(row.length)order.push(row)
  }
  return {rows,finish}
}
// A horse is eliminated exactly when at least k others are proved faster,
// including chains across different races. At most 25 entrants.
export function qualifiers(rows,k){
  const faster=[]
  for(const row of rows){
    let prefix=0
    for(const h of row){faster[h]=(faster[h]||0)|prefix;prefix|=1<<h}
  }
  for(let h=0;h<faster.length;h++)
    for(let j=0;j<faster.length;j++)if(faster[j]&1<<h)faster[j]|=faster[h]
  const maybe=[],certain=[]
  faster.forEach((mask,h)=>{
    let count=0,slower=0
    for(let j=0;j<faster.length;j++){
      if(mask&1<<j)count++
      if(faster[j]&1<<h)slower++
    }
    if(count<k)maybe.push(h)
    if(slower>=faster.length-k)certain.push(h)
  })
  return {maybe,certain}
}
const same=(a,b)=>a.length===b.length&&a.every(j=>b.includes(j))
function round(r){
  const {rows,finish}=makeField(r),champions=rows.map(row=>row[0]),history=[]
  let picks=[],checked=false
  return {
    r,rows,history,optimal:r.groups+(r.k===1?1:2),limit:r.limit,
    get started(){return !!history.length},
    get picks(){return picks},
    get pending(){return !!picks.length||checked},
    get used(){return r.groups+history.length},
    get field(){return qualifiers([...rows,...history],r.k)},
    get proven(){return this.field.maybe.length===r.k},
    get won(){return checked&&this.proven&&same(picks,this.field.maybe)},
    get failed(){return checked&&!this.won||!!r.limit&&this.used===r.limit&&!this.proven},
    get atLimit(){return this.used>=r.limit&&!!r.limit},
    act(act,h){
      if(this.won||this.failed)return false
      if(act==='clearRace'){picks=[];return true}
      if(act==='horse'&&finish.includes(h)){
        if(picks.includes(h))picks=picks.filter(n=>n!==h)
        else if(picks.length>=r.lanes)return '赛道满了，先点一匹取消。'
        else picks.push(h)
        return true
      }
      if(act==='medals'&&history.length&&picks.length===r.k){checked=true;return true}
      if(act!=='runHeat'||picks.length<2||this.atLimit)return false
      if(!history.length&&!same(champions,picks))return '先选每排的第一名，不能多也不能少。'
      if([...rows,...history].some(row=>picks.every(n=>row.includes(n))))return '这些马已经一起跑过了。'
      history.push(finish.filter(n=>picks.includes(n)))
      picks=[]
      return true
    },
    undo(){if(checked)checked=false;else if(picks.length)picks.pop();else history.pop()},
    back(){if(checked){checked=false;picks=[]}else this.undo()},
    guide(){
      const {maybe,certain}=this.field
      const goal=!history.length?champions:this.proven?maybe:maybe.filter(h=>!certain.includes(h))
      const changes=picks.filter(h=>!goal.includes(h)).concat(goal.filter(h=>!picks.includes(h)))
      return changes.map(h=>['horse',h]).concat([[this.proven?'medals':'runHeat']])
    }
  }
}

export const race={id:'racing',no:17,name:'25 匹马找前三',icon:'pony',art:['pony','pony','pony'],levels,
  type:'观察推理',rules,round,groups:['找冠军','谁是第二','找前三','只加赛一次'],verb:'场次',unit:'场'}
