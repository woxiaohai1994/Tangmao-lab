import {juiceGroups,juiceLevels,juiceRound,juiceOpening,juiceRules,positions} from './juiceGame.js'
import {jar,orchard,surface} from './juiceArt.js'
import {levelGrid,ruleReader,legend,score} from './logicUi.js'
import {i,ib,button} from './views.js'
import {hush,tellLine,play} from './sound.js'
import './juice.css'

export function playJuice(host,s,burst,book){
  let level,game,from,tip,frame
  host.classList.remove('again')
  host.innerHTML=`<section class="panel juice" role="dialog" aria-label="三坛分果汁">
    <header><h2>${i('juice')}三坛分果汁</h2><div class="ju-level logic-level"></div><b class="ju-count logic-count"></b><div class="ju-legend" hidden>${legend()}</div>
      <div class="tools">${ib('say','speak','播放本关规则','listen logic-listen ju-listen')}${ib('exit','close','回游戏厅','close')}</div>
    </header>
    <div class="ju-menu logic-menu" hidden></div>
    <div class="ju-game">
      <div class="ju-scene">${orchard}
        <div class="ju-talk" aria-live="polite"></div>
        <div class="ju-jars"><div class="ju-goals"></div></div>
        <svg class="ju-stream" aria-hidden="true"><path pathLength="1"/><path pathLength="1"/></svg>
      </div>
      <div class="ju-bar logic-bar"></div>
    </div>
  </section>`
  const el=part=>host.querySelector('.ju-'+part)
  const menu=el('menu'),scene=el('scene')
  const reader=ruleReader(host,el)
  const jars=()=>Array.from(scene.querySelectorAll('.ju-jar'))
  function choose(open){
    menu.hidden=!open
    el('game').hidden=open
    el('count').hidden=open
    el('legend').hidden=!open
    reader.disabled=open
    el('level').innerHTML=button('juMenu',open?'继续玩':'第 '+(level+1)+' 关 ▾','',open?'继续玩':'选关，当前第'+(level+1)+'关')
    menu.innerHTML=open?levelGrid(juiceGroups,juiceLevels,level,book,'juLevel'):''
  }
  function start(j){
    level=j
    game=juiceRound(j)
    reader.set(j,juiceRules(game.rules))
    choose(false)
    render(juiceOpening(j),true)
  }
  function tell(text,voice=true){
    tellLine(el('talk'),text,voice)
  }
  function drawJar(amount,j){
    const {caps,goal}=game.rules
    const scale=.58+.42*Math.sqrt(caps[j]/caps[0])
    const hit=amount===goal[j]
    const body=`<span class="ju-bottle" style="--scale:${scale}">
      ${jar(j,caps[j],amount,goal[j])}
      <span class="ju-mark" style="top:${surface(goal[j]/caps[j])/2.4}%">${i('star')}${goal[j]}</span>
      <span class="ju-arrow"></span>
    </span><span class="ju-value"><b>${amount}</b> / ${caps[j]}${hit?i('check'):''}</span>`
    return button('juJar:'+j,body,'ju-jar'+(hit?' hit':''),
      positions[j]+'的坛子，有'+amount+'杯，能装'+caps[j]+'杯，目标'+goal[j]+'杯',game.won()||game.spent())
  }
  function render(line='',voice=false){
    from=null
    tip=null
    const {limit}=game.rules,won=game.won(),spent=game.spent()
    scene.classList.toggle('won',won)
    scene.classList.toggle('spent',spent)
    score(el('count'),book,level,'已倒',game.turns(),game.optimal,won,limit)
    el('goals').innerHTML=game.current().map(drawJar).join('')
    const go=(act,title)=>button(act,title,'logic-go')
    const action=won?(level+1<juiceLevels.length?go('juNext','下一关 ›'):go('juMenu','选关再玩')):
      spent?go('juBack','回到关键一步'):''
    el('bar').innerHTML=(!won&&!spent?button('juHint','提示'):'')+'<div>'+
      (!won?button('juUndo','退一步','','',!game.turns()):'')+button('juReset',won?'再玩一次':'重来')+'</div>'+action
    if(won)return tell('果汁分好啦！')
    if(spent)return tell('次数用完啦，退一步再试试。')
    if(!level&&!game.turns())jars()[0].classList.add('ju-guide')
    tell(line||(!game.turns()?juiceOpening(level):'让果汁对准星星，接下来倒哪一坛？'),voice)
  }
  function select(j,to){
    from=j
    if(!level&&game.current()[0]===2&&j===0)to=1
    jars().forEach((node,k)=>{
      node.classList.toggle('chosen',k===j)
      node.classList.toggle('ju-guide',k===to)
      node.setAttribute('aria-pressed',String(k===j))
    })
    if(to!=null)return tell(!level&&!game.turns()?'再点中间的小坛子。':'倒进'+positions[to]+'的坛子。')
    tell('点一个坛子接果汁。',level<3)
  }
  function transfer(to){
    const before=game.current(),source=from
    if(!game.move(source,to))return tell('这个坛子已经满啦，换一个吧。')
    const after=game.current(),{caps}=game.rules
    play('bubble')
    function finish(){
      frame=null
      el('stream').style.display='none'
      reader.disabled=false
      el('level').firstElementChild.disabled=false
      if(game.won()){
        play('correct')
        burst('star',12)
      }else if(game.spent())play('retry')
      render()
    }
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return finish()
    const nodes=jars(),paths=el('stream').children
    reader.disabled=true
    host.querySelectorAll('.ju-game button,.ju-level button').forEach(b=>b.disabled=true)
    nodes.forEach(node=>node.classList.remove('ju-guide','chosen'))
    const box=scene.getBoundingClientRect()
    const mouth=j=>{
      const r=nodes[j].querySelector('.ju-bottle').getBoundingClientRect()
      return [r.left+r.width/2-box.left,r.top+.05*r.height-box.top]
    }
    const [x,y]=mouth(source),[u,v]=mouth(to)
    const top=Math.min(y,v)-.13*box.height
    for(const path of paths)path.setAttribute('d',`M${x} ${y} C${x} ${top} ${u} ${top} ${u} ${v}`)
    el('stream').style.display='block'
    tell('倒了 '+(before[source]-after[source])+' 杯',false)
    const liquids=nodes.map(node=>node.querySelector('.ju-liquid'))
    const start=performance.now()
    const clamp=n=>Math.min(1,Math.max(0,n))
    function animate(now){
      const t=(now-start)/570
      if(t>=1)return finish()
      const lead=clamp(t*2),tail=clamp(t*2-1)
      for(const path of paths)path.style.strokeDasharray='0 '+tail+' '+(lead-tail)+' 1'
      for(const j of [source,to]){
        const f=clamp((t-(j===to ? .28 : 0))/.72)
        const n=before[j]+(after[j]-before[j])*f
        liquids[j].setAttribute('transform','translate(0 '+surface(n/caps[j])+')')
        liquids[j].setAttribute('opacity',clamp(n*15/caps[j]))
      }
      frame=requestAnimationFrame(animate)
    }
    frame=requestAnimationFrame(animate)
  }
  function hint(){
    if(tip){
      const [j,to]=tip
      render()
      select(j,to)
      return
    }
    render()
    const {move,rewind}=game.guide()
    const btn=el('bar').firstElementChild
    if(rewind){
      btn.dataset.act='juBack'
      btn.textContent='回到关键一步'
      return tell('剩下的次数不够了，退回'+rewind+'步再试试。')
    }
    tip=move
    btn.textContent='看走法'
    const [j,to]=move
    const room=game.rules.caps[to]-game.current()[to]
    if(level===0)return tell('点左边的大坛子，再点中间的小坛子。')
    tell(game.current()[j]>room?positions[to]+'还能装'+room+'杯，倒满它能剩下多少？':
      positions[j]+'有'+game.current()[j]+'杯，哪个坛子能把它全接住？')
  }
  function press(act,j){
    if(frame!=null)return
    if(reader.press(act))return
    hush()
    if(act==='juMenu')return choose(menu.hidden)
    if(!menu.hidden){if(act==='juLevel')start(j);return}
    if(act==='juReset')return start(level)
    if(game.won()){if(act==='juNext')start(level+1);return}
    if(act==='juUndo'||act==='juBack'){
      game.undo(act==='juBack'?game.guide().rewind:1)
      return render()
    }
    if(game.spent())return
    if(act==='juHint')return hint()
    if(act!=='juJar')return
    if(from===j)return render()
    if(from!=null)return transfer(j)
    if(!game.current()[j])return tell('这里是空的，先点有果汁的坛子。')
    if(tip)render()
    select(j)
  }
  start(0)
  return {press,dispose(){cancelAnimationFrame(frame);reader.dispose()}}
}
