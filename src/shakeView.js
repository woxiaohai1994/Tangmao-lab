import {button,i} from './views.js'
import {faces} from './truthGame.js'
import './social.css'

export function shakeBoard(g,tip){
  const {r,won,failed,question:q,selected,done,history}=g
  const name=h=>h===g.host?'主人':h+'次'
  const hints=tip===2?g.guide().map(a=>a[1]):[]
  const matched=new Map()
  history.forEach(({pair,bad},j)=>{if(pair&&!bad)pair.forEach(h=>matched.set(h,j+1))})
  const guests=r.seats.map((v,j)=>{
    const on=selected===v||q?.includes(v),wrong=failed&&history.at(-1).pair?.includes(v)
    const cls='sh-guest'+(done.includes(v)?' paired':'')+(on?' picked':'')+(wrong?' wrong':'')+(!q&&hints.includes(v)?' marked':'')
    const label=matched.has(v)?`<small>${matched.get(v)}</small>`:''
    return button('matchGuest:'+v,i(v===g.host?'player':faces[j%6])+name(v)+label,cls,
      name(v)+(on?'已选':'')+(label?'第'+matched.get(v)+'对':''),done.includes(v)||failed||won)
  }).join('')
  let line,action
  if(q&&!failed)action=`<div>${['没握手','握过手'].map((label,v)=>button('shook:'+v,label,'logic-go'+(hints.includes(v)?' sh-hint':''))).join('')}</div>`
  if(won)line='找对所有搭档了！主人和搭档的握手次数相同。'
  else if(failed)line=q?'先想握手最多的那位，哪些人一定握过手？':'这两位不是搭档，再看看剩下的数字。'
  else if(tip)line=hints.length?q?(hints[0]?'他们握过手。':'他们没握手。'):'点金圈里的卡片配对。':'握手最多的人，没跟哪位伙伴握手？'
  else if(q)line=`${name(q[0])}和${name(q[1])}这两位，握过手吗？`
  else if(g.pending)line=`${name(selected)}这位的搭档是谁？`
  else if(history.length)line=`已找到${done.length/2}对。还剩${r.pairs-done.length/2}对。`
  const cols=r.pairs<=4?r.pairs:r.pairs<=6?4:Math.ceil(r.pairs/2)
  const html=`<div class="sh-grid" style="--cols:${cols};--rows:${Math.ceil(r.seats.length/cols)}">${guests}</div>`
  return {html,line,action,back:'再想一想'}
}
