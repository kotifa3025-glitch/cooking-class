/* app.js - 해시 라우터, 부팅, 자료 검증 알림 */
(function () {
  var A = window.CookApp, D = window.COOK_DATA;
  A.dataErrors = [];
  if (A.library && A.library.badCount()) A.dataErrors.push("추가한 요리 " + A.library.badCount() + "개를 읽을 수 없어요");
  function plain(s) { return String(s).replace(/\{\w+\}/g, "소시지"); }   // {sausage} 같은 자리표시자는 3글자로 계산
  function validate() {
    var e = A.dataErrors;
    if (!D || !D.recipes) { e.push("recipes.js 문법 확인"); return; }
    D.recipes.forEach(function (r) {
      r.ingredients.forEach(function (g) { if (!D.items[g.item]) e.push(r.name + " 재료 " + g.item + " 없음"); });
      r.prep.forEach(function (p, i) {
        if (!D.tools[p.tool]) e.push(r.name + " 손질 " + (i + 1) + "번 도구 없음");
        if (plain(p.label).length > 20) e.push(r.name + " 손질 " + (i + 1) + "번 문구가 길어요");
      });
      r.cook.forEach(function (c, i) { if (plain(c.label).length > 20) e.push(r.name + " 요리 " + (i + 1) + "번 문구가 길어요"); });
    });
  }
  A.go = function (hash) { if (location.hash === hash) route(); else location.hash = hash; };
  function route() {
    var hs = location.hash || "#/start", p = hs.replace(/^#\//, "").split("/");
    try {
      A.ui.applySettings();
      var sc = A.screens;
      if (p[0] === "select") sc.select();
      else if (p[0] === "cook") sc.cook(p[1], parseInt(p[2], 10) || 1);
      else if (p[0] === "record") sc.record();
      else if (p[0] === "teacher") sc.teacher();
      else if (p[0] === "reset") sc.reset();
      else if (p[0] === "reward") sc.reward();
      else if (p[0] === "questreset") sc.questReset();
      else if (p[0] === "wishclear") sc.wishClear();
      else if (p[0] === "foods") sc.foods();
      else if (p[0] === "foodedit") sc.foodEdit();
      else if (p[0] === "foodnew") sc.foodNew();
      else if (p[0] === "fooddel") sc.foodDel(p[1]);
      else if (p[0] === "pack") sc.pack();
      else if (p[0] === "audit") sc.audit();
      else sc.start();
    } catch (err) { showFatal("화면을 열 수 없어요. recipes.js 문법 확인: " + err.message); }
  }
  function showFatal(msg) {
    var f = document.getElementById("fatal"); f.hidden = false; f.setAttribute("role", "alert");
    f.style.cssText = "position:fixed;left:0;right:0;bottom:0;background:#FFE3A3;color:#1F2933;padding:1rem;font-size:1rem;z-index:99";
    f.textContent = "⚠️ " + msg;
  }
  window.addEventListener("error", function (ev) { showFatal("오류가 있어요. recipes.js 문법 확인 (" + (ev.message || "") + ")"); });
  window.addEventListener("hashchange", route);
  // 브라우저는 사용자가 화면을 누르기 전에는 소리를 막는다. 페이지를 연 뒤 처음 누르거나 키를 누를 때 소리를 허용하고,
  // 시작 화면이면 안내를 읽는다(글 읽기 도움이 켜져 있을 때). 시작 버튼·🔊를 누른 경우는 그 동작이 따로 읽는다.
  function firstGesture(e) {
    document.removeEventListener("pointerdown", firstGesture, true); document.removeEventListener("keydown", firstGesture, true);
    var was = A.speech.started(); A.speech.unlock();
    if (!was && A.ui.onFirstGesture) A.ui.onFirstGesture(e);
  }
  document.addEventListener("pointerdown", firstGesture, true); document.addEventListener("keydown", firstGesture, true);
  document.getElementById("btnHome").addEventListener("click", function () { A.speech.stop(); A.go("#/start"); });
  document.getElementById("btnListen").addEventListener("click", function () { A.ui.listen(); });
  document.getElementById("btnHint").addEventListener("click", function () { A.ui.hint(); });
  if (!window.COOK_DATA) showFatal("recipes.js 문법 확인");
  else { validate(); route(); }
})();
