import test from 'node:test'
import assert from 'node:assert/strict'
import {bidGrid,bidResult,three} from '../src/bidGridGame.js'
import {dollar,rising,falling} from '../src/marketGame.js'
import {firstPrice,secondPrice,allPay,jarBid,unique} from '../src/sealedGame.js'

function solved(game,r){
  const g=game.round(r)
  assert.equal(g.act('unknown',0),false)
  for(let i=0;i<80&&!g.won&&!g.failed;i++)for(const move of g.guide())assert.equal(g.act(...move),true)
  assert.ok(g.won)
  assert.equal(g.points??g.history.length,g.optimal)
  while(g.history.length||g.pending)g.undo()
  assert.ok(!g.won)
  return g
}
for(const game of [rising,falling,dollar])test(game.name+' compare all exit and bid sequences',()=>{
  for(const r of game.levels){
    const g=solved(game,r)
    function search(){
      if(g.done){
        if(game===dollar){
          const {paid,got}=g.history.at(-1)
          assert.equal(g.points,15-paid+(got?r.value:0))
        }else assert.ok(g.state.cash>=0)
        return g.points
      }
      let best=-1
      for(const j of [0,1]){
        if(g.act(game===dollar?'voucherBid':'saleStep',j)){
          best=Math.max(best,search());g.undo()
        }
      }
      return best
    }
    assert.equal(search(),g.optimal)
  }
})
test('bidding for a move: stakes transfer, alternating ties, no shorter win',()=>{
  for(const r of bidGrid.levels){
    const g=solved(bidGrid,r)
    assert.ok(!three(r.start.cells,1)&&!three(r.start.cells,2))
    const seen=new Set()
    function earlier(n){
      if(g.won)return true
      if(!n||g.failed)return false
      const s=g.state,key=s.cells.join('')+':'+s.cash+':'+s.tie
      if(seen.has(key))return false
      seen.add(key)
      for(let bid=0;bid<=s.cash;bid++){
        const move=bidResult(r,s,bid)
        assert.equal(move.tie,move.dog===bid?!s.tie:s.tie)
        assert.equal(move.cash,s.cash+(move.win?-bid:move.dog))
        assert.ok(move.cash>=0&&move.cash<=2*r.n)
        if(move.win){
          for(let j=0;j<9;j++)if(!s.cells[j]){
            assert.ok(g.act('bidRound',bid));assert.ok(g.act('bidPlace',j))
            if(earlier(n-1))return true
            g.undo()
          }
        }else{
          g.act('bidRound',bid)
          if(earlier(n-1))return true
          g.undo()
        }
      }
      return false
    }
    assert.ok(!earlier(g.optimal-1))
  }
})
for(const game of [firstPrice,secondPrice,allPay,jarBid])test(game.name+' settle every envelope, ties and payments',()=>{
  for(const r of game.levels){
    const g=solved(game,r)
    const scores=r.options.map(bid=>{
      g.act('sealedBid',bid)
      let score=0
      for(const m of r.markets){
        const won=m.opponents.every(n=>n<bid||m.priority&&n===bid)
        const price=game===secondPrice?Math.max(...m.opponents):bid
        score+=10+(won?m.value-price:game===allPay?-bid:0)
        assert.ok(Math.abs(m.value-r.estimate)<=m.error)
      }
      assert.equal(g.points,score);g.undo();return score
    })
    assert.equal(Math.max(...scores),g.optimal)
    if(game===secondPrice&&r.options.includes(r.estimate))assert.equal(scores[r.estimate],g.optimal)
  }
})
test('lowest unique number: duplicates removed together; ties and wins',()=>{
  for(const r of unique.levels){
    const g=solved(unique,r)
    assert.ok(g.optimal>=1)
    const scores=r.options.map(j=>{
      g.act('stallNumber',j)
      const tally=r.markets.map(m=>{
        const counts=Array(10).fill(0)
        for(const v of [...m,j])counts[v]++
        const n=counts.indexOf(1)
        return n===-1?undefined:n
      })
      assert.deepEqual(g.results,tally);g.undo()
      return tally.filter(n=>n===j).length
    })
    assert.equal(Math.max(...scores),g.optimal)
  }
})
