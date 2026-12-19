import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,validate} from '../src/game.js'
import {atlas} from '../src/atlas.js'
import {categories,catalog,gameHall} from '../src/logicHall.js'
import {logicRecords} from '../src/logicRecords.js'
import {shellRound,shellLevels} from '../src/shellGame.js'
import {courseStart,pearlRound,pearlLevels} from '../src/pearlGame.js'

test('one map entrance day and night, readable game titles in every matching category',()=>{
  const s=newGame()
  for(const night of [false,true]){
    const map=atlas(s,night)
    assert.match(map,/data-act="logicHall"/)
    assert.equal(map.includes('找绿树叶'),!night)
    for(const {id} of catalog)assert.ok(!map.includes('data-act="'+id+'"'))
  }
  assert.equal(new Set(catalog.map(g=>g.id)).size,catalog.length)
  assert.equal(new Set(catalog.map(g=>g.name)).size,catalog.length)
  assert.deepEqual(catalog.slice(0,6).map(g=>g.name),['拿贝壳','天平找轻珠','狼羊菜过河','三坛分果汁','找狐狸','宝物竞拍'])
  for(const [j,type] of categories.entries()){
    const html=gameHall(s,j)
    for(const g of catalog){
      assert.equal(html.includes('data-act="'+g.id+'"'),!j||g.type===type)
      assert.equal(html.includes('class="lg-name">'+g.name+'<'),!j||g.type===type)
    }
  }
})

test('scores survive a save round trip, never downgrade, and keep separate games and untouched levels',()=>{
  const s=validate(newGame()),initial=structuredClone(s)
  let saves=0
  const book=logicRecords(s,'juice',()=>saves++)
  assert.equal(book.status(1),'new')
  book.record(1,0,2,false)
  assert.equal(book.status(1),'new')
  book.record(1,1,2,false)
  assert.equal(book.status(1),'tried')
  book.record(1,4,2,true)
  assert.equal(book.status(1),'passed')
  book.record(1,2,2,true)
  book.record(1,5,2,true)
  book.record(1,1,2,false)
  assert.equal(saves,3)
  const saved=validate(JSON.parse(JSON.stringify(s)))
  assert.equal(logicRecords(saved,'juice').status(1),'perfect')
  assert.equal(logicRecords(saved,'juice').status(0),'new')
  assert.equal(logicRecords(saved,'river').status(1),'new')
  s.logic={}
  assert.deepEqual(s,initial)
  saved.logic.juice[1].moves='bad'
  assert.deepEqual(validate(saved).logic,{})
})

test('minimum shell player moves against the actual rotating opponent, including both starters',()=>{
  for(const [index,rules] of shellLevels.entries()){
    const game=shellRound(index),seen=new Set()
    const queue=(rules.chooseFirst?['child','pet']:['child']).map(starter=>({starter,moves:[]}))
    let best=Infinity
    for(const {starter,moves} of queue){
      game.moves.splice(0,game.moves.length,...moves)
      game.starter=starter
      if(game.petTurn)game.reply()
      if(game.winner==='child')best=Math.min(best,game.turns)
      const key=starter+':'+game.left+':'+game.turns
      if(!game.left||seen.has(key))continue
      seen.add(key)
      for(const n of rules.options)if(n<=game.left)queue.push({starter,moves:[...game.moves,n]})
    }
    assert.equal(game.optimal,best,'level '+(index+1))
  }
})

test('minimum weighings are attainable, including the fixed 9-pearl plan in two',()=>{
  for(const [j,rules] of pearlLevels.slice(0,courseStart).entries()){
    const g=pearlRound(j,()=>0)
    if(rules.planned){
      const count=rules.lights===1?rules.count:rules.count*(rules.count-1)/2
      while(!g.certain())assert.ok(g.weigh(...g.suggest()))
      assert.ok(3**(g.optimal-1)<count)
    }else if(rules.lights===1){
      assert.ok(g.weigh([1,2],[3,4]))
      assert.ok(!g.certain())
      assert.ok(g.weigh([1],[2]))
    }else{
      assert.ok(g.weigh([1],[3]))
      assert.ok(!g.certain())
      assert.ok(g.weigh([2],[4]))
    }
    assert.ok(g.certain())
    assert.equal(g.history.length,g.optimal)
  }
})

test('classic pearl records stay on their original levels when a course level is played',()=>{
  const s=newGame()
  s.logic={pearls:[{moves:1,best:1}]}
  assert.equal(courseStart,16)
  const book=logicRecords(s,'pearls',()=>{})
  assert.equal(book.status(courseStart),'new')
  book.record(courseStart,5,1,true)
  assert.equal(book.status(courseStart),'passed')
  assert.equal(book.status(0),'perfect')
  book.record(courseStart,1,1,true)
  book.record(courseStart,4,1,true)
  const saved=validate(JSON.parse(JSON.stringify(s)))
  assert.equal(logicRecords(saved,'pearls').status(courseStart),'perfect')
  assert.equal(logicRecords(saved,'pearls').status(0),'perfect')
  assert.ok(gameHall(saved).includes('2/'+pearlLevels.length))
})
