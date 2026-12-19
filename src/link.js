// Row-major cell numbers are used for selections. Paths use [column, row]
// centres, with a single free ring outside the board for going around edges.
// Any route through free cells is allowed: turns are unlimited, so the path
// is simply the shortest open route, with straight runs merged into corners.
const legacyPictures = [
  'dog','berry','duck','bunny','fish','cat','leaf','ball',
  'corn','bow','fox','shell','carrot','cookie','water','bee'
]

const legacyLevels = [
  [4,3,3], [4,3,4], [4,3,5],
  [4,4,5], [4,4,6],
  [5,4,6], [5,4,7], [5,4,8],
  [6,4,8], [6,4,9], [6,4,10],
  [6,5,10], [6,5,11], [6,5,12],
  [6,6,12], [7,6,13], [7,6,14],
  [8,6,14], [8,6,15], [8,6,16]
].map(([cols,rows,kinds],i)=>({level:i+1,cols,rows,kinds}))

const pictures = [
  'dog','cat','bunny','fox','parrot','penguin',
  'berry','fish','corn','carrot','cookie','apple',
  'leaf','yarn','wood','shell','water','seed',
  'duck','ball','bow','bee','frisbee','scarf','flower','cape',
  'clam','crab','moonShell','razor','kingRazor','octopus',
  'salad','soup','rice','cake','noodles','royal','bento',
  'garden','math','map','shop','paw','star','heart','coin',
  'house','gift','bag','basket','bubbles','shovel',
  'kitchen','bed','outside','robot','dogCan'
]

// Each size spans several stages. Later stages of the same size favour
// longer, more winding connections. A picture has exactly one partner.
export const linkLevels = [
  [6,5,3], [6,6,3], [7,6,2], [8,6,3], [8,7,3], [8,8,2],
  [9,8,3], [10,8,3], [11,8,3], [12,8,3], [12,9,2]
].flatMap(([cols,rows,count])=>Array.from({length:count},()=>({cols,rows,kinds:cols*rows/2})))
  .map((spec,i)=>({level:i+1,...spec}))

export function linkPath({cols,rows,tiles}, a, b) {
  if (!Number.isInteger(a) || !Number.isInteger(b) || a===b ||
      a<0 || b<0 || a>=tiles.length || b>=tiles.length ||
      tiles[a]==null || tiles[a]!==tiles[b]) return null
  const start = [a%cols, Math.floor(a/cols)]
  const end = [b%cols, Math.floor(b/cols)]
  const [sx,sy] = start, [tx,ty] = end
  const width=cols+2, height=rows+2, total=width*height
  const key=(x,y)=>(y+1)*width+(x+1)
  const startKey=key(sx,sy), goalKey=key(tx,ty)
  const free=(x,y)=>x<0 || x>=cols || y<0 || y>=rows || tiles[y*cols+x]==null
  const steps=[[0,-1],[1,0],[0,1],[-1,0]]
  // Breadth-first search for the shortest route through free cells (plus the
  // outer ring). Turns are unlimited, so every reachable pair can be cleared.
  const dist=new Int16Array(total).fill(-1)
  const queue=new Int32Array(total)
  let head=0,tail=0
  dist[startKey]=0
  queue[tail++]=startKey
  while(head<tail) {
    const current=queue[head++]
    const x=current%width-1, y=Math.floor(current/width)-1
    for(const [dx,dy] of steps) {
      const u=x+dx, v=y+dy
      if(u<-1 || u>cols || v<-1 || v>rows) continue
      const next=key(u,v)
      if(dist[next]!==-1) continue
      if(next!==goalKey && !free(u,v)) continue
      dist[next]=dist[current]+1
      queue[tail++]=next
    }
  }
  if(dist[goalKey]===-1) return null
  // Among shortest routes, prefer the one with the fewest bends so the drawn
  // line stays tidy. DP follows the distance layers from the start.
  const INF=1<<30
  const best=new Int32Array(total*4).fill(INF)
  const prev=new Int32Array(total*4).fill(-1)
  for(let d=0; d<4; d++) {
    const u=sx+steps[d][0], v=sy+steps[d][1]
    if(u<-1 || u>cols || v<-1 || v>rows) continue
    const next=key(u,v)
    if(dist[next]!==1) continue
    best[next*4+d]=0
    prev[next*4+d]=-2
  }
  const targetDist=dist[goalKey]
  for(let k=1; k<targetDist; k++) {
    for(let at=0; at<total; at++) {
      if(dist[at]!==k) continue
      const x=at%width-1, y=Math.floor(at/width)-1
      for(let d=0; d<4; d++) {
        const turns=best[at*4+d]
        if(turns===INF) continue
        for(let nd=0; nd<4; nd++) {
          const u=x+steps[nd][0], v=y+steps[nd][1]
          if(u<-1 || u>cols || v<-1 || v>rows) continue
          const next=key(u,v)
          if(dist[next]!==k+1) continue
          const slot=next*4+nd
          const cost=turns+(d===nd?0:1)
          if(cost<best[slot]) {
            best[slot]=cost
            prev[slot]=at*4+d
          }
        }
      }
    }
  }
  let dir=-1, fewest=INF
  for(let d=0; d<4; d++) {
    if(best[goalKey*4+d]<fewest) {
      fewest=best[goalKey*4+d]
      dir=d
    }
  }
  if(dir===-1) return null
  // Walk back from the goal, then drop every cell in the middle of a straight run.
  const cells=[]
  for(let state=goalKey*4+dir; ; state=prev[state]) {
    const at=Math.floor(state/4)
    cells.push([at%width-1,Math.floor(at/width)-1])
    if(at===startKey) break
    if(prev[state]===-2) {
      cells.push([sx,sy])
      break
    }
  }
  cells.reverse()
  const path=[cells[0]]
  for(let i=1; i<cells.length-1; i++) {
    const [x,y]=cells[i-1], [u,v]=cells[i], [p,q]=cells[i+1]
    if((u-x)*(q-v)!==(v-y)*(p-u)) path.push(cells[i])
  }
  path.push(cells.at(-1))
  return path
}

export function removePair(board,a,b) {
  const path=linkPath(board,a,b)
  if (path) board.tiles[a]=board.tiles[b]=null
  return path
}

export const isCleared = board=>board.tiles.every(tile=>tile==null)
export const isStuck = board=>!isCleared(board) && !findPair(board)

// Partial saves can have holes or even be stuck. Reject impossible tile
// counts, but leave the shuffle button available to rescue a blocked save.
function validLayout(board,legacy) {
  if (!board || Array.isArray(board) || !Number.isInteger(board.level)) return false
  const spec=(legacy ? legacyLevels : linkLevels)[board.level-1]
  if (!spec || board.cols!==spec.cols || board.rows!==spec.rows ||
      !Array.isArray(board.tiles) || board.tiles.length!==spec.cols*spec.rows) return false
  const counts=new Map()
  for (const tile of board.tiles) {
    if (tile===null) continue
    const id=(legacy ? legacyPictures : pictures).indexOf(tile)
    if (id===-1 || (legacy && id>=spec.kinds)) return false
    const n=(counts.get(tile)||0)+1
    // The original deck cycled through the stage's prefix of 16 pictures.
    const limit=legacy ? 2*Math.ceil((board.tiles.length/2-id)/spec.kinds) : 2
    if (n>limit) return false
    counts.set(tile,n)
  }
  return counts.size>0 && [...counts.values()].every(n=>n%2===0)
}
export const validBoard=board=>validLayout(board,false)
export const validLegacyBoard=board=>validLayout(board,true)

function mix(list,rng) {
  for (let i=list.length-1; i>0; i--) {
    const j=Math.min(i,Math.floor(rng()*(i+1)))
    const temp=list[j]
    list[j]=list[i]
    list[i]=temp
  }
  return list
}

function occupied(board) {
  const cells=[]
  board.tiles.forEach((tile,i)=>{ if (tile!=null) cells.push(i) })
  return cells
}

function scan(board,cells) {
  for (let i=0; i<cells.length; i++) {
    const a=cells[i]
    for (let j=i+1; j<cells.length; j++) {
      const b=cells[j]
      if (board.tiles[a]===board.tiles[b] && linkPath(board,a,b)) return [a,b]
    }
  }
  return null
}

// Hints follow the known solution while possible. This is only a cache:
// restored boards and players who choose a different order can always scan.
const solutions = new WeakMap()
export function findPair(board) {
  const planned=solutions.get(board)
  if (planned) for (const [a,b] of planned) {
    if (board.tiles[a]!=null && linkPath(board,a,b)) return [a,b]
  }
  return scan(board,occupied(board))
}

// Walk unordered pairs in random cyclic order. Sample several legal moves
// to avoid simply filling one row at a time. If no distant pair works, the
// top tiles of any two columns always connect around the outer border. A
// single column always has a straight move between consecutive tiles.
function chooseCells(mask,rng,easy) {
  const cells=mix(occupied(mask),rng)
  const {cols,level=1}=mask
  const target=3+level/4
  const samples=2+Math.ceil(level*.6)
  let adjacent=null,best=null,bestScore=-Infinity,seen=0
  for(let gap=1;gap<=cells.length/2;gap++){
    const limit=gap*2===cells.length ? gap : cells.length
    for(let i=0;i<limit;i++){
      const a=cells[i],b=cells[(i+gap)%cells.length]
      const dx=Math.abs(a%cols-b%cols),dy=Math.abs(Math.floor(a/cols)-Math.floor(b/cols))
      if(dx+dy===1){
        if(easy)return [a,b]
        adjacent??=[a,b]
        continue
      }
      const path=linkPath(mask,a,b)
      if(!path)continue
      const bends=path.length-2
      const score=Math.min(dx+dy,target)/target + (dx&&dy ? 1 : 0) + bends*(level-6)/32
      if(score>bestScore){
        bestScore=score
        best=[a,b]
      }
      if(!easy && ++seen>=samples)return best
    }
  }
  return best||adjacent
}

// Plan a legal clearing sequence on the occupied shape before dealing faces.
// With one pair per picture, choosing any other legal match early can only
// clear more space for the remaining moves. No retries or hidden reshuffle.
function deal(shape,pairs,rng) {
  const board={...shape,tiles:Array(shape.tiles.length).fill(null)}
  const mask={...shape,tiles:shape.tiles.map(t=>t==null?null:true)}
  const plan=[]
  mix(pairs,rng)
  const warmup=board.level<=3 ? 2 : board.level<=9 ? 1 : 0
  for(const picture of pairs){
    const [a,b]=chooseCells(mask,rng,plan.length<warmup)
    plan.push([a,b])
    mask.tiles[a]=mask.tiles[b]=null
    board.tiles[a]=board.tiles[b]=picture
  }
  // A shuffle should change the layout whenever two different pictures remain.
  if (board.tiles.every((v,i)=>v===shape.tiles[i])) {
    const other=pairs.findIndex(t=>t!==pairs[0])
    if (other!==-1) {
      for (const i of plan[0]) board.tiles[i]=pairs[other]
      for (const i of plan[other]) board.tiles[i]=pairs[0]
    }
  }
  solutions.set(board,plan)
  return board
}

export function createBoard(level=1,rng=Math.random) {
  const spec=linkLevels[Number(level)-1]
  if (!spec) throw new RangeError('关卡应在 1 到 '+linkLevels.length+' 之间')
  const {cols,rows,kinds}=spec
  const pairs=mix([...pictures],rng).slice(0,kinds)
  return deal({level:spec.level,cols,rows,tiles:Array(cols*rows).fill(true)},pairs,rng)
}

export function shuffleBoard(board,rng=Math.random) {
  const unmatched=new Set(),pairs=[]
  for (const tile of board.tiles) {
    if (tile==null) continue
    if (unmatched.delete(tile)) pairs.push(tile)
    else unmatched.add(tile)
  }
  if (unmatched.size) throw new RangeError('图案必须成对')
  return deal(board,pairs,rng)
}
