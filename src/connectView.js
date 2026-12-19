import {button} from './views.js'
import {pos} from './tileView.js'
import {millBoard} from './millsGame.js'
import './connect.css'
const token=n=>['','●','×'][n]
function prompt(g,tip){
  const [act,pick]=tip===2?g.guide()[0]:[]
  const line=g.won?'蓝圆连起来了，你赢了！':g.failed?g.state.end==='tie'?'棋盘满了，平局。':'橙叉先连起来了。':act==='sgUndo'?'换一种走法，先退一步。':tip===2?'试试金框里的位置。':
    tip?g.r.hex?'哪两格能互相接替，挡住一格也不怕？':'小狗下一步能连四吗？':undefined
  return {line,pick}
}
export function dropBoard(g,tip){
  const {r,state:s}=g,{pick,line}=prompt(g,tip)
  const free=r.options(s.cells)
  const html=r.lines.slice(r.h).map((column,x)=>{
    const at=column.find(j=>free.includes(j))
    const stack=column.map(j=>`<b class="team-${s.cells[j]} ${s.dog===j?'recent':''}">${token(s.cells[j])}</b>`).join('')
    return at===undefined?`<span>${stack}</span>`:button('connectAt:'+at,stack,at===pick?'marked':'','第'+(x+1)+'列',!!s.end)
  }).join('')
  return {html:`<div class="tg-center"><div class="drop-board" style="--w:${r.w};--h:${r.h}">${html}</div></div>`,line}
}
export function hexagonBoard(g,tip){
  const {r,state:s}=g,{pick,line}=prompt(g,tip)
  const html=r.all.map(j=>{
    const n=s.cells[j]
    return `<div style="left:${r.x(j)+.5*r.y(j)}em;top:${.86*r.y(j)}em" class="hex-slot ${j===pick?'target':''}">
      ${button('connectAt:'+j,token(n),'team-'+n+(s.dog===j?' recent':''),pos(r,j),!!n||!!s.end)}</div>`
  }).join('')
  return {html:`<div class="tg-center"><div class="hex-board" style="--n:${r.w}">${html}</div></div>`,line}
}

function coord(j){
  const a=Math.floor(j/8),b=6-a
  return [[a,a],[3,a],[b,a],[b,3],[b,b],[3,b],[a,b],[a,3]][j%8]
}
export function millsBoard(g,tip){
  const {r,shown:s}=g
  const [act,pick]=tip===2?g.guide()[0]:[]
  const offset=g.zoom===2?3:0,rows=g.zoom?3:6
  const lines=millBoard.roads.map(([a,b])=>{
    const [x,y]=coord(a),[u,v]=coord(b)
    if(Math.min(y,v)<offset||Math.max(y,v)>offset+rows)return ''
    return `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}"/>`
  }).join('')
  const nodes=millBoard.spots.map(j=>{
    const [x,y]=coord(j)
    if(y<offset||y>offset+rows)return ''
    const cls='team-'+s.cells[j]+(g.first===j?' selected':'')+(pick===j?' marked':'')+(g.history.at(-1)?.reply?.[1]===j?' recent':'')
    return `<div style="left:${x/6*100}%;top:${(y-offset)/rows*100}%">${button('millSpot:'+j,token(s.cells[j]),cls,
      '第'+(y+1)+'行第'+(x+1)+'列'+['空位','蓝圆','橙叉'][s.cells[j]],!!s.end)}</div>`
  }).join('')
  const line=g.won?'蓝圆获胜！':g.failed?s.end==='tie'?'走满四十步，平局。':'小狗赢了，换条路试试。':
    act==='sgUndo'?'换一条路线，先退一步。':tip===2?'试试金圈里的位置。':tip?'看看哪条线上已经有两颗蓝子。':
    g.move?'成三了！点一颗橙叉取走。':g.pending?'点要去的空位。':s.stock[1]?`手里还有 ${s.stock[1]} 颗。点空位放蓝子。`:undefined
  const outside=pick!=null&&(coord(pick)[1]<offset||coord(pick)[1]>offset+rows)
  return {line:outside?'换到另一半棋盘，看看金圈。':line,
    action:button('boardZoom',['放大上半','看下半','看全盘'][g.zoom]),
    html:`<div class="tg-center"><div class="mills-board ${g.zoom?'expanded':''}"><svg viewBox="0 ${offset} 6 ${rows}" preserveAspectRatio="none">${lines}</svg>${nodes}</div></div>`}
}
