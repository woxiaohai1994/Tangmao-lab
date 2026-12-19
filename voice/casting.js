import model from './model.js'
import {modelsFor} from './voices.js'
import {cacheInput} from './provider.js'

// A profile overrides delivery only. Keep the original timing/emotion unless chosen.
export function delivery(profile){
  const {voice,pitch,speed,emotion,language}=profile
  if(!voice)throw Error('请选择音色')
  const engine=profile.engine??Object.keys(modelsFor(model,voice))[0]
  cacheInput({text:'试听',voice,engine,language,pitch,speed:speed??1,emotion:emotion??'happy'})
  return {voice,pitch,...(language!==undefined?{language}:{}),...(engine?{engine}:{}),...(speed==null?{}:{speed}),...(emotion==null?{}:{emotion})}
}
export function resolveRow(base,saved,profiles){
  const row={...base,...saved}
  // Earlier drafts persisted the original speaker even when nobody edited it.
  if(!saved?.customRole&&!row.variant)row.role=base.role
  if(!row.customVoice&&!row.recording)Object.assign(row,profiles[row.role])
  return row
}
export function updateProfiles(db,patch,roles){
  const checked={}
  for(const [role,choice] of Object.entries(patch)){
    if(!Object.hasOwn(roles,role))throw Error('请选择角色')
    checked[role]=choice===null?null:delivery(choice)
  }
  for(const [role,choice] of Object.entries(checked)){
    if(choice)db.profiles[role]=choice
    else delete db.profiles[role]
  }
}

// Confirm one exact list, including cached duplicates, without changing other reviews.
export function approveRows(db,items,get){
  const rows=items.map(({id,fingerprint,file})=>{
    const r=get(id)
    if(!r.file||file!==r.file||fingerprint!==r.fingerprint)throw Error('台词或录音已更新，请刷新后再选入')
    return r
  })
  for(const r of rows)db.rows[r.id]={...db.rows[r.id],approved:r.file}
}

// Audio is content-addressed on disk. Store only the matching script and delivery,
// separate from variants (variants are played randomly in the game).
export function rememberTake(db,row){
  if(!row.file)return
  const {id,file,text,role,voice,pitch,speed,emotion}=row
  const take={file,text,role,language:row.language||'',local:row.recording?.file===file,engine:row.engine??model.id,voice,pitch,speed,emotion,customVoice:!!row.customVoice}
  db.takes??={}
  db.takes[id]=[take,...(db.takes[id]||[]).filter(t=>t.file!==file)]
}

export function restoreTake(db,row,base,take,asset){
  const {id}=row
  const {file,text,role,voice,pitch,speed,emotion}=take
  const settings={text,role,language:take.language||'',engine:take.engine??model.id,voice,pitch,speed,emotion}
  const saved={...db.rows[id],...settings,approved:file,customRole:true,
    customVoice:take.customVoice,recording:null}
  // Keep following the role if it would still produce this take. Otherwise
  // override this line only, without changing the rest of the character's lines.
  const linked=resolveRow(base,saved,db.profiles)
  if(Object.keys(settings).some(k=>settings[k]!==linked[k]))saved.customVoice=true
  if(asset.file!==file)saved.recording={file,key:asset.key}
  rememberTake(db,row)
  db.rows[id]=saved
}
