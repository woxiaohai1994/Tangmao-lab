import {i,button} from './views.js'
import './chase.css'

export function chaseBoard(g,tip){
  const {r,won,failed,state,draft,late}=g
  const {cats,crab}=state
  const [act,h]=tip===2?g.guide()[0]:[]
  const pos=r.xy.map(([x,y])=>[7+86*x,16+68*y])
  const roads=r.links.map(path=>`<polyline points="${path.map(j=>pos[j]).join(' ')}"/>`).join('')
  const stops=pos.map(([x,y],j)=>{
    const cat=cats.indexOf(j)
    const actor=cat===0?'cat':cat===1?'dog':crab===j?'crab':null
    const label=cat===0?'小猫':cat===1?'小狗':crab===j?'螃蟹':''
    const reserved=draft.includes(j)
    const cls='ch-stop'+(actor?' actor':'')+(reserved?' reserve':'')+(j===h?' marked':'')
    return `<div style="left:${x}%;top:${y}%">${button('pursue:'+j,
      (actor?i(actor):'')+'<b>'+(j+1)+'</b>'+(reserved?'<small>✓</small>':''),
      cls,`${j+1}号路口${label}${reserved?'小猫已选':''}`,won||failed)}</div>`
  }).join('')
  const html=`<div class="ch-field">
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><g>${roads}</g><g>${roads}</g></svg>${stops}</div>`
  let line
  if(won)line=`抓到啦！一共走了${g.history.length}轮。`
  else if(failed||late&&tip)line='来不及合围了，退回去换条路吧。'
  else if(act==='sgUndo')line='点退一步，给小猫换个路口。'
  else if(act)line=`让${draft.length?'小狗':'小猫'}到${h+1}号路口。`
  else if(tip)line=cats.length===1?'守住岔路口，螃蟹能往哪边退？':'想想怎样从两边堵住螃蟹。'
  else if(draft.length)line=`猫去${draft[0]+1}号。小狗去哪儿？`
  else if(g.history.length)line=`螃蟹在${crab+1}号。小猫去哪儿？`
  return {html,line,action:late&&tip?button('rewind','回到关键一步','logic-go'):''}
}
