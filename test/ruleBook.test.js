import test from 'node:test'
import assert from 'node:assert/strict'
import {catalog} from '../src/logicHall.js'
import {shellRules} from '../src/shellGame.js'
import {pearlRules} from '../src/pearlGame.js'
import {riverRules} from '../src/riverGame.js'
import {juiceRules} from '../src/juiceGame.js'
import {auctionRules} from '../src/auctionGame.js'
import {foxRules} from '../src/foxGame.js'
import {script} from '../voice/lines.js'

const readers={...Object.fromEntries(catalog.map(game=>[game.id,game.rules])),shells:shellRules,pearls:pearlRules,river:r=>riverRules(r).steps,juice:juiceRules,fox:foxRules,auction:auctionRules}
const speech=new Set(script().map(row=>row.source))
for(const {id,levels} of catalog){
  test(id+' provides readable rules and matching speech cues for each level',()=>{
    for(const rules of levels){
      const steps=readers[id](rules)
      assert.ok(steps.length&&!steps[0].inline)
      for(const {text} of steps){
        assert.ok(text.trim()&&!text.includes('undefined'))
        assert.ok(speech.has(text),text)
      }
      const lines=steps.map(s=>s.text).join('')
      if(id==='shells'){
        assert.ok(lines.includes(rules.count+'个贝壳'))
        assert.ok(lines.includes(rules.loseLast?'谁就输':'谁就赢'))
        if(rules.options.at(-1)!==rules.options.length)assert.ok(lines.includes(rules.options.join('、')))
      }
      if(id==='pearls'){
        assert.ok(lines.includes(rules.count+'颗珠子'))
        assert.ok(lines.includes('不限次数')&&!lines.includes('最多称'))
        assert.ok(lines.includes('加号上添加')&&lines.includes('珠子上替换')&&lines.includes('互换'))
        assert.ok(lines.includes('拖回桌上'))
        assert.ok(lines.includes('只剩一种可能时'))
        assert.ok(lines.includes(rules.lights===1?'直接点那颗珠子':'依次点两颗珠子'))
        assert.equal(lines.includes('横着划'),rules.count>=6)
        assert.doesNotMatch(lines,/排除并分盘|灰色珠子/)
        assert.ok(lines.includes('收左盘')&&lines.includes('收右盘'))
        assert.equal(lines.includes('每盘至少放两颗'),rules.lights===1&&!rules.mixed&&!rules.planned)
        assert.equal(lines.includes('先排好'),rules.planned)
        assert.equal(lines.includes('2颗一样轻'),rules.lights===2&&!rules.mixed)
        assert.equal(lines.includes('偏重'),!!rules.mixed)
        assert.doesNotMatch(lines,/我知道了|确认答案|黄框|再点盘子|点盘里的珠子/)
        assert.equal(lines.includes('图案'),!!rules.course)
        assert.ok(!lines.includes('下方的编号'))
      }
    }
  })
}
