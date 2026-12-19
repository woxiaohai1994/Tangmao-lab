// A missing entry means never played. Zero can be a valid win in a sharing game.
export const resultOf=row=>row?.points??row?.moves

export const cleared=row=>!!resultOf(row)||row?.cleared===true

export function logicRecords(state,id,save){
  const rows=Array.isArray(state.logic?.[id])?state.logic[id]:[]
  const status=j=>!rows[j]?'new':!cleared(rows[j])?'tried':resultOf(rows[j])===rows[j].best?'perfect':'passed'
  function remember(j,result,improves){
    if(rows[j]&&!improves)return
    rows[j]=result
    state.logic={...state.logic,[id]:rows}
    save()
  }
  function record(j,moves,best,won){
    if(!moves)return
    const last=rows[j]?.moves
    remember(j,{moves:won?moves:0,best},won&&(!last||moves<last))
  }
  function recordPoints(j,points,best,won){
    const result={points:won?points:0,best}
    if(won&&!points)result.cleared=true
    remember(j,result,won&&(!cleared(rows[j])||points>rows[j].points))
  }
  return {rows,status,record,recordPoints}
}
