'use strict';
const positions=['PG','SG','SF','PF','C'];
function roster(data){
  return data.seasons.map(([id,year,team,games,pos,pts,reb,ast,stl,blk,min,three,ts,rank],i)=>({
    id,year,team,games,pos,pts,reb,ast,stl,blk,min,three,ts,rank,i,name:data.names[id],
    cost:5+Math.round(25*(rank/100)**5),rating:Math.round(40+.6*rank)
  }));
}
function optimize(pool,locked,cap){
  const ids=new Set(locked.filter(Boolean).map(p=>p.id));
  const lists=positions.map((pos,i)=>{
    if(locked[i])return [locked[i]];
    const buckets=new Map();
    for(const p of pool){
      if(p.pos!==pos||ids.has(p.id))continue;
      if(!buckets.has(p.cost))buckets.set(p.cost,new Map());
      const b=buckets.get(p.cost);
      if(!b.has(p.id)||b.get(p.id).rank<p.rank)b.set(p.id,p);
    }
    // Another four positions can exclude at most four better players.
    return [...buckets.values()].flatMap(b=>[...b.values()].sort((a,b)=>b.rank-a.rank).slice(0,5));
  });
  // Relax uniqueness for an upper bound, then branch only on repeated identities.
  function solve(excluded){
    let states=new Map([[0,{score:0,picks:[]}]]);
    for(const [i,list] of lists.entries()){
      const next=new Map(),best=new Map();
      for(const p of list)if(!excluded.has(i+':'+p.id)&&(!best.has(p.cost)||best.get(p.cost).rank<p.rank))best.set(p.cost,p);
      for(const [spent,state] of states)for(const p of best.values()){
        const cost=spent+p.cost,score=state.score+p.rank;
        if(cost<=cap&&(!next.has(cost)||score>next.get(cost).score))
          next.set(cost,{score,picks:[...state.picks,p]});
      }
      states=next;
    }
    const result=[...states].sort((a,b)=>b[1].score-a[1].score||a[0]-b[0])[0]?.[1];
    if(!result)return null;
    const seen=new Map();
    for(const [i,p] of result.picks.entries()){
      if(seen.has(p.id)){
        const pair=[seen.get(p.id),i].map(j=>solve(new Set([...excluded,j+':'+p.id])));
        return pair.filter(Boolean).sort((a,b)=>b.score-a.score)[0]||null;
      }
      seen.set(p.id,i);
    }
    return result;
  }
  return solve(new Set())?.picks||null;
}
function fitScore(five){
  const sum=k=>five.reduce((a,p)=>a+(p[k]||0),0);
  const parts=[['Creation','ast',23],['Rebounding','reb',34],['Steals','stl',6],['Rim protection','blk',4],['Shooting','ts',285]];
  const scores=parts.map(([label,k,target])=>[label,Math.min(100,Math.round(100*sum(k)/target))]);
  const fit=scores.reduce((a,x)=>a+x[1],0)/5;
  const talent=sum('rank')/5;
  return {scores,fit,talent,elo:Math.round(1500+(talent-84)*11+(fit-80)*4)};
}
function odds(model,home,away){
  return 1/(1+Math.exp(-model.b-model.w*(home-away)/100));
}
function simulate(model,elo,seed){
  function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  const opponents=model.teams.filter(t=>t[0]===2015);
  const games=Array.from({length:82},(_,i)=>{
    const [year,team,rating]=opponents[Math.floor(rand()*opponents.length)];
    const home=i%2===0;
    const p=home?odds(model,elo,rating):1-odds(model,rating,elo);
    return {team,home,p,win:rand()<p};
  });
  const trials=Array.from({length:1000},()=>games.reduce((n,g)=>n+Number(rand()<g.p),0)).sort((a,b)=>a-b);
  return {games,trials,expected:games.reduce((s,g)=>s+g.p,0)};
}
if(typeof module!=='undefined')module.exports={roster,optimize,fitScore,odds,simulate};
