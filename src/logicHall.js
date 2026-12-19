import {i,button,ib} from './views.js'
import {auctionLevels} from './auctionGame.js'
import {series} from './logicSeries.js'
import {cleared,resultOf} from './logicRecords.js'
import {foxLevels} from './foxGame.js'
import {shellLevels} from './shellGame.js'
import {pearlLevels} from './pearlGame.js'
import {riverLevels} from './riverGame.js'
import {juiceLevels} from './juiceGame.js'

export const catalog=[
  {no:41,id:'shells',name:'拿贝壳',type:'策略博弈',levels:shellLevels,art:['shell','shell','shell']},
  {no:12,id:'pearls',name:'天平找轻珠',type:'观察推理',levels:pearlLevels,art:['moonShell']},
  {no:2,id:'river',name:'狼羊菜过河',type:'路线规划',levels:riverLevels,art:['wolf','sheep','cabbage']},
  {no:1,id:'juice',name:'三坛分果汁',type:'路线规划',levels:juiceLevels,art:['juice','juice','juice']},
  {no:11,id:'fox',name:'找狐狸',type:'观察推理',levels:foxLevels,art:['fox']},
  {no:62,id:'auction',name:'宝物竞拍',type:'策略博弈',levels:auctionLevels,art:['star','diamond','star']},
  ...series
]
export const categories=['全部',...new Set(catalog.map(g=>g.type))]
function card(state,{id,name,levels,art}){
  const rows=state.logic?.[id]||[]
  const passed=levels.filter((_,j)=>cleared(rows[j]))
  const stars=levels.filter((_,j)=>cleared(rows[j])&&resultOf(rows[j])===rows[j].best).length
  const progress=`<span class="lg-tally">${i('check')}${passed.length}/${levels.length} ${i('star')}${stars}</span>`
  const artBox=`<span class="lg-art">${art.map(i).join('')}</span>`
  return button(id,artBox+'<span class="lg-name">'+name+progress+'</span>','lg-card lg-'+id,name)
}
export function gameHall(state,tab=0){
  const games=catalog.filter(g=>!tab||g.type===categories[tab])
  return `<section class="panel lg-hall" role="dialog" aria-label="益智游戏">
    <header><h2>${i('math')}益智游戏</h2><div class="tools">${button('familyGuide',i('book')+'家长读本','fg-entry')}${ib('exit','close','返回地图','close')}</div></header>
    <div class="lg-tabs" role="tablist" aria-label="游戏分类">${categories.map((name,j)=>
      `<button type="button" role="tab" aria-selected="${j===tab}" data-act="category:${j}">${name}</button>`).join('')}</div>
    <div class="lg-grid" role="tabpanel" aria-label="${categories[tab]}">${games.map(g=>card(state,g)).join('')}</div>
  </section>`
}
