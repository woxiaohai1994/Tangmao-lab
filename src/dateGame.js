const rows=[
  ['只看月份','M','26 31 32'],['只看几号','D','33 43 54'],['月份不同','M','42 51 54 55'],['同一天','D','14 26 46 54 55'],
  ['猫不知道','mD','11 12 21 22 23 34'],['狗不知道','dM','11 21 12 22 32 43'],
  ['听下一句','mD','26 44 45 54 55 56'],['重新数数','dM','13 14 32 36 52 53 54'],
  ['轮流发言','mdM','13 14 23 24 36 51 54'],['三句线索','dmD','23 31 36 41 42 43 51 56'],
  ['还有几天','mdM','16 34 35 42 44 54 55 56'],['再问小狗','dmD','13 21 31 32 34 35 41 43 44'],
  ['我知道你','CDM','11 14 15 31 32 33 35 53 54'],['换个角度','IMD','11 16 24 32 35 41 42 52 53 54'],
  ['四次发言','mdmD','11 14 16 24 25 31 32 41 42 46 54'],['生日聚会','CDM','52 53 56 64 65 71 73 81 82 84']
]
export function statement(code){
  const month='MmC'.includes(code)
  const person=month?'小猫':'小狗',other=month?'小狗':'小猫'
  const says='CI'.includes(code)?'我不知道，也确定'+other+'不知道。':
    code===code.toUpperCase()?'我能确定生日了。':'我还不知道。'
  return person+'说，'+says
}
export function survivors(ids,dates,code){
  const k='MmC'.includes(code)?0:1
  const matching=(j,p)=>ids.filter(h=>dates[j][p]===dates[h][p])
  return ids.filter(j=>{
    const same=matching(j,k)
    if('CI'.includes(code))return same.length>1&&same.every(h=>matching(h,1-k).length>1)
    return (same.length===1)===(code===code.toUpperCase())
  })
}
const levels=rows.map(([title,line,list],j)=>({
  title,line,dates:list.split(' ').map(s=>[Number(s[0]),Number(s[1])+(j===15?13:0)]),
  opening:'点掉不可能的日期，只留下符合这句话的。'
}))
const rules=r=>[
  '生日就在这些日期里。小猫只知道月份，小狗只知道几号。它们都说真话。',
  '听一句，点掉这一句能排除的所有日期，再点核对。点错可以再点回来。',
  '每次只看还没划掉的日期。只剩一天就找到生日了，点得越少越好。',
  ...(r.line.length===1?[statement(r.line)]:['新的一句话，要等核对后才能听到。'])
].map(text=>({text}))

function round(r){
  const all=r.dates.map((_,j)=>j)
  let left=all,marks=[],step=0,fail=false
  const history=[]
  return {
    r,history,optimal:all.length-1,
    get used(){return history.filter(row=>row.act==='strikeDate').length},
    get won(){return left.length===1},
    get failed(){return fail},
    get left(){return left},
    get marks(){return marks},
    get step(){return step},
    get removed(){const keep=survivors(left,r.dates,r.line[step]);return left.filter(j=>!keep.includes(j))},
    act(act,j){
      if(fail||this.won)return false
      if(act==='strikeDate'&&left.includes(j)){
        history.push({act,marks})
        marks=marks.includes(j)?marks.filter(k=>k!==j):[...marks,j]
      }else if(act==='checkDates'&&marks.length){
        history.push({act,marks,left,step})
        const expected=this.removed
        if(expected.length!==marks.length||marks.some(h=>!expected.includes(h)))fail=true
        else{left=left.filter(h=>!marks.includes(h));marks=[];step++}
      }else return false
      return true
    },
    undo(){
      const last=history.pop()
      if(!last)return
      fail=false
      marks=last.marks
      if(last.left){left=last.left;step=last.step}
    },
    back(){this.undo()},
    guide(){
      const expected=this.removed
      const j=marks.find(h=>!expected.includes(h))??expected.find(h=>!marks.includes(h))
      return j===undefined?[['checkDates']]:[['strikeDate',j]]
    }
  }
}
export const birthday={id:'birthday',no:26,name:'生日是哪天',type:'语言逻辑',icon:'cookie',art:['dog','cookie','cat'],
  groups:['只听一句','前后两句','接着排除','想得更远'],levels,rules,round,verb:'已点'}
