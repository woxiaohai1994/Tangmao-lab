import test from 'node:test'
import assert from 'node:assert/strict'
import {doubao,officialSamples,sichuanVoice,vivi,tts2,tts3} from '../voice/doubao.js'
import {estimate,languages,referenceProfile,service,system} from '../voice/voices.js'
import {directSpeak} from '../voice/direct.js'
import {cacheInput} from '../voice/provider.js'
import model from '../voice/model.js'

const b=Buffer.from('ID3'+'m'.repeat(101))
const chunks=[b.subarray(0,5),b.subarray(5)].map(a=>a.toString('base64'))
const row={text:'别着急，咱们再想想！',speed:.93,emotion:'sad',...referenceProfile(model,sichuanVoice),pitch:2}
const sample=async(line,send)=>directSpeak({engine:line.engine,key:'fake',send},line,line.voice)
function split(text){
  return new Response(new ReadableStream({start(controller){
    const buffer=Buffer.from(text)
    for(let i=0;i<buffer.length;i+=11)controller.enqueue(buffer.subarray(i,i+11))
    controller.close()
  }}))
}

test('Doubao preset IDs are bound to versions and estimate the two billing rules',()=>{
  for(const [id,{engine,label}] of Object.entries(doubao)){
    assert.equal(model.voices[id],label)
    assert.equal(service(engine),'volc')
    assert.equal(referenceProfile(model,id).engine,engine)
    const line={...row,...referenceProfile(model,id)}
    assert.doesNotThrow(()=>cacheInput(line))
    assert.throws(()=>cacheInput({...line,engine:engine===tts2?tts3:tts2}))
    if(engine===tts3)assert.equal(new URL(officialSamples[id]).hostname,'portal.volccdn.com')
  }
  for(const id in system)assert.equal(new URL(officialSamples[id]).hostname,'g-adoc.alcasset.com')
  assert.equal(row.language,'zh-sc')
  assert.equal(estimate(tts2,'嗨！'),'约 ¥0.0006')
  assert.equal(estimate(tts3,'嗨！'),'约 ¥0.00045')
  assert.equal(estimate(tts3,''),'复用录音，免费')
  assert.notEqual(cacheInput(row),cacheInput({...row,language:''}))
  assert.notEqual(cacheInput(row),cacheInput({...row,emotion:'happy'}))
})
test('3.0 JSONL streams are reassembled, including a split audio event',async()=>{
  const bytes=await sample(row,async(url,req)=>{
    assert.equal(url,'https://voice.cn-beijing.volces.com/api/v3/text-to-speech/'+sichuanVoice+'/streaming')
    assert.equal(req.headers['X-Api-Key'],'fake')
    const body=JSON.parse(req.body)
    assert.equal(body.language_code,'zh-CN-x-sichuan')
    assert.equal(body.text,row.text)
    assert.equal(body.voice_settings.speed,.93)
    assert.equal(body.voice_settings.pitch,2)
    assert.match(body.voice_settings.instructions[0],/安慰/)
    assert.equal(body.model_id,'doubao-seed-tts-3.0')
    return split([{event:'ready'},...chunks.map(audio=>({event:'audio',audio})),
      {event:'final',reason:'TTS_STREAM_FINAL_REASON_CLOSED'}].map(x=>JSON.stringify(x)).join('\r\n'))
  })
  assert.deepEqual(bytes,b)
})
test('2.0 SSE uses its own resource and restricts explicit dialect to Vivi',async()=>{
  const line={...row,voice:vivi,engine:tts2}
  const bytes=await sample(line,async(url,req)=>{
    assert.equal(url,'https://openspeech.bytedance.com/api/v3/tts/unidirectional/sse')
    assert.equal(req.headers['X-Api-Resource-Id'],'seed-tts-2.0')
    assert.equal(req.headers['X-Api-Key'],'fake')
    const body=JSON.parse(req.body).req_params
    assert.equal(body.speaker,vivi)
    assert.equal(body.audio_params.speech_rate,-7)
    const additions=JSON.parse(body.additions)
    assert.equal(additions.explicit_dialect,'sichuan')
    assert.equal(additions.post_process.pitch,2)
    assert.match(additions.context_texts[0],/安慰/)
    return split(chunks.map(data=>'event: 352\ndata: '+JSON.stringify({code:0,data})+'\n\n').join('')+
      'data: {"code":0,"data":null}\n\nevent: 152\ndata: {"code":20000000}')
  })
  assert.deepEqual(bytes,b)
  const voice='zh_male_tangseng_uranus_bigtts'
  assert(!('zh-sc' in languages(tts2,voice)))
  assert.throws(()=>cacheInput({...line,voice}))
})
test('key failures are retryable, lost final events or partial audio are not cached',async()=>{
  const rejected=e=>e.rejected===true&&!e.message.includes('secret')
  await assert.rejects(sample(row,async()=>new Response('secret',{status:401})),rejected)
  await assert.rejects(sample(row,async()=>split('{"event":"error","error":{"code":"auth","message":"secret"}}')),rejected)
  await assert.rejects(sample(row,async()=>split('{"event":"ready"}\n{"event":"audio","audio":"'+b.toString('base64')+'"}')),/不完整/)
  await assert.rejects(sample({...row,voice:vivi,engine:tts2},async()=>split('data: {"code":45000001,"message":"secret"}')),rejected)
})

test('resource denials are actionable for both 403 JSON and 200 SSE without exposing provider messages',async()=>{
  const message='[resource_id=volc.seedtts.default] requested resource not granted secret'
  const denied=version=>e=>e.rejected&&e.message.includes('合成 '+version)&&e.message.includes('开通管理')&&!/secret|余额/.test(e.message)
  await assert.rejects(sample(row,async()=>Response.json({event:'error',error:{code:'forbidden',message}},{status:403})),denied('3.0'))
  await assert.rejects(sample({...row,voice:vivi,engine:tts2},async()=>split('event: 153\ndata: '+JSON.stringify({code:45000030,message}))),denied('2.0'))
})
