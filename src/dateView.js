import {button,i} from './views.js'
import {statement} from './dateGame.js'
import './date.css'

const label=([m,d])=>m+'月'+d+'日'
export function birthdayBoard(g,tip){
  const {r,left,marks,step,won,failed}=g
  const code=r.line[step],cat='MmC'.includes(code)
  const [hint,k]=tip===2?g.guide()[0]:[]
  const dates=r.dates.map((v,j)=>{
    const out=!left.includes(j),marked=marks.includes(j)
    return button('strikeDate:'+j,`<b>${v[0]}月</b>${v[1]}日`,
      'dt-date'+(out?' out':marked?' crossed':'')+(k===j?' marked':''),
      label(v)+(out?'已排除':marked?'已划掉':''),out||won||failed)
  }).join('')
  const html=`<div class="dt-wrap">
    <div class="dt-notes">
      <div>${i('cat')}只知月份　${i('dog')}只知几号</div>
      <strong>${won?'生日是'+label(r.dates[left[0]]):statement(code)}</strong>
      <span>第 ${Math.min(step+1,r.line.length)} 句 / ${r.line.length} 句</span>
    </div>
    <div class="dt-list" style="--cols:${r.dates.length>6?4:r.dates.length<5?2:3}">${dates}</div></div>`
  let line
  if(won)line=`找到了！生日是${label(r.dates[left[0]])}。`
  else if(failed)line=marks.some(j=>!g.removed.includes(j))?'划掉了还可能的日期，再看看。':'还有不符合的日期，接着找一找。'
  else if(hint)line=k===undefined?'这一句能排除的都划掉了，点核对。':`点一下${label(r.dates[k])}。`
  else if(tip)line='CI'.includes(code)?'他说对方也不知道，手里的每种可能都要符合。':
    `看看相同${cat?'月份':'日子'}的日期有几个，能确定吗？`
  else if(step&&!marks.length)line=statement(code)
  return {html,line,action:button('checkDates','核对','logic-go','',!marks.length),back:'再看一看'}
}
