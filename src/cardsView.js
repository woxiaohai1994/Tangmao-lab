import {button} from './views.js'
import './cards.css'
export function cardsBoard(g,tip){
  const {r,cards,won,counts}=g,n=r.n
  const best=tip===2?g.guide()[0][1]:null
  const html=`<div class="fc-board" style="--n:${n}">${cards.map((v,j)=>{
    const row=Math.floor(j/n),col=j%n
    const cls='fc-tile'+(v?' black':'')+(r.build&&g.editable(j)?' border':'')+
      (tip&&(counts.rows[row]||counts.cols[col])?' odd':'')+(j===best?' marked':'')
    return button('flipTile:'+j,'',cls,`第${row+1}行，第${col+1}列，${v?'黑':'白'}牌`,won||!g.editable(j))
  }).join('')}</div>
  <div class="fc-guide"><div><b>● ●</b> ✓</div><div><b>● ● ●</b> ×</div>${r.build?'金边可翻':'每行每列'}</div>`
  let line
  if(won)line='每一行、每一列的黑牌都成双了！'
  else if(tip===2)line='翻一下金圈里的牌。'
  else if(tip)line='蓝线里有黑牌落单。翻哪张能补上？'
  else if(g.history.length)line='还有黑牌落单，别忘了竖着看。'
  return {html,line}
}
