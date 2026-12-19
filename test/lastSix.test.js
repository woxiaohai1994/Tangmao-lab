import test from 'node:test'
import assert from 'node:assert/strict'
import {magic} from '../src/magicGame.js'
import {target,calc} from '../src/targetGame.js'
import {bias,doors,revealDoors,samples} from '../src/chanceGame.js'
import {coloring,flood} from '../src/colorGame.js'
import {catalog} from '../src/logicHall.js'

test('island contains each atlas number once',()=>{
  assert.deepEqual(catalog.map(g=>g.no).sort((a,b)=>a-b),Array.from({length:80},(_,i)=>i+1))
  assert.equal(new Set(catalog.map(g=>g.id)).size,80)
})
function complete(game,r){
  const g=game.round(r)
  assert.ok(!g.won)
  for(let k=0;k<60&&!g.won&&!g.failed;k++)for(const a of g.guide())assert.equal(g.act(...a),true)
  assert.ok(g.won,r.title)
  assert.equal(g.used??g.history.length,g.optimal)
  return g
}
test('magic: row, column and diagonal totals, fixed digits and all symmetries',()=>{
  for(const r of magic.levels){
    const g=complete(magic,r)
    assert.equal(g.optimal,r.fixed.filter(n=>!n).length)
    assert.equal(new Set(g.values).size,9)
    assert.ok(r.lines.every(l=>l.map(j=>g.values[j]).reduce((a,b)=>a+b)===15))
    g.undo();assert.ok(!g.won)
  }
  const r=magic.levels.at(-1)
  for(let k=0;k<8;k++){
    const g=magic.round(r)
    for(let j=0;j<9;j++){
      let x=j%3,y=Math.floor(j/3)
      if(k&1)x=2-x
      if(k&2)y=2-y
      g.act('magicSlot',k&4?3*x+y:3*y+x)
      g.act('magicNum',[4,9,2,3,5,7,8,1,6][j])
    }
    assert.ok(g.won)
  }
})
test('24: one card consumed per operation, exact signed fractions and zero divisor',()=>{
  assert.equal(calc([1,1],[0,1],3),null)
  assert.deepEqual(calc([1,3],[-2,9],3),[-3,2])
  assert.deepEqual(calc([1,3],[1,3],1),[0,1])
  for(const r of target.levels){
    const g=complete(target,r)
    assert.deepEqual(g.cards,[[24,1]])
    assert.equal(g.optimal,r.cards.length-1)
    while(g.history.length)g.undo()
    assert.deepEqual(g.cards.map(c=>c[0]),r.cards)
  }
})
test('biased coin: disjoint strings, compare exact weights across independent biases',()=>{
  for(const r of bias.levels){
    const g=complete(bias,r)
    assert.equal(g.task.answers.length,1)
    for(const [j,b] of g.task.options.entries()){
      const all=[...r.a,...b]
      assert.equal(new Set(all).size,all.length)
      assert.ok(all.every(s=>s.length===r.a[0].length))
      const equal=[1,2,3,4,5,6,7,8,9].every(n=>{
        const mass=s=>[...s].reduce((a,d)=>a*(d==='1'?n:10-n),1)
        return r.a.map(mass).reduce((a,b)=>a+b)===b.map(mass).reduce((a,b)=>a+b)
      })
      assert.equal(g.task.answers.includes(j),equal)
      assert.equal(samples([r.a,b],25).reduce((a,b)=>a+b),2000)
    }
    g.undo();assert.ok(!g.won)
  }
})
test('prize doors: all initial choices; host never opens chosen door or prize; compare both strategies',()=>{
  for(const r of doors.levels){
    const g=complete(doors,r)
    while(g.pending||g.history.length)g.undo()
    for(let start=0;start<r.n;start++){
      const round=doors.round(r)
      round.act('chooseDoor',start)
      if(r.hidden!=null){round.act('chancePick',Number(start!==r.hidden));assert.ok(round.won)}
      let stay=0,change=0,cases=0
      for(let prize=0;prize<r.n;prize++){
        const open=revealDoors(r.n,r.opened,start,prize,()=>.499)
        assert.ok(!open.includes(start)&&!open.includes(prize))
        assert.equal(new Set(open).size,r.opened)
        for(let j=0;j<r.n;j++)if(j!==start&&!open.includes(j)){
          cases++;stay+=Number(start===prize);change+=Number(j===prize)
        }
      }
      assert.equal(cases,r.den)
      assert.equal(stay,r.remaining)
      assert.equal(change,r.n-1)
    }
  }
})
test('maps: contiguous territories with a distinct texture on both sides of every border',()=>{
  for(const r of coloring.levels){
    const g=complete(coloring,r)
    assert.equal(g.optimal,r.values.filter(n=>n<0).length)
    for(let i=0;i<r.values.length;i++){
      const seen=new Set([r.codes.indexOf(i)])
      for(const j of seen)for(const k of r.near[j]){
        if(r.codes[k]===i)seen.add(k)
        else assert.notEqual(g.cells[i],g.cells[r.codes[k]])
      }
      assert.equal(seen.size,r.codes.filter(n=>n===i).length)
    }
    g.undo();assert.ok(!g.won)
  }
})
// Contract monochromatic areas and search the sets of captured components,
// independent of the board-repainting implementation.
test('flood: compare with breadth-first search of the component graph',()=>{
  for(const r of flood.levels){
    const g=complete(flood,r),parts=[],ids=[],shade=[]
    for(const j of r.all)if(ids[j]===undefined){
      const group=new Set([j])
      for(const k of group){
        ids[k]=parts.length
        for(const m of r.near[k])if(r.start[k]===r.start[m])group.add(m)
      }
      parts.push(group);shade.push(r.start[j])
    }
    const adj=parts.map(set=>new Set([...set].flatMap(j=>r.near[j].map(k=>ids[k]))))
    const seen=new Set(),queue=[[[0],0]]
    let min
    for(const [got,n] of queue){
      if(got.length===parts.length){min=n;break}
      const choices=new Set(got.flatMap(i=>[...adj[i]]).filter(i=>!got.includes(i)))
      for(const color of new Set([...choices].map(i=>shade[i]))){
        const next=got.concat([...choices].filter(i=>shade[i]===color)).sort((a,b)=>a-b)
        if(!seen.has(next.join())){seen.add(next.join());queue.push([next,n+1])}
      }
    }
    assert.equal(g.optimal,min)
    g.undo();assert.ok(!g.won)
  }
})
