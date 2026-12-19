import test from 'node:test'
import assert from 'node:assert/strict'
import {lamp,verdict} from '../src/lampGame.js'
import {relay,loops,experiment} from '../src/relayGame.js'
import {shake} from '../src/shakeGame.js'
function solve(game,r){
  const g=game.round(r)
  for(let i=0;i<100&&!g.won;i++){
    for(const move of g.guide())assert.equal(g.act(...move),true)
    assert.ok(!g.failed)
  }
  assert.ok(g.won)
  assert.ok((g.used??g.history.length)>=g.optimal)
  while(g.history.length||g.pending)g.undo()
  assert.equal(g.used??g.history.length,0)
  return g
}
test('signal protocol: verify all shorter schedules and account for both possible initial states',()=>{
  for(const r of lamp.levels){
    const g=solve(lamp,r)
    if(r.choices){
      let solutions=0
      for(const [cap,target] of r.choices){
        const safe=[0,...(r.unknown?[1]:[])].every(initial=>{
          const signals=target-initial
          return signals<=(r.n-1)*cap&&Math.ceil(signals/cap)===r.n-1
        })
        assert.equal(verdict(r,[cap,target])==='safe',safe)
        if(safe)solutions++
      }
      assert.equal(solutions,1)
    }else{
      let shortest=Infinity
      function search(t,sent,lit){
        if(!lit&&sent.length===r.n-1){shortest=Math.min(shortest,t);return}
        if(t>=g.optimal)return
        const c=r.tape[t%r.tape.length]
        if(c&&!lit&&!sent.includes(c))search(t+1,sent.concat(c),true)
        if(!c&&lit)search(t+1,sent,false)
        search(t+1,sent,lit)
      }
      search(0,[],false)
      assert.equal(shortest,g.optimal)
      const bad=g.who?2:1
      g.act('lampMove',bad);assert.ok(g.failed);g.back()
      assert.equal(g.used??g.history.length,0)
    }
  }
})
test('relay: reset between players, compare each permutation with direct individual searches',()=>{
  for(const r of relay.levels){
    const g=solve(relay,r)
    const costs=r.boxes.map((_,j)=>{
      let h=j
      for(let n=1;n<=r.n;n++){
        h=r.boxes[h]
        if(h===j)return n
      }
      assert.fail()
    })
    assert.equal(new Set(loops(r.boxes).flat()).size,r.n)
    if(r.analyze){
      assert.equal(g.guide()[0][1],costs.filter(c=>c<=r.n/2).length)
      assert.ok(g.act('seeLoop',0));assert.equal(g.used,0)
      assert.deepEqual(experiment(r.n),experiment(r.n))
    }else{
      assert.equal(g.optimal,costs.slice(0,r.players).reduce((s,n)=>s+n))
      g.act('openRelay',1);assert.ok(g.failed)
      g.back();assert.equal(g.state.who,0)
    }
  }
  assert.equal(relay.round(relay.levels.at(-1)).guide()[0][1],49)
})
test('parties: reconstruct the handshake graph by removing the two extremes',()=>{
  for(const r of shake.levels){
    const g=solve(shake,r),rest=new Set(r.seats),edges=new Map(r.seats.map(h=>[h,new Set()]))
    while(rest.size>2){
      const values=[...rest].filter(h=>h!==g.host)
      const lo=Math.min(...values),hi=Math.max(...values)
      rest.delete(lo);rest.delete(hi)
      g.act('matchGuest',hi);g.act('matchGuest',lo)
      assert.ok(!g.failed)
      for(const other of rest){
        edges.get(hi).add(other);edges.get(other).add(hi)
      }
    }
    for(const v of rest)g.act('matchGuest',v)
    for(const [v,set] of edges)assert.equal(set.size,v===g.host?r.pairs-1:v)
    for(const [a,b] of r.questions)assert.ok(g.act('shook',Number(edges.get(a).has(b))))
    assert.ok(g.won)
    assert.equal(g.used,r.pairs+r.questions.length)
  }
})
