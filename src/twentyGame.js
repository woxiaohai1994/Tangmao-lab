// The keeper always leaves the larger consistent set. A known tie rule
// gives a reproducible worst case without ever contradicting a past answer.
const rows=[
  ['两只宝箱',2],['三个位置',3],['两两分开',4],['五只宝箱',5],
  ['大半小半',6],['八只宝箱',8],['多出一只',9],['四问寻宝',16,16,4],
  ['只问两个',6,2],['三只一组',10,3],['又多一排',12,3],['四只一组',16,4],
  ['小小渔网',15,3,7],['刚好问完',20,4,6],['六个一组',24,6,6],['三十二箱',32,5,8]
]
function countQuestions(n,cap){
  let covered=1,questions=0
  while(covered<n){covered+=Math.min(covered,cap);questions++}
  return questions
}
const levels=rows.map(([title,count,cap=count,limit=0])=>({title,count,cap,limit,
  opening:`点选最多${cap}只宝箱，问宝物在不在里面。`}))
const rules=r=>[
  '一件宝物藏在箱子里。选一组箱子，点提问。',
  '守箱人会留下可能位置更多的那一边。一样多就回答在。',
  '他每次都遵守之前的回答。只剩一只可能的箱子就赢。',
  `每次最多选${r.cap}只，${r.limit?'最多问'+r.limit+'次':'问得越少越好'}。`
].map(text=>({text}))
function round(r){
  const history=[],all=Array.from({length:r.count},(_,j)=>j)
  let picks=[]
  return {
    history,all,r,limit:r.limit,optimal:countQuestions(r.count,r.cap),
    get candidates(){return history.at(-1)?.remaining||all},
    get picks(){return picks},
    get pending(){return !!picks.length},
    get won(){return this.candidates.length===1},
    get failed(){return !!r.limit&&!this.won&&history.length>=r.limit},
    get late(){return !!r.limit&&history.length+countQuestions(this.candidates.length,r.cap)>r.limit},
    act(act,j){
      if(this.failed||this.won)return false
      if(act==='rewind'&&this.late){this.back();return true}
      if(act==='selectBox'&&this.candidates.includes(j)){
        if(!picks.includes(j)&&picks.length>=r.cap)return '这次最多选'+r.cap+'只。'
        picks=picks.includes(j)?picks.filter(k=>k!==j):[...picks,j]
        return true
      }
      if(act!=='question'||!picks.length)return false
      const inside=this.candidates.filter(k=>picks.includes(k)),outside=this.candidates.filter(k=>!picks.includes(k))
      const yes=inside.length>=outside.length
      history.push({picks,yes,remaining:yes?inside:outside})
      picks=[]
      return true
    },
    undo(){if(this.pending)picks=[];else history.pop()},
    back(){picks=[];while(history.length&&this.late)history.pop()},
    suggestion(){return this.candidates.slice(0,Math.min(r.cap,Math.floor(this.candidates.length/2)))},
    guide(){
      const wanted=this.suggestion()
      return [...picks.filter(k=>!wanted.includes(k)),...wanted.filter(k=>!picks.includes(k))].map(j=>['selectBox',j]).concat([['question']])
    }
  }
}
export const twenty={id:'twenty',no:15,name:'二十问寻宝',icon:'math',art:['math','diamond','math'],type:'观察推理',
  groups:['问一问','对半分','限制数量','限次挑战'],levels,verb:'已问',rules,round}
