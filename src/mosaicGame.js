import {grid,sentences} from './tileGame.js'
export function runs(line,on){
  const lengths=[]
  let n=0
  for(const j of line){
    if(on.has(j))n++
    else if(n){lengths.push(n);n=0}
  }
  if(n)lengths.push(n)
  return lengths.length?lengths:[0]
}
const levels=[
 ['小小一笔','.#/..'],['两块颜色','##./...'],['直角','.#./.##'],['方窗','.##/.##/...'],
 ['小阶梯','##../.##./..##'],['向上走','.#./###/.#.'],['三角旗','####/###./##../#...'],['小屋','..#../.###./#####/.###.'],
 ['两颗牙','#..#/####/.##.'],['小窗户','####/#..#/#..#/####'],['新芽','##..##/.####./..##../..##..'],['小船','...#.../...##../...###./#######/.#####.'],
 ['深海','.###..#/#.###.#/#######/.###..#'],['耳朵','.#...#./.#...#./.#####./##.#.##/.#####.'],
 ['心愿','.##..##./########/.######./..####../...##...'],['灯火','..#...#../.###.###./##.###.##/.#######./..#.#.#..']
].map(([title,pattern])=>{
  const r=grid(pattern.split('/')),cells=pattern.replaceAll('/','')
  const solution=r.all.filter(j=>cells[j]==='#')
  const clues=r.lines.map(line=>runs(line,new Set(solution)))
  return {...r,title,clues,solution,opening:'看左边和上面的数字，点格子涂色。'}
})
function round(r){
  const history=[],on=new Set(),cross=new Set()
  function flip(set,j){if(!set.delete(j))set.add(j)}
  return {r,history,on,cross,mark:false,optimal:r.solution.length,
    get used(){return history.filter(h=>h.set===on).length},
    fits(i){return runs(r.lines[i],on).join()===r.clues[i].join()},
    get won(){return r.lines.every((_,i)=>this.fits(i))},
    act(a,j){
      if(this.won)return false
      if(a==='paintMode'){this.mark=!this.mark;return true}
      if(a!=='paintCell'||!r.all.includes(j))return false
      const set=this.mark?cross:on
      if((this.mark?on:cross).has(j))return this.mark?'这里涂过色了，先用画笔擦掉。':'这里打了叉，先切换到标空擦掉。'
      flip(set,j);history.push({set,j});return true
    },
    undo(){if(history.length){const {set,j}=history.pop();flip(set,j)}},
    guide(){
      const j=[...on].find(j=>!r.solution.includes(j))??r.solution.find(j=>!on.has(j))
      return [...(this.mark!==cross.has(j)?[['paintMode']]:[]),['paintCell',j]]
    }}
}
export const mosaic={no:35,id:'mosaic',name:'方块画',type:'图形空间',icon:'flower',art:['flower','parrot','flower'],
  levels,groups:['涂一涂','长长一段','留出间隔','图画猜想'],round,verb:'已用',unit:'步',
  rules:r=>sentences('点格子涂色，再点擦掉。左边从左到右，上面从上到下，每个数字是一段连续的色块有几格。零表示留空。',
    r.clues.some(c=>c.length>1)&&'两个数字代表两段，中间至少隔一格空白。',
    '每行每列都符合数字就过关。涂色或擦色各算一步。可以切换到标空，给空格打叉或擦去叉，这些不计步。')}
