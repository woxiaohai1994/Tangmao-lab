import {button,i} from './views.js'
import {range} from './tileGame.js'
import {share} from './poolGame.js'
import './partner.css'

const tipLine=(act,question)=>act==='sgUndo'?'试试退一步，换个决定。':act?'试试金框里的选择。':question
function finish(g){
  const [me,dog]=g.totals
  return `你 ${me} 分，小狗 ${dog} 分。${g.won?'达到目标了！':'还差 '+(g.goal-g.points)+' 分。'}`
}
export function partnerBoard(g,tip){
  const {r,history,done}=g,last=history.at(-1)
  const [act,pick]=tip===2?g.guide()[0]:[]
  const line=done?finish(g):tip?tipLine(act,'这次的决定，会影响下一轮吗？'):r.strategy
  const goal=`${r.team?'两人合计':'你自己'} ≥ ${g.goal} 分`
  const header=`<b>${Math.min(history.length+1,r.turns)} / ${r.turns} 轮　${goal}</b>`
  const table=r.labels.map((name,j)=>button('choosePlan:'+j,i('cat')+name,j===pick?'marked':'','',done)+
    [0,1].map(k=>{
      const [a,b]=r.pay[2*j+k],selected=last?.me===j&&last.dog===k
      return `<b class="${selected?'pair-previous':''}"><em>${a}</em> · <strong>${b}</strong></b>`
    }).join('')).join('')
  const record=last?`上轮　你${r.labels[last.me]} +${last.gain[0]}　小狗${r.labels[last.dog]} +${last.gain[1]}`:'点左边选一行。分数依次是你和小狗的。'
  return {line,html:`<div class="pair-wrap">${header}
    <div class="pair-table"><span>你 · 小狗</span>${r.labels.map(name=>`<span>${i('dog')}${name}</span>`).join('')}${table}</div>
    <small>${record}</small></div>`,back:'重新选择'}
}
export function poolBoard(g,tip){
  const {r,history,done}=g,last=history.at(-1)
  const [act,pick]=tip===2?g.guide()[0]:[]
  const others=share(r,last?.give,0).others
  const current=done?last.others:others
  const line=done?g.won?'灯塔亮了，完成目标！':'还差 '+(g.goal-g.points)+' 分，换种投法吧。':
    tip?tipLine(act,'多投一颗，自己和伙伴各会怎样？'):r.extra||'自己留一颗得两分，池里一颗每人得一分。'
  const record=last?`上轮投 ${last.give}　池里 ${last.pool}　你 +${last.mine}　全队 +${last.total}`:'选你要投入的星星数'
  return {line,html:`<div class="pair-wrap pool-wrap"><b>${Math.min(r.turns,history.length+1)} / ${r.turns} 轮　${r.team?'全队':'自己'} ≥ ${g.goal} 分</b>
    <div>${['dog','bunny','fox'].map((f,j)=>`<span>${i(f)} 投 ${current[j]}</span>`).join('')}</div>
    <div>${range(r.budget+1).map(j=>button('poolGive:'+j,i('star')+j,pick===j?'marked':'','',done)).join('')}</div>
    <small>${record}</small></div>`}
}
export function guessBoard(g,tip){
  const {r,result:s}=g
  const [act,pick]=tip===2?g.guide()[0]:[]
  const line=s?`目标约 ${Number(s.target.toFixed(2))}，你报 ${s.j}。${g.won?'你最接近！':'伙伴更接近。'}`:
    tip?tipLine(act,'把自己的数也加进去，再算平均数。'):undefined
  const keys=(r.options||range(10)).map(j=>button((r.options?'guessPick:':'guessDigit:')+j,j,j===pick?'marked':'','',!!s)).join('')
  const action=!r.options?button('guessLock','确定',act==='guessLock'?'fair-gold':'','',!g.pending):''
  return {line,action,html:`<div class="pair-wrap guess-wrap"><span>伙伴已写好</span><div>${r.others.map(v=>`<b>${v}</b>`).join('')}</div>
    ${r.options?'':`<b>我的数　${g.input||'？'}</b>`}<div class="guess-keys">${keys}</div></div>`,back:'再报一次'}
}
export function defenseBoard(g,tip){
  const {r,result:s,history}=g
  const [act,pick]=tip===2?g.guide()[0]:[]
  const line=s?`你 ${g.points} 分，对手 ${s.losses} 分。${g.won?'守住了！':g.points===s.losses?'打平了。':'调整一下阵形吧。'}`:
    tip?tipLine(act,'每多一人就能赢的岛，在哪里？'):`还剩 ${g.available} 人，给${g.pending?'中':'左'}岛分几人？余下的去${g.pending?'右岛':'另外两岛'}。`
  const table=r.rivals.map((row,k)=>`<span>第 ${k+1} 场</span>${row.map((v,j)=>`<b>${v} ${s?['×','＝','✓'][s.battles[k][j]+1]:''}</b>`).join('')}`).join('')
  const tiles=[0,1,2].map(j=>`<b class="${j===history.length&&!s?'active':''}">${i('house')} ${s?g.team[j]:history[j]??'？'}</b>`).join('')
  return {line,html:`<div class="pair-wrap"><div class="guard-table"><span>你</span>${tiles}${table}</div>
    <div class="guard-row">${range(g.available+1).map(j=>button('guardCount:'+j,j,j===pick?'marked':'','',!!s)).join('')}</div></div>`}
}
