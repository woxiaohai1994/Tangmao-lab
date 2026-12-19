import test from 'node:test'
import assert from 'node:assert/strict'
import {bridge,adults,birds} from '../src/ferryGame.js'

// Independent forward relaxation. For passengers with identical roles,
// track head counts rather than individual seats.
function minimum(r){
  const bridge=!!r.minutes
  const totals=bridge?r.minutes.map(()=>1):[r.icons.filter(id=>id!=='cat').length,r.icons.filter(id=>id==='cat').length]
  const safe=([birds,cats])=>r.kind!=='flock'||!birds||birds>=cats
  const queue=[{here:totals,time:0,back:false}],times=new Map()
  let best=Infinity
  for(const {here,time,back} of queue){
    if(time>=best)continue
    const key=back+':'+here.join()
    if(times.get(key)<=time)continue
    times.set(key,time)
    const boat=here.map(()=>0)
    function add(first,free,slow){
      for(let j=first;j<here.length;j++){
        const weight=r.kind==='family'&&!j?2:1
        if(weight>free||boat[j]===here[j])continue
        boat[j]++
        const cost=Math.max(slow,r.minutes?.[j]??1)
        const left=here.map((v,k)=>v-boat[k]),there=left.map((v,k)=>totals[k]-v)
        if(safe(left)&&safe(there)){
          if(!back&&left.every(v=>v===0))best=Math.min(best,time+cost)
          else queue.push({here:there,time:time+cost,back:!back})
        }
        add(j,free-weight,cost)
        boat[j]--
      }
    }
    add(0,back?r.backCap:r.cap,0)
  }
  return best
}
function trip(g,mask=g.guide()){
  g.r.icons.forEach((_,j)=>{if(mask&1<<j)assert.equal(g.act('board',j),true)})
  assert.equal(g.act('depart'),true)
}
for(const game of [bridge,adults,birds]){
  test(game.name+' every level reaches its independent minimum, respects limit and restores all passengers',()=>{
    for(const r of game.levels){
      const g=game.round(r)
      assert.equal(g.optimal,minimum(r),r.title)
      assert.ok(!g.limit||g.optimal<=g.limit)
      assert.equal(g.act('depart'),false)
      while(!g.won&&g.used<=g.optimal)trip(g)
      assert.ok(g.won)
      assert.equal(g.used,g.optimal)
      assert.equal(g.act('board',0),false)
      while(g.history.length)g.undo()
      assert.equal(g.key,0)
      assert.equal(g.used,0)
    }
  })
}
test('classic targets, wrong bank, time overrun and minimum rewind',()=>{
  assert.equal(adults.round(adults.levels[6]).optimal,13)
  assert.equal(birds.round(birds.levels[4]).optimal,11)
  const g=bridge.round(bridge.levels[7])
  assert.equal(g.optimal,17)
  trip(g,12)
  assert.equal(g.act('board',0),false)
  trip(g,8)
  assert.equal(g.failed,true)
  g.back()
  assert.equal(g.used,0)
  trip(g,3)
  assert.equal(g.used,2)
  g.act('board',0)
  g.undo()
  assert.equal(g.used,2)
  assert.equal(g.load,0)
})
test('reject overweight or unsafe boat without charging a trip',()=>{
  const g=adults.round(adults.levels[2])
  g.act('board',0)
  assert.equal(typeof g.act('board',1),'string')
  assert.equal(g.seats,2)
  const f=birds.round(birds.levels[4])
  f.act('board',1)
  assert.match(f.act('depart'),/左岸/)
  assert.equal(f.used,0)
  f.undo()
  trip(f,24)
  trip(f,8)
  f.act('board',0)
  f.act('board',3)
  assert.match(f.act('depart'),/右岸/)
  assert.equal(f.used,2)
})
