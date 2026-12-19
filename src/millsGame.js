import {range,sentences,zoomable} from './tileGame.js'

const spots=range(24),rings=range(3)
const lines=rings.flatMap(r=>[0,2,4,6].map(k=>[k,k+1,(k+2)%8].map(j=>8*r+j)))
for(const k of [1,3,5,7])lines.push([k,k+8,k+16])
const roads=lines.flatMap(([a,b,c])=>[[a,b],[b,c]])
const neighbors=spots.map(j=>roads.filter(e=>e.includes(j)).flat().filter(k=>k!==j))
export const millBoard={spots,lines,roads,neighbors}
const count=(s,p)=>s.cells.filter(v=>v===p).length
export function triple(cells,j,p){
  return lines.some(l=>l.includes(j)&&l.every(k=>cells[k]===p))
}
export function millMoves(r,s,p){
  const empty=spots.filter(j=>!s.cells[j])
  if(s.stock[p])return empty.map(j=>[-1,j])
  const fly=r.fly&&count(s,p)===3
  return spots.filter(j=>s.cells[j]===p).flatMap(j=>(fly?empty:neighbors[j].filter(k=>!s.cells[k])).map(k=>[j,k]))
}
function place(s,p,[from,to]){
  const cells=s.cells.slice(),stock=s.stock.slice()
  if(from===-1)stock[p]--
  else cells[from]=0
  cells[to]=p
  return {cells,stock}
}
function victims(s,p){
  const all=spots.filter(j=>s.cells[j]===3-p)
  const loose=all.filter(j=>!triple(s.cells,j,3-p))
  return loose.length?loose:all
}
export function millPlays(r,s,p){
  return millMoves(r,s,p).flatMap(m=>{
    const next=place(s,p,m)
    return triple(next.cells,m[1],p)?victims(next,p).map(j=>[...m,j]):[m]
  })
}
export function millTurn(r,s,p,m){
  const next=place(s,p,m)
  if(m.length===3)next.cells[m[2]]=0
  const other=3-p
  if((r.lesson&&m.length===3)||count(next,other)+next.stock[other]<3||!millMoves(r,next,other).length)next.end=p
  return next
}
export function counter(r,s){
  const moves=millPlays(r,s,2)
  const threat=new Set(millPlays(r,s,1).filter(m=>m.length===3).map(m=>m[1]))
  function rank(m){return (m.length===3?100:0)+(threat.has(m[1])?10:0)+neighbors[m[1]].length}
  return moves.reduce((a,b)=>rank(b)>rank(a)?b:a)
}

const levels=[
  ['凑成三颗','000200000200001010200101',0,[[21,22,3]]],
  ['角落','110000021000020001010220',0,[[8,9,7]]],
  ['换一条线','000010112000002001102201',0,[[23,16,8]]],
  ['腾出位置','000001201000100102002002',0,[[5,13],[13,14,6]]],
  ['少于三颗','020010000000100112000210',0,[[15,23,1]]],
  ['先手','200000012100202010110100',0,[[9,17,0],[21,20,9]]],
  ['连环','000201011002101200000020',0,[[5,13,15],[7,15,3]]],
  ['三进三出','210002200000000002110110',0,[[19,20,0],[20,19],[19,20,6]]],
  ['落子成线','220011011020022021020110',2,[[-1,6,0]]],
  ['布局','002111211000020201002002',3,[[-1,9],[-1,10,1]]],
  ['争先','001120011000002022100200',4,[[-1,0],[-1,6,1]]],
  ['两处威胁','000102000200000001000012',6,[[-1,0],[-1,2],[-1,4,1]]],
  ['三子跳跃','012010002120200000000000',0,[[4,17,10],[1,10],[17,8,1]]],
  ['留住退路','020101000010000200012002',0,[[10,11,1],[3,10],[19,12,3]]],
  ['来回攻守','210000102001011002020000',0,[[11,12,17],[12,11],[11,12,8]]],
  ['九子残局','001020000102221101002000',0,[[2,1,4],[9,8,3],[15,7],[8,9,13]]]
].map(([title,cells,held,path],i)=>{
  const lesson=i<4||i>=8&&i<12
  return {title,path,lesson,fly:i>=12,start:{cells:Array.from(cells,Number),stock:[0,held,held]},
    opening:lesson?(held?'点空位放蓝子，先成三取子就赢。':'点蓝子，再点相邻空位。先成三取子就赢。'):'蓝圆走，排成三颗，取走橙叉。'}
})
function round(r){
  const history=[]
  return {r,history,first:null,move:null,optimal:r.path.length,
    get pending(){return this.first!==null||!!this.move},
    get state(){return history.at(-1)?.next??r.start},
    get shown(){return this.move?place(this.state,1,this.move):this.state},
    get won(){return this.state.end===1},
    get failed(){return this.state.end===2||this.state.end==='tie'},
    act(a,j){
      if(this.state.end||a!=='millSpot'||!spots.includes(j))return false
      const {cells,stock}=this.state
      let m
      if(this.move){
        if(j===this.move[1]){this.move=null;return true}
        if(!victims(this.shown,1).includes(j))return '先取不在三连里的橙子。'
        m=[...this.move,j]
      }else{
        if(!stock[1]&&cells[j]===1){this.first=this.first===j?null:j;return true}
        if(!stock[1]&&this.first===null)return '先点一颗自己的蓝子。'
        m=millMoves(r,this.state,1).find(([u,v])=>v===j&&(u===-1||u===this.first))
        if(!m)return '这里不能落子。'
        if(triple(place(this.state,1,m).cells,j,1)){this.move=m;return true}
      }
      this.first=null;this.move=null
      const after=millTurn(r,this.state,1,m)
      const reply=after.end?null:counter(r,after)
      const next=reply?millTurn(r,after,2,reply):after
      if(!next.end&&history.length>=39)next.end='tie'
      history.push({next,m,reply});return true
    },
    undo(){if(this.move)this.move=null;else if(this.pending)this.first=null;else history.pop()},
    back(){do{this.undo()}while(history.some((h,j)=>h.m.join()!==r.path[j]?.join()))},
    guide(){
      if(history.some((h,j)=>h.m.join()!==r.path[j]?.join()))return [['sgUndo']]
      const [from,to,capture]=r.path[history.length]
      if(this.move)return [['millSpot',this.move[0]===from&&this.move[1]===to?capture:this.move[1]]]
      const plan=from===-1||from===this.first?[to]:[from,to]
      if(capture!=null)plan.push(capture)
      return plan.map(j=>['millSpot',j])
    }}
}
export const mills={no:49,id:'mills',name:'九子棋',type:'策略博弈',icon:'stages',art:['ball','stages','ball'],
  levels,groups:['成三取子','沿线走','布子','残局'],round:r=>zoomable(round(r)),verb:'已用',unit:'步',
  rules:r=>sentences('你执蓝圆先走，小狗执橙叉。'+(r.start.stock[1]?'先轮流在空点放完手里的棋。':'从残局开始。'),
    '点自己的棋子，再沿线移到相邻空点。点原处取消。'+(r.fly?'只剩三颗且手里没棋，可以跳到任意空点。':'本关不能跳。'),
    '沿一条直线凑齐三颗，再点对方一颗取走。优先取没成三的，全部成三才可以任选。',
    r.lesson?'这一关先成三并取子就赢。':'对方连手里在内不足三颗，或没路走就赢。',
    '小狗优先成三，其次堵你的三连。移子或放子算一步，取子不另算。各走四十步没分胜负算和，和局或输了可退回重选。')}
