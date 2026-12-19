import {i,button} from './views.js'
import {tenants,icons,clueText,nameOf,meets} from './houseGame.js'
import './house.css'

export function houseBoard(g,tip){
  const {r,cards,selected,won}=g
  const changes=tip===2?g.guide().map(a=>a[1]):[]
  const card=(t,j)=>button('moveHome:'+j,i(icons[tenants.indexOf(t)])+`<span>${nameOf(t)}</span>`,
    'hm-card'+(j===selected?' picked':'')+(changes.includes(j)?' marked':''),
    `${j%r.n+1}号屋，${nameOf(t)}${j===selected?'已选':''}`,won)
  const homes=cards.slice(0,r.n).map((t,j)=>`<div class="hm-home"><b>${j+1}</b>${card(t,j)}
    ${cards[j+r.n]?card(cards[j+r.n],j+r.n):''}</div>`).join('')
  const clues=r.clues.map(c=>`<div>${meets(cards,c)?i('check'):'<b>○</b>'}${clueText(c)}</div>`).join('')
  const html=`<div class="hm-town"><div class="hm-cards">${homes}</div><div class="hm-clues">${clues}</div></div>`
  let line
  if(won)line='全部搬对了，每条线索都符合！'
  else if(changes.length===2)line='交换两个亮起来的伙伴。'
  else if(changes.length===1)line=selected===changes[0]?'再点已选的头像，取消选择。':'再点金圈里的头像。'
  else if(tip)line='看看哪一条线索还没打勾，能先确定谁的位置？'
  else if(selected!==null)line=`给${nameOf(cards[selected])}换位置，再点同一排的另一张卡。`
  return {html,line}
}
