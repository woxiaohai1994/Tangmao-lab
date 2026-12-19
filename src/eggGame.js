// Count floors above the known safe floor. A broken last egg must
// leave no uncertainty. With two eggs each extra try covers one more
// floor than the preceding interval.
export function tries(floors,eggs){
  if(!floors)return 0
  if(!eggs)return Infinity
  if(eggs===1)return floors
  let n=1
  while(n*(n+1)/2<floors)n++
  return n
}
const levels=[
  ['小台阶',2,1],['再高一层',3,1],['四层灯塔',4,1],['两枚一起',4],
  ['五层灯塔',5],['六层灯塔',6],['看海平台',8],['十层高塔',10],
  ['四次挑战',10,2,4],['多一层',11,2,5],['三角台阶',15,2,5],['二十层楼',20,2,6],
  ['月光灯塔',28,2,7],['海鸟高楼',45,2,9],['云中灯塔',66,2,11],['百层挑战',100,2,14]
].map(([title,floors,eggs=2,limit=0])=>({title,floors,eggs,limit,
  opening:`${floors}层灯塔，${eggs}枚蛋。先在哪一层试？`}))
const rules=r=>[
  `找出${r.floors}层灯塔里蛋不会碎的最高一层。地面是0层，一定安全。`,
  `超过十层先选范围，再点楼层试一枚蛋。你有${r.eggs}枚蛋，没碎的还能用。`,
  '碎了，更高的也会碎。没碎，更低的也安全。只剩一种答案就赢。',
  '每次都给你更难处理的结果。两种结果一样难就算碎。',
  `没蛋又没找到就要重试。${r.limit?'最多试'+r.limit+'次。':'试得越少越好。'}`
].map(text=>({text}))

function round(r){
  const history=[],initial={low:0,high:r.floors,eggs:r.eggs}
  return {
    r,history,page:null,limit:r.limit,optimal:tries(r.floors,r.eggs),
    get state(){return history.at(-1)??initial},
    get pages(){
      const {low,high}=this.state
      return Array.from({length:Math.ceil(high/10)-Math.floor(low/10)},(_,j)=>j+Math.floor(low/10))
    },
    get current(){return this.page??this.pages[0]},
    get pending(){return this.page!==null},
    get won(){return this.state.low===this.state.high},
    get failed(){return !this.won&&(!this.state.eggs||!!r.limit&&history.length>=r.limit)},
    get late(){
      const {low,high,eggs}=this.state
      return !!r.limit&&tries(high-low,eggs)+history.length>r.limit
    },
    act(act,j){
      if(this.won||this.failed)return false
      if(act==='rewind'&&this.late){this.back();return true}
      const {low,high,eggs}=this.state
      if(act==='decade'&&this.pages.includes(j)){this.page=j;return true}
      if(act!=='dropEgg'||!Number.isInteger(j)||j<=low||j>high)return false
      this.page=null
      const broke=tries(j-1-low,eggs-1)>=tries(high-j,eggs)
      history.push({j,broke,eggs:eggs-Number(broke),low:broke?low:j,high:broke?j-1:high})
      return true
    },
    undo(){if(this.pending)this.page=null;else history.pop()},
    back(){do{this.undo()}while(history.length&&this.late)},
    guide(){
      const {low,high,eggs}=this.state
      const j=low+(eggs===1?1:tries(high-low,eggs))
      const page=Math.floor((j-1)/10)
      return page===this.current?[['dropEgg',j]]:[['decade',page],['dropEgg',j]]
    }
  }
}
export const eggs={id:'eggTower',no:18,name:'两枚蛋测楼层',icon:'egg',art:['egg','egg'],type:'观察推理',groups:['安全台阶','留一枚蛋','限定次数','百层挑战'],verb:'已试',levels,rules,round}
