import test from 'node:test'
import assert from 'node:assert/strict'
import {familyNotes,topics} from '../src/familyNotes.js'
import {catalog} from '../src/logicHall.js'

test('80 distinct stories with in-story questions and optional further reading',()=>{
  assert.equal(topics.length,8)
  assert.equal(familyNotes.length,80)
  for(const key of ['title','headline','background','skill'])assert.equal(new Set(familyNotes.map(n=>n[key])).size,80,key)
  for(const [k,n] of familyNotes.entries()){
    assert.equal(k+1,n.no)
    assert.ok(n.skill&&n.headline&&n.background.length>200,n.title)
    assert.ok(n.background.split('\n').length>=3,n.title)
    assert.match(n.background,/？/,n.title)
    assert.ok(n.origin&&n.sources.length,n.title)
    for(const [name,url] of n.sources){
      assert.ok(name&&!name.includes('查看在线玩法'),n.title)
      assert.equal(new URL(url).protocol,'https:',n.title)
    }
  }
})
test('every playable title matches one numbered family guide',()=>{
  assert.equal(new Set(catalog.map(g=>g.no)).size,catalog.length)
  for(const g of catalog)assert.equal(familyNotes[g.no-1].title,g.name)
  const pirate=familyNotes[50]
  assert.match(pirate.background,/下一位接任/)
  assert.match(pirate.skill,/倒推/)
})
