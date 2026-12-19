import test from 'node:test'
import assert from 'node:assert/strict'
import {hounds,hops,jump,winner} from '../src/houndsGame.js'
import {sowing,sow} from '../src/sowingGame.js'
import {drop,hexagon} from '../src/connectGame.js'
import {mills,millPlays,millTurn,counter} from '../src/millsGame.js'

function solve(game,r){
  const g=game.round(r)
  assert.equal(g.act('notAMove',0),false)
  for(let j=0;j<100&&!g.won&&!g.failed;j++)for(const a of g.guide())assert.equal(g.act(...a),true)
  assert.ok(g.won,r.title)
  assert.equal(game.maximize?g.points:g.history.length,g.optimal)
  while(g.history.length)g.undo()
  assert.ok(!g.won&&!g.failed)
  return g.optimal
}
test('hounds: independently value both roles, passing, traps and vertical limits',()=>{
  for(const r of hounds.levels){
    const n=solve(hounds,r),memo=new Map()
    function score(s){
      const id=[s.hare,...s.dogs,s.stall,+s.rabbit].join()
      if(memo.has(id))return memo.get(id)
      const end=winner(s,r.limit)
      if(end)return end==='hare'?100:-100
      const values=hops(s).map(m=>score(jump(s,m)))
      const best=s.rabbit?Math.max(...values):Math.min(...values)
      const value=best-Math.sign(best)
      memo.set(id,value)
      return value
    }
    const best=score(r.start)
    assert.equal(best>0,r.start.rabbit)
    assert.equal(Math.ceil((100-Math.abs(best))/2),n)
    assert.equal(winner({...r.start,stall:r.limit},r.limit),'hare')
  }
})
test('sowing: seeds conserved, extra moves and captures, maximum by all play sequences',()=>{
  for(const r of sowing.levels){
    const top=solve(sowing,r),g=sowing.round(r)
    const sum=a=>a.reduce((n,v)=>n+v)
    function max(){
      const current=g.state.board
      assert.equal(sum(current),sum(r.initial))
      if(g.state.done)return g.points
      let result=-1
      for(const j of r.sets[0])if(current[j]){
        assert.ok(g.act('sowPit',j));result=Math.max(result,max());g.undo()
        assert.deepEqual(current,g.state.board)
      }
      return result
    }
    assert.equal(max(),top)
  }
  const r=sowing.levels[8]
  const s=sow(r,[1,0,1,0,2,3,1,0],0)
  assert.equal(s.capture,4);assert.equal(s.board[3],4)
  assert.ok(sow(r,[1,0,1,0,2,3,1,0],2).again)
})
for(const game of [drop,hexagon])test(game.name+' no shorter winning line against published reply policy',()=>{
  for(const r of game.levels){
    const top=solve(game,r)
    assert.ok(!r.won(r.start,1)&&!r.won(r.start,2))
    assert.equal(r.start.filter(v=>v===1).length,r.start.filter(v=>v===2).length)
    if(game===drop)for(const j of r.all)if(r.start[j]&&r.y(j)<r.h-1)assert.ok(r.start[j+r.w])
    function faster(cells,turns){
      if(!turns)return false
      if(game===hexagon){
        // Every left-right route must pass through each column.
        if(r.lines.slice(r.h).filter(col=>!col.some(j=>cells[j]===1)).length>turns)return false
      }else if(!r.groups.some(g=>!g.some(j=>cells[j]===2)&&g.filter(j=>!cells[j]).length<=turns))return false
      for(const j of r.options(cells)){
        const s=r.turn(cells,j)
        if(s.end==='win'||!s.end&&faster(s.cells,turns-1))return true
      }
      return false
    }
    assert.equal(faster(r.start,top-1),false)
  }
})
test('mills: verify legal choices and exclude shorter victories after every legal removal',()=>{
  for(const r of mills.levels){
    const top=solve(mills,r)
    function shorter(s,n){
      if(n<=0)return false
      for(const m of millPlays(r,s,1)){
        const next=millTurn(r,s,1,m)
        if(next.end===1)return true
        if(n>1){
          const after=millTurn(r,next,2,counter(r,next))
          if(!after.end&&shorter(after,n-1))return true
        }
      }
      return false
    }
    assert.ok(!shorter(r.start,top-1))
  }
})
