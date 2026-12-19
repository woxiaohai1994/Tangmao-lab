import test from 'node:test'
import assert from 'node:assert/strict'
import {familyStudio,checkRecording} from '../voice/family.js'
import {cacheInput,engineFor,requestBody} from '../voice/provider.js'
import {resolveRow,updateProfiles} from '../voice/casting.js'
import model from '../voice/model.js'

function sample(seconds=11){
  const b=Buffer.alloc(44+seconds*48000)
  b.write('RIFF');b.writeUInt32LE(b.length-8,4)
  b.write('WAVEfmt ',8);b.writeUInt32LE(16,16)
  b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(24000,24)
  b.writeUInt32LE(48000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34)
  b.write('data',36);b.writeUInt32LE(b.length-44,40)
  for(let i=44;i<b.length;i+=2)b.writeInt16LE(Math.round(Math.sin(i/17)*3000),i)
  return b
}
test('family samples reject short, silent, excessively long or non-microphone data',()=>{
  checkRecording(sample(10))
  for(const b of [sample(9),sample(62),sample().fill(0,44),Buffer.from('ID3')])
    assert.throws(()=>checkRecording(b))
})
test('Bailian family IDs survive restart, follow role delivery and respect custom lines',async t=>{
  const id='Paw1test',engine='ali/cosyvoice-v3.5-flash'
  const db={profiles:{},family:{[id]:{name:'测试家人',file:'preview.mp3',engine}}}
  let used=false
  const options={db,model,save:()=>{},used:()=>used}
  const studio=familyStudio(options)
  t.after(()=>{delete model.voices[id];delete model.familyEngines[id]})
  delete model.voices[id]
  familyStudio({...options,db:JSON.parse(JSON.stringify(db))})
  updateProfiles(db,{'小岛主':{voice:id,pitch:0,engine}},{'小岛主':true})
  const line={role:'小岛主',voice:'longanhuan_v3.1',text:'你好呀！',emotion:'happy',pitch:1,speed:1}
  const a=resolveRow(line,null,db.profiles),b=resolveRow({...line,emotion:'neutral'},null,db.profiles)
  assert.equal(a.voice,id)
  assert.notEqual(cacheInput(a),cacheInput(b))
  assert.equal(engineFor(a),engine)
  assert.equal(resolveRow(line,{customVoice:true},db.profiles).voice,line.voice)
  used=true
  await assert.rejects(studio.action({op:'remove',id}),/仍在使用/)
  used=false
  await studio.action({op:'remove',id})
  assert.throws(()=>requestBody(a))
})
test('an interrupted paid submission is not automatically retried',async()=>{
  let submissions=0
  const db={}
  const send=async(url)=>{
    submissions++
    throw Error('interrupted')
  }
  const studio=familyStudio({db,model,save:()=>{},readKey:()=>'fixture',send})
  const input={op:'clone',engine:'ali/cosyvoice-v3.5-flash',name:'家人',audio:sample().toString('base64')}
  await assert.rejects(studio.action(input),/结果未知/)
  await assert.rejects(studio.action(input),/同名/)
  assert.equal(studio.list()[0].state,'unknown')
  assert.equal(submissions,1)
})

test('no fee-based enrollment through stale clients, CosyVoice keeps the family name local',async t=>{
  const db={},audio=sample().toString('base64')
  let sent=0
  const send=async(url,opt)=>{
    assert(!opt.body.includes('测试家人'))
    assert.equal(JSON.parse(opt.body).input.audio,'data:audio/wav;base64,'+audio)
    sent++
    return Response.json({output:{voice_id:'server-only'}})
  }
  const studio=familyStudio({db,model,save:()=>{},readKey:k=>{assert.equal(k,'ali');return 'fixture'},send})
  const input={op:'clone',audio,name:'测试家人'}
  for(const engine of [undefined,'minimax-speech-02-hd','cn/speech-2.8-hd','ali/qwen-audio-3.1-tts-plus'])
    await assert.rejects(studio.action({...input,engine}),/免复刻费/)
  assert.equal(sent,0)
  const {id}=await studio.action({...input,engine:'ali/cosyvoice-v3.5-flash'})
  assert.match(id,/^Paw1[a-z0-9]{24}$/)
  assert.equal(sent,1)
  assert.equal(studio.list()[0].state,'pending')
  assert(!JSON.stringify(db).includes(audio))
  assert(!JSON.stringify(studio.list()).includes('server-only'))
})
