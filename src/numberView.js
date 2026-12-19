import {button} from './views.js'
import {ops,show} from './targetGame.js'
import {pos} from './tileView.js'
import './number.css'
export function magicBoard(g,tip){
  const {r,values,won}=g,[act,pick]=tip===2?g.guide()[0]:[]
  const sums=g.sums(),label=k=>`<span class="${sums[k]===15?'fits':sums[k]>15?'excess':''}">${sums[k]}</span>`
  let grid=label(6)+label(3)+label(4)+label(5)+label(7)
  for(const j of r.all){
    if(!r.x(j))grid+=label(r.y(j))
    grid+=r.fixed[j]?`<b>${values[j]}</b>`:button('magicSlot:'+j,values[j]||'',(g.first===j?'picked ':'')+(act==='magicSlot'&&pick===j?'marked':''),pos(r,j),won)
    if(r.x(j)===2)grid+=label(r.y(j))
  }
  const pad=r.all.map(j=>button('magicNum:'+(j+1),j+1,act==='magicNum'&&pick===j+1?'marked':'','',!!values.includes(j+1)||!g.pending)).join('')
  const line=won?'八条线全是十五！':tip===2?act==='magicSlot'&&values[pick]?'先拿走金框里的数字。':'试试金框。':tip?'哪条线上只缺一个数？':g.pending?'选一个没有用过的数字。':!values.includes(0)?'看看还没到十五的线。点数字可以拿回。':undefined
  return {line,html:`<div class="num-wrap"><div class="num-magic">${grid}</div><div class="num-pad">${pad}</div></div>`}
}
export function targetBoard(g,tip){
  const {r,cards,won,failed}=g,[act,pick]=tip===2?g.guide()[0]:[]
  const row=cards.map((v,j)=>button('targetCard:'+j,show(v),(j===g.first?'picked ':'')+(act==='targetCard'&&j===pick?'marked':''),'第'+(j+1)+'张，'+show(v),won||failed)).join('')
  const choices=r.allowed.map(j=>button('cardOp:'+j,ops[j],(g.op===j?'picked ':'')+(act==='cardOp'&&pick===j?'marked':''),'',!g.pending)).join('')
  const line=won?'每张只用一次，正好二十四！':failed?'最后没到二十四。换个组合吧。':
    act==='sgUndo'?'这些牌凑不到二十四，试试退一步。':tip===2?act==='targetCard'&&pick===g.first?'先取消金框里的牌。':'试试金框里的牌或运算。':
    tip?'把二十四拆成两个数相乘，可以是哪两个？':g.pending?g.op==null?'选一种运算。':'再选第二张牌。':undefined
  return {line,html:`<div class="num-target"><div>${row}</div><div class="operators">${choices}</div>
    <small>${g.history.map(s=>s.line).join('　')||'目标 24'}</small></div>`}
}
