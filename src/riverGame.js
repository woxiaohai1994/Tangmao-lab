export const riverNames={wolf:'狼',sheep:'羊',cabbage:'菜',bunny:'兔',carrot:'萝卜',fox:'狐狸'}
const diet=[['wolf','sheep'],['sheep','cabbage'],['wolf','bunny'],['bunny','cabbage'],['bunny','carrot'],['fox','bunny']]
const trio=['wolf','sheep','cabbage']
const five=[...trio,'bunny','carrot']
const six=[...five,'fox']
function level(title,opening,items,seats,{island=false,small=false,heavy=[],limit=0}={}){
  const dangers=diet.filter(pair=>pair.every(id=>items.includes(id)))
  return {title,opening,items,seats,dangers,heavy,limit,small,shores:island?['左岸','小岛','右岸']:['左岸','右岸']}
}
export const riverGroups=['学开小船','搭伴过河','停靠河心岛','航线挑战']
export const riverLevels=[
  level('小羊上船','点小羊，让它坐上船吧！',['sheep'],1),
  level('空船回来','把狼和菜都送到右岸。你可以空船回来。',['wolf','cabbage'],1),
  level('看好青菜','羊和菜不能单独留在岸上。先带谁呢？',['sheep','cabbage','carrot'],1),
  level('狼羊菜过河','狼吃羊，羊吃菜。把它们都送到右岸吧！',trio,1),
  level('多一根萝卜','多了一根萝卜，什么时候送它过去？',[...trio,'carrot'],1),
  level('两个座位','船有两个座位啦！看好羊和兔子。',five,2),
  level('狐狸来了','狐狸也来了，别让它和兔子独处。',six,2),
  level('狼占两座','狼要坐满两个座位，什么时候运它？',six,2,{heavy:['wolf']}),
  level('小岛歇脚','先到小岛，再去右岸。可以把东西留在岛上。',trio,1,{island:true}),
  level('借用小岛','每开一次船算一趟。十二趟内全部送到右岸。',five,2,{island:true,limit:12}),
  level('十趟到齐','只有十趟，想想把谁留在小岛上。',six,2,{island:true,limit:10}),
  level('大狼过岛','狼占两座，可以把谁暂时留在小岛上？',six,2,{island:true,heavy:['wolf'],limit:14}),
  level('两位大客人','狼和狐狸各占两座，一次只能带一个。',six,2,{island:true,heavy:['wolf','fox'],limit:14}),
  level('小岛限两件','小岛只能放两件，每次靠岸都要全部下船。',six,2,{island:true,small:true,limit:14}),
  level('满载过岛','狼占两座，小岛最多放两件。',six,2,{island:true,small:true,heavy:['wolf'],limit:18}),
  level('最后的渡船','狼和狐狸各占两座，小岛最多放两件。',six,2,{island:true,small:true,heavy:['wolf','fox'],limit:18})
]

export const seatsUsed=(rules,load)=>load.reduce((n,id)=>n+(rules.heavy.includes(id)?2:1),0)

// Start with the first uncovered pair. Combine either side, never both:
// a wolf eating sheep and rabbits doesn't mean a fox eats sheep too.
export function riverRules({dangers,seats,shores,heavy,small,limit}){
  const words={...riverNames,bunny:'兔子',cabbage:'青菜',carrot:'胡萝卜'}
  const spoken=ids=>ids.map(id=>words[id]).join('和')
  const menu=[]
  let pairs=dangers
  while(pairs.length){
    const [animal,food]=pairs[0]
    const foods=pairs.filter(([a])=>a===animal).map(([,b])=>b)
    const animals=pairs.filter(([,b])=>b===food).map(([a])=>a)
    if(foods.length>=animals.length)animals.length=1
    else foods.length=1
    menu.push({animals,foods,text:spoken(animals)+(animals.length>1?'都吃':'吃')+spoken(foods)+'。'})
    pairs=pairs.filter(([a,b])=>!animals.includes(a)||!foods.includes(b))
  }
  const weight=heavy.length?heavy.map(id=>words[id]).join('和')+(heavy.length>1?'各':'')+'占两座':''
  const steps=[]
  if(!dangers.length){
    steps.push({text:'点一下让它上船，再点开船，送到右岸。'},{text:'一次只能带一件，可以空船回来。'})
  }else{
    steps.push({text:'点乘客上船，把大家都送到右岸。'})
    steps.push({text:(seats===1?'船上只有一个座位':'船上有两个座位')+'，可以空船返回。',target:'seats'})
    if(heavy.length)steps.push({text:weight+'。',target:'weight',inline:true})
    if(shores.length===3)steps.push({text:'要经过小岛，靠岸就下船。',target:'island'})
    if(small)steps.push({text:'小岛上最多只能留两件。',target:'island',inline:true})
    const trips={10:'十',12:'十二',14:'十四',18:'十八'}
    if(limit)steps.push({text:'每开一次算一趟，'+(trips[limit]??limit)+'趟内全部送到右岸。',target:'count'})
    steps.push({text:'岸上没人看着时，要把下面这些分开。',target:'watch'})
    menu.forEach(({text},j)=>steps.push({text,target:'pair-'+j,inline:true}))
  }
  return {menu,weight,steps}
}

const at=(rules,place)=>({boat:place,places:rules.items.map(()=>place)})
const key=state=>state.boat+':'+state.places.join('')
export function crossing(rules,state,load,to){
  const {items,seats,shores,small,dangers}=rules
  if(!Number.isInteger(to)||to<0||to>=shores.length||Math.abs(to-state.boat)!==1)return {error:'route'}
  if(new Set(load).size!==load.length||load.some(id=>state.places[items.indexOf(id)]!==state.boat))return {error:'cargo'}
  if(seatsUsed(rules,load)>seats)return {error:'full'}
  const places=state.places.map((p,j)=>load.includes(items[j])?to:p)
  if(small&&places.filter(p=>p===1).length>2)return {error:'island'}
  // The pilot watches the boat in transit and the landing place on arrival.
  for(const pair of dangers){
    const shore=places[items.indexOf(pair[0])]
    if(shore!==to&&places[items.indexOf(pair[1])]===shore)return {error:'danger',pair,shore}
  }
  return {boat:to,places}
}

function departures(rules,state){
  const local=rules.items.filter((id,j)=>state.places[j]===state.boat)
  const loads=[[]]
  for(const [i,id] of local.entries()){
    loads.push([id])
    if(rules.seats===2)for(const other of local.slice(i+1))loads.push([id,other])
  }
  const moves=[]
  for(const to of [state.boat+1,state.boat-1]){
    if(!rules.shores[to])continue
    for(const load of loads){
      const next=crossing(rules,state,load,to)
      if(!next.error)moves.push({to,load,next})
    }
  }
  return moves
}

// Every safe trip can be reversed with the same passengers. Work backwards
// once per round for the target score, hints and rewinds.
function routes(rules){
  const finish=at(rules,rules.shores.length-1)
  const paths=new Map([[key(finish),{distance:0}]])
  const queue=[finish]
  for(const state of queue){
    const distance=paths.get(key(state)).distance+1
    for(const {load,next} of departures(rules,state)){
      const id=key(next)
      if(paths.has(id))continue
      paths.set(id,{distance,load,to:state.boat})
      queue.push(next)
    }
  }
  return paths
}

export function riverRound(index=0){
  const rules=riverLevels[index],goal=rules.shores.length-1
  const history=[at(rules,0)]
  const paths=routes(rules)
  const optimal=paths.get(key(history[0])).distance
  const current=()=>history.at(-1)
  const trips=()=>history.length-1
  const won=()=>current().boat===goal&&current().places.every(p=>p===goal)
  const spent=()=>rules.limit>0&&trips()>=rules.limit&&!won()
  function sail(load,to){
    if(won()||spent())return {error:'over'}
    const next=crossing(rules,current(),load,to)
    if(!next.error)history.push(next)
    return next
  }
  function guide(){
    let index=trips()
    while(index&&rules.limit&&index+paths.get(key(history[index])).distance>rules.limit)index--
    return {...paths.get(key(history[index])),rewind:trips()-index}
  }
  function undo(count=1){
    if(Number.isInteger(count)&&count>=1&&count<=trips())history.length-=count
  }
  return {rules,optimal,current,trips,won,spent,sail,guide,undo}
}
