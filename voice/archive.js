// Recover the previous provider's files locally. Never assign those recordings
// to the new voice's synthesis cache, or a trial could replay the wrong speaker.
import {resolveRow} from './casting.js'
import {personal} from './voices.js'
import model from './model.js'

function oldKey(row,hash){
  const {text,voice,emotion,speed,pitch}=row
  const body=JSON.stringify({text:text.trim(),voice_id:voice,emotion,speed,pitch,volume:1,
    pronunciation_dict:[],english_normalization:false,enable_base64_output:false})
  const version=personal(voice)?'speech-02-hd':row.engine?.replace(/^minimax-/,'')
  return hash(!version||version==='speech-2.8-hd'?body:'rhart-audio/text-to-audio/'+version+'\n'+body)
}
export function archiveVoices(db,lookup,roles,hash,idFor){
  const inactive=choice=>choice&&!Object.hasOwn(model.voices,choice.voice)
  for(const [id,saved] of Object.entries(db.rows)){
    const base=lookup.get(id)
    if(!base)continue
    const row=resolveRow(base,saved,db.profiles)
    if(!inactive(row))continue
    const previous={...row,engine:saved.engine||undefined}
    if(!row.recording&&!row.customVoice&&db.profiles[row.role])Object.assign(previous,db.profiles[row.role])
    const old=oldKey(previous,hash)
    const file=row.recording?.key===old?row.recording.file:db.assets[old]
    const replacement={voice:roles[row.role],engine:model.id,language:''}
    Object.assign(saved,replacement)
    saved.recording=file?{key:idFor({...row,...replacement}),file,archived:true}:null
  }
  for(const [role,profile] of Object.entries(db.profiles))if(inactive(profile))delete db.profiles[role]
}
