// Ports run along the left, top, right and bottom edges, in reading order.
const dx=[1,0,-1,0],dy=[0,1,0,-1]
export function trace(r,balls,port){
  const {size:n,bend}=r
  let d=Math.floor(port/n),x=[-1,port%n,n,port%n][d],y=[port%n,-1,port%n,n][d]
  const inside=(a,b)=>a>=0&&a<n&&b>=0&&b<n
  const has=(a,b)=>inside(a,b)&&balls.includes(a+n*b)
  for(let steps=0;steps<=4*n*n;steps++){
    const a=x+dx[d],b=y+dy[d]
    if(!inside(a,b))return a<0?b:b<0?n+a:a===n?2*n+b:3*n+a
    if(has(a,b))return -1
    const left=bend&&has(a+dy[d],b-dx[d]),right=bend&&has(a-dy[d],b+dx[d])
    if(left||right){
      if(!steps||left&&right)return port
      d=(d+(left?1:3))%4
    }else{x=a;y=b}
  }
  return port
}

const cache=new Map()
export function layouts(r){
  const {size,count,bend}=r,key=[size,count,bend].join()
  if(cache.has(key))return cache.get(key)
  const rows=new Map(),ports=Array.from({length:size*4},(_,j)=>j)
  function place(balls,start){
    if(balls.length===count){
      const readings=ports.map(p=>trace(r,balls,p))
      // Layouts indistinguishable from outside form one possible answer.
      rows.set(readings.join(),{balls,readings})
    }else for(let j=start;j<size*size;j++)place([...balls,j],j+1)
  }
  place([],0)
  cache.set(key,[...rows.values()])
  return cache.get(key)
}
function minimum(rows,target){
  // Each wrong signature must disagree on at least one chosen port.
  const differences=new Set()
  for(const row of rows)if(row!==target){
    let bits=0
    for(let j=0;j<target.readings.length;j++)if(row.readings[j]!==target.readings[j])bits|=1<<j
    differences.add(bits)
  }
  const memo=new Map()
  function cost(choices){
    if(!choices.length)return 0
    const key=choices.join()
    if(memo.has(key))return memo.get(key)
    let best=Infinity
    for(let bits=choices[0];bits;bits&=bits-1){
      const bit=bits&-bits
      best=Math.min(best,1+cost(choices.filter(v=>!(v&bit))))
      if(best===1)break
    }
    memo.set(key,best)
    return best
  }
  const count=v=>v.toString(2).replaceAll('0','').length
  return cost([...differences].sort((a,b)=>count(a)-count(b)))
}
function probe(rows){
  let best=Infinity,choice
  for(const p of rows[0].readings.keys()){
    const bins=new Map()
    for(const row of rows){
      const v=row.readings[p]
      bins.set(v,1+(bins.get(v)||0))
    }
    const worst=Math.max(...bins.values())
    if(worst<best){best=worst;choice=p}
  }
  return choice
}
function round(r){
  const rows=layouts(r),target=rows[r.seed%rows.length]
  const history=[],marks=[],rays=[]
  let checked=false
  return {
    r,history,marks,rays,optimal:minimum(rows,target),
    get used(){return rays.length},
    get candidates(){return rows.filter(row=>rays.every(([p,v])=>row.readings[p]===v))},
    get proven(){return this.candidates.length===1},
    get won(){return checked&&this.proven&&target.readings.every((v,p)=>trace(r,marks,p)===v)},
    get failed(){return checked&&!this.won},
    act(act,j){
      if(checked)return false
      if(act==='confirmRay'&&marks.length===r.count&&rays.length)checked=true
      else if(!Number.isInteger(j)||j<0)return false
      else if(act==='shineRay'&&j<4*r.size){
        if(rays.some(([p])=>p===j))return false
        rays.push([j,target.readings[j]])
      }else if(act==='rayMark'&&j<r.size*r.size){
        if(marks.includes(j))marks.splice(marks.indexOf(j),1)
        else if(marks.length===r.count)return '先点一颗珠子把它拿走。'
        else marks.push(j)
      }else return false
      history.push([act,j])
      return true
    },
    undo(){
      if(!history.length)return
      const [act,j]=history.pop()
      if(act==='confirmRay')checked=false
      else if(act==='shineRay')rays.pop()
      else if(marks.includes(j))marks.splice(marks.indexOf(j),1)
      else marks.push(j)
    },
    back(){this.undo()},
    guide(){
      const left=this.candidates
      if(left.length>1)return [['shineRay',probe(left)]]
      const goal=left[0].balls
      if(marks.length===r.count&&left[0].readings.every((v,p)=>trace(r,marks,p)===v))return [['confirmRay']]
      return [['rayMark',marks.find(j=>!goal.includes(j))??goal.find(j=>!marks.includes(j))]]
    }
  }
}
const levels=[
  ['交叉光线',2,1,0],['找一颗珠',3,1,0],['换个方向',3,1,0],['四行四列',4,1,0],
  ['门口反射',2,1],['遇珠转弯',3,1],['斜前方',4,1],['光的出口',5,1],
  ['双珠相遇',3,2],['两边夹住',3,2],['角落的光',4,2],['反复转弯',4,2],
  ['三个亮点',4,3],['藏在边上',4,3],['满天星光',5,3],['深海寻珠',5,3]
].map(([title,size,count,bend=1],j)=>({title,size,count,bend,seed:[3,1,6,10,0,5,12,16,8,7,9,80,108,28,555,180][j],
  opening:`藏着${count}颗珠子。点边上的箭头，看看光去哪了。`}))
const rules=r=>[
  `箱里有${r.count}颗珠子。点边上的箭头发光，点格子放珠子，再点就拿走。`,
  '光撞到珠子就停，记作叉。穿出时记下出口号码。',
  ...(r.bend?['斜前方有珠子，光就向另一边转直角。两边都有，或刚进门就要转，光会原路返回。']:['光只走直线。']),
  '先用光排除其他可能，再点确认。所有方向都分不出来的摆法都算对。',
  '每个入口只试一次，试得越少越好。'
].map(text=>({text}))
export const ray={no:19,id:'rayBox',name:'黑箱探珠',icon:'moonShell',art:['diamond','moonShell','diamond'],type:'观察推理',levels,
  groups:['直线','转弯','双珠','三珠'],verb:'已照',rules,round}
