export const tenants='ABCDEabcde'
export const people=['小猫','小狗','兔子','狐狸','鹦鹉','小鱼','螃蟹','青蛙','小鸭','蜜蜂']
export const icons=['cat','dog','bunny','fox','parrot','fish','crab','frog','duck','bee']
export const nameOf=t=>people[tenants.indexOf(t)]
export function clueText([a,op,b]){
  const x=nameOf(a),y=nameOf(b)
  if(op==='=')return x+'住'+b+'号屋'
  if(op==='!')return x+'不住'+b+'号屋'
  if(op==='~')return x+'紧挨着'+y
  if(op==='<')return x+'在'+y+'左边'
  if(op===':')return x+'养'+y
  if(op==='-')return x+'不养'+y
}
export function meets(cards,[a,op,b]){
  const x=cards.indexOf(a),y=cards.indexOf(b)
  if(op==='=')return x===Number(b)-1
  if(op==='!')return x!==Number(b)-1
  const n=cards.length/2
  if(op===':')return x+n===y
  if(op==='-')return x+n!==y
  const dist=x-y
  if(op==='~')return Math.abs(dist)===1
  if(op==='<')return dist<0
  throw Error(op)
}
function permute(s){
  if(!s)return ['']
  return Array.from(s,c=>permute(s.replace(c,'')).map(t=>c+t)).flat()
}
export function possibilities(start){
  const pets=permute(start.replace(/[A-Z]/g,''))
  return permute(start.replace(/[a-z]/g,'')).flatMap(s=>pets.map(t=>s+t))
}
function nextPair(cards,goal){
  const j=cards.findIndex((c,h)=>c!==goal[h])
  return j===-1?[]:[j,cards.indexOf(goal[j])]
}
function swap(cards,j,h){[cards[j],cards[h]]=[cards[h],cards[j]]}
function minimum(start,goal){
  const cards=[...start]
  let count=0
  while(cards.join('')!==goal){swap(cards,...nextPair(cards,goal));count++}
  return count
}

const levels=[
  ['找邻居','BA','A=1'],
  ['住哪一间','AB','B!2'],
  ['最左边','BCA','B=2 A=1'],
  ['排排坐','CAB','B<C A<B'],
  ['挨着谁','BAC','A~B A=3'],
  ['搬新家','BCDA','A~D B<C D=2 B!1'],
  ['四位朋友','DABC','A<C C<B D~C D!2'],
  ['靠近门口','BAECD','A=4 B~E C~A D<B C!3 B<E'],
  ['带上宠物','ABab','B=1 A:a'],
  ['宠物朋友','BACbca','C=3 B~C B:b A:c'],
  ['相邻的家','CBAcab','A<B B<C C:a c~a'],
  ['一起搬家','CABDbadc','D=4 B~D A<C D:a B:b d~b A:c'],
  ['左右邻舍','DABCadbc','C~D B<C D=3 B!1 B:b D:c a<b'],
  ['五个屋顶','ABCDEecadb','B<C C<D D<E E<A C:b B:a D:c E:d'],
  ['谁养蜜蜂','DABCEecadb','A~C B<D E=3 B=1 A!4 D:b A:d C:c e~c'],
  ['海边小镇','BEADCbeacd','B~C E<A A<D B=3 D!2 A:b E:c B:e a~b']
].map(([title,start,text])=>({title,start,clues:text.split(' '),n:start.replace(/[a-z]/g,'').length,
  opening:'照着线索，点同一排的两张卡交换位置。'}))
function rules(r){
  return ['每间屋住一位伙伴。'+(r.n<r.start.length?'每位伙伴养一只宠物。':''),
    '点同一排的两张卡交换位置。满足全部线索就赢，交换越少越好。',
    ...(r.clues.some(c=>c[1]==='<')?['左边可以隔着几间屋。']:[]),
    ...r.clues.map(c=>clueText(c)+'。')].map(text=>({text}))
}
function round(r){
  const [goal]=possibilities(r.start).filter(row=>r.clues.every(c=>meets(row,c)))
  const history=[],cards=[...r.start]
  let selected=null
  return {
    r,history,cards,optimal:minimum(r.start,goal),
    get selected(){return selected},
    get pending(){return selected!==null},
    get won(){return cards.join('')===goal},
    act(act,n){
      if(this.won||act!=='moveHome'||!Number.isInteger(n)||!cards[n])return false
      if(selected===null){selected=n;return true}
      if(Math.floor(n/r.n)!==Math.floor(selected/r.n))return '点同一排的另一张卡。'
      if(n!==selected){
        history.push([n,selected])
        swap(cards,n,selected)
      }
      selected=null
      return true
    },
    undo(){
      if(this.pending)selected=null
      else if(history.length)swap(cards,...history.pop())
    },
    guide(){
      const pair=nextPair(cards,goal)
      if(selected!==null&&!pair.includes(selected))return [['moveHome',selected]]
      return pair.filter(j=>j!==selected).map(j=>['moveHome',j])
    }
  }
}
export const house={id:'village',no:23,name:'谁住哪间屋',type:'语言逻辑',icon:'garden',art:['cat','garden','duck'],
  groups:['找房子','看邻居','带宠物','五彩街道'],levels,round,rules,verb:'交换'}
