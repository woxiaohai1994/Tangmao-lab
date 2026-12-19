import test from 'node:test'
import assert from 'node:assert/strict'
import {coast,isLoop} from '../src/coastGame.js'

// Every simple loop bounds a subset of cells. Assign inside/outside one
// row at a time, pruning once all four neighbours of a clue are known.
function shorter(r,limit){
  const w=r.w-1,h=r.h-1,inside=[],f=r.faces
  function visit(j){
    const k=j-w
    if(k>=0&&f[k].n!==undefined){
      const n=[k-w,j,k%w?k-1:-1,k%w<w-1?k+1:-1].filter(p=>(inside[p]??0)!==inside[k]).length
      if(n!==f[k].n)return false
    }
    if(j+1>=w*h+w){
      const edges=new Set()
      for(let i=0;i<f.length;i++)if(inside[i])for(const e of f[i].sides)if(!edges.delete(e))edges.add(e)
      return edges.size<limit&&isLoop(r,edges)
    }
    for(const v of j+1<w*h?[0,1]:[0]){
      inside[j+1]=v
      if(visit(j+1))return true
    }
    return false
  }
  return visit(-1)
}
for(const r of coast.levels)test('shortest single loop '+r.title,()=>{
  const g=coast.round(r)
  assert.ok(!g.won)
  for(let i=0;i<g.optimal;i++)for(const a of g.guide())assert.equal(g.act(...a),true)
  assert.ok(g.won)
  g.undo();assert.ok(!g.won)
  assert.equal(shorter(r,g.optimal),false)
})
