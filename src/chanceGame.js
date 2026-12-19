import {range,sentences} from './tileGame.js'

// For fixed length n every string with k heads has probability
// p^k (1-p)^(n-k). Equal histograms work for every bias in (0,1).
export function evenOdds([left,right]){
  const shape=a=>a.map(s=>s.split('1').length-1).sort().join()
  return left.length>0&&shape(left)===shape(right)
}
export function samples([a,b],percent){
  const totals=[0,0,0]
  let seed=19
  for(let t=0;t<2000;t++){
    let word=''
    for(let k=0;k<a[0].length;k++){
      seed=seed*16807%2147483647
      word+=seed/2147483647<percent/100?'1':'0'
    }
    totals[a.includes(word)?0:b.includes(word)?1:2]++
  }
  return totals
}
function challenge(r){
  const history=[]
  let misses=0
  return {r,history,optimal:r.tasks.length,
    get used(){return history.length+misses},
    get failed(){return !!history.length&&!r.tasks[history.length-1].answers.includes(history.at(-1))},
    get won(){return history.length===r.tasks.length&&!this.failed},
    get task(){return r.tasks[history.length-Number(this.failed||this.won)]},
    act(a,j){
      if(this.failed||this.won||a!=='chancePick'||!Number.isInteger(j)||j<0||j>=this.task.options.length)return false
      history.push(j);return true
    },
    undo(){history.pop()},
    back(){if(this.failed){misses++;this.undo()}},
    guide(){return [['chancePick',this.task.answers[0]]]}}
}
// An outcome is a string of heads (1) and tails (0). Unassigned
// strings are discarded as a complete batch, never reused.
const biasLevels=[
 ['一正一反','10','11 01'],['反过来','01','10 00'],['哪面更多','10','00 11 01'],['调换顺序','01','11 10 00'],
 ['三次一组','100','011 001 000'],['两次正面','101','001 010 110'],['换个位置','011','101 100 111'],['四次一组','1010','1000 1110 1100'],
 ['两种结果','001,011','100,010 010,101 110,101'],['两条路','001,110','101,111 011,100 000,100'],
 ['分两组','1100,0101','0011,1010 1000,1110 0111,0110'],['合起来看','0001,1110','0011,0101 0111,1000 0010,1100'],
 ['五次一组','10101,00100','11000,10010 11100,10000 10011,10100'],
 ['三条路径','0011,0001,1110','0110,1100,1000 1111,1010,0000 1000,1011,0110'],
 ['同样多吗','10001,10010,11100','01100,10100,10101 10110,10111,00100 01101,00111,10000'],
 ['六次抛掷','100000,101010,001111','001100,001011,110000 000100,111000,110011 001001,100100,101011']
].map(([title,left,right],i)=>{
  const a=left.split(','),options=right.split(' ').map(s=>s.split(','))
  const answers=options.flatMap((b,j)=>evenOdds([a,b])?[j]:[])
  const tasks=[{options,answers}]
  return {title,a,tasks,percent:[80,25,60,10][i%4],opening:'小猫拿上排。给小狗选一组，让双方机会总一样。'}
})
export const bias={no:77,id:'bias',name:'不公平硬币造公平结果',type:'观察推理',icon:'coin',art:['coin','dog','coin'],
  levels:biasLevels,groups:['两次','多次','分组','公平约定'],verb:'已用',unit:'次',
  round(r){
    const g=challenge(r)
    const act=g.act
    g.percent=r.percent
    g.act=function(a,j){
      if(a==='biasSet'&&[10,25,60,80].includes(j)){this.percent=j;return true}
      return act.call(this,a,j)
    }
    return g
  },
  rules:r=>sentences('硬币两面机会不一样，每次独立抛，偏向固定，两面都有可能。红点是正面，蓝圈是反面。每组抛'+r.a[0].length+'次。',
    '上排任一种顺序出现就算小猫赢。给小狗选一张牌，牌上的任一种出现就算小狗赢。其他结果整组重抛。',
    '不管正面机会是多少，两人都要一样容易赢。一次判断算一步，选错可以重试。下面的百分数能改变试验偏向，模拟次数不决定输赢。')}

const doorLevels=[
 ['看见奖品',3,1,0],['奖在旁边',3,1,1],['另一扇门',3,1,2],['换个起点',3,1,0],
 ['坚持会赢几次',3,1],['换门会赢几次',3,1],['选哪种策略',3,1],['两条路线',3,1],
 ['四扇门',4,2],['五扇门',5,3],['留三扇',4,1],['六扇门',6,2],
 ['只开一扇',5,1],['逐一排除',6,3],['七扇门',7,3],['八扇门',8,4]
].map(([title,n,opened,practice],i)=>{
  const start=i% n
  const hidden=practice==null?null:(i===3?2:practice)
  const remaining=n-1-opened,den=n*remaining
  function question(label,value,options){
    const all=[...new Set(options.concat(value))].sort((a,b)=>a-b)
    return {label,options:all,answers:[all.indexOf(value)]}
  }
  const amounts=[1,remaining,n-1,opened,n]
  const stay=question(`坚持原门，中奖机会是几分之几？分母 ${den}，选分子。`,remaining,amounts)
  const change=question(`换到另一扇未开门，分母 ${den}，选中奖分子。`,n-1,amounts)
  const compare={label:'哪种策略的中奖机会更大？',options:['坚持','换门','一样大'],answers:[1]}
  const tasks=hidden!=null?[{label:'要拿到奖品，该坚持还是换门？',options:['坚持','换门'],answers:[Number(hidden!==start)]}]:
    i===4?[stay]:i===5?[change]:i===6?[compare]:i<12?[stay,change]:[change,stay,compare]
  return {title,n,opened,start,hidden,den,remaining,tasks,opening:'先选一扇门。主持人会打开空门。'}
})
export function revealDoors(n,opened,start,prize,random=Math.random){
  const eligible=range(n).filter(k=>k!==start&&k!==prize),reveal=[]
  while(reveal.length<opened)reveal.push(...eligible.splice(Math.floor(random()*eligible.length),1))
  return reveal
}
function doorRound(r){
  const g=challenge({...r,tasks:r.tasks.map(t=>({...t}))})
  const prize=r.hidden??Math.floor(Math.random()*r.n)
  const {act,undo,guide}=g
  return Object.assign(g,{
    start:null,reveal:[],pending:false,
    act(a,j){
      if(this.start!=null)return act.call(this,a,j)
      if(a!=='chooseDoor'||!range(r.n).includes(j))return false
      this.start=j;this.pending=true
      this.reveal=revealDoors(r.n,r.opened,j,prize)
      if(r.hidden!=null)this.task.answers=[Number(j!==prize)]
      return true
    },
    undo(){
      if(this.history.length)undo.call(this)
      else{this.start=null;this.reveal=[];this.pending=false}
    },
    guide(){return this.start==null?[['chooseDoor',r.start]]:guide.call(this)}
  })
}
export const doors={no:78,id:'doors',name:'三门换奖',type:'观察推理',icon:'gift',art:['house','gift','house'],
  levels:doorLevels,groups:['看奖品','三扇门','更多门','条件概率'],round:doorRound,verb:'已用',unit:'次',
  rules:r=>sentences('奖品等可能放进'+r.n+'扇门中的一扇。小猫标记的是最先选的门。主持人知道奖在哪，随机从其余空门中打开'+r.opened+'扇，绝不会开到奖品。',
    r.hidden!=null?'练习时能看见奖品。判断该坚持还是换门。答对就过关，选错可重试。':'现在看不到奖品。比较坚持原门，和从其余没开的门里均匀随机换一扇。只看策略的中奖机会。',
    r.hidden==null&&'分母是所有等可能的情况数，选分子就是选能中奖的情况数。每次判断算一步，全部判断正确就过关，答错可重试。')}
