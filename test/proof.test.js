import assert from 'node:assert/strict'
import test from 'node:test'
import {domino} from '../src/dominoGame.js'
import {blind} from '../src/blindGame.js'
import {locker} from '../src/lockerGame.js'
import {lizard} from '../src/lizardGame.js'

function solved(game,r){
  const g=game.round(r)
  for(let i=0;!g.won&&i<60;i++)for(const a of g.guide())assert.equal(g.act(...a),true)
  assert.ok(g.won)
  assert.equal(g.used??g.history.length,g.optimal)
  return g
}
test('domino: verify physical tilings and impossibility certificates; score cannot reveal feasibility',()=>{
  for(const r of domino.levels){
    const g=solved(domino,r)
    if(r.ask)assert.equal(g.optimal,1)
    if(g.reason==null){
      assert.equal(new Set(g.tiles.flat()).size,r.open.length)
      for(const [j,k] of g.tiles)assert.equal(Math.abs(r.x(j)-r.x(k))+Math.abs(r.y(j)-r.y(k)),1)
    }else{
      const diff=r.open.reduce((a,j)=>a+(r.dark(j)?1:-1),0)
      assert.ok(g.reason===0?r.open.length%2:g.reason===1?diff>0:diff<0)
    }
    g.undo();assert.ok(!g.won)
  }
})
test('hidden coins: verify every choice against all possible splits and check displayed counterexamples',()=>{
  for(const r of blind.levels){
    solved(blind,r)
    for(const k of r.choices)for(let f=0;f<4;f++){
      const g=blind.round(r)
      if(!r.fixed)g.act('blindSize',k)
      g.act('blindFlip',f)
      let works=true
      for(let x=0;x<=k;x++){
        const y=r.heads-x
        if(y>=0&&y<=r.n-k)works&&=([1,3].includes(f)?k-x:x)===([2,3].includes(f)?r.n-k-y:y)
      }
      assert.equal(g.won,works)
      if(!works){assert.notEqual(g.bad.l,g.bad.r);g.back();assert.ok(!g.failed)}
    }
  }
})
test('lockers: simulate every round and check free inspection and pagination',()=>{
  for(const r of locker.levels){
    const g=solved(locker,r),open=new Set()
    for(let step=1;step<=r.turns;step++)for(let j=step;j<=r.n;j+=step)if(!open.delete(j))open.add(j)
    assert.deepEqual(g.on,open)
    g.undo()
    const n=g.history.length
    g.act('lockerLook');g.act('lockerPick',1)
    assert.equal(g.history.length,n);assert.equal(g.inspect,1)
  }
})
test('chameleons: independent exhaustive reachability, including impossible totals',()=>{
  for(const r of lizard.levels){
    const g=solved(lizard,r),seen=new Set([r.counts.join()]),q=[[r.counts,0]],ends=new Set()
    let shortest=Infinity
    for(const [c,d] of q){
      if(c.filter(Boolean).length===1){ends.add(c.findIndex(Boolean));shortest=Math.min(shortest,d)}
      for(const [i,j,k] of [[0,1,2],[1,2,0],[2,0,1]]){
        if(!c[i]||!c[j])continue
        const a=c.slice();a[i]--;a[j]--;a[k]+=2
        if(!seen.has(a.join())){seen.add(a.join());q.push([a,d+1])}
      }
    }
    if(!r.predict)assert.equal(shortest,g.optimal)
    else for(let j=0;j<4;j++){g.undo();g.act('mixPair',j);assert.equal(g.won,j===3?!ends.size:ends.has(j))}
  }
})
