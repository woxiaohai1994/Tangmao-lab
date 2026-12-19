// A number is a continuous limit. A list spells out the only allowed moves.
function level(count,limit,loseLast=false){
  const options=Array.isArray(limit)?limit:Array.from({length:limit},(_,i)=>i+1)
  return {count,options,loseLast}
}
export const shellGroups=[
  ['轮流拿', [2,4,5,7,8].map(n=>level(n,2))],
  ['选先后手', [8,9,11,12,14].map(n=>level(n,3))],
  ['留到最后', [level(4,2,true),level(5,2,true),level(7,2,true),level(9,3,true),level(12,3,true)]],
  ['正反对照', [level(15,4),level(15,4,true),level(16,4),level(16,4,true),level(19,4,true)]],
  ['跳着拿', [level(14,[1,3,4]),level(15,[1,3,4]),level(17,[1,3,4],true),level(19,[1,3,4],true),level(20,[1,3,4],true)]],
  ['高手挑战', [level(22,[1,3,5,6]),level(24,[1,3,5,6],true),level(27,[1,4,7,9],true),level(31,[1,4,7,9]),level(35,[1,5,8,12],true)]]
]
export const shellLevels=shellGroups.flatMap(([,levels],group)=>
  levels.map(rules=>({...rules,chooseFirst:group>0})))
export const shellCounts=shellLevels.map(l=>l.count)

// Work backwards from zero. If the last taker loses, facing an empty
// beach means the previous player has lost. Keep every winning reply.
function solve({count,options,loseLast}){
  const wins=[[]]
  for(let left=1;left<=count;left++){
    wins.push(options.filter(n=>n===left?!loseLast:n<left&&!wins[left-n].length))
  }
  return wins
}

export function shellRound(level=0){
  const rules=shellLevels[level]
  const wins=solve(rules)
  const moves=[]
  // Rotate equally strong replies by the turn within this round. Replaying
  // the same position after undo must not change the optimal score.
  function response(left,turn){
    const best=wins[left]
    const options=best.length?best:rules.options.filter(n=>n<=left)
    return options[turn%options.length]
  }
  const cache=new Map()
  function shortest(left,turn){
    if(!left)return 0
    const key=left+':'+turn
    if(cache.has(key))return cache.get(key)
    const steps=wins[left].map(n=>{
      const rest=left-n
      return rest?1+shortest(rest-response(rest,turn),turn+1):1
    })
    const result=Math.min(...steps)
    cache.set(key,result)
    return result
  }
  const optimal=wins[rules.count].length?shortest(rules.count,0):shortest(rules.count-response(rules.count,0),1)

  return {
    level,rules,moves,optimal,
    get turns(){return Math.floor((moves.length+Number(this.starter==='child'))/2)},
    starter:rules.chooseFirst?'':'child',
    get left(){return rules.count-moves.reduce((sum,n)=>sum+n,0)},
    get petTurn(){return this.starter==='pet'?moves.length%2===0:moves.length%2===1},
    get winner(){
      if(this.left)return ''
      return this.petTurn!==rules.loseLast?'child':'pet'
    },
    begin(starter){
      if(this.starter||!['child','pet'].includes(starter))return false
      this.starter=starter
      return true
    },
    take(count){
      if(!this.starter||this.petTurn||!rules.options.includes(count)||count>this.left)return false
      moves.push(count)
      return true
    },
    reply(choice=1+Math.floor(moves.length/2)){
      if(!this.petTurn||!this.left)return
      moves.push(response(this.left,choice-1))
    },
    undo(){
      if(!moves.length||(this.starter==='pet'&&moves.length===1)){
        if(rules.chooseFirst)this.starter=''
        moves.length=0
      }else moves.splice(this.petTurn?-1:-2)
    },
    rewind(index){
      if(index<0)this.starter=''
      moves.length=Math.max(0,index)
    },
    advice(){
      // An incorrect choice of starter may be the only mistake.
      const starter=wins[rules.count].length?'child':'pet'
      const opening={index:-1,starter,left:rules.count}
      if(this.starter!==starter)return opening
      let left=rules.count,decision=opening
      for(let i=0;i<=moves.length&&left;i++){
        const child=(i%2===0)===(starter==='child')
        if(child&&wins[left].length)decision={index:i,left,take:wins[left][0]}
        if(i<moves.length)left-=moves[i]
      }
      if(decision.index<0)return decision
      const keep=decision.left-decision.take
      // Show a real response for every legal move, including the forced last shell.
      const pairs=rules.options.filter(n=>n<=keep).map(n=>[n,wins[keep-n][0]||0])
      return {...decision,keep,pairs}
    }
  }
}

export function shellRule({options,loseLast}){
  const max=options.at(-1)
  const limit=max!==options.length?'只能拿 '+options.join('、')+' 个':
    max===2?'轮流拿一个或两个':'每次拿一到'+(max===3?'三':'四')+'个'
  return limit+'，拿到最后一个就'+(loseLast?'输':'赢')+'！'
}
export function openingLine(rules){
  return rules.count+'个贝壳。'+shellRule(rules)+(rules.chooseFirst?' 谁先拿？':' 你先拿。')
}

export function shellRules({count,options,chooseFirst,loseLast}){
  const amounts=options.at(-1)===options.length?'1到'+options.length:options.join('、')
  return [
    {text:'沙滩上有'+count+'个贝壳，你和伙伴轮流拿。'},
    {text:chooseFirst?'先选谁先拿，再点按钮拿贝壳。':'你先拿，点按钮选数量。'},
    {text:'每次只能拿'+amounts+'个。'},
    {text:'谁拿到最后一个贝壳，谁就'+(loseLast?'输':'赢')+'。'}
  ]
}
