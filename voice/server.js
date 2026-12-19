import {readKey,keyStatus,saveKey,clearKey} from './credentials.js'
import {createServer} from 'node:http'
import {createHash} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFile,execFileSync} from 'node:child_process'
import {promisify} from 'node:util'
import {service,providers,personal,referenceProfile} from './voices.js'
import {adaptLine,rolePlan,signature,applyRole,releaseRole} from './adapt.js'
import {directSpeak} from './direct.js'
import {familyStudio} from './family.js'
import {mobileRecorder} from './phone.js'
import {archiveVoices} from './archive.js'
import {engineFor,cacheInput,limited,audioType} from './provider.js'
import {publishVoices} from './publish.js'
import {types,validClip,releaseEntry} from './pack.js'
import model from './model.js'
import {cast as catalog} from './auditions/catalog.js'
const cast=Object.fromEntries(Object.entries(catalog).map(([role,{emoji,name,trait}])=>[role,{emoji,name,trait}]))
import {resolveRow,updateProfiles,approveRows,rememberTake,restoreTake} from './casting.js'

const here=dirname(fileURLToPath(import.meta.url)),root=dirname(here)
const dir=join(here,'.local'),host='127.0.0.1:4190'
mkdirSync(dir,{recursive:true,mode:0o700})
const path=name=>join(dir,name)
const load=(name,fallback)=>existsSync(path(name))?JSON.parse(readFileSync(path(name),'utf8')):fallback
function store(name,value){
  writeFileSync(path(name+'.tmp'),JSON.stringify(value),{mode:0o600})
  renameSync(path(name+'.tmp'),path(name))
}
const hash=data=>createHash('sha256').update(data).digest('hex')
const idFor=row=>hash(cacheInput(row))
let roles
const db=load('drafts.json',{rows:{},jobs:{},assets:{}})
db.profiles??={}
let published=publishedClips(load('pack.json',[]))
function publishedClips(pack){
  return new Set(pack.map(({source,file})=>JSON.stringify([source,file])))
}
const save=()=>store('drafts.json',db)
const lookup=new Map()
function add(line,id){
  lookup.set(id,{text:line.source,language:'',engine:model.id,voice:roles[line.role],speed:.96,pitch:0,...line,id})
}
function refreshInventory(){
  const inventory=JSON.parse(execFileSync(process.execPath,['voice/inventory.js'],{
    cwd:root,timeout:10000,maxBuffer:8*1024*1024,encoding:'utf8'
  }))
  roles=inventory.roles
  lookup.clear()
  for(const line of inventory.lines)add(line,hash(line.source).slice(0,20))
  for(const row of Object.values(db.rows))if(row.variant)add(row,row.id)
}
refreshInventory()
function current(id){
  const base=lookup.get(id)
  if(!base)throw Error('请刷新台词列表')
  return resolveRow(base,db.rows[id],db.profiles)
}
const phone=mobileRecorder(dir)
const family=familyStudio({db,model,save,readKey,storeAudio,used:voice=>
  Object.values(db.profiles).some(p=>p.voice===voice)||
  [...lookup.keys()].some(id=>current(id).voice===voice)
})
archiveVoices(db,lookup,roles,hash,idFor)
function view(row){
  const key=idFor(row)
  const file=row.recording?.key===key?row.recording.file:db.assets[key]
  const takes=db.takes?.[row.id]||[]
  const live=clip=>!!clip&&published.has(JSON.stringify([row.source,clip]))
  return {...row,fingerprint:key,file,task:db.jobs[key],selected:!!file&&row.approved===file,
    inGame:live(file),history:takes.filter(t=>t.file!==file).map(t=>({...t,inGame:live(t.file)}))}
}
// Earlier versions stored only the approved file name. Recover settings only
// when the original script maps to that exact recording in the local cache.
function recoverOriginal(id){
  const file=db.rows[id]?.approved
  if(!file||view(current(id)).selected||db.takes?.[id]?.some(t=>t.file===file))return
  const base=lookup.get(id)
  if(base&&!base.variant&&db.assets[idFor(base)]===file)rememberTake(db,{...base,file})
}
for(const id of lookup.keys())recoverOriginal(id)

function rememberRoles(patch){
  for(const id of lookup.keys()){
    const row=current(id)
    if(Object.hasOwn(patch,row.role)&&!row.customVoice&&!row.recording)rememberTake(db,view(row))
  }
}
function storeAudio(bytes){
  const name=hash(bytes)+'.'+audioType(bytes)
  writeFileSync(path(name),bytes,{mode:0o600})
  return name
}
function setFile(key,bytes,imported){
  const name=storeAudio(bytes)
  if(imported)db.rows[imported.id]={...imported,recording:{key,file:name}}
  else db.assets[key]=name
  delete db.jobs[key]
  save()
}
async function produce(row,op,confirmed){
  const job=idFor(row),task=db.jobs[job]
  if(db.assets[job]&&existsSync(path(db.assets[job])))return
  if(op!=='generate'||task||confirmed!==true)throw Error('已有任务或尚未确认费用')
  const engine=engineFor(row),provider=service(engine)
  if(!provider)throw Error('请选择豆包或百炼音色')
  const key=readKey(provider)
  db.jobs[job]='unknown'
  save()
  try{
    const voice=db.family?.[row.voice]?.remote||row.voice
    const bytes=await directSpeak({key,workspace:db.workspace,engine},{...row,engine},voice)
    setFile(job,bytes)
  }catch(e){
    if(e.rejected){delete db.jobs[job];save();throw e}
    throw Error('提交结果未知，已暂停。请核对服务商任务记录，避免重复扣费')
  }
}
function targetState({id,file,task,fingerprint}){
  return {id,file:file&&existsSync(path(file))?file:null,task,fingerprint}
}
// Reuse trial audio after a reload without storing a second copy or sending a key.
function referenceSamples(rows){
  const {id}=rows.find(r=>r.role==='小岛主')||rows[0]
  const base=resolveRow(lookup.get(id),db.rows[id],{})
  const files={}
  for(const voice of Object.keys(model.voices)){
    if(personal(voice))continue
    const line=adaptLine(base,referenceProfile(model,voice))
    const {file}=targetState(view(line))
    if(file)files[voice]=file
  }
  return {id,files}
}
async function fit(input){
  const {op,role,profile}=input
  if(!Object.hasOwn(roles,role))throw Error('请选择角色')
  if(op==='commit')refreshInventory()
  const inventory=[...lookup.keys()].map(current)
  // Reverting to scene delivery uses the line settings before role overrides.
  const plan=rolePlan(role,profile,inventory,view,id=>resolveRow(lookup.get(id),db.rows[id],{}))
  if(op==='plan')return {targets:plan.targets.map(targetState),signature:signature(plan.targets)}
  if(op==='unlock'&&input.confirmed===true){
    for(const t of plan.targets){
      if(t.task==='unknown'&&input.keys.includes(t.fingerprint))delete db.jobs[t.fingerprint]
    }
    save()
    return {}
  }
  if(op==='take'){
    const target=plan.targets.find(r=>r.id===input.id)
    if(!target||target.fingerprint!==input.fingerprint)throw Error('台词已变化，请重新试听')
    if(target.task==='unknown')throw Error('上次提交结果未知，请先核对服务商记录')
    await produce(target,target.task?'query':'generate',input.confirmed)
    return targetState(view(target))
  }
  if(op!=='commit')throw Error('未知的角色操作')
  const previous=load('pack.json',[])
  const backup=structuredClone({rows:db.rows,profiles:db.profiles,takes:db.takes})
  const pack=releaseRole(previous,plan.targets,inventory)
  try{
    applyRole(db,role,plan,input.signature,view,file=>validClip(file)&&existsSync(path(file)))
    for(const t of plan.targets)if(view(current(t.id)).file!==t.file)throw Error('音色设置已变化，请重新适配')
    save()
    publishVoices(root,dir,pack)
    published=publishedClips(pack)
  }catch(e){
    Object.assign(db,backup)
    save()
    throw e
  }
  return {count:plan.targets.length}
}
let busy=false
async function modify(input){
  const {op,id}=input
  if(op==='publish'){
    const pack=[]
    for(const id of lookup.keys()){
      const row=current(id)
      if(row.approved)pack.push({...releaseEntry(view(row)),id})
    }
    const build=target=>promisify(execFile)(process.execPath,['node_modules/vite/bin/vite.js','build',...target],{cwd:root,timeout:120000})
    try{
      if(!existsSync(join(root,'dist/index.html')))await build(['--base=./'])
      if(!existsSync(join(root,'play/index.html')))await build(['--mode','server'])
      publishVoices(root,dir,pack)
      published=publishedClips(pack)
    }catch{
      throw Error('配音打包未完成，请检查音频、游戏页面与可用空间后重试')
    }
    return {count:pack.length}
  }
  if(op==='casting'||op==='approve'){
    if(op==='casting'){
      rememberRoles(input.profiles)
      updateProfiles(db,input.profiles,roles)
    }
    else approveRows(db,input.items,id=>view(current(id)))
    save()
    return {}
  }
  const row=current(id)
  if(input.fingerprint!==idFor(row))throw Error('台词已变更，请刷新后再操作')
  if(op==='same'){
    rememberRoles({[row.role]:true})
    updateProfiles(db,{[row.role]:{voice:row.voice,pitch:row.pitch,engine:row.engine,language:row.language}},roles)
  }else if(op==='voice'){
    const {role,engine=model.id,language='',voice,emotion,speed,pitch}=input.draft
    if(!Object.hasOwn(roles,role))throw Error('请选择角色')
    const settings={engine,language,voice,emotion,speed,pitch}
    cacheInput({...settings,text:row.text})
    const saved={...db.rows[id],role,customRole:true}
    if(input.follow){
      for(const field of ['engine','language','voice','pitch','speed','emotion','customVoice','recording'])delete saved[field]
      if(role!==lookup.get(id).role)saved.voice=roles[role]
    }else Object.assign(saved,settings,{customVoice:true,recording:null})
    rememberTake(db,view(row))
    db.rows[id]=saved
  }else if(op==='text'||op==='variant'){
    const text=typeof input.text==='string'?input.text.trim():''
    if(!text||Array.from(text).length>500)throw Error('台词请填写 1 至 500 个字')
    for(const line of lookup.values()){
      if(line.source!==row.source||op==='text'&&line.id===id)continue
      if(current(line.id).text===text)throw Error('同一情境已有这句台词，请换一句')
    }
    if(op==='variant'){
      const created=hash(id+Date.now()).slice(0,20)
      // Share the cue and delivery, never the source recording or approval.
      const {scene,source,role,engine,language,voice,emotion,speed,pitch,customVoice}=row
      const variant={id:created,variant:true,scene,source,role,engine,language,voice,emotion,speed,pitch,customVoice:db.profiles[role]?.voice?false:customVoice,text}
      add(variant,created)
      db.rows[created]=variant
      save()
      return {created}
    }
    rememberTake(db,view(row))
    const revised={...db.rows[id],text}
    if(row.recording&&db.profiles[row.role]?.voice){
      revised.recording=null
      revised.customVoice=false
    }
    db.rows[id]=revised
  }else if(op==='remove'){
    if(!row.variant)throw Error('主台词不能删除')
    delete db.rows[id]
    if(db.takes)delete db.takes[id]
    lookup.delete(id)
  }else if(op==='edit'){
    throw Error('配音室已更新，请刷新后分别编辑台词和声音')
  }else{
    const job=idFor(row),task=db.jobs[job]
    if(op==='restore'){
      const now=view(row)
      const take=now.history.find(t=>t.file===input.file)
      if(!take||now.file!==input.draftFile||now.approved!==input.approved)
        throw Error('录音已变化，请刷新后重新选择')
      if(!validClip(take.file)||!existsSync(path(take.file)))throw Error('找不到这版录音，当前选择未变')
      // Removed family voices can still be heard in local history. Restore the
      // exact clip without re-enabling the remote voice for future synthesis.
      const archived=!Object.hasOwn(model.voices,take.voice)
      const settings=archived?{...take,voice:roles[take.role],customVoice:true,engine:model.id,language:''}:take
      const key=idFor(settings)
      restoreTake(db,now,lookup.get(id),settings,{key,file:archived?null:db.assets[key]})
    }else if(op==='choose'){
      const {file}=view(row)
      if(input.on&&!file)throw Error('请先准备音频')
      db.rows[id]={...db.rows[id],approved:input.on?file:null}
    }else if(op==='import'){
      const bytes=Buffer.from(input.audio,'base64')
      if(bytes.length>8*1024*1024)throw Error('音频上限为 8 MB')
      const currentTake=view(row)
      const file=hash(bytes)+'.'+audioType(bytes)
      const previous=currentTake.history.find(t=>t.file===file)
      if(previous&&previous.text!==row.text)throw Error('这段录音对应另一版台词，请为新台词重新录音')
      rememberTake(db,currentTake)
      setFile(job,bytes,row)
    }else if(op==='clear'&&task){
      delete db.jobs[job]
    }else if(op==='generate'||op==='query'){
      await produce(row,op,input.confirmed)
    }else throw Error('无效的操作')
  }
  save()
  return {}
}

const pages={'/doubao.js':['doubao.js','text/javascript'],'/voices.js':['voices.js','text/javascript'],'/role-ui.js':['role-ui.js','text/javascript'],'/family-ui.js':['family-ui.js','text/javascript'],'/recorder.js':['recorder.js','text/javascript'],'/castView.js':['castView.js','text/javascript'],'/':['index.html','text/html'],'/app.js':['app.js','text/javascript'],'/style.css':['style.css','text/css'],'/paw.svg':['../public/paw.svg','image/svg+xml']}
createServer(async(req,res)=>{
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Content-Security-Policy',"default-src 'self'; media-src 'self' blob: https://portal.volccdn.com https://g-adoc.alcasset.com; img-src 'self' data:; frame-ancestors http://127.0.0.1:4188; base-uri 'none'; form-action 'none'")
  const json=(value,status=200)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(value))}
  const list=()=>[...lookup.keys()].map(id=>view(current(id)))
  try{
    const url=req.url
    if(req.headers.host!==host)return json({},403)
    if(req.method==='GET'){
      if(url==='/credential')return json({statuses:Object.fromEntries(Object.keys(providers).map(k=>[k,keyStatus(k)])),workspace:db.workspace||''})
      if(url==='/api'){
        // The game may be adding modules while the parent is previewing a take.
        let inventoryWarning
        if(!busy)try{refreshInventory()}catch{
          inventoryWarning='新台词暂时无法加载，正在使用上一次的台词列表。请稍后刷新。'
        }
        const rows=list()
        return json({rows,reference:referenceSamples(rows),model,roles,cast,family:family.list(),profiles:db.profiles,credential:keyStatus(),inventoryWarning})
      }
      if(Object.hasOwn(pages,url)){
        const [name,type]=pages[url]
        res.setHeader('Content-Type',type+'; charset=utf-8')
        return res.end(readFileSync(join(here,name)))
      }
      if(url.startsWith('/audio/')&&validClip(url.slice(7))){
        res.setHeader('Content-Type',types[url.split('.').at(-1)])
        return res.end(readFileSync(path(url.slice(7))))
      }
      return json({},404)
    }
    if(req.method!=='POST'||!['/api','/credential','/family','/phone','/fit'].includes(url)||req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return json({},403)
    if(url==='/credential'){
      if(busy)return json({error:'正在处理配音，请稍后再更换密钥'},409)
      const action=JSON.parse((await limited(req,2048)).toString())
      const provider=action.provider||'volc'
      if(!Object.hasOwn(providers,provider))throw Error('未知服务商')
      if(action.op==='save'){
        if(provider==='ali'&&action.workspace&&!/^[a-zA-Z0-9-]{1,80}$/.test(action.workspace))throw Error('请检查百炼业务空间 ID')
        if(action.key||provider!=='ali'||!keyStatus(provider).configured)saveKey(action.key,provider)
        if(provider==='ali'){db.workspace=action.workspace||'';save()}
      }else if(action.op==='clear'&&action.confirmed===true)clearKey(provider)
      else return json({error:'无效的密钥设置'},400)
      return json(keyStatus(provider))
    }
    const input=JSON.parse((await limited(req,url==='/phone'?512:url==='/family'?4200000:12*1024*1024)).toString())
    if(busy)return json({error:'另一项操作正在进行，请稍后再试'},409)
    busy=true
    try{
      if(url==='/fit')return json(await fit(input))
      if(url==='/phone')return json(await phone(input))
      if(url==='/family')return json(await family.action(input))
      const result=await modify(input)
      if(input.op==='query'||input.op==='generate'){
        const row=current(input.id)
        json({update:view(row)})
      }else json({...result,rows:list(),profiles:db.profiles})
    }finally{busy=false}
  }catch(e){
    const safe=e.message.match(/^(?:[\u4e00-\u9fff].{0,90})$/)
    json({error:safe?e.message:'操作未完成，请检查本地文件或网络。已提交的任务请继续查收。'},400)
  }
}).listen(4190,'127.0.0.1',()=>console.log('配音室 http://'+host+'/'))
