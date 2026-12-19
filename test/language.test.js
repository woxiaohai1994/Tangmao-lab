import test from 'node:test'
import assert from 'node:assert/strict'
import {truth,answers,meaning} from '../src/truthGame.js'
import {gate,strategy,cases,reply,question} from '../src/gateGame.js'

test('every testimony puzzle admits one set of badges, including silent residents',()=>{
  assert.equal(meaning(['both',0,1],[0,1]),false)
  assert.equal(meaning(['some',0,1],[0,1]),true)
  assert.deepEqual(answers(truth.levels[4]),[[0,1]])
  for(const r of truth.levels){
    const g=truth.round(r),choices=answers(r)
    assert.equal(choices.length,1)
    assert.equal(g.act('checkTruth'),false)
    choices[0].forEach((v,j)=>g.act('badge',2*j+1-v))
    g.act('checkTruth');assert.ok(g.failed)
    g.back();while(g.history.length)g.undo()
    assert.equal(g.used,0)
    for(let j=0;j<=r.claims.length;j++)g.act(...g.guide()[0])
    assert.ok(g.won)
    assert.equal(g.used,r.claims.length)
  }
})

test('guard questions must determine the door even if identities and exits change',()=>{
  for(const r of gate.levels){
    const worlds=cases(r.mode)
    assert.equal(r.options.filter((_,j)=>strategy(r,j)).length,1)
    r.options.forEach((code,j)=>{
      assert.ok(!question(code).includes('undefined'))
      for(const [seed,w] of worlds.entries()){
        const g=gate.round({...r,seed})
        assert.equal(g.act('gatePick',0),false)
        g.act('gateAsk',j)
        const truth=code.endsWith('L')?w.exit===0:code.endsWith('R')?w.exit===1:code.endsWith('T')?w.cat:w.dog
        const falseCount=[...('A'+code.slice(0,-1))].filter(key=>!(key==='A'?w.cat:w.dog)).length
        assert.equal(g.yes,falseCount%2?!truth:truth)
        assert.equal(g.act('gateAsk',j),false)
        const uncertain=worlds.some(v=>v.exit!==w.exit&&reply(code,v)===g.yes)
        g.act('gatePick',w.exit)
        assert.equal(g.failed,uncertain)
        if(uncertain){
          g.back()
          g.act(...g.guide()[0]);g.act(...g.guide()[0])
          assert.ok(g.won&&g.used>g.optimal)
        }
        g.undo()
        assert.ok(!g.won)
      }
    })
  }
})

import {house,possibilities,meets} from '../src/houseGame.js'

test('one village layout per puzzle, minimum swaps from permutation cycles',()=>{
  for(const r of house.levels){
    const solutions=possibilities(r.start).filter(p=>r.clues.every(c=>meets(p,c)))
    assert.equal(solutions.length,1)
    const target=solutions[0],g=house.round(r),seen=new Set()
    let cycles=0
    for(const x of r.start)if(!seen.has(x)){
      cycles++
      let y=x
      while(!seen.has(y)){seen.add(y);y=target[r.start.indexOf(y)]}
    }
    assert.equal(g.optimal,r.start.length-cycles)
    assert.ok(g.optimal>0)
    g.act('moveHome',0)
    if(r.n!==r.start.length)assert.equal(typeof g.act('moveHome',r.n),'string')
    g.undo()
    for(let j=0;j<12&&!g.won;j++)for(const a of g.guide())g.act(...a)
    assert.ok(g.won)
    assert.equal(g.history.length,g.optimal)
    while(g.history.length)g.undo()
    assert.equal(g.cards.join(''),r.start)
  }
})

import {birthday} from '../src/dateGame.js'
test('check each announcement on the previous candidate set; no skipping to a lucky date',()=>{
  for(const r of birthday.levels){
    const g=birthday.round(r)
    for(const code of r.line){
      const k='MmC'.includes(code)?0:1
      const freq=[0,1].map(p=>g.left.reduce((map,j)=>{
        const value=r.dates[j][p]
        map[value]=(map[value]||0)+1
        return map
      },{}))
      const invalid=new Set(g.left.filter(j=>freq[1-k][r.dates[j][1-k]]===1).map(j=>r.dates[j][k]))
      const next=g.left.filter(j=>{
        const key=r.dates[j][k],unique=freq[k][key]===1
        return 'CI'.includes(code)?!unique&&!invalid.has(key):unique==='MD'.includes(code)
      })
      assert.ok(next.length&&next.length<g.left.length)
      g.act('strikeDate',next[0]);g.act('checkDates')
      assert.ok(g.failed)
      g.back();g.undo()
      for(let j=0;j<=r.dates.length&&g.left.length!==next.length;j++)g.act(...g.guide()[0])
      assert.deepEqual(g.left,next)
    }
    assert.ok(g.won&&g.used===g.optimal)
    if(r===birthday.levels.at(-1))assert.deepEqual(r.dates[g.left[0]],[7,16])
    while(g.history.length)g.undo()
    assert.equal(g.step,0)
  }
})

import {mud,infer} from '../src/mudGame.js'
test('mud statements independently enumerate possible worlds after each public round',()=>{
  for(const r of mud.levels){
    const worlds=Array.from({length:2**r.n},(_,k)=>k).filter(k=>k.toString(2).split('1').length>r.min)
    for(const scene of r.scenes){
      let possible=new Set(worlds)
      function raised(k){
        let hands=0
        for(let j=0;j<r.n;j++)if(k&1<<j&&!possible.has(k^(1<<j)))hands|=1<<j
        return hands
      }
      for(let j=0;j<scene.silent;j++)possible=new Set([...possible].filter(k=>!raised(k)))
      const seen=parseInt(scene.visible.join('')+'0',2)
      const valid=[seen,seen+1].filter(k=>possible.has(k)&&(!scene.raised||raised(k)===seen))
      assert.ok(valid.length)
      assert.equal(infer(r,scene),valid.length===2?2:valid[0]%2)
    }
    const g=mud.round(r)
    g.act('mudReply',(g.guide()[0][1]+1)%3)
    assert.ok(g.failed);g.back()
    for(const scene of r.scenes)g.act(...g.guide()[0])
    assert.ok(g.won&&g.used===g.optimal+1)
    g.undo();assert.ok(!g.won)
  }
})
