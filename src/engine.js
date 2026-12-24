// Signal Hunt — pure engine. No DOM. Client-only.
export const SIZE = 7;
export const MAX_PROBES = 6;
// Direction-noise probability per probe index (0-based): decreases to exact.
export const NOISE = [0.45, 0.35, 0.25, 0.15, 0.05, 0];
export const DIRS = ["N","NE","E","SE","S","SW","W","NW"];
export const ARROWS = {N:"↑",NE:"↗",E:"→",SE:"↘",S:"↓",SW:"↙",W:"←",NW:"↖",HERE:"◎"};

export function mulberry32(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function hashSeed(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
export function dateKey(d=new Date()){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
export const xy=(i)=>({x:i%SIZE,y:Math.floor(i/SIZE)});
export const idx=(x,y)=>y*SIZE+x;
export function chebyshev(a,b){const A=xy(a),B=xy(b);return Math.max(Math.abs(A.x-B.x),Math.abs(A.y-B.y))}
export function band(distance){return distance===0?"found":distance===1?"hot":distance===2?"warm":distance===3?"cool":"cold"}
export const BAND_LABEL={found:"Found!",hot:"Hot — 1 away",warm:"Warm — 2 away",cool:"Cool — 3 away",cold:"Cold — 4+ away"};
export function trueDirection(from,to){const A=xy(from),B=xy(to);const dx=Math.sign(B.x-A.x),dy=Math.sign(B.y-A.y);if(!dx&&!dy)return"HERE";const map={"0,-1":"N","1,-1":"NE","1,0":"E","1,1":"SE","0,1":"S","-1,1":"SW","-1,0":"W","-1,-1":"NW"};return map[dx+","+dy]}
export function confidence(probeIndex){const p=NOISE[probeIndex]??0;return p===0?"exact":p<=0.15?"high":p<=0.3?"medium":"low"}

export function createGame({seed=null,mode="solo"}={}){
  const rng=seed==null?Math.random:mulberry32(typeof seed==="string"?hashSeed(seed):seed);
  const signal=Math.floor(rng()*SIZE*SIZE);
  return {mode,seed,signal,probes:[],over:false,found:false,rngState:seed};
}
// rng for noise: deterministic when seeded (daily), else Math.random.
function noiseRng(game){return game.seed==null?Math.random:mulberry32(hashSeed(String(game.seed)+":"+game.probes.length+":"+game.probes.map(p=>p.cell).join(",")))}

export function probe(game,cell){
  if(game.over)throw new Error("game over");
  if(cell<0||cell>=SIZE*SIZE)throw new Error("out of bounds");
  if(game.probes.some(p=>p.cell===cell))throw new Error("already probed");
  const probeIndex=game.probes.length;
  const distance=chebyshev(cell,game.signal);
  const b=band(distance);
  let direction=trueDirection(cell,game.signal);
  let noisy=false;
  if(direction!=="HERE"){
    const rng=noiseRng(game);
    if(rng()<NOISE[probeIndex]){const i=DIRS.indexOf(direction);const step=rng()<0.5?-1:1;direction=DIRS[(i+step+8)%8];noisy=true}
  }
  const result={cell,distance,band:b,direction,arrow:ARROWS[direction],confidence:confidence(probeIndex),noisy,probeIndex};
  game.probes.push(result);
  if(distance===0){game.over=true;game.found=true}
  else if(game.probes.length>=MAX_PROBES){game.over=true}
  return result;
}
// Cells consistent with every distance band so far (direction ignored: it can be noisy).
export function possibleCells(game){
  const probed=new Set(game.probes.map(p=>p.cell));const out=[];
  for(let c=0;c<SIZE*SIZE;c++){if(probed.has(c))continue;
    if(game.probes.every(p=>band(chebyshev(p.cell,c))===p.band))out.push(c)}
  return out;
}
export function score(game){
  if(!game.over)return 0;
  if(game.found)return 1000-(game.probes.length-1)*150;
  const best=Math.min(...game.probes.map(p=>p.distance));
  return Math.max(0,250-best*50);
}
export function titleFor(game){
  if(!game.over)return"";
  if(!game.found)return"Signal lost";
  return["Perfect lock","Sharp ears","Clean triangulation","Steady hunt","Close call","Last-probe save"][game.probes.length-1];
}
export function shareText(game,dateStr=""){
  const icons={found:"◎",hot:"🔴",warm:"🟠",cool:"🔵",cold:"⚪"};
  const rows=game.probes.map(p=>icons[p.band]+p.arrow).join(" ");
  const head=game.mode==="daily"?`Signal Hunt ${dateStr}`:"Signal Hunt";
  const res=game.found?`found in ${game.probes.length}/6`:"not found";
  return `${head} — ${res} · ${score(game)} pts\n${rows}`;
}
export function dailySeed(d=new Date()){return "signal-hunt:"+dateKey(d)}
