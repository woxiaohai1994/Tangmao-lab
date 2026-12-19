import {auctionGroups,auctionLevels,auctionRound,auctionRules,auctionOpening} from './auctionGame.js'
import {levelGrid,legend,ruleReader,pointScore} from './logicUi.js'
import {button,ib,i} from './views.js'
import {tellLine,hush,play} from './sound.js'
import './auction.css'

// A few islands behind the card table. Scales independently of the cards.
const horizon=`<svg class="au-sea" aria-hidden="true" viewBox="0 0 960 460" preserveAspectRatio="none">
  <g fill="#ffffed"><path d="M-15 96q5-32 37-26c-9-53 82-67 91-9q31-11 36 12q20-4 24 23Z"/>
  <path d="M765 67q0-20 38-20c-1-41 70-47 82-4q25-13 38 11q26-2 29 13Z"/></g>
  <path fill="#65ccc1" d="M0 210V119q36-55 84 2q80-41 123 32q17-41 66-9q31-42 77 14h290q54-54 101-17q30-44 68-17q43-61 79-6q32-55 72-32v120Z"/>
  <path fill="#31b8cd" d="M0 168h960v235H0z"/>
  <path fill="#fff9c1" d="M0 204q30-14 103-12q98 6 106 19H0M960 185q-86-14-142 9h142"/>
  <path fill="#92d458" d="M0 204v-80q23-18 37 14q30-20 57 21q26-24 57 14q30 0 32 28ZM960 186v-84q-34-12-50 42q-42-14-53 39Z"/>
  <path d="M260 188h60m-27 16h86m224-18h18m-18 17h120m-80 27h-38M0 235h109m731-23h120" stroke="#aff8ea" stroke-width="6" stroke-linecap="round"/>
  <path d="M0 254Q480 205 960 254V460H0Z" fill="#107680" stroke="#b16540" stroke-width="28"/>
  <path d="M0 245Q480 196 960 245V460H0Z" fill="#29ab9b" stroke="#ffcf76" stroke-width="14"/>
</svg>`
const stars=n=>'<small>'+i('star').repeat(n)+'</small>'
const face=(n,cls='')=>`<b class="au-face ${cls}">${n??'?'}${n&&n<=3?stars(n):''}</b>`
function track(r,j,reveal){
  const visible=j+Number(reveal)
  return r.prizes.map((value,k)=>{
    const gem=r.showPrizes||k<=j?value:'?'
    const bid=r.showAll||k<visible||k===j&&r.showBid?r.bids[k]:'?'
    const label=`第${k+1}轮，宝石${gem==='?'?'未揭晓':gem+'分'}，伙伴${bid==='?'?'未翻牌':'出'+bid}`
    return `<span class="${k===j?'now':k<j?'past':''}" role="img" aria-label="${label}">
      <b>${i('diamond')}${gem}</b><em>${bid}</em></span>`
  }).join('')
}

let introduced=false
export function playAuction(host,s,burst,book){
  let level,round,reveal,tip
  host.classList.remove('again')
  host.innerHTML=`<section class="panel auction" role="dialog" aria-label="宝物竞拍">
    <header><h2>${i('diamond')}宝物竞拍</h2><div class="au-level logic-level"></div>
      <b class="au-count logic-count"></b><div class="au-legend" hidden>${legend()}</div>
      <div class="tools">${ib('say','speak','播放本关规则','listen logic-listen')}${ib('exit','close','回游戏厅','close')}</div>
    </header>
    <div class="au-menu logic-menu" hidden></div>
    <div class="au-game">
      <div class="au-scene">${horizon}
        <div class="au-track"></div>
        <div class="au-table"></div>
        <div class="au-talk" aria-live="polite"></div>
        <div class="au-hand"></div>
      </div>
      <div class="au-bar logic-bar"></div>
    </div>
  </section>`
  const el=part=>host.querySelector('.au-'+part)
  const menu=el('menu'),reader=ruleReader(host,el)
  function choose(open){
    el('game').hidden=open
    menu.hidden=!open
    el('count').hidden=open
    el('legend').hidden=!open
    reader.disabled=open
    el('level').innerHTML=button('auMenu',open?'继续玩':'第 '+(level+1)+' 关 ▾','',open?'继续玩':'选关，当前第'+(level+1)+'关')
    menu.innerHTML=open?levelGrid(auctionGroups,auctionLevels,level,book,'auLevel'):''
  }
  function start(j,speak=true){
    level=j
    round=auctionRound(j)
    reader.set(j,auctionRules(round.rules))
    choose(false)
    render(false,0,speak)
  }
  function render(show,hint=0,speak=false){
    reveal=show
    tip=hint
    const {rules:r,history,points,rival,done,won,optimal}=round
    const j=history.length-Number(reveal),last=history.at(-1)
    const pot=reveal?last.pot:r.prizes[j]+(last?.carry||0)
    const suggested=tip===2?round.hint():0
    pointScore(el('count'),book,level,round)
    el('track').innerHTML=track(r,j,reveal)
    const seat=(avatar,name,value,earned)=>`<div class="au-seat ${earned?'earned':''}">${i(avatar)}
      <span>${name} <strong>${value}</strong></span></div>`
    el('table').innerHTML=seat('player','你',points,reveal&&last.gain)+
      face(reveal?last.card:null)+
      `<div class="au-prize" aria-label="本轮${pot}分">${i('diamond')}<strong>${pot}</strong></div>`+
      face(reveal||r.showBid?r.bids[j]:null,'rival')+seat(s.active,'伙伴',rival,reveal&&last.paid)
    el('hand').innerHTML=round.cards.map(n=>{
      const used=history.some(t=>t.card===n)
      return button('auBid:'+n,'<strong>'+n+'</strong>'+stars(n),'au-card'+(used?' used':'')+(suggested===n?' suggested':''),
        used?n+' 已出':'出牌 '+n,used||reveal)
    }).join('')
    const normal=(act,label,disabled)=>button(act,label,'','',disabled)
    const go=(act,label)=>button(act,label,'logic-go')
    let line,action=''
    if(reveal){
      line=last.carry?'一样大！'+pot+'分留到下一轮。':last.gain&&last.paid?'一样大，各得'+last.gain+'分。':
        (last.gain?'你':'伙伴')+'拿到了'+pot+'分！'
      if(done){
        line+=(won?points===optimal?'赢啦，拿到最佳分数！':'你赢啦！':points===rival?'总分一样，打平啦！':'伙伴赢了。')
        action=won?level+1<auctionLevels.length?go('auNext','下一关 ›'):go('auMenu','选关再玩'):go('auBack','回到关键一步')
      }else action=go('auContinue','下一轮 ›')
    }else if(tip){
      line=tip===2?'试试出 '+suggested+'。'+(r.showAll?'':'这只是一个猜想。'):
        r.showAll?'看看后面的大宝石，哪张牌要留着？':r.showBid?'能用小一点的牌赢，就留住大牌。':'看看上面，伙伴还有哪几张牌没出？'
    }else line=!j?auctionOpening(r):last.carry?`上轮${last.carry}分，加上这颗${r.prizes[j]}分，一起争！`:`第 ${j+1} 轮，${pot} 分的宝石，你出几？`
    tellLine(el('talk'),line,speak)
    el('bar').innerHTML='<div>'+(!reveal?normal('auHint',['提示','看走法','收起提示'][tip]):'')+
      normal('auUndo','退一步',!history.length)+normal('auReset',done?'再玩一次':'重来')+'</div>'+action
  }
  function press(act,n){
    if(reader.press(act))return
    hush()
    if(act==='auMenu')return choose(menu.hidden)
    if(!menu.hidden){if(act==='auLevel')start(n);return}
    if(act==='auReset')return start(level)
    if(act==='auUndo'||act==='auBack'){
      round.undo(act==='auBack'?round.rewind():1)
      return render(false)
    }
    if(round.done){
      if(act==='auNext'&&round.won&&level+1<auctionLevels.length)start(level+1)
      return
    }
    if(reveal){if(act==='auContinue')render(false,0,level<4);return}
    if(act==='auHint')return render(false,(tip+1)%3,true)
    if(act==='auBid'&&round.bid(n)){
      if(round.won){play('correct');burst('star',12)}
      else play(round.done?'retry':'bubble')
      render(true,0,level<4||round.done)
    }
  }
  start(0,introduced)
  if(!introduced){
    introduced=true
    reader.open(()=>tellLine(el('talk'),auctionOpening(round.rules)))
  }
  return {press,dispose:reader.dispose}
}
