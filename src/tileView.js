import {button,i} from './views.js'
import {satisfied} from './beaconGame.js'
import './tiles.css'

export function tileGrid(r,body,cls='',left=0,top=0){
  return `<div class="tg-center"><div class="tg-grid ${cls}" style="--w:${r.w+left};--h:${r.h+top}">${body}</div></div>`
}
export const pos=(r,j)=>`第${r.y(j)+1}行第${r.x(j)+1}列`
export function routeMap(r,links,nodes,cls=''){
  return `<div class="tg-center"><div class="tg-map ${cls}" style="--w:${r.w};--h:${r.h}">
    <svg viewBox="0 0 ${r.w} ${r.h}" preserveAspectRatio="none">${links}</svg>${nodes}</div></div>`
}
export function point(r,j,html){
  return `<div class="tg-point" style="left:${(r.x(j)+.5)*100/r.w}%;top:${(r.y(j)+.5)*100/r.h}%">${html}</div>`
}
export function segment(r,a,b,cls='',dx=0,dy=0){
  return `<line class="${cls}" x1="${r.x(a)+.5+dx}" y1="${r.y(a)+.5+dy}" x2="${r.x(b)+.5+dx}" y2="${r.y(b)+.5+dy}"/>`
}
export function islesBoard(g,tip){
  const {r,degree,won}=g
  const pick=tip===2?g.guide()[0][1]:null
  const links=r.edges.map(({a,b},j)=>{
    const horizontal=r.y(a)===r.y(b)
    return Array.from({length:g.counts[j]},(_,k)=>{
      const d=g.counts[j]===2?(k?-.085:.085):0
      return segment(r,a,b,'pier-rim',horizontal?0:d,horizontal?d:0)+segment(r,a,b,'pier',horizontal?0:d,horizontal?d:0)
    }).join('')
  }).join('')
  const nodes=r.islands.map(j=>{
    const done=degree[j]===r.needs[j]
    return point(r,j,button('joinIsle:'+j,'<b>'+r.needs[j]+(done?'<small>✓</small>':'')+'</b>',
      'tg-isle'+(g.first===j?' picked':'')+(j===pick?' marked':'')+(done?' enough':''),
      pos(r,j)+'，已有'+degree[j]+'座，需要'+r.needs[j]+'座',won))
  }).join('')
  const line=won?'每座岛的桥都够了，也能去任何一座岛了！':tip===2?pick===g.first?'点金圈，先取消选择。':'点金圈里的岛。':tip?'哪座岛能连的方向最少？':g.full?'数量都够了，还有岛没连通。试着改一条桥。':g.pending?
    `已连 ${degree[g.first]} 座，需要 ${r.needs[g.first]} 座。再点另一端。`:undefined
  return {html:routeMap(r,links,nodes),line}
}

const pine='<svg viewBox="0 0 40 40"><path fill="#935733" d="M17 22h6v16h-6z"/><path fill="#238461" stroke="#126148" stroke-width="2" stroke-linejoin="round" d="M20 3 8 20h5L4 30Q20 34 36 30L27 20H32Z"/><path fill="#83da62" d="M20 4 10 19Q20 22 30 19Z"/></svg>'
const tent='<svg viewBox="0 0 40 40"><path d="M19 6 2 34H38L22 6Z" stroke="#94451a" stroke-width="2.2" fill="#ffa538" stroke-linejoin="round"/><path fill="#ffdc79" d="M20 7 22 33H4Z"/><path d="M14 33 20 16 26 33" fill="#78422c"/></svg>'
export function campBoard(g,tip){
  const {r,on,won}=g
  const pick=tip===2?g.guide()[0][1]:null
  function label(k){
    const done=r.lines[k].filter(j=>on.has(j)).length===r.targets[k]
    return `<b class="tg-count ${done?'enough':''}">${r.targets[k]}${done?'<small>✓</small>':''}</b>`
  }
  let body='<span></span>'+r.lines.slice(r.h).map((_,j)=>label(r.h+j)).join('')
  for(const j of r.all){
    if(!r.x(j))body+=label(r.y(j))
    body+=r.trees.includes(j)?`<span aria-label="树">${pine}</span>`:button('tileTap:'+j,on.has(j)?tent:'',
      (j===pick?'marked ':'')+(on.has(j)?'pitched':''),pos(r,j)+(on.has(j)?'帐篷':'草地'),won)
  }
  return {html:tileGrid(r,body,'tg-camp',1,1),line:won?'每棵树都有自己的帐篷了！':tip===2?on.has(pick)?'先收起金框里的帐篷。':'试着在金框里搭一顶。':tip?'先看数字零，哪里不能搭帐篷？':undefined}
}
export function beaconBoard(g,tip){
  const {r,on,won}=g
  const pick=tip===2?g.guide()[0][1]:null
  let dark=0
  const body=r.all.map(j=>{
    if(!r.open.includes(j))return `<b class="tg-rock">${r.map[j]==='#'?'':r.map[j]+(satisfied(r,on,j)?'<small>✓</small>':'')}</b>`
    const lit=r.beams[j].some(k=>on.has(k))
    if(!lit)dark++
    return button('tileTap:'+j,on.has(j)?i('star'):lit?'·':'', (lit?'lit ':'')+(j===pick?'marked':''),
      pos(r,j)+(on.has(j)?'有灯':lit?'已照亮':'未照亮'),won)
  }).join('')
  return {html:tileGrid(r,body,'tg-bay'),line:won?'整个海港都亮起来了！':tip===2?on.has(pick)?'先收回金框里的灯。':'在金框里放灯。':tip?'找找看，哪一格能照到的地方最少？':!dark?'海面亮了，还有礁石旁边缺灯。':undefined}
}
