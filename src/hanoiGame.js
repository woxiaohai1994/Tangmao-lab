import {steps,routesTo} from './stepGame.js'

// Each digit locates a disc, starting with the smallest.
const levels=[
  ['两层塔','00'],['搬到中间','11',3,0],['先搬哪层','010'],['三层塔','000'],
  ['散落的盘','0210'],['再叠一层','0000'],['中途接手','20110',3,1],['五层高塔','00000'],
  ['第四根柱','0000',4],['错落有致','31020',4,1],['分两处放','00000',4],['六层彩塔','000000',4],
  ['只走相邻','00',3,2,'near'],['沿桥搬运','000',3,2,'near',4],['单向绕圈','000',3,2,'cycle',2],['四层环岛','0000',3,2,'cycle',0]
].map(([title,start,pegs=3,to=pegs-1,mode='free',slack])=>({
  title,start,pegs,to,mode,slack,goal:String(to).repeat(start.length),
  opening:`把所有圆盘搬到${to+1}号柱。先点哪一根？`
}))
const allowed=(r,from,to)=>from!==to&&(r.mode==='free'||(r.mode==='near'?Math.abs(from-to)===1:to===(from+1)%r.pegs))
function rules(r){
  const lines=[r.opening,'先点起点，再点终点。一次只能搬最上面的一个盘。','大盘不能放在小盘上。']
  if(r.mode==='near')lines.push('只能在相邻两根柱子之间搬。')
  if(r.mode==='cycle')lines.push('只能从一到二、二到三、三到一，按箭头搬。')
  if(r.slack!==undefined)lines.push('最多搬'+round(r).limit+'次。')
  return lines.map(text=>({text}))
}
const replace=(s,j,n)=>s.slice(0,j)+n+s.slice(j+1)
function round(r){
  const paths=routesTo(r.goal,state=>{
    const prev=[]
    for(let to=0;to<r.pegs;to++){
      const disc=state.indexOf(to)
      if(disc<0)continue
      for(let from=0;from<r.pegs;from++){
        const roof=state.indexOf(from)
        if(allowed(r,from,to)&&(roof<0||roof>disc))
          prev.push([replace(state,disc,from),[['peg',from],['peg',to]]])
      }
    }
    return prev
  })
  const g=steps(r,paths)
  g.act=function(act,j){
    if(this.failed||this.won)return false
    if(act==='rewind'&&this.late){this.back();return true}
    if(act!=='peg'||!Number.isInteger(j)||j<0||j>=r.pegs)return false
    const from=this.selected,roof=this.state.indexOf(j)
    if(!this.pending){
      if(roof<0)return '空柱上没有盘，先选有盘的柱子。'
      this.selected=j
      return true
    }
    if(from===j){this.selected=null;return true}
    if(!allowed(r,from,j))return r.mode==='near'?'这次只能搬到相邻的柱子。':'沿箭头方向搬吧。'
    const disc=this.state.indexOf(from)
    if(roof>=0&&roof<disc)return '大盘不能压小盘，换根柱子吧。'
    return this.commit(replace(this.state,disc,j))
  }
  return g
}
export const hanoi={id:'hanoi',no:6,name:'汉诺塔',icon:'tower',art:['tower'],type:'路线规划',
  levels,groups:['先搬小盘','层层叠高','四根柱子','搬运方向'],verb:'已搬',rules,round}
