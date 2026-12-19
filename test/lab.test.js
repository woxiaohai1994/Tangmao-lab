import test from 'node:test'
import assert from 'node:assert/strict'
import {beads,evaluateBeads} from '../src/beadsGame.js'
import {eggs,tries} from '../src/eggGame.js'

function solve(g){
  for(let j=0;j<80&&!g.won;j++)for(const a of g.guide())assert.equal(g.act(...a),true)
  assert.ok(g.won)
  assert.equal(g.history.length,g.optimal)
  while(g.history.length)g.undo()
  assert.ok(!g.won&&!g.failed)
}
function match(a,b){
  let n=0
  for(const c of new Set(a))n+=Math.min(a.split(c).length-1,b.split(c).length-1)
  return n+9*[...a].filter((c,k)=>c===b[k]).length
}
function trialCount(r){
  const choices=Array.from({length:r.colors**r.size},(_,n)=>n.toString(r.colors).padStart(r.size,'0'))
    .filter(s=>r.repeat||new Set(s).size===r.size)
  const scores=choices.map(a=>choices.map(b=>match(a,b)))
  const ids=choices.map((_,k)=>k)
  function keep(set,guess){
    const bins={}
    for(const id of set)(bins[scores[guess][id]]??=[]).push(id)
    return Object.values(bins).sort((a,b)=>b.length-a.length)[0]
  }
  const base=r.example?keep(ids,choices.indexOf(r.example)):ids
  const queue=[[base,1]],seen=new Set()
  for(const [set,step] of queue){
    if(set.length===1)return step
    for(const j of ids){
      const group=keep(set,j),key=group.join()
      if(group.length===set.length||seen.has(key))continue
      seen.add(key)
      queue.push([group,step+1])
    }
  }
}
test('duplicated colours, exact before partial, trial tree shortest path',()=>{
  assert.equal(evaluateBeads('0022','2112'),11)
  assert.equal(evaluateBeads('0122','2201'),4)
  assert.equal(evaluateBeads('2222','2001'),10)
  for(const r of beads.levels){
    const g=beads.round(r)
    assert.equal(g.optimal,trialCount(r))
    solve(g)
  }
})
test('one-use colours and repeated trials do not change the record',()=>{
  const g=beads.round(beads.levels[2])
  g.act('insertGem',0)
  assert.equal(typeof g.act('insertGem',0),'string')
  g.act('insertGem',1)
  assert.equal(typeof g.act('tryGems'),'string')
  assert.equal(g.history.length,0)
  solve(g)
})
test('compare egg thresholds with minimax for all 100 heights and verify both kinds of feedback',()=>{
  const table=[[0,...Array(100).fill(Infinity)],[0],[0]]
  for(let eggs=1;eggs<=2;eggs++)for(let n=1;n<=100;n++){
    const costs=Array.from({length:n},(_,j)=>1+Math.max(table[eggs-1][j],table[eggs][n-j-1]))
    table[eggs][n]=Math.min(...costs)
    assert.equal(tries(n,eggs),table[eggs][n])
  }
  for(const r of eggs.levels){
    const g=eggs.round(r)
    assert.equal(g.optimal,table[r.eggs][r.floors])
    assert.equal(g.act('dropEgg',0),false)
    solve(g)
    for(let j=1;j<=r.floors;j++){
      g.act('dropEgg',j)
      assert.equal(g.state.broke,table[r.eggs-1][j-1]>=table[r.eggs][r.floors-j])
      g.undo()
    }
  }
  const g=eggs.round(eggs.levels.at(-1))
  assert.equal(g.optimal,14)
  g.act('dropEgg',100);g.act('dropEgg',99)
  assert.ok(g.failed)
  g.back();assert.equal(g.state.eggs,2);solve(g)
})
