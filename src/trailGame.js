import {grid,sentences} from './tileGame.js'

function setup([title,w,code,repair]){
  const route=Array.from(code,c=>parseInt(c,36))
  const nodes=[...new Set(route)]
  const f=grid(Array(Math.floor(Math.max(...nodes)/w)+1).fill(' '.repeat(w)))
  const edges=route.slice(1).map((b,j)=>[route[j],b])
  const missing=repair===undefined?null:edges.splice(repair,1)[0]
  return {...f,title,edges,nodes,missing,opening:missing?'先点两个路口补一座桥，再一笔走完。':'点起点，再点下个路口。每座桥只走一次。'}
}
const levels=[
 ['选一头',3,'025'],['小弯路',3,'3025'],['回到起点',3,'02530'],['小尾巴',3,'530258'],
 ['双三角',3,'4014584'],['登上屋顶',3,'3158735'],['两个圈',3,'410345874'],['过小镇',3,'0143058742'],
 ['邮差的路',4,'015405937b'],['三角港',4,'045137b9850'],['海上邮局',4,'015489b73579'],['远行',4,'0137b984051795'],
 ['少了一座',3,'530258',1],['河边修桥',3,'0143058742',2],['两岸相通',4,'045137b98501',4],['送完所有信',4,'0137b984051795',4]
].map(setup)
const matches=(e,j,k)=>j!==k&&e.includes(j)&&e.includes(k)
export function walkable(edges,start){
  if(!edges.length)return true
  const odd=new Set()
  for(const e of edges)for(const v of e)if(!odd.delete(v))odd.add(v)
  if(odd.size>2||odd.size===2&&start!=null&&!odd.has(start))return false
  const seen=new Set([start??edges[0][0]])
  for(const j of seen)for(const e of edges)if(e.includes(j))for(const k of e)seen.add(k)
  return edges.every(([j])=>seen.has(j))
}
function round(r){
  const history=[]
  return {r,history,optimal:r.edges.length+(r.missing?2:0),first:null,
    get pending(){return this.first!==null},
    get fixing(){return !!r.missing&&!history.length},
    get extra(){return r.missing&&history[0]},
    get edges(){return this.extra?[...r.edges,this.extra]:r.edges},
    get route(){return history.slice(r.missing?1:0)},
    get current(){return this.route.at(-1)},
    get left(){
      const path=this.route
      return this.edges.filter(e=>!path.some((v,k)=>k>0&&matches(e,path[k-1],v)))
    },
    get started(){return history.length>0},
    get used(){return Math.max(0,this.route.length-1)+(this.extra?1:0)},
    get won(){return !this.left.length},
    get failed(){return !this.fixing&&!this.won&&this.current!=null&&!this.left.some(e=>e.includes(this.current))},
    act(a,j){
      if(this.won||this.failed||a!=='roadPoint'||!r.nodes.includes(j))return false
      if(this.fixing){
        if(!this.pending||j===this.first){this.first=this.pending?null:j;return true}
        if(r.edges.some(e=>matches(e,j,this.first)))return '这两个路口已经有桥了。'
        const dx=k=>r.x(k)-r.x(j),dy=k=>r.y(k)-r.y(j),u=this.first
        if(r.nodes.some(k=>k!==j&&k!==u&&dx(k)*dy(u)===dy(k)*dx(u)&&
          dx(k)*(dx(k)-dx(u))<=0&&dy(k)*(dy(k)-dy(u))<=0))return '桥不能穿过中间的路口。'
        const extra=[u,j]
        if(!walkable([...r.edges,extra]))return '这样补完仍有太多单数路口。换个位置试试。'
        history.push(extra);this.first=null;return true
      }
      if(this.current!=null&&!this.left.some(e=>matches(e,this.current,j)))return '要走相连的实线桥。'
      history.push(j);return true
    },
    undo(){if(this.pending)this.first=null;else history.pop()},
    back(){do{this.undo()}while(this.current!=null&&!walkable(this.left,this.current))},
    guide(){
      if(this.fixing){
        const [a,b]=r.missing
        return (this.first===a?[b]:this.first===b?[a]:this.pending?[this.first,a,b]:[a,b]).map(k=>['roadPoint',k])
      }
      const now=this.current,left=this.left
      if(now==null)return [['roadPoint',r.nodes.find(k=>walkable(left,k))]]
      const e=left.find(e=>e.includes(now)&&walkable(left.filter(q=>q!==e),e.find(v=>v!==now)))
      return e?[['roadPoint',e.find(k=>k!==now)]]:[['sgUndo']]
    }}
}
export const trail={no:39,id:'eulerRoad',name:'一笔走遍桥梁',type:'路线规划',icon:'paw',art:['paw','water','paw'],
  levels,groups:['选起点','再回路口','邮差送信','补一座桥'],round,verb:'已用',unit:'步',
  rules:r=>sentences(r.missing&&'先点两个还没有桥的路口补一座桥。补完要能一笔走通，点原点取消。补桥算一步。',
    '自己选起点。依次点相连的路口，每次走一座实线桥。走过的桥变虚线，不能再走。路口可以回来，桥交叉处没有圆点就不能换路。',
    '走完全部桥就过关。不用回起点。每过一桥算一步。走不通可以退回关键一步。')}
