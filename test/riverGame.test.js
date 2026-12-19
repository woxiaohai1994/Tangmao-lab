import test from 'node:test'
import assert from 'node:assert/strict'
import {riverLevels,riverRound,crossing,riverRules} from '../src/riverGame.js'

test('one rider, empty boat return and no loss when a novice sails the wrong way',()=>{
  const g=riverRound(1)
  for(const [load,to] of [[[],1],[[],0],[['cabbage'],1],[[],0],[['wolf'],1]]){
    assert.equal(g.sail(load,to).error,undefined)
  }
  assert.ok(g.won())
  assert.equal(g.sail([],0).error,'over')
})

test('both classic routes work, including bringing the sheep back',()=>{
  for(const second of ['wolf','cabbage']){
    const g=riverRound(3)
    assert.deepEqual(g.sail(['wolf'],1),{error:'danger',pair:['sheep','cabbage'],shore:0})
    assert.deepEqual(g.sail(['cabbage'],1),{error:'danger',pair:['wolf','sheep'],shore:0})
    assert.equal(g.trips(),0)
    g.sail(['sheep'],1)
    assert.equal(g.sail(['wolf'],0).error,'cargo')
    g.sail([],0)
    g.sail([second],1)
    const before=g.current()
    const fail=g.sail([],0)
    assert.equal(fail.shore,1)
    assert.equal(fail.error,'danger')
    assert.equal(g.current(),before)
    g.sail(['sheep'],0)
    g.undo()
    assert.equal(g.current(),before)
    g.sail(['sheep'],0)
    g.sail([second==='wolf'?'cabbage':'wolf'],1)
    g.sail([],0)
    g.sail(['sheep'],1)
    assert.equal(g.trips(),7)
    assert.ok(g.won())
  }
})

test('an island is a real stop, all passengers disembark, heavy animals count once on land',()=>{
  const g=riverRound(15)
  for(const to of [0,2,-1,.5])assert.equal(g.sail([],to).error,'route')
  assert.equal(g.sail(['fish'],1).error,'cargo')
  assert.equal(g.sail(['sheep','sheep'],1).error,'cargo')
  for(const load of [['wolf','sheep'],['fox','carrot'],['bunny','sheep','cabbage']]){
    assert.equal(g.sail(load,1).error,'full')
  }
  g.sail(['sheep','bunny'],1)
  g.sail([],0)
  assert.equal(g.sail(['wolf'],1).error,'island')
  assert.equal(g.trips(),2)
  g.undo(2)
  g.sail(['sheep','bunny'],1)
  g.sail(['sheep','bunny'],2)
  g.sail(['bunny'],1)
  g.sail([],0)
  assert.ok(!g.sail(['fox'],1).error)
  assert.equal(g.sail([],2).error,'danger')
  assert.equal(g.sail([],0).shore,1)
})

test('the limit counts only completed trips, guidance can return to a viable route',()=>{
  const g=riverRound(10)
  for(let j=0;j<5;j++){
    g.sail(['sheep','bunny'],1)
    g.sail(['sheep','bunny'],0)
  }
  assert.equal(g.trips(),10)
  assert.ok(g.spent())
  assert.equal(g.sail([],1).error,'over')
  assert.equal(g.guide().rewind,9)
  g.undo(g.guide().rewind)
  assert.equal(g.trips(),1)
  assert.equal(g.guide().distance,9)
  assert.equal(g.guide().rewind,0)
  assert.ok(!g.spent())
})

// Independently enumerate subsets from the starting shore and check every
// unattended bank using its actual residents, not the game's trip function.
function minimum(rules){
  const {items,seats,shores,dangers,heavy,small}=rules
  const goal=shores.length-1
  const queue=[{banks:shores.map((_,j)=>j?[]:items),pilot:0,steps:0}]
  const visited=new Set()
  for(const {banks,pilot,steps} of queue){
    if(banks[goal].length===items.length)return steps
    const key=pilot+':'+items.map(x=>banks.findIndex(b=>b.includes(x))).join('')
    if(visited.has(key))continue
    visited.add(key)
    for(const to of [pilot-1,pilot+1]){
      if(!banks[to])continue
      for(let mask=0;mask<2**banks[pilot].length;mask++){
        const take=banks[pilot].filter((_,i)=>mask&(1<<i))
        if(take.length+take.filter(x=>heavy.includes(x)).length>seats)continue
        const next=banks.map(b=>b.filter(x=>!take.includes(x)))
        next[to].push(...take)
        if(small&&next[1].length>2)continue
        if(next.some((b,j)=>j!==to&&dangers.some(pair=>pair.every(x=>b.includes(x)))))continue
        queue.push({banks:next,pilot:to,steps:steps+1})
      }
    }
  }
}
const minima=[1,3,5,7,9,7,7,9,10,10,10,14,14,14,18,18]
for(const [index,rules] of riverLevels.entries()){
  test('river '+(index+1)+' has a verified shortest route and reversible trips',()=>{
    const g=riverRound(index),steps=minimum(rules)
    assert.equal(steps,minima[index])
    if(rules.limit)assert.ok(steps<=rules.limit)
    for(let k=steps;k>0;k--){
      const {distance,load,to,rewind}=g.guide(),from=g.current()
      assert.equal(distance,k)
      assert.equal(rewind,0)
      const end=g.sail(load,to)
      assert.equal(end.error,undefined)
      assert.deepEqual(crossing(rules,end,load,from.boat),from)
    }
    assert.ok(g.won())
    assert.ok(!g.spent())
    assert.equal(g.guide().distance,0)
  })
}

test('rules combine both directions without adding or losing unsafe pairs',()=>{
  for(const rules of riverLevels){
    const {menu,steps,weight}=riverRules(rules)
    assert.ok(menu.every(g=>g.animals.length===1||g.foods.length===1))
    const pairs=menu.flatMap(({animals,foods})=>animals.flatMap(id=>foods.map(food=>[id,food])))
    assert.deepEqual(pairs.sort(),rules.dangers.slice().sort())
    assert.deepEqual(steps.filter(s=>s.target?.startsWith('pair-')).map(s=>s.text),menu.map(g=>g.text))
    if(weight)assert.ok(steps.some(step=>step.text===weight+'。'))
    assert.equal(steps.some(s=>s.target==='island'),rules.shores.length===3)
    assert.equal(steps.some(s=>s.text.includes('留两件')),rules.small)
    assert.equal(steps.some(s=>s.target==='count'),!!rules.limit)
  }
})

test('the new passengers and seats are explained as they appear',()=>{
  const [five,six,seven]=riverLevels.slice(4,7).map(r=>riverRules(r).steps.map(s=>s.text).join(''))
  assert.match(five,/一个座位/)
  assert.doesNotMatch(five,/兔子/)
  assert.match(six,/两个座位/)
  assert.match(six,/羊和兔子都吃青菜。/)
  assert.match(six,/狼吃羊和兔子。/)
  assert.equal(riverRules(riverLevels[5]).menu.length,3)
  assert.match(seven,/狐狸吃兔子。/)
  assert.match(seven,/狼吃羊和兔子。/)
  assert.equal(riverRules(riverLevels[6]).menu.length,4)
  const final=riverRules(riverLevels.at(-1)).steps.map(s=>s.text).join('')
  assert.match(final,/狼和狐狸各占两座/)
  assert.match(final,/十八趟/)
})
