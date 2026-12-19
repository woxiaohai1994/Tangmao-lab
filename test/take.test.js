import test from 'node:test'
import assert from 'node:assert/strict'
import {nim,chomp} from '../src/takeGame.js'
import {ends} from '../src/endsGame.js'
import {dots} from '../src/dotsGame.js'

function play(game,r){
  const g=game.round(r)
  assert.equal(g.act('unknown',0),false)
  for(let j=0;j<60&&!g.won&&!g.failed;j++)for(const m of g.guide())assert.equal(g.act(...m),true)
  assert.ok(g.won,r.title)
  assert.equal(game.maximize?g.points:g.used,g.optimal)
  while(g.history.length)g.undo()
  assert.ok(!g.won&&!g.failed)
  return g
}

test('nim and chocolate: verify all winning durations by backward induction with signed values',()=>{
  for(const game of [nim,chomp]){
    const memo=new Map()
    function evaluate(rows){
      if(memo.has(rows.join()))return memo.get(rows.join())
      const scores=[]
      rows.forEach((n,y)=>{
        for(let k=1;k<=n;k++){
          const copy=rows.slice()
          copy[y]-=k
          if(game===chomp)for(let i=0;i<y;i++)copy[i]=Math.min(copy[i],copy[y])
          const next=evaluate(copy)
          scores.push(next<0?1-next:-1-next)
        }
      })
      const wins=scores.filter(v=>v>0)
      const result=wins.length?Math.min(...wins):scores.length?Math.min(...scores):game===nim?-1:1
      memo.set(rows.join(),result)
      return result
    }
    for(const r of game.levels){
      const g=play(game,r),value=evaluate(r.stacks)
      assert.equal(g.optimal,Math.floor((Math.abs(value)-1+Number(value>0))/2))
      if(game===nim){
        assert.equal(value>0,!!r.stacks.reduce((a,b)=>a^b))
        if(r.choose){
          g.act('takeFirst',Number(value<0))
          assert.equal(g.guide()[0][0],'sgUndo')
          g.undo()
        }
      }else{
        assert.ok(g.act('takePiece',r.w*(r.h-1)))
        assert.ok(g.failed);g.back();assert.ok(!g.failed)
      }
    }
  }
})

test('end coins: exhaustive score difference, ties, invalid middle selection and loss',()=>{
  function spread(a){
    return a.length?Math.max(a[0]-spread(a.slice(1)),a.at(-1)-spread(a.slice(0,-1))):0
  }
  for(const r of ends.levels){
    const g=play(ends,r)
    assert.equal(2*g.optimal-g.total,spread(r.coins))
    if(r.coins.length>2)assert.equal(g.act('endCoin',1),false)
  }
  const g=ends.round(ends.levels[0])
  g.act('endCoin',0);assert.ok(g.failed)
  g.back();assert.equal(g.points,0)
  const tie=ends.round(ends.levels[7])
  while(!tie.won)tie.act(...tie.guide()[0])
  assert.equal(tie.points,tie.state.dog)
})

test('dots: a separate solver counts remaining boxes including double captures and consecutive moves',()=>{
  for(const r of dots.levels){
    const g=play(dots,r),memo=new Map()
    const all=r.edges.map((_,j)=>j).filter(j=>!r.fixed.includes(j))
    assert.equal(new Set(r.fixed).size,r.fixed.length)
    function maxTake(left){
      if(!left.length)return 0
      const key=left.join()
      if(memo.has(key))return memo.get(key)
      const needed=r.squares.map(s=>s.sides.filter(j=>left.includes(j))).filter(v=>v.length)
      const options=left.map(j=>{
        const take=needed.filter(v=>v.length===1&&v[0]===j).length
        const best=maxTake(left.filter(k=>k!==j))
        return take?take+best:needed.length-best
      })
      const result=Math.max(...options)
      memo.set(key,result)
      return result
    }
    assert.ok(!r.squares.some(s=>s.sides.every(k=>r.fixed.includes(k))))
    assert.equal(g.optimal,maxTake(all))
    g.act('dotEnd',0)
    assert.equal(g.history.length,0)
    g.undo();assert.equal(g.pending,false)
  }
})
