export const pearlGroups=[
  ['比较两组',[4,6,7,8]],
  ['分成三组',[9,10,12,18]],
  ['两颗一样轻',[5,6,7,8]],
  ['先设计，再称量',[9,5,7,9]]
]
export const pearlLevels=pearlGroups.flatMap(([,rows],g)=>rows.map((count,j)=>{
  const lights=g===2||g===3&&j>0?2:1
  return {count,lights,planned:g===3,title:count+' 颗找 '+lights+' 颗'}
}))

// Keep the first 16 save slots for the classic puzzles. The new course opens first.
export const courseStart=pearlLevels.length
export const chapters=['看懂天平','找出可能','两颗轻珠和预排','轻重未知与规划']
pearlLevels.push(...[
  {title:'再比一次',count:4,first:2},
  {title:'盘外的一组',count:6,first:2,balance:true},
  {title:'三选一',count:6,first:3},
  {title:'自己分组',count:6},
  {title:'留三颗',count:7,first:2},
  {title:'留两颗',count:8,first:3},
  {title:'四选一',count:8,first:4},
  {title:'九颗怎么分',count:9},
  {title:'各有几颗',count:5,first:2,lights:2,balance:true},
  {title:'盘里盘外',count:6,first:2,lights:2,balance:true},
  {title:'找一对',count:6,lights:2},
  {title:'先排再看',count:6,planned:true},
  {title:'轻还是重',count:5,mixed:true},
  {title:'一对异珠',count:6,lights:2,mixed:true},
  {title:'双珠预排',count:6,lights:2,planned:true},
  {title:'终极天平',count:6,lights:2,planned:true,mixed:true}
].map(level=>({lights:1,planned:false,course:true,...level})))

function possibilities(count,lights,mixed){
  const sets=[]
  for(let i=1;i<=count;i++){
    if(lights===1)sets.push([i])
    else for(let j=1;j<i;j++)sets.push([j,i])
  }
  // Negative numbers denote a heavy pearl in a proposed answer.
  return mixed?sets.concat(sets.map(set=>set.map(n=>-n))):sets
}

// Equal loads of ordinary pearls cancel. A positive result means the left pan rises.
export function tilt([left,right],light){
  return Math.sign(light.reduce((d,n)=>d+Math.sign(n)*(left.includes(Math.abs(n))-right.includes(Math.abs(n))),0))
}
function split(groups,pans){
  const parts=[]
  for(const group of groups){
    const bins=[[],[],[]]
    for(const set of group)bins[1+tilt(pans,set)].push(set)
    for(const bin of bins)if(bin.length>1)parts.push(bin)
  }
  return parts
}

// For double pearls and fixed plans (at most nine pearls), try all equal-size
// comparisons once, ignoring mirror images. Only hints need this search.
function comparisons(count){
  const rows=[]
  function visit(n,a,b){
    if(Math.abs(a.length-b.length)>count-n+1)return
    if(n>count){
      if(a.length)rows.push([a,b])
      return
    }
    visit(n+1,[...a,n],b)
    if(a.length)visit(n+1,a,[...b,n])
    visit(n+1,a,b)
  }
  visit(1,[],[])
  return rows
}
function suggest(rules,groups){
  if(rules.lights===1&&!rules.planned&&!rules.mixed){
    const pool=groups[0].flat(),k=Math.round(pool.length/3)
    return [pool.slice(0,k),pool.slice(k,k*2)]
  }
  // Minimize the number of pairs still indistinguishable after this comparison.
  let best,score=Infinity
  for(const pans of comparisons(rules.count)){
    const parts=split(groups,pans)
    const left=parts.reduce((sum,p)=>sum+p.length*(p.length-1)/2,0)
    if(left<score){best=pans;score=left}
    if(!left)break
  }
  return best
}

// A lone pearl on either pan or on the table could settle a single-light
// puzzle on the first try. Later comparisons can isolate individuals.
function groupStart({lights,mixed,planned}){
  return lights===1&&!mixed&&!planned
}

export function pearlRound(level=0,random=Math.random){
  const rules=pearlLevels[level]
  const {count,lights,planned,mixed,first,balance}=rules
  const sets=possibilities(count,lights,mixed)
  // Vary the opening positions. Guided examples choose a physical case up front,
  // but the player still has to deduce it from the full set of possible cases.
  const offset=first?Math.floor(random()*count):0
  const order=Array.from({length:count},(_,j)=>(j+offset)%count+1)
  const opening=first?[order.slice(0,first),order.slice(first,first*2)]:[[],[]]
  const pool=balance===undefined?sets:sets.filter(set=>(tilt(opening,set)===0)===balance)
  const secret=pool[Math.floor(random()*pool.length)]
  // In a fixed plan every pattern must be distinguishable. These levels
  // attain the information bound (verified by exhaustive plan tests).
  // Open puzzles need a second comparison even in the luckiest case.
  const optimal=planned?[1,2,3,4].find(k=>3**k>=sets.length):2
  const history=[]
  function openingIssue(size){
    if(history.length||!groupStart(rules))return ''
    if(size<2)return '第一称，每盘至少放两颗。'
    if(count-2*size===1)return '第一称，桌上不能只留一颗。'
    return ''
  }
  let groups=[sets],won=false
  function apply(row){
    if(planned)groups=split(groups,row.pans)
    else groups=[groups[0].filter(set=>tilt(row.pans,set)===row.result)]
  }
  const certain=()=>planned?groups.length===0:groups[0].length===1
  function weigh(left,right){
    const items=[...left,...right]
    if(won||!left.length||left.length!==right.length||openingIssue(left.length)||
      new Set(items).size!==items.length||items.some(n=>!Number.isInteger(n)||n<1||n>count))return false
    const pans=[left.slice(),right.slice()]
    const row={pans,result:planned&&!certain()?null:tilt(pans,secret)}
    history.push(row)
    apply(row)
    if(row.result===null&&certain())for(const r of history)r.result=tilt(r.pans,secret)
    return true
  }
  function undo(){
    if(won||!history.length)return
    const row=history.pop()
    groups=[sets]
    history.forEach(apply)
    if(planned&&!certain())for(const r of history)r.result=null
    return row.pans
  }
  function answer(picks){
    if(won||!certain()||picks.length!==lights||!secret.every(n=>picks.includes(n)))return false
    won=true
    return true
  }
  function contradiction(picks){
    const index=history.findIndex(r=>r.result!==null&&tilt(r.pans,picks)!==r.result)
    if(index<0)return null
    return {picks,index,expected:tilt(history[index].pans,picks),actual:history[index].result}
  }
  return {rules,opening,optimal,history,weigh,undo,answer,certain,contradiction,
    openingIssue,
    example:()=>certain()?contradiction(sets.find(contradiction)):null,
    get won(){return won},
    // Two indistinguishable examples, never the hidden answer itself as a hint.
    conflict:()=>certain()?null:groups[0].slice(0,2),
    suggest:()=>{
      if(certain())return null
      if(!history.length&&first)return opening
      const pair=suggest(rules,groups)
      return openingIssue(pair[0].length)?[[1,2],[3,4]]:pair
    }
  }
}

export function pearlRules({count,lights,planned,first,mixed,course}){
  const goal=mixed?(lights===1?'找出一颗不同的珠子，判断它偏轻还是偏重。':'找出两颗不同的珠子，它们一起偏轻或一起偏重。')
    :lights===1?'找出1颗轻珠。':'找出2颗一样轻的珠子。'
  const steps=[{text:count+'颗珠子里，'+goal}]
  if(course)steps.push({text:'图案只用来认珠子。',inline:true})
  if(groupStart({lights,mixed,planned}))steps.push({text:'第一称，每盘至少放两颗。桌上可以不留，留就至少留两颗。以后可以一颗对一颗。'})
  if(first)steps.push({text:'已经摆好了，可以直接称，也可以换珠子。'})
  steps.push({text:mixed?'轻的一边升高，重的一边落下。':lights===1?'轻珠在哪边，哪边就升高。':'哪边的轻珠多，哪边就升高。'})
  if(count>2)steps.push({text:lights===1?'如果平衡，特别的珠子就在盘外。':'平衡时，两盘的特别珠子一样多。',inline:true})
  steps.push({text:'左右盘放一样多。拖到加号上添加，拖到珠子上替换。'})
  steps.push({text:'拖到对面的珠子上可以互换。拖回桌上就能拿回来。',inline:true})
  if(count>=6)steps.push({text:'在桌上横着划过几颗珠子，别松手，一起拖到加号上。',inline:true})
  steps.push({text:'点「收左盘」或「收右盘」，整盘拿回桌上。下一次比哪几颗，由你来摆。'})
  if(planned)steps.push({text:'先排好所有称法，每次点「记下这次」。能分清每种藏法，就能看结果了。'})
  steps.push({text:'不限次数，超过最佳也能过关。'})
  steps.push({text:'只剩一种可能时，'+(lights===1?'直接点那颗珠子。':'依次点两颗珠子。点错第一颗，再点一下就能取消。'),inline:true})
  if(mixed)steps.push({text:'选好珠子后，再选偏轻或偏重。',inline:true})
  return steps
}

// Two slotted pans (zero is an empty place) and the loose pearls in table order.
// A move is a proposal: preview and release use the same target and never mutate a weighing.
export function pearlTable(count,opening=[[],[]]){
  const pans=opening.map(row=>row.concat(Array(Math.floor(count/2)-row.length).fill(0)))
  const free=Array.from({length:count},(_,i)=>i+1).filter(n=>!pans.some(row=>row.includes(n)))
  return [...pans,free]
}
// Put each returned pan together so it can be swept straight back onto the scale.
export function collectPearls([left,right,free],side){
  const a=side!==1,b=side!==0
  return [a?left.map(()=>0):left,b?right.map(()=>0):right,
    [...(a?left.filter(Boolean):[]),...free,...(b?right.filter(Boolean):[])]]
}
export function pearlMove(table,group,zone,slot){
  const [n]=group
  if(!n)return
  const from=table.findIndex(row=>row.includes(n))
  const next=table.map(row=>row.slice())
  if(zone===2){
    if(from===2)return
    next[from][next[from].indexOf(n)]=0
    next[2].push(n)
    return {type:'return',next}
  }
  const target=next[zone],other=target[slot]
  if(other){
    if(group.length>1)return {type:'one'}
    if(other===n)return
    next[from][next[from].indexOf(n)]=other
    target[slot]=n
    return {type:from===2?'replace':'swap',next,other,slots:[slot]}
  }
  const slots=target.flatMap((v,k)=>v?[]:[k])
  if(slots.length<group.length)return {type:'full'}
  if(slot!==undefined)slots.unshift(...slots.splice(slots.indexOf(slot),1))
  slots.length=group.length
  if(from===2)next[2]=next[2].filter(id=>!group.includes(id))
  else next[from][next[from].indexOf(n)]=0
  slots.forEach((k,i)=>{target[k]=group[i]})
  return {type:from===zone?'shift':'add',next,slots}
}
