import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {series} from '../src/logicSeries.js'

import {proof} from '../test/rayProof.js'

function solve(game,r){
  const g=game.round(r),path=[]
  function step(act,n){
    assert.equal(g.act(act,n),true,game.name+' '+r.title+' '+act+' '+n)
    path.push(act+(n===undefined?'':':'+n))
  }
  // Delaying the first signal avoids a longer wait on this particular tape.
  if(game.id==='signalLamp'&&r.tape?.join('')==='12045303201050')step('lampMove',0)
  if(game.id==='rayBox')for(const p of proof(r))step('shineRay',p)
  while(!g.won&&path.length<500){
    const plan=g.guide()
    if(game.id==='pirates')step(plan.act,plan.j)
    else if(['lantern','familyBoat','birdBoat'].includes(game.id)){
      r.icons.forEach((_,j)=>{if(plan&1<<j)step('board',j)})
      step('depart')
    }else for(const [act,j] of plan)step(act,j)
  }
  assert.ok(g.won,game.name+' '+r.title)
  assert.equal(game.maximize?g.points:g.used??g.history.length,g.optimal)
  return path
}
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

const ids=process.argv.slice(2)
const games=series.filter(g=>!ids.length||ids.includes(g.id))
assert.ok(games.length&&(!ids.length||games.length===ids.length))
await p.emulateMedia({reducedMotion:'reduce'})
for(const [mode,url,width,height] of [['web','http://127.0.0.1:4188/',844,390],['offline',pathToFileURL('dist/index.html').href,568,320]]){
  await size(width,height)
  await enter(url)
  await tap('logicHall')
  for(const game of games){
    await tap(game.id)
    await p.locator('.lg-continue').tap()
    await tap('sgMenu')
    await tap('sgLevel:0')
    await tap('sgHint')
    await tap('sgHint')
    await tap('sgReset')
    if(process.env.ISLAND_SHOTS){
      for(const [w,h,j] of [[1060,700,2],[568,320,15]]){
        await size(w,h);await tap('sgMenu');await tap('sgLevel:'+j)
        await wait(200)
        await p.screenshot({path:join(tmpdir(),'screen-'+game.id+'-'+w+'.png')})
      }
      await size(width,height);await tap('sgMenu');await tap('sgLevel:0')
    }
    const paths=game.levels.map(r=>solve(game,r))
    await p.evaluate(paths=>{
      const $=sel=>document.querySelector('#dialog '+sel)
      const get=act=>$('[data-act="'+act+'"]')
      const assert=(bool,which)=>{if(!bool)throw Error($('.series h2').textContent+' '+$('.sg-level').textContent+' '+which)}
      const go=act=>{
        const btn=get(act)
        assert(btn&&!btn.disabled,act)
        btn.click()
      }
      const inside=el=>{
        const rect=el.getBoundingClientRect()
        assert(rect.left>=-1&&rect.right<=innerWidth+1&&rect.top>=-1&&rect.bottom<=innerHeight+1,el.className+' bounds')
      }
      for(const [j,path] of paths.entries()){
        if(j)go('sgNext')
        const panel=$('.series'),header=$('.series header')
        inside(panel)
        assert(header.scrollWidth<=header.clientWidth+1,'title')
        const initial=panel.innerText
        go('ruleBook')
        const dlg=$('.lg-rules')
        assert(dlg.open&&dlg.innerText.includes('第 '+(j+1)+' 关'),'rules')
        inside(dlg)
        dlg.querySelector('.lg-read').click()
        assert(dlg.querySelector('li span.logic-speaking'),'speaker')
        dlg.querySelector('.lg-continue').click()
        go('say');go('say')
        assert(panel.innerText===initial,'changed after rule book')
        for(const act of path){
          const btn=get(act)
          assert(btn,act)
          inside(btn)
          const rect=btn.getBoundingClientRect()
          const top=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)
          assert(top&&btn.contains(top),'covered '+act+' by '+top?.className)
          go(act)
        }
        assert($('.sg-count.lg-perfect'),'maximum')
        inside($('.sg-bar .logic-go'))
      }
    },paths)
    await p.locator('.sg-level button').tap()
    assert.equal(await p.locator('.sg-menu .lg-level.perfect').count(),paths.length)
    await tap('exit')
    console.log(mode,game.id,paths.length,'levels',paths.flat().length,'actions')
  }
  await wait(300)
  await enter(url)
  await tap('logicHall')
  for(const game of games){
    const text=await loc(game.id).innerText()
    assert.ok(text.includes(game.levels.length+'/'+game.levels.length),text)
  }
}
assert.deepEqual(failures,[])
}finally{await b.close()}
