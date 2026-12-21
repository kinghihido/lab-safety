/* 实验室安全与防护 · 背诵 + 简答自测 */
(function(){
"use strict";

/* ---------- tabs ---------- */
var tabBtns = document.querySelectorAll(".tabs button[data-tab]");
tabBtns.forEach(function(btn){
  btn.addEventListener("click", function(){
    tabBtns.forEach(function(b){ b.classList.toggle("on", b===btn); });
    document.querySelectorAll(".pane").forEach(function(p){
      p.classList.toggle("on", p.id === "pane-" + btn.dataset.tab);
    });
    window.scrollTo({top:0});
  });
});

/* ---------- cloze mode ---------- */
var clozeBtn = document.getElementById("clozeToggle");
if (clozeBtn){
  var showAllBtn = document.getElementById("showAll");
  var hideAllBtn = document.getElementById("hideAll");
  clozeBtn.addEventListener("click", function(){
    var on = document.body.classList.toggle("cloze");
    clozeBtn.classList.toggle("on", on);
    clozeBtn.textContent = on ? "挖空模式：开" : "挖空模式：关";
    if (!on) document.querySelectorAll(".kw.revealed").forEach(function(k){ k.classList.remove("revealed"); });
  });
  document.querySelectorAll(".notes .kw").forEach(function(k){
    k.addEventListener("click", function(){
      if (document.body.classList.contains("cloze")) k.classList.toggle("revealed");
    });
  });
  if (showAllBtn) showAllBtn.addEventListener("click", function(){
    document.querySelectorAll(".notes .kw").forEach(function(k){ k.classList.add("revealed"); });
  });
  if (hideAllBtn) hideAllBtn.addEventListener("click", function(){
    document.querySelectorAll(".notes .kw").forEach(function(k){ k.classList.remove("revealed"); });
  });
}

/* ---------- short-answer quiz ---------- */
var dataEl = document.getElementById("quizdata");
if (!dataEl) return;
var QUIZ = JSON.parse(dataEl.textContent);
var CH = dataEl.dataset.ch;
var KEY = "labsafety.best." + CH;
var listEl = document.getElementById("quizList");
var summaryEl = document.getElementById("quizSummary");
var state = [];

function esc(s){
  return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}
function fmt(s){
  return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong class="kw">$1</strong>');
}

function render(){
  listEl.innerHTML = "";
  state = QUIZ.map(function(){ return {shown:false, mark:0}; }); /* mark: 0未标 1会了 2没会 */
  QUIZ.forEach(function(q, i){
    var card = document.createElement("div");
    card.className = "qcard";
    card.id = "q" + i;
    card.innerHTML =
      '<div class="qhead"><span class="qno">'+(i+1)+'</span>'+
      '<span class="qtext">'+esc(q.q)+'</span></div>'+
      '<div class="qctl"><button class="reveal" data-i="'+i+'">显示答案</button>'+
      '<span class="markbtns"><button class="mark got" data-i="'+i+'" data-m="1">会了</button>'+
      '<button class="mark miss" data-i="'+i+'" data-m="2">没会</button></span>'+
      '<span class="markstate"></span></div>'+
      '<div class="ans">'+fmt(q.a)+'</div>';
    listEl.appendChild(card);
  });
  listEl.querySelectorAll(".reveal").forEach(function(btn){
    btn.addEventListener("click", function(){ toggleAns(+btn.dataset.i); });
  });
  listEl.querySelectorAll(".mark").forEach(function(btn){
    btn.addEventListener("click", function(){ mark(+btn.dataset.i, +btn.dataset.m); });
  });
  summaryEl.classList.remove("on");
  updateProgress();
}

function toggleAns(i, force){
  var st = state[i];
  st.shown = (force === undefined) ? !st.shown : force;
  var card = document.getElementById("q"+i);
  card.classList.toggle("shown", st.shown);
  card.querySelector(".reveal").textContent = st.shown ? "收起答案" : "显示答案";
}

function mark(i, m){
  var st = state[i];
  st.mark = (st.mark === m) ? 0 : m;
  var card = document.getElementById("q"+i);
  card.classList.toggle("got", st.mark === 1);
  card.classList.toggle("miss", st.mark === 2);
  card.querySelector(".mark.got").classList.toggle("on", st.mark === 1);
  card.querySelector(".mark.miss").classList.toggle("on", st.mark === 2);
  card.querySelector(".markstate").textContent = st.mark === 1 ? "已标：会了" : (st.mark === 2 ? "已标：没会" : "");
  updateProgress();
  if (state.every(function(s){ return s.mark !== 0; })) finish();
}

function updateProgress(){
  var done = state.filter(function(s){ return s.mark !== 0; }).length;
  var ok = state.filter(function(s){ return s.mark === 1; }).length;
  var bad = state.filter(function(s){ return s.mark === 2; }).length;
  document.getElementById("qpDone").textContent = done;
  document.getElementById("qpTotal").textContent = QUIZ.length;
  document.getElementById("qpOk").textContent = ok;
  document.getElementById("qpBad").textContent = bad;
  document.getElementById("qpBar").style.width = (done/QUIZ.length*100) + "%";
}

function finish(){
  var ok = state.filter(function(s){ return s.mark === 1; }).length;
  var total = QUIZ.length;
  var pct = Math.round(ok/total*100);
  var msg;
  if (pct === 100) msg = "全部会了！这章可以自信上考场了。";
  else if (pct >= 85) msg = "掌握得很好，把「没会」的几题答案再背一遍就稳了。";
  else if (pct >= 60) msg = "大半会了，建议回笔记把「没会」题目对应的小节重背一遍。";
  else msg = "别急，先回「背诵笔记」开挖空模式过一遍，再来只复习没会的。";
  document.getElementById("qsScore").innerHTML = ok + '<small> / ' + total + ' 会了</small>';
  document.getElementById("qsMsg").textContent = msg;
  var missBtn = document.getElementById("qsWrong");
  var missIdx = state.map(function(s,i){ return s.mark === 2 ? i : -1; }).filter(function(i){ return i>=0; });
  missBtn.style.display = missIdx.length ? "" : "none";
  missBtn.textContent = "只复习没会的（" + missIdx.length + "）";
  summaryEl.classList.add("on");
  try{
    var prev = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!prev || ok > prev.ok) localStorage.setItem(KEY, JSON.stringify({ok:ok, total:total, ts:Date.now()}));
  }catch(e){}
  summaryEl.scrollIntoView({behavior:"smooth", block:"center"});
}

function resetCards(idx){
  idx.forEach(function(i){
    state[i] = {shown:false, mark:0};
    var card = document.getElementById("q"+i);
    card.classList.remove("shown","got","miss");
    card.querySelector(".reveal").textContent = "显示答案";
    card.querySelector(".mark.got").classList.remove("on");
    card.querySelector(".mark.miss").classList.remove("on");
    card.querySelector(".markstate").textContent = "";
  });
  summaryEl.classList.remove("on");
  updateProgress();
}

var restartBtn = document.getElementById("qsRestart");
if (restartBtn) restartBtn.addEventListener("click", function(){
  resetCards(state.map(function(_,i){ return i; }));
  document.getElementById("q0").scrollIntoView({behavior:"smooth"});
});
var missBtn = document.getElementById("qsWrong");
if (missBtn) missBtn.addEventListener("click", function(){
  var missIdx = state.map(function(s,i){ return s.mark === 2 ? i : -1; }).filter(function(i){ return i>=0; });
  if (!missIdx.length) return;
  resetCards(missIdx);
  document.getElementById("q"+missIdx[0]).scrollIntoView({behavior:"smooth"});
});
var showAllAns = document.getElementById("showAllAns");
if (showAllAns) showAllAns.addEventListener("click", function(){
  state.forEach(function(_,i){ toggleAns(i, true); });
});
var hideAllAns = document.getElementById("hideAllAns");
if (hideAllAns) hideAllAns.addEventListener("click", function(){
  state.forEach(function(_,i){ toggleAns(i, false); });
});

render();

/* ---------- index best-score badges ---------- */
document.querySelectorAll("[data-best]").forEach(function(el){
  try{
    var b = JSON.parse(localStorage.getItem("labsafety.best." + el.dataset.best) || "null");
    if (b){
      var pct = Math.round(b.ok/b.total*100);
      el.textContent = "最佳 " + b.ok + "/" + b.total;
      el.classList.add(pct >= 85 ? "good" : "mid");
    } else {
      el.textContent = "未测";
      el.classList.add("none");
    }
  }catch(e){ el.textContent = "未测"; }
});

})();