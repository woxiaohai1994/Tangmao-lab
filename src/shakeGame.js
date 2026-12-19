// All guests except the host report distinct degrees 0..2p-2.
// Pairing the extremes leaves the same problem with one fewer couple.
const levels=[
  ['谁没握手',2,0],['找搭档',2,0],['三对朋友',3,0],['换座位',3,0],
  ['四对搭档',4,0],['海边聚会',4,0],['十位客人',5,0],['长桌聚会',6,0],
  ['还原握手',3,2],['再问两人',4,3],['主人握手',4,4],['谁见过谁',5,4],
  ['十二位客人',6,5],['大聚会',7,5],['十六位客人',8,6],['星光舞会',8,8]
].map(([title,pairs,count],j)=>{
  const n=2*pairs
  let seed=97*(j+4)+11
  const take=m=>{seed=seed*16807%2147483647;return seed%m}
  const deck=Array.from({length:n},(_,k)=>k)
  const seats=Array.from({length:n},()=>deck.splice(take(deck.length),1)[0])
  const questions=[]
  if(count)questions.push([n-1,j%2?pairs:pairs-2])
  while(questions.length<count){
    const a=take(n),b=take(n)
    if(a!==b&&!questions.some(q=>q.includes(a)&&q.includes(b)))questions.push([a,b])
  }
  return {title,pairs,seats,questions,opening:'数字是握手次数。点两张卡，找出一对搭档。'}
})
const rules=r=>[
  `一共${r.pairs}对搭档。每个人都不跟自己或搭档握手，跟别人最多握一次。`,
  '除了主人，每个人报出的握手次数都不同。主人的卡上没有数字。',
  '点两张卡配对，配错可以再试。每配一次算一步。',
  ...(r.questions.length?['配完再推断指定的两人有没有握过手。每答一次也算一步。']:[]),
  '完成全部任务就赢。步数越少越好。'
].map(text=>({text}))
function round(r){
  const history=[],end=2*r.pairs-2,host=end+1,middle=r.pairs-1
  const degree=v=>v===host?middle:v
  const mate=v=>v===middle?host:v===host?middle:end-v
  let misses=0
  return {
    r,host,history,selected:null,optimal:r.pairs+r.questions.length,
    get pending(){return this.selected!==null},
    get used(){return history.length+misses},
    get failed(){return history.at(-1)?.bad??false},
    get won(){return !this.failed&&history.length===this.optimal},
    get done(){return history.filter(h=>h.pair&&!h.bad).flatMap(h=>h.pair)},
    get question(){return r.questions[history.length-r.pairs-Number(this.failed)]},
    act(a,v){
      if(this.failed||this.won)return false
      if(this.question){
        if(a!=='shook'||![0,1].includes(v))return false
        const [x,y]=this.question
        history.push({v,bad:v!==Number(degree(x)+degree(y)>end)})
      }else{
        if(a!=='matchGuest'||!r.seats.includes(v)||this.done.includes(v))return false
        const x=this.selected
        this.selected=null
        if(x===null)this.selected=v
        else if(x!==v)history.push({pair:[x,v],bad:mate(x)!==v})
      }
      return true
    },
    undo(){if(this.pending)this.selected=null;else history.pop()},
    back(){if(this.failed){history.pop();misses++}},
    guide(){
      if(this.question){
        const [x,y]=this.question
        return [['shook',Number(degree(x)+degree(y)>end)]]
      }
      if(this.pending)return [['matchGuest',mate(this.selected)]]
      const x=r.seats.filter(v=>!this.done.includes(v)).sort((a,b)=>a-b)[0]
      return [['matchGuest',x],['matchGuest',mate(x)]]
    }
  }
}
export const shake={id:'handshake',no:30,name:'聚会握手谜题',icon:'pat',art:['cat','pat','dog'],type:'语言逻辑',
  levels,rules,round,verb:'已用',unit:'步',groups:['看数字','找搭档','还原握手','大聚会']}
