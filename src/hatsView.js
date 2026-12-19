import {i,button} from './views.js'
import {faces} from './truthGame.js'
import './hats.css'

const color=n=>n?'黑':'白'
export function hatsBoard(g,tip){
  const {r,heard,choosing,rule,won,failed}=g
  const [action,n]=tip===2?g.guide()[0]:[]
  const header=choosing?'哪条约定对每种队伍都管用？':rule+'，否则报白'
  const failedPlan=failed&&!heard.length
  const lineUp=Array.from({length:r.row.length+1},(_,j)=>{
    const said=j<heard.length,turn=j===heard.length&&!won&&!choosing
    const hidden=choosing||failed||turn||!j&&!said
    const v=said?heard[j]:hidden?null:Number(r.row[j-1])
    const token=said?`<b>${color(v)}</b>`:hidden?'<b>?</b>':`<div class="ht-hat ${v?'black':''}" aria-label="${color(v)}帽"></div>`
    return `<div class="ht-child ${turn?'current':''} ${said?'said':''}">
      ${token}${i(faces[j%faces.length])}<small>${j===0?'报信':j+1}</small></div>`
  }).join('')
  const picks=choosing?r.signals.map((s,j)=>button('hatPlan:'+j,s,action==='hatPlan'&&n===j?'marked':'')).join(''):
    [0,1].map(j=>button('reportHat:'+j,'报'+color(j),(j?'black':'white')+(action==='reportHat'&&n===j?' marked':''),'',won||failed)).join('')
  const html=`<div class="ht-wrap">
    <div>${header}</div>
    <div class="ht-line" style="--n:${r.row.length+1}">${lineUp}</div>
    <div class="ht-buttons">${picks}</div>
  </div>`
  let line
  if(won)line='从第二位开始，每个人都猜对了！'
  else if(failed)line=failedPlan?'只换一顶帽子，报信可能不变。这就分不清了。':'这次和约定对不上，退回来再数一次。'
  else if(action)line=choosing?'试试亮起的约定。':`这次报${color(n)}，看看总数是否符合约定。`
  else if(tip)line=choosing?'只换一顶帽子，第一声也必须跟着变。':'第一声只传信号。从第二位开始数黑色。'
  else if(!choosing)line=heard.length?`轮到第${heard.length+1}位。听左边，看右边，自己是什么颜色？`:'数右边的黑帽。第一位该报什么？'
  return {html,line,back:'再试一次'}
}
