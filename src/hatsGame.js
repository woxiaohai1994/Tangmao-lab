// The first voice is a signal, never a claim about its own hat.
// Remaining speakers see only the hats in front and hear earlier answers.
const levels=[
  ['听到黑色','1'],['听到白色','0'],['前面一顶','01'],['换个颜色','11'],
  ['我来报信','10'],['两两一对','110'],['三顶黑帽','1110'],['长长队伍','00101'],
  ['倒过来约','101',1],['再算一次','0110',1],['前后对照','01011',1],['七人接力','101001',1],
  ['选个约定','1101'],['换一队人','10011'],['远处的帽子','1011010'],['整队报数','011011001']
].map(([title,row,invert=0],j)=>({
  title,row,automatic:j<4,design:j>=12,
  signals:j<12?[invert?'偶数报黑':'奇数报黑']:j%2?['第一顶黑就报黑','有黑就报黑','偶数报黑']:['全黑才报黑','奇数报黑','第一顶黑就报黑'],
  opening:j>=12?'选个约定，保证后面每个人都能确定自己的帽色。':j<4?'听第一声，再猜问号下的帽子。':'你先报信，接着帮每个人说出自己的帽色。'
}))
export function signal(rule,row){
  const n=[...row].filter(c=>c==='1').length
  if(rule==='奇数报黑')return n%2
  if(rule==='偶数报黑')return 1-n%2
  if(rule==='有黑就报黑')return Number(n>0)
  if(rule==='全黑才报黑')return Number(n===row.length)
  return Number(row[0])
}
// To guarantee that each speaker can tell their own colour, changing
// just that hat must change the signal for every possible row.
export function works(rule,n){
  for(let mask=0;mask<2**n;mask++){
    const row=mask.toString(2).padStart(n,'0')
    for(let j=0;j<n;j++)if(row[j]==='0'){
      const changed=row.slice(0,j)+'1'+row.slice(j+1)
      if(signal(rule,row)===signal(rule,changed))return false
    }
  }
  return true
}
function rules(r){
  return ['从左往右轮流说。只能看到右边的帽子，听到左边的人说了什么。',
    '最左边的人不猜自己的帽子，用黑或白告诉大家一条线索。',
    r.design?'先选一个每种队伍都管用的约定。不满足报黑的条件就报白。':
      '数右边的黑帽子，'+r.signals[0]+'，否则报白。零也是偶数。',
    r.automatic?'第一声已经报好了。点黑或白，猜问号下的帽子。':'先点黑或白报信，再轮流猜问号下的帽子。',
    '从第二人开始要全部猜对。报错后可以重试，试得越少越好。'
  ].map(text=>({text}))
}
function round(r){
  const history=[]
  const plan=r.design?r.signals.findIndex(s=>works(s,r.row.length)):0
  const code=signal(r.signals[plan],r.row)
  const answer=[...(r.design?[plan]:[]),...(r.automatic?[]:[code]),...Array.from(r.row,Number)]
  let misses=0
  return {
    r,history,optimal:answer.length,
    get used(){return history.length+misses},
    get choosing(){return r.design&&!history.length},
    get rule(){return this.choosing?null:r.signals[r.design?history[0]:0]},
    get heard(){return [...(r.automatic?[code]:[]),...history.slice(Number(r.design))]},
    get failed(){return history.some((n,j)=>n!==answer[j])},
    get won(){return history.length===answer.length&&!this.failed},
    act(act,n){
      if(this.won||this.failed||!Number.isInteger(n)||n<0)return false
      if(this.choosing?act!=='hatPlan'||n>=r.signals.length:act!=='reportHat'||n>1)return false
      history.push(n)
      return true
    },
    undo(){history.pop()},
    back(){if(this.failed){history.pop();misses++}},
    guide(){
      if(this.choosing)return [['hatPlan',plan]]
      const heard=this.heard
      if(!heard.length)return [['reportHat',signal(this.rule,r.row)]]
      // Never read the current hat. Test whether white fits the public clue.
      const white=heard.slice(1).join('')+'0'+r.row.slice(heard.length)
      return [['reportHat',Number(signal(this.rule,white)!==heard[0])]]
    }
  }
}
export const hats={id:'hatLine',no:24,name:'帽子队列',icon:'cat',art:['cat','dog','bunny'],type:'语言逻辑',
  groups:['听第一声','学会报信','换个约定','设计暗号'],levels,rules,round,verb:'已试'}
