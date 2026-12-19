import test from 'node:test'
import assert from 'node:assert/strict'
import {hats,signal,works} from '../src/hatsGame.js'
import {cards,complete} from '../src/cardsGame.js'

test('one signal suffices in every possible line, and no other offered strategy works',()=>{
  for(const r of hats.levels){
    assert.equal(r.signals.filter(s=>works(s,r.row.length)).length,1)
    for(let mask=0;mask<2**r.row.length;mask++){
      const row=mask.toString(2).padStart(r.row.length,'0')
      const g=hats.round({...r,row})
      if(g.choosing){
        const bad=r.signals.findIndex(s=>!works(s,row.length))
        g.act('hatPlan',bad)
        assert.ok(g.failed);g.undo()
        g.act(...g.guide()[0])
      }
      const odd=row.split('1').length%2===0
      const expected=Number(g.rule==='奇数报黑'?odd:!odd)
      assert.equal(signal(g.rule,row),expected)
      if(!r.automatic){
        g.act('reportHat',1-expected)
        assert.ok(g.failed);g.undo()
        g.act('reportHat',expected)
      }
      assert.deepEqual(g.heard,[expected])
      for(const c of row){
        assert.deepEqual(g.guide()[0],['reportHat',Number(c)])
        g.act(...g.guide()[0])
      }
      assert.ok(g.won&&g.used===g.optimal)
    }
  }
})

test('all possible single flips are identifiable, all border bits are forced',()=>{
  for(const r of cards.levels){
    const n=r.n,goal=complete(n,r.seed)
    for(let j=0;j<n;j++){
      assert.equal(goal.slice(j*n,j*n+n).reduce((a,b)=>a+b)%2,0)
      assert.equal(goal.filter((_,k)=>k%n===j).reduce((a,b)=>a+b)%2,0)
    }
    for(let flip=0;flip<(r.build?1:n*n);flip++){
      const g=cards.round({...r,flip})
      assert.ok(!g.won)
      if(r.build)assert.equal(g.act('flipTile',0),false)
      else assert.equal(g.guide()[0][1],flip)
      const original=g.cards.slice()
      assert.equal(g.optimal,original.filter((v,j)=>v!==goal[j]).length)
      for(let j=0;j<20&&!g.won;j++)g.act(...g.guide()[0])
      assert.ok(g.won)
      assert.deepEqual(g.cards,goal)
      assert.equal(g.history.length,g.optimal)
      while(g.history.length)g.undo()
      assert.deepEqual(g.cards,original)
    }
  }
})
