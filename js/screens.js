/* screens.js - 화면 렌더 (시작/선택/활동/완성/기록/선생님). 요리별 if 없음, 데이터만 사용 */
(function () {
  var A = window.CookApp, D = window.COOK_DATA, TX = window.COOK_TEXT, T = A.T;
  var Sc = A.Script;
  var ui = A.ui = { S: null, msg: null, phaseEnd: false, look: {}, basket: [], timers: [], stamped: false, fx: false, speech: "", hintFn: null, pre: [], readKey: "", readDone: {}, screen: "" };

  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in (attrs || {})) {
      var v = attrs[k]; if (v == null || v === false) continue;
      if (k === "class") e.className = v; else if (k === "text") e.textContent = v;
      else if (k.indexOf("on") === 0) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? "" : v);
    }
    (kids || []).forEach(function (c) { if (c == null) return; e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  function sp(cls, txt, hide) { return h("span", { class: cls, text: txt, "aria-hidden": hide ? "true" : null }); }
  function main() { return document.getElementById("main"); }
  function settings() { return A.store.settings(); }
  function later(fn, ms) { var id = setTimeout(fn, ms); ui.timers.push(id); return id; }
  ui.clearTimers = function () { ui.timers.forEach(clearTimeout); ui.timers = []; };
  ui.applySettings = function () {
    var s = settings(), r = document.documentElement;
    r.classList.toggle("font-large", s.fontSize === "large"); r.classList.toggle("reduced-motion", !!s.reducedMotion);
    r.classList.toggle("read-help", !!s.readHelp);   // 글 읽기 도움: 그림은 키우고 글자는 줄임
  };
  /* ---------- 글 읽기 도움 (선생님 설정: 자동/켬/끔. 자동은 쉬움이면 켜짐) ---------- */
  // 읽을 문장은 모두 js/script.js(소리 대본)에서 만든다. 여기서는 언제 읽을지만 정한다.
  function clean1(x) { return Sc.clean(x); }
  function help() { return !!settings().readHelp; }   // 지금 실제로 켜져 있는지 (설정 + 난이도를 매번 새로 읽음: 난이도를 바꾸면 바로 반영)
  // 🔊 단추: 눌러서 글을 바로 읽어 준다 (직접 누른 것이므로 force)
  function sayBtn(textFn, cls) {
    return h("button", { type: "button", class: "btn say-btn" + (cls ? " " + cls : ""), "aria-label": T("sayLabel"), onclick: function (e) { if (e && e.stopPropagation) e.stopPropagation(); A.speech.speak(textFn(), true); } }, [sp("", "🔊", true)]);
  }
  var SAY_SEL = ".prompt, .select h1, .start h1, .start .hello, .start .note, .record h1, .hintline, .safety, .adult";
  // 글이 있는 곳마다 🔊를 붙이고, 글을 눌러도 읽게 한다 (아직 화면에 올리기 전의 node에서 한다)
  function decorate(node) {
    var i, els = node.querySelectorAll(SAY_SEL);
    for (i = 0; i < els.length; i++) (function (el) {
      if (!el.parentNode || (el.closest && el.closest(".say-row"))) return;
      var row = h("div", { class: "say-row" }), fn = function () { return el.getAttribute("data-say") || el.textContent; };   // data-say: 화면 글과 음성 글이 다를 때(학생 이름 빼기)
      el.parentNode.insertBefore(row, el); row.appendChild(el); row.appendChild(sayBtn(fn));
      el.classList.add("say-text"); el.addEventListener("click", function () { A.speech.speak(fn(), true); });
    })(els[i]);
    var lis = node.querySelectorAll(".summary li");
    for (i = 0; i < lis.length; i++) (function (li) { var fn = function () { return li.getAttribute("data-say") || li.textContent; }; li.classList.add("say-text"); li.appendChild(sayBtn(fn)); li.addEventListener("click", function () { A.speech.speak(fn(), true); }); })(lis[i]);
  }
  // 글 읽기 도움의 자동 읽기: 화면이 바뀔 때마다 질문·안내·안전 안내를 한 번의 연속 음성으로 읽는다.
  // 같은 화면(readKey)을 다시 그릴 때는 이미 읽은 같은 문구를 또 읽지 않는다. 카드를 눌러 고른 이름과 짧은 칭찬(ui.pre)은 맨 앞에 붙여 한 번에 읽는다.
  function helpRead(o) {
    if (!A.speech.willAuto()) return;   // 첫 터치 전이거나 읽을 수 없는 기기: 읽은 것으로 표시하지 않는다
    var segs = o.segs || [{ k: "x", t: ui.speech }], key = o.readKey || ("s:" + ui.speech), out = [];
    if (ui.readKey !== key) { ui.readKey = key; ui.readDone = {}; }
    segs.forEach(function (g) { if (!g || !g.t || ui.readDone[g.k] === g.t) return; ui.readDone[g.k] = g.t; out.push(g.t); });
    var text = Sc.join(ui.pre.concat(out));
    if (text) A.speech.speak(text, false, true);
  }
  // 카드·보기를 눌렀을 때: 틀리면 이름 + "다시 해볼까요?"를 바로 (눌 때마다, 앞의 소리는 끊고 새로 읽음), 맞으면 이름 + 짧은 칭찬을 다음 읽기에 붙임(소리가 끊기지 않게)
  function hwrong(name) { if (help() && name) A.speech.speak(Sc.join(Sc.reactWrong(name)), true); }
  function hspeak(parts) { if (help()) A.speech.speak(Sc.join(parts), true); }
  function hright(name, withPraise) { if (help()) ui.pre = Sc.reactRight(name, withPraise).filter(Boolean); }
  // 칭찬을 읽는 동안은 다음 화면으로 넘기지 않는다 (읽는 중이면 최대 4초 더 기다림)
  function afterSpeech(fn) { var tries = 0; later(function chk() { if (help() && A.speech.busy() && tries++ < 20) later(chk, 200); else fn(); }, 1500); }
  function readKeyOf() { var S = ui.S; return S ? S.recipe.id + ":" + S.phase + ":" + S.idx : ""; }
  function recipeById(id) { var r = null; D.recipes.forEach(function (x) { if (x.id === id) r = x; }); if (!r && D.preview && D.preview.id === id) r = D.preview; return r; }
  function setProgress(phase) {
    var p = document.getElementById("progress");
    if (!phase) { p.hidden = true; return; }
    p.hidden = false; p.setAttribute("aria-valuenow", phase); p.setAttribute("aria-valuetext", phase + "단계");
    p.textContent = ""; var names = ["①", "②", "③", "④"];
    for (var i = 1; i <= 4; i++) p.appendChild(h("li", { class: i === phase ? "cur" : (i < phase ? "past" : ""), "aria-hidden": "true", text: i < phase ? "✅" : names[i - 1] }));
  }
  function setHint(fn) { ui.hintFn = fn; var b = document.getElementById("btnHint"); b.setAttribute("aria-disabled", fn ? "false" : "true"); }
  // 화면 하나를 main에 올린다
  function show(node, o) {
    o = o || {}; ui.clearTimers();
    if (o.phase && ui.S && ui.S.recipe.preview) node.insertBefore(h("div", { class: "previewbar", role: "note", text: T("previewNote") }), node.firstChild);   // 교사 미리 해보기
    if (help() && (o.say || o.phase)) decorate(node);
    var m = main(); m.textContent = ""; m.appendChild(node); setProgress(o.phase || 0); setHint(o.hint || null);
    ui.speech = o.speech != null ? o.speech : (o.segs ? Sc.segsText(o.segs) : ""); ui.screen = o.screen || "";
    if (help() && o.noSpeak) A.speech.stop();   // 소리 없는 화면으로 옮기면 앞의 소리는 멈춘다
    var f = o.focus === undefined ? node.querySelector("[tabindex='-1']") : o.focus;
    if (f && f.focus) { try { f.focus({ preventScroll: true }); } catch (e) { f.focus(); } }
    if (!o.noScroll) window.scrollTo(0, 0);
    if (ui.speech && !o.noSpeak && help()) helpRead(o);
    else if (ui.speech && !o.noSpeak) {
      // 요리 활동의 '질문'(o.question)은 요리당 처음 1번, 안전 안내(o.extra)도 요리당 처음 나타날 때 1번만 자동으로 읽는다.
      // 같은 순간이면 한 번의 연속 음성으로 읽는다. 이후는 🔊 버튼(질문+안전 안내 모두)으로만 읽는다. 화면 글자·⚠️는 항상 보인다.
      if (!o.question) A.speech.speak(o.autoText || ui.speech, false);
      else {
        var q = !ui.qDone, sf = !!o.extra && !ui.sDone;
        if (q) ui.qDone = true; if (sf) ui.sDone = true;
        if (q && sf) A.speech.speak(Sc.join([o.qtext || ui.speech, o.extra]), false);
        else if (q) A.speech.speak(o.qtext || ui.speech, false);
        else if (sf) A.speech.speak(o.extra, false);
      }
    }
    if (!(ui.speech && !o.noSpeak)) ui.readKey = "";   // 소리 없는 화면을 거치면 다시 돌아왔을 때 처음처럼 읽는다
    ui.pre = [];
    updateListenWarn();
  }
  function updateListenWarn() {
    var st = A.speech.status(), w = document.getElementById("listenWarn"), b = document.getElementById("voiceBanner");
    if (w) w.hidden = st === "ready";
    if (b) { var bad = help() && st !== "ready"; b.hidden = !bad; if (bad) b.textContent = "⚠️ " + T("noKoVoice") + " — " + T("noVoiceTap"); }   // 글 읽기 도움이 켜져 있는데 한국어 음성이 없으면 눈에 띄게
  }
  A.onVoiceChange = updateListenWarn;
  function live(txt) { var l = document.getElementById("live"); l.textContent = ""; setTimeout(function () { l.textContent = txt; }, 30); }
  function fillFeedback(f) {
    f.textContent = ""; f.className = "feedback" + (ui.msg ? (ui.msg.kind === "oops" ? " oops" : " good") : "");
    if (ui.msg) ui.msg.lines.forEach(function (l, i) { f.appendChild(h("span", { class: "l" + (i + 1), text: l })); });
    if (ui.msg && help()) f.appendChild(sayBtn(function () { return ui.msg ? Sc.join(ui.msg.say || ui.msg.lines) : ""; }));
  }
  function feedbackNode() {
    var f = h("div", { class: "feedback", id: "feedback" }); fillFeedback(f);
    f.addEventListener("click", function (e) { if (help() && ui.msg && !(e.target.closest && e.target.closest("button"))) A.speech.speak(Sc.join(ui.msg.say || ui.msg.lines), true); });
    return f;
  }
  function say(lines, kind) {
    ui.msg = { lines: lines.filter(Boolean), kind: kind || "good" };
    var f = document.getElementById("feedback"); if (f) fillFeedback(f); live(ui.msg.lines.join(" "));
  }
  ui.say = say;
  function shake(el) { if (!el) return; el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); later(function () { el.classList.remove("shake"); }, 700); }
  function refreshGlow() {
    var S = ui.S, all = document.querySelectorAll(".hint-glow"), i;
    for (i = 0; i < all.length; i++) all[i].classList.remove("hint-glow");
    if (!S || S.phase === 4 || !S.task()) return;
    var g = S.glowId(); if (!g) return;
    var el = document.querySelector('[data-id="' + g + '"]'); if (el) el.classList.add("hint-glow");
  }
  function card(cls, emo, lbl, attrs, extra) {
    var b = h("button", Object.assign({ type: "button", class: "card " + cls }, attrs), [sp("emo", emo, true), sp("lbl", lbl)]);
    if (extra) b.appendChild(sp("lbl", extra));
    if (help()) b.appendChild(sp("say-ico", "🔊", true));   // 글 읽기 도움: 누르면 고르면서 이름도 읽어 준다
    return b;
  }
  function safetyBand(kind) { return kind ? h("div", { class: "safety", role: "note", text: T("safety") }) : null; }

  /* ---------- 시작 ---------- */
  function start() {
    var s = settings(), w = h("section", { class: "start" });
    var opts = h("div", { class: "opts" });
    function tog(on, onTxt, offTxt, icon, fn) {
      var b = h("button", { type: "button", class: "btn", "aria-pressed": on ? "true" : "false" });
      function paint(v) { b.textContent = ""; b.appendChild(sp("", icon, true)); b.appendChild(sp("", v ? onTxt : offTxt)); b.setAttribute("aria-pressed", v ? "true" : "false"); }
      paint(on); b.addEventListener("click", function () { paint(fn()); }); return b;
    }
    opts.appendChild(tog(s.sound, T("soundOn"), T("soundOff"), "🔔", function () { var v = !settings().sound; A.store.setSetting("sound", v); A.sound.unlock(); if (v) A.sound.ding(); return v; }));
    opts.appendChild(tog(s.autoRead, T("readOn"), T("readOff"), "📖", function () { var v = !settings().autoRead; A.store.setSetting("autoRead", v); return v; }));
    opts.appendChild(tog(s.fontSize === "large", T("fontLarge"), T("fontNormal"), "가", function () { var v = settings().fontSize !== "large"; A.store.setSetting("fontSize", v ? "large" : "normal"); ui.applySettings(); return v; }));
    w.appendChild(opts);
    w.appendChild(h("h1", { id: "prompt", tabindex: "-1", text: T("title") }));
    var nm = A.store.name(); if (nm) w.appendChild(h("p", { class: "hello", text: T("hello", { n: nm }), "data-say": T("helloSay") }));
    w.appendChild(h("label", { for: "nameInput", class: "hello", text: T("namePrompt") }));
    w.appendChild(h("div", {}, [h("input", { id: "nameInput", type: "text", maxlength: "10", autocomplete: "off", value: nm, "aria-describedby": "nameNote" })]));
    w.appendChild(h("p", { class: "note", id: "nameNote", text: T("nameNote") }));
    if (help()) w.appendChild(h("div", { class: "say-row" }, [h("button", { type: "button", class: "btn say-btn say-big", id: "btnIntro", "aria-label": T("introLabel"), onclick: function () { A.speech.unlock(); A.speech.speak(ui.startIntro(), true); } }, [sp("", "🔊", true), sp("", T("introLabel"))])]));   // 시작 버튼 바로 앞의 큰 🔊: 안내를 한 번에 읽어 줌 (브라우저는 처음 누르기 전에는 소리를 막음)
    w.appendChild(h("button", { type: "button", class: "btn btn-primary btn-xl", id: "btnStart", onclick: function () {
      A.store.setName(document.getElementById("nameInput").value); A.sound.unlock(); A.speech.unlock(); A.go("#/select"); } }, [sp("", "▶", true), sp("", T("start"))]));
    if (A.dataErrors && A.dataErrors.length) w.appendChild(h("div", { class: "dataerr", role: "alert", text: T("dataError") + ": " + A.dataErrors.slice(0, 3).join(" / ") }));
    if (A.speech.status() !== "ready") w.appendChild(h("p", { class: "note", text: "⚠️ " + T("noKoVoice") }));
    w.appendChild(h("div", { class: "teacher-link" }, [h("button", { type: "button", class: "btn btn-small", id: "btnTeacher", onclick: function () { A.go("#/teacher"); } }, [sp("", "⚙️", true), sp("", T("teacher"))])]));
    var intro = ui.startIntro();   // 화면을 열 때: 이미 소리가 허용된 뒤(처음으로 돌아온 경우)에만 자동으로 읽는다. 처음 열었을 때는 첫 터치(app.js)나 🔊에서 읽는다
    show(w, { speech: intro, segs: [{ k: "intro", t: intro }], readKey: "start", screen: "start", noSpeak: !(help() && A.speech.started()), say: true });
  }
  ui.startIntro = function () { return Sc.startIntro(!!A.store.name()); };
  // 페이지를 연 뒤 처음 화면을 눌렀을 때(app.js가 부름): 시작 화면이고 글 읽기 도움이 켜져 있으면 안내를 읽는다. 버튼·글을 누른 것이면 그 동작이 따로 처리함
  ui.onFirstGesture = function (e) {
    if (ui.screen !== "start" || !help()) return;
    var t = e && e.target, el = t && t.closest ? t.closest("button, .say-text, a") : null;
    if (el) return;
    A.speech.speak(ui.startIntro(), true);
  };

  /* ---------- 나의 요리판 ---------- */
  // 켜져 있으면 { n, filled, full, emoji, text }. 꺼져 있으면 null. 칸 수를 줄여 이미 넘었으면 가득 찬 것으로 본다
  function qinfo(doneN) {
    var s = settings(); if (!s.questOn) return null;
    var d = doneN == null ? A.store.quest().done : doneN, f = Math.min(d, s.questCount);
    return { n: s.questCount, filled: f, full: f >= s.questCount, emoji: s.rewardEmoji, text: s.rewardText || T("rewardDefault") };
  }
  function qline(qi) { return qi.full ? T("questFull") : T("questLine", { n: qi.n }); }
  function qsay(qi) { return Sc.questSay(qi.n, qi.full); }   // 음성용: 숫자를 우리말로 ("요리 세 개를 만들면 선물")
  // 별 칸 N개 + 끝의 보상 그림. pop: 방금 채워진 칸 번호(은은하게 나타남, 움직임 줄이기 시 정지)
  function questBoard(qi, o) {
    o = o || {};
    var row = h("div", { class: "quest-row", role: "img", "aria-label": T("questTitle") + " " + T("questProg", { a: qi.filled, b: qi.n }) });
    for (var i = 0; i < qi.n; i++) row.appendChild(sp("slot" + (i < qi.filled ? " on" : "") + (i === o.pop ? " pulse-pop" : ""), i < qi.filled ? "⭐" : "☆", true));
    row.appendChild(sp("reward", qi.emoji, true));
    var txt = o.note || qline(qi), line = h("p", { class: "quest-line say-text", id: "questLine", text: txt });
    var sayFn = function () { return o.note ? line.textContent : qsay(qi); };
    line.addEventListener("click", function () { A.speech.speak(sayFn(), true); });
    return h("section", { class: "quest" + (o.compact ? " compact" : ""), id: "questBoard", "data-filled": String(qi.filled), "aria-label": T("questTitle") }, [
      h("h2", { class: "quest-title", text: T("questTitle") }), row,
      h("div", { class: "say-row" }, [line, sayBtn(sayFn)])]);
  }

  /* ---------- 요리 선택 ---------- */
  function select() {
    ui.S = null; var st = A.store.stamps(), w = h("section", { class: "select" });
    var n = 0; D.recipes.forEach(function (r) { if (st[r.id]) n++; });
    var qi = qinfo(), qintro = !!qi && !qi.full && !A.store.quest().intro;   // 요리판이 새로 시작될 때 1번 안내를 읽는다
    if (qi) {
      w.appendChild(questBoard(qi));
      if (qi.full) w.appendChild(h("div", { class: "btn-bar" }, [h("button", { type: "button", class: "btn btn-xl btn-ok", id: "btnReward", onclick: function () { A.go("#/reward"); } }, [sp("", qi.emoji, true), sp("", T("questGet"))])]));
    }
    w.appendChild(h("h1", { id: "prompt", tabindex: "-1", text: T("selectQ") }));
    var stars = ""; D.recipes.forEach(function (r) { stars += st[r.id] ? "⭐" : "⬜"; });
    w.appendChild(h("div", { class: "prog", id: "progInfo", role: "group", "aria-label": T("progress") + " " + n + "/" + D.recipes.length }, [
      sp("", T("progress")), h("div", { class: "bar", "aria-hidden": "true" }, [h("i", { style: "width:" + Math.round(n / D.recipes.length * 100) + "%" })]), sp("", stars, true), sp("", "(" + n + "/" + D.recipes.length + ")")]));
    var g = h("div", { class: "grid", style: "grid-template-columns:repeat(auto-fill,minmax(9rem,1fr))" });
    D.recipes.forEach(function (r, i) {
      var done = !!st[r.id];
      var b = h("button", { type: "button", class: "card dish c" + (i % 4), "data-recipe": r.id, "aria-label": r.name + (done ? ", 다 했어요" : "") + ", 누르면 시작해요", onclick: function () { hright(Sc.cardName({ label: r.name, say: r.say }), false); A.go("#/cook/" + r.id + "/1"); } },
        [sp("emo", r.emoji, true), sp("lbl", r.name)]);
      if (help()) b.appendChild(sp("say-ico", "🔊", true));
      if (done) { b.appendChild(sp("stamp", "⭐", true)); b.appendChild(sp("tag", T("doneCard"))); }
      g.appendChild(b);
    });
    w.appendChild(g);
    // 보조 영역: 먹고 싶은 음식 적기 (요리 카드 아래)
    var wi = h("input", { id: "wishInput", type: "text", maxlength: "15", autocomplete: "off", "aria-label": T("wishLabel") });
    var wm = h("p", { class: "wish-msg", id: "wishMsg", role: "status", "aria-live": "polite" });
    function addWish() {
      var r = A.store.addWish(wi.value); wm.textContent = r === "ok" ? T("wishOk") : r === "dup" ? T("wishDup") : T("wishEmpty");
      if (r !== "empty") wi.value = "";
    }
    wi.addEventListener("keydown", function (e) { if (e.key === "Enter") addWish(); });
    w.appendChild(h("section", { class: "wish", "aria-labelledby": "wishTitle" }, [
      h("div", { class: "wish-head" }, [h("h2", { id: "wishTitle", text: T("wishTitle") }),
        h("button", { type: "button", class: "btn", id: "btnWishListen", "aria-label": T("listen"), onclick: function () { A.speech.speak(T("wishTitle"), true); } }, [sp("", "🔊", true), sp("", T("listen"))])]),
      h("div", { class: "wish-row" }, [wi, h("button", { type: "button", class: "btn btn-primary", id: "btnWish", onclick: addWish }, [sp("", "✏️", true), sp("", T("wishBtn"))])]), wm]));
    if (!A.store.isOk()) w.appendChild(h("p", { class: "adult", text: "⚠️ " + T("storageFail") }));
    w.appendChild(h("div", { class: "btn-bar" }, [
      h("button", { type: "button", class: "btn", id: "btnRecord", onclick: function () { A.go("#/record"); } }, [sp("", "📄", true), sp("", T("record"))]),
      h("button", { type: "button", class: "btn", id: "btnReset", onclick: function () { ui.resetBack = "#/select"; A.go("#/reset"); } }, [sp("", "🔄", true), sp("", T("reset"))])]));
    w.appendChild(h("p", { class: "adult", text: T("adult") }));
    var sq = Sc.v("selectQ"), segs = [{ k: "q", t: sq }];
    if (qi) segs.push({ k: "quest", t: qintro ? qsay(qi) : "" });
    show(w, { speech: Sc.join([sq, qi ? qsay(qi) : ""]), autoText: Sc.join([sq, qintro ? qsay(qi) : ""]), segs: segs, readKey: "select", screen: "select", say: true });
    if (qintro && A.speech.willAuto()) A.store.markQuestIntro();
  }

  /* ---------- 요리 활동 ---------- */
  function cook(id, phase) {
    var r = recipeById(id); if (!r) { A.go("#/select"); return; }
    if (!ui.S || ui.S.recipe.id !== id) {
      ui.S = A.Engine.start(D, TX, id, settings().difficulty, settings()); ui.phaseEnd = false; ui.look = {}; ui.msg = null; ui.basket = []; ui.stamped = false; ui.fx = false; ui.qDone = false; ui.sDone = false;
      if (phase !== 1) history.replaceState(null, "", "#/cook/" + id + "/1");
    } else if (phase !== ui.S.phase) { history.replaceState(null, "", "#/cook/" + id + "/" + ui.S.phase); }
    renderPhase();
  }
  function renderPhase(focusIdx) { var p = ui.S.phase; (p === 1 ? renderPick : p === 2 ? renderPrep : p === 3 ? renderCook : renderDone)(focusIdx); }
  function toPhase(n) { ui.S.enterPhase(n); ui.phaseEnd = false; ui.msg = null; A.go("#/cook/" + ui.S.recipe.id + "/" + n); }
  function afterDone() {   // 과제를 끝낸 뒤: 마지막이면 단계 끝, 아니면 다음 과제
    var S = ui.S;
    if (S.idx >= S.tasks.length - 1) { ui.phaseEnd = true; renderPhase(); return; }
    S.next(); renderPhase();
  }
  function hintBtn(S) {
    return function () {
      if (!S.task()) return;
      if (S.useHint() == null) { say([T("noHint")], "oops"); hspeak([Sc.v("noHint")]); return; }
      refreshGlow();
    };
  }
  function wrongFx(el) { A.sound.pong(); say([T("wrong")], "oops"); shake(el); refreshGlow(); }

  function renderPick(focusIdx) {
    var S = ui.S, t = S.task(), d = S.diff, w = h("section", { class: "act" });
    w.appendChild(h("h1", { class: "prompt", id: "prompt", tabindex: "-1", text: t.prompt }));
    if (t.multi) {
      if (d.checklist === "full") {
        var cl = h("div", { class: "checklist", role: "group", "aria-label": "필요한 재료" });
        t.slots.forEach(function (g) {
          var on = S.isPicked(g.item) || (g.altOf && S.isPicked(g.altOf)), it = (g.altOf && S.isPicked(g.altOf)) ? g.altOf : g.item, nm = D.items[it];
          cl.appendChild(h("span", { class: "chip" + (on ? " on" : ""), "aria-label": nm.name + (on ? " 담았어요" : "") }, [sp("", nm.emoji + (on ? "✅" : ""), true), sp("", " " + nm.name)]));
        });
        w.appendChild(cl);
      } else {
        var need = t.slots.filter(function (g) { return g.required; }), dots = "", i;
        var got = need.filter(function (g) { return S.isPicked(g.item) || (g.altOf && S.isPicked(g.altOf)); }).length;
        for (i = 0; i < need.length; i++) dots += i < got ? "●" : "○";
        w.appendChild(h("div", { class: "dots", role: "img", "aria-label": "필요한 재료 " + need.length + "개 중 " + got + "개", text: dots }));
      }
    }
    var grid = h("div", { class: "grid", role: "group", "aria-label": "재료 카드" });
    t.options.forEach(function (o) {
      var dis = S.disabledOption(o.id), inBasket = S.isPicked(o.id);
      var b = card(dis ? "done" : "", o.emoji, o.label, { "data-id": o.id, "aria-label": o.label + (inBasket ? " 담았어요" : dis ? " 이미 담았어요" : " 카드, 누르면 바구니에 담겨요") }, dis && !inBasket ? T("alreadyIn") : null);
      if (dis) b.disabled = true;
      b.addEventListener("click", function () { onPick(o, b); });
      grid.appendChild(b);
    });
    w.appendChild(grid); w.appendChild(feedbackNode());
    var dock = h("div", { class: "dock" });
    dock.appendChild(h("div", { class: "basket", role: "group", "aria-label": T("basket") }, [sp("", "🧺", true), sp("b-label", T("basket")), sp("", ui.basket.join(" "), true)]));
    if (t.multi || ui.phaseEnd) {
      var ready = t.multi ? S.canFinishPick() : ui.phaseEnd;
      var fb = h("button", { type: "button", class: "btn btn-xl " + (ready ? "btn-ok" : ""), id: "btnFinish", onclick: function () { if (!ready) return; if (t.multi) S.finishPick(); toPhase(2); } }, [sp("", "✅", true), sp("", T("allPicked"))]);
      if (!ready) fb.disabled = true;
      dock.appendChild(fb);
    }
    w.appendChild(dock);
    var sg = Sc.segsPick(t);
    show(w, { phase: 1, hint: hintBtn(S), question: true, qtext: sg[0].t, focus: null, noScroll: focusIdx !== undefined, readKey: readKeyOf(), segs: sg });
    var tgt;
    if (ui.phaseEnd && document.getElementById("btnFinish")) tgt = document.getElementById("btnFinish");
    else if (focusIdx !== undefined) { var bs = grid.querySelectorAll("button:not(:disabled)"); tgt = bs[Math.min(focusIdx, bs.length - 1)] || document.getElementById("btnFinish"); }
    else tgt = document.getElementById("prompt");
    if (tgt && tgt.focus) tgt.focus({ preventScroll: true });
    refreshGlow();
  }
  function onPick(o, el) {
    var S = ui.S, t = S.task(); if (!t) return;
    var btns = Array.prototype.slice.call(el.parentNode.querySelectorAll("button:not(:disabled)")), idx = btns.indexOf(el);
    var r = S.choose(o.id); if (!r) return;
    if (r.already) { say(r.praise, "good"); return; }
    if (!r.correct) { hwrong(Sc.cardName(o)); wrongFx(el); return; }
    hright(Sc.cardName(o), true);
    A.sound.ding(); ui.basket.push(o.emoji); ui.msg = { lines: r.praise, say: r.say, kind: "good" }; live(r.praise.join(" "));
    if (r.done) afterDone(); else renderPick(idx);
  }

  function renderPrep() {
    var S = ui.S, t = S.task(), d = S.diff, w = h("section", { class: "act" });
    w.appendChild(h("h1", { class: "prompt", id: "prompt", tabindex: "-1", text: t.prompt }));
    if (t.safety) w.appendChild(safetyBand(t.safety));
    var instr = Sc.prepInstr(t, Sc.prepMode(t)).screen;
    w.appendChild(h("p", { class: "hintline", id: "instr", text: instr }));
    var look = ui.look[t.target.id] || t.target.emoji, stage = h("div", { class: "stage" });
    var tg = h("button", { type: "button", class: "card target" + (t.done ? " morph" : ""), "data-id": "@target", "aria-label": t.target.name + " 누르기" }, [sp("big", t.done ? t.after : look, true), sp("lbl", t.target.name)]);
    tg.addEventListener("click", function () { onTarget(tg); });
    if (t.toolId && !t.done) stage.appendChild(sp("big fly", D.tools[t.toolId].emoji, true));
    stage.appendChild(tg); w.appendChild(stage);
    var tools = h("div", { class: "grid tools" + (t.awaitTarget || t.done ? " dim" : ""), role: "group", "aria-label": "도구", style: "max-width:30rem;margin:0 auto" });
    t.options.forEach(function (o) {
      var b = card(t.toolId === o.id ? "sel" : "", o.emoji, o.label, { "data-id": o.id, "aria-label": o.label + " 도구", "aria-pressed": t.toolId === o.id ? "true" : "false" });
      b.addEventListener("click", function () { onTool(o, b); }); tools.appendChild(b);
    });
    w.appendChild(tools); w.appendChild(feedbackNode());
    if (d.showProgress) {
      var dn = S.tasks.filter(function (x) { return x.done; }).map(function (x) { return x.target.emoji; }).join(" ");
      w.appendChild(h("div", { class: "dots", role: "img", "aria-label": "끝낸 손질 " + S.doneIndex() + "개 중 " + S.tasks.length + "개" }, [sp("", dn, true), sp("", " (" + S.doneIndex() + "/" + S.tasks.length + ")")]));
    }
    if (ui.phaseEnd) w.appendChild(h("div", { class: "btn-bar" }, [h("button", { type: "button", class: "btn btn-xl btn-ok", id: "btnNext", onclick: function () { toPhase(3); } }, [sp("", "🍳", true), sp("", T("toCook"))])]));
    var sg = Sc.segsPrep(t);
    show(w, { phase: 2, hint: hintBtn(S), question: true, qtext: sg[0].t, extra: sg[2].t, focus: null, noScroll: true, readKey: readKeyOf(), segs: sg });
    var f = ui.phaseEnd ? document.getElementById("btnNext") : document.getElementById("prompt");
    if (f) f.focus({ preventScroll: true });
    refreshGlow();
  }
  function onTool(o, el) {
    var S = ui.S, t = S.task(); if (!t || t.done) return;
    var r = S.choose(o.id); if (!r || r.already) return;
    if (!r.correct) { hwrong(Sc.cardName(o)); wrongFx(el); return; }
    hright(Sc.cardName(o), !!r.done);   // 손질이 끝나면 이름 + 칭찬, 아직 재료를 눌러야 하면 이름 + 다음 안내
    A.sound.ding(); ui.msg = { lines: r.praise, say: r.say, kind: "good" };
    if (r.done) completePrep(t); else { renderPrep(); live(r.praise.join(" ")); }
  }
  function onTarget(el) {
    var S = ui.S, t = S.task(); if (!t) return;
    var r = S.tapTarget(); if (!r || r.already) return;
    var tn = clean1(t.target.say != null ? t.target.say : t.target.name);
    if (r.needTool) { hspeak([tn, Sc.v("pickToolFirst")]); say(r.praise, "oops"); A.sound.pong(); shake(el); return; }
    hright(tn, true);
    A.sound.ding(); ui.msg = { lines: r.praise, say: r.say, kind: "good" }; completePrep(t);
  }
  function completePrep(t) {
    var S = ui.S; ui.look[t.target.id] = t.after;
    if (S.idx >= S.tasks.length - 1) { ui.phaseEnd = true; renderPrep(); live(ui.msg.lines.join(" ")); return; }
    renderPrep(); live(ui.msg.lines.join(" "));
    afterSpeech(function () { S.next(); ui.msg = null; renderPrep(); });   // 변화 애니메이션을 보여 준 뒤 자동으로 다음 (1.5초, 칭찬을 읽는 중이면 끝날 때까지 조금 더)
  }

  function heatChip(t) {
    var n = t ? t.heat : 0, fire = "", i; for (i = 0; i < n; i++) fire += "🔥";
    return h("div", { class: "chip-big", "aria-label": T("heat" + n) }, [sp("em", n ? fire : "⚫", true), sp("", T("heat" + n))]);
  }
  function timeChip(t) {
    if (!t || !t.time) return null;
    return h("div", { class: "chip-big", "aria-label": T("time_" + t.time) }, [sp("em", "⏱️", true), sp("", T("time_" + t.time))]);
  }
  function renderCook() {
    var S = ui.S, t = S.task(), w = h("section", { class: "act" });
    var done = S.tasks.filter(function (x) { return x.done; }), last = done.length ? done[done.length - 1] : null;
    w.appendChild(h("h1", { class: "prompt", id: "prompt", tabindex: "-1", text: ui.phaseEnd ? t.label : T("cookQ") }));
    if (t.safety && !ui.phaseEnd) w.appendChild(safetyBand(t.safety));
    var stage = h("div", { class: "cookstage" }, [sp("vessel", S.recipe.vessel || "🍳", true)]);
    var flat = done.filter(function (x) { return !x.stack; }), stk = done.filter(function (x) { return x.stack; });
    if (flat.length) stage.appendChild(h("div", { class: "layers" }, flat.map(function (x) { return sp(last === x ? "pulse-pop" : "", x.art, true); })));
    if (stk.length) stage.appendChild(h("div", { class: "stack", role: "img", "aria-label": "쌓은 재료 " + stk.length + "층" }, stk.map(function (x) { return sp(last === x ? "pulse-pop" : "", x.art, true); })));
    var info = (t.awaitTimer || ui.phaseEnd) ? t : last;
    stage.appendChild(h("div", { class: "chips" }, [heatChip(info), timeChip(info)])); w.appendChild(stage);
    if (t.awaitTimer) {
      w.appendChild(h("div", { class: "clock", "aria-hidden": "true" }, [h("i")]));
      w.appendChild(h("p", { class: "hintline", text: T("timerNote") }));
      w.appendChild(h("div", { class: "btn-bar" }, [h("button", { type: "button", class: "btn btn-xl btn-ok", "data-id": "@timer", id: "btnTimer", onclick: function () {
        var r = S.timerDone(); if (!r) return; A.sound.ding(); ui.msg = { lines: r.praise, say: r.say, kind: "good" }; hright("", true); afterDone(); } }, [sp("", "⏱️", true), sp("", T("timerDone"))])]));
    } else if (!ui.phaseEnd) {
      var o = h("div", { class: "opts-cook", role: "group", "aria-label": "보기" });
      t.options.forEach(function (op) {
        var b = card("", op.emoji, op.label, { "data-id": op.id, "aria-label": op.label });
        b.addEventListener("click", function () { onCook(op, b); }); o.appendChild(b);
      });
      w.appendChild(o);
    }
    w.appendChild(feedbackNode());
    if (ui.phaseEnd) w.appendChild(h("div", { class: "btn-bar" }, [h("button", { type: "button", class: "btn btn-xl btn-ok", id: "btnNext", onclick: function () { toPhase(4); } }, [sp("", "🎉", true), sp("", T("next"))])]));
    var sg = Sc.segsCook(t, ui.phaseEnd);
    show(w, { phase: 3, hint: hintBtn(S), question: !ui.phaseEnd, qtext: Sc.v("cookQ"), extra: sg[2].t, focus: null, noScroll: true, readKey: readKeyOf(), segs: sg });
    var f = ui.phaseEnd ? document.getElementById("btnNext") : t.awaitTimer ? document.getElementById("btnTimer") : document.getElementById("prompt");
    if (f) f.focus({ preventScroll: true });
    refreshGlow();
  }
  function onCook(op, el) {
    var S = ui.S, r = S.choose(op.id); if (!r || r.already) return;
    if (!r.correct) { hwrong(Sc.cardName(op)); wrongFx(el); return; }
    hright(Sc.cardName(op), !r.awaitTimer);   // 시계를 기다리는 단계는 칭찬 대신 시계 안내가 이어짐
    A.sound.ding(); ui.msg = { lines: r.praise, say: r.say, kind: "good" }; live(r.praise.join(" "));
    if (r.awaitTimer) { renderCook(); return; }
    afterDone();
  }

  /* ---------- 완성 ---------- */
  function confetti() {
    var c = document.getElementById("confetti"); c.textContent = "";
    var cols = ["#F6D58E", "#BFE3C8", "#BBD3F5", "#F5C6A5", "#E2CFF2"];
    var reduce = settings().reducedMotion || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    var n = reduce ? 5 : 14;
    for (var i = 0; i < n; i++) {
      var s = h("span", { style: "left:" + Math.round(5 + (i * 97 / n) % 90) + "%;background:" + cols[i % cols.length] + ";animation-delay:" + (i % 5) * 0.25 + "s" });
      if (reduce) { s.textContent = "⭐"; s.style.background = "none"; s.style.width = "auto"; s.style.top = (10 + (i * 13) % 40) + "%"; }
      c.appendChild(s);
    }
    later(function () { c.textContent = ""; }, 5500);
  }
  function renderDone() {
    var S = ui.S, r = S.recipe, pr = S.donePraise(), w = h("section", { class: "finish" }), pv = !!r.preview, fin = ui.stamped || pv;   // pv: 미리 해보기(도장 없음)
    w.appendChild(h("div", { class: "big", "aria-hidden": "true", text: r.result.emoji }));
    w.appendChild(h("h1", { class: "prompt", id: "prompt", tabindex: "-1", text: pr[0] }));
    w.appendChild(h("p", { class: "hintline", text: pr[1] }));
    var qr = null;   // 나의 요리판: 요리를 하나 완성하면 별 칸이 하나 채워진다 (미리 해보기는 세지 않음). 한 요리당 1번만 센다
    if (!pv && settings().questOn) { if (!S.questRes) S.questRes = A.store.addQuest(settings().questCount); qr = S.questRes; }
    var qgain = !!qr && qr.after > qr.before, qfull = !!qr && qr.after >= qr.n && qgain;
    if (qr) w.appendChild(questBoard(qinfo(qr.after), { compact: true, pop: qgain && !ui.fx ? qr.before : -1, note: qgain ? T("questFilled") + " (" + qr.after + "/" + qr.n + ")" : null }));
    if (!fin) {
      w.appendChild(h("button", { type: "button", class: "btn btn-xl btn-ok", id: "btnStamp", onclick: function () { if (pv) return; A.store.addStamp(r.id); ui.stamped = true; A.sound.ding(); renderDone(); live(T("stamped")); } }, [sp("", "⭐", true), sp("", T("stamp"))]));
    } else {
      if (!pv) w.appendChild(h("div", { class: "stamp-in", "aria-hidden": "true", text: "⭐" }));
      w.appendChild(h("p", { class: "hintline", text: pv ? T("previewDone") : T("stamped") }));
      if (!pv && !A.store.isOk()) w.appendChild(h("p", { class: "hintline", text: "⚠️ " + T("storageFail") }));
      w.appendChild(h("h2", { class: "prompt", text: T("summary") }));
      w.appendChild(h("ol", { class: "summary" }, S.summary().map(function (x) { return h("li", { "data-say": Sc.clean(x.say != null ? x.say : x.text) }, [sp("em", x.emoji, true), sp("", x.text)]); })));
      if (pv) w.appendChild(h("div", { class: "btn-bar" }, [h("button", { type: "button", class: "btn btn-xl btn-primary", id: "btnBackForm", onclick: function () { A.go("#/foodedit"); } }, [sp("", "↩️", true), sp("", T("backToForm"))])]));
      else if (qfull) w.appendChild(h("div", { class: "btn-bar" }, [   // 칸을 모두 채웠으면 보상 화면으로
        h("button", { type: "button", class: "btn btn-xl btn-ok", id: "btnReward", onclick: function () { A.go("#/reward"); } }, [sp("", qinfo(qr.after).emoji, true), sp("", T("questGet"))]),
        h("button", { type: "button", class: "btn btn-xl", id: "btnToSelect", onclick: function () { A.go("#/select"); } }, [sp("", "🏠", true), sp("", T("toSelect"))])]));
      else w.appendChild(h("div", { class: "btn-bar" }, [
        h("button", { type: "button", class: "btn btn-xl btn-primary", id: "btnToSelect", onclick: function () { A.go("#/select"); } }, [sp("", "🏠", true), sp("", T("toSelect"))]),
        h("button", { type: "button", class: "btn btn-xl", id: "btnToRecord", onclick: function () { A.go("#/record"); } }, [sp("", "📄", true), sp("", T("toRecord"))])]));
    }
    var dsg = Sc.doneSegs(S, qr ? { gain: qgain, full: qfull, after: qr.after, n: qr.n } : null);   // 칭찬, 완성 문구, (별이 채워졌으면) 요리판 안내
    if (ui.stamped && !pv) dsg.push({ k: "st", t: Sc.v("stamped") });
    show(w, { phase: 4, hint: null, segs: dsg, autoText: Sc.join([dsg[0].t, dsg[1].t]), readKey: "done:" + r.id, screen: "done", focus: fin ? w.querySelector("#btnReward, #btnToSelect, #btnBackForm") : w.querySelector("#btnStamp"), noScroll: fin, noSpeak: fin && !help(), say: true });
    if (!ui.fx) { ui.fx = true; confetti(); A.sound.ding(); }
  }

  /* ---------- 기록(인쇄) ---------- */
  function record() {
    ui.S = null; var st = A.store.stamps(), nm = A.store.name(), d = new Date();
    var ds = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
    var w = h("section", { class: "record" });
    w.appendChild(h("h1", { id: "prompt", tabindex: "-1", text: T("recordTitle") + " 📄" }));
    w.appendChild(h("div", { class: "sheet-head" }, [h("span", {}, [T("recordName") + ": ", h("span", { class: "name-line", text: nm || "" })]), h("span", { text: T("recordDate") + ": " + ds })]));
    var made = h("section", { class: "made" });
    D.recipes.forEach(function (r) { made.appendChild(h("span", { text: r.emoji + " " + r.name + " " + (st[r.id] ? "⭐ " + T("doneCard") : "(" + T("notYet") + ")") })); });
    w.appendChild(made);
    var rq = qinfo();   // 나의 요리판 진행을 작게
    if (rq) { var rs = ""; for (var qi2 = 0; qi2 < rq.n; qi2++) rs += qi2 < rq.filled ? "⭐" : "☆"; w.appendChild(h("p", { class: "questrec", id: "recQuest", text: T("questTitle") + ": " + rs + " (" + rq.filled + "/" + rq.n + ")" })); }
    var wl = A.store.wishes();
    if (wl.length) w.appendChild(h("section", { class: "wishlist" }, [h("h2", { text: T("wishRecord") }), h("p", { id: "recWishes", text: wl.join(", ") })]));
    D.recipes.forEach(function (r) {
      if (!st[r.id]) return;
      var S = A.Engine.start(D, TX, r.id, "normal", {}, function () { return 0.5; });   // 인쇄 기록은 쉬움 간소 버전이 아니라 전체 순서
      w.appendChild(h("section", { class: "dishbox" }, [h("h2", { text: r.emoji + " " + r.name + " ⭐ " + st[r.id] }), h("ol", {}, S.summary().map(function (x) { return h("li", { text: x.text }); }))]));
    });
    w.appendChild(h("div", { class: "btn-bar noprint" }, [
      h("button", { type: "button", class: "btn btn-xl btn-primary", id: "btnPrint", onclick: function () { window.print(); } }, [sp("", "🖨️", true), sp("", T("print"))]),
      h("button", { type: "button", class: "btn btn-xl", onclick: function () { A.go("#/select"); } }, [sp("", "↩️", true), sp("", T("back"))])]));
    show(w, { noSpeak: true, say: true });
  }

  /* ---------- 선생님 설정 ---------- */
  function teacher() {
    var s = settings(), w = h("section", { class: "teacher" });
    w.appendChild(h("h1", { id: "prompt", tabindex: "-1", text: "⚙️ " + T("t_title") }));
    var sec = h("section"); sec.appendChild(h("h2", { text: T("t_difficulty") }));
    var ch = h("div", { class: "choice", role: "group" });
    ["easy", "normal", "challenge"].forEach(function (k) {
      ch.appendChild(h("button", { type: "button", class: "btn", "data-diff": k, "aria-pressed": s.difficulty === k ? "true" : "false", onclick: function () { A.store.setSetting("difficulty", k); ui.applySettings(); teacher(); document.querySelector('[data-diff="' + k + '"]').focus(); } },
        [sp("", (s.difficulty === k ? "✅ " : "") + D.difficulty[k].label), sp("desc", D.difficulty[k].desc)]));
    });
    sec.appendChild(ch); w.appendChild(sec);
    var sec2 = h("section");
    [["reducedMotion", "t_reducedMotion"], ["oneTapPrep", "t_oneTap"], ["challengeHelp", "t_challengeHelp"]].forEach(function (p) {
      var cb = h("input", { type: "checkbox", id: "cb_" + p[0] }); cb.checked = !!s[p[0]];
      cb.addEventListener("change", function () { A.store.setSetting(p[0], cb.checked); ui.applySettings(); });
      sec2.appendChild(h("label", { class: "chk" }, [cb, sp("", T(p[1]))]));
    });
    w.appendChild(sec2);
    // 글 읽기 도움: 자동(쉬움이면 켜짐) / 켬 / 끔. 선생님이 고른 켬·끔이 항상 먼저
    var secH = h("section", { id: "helpSec" }), hs = A.speech.status();
    secH.appendChild(h("h2", { text: T("t_readHelp") }));
    var hm = s.readHelpMode, hch = h("div", { class: "choice", role: "group", "aria-label": T("t_readHelp") });
    [["auto", "t_helpAuto", "t_helpAutoDesc"], ["on", "t_helpOn", "t_helpOnDesc"], ["off", "t_helpOff", "t_helpOffDesc"]].forEach(function (p) {
      hch.appendChild(h("button", { type: "button", class: "btn", "data-help": p[0], "aria-pressed": hm === p[0] ? "true" : "false", onclick: function () {
        A.store.setSetting("readHelpMode", p[0]); ui.applySettings(); teacher(); var c = document.querySelector('[data-help="' + p[0] + '"]'); if (c) c.focus(); } },
        [sp("", (hm === p[0] ? "✅ " : "") + T(p[1])), sp("desc", T(p[2]))]));
    });
    secH.appendChild(hch);
    var why = hm === "auto" ? T("t_helpWhyAuto", { d: D.difficulty[s.difficulty].label }) : hm === "on" ? T("t_helpWhyOn") : T("t_helpWhyOff");
    secH.appendChild(h("p", { class: "voice-state " + (s.readHelp ? "ok" : "bad2"), id: "helpNow", "data-now": s.readHelp ? "on" : "off", text: T("t_helpNow") + ": " + (s.readHelp ? T("t_helpNowOn") : T("t_helpNowOff")) + " " + why }));
    secH.appendChild(h("p", { class: "desc", text: T("t_readHelpNote") }));
    secH.appendChild(h("p", { class: "desc", text: T("t_readHelpAuto") }));
    secH.appendChild(h("p", { class: "voice-state" + (hs === "ready" ? " ok" : " bad"), id: "helpVoice", "data-status": hs, text: hs === "ready" ? T("t_readHelpOk") : T("t_readHelpBad") }));
    secH.appendChild(h("button", { type: "button", class: "btn btn-primary", id: "btnAudit", onclick: function () { A.go("#/audit"); } }, [sp("", "🔍", true), sp("", T("t_auditOpen"))]));
    w.appendChild(secH);
    var sec3 = h("section"), vs = A.speech.status();
    sec3.appendChild(h("h2", { text: T("t_voiceStatus") }));
    var vt = vs === "ready" ? "✅ " + T("t_voiceReady") + (A.speech.voiceName() ? " (" + A.speech.voiceName() + ")" : "") : vs === "no-ko" ? "⚠️ " + T("t_voiceNoKo") : "❌ " + T("t_voiceUnsupported");
    sec3.appendChild(h("p", { id: "voiceStatus", "data-status": vs, text: vt }));
    sec3.appendChild(h("button", { type: "button", class: "btn", id: "btnVoiceTest", onclick: function () { A.speech.unlock(); A.sound.unlock(); A.sound.ding(); A.speech.speak("안녕하세요. 소리 시험이에요", true); } }, [sp("", "🔊", true), sp("", T("t_voiceTest"))]));
    if (!A.store.isOk()) sec3.appendChild(h("p", { text: "⚠️ " + T("storageFail") }));
    w.appendChild(sec3);
    // 나의 요리판 (요리 퀘스트 + 보상)
    var secQ = h("section", { id: "questSec" }), qd = A.store.quest();
    secQ.appendChild(h("h2", { text: T("t_questTitle") }));
    secQ.appendChild(h("p", { class: "desc", text: T("t_questNote") }));
    var cbq = h("input", { type: "checkbox", id: "cb_questOn" }); cbq.checked = !!s.questOn;
    cbq.addEventListener("change", function () { A.store.setSetting("questOn", cbq.checked); });
    secQ.appendChild(h("label", { class: "chk" }, [cbq, sp("", T("t_questOn"))]));
    secQ.appendChild(h("p", { class: "desc", text: T("t_questCount") }));
    var qch = h("div", { class: "choice small", role: "group", "aria-label": T("t_questCount") });
    [2, 3, 4, 5, 6].forEach(function (n) {
      qch.appendChild(h("button", { type: "button", class: "btn", "data-qcount": String(n), "aria-pressed": s.questCount === n ? "true" : "false", onclick: function () { A.store.setSetting("questCount", n); teacher(); var b = document.querySelector('[data-qcount="' + n + '"]'); if (b) b.focus(); } }, [sp("", (s.questCount === n ? "✅ " : "") + n + "개")]));
    });
    secQ.appendChild(qch);
    secQ.appendChild(h("p", { class: "desc", text: T("t_rewardEmoji") }));
    var rch = h("div", { class: "choice small", role: "group", "aria-label": T("t_rewardEmoji") });
    ["🎁", "🏆", "🎉", "🍰", "🍪", "🍦", "🌟", "👨‍🍳", "🥇", "🧁"].forEach(function (e) {
      rch.appendChild(h("button", { type: "button", class: "btn", "data-reward": e, "aria-label": T("t_rewardEmoji") + " " + e, "aria-pressed": s.rewardEmoji === e ? "true" : "false", onclick: function () { A.store.setSetting("rewardEmoji", e); teacher(); var b = document.querySelector('[data-reward="' + e + '"]'); if (b) b.focus(); } }, [sp("", e, true)]));
    });
    secQ.appendChild(rch);
    var rin = h("input", { type: "text", id: "rewardEmojiInput", class: "t-in", maxlength: "20", autocomplete: "off", "aria-label": T("t_rewardEmojiOwn"), placeholder: T("t_rewardEmojiOwn"), value: s.rewardEmoji });
    var rmsg = h("p", { class: "desc", id: "rewardMsg", role: "status", "aria-live": "polite" });
    rin.addEventListener("change", function () {
      var v = A.store.cleanEmoji(rin.value);
      if (!v) { rmsg.textContent = T("t_rewardEmojiBad"); rin.value = settings().rewardEmoji; return; }
      A.store.setSetting("rewardEmoji", v); teacher(); var c = document.getElementById("rewardEmojiInput"); if (c) c.focus();
    });
    secQ.appendChild(h("div", { class: "t-row" }, [rin])); secQ.appendChild(rmsg);
    secQ.appendChild(h("p", { class: "desc", text: T("t_rewardText") }));
    var tin = h("input", { type: "text", id: "rewardTextInput", class: "t-in", maxlength: "40", autocomplete: "off", "aria-label": T("t_rewardText"), placeholder: T("rewardDefault"), value: s.rewardText });
    var tcnt = h("span", { class: "desc", id: "rewardTextCnt" }), tprev = h("p", { class: "desc", id: "rewardPreview" });
    function paintReward() { var v = A.store.cleanRewardText(tin.value) ; tcnt.textContent = " " + A.Rules.lineLen(tin.value) + "/15"; var st = settings(); tprev.textContent = "▶ " + st.rewardEmoji + " " + (st.rewardText || T("rewardDefault")); }
    tin.addEventListener("input", function () { tcnt.textContent = " " + A.Rules.lineLen(tin.value) + "/15"; });
    tin.addEventListener("change", function () {
      var raw = tin.value, v = A.store.cleanRewardText(raw); rmsg.textContent = A.Rules.lineLen(raw) > 20 ? T("t_rewardTextCut") : "";
      A.store.setSetting("rewardText", v); tin.value = v; paintReward();
    });
    secQ.appendChild(h("div", { class: "t-row" }, [tin, tcnt])); secQ.appendChild(tprev); paintReward();
    secQ.appendChild(h("p", { class: "desc", id: "rewardPrivacy", text: T("t_rewardPrivacy") }));
    secQ.appendChild(h("p", { class: "desc", id: "questNow", text: T("t_questNow") + ": " + Math.min(qd.done, s.questCount) + "/" + s.questCount }));
    secQ.appendChild(h("p", { class: "desc", text: T("t_questResetNote") }));
    secQ.appendChild(h("button", { type: "button", class: "btn", id: "btnQuestReset", onclick: function () { A.go("#/questreset"); } }, [sp("", "🔄", true), sp("", T("t_questReset"))]));
    w.appendChild(secQ);
    var secF = h("section", { id: "foodSec" }), nBad = A.library.badCount();
    secF.appendChild(h("h2", { text: T("t_foodTitle") + " (" + A.library.count() + ")" }));
    secF.appendChild(h("p", { class: "desc", text: T("t_foodNote") }));
    if (nBad) secF.appendChild(h("p", { class: "desc", id: "foodBad", text: "⚠️ " + T("t_foodBad", { n: nBad }) }));
    secF.appendChild(h("div", { class: "btn-bar" }, [
      h("button", { type: "button", class: "btn btn-primary", id: "btnFoods", onclick: function () { A.go("#/foods"); } }, [sp("", "➕", true), sp("", T("t_foodBtn"))]),
      h("button", { type: "button", class: "btn", id: "btnPack", onclick: function () { A.go("#/pack"); } }, [sp("", "📦", true), sp("", T("t_packBtn"))])]));
    w.appendChild(secF);
    var secW = h("section", { id: "wishSec" }), wl = A.store.wishes();
    secW.appendChild(h("h2", { text: T("t_wishTitle") + " (" + wl.length + ")" }));
    secW.appendChild(h("p", { class: "desc", text: T("t_wishNote") }));
    if (!wl.length) secW.appendChild(h("p", { id: "wishNone", text: T("t_wishNone") }));
    else {
      var ul = h("ul", { class: "wish-list" });
      wl.forEach(function (x, i) {
        ul.appendChild(h("li", {}, [sp("", x), h("button", { type: "button", class: "btn btn-small", "data-wish-make": String(i), "aria-label": x + " " + T("t_wishMake"), onclick: function () { A.editor.startNew(x); } }, [sp("", "🍳", true), sp("", T("t_wishMake"))]), h("button", { type: "button", class: "btn btn-small", "data-wish-del": String(i), "aria-label": x + " " + T("t_wishDel"), onclick: function () { A.store.removeWish(i); teacher(); } }, [sp("", "🗑️", true), sp("", T("t_wishDel"))])]));
      });
      secW.appendChild(ul);
      secW.appendChild(h("button", { type: "button", class: "btn", id: "btnWishClear", onclick: function () { A.go("#/wishclear"); } }, [sp("", "🗑️", true), sp("", T("t_wishClear"))]));
    }
    w.appendChild(secW);
    var sec4 = h("section"); sec4.appendChild(h("p", { class: "desc", text: T("t_resetNote") }));
    sec4.appendChild(h("button", { type: "button", class: "btn", id: "btnReset2", onclick: function () { ui.resetBack = "#/teacher"; A.go("#/reset"); } }, [sp("", "🔄", true), sp("", T("reset"))]));
    w.appendChild(sec4);
    w.appendChild(h("div", { class: "btn-bar" }, [h("button", { type: "button", class: "btn btn-xl btn-primary", id: "btnBackStart", onclick: function () { A.go("#/start"); } }, [sp("", "↩️", true), sp("", T("back"))])]));
    show(w, { noSpeak: true });
  }
  function reset() {
    var w = h("section", { class: "finish" });
    w.appendChild(h("h1", { class: "prompt", id: "prompt", tabindex: "-1", text: T("areYouSure") + " 🤔" }));
    w.appendChild(h("p", { class: "hintline", text: T("t_confirmReset") }));
    w.appendChild(h("div", { class: "btn-bar" }, [
      h("button", { type: "button", class: "btn btn-xl", id: "btnNo", onclick: function () { A.go(ui.resetBack || "#/select"); } }, [sp("", "🙂", true), sp("", T("no"))]),
      h("button", { type: "button", class: "btn btn-xl btn-primary", id: "btnYes", onclick: function () { A.store.clearProgress(); ui.S = null; A.go("#/select"); } }, [sp("", "🗑️", true), sp("", T("yes"))])]));
    show(w, { speech: T("areYouSure"), say: true });
  }

  function reward() {
    ui.S = null; var qi = qinfo();
    if (!qi || !qi.full) { A.go("#/select"); return; }
    var w = h("section", { class: "finish reward" }), great = T("rewardGreat"), praise = T("rewardPraise", { n: qi.n });
    // 읽는 글: 칭찬 -> 보상 문구(교사가 적은 글 그대로, 비었으면 기본 칭호). 그림 글자는 speak()가 빼고 읽는다. 문장부호는 그대로 둔다
    var say1 = function (t) { return String(t).replace(/[\p{Extended_Pictographic}️‍]/gu, "").replace(/\s+/g, " ").trim(); };
    var full = say1(great) + " " + say1(A.TS("rewardPraise", { n: qi.n })) + ". " + say1(qi.text);   // 칭찬의 개수는 우리말로, 교사가 적은 보상 문구는 그대로
    w.appendChild(h("div", { class: "big", "aria-hidden": "true", text: qi.emoji }));
    var grp = [h("h1", { class: "prompt", id: "prompt", tabindex: "-1", text: qi.text }), h("p", { class: "hintline", text: great }), h("p", { class: "hintline", text: praise })];
    if (help()) {   // 글 읽기 도움: 🔊 하나가 칭찬과 보상 문구를 이어서 읽는다 (글을 눌러도 같음)
      var gd = h("div", { class: "say-group say-text" }, grp);
      gd.addEventListener("click", function () { A.speech.speak(full, true); });
      w.appendChild(h("div", { class: "say-row" }, [gd, sayBtn(function () { return full; })]));
    } else grp.forEach(function (e) { w.appendChild(e); });
    w.appendChild(h("div", { class: "btn-bar" }, [
      h("button", { type: "button", class: "btn btn-xl btn-primary", id: "btnQuestRestart", onclick: function () { A.store.resetQuest(); A.go("#/select"); } }, [sp("", "🔄", true), sp("", T("questRestart"))]),
      h("button", { type: "button", class: "btn btn-xl", id: "btnToSelect", onclick: function () { A.go("#/select"); } }, [sp("", "🏠", true), sp("", T("toSelect"))])]));
    show(w, { speech: full, say: true, focus: w.querySelector("#btnQuestRestart") });
    confetti();
  }
  function questReset() {
    var w = h("section", { class: "finish" });
    w.appendChild(h("h1", { class: "prompt", id: "prompt", tabindex: "-1", text: T("areYouSure") + " 🤔" }));
    w.appendChild(h("p", { class: "hintline", text: T("t_questResetConfirm") }));
    w.appendChild(h("div", { class: "btn-bar" }, [
      h("button", { type: "button", class: "btn btn-xl", id: "btnNo", onclick: function () { A.go("#/teacher"); } }, [sp("", "🙂", true), sp("", T("no"))]),
      h("button", { type: "button", class: "btn btn-xl btn-primary", id: "btnYes", onclick: function () { A.store.resetQuest(); A.go("#/teacher"); } }, [sp("", "🗑️", true), sp("", T("yes"))])]));
    show(w, { noSpeak: true });
  }

  function wishClear() {
    var w = h("section", { class: "finish" });
    w.appendChild(h("h1", { class: "prompt", id: "prompt", tabindex: "-1", text: T("areYouSure") + " 🤔" }));
    w.appendChild(h("p", { class: "hintline", text: T("t_wishConfirm") }));
    w.appendChild(h("div", { class: "btn-bar" }, [
      h("button", { type: "button", class: "btn btn-xl", id: "btnNo", onclick: function () { A.go("#/teacher"); } }, [sp("", "🙂", true), sp("", T("no"))]),
      h("button", { type: "button", class: "btn btn-xl btn-primary", id: "btnYes", onclick: function () { A.store.clearWishes(); A.go("#/teacher"); } }, [sp("", "🗑️", true), sp("", T("yes"))])]));
    show(w, { noSpeak: true });
  }
  ui.h = h; ui.sp = sp; ui.show = show; ui.live = live; ui.later = later;
  A.screens = { reward: reward, questReset: questReset, wishClear: wishClear, start: start, select: select, cook: cook, record: record, teacher: teacher, reset: reset };
  ui.listen = function () {
    if (A.speech.status() !== "ready") say([T("noVoiceTap")], "good");
    if (ui.speech) A.speech.speak(ui.speech, true);
  };
  ui.hint = function () { if (ui.hintFn) ui.hintFn(); };
})();
