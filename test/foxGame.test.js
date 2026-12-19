import test from 'node:test'
import assert from 'node:assert/strict'
import {foxRound,foxLevels,foxRules,foxOpening} from '../src/foxGame.js'

// Independent bit-mask breadth-first search, including checks of empty dens.
function minimum({initial,holes}){
  const mask=nodes=>nodes.reduce((n,j)=>n|(1<<j),0)
  const edges=holes.map(h=>mask(h.near))
  const queue=[[mask(initial),0]],seen=new Set()
  for(const [state,days] of queue){
    if(!state)return days
    if(seen.has(state))continue
    seen.add(state)
    for(let check=0;check<holes.length;check++){
      const next=edges.reduce((n,e,j)=>j!==check&&state&(1<<j)?n|e:n,0)
      queue.push([next,days+1])
    }
  }
}
const expected=[1,2,2,3,4,4,6,8,6,8,10,12,10,12,16,20]
for(const [index,rules] of foxLevels.entries()){
  test('fox '+(index+1)+' minimum, route, hint, rewind and escape witness',()=>{
    const g=foxRound(index)
    assert.equal(g.optimal,expected[index])
    assert.equal(g.optimal,minimum(rules))
    assert.ok(!rules.limit||rules.limit>=g.optimal)
    assert.equal(foxRules(rules).some(step=>step.target==='count'),!!rules.limit)
    assert.ok(!g.check(-1)&&!g.check(0.5)&&!g.check(rules.holes.length))
    for(let d=g.optimal;d>0;d--){
      const hint=g.guide()
      assert.equal(hint.days,d)
      assert.equal(hint.rewind,0)
      const before=[...g.current()]
      assert.ok(g.check(hint.first))
      g.undo()
      assert.deepEqual(g.current(),before)
      assert.ok(g.check(hint.first))
      if(!g.won()){
        const path=g.escape()
        assert.equal(path.length,g.checks.length)
        assert.ok(rules.initial.includes(path[0]))
        for(const [t,hole] of path.entries()){
          assert.notEqual(hole,g.checks[t])
          if(t)assert.ok(rules.holes[path[t-1]].near.includes(hole))
        }
      }
    }
    assert.ok(g.won()&&!g.check(0)&&!g.spent())
    assert.deepEqual(g.escape(),[])
  })
}

test('after a miss the fox must move, even at an endpoint',()=>{
  const g=foxRound(1)
  g.check(0)
  assert.deepEqual(g.current(),[1])
  g.check(1)
  assert.ok(g.won())
  const classic=foxRound(6)
  for(const n of [2,3,4,4,3,2])assert.ok(classic.check(n-1))
  assert.ok(classic.won())
})

test('missing the final deadline offers an actual route and the nearest viable choice',()=>{
  const g=foxRound(15)
  g.check(g.guide().first)
  while(!g.spent())assert.ok(g.check(0))
  assert.equal(g.escape().length,20)
  assert.equal(g.guide().rewind,19)
  g.undo(g.guide().rewind)
  assert.equal(g.checks.length,1)
  while(!g.won())assert.ok(g.check(g.guide().first))
  assert.equal(g.checks.length,20)
})

test('all openings work without footprints and restricted starts are explained aloud',()=>{
  for(const [j,rules] of foxLevels.entries()){
    const opening=foxOpening(j)
    const speech=foxRules(rules).map(step=>step.text).join('')
    assert.doesNotMatch(opening,/脚印/)
    assert.match(speech,/点提示，脚印/)
    if(rules.from){
      assert.deepEqual(rules.initial,rules.holes[rules.from-1].near)
      assert.match(opening,/从1号洞走了一步/)
      assert.match(speech,/从1号洞走了一步/)
      assert.doesNotMatch(opening+speech,/2号洞|中间/)
      continue
    }
    if(rules.initial.length===rules.holes.length)continue
    const start=rules.initial.map(n=>n+1).join('、')+'号洞'
    assert.ok(speech.includes(start))
    if(j>0)assert.ok(opening.includes(start))
  }
})
