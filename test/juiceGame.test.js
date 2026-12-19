import test from 'node:test'
import assert from 'node:assert/strict'
import {juiceLevels,juiceRound,juiceRules,juiceHint,pour} from '../src/juiceGame.js'

// Independently simulate transfers one cup at a time, stopping at a boundary.
function minimum({initial,caps,goal}){
  const seen=new Set([initial.join()])
  const queue=[[initial,0]]
  for(const [state,depth] of queue){
    if(state.join()===goal.join())return depth
    for(const [a,b] of [[0,1],[0,2],[1,0],[1,2],[2,0],[2,1]]){
      const next=state.slice()
      while(next[a]&&next[b]<caps[b]){next[a]--;next[b]++}
      if(seen.has(next.join()))continue
      seen.add(next.join())
      queue.push([next,depth+1])
    }
  }
}

const lengths=[1,2,2,3,3,4,6,7,4,5,6,7,8,8,10,14]
for(const [j,rules] of juiceLevels.entries()){
  test('juice '+(j+1)+' is solvable, conserves every cup and has a shortest hint from each turn',()=>{
    const game=juiceRound(j)
    const {initial,caps,goal,limit}=rules
    const steps=minimum(rules)
    assert.equal(steps,lengths[j])
    if(limit)assert.ok(limit>=steps)
    const sum=amounts=>amounts.reduce((a,b)=>a+b)
    assert.equal(sum(initial),sum(goal))
    const snapshots=[]
    for(let k=steps;k>0;k--){
      const before=game.current().slice()
      snapshots.push(before)
      const hint=game.guide()
      assert.equal(hint.steps,k)
      assert.equal(hint.rewind,0)
      const [a,b]=hint.move
      assert.ok(game.move(a,b))
      const next=game.current()
      assert.ok(!next[a]||next[b]===caps[b])
      assert.ok(next[a]<before[a]&&next[b]>before[b])
      assert.ok(next.every((n,i)=>n>=0&&n<=caps[i]))
      assert.equal(sum(next),sum(initial))
    }
    assert.ok(game.won())
    assert.deepEqual(game.current(),goal)
    assert.equal(game.move(0,1),false)
    assert.equal(game.turns(),steps)
    for(const expected of snapshots.reverse()){
      game.undo()
      assert.deepEqual(game.current(),expected)
    }
    assert.deepEqual(initial,game.current())
    assert.equal(game.turns(),0)
  })
}

test('empty source, full destination and repeated selection do not spend a move',()=>{
  const g=juiceRound(7)
  for(const m of [[0,0],[1,0],[2,1]])assert.equal(g.move(...m),false)
  assert.equal(g.turns(),0)
  assert.equal(g.move(0,1),true)
  assert.equal(g.move(0,1),false)
  assert.equal(g.turns(),1)
  assert.deepEqual(g.current(),[3,5,0])
  assert.equal(pour([8,5,3],[3,5,0],0,4),null)
  g.undo(10)
  assert.deepEqual(g.current(),[8,0,0])
})

test('8/5/3 allows detours and a player can split it without consulting the hint',()=>{
  const g=juiceRound(7)
  for(const [a,b] of [[0,2],[2,0],[0,1],[1,2],[2,0],[1,2],[0,1],[1,2],[2,0]])assert.ok(g.move(a,b))
  assert.equal(g.turns(),9)
  assert.deepEqual(g.current(),[4,4,0])
  assert.ok(g.won())
})

test('over budget returns to the last solvable choice, without granting extra moves',()=>{
  const g=juiceRound(15)
  assert.ok(g.move(...g.guide().move))
  const correct=g.current()
  while(!g.spent())assert.ok(g.move(...(g.turns()%2?[2,0]:[0,2])))
  assert.equal(g.move(1,2),false)
  const {rewind}=g.guide()
  assert.equal(rewind,13)
  g.undo(rewind)
  assert.equal(g.current(),correct)
  assert.equal(g.guide().steps,13)
  while(!g.won())assert.ok(g.move(...g.guide().move))
  assert.equal(g.turns(),14)
  assert.equal(g.spent(),false)
})

test('narrated targets and limits match the selected level',()=>{
  for(const rules of juiceLevels){
    const {goal,limit}=rules
    const steps=juiceRules(rules)
    const line=steps.find(s=>s.target==='goals').text
    for(const [j,pos] of ['左边','中间','右边'].entries())assert.ok(line.includes(pos+(goal[j]?goal[j]+'杯':'留空')))
    assert.equal(steps.find(s=>s.target==='count')?.text,limit?'一共只能倒'+limit+'次。':undefined)
  }
  assert.equal(juiceHint({caps:[4,2,2],goal:[1,2,1]},[4,0,0]),null)
})
