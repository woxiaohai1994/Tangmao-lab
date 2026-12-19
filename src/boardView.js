import {button,i} from './views.js'
import './board.css'
function pin(html,x,y,width=1,height=1){
  return `<div style="grid-area:${y+1}/${x+1}/span ${height}/span ${width}">${html}</div>`
}
const matrix=(size,html,extra='')=>`<div class="bd-frame ${extra}" style="--n:${size}">${html}</div>`
export function harborBoard(g,tip){
  const {r,state,won,failed,pending,selected}=g
  const plan=tip===2?g.guide():null
  const [from,to]=plan?.map(([,j])=>j)||[]
  const ships=r.pieces.map(({vertical,lane,length},j)=>{
    const pos=Number(state[j]),selectedShip=j===selected
    const cls='hb-boat '+(vertical?'tall ':'')+(selectedShip?'chosen ':'')+(from===j?'marked ':'')+'paint'+(j===0?0:1+(j-1)%5)
    const body=button('boat:'+j,'<span></span><b>'+ (j+1)+'</b>',cls,
      `${j+1}号${j===0?'红':''}船，${vertical?'上下':'左右'}移动${selectedShip?'，已选':''}`,failed||won)
    return vertical?pin(body,lane,pos,1,length):pin(body,pos,lane,length)
  }).join('')
  let arrows=''
  if(pending){
    const {lane,vertical,length}=r.pieces[selected]
    arrows=g.options.map(k=>{
      const forward=k>Number(state[selected]),index=k+(forward?length-1:0)
      const dir=vertical?forward?'↓':'↑':forward?'→':'←'
      const label=(forward?'向'+(vertical?'下':'右'):'向'+(vertical?'上':'左'))+'滑'+Math.abs(k-Number(state[selected]))+'格'
      const arrow=button('slide:'+k,dir,'hb-arrow'+(from===selected&&k===to?' marked':''),label)
      return vertical?pin(arrow,lane,index):pin(arrow,index,lane)
    }).join('')
  }
  let line
  if(won)line='航道打通，红船到出口了！'
  else if(failed)line='步数用完啦，先退几步。'
  else if(tip&&g.late)line='剩下的步数不够了，回去换条路吧。'
  else if(plan){
    const v=r.pieces[from].vertical,diff=to-Number(state[from])
    line=`${from+1}号船向${v?diff>0?'下':'上':diff>0?'右':'左'}滑${Math.abs(diff)}格。`
  }else if(tip)line='挡在红船前面的船，要往哪里让？'
  else if(pending)line='点箭头滑过去，或点另一条船。'
  else if(g.history.length)line='看看红船前面，还要挪哪条船？'
  const exit=`<span class="hb-exit" style="top:${100*(r.pieces[0].lane+.5)/r.size}%">⚑</span>`
  return {html:matrix(r.size,ships+arrows+exit,'hb-sea'),line,
    action:tip&&g.late?button('rewind','回到关键一步','logic-go'):''}
}

export function solitaireBoard(g,tip){
  const {r,selected,won,failed}=g
  const plan=tip===2?g.guide():null
  const [from,to]=plan?.map(([,j])=>j)||[]
  const sockets=g.cells.map(k=>{
    const x=k%r.size,y=Math.floor(k/r.size),full=g.occupied(k)
    const cls='sl-cup'+(full?' filled':'')+(k===selected?' chosen':'')+(k===g.center?' center':'')+
      (k===from||k===to?' marked':'')
    const body=button('marble:'+k,full?'<span></span>':k===g.center?i('star'):'',
      cls,`第${y+1}行第${x+1}列，${k===g.center?'中心':''}${full?'珍珠':'空位'}${k===selected?'，已选':''}`,won||failed)
    return pin(body,x,y)
  }).join('')
  let line
  if(won)line='最后一颗，正好在中心！'
  else if(failed)line='这条路不能只留中心一颗，退一步试试。'
  else if(plan)line=`让金圈里的珍珠向${Math.abs(to-from)===1*2?to>from?'右':'左':to>from?'下':'上'}跳。`
  else if(tip)line='想想最后一跳，中心旁边该留几颗？'
  else if(g.pending)line='跳过相邻的一颗，点后面的空位。'
  else if(g.history.length)line='还剩'+(r.filled.length-g.history.length)+'颗，下一跳从哪里开始？'
  return {html:matrix(r.size,sockets,'sl-board'),line}
}
