import test from 'node:test'
import assert from 'node:assert/strict'
import {council,pirates} from '../src/pirateGame.js'
import {logicRecords} from '../src/logicRecords.js'
import {newGame,validate} from '../src/game.js'

// Enumerate coalitions rather than sorting reservation prices. A voter who
// would otherwise leave accepts zero, and all others require a strict gain.
function reference({count,gold,strict,early}){
  let outcome=[gold]
  for(let size=2;size<=count;size++){
    const quorum=strict?Math.floor(size/2)+1:Math.ceil(size/2)
    let selected
    for(let mask=0;mask<2**(size-1);mask++){
      const bills=outcome.map((v,k)=>mask&(1<<(early?size-2-k:k))?v===null?0:v+1:0)
      if(1+outcome.filter((v,k)=>v===null||bills[k]>v).length<quorum)continue
      const left=gold-bills.reduce((a,b)=>a+b)
      if(left>=0&&(!selected||left>=selected[0]))selected=[left,...bills]
    }
    outcome=selected||[null,...outcome]
  }
  return outcome
}
test('council maximizes retained gold, including failed successors, ties and the classic five',()=>{
  assert.deepEqual(council(5,100).outcome,[98,0,1,0,1])
  for(const r of pirates.levels){
    const g=pirates.round(r)
    assert.deepEqual(g.plan.outcome,reference(r))
    assert.ok(g.optimal>0)
    assert.equal(g.act('returnGold',0),false)
    assert.equal(g.act('give',-1),false)
    assert.equal(g.history.length,0)
    for(let n=0;!g.won&&n<=r.gold;n++){
      const {act,j}=g.guide()
      assert.equal(g.act(act,j),true)
      assert.equal(g.points+g.amounts.reduce((a,b)=>a+b),r.gold)
    }
    assert.ok(g.won)
    assert.equal(g.points,g.optimal)
    assert.equal(g.act('vote'),false)
    while(g.history.length)g.undo()
    assert.equal(g.points,r.gold)
    assert.equal(g.voted,false)
  }
})
test('reject tie, retain proposal for editing, record passing even with zero left',()=>{
  const g=pirates.round(pirates.levels[0])
  g.act('vote')
  assert.ok(g.failed)
  g.back()
  for(let j=0;j<3;j++)g.act('give',1)
  assert.equal(g.act('give',0),false)
  g.act('vote')
  assert.equal(g.points,0)
  assert.ok(g.won)
  const s=newGame(),b=logicRecords(s,pirates.id,()=>{})
  b.recordPoints(0,0,g.optimal,true)
  b.recordPoints(0,0,g.optimal,false)
  assert.equal(logicRecords(validate(JSON.parse(JSON.stringify(s))),pirates.id).status(0),'passed')
  b.recordPoints(0,g.optimal,g.optimal,true)
  assert.equal(b.status(0),'perfect')
})
