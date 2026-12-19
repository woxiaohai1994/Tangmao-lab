// Short-lived microphone-only HTTPS listener. The parent API and the provider
// credentials never leave the loopback service.
import {createServer} from 'node:https'
import {networkInterfaces} from 'node:os'
import {randomBytes,X509Certificate} from 'node:crypto'
import {readFileSync,writeFileSync,existsSync,chmodSync} from 'node:fs'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import qrcode from 'qrcode-generator'
import {limited} from './provider.js'
import {checkRecording} from './family.js'

function lanAddress(){
  const addresses=Object.values(networkInterfaces()).flat()
  return addresses.find(a=>a.family==='IPv4'&&!a.internal&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address))?.address
}
export function certificates(dir,ip){
  if(process.env.PAW_MIC_CERT&&process.env.PAW_MIC_KEY)
    return {cert:readFileSync(process.env.PAW_MIC_CERT),key:readFileSync(process.env.PAW_MIC_KEY)}
  const cert=join(dir,'mic.crt'),key=join(dir,'mic.key')
  const old=existsSync(cert)&&new X509Certificate(readFileSync(cert))
  if(!old||!existsSync(key)||!old.checkIP(ip)||Date.parse(old.validTo)<Date.now()+3600000){
    const config=join(dir,'mic.cnf')
    writeFileSync(config,['[req]','distinguished_name=dn','prompt=no','x509_extensions=ext','[dn]',
      'CN=Paw Island microphone','[ext]','basicConstraints=critical,CA:FALSE',
      'extendedKeyUsage=serverAuth','subjectAltName=IP:'+ip].join('\n'),{mode:0o600})
    execFileSync('openssl',['req','-newkey','rsa:2048','-nodes','-x509','-days','90','-sha256',
      '-config',config,'-keyout',key,'-out',cert],{stdio:'ignore',timeout:10000})
  }
  chmodSync(key,0o600)
  return {cert:readFileSync(cert),key:readFileSync(key),local:true}
}

export function mobileRecorder(dir,address=lanAddress){
  let session
  function stop(){
    if(!session)return
    clearTimeout(session.timer)
    session.server.close()
    session.server.closeAllConnections()
    session=null
  }
  async function start(){
    stop()
    const ip=address()
    if(!ip)throw Error('没有找到局域网，请把电脑和手机连到同一 Wi-Fi')
    const tls=certificates(dir,ip)
    const token=randomBytes(24).toString('hex')
    const prefix='/'+token+'/'
    const files={'':'phone.html','phone.js':'phone-client.js','recorder.js':'recorder.js','style.css':'style.css'}
    let origin
    const server=createServer(tls,async(req,res)=>{
      res.setHeader('Cache-Control','no-store')
      res.setHeader('Referrer-Policy','no-referrer')
      res.setHeader('X-Content-Type-Options','nosniff')
      res.setHeader('Content-Security-Policy',"default-src 'self'; media-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
      const finish=code=>{res.writeHead(code);res.end()}
      if(!req.url.startsWith(prefix)||'https://'+req.headers.host!==origin)return finish(404)
      const route=req.url.slice(prefix.length)
      if(req.method==='GET'&&Object.hasOwn(files,route)){
        res.setHeader('Content-Type',(route.endsWith('js')?'text/javascript':route?'text/css':'text/html')+'; charset=utf-8')
        return res.end(readFileSync(new URL(files[route],import.meta.url)))
      }
      if(req.method!=='POST'||route!=='take'||req.headers.origin!==origin||req.headers['content-type']!=='audio/wav')return finish(403)
      try{
        const bytes=await limited(req,3000000)
        checkRecording(bytes)
        if(session?.server!==server||session.take)return finish(409)
        session.take=bytes
        finish(204)
        server.close()
      }catch{finish(400)}
    })
    await new Promise((resolve,reject)=>{
      server.once('error',reject)
      server.listen(0,ip,resolve)
    })
    const hostname=process.env.PAW_MIC_HOST||ip
    origin='https://'+hostname+':'+server.address().port
    const url=origin+prefix
    const qr=qrcode(0,'M')
    qr.addData(url)
    qr.make()
    const timer=setTimeout(stop,300000)
    session={server,timer,token}
    return {url,token,qr:qr.createDataURL(5,20),local:!!tls.local,fingerprint:new X509Certificate(tls.cert).fingerprint256}
  }
  return async({op,token})=>{
    if(op==='start')return start()
    if(!session||token!==session.token)throw Error('手机录音连接已结束，请重新扫码')
    if(op==='stop'){stop();return {}}
    if(op!=='poll')throw Error('无效的录音操作')
    if(!session.take)return {}
    const audio=session.take.toString('base64')
    stop()
    return {audio}
  }
}
