import {steps,routesTo} from './stepGame.js'

const levels=[
  ['两只青蛙',1,1],['多一只',2,1],['换个方向',1,3],['两两相遇',2,2],
  ['排好队',3,2],['长短队',2,4],['三对伙伴',3,3],['再来一只',4,3],
  ['池塘中间',3,3,'ABABA_B'],['左岸起跳',4,3,'A_ABABAB'],['接力跳',4,4,'AA_ABABBB'],['交错队伍',5,4,'AABA_ABABB'],
  ['四对伙伴',4,4],['窄窄荷塘',5,4],['五对伙伴',5,5],['最后一跳',6,6]
].map(([title,a,b,start])=>({title,start:start||'A'.repeat(a)+'_'+'B'.repeat(b),goal:'B'.repeat(b)+'_'+'A'.repeat(a),
  opening:'绿蛙去右边，橙蛙去左边。谁先跳？'}))

const rules=r=>[
  '让绿蛙全到右边，橙蛙全到左边，空位留在两队之间。',
  '点一只青蛙，它只能沿箭头前进，落在空荷叶上。',
  '可以走一格，也可以跳过紧挨着的一只，不能后退。',
  '正确路线每步得一分。走进死路扣一分，退回后仍扣分，重来清零。'
].map(text=>({text}))

function moved(state,j,reverse=false){
  const pos=state.indexOf('_'),dir=state[j]==='A'?1:state[j]==='B'?-1:0
  const distance=(pos-j)*dir*(reverse?-1:1)
  if(distance!==1&&distance!==2)return
  const next=[...state]
  next[pos]=state[j]
  next[j]='_'
  return next.join('')
}
function round(r){
  const paths=routesTo(r.goal,state=>{
    const pos=state.indexOf('_'),prev=[]
    for(const k of [-2,-1,1,2]){
      const prior=moved(state,pos+k,true)
      if(prior)prev.push([prior,[['jump',pos]]])
    }
    return prev
  })
  const g=steps(r,paths)
  // Every successful path in these single-gap deals has equal length.
  // Keep the cost of a dead end, but never charge an illegal tap or a hint.
  let misses=0
  Object.defineProperty(g,'points',{get(){
    return Math.max(0,g.history.length-Number(g.failed)-misses)
  }})
  g.act=function(act,j){
    if(this.won||this.failed||act!=='jump'||!Number.isInteger(j)||j<0||j>=this.state.length)return false
    const next=moved(this.state,j)
    if(!next)return '只能向前一格，或跳过一只落在空位。'
    this.commit(next)
    if(this.failed)misses++
    return true
  }
  return g
}
export const frogs={no:7,id:'frogs',name:'青蛙换岸',icon:'frog',art:['frog','frogOrange'],type:'路线规划',
  levels,groups:['向前跳','轮流换岸','半途接力','长队挑战'],verb:'得分',maximize:true,unit:'分',rules,round}
