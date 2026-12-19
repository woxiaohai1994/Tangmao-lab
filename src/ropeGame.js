// Time is measured in minutes. With at most four ropes all divisions are
// by two, so these small dyadic fractions are exactly representable.
const rows=[
  ['慢慢亮',[60],60],['快一倍',[60],30],['两条藤',[20,30],15],['先后点亮',[20,30],50],
  ['等待时机',[60,60],90],['四十五分',[60,60],45],['长短不同',[30,60],37.5],['多想一步',[40,60],50],
  ['第三条藤',[20,40,60],35],['藤间接力',[20,40,60],55],['接力点亮',[60,60,60],52.5],['同时出发',[30,40,60],47.5],
  ['星光长廊',[20,40,60,80],67.5],['潮汐时钟',[16,32,48,64],43],['海边夜色',[24,40,56,72],57],['最后一束',[60,60,60,60],56.25]
]
const levels=rows.map(([title,minutes,target])=>({title,minutes,target,opening:`要量出${target}分钟，点亮哪些藤的端头？`}))
const rules=r=>[
  `要刚好量出${r.target}分钟。藤上的数字是从一端亮到另一端的时间。`,
  '光走得忽快忽慢，两头一起亮，所需时间减半。',
  '点藤的端头，再点快进，时间会走到下一条藤用完。',
  '这时才能再点新的端头。用最少的亮点完成挑战。'
].map(text=>({text}))
const speed=m=>(m&1)+(m>>1)
function tick(state){
  const {time,ropes}=state
  const wait=Math.min(...ropes.map(([left,mask])=>left&&mask?left/speed(mask):Infinity))
  if(!Number.isFinite(wait))return
  return {time:time+wait,ropes:ropes.map(([left,mask])=>[left-wait*speed(mask),mask]).map(([left,mask])=>[left,left?mask:0])}
}
function ignite(state,j){
  const k=Math.floor(j/2),end=1<<(j%2)
  if(!Number.isInteger(j)||!state.ropes[k]?.[0]||state.ropes[k][1]&end)return
  return {time:state.time,ropes:state.ropes.map(([left,mask],i)=>[left,i===k?mask|end:mask])}
}
export function ropeRound(r){
  const start={time:0,ropes:r.minutes.map(n=>[n,0])}
  const history=[],cache=new Map()
  function solve(state){
    if(state.time===r.target)return {cost:0}
    if(state.time>r.target)return {cost:Infinity}
    const key=state.time+':'+state.ropes.map(([l,m])=>l+'/'+speed(m)).join(',')
    if(cache.has(key))return cache.get(key)
    const next=tick(state)
    let best={cost:next?solve(next).cost:Infinity}
    for(let k=0;k<state.ropes.length;k++){
      const [left,mask]=state.ropes[k]
      if(!left||mask===3)continue
      const child=ignite(state,k*2+Number(mask===1))
      const cost=1+solve(child).cost
      if(cost<best.cost)best={cost,k}
    }
    cache.set(key,best)
    return best
  }
  return {
    r,history,optimal:solve(start).cost,
    get state(){return history.at(-1)?.state??start},
    get used(){return history.filter(t=>t.act==='ignite').length},
    get won(){return this.state.time===r.target},
    get stuck(){return !Number.isFinite(solve(this.state).cost)},
    get failed(){return history.at(-1)?.act==='advance'&&this.stuck},
    get running(){return this.state.ropes.some(([,mask])=>mask)},
    guide(){
      const {k}=solve(this.state)
      return k===undefined?[['advance']]:[['ignite',k*2+Number(this.state.ropes[k][1]===1)]]
    },
    act(act,n){
      if(this.won||this.failed)return false
      if(act==='rewind'&&this.stuck){this.back();return true}
      const state=act==='advance'?tick(this.state):act==='ignite'?ignite(this.state,n):null
      if(!state)return false
      history.push({act,state})
      return true
    },
    undo(){history.pop()},
    back(){while(history.length&&this.stuck)this.undo()}
  }
}
export const vines={no:8,id:'vines',name:'双绳计时',icon:'star',art:['star','moon','star'],type:'观察推理',
  levels,groups:['认识光藤','两条接力','三藤计时','四藤挑战'],verb:'点亮',rules,round:ropeRound}
