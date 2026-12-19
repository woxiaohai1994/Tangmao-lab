import {delivery,rememberTake} from './casting.js'
import {cacheInput} from './provider.js'

// Preview uses a temporary delivery. Neither row settings nor approvals are
// changed until every take for the role is available.
export function adaptLine(row,profile){
  if(!profile.voice)throw Error('请先选择角色音色')
  const next={...row,...profile,language:profile.language||'',recording:null,customVoice:false}
  cacheInput(next)
  return next
}

export function rolePlan(role,profile,inventory,view,original){
  const settings=delivery(profile)
  const rows=inventory.filter(r=>r.role===role)
  if(!rows.length)throw Error('这个角色没有台词')
  const targets=rows.map(row=>view(adaptLine(original?original(row.id):row,settings)))
  return {settings,rows,targets}
}
export function signature(targets){
  return targets.map(({id,fingerprint})=>[id,fingerprint])
}

export function applyRole(db,role,plan,signatureAtStart,view,exists){
  const {rows,settings,targets}=plan
  if(JSON.stringify(signature(targets))!==JSON.stringify(signatureAtStart))throw Error('角色台词有变化，请刷新后重试')
  if(!targets.every(t=>t.file&&exists(t.file)))throw Error('还有台词没有配好，原版继续使用')
  for(const [i,row] of rows.entries()){
    const next=targets[i]
    rememberTake(db,view(row))
    // Keep the line's original delivery for a future "follow scene" choice.
    const saved={...db.rows[row.id],approved:next.file,recording:null,customVoice:false}
    for(const field of ['engine','voice','pitch','language'])delete saved[field]
    db.rows[row.id]=saved
  }
  db.profiles[role]=settings
}

// Keep all other roles exactly as last published, including pending draft edits.
export function releaseRole(pack,targets,inventory){
  const ids=new Set(targets.map(t=>t.id))
  const bySource=new Map()
  for(const r of inventory){
    if(!bySource.has(r.source))bySource.set(r.source,[])
    bySource.get(r.source).push(r)
  }
  const kept=pack.filter(entry=>{
    const group=bySource.get(entry.source)||[]
    if(entry.id&&group.some(r=>r.id===entry.id))return !ids.has(entry.id)
    if(group.length&&group.every(r=>ids.has(r.id)))return false
    const match=group.find(r=>r.approved===entry.file)||group.find(r=>r.text===entry.text)
    return !match||!ids.has(match.id)
  })
  return [...kept,...targets.map(({id,source,file,text})=>({id,source,file,text}))]
}
