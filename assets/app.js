/* 实验室安全与防护 · 背诵 + 滚动小测 */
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

/* ---------- quiz ---------- */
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

function render(){
  listEl.innerHTML = "";
  state = QUIZ.map(function(){ return {answered:false, chosen:-1, correct:false}; });
  QUIZ.forEach(function(q, i){
    var card = document.createElement("div");
    card.className = "qcard";
    card.id = "q" + i;
    var opts = q.options.map(function(o, j){
      var tag = q.type === "judge" ? (j===0?"√":"×") : String.fromCharCode(65+j);
      return '<button class="opt" data-i="'+i+'" data-j="'+j+'"><span class="tag">'+tag+'</span><span>'+esc(o)+'</span></button>';
    }).join("");
    card.innerHTML =
      '<div class="qhead"><span class="qno">'+(i+1)+'</span>'+
      '<span class="qtype">'+(q.type==="judge"?"判断":"单选")+'</span>'+
      '<span class="qtext">'+esc(q.q)+'</span></div>'+
      '<div class="opts">'+opts+'</div>'+
      '<div class="verdict"></div>';
    listEl.appendChild(card);
  });
  listEl.querySelectorAll(".opt").forEach(function(btn){
    btn.addEventListener("click", function(){ answer(+btn.dataset.i, +btn.dataset.j); });
  });
  summaryEl.classList.remove("on");
  updateProgress();
}

function answer(i, j){
  var st = state[i];
  if (st.answered) return;
  st.answered = true; st.chosen = j; st.correct = (j === QUIZ[i].answer);
  var card = document.getElementById("q"+i);
  card.classList.add("answered");
  var opts = card.querySelectorAll(".opt");
  opts[QUIZ[i].answer].classList.add("right");
  if (!st.correct) opts[j].classList.add("wrong");
  var v = card.querySelector(".verdict");
  v.className = "verdict " + (st.correct ? "good" : "bad");
  v.innerHTML = (st.correct ? '<b class="ok">回答正确</b>　' : '<b class="bad">回答错误</b>　正确答案：'+
      (QUIZ[i].type==="judge" ? (QUIZ[i].answer===0?"正确":"错误") : String.fromCharCode(65+QUIZ[i].answer))+
      '　') + '<span class="exp">'+esc(QUIZ[i].explain)+'</span>';
  updateProgress();
  if (state.every(function(s){ return s.answered; })) finish();
}

function updateProgress(){
  var done = state.filter(function(s){ return s.answered; }).length;
  var ok = state.filter(function(s){ return s.correct; }).length;
  var bad = done - ok;
  document.getElementById("qpDone").textContent = done;
  document.getElementById("qpTotal").textContent = QUIZ.length;
  document.getElementById("qpOk").textContent = ok;
  document.getElementById("qpBad").textContent = bad;
  document.getElementById("qpBar").style.width = (done/QUIZ.length*100) + "%";
}

function finish(){
  var ok = state.filter(function(s){ return s.correct; }).length;
  var total = QUIZ.length;
  var pct = Math.round(ok/total*100);
  var msg;
  if (pct === 100) msg = "全对！这章可以自信上考场了。";
  else if (pct >= 85) msg = "掌握得很好，把错题的解析再读一遍就稳了。";
  else if (pct >= 60) msg = "及格线以上，建议回笔记把错题对应的小节重背一遍。";
  else msg = "别急，先回「背诵笔记」开挖空模式过一遍，再来刷错题。";
  document.getElementById("qsScore").innerHTML = ok + '<small> / ' + total + '</small>';
  document.getElementById("qsMsg").textContent = msg;
  var wrongBtn = document.getElementById("qsWrong");
  var wrongIdx = state.map(function(s,i){ return s.correct ? -1 : i; }).filter(function(i){ return i>=0; });
  wrongBtn.style.display = wrongIdx.length ? "" : "none";
  wrongBtn.textContent = "重做错题（" + wrongIdx.length + "）";
  summaryEl.classList.add("on");
  /* best score */
  try{
    var prev = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!prev || ok > prev.ok) localStorage.setItem(KEY, JSON.stringify({ok:ok, total:total, ts:Date.now()}));
  }catch(e){}
  summaryEl.scrollIntoView({behavior:"smooth", block:"center"});
}

var restartBtn = document.getElementById("qsRestart");
if (restartBtn) restartBtn.addEventListener("click", function(){
  render();
  document.getElementById("q0").scrollIntoView({behavior:"smooth"});
});
var wrongBtn = document.getElementById("qsWrong");
if (wrongBtn) wrongBtn.addEventListener("click", function(){
  var wrongIdx = state.map(function(s,i){ return s.correct ? -1 : i; }).filter(function(i){ return i>=0; });
  wrongIdx.forEach(function(i){
    state[i] = {answered:false, chosen:-1, correct:false};
    var card = document.getElementById("q"+i);
    card.classList.remove("answered");
    card.querySelectorAll(".opt").forEach(function(o){ o.classList.remove("right","wrong"); });
    card.querySelector(".verdict").className = "verdict";
  });
  summaryEl.classList.remove("on");
  updateProgress();
  document.getElementById("q"+wrongIdx[0]).scrollIntoView({behavior:"smooth"});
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