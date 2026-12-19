import {grid,sentences} from './tileGame.js'
const field=grid(['...','...','...'])
const solutions=[]
for(let k=0;k<8;k++){
  const base=[8,1,6,3,5,7,4,9,2]
  solutions.push(field.all.map(j=>{
    let x=field.x(j),y=field.y(j)
    if(k&1)x=2-x
    if(k&2)y=2-y
    return base[k&4?x*3+y:y*3+x]
  }))
}
const lines=[...field.lines,[0,4,8],[2,4,6]]
const levels=[
 ['最后两块','01'],['上下两端','28'],['对角','048'],['中间一排','345'],
 ['四个角','0268'],['十字路口','1357'],['牵连','12468'],['两条线','01478'],
 ['补足一排','012345'],['找中心','013457'],['连成片','124567'],['两块线索','0123456'],
 ['隔开','0234568'],['只剩中心','01235678'],['只剩一角','12345678'],['洛书','012345678']
].map(([title,holes],i)=>{
  const fixed=solutions[i%8].map((n,j)=>holes.includes(j)?0:n)
  return {...field,title,fixed,lines,opening:'选空格，再放数字。每一排和两条斜线都要加到十五。'}
})
function round(r){
  const history=[],values=r.fixed.slice()
  return {r,history,values,first:null,optimal:values.filter(n=>!n).length,
    get pending(){return this.first!==null},
    sums(){return r.lines.map(line=>line.reduce((sum,k)=>sum+values[k],0))},
    get won(){return !values.includes(0)&&this.sums().every(n=>n===15)},
    act(a,j){
      if(this.won)return false
      if(a==='magicSlot'&&r.all.includes(j)&&!r.fixed[j]){
        if(values[j]){history.push([j,values[j]]);values[j]=0;this.first=null}
        else this.first=this.first===j?null:j
        return true
      }
      if(!this.pending||a!=='magicNum'||!Number.isInteger(j)||j<1||j>9||values.includes(j))return false
      history.push([this.first,0]);values[this.first]=j;this.first=null;return true
    },
    undo(){
      if(this.pending)this.first=null
      else if(history.length){const [j,n]=history.pop();values[j]=n}
    },
    guide(){
      const costs=solutions.map(v=>v.map((n,j)=>values[j]&&values[j]!==n?r.fixed[j]?100:1:0).reduce((a,b)=>a+b))
      const target=solutions[costs.indexOf(Math.min(...costs))]
      const bad=values.findIndex((n,j)=>n&&n!==target[j])
      if(bad!==-1)return [['magicSlot',bad]]
      const j=this.first??values.indexOf(0)
      return [...(this.pending?[]:[['magicSlot',j]]),['magicNum',target[j]]]
    }}
}
export const magic={no:75,id:'magic',name:'九宫幻方',type:'图形空间',icon:'stages',art:['stages','star','stages'],
  levels,groups:['补空','十字和四角','交叉相加','完整幻方'],round,verb:'已用',unit:'步',
  rules:()=>sentences('把一到九各用一次。横排、竖排、两条对角线，每条线的三个数加起来都要等于十五。边上的数是现在的和。',
    '点空格，再选右边的数。点原格取消。深色数字不能动，放进去的数再点可拿回。放和拿各算一步，越少越好。')}
