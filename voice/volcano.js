import {audioType,limited} from './provider.js'
import {doubao,tts3} from './doubao.js'
import {foreignText,languages,volcDialects} from './voices.js'

// Only preset speech synthesis. No enrollment, saved conversation or reference clip.
const moods={
  happy:'活泼明快，像和小朋友分享新发现，笑着说，别喊叫',
  neutral:'像亲切的伙伴，带着微笑，清楚自然地引导小朋友',
  sad:'放轻声音，像在安慰没成功的小朋友，关切又有耐心',
  surprised:'带着好奇和惊喜，像刚发现了有趣的秘密',
  fearful:'稍微有点紧张，声音轻柔，让小朋友安心',
  angry:'有一点着急，但语气克制，不责备小朋友',
  disgusted:'略带俏皮的嫌弃，保持友善，不要嘲笑'
}
function synthesis(row){
  const {engine,voice,text,language='',pitch,speed,emotion}=row
  if(!Object.hasOwn(doubao,voice)||doubao[voice].engine!==engine||
    !Object.hasOwn(languages(engine,voice),language))throw Error('请选择匹配的豆包音色和语言')
  const instruction=moods[emotion]
  if(engine===tts3){
    const dialect=volcDialects[language]
    const code=dialect?'zh-CN-x-'+dialect:language==='zh-yue'?'yue':language||'zh'
    return {
      url:'https://voice.cn-beijing.volces.com/api/v3/text-to-speech/'+encodeURIComponent(voice)+'/streaming',
      body:{text:text.trim(),model_id:'doubao-seed-tts-3.0',language_code:code,
        output_format:{format:'mp3',sample_rate:24000},
        voice_settings:{speed,pitch,instructions:[instruction]}}
    }
  }
  const additions={context_texts:[instruction],post_process:{pitch}}
  if(volcDialects[language])additions.explicit_dialect=volcDialects[language]
  if(foreignText(language))additions.explicit_language=language==='pt'?'pt-br':language
  return {
    url:'https://openspeech.bytedance.com/api/v3/tts/unidirectional/sse',
    headers:{'X-Api-Resource-Id':'seed-tts-2.0'},
    body:{req_params:{speaker:voice,text:text.trim(),additions:JSON.stringify(additions),
      audio_params:{format:'mp3',sample_rate:24000,speech_rate:Math.round((speed-1)*100)}}}
  }
}

// Provider responses can contain private information. Only expose known
// diagnostics, never the raw error, request headers or submitted text.
function failure(engine,code,message,rejected){
  const version=engine===tts3?'3.0':'2.0'
  const label=String(code??'').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,40)
  let hint='请在豆包语音控制台核对项目的模型权限和用量'
  if(/requested resource not granted/i.test(message||'')){
    hint='当前密钥所属项目没有语音合成 '+version+' 权限，请在「开通管理」开通该版本或切换同项目密钥'
  }else if(code===401||/invalid_api_key|unauthorized|invalid api key/i.test(code+' '+message)){
    hint='语音密钥无效，请在「配音服务」更换豆包语音 API Key'
  }else if(code===429)hint='请求太频繁，请稍后再试'
  else if(code===402||/insufficient balance|arrears/i.test(message||''))hint='服务商提示余额不足或欠费，请在费用中心核对'
  const error=Error('豆包 '+version+'（'+label+'）'+hint)
  error.rejected=rejected
  return error
}
export async function volcanoSpeak({engine,key,send=fetch},row){
  if(row.engine!==engine)throw Error('豆包模型不匹配')
  const spec=synthesis(row)
  const res=await send(spec.url,{method:'POST',headers:{'Content-Type':'application/json','X-Api-Key':key,...spec.headers},
    body:JSON.stringify(spec.body),redirect:'error',signal:AbortSignal.timeout(90000)})
  if(!res.ok){
    const data=await res.json().catch(()=>null)
    const info=data?.error||data
    throw failure(engine,res.status,info?.message,[400,401,402,403,404,422,429].includes(res.status))
  }
  // Bound the whole response before splitting lines. Network chunks need not
  // match SSE (2.0) or JSONL (3.0) event boundaries. Never save partial audio.
  const data=await limited(res.body,12*1024*1024)
  const parts=[]
  let complete=false,ready=false
  for(const line of data.toString('utf8').split(/\r?\n/)){
    if(!line.trim())continue
    if(engine===tts3){
      const item=JSON.parse(line)
      if(item.event==='error')throw failure(engine,item.error?.code,item.error?.message,!parts.length)
      if(item.event==='ready')ready=true
      if(item.event==='audio'&&ready)parts.push(Buffer.from(item.audio,'base64'))
      if(item.event==='final'){
        complete=item.reason==='TTS_STREAM_FINAL_REASON_CLOSED'
        break
      }
    }else if(line.startsWith('data:')){
      const item=JSON.parse(line.slice(5))
      if(item.code===20000000){complete=true;break}
      if(item.code!==0)throw failure(engine,item.code,item.message,!parts.length)
      if(item.data)parts.push(Buffer.from(item.data,'base64'))
    }
  }
  if(!complete||!parts.length)throw Error('豆包语音返回的录音不完整')
  const bytes=Buffer.concat(parts)
  if(bytes.length>8388608)throw Error('单条配音超过 8 MB')
  audioType(bytes)
  return bytes
}
