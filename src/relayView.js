import {button,i} from './views.js'
import {experiment} from './relayGame.js'
import './social.css'

const route=chain=>chain.map(j=>j+1).join(' → ')
export function relayBoard(g,tip){
  const {r,won,failed}=g
  const k=tip===2?g.guide()[0][1]:null
  let line
  if(r.analyze){
    const row=g.cycles[g.expanded]
    const loops=g.cycles.map((c,j)=>button('seeLoop:'+j,`↻ ${c.length} 人`,j===g.expanded?'expanded':'','',won||failed)).join('')
    const answers=g.options.map(v=>button('relayAnswer:'+v,v+' 人',k===v?'marked':'','',won||failed)).join('')
    let result=''
    if(won){
      const {chain,random,trials}=experiment(r.n)
      result=`<b>另洗 ${trials} 次，全队成功　跟号 ${chain} 次　随机 ${random} 次</b>`
      line=`这局${g.history[0]}人成功，${r.n-g.history[0]}人没找到。`
    }else if(failed)line='有的圈太长了，圈里的人走不完。'
    else if(tip)line=k===null?'把不超过开盒上限的圈里的人数加起来。':`有${k}人能走完自己的圈。`
    return {html:`<div class="co-stage">
      <b>共 ${r.n} 人　每人最多开 ${r.n/2} 盒</b>
      <div class="co-options rl-loops">${loops}</div>
      ${result||`<div class="rl-path">${row?route([...row,row[0]]):'点圆圈看路线，再选成功人数'}</div>
      <div class="co-options">${answers}</div>`}</div>`,line,back:'重算人数'}
  }
  const {who,path,last,error}=g.state
  const boxes=r.boxes.map((v,j)=>{
    const open=path.includes(j)||won&&last.includes(j)
    return button('openRelay:'+j,(open?`<strong>${v+1}</strong>`:i('math'))+`<b>${j+1}</b>`,
      'rl-box'+(open?' open':'')+(j===k?' marked':'')+(error===j?' wrong':''),
      `${j+1}号盒${open?'纸条'+(v+1):''}`,open||won||failed)
  }).join('')
  if(won)line='全部找到了！每位伙伴都走回了自己的号。'
  else if(failed)line=path.length?'看上一张纸条，应该去哪个盒子？':'先找和自己同号的盒子。'
  else if(tip)line=k===null?'第一次看自己的编号，之后看纸条。':`打开${k+1}号盒。`
  else if(last)line=`上位伙伴找到了。现在换${who+1}号。`
  else if(path.length)line=`纸条是${r.boxes[path.at(-1)]+1}号，接着开哪盒？`
  const html=`<div class="co-stage">
    <b>${won?'完成接力':`找 ${who+1} 号　已开 ${path.length} / ${r.n/2} 盒`}　接力 ${Math.min(who+1,r.players)} / ${r.players}</b>
    <div class="rl-grid" style="--cols:${Math.min(4,r.n===6?3:r.n)}">${boxes}</div></div>`
  return {html,line,back:'再找一找'}
}
