// Each turn all cats choose their stops before the crab responds.
const maps={
  line:n=>({xy:Array.from({length:n},(_,j)=>[j/(n-1),.5]),links:[Array.from({length:n},(_,j)=>j)]}),
  fork:{xy:[[0,.5],[.23,.5],[.46,.5],[.65,0],[.65,1],[1,0],[1,1]],links:[[0,1,2,3,5],[2,4,6]]},
  tree:{xy:[[0,.5],[.18,.5],[.4,.5],[.4,0],[.4,1],[.6,.5],[.78,.5],[.78,0],[.78,1],[1,.5]],links:[[0,1,2,5,6,9],[3,2,4],[7,6,8]]},
  loop:{xy:[[0,.5],[.2,0],[.5,0],[.8,0],[1,.5],[.8,1],[.5,1],[.2,1]],links:[[0,1,2,3,4,5,6,7,0]]},
  park:{xy:[[0,.5],[.2,0],[.4,0],[.6,0],[.8,0],[1,.5],[.8,1],[.6,1],[.4,1],[.2,1],[.5,.5]],links:[[0,1,2,3,4,5,6,7,8,9,0],[2,10,7],[3,10,8]]},
  ladder:{xy:Array.from({length:12},(_,j)=>[j%6/5,Math.floor(j/6)]),links:[[0,1,2,3,4,5],[6,7,8,9,10,11],[0,6],[2,8],[3,9],[5,11]]},
  ring:{xy:[[0,.5],[.12,0],[.31,0],[.5,0],[.69,0],[.88,0],[1,.5],[.88,1],[.69,1],[.5,1],[.31,1],[.12,1]],links:[[0,1,2,3,4,5,6,7,8,9,10,11,0]]}
}
const levels=[
  ['靠近一步',3,[0],1],['走到尽头',3,[0],2],['沿路追赶',4,[0],2],['沙滩直道',5,[4],1],
  ['岔路口','fork',[2],3],['守住出口','fork',[1],4],['小树林','tree',[0],3],['穿过树林','tree',[0],5],
  ['两头靠近',6,[0,5],3],['环形小路','loop',[0,4],2],['并肩出发','loop',[0,1],4],['合围','loop',[0,7],3],
  ['花园路口','park',[0,1],5],['两排栈桥','ladder',[0,6],11],['大环路','ring',[0,2],7],['最后一轮','ring',[0,1],6]
].map(([title,map,cats,crab],j)=>({
  title,...(typeof map==='number'?maps.line(map):maps[map]),cats,crab,timed:j>=12,
  opening:cats.length===1?'点相邻的路口，让小猫抓住螃蟹。':'先给黄猫选路口，再给小狗选路口，两边一起追。'
}))
function rules(r){
  return [r.opening,'只能沿一条线走一步，也可以点原地。碰到螃蟹就赢。',
    ...(r.cats.length===2?['小猫和小狗不能停在同一个路口。']:[]),
    '你走完后，螃蟹也走一步或停留。它会尽量晚被抓到。',
    r.timed?`最多走${round(r).limit}轮。`:'用的轮数越少越好。'].map(text=>({text}))
}
const cache=new Map()
function solve(r){
  const key=r.links.join('/')+'|'+r.cats.length
  if(cache.has(key))return cache.get(key)
  const nodes=r.xy.map((_,j)=>j),near=nodes.map(j=>[j])
  for(const path of r.links)for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i];near[a].push(b);near[b].push(a)
  }
  const teams=r.cats.length===1?nodes.map(j=>[j]):nodes.flatMap(a=>nodes.filter(b=>a!==b).map(b=>[a,b]))
  const options=new Map(teams.map(team=>[team.join(),teams.filter(move=>move.every((v,j)=>near[team[j]].includes(v)))]))
  const value=new Map(),best=new Map(),open=[]
  const id=(cats,crab)=>cats.join()+'|'+crab
  for(const team of teams)for(const crab of nodes){
    if(team.includes(crab))value.set(id(team,crab),0)
    else open.push({team,crab})
  }
  // Retrograde attractor: a move guarantees capture within t iff every
  // legal reply was already winning within t-1 (or capture is immediate).
  let depth=1
  for(;;depth++){
    const solved=[]
    for(const s of open){
      const key=id(s.team,s.crab)
      if(value.has(key))continue
      const next=options.get(s.team.join()).find(dest=>dest.includes(s.crab)||near[s.crab].every(c=>value.has(id(dest,c))))
      if(next)solved.push([key,next])
    }
    if(!solved.length)break
    for(const [key,next] of solved){value.set(key,depth);best.set(key,next)}
  }
  const data={near,distance:(a,c)=>value.get(id(a,c))??Infinity,plan:(a,c)=>best.get(id(a,c))}
  cache.set(key,data)
  return data
}
function round(r){
  const {near,distance,plan}=solve(r)
  const history=[],optimal=distance(r.cats,r.crab),limit=r.timed?optimal:0
  let draft=[]
  return {
    r,history,optimal,limit,
    get state(){return history.at(-1)??r},
    get draft(){return draft},
    get pending(){return !!draft.length},
    get won(){return this.state.cats.includes(this.state.crab)},
    get failed(){return !this.won&&!!limit&&history.length>=limit},
    get late(){const {cats,crab}=this.state;return !!limit&&history.length+distance(cats,crab)>limit},
    act(act,n){
      if(this.failed||this.won)return false
      if(act==='rewind'&&this.late){this.back();return true}
      if(act!=='pursue'||!Number.isInteger(n)||!r.xy[n])return false
      const {cats,crab}=this.state
      if(!near[cats[draft.length]].includes(n))return '只能沿线走一步，或留在原地。'
      if(draft.includes(n))return '这里已经有伙伴要来了。'
      draft.push(n)
      if(draft.length<cats.length)return true
      const next=draft
      draft=[]
      const reply=next.includes(crab)?crab:near[crab].reduce((a,b)=>distance(next,a)>=distance(next,b)?a:b)
      history.push({cats:next,crab:reply})
      return true
    },
    undo(){if(draft.length)draft.pop();else history.pop()},
    back(){draft=[];while(this.late)history.pop()},
    guide(){
      const {cats,crab}=this.state
      const dest=plan(cats,crab)
      if(draft.length&&dest[0]!==draft[0])return [['sgUndo']]
      return dest.slice(draft.length).map(h=>['pursue',h])
    }
  }
}
export const chase={no:20,id:'chase',name:'路网追捕',type:'路线规划',icon:'crab',art:['cat','crab','dog'],
  groups:['沿线追','看岔路','两人合作','限轮挑战'],rules,round,levels,verb:'已走',unit:'轮'}
