const assert=require('node:assert/strict');
const fs=require('node:fs'),zlib=require('node:zlib');
const {roster,optimize,fitScore,odds,simulate}=require('./engine');
const data=JSON.parse(zlib.gunzipSync(Buffer.from(fs.readFileSync('stats.js','utf8').split("'")[1],'base64')));
const all=roster(data),m=data.model;
assert.equal(all.length,18387);
assert.equal(m.test,5903);
assert.ok(m.accuracy>m.baseline);
assert.ok(odds(m,1500,1500)>.5);
for(let cap=25;cap<=150;cap++){
 const five=optimize(all,[],cap);
 assert.equal(new Set(five.map(p=>p.id)).size,5);
 assert.ok(five.reduce((s,p)=>s+p.cost,0)<=cap);
}
const five=optimize(all,[],120);
assert.equal(optimize(all,five,25),null);
assert.equal(optimize(all,[five[0]],120)[0],five[0]);
const sim=simulate(m,fitScore(five).elo,82);
assert.equal(sim.games.length,82);
assert.equal(sim.games.filter(x=>x.home).length,41);
assert.deepEqual(sim,simulate(m,fitScore(five).elo,82));
assert.equal(sim.trials.length,1000);
console.log("126 budgets, roster constraints, model and simulator passed");
