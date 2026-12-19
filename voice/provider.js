import {modelsFor,languages,personal} from './voices.js'
import model from './model.js'

export function requestBody({text,voice,emotion,speed,pitch}){
  if(typeof text!=='string'||!text.trim()||Array.from(text).length>500||
    !Object.hasOwn(model.voices,voice)||!Object.hasOwn(model.emotions,emotion)||
    !Number.isFinite(speed)||speed<.5||speed>2||!Number.isInteger(pitch)||Math.abs(pitch)>12)
    throw Error('检查台词和声音参数，单条限 500 字')
  return {text:text.trim(),voice_id:voice,emotion,speed,pitch,volume:1,
    pronunciation_dict:[],english_normalization:false,enable_base64_output:false}
}

export function engineFor(row){
  return personal(row.voice)?model.familyEngines[row.voice]:row.engine||model.id
}

// Preserve the hash format of all existing Doubao and Bailian assets.
export function cacheInput(row){
  const payload=JSON.stringify(requestBody(row))
  const engine=engineFor(row),language=row.language??''
  if(!Object.hasOwn(modelsFor(model,row.voice),engine)||!Object.hasOwn(languages(engine,row.voice),language))
    throw Error('当前音色不支持这个模型或语言')
  return engine+'\n'+language+'\n'+payload
}

export async function limited(stream,limit){
  const chunks=[]
  let len=0
  for await(const chunk of stream){
    len+=chunk.length
    if(len>limit)throw Error('文件或请求太大')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

export function audioType(b){
  if(b.length>80){
    if(b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WAVE')return 'wav'
    if(b.toString('ascii',0,3)==='ID3'||(b[0]===255&&(b[1]&224)===224))return 'mp3'
    if(b.toString('ascii',4,8)==='ftyp')return 'm4a'
  }
  throw Error('请选择能播放的 MP3、WAV 或 M4A')
}

export const previewText='嗨，小岛主！你回来啦。今天想和我一起去哪里探险呀？'
