import {button,i} from './views.js'
import {riverside,hull} from './riverArt.js'
import './ferry.css'

const names={dog:'小狗',cat:'小猫',parrot:'小鸟',fox:'狐狸',bunny:'兔子',penguin:'企鹅',sheep:'小羊',wolf:'小狼'}
const night=`<svg class="fy-night" viewBox="0 0 1000 440" preserveAspectRatio="none" aria-hidden="true">
  <defs><linearGradient id="fy-night" x2="0" y2="1"><stop stop-color="#38367b"/><stop offset="1" stop-color="#8985c7"/></linearGradient></defs>
  <rect width="1000" height="440" fill="url(#fy-night)"/>
  <path fill="#5e63a3" d="M0 200Q93 13 200 161Q288 88 369 153Q501 5 663 148Q770 53 869 134Q934 28 1000 122V370H0Z"/>
  <path fill="#334681" d="M0 210H1000V440H0Z"/>
  <path d="M380 364h72m-42 31h50m45-30h33m11 17h70m-151 42h73" fill="none" stroke="#6583c6" stroke-linecap="round" stroke-width="7"/>
  <path fill="#4e517b" stroke="#302d62" stroke-width="8" d="M0 198H327L285 440H0M1000 198H673L711 440H1000"/>
  <path fill="#39997e" stroke="#76d998" stroke-width="9" d="M0 112Q378 75 343 251Q352 346 0 326M1000 112Q622 75 657 251Q648 346 1000 326"/>
  <path fill="none" d="M300 287Q500 340 700 287" stroke="#6d3c36" stroke-width="48"/>
  <path fill="none" d="M300 283Q500 336 700 283" stroke="#ecb466" stroke-dasharray="26 5" stroke-width="43"/>
  <path fill="none" stroke="#ffdc89" stroke-width="7" d="M308 238Q500 292 692 238M320 215v92m360-92v92"/>
  <path fill="#ffe6a4" d="M88 28a33 33 0 1 0 40 42q-47 5-40-42"/>
  ${Array.from({length:19},(_,j)=>`<circle cx="${(j*137)%971}" cy="${8+(j*53)%91}" r="${j%3+1.5}" fill="#fff7c6"/>`).join('')}
</svg>`
const lantern=`<svg viewBox="0 0 84 96" aria-label="提灯" role="img">
  <path fill="none" stroke="#723d37" stroke-width="7" d="M26 32Q26-5 42 5Q58-5 58 32"/>
  <rect x="14" y="25" width="56" height="60" rx="16" fill="#ffca49" stroke="#a75738" stroke-width="6"/>
  <path fill="#fffbd2" d="M43 36Q18 68 42 75Q65 66 43 36"/>
  <path fill="#ff8753" stroke="#863c2d" stroke-width="5" d="M7 32L21 16H63L77 32ZM8 89L17 78H67L76 89Z"/>
</svg>`

export function ferryBoard(g,tip){
  const {r,load,right,returning,won,failed,history}=g
  const bridge=!!r.minutes,kids=r.kind==='family',birds=r.kind==='flock'
  const target=tip===2?g.guide():0
  const bank=side=>{
    const ids=r.icons.map((_,k)=>k).filter(k=>!!(right&1<<k)===side)
    const available=!won&&!failed&&side===returning
    const people=ids.map(k=>{
      const id=r.icons[k],label=names[id]+(bridge?r.minutes[k]+'分钟':kids&&id==='dog'?'大人':'')
      const pick=!!(load&1<<k)
      const caption=bridge?'<b>'+r.minutes[k]+'</b>':kids&&id==='dog'?'<b>×2</b>':''
      return button('board:'+k,i(id)+caption,'fy-person'+(pick?' chosen':'')+(target&1<<k?' marked':''),
        (side?'右岸':'左岸')+(k+1)+'号'+label+(pick?'，已选':''),!available)
    }).join('')
    const total=ids.filter(k=>r.icons[k]==='parrot').length
    const count=birds?`<div class="fy-count">${i('parrot')}${total}　${i('cat')}${ids.length-total}</div>`:''
    return `<div class="fy-bank ${side?'east':''} ${available?'active':''}">
      <div class="fy-friends" style="--cols:${ids.length>6?4:ids.length>4?3:2};--rows:${ids.length>4?3:ids.length>2?2:1}">${people}</div>${count}
    </div>`
  }
  const seats=r.icons.map((id,k)=>load&1<<k?i(id):'').join('')+'<b></b>'.repeat(g.cap-g.seats)
  const travel=bridge?`<div class="fy-lamp ${returning?'right':''}">${lantern}</div>`:hull
  const log=bridge?'<div class="fy-log">'+history.slice(-12).map((t,j,a)=>'<span>'+((history.length-a.length+j)%2?'←':'→')+(t.used-(history[history.indexOf(t)-1]?.used||0))+'</span>').join('')+'</div>':''
  const html=`${bridge?night:riverside(false)}${bank(false)}${bank(true)}
    <div class="fy-trip ${bridge?'foot':''}"><span>${returning?'← ':''}${bridge&&load?g.duration+' 分钟':g.seats+' / '+g.cap+(bridge?' 人':' 座')}${returning?'':' →'}</span>
    <div class="fy-passengers">${seats}</div>${travel}</div>${log}`
  let line
  if(won)line='全都到啦！一共用了'+g.used+(bridge?'分钟。':'趟。')
  else if(failed)line=g.limit&&g.used>=g.limit?'超过了限制，退回还有机会的那一步吧。':'船回不来了，换个坐法吧！'
  else if(tip&&g.late)line='剩下的'+(bridge?'时间':'趟数')+'不够了，先退回关键一步。'
  else if(tip===2)line=load===target?'选好啦，出发吧！':'选中金圈里的伙伴，再出发。'
  else if(tip)line=bridge?'谁能快点送灯回来？慢的能一起走吗？':kids?'想想谁能用一个座位把船送回来。':'看看两岸，船开走后谁会落单？'
  else if(load)line=bridge?'这一趟要走'+g.duration+'分钟。':g.error?g.error+'的猫会比鸟多，换一换吧。':'选好了就开船吧！'
  else if(history.length)line=returning?bridge?'谁把灯送回来？':'谁划船回来？':bridge?'下一趟，谁一起走？':'接下来轮到谁？'
  return {html,line,action:tip&&g.late?button('rewind','回到关键一步','logic-go'):
    button('depart',(returning?'← ':'')+(bridge?'过桥':'开船')+(returning?'':' →'),'logic-go','',!load)}
}
