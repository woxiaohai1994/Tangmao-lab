import {layouts} from '../src/rayGame.js'

// Test-only exhaustive combination search. Unlike in-game advice, which
// knows only public results, this verifies the optimum for this exact deal.
export function proof(r){
  const rows=layouts(r)
  const answer=rows[r.seed%rows.length]
  function find(remaining,p,depth){
    if(remaining.length===1)return []
    if(!depth)return
    for(;p<=4*r.size-depth;p++){
      const next=remaining.filter(row=>row.readings[p]===answer.readings[p])
      if(next.length===remaining.length)continue
      const rest=find(next,p+1,depth-1)
      if(rest)return [p,...rest]
    }
  }
  for(let d=1;d<=4*r.size;d++){
    const path=find(rows,0,d)
    if(path)return path
  }
  throw Error(r.title)
}
