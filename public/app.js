// Noughts & Crosses (Tic Tac Toe): you vs app
// - Randomly assigns X/O each game (X always goes first)
// - App uses minimax (optimal)
// - Bright UI + WebAudio SFX (no audio files)

const cells = Array.from(document.querySelectorAll(".cell"));

const btnNew = document.getElementById("btnNew");
const btnMute = document.getElementById("btnMute");

const turnPill = document.getElementById("turnPill");
const metaLine = document.getElementById("metaLine");

const scoreYouEl = document.getElementById("scoreYou");
const scoreAppEl = document.getElementById("scoreApp");
const scoreDrawEl = document.getElementById("scoreDraw");

let state = Array(9).fill(null); // 'X' | 'O' | null
let you = "X";
let app = "O";
let turn = "X";
let over = false;

let score = { you:0, app:0, draw:0 };

let soundOn = true;
let audioCtx = null;

function ensureAudio(){
  if (!audioCtx){
    const AC = window.AudioContext || window.webkitAudioContext;
    audioCtx = AC ? new AC() : null;
  }
  if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(()=>{});
}

function beep({freq=440, dur=0.08, type="square", gain=0.06, bend=0} = {}){
  if (!soundOn) return;
  ensureAudio();
  if (!audioCtx) return;

  const t0 = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (bend){
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + bend), t0 + dur);
  }

  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

  osc.connect(g);
  g.connect(audioCtx.destination);

  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function sfxMove(){ beep({freq: 520, dur: 0.07, type:"square", gain:0.05, bend: -180}); }
function sfxApp(){ beep({freq: 330, dur: 0.09, type:"triangle", gain:0.06, bend: 160}); }
function sfxWin(){
  beep({freq: 523.25, dur:0.09, type:"sawtooth", gain:0.055});
  setTimeout(()=>beep({freq: 659.25, dur:0.09, type:"sawtooth", gain:0.055}), 90);
  setTimeout(()=>beep({freq: 783.99, dur:0.11, type:"sawtooth", gain:0.06}), 180);
}
function sfxLose(){
  beep({freq: 196, dur:0.12, type:"square", gain:0.055, bend: -90});
  setTimeout(()=>beep({freq: 146.8, dur:0.16, type:"square", gain:0.055, bend: -90}), 110);
}
function sfxDraw(){
  beep({freq: 392, dur:0.08, type:"triangle", gain:0.045});
  setTimeout(()=>beep({freq: 392, dur:0.08, type:"triangle", gain:0.045}), 95);
}

const WINS = [
  [0,1,2],[3,4,5],[6,7,8],
  [0,3,6],[1,4,7],[2,5,8],
  [0,4,8],[2,4,6]
];

function checkWinner(b){
  for (const [a,c,d] of WINS){
    if (b[a] && b[a] === b[c] && b[a] === b[d]){
      return { winner: b[a], line: [a,c,d] };
    }
  }
  if (b.every(Boolean)) return { winner: "draw", line: [] };
  return { winner: null, line: [] };
}

function render(){
  cells.forEach((cell, i) => {
    cell.classList.remove("win");
    cell.disabled = over || state[i] !== null || turn !== you;
    const v = state[i];
    cell.innerHTML = v ? `<span class="mark ${v === "X" ? "x" : "o"}">${v}</span>` : "";
  });

  const youGoes = turn === you && !over;
  const who = over ? "GAME OVER" : (youGoes ? "YOUR TURN" : "APP THINKING…");
  turnPill.textContent = who;

  const line2 = over
    ? `You are ${you}. App is ${app}.`
    : `You are ${you}. ${turn} to play.`;
  metaLine.textContent = line2;

  scoreYouEl.textContent = String(score.you);
  scoreAppEl.textContent = String(score.app);
  scoreDrawEl.textContent = String(score.draw);
}

function setLine(line){
  line.forEach(i => cells[i].classList.add("win"));
}

function newGame(){
  state = Array(9).fill(null);
  over = false;

  you = Math.random() < 0.5 ? "X" : "O";
  app = you === "X" ? "O" : "X";
  turn = "X";

  render();

  if (turn === app){
    setTimeout(appMove, 350);
  }
}

function makeMove(i, player){
  if (over || state[i] !== null) return false;
  state[i] = player;

  const res = checkWinner(state);
  if (res.winner){
    over = true;
    if (res.winner !== "draw") setLine(res.line);

    if (res.winner === you){
      score.you += 1; sfxWin();
      turnPill.textContent = "YOU WIN!";
    } else if (res.winner === app){
      score.app += 1; sfxLose();
      turnPill.textContent = "APP WINS!";
    } else {
      score.draw += 1; sfxDraw();
      turnPill.textContent = "DRAW!";
    }

    metaLine.textContent = "Hit NEW GAME to play again.";
    render();
    return true;
  }

  turn = (player === "X") ? "O" : "X";
  render();
  return true;
}

function availableMoves(b){
  const out = [];
  for (let i=0;i<9;i++) if (!b[i]) out.push(i);
  return out;
}

function minimax(b, current, maximizingFor){
  const res = checkWinner(b);
  if (res.winner){
    if (res.winner === "draw") return { score: 0 };
    return { score: res.winner === maximizingFor ? 1 : -1 };
  }

  const moves = availableMoves(b);
  let best = { score: current === maximizingFor ? -Infinity : Infinity, move: moves[0] };

  for (const m of moves){
    b[m] = current;
    const next = (current === "X") ? "O" : "X";
    const r = minimax(b, next, maximizingFor);
    const depthPenalty = 0.01;
    const adjusted = r.score + (r.score === 1 ? -depthPenalty : r.score === -1 ? depthPenalty : 0);
    b[m] = null;

    if (current === maximizingFor){
      if (adjusted > best.score) best = { score: adjusted, move: m };
    } else {
      if (adjusted < best.score) best = { score: adjusted, move: m };
    }
  }
  return best;
}

function appMove(){
  if (over || turn !== app) return;
  sfxApp();
  const b = state.slice();
  const { move } = minimax(b, app, app);
  const m = (move ?? availableMoves(state)[0]);
  makeMove(m, app);
}

function onCellClick(e){
  const i = Number(e.currentTarget.dataset.i);
  if (turn !== you || over) return;

  ensureAudio(); // unlock on user gesture
  sfxMove();

  const ok = makeMove(i, you);
  if (!ok) return;

  if (!over && turn === app){
    setTimeout(appMove, 350);
  }
}

cells.forEach(c => c.addEventListener("click", onCellClick));

btnNew.addEventListener("click", () => {
  ensureAudio();
  newGame();
});

btnMute.addEventListener("click", () => {
  soundOn = !soundOn;
  btnMute.textContent = soundOn ? "SOUND: ON" : "SOUND: OFF";
  if (soundOn) { ensureAudio(); beep({freq: 880, dur:0.06, type:"triangle", gain:0.04}); }
});

newGame();
