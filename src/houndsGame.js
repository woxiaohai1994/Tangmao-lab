import {grid,sentences} from './tileGame.js'
const field=grid([' ... ','.....',' ... '])
const nodes=[1,2,3,5,6,7,8,9,11,12,13]
const edges=[[5,1],[5,6],[5,11],[1,2],[2,3],[1,6],[1,7],[2,7],[3,7],[3,8],[3,9],
  [6,7],[7,8],[8,9],[6,11],[7,11],[7,12],[7,13],[8,13],[9,13],[11,12],[12,13]]
const roads=nodes.reduce((out,j)=>({...out,[j]:edges.filter(e=>e.includes(j)).flat().filter(k=>k!==j)}),{})
export function hops(s){
  const choices=[]
  for(const j of s.rabbit?[s.hare]:s.dogs)for(const k of roads[j]){
    if(k===s.hare||s.dogs.includes(k)||!s.rabbit&&field.x(k)<field.x(j))continue
    choices.push([j,k])
  }
  return choices
}
export function jump(s,[a,b]){
  if(s.rabbit)return {...s,hare:b,rabbit:false}
  return {...s,dogs:s.dogs.map(j=>j===a?b:j),rabbit:true,stall:field.x(a)===field.x(b)?s.stall+1:0}
}
export function winner(s,limit){
  if(s.dogs.every(j=>field.x(j)>field.x(s.hare))||s.stall>=limit)return 'hare'
  if(!hops(s).length)return s.rabbit?'dogs':'hare'
  return null
}
// A forward step increases the total file of all hounds. Otherwise
// their stall count grows, so minimax cannot encounter a cycle.
export function chaseSolver(limit){
  const memo=new Map()
  function solve(s){
    const id=[s.hare,...[...s.dogs].sort((a,b)=>a-b),s.stall,+s.rabbit].join()
    if(memo.has(id))return memo.get(id)
    const end=winner(s,limit)
    if(end)return {hare:end==='hare',depth:0}
    let best
    for(const move of hops(s)){
      const {hare,depth}=solve(jump(s,move))
      const win=hare===s.rabbit
      if(!best||win&&!best.win||win===best.win&&(win?depth+1<best.depth:depth+1>best.depth))
        best={hare,depth:depth+1,win,move}
    }
    memo.set(id,best)
    return best
  }
  return solve
}
const levels=[
 ['钻空子','723c',true],['拐个弯','7126',true],['穿过路口','d126',true],['耐心等候','923c',true],
 ['堵住出口','2136'],['守路口','813d'],['前后包围','912d'],['围住角落','312d'],
 ['守住中间','812d'],['等待机会','927d',true],['不要后退','9126'],['穿过防线','9137',true],
 ['围追','8125'],['钻出重围','835d',true],['桥头列阵','c125'],['漫长追逐','918c',true]
].map(([title,code,rabbit=false],i)=>{
  const [hare,...dogs]=Array.from(code,c=>parseInt(c,16))
  return {...field,title,edges,nodes,start:{hare,dogs,rabbit,stall:0},limit:i<12?3:i<15?6:10,
    opening:rabbit?'你是兔子，往左跑到三只猎犬后面。':'你管猎犬。点一只，再点空位，堵住兔子。'}
})
function round(r){
  const history=[],solve=chaseSolver(r.limit)
  return {r,history,first:null,optimal:Math.ceil(solve(r.start).depth/2),
    get pending(){return this.first!==null},
    get state(){return history.at(-1)?.s??r.start},
    get end(){return winner(this.state,r.limit)},
    get won(){return !!this.end&&(this.end==='hare')===r.start.rabbit},
    get failed(){return !!this.end&&!this.won},
    act(a,j){
      const s=this.state
      if(a!=='houndPoint'||!nodes.includes(j)||this.end)return false
      if(!s.rabbit&&s.dogs.includes(j)){this.first=this.first===j?null:j;return true}
      if(!s.rabbit&&!this.pending)return '先点一只猎犬。'
      const from=s.rabbit?s.hare:this.first
      const step=hops(s).find(([u,v])=>u===from&&v===j)
      if(!step)return s.rabbit?'兔子只能沿线跳到相邻空点。':'猎犬只能沿线向右或上下走到空点。'
      this.first=null
      const next=jump(s,step),reply=solve(next).move
      history.push({s:reply?jump(next,reply):next,reply})
      return true
    },
    undo(){if(this.pending)this.first=null;else history.pop()},
    back(){do{this.undo()}while(history.length&&!solve(this.state).win)},
    guide(){
      const best=solve(this.state)
      if(!best.win)return [['sgUndo']]
      const [a,b]=best.move
      return (this.state.rabbit||a===this.first?[b]:[a,b]).map(j=>['houndPoint',j])
    }}
}
export const hounds={no:46,id:'hounds',name:'兔子与猎犬',type:'策略博弈',icon:'bunny',art:['bunny','dog','dog'],
  levels,groups:['兔子突围','猎犬围堵','来回周旋','攻防互换'],round,verb:'已用',unit:'步',
  rules:r=>sentences(r.start.rabbit?'你是兔子，直接点相邻的空点。':'你管三只猎犬，先点一只，再点相邻空点。点原处取消选择。',
    '你先走，双方轮流沿线走一步。兔子可以朝任意方向走。猎犬只能向右或上下走。',
    '兔子跑到所有猎犬左边，或者猎犬连续上下走'+r.limit+'次，兔子就赢。猎犬没路走也算兔子赢。堵住兔子的去路，猎犬就赢。',
    '对手会尽力赢，赢不了就拖长。只数自己的步数，输了可以退回关键一步。')}
