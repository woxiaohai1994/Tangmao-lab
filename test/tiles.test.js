import test from 'node:test'
import assert from 'node:assert/strict'
import {isles} from '../src/islesGame.js'
import {camp,paired} from '../src/campGame.js'
import {beacon} from '../src/beaconGame.js'

for(const game of [isles,camp,beacon]){
  test(game.name+' accepts a witness, rejects invalid taps and rolls back each step',()=>{
    for(const r of game.levels){
      const g=game.round(r)
      assert.ok(!g.won)
      assert.equal(g.act(g.guide()[0][0],-1),false)
      for(let k=0;!g.won&&k<100;k++)for(const m of g.guide())assert.equal(g.act(...m),true)
      assert.ok(g.won,r.title)
      assert.equal(g.history.length,g.optimal)
      while(g.history.length)g.undo()
      assert.ok(!g.won&&!g.pending)
      assert.ok(g.on?!g.on.size:g.counts.every(c=>!c))
    }
  })
}
test('isles: both ends counted, crossing and disconnected islands rejected',()=>{
  for(const r of isles.levels){
    assert.ok(!('-1' in r.target))
    assert.ok(r.target.every(n=>n<=2))
    assert.equal(isles.round(r).optimal,r.needs.reduce((s,x)=>s+x)/2)
  }
  const g=isles.round(isles.levels[3])
  for(const n of [0,2,0,2,3,5,3,5])assert.equal(g.act('joinIsle',n),true)
  assert.ok(g.full&&!g.won)
  const h=isles.round(isles.levels[11])
  for(const j of [6,11,2])assert.equal(h.act('joinIsle',j),true)
  assert.match(h.act('joinIsle',14),/相交/)
  assert.equal(h.history.length,1)
  h.undo();assert.ok(!h.pending)
})
test('camp: pair every tent to its own adjacent tree, with no diagonal contact',()=>{
  for(const r of camp.levels){
    const near=(a,b)=>Math.abs(r.x(a)-r.x(b))+Math.abs(r.y(a)-r.y(b))===1
    function assign(i,left){
      return !left.length||left.some(j=>near(j,r.solution[i])&&assign(i+1,left.filter(k=>k!==j)))
    }
    assert.ok(assign(0,r.trees))
    for(const j of r.solution)for(const k of r.solution)if(j!==k)
      assert.ok(Math.max(Math.abs(r.x(j)-r.x(k)),Math.abs(r.y(j)-r.y(k)))>1)
    assert.equal(r.trees.length,camp.round(r).optimal)
  }
  assert.ok(!paired({trees:[0,1],near:[[],[],[0],[0]]},[2,3]))
  assert.ok(paired({trees:[0,1],near:[[],[],[0,1],[0]]},[2,3]))
})
test('beacon: independent ray tracing excludes every shorter cover, accepts other solutions',()=>{
  for(const r of beacon.levels){
    const rays=r.all.map(j=>{
      const set=[j]
      for(const d of [1,-1,r.w,-r.w]){
        for(let k=j+d;r.open.includes(k)&&(Math.abs(d)>1||r.y(k)===r.y(j));k+=d)set.push(k)
      }
      return set.sort((a,b)=>a-b)
    })
    for(const j of r.open)assert.deepEqual([...r.beams[j]].sort((a,b)=>a-b),rays[j])
    function possible(lit,n){
      if(lit.size===r.open.length)return true
      if(!n)return false
      const dark=r.open.filter(j=>!lit.has(j)).sort((a,b)=>rays[a].length-rays[b].length)
      return rays[dark[0]].some(j=>!lit.has(j)&&possible(new Set([...lit,...rays[j]]),n-1))
    }
    assert.equal(possible(new Set(),beacon.round(r).optimal-1),false,r.title)
  }
  const g=beacon.round(beacon.levels[0])
  g.act('tileTap',1);assert.equal(typeof g.act('tileTap',0),'string')
  g.act('tileTap',2);assert.ok(g.won&&g.history.length>g.optimal)
})
import {mosaic} from '../src/mosaicGame.js'
import {pasture} from '../src/pastureGame.js'

test('nonogram: annotations and colour are independent; clues fix the number of painted squares',()=>{
  for(const r of mosaic.levels){
    const g=mosaic.round(r)
    g.act('paintMode');g.act('paintCell',r.solution[0])
    assert.equal(g.used,0)
    for(let i=0;i<60&&!g.won;i++)for(const a of g.guide())assert.equal(g.act(...a),true)
    assert.ok(g.won)
    assert.equal(g.used,g.optimal)
    for(const clues of [r.clues.slice(0,r.h),r.clues.slice(r.h)])assert.equal(clues.flat().reduce((a,b)=>a+b),g.optimal)
    for(let k=0;k<r.lines.length;k++){
      const line=r.lines[k].map(j=>g.on.has(j)?'1':'0').join('')
      assert.deepEqual(line.split(/0+/).filter(Boolean).map(s=>s.length),r.clues[k].filter(Boolean))
    }
    g.undo();assert.ok(!g.won)
  }
})
test('rectangles: exact area, disjoint cover, alternate solutions and removal',()=>{
  for(const r of pasture.levels){
    const g=pasture.round(r)
    for(let i=0;i<g.optimal;i++)for(const a of g.guide())assert.equal(g.act(...a),true)
    assert.ok(g.won)
    assert.equal(g.history.length,Object.keys(r.clues).length)
    assert.equal(new Set(g.plots.flat()).size,r.w*r.h)
    for(const p of g.plots){
      assert.equal(p.length,new Set(p.map(r.x)).size*new Set(p.map(r.y)).size)
      assert.deepEqual(p.map(j=>r.clues[j]).filter(Boolean),[p.length])
    }
    g.undo();assert.ok(!g.won)
  }
  const g=pasture.round(pasture.levels[0])
  for(const j of [0,2,2])g.act('fenceCorner',j)
  assert.equal(g.plots.length,0)
  g.undo()
  for(const j of [1,3])g.act('fenceCorner',j)
  assert.ok(g.won)
})
