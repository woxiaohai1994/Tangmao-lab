export const juiceGroups=['学倒果汁','巧用小坛','三坛都有果汁','限步挑战']
function level(title,caps,goal,initial=[caps[0],0,0],limit=0){
  return {title,caps,goal,initial,limit}
}
export const juiceLevels=[
  level('分一半',[2,1,1],[1,1,0]),
  level('借小坛',[4,3,2],[2,2,0]),
  level('留一杯',[4,3,1],[1,2,1]),
  level('两杯一份',[4,3,1],[2,2,0]),

  level('分成三份',[6,5,2],[2,2,2]),
  level('两边一样',[8,6,3],[3,2,3]),
  level('留下两杯',[7,6,4],[2,5,0]),
  level('经典平分',[8,5,3],[4,4,0]),

  level('换个分法',[8,5,3],[2,5,1],[4,2,2]),
  level('两边各一',[9,7,4],[1,7,1],[3,3,3]),
  level('各分六杯',[12,7,5],[6,6,0],[7,3,2]),
  level('腾空小坛',[11,8,5],[7,4,0],[6,3,2]),

  level('精打细算',[11,8,5],[2,4,5],[6,3,2],10),
  level('留出一杯',[16,9,7],[1,8,7],[9,4,3],9),
  level('十步正好',[16,11,6],[7,3,6],[10,5,1],10),
  level('最后平分',[20,11,9],[10,10,0],[11,7,2],14)
]
export const positions=['左边','中间','右边']
export function juiceRules({goal,limit}){
  const steps=[
    {text:'先点有果汁的坛子，再点要接果汁的坛子。',target:'jars'},
    {text:'倒空了，或者接满了，才会停下来。'},
    {text:'星星是目标。'+goal.map((n,j)=>positions[j]+(n?n+'杯':'留空')).join('，')+'。',target:'goals'}
  ]
  if(limit)steps.push({text:'一共只能倒'+limit+'次。',target:'count'})
  return steps
}

export function pour(caps,state,from,to){
  if(from===to)return null
  const amount=Math.min(state[from],caps[to]-state[to])
  if(!(amount>0))return null
  const next=state.slice()
  next[from]-=amount
  next[to]+=amount
  return next
}

const matches=(state,goal)=>state.every((n,j)=>n===goal[j])
// Moves are directed. Find a shortest continuation from the actual glasses,
// retaining only the first move so a hint never plays through the puzzle.
export function juiceHint({caps,goal},state){
  const queue=[{state,steps:0}],seen=new Set([state.join()])
  for(const node of queue){
    if(matches(node.state,goal))return node
    for(let from=0;from<3;from++)for(let to=0;to<3;to++){
      const next=pour(caps,node.state,from,to)
      if(!next||seen.has(next.join()))continue
      seen.add(next.join())
      queue.push({state:next,steps:node.steps+1,move:node.move||[from,to]})
    }
  }
  return null
}

export function juiceRound(index){
  const rules=juiceLevels[index]
  const history=[rules.initial]
  const current=()=>history.at(-1)
  const turns=()=>history.length-1
  const won=()=>matches(current(),rules.goal)
  const spent=()=>!!rules.limit&&turns()>=rules.limit&&!won()
  return {rules,optimal:juiceHint(rules,rules.initial).steps,current,turns,won,spent,
    move(from,to){
      if(won()||spent())return false
      const next=pour(rules.caps,current(),from,to)
      if(!next)return false
      history.push(next)
      return true
    },
    undo(n=1){history.length=Math.max(1,history.length-n)},
    guide(){
      for(let j=turns();j>=0;j--){
        const hint=juiceHint(rules,history[j])
        if(hint&&(!rules.limit||j+hint.steps<=rules.limit))return {rewind:turns()-j,...hint}
      }
    }
  }
}

export function juiceOpening(index){
  if(index===0)return '先点左边的大坛子。'
  if(index===1)return '把果汁分成两半，让它们对准星星。'
  if(index===2)return '中间的坛子能装三杯，怎么留下两杯呢？'
  if(index===4)return '把果汁分成一样多的三份。'
  if(index===7)return '八杯果汁，左边和中间各分四杯。'
  if(index===8)return '这次三个坛子里都有果汁，先倒哪一个？'
  if(index===15)return '十四次内，把二十杯果汁平分成两份。'
  const {limit}=juiceLevels[index]
  return limit?'最多倒'+limit+'次，让果汁对准星星。':'让每个坛子里的果汁都对准星星。'
}
