// One permutation per deal. The next player receives the same closed boxes.
const levels=[
 ['两只盒子','12'],['第一条线','2134'],['跟着走','4321'],['换个起点','3412'],
 ['三个一圈','231564'],['回到起点','614532'],['分成小队','326541'],['四步机会','24136785'],
 ['两段接力','41238567'],['沿线绕行','56237418'],['八人挑战','31427586'],['最后一盒','21865743']
].map(([title,line],j)=>({
  title,boxes:Array.from(line,x=>Number(x)-1),n:line.length,players:j<2?1:j<4?2:j<8?3:line.length,
  opening:'先开自己的号码。没找到，就跟着盒里的号码走。'
}))
// Explicit cycle lengths for reproducible large demonstrations, including
// both successes and failures, not an estimate of the chance of success.
for(const [title,lengths] of [
  ['一圈太长',[2,5,1]],['分开寻找',[4,4,2]],['长短不一',[7,3,11,5,14]],['百人接力',[1,9,14,51,6,19]]
]){
  const n=lengths.reduce((x,y)=>x+y),boxes=[],ids=Array.from({length:n},(_,j)=>j)
  let seed=811+n
  for(const count of lengths){
    const cycle=Array.from({length:count},()=>{seed=seed*16807%2147483647;return ids.splice(seed%ids.length,1)[0]})
    cycle.forEach((h,j)=>boxes[h]=cycle[(j+1)%count])
  }
  levels.push({title,n,boxes,analyze:true,opening:'看每一圈有多少人。全队有几人能找到自己的号？'})
}
export function loops(boxes){
  const seen=new Set(),cycles=[]
  for(let j=0;j<boxes.length;j++){
    if(seen.has(j))continue
    const path=[]
    for(let h=j;!seen.has(h);h=boxes[h]){seen.add(h);path.push(h)}
    cycles.push(path)
  }
  return cycles
}
const rules=r=>[
  `${r.n}只盒子，每个号码只出现一次。每人最多开${r.n/2}只，找自己的号码。`,
  '先开和自己同号的盒子。没找到，就打开纸条上那个号码的盒子。',
  '换人前把盒子盖好，里面不变。伙伴们不能传递消息。',
  ...(r.analyze?[
    '这里展示了每一圈的人数。点开一圈可以看实际路线，按这种方法算有几人能成功。',
    '答错可以重试。答完再看同一批洗牌里两种方法的结果。'
  ]:[`这关让前${r.players}位依次练习，按约定走完全程。每开一盒算一步，越少越好。`])
].map(text=>({text}))

// Compare both policies on exactly the same seeded sample. A losing team
// can stop immediately, as later players cannot rescue it.
export function experiment(n,trials=200){
  let seed=3517+n,chain=0,random=0
  const draw=m=>{seed=seed*16807%2147483647;return Math.floor(seed/2147483647*m)}
  for(let j=0;j<trials;j++){
    const boxes=Array.from({length:n},(_,i)=>i)
    for(let i=n-1;i>0;i--){const k=draw(i+1);[boxes[k],boxes[i]]=[boxes[i],boxes[k]]}
    if(loops(boxes).every(c=>c.length<=n/2))chain++
    // Under a uniform random subset of half the boxes, each player's
    // independent chance of opening the box containing their own slip is 1/2.
    if(boxes.every(()=>draw(2)===0))random++
  }
  return {chain,random,trials}
}
function round(r){
  const history=[],cycles=loops(r.boxes)
  if(r.analyze){
    const success=cycles.filter(c=>c.length<=r.n/2).flat().length
    const options=[...new Set([0,r.n,success,r.n/2,r.n-cycles.length])].sort((a,b)=>a-b).slice(0,5)
    let misses=0
    return {
      r,history,cycles,options,expanded:null,optimal:1,
      get used(){return misses+history.length},
      get won(){return history[0]===success},
      get failed(){return !!history.length&&!this.won},
      act(a,j){
        if(history.length||!Number.isInteger(j))return false
        if(a==='seeLoop'&&cycles[j]){this.expanded=this.expanded===j?null:j;return true}
        if(a!=='relayAnswer'||!options.includes(j))return false
        history.push(j);return true
      },
      undo(){history.pop()},
      back(){if(this.failed){this.undo();misses++}},
      guide(){return [['relayAnswer',success]]}
    }
  }
  const lengths=Array.from({length:r.players},(_,j)=>cycles.find(c=>c.includes(j)).length)
  if(lengths.some(n=>n>r.n/2))throw Error(r.title+' exceeds allowance')
  const initial={who:0,path:[]}
  let misses=0
  return {
    r,history,optimal:lengths.reduce((x,y)=>x+y),
    get used(){return history.length+misses},
    get state(){return history.at(-1)??initial},
    get won(){return this.state.who===r.players},
    get failed(){return this.state.error!==undefined},
    get next(){const {who,path}=this.state;return path.length?r.boxes[path.at(-1)]:who},
    act(a,j){
      if(a!=='openRelay'||!Number.isInteger(j)||r.boxes[j]===undefined||this.failed||this.won)return false
      const {who,path}=this.state
      if(path.includes(j))return false
      if(j!==this.next)history.push({who,path,error:j})
      else if(r.boxes[j]===who)history.push({who:who+1,path:[],last:[...path,j]})
      else history.push({who,path:[...path,j]})
      return true
    },
    undo(){history.pop()},
    back(){if(this.failed){this.undo();misses++}},
    guide(){return [['openRelay',this.next]]}
  }
}
export const relay={id:'boxRelay',no:29,name:'编号盒子接力',icon:'math',art:['math','star','math'],type:'语言逻辑',
  levels,rules,round,verb:'已用',unit:'步',groups:['跟号码走','接力寻找','整队过关','预测结果']}
