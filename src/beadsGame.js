// Each reply keeps the largest group still allowed by every earlier clue.
// In a tie prefer fewer exact matches, then fewer displaced ones.
export function evaluateBeads(a,b){
  let exact=0,other=0
  const rest=[]
  for(let j=0;j<a.length;j++)if(a[j]===b[j])exact++;else rest.push(b[j])
  for(let j=0;j<a.length;j++)if(a[j]!==b[j]){
    const k=rest.indexOf(a[j])
    if(k!==-1){rest.splice(k,1);other++}
  }
  return 10*exact+other
}
function allCodes(r){
  let list=['']
  for(let j=0;j<r.size;j++)list=list.flatMap(s=>Array.from({length:r.colors},(_,c)=>s+c).filter(t=>r.repeat||new Set(t).size===t.length))
  return list
}

function keeper(r){
  const codes=allCodes(r)
  const matrix=codes.map(a=>Uint8Array.from(codes,b=>evaluateBeads(a,b)))
  const first=codes.map((_,j)=>j)
  function reply(ids,guess){
    const bins=new Uint16Array(10*r.size+1),row=matrix[guess]
    let result=0
    for(const j of ids)bins[row[j]]++
    for(let n=1;n<bins.length;n++)if(bins[n]>bins[result])result=n
    return {result,ids:ids.filter(j=>row[j]===result)}
  }
  // All legal trials are available, even if the trial itself is ruled out.
  // Equivalent reduced sets need only be solved once.
  const memo=new Map()
  function best(ids){
    if(ids.length===1)return {cost:1,guess:ids[0]}
    const key=ids.join(',')
    if(memo.has(key))return memo.get(key)
    let cost=Infinity,guess
    const children=new Map()
    for(const j of first){
      const next=reply(ids,j).ids
      if(next.length===ids.length)continue
      const id=next.join(',')
      if(!children.has(id))children.set(id,{next,j})
    }
    for(const {next,j} of [...children.values()].sort((a,b)=>a.next.length-b.next.length)){
      if(cost===2||cost===3&&next.length>1)break
      const total=1+best(next).cost
      if(total<cost){cost=total;guess=j}
    }
    const answer={cost,guess}
    memo.set(key,answer)
    return answer
  }
  return {first,codes,reply,best}
}
const levels=[
  ['缺了哪颗',1,2,false,'0'],['三选一',1,3,false,'1'],['交换位置',2,2,false,'01'],['两格宝盒',2,3,false,'02'],
  ['三色贝壳',2,3],['再加一色',2,4],['五色珠子',2,5],['三格一排',3,3],
  ['相同也行',2,2,true],['两颗同色',2,3,true],['四种颜色',2,4,true],['三格双色',3,2,true],
  ['三格四色',3,4],['四格四色',4,4],['三格重叠',3,4,true],['四格重叠',4,3,true]
].map(([title,size,colors,repeat=false,example])=>({title,size,colors,repeat,example,
  opening:example?'先看左边的记录。试试放哪种颜色？':`排好${size}颗彩珠，${repeat?'颜色可以重复':'每种颜色只用一次'}。`}))
const rules=r=>[
  `用${r.colors}种颜色猜${r.size}颗珠子的顺序。${r.repeat?'颜色可以重复。':'颜色不能重复。'}`,
  '点彩珠依次放入，点已放的珠子可以拿走。填满后点试一试。',
  '对位表示颜色和位置都对。错位表示颜色对，位置错。每颗只算一次。',
  '锁会保留符合记录的最多种排法。一样多时先选对位少的，再选错位少的。',
  '全部对位就开锁。尽量少试，送你的记录不计次数。'
].map(text=>({text}))

function round(r){
  const {codes,first,reply,best}=keeper(r)
  const given=r.example?[{code:r.example,...reply(first,codes.indexOf(r.example))}]:[]
  const initial=given[0]?.ids??first
  const history=[],draft=[]
  return {
    r,given,history,draft,optimal:best(initial).cost,
    get ids(){return history.at(-1)?.ids??initial},
    get pending(){return draft.length>0},
    get won(){return history.at(-1)?.result===10*r.size},
    act(act,n){
      if(this.won)return false
      if(act==='insertGem'&&Number.isInteger(n)&&n>=0&&n<r.colors&&draft.length<r.size){
        if(!r.repeat&&draft.includes(n))return '这关每种颜色只能放一次。'
        draft.push(n)
      }else if(act==='removeGem'&&Number.isInteger(n)&&draft[n]!==undefined)draft.splice(n,1)
      else if(act==='tryGems'&&draft.length===r.size){
        const code=draft.join('')
        if([...given,...history].some(row=>row.code===code))return '已经试过这一排了，换一换吧。'
        history.push({code,...reply(this.ids,codes.indexOf(code))})
        draft.length=0
      }else return false
      return true
    },
    undo(){if(draft.length)draft.pop();else history.pop()},
    guide(){
      const next=codes[best(this.ids).guess]
      if(!next.startsWith(draft.join('')))return [['removeGem',draft.length-1]]
      return draft.length===r.size?[['tryGems']]:[['insertGem',Number(next[draft.length])]]
    }
  }
}
export const beads={no:16,id:'beadsLock',name:'猜色密码锁',type:'观察推理',icon:'diamond',art:['fruitGrape','diamond','apple'],
  groups:['读懂线索','不重色','允许同色','合并线索'],levels,round,rules,verb:'已试'}
