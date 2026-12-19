const boxes=[
  ['苹果草莓','AA BB AB'],['换个位置','AB AA BB'],['水果铺','CC AC AA'],['第三种果','BC BB CC'],
  ['新来一箱','AA BB CC AB'],['左右邻居','AC CC AA BB'],['混合两箱','AA AB BC CC'],['水果拼盘','AC BB BC AA'],
  ['五个标签','AA BB CC AB BC'],['找到苹果','AB CC AC BB AA'],['两两搭配','BB AC AA BC AB'],['没有纯果','AB AC BC AD BD'],
  ['六箱水果','AA BB CC AB AC BC'],['果园丰收','AA BB CD AB AC BD'],['换位思考','CD AD BD AC AB BC'],['码头出货','AA BD AB CC CD BC']
]
const seeds=[0,1,1,0,5,7,12,2,10,21,20,13,111,9,210,23]
const levels=boxes.map(([title,list],j)=>({title,labels:list.split(' '),seed:seeds[j],
  opening:'标签全贴错了。点箱子摸一个水果，先摸哪箱？'}))
const rules=r=>[
  `${r.labels.length}箱水果的标签全错了，每种标签刚好用一次。`,
  '每箱有两个水果，点箱子摸一个，不放回。尽量少摸。',
  '点两块标签交换它们，原来的错标签留在上方。',
  '要凭摸到的水果排除其他所有排法，再点确认。'
].map(text=>({text}))
function assignments(labels){
  const rows=[]
  function visit(order){
    if(order.length===labels.length)rows.push(order)
    else for(const id of labels)if(id!==labels[order.length]&&!order.includes(id))visit([...order,id])
  }
  visit([])
  return rows
}
const fits=(id,seen)=>seen.length<2?id.includes(seen):[...seen].sort().join('')===id
const possible=(rows,samples)=>rows.filter(order=>samples.every((s,k)=>fits(order[k],s)))

// A certificate must rule out all other derangements. Cost counts draws,
// including both fruits when the second in a box is needed.
function minimum(rows,truth){
  let best=Infinity
  function search(left,j,cost){
    if(cost>=best)return
    if(left.length===1){best=cost;return}
    if(j===truth.length)return
    search(left,j+1,cost)
    for(const n of [1,2]){
      const rest=left.filter(order=>fits(order[j],truth[j].slice(0,n)))
      if(rest.length<left.length)search(rest,j+1,cost+n)
    }
  }
  search(rows,0,0)
  return best
}
// Choose a question using public clues only. A mixed box can return either
// fruit on its first draw, but never the same fruit twice.
function probe(rows,samples){
  let best=Infinity,pick
  samples.forEach((seen,j)=>{
    if(seen.length===2)return
    const counts={}
    for(const row of rows){
      const fruits=new Set(row[j].replace(seen,''))
      for(const f of fruits)counts[f]=(counts[f]??0)+1
    }
    const worst=Math.max(...Object.values(counts))
    if(worst<best){best=worst;pick=j}
  })
  return pick
}
function round(r){
  const rows=assignments(r.labels)
  const truth=rows[r.seed%rows.length].map((id,k)=>(r.seed>>k)&1?[...id].reverse().join(''):id)
  const samples=r.labels.map(()=>''),labels=r.labels.slice(),history=[]
  let checked=false
  return {
    r,labels,samples,history,selected:null,optimal:minimum(rows,truth),
    get pending(){return this.selected!==null},
    get used(){return samples.join('').length},
    get candidates(){return possible(rows,samples)},
    get certain(){return this.candidates.length===1},
    get won(){return checked&&this.certain&&labels.every((id,j)=>id===this.candidates[0][j])},
    get failed(){return checked&&!this.won},
    get mismatch(){return labels.findIndex((id,j)=>id===r.labels[j]||!fits(id,samples[j]))},
    act(act,j){
      if(checked)return false
      if(act==='labelCheck'){
        if(!this.used)return '先摸一个水果，找点线索吧。'
        checked=true
        history.push([act])
        this.selected=null
        return true
      }
      if(!Number.isInteger(j)||!labels[j])return false
      if(act==='draw'&&samples[j].length<2){
        samples[j]+=truth[j][samples[j].length]
        history.push([act,j])
        this.selected=null
        return true
      }
      if(act!=='label')return false
      if(!this.pending){this.selected=j;return true}
      const k=this.selected
      this.selected=null
      if(k===j)return true
      ;[labels[j],labels[k]]=[labels[k],labels[j]]
      history.push([act,j,k])
      return true
    },
    undo(){
      if(this.pending){this.selected=null;return}
      if(!history.length)return
      const [act,j,k]=history.pop()
      if(act==='draw')samples[j]=samples[j].slice(0,-1)
      else if(act==='labelCheck')checked=false
      else [labels[j],labels[k]]=[labels[k],labels[j]]
    },
    back(){this.undo()},
    guide(){
      const rest=this.candidates
      if(rest.length>1)return [['draw',probe(rest,samples)]]
      const j=labels.findIndex((id,k)=>rest[0][k]!==id)
      return j<0?[['labelCheck']]:[['label',j],['label',labels.indexOf(rest[0][j])]]
    }
  }
}
export const fruit={id:'fruitBoxes',no:14,name:'全贴错的水果箱',icon:'apple',art:['berry','apple','berry'],type:'观察推理',
  groups:['全贴错了','四个箱子','再添一箱','混合挑战'],levels,verb:'已摸',unit:'次',rules,round}
