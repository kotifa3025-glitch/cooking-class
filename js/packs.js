/* packs.js - 요리 묶음 내보내기 / 가져오기 화면 (선생님 설정 안)
   내보내기: 추가한 요리만 JSON 파일로 (Blob + a[download]). 학생 이름, 도장, 원하는 음식, 설정은 넣지 않는다.
   가져오기: 파일 크기 확인 -> FileReader -> js/rules.js 로 정리·검사 -> 미리 보기 -> "추가하기"를 눌러야 반영.
   가져온 글은 textContent / DOM API로만 화면에 올린다. 요리 하나가 나쁘면 그 요리만 건너뛰고, 쓸 수 있는 요리만 추가할지 묻는다(덮어쓰기 없음). */
(function () {
  var A = window.CookApp, D = window.COOK_DATA, R = A.Rules, L = A.library, ui = A.ui, h = ui.h, sp = ui.sp;
  var pk = { res: null, choices: {}, area: null, fileName: "" };

  function btn(cls, icon, text, fn, extra) {
    var a = { type: "button", class: "btn " + cls, onclick: fn }; if (extra) for (var k in extra) a[k] = extra[k];
    return h("button", a, [icon ? sp("", icon, true) : null, sp("", text)]);
  }
  function failText(reason) { return A.editor.saveFailText(reason); }

  /* ---------- 내보내기 ---------- */
  function exportName() { return "우리반요리사-요리묶음-" + L.today() + ".json"; }
  function download(json, name) {
    var blob = new Blob([json], { type: "application/json" });
    var url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = name; a.rel = "noopener";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }
  function doExport(msgEl) {
    var pack = L.pack();
    if (!pack.recipes.length) { msgEl.textContent = "내보낼 요리가 없어요. 먼저 음식을 추가해 주세요."; return; }
    var name = exportName();
    try { download(JSON.stringify(pack, null, 2), name); msgEl.textContent = "✅ 파일을 만들었어요: " + name + " (" + pack.recipes.length + "개). 다운로드 폴더를 확인해 주세요."; }
    catch (e) { msgEl.textContent = "⚠️ 파일을 만들지 못했어요. 다시 해 보세요."; }
  }

  /* ---------- 가져오기 ---------- */
  function existing() { return D.recipes.map(function (r) { return { id: r.id, name: r.name }; }); }
  function analyze(res) {   // 겹침(같은 id/이름) 표시, 기본 선택은 "건너뛰기"
    var ex = existing(), seenNames = {};
    res.recipes.forEach(function (it, i) {
      it.conflict = null; if (!it.ok) return;
      it.conflict = R.findConflict(it.custom, ex);
      if (!it.conflict && seenNames[it.custom.name.toLowerCase()]) it.conflict = "name";
      seenNames[it.custom.name.toLowerCase()] = true;
      pk.choices[i] = "skip";
    });
  }
  function readFile(file, input) {
    pk.res = null; pk.choices = {}; pk.fileName = file ? file.name : "";
    if (!file) { renderArea(); return; }
    if (file.size > R.LIMITS.maxFileBytes) { pk.res = { fileError: "파일이 너무 커요 (1MB까지 쓸 수 있어요)", recipes: [] }; renderArea(); return; }
    var fr = new FileReader();
    fr.onload = function () { pk.res = R.parsePack(String(fr.result), D); analyze(pk.res); renderArea(); };
    fr.onerror = function () { pk.res = { fileError: "파일을 읽지 못했어요", recipes: [] }; renderArea(); };
    fr.readAsText(file, "utf-8");
  }
  function toAdd() {
    var list = [];
    pk.res.recipes.forEach(function (it, i) {
      if (!it.ok) return;
      if (!it.conflict) list.push({ custom: it.custom, asNew: false });
      else if (pk.choices[i] === "new") list.push({ custom: it.custom, asNew: true });
    });
    return list;
  }
  function reasonList(errors) {
    var ul = h("ul", { class: "ed-errlist" });
    errors.slice(0, 3).forEach(function (m) { ul.appendChild(h("li", { text: m })); });
    if (errors.length > 3) ul.appendChild(h("li", { text: "…그 밖에 " + (errors.length - 3) + "가지" }));
    return ul;
  }
  function renderArea() {
    var a = pk.area; if (!a) return; a.textContent = "";
    var res = pk.res; if (!res) return;
    if (res.fileError) {
      a.appendChild(h("div", { class: "ed-bad", id: "importBad", role: "alert" }, [h("strong", { text: "⚠️ 이 파일은 쓸 수 없어요" }), h("p", { text: res.fileError })]));
      return;
    }
    var okN = res.recipes.filter(function (r) { return r.ok; }).length, badN = res.recipes.length - okN;
    if (!okN) {
      var all = []; res.recipes.forEach(function (r) { r.errors.forEach(function (m) { if (all.length < 3) all.push((r.name || (r.index + 1) + "번째 요리") + ": " + m); }); });
      a.appendChild(h("div", { class: "ed-bad", id: "importBad", role: "alert" }, [h("strong", { text: "⚠️ 이 파일은 쓸 수 없어요" }), h("p", { text: "쓸 수 있는 요리가 하나도 없어요." }), reasonList(all)]));
      return;
    }
    a.appendChild(h("h3", { id: "importHead", tabindex: "-1", text: "파일 안의 요리 " + res.recipes.length + "개를 확인했어요" }));
    a.appendChild(h("p", { class: "desc", text: "아직 아무것도 추가되지 않았어요. 아래 \"추가하기\"를 눌러야 반영돼요." }));
    var ul = h("ul", { class: "ed-importlist", id: "importOk" });
    res.recipes.forEach(function (it, i) {
      if (!it.ok) return;
      var li = h("li", { "data-import": String(i) }, [h("span", { class: "ed-item-name" }, [sp("", it.custom.emoji, true), sp("", " " + it.custom.name)])]);
      if (!it.conflict) li.appendChild(sp("ed-tag", "새로 추가돼요"));
      else {
        li.appendChild(sp("ed-tag warn", it.conflict === "id" ? "같은 번호의 요리가 있어요" : "같은 이름의 요리가 있어요"));
        var grp = h("div", { class: "ed-choice", role: "group", "aria-label": it.custom.name + " 처리 방법" });
        [["skip", "건너뛰기"], ["new", "새 요리로 추가"]].forEach(function (c) {
          grp.appendChild(h("button", { type: "button", class: "btn btn-small", "data-choice": c[0], "aria-pressed": String(pk.choices[i] === c[0]), onclick: function () {
            pk.choices[i] = c[0]; Array.prototype.forEach.call(grp.children, function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-choice") === c[0])); }); updateCount(); } }, [sp("", c[1])]));
        });
        li.appendChild(grp);
      }
      ul.appendChild(li);
    });
    a.appendChild(ul);
    if (badN) {
      var bad = h("div", { class: "ed-bad", id: "importSkipped" }, [h("strong", { text: "⚠️ 쓸 수 없는 요리 " + badN + "개는 건너뛰어요" })]);
      var bl = h("ul", { class: "ed-errlist" });
      res.recipes.forEach(function (it) { if (it.ok) return; bl.appendChild(h("li", {}, [h("strong", { text: (it.name || (it.index + 1) + "번째 요리") + " " }), reasonList(it.errors)])); });
      bad.appendChild(bl); a.appendChild(bad);
    }
    var go = btn("btn-xl btn-ok", "✅", "추가하기", doImport, { id: "btnImportGo" });
    function updateCount() { var n = toAdd().length; go.lastChild.textContent = "추가하기 (" + n + "개)"; go.disabled = n === 0; }
    a.appendChild(h("div", { class: "btn-bar" }, [go, btn("btn-xl", "🙅", "취소", function () { pk.res = null; pk.choices = {}; var inp = document.getElementById("importFile"); if (inp) inp.value = ""; renderArea(); }, { id: "btnImportCancel" })]));
    updateCount();
  }
  function doImport() {
    var list = toAdd(); if (!list.length) return;
    var r = L.addMany(list), a = pk.area; a.textContent = "";
    var inp = document.getElementById("importFile"); if (inp) inp.value = "";
    pk.res = null; pk.choices = {};
    if (!r.ok) {
      var msg = r.errors && r.errors.length ? r.errors[0].msg : failText(r.reason);
      a.appendChild(h("div", { class: "ed-bad", id: "importBad", role: "alert" }, [h("strong", { text: "⚠️ 추가하지 못했어요" }), h("p", { text: msg })]));
      return;
    }
    a.appendChild(h("p", { class: "ed-ok", id: "importDone", role: "status", text: "✅ " + list.length + "개를 추가했어요. 요리 선택 화면에서 볼 수 있어요." }));
    a.appendChild(btn("btn-primary", "🍳", "음식 목록 보기", function () { A.go("#/foods"); }, { id: "btnImportList" }));
    var c = document.getElementById("packCount"); if (c) c.textContent = "추가한 요리 " + L.count() + "개";
  }

  /* ---------- 화면 ---------- */
  function pack() {
    ui.S = null; L.clearPreview(); pk.res = null; pk.choices = {};
    var w = h("section", { class: "teacher ed" });
    w.appendChild(h("h1", { id: "prompt", tabindex: "-1", text: "📦 내보내기·가져오기" }));
    var s1 = h("section", { id: "exportSec" }), msg = h("p", { class: "ed-ok", id: "exportMsg", role: "status" });
    s1.appendChild(h("h2", { text: "내보내기 (다른 기기로 옮기기·백업)" }));
    s1.appendChild(h("p", { id: "packCount", text: "추가한 요리 " + L.count() + "개" }));
    s1.appendChild(h("p", { class: "desc", text: "추가한 요리만 파일 하나로 저장해요. 학생 이름, 도장, 원하는 음식, 설정은 파일에 들어가지 않아요. 브라우저 데이터를 지우면 추가한 요리가 사라지니 가끔 내보내서 백업해 두세요." }));
    s1.appendChild(btn("btn-primary", "📤", "파일로 내보내기", function () { doExport(msg); }, { id: "btnExport", disabled: L.count() ? null : true }));
    s1.appendChild(msg); w.appendChild(s1);
    var s2 = h("section", { id: "importSec" });
    s2.appendChild(h("h2", { text: "가져오기 (파일에서 요리 넣기)" }));
    s2.appendChild(h("p", { class: "desc", text: "다른 기기에서 내보낸 .json 파일을 골라요. 먼저 검사하고 목록을 보여 줘요. \"추가하기\"를 누르기 전에는 아무것도 바뀌지 않아요. 같은 이름이나 번호의 요리는 덮어쓰지 않고, 건너뛰거나 새 요리로 추가해요." }));
    var inp = h("input", { type: "file", id: "importFile", class: "ed-file", accept: ".json,application/json", "aria-label": "요리 묶음 파일 고르기" });
    inp.addEventListener("change", function () { readFile(inp.files && inp.files[0], inp); });
    s2.appendChild(inp);
    pk.area = h("div", { class: "ed-importarea", id: "importArea", "aria-live": "polite" });
    s2.appendChild(pk.area); w.appendChild(s2);
    w.appendChild(h("div", { class: "btn-bar" }, [
      btn("", "🍳", "음식 추가·관리", function () { A.go("#/foods"); }, { id: "btnPackToFoods" }),
      btn("btn-primary", "↩️", "선생님 설정으로", function () { A.go("#/teacher"); }, { id: "btnPackBack" })]));
    ui.show(w, { noSpeak: true });
  }
  A.screens.pack = pack;
  A.pack = { exportName: exportName };
})();
