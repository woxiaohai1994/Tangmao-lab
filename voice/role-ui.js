import {picker,playback,stopSample} from './castView.js'
import {doubao,officialSamples,tts3} from './doubao.js'
import {defaultLanguage,languages,modelsFor,service,providers,languageTip,personal,estimate,referenceProfile} from './voices.js'
const $=id=>document.getElementById(id)
function showFailure(el,message){
  el.textContent=message
  if(message.includes('「开通管理」')){
    const link=document.createElement('a')
    link.href=$('volcHelp').querySelector('a').href
    link.target='_blank'
    link.rel='noopener noreferrer'
    link.textContent=' 前往开通管理 ↗'
    el.append(link)
  }
}

function fitApi(role,profile){
  return async(op,args={})=>{
    const res=await fetch('/fit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,role,profile,...args})})
    const data=await res.json()
    if(!res.ok)throw Error(data.error||'暂时无法适配')
    return data
  }
}
async function take(call,target){
  if(!target.file){
    Object.assign(target,await call('take',{id:target.id,fingerprint:target.fingerprint,confirmed:true}))
    if(!target.file)throw Error('未收到完整的配音，请核对服务商记录')
  }
  return target.file
}

function voiceGroup(voice){
  if(personal(voice))return '家人'
  if(Object.hasOwn(doubao,voice))return doubao[voice].engine===tts3?'豆包 3.0':'豆包 2.0'
  return '百炼'
}

// A reference audition never selects a voice, edits the script or commits a role.
export function voicePicker(trigger,title,{model,clips,reference,run,ready}){
  const note='听样音免费，生成试听按用量计费。点名称选用，再用角色台词试方言和情绪。'
  picker(trigger,title,model.voices,(button,voice)=>{
    const info=$('sampleNote'),options=$('options')
    const message=text=>{if(button.isConnected)info.textContent=text}
    function listen(){
      button.textContent='试听'
      button.setAttribute('aria-label','试听 '+model.voices[voice])
      playback(button,clips.get(voice),message)
      const play=button.onclick
      button.onclick=()=>{message(note);return play()}
    }
    if(clips.has(voice))return listen()
    if(Object.hasOwn(officialSamples,voice)){
      button.textContent='听样音'
      button.setAttribute('aria-label','听官方样音 '+model.voices[voice])
      playback(button,officialSamples[voice],()=>message('官方样音暂时无法播放。可点名称选用，再用台词生成试听。'))
      const play=button.onclick
      button.onclick=()=>{message('官方样音 · '+model.voices[voice]+'。点名称选用，再听游戏台词。');return play()}
      return
    }
    const profile=referenceProfile(model,voice)
    const {engine}=profile
    const provider=service(engine)
    button.textContent='生成试听'
    button.setAttribute('aria-label','生成试听 '+model.voices[voice])
    button.onclick=()=>run(async()=>{
      stopSample()
      options.inert=true
      const visible=()=>button.isConnected&&$('chooser').open
      try{
        message(providers[provider]+' · 正在检查本机录音…')
        const line=reference()
        const call=fitApi(line.role,profile)
        const {targets}=await call('plan')
        const target=targets.find(t=>t.id===line.id)
        if(!target)throw Error('台词有变化，请刷新再试')
        if(target.task==='unknown')throw Error('上次提交结果未知，请在小岛主的试配中核对')
        if(!visible())return false
        if(!target.file){
          const cost=estimate(engine,line.text)
          if(!await ready(provider,'保存后为「'+model.voices[voice]+'」生成一句试听，'+cost+'。')||!visible()){message(note);return false}
          message(providers[provider]+' · 正在生成「'+model.voices[voice]+'」样音…')
        }
        const file=await take(call,target)
        clips.set(voice,'/audio/'+file)
        if(visible()){listen();await button.onclick()}
      }catch(e){if(visible())showFailure(info,e.message)}
      finally{options.inert=false}
      return false
    })
  },note,voiceGroup)
}

export function setDelivery(model,voice,engine,language,wanted,lang,notice){
  const choices=modelsFor(model,voice)
  picker(engine,'配音模型',choices)
  engine.setValue(Object.hasOwn(choices,wanted)?wanted:Object.keys(choices)[0])
  engine.disabled=Object.keys(choices).length===1
  const options=languages(engine.value,voice)
  picker(language,'语言或方言',options)
  language.setValue(Object.hasOwn(options,lang)?lang:'')
  language.disabled=Object.keys(options).length===1
}

export function castCards({cast,roles,profiles,rows,model,filter,notice,initial,select,run,ready,ask,refresh,record,stop,auditions,configured}){
  const root=$('cards'),people=$('people')
  root.replaceChildren()
  people.replaceChildren()
  const states=new Map()
  const tabs=new Map()
  for(const role of Object.keys(roles)){
    const info=cast[role]
    const tab=document.createElement('button')
    tab.value=role
    tab.textContent=(info?.emoji||'🐾')+' '+(info?.name||role)
    tab.onclick=()=>show(role)
    people.append(tab)
    tabs.set(role,tab)
  }
  function show(role){
    select(role)
    stopSample()
    for(const [key,b] of tabs)b.setAttribute('aria-pressed',String(key===role))
    const tab=tabs.get(role)
    if(people.scrollWidth>people.clientWidth)people.scrollLeft=Math.max(0,tab.offsetLeft-people.offsetLeft-12)
    if(tab.offsetTop<people.scrollTop||tab.offsetTop+tab.offsetHeight>people.scrollTop+people.clientHeight)
      people.scrollTop=tab.offsetTop-people.offsetTop-52
    const {emoji,name,trait}=cast[role]||{name:role}
    const lines=rows.filter(r=>r.role===role)
    const settings=profiles[role]||{}
    const voice=settings.voice||roles[role]
    const state=states.get(role)||{voice,engine:settings.engine||model.id,language:settings.language||'',pitch:settings.pitch??0,
      speed:settings.speed??'',emotion:settings.emotion||'',checked:new Set(),takes:new Map()}
    states.set(role,state)
    const card=document.createElement('section')
    card.dataset.role=role
    card.innerHTML=`<div class="who"><span></span><div><h2></h2><small></small></div><button class="make">＋ 录制家人音色</button></div>
      <div class="fitControls">
        <label>音色<button class="choice picker"></button></label>
        <label>语言或方言<button class="language picker"></button></label>
        <label>情绪<button class="mood picker"></button></label>
      </div>
      <small class="languageTip"></small>
      <details class="fine"><summary>模型、音调和语速</summary><div class="params">
        <label>配音模型<button class="engine picker"></button></label>
        <label>音调<input class="pitch" type="number" min="-12" max="12" step="1" required></label>
        <label>语速<input class="speed" type="number" min=".5" max="2" step=".01" placeholder="随情景"></label></div>
      </details>
      <div class="head"><h3>试听台词</h3><button class="jump plain">逐句编辑 ›</button></div>
      <div class="fitLines"></div>
      <div class="fitFooter">
        <small class="state" role="status"></small>
        <div class="head"><button class="trial"></button><button class="action all"></button></div>
      </div>`
    root.replaceChildren(card)
    const get=cls=>card.querySelector('.'+cls)
    card.querySelector('.who span').textContent=emoji||'🐾'
    card.querySelector('h2').textContent=name
    card.querySelector('.who small').textContent=(trait?trait+' · ':'')+lines.length+' 句'
    get('jump').onclick=()=>filter(role)
    const choice=get('choice'),engine=get('engine'),mood=get('mood'),language=get('language')
    const pitch=get('pitch'),speed=get('speed'),trial=get('trial'),all=get('all'),status=get('state')
    const buttons=new Map()
    const profile=()=>({voice:state.voice,engine:state.engine,language:state.language,pitch:pitch.valueAsNumber,
      speed:speed.value?speed.valueAsNumber:null,emotion:state.emotion||null})
    const key=()=>JSON.stringify(profile())
    function bindVoices(value){
      voicePicker(choice,'选择音色',auditions)
      choice.setValue(Object.hasOwn(model.voices,value)?value:roles[role])
    }
    bindVoices(state.voice)
    get('make').textContent='＋ 家人配音'
    picker(mood,'情绪',{'':'随情景',...model.emotions})
    mood.setValue(state.emotion)
    pitch.value=state.pitch
    speed.value=state.speed
    const chosen=()=>state.checked.size?lines.filter(line=>state.checked.has(line.id)):lines.slice(0,1)
    function update(){
      const selection=chosen()
      const provider=service(state.engine)
      const clips=state.takes.get(key())
      const missing=selection.filter(line=>!clips?.has(line.id))
      trial.disabled=!lines.length
      const what=state.checked.size?'选中的 '+selection.length+' 句':'第一句'
      trial.textContent=(!missing.length?'重听':configured(provider)?'试听':'配置后试听')+what
      all.disabled=!lines.length
      all.textContent='一键适配全部 '+lines.length+' 句'
      const cost=estimate(state.engine,missing.map(r=>r.text).join(''))
      const keyHint=missing.length&&!configured(provider)?' · 需要密钥':''
      status.textContent=providers[provider]+keyHint+' · '+(missing.length?'新生成 '+missing.length+' 句，':'')+cost+'。试听不改游戏。'
    }
    card.addEventListener('credentials',update)
    function link(id,file){
      playback(buttons.get(id),file&&'/audio/'+file,notice)
    }
    // Check the local cache even after a reload, without requesting any synthesis.
    let timer
    function change(){
      stopSample()
      setDelivery(model,choice.value,engine,language,engine.value||state.engine,language.value||'',notice)
      Object.assign(state,{voice:choice.value,engine:engine.value,language:language.value,emotion:mood.value,
        speed:speed.value,pitch:pitch.value})
      const tip=languageTip(state.engine,state.language)
      get('languageTip').textContent=tip
      get('languageTip').hidden=!tip
      const current=key()
      for(const [id] of buttons)link(id,state.takes.get(current)?.get(id))
      update()
      clearTimeout(timer)
      if(card.querySelector('.params input:invalid'))return
      timer=setTimeout(async()=>{
        if(!card.isConnected||document.querySelector('main').inert)return
        try{
          const {targets}=await fitApi(role,profile())('plan')
          if(!card.isConnected||key()!==current||document.querySelector('main').inert)return
          const clips=state.takes.get(current)||new Map()
          for(const t of targets)if(t.file&&buttons.has(t.id)){
            clips.set(t.id,t.file)
            link(t.id,t.file)
          }
          state.takes.set(current,clips)
          update()
        }catch{} // A click rechecks availability and displays any error.
      },200)
    }
    for(const el of [engine,mood,language,pitch,speed])el.oninput=change
    choice.oninput=()=>{
      if(personal(choice.value))pitch.value=0
      if(defaultLanguage(choice.value))language.value=defaultLanguage(choice.value)
      change()
    }
    get('make').onclick=()=>record(id=>{
      bindVoices(id||choice.value)
      if(id)choice.oninput()
    })
    for(const line of lines){
      const row=document.createElement('div')
      row.className='fitRow'
      row.innerHTML='<label><input type="checkbox"><span><strong></strong><small></small></span></label><button class="listen old">原声</button><button class="listen fresh">试配</button>'
      row.querySelector('strong').textContent=line.text
      row.querySelector('small').textContent=line.scene+' · '+model.emotions[line.emotion]+(line.variant?' · 新增台词':'')+
        (line.recording?.archived?' · 保留旧录音':line.customVoice||line.recording?' · 原有单独配音':'')
      const input=row.querySelector('input')
      input.value=line.id
      input.checked=state.checked.has(line.id)
      input.onchange=()=>{
        if(input.checked)state.checked.add(line.id)
        else state.checked.delete(line.id)
        update()
      }
      const old=line.approved||line.file
      playback(row.querySelector('.old'),old&&'/audio/'+old,notice)
      buttons.set(line.id,row.querySelector('.fresh'))
      get('fitLines').append(row)
    }
    engine.value=state.engine
    language.value=state.language
    change()
    async function fit(entire){
      stopSample()
      if(card.querySelector('.params input:invalid')){get('fine').open=true;notice('请检查语速和音调');return false}
      const settings=profile(),provider=service(settings.engine)
      const call=fitApi(role,settings)
      const {targets,signature}=await call('plan')
      const selected=new Set(chosen().map(line=>line.id))
      const queue=targets.filter(t=>entire||selected.has(t.id))
      if(!queue.length)throw Error('台词有变化，请刷新再试')
      const tasks=[...new Map(queue.filter(t=>!t.file).map(t=>[t.fingerprint,t])).values()]
      const unknown=tasks.filter(t=>t.task==='unknown')
      if(unknown.length){
        if(await ask('有 '+unknown.length+' 条提交结果未知','请先核对服务商账单。解除锁定不会取消已提交的任务，再次生成可能重复计费。','已核对，解除锁定')){
          await call('unlock',{keys:unknown.map(t=>t.fingerprint),confirmed:true})
          status.textContent='已解除锁定，尚未重新生成。'
        }
        return false
      }
      const fresh=tasks.filter(t=>!t.task)
      const text=fresh.map(t=>lines.find(l=>l.id===t.id).text).join('')
      const cost=fresh.length?estimate(settings.engine,text):tasks.length?'查收已有任务':'复用录音，免费'
      if(tasks.length&&!await ready(provider,entire?'保存后可查看这个角色全部台词的配音费用。':'保存后继续试听，'+cost+'。'))return false
      if(entire&&!await ask('给'+name+'的 '+lines.length+' 句统一配音？',
        choice.textContent+' · '+language.textContent+' · '+mood.textContent+'。新生成 '+fresh.length+' 条，'+cost+'，按'+providers[provider]+'实际计费。包含当前台词草稿、新增台词和原来单独配过的句子。全部成功后一起更新游戏。','全部适配并更新'))return false
      const takes=state.takes.get(key())||new Map()
      state.takes.set(key(),takes)
      const halted=stop(tasks.length)
      for(const [i,t] of queue.entries()){
        if(halted()){status.textContent='已停止。游戏未变，已生成的录音可继续使用。';return false}
        status.textContent='正在适配 '+(i+1)+' / '+queue.length
        await take(call,t)
        takes.set(t.id,t.file)
        if(t.id===auditions.reference().id&&settings.language===defaultLanguage(settings.voice)&&!settings.emotion&&!settings.pitch&&!settings.speed&&
          settings.engine===referenceProfile(model,settings.voice).engine&&!auditions.clips.has(settings.voice))
          auditions.clips.set(settings.voice,'/audio/'+t.file)
        link(t.id,t.file)
      }
      if(halted()){status.textContent='已停止，游戏未变。';return false}
      if(entire){
        await call('commit',{signature})
        await refresh()
        notice(name+'的 '+lines.length+' 句已统一配音。刷新游戏即可听到。')
      }else{
        update()
        status.textContent='已试配 '+queue.length+' 句，点「试配」重听，点「原声」对比。游戏未变。'
        await buttons.get(queue[0].id).onclick()
      }
      return false
    }
    const submit=all=>run(async()=>{
      try{return await fit(all)}
      catch(e){showFailure(status,e.message);return false}
    })
    trial.onclick=()=>submit(false)
    all.onclick=()=>submit(true)
  }
  show(tabs.has(initial)?initial:tabs.has('小岛主')?'小岛主':tabs.keys().next().value)
}
