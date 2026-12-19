import {button} from './views.js'
import {tileGrid,pos,routeMap,segment,point} from './tileView.js'
import './shore.css'

export function coastBoard(g,tip){
  const {r,won}=g
  const pick=tip===2?g.guide()[0][1]:null
  const lines=r.edges.map(([a,b],j)=>segment(r,a,b,g.on.has(j)?'shore':'guide')).join('')
  const dots=r.all.map(j=>point(r,j,button('coastDot:'+j,'<b></b>',
    'shore-dot'+(j===pick?' marked':'')+(j===g.first?' active':''),pos(r,j)+(g.first===j?'已选':''),won))).join('')
  const counts=r.faces.map(f=>f.n===undefined?'':`<b class="shore-count" style="top:${100*(r.y(f.j)+1)/r.h}%;left:${100*(r.x(f.j)+1)/r.w}%">${f.n}${f.n===g.count(f)?'✓':''}</b>`).join('')
  return {html:routeMap(r,lines,counts+dots,'shore-map'),line:won?'沿着海岸走一圈，回到了起点！':tip===2?
    g.first===pick?'点金圈取消选择。':'试着点金圈。':tip?'一个点只能连两条线。先看看角落的数字。':g.pending?'点相邻的点画线或擦线。':g.fits?'数字够了，检查线头和小圈。':undefined}
}
export function mosaicBoard(g,tip){
  const {r,won}=g
  const [move,pick]=tip===2?g.guide()[0]:[]
  function label(k){
    return `<b class="paint-label ${g.fits(k)?'fits':''}">${r.clues[k].join(k<r.h?' ':'<br>')}</b>`
  }
  let body='<span></span>'+r.lines.slice(r.h).map((_,j)=>label(r.h+j)).join('')
  for(const j of r.all){
    if(!r.x(j))body+=label(r.y(j))
    const paint=g.on.has(j),empty=g.cross.has(j)
    body+=button('paintCell:'+j,empty?'×':'',(j===pick?'marked ':'')+(paint?'painted':''),
      pos(r,j)+(paint?'涂色':empty?'标空':'空白'),won)
  }
  const mode=g.mark?'标空':'涂色'
  return {html:tileGrid(r,body,'tg-mosaic',1,1),line:won?'每行每列都对上了！看看你画出了什么？':tip===2?
    move==='paintMode'?'先换工具。':g.on.has(pick)||g.cross.has(pick)?'擦去金框里的标记。':'在金框里涂色。':tip?'最长的一段放到两头，哪几格都要涂？':g.mark?'现在标空，再点一下擦掉叉。':undefined,
    action:button('paintMode','换成'+(g.mark?'涂色':'标空'),move==='paintMode'?'marked':'','当前'+mode)}
}
export function pastureBoard(g,tip){
  const {r,won}=g
  const pick=tip===2?g.guide()[0][1]:null
  const body=r.all.map(j=>{
    const p=g.plots.find(p=>p.includes(j))
    let cls=j===g.first?'picked ':''
    if(p){
      cls+='fenced shade'+(g.plots.indexOf(p)%5)
      for(const [k,d] of [[-1,'left'],[1,'right'],[-r.w,'top'],[r.w,'bottom']])
        if(!r.near[j].includes(j+k)||!p.includes(j+k))cls+=' rim-'+d
    }
    return button('fenceCorner:'+j,r.clues[j]||'',cls+(j===pick?' marked':''),
      pos(r,j)+(r.clues[j]?'，面积'+r.clues[j]:'')+(p?'，已围好':''),won)
  }).join('')
  return {html:tileGrid(r,body,'tg-pasture'),line:won?'每群羊都有自己的牧场了！':tip===2?
    pick===g.first?'点金框取消选择。':g.plots.flat().includes(pick)?'先拆掉金框所在的围栏。':'点金框里的角。':tip?'先找小数字，能横放还是竖放？':g.pending?'再点对角，长条就点另一头。':undefined}
}
