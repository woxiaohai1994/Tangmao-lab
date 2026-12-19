import {grid,zoomable,sentences,toggleRound} from './tileGame.js'
export function attack(r,j,k){
  const a=Math.abs(r.x(j)-r.x(k)),b=Math.abs(r.y(j)-r.y(k))
  return !a||!b||a===b
}
function lineups(n){
  const result=[]
  function add(cols){
    if(cols.length===n){result.push(cols);return}
    for(let x=0;x<n;x++){
      if(cols.some((v,y)=>x===v||Math.abs(v-x)===cols.length-y))continue
      add(cols.concat(x))
    }
  }
  add([])
  return result
}
const levels=[]
for(const [n,titles,blanks] of [
  [4,['找座位','结伴','排排坐','四位客人'],[1,2,3,4]],
  [5,['再来一位','斜着看','交错排','五只海鸥'],[2,3,4,5]],
  [6,['海滩聚会','沙丘','空一排','六个座位'],[3,4,5,6]],
  [7,['七位来客','迎风飞行'],[5,7]],
  [8,['八方来客','八皇后'],[6,8]]
]){
  const options=lineups(n)
  titles.forEach((title,k)=>{
    const f=grid(Array(n).fill(' '.repeat(n)))
    const all=options[(n*k+1)%options.length].map((x,y)=>x+y*n)
    const solution=all.filter((_,j)=>(j+k+1)%n<blanks[k])
    const fixed=all.filter(j=>!solution.includes(j))
    levels.push({...f,n,title,solution,fixed,opening:'让海鸥们横着、竖着、斜着都看不到彼此。'})
  })
}
function round(r){
  return toggleRound(r,(on,j)=>{
    if(r.fixed.includes(j))return '这只海鸥的位置固定了。'
    if([...r.fixed,...on].some(k=>attack(r,j,k)))return '这两只海鸥能看见彼此，换个位置吧。'
  },on=>on.size+r.fixed.length===r.n)
}
export const queens={no:38,id:'queens',name:'八皇后',type:'图形空间',icon:'parrot',art:['parrot','star','parrot'],
  levels,groups:['四只海鸥','五只海鸥','六只海鸥','七与八'],round:r=>zoomable(round(r)),verb:'已用',unit:'步',
  rules:r=>sentences('请让'+r.n+'只海鸥落在棋盘上。每行、每列、每条斜线上都只能有一只。',
    '点空格放海鸥，再点让它飞走。'+(r.fixed.length?'深色格子里的海鸥已经固定。':''),
    '全部放好就过关。每放一只或收回一只算一步。')}
