import {grid,sentences} from './tileGame.js'

// Each trail gives a sequence of islands. A second pass builds a parallel bridge.
function chart([title,w,...trails]){
  const paths=trails.map(s=>Array.from(s,c=>parseInt(c,36)))
  const islands=[...new Set(paths.flat())].sort((a,b)=>a-b)
  const field=grid(Array(Math.ceil((islands.at(-1)+1)/w)).fill(' '.repeat(w)))
  const edges=[]
  for(const line of field.lines){
    const points=line.filter(j=>islands.includes(j))
    points.slice(1).forEach((b,i)=>edges.push({a:points[i],b,span:line.filter(j=>j>points[i]&&j<b)}))
  }
  const edge=(u,v)=>edges.findIndex(({a,b})=>a===Math.min(u,v)&&b===Math.max(u,v))
  const target=edges.map(()=>0)
  for(const path of paths)for(let k=1;k<path.length;k++)target[edge(path[k-1],path[k])]++
  const degree=counts=>field.all.map(j=>edges.reduce((n,{a,b},i)=>n+((j===a||j===b)?counts[i]:0),0))
  return {...field,title,edges,islands,edge,degree,target,needs:degree(target),opening:'点两座岛架桥。每座岛都要连到数字那么多座桥。'}
}
const levels=[
 ['拐个弯',3,'025'],['小海湾',3,'3025'],['两岸来往',3,'025','02'],['四角相连',3,'02530'],
 ['长长的岸',4,'0137540','01'],['两边都忙',4,'04513754','37'],['南北码头',4,'0137b9840','159','9b'],['十字港',5,'27c','579','27','79'],
 ['沿岸灯火',5,'0249eca50','27c','57','9e'],['海上花环',5,'0124ecba0','16b','27c','67','24'],['绕开暗礁',6,'035bhfc60','39f','69b','03','cf'],
 ['东西海峡',6,'025bhec60','6b','25','eh','6c','02','bh'],
 ['珊瑚浅滩',6,'0245bhnki60','28ek','68ab','ab','45','6i','hn'],
 ['月牙群岛',6,'0135bhnlji60','17j','39fl','679b','fh','ij','35','7j'],
 ['风帆港口',7,'036dkrole70','3aho','79ad','eghk','6d','hk','9g','03','or'],
 ['大洋环线',7,'0246dkrpnle70','29gn','4bi','79bd','egi','02','6d','9g','ip','pn']
].map(chart)

function round(r){
  const counts=r.edges.map(()=>0),history=[]
  return {r,counts,history,optimal:r.target.reduce((a,b)=>a+b),first:null,
    get pending(){return this.first!==null},
    get degree(){return r.degree(counts)},
    get full(){const d=this.degree;return r.islands.every(j=>d[j]===r.needs[j])},
    get won(){
      if(!this.full)return false
      const seen=new Set([r.islands[0]])
      for(const j of seen)r.edges.forEach(({a,b},i)=>{
        if(counts[i]&&(j===a||j===b))seen.add(j===a?b:a)
      })
      return seen.size===r.islands.length
    },
    act(a,j){
      if(this.won||a!=='joinIsle'||!r.islands.includes(j))return false
      if(!this.pending||this.first===j){this.first=this.pending?null:j;return true}
      const i=r.edge(this.first,j)
      if(i<0)return '只能连同一横排或竖排最近的岛。'
      const e=r.edges[i]
      if(r.edges.some(({span},k)=>k!==i&&counts[k]&&span.some(p=>e.span.includes(p))))return '这条桥会和别的桥相交。'
      const d=this.degree,full=[e.a,e.b].some(p=>d[p]===r.needs[p])
      if(!counts[i]&&full)return '有一端的桥已经够了。'
      history.push([i,counts[i]])
      counts[i]=full?0:(counts[i]+1)%3
      this.first=null
      return true
    },
    undo(){
      if(this.pending)this.first=null
      else if(history.length){const [i,n]=history.pop();counts[i]=n}
    },
    guide(){
      const k=counts.findIndex((n,i)=>n>r.target[i])
      const {a,b}=r.edges[k<0?counts.findIndex((n,i)=>n<r.target[i]):k]
      return (this.first===a?[b]:this.first===b?[a]:this.pending?[this.first,a,b]:[a,b]).map(j=>['joinIsle',j])
    }}
}
export const isles={no:31,id:'isles',name:'岛屿架桥',type:'图形空间',icon:'water',art:['house','water','house'],
  levels,groups:['连起来','并排的桥','别交叉','群岛通航'],round,verb:'已用',unit:'步',
  rules:r=>sentences('把所有小岛连成一片。数字是这座岛需要的桥数，够了会打勾。',
    '依次点两座岛，只能横着或竖着连最近的岛，桥不能交叉。',
    '再连同一对可以加到两座。已经有两座桥，或一端已满，再连会拆掉。点原岛取消选择。',
    '每次架桥或拆桥算一步。用最少的步数连通全部'+r.islands.length+'座岛吧。')}
