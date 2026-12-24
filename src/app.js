import {SIZE,MAX_PROBES,BAND_LABEL,createGame,probe,possibleCells,score,titleFor,shareText,dailySeed,dateKey} from "./engine.js?v=20261224-sh00001";
const $=(id)=>document.getElementById(id);
const LS={stats:"signal-hunt-stats",daily:"signal-hunt-daily",prefs:"signal-hunt-prefs",seen:"signal-hunt-tutorial-seen",save:"signal-hunt-save"};
let game=null,mode="daily",cursor=24,audioCtx=null;
const cells=[];

function loadJSON(k,f){try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}}
function saveJSON(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
let stats=loadJSON(LS.stats,{played:0,found:0,best:0,totalScore:0});
let daily=loadJSON(LS.daily,{lastDate:"",streak:0,bestStreak:0,lastResult:null});
let prefs=loadJSON(LS.prefs,{possible:true,sound:true,theme:"dark"});

function beep(freq,dur=0.12,type="sine",gain=0.08){
  if(!prefs.sound)return;
  try{audioCtx??=new(window.AudioContext||window.webkitAudioContext)();
    const o=audioCtx.createOscillator(),g=audioCtx.createGain();
    o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(gain,audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001,audioCtx.currentTime+dur);
    o.connect(g).connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+dur);}catch{}
}
const BAND_FREQ={found:880,hot:660,warm:520,cool:390,cold:260};

function buildBoard(){
  const board=$("board");board.innerHTML="";cells.length=0;
  for(let i=0;i<SIZE*SIZE;i++){
    const b=document.createElement("button");
    b.className="cell";b.dataset.cell=i;b.setAttribute("role","gridcell");
    b.setAttribute("aria-label","Square "+(i+1));
    board.appendChild(b);cells.push(b);
  }
}
function render(){
  const possible=new Set(prefs.possible&&!game.over&&game.probes.length?possibleCells(game):[]);
  const probed=new Map(game.probes.map(p=>[p.cell,p]));
  cells.forEach((el,i)=>{
    el.className="cell";
    const p=probed.get(i);
    if(p){el.classList.add("probed","band-"+p.band);el.textContent=p.band==="found"?"◎":p.arrow;
      el.setAttribute("aria-label",`Probed: ${BAND_LABEL[p.band]}, signal ${p.direction}`);}
    else if(game.over&&i===game.signal){el.classList.add("revealed");el.textContent="◎";
      el.setAttribute("aria-label","The signal was here");}
    else{el.textContent="";if(possible.has(i))el.classList.add("possible");
      el.setAttribute("aria-label","Square "+(i+1)+(possible.has(i)?", still possible":""));}
    if(i===cursor&&!game.over)el.classList.add("cursor");
  });
  const pips=$("probe-pips");pips.innerHTML="";
  for(let i=0;i<MAX_PROBES;i++){const d=document.createElement("div");
    d.className="pip"+(game.probes[i]?" used-"+game.probes[i].band:"");pips.appendChild(d)}
  $("mode-daily").classList.toggle("active",mode==="daily");
  $("mode-solo").classList.toggle("active",mode==="solo");
  $("btn-share").hidden=!game.over;
  renderStats();
}
function renderStats(){
  const avg=stats.played?Math.round(stats.totalScore/stats.played):0;
  $("stats").innerHTML=[
    [stats.played,"Hunts"],[stats.found,"Found"],[stats.best,"Best score"],[daily.streak+" 🔥","Daily streak"]
  ].map(([v,l])=>`<div class="stat"><b>${v}</b><span>${l}</span></div>`).join("")+
  `<div class="stat" style="grid-column:span 4"><span>Average score ${avg} · Best streak ${daily.bestStreak}</span></div>`;
}
function setStatus(main,feedback){
  $("status-line").textContent=main;
  if(feedback!=null)$("feedback-line").innerHTML=feedback;
}
function startGame(newMode){
  mode=newMode;
  if(mode==="daily"){
    game=createGame({seed:dailySeed(),mode:"daily"});
    const today=dateKey();
    if(daily.lastDate===today&&daily.lastResult){
      // Replay today's finished daily for review; probes restored, no double-count.
      for(const c of daily.lastResult.probes){try{probe(game,c)}catch{}}
      setStatus(game.found?`Daily found in ${game.probes.length}/6 — ${score(game)} pts`:"Daily signal lost",
        "Today's hunt is done. Come back tomorrow, or play Endless Solo.");
      render();return;
    }
    setStatus("Daily Hunt — Probe 1 of 6","Same signal for everyone today. Tap any square to probe.");
  }else{
    game=createGame({mode:"solo"});
    setStatus("Endless Solo — Probe 1 of 6","Fresh signal. Tap any square to probe.");
  }
  render();
}
function doProbe(cell){
  if(game.over)return;
  let r;try{r=probe(game,cell)}catch{return}
  beep(BAND_FREQ[r.band],r.band==="found"?0.35:0.14,r.band==="found"?"triangle":"sine");
  if(game.over){
    const s=score(game);
    stats.played++;stats.totalScore+=s;if(game.found)stats.found++;stats.best=Math.max(stats.best,s);
    saveJSON(LS.stats,stats);
    if(mode==="daily"){
      const today=dateKey();
      const yesterday=dateKey(new Date(Date.now()-864e5));
      daily.streak=game.found?(daily.lastDate===yesterday?daily.streak+1:1):0;
      daily.bestStreak=Math.max(daily.bestStreak,daily.streak);
      daily.lastDate=today;
      daily.lastResult={probes:game.probes.map(p=>p.cell),found:game.found,score:s};
      saveJSON(LS.daily,daily);
    }
    if(game.found)setStatus(`◎ Found in ${game.probes.length}/6 — ${s} pts`,
      `<strong>${titleFor(game)}.</strong> ${mode==="daily"?"Streak: "+daily.streak+" 🔥":"New hunt for another signal."}`);
    else setStatus(`Signal lost — ${s} pts`,"The ◎ shows where it was hiding. Six probes go fast — triangulate earlier.");
    if(game.found)setTimeout(()=>beep(1174,0.25,"triangle"),160);
  }else{
    const left=MAX_PROBES-game.probes.length;
    setStatus(`Probe ${game.probes.length+1} of 6`,
      `<strong>${BAND_LABEL[r.band]}.</strong> Head ${r.arrow} ${r.direction} `+
      `(direction confidence: ${r.confidence}). ${left} probe${left===1?"":"s"} left.`);
  }
  render();
}

// Input: drag to preview, release to probe; plain tap probes. Window-level
// move/up so re-render can never strand an active pointer (Chess lesson).
let dragCell=null,lastPointerTime=0;
function cellFromEvent(e){
  const board=$("board"),rect=board.getBoundingClientRect();
  const x=Math.floor((e.clientX-rect.left)/rect.width*SIZE);
  const y=Math.floor((e.clientY-rect.top)/rect.height*SIZE);
  if(x<0||y<0||x>=SIZE||y>=SIZE)return -1;
  return y*SIZE+x;
}
function preview(cell){
  cells.forEach((el,i)=>el.classList.toggle("preview",i===cell));
}
const boardEl=$("board");
boardEl.addEventListener("pointerdown",(e)=>{
  if(e.button!==undefined&&e.button!==0)return;
  const c=cellFromEvent(e);if(c===-1||game.over)return;
  e.preventDefault();dragCell=c;cursor=c;preview(c);
  try{boardEl.setPointerCapture(e.pointerId)}catch{}
});
window.addEventListener("pointermove",(e)=>{
  if(dragCell==null)return;
  const c=cellFromEvent(e);
  if(c!==-1){dragCell=c;cursor=c;preview(c)}
});
window.addEventListener("pointerup",(e)=>{
  if(dragCell==null)return;
  const c=dragCell;dragCell=null;preview(-1);lastPointerTime=performance.now();
  doProbe(c);
});
window.addEventListener("pointercancel",()=>{dragCell=null;preview(-1)});
boardEl.addEventListener("click",(e)=>{
  if(performance.now()-lastPointerTime<700)return;
  const c=cellFromEvent(e);if(c!==-1)doProbe(c);
});
window.addEventListener("keydown",(e)=>{
  if(!$("tutorial").hidden)return;
  const x=cursor%SIZE,y=Math.floor(cursor/SIZE);
  if(e.key==="ArrowLeft")cursor=y*SIZE+Math.max(0,x-1);
  else if(e.key==="ArrowRight")cursor=y*SIZE+Math.min(SIZE-1,x+1);
  else if(e.key==="ArrowUp")cursor=Math.max(0,y-1)*SIZE+x;
  else if(e.key==="ArrowDown")cursor=Math.min(SIZE-1,y+1)*SIZE+x;
  else if(e.key==="Enter"||e.key===" "){e.preventDefault();doProbe(cursor);return}
  else return;
  e.preventDefault();render();
});

$("mode-daily").addEventListener("click",()=>startGame("daily"));
$("mode-solo").addEventListener("click",()=>startGame("solo"));
$("btn-new").addEventListener("click",()=>startGame(mode==="daily"&&game.over?"solo":mode));
$("btn-share").addEventListener("click",async()=>{
  const text=shareText(game,dateKey());
  try{if(navigator.share)await navigator.share({text});
    else{await navigator.clipboard.writeText(text);setStatus($("status-line").textContent,"Result copied — paste it anywhere.");}}
  catch{}
});
$("toggle-possible").addEventListener("change",(e)=>{prefs.possible=e.target.checked;saveJSON(LS.prefs,prefs);render()});
$("toggle-sound").addEventListener("change",(e)=>{prefs.sound=e.target.checked;saveJSON(LS.prefs,prefs);if(prefs.sound)beep(660)});
$("theme-select").addEventListener("change",(e)=>{prefs.theme=e.target.value;saveJSON(LS.prefs,prefs);document.body.dataset.theme=prefs.theme});

// Tutorial
const TUT=[
  ["1. Probe the grid","A signal hides on one of the 49 squares. Tap a square to probe it — or drag across the grid and release. You get six probes."],
  ["2. Read the feedback","Each probe tells you the distance band — Hot is 1 square away, Warm 2, Cool 3, Cold 4 or more — plus an arrow toward the signal. Early arrows can be off by one compass step; they sharpen every probe, and the last one is exact."],
  ["3. Corner it","Shaded squares are still possible given your bands. Cross two bands and the signal has nowhere to hide. Find it fast: probe 1 scores 1000, each extra probe costs 150. Daily Hunt gives everyone the same signal — protect your streak."]
];
let tutIndex=0;
function showTut(i){
  tutIndex=i;$("tutorial").hidden=false;
  $("tut-step").textContent=`Step ${i+1} of 3`;
  $("tut-title").textContent=TUT[i][0];$("tut-body").textContent=TUT[i][1];
  $("tut-next").textContent=i===2?"Start hunting":"Next";
}
function closeTut(){$("tutorial").hidden=true;try{localStorage.setItem(LS.seen,"1")}catch{}}
$("tut-next").addEventListener("click",()=>tutIndex<2?showTut(tutIndex+1):closeTut());
$("tut-skip").addEventListener("click",closeTut);
$("btn-help").addEventListener("click",()=>showTut(0));

// Init
document.body.dataset.theme=prefs.theme;
$("toggle-possible").checked=prefs.possible;
$("toggle-sound").checked=prefs.sound;
$("theme-select").value=prefs.theme;
buildBoard();
startGame("daily");
let seen=false;try{seen=localStorage.getItem(LS.seen)==="1"}catch{}
if(!seen)showTut(0);
