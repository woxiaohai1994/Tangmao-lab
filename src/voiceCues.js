// Offline narration uses a generic address. Player-entered names stay on this device.
export const greetings=[
  '小岛主十级啦！可以去找美人鱼，探险海底世界了！',
  '小岛主二十级啦！带上邀请函，去树屋二楼找传送门吧！',
  '小岛主三十级啦！雾散啦，可以过桥去岛外玩了！',
  '小岛主升级啦！','小岛主长到十级，就能跟我去海底啦！',
  '小岛主长到三十级，雾就会散去啦！','小岛主长到二十级，再带上邀请函，就能去精灵王国啦！',
  '喂伙伴，做算术，玩游戏，都能让小岛主升级！',
  '小岛主，欢迎来我的树屋图书馆！','小岛主，欢迎来我家！','小岛主，和你一起看书真开心！',
  '嗨，小岛主！我是绿树叶！','小岛主，见到你真开心！','你好呀，小岛主！今天也一起玩吧！'
]
export function cueParts(line,has){
  if(has(line))return [line]
  if(mealFallback.has(line))return [mealFallback.get(line)]
  const lead='找一找，哪条小鱼是答案？'
  if(line.startsWith(lead)&&line!==lead)return [lead,...cueParts(line.slice(lead.length),has)]
  const math=line.match(/^([零一二三四五六七八九十百]+)((?:加上|减去)[零一二三四五六七八九十百]+，等于几？)$/)
  if(math)return math.slice(1)
  for(const fixed of greetings){
    const [start,end]=fixed.split('小岛主')
    if(line.startsWith(start)&&line.endsWith(end)&&line.length>start.length+end.length)return [fixed]
  }
  if(line.startsWith('你好呀，'))return ['你好呀，小伙伴！']
  if(line.includes('最爱吃')&&line.endsWith('点食物，喂给它吧。'))return ['伙伴'+line.slice(line.lastIndexOf('最爱吃'))]
  return [line]
}

// Each companion gets an independent cue. Older packs still have the shared pair.
export const mealsByPet={
  dog:['汪，真好吃！','汪汪！最喜欢这个啦！'],
  cat:['喵，真好吃。','喵，这个我最喜欢啦！'],
  bunny:['唔，甜甜的！','这是我最爱吃的呀！'],
  fox:['嘿嘿，好香呀！','猜对了，我最喜欢这个！'],
  parrot:['好吃，好吃！','最喜欢，最喜欢！'],
  penguin:['啊呜，好吃！','这个呀，是我的最爱！']
}
export const mealFallback=new Map(Object.values(mealsByPet).flatMap(([normal,favorite])=>
  [[normal,'真好吃！'],[favorite,'最喜欢这个啦！']]))
