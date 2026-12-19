import {button,i} from './views.js'
import {parts} from './fairGame.js'
import './fair.css'
const faces=['cat','dog','bunny']
const names=['小猫','小狗','兔子']
function cake(g,tip,trim){
  const {r,step:s,won,failed}=g
  const pick=tip===2?g.guide()[0][1]:null
  const act=trim?'trimPiece':'shareCake'
  const choose=trim?s.choose:r.cut
  const stop=trim?s.rest||s.choose?s.prior:0:0
  const k=trim?(s.choose?s.split:won?g.history.at(-1):s.rest?0:s.prior):(g.result?.k||r.cut)
  const choices=trim?s.choices:r.choices,p=trim?s.p:0
  const cols=r.rows[0].map((_,j)=>{
    const values=r.rows.map((row,h)=>`<b class="${p===h?'focus':''}">${row[j]}</b>`).join('')
    const cls='cake-col'+(j<stop?' gone':j<k?' portion':'')+(j===k-1?' cut':'')
    if(choose||!choices.includes(j+1))return `<span class="${cls}">${values}</span>`
    return button(act+':'+(j+1),values,cls+(j+1===pick?' marked':''),'切到第'+(j+1)+'块',won||failed)
  }).join('')
  const people=r.rows.map((_,j)=>`<b class="${j===p?'focus':''}">${i(faces[j])}</b>`).join('')
  const action=choose?['选左份','选右份'].map((t,j)=>button(act+':'+j,t,pick===j?'fair-gold':'')).join(''):''
  return {action,html:`<div class="fair-board"><div class="cake-table" style="--n:${r.rows[0].length+1}"><span class="cake-col">${people}</span>${cols}</div></div>`}
}
export function fairBoard(g,tip){
  const {r,result:s}=g
  const line=s?`你拿${s.mine?'右':'左'}份 ${g.points} 分，小狗 ${s.dog} 分。${g.won?'够一半了！':'没到一半。'}`:
    tip===2?'试试金框里的选择。':tip?r.cut?'按小猫那排分别把两边加起来。':'想想小狗先挑，哪份会留给你？':
    r.cut?`选你喜欢的一份，至少拿 ${r.half} 分。`:`点左份末块。小狗先挑，你要拿到 ${r.half} 分。`
  return {...cake(g,tip,false),line,back:'重新分'}
}
export function trimBoard(g,tip){
  const {step:s,won,failed,r}=g
  let line
  if(won)line=r.last===4?'三位伙伴都拿到了至少三分之一！':'这一轮分对了！'
  else if(failed)line=s.choose?'另一份更合这位伙伴的口味。':s.prior&&!s.rest&&parts(r.rows[s.p],s.prior)[0]<=s.target?'原来那份没超过三分之一，不用修。':'再数一数，这份的分数不对。'
  else if(tip===2)line='试试金框里的选择。'
  else if(tip)line=s.choose?'只看剩下的两份，哪边分高？':'从左边开始，沿着亮起的一排累加。'
  else if(s.choose)line=names[s.p]+'先挑剩下的两份，哪份更喜欢？'
  else if(s.rest)line=`${names[s.owner]}已拿走左份。${names[s.p]}分余下，每份 ${s.target} 分。`
  else line=s.prior?`${names[s.p]}的三分之一是 ${s.target} 分。超了才修，没超点原末块。`:`小猫先切 ${s.target} 分，点左份末块。`
  return {...cake(g,tip,true),line,back:'重新判断'}
}
export function offerBoard(g,tip){
  const {r,won,failed,choice}=g
  const pick=tip===2?g.guide()[0][1]:null
  const line=won||failed?r.receive?(choice?`你得 ${r.offer} 枚，对方 ${r.total-r.offer} 枚。`:'拒绝后双方都是零。')+(won?'符合约定！':'再看看约定。'):
    failed?r.uncertain?'不能保证接受，试试别的提议。':'小狗拒绝了，双方都是零。':`你留 ${g.points} 枚，给对方 ${choice} 枚，成交！`:
    tip===2?'试试金框里的选择。':tip?r.records?'哪一个数能保证被接受？':'看看接收方至少想拿几枚。':undefined
  const notes=r.records?r.notes.map(([lo,hi],j)=>`<span>${i(faces[(j+1)%3])} × ${lo}　✓ ${hi}</span>`).join(''):
    r.receive?`我至少要 ${r.low} 枚　对方给 ${r.offer} 枚`:`${i('dog')} 至少要 ${r.low} 枚`
  return {line,html:`<div class="fair-board"><b>${i('coin')} 共 ${r.total} 枚</b><div class="fair-notes">${notes}</div>
    <div class="fair-picks" style="--n:${Math.min(7,r.choices.length)}">${r.choices.map(j=>button('offerGold:'+j,r.receive?j?'接受':'拒绝':j,j===pick?'marked':'','',won||failed)).join('')}</div></div>`,back:'重新选'}
}
