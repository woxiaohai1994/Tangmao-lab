import {setupFamily} from './family-ui.js'
import {castCards,setDelivery,voicePicker} from './role-ui.js'
import {stopSample,picker,playback} from './castView.js'
import {providers,service,voiceModels,languageTip,defaultLanguage} from './voices.js'
let openFamily,auditions
const $=id=>document.getElementById(id)
let rows=[],model,roles,cast,profiles,id,working=false,changed=false,timer
const current=()=>rows.find(r=>r.id===id)
const status=r=>r.selected?'yes':r.file?'ready':r.task?'pending':'empty'
const labels={empty:'待配音',pending:'待查收',ready:'待试听',yes:'已选用'}
const fields=['role','engine','language','voice','emotion','speed','pitch']
let writing=false,adding=false
function notice(message,keep=false){
  clearTimeout(timer)
  $('message').textContent=message
  $('message').hidden=false
  if(!keep)timer=setTimeout(()=>$('message').hidden=true,4800)
}
function ask(title,details,yes='确定'){
  $('promptTitle').textContent=title
  $('details').textContent=details
  $('yes').textContent=yes
  $('confirm').showModal()
  $('no').focus()
  return new Promise(resolve=>{
    $('confirm').onclose=()=>resolve($('confirm').returnValue==='yes')
    $('yes').onclick=()=>$('confirm').close('yes')
    $('no').onclick=()=>$('confirm').close('no')
    $('confirm').returnValue=''
  })
}
async function api(data){
  const headers={'Content-Type':'application/json'}
  const response=await fetch('/api',data?{method:'POST',headers,body:JSON.stringify(data)}:{})
  const result=await response.json()
  if(!response.ok)throw Error(result.error||'操作失败，请刷新重试')
  if(result.profiles)profiles=result.profiles
  if(result.update)rows[rows.findIndex(r=>r.id===result.update.id)]=result.update
  else{
    rows=result.rows
    // Extra lines arrive at the end of the inventory. Keep each cue together.
    if(rows.some(r=>r.variant)){
      const groups=new Map()
      for(const row of rows){
        if(!groups.has(row.source))groups.set(row.source,[])
        groups.get(row.source).push(row)
      }
      rows=[...groups.values()].flat()
    }
  }
  return result
}
const send=(op,extra={})=>api({op,id,fingerprint:current().fingerprint,...extra})
let state='all',selectedRole
const nameOf=role=>cast[role]?.name||role
const onCast=()=>!$('casting').hidden
const pending=r=>!r.file&&r.task!=='unknown'
const unsaved=()=>changed||!!document.querySelector('.modified')
function matching(){
  const q=$('search').value.trim().toLowerCase(),scene=$('scene').value,actor=$('actor').value
  return rows.filter(r=>(!actor||actor===r.role)&&(!scene||scene===r.scene)&&
    (!q||[r.scene,r.role,nameOf(r.role),r.text,r.source].some(s=>s.toLowerCase().includes(q))))
}
const scope=()=>matching().filter(r=>writing||state==='all'||state===status(r))
function notifyParent(){
  if(window.parent!==window)window.parent.postMessage({type:'paw-studio',busy:working,changed:unsaved()},'http://127.0.0.1:4188')
}
function toolbar(){
  const dirty=unsaved()
  for(const k of ['showFamily','showCast','publish','showLines','back','batch','approve','voiceMode','textMode'])$(k).disabled=dirty
  notifyParent()
}
function linePage(){
  stopSample()
  $('showLines').hidden=true
  $('showFamily').hidden=false
  $('casting').hidden=true
  $('lines').hidden=false
  $('showCast').hidden=$('publish').hidden=false
  $('account').hidden=false
  $('cards').replaceChildren()
  document.querySelector('h1').hidden=true
  $('modes').hidden=false
  render()
  window.scrollTo(0,0)
}
function workspace(text){
  if(working||unsaved()||writing===text)return
  writing=text
  document.body.classList.toggle('writing',text)
  $('textMode').setAttribute('aria-pressed',String(text))
  $('voiceMode').setAttribute('aria-pressed',String(!text))
  $('scriptPanel').hidden=!text
  $('voicePanel').hidden=text
  if(!text&&state!=='all'&&state!==status(current()))state='all'
  render()
  revealCurrent()
}
function revealCurrent(){
  const list=$('list'),active=list.querySelector('.active')
  if(active&&list.clientHeight){
    const delta=active.getBoundingClientRect().top-list.getBoundingClientRect().top
    if(delta<0||delta+active.offsetHeight>list.clientHeight)list.scrollTop+=delta
  }
}
$('textMode').onclick=()=>workspace(true)
$('voiceMode').onclick=()=>workspace(false)
function filter(role=''){
  $('actor').setValue(role)
  $('scene').setValue('')
  $('search').value=''
  state='all'
  $('list').scrollTop=0
  $('lines').classList.remove('detail')
  id=scope()[0]?.id||id
  linePage()
}
function showCast(role){
  stopSample()
  selectedRole=role
  $('casting').hidden=false
  $('lines').hidden=true
  $('showLines').hidden=$('account').hidden=false
  $('showFamily').hidden=true
  $('showCast').hidden=$('publish').hidden=true
  document.querySelector('h1').hidden=false
  $('modes').hidden=true
  render()
  window.scrollTo(0,0)
}
$('showCast').onclick=()=>showCast($('actor').value||current().role)
$('showLines').onclick=linePage
$('resetFilter').onclick=()=>filter()
$('back').onclick=()=>{
  stopSample()
  $('lines').classList.remove('detail')
  $('list').querySelector('.active')?.focus({preventScroll:true})
  window.scrollTo(0,0)
}
function changeFilter(){
  id=scope()[0]?.id||id
  $('list').scrollTop=0
  render()
}
for(const k of ['scene','search','actor'])$(k).oninput=changeFilter
function list(items){
  const root=$('list'),at=root.scrollTop
  const all=matching(),bar=$('filter')
  bar.replaceChildren()
  for(const [key,label] of Object.entries({all:'全部',...labels})){
    const count=key==='all'?all.length:all.filter(r=>status(r)===key).length
    if(!count&&state!==key&&key==='pending')continue
    const tab=document.createElement('button')
    tab.textContent=label+' '+count
    tab.value=key
    tab.setAttribute('aria-pressed',String(state===key))
    tab.onclick=()=>{state=key;changeFilter()}
    bar.append(tab)
  }
  const jobs=new Set(items.filter(pending).map(r=>r.fingerprint))
  const ready=items.filter(r=>status(r)==='ready').length
  $('batch').textContent=(items.some(r=>pending(r)&&!r.task)?'一键配音':'继续查收')+' · '+jobs.size+' 条'
  $('approve').textContent='批量选用 · '+ready+' 条'
  $('batch').hidden=!jobs.size
  $('approve').hidden=!ready
  $('count').textContent='共 '+items.length+' 句'
  $('resetFilter').hidden=(writing||state==='all')&&!$('actor').value&&!$('scene').value&&!$('search').value
  $('editor').hidden=!items.length
  $('empty').hidden=!!items.length
  if(!items.length)$('lines').classList.remove('detail')
  root.replaceChildren()
  for(const row of items){
    const button=document.createElement('button')
    button.className='row'+(row.id===id?' active':'')
    const title=document.createElement('strong'),info=document.createElement('small'),badge=document.createElement('b')
    title.textContent=row.text
    badge.textContent=labels[status(row)]
    badge.className=status(row)
    const mode=row.recording?.file===row.file&&row.file?(row.recording.archived?'旧录音':'亲自录音'):row.customVoice?'独立音色':''
    info.append(nameOf(row.role)+' · '+row.scene+(row.variant?' · 新增台词':'')+(!writing&&mode?' · '+mode:''),badge)
    button.append(title,info)
    button.onclick=()=>{
      if(working)return
      root.querySelector('.active')?.classList.remove('active')
      button.classList.add('active')
      id=row.id
      $('lines').classList.add('detail')
      edit(row)
      window.scrollTo(0,0)
    }
    root.append(button)
  }
  if(!items.length)root.textContent='当前没有匹配的台词。'
  root.scrollTop=at
}
function render(){
  $('sum').textContent='全岛 '+rows.length+' 句'+(writing?'':' · 已有录音 '+rows.filter(r=>r.file).length+' 句')
  if(onCast()){
    stopSample()
    castCards({cast,roles,profiles,rows,model,filter,notice,initial:selectedRole,ask,run,ready,
      auditions,configured:provider=>statuses[provider]?.configured,
      select:role=>{selectedRole=role},record:cb=>openFamily(cb),
      refresh:async()=>{await api();render()},
      stop:n=>{stopped=false;$('stop').textContent='停止后续生成';$('stop').hidden=n<2;return ()=>stopped}
    })
    notifyParent()
    return
  }
  const items=scope()
  if(!items.some(r=>r.id===id))id=items[0]?.id||rows[0].id
  list(items)
  edit(current())
}
function versions(r){
  const comparing=r.approved&&!r.selected
  const old=r.history.find(t=>t.file===r.approved)
  $('originalTake').hidden=$('newTitle').hidden=!comparing
  $('oldTitle').textContent=old?.inGame?'原版 · 游戏正在使用':'原版 · 当前选用'
  $('oldText').textContent=old?.text||''
  $('keep').hidden=!old
  playback($('oldPlay'),comparing&&'/audio/'+r.approved,notice)
  const others=r.history.filter(t=>t.file!==r.approved)
  $('history').hidden=!others.length
  $('historyTitle').textContent='历史录音 · '+others.length+' 版'
  $('versions').replaceChildren()
  for(const take of others){
    const item=document.createElement('article')
    item.innerHTML='<small></small><p></p><div class="head wrap"><button class="listen" aria-pressed="false">试听</button><button class="restore">恢复这版</button></div>'
    const source=take.local||!model.voices[take.voice]?'本机录音':(voiceModels[take.engine]||'')+' · '+model.voices[take.voice]
    item.querySelector('small').textContent=(take.inGame?'游戏正在使用 · ':'')+nameOf(take.role)+' · '+source+' · '+model.emotions[take.emotion]
    item.querySelector('p').textContent=take.text
    playback(item.querySelector('.listen'),'/audio/'+take.file,notice)
    item.querySelector('.restore').onclick=()=>restore(take.file)
    $('versions').append(item)
  }
}
function edit(r){
  stopSample()
  $('editor').scrollTop=0
  for(const d of $('editor').querySelectorAll('details'))d.open=false
  $('avatar').textContent=cast[r.role]?.emoji||'🐾'
  $('speaker').textContent=nameOf(r.role)
  $('group').textContent=r.scene+' · '+(writing?(r.variant?'新增台词':'主台词'):labels[status(r)])
  if(writing){
    scriptEditor(r)
    dirty(false)
    return
  }
  $('follow').hidden=!r.customVoice&&!r.recording
  $('spoken').textContent=r.text
  for(const k of fields)setField(k,r[k]??'')
  lineDelivery()
  $('generate').textContent=r.task?'继续查收':'生成并试听'
  $('generate').hidden=!!r.file||r.task==='unknown'
  $('clear').hidden=!r.task
  $('play').textContent=r.approved&&!r.selected?'试听新版':'试听这句'
  playback($('play'),r.file&&'/audio/'+r.file,notice)
  versions(r)
  $('use').hidden=!r.file
  $('use').textContent=r.selected?'取消选用':r.approved?'选用新版':'选用这版'
  $('hint').textContent=r.task?(r.task==='unknown'?'上次提交结果未知，请先核对服务商记录。':'任务编号 '+r.task):r.approved&&!r.selected?'新台词与录音会一起更新。在选用并更新前，原版继续保留。':r.selected?(r.inGame?'游戏正在使用这版录音。':'已选用，点「更新游戏配音」后生效。'):r.file?'听听效果，满意后选用这版。':'生成按所选服务商实际用量计费。'
  if(r.file&&r.recording?.file===r.file)$('hint').textContent=(r.recording.archived?'保留的旧录音，所选音色用于下次生成。':'本机录音 · ')+$('hint').textContent
  else if(!r.task)$('hint').textContent=(r.voice.startsWith('Paw1')?model.voices[r.voice]:voiceModels[r.engine])+' · '+$('hint').textContent
  dirty(false)
}
function setField(k,value){
  if($(k).setValue)$(k).setValue(value)
  else $(k).value=value
}
function dirty(on){
  changed=on
  const text=$('text').value.trim()
  $('length').textContent=Array.from(text).length+' / 500'
  $('changes').hidden=writing||!on
  $('saved').textContent='生成按所选服务商计费，已有相同录音免费试听。'
  $('generate').hidden=on||!!current().file||current().task==='unknown'
  $('saveText').disabled=!on||!text
  $('cancelText').hidden=!on
  $('related').inert=on
  for(const k of ['addText','remove','follow','scene','search','actor','resetFilter','use','clear','generate'])$(k).disabled=on
  $('keep').disabled=on
  for(const b of $('versions').querySelectorAll('.restore'))b.disabled=on
  $('list').inert=$('filter').inert=on
  toolbar()
}
function lineDelivery(){
  setDelivery(model,$('voice').value,$('engine'),$('language'),$('engine').value,$('language').value,notice)
  const provider=service($('engine').value)
  const hint=statuses[provider]?.configured?'':providers[provider]+'需要密钥，生成时可填写。'
  $('languageTip').textContent=hint+languageTip($('engine').value,$('language').value)
}
for(const k of fields)$(k).oninput=()=>{
  if(k==='voice'){
    if($('voice').value.startsWith('Paw1'))$('pitch').value=0
    if(defaultLanguage($('voice').value))$('language').value=defaultLanguage($('voice').value)
  }
  if(k==='role'){
    const role=$('role').value
    const row=current()
    const defaults={engine:model.id,language:'',voice:roles[role],pitch:0,speed:row.speed,emotion:row.emotion}
    for(const [key,v] of Object.entries({...defaults,...profiles[role]}))setField(key,v)
  }
  lineDelivery()
  dirty(fields.some(field=>String(current()[field]??'')!==$(field).value))
}
window.addEventListener('beforeunload',e=>{if(unsaved()||working){e.preventDefault();e.returnValue=true}})
function bind(name,fn){
  $(name).onclick=()=>run(fn)
}
async function run(fn){
  if(working)return
  working=true
  notifyParent()
  document.querySelector('main').inert=true
  document.querySelector('header').inert=true
  try{if(await fn()!==false)render()}
  catch(e){
    notice(e.message)
    if(!unsaved())try{await api();render()}catch{}
  }finally{
    $('stop').hidden=true
    working=false
    notifyParent()
    document.querySelector('main').inert=false
    document.querySelector('header').inert=false
  }
}
// Only an explicit replacement sends a key. The server returns status only.
let statuses={},savingKey=false,workspaceId=''
function showKeyStatus(){
  const count=Object.values(statuses).filter(x=>x.configured).length
  $('account').textContent=count?'配音服务 · '+count:'配音服务'
}
async function credentials(){
  const response=await fetch('/credential')
  const info=await response.json()
  statuses=info.statuses
  workspaceId=info.workspace
  showKeyStatus()
}
function keyFields(){
  const provider=$('provider').value
  const {configured,storage,unavailable}=statuses[provider]
  $('workspaceBox').hidden=provider!=='ali'
  $('volcHelp').hidden=provider!=='volc'
  $('workspace').value=workspaceId
  $('keyStatus').textContent=unavailable?'暂时无法访问本机钥匙串。':
    (configured?'已配置。':'未配置。')+(storage==='keychain'?'保存在此 Mac 登录钥匙串中。':'仅本次服务运行期间有效。')
  $('keyLabel').textContent=configured?'更换 API Key':'API Key'
  $('key').value=''
  $('key').placeholder=configured?'输入新密钥以替换':'输入服务商的密钥'
  $('forget').hidden=!configured
  $('keyError').hidden=true
}
function keyDialog(provider,estimate=''){
  $('estimate').hidden=!estimate
  $('estimate').textContent=estimate
  $('provider').setValue(provider)
  $('provider').disabled=!!estimate
  $('done').textContent=estimate?'保存并继续':'保存'
  $('settings').returnValue=''
  keyFields()
  $('settings').showModal()
}
async function ready(provider,reason){
  await credentials()
  if(statuses[provider].configured)return true
  keyDialog(provider,reason||'配置后继续。新生成语音按服务商用量计费。')
  await new Promise(resolve=>$('settings').addEventListener('close',resolve,{once:true}))
  return $('settings').returnValue==='ready'&&statuses[provider].configured
}
async function changeKey(clear){
  if(savingKey)return
  const provider=$('provider').value,key=$('key').value.trim()
  if(!clear&&!key&&!(provider==='ali'&&statuses.ali.configured)){$('key').focus();return}
  if(clear&&!await ask('移除这个服务商的密钥？','已生成的录音会保留。','移除'))return
  savingKey=true
  $('settings').inert=true
  try{
    const data=clear?{op:'clear',confirmed:true,provider}:{op:'save',provider,key,workspace:$('workspace').value.trim()}
    const res=await fetch('/credential',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
    const result=await res.json()
    if(!res.ok)throw Error(result.error||'设置失败')
    statuses[provider]=result
    showKeyStatus()
    $('settings').close(clear?'removed':'ready')
    $('cards').firstElementChild?.dispatchEvent(new Event('credentials'))
  }catch(e){$('keyError').textContent=e.message;$('keyError').hidden=false}
  finally{savingKey=false;$('settings').inert=false}
}
picker($('provider'),'配音服务商',providers)
$('provider').oninput=keyFields
$('account').onclick=async()=>{await credentials();keyDialog('volc')}
$('forget').onclick=()=>changeKey(true)
$('done').onclick=()=>changeKey(false)
$('cancelKey').onclick=()=>$('settings').close()
$('settings').oncancel=e=>{if(savingKey)e.preventDefault()}
$('settings').onclose=()=>{$('key').value=''}
// A change can move the line out of the current search or status filter.
function keepCurrent(){
  const row=current()
  if(state!=='all'&&status(row)!==state)state='all'
  if($('actor').value&&$('actor').value!==row.role)$('actor').setValue(row.role)
  if(!scope().includes(row))$('search').value=''
}
bind('save',async()=>{
  const invalid=$('voicePanel').querySelector(':invalid')
  if(invalid){invalid.closest('details').open=true;notice('请检查语速和音调的范围');return false}
  const draft=Object.fromEntries(fields.map(k=>[k,['speed','pitch'].includes(k)?$(k).valueAsNumber:$(k).value]))
  stopSample()
  await send('voice',{draft})
  keepCurrent()
  render()
  if(current().file)return listenNow()
  if(current().task==='unknown')throw Error('上次提交结果未知，请先核对服务商记录。')
  return generate(false)
})
bind('follow',async()=>{
  const r=current()
  if(!await ask('恢复角色默认声音？','取消这条的独立声音设置和本机录音。已选入的旧版继续保留。'))return
  await send('voice',{draft:r,follow:true})
  keepCurrent()
})
bind('approve',async()=>{
  const items=scope().filter(r=>status(r)==='ready').map(({id,fingerprint,file})=>({id,fingerprint,file}))
  if(!items.length||!await ask('选用 '+items.length+' 条录音？','当前列表中所有待试听的录音都会被选用。更新游戏配音后才会生效。','确认选用'))return
  await api({op:'approve',items})
  notice('已选用 '+items.length+' 条，点「更新游戏配音」后生效。')
})
function scriptEditor(r){
  adding=false
  $('source').textContent=r.source
  $('source').parentElement.hidden=r.source===r.text
  $('textTitle').textContent='修改这句台词'
  $('text').value=r.text
  $('textHelp').textContent='保存后是草稿。配好音、选用并更新游戏后，台词和录音会一起生效。'
  $('saveText').textContent='保存台词'
  $('remove').hidden=!r.variant
  $('addText').hidden=false
  const related=rows.filter(line=>line.source===r.source)
  $('related').replaceChildren()
  $('related').hidden=related.length<2
  for(const line of related){
    const button=document.createElement('button'),label=document.createElement('small')
    label.textContent=line.variant?'新增台词':'主台词'
    button.append(label,line.text)
    button.setAttribute('aria-pressed',String(line.id===id))
    button.onclick=()=>{
      id=line.id
      keepCurrent()
      render()
      revealCurrent()
    }
    $('related').append(button)
  }
}
$('text').oninput=()=>dirty(adding||$('text').value!==current().text)
$('cancelText').onclick=()=>edit(current())
$('addText').onclick=()=>{
  adding=true
  $('source').parentElement.hidden=false
  $('textTitle').textContent='再写一句台词'
  $('textHelp').textContent='更新后，游戏每次抽取一句，同时显示台词并播放对应录音。'
  $('saveText').textContent='保存新台词'
  $('remove').hidden=$('addText').hidden=true
  $('related').hidden=true
  $('text').value=''
  dirty(true)
  $('text').focus()
}
bind('saveText',async()=>{
  const text=$('text').value.trim()
  if(!adding&&text===current().text)return
  if(rows.some(r=>r.source===current().source&&(adding||r.id!==id)&&r.text===text)){
    notice('同一情境已有这句台词，请换一句')
    return false
  }
  const result=await send(adding?'variant':'text',{text})
  if(adding)id=result.created
  keepCurrent()
  notice((adding?'新台词已添加。':'台词已保存。')+'切到「配音」可为这句配音。')
  requestAnimationFrame(revealCurrent)
})
bind('remove',async()=>{
  const r=current()
  if(!r.variant)return false
  if(!await ask('删除这句新增台词？','“'+r.text+'”\n这句的录音历史也会删除，主台词和其他台词会保留。已发布的内容在更新游戏配音后才会改变。','确认删除'))return false
  await send('remove')
  id=rows.find(line=>line.source===r.source&&!line.variant)?.id||rows[0].id
  keepCurrent()
  notice('已删除这句新增台词。')
  requestAnimationFrame(revealCurrent)
})
function restore(file){
  return run(async()=>{
    const r=current(),take=r.history.find(t=>t.file===file)
    if(!take)return false
    stopSample()
    const message='恢复这句的台词、声音设置和录音。'+(r.file?'新版仍可在历史录音里试听。':'未生成的修改会被放弃。')+
      (r.task?'已提交的任务不会取消，可能仍会扣费。':'')+'恢复本身不会产生费用。'
    if(!await ask(file===r.approved?'保留原版？':'恢复这版录音？',message,'确认恢复'))return false
    await send('restore',{file,draftFile:r.file,approved:r.approved})
    keepCurrent()
    notice(current().inGame?'已恢复，游戏仍使用这版录音。':'已恢复，点「更新游戏配音」后生效。')
  })
}
$('keep').onclick=()=>restore(current().approved)
bind('use',async()=>{
  const row=current(),on=!!row.file&&!row.selected
  if(on&&$('player').getAttribute('src')==='/audio/'+row.file&&$('player').error)throw Error('文件无法播放，请更换音频')
  if(!on&&!await ask('取消选用这句录音？','录音仍会留在本机，下次更新游戏配音时将不再使用。','取消选用'))return false
  await send('choose',{on})
  notice(on?'已选用，点「更新游戏配音」后生效。':'已取消选用')
})
bind('clear',async()=>{
  if(await ask('确认已核对任务？','解除锁定不会取消远端任务。仅在确认无需查收后操作，重新生成可能再次扣费。','解除锁定'))await send('clear')
})
let stopped=false
$('stop').onclick=()=>{stopped=true;$('stop').textContent='当前任务结束后停止'}
$('undo').onclick=render
async function generate(batch){
  const eligible=batch?scope().filter(pending):[current()]
  const items=[...new Map(eligible.map(x=>[x.fingerprint,x])).values()]
  if(!items.length)return notice('当前没有待生成的台词')
  stopSample()
  const fresh=items.filter(x=>!x.task)
  const n=fresh.reduce((sum,r)=>sum+Array.from(r.text).length,0)
  const filters=[$('actor').value,$('scene').value,$('search').value.trim()].filter(Boolean)
  const where=batch?(filters.length?filters.join(' · ')+'，':'当前列表，'):'当前这一句，'
  const summary=where+'新生成 '+fresh.length+' 条，约 '+n+' 字。'+(items.length>fresh.length?'另有 '+(items.length-fresh.length)+' 条只查收。':'')
  for(const provider of new Set(items.map(r=>service(model.familyEngines[r.voice]||r.engine))))
    if(!await ready(provider))return false
  if(batch&&fresh.length&&!await ask('确认调用付费配音？',summary+'\n按所选服务商实际账单结算。相同任务只提交一次，已有录音和状态未知任务跳过。遇错即停。','确认生成'))return
  stopped=false
  $('stop').textContent='停止后续生成'
  $('stop').hidden=items.length<2
  for(const [index,row] of items.entries()){
    if(stopped){await api();return notice('已停止后续生成')}
    const op=name=>api({op:name,id:row.id,fingerprint:row.fingerprint,confirmed:true})
    notice('正在处理 '+(index+1)+' / '+items.length+'　'+row.text.slice(0,20),true)
    await op('generate')
    if(!rows.find(r=>r.id===row.id).file)throw Error('未收到完整的配音，请核对服务商记录')
  }
  await api()
  if(['empty','pending'].includes(state))state='ready'
  if(!batch){
    keepCurrent()
    render()
    return listenNow()
  }
  notice('生成完成，请试听后选用。')
}
async function listenNow(){
  notice('正在试听，满意后可选用。')
  await $('play').onclick()
  return false
}
bind('generate',()=>generate(false))
bind('batch',()=>generate(true))
bind('publish',async()=>{
  const n=rows.filter(r=>r.approved).length
  if(!await ask('更新全岛 '+n+' 条配音？','已选录音和对应台词会一起写入网页版与离线版。未选用的新草稿不会替换旧版。缺少可用录音时，游戏会尝试通用录音或设备朗读。更新免费。','确认更新'))return
  notice('正在更新游戏配音…',true)
  const result=await send('publish')
  notice('已打包 '+result.count+' 条。刷新游戏即可生效。')
})
try{
  const info=await api()
  await credentials()
  if(info.inventoryWarning)notice(info.inventoryWarning,true)
  model=info.model
  roles=info.roles
  cast=info.cast
  const people=Object.fromEntries(Object.keys(roles).map(role=>[role,nameOf(role)]))
  const scenes=Object.fromEntries(rows.map(r=>[r.scene,r.scene]))
  picker($('actor'),'选择角色',{'':'全部角色',...people})
  picker($('scene'),'选择游戏或场景',{'':'全部场景',...scenes})
  picker($('role'),'说话角色',people)

  const builtin=Object.fromEntries(Object.entries(model.voices).filter(([id])=>!id.startsWith('Paw1')))
  const clips=new Map(Object.entries(info.reference.files).map(([id,file])=>[id,'/audio/'+file]))
  for(const row of rows){
    if(row.file&&!row.recording&&!clips.has(row.voice))clips.set(row.voice,'/audio/'+row.file)
  }
  auditions={model,clips,reference:()=>rows.find(r=>r.id===info.reference.id)||rows[0],run,ready}
  function voices(items){
    items=items.filter(item=>item.engine)
    for(const item of items)if(item.file)clips.set(item.id,'/audio/'+item.file)
    const own=items.filter(x=>x.file).map(x=>[x.id,'家人 · '+x.name])
    model.familyEngines=Object.fromEntries(items.filter(x=>x.file).map(x=>[x.id,x.engine]))
    model.voices={...Object.fromEntries(own),...builtin}
    voicePicker($('voice'),'这句的音色',auditions)
  }
  voices(info.family)
  openFamily=setupFamily({items:info.family,run,ask,ready,onChange:voices})
  picker($('emotion'),'这句的情绪',model.emotions)
  id=rows[0].id
  showCast('小岛主')
  function openAudition(){
    if(location.hash==='#audition'&&onCast()&&!working&&!document.querySelector('dialog[open]'))
      $('cards').querySelector('.choice')?.click()
  }
  window.addEventListener('hashchange',openAudition)
  openAudition()
}catch{notifyParent();notice('配音室未连接，请重新启动并刷新',true)}
