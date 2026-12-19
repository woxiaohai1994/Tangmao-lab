import {grid,sentences,zoomable} from './tileGame.js'
// Match one light cell to one dark cell. The player can use any perfect matching.
export function tiling(r,filled=[]){
  const pairs=new Map(),open=r.open.filter(j=>!filled.includes(j))
  function add(j,seen){
    for(const k of r.near[j])if(open.includes(k)&&!seen.has(k)){
      seen.add(k)
      if(!pairs.has(k)||add(pairs.get(k),seen)){pairs.set(k,j);return true}
    }
    return false
  }
  if(open.filter(j=>r.dark(j)).some(j=>!add(j,new Set()))||pairs.size*2!==open.length)return null
  return [...pairs]
}
const levels=[
 ['一横一竖',3,2,[2,5]],['拐弯处',3,2,[0,1]],['两条路',3,3,[0]],['长条地',4,3,[0,3]],
 ['少一格',3,2,[0]],['两角',3,3,[4]],['开小窗',4,3,[1,6]],['少两个角',4,4,[0,15]],
 ['上下两端',5,4,[0,19]],['中间的洞',5,4,[1,6,8,13]],['黑白之差',6,4,[1,22]],['阶梯',6,4,[0,1,6,17,22,23]],
 ['隔着海湾',7,4,[0,1,2,7,20,25,26,27]],['两个缺口',7,5,[1,8,12,13,21]],['海角',8,5,[0,7,8,15]],['对角的秘密',8,8,[0,63]]
].map(([title,w,h,holes],index)=>{
  const r=grid(Array(h).fill('.'.repeat(w)))
  const open=r.all.filter(j=>!holes.includes(j)),dark=j=>(r.x(j)+r.y(j))%2===1
  const n=open.filter(dark).length
  const proof=open.length%2?0:2*n>open.length?1:2*n<open.length?2:null
  return {...r,title,open,dark,proof,ask:index>=4,opening:index<4?'点相邻两格铺砖，铺满所有地面。':'铺满黑白格，或者找出铺不满的理由。'}
})
function round(r){
  const history=[],tiles=[]
  let misses=0
  function toggle(pair){const j=tiles.indexOf(pair);if(j<0)tiles.push(pair);else tiles.splice(j,1)}
  return {r,history,tiles,first:null,reason:null,optimal:r.ask?1:r.open.length/2,
    get pending(){return this.first!=null||this.reason!=null},
    get used(){return r.ask?misses+(history.length-tiles.length)/2+Number(this.won||this.failed):history.length},
    get started(){return !!history.length||this.reason!=null},
    get won(){return this.reason!=null?this.reason===r.proof:tiles.length*2===r.open.length},
    get failed(){return this.reason!=null&&!this.won},
    act(a,j){
      if(this.won||this.failed)return false
      if(a==='paveReason'&&r.ask&&[0,1,2].includes(j)){
        this.reason=j;this.first=null;return true
      }
      if(a!=='paveCell'||!r.open.includes(j))return false
      const old=tiles.find(t=>t.includes(j))
      if(old){toggle(old);history.push(old);this.first=null;return true}
      if(this.first==null||this.first===j){this.first=this.first==null?j:null;return true}
      if(!r.near[j].includes(this.first))return '一块砖只能盖住横竖相邻的两格。'
      const pair=[this.first,j];toggle(pair);history.push(pair);this.first=null;return true
    },
    undo(){
      if(this.reason!=null)this.reason=null
      else if(this.pending)this.first=null
      else if(history.length)toggle(history.pop())
    },
    back(){if(this.failed)misses++;this.undo()},
    guide(){
      if(r.proof!=null)return [['paveReason',r.proof]]
      const plan=tiling(r,tiles.flat())
      if(!plan)return [['sgUndo']]
      const [a,b]=plan.find(t=>t.includes(this.first))||plan[0]
      return (this.first===a?[b]:this.first===b?[a]:this.pending?[this.first,a,b]:[a,b]).map(j=>['paveCell',j])
    }}
}
export const domino={no:71,id:'domino',name:'残缺棋盘铺砖',icon:'stages',art:['stages','house'],type:'图形空间',
  levels,groups:['铺小路','能铺满吗','找理由','黑白棋盘'],round:r=>zoomable(round(r)),verb:'已用',unit:'步',
  rules:r=>sentences('点横竖相邻的两格铺一块砖，盖满有颜色的地面。空洞不能铺。点原格取消，点砖拆掉。',
    r.ask?'如果铺不满，可以点一个理由。先看总格数是不是奇数。只有总数是偶数时才选黑格多或白格多。铺满或判断算一次，每拆一块加一次。错了能退回。':'每次铺或拆算一步。')}
