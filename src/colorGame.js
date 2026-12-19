import {grid,range,sentences} from './tileGame.js'
export const colors=['红点','蓝纹','黄格','绿斜','紫环']
const mapLevels=[
 ['做邻居','AAb/AAb',2],['三块田','AAbb/Accc',3],['只碰角','Aabb/ccdd',2],['转个弯','Aabb/ccbd/ccdd',3],
 ['小路口','AAAbb/ccdbb/ccdee',3],['小花园','aaBBc/adddc/eeffc',4],['长岸','aaabcc/addbec/ffggee',3],['环形岛','aaabb/acddb/aceeb/afffb',3],
 ['一条河','aabbcc/adddec/ffghee/ffghii',3],['角落','aabbbc/addbec/ffggee/fhhiii',3],['海边花田','aaabbcc/adddeec/ffgghee/fiijjjj',3],
 ['桥头','aabbbcc/addbeec/ffgghii/fjjjhkk',4],['果树园','aabbbccc/addbfeec/gddffehh/ggijjkkh',4],
 ['绕海湾','aaabbccc/adebbffc/gdeeeffh/ggiiijhh/gkkkljjj',4],['狭窄边界','aaabccddd/aeebbcffd/gghhiijjj/kghhiiill/kkmmnnnll',4],
 ['岛上地图','aabbbccdd/aeebfcgdd/heeffggii/hjjkklmmi/nnjokllmp',4]
].map(([title,art,n],index)=>{
  const f=grid(art.split('/')),cells=art.replaceAll('/',''),region=[...cells.toLowerCase()]
  const regions=[...new Set(region)]
  const adjacent=regions.map(()=>new Set())
  const codes=region.map(c=>regions.indexOf(c))
  for(const j of f.all)for(const k of f.near[j])if(codes[j]!==codes[k])adjacent[codes[j]].add(codes[k])
  const values=regions.map((c,j)=>cells.includes(c.toUpperCase())?j%n:-1)
  if(index===0)values[0]=0
  return {...f,title,n,codes,adjacent,values,opening:'先选花纹，再点地区。共用一条边就要不同。'}
})
export function colorPlan(r,cells){
  let next=-1,options
  for(let j=0;j<cells.length;j++)if(cells[j]<0){
    const valid=range(r.n).filter(c=>![...r.adjacent[j]].some(k=>cells[k]===c))
    if(!valid.length)return null
    if(!options||valid.length<options.length){next=j;options=valid}
  }
  if(!options)return []
  for(const c of options){
    const copy=cells.slice();copy[next]=c
    const rest=colorPlan(r,copy)
    if(rest)return [[next,c],...rest]
  }
  return null
}
function paintRound(r){
  const cells=r.values.slice(),history=[]
  return {r,cells,history,brush:null,optimal:cells.filter(v=>v<0).length,
    get won(){return !cells.includes(-1)},
    get pending(){return this.brush!=null},
    act(a,j){
      if(this.won)return false
      if(a==='pickBrush'&&range(r.n).includes(j)){this.brush=this.brush===j?null:j;return true}
      if(a!=='regionCell'||!r.all.includes(j))return false
      const k=r.codes[j]
      if(r.values[k]>=0)return '这块地已经固定。'
      if(!this.pending&&cells[k]<0)return '先选一个花纹。'
      const c=this.brush??-1
      if(c===cells[k])return false
      if(c>=0&&[...r.adjacent[k]].some(i=>cells[i]===c))return '共边的地区不能用一样的花纹。'
      history.push([k,cells[k]]);cells[k]=c;this.brush=null;return true
    },
    undo(){
      if(this.pending)this.brush=null
      else if(history.length){const [j,n]=history.pop();cells[j]=n}
    },
    guide(){
      const plan=colorPlan(r,cells)
      if(!plan)return [['sgUndo']]
      const [j,c]=plan[0]
      return [...(this.brush===c?[]:[['pickBrush',c]]),['regionCell',r.codes.indexOf(j)]]
    }}
}
export const coloring={no:79,id:'coloring',name:'地图着色',type:'图形空间',icon:'flower',art:['flower','house','seed'],
  levels:mapLevels,groups:['做邻居','小花园','边界','大地图'],round:paintRound,verb:'已用',unit:'步',
  rules:r=>sentences('用'+r.n+'种花纹填满地图。粗线隔开不同地区。共用一条边的地区花纹要不同，只碰到角可以一样。',
    '先选花纹再点地区，点原花纹取消。没选花纹时点已填的地区可擦掉。写着固定的不能改。',
    '填、改、擦都算一步。全图填好就赢。')}

const floodLevels=[
 ['海水涨了','001/001'],['小海湾','011/001'],['两片浅滩','012/012'],['拐弯','010/112/220'],
 ['潮池','0012/2110/1220'],['两条路','0102/1120/2211'],['沙洲','01220/21201/00112'],['珊瑚滩','01232/21031/10213'],
 ['灯塔脚下','00312/12033/32102/21300'],['涌浪','012312/123020/312330/020121'],['绕过岬角','002132/220113/033201/221302'],
 ['潮汐','0132301/2230123/1303320/3021013'],['小岛群','0102412/1443203/0201342/3014120'],
 ['岔路','01234120/30323412/02344103/14020342/32102014'],['深海','012232401/324011323/423340102/041023142/204323103'],
 ['满岛同色','014230142/243011301/102344203/430210014/304143201']
].map(([title,code])=>{
  const r=grid(code.split('/')),start=Array.from(code.replaceAll('/',''),Number)
  return {...r,title,start,n:Math.max(...start)+1,opening:'选花纹，改变左上角相连的一片，直到全图一样。'}
})
export function flooded(r,cells){
  const region=new Set([0])
  for(const j of region)for(const k of r.near[j])if(cells[k]===cells[0])region.add(k)
  return region
}
export function shortestFlood(r,start){
  const queue=[{cells:start,path:[]}],seen=new Set([start.join('')])
  for(const {cells,path} of queue){
    const area=flooded(r,cells)
    if(area.size===r.all.length)return path
    // An optimal path never needs a step that absorbs no new cell.
    const options=new Set()
    for(const j of area)for(const k of r.near[j])if(!area.has(k))options.add(cells[k])
    for(const color of options){
      const next=cells.map((v,j)=>area.has(j)?color:v),key=next.join('')
      if(!seen.has(key)){seen.add(key);queue.push({cells:next,path:path.concat(color)})}
    }
  }
}
function floodRound(r){
  const history=[],path=shortestFlood(r,r.start)
  return {r,history,optimal:path.length,
    get cells(){return history.at(-1)??r.start},
    get won(){return this.cells.every(n=>n===this.cells[0])},
    act(a,j){
      if(this.won||a!=='flowColor'||!range(r.n).includes(j)||this.cells[0]===j)return false
      const area=flooded(r,this.cells)
      history.push(this.cells.map((v,k)=>area.has(k)?j:v));return true
    },
    undo(){history.pop()},
    guide(){return [['flowColor',(history.length?shortestFlood(r,this.cells):path)[0]]]}}
}
export const flood={no:80,id:'flood',name:'最少步染色',type:'路线规划',icon:'water',art:['water','flower','water'],
  levels:floodLevels,groups:['潮水','三色海湾','四片海域','五彩群岛'],round:floodRound,verb:'已用',unit:'步',
  rules:()=>sentences('从左上角开始，横竖连在一起的同花纹格子是一片。点一个不同花纹，让这一片一起改变，接上旁边同花纹的格子。斜角不算。',
    '每次换花纹算一步，即使没有接到新格子也计。全图一样就过关，步数越少越好。')}
