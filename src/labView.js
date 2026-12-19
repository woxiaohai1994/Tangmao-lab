import {i,button} from './views.js'
import './lab.css'

const mark=on=>on?' marked':''
const iconNames=['heart','star','diamond','leaf','fruitGrape']
const names=['红心','黄星','蓝钻','绿叶','紫葡萄']
const symbol=n=>i(iconNames[n])
const feedback=result=>`${Math.floor(result/10)}颗对位，${result%10}颗错位。`

export function beadBoard(g,tip){
  const {r,given,draft,history,won}=g
  const [hint,k]=tip===2&&!won?g.guide()[0]:[]
  const rows=[...given,...history].reverse()
  const log=rows.map(({code,result},j)=>`<div class="lab-line">
    <small>${j<history.length?history.length-j:'★'}</small>
    <span aria-label="${[...code].map(n=>names[n]).join('、')}">${[...code].map(symbol).join('')}</span>
    <strong>${Math.floor(result/10)}</strong><b>${result%10}</b></div>`).join('')
  const slots=Array.from({length:r.size},(_,j)=>{
    const n=won?Number(history.at(-1).code[j]):draft[j]
    return button('removeGem:'+j,n===undefined?'?':symbol(n),'lab-slot'+mark(hint==='removeGem'&&j===k),
      `第${j+1}格${n===undefined?'空':names[n]}`,won||n===undefined)
  }).join('')
  const palette=Array.from({length:r.colors},(_,j)=>button('insertGem:'+j,symbol(j),
    'lab-piece'+mark(hint==='insertGem'&&j===k),names[j],won||draft.length===r.size||!r.repeat&&draft.includes(j))).join('')
  const html=`<div class="lab-split">
    <div class="lab-record">
      <div class="lab-line"><small></small><span>记录</span><strong>对位</strong><b>错位</b></div>
      <div class="lab-list">${log||'<div class="lab-empty">试一试，看看对了几颗</div>'}</div>
    </div>
    <div class="lab-lock"><b>${r.repeat?'颜色可重复':'颜色不重复'}</b>
      <div class="lab-slots">${slots}</div>
      <div class="lab-palette">${palette}</div>
    </div></div>`
  let line
  if(won)line='全部对位，宝箱打开了！'
  else if(hint)line=hint==='tryGems'?'点试一试，看看这排能得到什么线索。':hint==='removeGem'?'点亮起的珠子，把它取回来。':`下一颗试试${names[k]}。`
  else if(tip)line=rows.length?'对位和错位加起来，就是颜色对的数量。':'先排一排，看看哪些颜色能留下。'
  else if(draft.length===r.size)line='点试一试，或点上面的珠子把它拿走。'
  else if(history.length)line=feedback(history.at(-1).result)+'下一排怎么放？'
  else if(given.length)line='左边试过了，'+feedback(given[0].result)+'换一排试试。'
  return {html,line,action:button('tryGems','试一试','logic-go','',draft.length!==r.size)}
}

export function eggBoard(g,tip){
  const {state,r,history,failed,won,late,current,pages}=g
  const {low,high,eggs,broke}=state
  const [hint,j]=tip===2&&!late?g.guide()[0]:[]
  const log=history.slice().reverse().map(({j,broke})=>`<div class="lab-result ${broke?'broken':''}"><b>${j} 层</b>${broke?'碎了':'安全'}</div>`).join('')
  const ranges=pages.length>1?`<div class="lab-ranges">${pages.map(p=>{
    const start=Math.max(low+1,10*p+1),end=Math.min(high,10*p+10)
    const label=start===end?start+'层':start+'–'+end
    return button('decade:'+p,label,(current===p?'active':'')+mark(hint==='decade'&&p===j),'楼层范围'+label)
  }).join('')}</div>`:''
  const floors=Array.from({length:10},(_,j)=>10*current+j+1).filter(n=>n>low&&n<=high)
  const tower=won?`<strong class="lab-finish">${i('star')}${low} 层</strong>`:
    `${ranges}<div class="lab-floors">${floors.map(n=>button('dropEgg:'+n,n,mark(hint==='dropEgg'&&j===n),`试第${n}层`,failed)).join('')}</div>`
  const html=`<div class="lab-split">
    <div class="lab-record">
      <div class="lab-eggs">${i('egg')} × ${eggs}</div>
      <div class="lab-list">${log}<div class="lab-result"><b>0 层</b>安全</div></div>
    </div>
    <div class="lab-tower"><div class="lab-range">最高安全层　${low} ～ ${high}</div>${tower}</div>
  </div>`
  let line
  if(won)line=`找到了，最高安全层是${low}层！`
  else if(failed)line=eggs?'次数用完了，换一个楼层再试吧。':'蛋用光了，还有好几层没分清。'
  else if(late&&tip)line='剩下的次数不够保证找到，退回去试试。'
  else if(hint)line=hint==='decade'?'先点亮起的楼层范围。':`试第${j}层，想想碎了以后还剩几层。`
  else if(tip)line=eggs===1?'只剩一枚，如果碎了能直接知道答案吗？':'如果碎了，剩下的一枚还来得及逐层试吗？'
  else if(history.length)line=`第${state.j}层${broke?'碎了，往下找':'安全，往上试'}。还有${eggs}枚蛋。`
  return {html,line,action:tip&&late?button('rewind','退回去','logic-go'):''}
}
