import {grid,zoomable,sentences} from './tileGame.js'
const alphabet='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ+-'
const levels=[
 ['跳过水面',3,3,'165'],['四块石头',3,3,'1650'],['往哪儿跳',4,3,'06817'],['小溪',4,3,'609718'],
 ['绕过水洼',4,3,'4a35b290'],['路口',4,3,'860971a42b'],['第一块棋盘',4,3,'7186092b53a4'],['落脚点',5,4,'1ahe36fcj8b074'],
 ['绕开缺口',5,4,'g52d470bi9cf63eh'],['四排小路',5,4,'he36fcj81a74dg529ib0'],['方形庭院',5,5,'4dohkb07e36fmj81ali925gnc'],['长廊',6,5,'5gtlpc19h480doksfbmqi73eanrj62'],
 ['三十六格',6,6,'quj62anyltxpc1eivrzmb37f4hswod08g59k'],['骑士远行',7,6,'yDqFwBsf09e1a5kxCtoj6b27mzuh4dirc38nAlgpEv'],
 ['七排方格',7,7,'a1etGBKFqd490fsHCLyj6boxMDIzm72huJwrEvAn8lg3i5kpc'],['巡游全岛',8,8,'+Luf5b1gxMWQK-RXNwh0a4evl6nCTZPVEyoFUOISYHq93kBrGAj28pzictDJsd7m']
].map(([title,w,h,code])=>{
  const r=grid(Array(h).fill(' '.repeat(w))),path=Array.from(code,c=>alphabet.indexOf(c))
  const jumps=r.all.map(j=>r.all.filter(k=>path.includes(k)&&Math.abs(r.x(j)-r.x(k))*Math.abs(r.y(j)-r.y(k))===2))
  return {...r,title,path,jumps,opening:'直走两格，拐弯一格。每块地只落一次。'}
})
function round(r){
  const history=[]
  return {history,r,optimal:r.path.length-1,
    get current(){return history.at(-1)??r.path[0]},
    get visited(){return [r.path[0],...history]},
    get options(){return r.jumps[this.current].filter(k=>!this.visited.includes(k))},
    get won(){return history.length===this.optimal},
    get failed(){return !this.won&&!this.options.length},
    act(a,j){
      if(a!=='knightStep'||!r.path.includes(j)||this.won||this.failed)return false
      if(this.visited.includes(j))return '这里已经来过了。'
      if(!this.options.includes(j))return '先横或竖走两格，再朝侧面走一格。'
      history.push(j);return true
    },
    undo(){history.pop()},
    back(){this.undo()},
    guide(){
      return history.every((j,k)=>r.path[k+1]===j)?[['knightStep',r.path[history.length+1]]]:[['sgUndo']]
    }}
}
export const tour={no:40,id:'tour',name:'骑士巡游',type:'路线规划',icon:'paw',art:['paw','cat','paw'],
  levels,groups:['跳日字','河中踏石','开阔棋盘','长途巡游'],round:r=>zoomable(round(r)),verb:'已用',unit:'步',
  rules:r=>sentences('从小猫所在的格子出发。横着跳两格再竖着跳一格，或者竖着跳两格再横着跳一格。直接点落脚的格子。',
    r.path.length<r.all.length&&'可以跳过水面，但不能落在水里。',
    '起点算来过。每格只能落一次，走遍全部'+r.path.length+'格就赢。没有路就退一步，重新选。每跳一次算一步。')}
