// The counter is 0. Each circular visit tape is a reproducible sample
// of the random arrivals, with everyone guaranteed a turn each cycle.
const visits=[
 ['点亮小灯','10'],['空房间','010'],['又见小狗','110'],['两封消息','1020'],
 ['灯还亮着','12020'],['别数两次','10120'],['先后来过','203010'],['谁发过了','100212030'],
 ['四个信号','41302203010'],['忙碌的灯房','0120241303040'],['五位访客','201021503040'],['一圈又一圈','12045303201050']
]
const levels=visits.map(([title,tape])=>({title,tape:[...tape].map(Number),n:Math.max(...tape)+1,
  opening:'让小猫收到每位伙伴的消息。现在该碰灯吗？'}))
for(const [title,n,unknown,choices] of [
 ['十人约定',10,false,[[1,8],[1,10],[1,9]]],
 ['百人灯房',100,false,[[2,99],[1,99],[1,100]]],
 ['初始未知',5,true,[[2,8],[1,4],[2,7]]],
 ['多余的光',100,true,[[2,197],[1,99],[2,199],[2,198]]]
])levels.push({title,n,unknown,choices,opening:'先约好开灯次数和目标。怎样保证不早报，也不漏报？'})

function rules(r){
  const intro=`一共${r.n}位伙伴，轮流独自进屋。每个人都会反复来，不能互相说话。灯起初${r.unknown?'可能亮，也可能灭':'是灭的'}。`
  return [intro,...(r.choices?[
    '小猫每关一次灯就数一次。其他人见灯灭就开，直到用完自己的开灯次数。',
    '每张卡是一种约定。左边是每人能开几次，右边是小猫数到几次就宣布大家都来过。',
    '要保证不管谁先来，都不会报早，而且一定能报齐。选得越少越好。'
  ]:[
    '除了小猫，每位伙伴只能开一次灯。灯亮着就等下次，开过也要等。',
    '只有小猫能关灯，关一次就记一人。灯灭着就等。',
    '点开灯、关灯或等一等。小猫数齐所有其他伙伴就赢。每次进屋算一步，越少越好。'
  ])].map(text=>({text}))
}
export function verdict(r,[cap,goal]){
  // With one sender absent, all the others can spend every signal.
  if(goal<=(r.n-2)*cap+Number(r.unknown))return 'early'
  if(goal>(r.n-1)*cap)return 'late'
  return 'safe'
}
function trial(r){
  const history=[]
  let misses=0
  return {
    r,history,optimal:1,
    get used(){return history.length+misses},
    get result(){return history.length?verdict(r,r.choices[history[0]]):null},
    get won(){return this.result==='safe'},
    get failed(){return !!this.result&&!this.won},
    act(a,n){
      if(history.length||a!=='lampRule'||!Number.isInteger(n)||!r.choices[n])return false
      history.push(n);return true
    },
    undo(){history.pop()},
    back(){if(this.failed){misses++;this.undo()}},
    guide(){return [['lampRule',r.choices.findIndex(c=>verdict(r,c)==='safe')]]}
  }
}
// Exhaust all legal delays on the same tape for the true shortest finish.
function earliest({tape,n}){
  const all=(1<<n)-2,states=new Set([0])
  for(let j=0;;j++){
    const actor=tape[j%tape.length]
    for(const bits of [...states]){
      if(!actor&&(bits&1))states.add(bits-1)
      if(actor&&!(bits&1)&&!(bits&1<<actor))states.add(bits|1|1<<actor)
    }
    if(states.has(all))return j+1
  }
}
function round(r){
  if(r.choices)return trial(r)
  const initial={lit:false,sent:0,count:0},history=[]
  return {
    r,history,optimal:earliest(r),
    get state(){return history.at(-1)??initial},
    get who(){return r.tape[history.length%r.tape.length]},
    get sent(){return !!(this.state.sent&1<<this.who)},
    get won(){return this.state.count===r.n-1},
    get failed(){return !!this.state.error},
    act(a,n){
      if(this.failed||this.won||a!=='lampMove'||![0,1,2].includes(n))return false
      const s={...this.state,actor:this.who,move:n}
      if(n===1){
        if(!this.who)s.error='小猫负责关灯计数，不能开灯。'
        else if(this.sent)s.error='已经发过了，再发就会重复计数。'
        else if(s.lit)s.error='灯还亮着，先等小猫来收消息。'
        else{s.lit=true;s.sent|=1<<this.who}
      }else if(n===2){
        if(this.who)s.error='只有小猫能收消息。'
        else if(!s.lit)s.error='灯是灭的，还没有消息可收。'
        else{s.lit=false;s.count++}
      }
      history.push(s)
      return true
    },
    undo(){history.pop()},
    back(){this.undo()},
    guide(){return [['lampMove',this.who?Number(!this.sent&&!this.state.lit):this.state.lit?2:0]]}
  }
}
export const lamp={id:'signalLamp',no:28,name:'一盏灯传消息',icon:'star',art:['cat','star','dog'],type:'语言逻辑',
  levels,rules,round,verb:'已用',unit:'步',groups:['收发消息','重复来访','多人合作','设计约定']}
