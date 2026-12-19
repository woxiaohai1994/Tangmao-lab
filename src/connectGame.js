import {grid,range,sentences} from './tileGame.js'

export function fieldFor(w,h,hex){
  const r=grid(Array(h).fill('.'.repeat(w)))
  const adj=r.near.map((line,j)=>line.concat(r.all.filter(k=>Math.abs(r.x(k)-r.x(j))===1&&r.x(k)-r.x(j)===r.y(j)-r.y(k))))
  const groups=[]
  for(const j of r.all)for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){
    const x=r.x(j)+3*dx,y=r.y(j)+3*dy
    if(x<w&&y>=0&&y<h)groups.push(range(4).map(i=>j+i*(dx+dy*w)))
  }
  function options(s){
    if(hex)return r.all.filter(j=>!s[j])
    return range(w).map(x=>r.lines[h+x].findLast(j=>!s[j])).filter(j=>j!==undefined)
  }
  function won(s,team){
    if(!hex)return groups.some(g=>g.every(j=>s[j]===team))
    const axis=team===1?r.x:r.y
    const seen=new Set(r.all.filter(j=>s[j]===team&&axis(j)===0))
    for(const j of seen){
      if(axis(j)===w-1)return true
      for(const k of adj[j])if(s[k]===team)seen.add(k)
    }
    return false
  }
  function play(s,j,t){
    const out=s.slice();out[j]=t;return out
  }
  function reply(s){
    const choices=options(s)
    const weight=j=>Math.abs(2*r.x(j)-w+1)+(hex?Math.abs(2*r.y(j)-h+1):0)
    choices.sort((a,b)=>weight(a)-weight(b)||r.x(a)-r.x(b)||a-b)
    for(const team of [2,1]){
      const j=choices.find(j=>won(play(s,j,team),team))
      if(j!==undefined)return j
    }
    return choices[0]
  }
  function turn(s,j){
    let cells=play(s,j,1)
    if(won(cells,1))return {cells,j,end:'win'}
    const dog=reply(cells)
    if(dog===undefined)return {cells,j,end:'tie'}
    cells=play(cells,dog,2)
    return {cells,j,dog,end:won(cells,2)?'loss':cells.includes(0)?null:'tie'}
  }
  return {...r,options,adj,groups,hex,won,turn}
}
function round(r){
  const history=[]
  return {r,history,optimal:r.path.length,
    get state(){return history.at(-1)??{cells:r.start}},
    get won(){return this.state.end==='win'},
    get failed(){return ['loss','tie'].includes(this.state.end)},
    act(a,j){
      if(this.state.end||a!=='connectAt'||!r.options(this.state.cells).includes(j))return false
      history.push(r.turn(this.state.cells,j));return true
    },
    undo(){history.pop()},
    back(){do{this.undo()}while(history.some(({j},i)=>j!==r.path[i]))},
    guide(){
      const diverged=history.some(({j},i)=>j!==r.path[i])
      return diverged?[['sgUndo']]:[['connectAt',r.path[history.length]]]
    }}
}

const desc={type:'策略博弈',round,verb:'已用',unit:'步'}
const end='小狗会先争取立刻赢，再挡你下一步能赢的位置，其他时候偏爱中间。只数你落子的次数。输了可以退回重选。'
export const drop={...desc,no:48,id:'drop',name:'四子连线',icon:'ball',art:['ball','cat','ball'],
  levels:[
    ['排排坐',4,2,'22021101',[6]],
    ['空一格',4,2,'20221011',[5]],
    ['往上叠',4,4,'0000001000120212',[2]],
    ['斜坡',5,4,'00000010000110021222',[1]],
    ['先别急',5,4,'00000020200102011120',[3,7]],
    ['守住缺口',5,4,'00000212001110012202',[18,0]],
    ['挡在上面',5,4,'00000000202102011120',[3,7]],
    ['垫脚石',6,5,'000000000020002010001012012012',[19,2,21]],
    ['两头都能走',6,5,'000000000000000000010001221212',[20,21,18]],
    ['斜着看',6,5,'000000000000002000001010121220',[8,29,15]],
    ['海边小镇',7,6,'000000000000000000000010000002001002120102',[30,23,24,18]],
    ['双重威胁',7,6,'000000000000000000000000000000000002121201',[31,29,30,28]],
    ['新棋局',7,6,'000000000000000000000000001000000100001222',[31,37,32,34]],
    ['靠近中心',7,6,'000000000000000000000000000000100000210200',[35,31,29,28]],
    ['先占一列',7,6,'000000000000000000000000000020000001000000',[38,39,37,40]],
    ['整盘对战',7,6,'000000000000000000000000000000000000000000',[38,36,37,35]]
  ].map(([title,w,h,cells,path])=>({...fieldFor(w,h,false),title,start:Array.from(cells,Number),path,opening:'点一列落蓝子，横竖或斜着先连四个。'})),groups:['补一颗','先挡住','两条路','开局对战'],
  rules:()=>sentences('你是蓝色圆子，先选一列。棋子落到这一列最低的空位。小狗用橙色叉子。',
    '横、竖或斜着先连四个就赢。棋盘满了还没连四算平局，退回重试。',end)}
export const hexagon={...desc,no:50,id:'hexagon',name:'六角连通棋',icon:'water',art:['water','diamond','water'],
  levels:[
    ['牵个手',2,2,'2010',[1]],
    ['走斜线',2,2,'2100',[2]],
    ['海湾',3,3,'210102000',[2]],
    ['两岸',3,3,'220112010',[2]],
    ['拦截',3,3,'102020100',[7,8]],
    ['争一格',3,3,'002010012',[5,6]],
    ['抢先',3,3,'201200010',[6,5]],
    ['斜路',3,3,'000000210',[1,2,0]],
    ['小棋盘',3,3,'000000000',[1,2,0]],
    ['两头走',4,4,'2000000012010102',[12,14]],
    ['沿岸航行',4,4,'0212002010000010',[9,10,11]],
    ['架一座桥',4,4,'0010000002102000',[1,3,0]],
    ['替代路线',4,4,'1000000000020000',[1,6,2,3]],
    ['四排蜂巢',4,4,'0000000000000000',[1,2,3,0]],
    ['五色港',5,5,'0100002000000010202000100',[2,3,4,0]],
    ['远洋航线',5,5,'0000000000000000000000000',[1,2,3,4,0]]
  ].map(([title,w,h,cells,path])=>({...fieldFor(w,h,true),title,start:Array.from(cells,Number),path,opening:'蓝圆连左右，橙叉连上下。你先走。'})),groups:['一步过河','上下阻击','留条后路','全盘对弈'],
  rules:()=>sentences('你先点一个空格，放下蓝色圆子。小狗放橙色叉子。每次只能占一个空格。',
    '共用一条边的同色格子可以连起来。你要连通左右蓝边，小狗要连通上下橙边。谁先连通谁赢。',end)}
