import {grid,sentences} from './tileGame.js'

// The shoreline is the symmetric difference of the painted cells' borders.
function coastMap([title,art,omit=[]]){
  const rows=art.split('/'),r=grid(Array(rows.length+1).fill(' '.repeat(rows[0].length+1)))
  const faces=[],edges=[],solution=new Set()
  const key=(a,b)=>Math.min(a,b)*r.all.length+Math.max(a,b)
  const index=new Map()
  for(const j of r.all)for(const k of r.near[j])if(j<k){
    index.set(key(j,k),edges.length)
    edges.push([j,k])
  }
  const edge=(a,b)=>index.get(key(a,b))
  for(const j of r.all)if(r.x(j)<r.w-1&&r.y(j)<r.h-1){
    const sides=[edge(j,j+1),edge(j,j+r.w),edge(j+1,j+1+r.w),edge(j+r.w,j+r.w+1)]
    if(rows[r.y(j)][r.x(j)]==='#')for(const e of sides)if(!solution.delete(e))solution.add(e)
    faces.push({j,sides})
  }
  faces.forEach((f,k)=>{if(!omit.includes(k))f.n=f.sides.filter(e=>solution.has(e)).length})
  return {...r,title,faces,edges,edge,solution,opening:'点两个相邻的点画线，按数字围成一个圈。'}
}
const levels=[
 ['围一格','#.'],['长方形','.##'],['转个角','##/#.'],['小沙滩','#../###'],
 ['海港','###/#.#'],['台阶','.###/##..'],['小码头','..#./####/.##.'],['避风湾','##../.#../.###'],
 ['栈道','..##/####/#...',[1,5,10]],['海鸟','..#../#####/#...#',[0,6,8,12]],
 ['长堤','###../..###/.##..',[1,3,5,7,12]],['半月湾','####./#..##/##...',[2,5,7,9,12]],
 ['双礁石','#..##./####../..####',[1,2,5,8,9,12]],['潮汐线','##.###/.###.#/##...#',[0,3,4,7,10,13,16]],
 ['海风走廊','#.##..#/#######/..#..##',[1,4,6,9,11,16]],['大海湾','##.####/.###..#/##...##',[0,2,4,6,8,10,12,16,19]]
].map(coastMap)
export function isLoop(r,on){
  if(!on.size)return false
  const adjacent=r.all.map(()=>[])
  for(const k of on){
    const [a,b]=r.edges[k]
    adjacent[a].push(b);adjacent[b].push(a)
  }
  if(adjacent.some(a=>a.length!==0&&a.length!==2))return false
  const seen=new Set([adjacent.findIndex(a=>a.length)])
  for(const j of seen)for(const k of adjacent[j])seen.add(k)
  return seen.size===on.size
}
function round(r){
  const history=[],on=new Set()
  function toggle(k){if(!on.delete(k))on.add(k)}
  return {r,history,on,first:null,optimal:r.solution.size,
    get pending(){return this.first!==null},
    count(f){return f.sides.filter(k=>on.has(k)).length},
    get fits(){return r.faces.every(f=>f.n===undefined||this.count(f)===f.n)},
    get won(){return this.fits&&isLoop(r,on)},
    act(a,j){
      if(a!=='coastDot'||!r.all.includes(j)||this.won)return false
      if(!this.pending||j===this.first){this.first=this.pending?null:j;return true}
      const k=r.edge(this.first,j)
      if(k===undefined)return '请点横着或竖着紧挨的两个点。'
      if(!on.has(k)){
        if(r.edges[k].some(v=>[...on].filter(e=>r.edges[e].includes(v)).length>=2))return '一个点最多接两条线。'
        if(r.faces.some(f=>f.sides.includes(k)&&this.count(f)===f.n))return '旁边的数字已经够了。'
      }
      history.push(k);toggle(k);this.first=null;return true
    },
    undo(){if(this.pending)this.first=null;else if(history.length)toggle(history.pop())},
    guide(){
      const k=[...on].find(e=>!r.solution.has(e))??[...r.solution].find(e=>!on.has(e))
      const [a,b]=r.edges[k]
      return (this.first===a?[b]:this.first===b?[a]:this.pending?[this.first,a,b]:[a,b]).map(j=>['coastDot',j])
    }}
}
export const coast={no:34,id:'coast',name:'海岸画圈',type:'图形空间',icon:'shell',art:['water','shell','crab'],
  levels,groups:['画一圈','转弯','空白海面','曲折海岸'],round,verb:'已用',unit:'步',
  rules:r=>sentences('点相邻两个点画横线或竖线。同一条线再画一次会擦掉。点原来的点取消选择。',
    '每个数字是这一格四周要画的线数。够了会打勾。',r.faces.some(f=>f.n===undefined)&&'空白格的线数不限。',
    '所有线要连成一个圈，不能分叉或交叉。画线、擦线各算一步，步数越少越好。')}
