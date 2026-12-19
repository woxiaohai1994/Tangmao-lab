import {doubao,tts2,tts3,vivi,sichuanVoice} from './doubao.js'

// Public capabilities shared by the studio and backend. Clone IDs are bound
// to the service and target model that created them.
export const providers={volc:'火山引擎 · 豆包语音',ali:'阿里云百炼 · 北京'}
// Offer new enrollment only where the provider lists no extra voice fee.
export const cloneModels={
  'ali/cosyvoice-v3.5-flash':'百炼 · CosyVoice 3.5 Flash',
  'ali/cosyvoice-v3.5-plus':'百炼 · CosyVoice 3.5 Plus'
}
export const voiceModels={
  ...cloneModels,
  [tts2]:'豆包语音 2.0',
  [tts3]:'豆包语音 3.0',
  'ali/qwen-audio-3.1-tts-flash':'百炼 · 千问 3.1 Flash',
  'ali/qwen-audio-3.1-tts-plus':'百炼 · 千问 3.1 Plus'
}
export const system={
  'longanhuan_v3.1':'千问 · 龙安欢',
  'longanlingxin_v3.1':'千问 · 龙安灵心',
  'longanfengyue_v3.1':'千问 · 龙安风悦',
  'xunanchuan_v3.1':'千问 · 许南川'
}
export const service=engine=>engine?.startsWith('volc/')?'volc':engine?.startsWith('ali/')?'ali':null
export const personal=voice=>voice?.startsWith('Paw1')
export function modelsFor(model,voice){
  if(personal(voice)){
    const id=model.familyEngines?.[voice]
    if(!id||!Object.hasOwn(voiceModels,id))return {}
    return {[id]:voiceModels[id]}
  }
  if(Object.hasOwn(doubao,voice)){
    const id=doubao[voice].engine
    return {[id]:voiceModels[id]}
  }
  if(Object.hasOwn(system,voice)){
    const id='ali/qwen-audio-3.1-tts-flash'
    return {[id]:voiceModels[id]}
  }
  return {}
}
export const defaultLanguage=voice=>voice===sichuanVoice?'zh-sc':''
export function referenceProfile(model,voice){
  return {voice,engine:Object.keys(modelsFor(model,voice))[0],language:defaultLanguage(voice),pitch:0}
}
const dialects={'zh-sc':'四川话','zh-yue':'粤语','zh-ne':'东北话','zh-sh':'上海话','zh-ha':'河南话','zh-hb':'湖北话','zh-sx':'陕西话','zh-sd':'山东话','zh-yn':'云南话','zh-gz':'贵州话','zh-gs':'甘肃话','zh-jx':'江西话','zh-nx':'宁夏话','zh-shan':'山西话'}
const foreign={en:'英语',ja:'日语',ko:'韩语',fr:'法语',de:'德语',ru:'俄语',pt:'葡萄牙语'}
// 2.0 SSE only documents explicit_dialect for Vivi. 3.0 uses language_code.
export const volcDialects={
  'zh-sc':'sichuan','zh-ne':'dongbei','zh-sx':'shaanxi','zh-ha':'henan','zh-sh':'shanghai',
  'zh-hb':'hubei','zh-sd':'shandong','zh-tj':'tianjin','zh-bj':'beijing','zh-min':'minnan'
}
const volcLanguages=Object.fromEntries(Object.keys(volcDialects).map(id=>[
  id,dialects[id]||{'zh-bj':'北京话','zh-min':'闽南话','zh-tj':'天津话'}[id]
]))
export function languages(engine,voice){
  const base={'':'普通话'}
  if(engine===tts3)return {...base,...volcLanguages,'zh-yue':'粤语',...foreign}
  if(engine===tts2){
    const regional=voice===vivi?{'zh-sc':'四川话','zh-ne':'东北话','zh-sx':'陕西话'}:{}
    return {...base,...regional,...foreign}
  }
  const more=engine.includes('cosyvoice')?{'zh-min':'闽南话','zh-tj':'天津话'}:
    {'zh-cq':'重庆话','zh-hn':'湖南话','zh-he':'河北话','zh-zj':'浙江话','zh-qd':'青岛话','zh-nb':'宁波话'}
  return {...base,...dialects,...more,...foreign}
}
export const foreignText=lang=>Object.hasOwn(foreign,lang)
export function languageTip(engine,lang){
  if(foreignText(lang))return '按原文朗读，请先在「台词」写好'+foreign[lang]+'。不会自动翻译。'
  if(lang==='zh-sc')return '按四川话发音。想更地道，可以把台词写成「莫着急，慢慢来嘛」。'
  return ''
}

// Public list prices, before quotas, minimum charges and account discounts.
const cnyPerTenThousand={
  [tts3]:1.5,[tts2]:3,
  'ali/qwen-audio-3.1-tts-plus':1.4,
  'ali/cosyvoice-v3.5-flash':.8,'ali/cosyvoice-v3.5-plus':1.5
}
export function estimate(engine,text){
  if(!text)return '复用录音，免费'
  const length=Array.from(text).length
  if(Object.hasOwn(cnyPerTenThousand,engine)){
    const units=engine===tts2?length:length+(text.match(/\p{Script=Han}/gu)||[]).length
    return '约 ¥'+Number((units*cnyPerTenThousand[engine]/10000).toFixed(5))
  }
  if(engine==='ali/qwen-audio-3.1-tts-flash')return '每百万 Token 输入 ¥1.5、输出 ¥12'
  return '按服务商账单计费'
}
