import {button,i} from './views.js'
import './boxes.css'

const go=(a,text,off)=>button(a,text,'logic-go','',off)
const range=a=>a.map(n=>n+1).join('、')+'号'
const mark=on=>on?' marked':''
const stack=items=>`<div class="bx-stack" style="--n:${items.length}">${items.join('')}</div>`

export function sampleBoard(g,tip){
  const {r,picks,amounts,weighed,won,failed,loss,conflict}=g
  const [hint,k]=tip===2?g.guide()[0]:[]
  const html=`<div class="bx-scale">${loss===null?
    `正常 10 克　轻珠 ${10-r.delta} 克　每箱 1～${r.cap} 颗`:
    `预计 ${10*g.used} 克　实称 ${10*g.used-loss} 克　<strong>少 ${loss} 克</strong>`}</div>`+
    stack(amounts.map((n,j)=>{
      const on=picks.includes(j)
      const label=`${j+1}号箱`
      const adjust=(a,text,off)=>button(a+':'+j,text,'bx-adjust'+mark(hint===a&&k===j),label+text,off)
      const crate=`<span class="bx-crate"><b>${j+1}</b>${i('moonShell')}</span>`
      if(weighed)return button('pickBox:'+j,crate+`<span>${on?'✓ ':''}${n} 颗</span>`,
        'bx-pick'+(on?' chosen':'')+mark(j===k),label+`取了${n}颗${on?'已选':''}`,won||failed)
      return `<div class="bx-col">${crate}<b>${n} 颗</b><div>${adjust('less','−',!n)}${adjust('more','＋',n>=r.cap)}</div></div>`
    }))
  let line
  if(won)line=`找到了！${range(picks)}箱的珠子偏轻。`
  else if(conflict)line=`${conflict.map(range).join('和')}少的重量一样，分不清哦。`
  else if(failed)line=`这些箱子应该少${picks.reduce((s,j)=>s+amounts[j]*r.delta,0)}克，再看一眼秤。`
  else if(hint==='pickBox')line=`点一下${k+1}号箱。每颗轻珠少${r.delta}克。`
  else if(hint==='identify')line='所选的箱子能对上，点确认吧。'
  else if(hint==='sample')line='现在每种情况都能分清，可以称了。'
  else if(hint)line=`${k+1}号箱${hint==='more'?'多取':'少取'}一颗试试。`
  else if(tip)line=weighed?`每颗少${r.delta}克，少掉的重量对应几颗轻珠？`:
    r.bad===1?'如果两箱取一样多，能区分是哪箱轻吗？':'想想哪些取法加起来会得到相同的数。'
  else if(weighed)line=`点出偏轻的${r.bad||'一到两'}个箱子，再确认。`
  return {html,line,action:weighed?go('identify','确认',r.bad?picks.length!==r.bad:!picks.length):
    go('sample','称一称',!amounts.every(Boolean)),back:conflict?'重新取样':'重新选择'}
}

const fruitIcons={A:'apple',B:'berry',C:'fruitPear',D:'fruitGrape'}
const fruitNames={A:'苹果',B:'草莓',C:'梨',D:'葡萄'}
const symbols=id=>[...id].map(x=>x==='?'?'<span>?</span>':i(fruitIcons[x])).join('')
const describe=id=>[...id].map(x=>fruitNames[x]).join('、')
export function fruitBoard(g,tip){
  const {r,won,failed,selected,labels,samples}=g
  const plan=tip===2?g.guide():[]
  const [hint,k]=plan[0]||[]
  const html=stack(labels.map((id,j)=>{
    const prefix='第'+(j+1)+'箱，'
    const seen=samples[j]
    return `<div class="bx-fruit">
      <div class="bx-old" aria-label="${prefix}原来的错标签${describe(r.labels[j])}">${symbols(r.labels[j])}</div>
      ${button('draw:'+j,symbols(seen.padEnd(2,'?')),'bx-crate'+mark(hint==='draw'&&j===k),
        prefix+'摸水果，'+(seen?'摸到'+describe(seen):'还没摸'),seen.length===2||won||failed)}
      ${button('label:'+j,symbols(id),'bx-tag'+(selected===j?' chosen':'')+mark(plan.some(([a,n])=>a==='label'&&n===j)),
        prefix+'标签'+describe(id)+(selected===j?'已选':''),won||failed)}
    </div>`
  }))
  let line
  if(won)line=`全贴对了！只摸了${g.used}次就能确定每一箱。`
  else if(failed)line=!g.certain?`还有${g.candidates.length}种排法，再摸一个看看。`:`第${g.mismatch+1}箱和线索不符，再换换标签。`
  else if(hint==='draw')line=`试试摸第${k+1}箱，能排除哪些搭配？`
  else if(hint==='label')line=selected!==null&&!plan.some(([,j])=>j===selected)?'先点已选的标签取消，再交换亮起的两张。':`交换第${k+1}箱和第${plan[1][1]+1}箱的标签。`
  else if(hint)line='每箱都符合线索，点确认吧。'
  else if(tip)line='原标签一定错。摸到的水果还能配哪张标签？'
  else if(g.pending)line='再点另一张标签，就能交换位置。'
  else if(g.used)line='点箱子再摸，或点下方两张标签交换。'
  return {html,line,action:go('labelCheck','确认',!g.used),back:'继续调查'}
}

export function twentyBoard(g,tip){
  const {all,r,picks,won,failed,history,candidates,late}=g
  const marked=tip===2&&!late?g.suggestion():[]
  const cols=all.length<=5?all.length:all.length<=10?Math.ceil(all.length/2):all.length<=16?Math.ceil(all.length/3):Math.ceil(all.length/4)
  const html=`<div class="bx-grid" style="--cols:${cols};--rows:${Math.ceil(all.length/cols)}">${all.map(j=>{
    const on=picks.includes(j),out=!candidates.includes(j)
    return button('selectBox:'+j,i(won&&!out?'diamond':'math')+`<b>${j+1}</b>`,
      'bx-chest'+(out?' out':on?' chosen':'')+mark(marked.includes(j)),
      `${j+1}号宝箱${out?'已排除':on?'已选':''}`,out||won||failed)
  }).join('')}</div>`
  let line
  if(won)line=`找到了！宝物就在${candidates[0]+1}号箱。`
  else if(failed||tip&&late)line='剩下的箱子太多，退回去重新分组吧。'
  else if(tip)line=marked.length?'选亮起的这一组，问宝物在不在里面。':'怎么选才能让两种回答留下的箱子差不多多？'
  else if(g.pending)line=`选了${picks.length}只，最多${r.cap}只。宝物在这里面吗？`
  else if(history.length)line=`${history.at(-1).yes?'在':'不在'}！还剩${candidates.length}只。下一次最多选${r.cap}只。`
  return {html,line,action:late&&tip?go('rewind','退回去'):go('question','提问',!g.pending)}
}
