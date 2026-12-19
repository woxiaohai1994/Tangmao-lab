import {grid,range,sentences} from './tileGame.js'

export function visible(row){
  let high=0,count=0
  for(const n of row)if(n>high){high=n;count++}
  return count
}
const levels=[
 ['谁更高','12','12',1,4],['相邻的楼','21','12',2,5],['换一面看','12','21',3,6],['两条街','21','21',4,8],
 ['小街口','123','123',3,12],['左边右边','312','213',5,10],['藏在后面','213','231',7,9],['新街区','132','321',9,8],
 ['四层楼','3142','2314',7,16],['面朝海湾','4213','3214',10,14],['前后错落','1342','2413',13,13],['城市天际线','2314','4132',16,12],
 ['五层楼','15432','24351',14,18],['四方街','41523','31452',18,17],['高楼林立','35142','13524',22,16],['眺望全城','53124','23451',25,14]
].map(([title,cols,rows,empty,hints],index)=>{
  const n=cols.length,r=grid(Array(n).fill(cols))
  const solution=r.all.map(j=>(Number(cols[r.x(j)])+Number(rows[r.y(j)])-2)%n+1)
  const holes=range(empty).map(k=>(index+1+k*(n+1))%(n*n))
  const fixed=solution.map((v,j)=>holes.includes(j)?0:v)
  const lines=[...r.lines,...r.lines.map(l=>[...l].reverse())]
  const clues=lines.map((line,k)=>(k*(2*n-1)+index)%(4*n)<hints?visible(line.map(j=>solution[j])):0)
  return {...r,title,n,solution,fixed,lines,clues,opening:'点空地，再选楼高。边上的数字说能看见几座楼。'}
})
function round(r){
  const values=r.fixed.slice(),history=[]
  return {r,history,values,first:null,optimal:values.filter(v=>!v).length,
    get pending(){return this.first!==null},
    check(k){
      if(!r.clues[k])return 0
      const heights=r.lines[k].map(j=>values[j])
      if(heights.includes(0))return 0
      return visible(heights)===r.clues[k]?1:-1
    },
    get won(){return !values.includes(0)&&r.clues.every((_,i)=>this.check(i)>=0)},
    act(a,j){
      if(this.won)return false
      if(a==='skyLot'&&r.all.includes(j)&&!r.fixed[j]){
        if(!values[j]){this.first=this.first===j?null:j;return true}
        history.push([j,values[j]]);values[j]=0;this.first=null;return true
      }
      if(!this.pending||a!=='skyHeight'||!Number.isInteger(j)||j<1||j>r.n)return false
      const at=this.first
      if(values.some((v,k)=>v===j&&(r.x(at)===r.x(k)||r.y(at)===r.y(k))))return '这一行或这一列有同样高的楼了。'
      history.push([at,0]);values[at]=j;this.first=null;return true
    },
    undo(){
      if(this.pending)this.first=null
      else if(history.length){const [j,old]=history.pop();values[j]=old}
    },
    guide(){
      const extra=values.findIndex((v,j)=>v&&v!==r.solution[j])
      if(extra>=0)return [['skyLot',extra]]
      const j=this.first??values.indexOf(0)
      return [...(this.pending?[]:[['skyLot',j]]),['skyHeight',r.solution[j]]]
    }}
}
export const skyline={no:37,id:'skyline',name:'摩天楼',type:'图形空间',icon:'house',art:['house','house','house'],
  levels,groups:['两座楼','小街口','四方城','天际线'],round,verb:'已用',unit:'步',
  rules:r=>sentences('每行每列都要有一层到'+r.n+'层的楼各一座。高楼挡住后面比它矮的楼，边上的数字是从那边看见的楼数。',
    '点空地，再点楼高。点原格取消。点自己盖的楼可以拆掉。深色的楼已经固定。',
    '填满街区，满足所有边上的数字就赢。打勾表示符合，叉表示还要调整。盖楼和拆楼各算一步。')}
