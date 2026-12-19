import {button,i} from './views.js'
import {tileGrid,pos,point,segment,routeMap} from './tileView.js'
import './chess.css'

export function skylineBoard(g,tip){
  const {r,won}=g,n=r.n
  const [move,pick]=tip===2?g.guide()[0]:[]
  function clue(k){
    const status=g.check(k)
    return `<b class="sky-edge ${status<0?'wrong':''}">${r.clues[k]||''}${status?'<small>'+(status>0?'✓':'×')+'</small>':''}</b>`
  }
  let html='<span></span>'+r.lines.slice(n,n*2).map((_,k)=>clue(n+k)).join('')+'<span></span>'
  for(const j of r.all){
    if(!r.x(j))html+=clue(r.y(j))
    const v=g.values[j]
    const building=v?`<b style="--height:${v/n}">${v}</b>`:''
    html+=r.fixed[j]?`<span class="sky-fixed">${building}</span>`:button('skyLot:'+j,building,
      (g.first===j?'sky-pick ':'')+(move==='skyLot'&&pick===j?'marked':''),pos(r,j)+(v?'，'+v+'层':'空地'),won)
    if(r.x(j)===n-1)html+=clue(2*n+r.y(j))
  }
  html+='<span></span>'+r.lines.slice(3*n).map((_,k)=>clue(3*n+k)).join('')+'<span></span>'
  const options=r.lines.slice(0,n).map((_,k)=>button('skyHeight:'+(k+1),(k+1)+' 层',
    move==='skyHeight'&&pick===k+1?'marked':'','',!g.pending)).join('')
  return {html:tileGrid(r,html,'sky-board',2,2)+`<div class="sky-options">${options}</div>`,
    line:won?'从每一面看，高楼都排对了！':tip===2?move==='skyHeight'?'试试金框里的高度。':g.values[pick]?'先拆掉金框里的楼。':'点金框里的空地。':tip?'从哪一边只能看到一座楼？':g.pending?'选右边的楼高。':r.clues.some((_,i)=>g.check(i)<0)?'有的方向看见的楼数不对，看看叉号。':undefined}
}

// Keep the whole position visible by default. A player may magnify either
// half of a large board without moving a piece or losing the current hint.
function chessboard(g,cell,line,pick){
  const {r,zoom}=g
  const rows=Math.ceil(r.h/2),start=zoom===2?r.h-rows:0
  const visible=r.all.filter(j=>!zoom||r.y(j)>=start&&r.y(j)<start+rows)
  const body=visible.map(j=>cell(j,(r.x(j)+r.y(j))%2?'dark ':'light ')).join('')
  const html=tileGrid({...r,h:zoom?rows:r.h},body,'chess-grid')
  const outside=pick!=null&&!visible.includes(pick)
  return {html,line:outside?'换到另一半棋盘，看看金框。':line,
    action:r.h>=6?button('boardZoom',['放大上半','看下半','看全盘'][zoom]):''}
}
const gull=`<svg viewBox="0 0 42 42"><path d="M6 20Q19 24 20 13C24 1 38 6 35 19C38 34 22 39 10 30Z" fill="#fff" stroke="#254969" stroke-width="2"/><path d="M5 19Q17 14 27 22Q23 32 12 28Z" fill="#a1cbdf" stroke="#254969" stroke-width="2"/><circle cx="29" cy="12" r="2.4" fill="#254969"/><path d="M34 14L41 18L33 19Z" fill="#ffb533" stroke="#8c4113"/></svg>`
export function queensBoard(g,tip){
  const {r,on,won}=g
  const pick=tip===2?g.guide()[0][1]:null
  const line=won?'海鸥全到齐了，谁也看不到谁！':tip===2?on.has(pick)?'先请金框里的海鸥飞走。':'让一只海鸥落到金框里。':tip?'先找能落脚的位置最少的一行。':undefined
  return chessboard(g,(j,cls)=>r.fixed.includes(j)?`<span class="gull-fixed">${gull}</span>`:
    button('tileTap:'+j,on.has(j)?gull:'',cls+(j===pick?'marked':''),pos(r,j)+(on.has(j)?'海鸥':''),won),line,pick)
}
export function tourBoard(g,tip){
  const {r,won,failed,visited,current}=g
  const [action,pick]=tip===2?g.guide()[0]:[]
  const line=won?'每块地恰好经过一次！':failed?'没有落脚点了。退一步，换条路。':action==='sgUndo'?'试试另一条路线，先退一步。':tip===2?'跳到金框里的格子。':tip?'数数每个落脚点还能往哪儿跳。':undefined
  return {...chessboard(g,(j,cls)=>{
    if(!r.path.includes(j))return '<span class="kn-water">≈</span>'
    const step=visited.indexOf(j)
    return button('knightStep:'+j,j===current?i('cat'):step>=0?step+1:'',cls+(j===pick?'marked ':'')+(step>=0?'visited':''),
      pos(r,j)+(j===current?'小猫':step>=0?'已走':''),won||failed)
  },line,pick),back:'退回重选'}
}
export function trailBoard(g,tip){
  const {r,won,failed,current,left}=g
  const [action,pick]=tip===2?g.guide()[0]:[]
  const links=g.edges.map(([a,b],k)=>segment(r,a,b,left.includes(g.edges[k])?'road':'walked')).join('')
  const nodes=r.nodes.map(j=>point(r,j,button('roadPoint:'+j,j===current?i('cat'):'<b></b>',
    'road-dot'+(j===pick?' marked':'')+(j===g.first?' picked':''),pos(r,j)+(j===current?'小猫':''),won||failed))).join('')
  const line=won?'一笔走完了所有桥！':failed?'没路走了，还有桥没过。回到上个岔路吧。':action==='sgUndo'?'这条路走不通了，退一步。':tip===2?pick===g.first?'点金圈取消选择。':'点金圈里的路口。':tip?'经过一个路口，要用一座桥进、一座桥出。':g.fixing?undefined:
    current==null?'选一个起点，走完所有的桥。':`还有 ${left.length} 座桥，沿实线走。`
  return {html:routeMap(r,links,nodes,'road-map'),line}
}
