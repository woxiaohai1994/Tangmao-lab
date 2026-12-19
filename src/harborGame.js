// Each boat occupies a fixed lane. Its only changing coordinate is the
// leftmost column (horizontal) or top row (vertical).
export function slips({pieces,size},state){
  const board=Array(size*size).fill(-1)
  const positions=pieces.map(({vertical,lane,length},j)=>{
    const stride=vertical?size:1
    const first=(vertical?lane:lane*size)+Number(state[j])*stride
    for(let n=0;n<length;n++)board[first+n*stride]=j
    return {first,stride}
  })
  const moves=[]
  for(let j=0;j<pieces.length;j++){
    const {first,stride}=positions[j],{length}=pieces[j],start=Number(state[j])
    for(let k=start-1;k>=0&&board[first+(k-start)*stride]<0;k--)moves.push([j,k])
    for(let k=start+1;k+length<=size&&board[first+(k-start+length-1)*stride]<0;k++)moves.push([j,k])
  }
  return moves
}
const moved=(s,j,k)=>s.slice(0,j)+k+s.slice(j+1)
export function shortest(r,start){
  const queue=[start],prev=new Map([[start,null]])
  for(let state of queue){
    if(Number(state[0])+r.pieces[0].length===r.size){
      const path=[]
      while(prev.get(state)){
        const {before,j,k}=prev.get(state)
        path.push([before,j,k])
        state=before
      }
      return path.reverse()
    }
    for(const [j,k] of slips(r,state)){
      const s=moved(state,j,k)
      if(prev.has(s))continue
      prev.set(s,{before:state,j,k})
      queue.push(s)
    }
  }
}
export function harborLevel(title,grid,slack){
  const size=grid.length,letters=[...new Set(grid.join('').replaceAll('.',''))].sort()
  let start=''
  const pieces=letters.map(letter=>{
    const cells=[...grid.join('')].flatMap((v,j)=>v===letter?[j]:[])
    const x=cells[0]%size,y=Math.floor(cells[0]/size),vertical=cells[1]-cells[0]===size
    start+=vertical?y:x
    return {vertical,lane:vertical?x:y,length:cells.length}
  })
  return {title,grid,size,start,pieces,slack,opening:'把红船送到右边的旗子。哪条船挡住了它？'}
}

const levels=[
  ['让一让','..B. AAB. .... ....'],
  ['腾出船道','.DD. AAC. ..C. ..BB'],
  ['左右滑行','.BBC AA.C ..EE ..DD'],
  ['绕一圈','...B AA.B D... DCCC'],
  ['五格船坞','CCC.D .FFFD AA.IG .EEIG .BBHH'],
  ['泊位告急','CII.E C.BBE AA.HF .G.HF .GDDD'],
  ['先动哪条','.BHGG .BH.F AA..F E.DCC E.D..'],
  ['靠岸再走','DDFFC .HH.C AAB.. .EB.. .EGGG'],
  ['大船进港','NN.JJ. MMB.I. AABHI. FF.H.E KCCGGE KDD.LL'],
  ['中间通道','.FGGD. .F..DC AA.E.C B.KEII B.KJ.L .HHJ.L'],
  ['海湾转运','KKGJJM ..GCCM AAG.I. EDFFIL ED...L BB.HH.'],
  ['互相挡住','.EIIL. .EKFL. AAKF.B HHGG.B D.JJC. D...C.'],
  ['清晨起航','.IIIJK CCF.JK AAF... LBB... LGGHE. DDDHE.',6],
  ['借个船位','JJJEE. .CC.GG AAL..H K.LDDH KBB.FH ..IIF.',4],
  ['繁忙港口','DDDM.E HHFM.E AAF..K JCC..K J..GBB .LLGII',3],
  ['最后航道','KKKGG. .CCDDB AA.M.B LLHMEE I.HFFF I.JJ..',2]
].map(([title,grid,slack])=>harborLevel(title,grid.split(' '),slack))
function rules(r){
  const lines=['让红船的船头碰到右边出口的旗子。','点一条船，再点箭头，把它滑到那里。',
    '横船只能左右滑，竖船只能上下滑，不能穿过别的船。','同一次直线滑动只算一步。']
  if(r.slack!==undefined)lines.push('这次最多走'+round(r).limit+'步。')
  return lines.map(text=>({text}))
}
function round(r){
  const history=[],cache=new Map()
  function route(state){
    if(!cache.has(state)){
      const moves=shortest(r,state)
      moves.forEach(([s,j,k],t)=>cache.set(s,{steps:moves.length-t,input:[['boat',j],['slide',k]]}))
    }
    return cache.get(state)
  }
  const optimal=route(r.start).steps,limit=r.slack===undefined?0:optimal+r.slack
  return {
    history,r,optimal,limit,selected:null,
    get state(){return history.at(-1)??r.start},
    get pending(){return this.selected!==null},
    get won(){return +this.state[0]===r.size-2},
    get failed(){return !!limit&&!this.won&&history.length>=limit},
    get late(){return !!limit&&!this.won&&history.length+route(this.state).steps>limit},
    get options(){return slips(r,this.state).filter(([j])=>j===this.selected).map(([,k])=>k)},
    guide(){return route(this.state).input},
    act(act,n){
      if(this.failed||this.won)return false
      if(act==='rewind'&&this.late){this.back();return true}
      if(!Number.isInteger(n)||n<0)return false
      if(act==='boat'&&r.pieces[n]){
        this.selected=this.selected===n?null:n
        if(this.pending&&!this.options.length)return '这条船暂时动不了，先挪旁边的船吧。'
        return true
      }
      if(act!=='slide'||!this.options.includes(n))return false
      history.push(moved(this.state,this.selected,n))
      this.selected=null
      return true
    },
    undo(){if(this.pending)this.selected=null;else history.pop()},
    back(){
      this.selected=null
      while(history.length&&this.late)history.pop()
    }
  }
}
export const harbor={id:'harborSlide',no:9,name:'滑块开路',icon:'ship',art:['ship'],type:'路线规划',levels,
  groups:['红船出港','小小码头','六格海湾','限步出海'],verb:'已走',unit:'步',rules,round}
