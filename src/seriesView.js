import {series} from './logicSeries.js'
import {levelGrid,legend,pointScore,ruleReader,score} from './logicUi.js'
import {button,ib,i} from './views.js'
import {tellLine,hush,play} from './sound.js'
import {pirateBoard} from './pirateView.js'
import {ferryBoard} from './ferryView.js'
import {hanoiBoard,frogBoard} from './stepView.js'
import {vineBoard} from './ropeView.js'
import {harborBoard,solitaireBoard} from './boardView.js'
import {sampleBoard,fruitBoard,twentyBoard} from './boxView.js'
import {beadBoard,eggBoard} from './labView.js'
import {raceBoard} from './raceView.js'
import {rayBoard} from './rayView.js'
import {chaseBoard} from './chaseView.js'
import {truthBoard,gateBoard} from './logicTalkView.js'
import {houseBoard} from './houseView.js'
import {hatsBoard} from './hatsView.js'
import {cardsBoard} from './cardsView.js'
import {birthdayBoard} from './dateView.js'
import {mudBoard} from './mudView.js'
import {lampBoard} from './lampView.js'
import {relayBoard} from './relayView.js'
import {shakeBoard} from './shakeView.js'
import {islesBoard,campBoard,beaconBoard} from './tileView.js'
import {coastBoard,mosaicBoard,pastureBoard} from './shoreView.js'
import {skylineBoard,queensBoard,trailBoard,tourBoard} from './chessView.js'
import {takeBoard,endsBoard,dotsBoard} from './takeView.js'
import {houndsBoard,sowingBoard} from './farmView.js'
import {dropBoard,millsBoard,hexagonBoard} from './connectView.js'
import {fairBoard,trimBoard,offerBoard} from './fairView.js'
import {partnerBoard,poolBoard,guessBoard,defenseBoard} from './partnerView.js'
import {dollarBoard,bidGridBoard,saleBoard,sealedBoard,uniqueBoard} from './marketView.js'
import {dominoBoard,blindBoard,lockerBoard,lizardBoard} from './proofView.js'
import {magicBoard,targetBoard} from './numberView.js'
import {biasBoard,doorsBoard} from './chanceView.js'
import {coloringBoard,floodBoard} from './colorView.js'
import './series.css'
import './landscape.css'

const boards={
  coloring:coloringBoard,flood:floodBoard,
  magic:magicBoard,target:targetBoard,bias:biasBoard,doors:doorsBoard,
  domino:dominoBoard,blind:blindBoard,locker:lockerBoard,lizard:lizardBoard,
  dollar:dollarBoard,bidGrid:bidGridBoard,rising:saleBoard,falling:saleBoard,firstPrice:sealedBoard,
  secondPrice:sealedBoard,allPay:sealedBoard,unique:uniqueBoard,jarBid:sealedBoard,
  dilemma:partnerBoard,pool:poolBoard,guess:guessBoard,narrow:partnerBoard,netFish:partnerBoard,defense:defenseBoard,
  fair:fairBoard,trim:trimBoard,offer:offerBoard,
  drop:dropBoard,mills:millsBoard,hexagon:hexagonBoard,
  hounds:houndsBoard,sowing:sowingBoard,
  nim:takeBoard,chomp:takeBoard,ends:endsBoard,dots:dotsBoard,
  skyline:skylineBoard,queens:queensBoard,eulerRoad:trailBoard,tour:tourBoard,
  coast:coastBoard,mosaic:mosaicBoard,pasture:pastureBoard,
  isles:islesBoard,camp:campBoard,beacon:beaconBoard,
  signalLamp:lampBoard,boxRelay:relayBoard,handshake:shakeBoard,
  mudDots:mudBoard,
  birthday:birthdayBoard,
  hatLine:hatsBoard,flipMagic:cardsBoard,
  village:houseBoard,
  truthIsland:truthBoard,twinGates:gateBoard,
  rayBox:rayBoard,chase:chaseBoard,
  racing:raceBoard,beadsLock:beadBoard,eggTower:eggBoard,
  sampleBoxes:sampleBoard,fruitBoxes:fruitBoard,twenty:twentyBoard,
  harborSlide:harborBoard,solitaire:solitaireBoard,vines:vineBoard,hanoi:hanoiBoard,frogs:frogBoard,
  pirates:pirateBoard,lantern:ferryBoard,familyBoat:ferryBoard,birdBoat:ferryBoard}
// Boards with close vertical targets need the full phone height.
const tallBoards=new Set([
  'coloring','flood','magic','target','bias','doors','domino','blind','locker','lizard','dollar',
  'bidGrid','rising','falling','firstPrice','secondPrice','allPay','unique','jarBid','dilemma',
  'pool','guess','narrow','netFish','defense','fair','trim','offer','drop','mills','hexagon',
  'hounds','sowing','chomp','dots','nim','skyline','queens','eulerRoad','tour','coast','mosaic',
  'pasture','isles','camp','beacon','harborSlide','solitaire','vines','rayBox','racing','eggTower',
  'twinGates','pirates','truthIsland','village','flipMagic','birthday','handshake','boxRelay'
])
const introduced=new Set()
export const seriesGames=Object.fromEntries(series.map(game=>[game.id,
  (host,state,burst,book)=>openGame(game,host,state,burst,book)]))

function openGame(game,host,state,burst,book){
  const {name,id,levels,groups,unit,verb}=game
  let level,g,tip
  host.classList.remove('again')
  host.innerHTML=`<section class="panel series sg-${id}" role="dialog" aria-label="${name}">
    <header><h2>${i(game.icon)}${name}</h2><div class="sg-level logic-level"></div>
      <b class="sg-count logic-count"></b><div class="sg-legend" hidden>${legend()}</div>
      <div class="tools">${ib('say','speak','播放本关规则','listen') }${ib('exit','close','回游戏厅','close')}</div>
    </header>
    <div class="sg-menu logic-menu" hidden></div>
    <div class="sg-game${tallBoards.has(id)?' side-play':''}">
      <div class="sg-scene"><div class="sg-talk" aria-live="polite"></div><div class="sg-board"></div></div>
      <div class="sg-bar logic-bar"></div>
    </div>
  </section>`
  const el=part=>host.querySelector('.sg-'+part)
  const menu=el('menu'),reader=ruleReader(host,el)
  function choose(open){
    el('game').hidden=open
    menu.hidden=!open
    el('count').hidden=open
    el('legend').hidden=!open
    reader.disabled=open
    el('level').innerHTML=button('sgMenu',open?'继续玩':'第 '+(level+1)+' 关 ▾','',open?'继续玩':'选关，当前第'+(level+1)+'关')
    menu.innerHTML=open?levelGrid(groups,levels,level,book,'sgLevel',unit):''
  }
  function start(j){
    if(!levels[j])return
    level=j
    g=game.round(levels[level])
    reader.set(level,game.rules(levels[level]))
    choose(false)
    tip=0
    const first=!introduced.has(id)
    render('',!first)
    if(first){
      introduced.add(id)
      reader.open(()=>tellLine(el('talk'),levels[level].opening))
    }
  }
  function render(message='',speak=false){
    const view=boards[id](g,tip,state)
    const {won,failed,history,optimal}=g
    if(game.maximize)pointScore(el('count'),book,level,g,verb,unit)
    else score(el('count'),book,level,verb,g.used??history.length,optimal,won,g.limit,unit,g.started)
    el('board').innerHTML=view.html
    tellLine(el('talk'),message||view.line||levels[level].opening,speak)
    const go=(action,label,off)=>button(action,label,'logic-go','',off)
    const hint=button('sgHint',['提示','看走法','收起提示'][tip])
    const undo=button('sgUndo','退一步','','',!history.length&&!g.pending)
    const reset=button('sgReset',won?'再玩一次':'重来')
    let right=view.action||''
    if(won)right=level+1<levels.length?go('sgNext','下一关 ›'):go('sgMenu','选关再玩')
    else if(failed)right=go('sgBack',view.back||'回到关键一步')
    el('bar').innerHTML='<div>'+(!won&&!failed?hint:'')+undo+reset+'</div>'+right
  }
  function press(act,n){
    if(reader.press(act))return
    hush()
    if(act==='sgMenu')return choose(menu.hidden)
    if(!menu.hidden){if(act==='sgLevel')start(n);return}
    if(act==='sgReset')return start(level)
    if(act==='sgNext'&&g.won)return start(level+1)
    if(act==='sgUndo'||act==='sgBack'){
      if(act==='sgBack'&&g.failed)g.back()
      else g.undo()
      tip=0
      return render()
    }
    if(g.won||g.failed)return
    if(act==='sgHint'){
      tip=(tip+1)%3
      return render('',tip>0)
    }
    const result=g.act(act,n)
    if(!result)return
    if(act!=='boardZoom')tip=0
    if(g.won){play('correct');burst('star',12)}
    else play(g.failed||typeof result==='string'?'retry':'bubble')
    render(typeof result==='string'?result:'',g.won||g.failed||typeof result==='string'||level<3)
  }
  start(0)
  return {press,dispose:reader.dispose}
}
