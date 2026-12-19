import {button,i} from './views.js'
import './step.css'

export function hanoiBoard(g,tip){
  const {r,state,selected,pending,won,failed}=g
  const plan=tip===2?g.guide():null
  const [from,to]=plan?.map(([,j])=>j)||[]
  const posts=Array.from({length:r.pegs},(_,j)=>{
    const tower=[...state].map((peg,d)=>+peg===j?`<em style="--disk:${d}">${d+1}</em>`:'').join('')
    const chosen=j===selected,flag=j===r.to
    const top=state.indexOf(j)
    const cls='hn-post'+(chosen?' chosen':'')+(j===from||j===to?' marked':'')+(flag?' goal':'')
    return button('peg:'+j,`<span>${flag?i('star'):''}${j+1}</span><div>${tower}</div>`,cls,
      `${j+1}号柱${flag?'，目标':''}${top<0?'，空':'，顶盘'+(top+1)}${chosen?'，已选':''}`,won||failed)
  }).join('')
  const route=r.mode==='near'?'1 ↔ 2 ↔ 3':r.mode==='cycle'?'1 → 2 → 3 → 1':''
  let line
  if(won)line='圆盘都搬到了星星下面！'
  else if(failed)line='次数用完了，试试换个顺序。'
  else if(tip&&g.late)line='剩下的次数不够，退回还有机会的那一步吧。'
  else if(plan)line=`把${from+1}号柱顶上的盘搬到${to+1}号柱。`
  else if(tip)line='先看看挡在大盘上面的小盘，可以暂时放在哪里？'
  else if(pending)line=`搬起了${state.indexOf(selected)+1}号盘，放在哪根柱子上？`
  else if(g.history.length)line='把盘都搬到'+(r.to+1)+'号柱的星星下面。'
  return {html:`<div class="hn-pegs" style="--height:${state.length}">${posts}</div>${route?'<b class="hn-route">'+route+'</b>':''}`,line,
    action:tip&&g.late?button('rewind','回到关键一步','logic-go'):''}
}

export function frogBoard(g,tip){
  const {state,won,failed}=g
  const target=tip===2?g.guide()?.[0][1]:-1
  const row=[...state].map((a,j)=>{
    const blank=a==='_',forward=a==='A'
    const label=blank?'空荷叶':forward?'绿蛙向右':'橙蛙向左'
    return button('jump:'+j,`${blank?'':i(forward?'frog':'frogOrange')}<b>${blank?'·':forward?'→':'←'}</b>`,
      'fr-leaf'+(blank?' empty':forward?'':' orange')+(j===target?' marked':''),(j+1)+'号'+label,blank||won||failed)
  }).join('')
  const guide=`<span>${i('frogOrange')} ←</span><span>→ ${i('frog')}</span>`
  const line=won?'两队都换好岸啦！':failed?'走进死路了，退回去换只青蛙试试。':
    tip===2?'试试让第'+(target+1)+'片荷叶上的青蛙跳。':tip?'跳完以后，哪只青蛙能接着跳？':
    g.history.length?'空位换了，下一步谁来跳？':''
  return {html:`<div class="fr-ends">${guide}</div><div class="fr-row" style="--n:${state.length}">${row}</div>`,line}
}
