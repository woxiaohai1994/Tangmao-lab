import test from 'node:test'
import assert from 'node:assert/strict'
import {auctionLevels,auctionRound,auctionOpening,auctionRules} from '../src/auctionGame.js'
import {logicRecords} from '../src/logicRecords.js'
import {newGame,validate} from '../src/game.js'
import {gameHall} from '../src/logicHall.js'

// Independent scoring by looking forward from each prize to the next
// non-tied bid. Enumerate every legal hand, including draws and losses.
function payout(cards,{prizes,bids}){
  return prizes.reduce((score,value,j)=>{
    while(j<cards.length&&cards[j]===bids[j])j++
    return score+(j===cards.length?value/2:cards[j]>bids[j]?value:0)
  },0)
}

test('every deal has a reachable maximum, alternatives and real opposition',()=>{
  assert.equal(auctionLevels.length,16)
  for(const [index,r] of auctionLevels.entries()){
    const g=auctionRound(index),sorted=a=>a.slice().sort()
    assert.deepEqual(sorted(r.prizes),g.cards)
    assert.deepEqual(sorted(r.bids),g.cards)
    let best=0,wins=0,losses=0,draws=0
    const total=r.size*(r.size+1)/2
    const winningPrefixes=new Set(),missed=[]
    function visit(left,played){
      if(!left.length){
        const points=payout(played,r)
        assert.equal(g.points,points)
        assert.equal(g.rival,total-points)
        assert.equal(g.won,points>total/2)
        best=Math.max(best,points)
        if(g.won){
          wins++
          for(let n=0;n<played.length;n++)winningPrefixes.add(played.slice(0,n).join(''))
          return
        }
        missed.push([played.join(''),g.rewind()])
        if(g.rival===points)draws++
        else losses++
        return
      }
      for(const n of left){
        assert.ok(g.bid(n))
        assert.equal(g.history.at(-1).other,r.bids[played.length])
        visit(left.filter(k=>k!==n),[...played,n])
        g.undo()
      }
    }
    visit(g.cards,[])
    assert.ok(wins>1&&losses&&draws,'deal '+(index+1))
    for(const [path,back] of missed){
      let j=path.length-1
      while(j>0&&!winningPrefixes.has(path.slice(0,j)))j--
      assert.equal(back,path.length-j)
    }
    assert.equal(g.optimal,best)
    assert.equal(g.points,0)
    while(!g.done)assert.ok(g.bid(g.hint()))
    if(r.showAll)assert.equal(g.points,best)
  }
})

test('invalid bids, ties, carry, final split and exact undo',()=>{
  const g=auctionRound(0)
  for(const n of [0,4,1.5,'1',NaN])assert.equal(g.bid(n),false)
  assert.equal(g.history.length,0)
  assert.ok(g.bid(2))
  assert.equal(g.bid(2),false)
  assert.equal(g.history[0].carry,3)
  g.bid(3)
  assert.equal(g.history[1].carry,4)
  g.bid(1)
  assert.equal(g.points,3)
  assert.equal(g.rival,3)
  assert.equal(g.won,false)
  assert.equal(g.bid(1),false)
  g.undo(g.rewind())
  assert.ok(!g.done)
  while(!g.done)g.bid(g.hint())
  assert.ok(g.won)
  const half=auctionRound(2)
  for(const n of [2,1,3,4])half.bid(n)
  assert.equal(half.points,7.5)
  half.undo()
  assert.equal(half.points,6)
  assert.equal(half.history.at(-1).carry,0)
})

test('sealed order does not leak through hints, instructions or first prompt',()=>{
  for(const [index,rules] of auctionLevels.entries()){
    if(rules.showAll)continue
    const a=auctionRound(index),b=auctionRound(index)
    const {bids,prizes}=rules
    // Temporarily permute only hidden information and restore after each check.
    for(let j=0;j<rules.size;j++){
      const start=j+Number(rules.showBid)
      const hint=a.hint(),speech=[auctionOpening(rules),auctionRules(rules)]
      const flip=(list,from)=>list.splice(from,list.length,...list.slice(from).reverse())
      flip(bids,start)
      if(!rules.showPrizes)flip(prizes,j+1)
      try{
        assert.equal(b.hint(),hint)
        assert.deepEqual([auctionOpening(rules),auctionRules(rules)],speech)
      }finally{
        flip(bids,start)
        if(!rules.showPrizes)flip(prizes,j+1)
      }
      a.bid(j+1)
      b.bid(j+1)
    }
  }
})

test('point records preserve half points, personal best and move history',()=>{
  const s=newGame()
  logicRecords(s,'fox',()=>{}).record(0,1,1,true)
  const b=logicRecords(s,'auction',()=>{})
  assert.equal(b.status(2),'new')
  b.recordPoints(2,0,7.5,false)
  assert.equal(b.status(2),'tried')
  b.recordPoints(2,6,7.5,true)
  assert.equal(b.status(2),'passed')
  b.recordPoints(2,7.5,7.5,true)
  b.recordPoints(2,6,7.5,true)
  b.recordPoints(2,0,7.5,false)
  const saved=validate(JSON.parse(JSON.stringify(s)))
  assert.equal(logicRecords(saved,'auction').status(2),'perfect')
  assert.equal(saved.logic.fox[0].moves,1)
  assert.match(gameHall(saved),/宝物竞拍<span class="lg-tally">.*1\/16/)
  for(const points of [7.25,-1,8,null,'6']){
    const copy=structuredClone(saved)
    copy.logic.auction[2].points=points
    assert.equal(validate(copy).logic.auction,undefined)
  }
})
