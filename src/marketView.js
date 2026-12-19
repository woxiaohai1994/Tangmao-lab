import {i,button} from './views.js'
import {range} from './tileGame.js'
import './market.css'

const pick=(g,t)=>t===2?g.guide()[0]:[]
function hint(g,t,question){
  if(!t)return null
  if(t===1)return question
  return g.guide()[0][0]==='sgUndo'?'先退一步，换个决定。':'试试金框里的选择。'
}
function choices(g,tip,labels,act,disabled=false){
  const j=pick(g,tip)[1]
  return `<div class="mk-buttons">${labels.map((name,k)=>button(act+':'+k,name,j===k?'marked':'','',g.done||k===1&&disabled)).join('')}</div>`
}
export function dollarBoard(g,tip){
  const {r,current:c,done}=g,s=g.history.at(-1)
  const line=done?(s.got?'你拿到了券。':'小狗拿到了券。')+`你付 ${s.paid} 枚，${g.won?'已是最佳！':'还能多留一些。'}`:
    hint(g,tip,'小狗还会继续加吗？')||undefined
  return {line,html:`<div class="mk-wrap">
    <b>${i('gift')} 价值 ${r.value}　小狗最多报 ${r.cap}</b>
    <div class="mk-bids"><span>${i('cat')} 已报 ${done?s.paid:c.high-1}</span><span>${i('dog')} 已报 ${c.high}</span></div>
    <span>${done?`余额 ${15-s.paid}　奖券 ${s.got?r.value:0}`:`退出剩 ${c.stop}　${c.high<15?'加价后若它停，得 '+(14+r.value-c.high):'已到上限'}`}</span>
    ${choices(g,tip,['退出',c.high<15?'报 '+(c.high+1):'到顶了'],'voucherBid',c.high>=15)}</div>`}
}
export function saleBoard(g,tip){
  const {r,state:s,done}=g,lot=r.lots[s.index],last=s.last
  const line=done?`最终 ${g.points} 分，${g.won?'达标了！':'还差 '+(g.goal-g.points)+' 分。'}`:
    hint(g,tip,'多花一枚，留给下一件的够吗？')||r.opening
  const cards=r.lots.map(({value,cap,priority},j)=>`<span class="${s.index===j?'current':''}">值 ${value}　犬 ${cap}${r.down?'<small>同价'+(priority?'你':'犬')+'先</small>':''}</span>`).join('')
  return {line,html:`<div class="mk-wrap">
    <b>筹码 ${s.cash}　宝物 ${s.assets}　目标 ${g.goal} 分</b>
    <div class="mk-cards">${cards}</div>
    <small>${last?last.bought?'上件付 '+last.pay+'，得到 '+last.value:'上件未买到，付零':r.down?'点一下等一格，价格降一枚。':'小狗能跟就再加一枚。'}</small>
    ${lot?choices(g,tip,[r.down?'再等':'退出',(r.down?'买 ':'报 ')+s.price],'saleStep',s.cash<s.price):'<b>本轮集市结束</b>'}
    </div>`,back:'重新竞价'}
}
export function bidGridBoard(g,tip){
  const {state:s,r,move:m}=g,[act,j]=pick(g,tip)
  const line=g.won?'蓝圆连成一条线了！':g.failed?s.end==='draw'?'平局。重新安排筹码吧。':'橙叉先连成线了。':
    hint(g,tip,'下一手的筹码会交给谁？')||(m?'你赢了这次竞价，点空格放蓝圆。':s.t?(s.win?'你刚落了蓝圆。下一轮报多少？':'小狗刚落了橙叉。下一轮报多少？'):undefined)
  const cash=m?.cash??s.cash,tie=(m??s).tie
  const board=s.cells.map((v,k)=>button('bidPlace:'+k,['','●','×'][v],'team-'+v+(act==='bidPlace'&&j===k?' marked':''),'第'+(k+1)+'格',!m||!!v)).join('')
  const bids=range(s.cash+1).map(k=>button('bidRound:'+k,k,act==='bidRound'&&j===k?'marked':'','',!!s.end||!!m)).join('')
  return {line,html:`<div class="mk-gridgame"><div class="mk-grid">${board}</div>
    <div class="mk-controls"><b>你 ${cash}　小狗 ${2*r.n-cash}</b>
    <span>同价${tie?'你':'小狗'}优先</span>
    <small>犬报价顺序　${r.policy.join(' › ')}</small>
    <small>${m?'你付了 '+m.bid+' 枚':s.t?'上轮你报 '+s.bid+'，小狗报 '+s.dog:'你来出价'}</small>
    <div>${bids}</div></div></div>`}
}

export function sealedBoard(g,tip){
  const {r,result:s}=g,[,pickBid]=pick(g,tip)
  const line=s?`你报 ${s.bid}，合计 ${s.points} 分。${g.won?'过关了！':'再比较一次。'}`:
    hint(g,tip,'没赢要付吗？赢了按谁的价格付？')||undefined
  const heading=r.kind==='jar'?'估计 '+r.estimate+' ± '+r.markets[0].error:'价值 '+r.estimate
  const cards=r.markets.map(({opponents,priority},k)=>{
    const result=s?.markets[k]
    return `<div><b>对手 ${opponents.join('、')}</b>${result?
      `<span>${result.got?'得':'未得'} ${result.value}　付 ${result.pay}</span>`:`<span>同价${priority?'你':'对手'}赢</span>`}</div>`
  }).join('')
  const buttons=r.options.map(j=>button('sealedBid:'+j,j,j===pickBid?'marked':'','',!!s)).join('')
  return {line,html:`<div class="mk-wrap"><b>${heading}　每场本金 10　目标 ${g.goal} 分</b>
    <div class="mk-markets" style="--cols:${Math.min(r.markets.length,3)}">${cards}</div>
    <div class="mk-numbers">${buttons}</div></div>`,back:'改个报价'}
}
export function uniqueBoard(g,tip){
  const {r,results:s}=g,[,number]=pick(g,tip)
  const cards=r.markets.map((row,k)=>{
    const all=s?[...row,g.history[0]]:row
    return `<div>${all.map(v=>`<b class="${s&&all.filter(n=>n===v).length>1?'repeated':''}">${v}</b>`).join('')}${s?`<strong>${s[k]?'胜 '+s[k]:'平'}</strong>`:''}</div>`
  }).join('')
  const line=s?`你选 ${g.history[0]}，赢下 ${g.points} 场。${g.won?'过关了！':'再试个号码吧。'}`:
    hint(g,tip,'先把出现两次以上的号码划掉。')||`每排都加上你选的号，赢下 ${Math.ceil(g.optimal*.75)} 场。`
  return {line,html:`<div class="mk-wrap"><div class="mk-stalls">${cards}</div>
    <div class="mk-numbers">${r.options.map(j=>button('stallNumber:'+j,j,number===j?'marked':'','',!!s)).join('')}</div></div>`}
}
