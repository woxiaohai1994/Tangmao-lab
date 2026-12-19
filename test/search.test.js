import test from 'node:test'
import assert from 'node:assert/strict'
import {ray,trace,layouts} from '../src/rayGame.js'
import {proof} from './rayProof.js'
import {chase} from '../src/chaseGame.js'

test('beam stops, exits, bends away and reflects at entry or between two beads',()=>{
  const r={size:3,bend:true}
  assert.equal(trace(r,[4],1),-1)
  assert.equal(trace(r,[4],0),3)
  assert.equal(trace(r,[0],1),1)
  assert.equal(trace(r,[1,7],1),1)
  assert.equal(trace(r,[8],0),6)
})
test('all shortest certificates and public hints yield playable solutions',()=>{
  for(const r of ray.levels){
    const path=proof(r),g=ray.round(r)
    assert.equal(path.length,g.optimal)
    for(const p of path){
      assert.ok(!g.proven)
      assert.equal(g.act('shineRay',p),true)
      assert.equal(g.act('shineRay',p),false)
    }
    assert.ok(g.proven)
    for(let j=0;j<10&&!g.won;j++)g.act(...g.guide()[0])
    assert.equal(g.won,true)
    while(g.history.length)g.undo()
    assert.equal(g.used,0)
    assert.equal(g.marks.length,0)
    assert.deepEqual(g.guide(),ray.round({...r,seed:r.seed+1}).guide())
    for(let j=0;j<30&&!g.won;j++)g.act(...g.guide()[0])
    assert.ok(g.won&&g.used>=g.optimal)
  }
})
test('indistinguishable pairs can both win, no unproved guess accepted',()=>{
  const r=ray.levels[8],rows=layouts(r)
  for(let a=0;a<8;a++)for(let b=a+1;b<9;b++){
    const seed=rows.findIndex(row=>row.readings.every((v,p)=>v===trace(r,[a,b],p)))
    if(rows[seed].balls.join()===[a,b].join())continue
    const g=ray.round({...r,seed})
    g.act('rayMark',a);g.act('rayMark',b)
    g.act('shineRay',0);g.act('confirmRay')
    assert.ok(g.failed);g.back()
    for(let j=1;j<12;j++)g.act('shineRay',j)
    g.act('confirmRay')
    assert.ok(g.won)
    return
  }
  assert.fail('expected two layouts with equal observations')
})

// Independent depth-bounded search. A forced capture must work even if
// the crab stays still, and no shorter plan may work against every reply.
function guaranteed(r,depth){
  const memo=new Map()
  const step=r.xy.map((_,i)=>[i])
  for(const path of r.links)path.slice(1).forEach((v,j)=>{
    step[v].push(path[j]);step[path[j]].push(v)
  })
  function win(a,b,c,t){
    if(a===c||b===c)return true
    if(!t)return false
    const key=[a,b,c,t].join()
    if(!memo.has(key))memo.set(key,step[a].some(x=>(step[b]||[-1]).some(y=>x!==y&&
      (x===c||y===c||step[c].every(z=>win(x,y,z,t-1))))))
    return memo.get(key)
  }
  return win(r.cats[0],r.cats[1]??-1,r.crab,depth)
}
test('pursuit optima, single and joint moves, undo and forced recovery',()=>{
  for(const r of chase.levels){
    const g=chase.round(r)
    assert.ok(guaranteed(r,g.optimal))
    assert.ok(!guaranteed(r,g.optimal-1))
    assert.equal(g.act('pursue',-1),false)
    if(r.timed){
      for(let j=0;j<g.limit;j++)for(const h of g.state.cats)g.act('pursue',h)
      assert.ok(g.failed)
      g.back()
      assert.ok(!g.late)
    }
    for(let k=0;k<12&&!g.won;k++)for(const move of g.guide())assert.equal(g.act(...move),true)
    assert.ok(g.won)
    assert.equal(g.history.length,g.optimal)
    while(g.history.length)g.undo()
    assert.equal(g.state,r)
  }
})
