import test from 'node:test'
import assert from 'node:assert/strict'
import {dilemma,narrow,netFish} from '../src/partnersGame.js'
import {guess} from '../src/guessGame.js'
import {pool} from '../src/poolGame.js'
import {defense} from '../src/defenseGame.js'

function solve(game,r){
  const g=game.round(r)
  for(let i=0;i<12&&!g.won&&!g.failed;i++)for(const a of g.guide())assert.equal(g.act(...a),true)
  assert.ok(g.won,r.title);assert.equal(g.points,g.optimal)
  while(g.history.length||g.pending)g.undo()
  assert.ok(!g.won)
  return g
}
for(const game of [dilemma,narrow,netFish])test(game.name+' response fixed before current move and every possible history scored',()=>{
  for(const r of game.levels){
    const g=solve(game,r)
    function best(){
      if(g.done)return g.points
      const results=[],choices=[]
      for(const j of [0,1]){
        g.act('choosePlan',j)
        const last=g.history.at(-1)
        choices.push(last.dog)
        assert.deepEqual(last.gain,r.pay[j*2+last.dog])
        assert.equal(g.points,g.totals[0]+(r.team?g.totals[1]:0))
        results.push(best())
        g.undo()
      }
      assert.equal(choices[0],choices[1])
      return Math.max(...results)
    }
    assert.equal(best(),g.optimal)
  }
})
test('public pool: exhaustive choices, retained stars and half stars',()=>{
  for(const r of pool.levels){
    const g=solve(pool,r)
    function best(){
      if(g.done)return g.points
      let max=0
      for(let j=0;j<=r.budget;j++){
        g.act('poolGive',j)
        const {mine,total,pool,others}=g.history.at(-1)
        const shares=[j,...others].map(v=>r.budget-v+pool/2)
        assert.equal(shares[0]*2,mine)
        assert.equal(shares.reduce((a,b)=>a+b)*2,total)
        max=Math.max(max,best());g.undo()
      }
      return max
    }
    assert.equal(best(),g.optimal)
  }
})
test('guess: count the player; boundaries, ties and numeric edits',()=>{
  for(const r of guess.levels){
    const g=solve(guess,r)
    let best=-Infinity
    for(const j of r.options||Array.from({length:101},(_,j)=>j)){
      const all=[...r.others,j],t=all.reduce((a,b)=>a+b)*2/(3*all.length)
      const d=Math.abs(j-t)
      if(r.options)g.act('guessPick',j)
      else{
        for(const c of String(j))g.act('guessDigit',Number(c))
        g.act('guessLock')
      }
      assert.equal(g.won,all.every(v=>Math.abs(v-t)>=d-1e-9))
      if(g.won)best=Math.max(best,100-Math.ceil(d-1e-9))
      while(g.history.length||g.pending)g.undo()
    }
    assert.equal(best,g.optimal)
  }
})
test('defense: all troop splits, each matchup and win condition',()=>{
  for(const r of defense.levels){
    const g=solve(defense,r)
    assert.ok(r.rivals.every(row=>row.reduce((a,b)=>a+b)===r.n))
    let best=-1
    for(let a=0;a<=r.n;a++)for(let b=0;b<=r.n-a;b++){
      g.act('guardCount',a);g.act('guardCount',b)
      const team=[a,b,r.n-a-b]
      const score=r.rivals.flatMap(row=>row.map((n,i)=>Math.sign(team[i]-n)))
      assert.equal(g.won,score.reduce((a,b)=>a+b)>0)
      if(g.won)best=Math.max(best,score.filter(x=>x>0).length)
      g.undo();g.undo()
    }
    assert.equal(g.optimal,best)
  }
})
