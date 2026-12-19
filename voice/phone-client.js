import {recordLine,script} from './recorder.js'
const button=document.getElementById('phoneRecord'),message=document.getElementById('phoneMessage')
button.onclick=async()=>{
  const take=await recordLine(script,{mobile:true,family:true})
  if(!take)return
  button.disabled=true
  message.textContent='正在送回电脑…'
  try{
    const result=await fetch('take',{method:'POST',body:take,signal:AbortSignal.timeout(30000)})
    if(!result.ok)throw Error()
    message.textContent='已送回电脑。请在电脑上试听原声并复刻。现在可以关闭此页。'
    button.hidden=true
  }catch{
    message.textContent='未收到录音，请检查音量和连接。二维码过期后需要重新扫码。'
    button.disabled=false
  }
}
