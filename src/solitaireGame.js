// These starts were built backwards by splitting a single centre pearl.
const positions=[
  [10,11],
  [11,12,14],
  [5,6,7,12],
  [6,11,12,15,17],
  [7,8,12,13,15,22],
  [7,8,10,12,13,22,23],
  [5,6,10,11,13,14,18,19],
  [17,18,22,23,24,30,31,38,44],
  [10,11,16,17,21,28,30,31,37,38],
  [17,19,20,23,24,26,27,29,30,37,38],
  [10,17,18,23,24,25,30,31,33,34,37,38],
  [10,11,17,18,22,23,28,29,31,32,33,38,39],
  [10,16,17,22,23,26,27,29,30,34,38,39,45,46],
  [2,3,10,11,15,16,18,21,23,24,26,29,30,32,33],
  [10,14,17,18,21,25,26,29,30,31,33,37,38,39,45,46],
  [9,10,11,16,17,18,21,22,24,25,26,27,29,30,31,33,37]
]
const levels=positions.map((filled,k)=>({filled,size:k<7?5:7,title:filled.length+' 颗珠',opening:'让最后一颗珍珠留在星星中间。'}))
const rules=r=>[
  `从${r.filled.length}颗珍珠开始，最后只留一颗在中心。`,
  '先点一颗珍珠，再点落脚的空位。',
  '只能横着或竖着跳过紧挨的一颗，被跳过的珍珠就收走了。',
  '正确路线每步得一分。走进死路扣一分，退回后仍扣分，重来清零。'
].map(text=>({text}))
const bit=j=>1n<<BigInt(j)
function round(r){
  const {size,filled}=r,center=(size*size-1)/2
  const cells=Array.from({length:size*size},(_,k)=>k).filter(k=>
    Math.abs(k%size-center%size)<=1||Math.abs(Math.floor(k/size)-Math.floor(center/size))<=1)
  const moves=[]
  for(const from of cells)for(const step of [-size,-1,1,size]){
    const mid=from+step,to=mid+step
    if(!cells.includes(mid)||!cells.includes(to)||Math.abs(from%size-to%size)>2)continue
    const pair=bit(from)|bit(mid)
    moves.push({from,to,pair,mask:pair|bit(to)})
  }
  const goal=bit(center),start=filled.reduce((s,k)=>s|bit(k),0n)
  const history=[],cache=new Map()
  function solve(s){
    if(cache.has(s))return cache.get(s)
    const move=moves.find(({pair,mask})=>(s&mask)===pair&&((s^mask)===goal||solve(s^mask)))
    cache.set(s,move)
    return move
  }
  let misses=0
  return {
    r,history,center,cells,selected:null,optimal:filled.length-1,
    get state(){return history.at(-1)??start},
    get won(){return this.state===goal},
    get failed(){return !this.won&&!solve(this.state)},
    get pending(){return this.selected!==null},
    get points(){return Math.max(0,history.length-Number(this.failed)-misses)},
    occupied(k){return !!(this.state&bit(k))},
    guide(){
      const {from,to}=solve(this.state)
      return [['marble',from],['marble',to]]
    },
    act(act,n){
      if(act!=='marble'||!cells.includes(n)||this.won||this.failed)return false
      if(this.occupied(n)){
        this.selected=this.selected===n?null:n
        return true
      }
      if(!this.pending)return '先选一颗珍珠。'
      const move=moves.find(m=>m.from===this.selected&&m.to===n&&(this.state&m.mask)===m.pair)
      if(!move)return '要沿直线跳过紧挨着的一颗。'
      history.push(this.state^move.mask)
      this.selected=null
      if(this.failed)misses++
      return true
    },
    undo(){if(this.pending)this.selected=null;else history.pop()},
    back(){if(this.failed)this.undo()}
  }
}
export const solitaire={id:'solitaire',no:10,name:'独立钻石棋',icon:'moonShell',art:['diamond','moonShell','diamond'],type:'路线规划',
  groups:['学会跳珠','留下跳板','大棋盘','归到中心'],levels,verb:'得分',maximize:true,unit:'分',rules,round}
