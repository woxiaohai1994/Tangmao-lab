import {button,i} from './views.js'
import './pirate.css'

const crew=['player','dog','cat','parrot','fox','penguin','bunny','wolf','sheep']
export function pirateBoard(g,tip){
  const {r,plan,amounts,points,voted,yes}=g
  const guide=tip===2?g.guide():null
  const compare=r.open||voted||tip>0
  const html=`<div class="pi-deck"></div><div class="pi-flag">${i('ship')}${r.gold} 枚　${i('check')}需 ${plan.needed} 票</div>
    <div class="pi-row" style="--n:${r.count}">${[points,...amounts].map((amount,k)=>{
      const j=k-1,other=plan.fallback[j]
      const vote=k===0||voted?i(k===0||g.votes[j]?'check':'close'):''
      const goods=`<strong>${i('coin')}${amount}</strong>`
      const adjust=(act,symbol,off)=>button(act+':'+j,symbol,guide?.act===act&&guide.j===j?'marked':'',
        `给第${k+1}位${act==='give'?'加':'减'}一枚`,voted||off)
      return `<div class="pi-person ${!k?'captain':''}">
        <div class="pi-head">${i(crew[k])}${vote?'<b>'+vote+'</b>':''}</div>
        ${!k?'<span>你</span>'+goods:adjust('give','＋',!points)+goods+adjust('returnGold','−',!amount)}
        ${compare?'<small>'+(k?other===null?'离场':i('coin')+other:'若否决')+'</small>':''}
      </div>`
    }).join('')}</div>`
  let line
  if(voted)line=`${yes}票赞成，`+(g.won?`通过！你留下了${points}枚。`:'还差'+(plan.needed-yes)+'票。看看谁不愿意。')
  else if(guide)line=guide.act==='vote'?'可以投票啦！':`试试给第${guide.j+2}位${guide.act==='give'?'加':'减'}一枚。`
  else if(tip)line='看最下排。谁会离场？谁能拿得比现在少？'
  else if(g.history.length)line=`你留了${points}枚，够${plan.needed}票吗？`
  return {html,line,back:'修改方案',action:button('vote','投票','logic-go'+(guide?.act==='vote'?' marked':''))}
}
