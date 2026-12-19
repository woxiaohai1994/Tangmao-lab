import {legend,levelGrid,score,ruleReader} from './logicUi.js'
import {chapters,courseStart,pearlGroups,pearlLevels,pearlRound,pearlRules,pearlTable,pearlMove,collectPearls} from './pearlGame.js'
import {button,i,ib} from './views.js'
import {play,tellLine,hush} from './sound.js'
import './pearls.css'

const sides=['左','右']
const symbols=['star','heart','leaf','fish','apple','carrot','flower','shell','cookie']
const names=['星星','爱心','树叶','小鱼','苹果','胡萝卜','小花','贝壳','饼干']
const describe=result=>result===null?'待称':result===0?'平衡':result>0?'左边高':'右边高'
const scale=`<svg class="pb-frame" viewBox="0 0 600 230" preserveAspectRatio="none" aria-hidden="true">
  <defs><linearGradient id="pGold" x2="0" y2="1"><stop stop-color="#fff9a4"/><stop offset=".48" stop-color="#ffc354"/><stop offset="1" stop-color="#ec8831"/></linearGradient></defs>
  <g stroke="#a15728" stroke-width="3" stroke-linejoin="round" fill="url(#pGold)">
    <path d="M288 204L296 36H304L312 204Z"/>
    <path d="M300 174Q317 174 323 194H277Q283 174 300 174Z"/>
    <rect x="268" y="192" width="64" height="18" rx="9"/>
    <g class="pb-arm">
      <rect x="132" y="29" width="336" height="14" rx="7"/>
      <circle cx="138" cy="36" r="9"/><circle cx="462" cy="36" r="9"/>
    </g>
  </g>
</svg><div class="pb-pin"></div>
${sides.map((side,j)=>`<div class="pb-load" data-zone="${j}">
  <svg viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true">
    <path d="M8 99L100 1L192 99" stroke="#99552c" fill="none" stroke-width="3"/>
    <path d="M8 99L100 1L192 99" stroke="#ffe399" fill="none" stroke-width="1.3"/>
  </svg>
  <div class="pb-pan"><span></span></div>
  <div class="pb-orbs"></div>
</div>`).join('')}`

export function playPearls(host,s,burst,book){
  let level,round,table,picks,tip,drag
  const moves=[],weighings=[]
  host.classList.remove('again')
  host.innerHTML=`<section class="panel pearls" role="dialog" aria-label="天平找轻珠">
    <header><h2>${i('moonShell')}天平找轻珠</h2><div class="pb-level logic-level"></div><b class="pb-count logic-count"></b><div class="pb-legend" hidden>${legend()}</div>
    <div class="tools">${ib('say','speak','播放本关规则','listen')}${ib('exit','close','回游戏厅','close')}</div></header>
    <div class="pb-menu" hidden></div>
    <div class="pb-game">
      <div class="pb-work">
        <div class="pb-note">${i(s.active)}<span aria-live="polite"></span><b class="pb-preview" hidden></b></div>
        <div class="pb-sky">
          <svg class="pb-coast" aria-hidden="true" viewBox="0 0 640 240" preserveAspectRatio="none">
            <path fill="#71ceb0" d="M0 150V93Q35 84 79 129Q104 122 143 150ZM640 150V98Q593 83 563 130Q528 119 503 150Z"/>
            <path fill="#39c3bd" d="M0 147Q65 155 143 147T300 147T475 147T640 147V160H0Z"/>
            <path fill="none" stroke="#fff8e2" stroke-width="7" d="M-4 198Q60 184 119 198T270 198T435 198T650 198"/>
            <path fill="#ffe5ac" d="M-4 203Q60 189 119 203T270 203T435 203T650 203V240H-4Z"/>
            <path fill="#ff9964" stroke="#e98452" stroke-width="3" stroke-linejoin="round" d="M42 200l11 8 12-5-5 12 8 10-14-1-7 10-2-13-13-5 12-5Z"/>
            <path fill="#eeb977" d="M585 220q8-17 20 0q-9 6-20 0M610 212q5-10 13 0q-6 6-13 0M75 228q5-10 12 0q-5 5-12 0"/>
          </svg>
          <div class="pb-scale">${scale}</div>
        </div>
        <div class="pb-bank" data-zone="2"></div>
        <div class="pb-tools logic-bar"></div>
      </div>
      <aside class="pb-journal">
        <b class="pb-task"></b>
        ${button('pLog','称量记录 ›','pb-open')}
        <div class="pb-recent"></div>
        <div class="pb-actions logic-bar"></div>
      </aside>
        <div class="pb-log" hidden><div class="pb-log-title">称量记录${button('pLogClose','返回天平')}</div><div class="pb-history"></div></div>
    </div>
  </section>`
  const find=name=>host.querySelector('.pb-'+name)
  const menu=find('menu')
  const reader=ruleReader(host,()=>find('note').querySelector('span'))
  const game=find('game'),bank=find('bank'),log=find('log')
  const loads=[...game.querySelectorAll('.pb-load')]
  const cue=find('preview')
  const capacity=()=>Math.floor(round.rules.count/2)
  const pans=()=>table.slice(0,2).map(row=>row.filter(Boolean))
  function reviewing(){
    const last=round.history.at(-1)
    return !!last&&pans().every((row,j)=>row.length===last.pans[j].length&&row.every(n=>last.pans[j].includes(n)))
  }
  const number=()=>level-(round.rules.course?courseStart:0)+1
  const face=n=>round.rules.course?i(symbols[n-1]):String(n)
  const list=items=>round.rules.course?items.map(n=>names[n-1]).join('、'):items.join('、')+' 号'
  const record=items=>round.rules.course?'<span role="img" aria-label="'+list(items)+'">'+items.map(face).join('')+'</span>':items.join(' ')
  const explain=({picks,index,actual,expected})=>
    '如果是'+list(picks.map(Math.abs))+(round.rules.mixed?(picks[0]<0?'偏重':'偏轻'):'')+'，第 '+(index+1)+' 次应该'+describe(expected)+'，实际却是'+describe(actual)+'。'
  function choose(open,course=round.rules.course){
    log.hidden=true
    menu.hidden=!open
    find('count').hidden=open
    find('legend').hidden=!open
    reader.disabled=open
    game.hidden=open
    const label=(round.rules.course?'第 ':'经典 ')+number()+' 关'
    find('level').innerHTML=button('pMenu',open?'继续玩':label+' ▾','',open?'继续玩':'选关，当前'+label)
    if(!open){menu.replaceChildren();return}
    hush()
    const offset=course?courseStart:0
    const records={rows:book.rows.slice(offset),status:j=>book.status(j+offset)}
    const groups=course?chapters:pearlGroups.map(([name])=>name)
    menu.innerHTML='<div class="pb-tabs lg-tabs">'+['推理闯关','经典挑战'].map((name,k)=>
      '<button data-act="pTab:'+k+'" aria-selected="'+(course===(k===0))+'">'+name+'</button>').join('')+
      '</div><div class="logic-menu">'+levelGrid(groups,pearlLevels.slice(offset),level-offset,records,course?'pCourse':'pLevel')+'</div>'
  }
  function start(j){
    level=j
    round=pearlRound(j)
    reader.set(number()-1,pearlRules(round.rules))
    choose(false)
    moves.length=weighings.length=0
    setup(pearlTable(round.rules.count,round.opening))
  }
  function setup(next,speak=true){
    table=next
    picks=[]
    render('',speak)
  }
  function prompt(){
    const {lights,planned,first}=round.rules
    if(round.won)return round.history.length===round.optimal?'找对啦！拿到金星了！':'找对啦！再试试能不能少称几次。'
    if(picks.length){
      if(picks.length<lights)return '再点一颗。点已选的珠子可以取消。'
      return '它'+(lights===2?'们':'')+'偏轻还是偏重？'
    }
    if(reviewing()){
      const {result}=round.history.at(-1)
      if(result===null)return '还不能分清所有藏法，换个摆法接着排。'
      if(!round.certain())return describe(result)+'。下一次，你想比哪几颗？'
      const clue=planned?'方案通过！看记录，':describe(result)+'。'
      return clue+(lights===1?'想好了就点那颗珠子。':'想好了就点出两颗珠子。')
    }
    if(!round.history.length&&!moves.length){
      if(first)return '先称一称，看看两边一样重吗？'
      if(planned)return '先安排称法，能分清所有藏法再看结果。'
    }
    const [a,b]=pans()
    if(a.length===b.length&&round.openingIssue(a.length))return round.openingIssue(a.length)
    if(a.length!==b.length&&(!a.length||!b.length)&&round.history.length)return '接下来，你想比哪几颗？'
    if(a.length!==b.length)return sides[Number(a.length>b.length)]+'盘还差 '+Math.abs(a.length-b.length)+' 颗。'
    if(!a.length)return '拖到加号上添加，拖到珠子上替换。'
    if(planned&&!round.certain())return '可以继续放，或记下这次摆法。'
    return '两边各有 '+a.length+' 颗，可以称啦！'
  }
  function bead(n){
    const picked=picks.includes(n)
    return button('pearl:'+n,face(n)+(picked?'<small>✓</small>':''),'pb-bead'+(picked?' picked':''),
      list([n])+'珠子'+(picked?'，已选':''),round.won)
  }
  function panLabel(j){
    const result=reviewing()?round.history.at(-1).result:null
    const cue=result===null?'':!result?' ＝':(result>0)===(j===0)?' ↑':' ↓'
    return sides[j]+'盘 · '+table[j].filter(Boolean).length+' 颗'+cue
  }
  function drawPearls(){
    find('scale').dataset.tilt=reviewing()?round.history.at(-1).result||0:0
    for(const [j,load] of loads.entries()){
      const row=table[j],orbs=load.querySelector('.pb-orbs')
      // On large boards show the next free place instead of a wall of plus signs.
      const visible=row.map((n,k)=>({n,k})).filter(({n,k})=>n||row.length<=3||k===row.indexOf(0))
      orbs.classList.toggle('packed',visible.length>5)
      orbs.style.setProperty('--span',Math.min(5,visible.length))
      orbs.innerHTML=visible.map(({n,k})=>n?bead(n):
        '<div class="pb-slot" data-slot="'+k+'"><span>＋</span></div>').join('')
      const target=load.querySelector('.pb-pan')
      target.querySelector('span').textContent=panLabel(j)
    }
    const free=table[2],cols=free.length>9?Math.ceil(free.length/2):free.length
    bank.style.setProperty('--cols',Math.max(1,cols))
    bank.classList.toggle('dense',free.length>9)
    bank.innerHTML=free.map(bead).join('')
  }
  function historyRow({pans:[a,b],result},k){
    return '<div><small>'+(k+1)+'</small><b>'+record(a)+'</b><strong>'+describe(result)+'</strong><b>'+record(b)+'</b></div>'
  }
  function render(line='',speak=true,step=0){
    const {count,lights,planned,mixed}=round.rules
    const done=round.won,planning=planned&&!round.certain(),used=round.history.length
    tip=step
    score(find('count'),book,level,planning?'预排':'已称',used,round.optimal,done)
    find('task').textContent=mixed?lights+' 颗 · 轻重未知':count+' 颗找 '+lights+' 颗轻珠'
    game.classList.toggle('lesson',!!round.rules.course)
    game.classList.toggle('many',count>9)
    drawPearls()
    const start=Math.max(0,used-3)
    find('recent').innerHTML=round.history.slice(start).map((row,k)=>historyRow(row,k+start)).join('')
    find('open').disabled=!used
    const main=(act,text,disabled=false)=>button(act,text,'logic-go','',disabled)
    let action
    if(done)action=(level+1<(round.rules.course?pearlLevels.length:courseStart)?main('pNext','下一关 ›'):main('pMenu','选关再玩'))+button('pReset','再玩一次')
    else{
      const [a,b]=pans()
      action=main('weigh',planning?'记下这次':'称一称',!a.length||a.length!==b.length||round.openingIssue(a.length))
      if(mixed&&picks.length===lights)action='<div>'+main('pLight','偏轻')+main('pHeavy','偏重')+'</div>'+action
      else action='<div class="pb-collect">'+sides.map((side,j)=>
        button('pCollect:'+j,'收'+side+'盘','','把'+side+'盘的珠子拿回桌上',!table[j].some(Boolean))).join('')+'</div>'+action
    }
    find('actions').innerHTML=action
    find('tools').style.visibility=done?'hidden':''
    find('tools').innerHTML=button('pHint',step===1?'看例子':'提示')+
      button('pMoveUndo','撤回','','撤回上次摆放',!moves.length)+
      button('pClear','全部拿回','','',table[2].length===count)+
      button('pUndo','退一称','','撤回上次称量',!used)+button('pReset','重来')
    tellLine(find('note').querySelector('span'),line||prompt(),speak)
  }
  function toggleLog(){
    log.hidden=!log.hidden
    reader.disabled=!log.hidden
    if(log.hidden)return find('history').replaceChildren()
    hush()
    const history=find('history')
    history.innerHTML=round.history.map(historyRow).reverse().join('')
    history.scrollTop=0
  }
  function hint(){
    const {planned,lights,mixed}=round.rules
    if(round.certain()){
      if(tip===1)return render(explain(round.example()),true,2)
      return render('想想你的答案，和每次称量的结果都相符吗？',true,1)
    }
    if(tip!==1){
      if(!mixed&&!planned&&lights===1&&round.history.length){
        return render(round.history.at(-1).result===0?'两边一样重，轻珠会上盘吗？':'哪边的珠子让盘子升高了？',true,1)
      }
      return render(mixed?'左盘升高，除了左边偏轻，还有什么可能？':planned?'哪些藏法到现在都给出相同的结果？':lights===2?'天平平衡，也可能是两边各放了一颗轻珠。':'想一想，左右两盘和没上秤的珠子，能分成差不多的三份吗？',true,1)
    }
    const [a,b]=round.suggest()
    render('试试左盘放'+list(a)+'，右盘放'+list(b)+'。',true,2)
  }
  function submit(heavy=false){
    const answer=heavy?picks.map(n=>-n):picks
    if(round.answer(answer)){
      play('correct')
      burst('star',12)
      render(round.rules.mixed?'判断正确！'+list(picks)+(heavy?'偏重。':'偏轻。'):'')
    }else{
      const feedback=explain(round.contradiction(answer))
      picks=[]
      play('retry')
      render(feedback)
    }
  }
  function commit(next){
    moves.push(table)
    setup(next,false)
  }
  function moveLabel({type,other},zone){
    switch(type){
      case 'add':return '加到'+sides[zone]+'盘'
      case 'replace':return '换下'+list([other])
      case 'swap':return '和'+list([other])+'互换'
      case 'shift':return '移到空位'
      case 'return':return '拿回桌上'
      case 'full':return '空位不够，试试少放几颗。'
      case 'one':return '一次只能替换一颗珠子。'
    }
  }
  function apply(move){
    if(!move)return
    if(!move.next)return render(moveLabel(move))
    commit(move.next)
  }
  function press(act,n){
    if(drag)cancelDrag()
    if(reader.press(act))return
    if(act==='pMenu')return choose(menu.hidden)
    if(!menu.hidden){
      if(act==='pTab')return choose(true,n===0)
      if(act==='pCourse'||act==='pLevel')start(n+(act==='pCourse'?courseStart:0))
      return
    }
    if(act==='pLog'||act==='pLogClose')return toggleLog()
    if(!log.hidden)return
    if(act==='pReset')return start(level)
    if(round.won){if(act==='pNext')start(level+1);return}
    if(act==='pHint')return hint()
    if(act==='pCollect'&&table[n].some(Boolean))return commit(collectPearls(table,n))
    if(act==='pUndo'&&round.history.length){
      round.undo()
      moves.length=0
      return setup(weighings.pop())
    }
    if(act==='pearl'){
      if(!round.certain())return render(round.rules.planned?'还不能分清所有藏法，换个摆法接着排。':'还有不止一种可能，再称一称吧。')
      const {lights,mixed}=round.rules
      if(picks.includes(n))picks=picks.filter(x=>x!==n)
      else picks=[...picks,n].slice(-lights)
      if(picks.length===lights&&!mixed)return submit()
      return render('',picks.length>0)
    }
    if((act==='pLight'||act==='pHeavy')&&round.rules.mixed&&picks.length===round.rules.lights)return submit(act==='pHeavy')
    if(act==='weigh'&&round.weigh(...pans())){
      weighings.push(table)
      moves.length=0
      picks=[]
      play('bubble')
      return render()
    }
    if(act==='pMoveUndo'&&moves.length)return setup(moves.pop(),false)
    if(act==='pClear')return commit(collectPearls(table))
  }
  function cancelDrag(){
    if(!drag)return
    drag.ghost?.remove()
    game.querySelectorAll('.pb-lifted').forEach(el=>el.classList.remove('pb-lifted'))
    if(drag.sweep)bank.querySelectorAll('.swept').forEach(el=>el.classList.remove('swept'))
    drag=null
    preview()
  }
  // Fill skipped cells on fast swipes. Reversing the swipe shrinks the range.
  function sweep(x){
    const {index,cols,stride,ids}=drag
    const first=Math.floor(index/cols)*cols
    const end=Math.max(first,Math.min(first+cols-1,ids.length-1,index+Math.round((x-drag.x)/stride)))
    const group=[]
    const direction=end<index?-1:1
    for(let j=index;;j+=direction){
      const n=ids[j]
      if(group.length<capacity())group.push(n)
      if(j===end)break
    }
    drag.group=group
    Array.from(bank.children).forEach((b,j)=>b.classList.toggle('swept',group.includes(ids[j])))
  }

  const target=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('.pearls [data-zone]')
  function destination(e){
    const hit=document.elementFromPoint(e.clientX,e.clientY)
    const zone=hit?.closest('.pearls [data-zone]')
    if(!zone)return
    const j=Number(zone.dataset.zone)
    const bead=hit.closest('.pb-bead'),gap=hit.closest('.pb-slot')
    const slot=bead?table[j].indexOf(Number(bead.dataset.act.split(':')[1])):gap?Number(gap.dataset.slot):undefined
    const move=pearlMove(table,drag.group,j,slot)
    if(move)return {move,j}
  }
  function preview(dest){
    game.querySelectorAll('.over,.exchange').forEach(el=>el.classList.remove('over','exchange'))
    for(const [j,load] of loads.entries())load.querySelector('span').textContent=panLabel(j)
    cue.hidden=!dest
    if(!dest)return
    const {move,j}=dest
    cue.textContent=(move.next?'松手 · ':'')+moveLabel(move,j)
    if(j===2)return bank.classList.add('over')
    const pan=loads[j]
    pan.querySelector('span').textContent=move.next?moveLabel(move,j):move.type==='one'?'只换一颗':'空位不够'
    if(move.other)pan.querySelector('[data-act="pearl:'+move.other+'"]').classList.add('exchange')
    else if(move.slots)for(const k of move.slots)pan.querySelector('[data-slot="'+k+'"]')?.classList.add('over')
  }
  game.addEventListener('pointerdown',e=>{
    const bead=e.target.closest('.pb-bead')
    if(!bead||drag||!e.isPrimary||e.button!==0||bead.disabled)return
    const n=Number(bead.dataset.act.split(':')[1])
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,group:[n]}
    if(round.rules.count>=6&&bead.parentElement===bank&&bank.children.length>1){
      drag.ids=table[2]
      drag.index=drag.ids.indexOf(n)
      drag.stride=bank.children[1].offsetLeft-bank.children[0].offsetLeft
      drag.cols=Number(bank.style.getPropertyValue('--cols'))
    }
    bead.setPointerCapture(e.pointerId)
  })
  function lift(){
    const ghost=document.createElement('div')
    ghost.className='pb-ghost'
    ghost.innerHTML=drag.group.map(n=>{
      const origin=game.querySelector('[data-act="pearl:'+n+'"]')
      origin.classList.add('pb-lifted')
      return '<span class="pb-bead">'+face(n)+'</span>'
    }).join('')
    ghost.style.setProperty('--unit',Math.max(40,Math.min(88,game.clientWidth*.8/drag.group.length,game.querySelector('.pb-lifted').offsetWidth))+'px')
    game.append(ghost)
    drag.ghost=ghost
  }
  game.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return
    const dx=Math.abs(e.clientX-drag.x),dy=Math.abs(e.clientY-drag.y)
    if(!drag.moved){
      if(Math.hypot(dx,dy)<8)return
      // Move capture off the pearl as soon as a drag begins, even for a short swipe.
      game.setPointerCapture(e.pointerId)
      drag.moved=true
      drag.sweep=drag.stride&&dy<drag.stride*.3&&dx>3*dy&&target(e)===bank
    }
    if(!drag.ghost){
      if(drag.sweep&&target(e)===bank&&dy<drag.stride*.65){
        sweep(e.clientX)
        return
      }
      lift()
    }
    const rect=game.getBoundingClientRect()
    drag.ghost.style.left=e.clientX-rect.left+'px'
    drag.ghost.style.top=e.clientY-rect.top+'px'
    preview(destination(e))
  })
  game.addEventListener('pointerup',e=>{
    if(drag?.id!==e.pointerId)return
    const dest=drag.moved&&destination(e)
    cancelDrag()
    if(dest&&!reader.press('move'))apply(dest.move)
  })
  game.addEventListener('pointercancel',e=>{
    if(drag?.id===e.pointerId)cancelDrag()
  })
  game.addEventListener('lostpointercapture',e=>{
    if(drag?.id===e.pointerId&&!game.hasPointerCapture(e.pointerId))cancelDrag()
  })
  start(courseStart)
  return {press,dispose(){cancelDrag();reader.dispose()}}
}
