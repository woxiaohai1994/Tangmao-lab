import {i,ib,big,button} from './views.js'
import {createPuzzle,resetPuzzle,playPuzzle,puzzleHint} from './reefPuzzles.js'
import {say,play,captionText} from './sound.js'

export const reefs=['珊瑚花园','沉船','水晶洞']
export const reefGuides=[
  '先选下面的图案，再点空格。每一行，每一列，还有每个粗线方框里，四种图案都只能出现一次。',
  '点一下，水管就转一转。让水从左边流到右边的贝壳里吧！',
  '点一颗水晶，它和上下左右的邻居，都会换一下亮暗。试着把所有水晶都点亮吧！'
]
const captions=['每行、每列、每个大格里，图案不重复','点水管转一转，让水流进贝壳','点一颗，四周一起变。把水晶全点亮！']
const symbols=['close','clam','fish','crab','octopus']
const symbolNames=['擦掉','贝壳','小鱼','小螃蟹','小章鱼']
const reefIcons=['clam','ship','amethyst']
export function oceanMenu(stars){
  const labels=reefs.map((name,k)=>{
    const cleared=(stars&(1<<k))>0
    return button('reef:'+(k+1),'<span>'+i(cleared?'star':reefIcons[k])+(k+1)+' · '+name+'</span>','reef-door',name+(cleared?'，已通过':''))
  }).join('')
  return '<div class="ocean-header"><h2>'+i('mermaid')+'海底世界</h2><div class="tools">'+
    ib('say','speak','读给我听','listen')+big('exit','outside','回小岛','small')+'</div></div>'+labels
}
export function alignOcean(action,spots){
  action.querySelectorAll('.reef-door').forEach((el,k)=>{
    el.style.left=spots[k][0]+'%'
    el.style.top=spots[k][1]+'%'
  })
}

function pipe(mask){
  const points=['25 0','50 25','25 50','0 25'].filter((_,j)=>mask&(1<<j))
  const d='M'+points[0]+' Q25 25 '+(mask===10||mask===5?points[1]:'25 25 L'+points[1])
  return '<svg viewBox="0 0 50 50" class="pipe" aria-hidden="true"><path d="'+d+'"/><path d="'+d+'"/><path d="'+d+'"/></svg>'
}
function conflict(cells,index){
  const x=index%4,y=index>>2,v=cells[index]
  return v&&cells.some((n,k)=>n===v&&k!==index&&(k%4===x||(k>>2)===y||((k%4)>>1)===(x>>1)&&(k>>3)===(y>>1)))
}
function grid(p,hint){
  const cells=p.cells.map((v,j)=>{
    const classes=['reef-cell']
    if(j===hint?.index)classes.push('tip')
    let label='',body=''
    if(p.id===1){
      label=v?symbolNames[v]:'空格'
      if(p.fixed[j])classes.push('given')
      else if(conflict(p.cells,j))classes.push('duplicate')
      body=v?i(symbols[v]):'<span></span>'
    }else if(p.id===2){
      body=pipe(v)
      if(j===p.inlet)body+='<span class="inlet">'+i('bubbles')+'›</span>'
      if(j===p.outlet)body+='<span class="outlet">›'+i('clam')+'</span>'
      label=p.lit[j]?'流水管':'水管'
    }else{
      body=i('amethyst')
      label=v?'亮水晶':'暗水晶'
    }
    if(p.lit[j])classes.push('lit')
    return button('reefCell:'+j,body,classes.join(' '),(Math.floor(j/p.size)+1)+' 行 '+(j%p.size+1)+' 列 '+label,!!p.fixed[j]||p.solved)
  }).join('')
  return '<div class="reef-grid">'+cells+'</div>'
}
export function startReef(id,host,s,save,burst){
  const p=createPuzzle(id)
  let value=1,hint=null
  const guide=reefGuides[id-1]
  function paint(){
    const help=button('reefHint',i(s.active)+'提示','reef-hint')
    const picker=id!==1?'':'<div class="reef-picker">'+[1,2,3,4,0].map(j=>button('symbol:'+j,i(symbols[j]),value===j?'chosen':'',symbolNames[j])).join('')+'</div>'
    const content=p.solved?'<div class="reef-success">'+i('star')+'<h2>'+reefs[id-1]+'通过啦！</h2>'+big('ocean','map','海底地图')+'</div>':
      '<div class="reef-instructions">'+captions[id-1]+'</div>'+grid(p,hint)+picker+'<div class="reef-actions">'+help+
      button('resetReef',i('swap')+'重来','reef-reset')+'</div>'
    host.innerHTML='<section class="reef-puzzle reef-'+id+(p.solved?' complete':'')+'"><header>'+ib('ocean','back','海底地图')+
      '<b>'+id+' · '+reefs[id-1]+'</b>'+ib('say','speak','再听一遍')+'</header>'+content+'</section>'
    const note=host.querySelector('.reef-instructions')
    if(note&&captionText(guide)!==guide)note.textContent=captionText(guide)
  }
  const explain=()=>say(guide,undefined,host.querySelector('.reef-instructions'))
  paint()
  explain()
  return (act,k)=>{
    if(act==='say'){p.solved?say('真棒，谜题解开啦！'):explain();return}
    if(p.solved)return
    if(act==='resetReef'){
      resetPuzzle(p)
      hint=null;value=1
    }else if(act==='reefHint'){
      hint=puzzleHint(p)
      if(id===1)value=hint.value
      say('试试发光的地方吧！')
    }else if(act==='symbol'&&id===1){
      value=k
      hint=null
    }else if(act==='reefCell'){
      if(!playPuzzle(p,k,value))return
      hint=null
      if(p.solved){
        const first=s.reefStars!==7
        s.reefStars|=1<<(id-1)
        save()
        burst('star',16)
        play('correct')
        say(first&&s.reefStars===7?'三个谜题都解开啦！你真是个小小探险家！':'真棒，谜题解开啦！')
      }else play(id===3?'grow':'bubble')
    }else return
    paint()
  }
}
