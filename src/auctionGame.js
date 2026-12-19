export const auctionGroups=['看牌比大小','留好大牌','猜猜伙伴','神秘宝物']
// Each row fixes both orders before the first bid. Both hands and the
// treasure values are permutations of 1..n. Replaying keeps the same deal.
export const auctionLevels=[
  ['比一比','312','231'],['先小后大','123','231'],['留一张','2143','1324'],['攒起来','3412','4321'],
  ['看这一轮','231','123'],['等一等','1342','2413'],['大宝石','41523','32451'],['六件宝','235164','354162'],
  ['翻开看','132','123'],['还剩谁','3142','2143'],['小牌妙用','24351','31542'],['猜最后','462153','354261'],
  ['藏起来','2431','1342'],['再想一步','35124','45132'],['七色宝石','2571463','3562471'],['藏宝海湾','36172845','35281764']
].map(([title,prizes,bids],j)=>({
  title,prizes:[...prizes].map(Number),bids:[...bids].map(Number),size:bids.length,
  showAll:j<4,showBid:j<8,showPrizes:j<12
}))

export function auctionRules({size,showAll,showBid,showPrizes}){
  return [
    {text:`你和伙伴各有1到${size}的牌，每张只能用一次。`,target:'hand'},
    {text:'点一张牌，谁的数字大，谁就拿走宝石上的分。',target:'table'},
    {text:showAll?'看顶部，蓝宝石旁是分数，橙色的是伙伴的牌。':showBid?'所有宝石都看得见，伙伴只亮出这一轮的牌。':
      showPrizes?'宝石都看得见，伙伴的牌等你出完才翻开。':'宝石从1分到'+size+'分各一颗。每轮亮一颗，出牌后才看伙伴的牌。',target:'track'},
    {text:'一样大就把分留到下一轮，最后一轮一样大就平分。'},
    {text:`一共${size}轮，总分比伙伴高就赢。`,target:'count'},
    {text:'重玩时顺序不变。',inline:true}
  ]
}
export function auctionOpening(r){
  return r.showBid?`这颗宝石值${r.prizes[0]}分，伙伴出了${r.bids[0]}，你出几？`:
    `这颗宝石值${r.prizes[0]}分，猜猜伙伴会出几？`
}

function settle(r,j,carry,card){
  const pot=r.prizes[j]+carry,other=r.bids[j]
  const tied=card===other,split=tied&&j===r.size-1
  const next=tied&&!split?pot:0
  const gain=card>other?pot:split?pot/2:0
  return {card,other,pot,gain,paid:pot-next-gain,carry:next}
}

export function auctionRound(level){
  const rules=auctionLevels[level],{size,bids,prizes}=rules
  const cards=Array.from({length:size},(_,j)=>j+1)
  const history=[],memo=new Map()
  const hand=j=>{
    const used=history.slice(0,j).map(turn=>turn.card)
    return cards.filter(n=>!used.includes(n))
  }
  // Only the benchmark and post-game rewind may inspect a sealed deal.
  // Memoize by remaining cards and unclaimed pot. Past points are sunk.
  function best(left,carry){
    if(!left.length)return {points:0}
    const key=left.join('')+':'+carry
    if(memo.has(key))return memo.get(key)
    let result={points:-1}
    for(const card of left){
      const turn=settle(rules,size-left.length,carry,card)
      const points=turn.gain+best(left.filter(n=>n!==card),turn.carry).points
      if(points>result.points)result={points,card}
    }
    memo.set(key,result)
    return result
  }
  const total=prizes.reduce((a,b)=>a+b,0)
  return {
    rules,history,cards,optimal:best(cards,0).points,
    get done(){return history.length===size},
    get points(){return history.at(-1)?.points??0},
    get rival(){return history.at(-1)?.rival??0},
    get won(){return this.done&&this.points>this.rival},
    bid(card){
      if(!hand(history.length).includes(card))return false
      const turn=settle(rules,history.length,history.at(-1)?.carry??0,card)
      history.push({...turn,points:this.points+turn.gain,rival:this.rival+turn.paid})
      return true
    },
    undo(count=1){history.splice(Math.max(0,history.length-count))},
    rewind(){
      if(!this.done||this.won)return 0
      for(let j=size-1;j>=0;j--){
        const prev=history[j-1]
        if((prev?.points??0)+best(hand(j),prev?.carry??0).points>total/2)return size-j
      }
    },
    hint(){
      if(this.done)return
      const j=history.length,left=hand(j),carry=history.at(-1)?.carry??0
      if(rules.showAll)return best(left,carry).card
      // Rank this pot among the unclaimed values, using public information only.
      const pot=prizes[j]+carry
      const smaller=cards.filter(n=>!prizes.slice(0,j+1).includes(n)&&n<pot).length
      const target=left[smaller]
      if(!rules.showBid)return target
      const win=left.find(n=>n>bids[j])
      if(win&&win<=target)return win
      return left.includes(bids[j])&&bids[j]<=target?bids[j]:left[0]
    }
  }
}
