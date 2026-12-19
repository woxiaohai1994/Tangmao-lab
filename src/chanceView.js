import {button,i} from './views.js'
import {range} from './tileGame.js'
import {samples} from './chanceGame.js'
import './chance.css'
function words(group){
  return group.map(word=>`<span class="chance-word">${Array.from(word,c=>c==='1'?'<b>●</b>':'<b class="tail">○</b>').join('')}</span>`).join('')
}
export function biasBoard(g,tip){
  const {r,won,failed,task,percent}=g
  const pick=tip===2?g.guide()[0][1]:null
  const selected=g.history[0]
  const result=won||failed?samples([r.a,task.options[selected]],percent):null
  const line=won?'两边各类顺序一样多，任何偏向都公平！':failed?'这种分法遇到一些偏向时不公平。':
    tip===2?'试试金框里的约定。':tip?'把正面一样多的顺序放到一起比较。':undefined
  const options=task.options.map((group,j)=>button('chancePick:'+j,words(group),j===pick?'marked':j===selected?'chosen':'',
    group.map(word=>[...word].map(c=>c==='1'?'正':'反').join('')).join('或'),won||failed)).join('')
  const footer=result?`<small>正面 ${percent}%　模拟 2000 组　猫 ${result[0]}　狗 ${result[1]}　弃 ${result[2]}</small>`:
    `<small>模拟正面</small>${[10,25,60,80].map(j=>button('biasSet:'+j,j+'%',j===percent?'chosen':'')).join('')}`
  return {line,html:`<div class="chance-wrap"><div>${i('cat')}${words(r.a)}</div>
    <div class="chance-set">${i('dog')}${options}</div><div class="chance-bias">${footer}</div></div>`,back:'换个约定'}
}
export function doorsBoard(g,tip){
  const {r,start,reveal,won,failed,task}=g
  const [act,pick]=tip===2?g.guide()[0]:[]
  const doors=range(r.n).map(j=>{
    const open=reveal.includes(j)
    const name=j===start?'我选':open?'空':j+1
    const prize=start!=null&&j===r.hidden
    return button('chooseDoor:'+j,(prize?i('gift'):j===start?i('cat'):open?'—':'？')+`<small>${name}</small>`,
      'chance-door'+(open?' open':'')+(j===start?' selected':'')+(act==='chooseDoor'&&j===pick?' marked':''),'门'+(j+1),start!=null)
  }).join('')
  const options=start==null?'':task.options.map((v,j)=>button('chancePick:'+j,v,pick===j?'marked':'','',won||failed)).join('')
  const line=won?r.hidden!=null?'选对了！':'策略判断正确！':failed?'再看一遍，主持人只会开空门。':tip===2?'试试金框里的选择。':tip?
    start==null?'第一扇可以自己挑。':r.hidden!=null?'小猫最先选的门里有奖吗？':'原来那扇门的中奖机会变了吗？':start==null?r.opening:task.label
  return {line,html:`<div class="chance-wrap"><div>${doors}</div>
    <div>${options}</div>${won&&r.hidden==null?`<small>坚持 ${r.remaining}/${r.den}　换门 ${r.n-1}/${r.den}</small>`:''}</div>`,back:'再判断'}
}
