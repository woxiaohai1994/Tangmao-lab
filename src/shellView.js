import {legend,levelButton,score,ruleReader} from './logicUi.js'
import {shellGroups,shellLevels,shellRound,shellRule,openingLine,shellRules} from './shellGame.js'
import {i,ib,button} from './views.js'
import {say,play,hush} from './sound.js'
import './shells.css'

const amount=['','一个','两个','三个','四个']
const total=shellLevels.length
const shells=n=>Array.from({length:n},()=>i('shell')).join('')
const shore=`<svg class="shore" viewBox="0 0 640 260" preserveAspectRatio="none" aria-hidden="true">
  <circle cx="446" cy="46" r="26" fill="#fff5aa" stroke="#fffcca" stroke-width="6"/>
  <path fill="#fff" opacity=".88" d="M82 39q-5-12 18-14q20-30 45 0q23-3 21 14ZM489 55q-3-12 16-13q16-27 33 0q25-1 23 13Z"/>
  <path fill="#77cb90" d="M0 94Q104 18 153 79Q202 64 254 100M420 100Q492 48 540 79Q566 42 640 53V100"/>
  <path fill="#36c6cf" d="M0 91q130-9 250 2t390-4v120H0Z"/>
  <path fill="#79e4de" d="M0 110q100-7 200 4t220-2t220 0v80H0Z"/>
  <path stroke="#eaffed" stroke-width="4" stroke-linecap="round" d="M123 104h44m15 0h8m246-3h28m-12 17h68m-189 8h20"/>
  <path fill="#ffdf94" stroke="#fffadf" stroke-width="11" d="M-12 136Q65 119 180 143T396 143T652 132V273H-12Z"/>
  <path fill="#ffe8af" d="M0 169q120-14 212 3t240-2t188-3v93H0Z"/>
  <path fill="#ff9964" stroke="#e98554" stroke-width="3" stroke-linejoin="round" d="M33 185l12 7 13-8-3 15 11 11-16 1-7 14-5-15-15-4 13-8Z"/>
  <path fill="#efbf73" d="M573 221q8-16 20 0q-9 6-20 0M600 210q5-10 13 0q-6 6-13 0M83 233q5-10 12 0q-5 5-12 0"/>
</svg>`

export function playShells(host,s,burst,book){
  const pet=s.friends[s.active].name
  let round=shellRound(),timer,busy=false,hint=0
  host.classList.remove('again')
  host.innerHTML=`<section class="panel shells" role="dialog" aria-label="拿贝壳">
    <header><h2>${i('shell')}拿贝壳</h2><div class="shell-levels"></div><b class="shell-count logic-count"></b><div class="shell-legend" hidden>${legend()}</div>
    <div class="tools">${ib('say','speak','播放本关规则','listen')}${ib('exit','close','回游戏厅','close')}</div></header>
    <div class="shell-menu" hidden></div>
    <div class="shell-beach">${shore}
      <div class="shell-seats"></div>
      <div class="shell-message" aria-live="polite"></div>
      <div class="shell-sand"></div>
    </div>
    <div class="shell-caption"></div>
    <div class="shell-picks"></div>
    <div class="shell-tools"></div>
  </section>`
  const find=key=>host.querySelector('.shell-'+key)
  const done=()=>busy?'':round.winner
  function seat(who,items,turn){
    const child=who==='child'
    return `<div class="shell-seat ${who}${who===turn?' current':''}">
      <div class="shell-face">${i(child?'player':s.active)}</div>
      <div><b>${child?'你':pet}</b><div class="shell-tray">${items}</div></div></div>`
  }
  const menu=find('menu')
  const reader=ruleReader(host,()=>find('caption'))
  function choose(open){
    menu.hidden=!open
    find('count').hidden=open
    find('legend').hidden=!open
    reader.disabled=open||busy
    host.querySelector('.shells').classList.toggle('choosing',open)
    find('levels').innerHTML=button('shellMenu',open?'继续玩':'第 '+(round.level+1)+' 关 ▾',
      'selected',open?'继续玩':'选关，当前第'+(round.level+1)+'关',busy)
    if(!open){menu.replaceChildren();return}
    hush()
    let level=0
    menu.innerHTML=shellGroups.map(([title,levels],g)=>{
      const heading=g===0?'<h3>认识规则</h3>':g===3?'<h3>推算对手的下一步</h3>':''
      return heading+'<div class="shell-group"><b>'+title+'</b>'+levels.map(rules=>{
        const k=level++
        return levelButton(book,k,round.level,'shellLevel','',rules.count+'个贝壳，'+shellRule(rules))
      }).join('')+'</div>'
    }).join('')
  }

  function explanation(){
    const {left,take,keep,index,starter}=round.advice()
    if(index<0){
      if(hint===1)return round.starter?'换个先拿的人，结果会变吗？':'假如你先拿，能给伙伴留下哪些数量？'
      return starter==='pet'?'让伙伴先拿。它怎么拿，你都有赢法。':'你先拿有赢法，想想第一步拿几个。'
    }
    if(hint===1){
      if(index<round.moves.length)return '回想一下，剩 '+left+' 个时还可以怎么拿？'
      if(!keep)return '现在的贝壳，你能一次拿完吗？'
      if(keep===1)return '能不能只留一个给伙伴？'
      return '试着倒推，剩几个时谁先拿谁就难赢？'
    }
    return '剩 '+left+' 个时，拿 '+take+' 个，'+(keep?'留 '+keep+' 个给伙伴。':'就拿完啦！')
  }
  function announce(text){
    say(text,undefined,find('caption'))
  }
  function line(){
    if(hint)return explanation()
    if(done()==='child'){
      if(book.rows.filter(row=>row?.moves).length===total)return '三十关都赢啦！'
      return round.rules.loseLast?'伙伴拿到了最后一个，你赢啦！':'你拿到了最后一个，你赢啦！'
    }
    if(done()==='pet')return round.rules.loseLast?'你拿到了最后一个，这次是伙伴赢。':'伙伴拿到了最后一个。再试试吧！'
    if(round.moves.length||round.starter&&round.rules.chooseFirst)return shellRule(round.rules)
    return openingLine(round.rules)
  }

  function drawSand(result,id){
    const {count,loseLast}=round.rules
    const sand=find('sand')
    sand.className='shell-sand'
    if(hint===2){
      const {take,keep,pairs,starter}=round.advice()
      if(starter){
        sand.innerHTML='<div class="shell-example">'+i(starter==='child'?'player':s.active)+'先拿</div>'
      }else if(keep<=1){
        sand.innerHTML='<div class="shell-example">'+i('player')+(take>4?'拿 '+take:shells(take))+(keep?'<b>→</b>'+i(s.active)+i('shell'):'')+'</div>'
      }else{
        sand.classList.add('examples')
        const small=round.rules.options.length===2
        sand.innerHTML=pairs.map(([a,b])=>'<div class="shell-example">'+i(s.active)+
          (small?shells(a):'拿 '+a)+'<b>→</b>'+i('player')+(small?shells(b):'拿 '+b)+'</div>').join('')
      }
    }else if(result){
      const childLast=round.petTurn
      sand.innerHTML='<div class="shell-last">'+i(result==='child'?'star':s.active)+
        (childLast?'你':pet)+'拿到了最后一个</div>'
    }else{
      const rows=count>24?3:count>8?2:1
      const cols=Math.ceil(count/rows)
      sand.classList.toggle('many',count>5)
      sand.classList.toggle('double',rows===2)
      sand.classList.toggle('triple',rows===3)
      sand.classList.toggle('wide',cols>10)
      sand.style.setProperty('--columns',cols)
      sand.innerHTML=Array.from({length:count},(_,k)=>
        '<span class="shell-spot">'+(k<id?'':'<span data-piece="'+k+'" class="'+
        (loseLast&&k===count-1?'avoid':'')+'">'+i('shell')+'</span>')+'</span>').join('')
    }
  }

  function paint(){
    const {level,moves,left,petTurn,rules}=round
    const {options,loseLast}=rules
    const deciding=!round.starter
    const result=done()
    score(find('count'),book,level,'已拿',round.turns,round.optimal,result==='child')
    choose(false)
    const tray=['','']
    let id=0
    for(const [index,n] of moves.entries()){
      const side=(index+Number(round.starter==='pet'))%2
      // A compact tray shows each player's latest move in the longer rounds.
      if(rules.count>5)tray[side]=''
      for(let j=0;j<n;j++)tray[side]+='<span data-piece="'+(id++)+'">'+i('shell')+'</span>'
      if(n>4)tray[side]='<div class="shell-stack">'+tray[side]+'</div><small>×'+n+'</small>'
    }
    const turn=deciding?'':result||(busy&&!petTurn?'pet':'child')
    find('seats').innerHTML=seat('child',tray[0],turn)+seat('pet',tray[1],turn)
    find('message').textContent=hint===2?'试试这样拿':result==='child'?'你赢啦！':result==='pet'?pet+'赢啦！':
      busy?(petTurn?'你拿了 ':'伙伴拿了 ')+moves.at(-1)+' 个':deciding?left+' 个，谁先拿？':'还剩 '+left+' 个'
    drawSand(result,id)
    const caption=find('caption')
    caption.classList.toggle('reverse',loseLast)
    caption.textContent=hint?explanation():result==='child'&&book.rows.filter(row=>row?.moves).length===total?'三十关都赢啦！':shellRule(rules)
    const large=options.at(-1)>4
    const pick=n=>button('shellTake:'+n,large?'拿 '+n+' 个':'<span>'+shells(n)+'</span>拿'+amount[n],
      'pick','拿'+(amount[n]||n+'个'),busy||n>left)
    const primary=(act,text)=>button(act,text,'pick')
    const picks=find('picks')
    picks.classList.toggle('multi',!deciding&&!result&&hint!==2&&options.length>2)
    if(hint===2){
      const back=!deciding&&round.advice().index<moves.length
      picks.innerHTML=back?primary('shellRewind','回到那一步')+primary('shellHint','收起'):primary('shellHint','继续玩')
    }else if(deciding){
      picks.innerHTML=primary('shellBegin:0',i('player')+'我先拿')+primary('shellBegin:1',i(s.active)+'伙伴先拿')
    }else if(result==='pet'){
      picks.innerHTML=primary('shellUndo','退一步再试')+primary('shellReset','重来')
    }else if(result==='child'){
      picks.innerHTML=level<total-1?primary('shellNext','下一关 '+i('star')):
        primary('shellLevel:0','从头再玩')+primary('exit','回游戏厅')
    }else picks.innerHTML=options.map(pick).join('')
    find('tools').innerHTML=hint===2?'':(result==='pet'?'':button('shellUndo',i('back')+'退一步','','',deciding||(!rules.chooseFirst&&!moves.length)||busy)+
      button('shellReset',i('swap')+'重来'))+
      (result==='child'?'':button('shellHint',i(s.active)+(hint?'看一看':'提示'),'','',busy))
  }
  function start(level){
    clearTimeout(timer)
    round=shellRound(level)
    reader.set(level,shellRules(round.rules))
    busy=false;hint=0
    paint()
    announce(line())
  }
  // Move the very same pieces from the sand to their new places in each tray.
  function move(n){
    const sources=[...find('sand').querySelectorAll('[data-piece]')].slice(0,n)
    const rects=sources.map(el=>el.getBoundingClientRect())
    paint()
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
    const step=Math.min(130,Math.round(380/n))
    if(!reduced)sources.forEach((el,j)=>{
      const target=host.querySelector('[data-piece="'+el.dataset.piece+'"]')
      const to=target.getBoundingClientRect(),from=rects[j]
      const x=from.x+from.width/2-to.x-to.width/2,y=from.y+from.height/2-to.y-to.height/2
      target.animate([
        {transform:`translate(${x}px,${y}px) scale(${from.width/to.width})`},
        {transform:`translate(${x*.45}px,${y*.45-32}px) scale(1.8)`},
        {transform:'none'}
      ],{duration:400,delay:step*j,fill:'backwards',easing:'ease-in-out'})
    })
    play('bubble')
    timer=setTimeout(()=>{
      if(round.left&&round.petTurn){
        reply()
        return
      }
      busy=false
      if(round.winner==='child'){play('correct');burst('star',12)}
      paint()
      announce(round.winner?line():'还剩'+round.left+'个，轮到你啦。')
    },(reduced?350:480+(n-1)*step)+(round.petTurn&&round.left?235:0))
  }
  function reply(){
    round.reply()
    move(round.moves.at(-1))
  }
  function press(act,k){
    if(reader.press(act))return
    if(act==='shellMenu'&&!busy){choose(menu.hidden);return}
    if(act==='shellLevel'&&shellLevels[k]){
      if(k===round.level&&!round.winner)choose(false)
      else start(k)
      return
    }
    if(act==='shellReset'){start(round.level);return}
    if(busy)return
    if(act==='shellBegin'&&round.begin(k===0?'child':'pet')){
      hint=0;hush()
      if(round.petTurn){busy=true;reply()}
      else{paint();announce('轮到你啦。')}
      return
    }
    if(act==='shellNext'&&round.winner==='child'&&round.level<total-1){start(round.level+1);return}
    if((act==='shellUndo'||act==='shellRewind')&&round.starter){
      if(act==='shellRewind')round.rewind(round.advice().index)
      else round.undo()
      hint=0;paint();announce(round.starter?'回到这一步，还剩'+round.left+'个。':line())
    }else if(act==='shellHint'){
      hint=(hint+1)%3
      paint();announce(line())
    }else if(act==='shellTake'&&hint!==2&&round.take(k)){
      hush()
      busy=true;hint=0
      move(k)
    }
  }
  start(0)
  return {press,dispose(){clearTimeout(timer);reader.dispose()}}
}
