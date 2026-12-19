import test from 'node:test'
import assert from 'node:assert/strict'
import {vines} from '../src/ropeGame.js'
import {harbor} from '../src/harborGame.js'
import {solitaire} from '../src/solitaireGame.js'

// Enumerate schedules by absolute finish times, not the game's remaining length.
function minimumLights({minutes,target}){
  let best=Infinity
  const seen=new Map()
  function visit(now,finish,cost){
    if(now===target)best=Math.min(cost,best)
    if(now>=target||cost>=best)return
    const key=now+':'+finish.join()
    if(seen.get(key)<=cost)return
    seen.set(key,cost)
    const next=Math.min(...finish.map(n=>n>now?Math.abs(n):n<0?-n:Infinity))
    if(next<=target)visit(next,finish.map(n=>Math.abs(n)===next?0:n),cost)
    for(const [k,n] of finish.entries()){
      if(n<=0)continue
      const updated=finish.slice()
      updated[k]=n===Infinity?now+minutes[k]:-(n+now)/2
      visit(now,updated,cost+1)
    }
  }
  visit(0,minutes.map(()=>Infinity),0)
  return best
}

test('every glowing vine schedule measures exactly its target with the fewest end lights',()=>{
  for(const r of vines.levels){
    const g=vines.round(r)
    assert.equal(g.optimal,minimumLights(r))
    assert.equal(g.act('advance'),false)
    assert.equal(g.act('ignite',-1),false)
    while(!g.won&&g.history.length<15)assert.equal(g.act(...g.guide()[0]),true)
    assert.equal(g.state.time,r.target)
    assert.equal(g.used,g.optimal)
    while(g.history.length)g.undo()
    assert.equal(g.used,0)
    assert.equal(g.state.time,0)
  }
  const g=vines.round(vines.levels[5])
  for(const n of [1,0,3])g.act('ignite',n)
  assert.equal(g.act('ignite',3),false)
  g.act('advance')
  assert.equal(g.state.time,30)
  g.act('advance')
  assert.ok(g.failed)
  g.back()
  g.act('ignite',2)
  g.act('advance')
  assert.ok(g.won)
})

// Shift literal boat drawings along their axes, one empty cell at a time.
function seaDistance({grid,size,pieces}){
  const first=grid.join(''),exit=(pieces[0].lane+1)*size-1
  const queue=[first],dist=new Map([[first,0]])
  for(const s of queue){
    if(s[exit]==='A')return dist.get(s)
    for(const id of new Set(s)){
      if(id==='.')continue
      const left=s.indexOf(id),right=s.lastIndexOf(id),horizontal=s[left+1]===id
      for(const sign of [-1,1]){
        const step=sign*(horizontal?1:size)
        let head=sign>0?right:left,tail=sign>0?left:right
        const row=s.split('')
        while(row[head+step]==='.'&&(!horizontal||Math.floor(head/size)===Math.floor((head+step)/size))){
          row[head+=step]=id
          row[tail]='.'
          tail+=step
          const next=row.join('')
          if(dist.has(next))continue
          dist.set(next,dist.get(s)+1)
          queue.push(next)
        }
      }
    }
  }
}
test('whole-boat search confirms each minimum including the 31-slide harbor',()=>{
  for(const r of harbor.levels){
    const g=harbor.round(r)
    assert.equal(g.optimal,seaDistance(r))
    assert.ok(g.act('boat',0))
    assert.equal(g.act('slide',r.size-2),false)
    g.undo()
    assert.equal(g.history.length,0)
    for(let j=0;j<g.optimal;j++)for(const cmd of g.guide())assert.equal(g.act(...cmd),true)
    assert.equal(g.won,true)
    while(g.history.length)g.undo()
    assert.equal(g.state,r.start)
  }
  assert.equal(harbor.round(harbor.levels.at(-1)).optimal,31)
})

test('independent solitaire replay, exactly one removed on every jump, last pearl in centre',()=>{
  for(const r of solitaire.levels){
    const g=solitaire.round(r),cells=new Set(r.filled)
    assert.equal(g.optimal,cells.size-1)
    assert.equal(g.act('marble',-1),false)
    while(cells.size>1){
      const [[,a],[,b]]=g.guide(),mid=(a+b)/2
      assert.ok([2,2*r.size].includes(Math.abs(b-a)))
      assert.ok(Math.abs(a%r.size-b%r.size)<=2)
      assert.ok(cells.delete(a)&&cells.delete(mid)&&!cells.has(b))
      cells.add(b)
      assert.ok(g.act('marble',a)&&g.act('marble',b))
      for(const k of g.cells)assert.equal(g.occupied(k),cells.has(k))
    }
    assert.ok(g.won&&cells.has((r.size**2-1)/2))
    assert.equal(g.points,g.optimal)
    while(g.history.length)g.undo()
    assert.equal(g.points,0)
  }
})
test('an off-centre last pearl is a dead end and can be corrected',()=>{
  const g=solitaire.round(solitaire.levels[1])
  for(const n of [12,10])assert.equal(g.act('marble',n),true)
  assert.ok(g.failed)
  g.back()
  assert.equal(g.history.length,0)
  while(!g.won)for(const cmd of g.guide())g.act(...cmd)
  assert.equal(g.points,g.optimal-1)
})
