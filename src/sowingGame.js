import {range,sentences} from './tileGame.js'

// Cells run along the bottom row from left to right, then along
// the top from right to left. Each player's store follows their pits.
export function sow(r,cells,j,dog=false){
  const {n,sets}=r,board=cells.slice(),home=dog?2*n+1:n
  let seeds=board[j],at=j
  board[j]=0
  while(seeds){
    at=(at+1)%board.length
    if(at===(dog?n:2*n+1))continue
    board[at]++;seeds--
  }
  let capture=0
  if(r.capture&&sets[+dog].includes(at)&&board[at]===1&&board[2*n-at]){
    capture=board[2*n-at]+1
    board[home]+=capture
    board[at]=board[2*n-at]=0
  }
  const done=sets.some(a=>a.every(k=>!board[k]))
  if(done&&!r.lesson)sets.forEach((a,p)=>a.forEach(k=>{
    board[p?2*n+1:n]+=board[k];board[k]=0
  }))
  return {board,again:at===home,done,capture,at}
}
const levels=[
 ['最后一颗','11','11'],['两颗种子','22','21'],['走三格','122','121'],['进仓','3122','2222'],
 ['小农场','21','11'],['多走一步','22','22'],['一把种子','211','112'],['连播','122','212'],
 ['对面收获','201','212'],['空坑','1201','1112'],['多收一颗','2021','1221'],['最后一轮','2112','2211'],
 ['田间小路','1212','1221'],['五个坑','12112','21121'],['种子接力','21212','12211'],['六坑丰收','112121','121112']
].map(([title,mine,theirs],i)=>{
  const n=mine.length
  return {title,n,lesson:i<4,capture:i>=8,sets:[range(n),range(n).map(j=>2*n-j)],
    initial:[...Array.from(mine,Number),0,...Array.from(theirs,Number).reverse(),0],
    opening:i<4?'点下面一个坑，让最后一颗种子进右仓。':'点下排有种子的坑，向右播。最后比仓里的种子。'}
})
function round(r){
  const {n}=r,history=[],memo=new Map()
  function advance(board,j){
    const result=sow(r,board,j),replies=[]
    if(r.lesson)return {...result,done:true,replies}
    let s=result
    if(!s.again)while(!s.done){
      const next=r.sets[1].filter(k=>s.board[k]).map(k=>({k,...sow(r,s.board,k,true)}))
        .sort((a,b)=>b.board[2*n+1]-a.board[2*n+1]||Number(b.again)-Number(a.again))[0]
      replies.push(next.k)
      s=next
      if(!s.again)break
    }
    return {...result,board:s.board,done:s.done,replies}
  }
  function solve(board){
    const key=board.join()
    if(memo.has(key))return memo.get(key)
    let best={score:-1}
    for(const j of r.sets[0])if(board[j]){
      const next=advance(board,j)
      const score=r.lesson?Number(next.again):next.done?next.board[n]:solve(next.board).score
      if(score>best.score)best={j,score}
    }
    memo.set(key,best);return best
  }
  return {r,history,optimal:solve(r.initial).score,
    get state(){return history.at(-1)??{board:r.initial,replies:[]}},
    get points(){return r.lesson?Number(!!this.state.again):this.state.board[n]},
    get dog(){return this.state.board[2*n+1]},
    get won(){return !!this.state.done&&(r.lesson?this.state.again:this.points>=this.dog)},
    get failed(){return this.state.done&&!this.won},
    act(a,j){
      if(this.state.done||a!=='sowPit'||!r.sets[0].includes(j)||!this.state.board[j])return false
      history.push(advance(this.state.board,j));return true
    },
    undo(){history.pop()},
    back(){do{this.undo()}while(history.length&&solve(this.state.board).score<this.optimal)},
    guide(){return [['sowPit',solve(this.state.board).j]]}}
}
export const sowing={no:47,id:'sowing',name:'播棋',type:'策略博弈',icon:'seed',art:['seed','basket','seed'],
  levels,groups:['落进仓里','轮流播种','对面收获','大农场'],round,verb:'得分',unit:'分',maximize:true,
  rules:r=>sentences('你用下面一排，右边是你的仓。选一坑拿起全部种子，向右每坑放一颗，经过自己的仓也放。再绕到上排向左走，跳过对手的仓。',
    r.lesson?'试一次。最后一颗落进右仓就得一分过关，否则退回重选。':'你先走。最后一颗落在自己仓里就再走一次。小狗从上排往左走，优先让自己的仓变多，一样多时优先连走，再从左边选。',
    r.capture&&'最后一颗落在自己原来空的坑，对面又有种子，就把这一颗和对面的全收进自己的仓。',
    !r.lesson&&'一排空了就结束，剩下的种子归那排主人。仓里每颗一分，多的赢，平局也通过。输了可以退回重选。')}
