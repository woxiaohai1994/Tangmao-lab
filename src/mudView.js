import {i,button} from './views.js'
import {faces} from './truthGame.js'
import './mud.css'

export function mudBoard(g,tip){
  const {r,scene,won,failed,index}=g
  const {visible,silent,raised}=scene
  const choices=['确定干净','确定有泥','还不知道']
  const target=tip===2?g.guide()[0][1]:null
  const heads=visible.map((v,j)=>`<span class="md-head" aria-label="第${j+1}位${v?'有泥':'干净'}${v&&raised?'并举手':''}">
    ${i(faces[(j+index)%faces.length])}${v?'<b></b>':''}${v&&raised?i('pat'):''}</span>`).join('')
  const attempts=choices.map((label,h)=>button('mudReply:'+h,label,h===target?'marked':'','',failed||won)).join('')
  const info=silent?`前${silent}轮没人举手`:'还没开始举手'
  const html=`<div class="md-wrap">
    <div class="md-story"><span>至少 ${r.min} 人有泥</span><span>${raised?(silent?info+'，':'')+'刚刚有人举手':info}</span><span>${index+1} / ${r.scenes.length}</span></div>
    <div class="md-row"><div class="md-self">我 ？</div>${heads}</div>
    <div class="md-answer">${attempts}</div></div>`
  let line
  if(won)line='判断对了！看不见自己，也能从别人那里得到线索。'
  else if(failed)line=raised?'想一想，他为什么能在这一轮举手？':'把自己有泥和没泥两种情况都试一试。'
  else if(tip===2)line=`这次选「${choices[target]}」。`
  else if(tip)line=raised?'有泥的人同时知道，看看谁没有举手。':'每过一轮没人举手，至少有泥的人数就多一位。'
  else if(index)line='换一群伙伴，这一次你能确定吗？'
  return {html,line,back:'再想一想'}
}
