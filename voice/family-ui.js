import {recordLine,script} from './recorder.js'
import {cloneModels,voiceModels,providers,service} from './voices.js'
import {stopSample,playback,picker} from './castView.js'

const $=id=>document.getElementById(id)
async function post(route,data){
  const response=await fetch(route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
  const result=await response.json()
  if(!response.ok)throw Error(result.error||'操作失败，请稍后重试')
  return result
}
export function audioData(file){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result.split(',')[1])
    reader.onerror=reject
    reader.readAsDataURL(file)
  })
}
export function setupFamily({items,run,ask,ready,onChange}){
  const dialog=$('family'),list=$('familyList'),result=$('familyResult')
  let busy=false,choose,created
  const engine=$('cloneModel')
  picker(engine,'选择复刻模型',cloneModels)
  engine.setValue('ali/cosyvoice-v3.5-flash')
  engine.oninput=()=>{
    const rate=engine.value.endsWith('flash')?'0.80':'1.50'
    $('cloneNote').textContent='可说四川话。创建音色免费，生成试听和台词按每万字符 ¥'+rate+' 计费。音色绑定所选模型。'
  }
  engine.oninput()
  function status(text){
    result.hidden=!text
    result.textContent=text
  }
  function render(){
    list.replaceChildren()
    for(const {name,id,file,state,engine} of items){
      const row=document.createElement('div')
      row.className='head wrap'
      const title=document.createElement('strong')
      title.textContent=name
      const subtitle=document.createElement('small')
      subtitle.textContent=engine?voiceModels[engine]:'本机样音 · 如需配新台词，请用百炼重新录制'
      title.append(subtitle)
      row.append(title)
      const button=(label,action)=>{
        const b=document.createElement('button')
        b.textContent=label
        b.onclick=action
        row.append(b)
        return b
      }
      if(file){
        const listen=button('试听')
        listen.className='listen'
        listen.dataset.voice=id
        listen.setAttribute('aria-pressed','false')
        playback(listen,'/audio/'+file,status)
        if(choose&&engine)button('用这个声音',()=>{created=id;dialog.close()})
      }else if(engine&&state==='pending')button('继续查收',()=>operation(()=>receive(id)))
      else title.append(' · 提交结果未知，请核对账单')
      button('移除',()=>operation(async()=>{
        if(!await ask('从本机移除“'+name+'”？','已打包的游戏和服务商端数据不受影响。'+(file?'':'已提交的任务不会取消。'),'移除'))return
        await update({op:'remove',id})
        status('已从本机音色列表移除。')
      })).className='plain'
      list.append(row)
    }
  }
  async function update(data){
    const response=await post('/family',data)
    items=response.family
    render()
    onChange(items)
    return response.id
  }
  function operation(fn){
    return run(async()=>{
      busy=true
      engine.disabled=list.inert=$('newFamily').disabled=$('familyClose').disabled=true
      stopSample()
      status('')
      try{await fn()}
      catch(e){
        try{
          const info=await (await fetch('/api')).json()
          if(info.family){items=info.family;render();onChange(items)}
        }catch{}
        status(e.message)
      }finally{
        busy=false
        engine.disabled=list.inert=$('newFamily').disabled=$('familyClose').disabled=false
      }
      return false
    })
  }
  async function receive(id){
    status('正在复刻音色，完成后会自动试听…')
    for(let i=0;i<45;i++){
      await new Promise(resolve=>setTimeout(resolve,2800))
      await update({op:'query',id})
      if(items.find(x=>x.id===id)?.file){
        created=id
        status('已生成家人音色。返回角色页后，可直接试听第一句。')
        await list.querySelector('[data-voice="'+id+'"]').onclick()
        return
      }
    }
    status('还在处理中，稍后点「继续查收」，无需重新录音。')
  }
  $('newFamily').onclick=()=>operation(async()=>{
    if(!await ready(service(engine.value),'家人音色使用百炼。创建音色免费，生成试听和台词按用量计费。'))return
    const file=await recordLine(script,{family:true,provider:providers[service(engine.value)],pair:(op,token)=>post('/phone',{op,token}),
      used:name=>items.some(x=>x.name===name)})
    if(!file)return
    status('正在提交录音…')
    const id=await update({op:'clone',engine:engine.value,name:$('familyName').value.trim(),audio:await audioData(file)})
    await receive(id)
  })
  dialog.oncancel=e=>{if(busy)e.preventDefault()}
  dialog.onclose=()=>{stopSample();choose?.(created);choose=null}
  $('familyClose').onclick=()=>dialog.close()
  $('showFamily').onclick=()=>open()
  function open(callback){
    created=null
    choose=callback
    stopSample()
    status('')
    render()
    dialog.showModal()
  }
  return open
}
