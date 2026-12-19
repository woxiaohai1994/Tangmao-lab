import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {cacheInput,requestBody} from '../voice/provider.js'
import {releaseEntry,voicePage} from '../voice/pack.js'
import model from '../voice/model.js'
import {archiveVoices} from '../voice/archive.js'

const line={id:'cue',role:'店员',text:'一起玩吧！',voice:'Lively_Girl',pitch:0,speed:1,emotion:'happy'}
test('retired audio stays local and cannot masquerade as a new preset',()=>{
  const voice='multi_female_tuanzi_v3_uranus_bigtts'
  const base={...line,voice,engine:model.id}
  const key=JSON.stringify({...requestBody(base),voice_id:line.voice})
  const db={rows:{cue:{...line,approved:'old'}},assets:{[key]:'old'},profiles:{}}
  const lookup=new Map([['cue',base]])
  for(let i=0;i<2;i++)archiveVoices(db,lookup,{店员:voice},x=>x,cacheInput)
  assert.equal(db.rows.cue.approved,'old')
  assert.equal(db.rows.cue.recording.file,'old')
  assert.equal(db.rows.cue.recording.key,cacheInput(base))
  assert.equal(db.assets[cacheInput(base)],undefined)
  assert.throws(()=>cacheInput(line))
  assert.throws(()=>cacheInput({...base,engine:'minimax-speech-2.8-hd'}))
})

test('approved take keeps its published wording while an edit is still a draft',()=>{
  const row={source:'你好',approved:'A',text:'新草稿',history:[{file:'A',text:'已选台词'}]}
  assert.deepEqual(releaseEntry(row),{source:'你好',file:'A',text:'已选台词'})
  assert.equal(releaseEntry({...row,selected:true}).text,'新草稿')
  assert.throws(()=>releaseEntry({...row,history:[]}))
})
test('one draw per utterance, matching preview, portable captions, old packs and safe script data',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'paw-test-'))
  const original=globalThis.document
  t.after(()=>{rmSync(dir,{recursive:true,force:true});if(original)globalThis.document=original;else delete globalThis.document})
  const source='早上好',a='a'.repeat(64)+'.wav',b='b'.repeat(64)+'.mp3',rewrite='看！</script>$&'
  for(const file of [a,b])writeFileSync(join(dir,file),'fixture')
  const entries=[{source,file:a},{source,file:b,text:rewrite},{source:'晚安',file:b}]
  const html=voicePage('<head></head>',dir,()=>{},entries)
  const data=html.split('id="paw-voices">')[1].split('</script>')[0]
  globalThis.document={getElementById:()=>({textContent:data})}
  const {narrationFor}=await import('../src/voicePlayer.js?paired')
  let previous
  for(let i=0;i<10;i++){
    const selection=narrationFor(source,[source])
    assert.notEqual(selection.text,previous)
    assert.equal(selection.urls[0],'./voices/'+(selection.text===source?a:b))
    assert([source,rewrite].includes(selection.text))
    assert.deepEqual(narrationFor(source,[source],true),selection)
    previous=selection.text
  }
  assert.deepEqual(narrationFor('晚安',['晚安']),{text:'晚安',urls:['./voices/'+b],custom:false})
  assert.equal(narrationFor('缺失',['缺失']),null)
})

test('roles bind voice and model together, leaving local recordings alone',async()=>{
  const {updateProfiles,resolveRow}=await import('../voice/casting.js')
  const db={profiles:{}},engine='ali/qwen-audio-3.1-tts-flash',voice='longanhuan_v3.1'
  updateProfiles(db,{店员:{voice,pitch:0}},{店员:voice})
  assert.equal(resolveRow(line,{},db.profiles).engine,engine)
  assert.equal(resolveRow(line,{engine:model.id,recording:{file:'local'}},db.profiles).engine,model.id)
  assert.throws(()=>updateProfiles(db,{店员:{engine:'bad'}},{店员:voice}))
})
