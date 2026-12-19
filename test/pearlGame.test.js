import test from 'node:test'
import assert from 'node:assert/strict'
import {courseStart,pearlLevels,pearlRound,pearlTable,pearlMove,collectPearls,tilt} from '../src/pearlGame.js'

// Independent check using masses, with no candidate filtering from the game.
function reading([a,b],light){
  const weight=pan=>pan.reduce((w,n)=>w+(light.includes(n)?9:light.includes(-n)?11:10),0)
  return Math.sign(weight(b)-weight(a))
}
function answers({count,lights,mixed}){
  const all=[]
  for(let n=1;n<=count;n++){
    if(lights===1)all.push([n])
    else for(let a=1;a<n;a++)all.push([a,n])
  }
  return mixed?all.concat(all.map(row=>row.map(n=>-n))):all
}

test('equal numbers only, no duplicated pearls, repeats and undo preserve the secret',()=>{
  const g=pearlRound(5,()=>0)
  for(const row of [[[],[]],[[1],[1]],[[1,2],[3]],[[1,1],[2,3]],[[0],[3]],[[2],[10]],[[2],[1.5]]]){
    assert.equal(g.weigh(...row),false)
  }
  const left=[4,6]
  assert.ok(g.weigh(left,[5,7]))
  left[0]=1
  assert.ok(g.weigh([4,6],[5,7]))
  assert.equal(g.history.length,2)
  assert.ok(!g.answer([1]))
  const pair=g.conflict()
  assert.ok(pair.every(light=>g.history.every(r=>reading(r.pans,light)===r.result)))
  assert.deepEqual(g.undo(),[[4,6],[5,7]])
  assert.ok(g.suggest())
  assert.deepEqual(g.undo(),[[4,6],[5,7]])
  assert.ok(!g.weigh([1],[2]))
  assert.ok(g.weigh([1,3],[2,4]))
  assert.equal(g.history[0].result,1)
  assert.ok(g.weigh([1],[2]))
  assert.ok(!g.answer([2]))
  assert.deepEqual(g.contradiction([2]),{picks:[2],index:0,expected:-1,actual:1})
  assert.equal(g.contradiction([1]),null)
  assert.ok(g.answer([1]))
  assert.ok(!g.answer([1]))
  assert.ok(!g.undo())
})

test('three against three needs a unique deduction, even when the player taps the real light pearl',()=>{
  const g=pearlRound(courseStart+2,()=>0)
  const ambiguous=()=>{
    assert.equal(g.certain(),false)
    for(let n=1;n<=6;n++)assert.equal(g.answer([n]),false)
    assert.equal(g.won,false)
  }
  for(const [a,b] of [[[1,2,3],[4,5,6]],[[4,5,6],[1,2,3]],[[1,2,4],[3,5,6]]]){
    assert.ok(g.weigh(a,b))
    ambiguous()
  }
  assert.ok(g.weigh([1,3,5],[2,4,6]))
  assert.ok(g.certain())
  g.undo()
  ambiguous()
  assert.ok(g.weigh([1,3,5],[2,4,6]))
  assert.ok(g.answer([1]))
})

test('no level has a lucky first weighing, even when the opening is rearranged',()=>{
  for(const [j,rules] of pearlLevels.entries()){
    assert.ok(rules.count>=4)
    const cases=answers(rules)
    // Relabelling the pearls covers all placements for a fixed pan size.
    for(let k=1;k<=Math.floor(rules.count/2);k++){
      const ids=Array.from({length:2*k},(_,i)=>i+1)
      const pans=[ids.slice(0,k),ids.slice(k)]
      const buckets=[0,0,0]
      for(const set of cases)buckets[reading(pans,set)+1]++
      const g=pearlRound(j,()=>0)
      // A planned round hides every result until the whole plan works.
      const allowed=rules.planned||!buckets.includes(1)
      assert.equal(g.weigh(...pans),allowed)
      if(!allowed){
        assert.equal(g.history.length,0)
        assert.ok(g.openingIssue(k))
      }else{
        for(let repeat=0;repeat<3;repeat++)assert.ok(g.weigh(...pans))
        assert.ok(!g.certain())
        for(const set of cases)assert.ok(!g.answer(set))
      }
    }
  }
})

test('a pair outside a balanced opening still needs to be distinguished by the player',()=>{
  const g=pearlRound(courseStart+1,()=>0)
  assert.ok(g.weigh(...g.opening))
  assert.equal(g.history[0].result,0)
  assert.ok(!g.answer([5]))
  assert.ok(g.weigh([1],[2]))
  assert.ok(!g.certain())
  assert.ok(g.weigh([5],[6]))
  assert.ok(g.answer([5]))
})

test('return either pan without inferring the answer, preserving order, holes and the prior board',()=>{
  const before=[[4,0,1],[2,3,0],[6,5]]
  assert.deepEqual(collectPearls(before,0),[[0,0,0],[2,3,0],[4,1,6,5]])
  assert.deepEqual(collectPearls(before,1),[[4,0,1],[0,0,0],[6,5,2,3]])
  assert.deepEqual(collectPearls(before),[[0,0,0],[0,0,0],[4,1,6,5,2,3]])
  assert.deepEqual(before,[[4,0,1],[2,3,0],[6,5]])
})

test('comparing the wrong pair gains no information and the original clue remains usable',()=>{
  const g=pearlRound(courseStart,()=>0)
  assert.ok(g.weigh(...g.opening))
  assert.ok(g.weigh([3],[4]))
  assert.ok(!g.answer([1]))
  assert.ok(g.weigh([1],[2]))
  g.undo()
  assert.ok(!g.answer([1]))
  assert.ok(g.weigh([1],[2]))
  assert.ok(g.answer([1]))
})

test('both lights on one side, one on each side, or neither',()=>{
  const pans=[[1,2],[3,4]]
  for(const [light,expected] of [[[1,2],1],[[3,4],-1],[[2,5],1],[[3,6],-1],[[1,4],0],[[5,6],0]]){
    assert.equal(tilt(pans,light),expected)
  }
})

test('fixed plans reject a lucky guess if even one other pair of scenarios collides',()=>{
  const g=pearlRound(12,()=>0)
  assert.ok(g.weigh([1],[2]))
  assert.ok(g.weigh([1],[2]))
  assert.ok(g.history.every(r=>r.result===null))
  assert.ok(!g.answer([1]))
  const [a,b]=g.conflict()
  assert.notDeepEqual(a,b)
  assert.ok(g.history.every(r=>reading(r.pans,a)===reading(r.pans,b)))
  g.undo()
  g.undo()
  assert.ok(g.weigh([1,2,3],[4,5,6]))
  assert.ok(g.weigh([1,4,7],[2,5,8]))
  assert.ok(g.certain())
  assert.deepEqual(g.history.map(r=>r.result),[1,1])
  g.undo()
  assert.equal(g.history[0].result,null)
  assert.ok(!g.answer([1]))
})

for(const [index,rules] of pearlLevels.slice(0,courseStart).entries()){
  test('level '+(index+1)+' can be solved for every hiding place using informative hints',()=>{
    const cases=answers(rules)
    const paths=new Map()
    for(const [j,hidden] of cases.entries()){
      const g=pearlRound(index,()=>(j+.5)/cases.length)
      let remaining=cases
      while(!g.certain()){
        assert.ok(!g.answer(hidden))
        assert.ok(g.history.length<[2,2,2,2,2,3,3,3,3,3,3,4,2,3,3,4][index])
        const prefix=g.history.map(r=>r.result??'?').join(',')
        const next=g.suggest()
        if(paths.has(prefix))assert.deepEqual(next,paths.get(prefix))
        else paths.set(prefix,next)
        assert.ok(g.weigh(...next))
        if(rules.planned){
          if(!g.certain())assert.ok(g.history.every(r=>r.result===null))
        }else{
          const r=g.history.at(-1)
          remaining=remaining.filter(light=>reading(r.pans,light)===r.result)
          assert.equal(g.certain(),remaining.length===1)
        }
      }
      for(const r of g.history)assert.equal(r.result,reading(r.pans,hidden))
      assert.deepEqual(cases.filter(light=>g.history.every(r=>reading(r.pans,light)===r.result)),[hidden])
      assert.ok(g.example())
      assert.equal(g.contradiction(hidden),null)
      assert.ok(!g.answer([]))
      if(rules.lights===2)assert.ok(!g.answer([hidden[0],hidden[0]]))
      assert.ok(g.weigh([1],[2]))
      assert.deepEqual(g.undo(),[[1],[2]])
      assert.ok(g.certain())
      assert.ok(g.history.every(r=>r.result===reading(r.pans,hidden)))
      assert.ok(g.answer(hidden.slice().reverse()))
    }
  })
}

test('all levels allow more weighings than optimal, including incomplete plans and solved positions',()=>{
  for(const [j,{lights,planned}] of pearlLevels.slice(0,courseStart).entries()){
    const g=pearlRound(j,()=>0)
    const best=g.optimal
    for(let k=0;k<50;k++)assert.ok(g.weigh([1,2],[3,4]))
    if(planned){
      assert.ok(g.history.every(row=>row.result===null))
      assert.ok(!g.certain())
    }
    while(!g.certain()){
      assert.ok(g.history.length<60)
      assert.ok(g.weigh(...g.suggest()))
    }
    assert.ok(g.history.every(r=>r.result===reading(r.pans,lights===1?[1]:[1,2])))
    assert.equal(g.optimal,best)
    assert.ok(g.answer(lights===1?[1]:[1,2]))
    assert.ok(!g.weigh([1],[2]))
  }
})

// These checks use physical masses. Enumerate legal comparisons independently
// to verify the minimum for each possible answer including alternatives to the suggested opening.
function loads(n){
  const rows=[]
  function visit(i,a,b){
    if(i>n){
      if(a.length&&a.length===b.length)rows.push([a,b])
      return
    }
    visit(i+1,a,b)
    visit(i+1,[...a,i],b)
    visit(i+1,a,[...b,i])
  }
  visit(1,[],[])
  return rows
}
for(const [j,rules] of pearlLevels.slice(courseStart).entries()){
  test('reasoning course '+(j+1)+': '+rules.title+' can be solved and earns a real minimum',()=>{
    const index=courseStart+j,sets=answers(rules),rows=loads(rules.count)
    const openings=rows.filter(([pan])=>rules.mixed||rules.lights===2||pan.length>=2&&rules.count-2*pan.length!==1)
    const options=rules.first?rules.count:1
    for(let offset=0;offset<options;offset++){
      const opening=pearlRound(index,()=>offset/options).opening
      const cases=sets.filter(set=>rules.balance===undefined||(reading(opening,set)===0)===rules.balance)
      assert.ok(cases.length)
      for(const [k,secret] of cases.entries()){
        let first=true
        const g=pearlRound(index,()=>{
          if(first&&rules.first){first=false;return (offset+.1)/options}
          return (k+.1)/cases.length
        })
        if(rules.first){
          assert.ok(g.weigh(...opening))
          assert.ok(g.weigh(...opening))
          g.undo()
        }
        if(rules.planned){
          assert.ok(3**(g.optimal-1)<sets.length)
        }else{
          const singles=openings.map(row=>sets.filter(s=>reading(row,s)===reading(row,secret)))
          const minimum=singles.some(s=>s.length===1)?1:2
          if(minimum===2)assert.ok(singles.some(group=>rows.some(row=>group.filter(s=>reading(row,s)===reading(row,secret)).length===1)))
          assert.equal(g.optimal,minimum)
        }
        while(!g.certain()){
          assert.ok(!g.answer(secret))
          assert.ok(g.history.length<7)
          if(rules.planned)assert.ok(g.history.every(r=>r.result===null))
          assert.ok(g.weigh(...g.suggest()))
        }
        if(rules.planned)assert.equal(g.history.length,g.optimal)
        assert.deepEqual(sets.filter(set=>g.history.every(r=>reading(r.pans,set)===r.result)),[secret])
        if(rules.mixed){
          const wrong=secret.map(n=>-n)
          assert.ok(g.contradiction(wrong))
          assert.ok(!g.answer(wrong))
        }
        for(let t=0;t<10;t++)assert.ok(g.weigh([1],[2]))
        assert.deepEqual(g.undo(),[[1],[2]])
        assert.ok(g.answer(secret))
      }
    }
  })
}
test('every lesson permits editing the first comparison and repeating it without a candidate step',()=>{
  for(const [j,rules] of pearlLevels.entries()){
    const g=pearlRound(j,()=>0)
    assert.ok(g.weigh([rules.count,2],[1,3]))
    for(let k=1;k<50;k++)assert.ok(g.weigh([rules.count],[1]))
    assert.equal(g.history.length,50)
    assert.deepEqual(g.undo(),[[rules.count],[1]])
  }
})

test('adding, replacing, swapping and returning have different destinations and preserve every pearl',()=>{
  const original=pearlTable(7,[[1,2],[3,4]])
  let board=original
  const move=(group,j,k,type)=>{
    const m=pearlMove(board,group,j,k)
    assert.equal(m.type,type)
    if(m.next)board=m.next
    assert.deepEqual(board.flat().filter(Boolean).sort(),[1,2,3,4,5,6,7])
  }
  move([5],0,2,'add')
  move([6],0,undefined,'full')
  move([6],0,0,'replace')
  assert.deepEqual(board,[[6,2,5],[3,4,0],[1,7]])
  move([6],1,1,'swap')
  move([2],2,undefined,'return')
  move([5],0,1,'shift')
  move([1,7],0,0,'one')
  move([1,7],0,2,'full')
  move([5],1,2,'add')
  move([1,7],0,2,'add')
  assert.deepEqual(board,[[4,7,1],[3,6,5],[2]])
  assert.deepEqual(original,[[1,2,0],[3,4,0],[5,6,7]])
})
