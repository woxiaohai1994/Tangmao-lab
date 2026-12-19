import {range,sentences} from './tileGame.js'
import {sum} from './fairGame.js'
export function contest(r,team){
  const battles=r.rivals.map(opp=>team.map((n,j)=>Math.sign(n-opp[j])))
  const wins=battles.flat().filter(n=>n>0).length
  const losses=battles.flat().filter(n=>n<0).length
  return {battles,wins,losses}
}
const levels=[
 ['先守两岛','002'],['三座岛','300'],['守住海岸','103'],['避开强手','041'],
 ['分成三队','222'],['一边多','314'],['分散','252'],['十名守卫','532'],
 ['两场对决','600 060'],['变换阵形','421 142'],['不同强手','530 035'],['三路人马','532 145'],
 ['轮换攻守','622 262 226'],['三次拔河','532 334 181'],['海岸巡逻','046 253 532'],['三岛联赛','613 352 424 082']
].map(([title,text])=>{
  const rivals=text.split(' ').map(s=>Array.from(s,Number))
  return {title,rivals,n:sum(rivals[0]),opening:rivals.length===1?'分好守卫。每座岛人多的一边得一分。':'同一套阵形应对每一排，比总分。'}
})
function round(r){
  const history=[]
  let best
  for(let a=0;a<=r.n;a++)for(let b=0;b<=r.n-a;b++){
    const team=[a,b,r.n-a-b],{wins,losses}=contest(r,team)
    if(wins>losses&&(!best||wins>best.wins))best={wins,team}
  }
  return {r,history,optimal:best?.wins,
    get pending(){return history.length===1},
    get available(){return r.n-(history[0]??0)},
    get team(){return [...history,this.available-(history[1]??0)]},
    get result(){return history.length===2?contest(r,this.team):null},
    get points(){return this.result?.wins??0},
    get won(){return !!this.result&&this.points>this.result.losses},
    get failed(){return !!this.result&&!this.won},
    act(a,j){
      if(a!=='guardCount'||this.result||!range(this.available+1).includes(j))return false
      history.push(j);return true
    },
    undo(){history.pop()},
    back(){this.undo()},
    guide(){
      if(this.pending&&history[0]!==best.team[0])return [['sgUndo']]
      return [['guardCount',best.team[history.length]]]
    }}
}
export const defense={no:60,id:'defense',name:'三岛布防',type:'分享合作',icon:'house',art:['house','house','house'],
  levels,round,verb:'得分',unit:'分',maximize:true,groups:['守住两岛','分配人手','一阵多用','三岛联赛'],
  rules:r=>sentences('双方各有'+r.n+'人。下方每排是一场对手已经定好的阵形。你要用同一套阵形应对'+r.rivals.length+'场。',
    '点人数，先分给左岛，再分给中岛。剩下的全去右岛。双方同时出阵。',
    '每场逐岛比较，人数多的一边得一分，同样多都不得分。总分更高才过关。平手或输了可退回调整。')}
