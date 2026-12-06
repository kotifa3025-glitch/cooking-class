/* library.js - 교사가 추가한 요리: 저장, 불러오기, 기본 요리와 합치기
   기본 요리와 추가 요리는 합쳐서 window.COOK_DATA.recipes / items 하나로 만들어 지므로
   요리 선택 화면, 엔진, 도장, 기록 화면은 둘을 똑같이 다룹니다.
   저장 위치: localStorage "cookclass.v1.customRecipes" (요리 데이터만. 학생 이름·도장·설정은 넣지 않음) */
(function () {
  var A = window.CookApp, D = window.COOK_DATA, R = A.Rules;
  var builtin = D && D.recipes ? D.recipes.slice() : [];
  var builtinItems = {}; if (D && D.items) for (var k in D.items) builtinItems[k] = D.items[k];
  var entries = [];   // { ok, custom, raw } 저장된 순서 그대로. 읽을 수 없는 항목(ok:false)도 지우지 않고 보관
  var Lib = A.library = {};

  function baseData() { return { items: builtinItems, tools: D.tools }; }
  function today() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }

  // 저장된 목록을 검사해 엔진용 자료로 합친다 (COOK_DATA를 제자리에서 바꾼다)
  function rebuild() {
    if (!D) return;
    var recipes = builtin.slice(), items = {}, ids = {}, k;
    for (k in builtinItems) items[k] = builtinItems[k];
    builtin.forEach(function (r) { ids[r.id] = true; });
    entries.forEach(function (e) {
      if (!e.ok) return;
      var b = R.buildRecipe(e.custom, baseData());
      if (!b.ok || ids[b.custom.id]) { e.ok = false; e.raw = e.custom; return; }
      ids[b.custom.id] = true; e.custom = b.custom; e.recipe = b.recipe;
      recipes.push(b.recipe); for (k in b.items) items[k] = b.items[k];
    });
    D.recipes = recipes; D.items = items;
  }
  function commit(next) {   // next: entries. 저장이 성공해야만 바꾼다
    var res = A.store.saveCustomRecipes(next.map(function (e) { return e.ok ? e.custom : e.raw; }));
    if (!res.ok) return res;
    entries = next; rebuild(); return { ok: true };
  }

  Lib.load = function () {
    entries = A.store.customRecipes().map(function (raw) { return { ok: true, custom: raw, raw: raw }; });
    rebuild();
    return Lib.badCount();
  };
  Lib.list = function () { return entries.filter(function (e) { return e.ok; }).map(function (e) { return e.custom; }); };
  Lib.count = function () { return Lib.list().length; };
  Lib.badCount = function () { return entries.filter(function (e) { return !e.ok; }).length; };
  Lib.isBuiltin = function (id) { return builtin.some(function (r) { return r.id === id; }); };
  Lib.get = function (id) { var r = null; Lib.list().forEach(function (c) { if (c.id === id) r = c; }); return r; };
  Lib.allNames = function () { return D.recipes.map(function (r) { return { id: r.id, name: r.name }; }); };
  Lib.nameTaken = function (name, exceptId) {
    var n = String(name || "").trim().toLowerCase();
    return D.recipes.some(function (r) { return r.id !== exceptId && String(r.name).toLowerCase() === n; });
  };
  Lib.newId = function () {
    var used = {}; D.recipes.forEach(function (r) { used[r.id] = true; }); entries.forEach(function (e) { var c = e.ok ? e.custom : e.raw; if (c && c.id) used[c.id] = true; });
    var n = 1; while (used["custom-" + n]) n++; return "custom-" + n;
  };
  // 추가 또는 수정. 반환 { ok:true } | { ok:false, errors:[{step,msg}] } | { ok:false, reason:"quota"|"blocked"|"full" }
  Lib.save = function (draft, opts) {
    opts = opts || {};
    var b = R.buildRecipe(draft, baseData());
    if (!b.ok) return { ok: false, errors: b.errors };
    var id = b.custom.id, idx = -1;
    entries.forEach(function (e, i) { if (e.ok && e.custom.id === id) idx = i; });
    if (Lib.isBuiltin(id)) return { ok: false, errors: [{ step: 1, msg: "기본 요리는 바꿀 수 없어요" }] };
    if (!opts.allowDupName && Lib.nameTaken(b.custom.name, id)) return { ok: false, errors: [{ step: 1, msg: "같은 이름의 요리가 이미 있어요. 이름을 조금 바꿔 주세요" }] };
    var next = entries.slice();
    if (idx >= 0) next[idx] = { ok: true, custom: b.custom, raw: b.custom };
    else {
      if (Lib.count() >= R.LIMITS.maxCustomTotal) return { ok: false, reason: "full" };
      next.push({ ok: true, custom: b.custom, raw: b.custom });
    }
    return commit(next);
  };
  // 가져오기: [{ custom, asNew }]. 새 번호가 필요한 것(asNew)은 번호를 새로 만든다. 한꺼번에 저장하고 하나라도 실패하면 아무것도 바꾸지 않는다.
  Lib.addMany = function (list) {
    if (Lib.count() + list.length > R.LIMITS.maxCustomTotal) return { ok: false, reason: "full" };
    var next = entries.slice(), used = {};
    D.recipes.forEach(function (r) { used[r.id] = true; });
    next.forEach(function (e) { var c = e.ok ? e.custom : e.raw; if (c && c.id) used[c.id] = true; });
    var n = 1;
    for (var i = 0; i < list.length; i++) {
      var c = JSON.parse(JSON.stringify(list[i].custom));
      if (list[i].asNew || used[c.id]) { while (used["custom-" + n]) n++; c.id = "custom-" + n; }
      used[c.id] = true;
      var b = R.buildRecipe(c, baseData());
      if (!b.ok) return { ok: false, errors: b.errors };
      next.push({ ok: true, custom: b.custom, raw: b.custom });
    }
    return commit(next);
  };
  Lib.remove = function (id) {
    var next = entries.filter(function (e) { return !(e.ok && e.custom.id === id); });
    var res = commit(next); if (res.ok) A.store.removeStamp(id); return res;
  };
  // 저장 전 미리 해보기: D.preview에만 올리고 요리 목록(D.recipes)에는 넣지 않는다
  Lib.preview = function (draft) {
    var copy = JSON.parse(JSON.stringify(draft)); copy.id = "preview";
    var b = R.buildRecipe(copy, baseData(), { preview: true });
    if (!b.ok) return b;
    b.recipe.preview = true; D.preview = b.recipe;
    for (var k in b.items) D.items[k] = b.items[k];
    return b;
  };
  Lib.clearPreview = function () { D.preview = null; };
  Lib.pack = function () { return R.buildPack(Lib.list(), today()); };
  Lib.today = today;
  Lib.load();
})();
