import test from 'node:test'
import assert from 'node:assert/strict'
import {frogs} from '../src/frogGame.js'
import {hanoi} from '../src/hanoiGame.js'

// Search forwards using stacks and token positions, independent of reverse tables.
function next(r,s){
  const result=[]
  if(r.pegs){
    const top=Array(r.pegs).fill(Infinity)
    for(let j=s.length-1;j>=0;j--)top[s[j]]=j
    top.forEach((disk,k)=>top.forEach((other,p)=>{
      if(disk>=other)return
      if(r.mode==='near'&&Math.abs(p-k)!==1)return
      if(r.mode==='cycle'&&(k+1)%r.pegs!==p)return
      const child=s.split('')
      child[disk]=String(p)
      result.push(child.join(''))
    }))
  }else{
    for(let j=0;j<s.length;j++)for(const step of [1,2]){
      const k=j+(s[j]==='A'?step:-step)
      if(s[k]==='_'&&s[j]!=='_'){
        const child=s.split('')
        child[k]=s[j];child[j]='_'
        result.push(child.join(''))
      }
    }
  }
  return result
}
function minimum(r){
  const queue=[r.start],distances=new Map([[r.start,0]])
  for(const state of queue){
    if(state===r.goal)return distances.get(state)
    for(const s of next(r,state))if(!distances.has(s)){
      distances.set(s,distances.get(state)+1)
      queue.push(s)
    }
  }
}
for(const game of [hanoi,frogs]){
  test(game.name+' full set of boards, independent minimum, legal guide and reversibility',()=>{
    for(const r of game.levels){
      const g=game.round(r)
      assert.equal(minimum(r),g.optimal,r.title)
      assert.ok(g.optimal>0)
      for(let j=0;j<g.optimal;j++){
        const valid=next(r,g.state)
        for(const input of g.guide())assert.equal(g.act(...input),true)
        assert.ok(valid.includes(g.state))
      }
      assert.equal(g.won,true)
      assert.equal(g.state,r.goal)
      assert.equal(g.history.length,g.optimal)
      while(g.history.length)g.undo()
      assert.equal(g.state,r.start)
    }
  })
}
test('Hanoi rejects oversized discs and wrong direction with no extra charges',()=>{
  const g=hanoi.round(hanoi.levels[0])
  assert.equal(g.act('peg',99),false)
  for(const j of [0,1,0])g.act('peg',j)
  assert.match(g.act('peg',1),/大盘/)
  assert.equal(g.history.length,1)
  g.undo()
  assert.equal(g.pending,false)
  assert.equal(g.history.length,1)
  const h=hanoi.round(hanoi.levels[15])
  h.act('peg',0)
  assert.match(h.act('peg',2),/箭头/)
  assert.equal(h.history.length,0)
  h.act('peg',1)
  h.act('peg',1)
  h.act('peg',2)
  h.act('peg',2)
  h.act('peg',0)
  assert.equal(h.late,true)
  h.back()
  assert.equal(h.late,false)
})
test('frog mistakes affect grade, illegal moves do not, back restores last live choice',()=>{
  const g=frogs.round(frogs.levels[3])
  assert.equal(typeof g.act('jump',2),'string')
  assert.equal(g.history.length,0)
  g.act('jump',1)
  g.act('jump',0)
  assert.equal(g.failed,true)
  g.back()
  assert.equal(g.history.length,1)
  while(!g.won)g.act(...g.guide()[0])
  assert.equal(g.points,g.optimal-1)
})
