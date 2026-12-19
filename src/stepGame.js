// For small unit-cost boards, walk backwards once from the target.
// predecessors(state) supplies a prior state and the forward input to undo it.
export function routesTo(goal,predecessors){
  const paths=new Map([[goal,{distance:0}]]),queue=[goal]
  for(const next of queue){
    for(const [state,input] of predecessors(next)){
      if(paths.has(state))continue
      paths.set(state,{distance:paths.get(next).distance+1,input})
      queue.push(state)
    }
  }
  return paths
}

export function steps(r,paths){
  const history=[]
  const optimal=paths.get(r.start).distance,limit=r.slack===undefined?0:optimal+r.slack
  return {
    r,history,optimal,limit,selected:null,
    get state(){return history.at(-1)??r.start},
    get pending(){return this.selected!==null},
    get won(){return this.state===r.goal},
    get failed(){return !this.won&&(!!limit&&history.length>=limit||!paths.has(this.state))},
    get late(){return !!limit&&paths.get(this.state)?.distance+history.length>limit},
    commit(state){history.push(state);this.selected=null;return true},
    undo(){if(this.pending)this.selected=null;else history.pop()},
    back(){
      this.selected=null
      while(history.length&&(this.failed||this.late))history.pop()
    },
    guide(){return paths.get(this.state)?.input}
  }
}
