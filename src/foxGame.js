export const foxGroups=['初识狐狸','沿路找','限次追踪','岔路挑战']

// The main trail runs left to right. A spur adds two connected dens above
// its junction. Both the drawing and the search use these same edges.
function level(title,length,{start,from,spurs=[],limit=0}={}){
  const holes=Array.from({length},(_,x)=>({x,y:0,near:[]}))
  function connect(a,b){
    holes[a].near.push(b)
    holes[b].near.push(a)
  }
  for(let j=1;j<length;j++)connect(j-1,j)
  for(const x of spurs){
    const n=holes.length
    holes.push({x,y:1,near:[]},{x,y:2,near:[]})
    connect(x,n)
    connect(n,n+1)
  }
  const initial=from?holes[from-1].near.slice():start?start.map(n=>n-1):holes.map((_,j)=>j)
  return {title,length,holes,initial,from,limit}
}
export const foxLevels=[
  level('昨晚走一步',3,{from:1}),
  level('两头躲',3,{start:[1,3]}),
  level('三个洞',3),
  level('多一个洞',4,{start:[1,2,3]}),
  level('左右都是',4),
  level('隔洞找',5,{start:[1,3,5]}),
  level('经典五洞',5),
  level('六洞长路',6),
  level('记住五洞',5,{limit:9}),
  level('六洞追踪',6,{limit:10}),
  level('七洞追踪',7,{limit:11}),
  level('八洞追踪',8,{limit:12}),
  level('第一条岔路',5,{spurs:[2],limit:14}),
  level('长短路',6,{spurs:[2],limit:14}),
  level('双岔路',6,{spurs:[2,3],limit:18}),
  level('森林尽头',8,{spurs:[2,5],limit:20})
]

function startingClue({initial,holes,from}){
  if(from)return '昨晚，狐狸从'+from+'号洞走了一步。'
  if(initial.length===holes.length)return ''
  return '一开始，狐狸只可能在'+initial.map(j=>j+1).join('、')+'号洞。'
}

export function foxOpening(j){
  if(j===0)return startingClue(foxLevels[j])+'今天它在哪个洞？'
  if(j===2)return '每天查一个洞，狐狸每晚必须走一步。'
  if(j===6)return '五个洞，怎样查才一定能找到狐狸？'
  const rules=foxLevels[j]
  if(rules.holes.length>rules.length)return '遇到岔路，狐狸也能沿小路上下走。'
  return startingClue(rules)||'狐狸每晚都要走到旁边的洞。先查哪里？'
}
export function foxRules(rules){
  const {limit,holes,length,from}=rules
  const opening=startingClue(rules)
  const steps=[
    {text:'每天早上，你只能查一个洞。'},
    {text:'狐狸每晚必须沿小路走到相邻的洞。',target:'trail'}
  ]
  if(opening)steps.push({text:opening,target:'trail'})
  if(from)steps.push({text:'想一想，今天早上它会在哪个洞？'})
  else{
    if(holes.length>length)steps.push({text:'遇到岔路可以拐弯，每晚只走一步。',target:'trail'})
    steps.push({text:'不管狐狸怎么走，都要能找到它。'})
  }
  steps.push({text:'点提示，脚印会标出狐狸可能藏身的洞。'})
  if(limit)steps.push({text:'这一关最多查'+limit+'次。',target:'count'})
  return steps
}

function morning({holes},possible,check){
  const next=new Set()
  for(const j of possible)if(j!==check)for(const k of holes[j].near)next.add(k)
  return [...next].sort((a,b)=>a-b)
}

// A state describes every escape still possible, not one randomly chosen fox.
export function foxHint(rules,initial){
  const queue=[{possible:initial,days:0}],seen=new Set([initial.join()])
  for(const {possible,days,first} of queue){
    if(!possible.length)return {days,first}
    // Checking a guaranteed empty den can only leave more escape routes.
    for(const check of possible){
      const next=morning(rules,possible,check)
      if(seen.has(next.join()))continue
      seen.add(next.join())
      queue.push({possible:next,days:days+1,first:first??check})
    }
  }
}

export function foxRound(index){
  const rules=foxLevels[index],{holes,initial,limit}=rules
  const optimal=foxHint(rules,initial).days
  const checks=[],history=[initial]
  const current=()=>history.at(-1)
  const won=()=>!current().length
  const spent=()=>!!limit&&checks.length>=limit&&!won()
  function check(j){
    if(won()||spent()||!Number.isInteger(j)||!holes[j])return false
    history.push(morning(rules,current(),j))
    checks.push(j)
    return true
  }
  function undo(n=1){
    checks.splice(-n)
    history.length=checks.length+1
  }
  function guide(){
    for(let j=checks.length;j>=0;j--){
      const hint=foxHint(rules,history[j])
      if(!limit||hint.days+j<=limit)return {...hint,rewind:checks.length-j}
    }
  }
  // Reconstruct one continuous escape, working back from the final morning.
  function escape(){
    if(won())return []
    let next=current()[0]
    const path=[]
    for(let t=checks.length-1;t>=0;t--){
      next=history[t].find(j=>j!==checks[t]&&holes[next].near.includes(j))
      path.unshift(next)
    }
    return path
  }
  return {rules,optimal,current,checks,won,spent,check,undo,guide,escape}
}
