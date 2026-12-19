import test from 'node:test'
import assert from 'node:assert/strict'
import {race} from '../src/raceGame.js'

// Enumerate all possible award sets by repeatedly taking a horse that
// was first among the remaining entrants in every heat it ran.
function winners(rows,n,awards=new Set(),chosen=[]){
  if(!n){awards.add(chosen.slice().sort().join());return awards}
  const remaining=new Set(rows.flat())
  for(const row of rows)for(const h of row.slice(1))remaining.delete(h)
  for(const h of remaining)winners(rows.map(row=>row.filter(j=>j!==h)),n-1,awards,chosen.concat(h))
  return awards
}
test('race proof and minimum including heats, any order of medallists',()=>{
  for(const r of race.levels){
    const g=race.round(r)
    assert.equal(g.started,false)
    assert.equal(g.act('horse',-1),false)
    for(let i=0;i<4&&!g.won;i++){
      const proof=winners([...g.rows,...g.history],r.k)
      assert.equal(proof.size===1,g.proven)
      if(!g.proven)assert.ok(g.used<g.optimal)
      const actions=g.guide(),final=actions.pop()
      for(const a of actions.reverse())assert.equal(g.act(...a),true)
      if(final[0]==='medals')assert.ok(proof.has(g.picks.slice().sort().join()))
      assert.equal(g.act(...final),true)
    }
    assert.ok(g.won)
    assert.equal(g.used,g.optimal)
    if(r.groups*r.size===25)assert.equal(g.used,7)
    while(g.pending||g.history.length)g.undo()
    assert.equal(g.used,r.groups)
    assert.ok(!g.started)
  }
})
test('cannot award without proof, recover after wasting the limited race',()=>{
  const g=race.round(race.levels.at(-1))
  for(const a of g.guide())g.act(...a)
  for(const h of g.history[0].slice(0,3))g.act('horse',h)
  g.act('medals')
  assert.ok(g.failed)
  g.back()
  for(const row of g.rows.slice(0,2))g.act('horse',row.at(-1))
  g.act('runHeat')
  assert.ok(g.failed)
  g.back()
  assert.equal(g.used,6)
  assert.equal(g.guide().length,6)
})
