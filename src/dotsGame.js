import {grid,sentences} from './tileGame.js'

function board([title,w,h,pre]){
  const r=grid(Array(h+1).fill(' '.repeat(w+1))),edges=[],squares=[]
  const id=(a,b)=>edges.findIndex(e=>a!==b&&e.includes(a)&&e.includes(b))
  for(const a of r.all)for(const b of r.near[a])if(a<b)edges.push([a,b])
  for(const j of r.all)if(r.x(j)<w&&r.y(j)<h){
    const k=j+r.w
    squares.push({j,sides:[id(j,j+1),id(j,k),id(j+1,k+1),id(k,k+1)]})
  }
  const fixed=Array.from(pre,c=>parseInt(c,36))
  return {...r,title,edges,squares,id,fixed,opening:'点相邻两点连线，封住方格就再走一次。'}
}
const levels=[
 ['封一格',2,1,'015'],['留意缺口',2,1,'234'],['连起来',2,1,'01456'],['双份',2,1,'012456'],
 ['第三条边',2,1,'03'],['整盘',2,1,''],['小窗',2,2,'01246'],['绕一圈',2,2,'2457b'],
 ['十字路口',2,2,'590'],['四块地',2,2,''],['连续得分',3,2,'012467ef'],['长短链',3,2,'358ce'],
 ['抢先手',3,2,'46bf'],['再等一步',3,2,'169'],['九宫格',3,3,'234689abegh'],['最后一条链',3,3,'0268adfik']
].map(board)
function round(r){
  const history=[],free=r.edges.map((_,k)=>k).filter(k=>!r.fixed.includes(k))
  const masks=r.squares.map(s=>s.sides.reduce((mask,k)=>mask|(free.includes(k)?1<<free.indexOf(k):0),0))
  const complete=(1<<free.length)-1,cache=new Map()
  const sideMasks=free.map((_,k)=>masks.filter(m=>m&1<<k))
  function solve(mask){
    if(mask===complete)return {diff:0}
    if(cache.has(mask))return cache.get(mask)
    let diff=-Infinity,choice
    for(let k=0;k<free.length;k++){
      if(mask&1<<k)continue
      const next=mask|1<<k
      const gain=sideMasks[k].filter(m=>(m&next)===m).length
      const score=gain?gain+solve(next).diff:-solve(next).diff
      if(score>diff){diff=score;choice=free[k]}
    }
    const answer={diff,choice}
    cache.set(mask,answer);return answer
  }
  const initial={mask:0,owners:r.squares.map(()=>0),lines:r.edges.map(()=>0)}
  const count=(s,team)=>s.owners.filter(t=>t===team).length
  function play(s,k,team){
    s.mask|=1<<free.indexOf(k)
    s.lines[k]=team
    let extra=false
    masks.forEach((m,j)=>{
      if(!s.owners[j]&&(m&s.mask)===m){s.owners[j]=team;extra=true}
    })
    return extra
  }
  const optimal=(r.squares.length+solve(0).diff)/2
  return {r,history,optimal,first:null,
    get pending(){return this.first!==null},
    get state(){return history.at(-1)??initial},
    get points(){return count(this.state,1)},
    get dog(){return count(this.state,2)},
    get done(){return this.state.mask===complete},
    get won(){return this.done&&this.points>=this.dog},
    get failed(){return this.done&&!this.won},
    act(a,j){
      if(this.done||a!=='dotEnd'||!r.all.includes(j))return false
      if(!this.pending||j===this.first){this.first=this.pending?null:j;return true}
      const k=r.id(this.first,j)
      if(k<0||this.state.lines[k]||r.fixed.includes(k))return '选相邻两点之间没画过的边。'
      this.first=null
      const s={mask:this.state.mask,owners:this.state.owners.slice(),lines:this.state.lines.slice()}
      s.again=play(s,k,1)
      if(!s.again)while(s.mask!==complete&&play(s,solve(s.mask).choice,2)){}
      history.push(s);return true
    },
    undo(){if(this.pending)this.first=null;else history.pop()},
    back(){
      do{this.undo()}while(history.length&&this.points-this.dog+solve(this.state.mask).diff<0)
    },
    guide(){
      const [a,b]=r.edges[solve(this.state.mask).choice]
      return (this.first===a?[b]:this.first===b?[a]:this.pending?[this.first,a,b]:[a,b]).map(j=>['dotEnd',j])
    }}
}
export const dots={no:45,id:'dots',name:'点格棋',icon:'stages',art:['cat','stages','dog'],type:'策略博弈',
  levels,round,groups:['最后一边','轮流画线','连续得分','长链'],verb:'得分',unit:'格',maximize:true,
  rules:()=>sentences('你是小猫，先走。点相邻两点，画一条横线或竖线。点原点取消。深色线已经画好。',
    '封上最后一条边，就占下这个格子，再走一次。一次封两个就得两格。没封住就换小狗走。它会尽力多占格。',
    '画满后比格数。你占得多就赢，平局也通过。输了可以退回重选。')}
