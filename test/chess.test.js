import test from 'node:test'
import assert from 'node:assert/strict'
import {skyline} from '../src/skylineGame.js'
import {queens} from '../src/queensGame.js'
import {trail,walkable} from '../src/trailGame.js'
import {tour} from '../src/tourGame.js'
function solve(game,r){
  const g=game.round(r)
  assert.ok(!g.won)
  for(let j=0;!g.won&&j<100;j++)for(const m of g.guide())assert.equal(g.act(...m),true,r.title)
  assert.ok(g.won)
  assert.equal(g.used??g.history.length,g.optimal)
  return g
}
test('skyscrapers: Latin squares, every unobstructed roof and one placement per empty lot',()=>{
  for(const r of skyline.levels){
    const g=solve(skyline,r)
    assert.equal(g.optimal,r.fixed.filter(v=>!v).length)
    r.lines.forEach((line,i)=>{
      const h=line.map(j=>g.values[j])
      assert.equal(new Set(h).size,r.n)
      if(r.clues[i])assert.equal(r.clues[i],h.filter((v,j)=>h.slice(0,j).every(k=>k<v)).length)
    })
    g.undo();assert.ok(!g.won)
    const j=g.values.findIndex(v=>!v)
    g.act('skyLot',j)
    const k=r.lines[r.y(j)].find(k=>g.values[k])
    assert.equal(typeof g.act('skyHeight',g.values[k]),'string')
  }
})
test('gulls: no shared diagonal, accept all 92 full boards; zoom changes no moves',()=>{
  for(const r of queens.levels){
    const g=solve(queens,r)
    assert.equal(g.optimal,r.n-r.fixed.length)
    for(const project of [r.x,r.y,j=>r.x(j)+r.y(j),j=>r.x(j)-r.y(j)])
      assert.equal(new Set([...g.on,...r.fixed].map(project)).size,r.n)
    g.undo()
    for(let i=0;i<3;i++)g.act('boardZoom')
    assert.equal(g.zoom,0)
    assert.equal(g.history.length,g.optimal-1)
  }
  const g=queens.round(queens.levels.at(-1))
  let count=0
  function visit(row){
    if(g.won){count++;return}
    for(const j of g.r.lines[row])if(g.act('tileTap',j)===true){visit(row+1);g.undo()}
  }
  visit(0)
  assert.equal(count,92)
})
test('trail: brute force every starting junction and verify repairs are necessary',()=>{
  function walk(edges,j){
    return !edges.length||edges.some(e=>e.includes(j)&&walk(edges.filter(k=>k!==e),e.find(v=>v!==j)))
  }
  for(const r of trail.levels){
    const g=solve(trail,r)
    assert.equal(g.optimal,r.edges.length+(r.missing?2:0))
    const ways=r.nodes.filter(j=>walk(r.edges,j))
    assert.equal(!!ways.length,!r.missing)
    for(const j of r.nodes)assert.equal(walkable(r.edges,j),ways.includes(j))
    const route=g.route
    assert.equal(route.length,g.edges.length+1)
    for(const e of g.edges)assert.equal(route.filter((v,k)=>k&&e.includes(v)&&e.includes(route[k-1])).length,1)
    g.undo();assert.ok(!g.won)
  }
  const g=trail.round(trail.levels[0])
  g.act('roadPoint',2);g.act('roadPoint',0)
  assert.ok(g.failed);g.back()
  assert.equal(g.history.length,0)
})
test('knight: exactly one visit to every target, no repeats, only L jumps',()=>{
  for(const r of tour.levels){
    const g=solve(tour,r)
    assert.equal(g.optimal,new Set(r.path).size-1)
    const path=g.visited
    for(let k=1;k<path.length;k++)
      assert.deepEqual([r.x,r.y].map(f=>Math.abs(f(path[k])-f(path[k-1]))).sort(),[1,2])
    g.undo()
    assert.equal(typeof g.act('knightStep',r.path[0]),'string')
    assert.equal(g.history.length,g.optimal-1)
    assert.ok(g.act('boardZoom'));assert.deepEqual(g.visited,path.slice(0,-1))
  }
})
