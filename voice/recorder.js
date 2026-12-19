// MediaRecorder produces different containers on Safari and Chrome. Keep one
// portable, uncompressed mono take that also works in the offline game.
async function wave(blob){
  const ctx=new AudioContext({sampleRate:24000})
  let buffer
  try{buffer=await ctx.decodeAudioData(await blob.arrayBuffer())}
  finally{await ctx.close()}
  const samples=buffer.getChannelData(0),size=samples.length*2
  if(!size||!samples.some(s=>Math.abs(s)>.003))throw Error('没有听到声音，请靠近麦克风再试一次。')
  const view=new DataView(new ArrayBuffer(size+44))
  const tag=(i,s)=>[...s].forEach((c,j)=>view.setUint8(i+j,c.charCodeAt(0)))
  const u32=(i,n)=>view.setUint32(i,n,true)
  const u16=(i,n)=>view.setUint16(i,n,true)
  tag(0,'RIFF');u32(4,size+36);tag(8,'WAVE');tag(12,'fmt ');u32(16,16)
  u16(20,1);u16(22,1);u32(24,buffer.sampleRate);u32(28,buffer.sampleRate*2)
  u16(32,2);u16(34,16);tag(36,'data');u32(40,size)
  for(let i=0;i<samples.length;i++)view.setInt16(44+i*2,Math.max(-1,Math.min(1,samples[i]))*32767,true)
  return new Blob([view.buffer],{type:'audio/wav'})
}

export const script='今天的天气真好，我们一起去小岛上走走吧！咦，那边好像有一只小兔子。它在找什么呢？别着急，我们走近一点，轻轻地跟它打个招呼。你好呀，小兔子！你愿意和我们一起去找宝藏吗？'
export function recordLine(text,{family=false,mobile=false,pair,used,provider}={}){
  const $=id=>document.getElementById(id)
  const dialog=$('mic'),player=$('micAudio'),start=$('micStart'),stop=$('micStop')
  const accept=$('micAccept'),status=$('micStatus')
  let stream,recorder,clock,take,closed=false,pairing
  const phone=$('phoneStart')
  const canRecord=!!(navigator.mediaDevices?.getUserMedia&&window.MediaRecorder)
  const help=family?'自然地读完，建议 15 至 20 秒，至少 10 秒。':'按下开始后，照着上面的台词读一遍。最长 60 秒。'
  const unavailable=window.isSecureContext?'此设备无法录音，请检查麦克风或浏览器权限。':'浏览器需要可信的 HTTPS 连接才能使用麦克风。'
  $('nameBox').hidden=!family||mobile
  $('familyName').value=''
  $('micTitle').textContent=family?'录制家人音色':'亲自录一句'
  $('micNotice').textContent=mobile?'请本人录制。录音会送回配对的电脑，供家长提交给所选服务商复刻音色。':
    family?'请由本人录制。点复刻后会将录音发给'+provider+'创建音色。生成试听按用量计费。':'只用于这一句，保存在本机。'
  accept.textContent=mobile?'送回电脑':family?'复刻并试听':'用作草稿'
  phone.hidden=!pair
  $('phoneBox').hidden=true
  function preview(file){
    discard()
    take=file
    player.src=URL.createObjectURL(file)
    player.hidden=accept.hidden=false
    start.hidden=!canRecord
    start.textContent='重新录音'
    status.textContent=family?'听听原声，满意后再继续。':'听听看，和台词对得上吗？'
  }
  function release(){
    clearInterval(clock)
    stream?.getTracks().forEach(track=>track.stop())
    stream=null
  }
  function discard(){
    player.pause()
    if(player.hasAttribute('src'))URL.revokeObjectURL(player.src)
    player.removeAttribute('src')
    player.hidden=accept.hidden=true
    take=null
  }
  function failed(err){
    release()
    if(closed)return
    phone.hidden=!pair
    stop.hidden=true
    start.hidden=false
    status.textContent=err.name==='NotAllowedError'?'请在浏览器中允许使用麦克风后重试。':
      err.name==='NotFoundError'?'没有找到麦克风，请连接后重试。':
      /^(没有听到|录音不足)/.test(err.message)?err.message:'录音失败，请检查麦克风后重试。'
  }
  $('micLine').textContent=text
  status.textContent=canRecord?help:unavailable
  start.textContent='开始录音'
  start.hidden=!canRecord
  stop.hidden=true
  discard()
  start.onclick=async()=>{
    player.pause()
    if(!canRecord)return
    phone.hidden=true
    start.hidden=true
    accept.hidden=true
    status.textContent='正在连接麦克风…'
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:true})
      if(closed)return release()
      const chunks=[]
      recorder=new MediaRecorder(stream)
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
      recorder.onerror=()=>{recorder.onstop=null;failed(Error())}
      recorder.onstop=async()=>{
        release()
        if(closed)return
        stop.hidden=true
        status.textContent='正在准备试听…'
        try{
          const file=await wave(new Blob(chunks,{type:recorder.mimeType}))
          if(closed)return
          if(family&&file.size<480044)throw Error('录音不足 10 秒，请读完整段话再停止。')
          preview(file)
        }catch(e){failed(e)}
      }
      recorder.start()
      discard()
      stop.hidden=false
      stop.focus()
      const begin=Date.now()
      const tick=()=>{
        const sec=Math.floor((Date.now()-begin)/1000)
        status.textContent='正在录音　'+sec+' / 60 秒'
        if(sec>=59)stop.click()
      }
      clock=setInterval(tick,250)
      tick()
    }catch(e){failed(e);accept.hidden=!take}
  }
  stop.onclick=()=>{
    if(recorder?.state==='recording')recorder.stop()
    release()
    stop.hidden=true
  }
  phone.onclick=async()=>{
    player.pause()
    start.hidden=accept.hidden=phone.hidden=true
    status.textContent='正在连接…'
    try{
      const info=await pair('start')
      pairing=info.token
      if(closed){await pair('stop',pairing);return}
      $('phoneQR').src=info.qr
      $('phoneBox').hidden=false
      $('phoneTrust').open=false
      $('phoneHelp').textContent=info.url.split('/').slice(0,3).join('/')+
        (info.local?' 使用本机证书。手机需信任该证书才能录音。证书指纹 '+info.fingerprint:' 需要可信的 HTTPS 连接。')
      status.textContent='等候手机录音…'
      while(!closed){
        await new Promise(resolve=>setTimeout(resolve,1300))
        if(closed)return
        const result=await pair('poll',pairing)
        if(!result.audio)continue
        pairing=null
        if(closed)return
        const bytes=Uint8Array.from(atob(result.audio),c=>c.charCodeAt(0))
        preview(new Blob([bytes],{type:'audio/wav'}))
        return
      }
    }catch(e){if(!closed)status.textContent=e.message}
    finally{
      if(!closed){
        $('phoneBox').hidden=true
        phone.hidden=false
        start.hidden=!canRecord
        accept.hidden=!take
      }
    }
  }
  return new Promise(resolve=>{
    function finish(file){
      if(closed)return
      closed=true
      if(pairing)pair('stop',pairing).catch(()=>{})
      $('phoneQR').removeAttribute('src')
      if(recorder?.state==='recording')recorder.stop()
      release()
      discard()
      window.removeEventListener('pagehide',cancel)
      dialog.close()
      resolve(file)
    }
    const cancel=()=>finish(null)
    window.addEventListener('pagehide',cancel)
    dialog.oncancel=cancel
    $('micCancel').onclick=cancel
    accept.onclick=()=>{
      if(!take)return
      if(family&&!mobile&&!$('familyName').value.trim()){
        status.textContent='先填一个音色名称，例如妈妈。'
        $('familyName').focus()
        return
      }
      if(used?.($('familyName').value.trim())){
        status.textContent='已用过这个名称，请换一个。'
        $('familyName').focus()
        return
      }
      finish(take)
    }
    dialog.showModal()
  })
}
