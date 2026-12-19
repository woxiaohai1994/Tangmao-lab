import {spawnSync} from 'node:child_process'

// Only the local studio server imports this module. Never expose stored values
// through HTTP or include them in game data, logs, or process arguments.
const mac=process.platform==='darwin'
const session=new Map()
function item(provider){
  const services={ali:'bailian',volc:'doubao-voice'}
  if(!Object.hasOwn(services,provider))throw Error('请选择服务商')
  return ['-s','org.tangmao-lab.paw-island.voice.'+services[provider],'-a','voice-studio']
}

function security(args,input){
  const result=spawnSync('/usr/bin/security',args,{
    input,encoding:'utf8',timeout:15000,stdio:['pipe','pipe','ignore']
  })
  if(result.status===44&&args[0]==='find-generic-password')return null
  if(result.status!==0)throw Error('无法访问本机钥匙串，请检查登录钥匙串是否已解锁')
  return result.stdout.trim()
}

export function keyStatus(provider='volc'){
  const storage=mac?'keychain':'session'
  try{
    const configured=mac?security(['find-generic-password',...item(provider)])!==null:session.has(provider)
    return {configured,storage}
  }catch{return {configured:false,storage,unavailable:true}}
}

function validate(key){
  if(typeof key!=='string'||!/^[-A-Za-z0-9._~+/=]{6,512}$/.test(key))
    throw Error('请检查密钥格式')
  return key
}

export function readKey(provider='volc'){
  const value=mac?security(['find-generic-password',...item(provider),'-w']):session.get(provider)
  if(!value)throw Error('请先配置所选服务商的密钥')
  return validate(value)
}

export function saveKey(value,provider='volc'){
  const key=validate(typeof value==='string'?value.trim():null)
  if(!mac){session.set(provider,key);return}
  // security -i reads its commands from stdin. Hex keeps the key out of argv
  // and avoids interpreting any part of it as a command or flag.
  security(['-i'],'add-generic-password '+item(provider).join(' ')+' -U -X '+Buffer.from(key).toString('hex')+'\n')
  if(readKey(provider)!==key)throw Error('密钥未保存，请检查本机钥匙串')
}

export function clearKey(provider='volc'){
  if(!mac){session.delete(provider);return}
  if(security(['find-generic-password',...item(provider)])!==null)security(['delete-generic-password',...item(provider)])
}
