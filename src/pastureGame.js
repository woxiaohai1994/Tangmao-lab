import {grid,sentences} from './tileGame.js'

// Upper case marks the position of the area clue. The other cells
// supply a sample tiling, not a constraint on the player's rectangles.
const levels=[
 ['两道围栏','Aa/bB'],['靠着草坡','Ab/ab/aB'],['新邻居','AaB/Ccb'],['沿着小溪','aAab/CccB'],
 ['小山坡','aAb/aab/cCB'],['羊群排队','Aabb/aaBb/cCdD'],['三道坡','AaBbc/aabbC/DddeE'],['留一块草','aABbc/aabbC/dDEee'],
 ['羊倌的家','aaBbcC/AaDdef/ggddEF/GgHhhh'],['河边牧场','aaAbbC/ddeBbc/DdEfgg/hHhFGg'],
 ['小路两旁','aAbbccD/aaBbCcd/eeFfGgH/Eeffggh'],['新围栏','aAbBcdd/aaeeCdD/FfEeGgg/ffIiiJj'],
 ['分草地','aAbccdD/aaBCcEe/ffgggee/FfGggHh/IiijJKk'],['隔岸牧场','aaBbcCdD/AabbEeff/gGhheeFf/iiHhJkkK/IiLljMmm'],
 ['丰收季','AaabbCcDd/aaaBbeefF/ggHhheEii/GgJkkllIi/MmjKkLlnN'],['山间农场','aAabBccDd/eeFbbCcgg/EefHhiiGg/jJkkLIimM/NnKklOooo']
].map(([title,pattern])=>{
  const r=grid(pattern.split('/')),cells=pattern.replaceAll('/','')
  const solution=[],clues={}
  for(const j of r.all)if(/[A-Z]/.test(cells[j])){
    const group=r.all.filter(k=>cells[k].toLowerCase()===cells[j].toLowerCase())
    solution.push(group)
    clues[j]=group.length
  }
  return {...r,title,solution,clues,opening:'点两个对角围牧场。一个数字管一块地。'}
})
export function rect(r,a,b){
  const between=(x,l,h)=>(x-l)*(x-h)<=0
  return r.all.filter(j=>between(r.x(j),r.x(a),r.x(b))&&between(r.y(j),r.y(a),r.y(b)))
}
function round(r){
  const history=[],plots=[]
  function flip(plot){
    const i=plots.indexOf(plot)
    if(i<0)plots.push(plot)
    else plots.splice(i,1)
  }
  return {r,plots,history,first:null,optimal:r.solution.length,
    get pending(){return this.first!==null},
    get won(){return plots.flat().length===r.all.length},
    act(a,j){
      if(this.won||a!=='fenceCorner'||!r.all.includes(j))return false
      const old=plots.find(p=>p.includes(j))
      if(!this.pending){
        if(old){history.push(old);flip(old)}
        else this.first=j
        return true
      }
      if(this.first===j&&r.clues[j]!==1){this.first=null;return true}
      const area=rect(r,this.first,j),numbers=area.filter(k=>k in r.clues)
      if(plots.flat().some(k=>area.includes(k)))return '围栏不能重叠。'
      if(numbers.length!==1)return '牧场里要有且只有一个数字。'
      if(area.length!==r.clues[numbers[0]])return `围了${area.length}格，数字要${r.clues[numbers[0]]}格。`
      history.push(area);flip(area);this.first=null;return true
    },
    undo(){if(this.pending)this.first=null;else if(history.length)flip(history.pop())},
    guide(){
      const same=(p,q)=>p.join()===q.join()
      const extra=plots.find(p=>!r.solution.some(q=>same(p,q)))
      const next=r.solution.find(p=>!plots.some(q=>same(p,q)))
      const a=next[0],b=next.at(-1)
      const steps=extra?[extra[0]]:[a,b]
      if(this.pending){
        if(!extra&&(this.first===a||this.first===b))return [['fenceCorner',this.first===a?b:a]]
        steps.unshift(this.first)
      }
      return steps.map(j=>['fenceCorner',j])
    }}
}
export const pasture={no:36,id:'pasture',name:'分割牧场',type:'图形空间',icon:'sheep',art:['sheep','seed','sheep'],
  levels,groups:['小围栏','数格子','横竖搭配','山间农场'],round,verb:'已用',unit:'步',
  rules:r=>sentences('点长方形的两个对角围一块地。长条就点两头。点原格取消。每块里只有一个数字，它说的是这块地有几格。',
    '围栏不能重叠，也不能留空。点围好的地块可以拆掉。围或拆都算一步。',
    '用'+r.solution.length+'块牧场铺满所有格子就赢了。')}
