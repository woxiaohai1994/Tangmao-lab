import {button,i} from './views.js'
import {tileGrid,pos} from './tileView.js'
import {compare} from './blindGame.js'
import {hues} from './lizardGame.js'
import './proof.css'
function guide(g,tip){return tip===2?g.guide()[0]:[]}
function hint(act,tip,first){
  return act==='sgUndo'?'试试退一步。':tip===2?'试试金框里的位置。':tip?first:undefined
}
export function dominoBoard(g,tip){
  const {r,won,failed,zoom}=g,[act,pick]=guide(g,tip)
  const visible=r.all.filter(j=>!zoom||Math.floor(r.y(j)/4)===zoom-1)
  const tiles=visible.map(j=>{
    if(!r.open.includes(j))return '<span></span>'
    const pair=g.tiles.find(t=>t.includes(j))
    let cls=r.dark(j)?'dark-cell':'white-cell'
    if(pair){
      const step=pair.find(k=>k!==j)-j
      cls+=' brick '+(step===1?'to-r':step===-1?'to-l':step>0?'to-b':'to-t')
    }
    if(j===g.first)cls+=' picked'
    if(act==='paveCell'&&pick===j)cls+=' marked'
    return button('paveCell:'+j,'',cls,pos(r,j)+(r.dark(j)?'黑格':'白格')+(pair?'已铺':''),won||failed)
  }).join('')
  const reasons=['总格数为奇数','偶数，黑格多','偶数，白格多']
  const proof=r.ask&&!zoom?`<div class="pv-proof"><b>铺不满？</b>${reasons.map((v,j)=>button('paveReason:'+j,v,act==='paveReason'&&j===pick?'marked':'','',won||failed)).join('')}</div>`:''
  const line=won?g.reason==null?'铺满了，每块砖盖一黑一白！':'判断正确！一块砖必须盖一黑一白。':
    zoom&&act==='paveReason'?'回到全盘查看理由。':failed?'这个理由不成立。数数两种颜色吧。':act==='paveCell'&&!visible.includes(pick)?'换到另一半棋盘看金框。':
    hint(act,tip,'一块砖会盖住哪两种颜色？')
  return {line,html:`<div class="pv-tiles ${r.ask&&!zoom?'ask':zoom?'zoomed':''}">${tileGrid({...r,h:zoom?4:r.h},tiles,'pv-board')}${proof}</div>`,
    action:r.h===8?button('boardZoom',['放大上半','看下半','看全盘'][zoom]):'',back:'再想想'}
}
export function blindBoard(g,tip){
  const {r,won,failed,bad,k}=g,[act,pick]=guide(g,tip)
  const example=won?compare(r,k,g.history[0]):[]
  const line=failed?`若原来左 ${bad.x} 右 ${bad.y} 枚正面，翻后左 ${bad.l} 右 ${bad.r}。`:
    won?`检查了 ${example.length} 种分布，每次两边都一样多！`:hint(act,tip,'猜猜哪堆的反面数等于另一堆的正面数？')
  const choices=k==null?r.choices.map(j=>button('blindSize:'+j,j,pick===j?'marked':'')).join(''):
    ['不翻','翻左堆','翻右堆','全翻'].map((v,j)=>button('blindFlip:'+j,v,pick===j?'marked':'','',won||failed)).join('')
  const view=won?example.filter((_,j)=>j<2||j===example.length-1).map(e=>`<span>${e.x}、${e.y} → ${e.l}、${e.r}</span>`).join(''):
    k==null?'左边放几枚？':`<b>左 ${k} 枚</b><b>右 ${r.n-k} 枚</b>`
  return {line,html:`<div class="pv-wrap"><b>${i('coin')} 共 ${r.n} 枚　正面 ${r.heads} 枚</b>
    <div>${view}</div><div class="${k==null?'pv-many':''}">${choices}</div></div>`,back:'重新分'}
}
export function lockerBoard(g,tip){
  const {r,page,look,pages,inspect,won,failed}=g,[act,pick]=guide(g,tip)
  const line=won?'选对了！翻奇数次的门开着。':failed?'有的门选错了。再看看翻了几次。':hint(act,tip,'翻两次就会回到原样。')
  const tiles=r.doors.slice(page*20,page*20+20).map(j=>button('lockerPick:'+j,j+(g.on.has(j)?' ✓':''),
    (g.on.has(j)?'chosen ':'')+(act==='lockerPick'&&pick===j?'marked':'')+(inspect===j?' inspected':''),'第'+j+'扇门',won||failed)).join('')
  const record=look?inspect?`${inspect} 号翻动轮次　${r.times[inspect-1].join('、')}`:'点一扇门查看翻动轮次':`共 ${r.n} 扇　${r.turns} 轮　选了 ${g.on.size} 扇`
  const pager=pages>1?`<div>${Array.from({length:pages},(_,j)=>button('lockerPage:'+j,`${j*20+1}–${Math.min(r.n,j*20+20)}`,act==='lockerPage'&&pick===j?'marked':page===j?'chosen':'','',won||failed)).join('')}</div>`:''
  return {line:line||undefined,html:`<div class="pv-wrap pv-lock"><small>${record}</small><div class="locker-doors" style="--n:${Math.min(10,r.n)}">${tiles}</div>${pager}</div>`,
    action:button('lockerLook',look?'回到选门':'看记录',act==='lockerLook'?'fair-gold':'')+button('lockerCheck','检查',act==='lockerCheck'?'fair-gold':'logic-go'),back:'改一改'}
}
const signs=['●','▲','■']
function marker(j){return `<b class="pv-hue hue-${j}">${signs[j]}${hues[j]}</b>`}
export function lizardBoard(g,tip){
  const {r,won,failed}=g,[act,pick]=guide(g,tip)
  const line=won?r.predict?'判断正确！两色数量之差每次只变零或三。':'全变成了同一种颜色！':failed?'再看看要消掉的两色，数量相差几只。':
    hint(act,tip,r.predict?'如果两种都要变成零，它们的差能被三整除吗？':'能不能让两种颜色同样多？')
  const labels=r.predict?[...hues.map((_,j)=>marker(j)),'不能同色']:hues.map((_,j)=>marker((j+1)%3)+marker((j+2)%3))
  return {line,html:`<div class="pv-wrap"><div>${g.counts.map((v,j)=>`<span>${marker(j)} ${v} 只</span>`).join('')}</div>
    <b>${r.predict?'最后会怎样？':'选两只相遇'}</b>
    <div>${labels.map((label,j)=>button('mixPair:'+j,label,pick===j?'marked':'','',won||failed)).join('')}</div></div>`,back:'再判断'}
}
