import {i,button} from './views.js'
import {tileGrid,point,segment,routeMap,pos} from './tileView.js'
import './take.css'

export function takeBoard(g,tip){
  const {r,choosing,state:s,won,failed}=g
  const [act,pick]=tip===2?g.guide()[0]:[]
  const body=r.all.map(j=>{
    const y=r.y(j),x=r.x(j)
    if(x>=s.rows[y])return s.before&&x<s.before[y]?'<span class="tk-gone">○</span>':'<span></span>'
    const bitter=r.bitter&&j===r.w*(r.h-1)
    const icon=r.bitter?bitter?'×':'':i('moonShell')
    return button('takePiece:'+j,icon,(act==='takePiece'&&j===pick?'marked ':'')+(bitter?'tk-bitter':''),
      pos(r,j)+(bitter?'苦块':r.bitter?'巧克力':'，拿走'+(s.rows[y]-x)+'颗'),choosing||won||failed)
  }).join('')
  let line=won?r.bitter?'小狗只剩下苦块了，你赢了！':'最后一颗是你的！':failed?r.bitter?'你吃到了苦块，试着留给小狗。':'小狗拿到了最后一颗。':undefined
  if(tip===2)line=act==='sgUndo'?'这个局面小狗能赢。试试退一步。':choosing?'试试金框里的顺序。':r.bitter?'试试金框里的这一块。':'试试金框里的这颗石子。'
  else if(tip)line=r.bitter?'怎样让小狗只能吃苦块？':'先看看，有没有两堆一样多？'
  else if(!line&&s.reply!=null)line=r.bitter?'小狗吃掉了淡色圈里的巧克力。轮到你了。':`小狗拿走了 ${s.before[r.y(s.reply)]-s.rows[r.y(s.reply)]} 颗。轮到你了。`
  const action=choosing?[1,0].map(j=>button('takeFirst:'+j,j?'我先拿':'小狗先拿',act==='takeFirst'&&j===pick?'tk-first':'')).join(''):''
  return {html:tileGrid(r,body,r.bitter?'tk-choc':'tk-stones'),line,action}
}
function outcome(g,dog,tip){
  return g.won?g.points===dog?'平分，双方打成了平手！':'你的分更多，赢了！':g.failed?'小狗的分更多，回去换个选择吧。':tip===2?'试试金框里的位置。':undefined
}
export function endsBoard(g,tip){
  const {r,state:s,done}=g,pick=tip===2?g.guide()[0][1]:null
  const coins=r.coins.map((v,j)=>{
    const free=j>=s.l&&j<=s.h,owner=j===s.choice?'cat':j===s.reply?'dog':''
    if(!free)return `<span class="tk-slot">${owner?i(owner)+v:''}</span>`
    return button('endCoin:'+j,v,(pick===j?'marked ':'')+(j===s.l||j===s.h?'tk-end':''),'取'+v+'分',done||j!==s.l&&j!==s.h)
  }).join('')
  return {line:outcome(g,s.dog,tip)||(tip?'拿走一枚之后，会给小狗哪两个选择？':undefined),
    html:`<div class="tk-row" style="--n:${r.coins.length}"><b>${i('cat')} 你 ${s.me}　${i('dog')} 小狗 ${s.dog}</b><div>${coins}</div></div>`}
}
export function dotsBoard(g,tip){
  const {r,state:s}=g,pick=tip===2?g.guide()[0][1]:null
  const links=r.edges.map(([a,b],j)=>segment(r,a,b,s.lines[j]===1?'dot-cat':s.lines[j]===2?'dot-dog':r.fixed.includes(j)?'dot-fixed':'dot-open')).join('')
  const dots=r.all.map(j=>point(r,j,button('dotEnd:'+j,'<b></b>',
    'road-dot'+(j===pick?' marked':'')+(j===g.first?' picked':''),pos(r,j),g.done))).join('')
  const owned=r.squares.map(({j},k)=>s.owners[k]?`<span class="dot-owner" style="top:${100*(r.y(j)+1)/r.h}%;left:${100*(r.x(j)+1)/r.w}%">${i(s.owners[k]===1?'cat':'dog')}</span>`:'').join('')
  return {html:routeMap(r,links,owned+dots,'dot-map'),line:outcome(g,g.dog,tip)||
    (tip?'哪一格只差最后一条边？':g.pending?'再点横着或竖着紧挨的点。':g.history.length?`小猫 ${g.points}　小狗 ${g.dog}　${s.again?'封好了，再走一次！':'轮到你了。'}`:undefined)}
}
