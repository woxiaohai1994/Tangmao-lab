import {button,i} from './views.js'
import './rope.css'

export function vineBoard(g,tip){
  const {r,state,won,failed,stuck}=g
  const [hint,end]=tip===2&&!stuck?g.guide()[0]:[]
  const rows=state.ropes.map(([left,mask],j)=>{
    const light=side=>{
      const on=!!(mask&1<<side),n=2*j+side
      return button('ignite:'+n,on?i('star'):left?'＋':i('check'),
        'vn-end'+(on?' lit':'')+(end===n?' marked':''),
        `第${j+1}条光藤${side?'右':'左'}端${on?'已亮':''}`,!left||on||won||failed)
    }
    return `<div class="vn-row ${left?'':'spent'}">
      <span>${j+1}</span>${light(0)}<div class="vn-cord">
        <svg viewBox="0 0 400 54" preserveAspectRatio="none" aria-hidden="true">
          <path d="M-3 19 Q100 51 200 29 T403 19"/>
          <path d="M-3 19 Q100 51 200 29 T403 19"/>
        </svg>
        <b>${left?r.minutes[j]+' 分钟':'已用完'}</b></div>${light(1)}
    </div>`
  }).join('')
  const html=`<div class="vn-clock"><div>目标 <b>${r.target}</b></div><div>已过 <b>${state.time}</b> 分钟</div></div>
    <div class="vn-list" style="--n:${r.minutes.length}">${rows}</div>`
  let line
  if(won)line=`刚好${r.target}分钟！${g.used===g.optimal?'亮点也最少！':''}`
  else if(failed)line=state.time>r.target?'超过目标时间了，换个点法吧！':'剩下的光藤量不准了，退回去试试。'
  else if(tip&&stuck)line='这样亮下去就量不准了，退回去试试。'
  else if(hint)line=hint==='advance'?'点快进，看看哪条光藤先用完。':`点亮第${1+Math.floor(end/2)}条光藤的${end%2?'右':'左'}端。`
  else if(tip)line='同一条藤两头都亮，剩下的时间会变成多少？'
  else if(state.time)line=`还差${r.target-state.time}分钟，接着怎么点？`
  else if(g.running)line='还要点别的端头吗？准备好就点快进。'
  const action=tip&&stuck?button('rewind','回到关键一步','logic-go'):
    button('advance','快进 ▸▸','logic-go','快进到下一条光藤用完',!g.running)
  return {html,line,action}
}
