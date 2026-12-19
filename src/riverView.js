import {levelGrid,ruleReader,legend,score} from './logicUi.js'
import {riverGroups,riverLevels,riverNames as name,riverRound,riverRules,seatsUsed} from './riverGame.js'
import {riverside,hull} from './riverArt.js'
import {i,button,ib} from './views.js'
import {tellLine,hush,play} from './sound.js'
import './river.css'

const names=ids=>ids.map(id=>name[id]).join('和')
const dock=(rules,p)=>[17,50,83][p===rules.shores.length-1?2:p]
function ruleStrip({menu,weight}){
  if(!menu.length)return '<b>每次能带一件</b><span>全部送到右岸</span>'
  const icons=ids=>'<span>'+ids.map(i).join('')+'</span>'
  const pairs=menu.map(({animals,foods,text},j)=>
    '<span class="rv-pair rv-pair-'+j+'" role="img" aria-label="'+text+'">'+icons(animals)+'<b>吃</b>'+icons(foods)+'</span>'
  ).join('')
  return '<span class="rv-watch">无人看管时</span>'+pairs+
    (weight?'<strong class="rv-weight"><em>×2</em> 占两座</strong>':'')
}

export function playRiver(host,s,burst,book){
  let level,game,rules,load,busy=false,timer,tip
  let explanation
  host.classList.remove('again')
  host.innerHTML=`<section class="panel river" role="dialog" aria-label="狼羊菜过河">
    <header><h2>${i('sheep')}狼羊菜过河</h2><div class="rv-level logic-level"></div><b class="rv-count logic-count"></b><div class="rv-legend" hidden>${legend()}</div>
      <div class="tools">${ib('say','speak','播放本关规则','listen rv-listen logic-listen')}${ib('exit','close','回游戏厅','close')}</div>
    </header>
    <div class="rv-menu logic-menu" hidden></div>
    <div class="rv-game side-play">
      <div class="rv-scene"></div>
      <div class="rv-diet"></div>
      <div class="rv-bar logic-bar"></div>
    </div>
  </section>`
  const el=part=>host.querySelector('.rv-'+part)
  const menu=el('menu')
  const reader=ruleReader(host,el)
  function choose(open){
    menu.hidden=!open
    el('game').hidden=open
    el('count').hidden=open
    el('legend').hidden=!open
    reader.disabled=open
    el('level').innerHTML=button('rvMenu',open?'继续玩':'第 '+(level+1)+' 关 ▾','',open?'继续玩':'选关，当前第'+(level+1)+'关',busy)
    if(!open){menu.replaceChildren();return}
    hush()
    menu.innerHTML=levelGrid(riverGroups,riverLevels,level,book,'rvLevel')
  }
  function start(j){
    level=j
    game=riverRound(j)
    rules=game.rules
    load=[]
    const {shores,seats,small}=rules
    choose(false)
    el('scene').innerHTML=riverside(shores.length===3)+
      '<div class="rv-talk" aria-live="polite"></div>'+
      shores.map((shore,p)=>`<div class="rv-shore" style="left:${dock(rules,p)}%">
        <b class="${p===1&&shores.length===3?'rv-island':''}">${shore}${p===1&&small?' · 最多两件':''}</b><div></div></div>`).join('')+
      `<div class="rv-boat" style="left:${dock(rules,0)}%">
        <div class="rv-deck">${i('player')}<div class="rv-seats"></div></div>${hull}</div>`
    explanation=riverRules(rules)
    reader.set(j,explanation.steps)
    el('diet').innerHTML=ruleStrip(explanation)
    el('seats').setAttribute('aria-label',seats+'个座位')
    render(rules.opening)
  }
  function prompt(){
    if(game.won())return level===riverLevels.length-1?'全都安全到达，最后一关也过啦！':'都到右岸啦！一共开了 '+game.trips()+' 趟。'
    if(game.spent())return '趟数用完了。回到还来得及的那一步吧！'
    if(load.length)return names(load)+'上船啦！'+(game.current().boat===1&&rules.shores.length===3?'往哪边开？':'点开船出发吧！')
    if(!game.trips())return rules.opening
    if(level<2&&game.current().boat===1)return '点空船返回，回左岸接下一位吧！'
    if(level<2)return rules.opening
    if(level===3&&game.trips()===3&&game.current().places.filter(p=>p===1).length===2)return '如果空船回去，谁会有危险？'
    if(game.current().boat===1&&rules.shores.length===3)return '到了小岛。可以留在这里，也可以继续带走。'
    return game.current().boat===0?'点岸上的伙伴或食物，让它上船。':'要空船回去，还是带点什么？'
  }
  function tell(line,voice=true){
    tellLine(el('talk'),line,voice)
  }
  function render(line='',problem=null,voice=true){
    const {items,shores,seats,limit,heavy}=rules
    const {boat,places}=game.current()
    const won=game.won(),spent=game.spent(),over=won||spent
    tip=0
    score(el('count'),book,level,'已开',game.trips(),game.optimal,won,limit)
    const scene=el('scene')
    scene.classList.toggle('rv-won',won)
    scene.classList.toggle('rv-error',!!problem||spent)
    scene.querySelectorAll('.rv-shore').forEach((bank,p)=>{
      const active=p===boat
      bank.classList.toggle('here',active&&!over)
      const local=items.filter((id,j)=>places[j]===p&&!load.includes(id))
      bank.dataset.size=local.length
      bank.lastElementChild.innerHTML=local.map(id=>{
        const j=items.indexOf(id),bad=problem?.pair?.includes(id)
        return button('rvPick:'+j,i(id)+'<span>'+name[id]+'</span>'+(heavy.includes(id)?'<em>×2</em>':''),
          'rv-item'+(bad?' unsafe':'')+(level===0&&!game.trips()?' first':''),shores[p]+'的'+name[id]+(heavy.includes(id)?'，占两座':'')+(active?'，点一下上船':''),!active||over)
      }).join('')
    })
    el('seats').innerHTML=load.map(id=>button('rvPick:'+items.indexOf(id),i(id),'rv-aboard'+(heavy.includes(id)?' wide':''),'让'+name[id]+'下船',over)).join('')+
      '<span aria-hidden="true">＋</span>'.repeat(seats-seatsUsed(rules,load))
    el('boat').style.left=dock(rules,boat)+'%'
    tell(line||prompt(),voice)
    const go=(act,label)=>button(act,label,'rv-go logic-go')
    let actions
    if(won)actions=level+1<riverLevels.length?go('rvNext','下一关 ›'):go('rvMenu','选关再玩')
    else if(spent)actions=go('rvBack','回到关键一步')
    else actions=shores.map((shore,to)=>{
      if(Math.abs(to-boat)!==1)return ''
      const label=shores.length===2?(boat&&!load.length?'空船返回':'开船'):'去'+shore
      return go('rvSail:'+to,to>boat?label+' →':'← '+label)
    }).join('')
    el('bar').innerHTML='<div>'+(!over?button('rvHint','提示'):'')+
      (!won?button('rvUndo','退一步','','',!game.trips()):'')+button('rvReset',won?'再玩一次':'重来')+'</div><div>'+actions+'</div>'
  }
  function pick(n){
    const id=rules.items[n]
    if(game.current().places[n]!==game.current().boat)return
    if(load.includes(id))load=load.filter(x=>x!==id)
    else if(rules.seats===1)load=[id]
    else if(seatsUsed(rules,[...load,id])>rules.seats)return render('座位不够啦，点船上的乘客让它先下来。',{error:'full'})
    else load.push(id)
    play('bubble')
    render('',null,level<3)
  }
  function sail(to){
    const result=game.sail(load,to)
    if(result.error){
      play('retry')
      if(result.error==='danger'){
        const [a,b]=result.pair
        return render('你一走，'+rules.shores[result.shore]+'的'+name[a]+'就会吃'+name[b]+'！',result)
      }
      return render('小岛放不下啦，靠岸时最多只能有两件。',result)
    }
    busy=true
    hush()
    play('bubble')
    el('scene').classList.remove('rv-error')
    el('boat').style.left=dock(rules,to)+'%'
    el('boat').classList.add('sailing')
    el('talk').textContent='驶向'+rules.shores[to]+'…'
    reader.disabled=true
    host.querySelectorAll('.rv-scene button,.rv-bar button,.rv-level button').forEach(b=>b.disabled=true)
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
    timer=setTimeout(()=>{
      busy=false
      load=[]
      el('boat').classList.remove('sailing')
      choose(false)
      if(game.won()){
        play('correct')
        burst('star',12)
      }else if(game.spent())play('retry')
      render('',null,level<4||game.won()||game.spent())
    },reduced?0:530)
  }
  function hint(){
    const {rewind,to,load:next}=game.guide()
    el('scene').classList.remove('rv-error')
    const btn=el('bar').querySelector('[data-act="rvHint"]')
    if(rewind){
      tell('剩下的趟数不够了，退回 '+rewind+' 趟再换个走法。')
      btn.dataset.act='rvBack'
      btn.textContent='回到关键一步'
      return
    }
    host.querySelectorAll('.suggested').forEach(node=>node.classList.remove('suggested'))
    tip=1-tip
    if(tip){
      btn.textContent='看走法'
      const text=level===0?'点草地上的小羊，再点开船。':level===1?'送完一个，可以空船回来吗？':
        next.length===0?'如果谁都不带，岸上的伙伴安全吗？':
        game.current().boat===rules.shores.length-1?'想想看，谁需要跟船一起回去？':
        rules.small?'先算一下，靠岸后小岛上一共会有几件？':'你离开后，谁和谁不能留在一起？'
      tell(text)
    }else{
      btn.textContent='提示'
      for(const id of next){
        const target=el('scene').querySelector('[data-act="rvPick:'+rules.items.indexOf(id)+'"]')
        target.classList.add('suggested')
      }
      if(!next.length&&!load.length)el('bar').querySelector('[data-act="rvSail:'+to+'"]').classList.add('suggested')
      tell((next.length?'带上'+names(next):'空船')+'，去'+rules.shores[to]+'。')
    }
  }
  function press(act,n){
    if(busy)return
    if(reader.press(act))return
    if(act==='rvMenu')return choose(menu.hidden)
    if(!menu.hidden){if(act==='rvLevel')start(n);return}
    if(act==='rvReset')return start(level)
    if(game.won()){if(act==='rvNext')start(level+1);return}
    if(act==='rvUndo'||act==='rvBack'){
      game.undo(act==='rvBack'?game.guide().rewind:1)
      load=[]
      return render()
    }
    if(game.spent())return
    if(act==='rvHint')return hint()
    if(act==='rvPick')return pick(n)
    if(act==='rvSail')sail(n)
  }
  start(0)
  return {press,dispose(){clearTimeout(timer);reader.dispose()}}
}
