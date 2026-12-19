import {sentences} from './tileGame.js'
const levels=[
 ['挑一枚',1,3],['两边看',5,2],['夹在中间',6,3,2],['给小狗留什么',4,5,3],
 ['大金币',8,15,3,7],['小机关',6,9,1,5],['里外',4,8,6,3],['同样多',3,7,7,3],
 ['长钱串',8,6,1,9,3,5],['金子堆',5,2,9,1,7,4],['两头一样',3,12,4,7,2,3],['海边商店',4,8,15,3,2,9,7,5],
 ['另一面',9,21,5,3,13,2,6,8],['交错排列',1,8,7,15,4,5,18,3,6,9],
 ['金币满仓',14,20,30,4,2,8,7,21,5,13],['藏宝图',12,7,9,24,3,11,15,17,4,10,20,16]
].map(([title,...coins])=>({title,coins,opening:'点最左或最右的金币，最后比总分。'}))
function round(r){
  const {coins}=r,history=[],total=coins.reduce((a,b)=>a+b),cache=new Map()
  function solve(l,h){
    if(l>h)return {score:0}
    const key=l+':'+h
    if(cache.has(key))return cache.get(key)
    const sum=coins.slice(l,h+1).reduce((a,b)=>a+b)
    const left=sum-solve(l+1,h).score,right=sum-solve(l,h-1).score
    const result=left>=right?{j:l,score:left}:{j:h,score:right}
    cache.set(key,result)
    return result
  }
  const first={l:0,h:coins.length-1,me:0,dog:0}
  return {r,history,total,optimal:solve(0,coins.length-1).score,
    get state(){return history.at(-1)??first},
    get points(){return this.state.me},
    get done(){return this.state.l>this.state.h},
    get won(){return this.done&&this.points>=this.state.dog},
    get failed(){return this.done&&!this.won},
    act(a,j){
      const s={...this.state}
      if(a!=='endCoin'||this.done||j!==s.l&&j!==s.h)return false
      function take(k){
        if(k===s.l)s.l++
        else s.h--
        return coins[k]
      }
      s.choice=j;s.me+=take(j)
      s.reply=solve(s.l,s.h).j
      if(s.reply!==undefined)s.dog+=take(s.reply)
      history.push(s);return true
    },
    undo(){history.pop()},
    back(){
      do{this.undo()}while(history.length&&this.points+solve(this.state.l,this.state.h).score<this.optimal)
    },
    guide(){return [['endCoin',solve(this.state.l,this.state.h).j]]}}
}
export const ends={no:44,id:'ends',name:'两端取金币',icon:'coin',art:['coin','dog','coin'],type:'策略博弈',
  levels,round,groups:['挑一头','留给谁','多看两步','长钱串'],verb:'得分',unit:'分',maximize:true,
  rules:r=>sentences('这一排有'+r.coins.length+'枚金币，数字是分值。你先拿，和小狗轮流从最左边或最右边拿一枚。',
    '小狗每次都按自己最后能得的最高分来选。两头一样划算时选左边。',
    '拿光后比总分。你分高就赢，平分算和，也能过关。输了可以退回重选。')}
