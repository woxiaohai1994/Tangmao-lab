import {range,sentences} from './tileGame.js'
const levels=[
 ['开一下',2,1],['再翻一次',2,2],['第三轮',3,3],['四扇门',4,4],
 ['跳着开',6,2],['再跳一格',6,3],['八扇门',8,4],['九扇门',9,9],
 ['十扇门',10,10],['十二扇门',12,12],['找出例外',16,16],['五排柜子',25,25],
 ['再来一排',36,36],['四十九扇',49,49],['八排柜子',64,64],['百扇柜门',100,100]
].map(([title,n,turns])=>{
  const doors=range(n).map(k=>k+1)
  const times=doors.map(j=>range(turns).map(k=>k+1).filter(k=>j%k===0))
  const solution=doors.filter(j=>times[j-1].length%2)
  return {title,n,turns,doors,times,solution,opening:`门都关着。翻完 ${turns} 轮，选出开着的门。`}
})
function round(r){
  const history=[],on=new Set(),pages=Math.ceil(r.n/20)
  function flip(j){if(!on.delete(j))on.add(j)}
  return {r,history,on,optimal:r.solution.length+1,page:0,pages,look:false,inspect:null,
    get done(){return history.at(-1)===0},
    get won(){return this.done&&r.doors.every(j=>on.has(j)===r.solution.includes(j))},
    get failed(){return this.done&&!this.won},
    act(a,j){
      if(this.done)return false
      if(a==='lockerPage'&&Number.isInteger(j)&&j>=0&&j<pages){this.page=j;return true}
      if(a==='lockerLook'){this.look=!this.look;this.inspect=null;return true}
      if(a==='lockerCheck'){history.push(0);this.look=false;this.inspect=null;return true}
      if(a!=='lockerPick'||!r.doors.includes(j))return false
      if(this.look){this.inspect=j;return true}
      history.push(j);flip(j);return true
    },
    undo(){const k=history.pop();if(k){flip(k);this.page=Math.floor((k-1)/20)}},
    back(){this.undo()},
    guide(){
      const j=r.doors.find(j=>on.has(j)!==r.solution.includes(j))
      if(!j)return [['lockerCheck']]
      const p=Math.floor((j-1)/20)
      return [...(this.look?[['lockerLook']]:[]),...(this.page===p?[]:[['lockerPage',p]]),['lockerPick',j]]
    }}
}
export const locker={no:73,id:'locker',name:'百扇柜门',icon:'house',art:['house','gift','house'],type:'观察推理',
  levels,groups:['开和关','跳着翻','谁还开着','百扇门'],round,verb:'已用',unit:'步',
  rules:r=>sentences('一共'+r.n+'扇门，起初全关。第一轮每扇都翻，第二轮翻二、四、六这些双号门，第几轮就翻编号是几的倍数的门。关的打开，开的关上。',
    '只做前'+r.turns+'轮。点选最后开着的门，再点取消。选齐后点检查。选门或检查各算一步，错了可以改。',
    '想看一扇门怎么翻，点看记录，再点门。点回到选门继续。'+(r.n>20?'可以换页，选过的门会保留。':''))}
