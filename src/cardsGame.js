// Extend a square of free bits by one row and one column. Each border
// bit is forced by the row or column it completes, including the corner.
export function complete(n,seed){
  const a=Array(n*n).fill(0)
  let state=seed
  for(let j=0;j<n-1;j++)for(let k=0;k<n-1;k++){
    state=state*16807%2147483647
    if(state%2)for(const h of [j*n+k,j*n+n-1,(n-1)*n+k,n*n-1])a[h]^=1
  }
  return a
}
const levels=[
  ['一张黑牌',2,2,2],['找白牌',2,1,0],['三行三列',3,6,4],['换个角落',3,7,8],
  ['四方牌阵',4,11,12],['藏在中间',4,81,6],['五行牌阵',5,29,17],['边上那张',5,76,4],
  ['黑白方阵',6,61,14],['找交点',6,79,33],['七行牌阵',7,88,9],['最后一翻',7,12,31],
  ['我来补牌',3,71],['多补一行',4,34],['交给伙伴',5,97],['魔术大师',6,83]
].map(([title,n,seed,flip])=>({title,n,seed,flip,build:flip===undefined,
  opening:flip===undefined?'点金边牌变颜色，让每行每列的黑牌都成双。':'有一张牌被翻了。点它翻回来，让黑牌成双。'}))
function rules(r){
  return ['每行、每列的黑牌都要两两成对。没有黑牌也算成对。',
    r.build?'中间的牌固定了。点最右一列和最下一行的金边牌，每次翻转一张。':'有人悄悄翻了一张牌。看哪一行、哪一列的黑牌落单了。',
    '点黑牌会变白，白牌会变黑。所有行列都成对就赢，翻得越少越好。'].map(text=>({text}))
}
export function odd(cards,n){
  const rows=Array(n).fill(0),cols=rows.slice()
  cards.forEach((v,j)=>{rows[Math.floor(j/n)]^=v;cols[j%n]^=v})
  return {rows,cols}
}
function round(r){
  const {n,build,seed,flip}=r
  const history=[],cards=complete(n,seed)
  const editable=j=>!build||j%n===n-1||j>=n*(n-1)
  const optimal=build?cards.filter((v,j)=>editable(j)&&v).length:1
  if(build)cards.forEach((v,j)=>{if(editable(j))cards[j]=0})
  else cards[flip]^=1
  return {
    r,history,cards,optimal,editable,
    get counts(){return odd(cards,n)},
    get won(){return !this.counts.rows.some(Boolean)&&!this.counts.cols.some(Boolean)},
    act(act,j){
      if(this.won||act!=='flipTile'||!Number.isInteger(j)||cards[j]===undefined||!editable(j))return false
      cards[j]^=1;history.push(j)
      return true
    },
    undo(){if(history.length)cards[history.pop()]^=1},
    guide(){
      const {rows,cols}=this.counts
      const y=rows.indexOf(1),x=cols.indexOf(1)
      if(!build&&x>=0&&y>=0)return [['flipTile',y*n+x]]
      if(y>=0&&y<n-1)return [['flipTile',y*n+n-1]]
      if(x>=0&&x<n-1)return [['flipTile',(n-1)*n+x]]
      return [['flipTile',n*n-1]]
    }
  }
}
export const cards={id:'flipMagic',no:25,name:'翻牌读心术',type:'观察推理',icon:'star',art:['diamond','star','diamond'],groups:['黑白成双','找出一张','大牌阵','布置魔术'],levels,rules,round,verb:'已翻'}
