import {button,i} from './views.js'
import {faces,residents} from './truthGame.js'
import './social.css'

export function lampBoard(g,tip){
  const {r,won,failed}=g
  const k=tip===2?g.guide()[0][1]:null
  let line
  if(r.choices){
    const cards=r.choices.map(([cap,goal],j)=>button('lampRule:'+j,
      `每人开 ${cap} 次<b>数到 ${goal}</b>`,j===k?'marked':'','',won||failed)).join('')
    if(won)line='这样不会早报，也一定能数齐！'
    else if(failed)line=g.result==='early'?'少来一人也能数到这里，可能会早报。':'如果开始灯灭，所有人发完也数不到。'
    else if(tip)line=k===null?'少来一人，其他人最多能让小猫数几次？':'试试金圈里的约定。'
    return {html:`<div class="co-stage">
      <b>共 ${r.n} 人　开局${r.unknown?'灯亮或灯灭':'灯灭'}　${i('cat')} 负责计数</b>
      <div class="co-options lm-options">${cards}</div></div>`,line,back:'换个约定'}
  }
  const {who,sent,state:s}=g
  const labels=['等一等','开灯','关灯记数']
  const html=`<div class="co-stage">
    <div class="lm-room">
      <div>${i(faces[who])}<b>${residents[who]}</b></div>
      <div class="lm-light ${s.lit?'on':''}"><span></span>${s.lit?'亮着':'灭着'}</div>
      <div>${who?sent?'已发过':'还没发':'已收到'}<b>${who?'共 '+r.n+' 人':s.count+' / '+(r.n-1)}</b></div>
    </div><div class="co-options">${labels.map((v,j)=>button('lampMove:'+j,v,j===k?'marked':'','',failed||won)).join('')}</div>
    </div>`
  if(won)line=`收到${s.count}个不同伙伴的消息！大家都来过了。`
  else if(failed)line=s.error
  else if(tip)line=k===null?'发过消息就要等，只有小猫能收消息。':'这次可以选「'+labels[k]+'」。'
  else if(g.history.length)line=`轮到${residents[who]}，${who?'这次能发消息吗？':'有消息可以收吗？'}`
  return {html,line,back:'再试一次'}
}
