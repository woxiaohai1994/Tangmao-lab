import {button,i} from './views.js'
import './ray.css'

const describe=([p,v])=>v<0?`${p+1}号光碰到了珠子。`:p===v?`${p+1}号光原路返回了。`:`从${p+1}号进，${v+1}号出。`
export function rayBoard(g,tip){
  const {r,marks,rays,won,failed}=g,n=r.size
  const [act,j]=tip===2?g.guide()[0]:[]
  function cell(x,y){
    const p=y===0?n+x-1:y===n+1?3*n+x-1:x===0?y-1:x===n+1?2*n+y-1:-1
    if((x===0||x===n+1)&&(y===0||y===n+1))return '<span></span>'
    if(p<0){
      const h=x-1+(y-1)*n,on=marks.includes(h)
      return button('rayMark:'+h,on?i('moonShell'):'','ry-cell'+(act==='rayMark'&&h===j?' marked':''),
        `第${y}行第${x}列${on?'有标记':''}`,won||failed)
    }
    const shot=rays.find(row=>row[0]===p)
    const cls=(shot?' used':'')+(act==='shineRay'&&p===j?' marked':'')+(rays.at(-1)?.[1]===p?' outlet':'')
    return button('shineRay:'+p,(p+1)+'→↓←↑'[Math.floor(p/n)],'ry-port'+cls,
      shot?describe(shot):`${p+1}号入口`,!!shot||won||failed)
  }
  const board=Array.from({length:(n+2)**2},(_,j)=>cell(j%(n+2),Math.floor(j/(n+2)))).join('')
  const log=rays.slice().reverse().map(([p,v])=>`<div><b>${p+1}</b> → <b>${v<0?'×':p===v?'↩':v+1}</b></div>`).join('')
  const html=`<div class="ry-wrap">
    <div class="ry-grid" style="--n:${n+2}">${board}</div>
    <div class="ry-info"><strong>${i('moonShell')} ${marks.length} / ${r.count}　${r.bend?'会转弯':'直线'}</strong>
      <div class="ry-log">${log||'入口 → 出口'}</div>
      <span>× 碰珠　↩ 返回</span></div>
    </div>`
  let line
  if(won)line='每个方向的光都对上了，找到啦！'
  else if(failed)line=!g.proven?'还不能排除其他摆法，再照一次吧。':'摆的珠子和光的记录不符，再看看。'
  else if(act)line=act==='shineRay'?`试试从${j+1}号入口照进去。`:act==='rayMark'?'点一下金圈里的格子。':'点确认，核对光的记录。'
  else if(tip)line=r.bend?'光刚进门就返回，门边会有什么？':'试试从两个方向照，哪里相交？'
  else if(rays.length)line=describe(rays.at(-1))+'点格子放珠子。'
  return {html,line,action:button('confirmRay','确认','logic-go','',!rays.length||marks.length!==r.count),back:'再试试'}
}
