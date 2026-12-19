import {grid,sentences} from './tileGame.js'

function deal([title,...rows],j,bitter){
  const stacks=rows.slice()
  const field=grid(rows.map(()=>'.'.repeat(Math.max(...rows))))
  const choose=!bitter&&j>=8
  return {...field,title,stacks,bitter,choose,
    opening:bitter?'吃掉选中格和右上方整片。别吃到苦块！':choose?'先看看每堆有几颗。你想先拿还是后拿？':'点一颗，拿走它和右边的石子。拿到最后一颗就赢。'}
}
export function cut(r,stacks,j){
  const x=r.x(j),y=r.y(j)
  if(!r.all.includes(j)||x>=stacks[y])return null
  return stacks.map((n,k)=>k===y||r.bitter&&k<y?Math.min(n,x):n)
}
// Prefer winning quickly; in a forced loss keep the game alive as long as possible.
// Only the value is cached, since exchanging two heaps changes cell indices.
export function bestCut(r){
  const cache=new Map()
  function choose(rows,root=false){
    const key=(r.bitter?rows:[...rows].sort((a,b)=>a-b)).join()
    if(!root&&cache.has(key))return cache.get(key)
    let best=null
    for(let y=0;y<rows.length;y++)for(let x=0;x<rows[y];x++){
      const j=r.w*y+x,next=choose(cut(r,rows,j))
      const win=!next.win,depth=next.depth+1
      if(!best||win&&!best.win||win===best.win&&(win?depth<best.depth:depth>best.depth))best={win,depth,j}
    }
    const result=best??{win:r.bitter,depth:0}
    cache.set(key,result)
    return result
  }
  return rows=>choose(rows,true)
}
function round(r){
  const history=[],solve=bestCut(r),start=solve(r.stacks)
  function resolve(mine,before,j){
    const rows=mine?cut(r,before,j):before
    if(!rows.some(Boolean))return {rows,end:r.bitter?'loss':'win',mine:j}
    const reply=solve(rows).j
    const after=cut(r,rows,reply)
    return {rows:after,mine:j,reply,before:rows,end:after.some(Boolean)?null:r.bitter?'win':'loss'}
  }
  return {r,history,optimal:Math.floor((start.depth+Number(start.win))/2),
    get state(){return history.at(-1)??{rows:r.stacks}},
    get choosing(){return r.choose&&!history.length},
    get used(){return history.length-(r.choose&&history.length?1:0)},
    get won(){return this.state.end==='win'},
    get failed(){return this.state.end==='loss'},
    act(a,j){
      if(this.won||this.failed)return false
      if(this.choosing){
        if(a!=='takeFirst'||![0,1].includes(j))return false
        history.push(j?{rows:r.stacks}:resolve(false,r.stacks));return true
      }
      if(a!=='takePiece'||!cut(r,this.state.rows,j))return false
      history.push(resolve(true,this.state.rows,j));return true
    },
    undo(){history.pop()},
    back(){
      do{this.undo()}while(history.length&&!solve(this.state.rows).win)
    },
    guide(){
      if(this.choosing)return [['takeFirst',Number(start.win)]]
      const best=solve(this.state.rows)
      return best.win?[['takePiece',best.j]]:[['sgUndo']]
    }}
}
const common={type:'策略博弈',round,verb:'已用',unit:'步'}
export const nim={...common,no:42,id:'nim',name:'多堆取石子',icon:'moonShell',art:['moonShell','shell','moonShell'],
  levels:[
    ['两小堆',1,2],['多两颗',3,1],['一样多吗',2,3],['长石滩',3,5],
    ['三堆',1,1,2],['双胞胎',2,3,2],['三个数',1,3,5],['沙滩宝石',4,2,7],
    ['谁先来',2,2],['平衡',1,2,3],['三座山',3,4,6],['不一样高',3,5,6],
    ['四堆石子',1,4,3,7],['岛上集会',2,3,4,5],['五堆',2,4,5,6,8],['石子阵',1,3,5,8,9]
  ].map((v,j)=>deal(v,j,false)),groups:['两堆','三堆','谁先拿','多堆博弈'],
  rules:r=>sentences(r.choose&&'先选择谁先拿。','和小狗轮流拿。每一横排是一堆，一次只能选一堆，至少拿一颗。点一颗石子，它和同排右边的都拿走。',
    '拿走最后一颗就赢。小狗会尽力赢，不能赢时会尽量拖长。淡色圈是它刚拿的。',
    '只数你拿的次数，越少越好。输了可以回到关键一步。')}
export const chomp={...common,no:43,id:'chomp',name:'小心最后一块巧克力',icon:'cake',art:['cat','cake','dog'],
  levels:[
    ['苦块',2],['一整条',4],['拐角',1,3],['小方块',2,2],
    ['长方块',3,3],['少一角',2,4],['小蛋糕',2,3,3],['方方正正',3,3,3],
    ['台阶',1,3,5],['三层',5,5,5],['咬过一口',2,4,5,5],['四层方糖',4,4,4,4],
    ['长桌',6,6,6,6],['五层塔',2,4,4,5,7],['下午茶',4,5,6,7,7],['巧克力宴',8,8,8,8,8]
  ].map((v,j)=>deal(v,j,true)),groups:['小口尝尝','转角','变换形状','大餐桌'],
  rules:()=>sentences('你先选一块，再轮到小狗。吃掉选中块、同排右边、同列上方，还有它右上方的所有巧克力。',
    '左下角打叉的是苦块，谁吃谁输。小狗会尽力赢，不能赢时尽量拖长。淡色圈是它刚吃的。',
    '只数你吃了几次，越少越好。输了可以回到关键一步。')}
