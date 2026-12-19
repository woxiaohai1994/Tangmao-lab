import {volcanoSpeak} from './volcano.js'
import {limited,audioType,previewText} from './provider.js'
import {languages,foreignText,service,cloneModels} from './voices.js'

const aliBase=workspace=>'https://'+(workspace?workspace+'.cn-beijing.maas.aliyuncs.com':'dashscope.aliyuncs.com')+'/api/v1/services/audio/tts/'
const moods={happy:'开心活泼',neutral:'温柔亲切',sad:'低落但温柔',angry:'生气',fearful:'有些害怕',disgusted:'嫌弃',surprised:'惊喜'}
export function directBody(row,voice){
  const {engine,text,emotion,pitch,speed,language=''}=row
  const model=engine.split('/')[1]
  const input={voice,text,format:'mp3',sample_rate:24000,rate:speed,pitch:2**(pitch/12)}
  const hints=engine.endsWith('3.1-tts-flash')&&voice.endsWith('_v3.1')
  const dialect=language&&!foreignText(language)
  const lang=languages(engine)[language]
  if(language&&(hints||foreignText(language))&&!engine.includes('cosyvoice'))input.language_hints=[language]
  const specify=engine.includes('cosyvoice')||dialect&&!hints
  input.instruction=(specify?'请讲'+(lang==='粤语'?'广东话':lang)+'。':'')+'请用'+moods[emotion]+'的语气，像陪小朋友一起玩。'
  return {model,input}
}
async function post(ctx,path,body){
  const {key,workspace,send=fetch,engine}=ctx
  if(service(engine)!=='ali')throw Error('仅支持百炼直连')
  if(workspace&&!/^[a-zA-Z0-9-]{1,80}$/.test(workspace))throw Error('请检查百炼业务空间 ID')
  const url=aliBase(workspace)+path
  const headers={Authorization:'Bearer '+key,'Content-Type':'application/json'}
  const res=await send(url,{method:'POST',headers,body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(90000)})
  const data=await res.json().catch(()=>null)
  if(!res.ok||!data||data.code&&!data.output){
    const code=String(data?.code||res.status).replace(/[^\w.-]/g,'').slice(0,42)
    const err=Error('百炼请求失败（'+code+'），请检查密钥、模型权限和余额')
    err.rejected=!!data&&(!!data.code||[400,401,403,404,422,429].includes(res.status))
    throw err
  }
  return data
}
export async function download(ctx,url){
  const u=new URL(url)
  if(u.protocol!=='https:'||u.username||u.password||u.port||!/(^|\.)(aliyuncs\.com|aliyun\.com)$/i.test(u.hostname))throw Error('无法识别服务商的试听地址')
  const r=await (ctx.send||fetch)(u,{redirect:'error',signal:AbortSignal.timeout(30000)})
  if(!r.ok)throw Error('下载音频失败，请核对服务商任务')
  const bytes=await limited(r.body,8388608)
  audioType(bytes)
  return bytes
}
export async function directSpeak(ctx,row,voice){
  if(service(ctx.engine)==='volc')return volcanoSpeak(ctx,row)
  const data=await post(ctx,'SpeechSynthesizer',directBody(row,voice))
  return download(ctx,data.output.audio.url)
}
export async function directClone(ctx,id,bytes){
  if(!Object.hasOwn(cloneModels,ctx.engine))throw Error('请选择免复刻费的模型')
  const model=ctx.engine.split('/')[1]
  const result=await post(ctx,'customization',{model:'voice-enrollment',input:{action:'create_voice',target_model:model,
    prefix:id.slice(-10),audio:'data:audio/wav;base64,'+bytes.toString('base64')}})
  const remote=result.output?.voice_id
  if(!remote)throw Error('未返回音色编号')
  return {remote,task:'review'}
}
export async function directPreview(ctx,item,save){
  if(item.task==='review'){
    const result=await post(ctx,'customization',{model:'voice-enrollment',input:{action:'query_voice',voice_id:item.remote}})
    if(result.output.status==='UNDEPLOYED')return {failed:true}
    if(result.output.status!=='OK')return {}
    item.task='preview';save()
  }
  item.task='unknown';save()
  try{
    return {bytes:await directSpeak(ctx,{engine:ctx.engine,text:previewText,pitch:0,speed:1,emotion:'happy'},item.remote)}
  }catch(e){if(e.rejected){item.task='preview';save()}throw e}
}
