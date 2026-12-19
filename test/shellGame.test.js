import test from 'node:test'
import assert from 'node:assert/strict'
import {shellRound,shellCounts,shellLevels,shellRule,openingLine} from '../src/shellGame.js'

test('the child can take the final shell, never twice in a row or past zero',()=>{
  const r=shellRound()
  for(const n of [0,3,-1,1.5,NaN])assert.equal(r.take(n),false)
  r.reply(1)
  assert.equal(r.left,2)
  r.take(1)
  assert.equal(r.take(1),false)
  r.reply(1)
  assert.equal(r.winner,'pet')
  assert.equal(r.take(1),false)
  r.undo()
  assert.deepEqual(r.moves,[])
  r.take(2)
  r.reply(1)
  assert.equal(r.winner,'child')
  r.undo()
  assert.equal(r.left,2)
})

test('4 and 5 need different openings, both replies from 3 leave a winning move',()=>{
  for(const [level,first] of [[1,1],[2,2]]){
    for(const reply of [1,2]){
      const r=shellRound(level)
      assert.ok(r.take(first))
      assert.equal(r.left,3)
      r.reply(reply)
      assert.equal(r.left,3-reply)
      if(r.left===1)assert.equal(r.take(2),false)
      r.take(r.left)
      assert.equal(r.winner,'child')
      r.undo()
      assert.deepEqual(r.moves,[first,reply])
      r.undo()
      assert.equal(r.left,shellCounts[level])
    }
  }
})

test('the pet wins against either mistake after leaving it 4, undo restores each full turn',()=>{
  for(const n of [1,2]){
    const r=shellRound(2)
    r.take(1)
    r.reply(2)
    assert.equal(r.left,3)
    r.take(n)
    r.reply(1)
    assert.equal(r.winner,'pet')
    r.undo()
    assert.equal(r.left,3)
    r.undo()
    assert.equal(r.left,5)
  }
  const r=shellRound(1)
  r.take(2)
  r.reply(1)
  assert.equal(r.winner,'pet')
})

// A second solver checks positions by simulating legal moves.
function oracle({options,loseLast}){
  const cache=new Map()
  function wins(n){
    if(!n)return loseLast
    if(!cache.has(n))cache.set(n,options.some(k=>k<=n&&!wins(n-k)))
    return cache.get(n)
  }
  return wins
}

test('openings include forced wins for both sides, and rules match what is read aloud',()=>{
  assert.equal(shellLevels.length,30)
  assert.deepEqual(shellCounts.slice(0,5),[2,4,5,7,8])
  assert.equal(new Set(shellLevels.map(l=>JSON.stringify(l))).size,30)
  const openings=new Set()
  for(const [level,rules] of shellLevels.entries()){
    const {count,options,chooseFirst,loseLast}=rules
    const r=shellRound(level),wins=oracle(rules)
    assert.equal(chooseFirst,level>=5)
    assert.equal(options[0],1)
    assert.equal(shellRule(rules).includes('就输'),loseLast)
    assert.equal(openingLine(rules).includes('谁先拿'),chooseFirst)
    if(!chooseFirst){assert.ok(wins(count));continue}
    const starter=wins(count)?'child':'pet'
    openings.add(starter+loseLast)
    assert.equal(r.advice().starter,starter)
    assert.equal(r.take(1),false)
    assert.ok(r.begin(starter))
    assert.equal(r.begin('pet'),false)
  }
  assert.equal(openings.size,4)
})

test('the pet will force a win from every winning opening, with no illegal moves or artificial rescue',()=>{
  for(const [level,rules] of shellLevels.entries()){
    const {count,options}=rules
    const wins=oracle(rules)
    for(const variation of [1,2,3,4]){
      const r=shellRound(level)
      if(rules.chooseFirst)r.begin(wins(count)?'pet':'child')
      const expected=rules.chooseFirst?'pet':'child'
      while(r.left){
        const left=r.left
        if(r.petTurn){
          r.reply(variation)
          assert.ok(options.includes(left-r.left)&&r.left>=0)
          if(wins(left))assert.ok(!wins(r.left))
        }else{
          assert.equal(r.take(0),false)
          assert.equal(r.take(left+1),false)
          const legal=options.filter(n=>n<=left)
          const n=wins(left)?legal.find(k=>!wins(left-k)):legal[variation%legal.length]
          assert.ok(r.take(n))
        }
      }
      assert.equal(r.winner,expected)
      if(rules.chooseFirst)assert.equal(r.advice().index,-1)
    }
  }
})

test('right starter plus optimal decisions win all 30 rounds, including forced last shells',()=>{
  for(const [level,rules] of shellLevels.entries()){
    const wins=oracle(rules)
    for(let variation=1;variation<=4;variation++){
      const r=shellRound(level)
      if(rules.chooseFirst)r.begin(r.advice().starter)
      while(r.left){
        if(r.petTurn)r.reply(variation)
        else{
          const {left,take,index,keep,pairs}=r.advice()
          assert.equal(index,r.moves.length)
          assert.equal(left,r.left)
          assert.ok(r.take(take))
          assert.equal(r.left,keep)
          assert.ok(!wins(keep))
          assert.deepEqual(pairs.map(([n])=>n),rules.options.filter(n=>n<=keep))
          for(const [a,b] of pairs){
            if(!b)assert.ok(rules.loseLast&&keep===a)
            else assert.ok(rules.options.includes(b)&&!wins(keep-a-b))
          }
        }
      }
      assert.equal(r.winner,'child')
      assert.equal(r.petTurn,!rules.loseLast)
      assert.equal(r.take(1),false)
      r.undo()
      assert.equal(r.winner,'')
      assert.equal(r.petTurn,false)
    }
  }
})

test('choosing second, undo and returning to the decision before a forced loss',()=>{
  const r=shellRound(5)
  r.begin('pet');r.reply()
  r.undo()
  assert.equal(r.starter,'')
  r.begin('child');r.take(1);r.reply()
  r.rewind(r.advice().index)
  assert.equal(r.starter,'')
  assert.equal(r.left,8)
  const hard=shellRound(29)
  hard.begin('child')
  assert.equal(hard.take(2),false)
  assert.ok(hard.take(8))
  hard.reply()
  const decision=hard.advice()
  assert.equal(decision.index,2)
  const wins=oracle(hard.rules)
  const mistake=hard.rules.options.find(n=>wins(hard.left-n))
  hard.take(mistake)
  while(hard.left){
    if(hard.petTurn)hard.reply()
    else hard.take(1)
  }
  assert.equal(hard.winner,'pet')
  assert.deepEqual(hard.advice(),decision)
  hard.rewind(decision.index)
  assert.equal(hard.left,decision.left)
  assert.ok(hard.take(decision.take))
})
