import test from 'node:test'
import assert from 'node:assert/strict'
import {rolePlan,applyRole,releaseRole,signature} from '../voice/adapt.js'
import {resolveRow} from '../voice/casting.js'
import {cacheInput,engineFor} from '../voice/provider.js'
import {directBody,directClone,directPreview,directSpeak} from '../voice/direct.js'
import {familyStudio} from '../voice/family.js'
import model from '../voice/model.js'
import {providers,cloneModels,modelsFor,estimate} from '../voice/voices.js'

const role='小岛主',voice='longanhuan_v3.1',engine='ali/qwen-audio-3.1-tts-flash'
const profile={voice,engine,language:'zh-sc',pitch:0}
const original={id:'a',source:'你好呀',text:'你好呀',emotion:'happy',speed:1,voice:'multi_female_tuanzi_v3_uranus_bigtts',pitch:1,role}
const own={...original,id:'b',text:'再来吧',customVoice:true,recording:{file:'voice.wav'},variant:true,emotion:'neutral'}
const second={...original,id:'c',source:'回家',text:'回家',role:'爷爷',voice:'multi_male_qingcang_v3_uranus_bigtts'}
const fakeFile=r=>r.id+'-'+r.voice+'.mp3'
const view=r=>({...r,file:fakeFile(r),fingerprint:cacheInput(r)})
test('trial is isolated, all includes custom and variants, release limited to this role',()=>{
  const inventory=[original,own,second]
  const db={rows:{b:own,c:second},profiles:{}}
  const backup=structuredClone(db)
  const plan=rolePlan(role,profile,inventory,view)
  assert.deepEqual(db,backup)
  assert.equal(plan.targets.length,2)
  assert.deepEqual(plan.targets.map(t=>t.emotion),['happy','neutral'])
  assert(plan.targets.every(t=>t.language==='zh-sc'&&t.voice===voice&&!t.recording))
  const stamp=signature(plan.targets)
  assert.throws(()=>applyRole(db,role,plan,[],view,()=>true))
  assert.throws(()=>applyRole(db,role,plan,stamp,view,f=>f.startsWith('a')))
  assert.deepEqual(db,backup)
  applyRole(db,role,plan,stamp,view,()=>true)
  assert.equal(db.takes.b[0].file,fakeFile(own))
  assert.equal(db.rows.b.approved,fakeFile(plan.targets[1]))
  assert.equal(db.rows.b.customVoice,false)
  assert.equal(resolveRow(own,db.rows.b,db.profiles).voice,voice)
  assert.equal(resolveRow({...original,id:'future'},undefined,db.profiles).language,'zh-sc')
  assert.deepEqual(db.rows.c,second)
  const other={source:'回家',file:'previous.mp3',text:'上次发布的台词'}
  const published=releaseRole([other,{source:'你好呀',file:'old.mp3'}],plan.targets,inventory)
  assert.deepEqual(published,[other,...plan.targets.map(({id,source,file,text})=>({id,source,file,text}))])
})
test('Sichuan dialect changes the cache and system or cloned voice instructions independently of mood',()=>{
  const line={...original,...profile}
  assert.notEqual(cacheInput(line),cacheInput({...line,language:''}))
  assert.throws(()=>cacheInput({...original,language:'not-a-dialect'}))
  const body=directBody(line,line.voice)
  assert.deepEqual(body.input.language_hints,['zh-sc'])
  assert(!body.input.instruction.includes('四川'))
  for(const id of ['ali/cosyvoice-v3.5-plus','ali/qwen-audio-3.1-tts-plus']){
    const {input}=directBody({...line,engine:id,emotion:'surprised'},'remote-cloned-id')
    assert.match(input.instruction,/四川话.*惊喜/)
    assert.equal(input.voice,'remote-cloned-id')
    assert.equal(input.text,line.text)
  }
  assert.deepEqual(directBody({...line,language:'en'},line.voice).input.language_hints,['en'])
})
test('Bailian enrollment waits for review then synthesizes using the bound private ID',async()=>{
  const ctx={key:'fake',engine:'ali/cosyvoice-v3.5-flash',workspace:'llm-test',send:async(url,opts)=>{
    if(url instanceof URL){
      assert.equal(opts.headers,undefined)
      return new Response('ID3'+'a'.repeat(100))
    }
    assert(url.startsWith('https://llm-test.cn-beijing.maas.aliyuncs.com/'))
    const {input,model}=JSON.parse(opts.body)
    if(input.action==='create_voice'){
      assert.match(input.audio,/^data:audio\/wav;base64,/)
      assert.equal(model,'voice-enrollment')
      assert.equal(input.target_model,'cosyvoice-v3.5-flash')
      return Response.json({output:{voice_id:'private-sample'}})
    }
    if(input.action==='query_voice')return Response.json({output:{status:'OK'}})
    assert.equal(input.voice,'private-sample')
    return Response.json({output:{audio:{url:'https://oss.aliyuncs.com/clip.mp3'}}})
  }}
  const item=await directClone(ctx,'Paw1abcdef123456',Buffer.from('audio'))
  assert.equal(item.task,'review')
  const preview=await directPreview(ctx,item,()=>{})
  assert.equal(preview.bytes.length,103)
  await assert.rejects(directSpeak({...ctx,send:async()=>Response.json({output:{audio:{url:'https://invalid.example/voice'}}})},original,'voice'))
})
test('only enabled services and enrollment without extra fees are selectable',async()=>{
  assert.deepEqual(Object.keys(providers),['volc','ali'])
  assert.deepEqual(Object.keys(cloneModels),['ali/cosyvoice-v3.5-flash','ali/cosyvoice-v3.5-plus'])
  assert.deepEqual(Object.keys(modelsFor(model,voice)),[engine])
  assert.equal(Object.hasOwn(model.voices,'male-qn-qingse'),false)
  let sent=0
  for(const engine of ['volc/seed-tts-2.0','volc/doubao-seed-tts-3.0','cn/speech-2.8-hd','minimax-speech-02-hd','ali/qwen-audio-3.1-tts-flash']){
    await assert.rejects(directClone({engine,send:()=>sent++},'test',Buffer.alloc(1)),/免复刻费/)
  }
  assert.equal(sent,0)
})
test('estimates distinguish free replays, character billing and token billing',()=>{
  const line='你好呀！点宝箱，一起来赚金币吧。'
  assert.match(estimate(engine,''),/免费/)
  assert.match(estimate(engine,line),/Token/)
  assert.equal(estimate('ali/cosyvoice-v3.5-flash',line),'约 ¥0.00232')
  assert.equal(estimate('volc/doubao-seed-tts-3.0',line),'约 ¥0.00435')
})
test('existing RH and new family voices cannot cross provider boundaries',t=>{
  const db={family:{Paw1old:{file:'old.mp3',name:'旧'},Paw1new:{file:'new.mp3',engine,remote:'testID',name:'新'}}}
  const studio=familyStudio({db,model})
  t.after(()=>{for(const k of Object.keys(db.family)){delete model.familyEngines[k];delete model.voices[k]}})
  assert.equal(engineFor({...original,voice:'Paw1old'}),undefined)
  assert.equal(studio.list()[0].engine,null)
  assert.equal(model.voices.Paw1old,undefined)
  assert.equal(engineFor({...original,voice:'Paw1new'}),engine)
  assert.equal(studio.list().some(i=>i.remote),false)
  assert.throws(()=>cacheInput({...original,voice:'Paw1old',language:'zh-sc'}))
})
