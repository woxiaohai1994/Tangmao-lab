import {i,button} from './views.js'
import './race.css'

export function raceBoard(g,tip){
  const {r,history,won,failed,picks}=g
  const change=tip===2?g.guide().filter(([a])=>a==='horse').map(([,h])=>h):[]
  const grid=g.rows.flat().map(h=>{
    const on=picks.includes(h)
    const cls='race-horse'+(on?' selected':'')+(change.includes(h)?' marked':'')
    return button('horse:'+h,i('pony')+'<b>'+(h+1)+'</b>',cls,`${h+1}号马${on?'已选':''}`,won||failed)
  }).join('')
  const log=history.slice().reverse().map((row,j)=>`<div class="race-result"><small>${g.used-j}</small>${row.map(n=>`<b>${n+1}</b>`).join('')}</div>`).join('')
  const html=`<div class="race-wrap">
    <div class="race-meet"><b>预赛　快 → 慢</b>
      <div class="race-field" style="--cols:${r.size};--rows:${r.groups}">${grid}</div>
    </div>
    <div class="race-panel">
      <div>第几场　快 → 慢</div>
      <div class="race-log">${log||'先跑冠军赛'}</div>
      <div class="race-current">${button('clearRace','清空','','清空选中的马',!picks.length||won||failed)}
      <span>${picks.length?picks.map(h=>h+1).join(' · '):'最多选 '+r.lanes+' 匹'}</span></div>
    </div>
  </div>`
  let line
  if(won)line=`${picks.map(h=>h+1).join('、')}号马领奖，只跑了${g.used}场！`
  else if(failed)line=!g.proven?'还有别的马可能得奖，换一批马比比。':'有马选错了，看看谁跑得更快。'
  else if(tip===2)line=change.length?'点一下金圈里的马，调整名单。':g.proven?'这几匹可以领奖了。':'名单选好了，跑一场吧。'
  else if(tip)line=!history.length?'每排最左边的是小组冠军。':`已经有${r.k}匹马比它快，就不能领奖了。`
  else if(history.length)line=`选出最快的${r.k}匹领奖，${g.atLimit?'比赛次数已用完。':'没把握就加赛。'}`
  const medals=history.length?button('medals','领奖','logic-go','',picks.length!==r.k):''
  const start=!g.atLimit?button('runHeat',history.length?'加赛':'冠军赛','logic-go','',history.length?picks.length<2:picks.length!==r.groups):''
  return {html,line,action:`<div>${start}${medals}</div>`,back:g.proven?'重新选择':'再试一次'}
}
