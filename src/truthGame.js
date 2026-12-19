export const residents=['小猫','小狗','兔子','狐狸','鹦鹉','小羊']
export const faces=['cat','dog','bunny','fox','parrot','sheep']

// A claim belongs to one speaker. Silent residents impose no constraints.
export function meaning([kind,a,b],v){
  switch(kind){
    case 'silent':return null
    case 'heart':return a===1
    case 'is':return v[a]===b
    case 'same':return v[a]===v[b]
    case 'diff':return v[a]!==v[b]
    case 'both':return !v[a]&&!v[b]
    case 'some':return !!(v[a]||v[b])
    case 'total':return v.reduce((s,t)=>s+t,0)===a
    case 'more':return v.reduce((s,t)=>s+t,0)>a
    default:throw Error(kind)
  }
}
export function claim([kind,a,b]){
  const x=residents[a],y=residents[b]
  switch(kind){
    case 'silent':return '没说话'
    case 'heart':return a?'这里是红心。':'这里是星星。'
    case 'is':return x+'说'+(b?'真':'假')+'话。'
    case 'same':return x+'和'+y+'同类。'
    case 'diff':return x+'和'+y+'不同类。'
    case 'both':return x+'和'+y+'都说假话。'
    case 'some':return x+'和'+y+'至少一个说真话。'
    case 'total':return '恰好'+a+'位说真话。'
    case 'more':return '超过'+a+'位说真话。'
  }
}
const levels=[
  ['看看红心','heart0'],['两位朋友','heart1 heart0'],['朋友作证','is10 heart0'],['一传一','is11 is20 heart1'],
  ['两人的话','both01 silent'],['真假同伴','diff01 is00'],['有人沉默','is10 both12 silent'],['两位证人','some01 is20 is01'],
  ['谁同一类','same12 both01 is11'],['四个伙伴','diff32 same03 is30 is00'],['两个岛','some32 both23 same03 is10'],['数一数','total1 diff02 is00 is20'],
  ['全岛统计','total2 is20 same34 diff01 is31'],['多于两位','more2 same03 both04 is00 diff13'],['六人聚会','total3 diff23 is40 some45 same02 is10'],['最后的证词','total2 more2 diff34 some05 same12 both24']
].map(([title,line])=>{
  const claims=line.split(' ').map(t=>{const [,kind,args]=t.match(/^([a-z]+)(\d*)$/);return [kind,...Array.from(args,Number)]})
  const heart=claims.some(c=>c[0]==='heart')
  return {title,claims,heart,opening:heart?'看看红心，给每个伙伴选真话牌或假话牌。':'听听他们怎么说，给每个人选真话牌或假话牌。'}
})
function rules(r){
  return ['真话岛的伙伴只说真话，假话岛的伙伴只说假话。',
    ...(r.heart?['大家看到的是同一颗红心。']:[]),
    '点头像下的真或假，选错可以换。每选一次算一步，全部选好再确认。',
    ...(r.claims.some(c=>c[0]==='silent')?['没说话的也要选。']:[]),
    ...r.claims.map((c,j)=>residents[j]+(c[0]==='silent'?'没有说话。':'说，'+claim(c)))
  ].map(text=>({text}))
}
export function answers({claims}){
  const list=[]
  for(let mask=0;mask<2**claims.length;mask++){
    const v=claims.map((_,j)=>(mask>>j)&1)
    if(claims.every((c,j)=>c[0]==='silent'||meaning(c,v)===!!v[j]))list.push(v)
  }
  return list
}
function round(r){
  const [goal]=answers(r),history=[],badges=r.claims.map(()=>null)
  let checked=false
  return {
    r,history,badges,optimal:badges.length,
    get used(){return history.length-Number(checked)},
    get conflict(){return r.claims.findIndex((c,j)=>c[0]!=='silent'&&meaning(c,badges)!==!!badges[j])},
    get won(){return checked&&this.conflict<0},
    get failed(){return checked&&!this.won},
    act(act,n){
      if(checked)return false
      if(act==='checkTruth'&&!badges.includes(null)){checked=true;history.push(null);return true}
      const j=n>>1,v=n%2
      if(act!=='badge'||!Number.isInteger(n)||n<0||n>=badges.length*2||badges[j]===v)return false
      history.push([j,badges[j]])
      badges[j]=v
      return true
    },
    undo(){
      if(!history.length)return
      const prev=history.pop()
      if(checked)checked=false
      else badges[prev[0]]=prev[1]
    },
    back(){this.undo()},
    guide(){
      const j=badges.findIndex((b,k)=>b!==goal[k])
      return j<0?[['checkTruth']]:[['badge',2*j+goal[j]]]
    }
  }
}
export const truth={id:'truthIsland',no:21,name:'真话岛与假话岛',type:'语言逻辑',icon:'cat',art:['cat','heart','fox'],levels,round,rules,
  groups:['看实物','互相作证','同类异类','统计人数'],verb:'已选'}
