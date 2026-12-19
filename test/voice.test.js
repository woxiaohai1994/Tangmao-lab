import test from 'node:test'
import assert from 'node:assert/strict'
import {script,roles} from '../voice/lines.js'
import {requestBody,audioType} from '../voice/provider.js'
import {readQuestion} from '../src/math.js'
import {playTracks} from '../src/voicePlayer.js'
import {validClip} from '../voice/pack.js'

test('all studio defaults are legal and small arithmetic prompts have a complete cue',()=>{
  const rows=script()
  const triggers=new Set(rows.map(x=>x.source))
  assert.equal(triggers.size,rows.length)
  for(const r of rows){
    assert.ok(!r.source.includes('undefined'))
    requestBody({text:r.source,emotion:r.emotion,voice:roles[r.role],speed:.96,pitch:0})
  }
  for(let a=0;a<=10;a++)for(let b=0;b<=10;b++){
    if(a+b<=10)assert(triggers.has(readQuestion({a,b,op:'+'})))
    if(a>=b)assert(triggers.has(readQuestion({a,b,op:'-'})))
  }
  assert.throws(()=>requestBody({text:'1',voice:'wrong'}))
})

test('retired voices and invalid files cannot be submitted',()=>{
  assert.throws(()=>requestBody({text:'你好',emotion:'happy',voice:'Lively_Girl',speed:1,pitch:0}))
  assert.throws(()=>audioType(Buffer.alloc(100)))
  assert(!validClip('../audio.wav'))
})
test('recorded cues avoid a repeat, combine fishing cues and fall back for missing questions',async t=>{
  const old=globalThis.document
  t.after(()=>{if(old)globalThis.document=old;else delete globalThis.document})
  const prefix='找一找，哪条小鱼是答案？',q='三加上二，等于几？'
  globalThis.document={getElementById:()=>({textContent:JSON.stringify({[prefix]:['lead'],[q]:['A','B']})})}
  const {tracks}=await import('../src/voicePlayer.js?test')
  const [first]=tracks(q,[q])
  const next=tracks(prefix+q,[prefix+q])
  assert.equal(next[0],'lead')
  assert.notEqual(next[1],first)
  assert.equal(tracks(prefix+'未配音',[prefix+'未配音']),null)
})
test('stale audio cannot play after navigation during decoding',async()=>{
  const job={}
  let started=0,finish
  const context={
    async decodeAudioData(){return new Promise(r=>{finish=r})},
    createBufferSource(){started++;throw Error('stale')}
  }
  const play=playTracks(context,['data:audio/wav;base64,YQ=='],job,()=>{})
  while(!finish)await new Promise(r=>setImmediate(r))
  job.cancel()
  finish({})
  await assert.rejects(play,{name:"AbortError"})
  assert.equal(started,0)
})

test('all 0–100 additions, subtractions, fishing and private name prompts resolve to inventory',async()=>{
  const {cueParts}=await import('../src/voiceCues.js')
  const has=new Set(script().map(x=>x.source))
  const cues=text=>cueParts(text,key=>has.has(key))
  for(let a=0;a<=100;a++)for(let b=0;b<=100;b++)for(const op of ['+','-']){
    if(op==='+'?a+b>100:b>a)continue
    const question=readQuestion({a,b,op})
    for(const prefix of ['','找一找，哪条小鱼是答案？']){
      const fields=cues(prefix+question)
      assert(fields.every(x=>has.has(x)))
      assert.equal(fields.join(''),prefix+question)
    }
  }
  for(const personal of ['嗨，桔子！我是绿树叶！','桔子升级啦！','你好呀，蓝蓝','蓝蓝最爱吃苹果。点食物，喂给它吧。']){
    const fields=cues(personal)
    assert(fields.every(x=>has.has(x)))
    assert.doesNotMatch(fields.join(''),/桔子|蓝蓝/)
  }
})

test('trimming only removes end silence, with margins before and after speech',async()=>{
  const {bounds}=await import('../src/voicePlayer.js')
  const samples=new Float32Array(1000)
  const buffer={duration:1,sampleRate:1000,getChannelData:()=>samples}
  assert.throws(()=>bounds(buffer))
  samples[300]=.1
  samples[699]=.1
  const [start,duration]=bounds(buffer)
  assert(Math.abs(start-.255)<.001&&Math.abs(duration-.5)<.001)
})

test('guide A keeps one voice and uses different timing for teaching, celebration and retry',()=>{
  const rows=script().filter(r=>r.role==='岛屿向导')
  assert.equal(roles['岛屿向导'],'multi_female_xiaoxue_v3_uranus_bigtts')
  for(const row of rows){
    assert.equal(row.voice,roles['岛屿向导'])
    assert.equal(row.pitch,0)
    requestBody(row)
  }
  const read=source=>{
    const {emotion,speed}=rows.find(r=>r.source===source)
    return [emotion,speed]
  }
  assert.deepEqual(read('三加上二，等于几？'),['happy',1])
  assert.deepEqual(read('答对啦！得到5个金币。'),['happy',1.05])
  assert.deepEqual(read('没关系，点点水果，数一数。'),['neutral',.93])
  assert.deepEqual(read('你拿到了最后一个，你赢啦！'),['happy',1.05])
  assert.deepEqual(read('伙伴拿到了最后一个。再试试吧！'),['neutral',.93])
  // A losing last move cannot trigger the recording for a winning last move.
  assert.equal(rows.find(r=>r.source==='伙伴拿到了最后一个，你赢啦！').text,'伙伴拿到了最后一个，你赢啦！')
  assert.deepEqual(read('你拿到了最后一个，这次是伙伴赢。'),['neutral',.93])
})
