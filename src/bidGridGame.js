import {sentences,range} from './tileGame.js'
const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]
export const three=(cells,p)=>lines.some(line=>line.every(j=>cells[j]===p))
function dogPlace(cells){
  const empty=[4,0,2,6,8,1,3,5,7].filter(j=>!cells[j])
  for(const team of [2,1]){
    const pick=empty.find(j=>three(cells.map((v,k)=>j===k?team:v),team))
    if(pick!=null)return pick
  }
  return empty[0]
}
export function bidResult(r,s,bid){
  const dog=Math.min(2*r.n-s.cash,r.policy[s.t%r.policy.length])
  const win=bid>dog||bid===dog&&s.tie
  return {dog,bid,win,cash:win?s.cash-bid:s.cash+dog,tie:bid===dog?!s.tie:s.tie}
}
function place(s,move,j){
  const cells=s.cells.slice(),p=move.win?1:2
  cells[j]=p
  const end=three(cells,p)?p:cells.includes(0)?null:'draw'
  return {...move,cells,end,t:s.t+1,j}
}
function search(r){
  const memo=new Map()
  function solve(s){
    if(s.end)return {cost:s.end===1?0:Infinity}
    const id=[s.cells.join(''),+s.tie,s.cash].join(':')
    if(memo.has(id))return memo.get(id)
    let best={cost:Infinity}
    for(let bid=0;bid<=s.cash;bid++){
      const move=bidResult(r,s,bid)
      const candidates=move.win?range(9).filter(j=>!s.cells[j]):[dogPlace(s.cells)]
      for(const j of candidates){
        const cost=1+solve(place(s,move,j)).cost
        if(cost<best.cost)best={cost,bid,j,win:move.win}
      }
      if(best.cost===1)break
    }
    memo.set(id,best);return best
  }
  return solve
}
const levels=[
 ['连一排','110220000',1,'0'],['斜着连','120010020',2,'1'],
 ['让它先走','110202000',2,'1'],['中心','102000201',2,'1'],
 ['抢两步','100020000',2,'01'],['留筹码','001200000',3,'11'],['轮到谁','002010000',3,'20'],['双线','010020000',3,'01'],
 ['让一手','000010000',4,'21'],['三步棋','100000000',4,'12'],['谁先动','000000000',3,'01'],['平手标记','000000000',4,'110'],
 ['两种报价','000000000',5,'32'],['不同节奏','000000000',5,'123'],['反复易手','000000000',5,'312'],['最后一手','000000000',5,'2213']
].map(([title,code,n,pattern],j)=>({title,n,policy:Array.from(pattern,Number),start:{cells:Array.from(code,Number),tie:j%2===0,cash:n,t:0},
  opening:'先出价。赢的人把筹码给对方，再落一子。'}))
function round(r){
  const history=[],solve=search(r)
  return {r,history,optimal:solve(r.start).cost,move:null,
    get state(){return history.at(-1)??r.start},
    get pending(){return !!this.move},
    get won(){return this.state.end===1},
    get failed(){return !!this.state.end&&!this.won},
    act(a,j){
      const s=this.state
      if(s.end)return false
      if(this.pending){
        if(a!=='bidPlace'||s.cells[j]!==0)return false
        history.push(place(s,this.move,j));this.move=null;return true
      }
      if(a!=='bidRound'||!Number.isInteger(j)||j<0||j>s.cash)return false
      const move=bidResult(r,s,j)
      if(move.win)this.move=move
      else history.push(place(s,move,dogPlace(s.cells)))
      return true
    },
    undo(){if(this.pending)this.move=null;else history.pop()},
    back(){do{this.undo()}while(history.length&&!Number.isFinite(solve(this.state).cost))},
    guide(){
      const best=solve(this.state)
      if(!Number.isFinite(best.cost)||this.pending&&best.bid!==this.move.bid)return [['sgUndo']]
      return [...(this.pending?[]:[['bidRound',best.bid]]),...(best.win?[['bidPlace',best.j]]:[])]
    }}
}
export const bidGrid={no:63,id:'bidGrid',name:'竞价落子',type:'集市竞价',icon:'stages',art:['coin','stages','coin'],
  levels,round,verb:'已用',unit:'轮',groups:['抢一步','留筹码','平价轮换','从空盘开始'],
  rules:r=>sentences('你用蓝圆，小狗用橙叉。各有'+r.n+'枚筹码。每轮同时报价，价高者付给对方自己的报价，再落一子。可以报零。',
    '平价时看优先标记，平价后标记换给对方。小狗按'+r.policy.join('、')+'的顺序循环报价，不够就全出。它先争取连三，再挡你，其他时候偏爱中心。',
    '横、竖或斜着先连三子就赢。按双方一共竞价几轮计，越少越好。平局或输了可退回重选。')}
