import test from 'node:test'
import assert from 'node:assert/strict'
import {sample} from '../src/sampleGame.js'
import {fruit} from '../src/fruitGame.js'
import {twenty} from '../src/twentyGame.js'

function solve(g){
  for(let n=0;n<120&&!g.won;n++){
    for(const move of g.guide())assert.equal(g.act(...move),true)
  }
  assert.ok(g.won)
  assert.equal(g.used??g.history.length,g.optimal)
  while(g.history.length)g.undo()
  assert.ok(!g.won&&!g.failed)
  assert.equal(g.used??g.history.length,0)
}

function* choices(values,n,start=0){
  if(!n){yield [];return}
  for(let j=start;j<=values.length-n;j++){
    for(const rest of choices(values,n-1,j+1))yield [values[j],...rest]
  }
}
test('a single reading distinguishes every valid set of light boxes at minimum total cost',()=>{
  for(const r of sample.levels){
    const g=sample.round(r)
    let best=Infinity
    for(const counts of choices(Array.from({length:r.cap},(_,j)=>j+1),r.count)){
      const total=counts.reduce((s,n)=>s+n)
      if(total>=best)continue
      const weights=[...(r.bad===2?[]:counts),...(r.bad===1?[]:[...choices(counts,2)].map(([x,y])=>x+y))]
      if(new Set(weights).size===weights.length)best=total
    }
    assert.equal(g.optimal,best)
    assert.equal(g.loss,null)
    assert.equal(g.act('sample'),false)
    solve(g)
  }
})
test('reject ambiguous weighing, distinguish wrong identification, allow non-minimal solution',()=>{
  const g=sample.round(sample.levels[0])
  g.act('more',0);g.act('more',1);g.act('sample')
  assert.ok(g.conflict&&g.failed)
  g.back()
  g.act('more',1);g.act('more',1);g.act('sample')
  assert.equal(g.loss,3)
  g.act('pickBox',0);g.act('identify')
  assert.ok(g.failed)
  g.back()
  g.act('pickBox',0);g.act('pickBox',1);g.act('identify')
  assert.ok(g.won&&g.used>g.optimal)
})

test('test every shorter draw sequence against the initial possibilities',()=>{
  for(const r of fruit.levels){
    const g=fruit.round(r),rows=g.candidates
    assert.ok(rows.every(row=>new Set(row).size===row.length&&row.every((tag,j)=>tag!==r.labels[j])))
    const full=fruit.round(r)
    for(const j of r.labels.keys()){full.act('draw',j);full.act('draw',j)}
    const q=[r.labels.map(()=>0)],seen=new Set()
    while(q.length){
      const n=q.shift()
      if(seen.has(n.join()))continue
      seen.add(n.join())
      const cost=n.reduce((s,v)=>s+v)
      const possible=rows.filter(row=>row.every((tag,j)=>{
        let left=tag
        for(const ch of full.samples[j].slice(0,n[j])){
          if(!left.includes(ch))return false
          left=left.replace(ch,'')
        }
        return true
      }))
      if(possible.length===1){assert.equal(cost,g.optimal);break}
      for(const j of n.keys())if(n[j]<2)q.push(n.map((v,k)=>v+(k===j)))
    }
    solve(g)
  }
})
test('a lucky guess is not a proof, partial selection and swapping can be undone',()=>{
  const r=fruit.levels[8],g=fruit.round(r)
  g.act('draw',0)
  assert.ok(!g.certain)
  g.act('labelCheck');assert.ok(g.failed);g.back()
  g.act('label',1);g.undo();assert.ok(!g.pending)
  g.act('label',0);g.act('label',1);g.undo()
  assert.deepEqual(g.labels,r.labels)
  g.undo();assert.equal(g.used,0)
})
test('keeper respects every answer, minimax over all group sizes agrees with each target',()=>{
  for(const r of twenty.levels){
    const costs=[0,0],g=twenty.round(r)
    for(let n=2;n<=r.count;n++){
      const opts=[]
      for(let k=1;k<n&&k<=r.cap;k++)opts.push(1+Math.max(costs[k],costs[n-k]))
      costs[n]=Math.min(...opts)
    }
    assert.equal(g.optimal,costs.at(-1))
    solve(g)
    g.act('selectBox',0);g.act('question')
    assert.equal(g.history[0].yes,r.count===2)
    if(r.count>2)assert.equal(g.act('selectBox',0),false)
    if(r.limit){
      for(let j=1;j<r.limit;j++){g.act('selectBox',j);g.act('question')}
      assert.ok(g.failed)
      g.back();assert.ok(!g.late)
    }
  }
})
