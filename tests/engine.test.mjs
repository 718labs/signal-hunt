import test from "node:test";import assert from "node:assert/strict";
import {SIZE,MAX_PROBES,NOISE,createGame,probe,possibleCells,score,titleFor,shareText,band,chebyshev,trueDirection,dailySeed,confidence} from "../src/engine.js";

test("bands by Chebyshev distance",()=>{
  assert.equal(band(0),"found");assert.equal(band(1),"hot");assert.equal(band(2),"warm");
  assert.equal(band(3),"cool");assert.equal(band(4),"cold");assert.equal(band(6),"cold");
  assert.equal(chebyshev(0,48),6);assert.equal(chebyshev(24,25),1);assert.equal(chebyshev(24,16),1);
});
test("true direction 8 compass + here",()=>{
  assert.equal(trueDirection(24,24),"HERE");assert.equal(trueDirection(24,17),"N");
  assert.equal(trueDirection(24,18),"NE");assert.equal(trueDirection(24,30),"SW");assert.equal(trueDirection(24,32),"SE");
  assert.equal(trueDirection(24,25),"E");assert.equal(trueDirection(24,31),"S");
});
test("noise decreases to exact on last probe",()=>{
  for(let i=1;i<NOISE.length;i++)assert.ok(NOISE[i]<NOISE[i-1]);
  assert.equal(NOISE[MAX_PROBES-1],0);assert.equal(confidence(5),"exact");assert.equal(confidence(0),"low");
});
test("daily deterministic: same seed same signal and feedback",()=>{
  const a=createGame({seed:dailySeed(new Date(2026,11,24)),mode:"daily"});
  const b=createGame({seed:dailySeed(new Date(2026,11,24)),mode:"daily"});
  assert.equal(a.signal,b.signal);
  const cell=a.signal===0?1:0;
  assert.deepEqual(probe(a,cell),probe(b,cell));
});
test("different days usually different signals",()=>{
  const sigs=new Set();for(let d=1;d<=28;d++)sigs.add(createGame({seed:dailySeed(new Date(2026,11,d))}).signal);
  assert.ok(sigs.size>10);
});
test("found ends game, score by efficiency",()=>{
  const g=createGame({seed:"x"});const r=probe(g,g.signal);
  assert.equal(r.band,"found");assert.ok(g.over&&g.found);assert.equal(score(g),1000);
  assert.equal(titleFor(g),"Perfect lock");
  const g2=createGame({seed:"x"});probe(g2,g2.signal===0?1:0);probe(g2,g2.signal);
  assert.equal(score(g2),850);
});
test("six misses ends game, partial score, no seventh probe",()=>{
  const g=createGame({seed:"y"});let c=0,n=0;
  while(!g.over){if(c!==g.signal){probe(g,c);n++}c++}
  assert.equal(n,6);assert.ok(!g.found);assert.ok(score(g)>=0&&score(g)<=200);
  assert.throws(()=>probe(g,48),/game over/);
});
test("duplicate and out-of-bounds probes rejected",()=>{
  const g=createGame({seed:"z"});const c=g.signal===0?1:0;probe(g,c);
  assert.throws(()=>probe(g,c),/already/);assert.throws(()=>probe(g,49),/bounds/);assert.throws(()=>probe(g,-1),/bounds/);
});
test("possibleCells consistent with bands and contains signal",()=>{
  const g=createGame({seed:"daily-test"});
  for(const c of [0,6,42,48]){if(c!==g.signal&&!g.over)probe(g,c)}
  if(!g.over){const poss=possibleCells(g);assert.ok(poss.includes(g.signal));
    for(const p of poss)for(const pr of g.probes)assert.equal(band(chebyshev(pr.cell,p)),pr.band);}
});
test("direction hint never off by more than one compass step",()=>{
  const DIRS=["N","NE","E","SE","S","SW","W","NW"];
  for(let s=0;s<60;s++){const g=createGame({seed:"s"+s});
    for(let c=0;c<49&&!g.over;c++){if(c===g.signal)continue;
      const truth=trueDirection(c,g.signal);const r=probe(g,c);
      const diff=Math.abs(DIRS.indexOf(r.direction)-DIRS.indexOf(truth));
      assert.ok(Math.min(diff,8-diff)<=1,`off by ${diff}`);}}
});
test("share text format",()=>{
  const g=createGame({seed:"share",mode:"daily"});probe(g,g.signal);
  const t=shareText(g,"2026-12-24");
  assert.match(t,/Signal Hunt 2026-12-24 — found in 1\/6 · 1000 pts/);assert.match(t,/◎/);
});
test("grid constants",()=>{assert.equal(SIZE,7);assert.equal(MAX_PROBES,6)});
