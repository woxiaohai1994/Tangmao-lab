// A · 活泼伙伴. Keep a single speaker across prompts, wins and retries.
export const guideVoice='multi_female_xiaoxue_v3_uranus_bigtts'
const win='你拿到了最后一个，你赢啦！'
const retry='伙伴拿到了最后一个。再试试吧！'

export function guideDelivery(source){
  const pitch=0
  const voice=guideVoice
  if(source===retry||/没关系|再试一次|再试试看|这个不对|小鱼游走|这两个连不上|这次是伙伴赢|金币还不够|伙伴饿啦|伙伴想你啦|已经休息啦|明天再来|免费提示用过啦/.test(source)){
    return {voice,pitch,speed:.93,emotion:'neutral',
      text:source===retry?'哎呀，就差一点点。我们换个拿法，再试试吧？':source}
  }
  if(/^(答对啦|三颗小星星都找到了|找到小星星啦|真棒，过关啦|三十关全都通过啦|三个沙坑都挖完啦|三十关都赢啦|小岛主升级啦)|你赢啦！$/.test(source)){
    return {voice,pitch,speed:1.05,emotion:'happy',
      text:source===win?'哇！最后一个贝壳被你拿到啦！你赢喽！':source}
  }
  return {text:source,voice,pitch,speed:1,emotion:'happy'}
}
