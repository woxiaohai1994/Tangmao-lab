import {i,button} from './views.js'
import {point,segment,routeMap,pos} from './tileView.js'
import './farm.css'

export function houndsBoard(g,tip){
  const {r,state:s,end,won}=g
  const [act,pick]=tip===2?g.guide()[0]:[]
  const reply=g.history.at(-1)?.reply
  const nodes=r.nodes.map(j=>{
    const piece=s.hare===j?'bunny':s.dogs.includes(j)?'dog':''
    return point(r,j,button('houndPoint:'+j,piece?i(piece):'<b></b>',
      'road-dot'+(pick===j?' marked':'')+(j===g.first?' picked':''),
      pos(r,j)+(piece==='bunny'?'兔子':piece?'猎犬':'空点'),!!end))
  }).join('')
  const links=r.edges.map(([a,b])=>segment(r,a,b,reply?.includes(a)&&reply.includes(b)?'last-hop':'track')).join('')
  const line=end?(end==='dogs'?'兔子被堵住了。':s.stall>=r.limit?'猎犬原地上下走太多次。':'兔子突围了。')+(won?'你赢了！':'试试另一条路。'):
    act==='sgUndo'?'对方能赢了，试试退一步。':tip===2?'试试金圈里的位置。':tip?'哪一条路能绕到最后一只猎犬身后？':undefined
  return {line,html:routeMap(r,links,nodes,'hound-map')+
    `<div class="hound-stall">上下 ${s.stall} / ${r.limit}</div>`}
}

export function sowingBoard(g,tip){
  const {r,state:s,won,failed}=g
  const pick=tip===2?g.guide()[0][1]:null
  function pits(dog){
    return r.sets[+dog].map(j=>{
      const n=s.board[j]
      const content=`<b>${n}</b>${n?i('seed'):''}`
      return dog?`<span class="sow-pit ${s.replies.includes(j)?'sown':''}">${content}</span>`:
        button('sowPit:'+j,content,'sow-pit'+(j===pick?' marked':''),'第'+(j+1)+'坑，'+n+'颗',!n||won||failed)
    }).join('')
  }
  const line=won?r.lesson?'刚好进仓，学会连走了！':g.points===g.dog?'双方收成一样多，平局！':'你收的种子更多！':failed?r.lesson?'最后一颗没进右仓，换个坑吧。':'小狗的种子更多。退回去再试试。':tip===2?
    '试试金框里的坑。':tip?'先数一数，到右仓还差几步？':s.again?'最后一颗进仓，再走一次！':s.capture?`收获了 ${s.capture} 颗，轮到你了。`:s.replies.length?
    `小狗走了 ${s.replies.length} 次，轮到你了。`:undefined
  return {line,html:`<div class="sow-wrap">
    <div class="sow-store">${i('dog')}${g.dog}</div>
    <div class="sow-middle"><b>← 小狗</b><div>${pits(true)}</div><div>${pits(false)}</div><b>你 →</b></div>
    <div class="sow-store">${i('cat')}${s.board[r.n]}</div></div>`}
}
