// Each card is a separate group's public history. Nobody can see their
// own forehead, and hands go up simultaneously, never one at a time.
const levels=[
  ['两位朋友',2,1,[[0,0]]],['看见一个',2,1,[[1,0]]],
  ['没人举手',2,1,[[1,1]]],['朋友举手',2,1,[[1,0,1]]],
  ['三人雨天',3,1,[[2,0],[1,1]]],['再等一轮',3,1,[[2,1],[2,2]]],
  ['四个朋友',4,1,[[2,1,1],[2,1]]],['谁能确定',4,1,[[3,2],[2,2],[3,2,1]]],
  ['至少两人',4,2,[[1,0],[2,0]]],['公开线索',5,2,[[3,1],[2,0,1],[3,2]]],
  ['沉默两轮',6,2,[[3,2],[5,2],[4,2,1]]],['至少三人',6,3,[[4,2],[3,0,1],[4,1]]],
  ['雨后操场',7,1,[[4,3],[5,5],[4,3,1],[6,4]]],
  ['八人队伍',8,2,[[5,3,1],[6,5],[4,2],[5,4]]],
  ['同一时刻',9,3,[[5,3],[6,3],[7,4,1],[4,2],[6,4]]],
  ['十人聚会',10,2,[[7,5],[6,5],[8,6,1],[9,6],[9,8]]]
].map(([title,n,min,scenes],j)=>({
  title,n,min,scenes:scenes.map(([count,silent,raised=0],k)=>({
    silent,raised,visible:Array.from({length:n-1},(_,h)=>Number((h+j+k)%(n-1)<count))
  })),opening:`至少${min}人沾泥。你能确定自己有没有泥吗？`
}))
function rules(r){
  return [`老师告诉大家，${r.n}人里至少有${r.min}人沾泥。你只看得见别人头上的泥点。`,
    '每一轮，确定自己有泥的人一起举手。没把握或确定干净的人都不举手。大家都会推理。',
    '看已经过去的轮次，判断自己现在是确定有泥、确定干净，还是还不知道。',
    ...(r.scenes.length>1?['每题换一群伙伴，不沿用上题的消息。']:[]),
    '所有题都判断对就过关。答错可以重试，回答越少越好。'
  ].map(text=>({text}))
}
// The still possible head counts form a public information set. A muddy
// child with k-1 visible dots knows exactly when k-1 has been excluded.
export function infer(r,scene){
  let counts=Array.from({length:r.n-r.min+1},(_,j)=>j+r.min)
  for(let round=0;round<scene.silent;round++)counts=counts.filter(k=>counts.includes(k-1))
  const seen=scene.visible.reduce((a,b)=>a+b,0)
  if(scene.raised){
    if(!counts.includes(seen)||counts.includes(seen-1))throw Error('inconsistent hands')
    return 0
  }
  if(!counts.includes(seen)&&!counts.includes(seen+1))throw Error('impossible scene')
  return !counts.includes(seen)?1:!counts.includes(seen+1)?0:2
}
function round(r){
  const history=[]
  let misses=0
  return {
    r,history,optimal:r.scenes.length,
    get used(){return history.length+misses},
    get failed(){return history.length>0&&history.at(-1)!==infer(r,r.scenes[history.length-1])},
    get won(){return !this.failed&&history.length===r.scenes.length},
    get index(){return history.length-Number(this.failed||this.won)},
    get scene(){return r.scenes[this.index]},
    act(act,n){
      if(this.won||this.failed||act!=='mudReply'||![0,1,2].includes(n))return false
      history.push(n)
      return true
    },
    undo(){history.pop()},
    back(){if(this.failed){history.pop();misses++}},
    guide(){return [['mudReply',infer(r,this.scene)]]}
  }
}
export const mud={id:'mudDots',no:27,name:'额头泥点',type:'语言逻辑',icon:'bunny',art:['cat','bunny','dog'],levels,round,rules,
  groups:['看伙伴','听沉默','改变起点','多人推断'],verb:'已答'}
