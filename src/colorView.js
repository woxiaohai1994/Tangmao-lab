import {button} from './views.js'
import {range} from './tileGame.js'
import {tileGrid,pos} from './tileView.js'
import {colors,flooded} from './colorGame.js'
import './color.css'

function palette(g,tip,flow){
  const {r,won}=g
  const [act,pick]=tip===2?g.guide()[0]:[]
  const type=flow?'flowColor':'pickBrush',active=flow?g.cells[0]:g.brush
  const brush=range(r.n).map(j=>button(type+':'+j,`<span class="ink-${j}"></span>${colors[j]}`,
    (act===type&&j===pick?'marked ':'')+(active===j?'active':''),colors[j],won||flow&&active===j)).join('')
  return `<div class="ink-palette">${brush}</div>`
}
export function coloringBoard(g,tip){
  const {r,won,cells}=g
  const [act,pick]=tip===2?g.guide()[0]:[]
  const body=r.all.map(j=>{
    const k=r.codes[j],v=cells[k],fixed=r.values[k]!==-1
    const first=r.codes.indexOf(k)===j
    let cls='ink-'+v
    for(const [direction,step] of [['l',-1],['r',1],['u',-r.w],['d',r.w]]){
      if(!r.near[j].includes(j+step)||r.codes[j+step]!==k)cls+=' rim-'+direction
    }
    if(act==='regionCell'&&j===pick)cls+=' marked'
    return button('regionCell:'+j,fixed&&first?'<b>固定</b>':'',cls,'第'+(k+1)+'区，'+(v<0?'未填':colors[v]),won||fixed)
  }).join('')
  const line=won?'地图填好了，没有相邻的地区撞色！':act==='sgUndo'?'这样会堵住一块地，先退一步。':tip===2?'试试金框里的位置。':tip?'哪一块地周围的花纹最多？':g.pending?'点要填的地区，再点同一花纹取消。':undefined
  return {line,html:tileGrid(r,body,'ink-map')+palette(g,tip,false)}
}
export function floodBoard(g,tip){
  const {r,cells,won}=g,area=flooded(r,cells)
  const body=cells.map((v,j)=>`<span class="ink-${v} ${area.has(j)?'joined':''}" aria-label="${pos(r,j)+colors[v]}">${j===0?'<b>★</b>':''}</span>`).join('')
  const line=won?'整座岛都连在一起了！':tip===2?'试试金框里的花纹。':tip?'去最远的角落，要换几次花纹？':g.history.length?
    `左上角连起了 ${area.size} 格，还有 ${r.all.length-area.size} 格。`:undefined
  return {line,html:tileGrid(r,body,'ink-flood')+palette(g,tip,true)}
}
