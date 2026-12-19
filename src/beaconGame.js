import {grid,toggleRound,sentences} from './tileGame.js'
export function harbor(title,board){
  const f=grid(board.split('/')),map=board.replaceAll('/','')
  const open=f.all.filter(j=>'.*'.includes(map[j])),solution=open.filter(j=>map[j]==='*')
  const clues=f.all.filter(j=>/[0-4]/.test(map[j]))
  const beams=f.all.map(j=>[j])
  for(const line of f.lines){
    let seen=[]
    for(const j of line){
      if(!open.includes(j)){seen=[];continue}
      for(const k of seen){beams[j].push(k);beams[k].push(j)}
      seen.push(j)
    }
  }
  return {...f,title,open,map,beams,solution,clues,opening:clues.length?'照亮海面，礁石数字是旁边的灯数。':'点海面放灯，照亮每一格。灯不能互照。'}
}
const levels=[
 ['第一束光','*./.#'],
 ['绕过礁石','..*/*#.'],
 ['小湾','.*./*..'],
 ['两排灯','*.#./.#.*'],
 ['曲折浅滩','...*/.##./*..#'],
 ['长堤','*..../.*.#./..#.*'],
 ['回头湾','.#*#.*/.#.*../*.#.#.'],
 ['远处的光','#..*.#/.#...*/*...../.##.#.'],
 ['数字礁石','02*./1*../0..0'],
 ['禁灯区','*1..*/.00../0..*1'],
 ['南岸灯塔','00..0/0..*1/..*2./0...*'],
 ['相邻的灯','0.*200/1..*../*.0..0/....*.'],
 ['暗礁群','.*20.#0/.2*..00/*..1*../.#00.*.'],
 ['双重约束','*..0.0.*/2*.2*.../0.#*.00./0.01.00.'],
 ['海上繁星','1*#1.*../..1*...0/.0..0.00/*......0/1.*101*1'],
 ['灯火通明','*.1*...../10..1*..0/.0..0.10./*....1*1./..*..0..*'],
].map(pair=>harbor(...pair))

export function satisfied(r,on,j){
  return r.near[j].filter(k=>on.has(k)).length===Number(r.map[j])
}
function round(r){
  return toggleRound(r,(on,j)=>{
    if(!r.open.includes(j))return '灯只能放在水面上。'
    if(r.beams[j].some(k=>on.has(k)))return '两盏灯不能照到对方。'
    if(r.clues.some(k=>r.near[k].includes(j)&&satisfied(r,on,k)))return '这块礁石旁边的灯已经够了。'
  },on=>r.open.every(j=>r.beams[j].some(k=>on.has(k)))&&r.clues.every(j=>satisfied(r,on,j)))
}
export const beacon={no:33,id:'beacon',name:'灯塔照明',type:'图形空间',icon:'star',art:['water','star','water'],
  levels,groups:['点亮水面','礁石挡光','礁石数字','海港之夜'],round,verb:'已用',unit:'步',
  rules:r=>sentences('点海面放灯，再点收回。灯光沿横竖方向照到边界或礁石为止，灯不能照到别的灯。',
    r.clues.length&&'礁石上的数字是它上下左右紧挨着的灯数，斜角不算。够了会打勾。',
    '满足条件，照亮所有水面就能过关。放灯或收灯都算一步，越少越好。')}
