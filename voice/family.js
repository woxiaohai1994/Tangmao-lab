import {cloneModels,service,voiceModels} from './voices.js'
import {directClone,directPreview} from './direct.js'
import {randomBytes} from 'node:crypto'

export function checkRecording(bytes){
  // Only accept the mono 24 kHz PCM produced by the microphone recorder.
  if(bytes.length<48000*10+44||bytes.length>48000*61+44||
    bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,16)!=='WAVEfmt '||
    bytes.readUInt32LE(16)!==16||bytes.readUInt16LE(20)!==1||bytes.readUInt16LE(22)!==1||
    bytes.readUInt32LE(24)!==24000||bytes.readUInt16LE(34)!==16||
    bytes.toString('ascii',36,40)!=='data'||bytes.readUInt32LE(40)!==bytes.length-44)
    throw Error('请用麦克风录制 10 到 60 秒的声音')
  let active=0
  for(let i=44;i+1<bytes.length;i+=2)if(Math.abs(bytes.readInt16LE(i))>=200)active++
  if(active<12000)throw Error('声音太轻，请靠近麦克风重新录制')
}

export function familyStudio({db,model,save,readKey,storeAudio,used,send=fetch}){
  const entries=db.family??={}
  const attach=(id,item)=>{if(item.file&&Object.hasOwn(voiceModels,item.engine)&&service(item.engine)==='ali'){
    model.voices[id]='家人 · '+item.name
    model.familyEngines[id]=item.engine
  }}
  for(const [id,item] of Object.entries(entries))attach(id,item)
  const list=()=>Object.entries(entries).map(([id,{name,file,task,engine}])=>({
    id,name,file,engine:Object.hasOwn(voiceModels,engine)&&service(engine)==='ali'?engine:null,state:file?'ready':task==='unknown'?'unknown':'pending'
  }))
  async function action(input){
    let {id,op}=input
    if(op==='clone'){
      const name=typeof input.name==='string'?input.name.trim():''
      if(!name||name.length>16)throw Error('请给音色取个名字，最多 16 字')
      if(list().some(item=>item.name===name))throw Error('已有同名音色，请换个名字')
      const bytes=Buffer.from(input.audio,'base64')
      checkRecording(bytes)
      const engine=input.engine
      if(!Object.hasOwn(cloneModels,engine))throw Error('仅支持免复刻费的百炼 CosyVoice 模型')
      const provider=service(engine),key=readKey(provider)
      id='Paw1'+randomBytes(12).toString('hex')
      // Persist before submission so a lost response cannot cause a second charge.
      entries[id]={name,engine,task:'unknown'}
      save()
      try{
        Object.assign(entries[id],await directClone({key,engine,workspace:db.workspace,send},id,bytes))
      }catch(e){
        if(e.rejected){delete entries[id];save();throw e}
        throw Error('复刻提交结果未知，请核对服务商任务记录后再操作')
      }
    }else{
      if(!Object.hasOwn(entries,id))throw Error('找不到家人音色，请刷新')
      const item=entries[id]
      if(op==='remove'){
        if(used(id))throw Error('这个音色仍在使用，请先更换对应的角色或单句音色')
        delete entries[id]
        delete model.voices[id]
        delete model.familyEngines[id]
      }else if(op==='query'){
        if(!item.task||item.task==='unknown')throw Error('没有可查收的复刻任务')
        if(!Object.hasOwn(voiceModels,item.engine)||service(item.engine)!=='ali')throw Error('已停用的配音服务无法查收新任务')
        const key=readKey(service(item.engine))
        const result=await directPreview({key,engine:item.engine,workspace:db.workspace,send},item,save)
        if(result.failed){
          delete entries[id]
          save()
          throw Error('音色复刻失败，请到服务商核对任务')
        }
        if(result.bytes){
          item.file=storeAudio(result.bytes)
          delete item.task
          attach(id,item)
        }else return {id,family:list()}
      }else throw Error('无效的音色操作')
    }
    save()
    return {id,family:list()}
  }
  return {action,list}
}
