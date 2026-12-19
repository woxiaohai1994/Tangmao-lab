import {range,sentences} from './tileGame.js'
import {sum} from './fairGame.js'
export function assess(r,j){
  const den=(r.others.length+1)*3,num=2*(sum(r.others)+j)
  const gap=Math.abs(den*j-num)
  const nearest=r.others.every(x=>Math.abs(den*x-num)>=gap)
  return {j,target:num/den,nearest,gap,score:100-Math.ceil(gap/den)}
}
const levels=[
 ['小数和大数',[6],[3,9]],['零点',[0],[6,0]],['两位朋友',[3,4],[1,2,6]],['大数派对',[6,8],[4,6,9]],
 ['十以内',[9,5],[3,4,5,6]],['接近目标',[15,13],[6,7,8,9]],['加入自己',[12,18,20],[7,8,9,10,11]],['三位来客',[5,17,14],[5,6,7,8,9]],
 ['自由填数',[10,11]],['两位数',[40,30]],['四个数',[71,42,27]],['高高低低',[90,70,50,30]],
 ['加总',[11,55,67,90]],['再想一步',[100,88,66,41,31]],['小小差距',[8,12,16,18,24,28]],['海岛聚会',[9,22,33,46,55,64,70,81]]
].map(([title,others,options])=>({title,others,options,opening:'你也报一个数。谁离全体平均数的三分之二最近？'}))
function round(r){
  const history=[],options=r.options||range(101)
  const results=options.map(j=>assess(r,j)).filter(s=>s.nearest)
  const best=results.sort((a,b)=>a.gap-b.gap)[0]
  return {r,history,input:'',optimal:best?.score,
    get pending(){return !!this.input&&!history.length},
    get result(){return history[0]},
    get points(){return this.result?.score??0},
    get won(){return !!this.result?.nearest},
    get failed(){return history.length>0&&!this.won},
    act(a,j){
      if(history.length)return false
      if(a==='guessDigit'&&!r.options&&Number.isInteger(j)&&j>=0&&j<10){
        const next=Number(this.input+j)
        if(next>100)return '最大只能填一百。'
        this.input=String(next);return true
      }
      if(a==='guessLock'&&this.pending&&!r.options)j=Number(this.input)
      else if(a!=='guessPick'||!r.options?.includes(j))return false
      history.push(assess(r,j));return true
    },
    undo(){if(history.length)history.pop();else this.input=this.input.slice(0,-1)},
    back(){this.undo();this.input=''},
    guide(){
      if(r.options)return [['guessPick',best.j]]
      const answer=String(best.j)
      if(!answer.startsWith(this.input))return [['sgUndo']]
      return [...Array.from(answer.slice(this.input.length),d=>['guessDigit',Number(d)]),['guessLock']]
    }}
}
export const guess={no:57,id:'guess',name:'猜平均数的三分之二',type:'分享合作',icon:'math',art:['cat','math','parrot'],
  levels,round,verb:'得分',unit:'分',maximize:true,groups:['选一选','更接近','自己报数','多人聚会'],
  rules:r=>sentences('伙伴们已经写好数字。这次可以看他们的数字来练习。'+(r.options?'选一张数字牌。':'输入零到一百的整数，点确定。退一步可以删一位。'),
    '加上你的数，求所有人的平均数，再乘三分之二，这就是目标。你的数也会改变目标。',
    '你离目标最近就过关，并列也算。满分一百，每差一扣一分，不足一按一算。显示的目标会四舍五入，比较时用原数。输了可以重选。')}
