'use strict';
const $=id=>document.getElementById(id);
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const tabs=['Lineup','Compare','Explorer','Matchup','Season','Method'];
let all,model,five,duel,page=0,cap=150,era='All',locks=new Set(),seed=82,home,away,term='',pos='Any',sort='rank',minimum=40;
const pct=x=>(x*100).toFixed(1)+'%';
const year=p=>(p.year-1)+'–'+String(p.year).slice(-2);
const byName=(name,y)=>all.find(p=>p.name===name&&p.year===y);
const metrics=pairs=>'<div class="metrics">'+pairs.map(([label,value])=>'<article><span>'+label+'</span><b>'+value+'</b></article>').join('')+'</div>';
const bar=(x,color='var(--teal)')=>'<div class="bar"><i style="width:'+Math.min(100,x)+'%;background:'+color+'"></i></div>';
const options=(values,value)=>values.map(v=>'<option '+(v==value?'selected':'')+'>'+esc(v)+'</option>').join('');
const select=(id,values,value)=>'<select aria-label="'+id+'" id="'+id+'">'+options(values,value)+'</select>';
const eras=['All',1970,1980,1990,2000,2010,2020];
const inEra=p=>era==='All'||Math.floor(p.year/10)*10===+era;
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const matches=(p,q)=>normalize(p.name+' '+p.team+' '+p.year).includes(normalize(q));
function title(k,t,desc,actions=''){
  return '<div class="row"><div><small>'+k+'</small><h1>'+t+'</h1><p>'+desc+'</p></div><div class="actions">'+actions+'</div></div>';
}
function render(){
  if ($('app').dataset.page !== String(page)) {
    $('app').dataset.page=page;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      $('app').animate([{opacity:.6,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:180,easing:'ease-out'});
    }
  }
  $('nav').innerHTML=tabs.map((t,i)=>'<button aria-current="'+(i===page?"page":"false")+'" class="'+(i===page?'active':'')+'" data-page="'+i+'">'+t+'</button>').join('');
  $('nav').querySelectorAll('button').forEach(b=>b.onclick=()=>{page=+b.dataset.page;render();$("nav").children[page].focus({preventScroll:true})});
  [lineup,compare,explore,matchup,season,method][page]();
}
function pick(slot,choose){
  $('prompt').textContent=slot?'Choose a '+slot:'Choose a player season';
  const pool=all.filter(p=>!slot||p.pos===slot&&inEra(p)&&!five.some(f=>f.pos!==slot&&f.id===p.id));
  $('search').value='';
  function update(){
    const results=pool.filter(p=>matches(p,$('search').value)).slice(0,80);
    $('choices').innerHTML=results.map(p=>'<button class="choice" data-i="'+p.i+'"><div>'+esc(p.name)+'<br><span>'+p.pos+' · '+p.team+' · '+year(p)+' · '+p.pts+' PPG</span></div><b>'+p.cost+' cr</b></button>').join('')||'No matching player seasons.';
    $('choices').querySelectorAll('button').forEach(b=>b.onclick=()=>{choose(all.find(p=>p.i===+b.dataset.i));$('picker').close();render()});
  }
  $('search').oninput=update;update();$('picker').showModal();$('search').focus();
}
$('close').onclick=()=>$('picker').close();
function lineup(){
  const fit=fitScore(five),cost=five.reduce((s,p)=>s+p.cost,0);
  const coords=[[50,79],[19,54],[81,54],[31,24],[69,24]];
  $('app').innerHTML=title('01 / ROSTER BUILDER','Starting five','Pick a player on the court. Lock your favorites, then let the optimizer fill the gaps.','<button id="initial">Reset</button><button class="cta" id="sim">Simulate season →</button>')+
  metrics([['Team rating',Math.round(five.reduce((v,p)=>v+p.rating,0)/5)+' / 100'],['Role coverage',Math.round(fit.fit)+'%'],['Combined PPG',five.reduce((v,p)=>v+p.pts,0).toFixed(1)],['Budget used','<span style="font-size:inherit;color:'+(cost>cap?'var(--orange)':'inherit')+'">'+cost+' / <i id="den">'+cap+'</i></span>']])+
  '<div class="grid"><div id="court"><svg preserveAspectRatio="none" viewBox="0 0 560 460" fill="none" aria-hidden="true" stroke="#fff4dc" stroke-width="2.2"><rect x="198" y="17" width="164" height="172" fill="#bd4d26" stroke="none"/><circle cx="280" cy="189" r="56" fill="#bd4d26" stroke="none"/><path d="M215 443a65 65 0 0 1 130 0Z" fill="#213249" stroke="none"/><rect x="17" y="17" width="526" height="426"/><path d="M198 17v172h164V17M218 17v172h124V17M55 17v90a226 226 0 0 0 450 0V17M248 54h64M280 54v10M215 443a65 65 0 0 1 130 0M235 74a45 45 0 0 0 90 0"/><circle cx="280" cy="189" r="56"/><circle cx="280" cy="74" r="10" stroke="#172536" stroke-width="4"/></svg>'+
  five.map((p,i)=>'<button class="player" aria-label="Change '+p.pos+', '+esc(p.name)+', rating '+p.rating+'" data-slot="'+i+'" style="left:'+coords[i][0]+'%;top:'+coords[i][1]+'%"><strong><svg viewBox="0 0 76 76" aria-hidden="true"><path d="M28 3Q38 17 48 3L58 6Q54 26 64 29V72H12V29Q22 26 18 6Z" fill="#fffcf4" stroke="#172536" stroke-width="2"/><path d="M24 5Q38 25 52 5M13 65H63" fill="none" stroke="#d4471d" stroke-width="3"/></svg>'+p.rating+'</strong><span>'+esc(p.name)+'<em>'+p.pos+' · '+p.team+' '+p.year+'</em></span></button>').join('')+
  '</div><article><div class="row"><h2>Salary cap</h2><b id="budget">'+cap+' credits</b></div><input id="cap" aria-label="Budget" type="range" min="25" max="150" value="'+cap+'"><div class="row"><label>Draft decade &nbsp;'+select('era',eras,era)+'</label><button class="cta" id="opt">Optimize five</button></div><p id="note" role="status"></p>'+
  five.map((p,i)=>'<div class="line"><small>'+p.pos+'</small><button data-slot="'+i+'" class="name">'+esc(p.name)+'<br><span>'+p.team+' · '+year(p)+' · '+p.games+' games</span></button><b>'+p.cost+' cr</b><button class="'+(locks.has(i)?'locked':'')+'" aria-pressed="'+locks.has(i)+'" aria-label="Lock '+esc(p.name)+'" data-lock="'+i+'">'+(locks.has(i)?'Unlock':'Lock')+'</button></div>').join('')+
  '</article></div><article class="space"><div class="row"><h2>Lineup fit</h2><span class="muted">Coverage of five statistical targets</span></div><div class="fit">'+fit.scores.map(([k,v])=>'<div><div class="row">'+k+'<b>'+v+'%</b></div>'+bar(v)+'</div>').join('')+'</div></article>';
  document.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>{const i=+b.dataset.slot;pick(positions[i],p=>{five[i]=p;locks.add(i)})});
  document.querySelectorAll('[data-lock]').forEach(b=>b.onclick=()=>{const i=+b.dataset.lock;locks.has(i)?locks.delete(i):locks.add(i);lineup();document.querySelectorAll("[data-lock]")[i].focus({preventScroll:true})});
  $('cap').oninput=e=>{cap=+e.target.value;$('den').textContent=cap;$('budget').textContent=cap+' credits';$('den').parentNode.style.color=cap<cost?'var(--orange)':'inherit';advice()};
  function advice(){if(cost>cap)$('note').textContent='Over cap by '+(cost-cap)+' credits. Unlock players or optimize.';else $('note').textContent='Credits set the draft budget. They don’t represent salaries.'}
  advice();$('era').onchange=e=>{era=e.target.value;$('note').textContent='New picks use this decade. Locked players stay.'};
  $('opt').onclick=()=>{const result=optimize(all.filter(inEra),five.map((p,i)=>locks.has(i)?p:null),cap);if(result){five=result;lineup()}else $('note').textContent='Raise the cap or unlock a player to fit five under budget.'};
  $('initial').onclick=()=>{reset();lineup()};$('sim').onclick=()=>{page=4;render()};
}
const fields=[['pts','Points',40],['reb','Rebounds',22],['ast','Assists',15],['stl','Steals',4],['blk','Blocks',6],['ts','True shooting %',100],['rank','Season percentile',100]];
function compare(){
  $('app').innerHTML=title('02 / HEAD TO HEAD','Compare eras','Choose two players and compare their per-game stats and season rankings.','<button id="swap">Swap sides ⇄</button>')+
    '<div class="duo">'+duel.map((p,i)=>'<article><div class="row"><small class="'+(i?'orange':'')+'">'+p.team+' / '+year(p)+' / '+p.pos+'</small><button data-side="'+i+'">Change player</button></div><h2>'+esc(p.name)+'</h2><p>'+p.games+' games · '+p.min+' minutes per game</p><div class="big '+(i?'orange':'')+'">'+p.pts+' PPG</div></article>').join('')+'</div><article class="space compare">'+
    fields.map(([k,label,max])=>'<div class="row"><b>'+ (duel[0][k]??'—')+'</b>'+label+'<b>'+(duel[1][k]??'—')+'</b></div>'+bar(100*duel[0][k]/max)+bar(100*duel[1][k]/max,'var(--orange)')).join('')+'</article>';
  $('swap').onclick=()=>{duel.reverse();compare()};document.querySelectorAll('[data-side]').forEach(b=>b.onclick=()=>pick(null,p=>duel[b.dataset.side]=p));
}
function explore(){
  $('app').innerHTML=title('03 / DATABASE','Player explorer',all.length.toLocaleString('en-US')+' player-team seasons · sorted by your selected metric')+
    '<article class="space"><div class="actions"><input type="search" id="q" aria-label="Search player seasons" placeholder="Player, team, year" value="'+esc(term)+'">'+select('position',['Any',...positions],pos)+'<label>Decade '+select('era',eras,era)+'</label><label>Min games '+select('min',[20,30,40,50,60,70,80],minimum)+'</label><label>Sort '+select('sort',fields.map(f=>f[0]),sort)+'</label></div><p id="count"></p><div class="scroll"><table><thead><tr>'+['Player','Year','Team','Pos','GP','PTS','REB','AST','STL','BLK','TS%','Rank','Compare'].map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody id="list"></tbody></table></div></article>';
  function update(){
    term=$('q').value;pos=$('position').value;minimum=+$('min').value;era=$('era').value;sort=$('sort').value;
    const found=all.filter(p=>p.games>=minimum&&inEra(p)&&(pos==='Any'||pos===p.pos)&&matches(p,term)).sort((a,b)=>b[sort]-a[sort]);
    $('count').textContent='Showing '+Math.min(100,found.length)+' of '+found.length+' results · choose A or B to compare.';
    $('list').innerHTML=found.slice(0,100).map((p,i)=>'<tr>'+[p.name,p.year,p.team,p.pos,p.games,...fields.map(f=>p[f[0]]??'—')].map(v=>'<td>'+esc(v)+'</td>').join('')+'<td><button data-i="'+i+'">A</button> <button data-i="'+i+'">B</button></td></tr>').join('');
    $('list').querySelectorAll('button').forEach(b=>b.onclick=()=>{duel[b.textContent==='A'?0:1]=found[+b.dataset.i];page=1;render()});
  }
  $('q').oninput=update;document.querySelectorAll('select').forEach(el=>el.onchange=update);update();
}
function matchup(){
  const labels=model.teams.map(t=>t[1]+' · '+t[0]);
  const p=odds(model,model.teams[home][2],model.teams[away][2]);
  $('app').innerHTML=title('04 / WIN PROBABILITY','Historical matchup','Select two 2011–15 team seasons. Probabilities use their mean pregame Elo.','<button id="flip">Switch home court ⇄</button>')+
  '<div class="duo">'+[home,away].map((idx,i)=>'<article><div class="row"><small>'+(i?'AWAY':'HOME')+'</small>'+select('side'+i,labels,labels[idx])+'</div><div class="big '+(i?'orange':'')+'">'+pct(i?1-p:p)+'</div>'+bar(100*(i?1-p:p),i?'var(--orange)':'var(--teal)')+'<p>'+model.teams[idx][2]+' mean Elo</p></article>').join('')+'</div>'+
  metrics([['Training games',model.train.toLocaleString()],['Holdout games',model.test.toLocaleString()],['Model accuracy',pct(model.accuracy)],['Home baseline',pct(model.baseline)]])+
  '<article class="space"><h2>How the prediction works</h2><p>Logistic regression learns home advantage and the effect of a 100-point Elo gap. The held-out evaluation uses each game’s actual pregame ratings. This sandbox uses season averages to compare teams across years. It does not forecast current games.</p></article>';
  $('side0').onchange=e=>{home=e.target.selectedIndex;matchup()};$('side1').onchange=e=>{away=e.target.selectedIndex;matchup()};$('flip').onclick=()=>{[home,away]=[away,home];matchup()};
}
function season(){
  const f=fitScore(five),{games,trials,expected}=simulate(model,f.elo,seed);
  const wins=games.filter(g=>g.win).length,counts=Array(83).fill(0);trials.forEach(n=>counts[n]++);
  const low=trials[0],high=trials.at(-1);
  $('app').innerHTML=title('05 / SEASON SIMULATOR','82-game season','41 home · 41 away · random 2014–15 opponents · seed '+seed,'<button id="back">Edit lineup</button><button class="cta" id="roll">New schedule ↻</button>')+
  metrics([['Simulated W–L',wins+'–'+(82-wins)],['Expected wins',expected.toFixed(1)],['Middle 80% of trials',trials[99]+'–'+trials[899]],['Estimated Elo',f.elo]])+
  '<article class="space"><h2>Win distribution</h2><p>1,000 simulations of this schedule · hover for counts</p><div class="hist">'+counts.slice(low,high+1).map((n,i)=>'<div title="'+(i+low)+' wins · '+n+' trials" style="height:'+100*n/Math.max(...counts)+'%"></div>').join('')+'</div><div class="row axes">'+low+' wins<span>'+high+' wins</span></div></article>'+
  '<article class="space"><h2>One simulated season</h2><p>'+five.map(p=>esc(p.name)).join(' / ')+'</p><div class="games">'+games.map((g,i)=>'<span class="'+(g.win?'win':'')+'" title="Game '+(i+1)+(g.home?' vs ':' at ')+g.team+' · '+pct(g.p)+'">'+(g.win?'W':'L')+' '+g.team+'</span>').join('')+'</div><p>Lineup Elo is a heuristic. This simulation assumes fixed strength and independent games, without injuries or bench effects.</p></article>';
  $('roll').onclick=()=>{seed++;season()};$('back').onclick=()=>{page=0;render()};
}
function method(){
  $('app').innerHTML=title('06 / DOCUMENTATION','Data & method','How we rate players, price a lineup and test the model on later seasons.')+
  '<div class="duo">'+[
    ['Player seasons','Statistics come from the CSE 151A dataset via Era Draft. Seasons use their ending year. Each row represents at least 20 games for a team. Trades can yield multiple rows. 2024 is partial. TS% uses points divided by twice the sum of field goal attempts and 0.44 × free throw attempts.'],
    ['Rating and budget','Production = PTS + 1.2 REB + 1.5 AST + 2 (STL + BLK) − TOV per game. Missing turnovers count as zero. Percentiles compare all eligible stints within the season. Rating = 40 + 60 × percentile fraction. Cost = 5 + 25 × fraction⁵, rounded. Credits are fictional.'],
    ['Optimizer','Dynamic programming maximizes summed percentile under the cap with one player per position. Branching resolves duplicate athletes across years. Fit is reported separately. Manual picks may exceed the cap for experimentation.'],
    ['Fit and simulation','Coverage averages five capped ratios against targets of 23 assists, 34 rebounds, 6 steals, 4 blocks and 57% mean true shooting. Fantasy Elo = 1500 + 11 × (mean percentile − 84) + 4 × (fit − 80). This conversion is illustrative and has no measured predictive accuracy.'],
    ['Game model','NBA regular-season home games from FiveThirtyEight. Train 1980–2010, test 2011–2015. Home log odds = '+model.b.toFixed(3)+' + '+model.w.toFixed(3)+' × (home Elo − away Elo) / 100. Holdout Brier score '+model.brier.toFixed(3)+'. Only pregame ratings enter the test.'],
    ['Limitations','The matchup page uses average season ratings, separate from evaluation. The fantasy schedule samples opponents with replacement. No live data, betting recommendations, head-to-head tracking data or official NBA ratings are used.']
  ].map(([t,d])=>'<article><h2>'+t+'</h2><p>'+d+'</p></article>').join('')+'</div>';
}
function reset(){
  cap=150;era='All';locks.clear();
  five=[byName('Stephen Curry',2016),byName('Michael Jordan',1991),byName('Larry Bird',1986),byName('Tim Duncan',2003),byName('Hakeem Olajuwon',1994)].map((p,i)=>p?.pos===positions[i]?p:all.find(v=>v.pos===positions[i]));
}
async function init(){
  const bytes=Uint8Array.from(atob(packed),c=>c.charCodeAt(0));
  const data=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
  model=data.model;all=roster(data).sort((a,b)=>b.rank-a.rank||b.pts-a.pts);
  home=model.teams.findIndex(t=>t[0]===2015&&t[1]==='GSW');away=model.teams.findIndex(t=>t[0]===2013&&t[1]==='MIA');
  reset();duel=[five[1],five[0]];render();
}
// Highlight the matching jersey while scanning roster controls.
for (const event of ['pointerover','focusin','pointerout','focusout']) {
  $('app').addEventListener(event,e=>{
    const slot=e.target.closest('.line')?.querySelector('[data-slot]') || e.target.closest('.player');
    if (!slot) return;
    document.querySelectorAll('[data-slot="'+slot.dataset.slot+'"]').forEach(el=>{
      el.classList.toggle('linked',event==='pointerover'||event==='focusin');
    });
  });
}
init().catch(e=>$('app').textContent='Open in a recent browser with gzip support. '+e.message);
