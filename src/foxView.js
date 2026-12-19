import {foxGroups,foxLevels,foxRound,foxRules,foxOpening} from './foxGame.js'
import {forest,den} from './foxArt.js'
import {levelGrid,legend,ruleReader,score} from './logicUi.js'
import {button,ib,i} from './views.js'
import {tellLine,hush,play} from './sound.js'
import './fox.css'

function trail({length,holes}){
  const fork=holes.length>length,span=Math.min(100-94/length,25*(length-1))
  const points=holes.map(({x,y})=>[50+span*(x/(length-1)-.5),fork?84-34*y:53])
  const paths=holes.map(({near},j)=>near.filter(k=>k>j).map(k=>
    `<line x1="${points[j][0]}%" y1="${points[j][1]}%" x2="${points[k][0]}%" y2="${points[k][1]}%"/>`).join('')).join('')
  return `<svg aria-hidden="true"><g>${paths}</g><g>${paths}</g></svg>`+points.map(([x,y],j)=>
    `<div style="left:${x}%;top:${y}%">${button('fxCheck:'+j,den+'<span></span><b>'+(j+1)+'</b>','fx-den')}</div>`).join('')
}

let introduced=false
export function playFox(host,s,burst,book){
  let level,round,tip,timer,replay,day
  host.classList.remove('again')
  host.innerHTML=`<section class="panel fox" role="dialog" aria-label="找狐狸">
    <header><h2>${i('fox')}找狐狸</h2><div class="fx-level logic-level"></div>
      <b class="fx-count logic-count"></b><div class="fx-legend" hidden>${legend()}</div>
      <div class="tools">${ib('say','speak','播放本关规则','listen logic-listen fx-listen')}${ib('exit','close','回游戏厅','close')}</div>
    </header>
    <div class="fx-menu logic-menu" hidden></div>
    <div class="fx-game">
      <div class="fx-scene">${forest}
        <div class="fx-talk" aria-live="polite"></div>
        <div class="fx-trail"></div><div class="fx-history"></div>
      </div>
      <div class="fx-bar logic-bar"></div>
    </div>
  </section>`
  const el=part=>host.querySelector('.fx-'+part)
  const menu=el('menu'),reader=ruleReader(host,el)
  function choose(open){
    el('game').hidden=open
    menu.hidden=!open
    el('count').hidden=open
    el('legend').hidden=!open
    reader.disabled=open
    el('level').innerHTML=button('fxMenu',open?'继续玩':'第 '+(level+1)+' 关 ▾','',open?'继续玩':'选关，当前第'+(level+1)+'关')
    menu.innerHTML=open?levelGrid(foxGroups,foxLevels,level,book,'fxLevel'):''
  }
  function start(j,speak=true){
    level=j
    round=foxRound(j)
    reader.set(j,foxRules(round.rules))
    tip=0
    choose(false)
    const {length,holes}=round.rules
    el('trail').classList.toggle('fork',holes.length>length)
    el('trail').style.setProperty('--length',length)
    el('trail').innerHTML=trail(round.rules)
    render(foxOpening(j),speak)
  }
  function render(line='',speak=false){
    const {checks,rules}=round,{limit}=rules
    const won=round.won(),spent=round.spent(),last=checks.at(-1)
    const showPaws=tip!==0&&!replay&&!won&&!spent
    const fox=replay?replay[day]:won?last:-1
    const highlight=tip===2?round.guide().first:-1
    score(el('count'),book,level,'已查',checks.length,round.optimal,won,limit)
    el('trail').querySelectorAll('button').forEach((node,j)=>{
      const paw=showPaws&&round.current().includes(j)
      node.querySelector('span').innerHTML=j===fox?i('fox'):paw?i('paw'):''
      node.setAttribute('aria-label',(j+1)+'号洞'+(j===fox?'，狐狸':paw?'，有脚印':''))
      node.classList.toggle('show-fox',j===fox)
      node.classList.toggle('point',j===highlight)
      node.classList.toggle('miss',!!replay&&checks[day]===j)
      node.disabled=spent||won
    })
    el('history').innerHTML=checks.length?checks.slice(-20).map((n,j,shown)=>'<b class="'+(j===(replay?day:shown.length-1)?'latest':'')+'">'+(n+1)+'</b>').join(''):''
    const normal=(act,label,disabled)=>button(act,label,'','',disabled)
    const go=(act,label)=>button(act,label,'logic-go')
    let controls
    if(replay){
      line='第 '+(day+1)+' 天，你查了 '+(checks[day]+1)+' 号，狐狸躲在 '+(fox+1)+' 号。'
      controls=normal('fxStop','结束回放')+go('fxBack','回到关键一步')
    }else if(won){
      line='找到啦！狐狸躲在 '+(last+1)+' 号洞。'
      controls=normal('fxReset','再玩一次')+(level+1<foxLevels.length?go('fxNext','下一关 ›'):go('fxMenu','选关再玩'))
    }else{
      if(!line)line=spent?'狐狸溜走了，看看它是怎么躲的吧！':!checks.length?foxOpening(level):
        (last+1)+' 号没找到。过了一晚，再查哪里？'
      const rewind=spent||tip===-1
      controls='<div>'+(spent?normal('fxReplay','看回放'):normal('fxHint',tip===1?'看走法':showPaws?'收起提示':'提示'))+
        normal('fxUndo','退一步',!checks.length)+normal('fxReset','重来')+'</div>'+
        (rewind?go('fxBack','回到关键一步'):'')
    }
    el('bar').innerHTML=controls
    tellLine(el('talk'),line,speak)
  }
  function hint(){
    if(tip===2||tip===-1){
      tip=0
      return render()
    }
    const {rewind,first}=round.guide()
    if(rewind){
      tip=-1
      return render('还差几次，退回 '+rewind+' 步就来得及。',true)
    }
    tip=tip===1?2:1
    render(tip===2?'试试查 '+(first+1)+' 号洞。':round.current().length===1?'看看，狐狸只能在哪个洞？':
      '有脚印的洞，狐狸都有可能藏在那里。',true)
  }
  function stopReplay(){
    clearTimeout(timer)
    replay=null
    reader.disabled=false
  }
  function showDay(){
    if(day===replay.length){stopReplay();render();return}
    render()
    play('bubble')
    timer=setTimeout(()=>{day++;showDay()},1100)
  }
  function press(act,n){
    if(reader.press(act))return
    hush()
    if(replay){stopReplay();render()}
    if(act==='fxMenu')return choose(menu.hidden)
    if(!menu.hidden){if(act==='fxLevel')start(n);return}
    if(act==='fxReset')return start(level)
    if(round.won()){if(act==='fxNext')start(level+1);return}
    if(act==='fxReplay'&&round.spent()){
      reader.disabled=true
      replay=round.escape()
      day=0
      return showDay()
    }
    if(act==='fxHint')return hint()
    if(act==='fxUndo'||act==='fxBack'){
      round.undo(act==='fxBack'?round.guide().rewind:1)
      tip=0
      return render()
    }
    if(act==='fxCheck'&&round.check(n)){
      tip=0
      if(round.won()){play('correct');burst('star',12)}
      else play(round.spent()?'retry':'bubble')
      render('',level<3||round.won()||round.spent())
    }
  }
  start(0,introduced)
  if(!introduced){
    introduced=true
    reader.open(()=>tellLine(el('talk'),foxOpening(0)))
  }
  return {press,dispose(){clearTimeout(timer);reader.dispose()}}
}
