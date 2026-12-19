import test from 'node:test'
import assert from 'node:assert/strict'
import {fair,trim,sum,parts} from '../src/fairGame.js'
import {offer} from '../src/offerGame.js'
test('fair division: every favour schedule supports an exact half cut, and both sides choose honestly',()=>{
  for(const r of fair.levels){
    const g=fair.round(r)
    if(r.cut)assert.equal(new Set(parts(r.rows[1],r.cut)).size,1)
    else assert.ok(r.choices.some(j=>new Set(parts(r.rows[0],j)).size===1))
    const scores=[]
    for(const j of r.choices){
      g.act('shareCake',j)
      const dog=parts(r.rows[1],r.cut||j)
      const mine=r.cut?j:Number(dog[0]>=dog[1])
      scores.push(parts(r.rows[0],r.cut||j)[mine])
      assert.equal(g.points,scores.at(-1))
      assert.equal(g.won,g.points*2>=sum(r.rows[0]))
      g.undo()
    }
    assert.equal(g.optimal,Math.max(...scores))
    assert.ok(g.optimal>=r.half)
  }
})
test('last diminisher: all three receive at least a third by their own valuations',()=>{
  for(const r of trim.levels){
    const g=trim.round(r)
    for(const s of r.steps){
      const row=r.rows[s.p]
      if(!s.rest&&!s.choose){
        const n=parts(row,s.correct[0])[0]
        if(!s.prior||sum(row)<3*parts(row,s.prior)[0])assert.equal(n*3,sum(row))
        else assert.equal(s.correct[0],s.prior)
      }
      assert.equal(g.act(...g.guide()[0]),true)
    }
    assert.ok(g.won)
    assert.equal(g.used,g.optimal)
    if(r.last===4){
      const {p,owner,prior,split}=g.step
      const cutter=r.steps[3].p
      assert.equal(new Set(parts(r.rows[cutter].slice(prior),split-prior)).size,1)
      for(const choice of g.step.correct){
        for(const [j,row] of r.rows.entries()){
          const earned=j===owner?sum(row.slice(0,prior)):parts(row.slice(prior),split-prior)[j===p?choice:1-choice]
          assert.ok(earned*3>=sum(row))
        }
      }
    }
  }
})
test('ultimatum: all possible acceptance thresholds and both receiver decisions',()=>{
  for(const r of offer.levels){
    const g=offer.round(r)
    for(const j of r.choices){
      g.act('offerGold',j)
      assert.equal(g.won,r.receive?!!j===(r.offer>=r.low):r.notes.every(([,hi])=>j>=hi))
      assert.ok(g.points<=g.optimal)
      g.undo()
    }
    g.act(...g.guide()[0]);assert.ok(g.won);assert.equal(g.points,g.optimal)
  }
})
