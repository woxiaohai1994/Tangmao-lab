import {button,i} from './views.js'
import {claim,residents,faces} from './truthGame.js'
import {question} from './gateGame.js'
import './logicTalk.css'

export function truthBoard(g,tip){
  const {r,badges,won,failed}=g
  const [act,k]=tip===2?g.guide()[0]:[]
  const html=`<div class="tt-wrap">${r.heart?i('heart'):''}
    ${r.claims.map((c,j)=>{
      const options=[1,0].map(v=>button('badge:'+(j*2+v),v?'真':'假',
        'tt-choice'+(badges[j]===v?' picked':'')+(k===j*2+v?' marked':''),
        residents[j]+(v?'说真话':'说假话')+(badges[j]===v?'已选':''),won||failed)).join('')
      return `<div class="tt-person">
        <div class="tt-claim">${claim(c)}</div>
        <div class="tt-face">${i(faces[j])}${residents[j]}</div>
        <div>${options}</div></div>`
    }).join('')}</div>`
  let line
  if(won)line='身份都对上了，每一句话都能解释！'
  else if(failed)line=residents[g.conflict]+'的话和现在的身份牌对不上，试着改一改。'
  else if(act==='badge')line=`给${residents[k>>1]}选${k%2?'真':'假'}话牌。`
  else if(act)line='每句话都对上了，点确认吧。'
  else if(tip)line=r.heart?'把说的话和红心比一比。':'如果这位伙伴说的是真的，会有矛盾吗？'
  return {html,line,action:button('checkTruth','确认','logic-go','',badges.includes(null)),back:'换一换'}
}

export function gateBoard(g,tip){
  const {r,index,won,failed,yes}=g
  const [act,k]=tip===2?g.guide()[0]:[]
  const prompt=code=>{
    if(code.length<=2)return question(code)
    const base=question(code.at(-1)).slice(0,-2)
    const guards=Array.from(code.slice(0,-1)).reverse().map(key=>'→'+i(key==='A'?'cat':'dog')).join('')
    return base+guards+'认同？'
  }
  const cards=r.options.map((code,j)=>button('gateAsk:'+j,prompt(code),
    'gt-card'+(index===j?' picked':'')+(act==='gateAsk'&&j===k?' marked':''),question(code),index!==null)).join('')
  const doors=[0,1].map(j=>button('gatePick:'+j,`<span>${j?'右':'左'}门</span>${won&&j===g.door?i('star'):'<b></b>'}`,
    'gt-door'+(act==='gatePick'&&j===k?' marked':'')+(g.door===j?' picked':''),'',index===null||won||failed)).join('')
  const html=`<div class="gt-wrap">
    <div class="gt-questions"><b>${g.roles}</b>${cards}</div>
    <div class="gt-yard"><div>${doors}</div>
      <div class="gt-guards">${i('cat')}<b>${index===null?'问小猫':yes?'对！':'不对！'}</b>${i('dog')}</div>
    </div></div>`
  let line
  if(won)line='出口找到了！换个出口也能用这个问法。'
  else if(failed)line=g.ambiguous?'两扇门都可能得到同样的回答，换个问法吧。':'门选错了，再想想哪一句要反过来听。'
  else if(act==='sgUndo')line='这句分不清两扇门。点退一步，换个问题。'
  else if(act==='gateAsk')line='试试金圈里的问法，想想每位守卫会怎么说。'
  else if(act==='gatePick')line=`按这句话推一推，选${k?'右':'左'}门。`
  else if(tip)line='假话会把答案反过来。总共要反几次？'
  else if(index!==null)line=`小猫回答，${yes?'对':'不对'}！哪扇门是出口？`
  return {html,line,back:'重新挑战'}
}
