import {sentences,range} from './tileGame.js'
// x is the unknown number of heads in the chosen group. Enumerating
// every feasible x suffices even for a hundred indistinguishable coins.
export function compare(r,k,flip){
  const cases=[]
  for(let x=Math.max(0,r.heads-(r.n-k));x<=Math.min(r.heads,k);x++){
    const y=r.heads-x
    cases.push({x,y,l:flip&1?k-x:x,r:flip&2?r.n-k-y:y})
  }
  return cases
}
const levels=[
 ['两枚硬币',2,1,1],['多一枚',3,1,1],['两堆',4,2,2],['先分好了',5,2,3],
 ['抽几枚',4,1],['五枚',5,2],['六枚',6,4],['八枚',8,3],
 ['十枚',10,6],['一把硬币',12,5],['看不见的正面',15,9],['口袋里的币',20,7],
 ['大宝箱',24,17],['摆满桌子',36,13],['两只袋子',60,21],['一百枚',100,10]
].map(([title,n,heads,fixed])=>({title,n,heads,fixed,
  choices:fixed?[fixed]:n<=10?range(n-1).map(j=>j+1):[...new Set([1,heads-1,heads,heads+1,n-heads,Math.floor(n/2),n-1])].sort((a,b)=>a-b),
  opening:fixed?'已经分成两堆，翻哪边才能保证正面一样多？':'先选左堆枚数，再决定翻哪边。'}))
function round(r){
  const history=[]
  let misses=0
  return {r,history,k:r.fixed??null,optimal:1,
    get pending(){return !r.fixed&&this.k!=null},
    get used(){return history.length+misses},
    get bad(){return history.length&&compare(r,this.k,history[0]).find(v=>v.l!==v.r)},
    get won(){return history.length>0&&!this.bad},
    get failed(){return !!this.bad},
    act(a,j){
      if(history.length)return false
      if(this.k==null&&a==='blindSize'&&r.choices.includes(j)){this.k=j;return true}
      if(this.k==null||a!=='blindFlip'||![0,1,2,3].includes(j))return false
      history.push(j);return true
    },
    undo(){if(history.length)history.pop();else this.k=r.fixed??null},
    back(){if(this.failed){misses++;this.undo();this.undo()}},
    guide(){
      const k=this.k??r.heads
      const move=[1,2,0,3].find(f=>compare(r,k,f).every(v=>v.l===v.r))
      if(move==null)return [['sgUndo']]
      return [...(this.k==null?[['blindSize',k]]:[]),['blindFlip',move]]
    }}
}
export const blind={no:72,id:'blind',name:'蒙眼分硬币',icon:'coin',art:['coin','coin','coin'],type:'观察推理',
  levels,groups:['翻一堆','选枚数','多枚硬币','百枚挑战'],round,verb:'已用',unit:'次',
  rules:r=>sentences('共'+r.n+'枚硬币，正好有'+r.heads+'枚正面朝上。现在看不到哪枚是正面。',
    r.fixed?'已经分好，左边有'+r.fixed+'枚。':'先选几枚放左堆，剩下的是右堆。',
    '翻一堆就是让这一堆每一枚都换面。要让所有可能的摆法最后两堆正面数都一样。选翻法算一次，不成立会举个例子，可以重试。')}
