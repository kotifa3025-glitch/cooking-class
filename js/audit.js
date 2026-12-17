/* audit.js - 선생님 설정 > "음성 점검": 모든 요리의 모든 단계에서 읽을 문장을 목록으로 보여 주고, 눌러서 들어볼 수 있게 한다.
   목록은 js/script.js(소리 대본)가 만든다: 실제 읽기와 같은 함수를 쓰므로 점검이 실제 동작과 어긋나지 않는다.
   글은 모두 textContent로만 넣는다(교사가 추가한 요리의 문구에 HTML이 있어도 글자로만 보임). */
(function () {
  var A = window.CookApp, ui = A.ui, h = ui.h, sp = ui.sp, T = A.T;
  var st = A.audit = { diff: "easy" };   // 어느 난이도 기준으로 보는지 (쉬움이 기본: 쉬움에서 실제로 나오는 단계만)
  function diffLabel(k) { return window.COOK_DATA.difficulty[k].label; }

  function rowNode(r) {
    var li = h("li", { class: "au-row" + (r.say ? "" : " au-bad") });
    var main = h("div", { class: "au-main" });
    main.appendChild(h("div", { class: "au-what", text: r.what }));
    if (r.say) main.appendChild(h("div", { class: "au-say", text: r.say }));
    else main.appendChild(h("div", { class: "au-empty", role: "alert", text: "⚠️ " + T("t_auditEmpty") }));
    var meta = h("div", { class: "au-meta" });
    meta.appendChild(h("span", { class: "au-when", text: r.when }));
    if (r.screen && r.screen !== r.say) meta.appendChild(h("span", { class: "au-screen", text: "화면: " + r.screen }));
    if (/[0-9]/.test(r.say)) meta.appendChild(h("span", { class: "au-digit", text: "⚠️ " + T("t_auditDigits") }));
    main.appendChild(meta);
    li.appendChild(main);
    var b = h("button", { type: "button", class: "btn au-play", "aria-label": T("t_auditPlay") + ": " + (r.say || r.what), onclick: function () { A.speech.unlock(); A.speech.speak(r.say, true); } }, [sp("", "▶", true), sp("", T("t_auditPlay"))]);
    if (!r.say) b.disabled = true;
    li.appendChild(b);
    return li;
  }
  function groupsNode(groups) {
    var box = h("div", { class: "au-groups" });
    groups.forEach(function (g) {
      if (!g.rows.length) return;
      box.appendChild(h("h3", { class: "au-gt", text: g.title }));
      var ul = h("ul", { class: "au-list" });
      g.rows.forEach(function (r) { ul.appendChild(rowNode(r)); });
      box.appendChild(ul);
    });
    return box;
  }
  // 접어 둔 목록: 처음 펼칠 때 내용을 만든다 (요리가 많아도 화면이 무겁지 않게)
  function fold(id, title, res, bad) {
    var d = h("details", { class: "au-fold" + (bad ? " au-foldbad" : ""), "data-audit": id }), done = false;
    d.appendChild(h("summary", { text: title }));
    function fill() { if (done) return; done = true; d.appendChild(groupsNode(res.groups)); }
    d.addEventListener("toggle", function () { if (d.open) fill(); });
    return d;
  }

  A.screens.audit = function () {
    var D = window.COOK_DATA, TX = window.COOK_TEXT, s = A.store.settings();
    var w = h("section", { class: "teacher audit" });
    w.appendChild(h("h1", { id: "prompt", tabindex: "-1", text: "🔍 " + T("t_auditTitle") }));
    w.appendChild(h("p", { class: "desc", text: T("t_auditNote") }));
    var sec = h("section"); sec.appendChild(h("h2", { text: T("t_auditDiff") }));
    var ch = h("div", { class: "choice small", role: "group", "aria-label": T("t_auditDiff") });
    ["easy", "normal", "challenge"].forEach(function (k) {
      ch.appendChild(h("button", { type: "button", class: "btn", "data-audit-diff": k, "aria-pressed": st.diff === k ? "true" : "false", onclick: function () { st.diff = k; A.screens.audit(); var b = document.querySelector('[data-audit-diff="' + k + '"]'); if (b) b.focus(); } },
        [sp("", (st.diff === k ? "✅ " : "") + diffLabel(k))]));
    });
    sec.appendChild(ch);
    var common = A.Script.auditCommon(s, !!A.store.name()), total = common.total, empty = common.empty, folds = [];
    D.recipes.forEach(function (r) {
      var res = A.Script.audit(D, TX, r, st.diff, s); total += res.total; empty += res.empty;
      folds.push(fold(r.id, r.emoji + " " + r.name + " : 문장 " + res.total + "개" + (res.empty ? ", ⚠️ " + T("t_auditEmpty") + " " + res.empty + "곳" : ""), res, res.empty > 0));
    });
    sec.appendChild(h("p", { class: "voice-state " + (empty ? "bad" : "ok"), id: "auditSum", "data-total": String(total), "data-empty": String(empty),
      text: (empty ? "⚠️ " : "✅ ") + T("t_auditSum", { n: total, m: empty }) + (empty ? "" : ". " + T("t_auditSumOk")) }));
    if (A.speech.status() !== "ready") sec.appendChild(h("p", { class: "voice-state bad", id: "auditNoVoice", text: "⚠️ " + T("t_auditNoVoice") }));
    w.appendChild(sec);
    w.appendChild(fold("common", T("t_auditCommon") + " : 문장 " + common.total + "개" + (common.empty ? ", ⚠️ " + T("t_auditEmpty") + " " + common.empty + "곳" : ""), common, common.empty > 0));
    folds.forEach(function (f) { w.appendChild(f); });
    w.appendChild(h("div", { class: "btn-bar" }, [h("button", { type: "button", class: "btn btn-xl btn-primary", id: "btnAuditBack", onclick: function () { A.go("#/teacher"); } }, [sp("", "↩️", true), sp("", T("t_auditBack"))])]));
    ui.show(w, { noSpeak: true });
  };
})();
