import {grid,toggleRound,sentences} from './tileGame.js'

const levels=[
 ['树旁安家','^T/..'],['靠哪一边','.../.T^'],['两顶帐篷','..^/^TT'],['留出距离','..../^T^T'],
 ['角落营地','^T../T..^/^..T'],['三棵树','..^T^/..T../T^...'],['谁的绳子','...T^/^T^.T/..T.^'],['长长一排','..T^../....../^T^T^T'],
 ['树林深处','...T^/^T^../..T../..^T.'],['篝火晚会','..T^../T^..../....^T/^T^T..'],
 ['隔行相望','^T...T./...^T^./T^.T.../...^...'],['星夜扎营','^..T.../T..^T^./T^....T/....^T^'],
 ['森林小径','..T...^/^T^...T/T....T^/^....../....T^.'],['松树坡','^T^T^.T./....T.^./...^..../T^.T..../....T^..'],
 ['山谷来客','.....^T../T^.....^T/........./^T^T^.T../..T...^T^'],['满山灯火','.....^T^./.^T..T.T./..T.^..^./^T^.T..../...T^T^..']
].map(([title,board])=>{
  const f=grid(board.split('/')),cells=board.replaceAll('/','')
  const trees=f.all.filter(j=>cells[j]==='T'),solution=f.all.filter(j=>cells[j]==='^')
  const targets=f.lines.map(line=>line.filter(j=>solution.includes(j)).length)
  return {...f,title,trees,solution,targets,opening:'看行列数字，给每棵树搭一顶帐篷。'}
})

// Reassign a tent along an alternating path if its first tree is already occupied.
export function paired(r,on){
  const owners=new Map()
  function place(j,tried){
    for(const k of r.near[j]){
      if(!r.trees.includes(k)||tried.has(k))continue
      tried.add(k)
      if(!owners.has(k)||place(owners.get(k),tried)){owners.set(k,j);return true}
    }
    return false
  }
  return [...on].every(j=>place(j,new Set()))
}
function round(r){
  return toggleRound(r,(on,j)=>{
    if(r.trees.includes(j))return '树上不能搭帐篷。'
    if(!r.near[j].some(k=>r.trees.includes(k)))return '要挨着一棵树，斜角不算。'
    if([...on].some(k=>Math.abs(r.x(j)-r.x(k))<=1&&Math.abs(r.y(j)-r.y(k))<=1))return '帐篷挨得太近了，斜角也要隔开。'
    if(r.lines.some((line,i)=>line.includes(j)&&line.filter(k=>on.has(k)).length>=r.targets[i]))return '这行或这列已经够了。'
    if(!paired(r,[...on,j]))return '有帐篷抢同一棵树，换个地方吧。'
  },on=>on.size===r.trees.length)
}
export const camp={no:32,id:'camp',name:'帐篷和树',type:'图形空间',icon:'seed',art:['seed','house','seed'],
  levels,groups:['树下扎营','数一数','一一配对','山谷露营'],round,verb:'已用',unit:'步',
  rules:r=>sentences('点草地搭帐篷，再点收起。每棵树要配一顶上下左右紧挨着它的帐篷。',
    '一棵树只能配一顶。帐篷之间不能挨着，连斜角也不行。',
    '左边和上面的数字是每行、每列要搭的顶数，够了会打勾。搭好'+r.trees.length+'顶就赢了。每次搭或收算一步。')}
