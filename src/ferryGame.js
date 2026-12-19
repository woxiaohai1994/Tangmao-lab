const people=['dog','cat','parrot','fox','bunny','penguin','sheep','wolf']
const times=[
  ['一起走',[1,3]],['谁送灯',[1,2,4]],['快和慢',[1,4,6]],['四位伙伴',[1,2,3,4]],
  ['慢慢走',[1,3,4,5]],['结伴走',[1,2,6,8]],['灯快灭了',[1,2,4,7],2,16],['十七分钟',[1,2,5,10],2,17],
  ['再来一位',[1,2,3,6,9]],['星星桥',[1,3,6,9,12],2,32],['三人桥',[1,3,5,7,8],3],['六位伙伴',[1,2,4,6,9,13],3,24],
  ['急送灯',[1,2,5,8,9,12],2,35],['七位伙伴',[1,3,4,9,11,15,18],3,36],['月亮桥',[1,2,4,5,8,11,13,17],3,39],['最后一盏',[1,3,4,6,8,12,15,19],2,66]
]
const family=[
  ['两个孩子',0,2],['轮流划船',0,3],['大人来了',1,2],['三人小船',1,3,3],
  ['两位大人',2,2],['一家五口',2,3],['三位大人',3,2],['一家出游',3,3,3],
  ['大船出发',4,2,4],['小船返程',3,3,3,1],['只能回一座',4,3,4,1],['往返不同',5,2,4,2],
  ['轮流接力',4,3,2,2,2],['三座快船',5,3,3,1,2],['满载而归',6,2,4,1,0],['最后一船',6,3,3,1,0]
]
const flock=[
  ['第一次飞',2,1],['成双成对',2,2],['多一只鸟',3,1],['三鸟两猫',3,2],
  ['三鸟三猫',3,3],['换条船',3,3,3],['四鸟两猫',4,2],['四鸟三猫',4,3],
  ['四对伙伴',4,4,3],['五鸟三猫',5,3,3,1],['四鸟四猫',4,4,3,2],['五对伙伴',5,5,4,2],
  ['留谁划船',4,3,2,2,2],['分批送达',5,4,2,2,2],['窄窄河湾',5,4,3,1,0],['十位伙伴',5,5,3,2,0]
]
const route='路线规划'
const bridgeLevels=times.map(([title,minutes,cap=2,limit=0])=>({
  title,kind:'bridge',minutes,cap,backCap:cap,limit,icons:people.slice(0,minutes.length),
  opening:minutes.length===2?'点伙伴，一起带灯过桥吧！':`桥上最多${cap}位，谁先带灯过去？`
}))
function fleet(rows,kind){
  const kids=kind==='family'
  return rows.map(([title,a,b,cap=2,backCap=cap,slack])=>({
    title,kind,cap,backCap,slack,
    icons:[...Array(a).fill(kids?'dog':'parrot'),...Array(b).fill('cat')],
    opening:kids&&!a?'点小猫上船，一起去右岸吧！':kids?'大人占两座，孩子占一座。谁先过河？':'两边都要安全。哪几位先过河？'
  }))
}
const bits=(mask,n)=>Array.from({length:n},(_,j)=>j).filter(j=>mask&(1<<j))
const size=mask=>{let n=0;for(;mask;mask&=mask-1)n++;return n}
const bitset=(r,icon)=>r.icons.reduce((mask,id,j)=>id===icon?mask|1<<j:mask,0)
export function unsafeShore(r,mask){
  if(r.kind!=='flock')return ''
  const birds=bitset(r,'parrot'),cats=bitset(r,'cat')
  for(const [side,group] of [['左岸',~mask],['右岸',mask]]){
    const n=size(group&birds)
    if(n&&n<size(group&cats))return side
  }
  return ''
}
const weight=(r,load)=>size(load)+(r.kind==='family'?size(load&bitset(r,'dog')):0)
const cost=(r,load)=>r.minutes?Math.max(...bits(load,r.icons.length).map(j=>r.minutes[j])):1

// Compute distances to the goal by reversing trips. A return trip can have
// a different capacity, so the reverse walk uses the original departure side.
function routes(r){
  const n=r.icons.length,side=1<<n,all=side-1,goal=all|side
  const distance=new Map([[goal,0]]),move=new Map(),buckets=[[goal]]
  const loads=[]
  for(let mask=1;mask<=all;mask++){
    const seats=weight(r,mask)
    if(seats<=r.cap)loads.push({mask,seats,time:cost(r,mask)})
  }
  for(let d=0;d<buckets.length;d++){
    for(const key of buckets[d]||[]){
      if(distance.get(key)!==d)continue
      const group=(key&side)?key&all:~key&all
      for(const {mask,seats,time} of loads){
        if((group&mask)!==mask||(!(key&side)&&seats>r.backCap))continue
        const prev=key^side^mask,next=d+time
        if(distance.get(prev)<=next||unsafeShore(r,prev))continue
        distance.set(prev,next)
        move.set(prev,mask)
        ;(buckets[next]??=[]).push(prev)
      }
    }
  }
  return {distance,move,side,all}
}

function round(r){
  const {distance,move,side,all}=routes(r),optimal=distance.get(0)
  const history=[],limit=r.slack===undefined?r.limit||0:optimal+r.slack
  return {
    r,history,optimal,limit,load:0,
    get key(){return history.at(-1)?.key??0},
    get right(){return this.key&all},
    get returning(){return !!(this.key&side)},
    get pending(){return !!this.load},
    get used(){return history.at(-1)?.used??0},
    get cap(){return this.returning?r.backCap:r.cap},
    get seats(){return weight(r,this.load)},
    get duration(){return this.load?cost(r,this.load):0},
    get won(){return this.right===all&&(!limit||this.used<=limit)},
    get failed(){return !this.won&&(!distance.has(this.key)||!!limit&&this.used>=limit)},
    get late(){return !!limit&&this.used+distance.get(this.key)>limit},
    get error(){return unsafeShore(r,this.right^this.load)},
    guide(){return move.get(this.key)},
    act(act,j){
      if(this.won||this.failed)return false
      if(act==='rewind'&&this.late){this.back();return true}
      if(act==='board'){
        if(!Number.isInteger(j)||j<0||j>=r.icons.length||!!(this.right&1<<j)!==this.returning)return false
        const load=this.load^1<<j
        if(weight(r,load)>this.cap)return '座位不够，先点一下选中的伙伴。'
        this.load=load
        return true
      }
      if(act!=='depart'||!this.load)return false
      if(this.error)return this.error+'的猫比鸟多，换个坐法吧！'
      history.push({key:this.key^side^this.load,used:this.used+this.duration,load:this.load})
      this.load=0
      return true
    },
    undo(){if(this.load)this.load=0;else history.pop()},
    back(){
      this.load=0
      while(history.length&&(this.failed||this.late))history.pop()
    }
  }
}
function rules(r){
  const bridge=r.kind==='bridge'
  const lines=bridge?[
    '把伙伴都送到右岸。点选伙伴，再点过桥。',
    `每趟必须带灯，最多${r.cap}人，回来也要时间。`,
    '头像下是过桥要用的分钟数。同走按最慢的算。'
  ]:[
    '点伙伴上船，再点开船，把大家都送到右岸。',
    r.kind==='family'?'大狗占两座，小猫占一座。':'两岸只要有鸟，猫就不能比鸟多。',
    `去程有${r.cap}座，回程有${r.backCap}座，船上至少一位。`
  ]
  const limit=r.slack===undefined?r.limit:round(r).limit
  if(limit)lines.push(`要在${limit}${bridge?'分钟':'趟'}内送到，超过就得退回去。`)
  return lines.map(text=>({text}))
}
export const bridge={no:3,id:'lantern',name:'提灯过桥',icon:'moon',art:['bunny','moon','dog'],type:route,
  groups:['带灯走','送灯回来','搭伴过桥','争分夺秒'],levels:bridgeLevels,verb:'分钟',unit:'分钟',rules,round}
export const adults={no:4,id:'familyBoat',name:'大人小孩渡河',icon:'dog',art:['cat','dog','cat'],type:route,
  groups:['坐小船','轮流接力','返航限座','限趟挑战'],levels:fleet(family,'family'),verb:'已开',unit:'趟',rules,round}
export const birds={no:5,id:'birdBoat',name:'小鸟和猫过河',icon:'parrot',art:['parrot','cat','parrot'],type:route,
  groups:['看两岸','换座位','谁回来','限趟挑战'],levels:fleet(flock,'flock'),verb:'已开',unit:'趟',rules,round}
