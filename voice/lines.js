import {guideDelivery,guideVoice} from './guide.js'
import {greetings,mealsByPet} from '../src/voiceCues.js'
import {animals,names,cost,treasureValues} from '../src/game.js'
import {skillSpeech,gardenTip,noCropQuiz,cookingLine} from '../src/views.js'
import {touchLine,sadLine} from '../src/toybox.js'
import {closedForNight} from '../src/daylight.js'
import {places} from '../src/journey.js'
import {reefGuides,reefs} from '../src/reefView.js'
import {confirmation} from '../src/confirm.js'
import {readQuestion} from '../src/math.js'
import {series} from '../src/logicSeries.js'
import {auctionLevels,auctionOpening,auctionRules} from '../src/auctionGame.js'
import {foxLevels,foxOpening,foxRules} from '../src/foxGame.js'
import {juiceLevels,juiceRules,juiceOpening} from '../src/juiceGame.js'
import {riverLevels,riverNames,riverRules} from '../src/riverGame.js'
import {pearlLevels,pearlRules} from '../src/pearlGame.js'
import {shellLevels,openingLine,shellRule,shellRules} from '../src/shellGame.js'

// The original spoken line is the trigger. Rewrites never change game logic.
const petRoles={dog:'小狗豆豆',cat:'小猫橘子',bunny:'小兔糯米',fox:'小狐狸枫糖',parrot:'小鹦鹉啾啾',penguin:'小企鹅团团'}
const speakers=new Map([
  ['啊，我才不是什么外星人！','稻草人'],
  ['要跟我一起去海底世界探险吗？','美人鱼'],
  ['小岛主长到十级，就能跟我去海底啦！','美人鱼'],
  ['要重新开始这一关吗？','美人鱼'],
  ['换到金币啦！','岛屿向导'],['这是你的宝藏。点一点，听听它的名字吧！','岛屿向导'],
  ['要换成金币吗？','岛屿向导'],['找到宝藏啦！','小岛主']
])
// Default suggestions only. Existing local and published takes remain unchanged.
export const roles={
  '岛屿向导':guideVoice,'小岛主':'multi_female_tuanzi_v3_uranus_bigtts',
  '绿树叶':'multi_male_kailangdidi_v3_uranus_bigtts','美人鱼':'multi_female_wenrouxiaoya_v3_uranus_bigtts',
  '海盗爷爷':'multi_male_qingcang_v3_uranus_bigtts','店员':'multi_female_kefunvsheng_v3_uranus_bigtts',
  '小伙伴':'multi_male_liangsangmengzai_v3_uranus_bigtts','稻草人':'multi_male_lanyinmianbao_v3_uranus_bigtts',
  ...Object.fromEntries(Object.values(petRoles).map(name=>[name,'multi_female_qiaopinv_v3_uranus_bigtts']))
}
export function script(){
  const lines=new Map()
  function add(scene,list,role='岛屿向导',emotion='neutral'){
    for(const source of list.flat())if(source&&!lines.has(source)){
      const speaker=speakers.get(source)||role
      lines.set(source,{scene,source,role:speaker,emotion,...(speaker==='岛屿向导'?guideDelivery(source):{})})
    }
  }
  add('初次试听',['欢迎回来！送你五十个金币！'],'岛屿向导','happy')
  add('初次试听',['你好呀！点宝箱，一起来赚金币吧。'],'小岛主','happy')
  add('初次试听',['没关系，点点水果，数一数。','三加上二，等于几？'])
  add('初次试听',['答对啦！得到5个金币。'],'岛屿向导','happy')
  add('小岛探索',['点地图，选择你想去的地方。','想去哪里玩？点一下就出发啦！','出发啦！','到家啦！','一起玩，真开心！'],'小岛主','happy')
  add('小岛探索',[...Object.values(places).map(p=>p.line),'三颗小星星都找到了！','找到小星星啦！','算术金币领完啦，明天再来吧！','点金币宝箱，先去赚点金币吧。','金币还不够，慢慢攒起来吧！','点右边的门，进宠物商店吧！','点左边的门，回家啦！','天亮啦，早上好！','天黑啦！看，萤火虫来点灯啦！','今天已经许过愿啦，明天再来吧！','送你二十个金币！','送你一份食材！','雾散啦！点一下桥，去岛外看看吧！','找到绿树叶啦！和他打个招呼吧！','这里可以选择题目难度，打开或关闭声音。','最近完成的十道题。','点门才能进屋哦。点宝箱答题，点地图去探险吧！','给你准备了一份小礼物，打开看看吧。','明天还有礼物。','每天来玩，做算术，玩小游戏，都能得到金币！',...['store','elf','library','captain','mermaid'].map(k=>closedForNight(k,true))])
  add('小岛探索',['找到宝箱啦，打开看看吧！','点一点星光蝶！','跟着星光蝶去找宝藏吧！','传说这个灯塔联络着外星人哦。','啊，我才不是什么外星人！'],'小岛主','surprised')
  add('出发确认',['upstairs','mist','mermaid','resetReef','math','fishing','dig','play','startLevel','pray'].map(k=>confirmation({blessing:{}},k,'1','pool')[2]))
  add('出发确认',['要睡到天亮吗？','要再挖一次吗？','要请狐狸帮忙，多收一个果实吗？','要收下这块地的蔬菜吗？','要帮这块地答题吗？答对了，就能提前一小时！'])
  add('宝箱与钓鱼',['这个不对，再看看另外两个吧。','再试一次，你可以的。','答对啦，继续加油！','哎呀，小鱼游走啦！','答对啦！得到一条小鱼。','今天已经钓了五次鱼，明天再来吧！','找一找，哪条小鱼是答案？'])
  for(let i=1;i<=20;i++)add('数一数',[String(i)])
  for(const i of [3,4,5,10])add('宝箱与钓鱼',['答对啦！得到'+i+'个金币。'],'岛屿向导','happy')
  add('菜园与厨房',['饭做好啦！已经帮你收好啦！',gardenTip,noCropQuiz,cookingLine,'答对啦！快去收菜吧！','答对啦！这块地提前一小时啦！','浇好水啦，两小时后成熟！','已经成熟啦，去收菜吧！','今天的苹果都摘完啦，明天再来吧！','今天的木头都捡完啦，明天再来吧！','摘到一个苹果！','捡到一根木头！','给种子浇点水吧。','收获啦，可以去喂伙伴了。','点一下伙伴，它会帮你给所有种子浇水哦。','点蔬菜收获。选一块空地，种下种子，再给它浇水。','胡萝卜，草莓，玉米，你想种哪一个？','这是你的食材篮。点一点，听听它叫什么吧！','选一道菜，做给小伙伴吃吧！','去沙滩，挖点食材吧！','去菜园，摘点果子和蔬菜吧！','食材齐啦，点锅做饭吧！','开始做饭啦！你可以先出去玩，做好了会帮你收好。','饭做好啦！点一点，喂给伙伴吧！'])
  add('宠物伙伴',[touchLine,sadLine,skillSpeech,'选一个玩具，陪伙伴玩一玩吧！','玩具箱还空着呢。可以去宠物商店买玩具哦！','试试不同的衣服吧。喜欢的衣服，可以去商店买。','伙伴饿啦，回家喂点好吃的吧！','每用一次本领，会用掉二十点饱食度。饿了记得喂它哦！','你想叫它什么名字呢？','家里可以住五只伙伴。点一下，就能换伙伴啦！','点喜欢的伙伴，带它回家吧。'])
  add('宠物伙伴',['最喜欢这个啦！','真好吃！'],'小伙伴','happy')
  for(const [id,a] of Object.entries(animals)){
    add('宠物伙伴',mealsByPet[id],petRoles[id],'happy')
    add('宠物伙伴',['你好呀，'+a.name,a.name+'最爱吃'+names[a.fav]+'。点食物，喂给它吧。'])
    if(a.price)add('宠物伙伴',['我是'+a.species+a.name+'！花'+a.price+'个金币，带我回家吗？'],petRoles[id],'happy')
  }
  add('商店',['欢迎光临！点机器人，看看有什么好东西吧！','欢迎光临！看看罐头、玩具和宠物服饰吧！','换到金币啦！','这是你的宝藏。点一点，听听它的名字吧！','要换成金币吗？','找到宝藏啦！'],'店员')
  for(const [id,n] of Object.entries(cost))add('商店',['要花'+n+'个金币，买'+names[id]+'吗？','买到'+names[id]+'啦。'],'店员')
  add('船坞',['准备好了吗？一起出海吧！','要用十万枚金币，买下这艘海盗船吗？','小船长，你好呀！这艘海盗船要十万枚金币，慢慢攒吧！','海盗船是你的啦！带上伙伴，出海兜兜风吧！','欢迎回来，小船长！'],'海盗爷爷')
  add('海底世界',[reefGuides,...reefs.map(n=>'要去'+n+'解谜吗？'),'欢迎来到海底世界！点一下喜欢的地方，来解开谜题吧！','返回海底地图，选一个喜欢的地方吧！','试试发光的地方吧！','真棒，谜题解开啦！','三个谜题都解开啦！你真是个小小探险家！'],'美人鱼')
  add('森林',['欢迎来到精灵王国！带上伙伴，去找三颗小星星吧！','来到岛外世界啦！走一走，找齐三颗小星星吧！','快点冒出来的蘑菇吧！','今天已经玩了两次，明天再来采蘑菇吧！','要在这里采蘑菇吗？快点冒头的小蘑菇吧！','集齐十张蘑菇邀请券，就能找绿树叶换邀请函啦！','要用十张蘑菇邀请券，换一封精灵王国邀请函吗？','邀请函收好啦！点楼梯，去精灵王国吧！','邀请函收好啦！二十级就能去精灵王国啦！','六关都通过啦！送你一张蘑菇邀请券！','真棒！下一关，继续采蘑菇吧！','时间到啦，再试一次吧！','多了五秒，快采蘑菇吧！'],'绿树叶')
  add('沙滩与泳池',['要玩泳池消消乐吗？','三个沙坑都挖完啦！伙伴又找到一枚，一共两枚贝壳！',...shoreLines])
  for(const id of [...Object.keys(treasureValues),'clam','crab','moonShell','razor','kingRazor','octopus'])add('沙滩与泳池',['挖到'+names[id]+'啦！'],'小岛主','happy')
  add('物品名称',Object.values(names).filter(n=>n!=='不穿').map(n=>n+'。'))
  for(let a=0;a<=10;a++)for(let b=0;b<=10;b++){
    if(a+b<=10)add('10 以内加法',[readQuestion({a,b,op:'+'})])
    if(a>=b)add('10 以内减法',[readQuestion({a,b,op:'-'})])
  }
  for(const game of series)add(game.name,[
    ...game.levels.flatMap(level=>game.rules(level).map(step=>step.text)),
    ...game.levels.map(level=>level.opening).filter(Boolean),...(game.lines||[])
  ],game.speaker)
  add('宝物竞拍',[
    ...auctionLevels.map(auctionOpening),
    ...auctionLevels.flatMap(r=>auctionRules(r).map(step=>step.text))
  ])
  add('找狐狸',[
    ...foxLevels.map((_,j)=>foxOpening(j)),
    ...foxLevels.flatMap(r=>foxRules(r).map(step=>step.text)),
    '狐狸溜走了，看看它是怎么躲的吧！','看看，狐狸只能在哪个洞？',
    '有脚印的洞，狐狸都有可能藏在那里。'
  ])
  add('三坛分果汁',[
    ...juiceLevels.map((_,j)=>juiceOpening(j)),
    ...juiceLevels.flatMap(r=>juiceRules(r).map(step=>step.text)),
    '再点中间的小坛子。','点一个坛子接果汁。','果汁分好啦！','次数用完啦，退一步再试试。'
  ])
  add('狼羊菜过河',[
    ...riverLevels.map(r=>r.opening),
    ...riverLevels.flatMap(r=>riverRules(r).steps.map(step=>step.text)),
    '点空船返回，回左岸接下一位吧！','如果空船回去，谁会有危险？','到了小岛。可以留在这里，也可以继续带走。',
    '点岸上的伙伴或食物，让它上船。','要空船回去，还是带点什么？','点草地上的小羊，再点开船。',
    '送完一个，可以空船回来吗？','如果谁都不带，岸上的伙伴安全吗？','想想看，谁需要跟船一起回去？',
    '先算一下，靠岸后小岛上一共会有几件？','你离开后，谁和谁不能留在一起？',
    '座位不够啦，点船上的乘客让它先下来。','小岛放不下啦，靠岸时最多只能有两件。',
    '趟数用完了。回到还来得及的那一步吧！','全都安全到达，最后一关也过啦！',
    ...Object.values(riverNames).map(name=>name+'上船啦！点开船出发吧！')
  ])
  for(const {shores,dangers} of riverLevels)for(const shore of shores){
    add('狼羊菜过河',dangers.map(([a,b])=>'你一走，'+shore+'的'+riverNames[a]+'就会吃'+riverNames[b]+'！'))
  }
  add('天平找轻珠',[
    ...pearlLevels.flatMap(r=>pearlRules(r).map(step=>step.text)),
    '先称一称，看看两边一样重吗？','找对啦！拿到金星了！','找对啦！再试试能不能少称几次。',
    '再点一颗。点已选的珠子可以取消。','它偏轻还是偏重？','它们偏轻还是偏重？',
    '两边一样重，轻珠会上盘吗？','哪边的珠子让盘子升高了？','先安排称法，能分清所有藏法再看结果。',
    '左盘升高，除了左边偏轻，还有什么可能？',
    '平衡。下一次，你想比哪几颗？','左边高。下一次，你想比哪几颗？','右边高。下一次，你想比哪几颗？',
    '第一称，每盘至少放两颗。','第一称，桌上不能只留一颗。','接下来，你想比哪几颗？',
    '拖到加号上添加，拖到珠子上替换。',
    '一次只能替换一颗珠子。','空位不够，试试少放几颗。','还有不止一种可能，再称一称吧。',
    '还不能分清所有藏法，换个摆法接着排。','可以继续放，或记下这次摆法。',
    '天平平衡，也可能是两边各放了一颗轻珠。','想一想，左右两盘和没上秤的珠子，能分成差不多的三份吗？',
    '想想你的答案，和每次称量的结果都相符吗？','哪些藏法到现在都给出相同的结果？'
  ])
  for(const clue of ['平衡。','左边高。','右边高。','方案通过！看记录，']){
    add('天平找轻珠',[clue+'想好了就点那颗珠子。',clue+'想好了就点出两颗珠子。'])
  }
  for(const rules of shellLevels)add('拿贝壳',[openingLine(rules),shellRule(rules),...shellRules(rules).map(step=>step.text)])
  add('拿贝壳',['换个先拿的人，结果会变吗？','假如你先拿，能给伙伴留下哪些数量？','让伙伴先拿。它怎么拿，你都有赢法。','你先拿有赢法，想想第一步拿几个。','现在的贝壳，你能一次拿完吗？','能不能只留一个给伙伴？','试着倒推，剩几个时谁先拿谁就难赢？','三十关都赢啦！','伙伴拿到了最后一个，你赢啦！','你拿到了最后一个，你赢啦！','你拿到了最后一个，这次是伙伴赢。','伙伴拿到了最后一个。再试试吧！','轮到你啦。'])
  for(const {count,options,loseLast} of shellLevels){
    const win=[[]]
    for(let n=1;n<=count;n++){
      const moves=options.filter(k=>k===n?!loseLast:k<n&&!win[n-k].length)
      win.push(moves)
      const take=moves[0],keep=n-take
      if(n<count)add('拿贝壳',['还剩'+n+'个，轮到你啦。'])
      add('拿贝壳',['回到这一步，还剩'+n+'个。'])
      if(take)add('贝壳提示',['回想一下，剩 '+n+' 个时还可以怎么拿？','剩 '+n+' 个时，拿 '+take+' 个，'+(keep?'留 '+keep+' 个给伙伴。':'就拿完啦！')])
    }
  }
  add('小岛探索',['哇，星光蝶！点一点它，跟着它去找宝藏吧！','十级，海底世界。二十级，精灵王国。三十级，岛外世界。',greetings.slice(0,8)])
  add('森林',greetings.slice(8),'绿树叶','happy')
  add('宠物伙伴',['你好呀，小伙伴！',...Object.values(animals).map(a=>'伙伴最爱吃'+names[a.fav]+'。点食物，喂给它吧。')])
  // 37 is the largest possible award after switching between 5, 10 and 15 daily prizes.
  for(let n=1;n<=37;n++)add('宝箱与钓鱼',['答对啦！得到'+n+'个金币。'],'岛屿向导','happy')
  // Questions beyond ten are spoken in two prosodic groups, never digit by digit.
  for(let n=0;n<=100;n++){
    const start=readQuestion({a:n,b:0,op:'+'}).split('加上')[0]
    add('大数读法',[start])
    for(const op of ['+','-'])add('大数问句',[readQuestion({a:0,b:n,op}).slice(1)])
  }
  add('森林',['白天再找绿树叶，换邀请函吧！'])
  return [...lines.values()]
}

const shoreLines=[
  "点两个一样的图案，把它们连起来吧！",
  "连线不能穿过图案，最多可以拐两个弯。",
  "这两个连不上，换一对试试吧！",
  "看看这两个亮晶晶的图案！",
  "换个位置，再试试看！",
  "真棒，过关啦！",
  "三十关全都通过啦！你真厉害！",
  "今天的免费提示用过啦。要花五十个金币，请伙伴帮忙吗？",
  "今天的免费提示用过啦。还需要五十个金币哦。",
  "找一找，哪个沙坑在冒小泡泡？点它，挖五到八下吧！",
  "再挖一下！",
  "继续挖这个沙坑吧！",
  "这次没挖到，没关系！",
  "找一找，哪里在冒泡泡？",
  "三个沙坑都挖完啦！送你一枚贝壳！",
  "选一关，和伙伴一起玩吧！"
]
