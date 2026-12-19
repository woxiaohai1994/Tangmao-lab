export const range=n=>Array.from({length:n},(_,j)=>j)
export const sentences=(...lines)=>lines.filter(Boolean).map(text=>({text}))
export function grid(rows){
  const w=rows[0].length,h=rows.length,all=range(w*h)
  const x=j=>j%w,y=j=>Math.floor(j/w)
  const distance=(j,k)=>Math.abs(x(j)-x(k))+Math.abs(y(j)-y(k))
  const near=all.map(j=>all.filter(k=>distance(j,k)===1))
  const lines=[...range(h).map(i=>all.filter(j=>y(j)===i)),...range(w).map(i=>all.filter(j=>x(j)===i))]
  return {w,h,all,x,y,near,lines}
}
export function zoomable(game){
  const act=game.act
  return Object.assign(game,{zoom:0,act(a,j){
    if(a!=='boardZoom')return act.call(this,a,j)
    this.zoom=(this.zoom+1)%3
    return true
  }})
}
// A witness supplies a hint and a bound. It is never used to judge a player's answer.
export function toggleRound(r,valid,complete){
  const history=[],on=new Set()
  function flip(j){if(!on.delete(j))on.add(j)}
  return {r,history,on,optimal:r.solution.length,
    get won(){return complete(on)},
    act(a,j){
      if(a!=='tileTap'||!r.all.includes(j)||this.won)return false
      if(!on.has(j)){
        const issue=valid(on,j)
        if(issue)return issue
      }
      history.push(j);flip(j);return true
    },
    undo(){if(history.length)flip(history.pop())},
    guide(){
      const extra=[...on].find(j=>!r.solution.includes(j))
      return [['tileTap',extra??r.solution.find(j=>!on.has(j))]]
    }}
}
