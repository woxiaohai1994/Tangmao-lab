import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {approveRows,resolveRow,updateProfiles as update} from '../voice/casting.js'
import {cast} from '../voice/auditions/catalog.js'
import {roles,script} from '../voice/lines.js'
import {tts3} from '../voice/doubao.js'
import {requestBody,audioType} from '../voice/provider.js'
import {cueParts,mealsByPet} from '../src/voiceCues.js'

const updateProfiles=(db,patch)=>update(db,patch,roles)

test('every role has a valid replacement preset and local audition archives are complete when present',()=>{
  const rows=script()
  // Local recordings are optional. Check the entire set when an archive is installed.
  const hasArchive=readdirSync(new URL('../voice/auditions/',import.meta.url)).some(name=>name.endsWith('.mp3'))
  const ids=new Set()
  for(const [role,{samples}] of Object.entries(cast)){
    assert.ok(Object.hasOwn(roles,role)&&rows.some(row=>row.role===role),role)
    for(const clip of samples){
      requestBody({...clip,voice:roles[role]})
      if(hasArchive){
        const bytes=readFileSync(new URL('../voice/auditions/'+clip.id+'.mp3',import.meta.url))
        assert.equal(audioType(bytes),'mp3')
      }
      assert(!ids.has(clip.id));ids.add(clip.id)
    }
  }
  assert.ok(ids.size>=29)
  assert.equal(roles['海盗爷爷'],'multi_male_qingcang_v3_uranus_bigtts')
  for(const scene of ['天平找轻珠','狼羊菜过河','拿贝壳'])assert(rows.some(r=>r.scene===scene))
  assert(rows.some(r=>r.source==='白天再找绿树叶，换邀请函吧！'))
})
test('the six pets have separate meals but the previous two shared clips still work',()=>{
  const rows=script()
  const actors=new Set()
  for(const pair of Object.values(mealsByPet)){
    for(const [i,text] of pair.entries()){
      const actor=rows.find(r=>r.source===text).role
      assert.ok(cast[actor]);actors.add(actor)
      assert.deepEqual(cueParts(text,key=>key===text),[text])
      assert.deepEqual(cueParts(text,()=>false),[i?'最喜欢这个啦！':'真好吃！'])
    }
  }
  assert.equal(actors.size,6)
})
test('saved voice overrides follow future scenes, preserving custom clips and selected releases',()=>{
  const db={profiles:{}}
  const line={role:'绿树叶',voice:roles['绿树叶'],pitch:0,speed:1.05,emotion:'neutral',source:'树屋'}
  const saved={text:'我来陪你！',approved:'old.mp3'}
  const voice={voice:roles['小岛主'],pitch:2,engine:tts3}
  updateProfiles(db,{'绿树叶':voice})
  assert.deepEqual(resolveRow(line,saved,db.profiles),{...line,...saved,...voice})
  assert.equal(resolveRow({...line,source:'新活动'},undefined,db.profiles).pitch,2)
  for(const overrides of [{recording:{file:'own.wav'}},{customVoice:true}]){
    assert.equal(resolveRow(line,overrides,db.profiles).voice,line.voice)
  }
  const sample={...cast['绿树叶'].samples[0],voice:roles['绿树叶']}
  updateProfiles(db,{'绿树叶':sample})
  const fresh=resolveRow(line,saved,db.profiles)
  assert.equal(fresh.speed,sample.speed)
  assert.equal(fresh.emotion,sample.emotion)
  assert.equal(fresh.text,saved.text)
  assert.equal(fresh.approved,'old.mp3')
  assert.throws(()=>updateProfiles(db,{'绿树叶':null,'海盗爷爷':{...voice,speed:4}}))
  assert.equal(db.profiles['绿树叶'].voice,sample.voice)
  updateProfiles(db,{'绿树叶':null})
  assert.deepEqual(resolveRow(line,saved,db.profiles),{...line,...saved})
})
test('legacy actor labels migrate without losing personal speaker assignments',()=>{
  const base=script().find(r=>r.source==='啊，我才不是什么外星人！')
  assert.equal(resolveRow(base,{role:'小岛主'},{}).role,'稻草人')
  assert.equal(resolveRow(base,{role:'小岛主',customRole:true},{}).role,'小岛主')
})
test('bulk review changes only the requested files and rejects stale selections atomically',()=>{
  const db={rows:{a:{approved:'old'},b:{approved:'keep'}}}
  const get=id=>({id,fingerprint:id,file:id+'.mp3'})
  assert.throws(()=>approveRows(db,[get('a'),{...get('b'),file:'other.mp3'}],get))
  assert.equal(db.rows.a.approved,'old')
  approveRows(db,[get('a'),get('c')],get)
  assert.equal(db.rows.a.approved,'a.mp3')
  assert.equal(db.rows.c.approved,'c.mp3')
  assert.equal(db.rows.b.approved,'keep')
})

test('publishing replaces only audio in both existing builds, including on repeat',async t=>{
  const {mkdtempSync,mkdirSync,rmSync,writeFileSync}=await import('node:fs')
  const {tmpdir}=await import('node:os')
  const {join}=await import('node:path')
  const {publishVoices}=await import('../voice/publish.js')
  const dir=mkdtempSync(join(tmpdir(),'paw-release-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const file='a'.repeat(64)+'.mp3',source='小心 </script> 呀'
  writeFileSync(join(dir,file),'audio')
  for(const folder of ['play','dist']){
    mkdirSync(join(dir,folder))
    writeFileSync(join(dir,folder,'index.html'),'<head></head><body>'+folder+'</body>')
  }
  const publish=()=>publishVoices(dir,dir,[{source,file}])
  publish();publish()
  for(const folder of ['play','dist']){
    const html=readFileSync(join(dir,folder,'index.html'),'utf8')
    assert.equal(html.match(/id="paw-voices"/g).length,1)
    assert(html.endsWith('</head><body>'+folder+'</body>'))
    const index=JSON.parse(html.split('id="paw-voices">')[1].split('</script>')[0])
    assert.equal(index[source][0],folder==='play'?'./voices/'+file:'data:audio/mpeg;base64,YXVkaW8=')
  }
  const previous=readFileSync(join(dir,'play/index.html'),'utf8')
  writeFileSync(join(dir,'dist/index.html'),'not a game')
  assert.throws(()=>publishVoices(dir,dir,[]))
  assert.equal(readFileSync(join(dir,'play/index.html'),'utf8'),previous)
  assert.deepEqual(JSON.parse(readFileSync(join(dir,'pack.json'))),[{source,file}])
})
