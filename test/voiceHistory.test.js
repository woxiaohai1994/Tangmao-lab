import test from 'node:test'
import assert from 'node:assert/strict'
import {rememberTake,restoreTake,resolveRow} from '../voice/casting.js'

const original={id:'line',role:'店员',text:'你好！',voice:'Lively_Girl',emotion:'happy',pitch:1,speed:.96,file:'first.mp3'}
const draft={...original,text:'来看看吧！',voice:'Patient_Man',pitch:3,speed:1,emotion:'neutral',file:'second.mp3'}

test('keeping a take restores the script, delivery and approval, keeping the new clip reusable',()=>{
  const db={profiles:{},rows:{}}
  rememberTake(db,original)
  rememberTake(db,original)
  assert.equal(db.takes.line.length,1)
  restoreTake(db,draft,original,db.takes.line[0],{file:original.file})
  const restored=resolveRow(original,db.rows.line,db.profiles)
  for(const field of ['text','role','voice','pitch','speed','emotion'])assert.equal(restored[field],original[field])
  assert.equal(restored.approved,original.file)
  assert.equal(restored.customVoice,false)
  assert.equal(restored.recording,null)
  const reloaded=JSON.parse(JSON.stringify(db))
  assert.equal(reloaded.takes.line[0].file,draft.file)
  restoreTake(reloaded,restored,original,reloaded.takes.line[0],{file:draft.file})
  assert.equal(reloaded.rows.line.approved,draft.file)
  assert.equal(reloaded.rows.line.text,draft.text)
})

test('restoring a take against a new role profile leaves the other lines alone',()=>{
  const db={profiles:{店员:{voice:'Patient_Man',pitch:4}},rows:{}}
  restoreTake(db,draft,original,original,{file:original.file})
  assert.equal(resolveRow(original,db.rows.line,db.profiles).voice,original.voice)
  assert.equal(resolveRow(original,null,db.profiles).pitch,4)
})

test('two different imports with identical settings can be swapped without generation',()=>{
  const db={profiles:{},rows:{}}
  const second={...original,file:'other.wav'}
  rememberTake(db,original)
  const asset={key:'same-settings',file:'cached.mp3'}
  restoreTake(db,second,original,db.takes.line[0],asset)
  assert.deepEqual(db.rows.line.recording,{key:asset.key,file:original.file})
  restoreTake(db,original,original,db.takes.line[0],asset)
  assert.deepEqual(db.rows.line.recording,{key:asset.key,file:second.file})
})
