import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {newGame,key} from '../src/game.js'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const failures=[]
try{
const p=await b.newPage({viewport:{width:860,height:620},hasTouch:true})
p.on('pageerror',e=>failures.push(e.message))
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,120))})
p.setDefaultTimeout(15000)
const s=newGame();s.profile={name:'测试'};s.reefStars=5;s.bag.shell=8
await p.addInitScript(({key,s})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(s))},{key,s})
const loc=a=>p.locator('[data-act="'+a+'"]')
const click=a=>loc(a).click(), tap=a=>loc(a).tap(), wait=ms=>p.waitForTimeout(ms)
const size=async(width,height)=>{await p.setViewportSize({width,height});await wait(250)}
async function enter(url='http://127.0.0.1:4188/'){
await p.goto(url)
await p.locator('#splash').waitFor({state:'detached'})
if(await loc('skip').isVisible())await click('skip')
await click('enter')
await click('map')
}

const {catalog,categories}=await import('../src/logicHall.js')
const ids=process.argv.slice(2)
const games=catalog.filter(g=>!ids.length||ids.includes(g.id))
const mode=process.env.LOCAL_FILE?'file':'site'
await p.emulateMedia({reducedMotion:'reduce'})
await enter(mode==='site'?undefined:pathToFileURL('dist/index.html').href)
await tap('logicHall')
const smallest={}
const violations=[]
if(!ids.length||process.env.CHECK_HALL){
  for(const [w,h] of [[568,320],[667,375],[844,390],[1024,768],[1194,834]]){
    await p.setViewportSize({width:w,height:h})
    const size=await p.locator('.lg-hall').boundingBox()
    for(let tab=categories.length-1;tab>=0;tab--){
      await tap('category:'+tab)
      const cards=catalog.filter(g=>!tab||g.type===categories[tab]).map(g=>g.name)
      const result=await p.evaluate(()=>{
        const hall=document.querySelector('.lg-hall')
        const names=[...hall.querySelectorAll('.lg-name')]
        const tabs=[...hall.querySelectorAll('.lg-tabs button')]
        const clipped=[...names,...tabs].filter(el=>el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+2)
        return {names:names.map(n=>n.firstChild.textContent),bad:clipped.map(el=>el.firstChild.textContent),
          overflow:hall.scrollWidth>hall.clientWidth+1||hall.scrollHeight>hall.clientHeight+1}
      })
      assert.deepEqual(result.names,cards)
      if(result.bad.length||result.overflow)violations.push(['hall',w,tab,result.bad,result.overflow])
      assert.deepEqual(await p.locator('.lg-hall').boundingBox(),size)
      if(process.env.ISLAND_SHOTS&&[568,1024].includes(w)&&tab===0)await p.screenshot({path:join(tmpdir(),'screen-hall-'+w+'.png')})
    }
  }
}
const guides=process.env.CHECK_GUIDES
const {familyNotes}=await import('../src/familyNotes.js')
for(const g of games){
  if(guides){
    const note=familyNotes[g.no-1]
    await p.setViewportSize(mode==='site'?{width:568,height:320}:{width:1024,height:768})
    await tap(g.id)
    if(!await p.locator('.lg-continue').isVisible())await tap('ruleBook')
    const rules=p.locator('.lg-rules[open]')
    const before=await rules.innerText()
    await rules.locator('.fg-entry').tap()
    const story=p.locator('.fg-single[open]')
    assert.equal(await story.locator('h3').innerText(),note.title,g.id)
    assert.ok((await story.locator('article').innerText()).includes(note.headline),g.id)
    await story.locator('.fg-close').tap()
    assert.equal(await rules.innerText(),before,g.id)
    await rules.locator('.lg-continue').tap()
    await tap('exit')
    continue
  }
  await p.setViewportSize({width:844,height:390})
  await tap(g.id)
  if(await p.locator('.lg-continue').isVisible())await p.locator('.lg-continue').tap()
  const prefix=({pearls:'p',river:'rv',juice:'ju',fox:'fx',auction:'au',shells:'shell'})[g.id]||'sg'
  const count=g.id==='pearls'?16:g.levels.length
  await tap(prefix+'Menu')
  await tap(prefix+(g.id==='pearls'?'Course':'Level')+':'+(count-1))
  function action(){
    const old={shells:'shellBegin:0',pearls:'pearl:1',juice:'juJar:0',river:'rvPick:0',fox:'fxCheck:0',auction:'auBid:1'}
    if(old[g.id])return old[g.id]
    const plan=g.round(g.levels.at(-1)).guide()
    if(typeof plan==='number')return 'board:'+Math.log2(plan&-plan)
    if(plan.act)return plan.act+':'+plan.j
    return plan[0].join(':')
  }
  for(const [w,h] of [[568,320],[667,375],[844,390],[1024,768],[1194,834]]){
    await p.setViewportSize({width:w,height:h})
    await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))
    const {min,bad}=await p.evaluate(()=>{
      const pane=document.querySelector('#dialog .panel')
      const bad=[],min={}
      if(pane.scrollHeight>pane.clientHeight+3||pane.scrollWidth>pane.clientWidth+2)bad.push('panel')
      for(const btn of pane.querySelectorAll('button[data-act]')){
        if(!btn.offsetWidth||!btn.offsetHeight)continue
        const {x,y,width,height}=btn.getBoundingClientRect(),id=btn.dataset.act.split(':')[0]
        if(!btn.disabled&&!btn.contains(document.elementFromPoint(x+width/2,y+height/2)))bad.push(id+' covered')
        if(x<0||y<0||x+width>innerWidth+1||y+height>innerHeight+1)bad.push(id+' bounds')
        const m=Math.floor(Math.min(width,height)+.01)
        min[id]=Math.min(min[id]??999,m)
      }
      return {min,bad:[...new Set(bad)]}
    })
    if(bad.length)violations.push([g.id,w,bad])
    for(const [name,m] of Object.entries(min)){
      const key=g.id+'/'+name
      if(m<(w<650?32:40)&&!/(^sg|Menu$|ruleBook|^say$|^exit$)/.test(name))(smallest[key]??=[]).push(w+'='+m)
    }
    if(['queens','tour','mills','domino'].includes(g.id)&&w<900){
      const button=g.id==='domino'?'paveCell':g.id==='mills'?'millSpot':g.id==='queens'?'tileTap':'knightStep'
      for(let i=0;i<2;i++){
        await tap('boardZoom')
        const tiles=p.locator('[data-act^="'+button+':"]')
        assert.equal(await tiles.count(),g.id==='mills'?15:g.id==='domino'?31:32)
        const rect=await tiles.first().boundingBox()
        assert.ok(rect.height>=44&&rect.width>=44)
      }
      await tap('boardZoom')
    }
    if(process.env.ISLAND_SHOTS&&[568,844,1024].includes(w))await p.screenshot({path:join(tmpdir(),`screen-${g.id}-${w}.png`)})
    if([844,1024].includes(w)){
      const before=await p.locator('#dialog .panel').innerText()
      const a=action()
      await tap(a)
      if(prefix==='sg'){
        assert.ok(await loc('sgUndo').isEnabled()||await loc('sgNext').isVisible()||await loc('sgBack').isVisible(),g.id+' '+a)
        await tap('sgReset')
      }else{
        const visible=()=>p.locator('#dialog .panel').innerText()
        if(before===await visible())await wait(260)
        if(before===await visible())console.log(g.id,a,'selection by icon')
        await tap(prefix+'Reset')
      }
    }
  }
  await tap('exit')
}
console.log(mode,games.length,guides?'guides':'games',JSON.stringify(violations),'small',JSON.stringify(smallest))
assert.deepEqual(failures,[])
assert.deepEqual(violations,[])
}finally{await b.close()}
