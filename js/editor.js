/* editor.js - 교사용 "음식 추가" 화면 (단계형 양식), 음식 목록, 지우기 확인
   화면에 보이는 글은 모두 textContent / DOM API로만 만든다 (교사가 쓴 글도 innerHTML에 넣지 않는다).
   검사는 js/rules.js (node 검증과 같은 코드)를 쓴다. 저장은 A.library (localStorage cookclass.v1.customRecipes). */
(function () {
  var A = window.CookApp, D = window.COOK_DATA, R = A.Rules, L = A.library, ui = A.ui, h = ui.h, sp = ui.sp;
  var ed = A.editor = { draft: null, step: 1, errors: [], origId: null, origName: "", dirty: false, pendingName: "", notice: "" };
  var STEPS = ["이름", "재료", "오답 재료", "손질", "요리 순서", "확인"];
  var INTRO = [
    "먼저 음식 이름과 그림을 정해요.",
    "이 요리에 필요한 재료를 적어요. 없어도 되는 재료는 \"꼭 필요해요\"를 꺼요. \"쉬움에서도 보이기\"를 하나도 고르지 않으면 쉬움에서는 앞쪽 필수 재료 5개만 나와요.",
    "필요 없는 재료(헷갈리는 재료)를 1~4개 적어요. 학생이 잘못 고르는 연습에 써요.",
    "재료를 손질하는 순서대로 적어요. 칼·가위·필러를 쓰면 \"조심\" 안내가 나와요. 쉬움에서는 \"쉬움에서도 보이기\"를 고른 손질(2개까지)만 나오고, 고르지 않으면 앞 2개가 나와요.",
    "요리하는 순서대로 적어요. 학생이 \"다음에 뭘 할까요?\"에서 순서를 맞혀요. 틀린 보기는 비워 두면 같은 요리의 다른 단계에서 자동으로 뽑아요. 쉬움에서는 \"쉬움에서도 보이기\"를 고른 단계(2~4개)만 나오고, 고르지 않으면 앞 3개와 마지막 1개가 나와요.",
    "내용을 확인하고, 미리 해본 뒤 저장해요."
  ];
  var SAVE_FAIL = {
    quota: "이 기기(브라우저)의 저장 공간이 가득 차서 저장하지 못했어요. 쓰지 않는 요리를 지우거나, 먼저 \"내보내기\"로 파일을 만들어 둔 뒤 지워 보세요.",
    blocked: "이 기기(브라우저)에서는 저장할 수 없어요. 사생활 보호 모드이거나 저장이 막혀 있을 수 있어요.",
    full: "추가한 요리는 " + R.LIMITS.maxCustomTotal + "개까지 둘 수 있어요. 쓰지 않는 요리를 지워 주세요."
  };
  ed.saveFailText = function (reason) { return SAVE_FAIL[reason] || SAVE_FAIL.blocked; };

  // 자주 쓰는 재료·도구 그림. "그림 이름" 은 화면 읽기용
  var EMOJI_LIST = ("🍚 밥,🍙 주먹밥,🍞 식빵,🥐 크루아상,🥖 바게트,🥯 베이글,🥞 팬케이크,🧇 와플,🍜 라면,🍝 스파게티,🍲 냄비 요리,🥘 팬 요리,🍛 카레,🍱 도시락,🥟 만두,🍣 초밥,🍤 새우튀김,🍢 어묵,🍡 떡,🍥 어묵 소용돌이," +
    "🥚 달걀,🍳 달걀 프라이,🥓 베이컨,🥩 고기,🍗 닭고기,🍖 고기 덩어리,🌭 소시지,🍔 햄버거,🍟 감자튀김,🍕 피자,🥪 샌드위치,🌮 타코,🧀 치즈,🥛 우유,🧈 버터,🐟 생선," +
    "🥕 당근,🌽 옥수수,🥔 감자,🍠 고구마,🥬 잎채소,🥦 브로콜리,🥒 오이,🌶️ 고추,🍄 버섯,🧅 양파,🧄 마늘,🍅 토마토,🍆 가지,🥑 아보카도,🥜 땅콩,🌰 밤,🌿 파,🍎 사과,🍌 바나나,🍇 포도,🍓 딸기,🍊 귤,🍋 레몬,🍉 수박,🍑 복숭아,🍍 파인애플," +
    "🧂 소금,🍬 설탕,🍯 꿀,🍫 초콜릿,🍪 쿠키,🥫 통조림,🧴 기름병,🛢️ 기름통,💧 물,🍶 간장병,🥣 그릇,🥤 음료,⬛ 검은 네모,🟡 노란 원,🟨 노란 네모,🟫 갈색 네모,⚪ 흰 원," +
    "🔪 칼,✂️ 가위,🥄 숟가락,🥢 젓가락,🍴 포크와 나이프,🍽️ 접시,🕸️ 채반,🤲 손,🔥 불,♨️ 김이 나요,⏱️ 시계,🧺 바구니,✅ 완료,🔄 뒤집기,🧤 장갑").split(",").map(function (s) { var i = s.indexOf(" "); return [s.slice(0, i), s.slice(i + 1)]; });
  var VESSEL_NAMES = { "🍳": "프라이팬", "🍲": "냄비", "🍱": "도시락", "🍽️": "접시" };
  var HEATS = [[0, "불 꺼요", "⚫"], [1, "약한 불", "🔥"], [2, "중간 불", "🔥"], [3, "센 불", "🔥"]];
  var TIMES = [["", "없음", ""], ["short", "잠깐", "⏱️"], ["mid", "조금", "⏱️"], ["long", "오래", "⏱️"]];
  var SAFETIES = [["auto", "자동 (불이면 조심)"], ["fire", "불 조심"], ["knife", "칼 조심"], ["none", "안내 없음"]];

  function clip(s, n) { return Array.from(String(s || "")).slice(0, n).join(""); }
  function toolIds() { return Object.keys(D.tools); }
  function toolText(id) { return D.tools[id].emoji + " " + D.tools[id].name; }

  /* ---------- 초안 ---------- */
  function newIngId() { ed.draft._seq = (ed.draft._seq || 0) + 1; return "i" + ed.draft._seq; }
  function blankIng() { return { id: newIngId(), name: "", emoji: "", required: true, altName: "", altEmoji: "", _alt: false, easy: false }; }
  function blankPrep() { return { label: "", target: "", only: "", tool: "", toolDecoys: ["", ""], after: "", form: "", extra: "", easy: false }; }
  function blankCook() { return { label: "", art: "", heat: 0, time: "", safety: "auto", stack: false, timer: false, decoyTexts: [{ label: "", art: "" }, { label: "", art: "" }], extra: "", easy: false }; }
  function begin(name) {
    var d = { id: L.newId(), name: clip(String(name || "").replace(/[{}]/g, ""), R.LIMITS.recipeName), emoji: "🍽️", intro: "", vessel: "🍳", _seq: 0, ingredients: [], decoys: [{ name: "", emoji: "" }], prep: [], cook: [] };
    ed.draft = d; d.ingredients.push(blankIng(), blankIng()); d.prep.push(blankPrep()); d.cook.push(blankCook(), blankCook(), blankCook());
    ed.step = 1; ed.errors = []; ed.origId = null; ed.origName = ""; ed.dirty = false; ed.pendingName = "";
  }
  function toDraft(c) {
    var d = JSON.parse(JSON.stringify(c)); d._seq = 0;
    d.ingredients.forEach(function (g) { g._alt = !!(g.altName || g.altEmoji); var n = parseInt(String(g.id).slice(1), 10); if (n > d._seq) d._seq = n; });
    d.prep.forEach(function (p) { while (p.toolDecoys.length < 2) p.toolDecoys.push(""); });
    d.cook.forEach(function (s) { while (s.decoyTexts.length < 2) s.decoyTexts.push({ label: "", art: "" }); s.time = s.time || ""; var auto = s.heat > 0 ? "fire" : null; s.safety = s.safety === auto ? "auto" : (s.safety || "none"); });
    return d;
  }
  // 교사 화면 바깥(선생님 설정의 "이 음식으로 요리 만들기", 목록의 "새 음식")에서 시작
  ed.startNew = function (name) {
    if (ed.draft && ed.dirty) { ed.pendingName = name || ""; A.go("#/foodnew"); return; }
    begin(name); A.go("#/foodedit");
  };
  ed.startEdit = function (id) {
    var c = L.get(id); if (!c) { A.go("#/foods"); return; }
    ed.draft = toDraft(c); ed.step = 1; ed.errors = []; ed.origId = id; ed.origName = c.name; ed.dirty = false; A.go("#/foodedit");
  };

  /* ---------- 검사 ---------- */
  function normalize() {   // 화면에서 숨겨진 값이 검사에 걸리지 않게 정리
    var d = ed.draft, alt = {};
    d.ingredients.forEach(function (g) { if (!g.required || !g._alt) { g.altName = ""; g.altEmoji = ""; g._alt = false; } else alt[g.id] = true; if (!g.required) g.easy = false; });
    d.prep.forEach(function (p) { if (p.only && !alt[p.target]) p.only = ""; });
  }
  function allErrors() {
    normalize();
    var d = ed.draft, es = R.sanitizeCustom(d, { tools: toolIds(), preview: true }).errors.slice();
    var nm = String(d.name || "").replace(/\s+/g, " ").trim();
    if (nm && !(ed.origId && nm === ed.origName) && L.nameTaken(nm, d.id)) es.push({ step: 1, path: "name", msg: "음식 이름: 같은 이름의 요리가 이미 있어요. 이름을 조금 바꿔 주세요" });
    return es;
  }

  /* ---------- 작은 부품 ---------- */
  function btn(cls, icon, text, fn, extra) {
    var a = { type: "button", class: "btn " + cls, onclick: fn }; if (extra) for (var k in extra) a[k] = extra[k];
    return h("button", a, [icon ? sp("", icon, true) : null, sp("", text)]);
  }
  function fld(label, node, hint) { return h("div", { class: "ed-field" }, [h("div", { class: "ed-label", text: label }), node, hint ? h("div", { class: "ed-hint", text: hint }) : null]); }
  function txt(obj, key, o) {
    o = o || {}; var max = o.max || R.LIMITS.line;
    var inp = h("input", { type: "text", class: "ed-in", autocomplete: "off", maxlength: "60", "aria-label": o.label, placeholder: o.ph, value: obj[key] || "", "data-fk": o.fk });
    var cnt = h("span", { class: "ed-count" });
    function paint() { var n = R.lineLen(inp.value); cnt.textContent = n + "/" + max + (n > max ? " 넘어요" : ""); cnt.classList.toggle("over", n > max); }
    inp.addEventListener("input", function () { obj[key] = inp.value; ed.dirty = true; paint(); });
    paint(); return h("span", { class: "ed-txt" }, [inp, cnt]);
  }
  function emojiField(obj, key, o) {
    o = o || {}; var cap = o.multi ? R.LIMITS.art : R.LIMITS.emoji, panel = null;
    var inp = h("input", { type: "text", class: "ed-in ed-emoji-in", autocomplete: "off", maxlength: "20", "aria-label": o.label, value: obj[key] || "" });
    inp.addEventListener("input", function () { obj[key] = inp.value; ed.dirty = true; });
    var wrap = h("div", { class: "ed-emoji" }), open;
    function build() {   // 처음 열 때만 만든다 (그림 단추가 많아서)
      panel = h("div", { class: "ed-picker", role: "group", "aria-label": "그림 고르기" });
      EMOJI_LIST.forEach(function (e) {
        panel.appendChild(h("button", { type: "button", class: "ed-emo-btn", "aria-label": e[1], title: e[1], onclick: function () {
          if (o.multi) { if (Array.from(inp.value || "").length + Array.from(e[0]).length <= cap) inp.value = (inp.value || "") + e[0]; }
          else { inp.value = e[0]; panel.hidden = true; open.setAttribute("aria-expanded", "false"); }
          obj[key] = inp.value; ed.dirty = true; } }, [sp("", e[0], true)]));
      });
      if (o.multi) panel.appendChild(btn("btn-small", "⌫", "지우기", function () { inp.value = ""; obj[key] = ""; ed.dirty = true; }));
      wrap.appendChild(panel);
    }
    open = btn("btn-small", "😀", "그림 고르기", function () {
      if (!panel) build(); else panel.hidden = !panel.hidden;
      open.setAttribute("aria-expanded", panel.hidden ? "false" : "true");
    }, { "aria-expanded": "false" });
    wrap.appendChild(h("div", { class: "ed-emoji-row" }, [inp, open]));
    return wrap;
  }
  function sel(obj, key, options, o) {
    o = o || {}; var s = h("select", { class: "ed-in", "aria-label": o.label, "data-fk": o.fk });
    options.forEach(function (op) { var e = h("option", { value: op[0], text: op[1] }); if (String(op[0]) === String(obj[key] == null ? "" : obj[key])) e.selected = true; s.appendChild(e); });
    s.addEventListener("change", function () { obj[key] = s.value; ed.dirty = true; if (o.rerender) rerender(o.fk); });
    return s;
  }
  function choice(items, get, set, label) {
    var wrap = h("div", { class: "ed-choice", role: "group", "aria-label": label });
    items.forEach(function (it) {
      wrap.appendChild(h("button", { type: "button", class: "btn btn-small", "aria-pressed": String(get() === it[0]), onclick: function () {
        set(it[0]); ed.dirty = true; Array.prototype.forEach.call(wrap.children, function (c, i) { c.setAttribute("aria-pressed", String(items[i][0] === get())); }); } },
        [it[2] ? sp("", it[2], true) : null, sp("", it[1])]));
    });
    return wrap;
  }
  function chk(obj, key, text, rerenderKey) {
    var cb = h("input", { type: "checkbox", "data-fk": rerenderKey }); cb.checked = !!obj[key];
    cb.addEventListener("change", function () { obj[key] = cb.checked; ed.dirty = true; if (rerenderKey) rerender(rerenderKey); });
    return h("label", { class: "ed-chk" }, [cb, sp("", text)]);
  }
  function move(arr, i, dd) { var j = i + dd; if (j < 0 || j >= arr.length) return false; var t = arr[i]; arr[i] = arr[j]; arr[j] = t; return true; }
  function rowTools(arr, i, min, fk, onDelete, what) {   // fk: "ing0" 처럼 종류+번호
    var kind = fk.replace(/\d+$/, "");
    return h("div", { class: "ed-tools" }, [
      btn("btn-small", "⬆️", "위로", function () { if (move(arr, i, -1)) { ed.dirty = true; rerender(kind + (i - 1) + "-up"); } }, { "data-fk": fk + "-up", "aria-label": what + " 위로", disabled: i === 0 ? true : null }),
      btn("btn-small", "⬇️", "아래로", function () { if (move(arr, i, 1)) { ed.dirty = true; rerender(kind + (i + 1) + "-down"); } }, { "data-fk": fk + "-down", "aria-label": what + " 아래로", disabled: i === arr.length - 1 ? true : null }),
      btn("btn-small", "🗑️", "지우기", function () { if (arr.length <= min) return; var gone = arr.splice(i, 1)[0]; if (onDelete) onDelete(gone); ed.dirty = true; rerender("add-" + kind); }, { "aria-label": what + " 지우기", disabled: arr.length <= min ? true : null })
    ]);
  }
  function addBtn(kind, text, arr, max, make) {
    return btn("btn-primary", "➕", text, function () { arr.push(make()); ed.dirty = true; rerender("last-" + kind); }, { "data-fk": "add-" + kind, disabled: arr.length >= max ? true : null });
  }
  function errBox(es, withFix) {
    var ul = h("ul", { class: "ed-errlist" });
    es.forEach(function (e) {
      ul.appendChild(h("li", {}, [sp("", e.msg), withFix && e.step ? btn("btn-small", "✏️", STEPS[e.step - 1] + "에서 고치기", function () { fix(e.step); }) : null]));
    });
    return h("div", { class: "ed-bad", role: "alert" }, [h("strong", { text: "⚠️ 고칠 곳이 있어요" }), ul]);
  }

  /* ---------- 단계별 양식 ---------- */
  function step1() {
    var d = ed.draft, box = h("div", { class: "ed-step" });
    box.appendChild(fld("음식 이름 (" + R.LIMITS.recipeName + "자까지)", txt(d, "name", { max: R.LIMITS.recipeName, label: "음식 이름", ph: "예: 카레라이스", fk: "name" }), "화면에 \"○○을 다 만들었어요\"가 한 줄로 나와요."));
    box.appendChild(fld("음식 그림", emojiField(d, "emoji", { label: "음식 그림" })));
    box.appendChild(fld("한 줄 소개 (안 써도 돼요)", txt(d, "intro", { label: "한 줄 소개", ph: "비우면 \"" + (d.name || "카레") + " 만들기\"" })));
    box.appendChild(fld("요리할 때 쓰는 그릇", choice(R.VESSELS.map(function (v) { return [v, VESSEL_NAMES[v], v]; }), function () { return d.vessel; }, function (v) { d.vessel = v; }, "그릇")));
    return box;
  }
  function step2() {
    var d = ed.draft, box = h("div", { class: "ed-step" });
    d.ingredients.forEach(function (g, i) {
      var fk = "ing" + i, row = h("div", { class: "ed-row", role: "group", "aria-label": "재료 " + (i + 1) + "번" });
      row.appendChild(h("div", { class: "ed-rowhead" }, [h("strong", { text: "재료 " + (i + 1) }), rowTools(d.ingredients, i, 1, fk, function (gone) {
        d.prep.forEach(function (p) { if (p.target === gone.id) { p.target = ""; p.only = ""; } if (p.extra === gone.id) p.extra = ""; });
        d.cook.forEach(function (s) { if (s.extra === gone.id) s.extra = ""; }); }, "재료 " + (i + 1) + "번")]));
      row.appendChild(h("div", { class: "ed-line" }, [emojiField(g, "emoji", { label: "재료 " + (i + 1) + "번 그림" }), txt(g, "name", { max: R.LIMITS.itemName, label: "재료 " + (i + 1) + "번 이름", ph: "예: 당근", fk: "ing-name" + i })]));
      row.appendChild(chk(g, "required", "꼭 필요해요 (끄면 있어도 없어도 되는 선택 재료예요)", "ing-req" + i));
      if (g.required) row.appendChild(chk(g, "easy", "쉬움에서도 보이기 (재료는 5개까지)"));
      if (g.required) {
        row.appendChild(chk(g, "_alt", "\"또는\" 다른 재료도 돼요 (예: 시금치 또는 오이)", "ing-alt" + i));
        if (g._alt) row.appendChild(h("div", { class: "ed-line ed-alt" }, [sp("", "또는", false), emojiField(g, "altEmoji", { label: "또는 재료 그림" }), txt(g, "altName", { max: R.LIMITS.itemName, label: "또는 재료 이름", ph: "예: 오이" })]));
      }
      box.appendChild(row);
    });
    box.appendChild(addBtn("ing", "재료 추가", d.ingredients, R.LIMITS.ingredients, blankIng));
    return box;
  }
  function step3() {
    var d = ed.draft, box = h("div", { class: "ed-step" });
    d.decoys.forEach(function (x, i) {
      var fk = "dec" + i, row = h("div", { class: "ed-row", role: "group", "aria-label": "오답 재료 " + (i + 1) + "번" });
      row.appendChild(h("div", { class: "ed-rowhead" }, [h("strong", { text: "오답 재료 " + (i + 1) }), rowTools(d.decoys, i, 1, fk, null, "오답 재료 " + (i + 1) + "번")]));
      row.appendChild(h("div", { class: "ed-line" }, [emojiField(x, "emoji", { label: "오답 재료 " + (i + 1) + "번 그림" }), txt(x, "name", { max: R.LIMITS.itemName, label: "오답 재료 " + (i + 1) + "번 이름", ph: "예: 우유", fk: "dec-name" + i })]));
      box.appendChild(row);
    });
    box.appendChild(addBtn("dec", "오답 재료 추가", d.decoys, R.LIMITS.decoys, function () { return { name: "", emoji: "" }; }));
    return box;
  }
  function ingOptions(onlyOptional, blank) {   // onlyOptional: 선택 재료만 / 아니면 꼭 필요한 재료만 (손질 대상)
    var o = [["", blank]];
    ed.draft.ingredients.forEach(function (g, i) { if (onlyOptional ? !g.required : g.required) o.push([g.id, (g.emoji || "") + " " + (g.name || "재료 " + (i + 1))]); });
    return o;
  }
  function step4() {
    var d = ed.draft, box = h("div", { class: "ed-step" }), tOpts = [["", "(고르기)"]].concat(toolIds().map(function (t) { return [t, toolText(t)]; }));
    d.prep.forEach(function (p, i) {
      var fk = "prep" + i, row = h("div", { class: "ed-row", role: "group", "aria-label": "손질 " + (i + 1) + "번" });
      row.appendChild(h("div", { class: "ed-rowhead" }, [h("strong", { text: "손질 " + (i + 1) }), rowTools(d.prep, i, 1, fk, null, "손질 " + (i + 1) + "번")]));
      row.appendChild(fld("동작 (한 줄 20자 이내)", txt(p, "label", { label: "손질 " + (i + 1) + "번 동작", ph: "예: 당근 채썰기", fk: "prep-label" + i })));
      row.appendChild(fld("어떤 재료?", sel(p, "target", ingOptions(false, "(고르기)"), { label: "손질 " + (i + 1) + "번 재료", rerender: true, fk: fk + "-t" })));
      var tg = null; d.ingredients.forEach(function (g) { if (g.id === p.target) tg = g; });
      if (tg && tg.required && tg._alt && tg.altName) row.appendChild(fld("언제 하나요?", sel(p, "only", [["", "언제나"], ["main", (tg.name || "재료") + "를 골랐을 때만"], ["alt", tg.altName + "를 골랐을 때만"]], { label: "손질 " + (i + 1) + "번 언제" })));
      row.appendChild(fld("맞는 도구", sel(p, "tool", tOpts, { label: "손질 " + (i + 1) + "번 도구" })));
      row.appendChild(chk(p, "easy", "쉬움에서도 보이기 (손질은 2개까지)"));
      var det = h("details", { class: "ed-more" }, [h("summary", { text: "더 자세히 (틀린 도구, 손질 뒤 모양)" })]);
      det.appendChild(fld("틀린 도구 2개 (비워 두면 자동)", h("div", { class: "ed-line" }, [
        sel(p.toolDecoys, 0, [["", "(자동)"]].concat(toolIds().map(function (t) { return [t, toolText(t)]; })), { label: "틀린 도구 1" }),
        sel(p.toolDecoys, 1, [["", "(자동)"]].concat(toolIds().map(function (t) { return [t, toolText(t)]; })), { label: "틀린 도구 2" })])));
      det.appendChild(fld("손질 뒤 모양 그림 (비우면 재료 그림)", emojiField(p, "after", { multi: true, label: "손질 뒤 모양" })));
      det.appendChild(fld("손질 뒤 설명 (비우면 \"잘 됐어요\")", txt(p, "form", { label: "손질 뒤 설명", ph: "예: 가늘게 썰렸어요" })));
      if (d.ingredients.some(function (g) { return !g.required; })) det.appendChild(fld("선택 재료를 담았으면 그림에 더하기", sel(p, "extra", ingOptions(true, "(없음)"), { label: "더할 선택 재료" })));
      row.appendChild(det); box.appendChild(row);
    });
    box.appendChild(addBtn("prep", "손질 추가", d.prep, R.LIMITS.prep, blankPrep));
    return box;
  }
  function step5() {
    var d = ed.draft, box = h("div", { class: "ed-step" });
    d.cook.forEach(function (s, i) {
      var fk = "cook" + i, row = h("div", { class: "ed-row", role: "group", "aria-label": "요리 순서 " + (i + 1) + "번" });
      row.appendChild(h("div", { class: "ed-rowhead" }, [h("strong", { text: "요리 " + (i + 1) }), rowTools(d.cook, i, R.LIMITS.cookMin, fk, null, "요리 순서 " + (i + 1) + "번")]));
      row.appendChild(fld("할 일 (한 줄 20자 이내)", txt(s, "label", { label: "요리 순서 " + (i + 1) + "번 할 일", ph: "예: 팬에 기름 두르기", fk: "cook-label" + i })));
      row.appendChild(fld("그림", emojiField(s, "art", { multi: true, label: "요리 순서 " + (i + 1) + "번 그림" }), "그림을 1~3개 골라요."));
      row.appendChild(fld("불 세기", choice(HEATS, function () { return s.heat; }, function (v) { s.heat = v; }, "불 세기")));
      row.appendChild(fld("시간", choice(TIMES, function () { return s.time; }, function (v) { s.time = v; }, "시간")));
      row.appendChild(chk(s, "easy", "쉬움에서도 보이기 (요리 순서는 2~4개)"));
      var det = h("details", { class: "ed-more" }, [h("summary", { text: "더 자세히 (틀린 보기, 조심 안내)" })]);
      det.appendChild(fld("틀린 보기 (비워 두면 같은 요리의 다른 단계에서 자동으로 뽑아요)", h("div", { class: "ed-stack" }, [0, 1].map(function (k) {
        return h("div", { class: "ed-line" }, [txt(s.decoyTexts[k], "label", { label: "틀린 보기 " + (k + 1), ph: "예: 소금 넣기" }), emojiField(s.decoyTexts[k], "art", { multi: true, label: "틀린 보기 " + (k + 1) + " 그림" })]); }))));
      det.appendChild(fld("조심 안내 띠", sel(s, "safety", SAFETIES, { label: "조심 안내" })));
      det.appendChild(chk(s, "stack", "접시 위에 층층이 쌓는 그림으로 보여요 (예: 햄버거)"));
      det.appendChild(chk(s, "timer", "시계 그림을 보여 줘요 (예: 면 삶기)"));
      if (d.ingredients.some(function (g) { return !g.required; })) det.appendChild(fld("선택 재료를 담았으면 그림에 더하기", sel(s, "extra", ingOptions(true, "(없음)"), { label: "더할 선택 재료" })));
      row.appendChild(det); box.appendChild(row);
    });
    box.appendChild(addBtn("cook", "요리 순서 추가", d.cook, R.LIMITS.cook, blankCook));
    return box;
  }
  function step6() {
    var d = ed.draft, box = h("div", { class: "ed-step" }), es = allErrors();
    box.appendChild(h("div", { class: "ed-sum" }, [h("div", { class: "ed-sum-title" }, [sp("", d.emoji || "🍽️", true), sp("", " " + (d.name || "(이름 없음)"))])]));
    function list(title, items) {
      var ul = h("ol", { class: "ed-sumlist" }); items.forEach(function (t) { ul.appendChild(h("li", { text: t })); });
      box.appendChild(h("div", { class: "ed-sumbox" }, [h("strong", { text: title + " (" + items.length + ")" }), ul]));
    }
    list("재료", d.ingredients.map(function (g) { return (g.emoji || "") + " " + g.name + (g.altName ? " 또는 " + g.altName : "") + (g.required ? "" : " (선택)"); }));
    list("오답 재료", d.decoys.map(function (x) { return (x.emoji || "") + " " + x.name; }));
    list("손질", d.prep.map(function (p) { return p.label; }));
    list("요리 순서", d.cook.map(function (s) { return (s.art ? Array.from(s.art)[0] : "") + " " + s.label; }));
    function cnt(a) { return a.filter(function (x) { return x.easy; }).length; }
    box.appendChild(h("p", { class: "ed-hint", id: "edEasyNote", text: "쉬움에서 보이게 고른 것: 재료 " + cnt(d.ingredients) + "개, 손질 " + cnt(d.prep) + "개, 요리 순서 " + cnt(d.cook) + "개 (0개인 칸은 자동으로 줄여요)" }));
    if (es.length) box.appendChild(errBox(es, true));
    else box.appendChild(h("p", { class: "ed-ok", role: "status", text: "✅ 고칠 곳이 없어요. 미리 해본 뒤 저장해요." }));
    return box;
  }
  var BUILD = [step1, step2, step3, step4, step5, step6];

  /* ---------- 화면 ---------- */
  function stepBar() {
    var ol = h("ol", { class: "ed-steps", "aria-label": "단계" });
    STEPS.forEach(function (n, i) { ol.appendChild(h("li", { class: i + 1 === ed.step ? "cur" : (i + 1 < ed.step ? "past" : ""), "aria-current": i + 1 === ed.step ? "step" : null, text: (i + 1 < ed.step ? "✅ " : (i + 1) + ". ") + n })); });
    return ol;
  }
  function paint(fk) {
    var w = h("section", { class: "teacher ed" });
    w.appendChild(h("h1", { id: "prompt", tabindex: "-1", text: (ed.origId ? "✏️ 음식 고치기" : "➕ 음식 추가") }));
    w.appendChild(h("div", { class: "btn-bar ed-top" }, [btn("btn-small", "↩️", "목록으로 (쓴 내용은 남아요)", function () { A.go("#/foods"); }, { id: "btnEdList" })]));
    w.appendChild(stepBar());
    w.appendChild(h("h2", { class: "ed-h", id: "edHead", tabindex: "-1", "data-fk": "head", text: ed.step + ". " + STEPS[ed.step - 1] }));
    w.appendChild(h("p", { class: "ed-intro", text: INTRO[ed.step - 1] }));
    if (ed.errors.length && ed.step !== 6) w.appendChild(errBox(ed.errors, false));
    if (ed.step === 6 && ed.errors.length && ed.errors.some(function (e) { return e.save; })) w.appendChild(h("div", { class: "ed-bad", role: "alert", text: "⚠️ " + ed.errors[0].msg }));
    w.appendChild(BUILD[ed.step - 1]());
    var nav = h("div", { class: "dock ed-nav" });
    if (ed.step > 1) nav.appendChild(btn("btn-xl", "⬅️", "이전", function () { go(ed.step - 1); }, { id: "btnEdPrev" }));
    if (ed.step < 6) nav.appendChild(btn("btn-xl btn-primary", "➡️", "다음", function () { next(); }, { id: "btnEdNext" }));
    else {
      nav.appendChild(btn("btn-xl", "▶️", "미리 해보기", preview, { id: "btnEdPreview" }));
      nav.appendChild(btn("btn-xl btn-ok", "💾", "저장하기", save, { id: "btnEdSave" }));
    }
    w.appendChild(nav);
    ui.show(w, { noSpeak: true, focus: null, noScroll: true });
    focusFk(fk);
  }
  function focusFk(fk) {
    var el = null;
    if (fk && fk.indexOf("last-") === 0) {   // 새로 추가한 마지막 줄의 첫 입력으로
      var rows = document.querySelectorAll(".ed-row");
      if (rows.length) { var lr = rows[rows.length - 1]; el = lr.querySelector("input[type=text]:not(.ed-emoji-in)"); lr.scrollIntoView({ block: "center" }); }
    } else if (fk) {
      el = document.querySelector('[data-fk="' + fk + '"]');
      if (el && el.disabled) { var alt = document.querySelector('[data-fk="' + fk.replace(/-(up|down)$/, function (m, d) { return d === "up" ? "-down" : "-up"; }) + '"]'); el = alt && !alt.disabled ? alt : document.querySelector('[data-fk="head"]'); }
    }
    if (!el) el = document.getElementById("edHead");
    if (el && el.focus) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } }
  }
  function rerender(fk) { paint(fk); }
  function go(n) { ed.step = n; ed.errors = []; paint("head"); window.scrollTo(0, 0); }
  function fix(n) { ed.step = n; ed.errors = allErrors().filter(function (e) { return e.step === n; }); paint("head"); window.scrollTo(0, 0); }
  function next() {
    var es = allErrors().filter(function (e) { return e.step === ed.step; });
    if (es.length) { ed.errors = es; paint("head"); window.scrollTo(0, 0); return; }
    ed.errors = []; ed.step++; paint("head"); window.scrollTo(0, 0);
  }
  function preview() {
    var es = allErrors(); if (es.length) { ed.errors = es; paint("head"); window.scrollTo(0, 0); return; }
    var b = L.preview(ed.draft); if (!b.ok) { ed.errors = b.errors; ed.errors.forEach(function (e) { e.save = true; }); paint("head"); return; }
    ui.S = null; A.go("#/cook/preview/1");
  }
  function save() {
    var es = allErrors(); if (es.length) { ed.errors = es; paint("head"); window.scrollTo(0, 0); return; }
    var res = L.save(ed.draft, { allowDupName: !!(ed.origId && ed.draft.name === ed.origName) });
    if (!res.ok) { ed.errors = res.errors && res.errors.length ? res.errors : [{ step: 6, save: true, msg: ed.saveFailText(res.reason) }]; ed.errors.forEach(function (e) { e.save = true; }); paint("head"); window.scrollTo(0, 0); return; }
    ed.notice = "✅ 저장했어요: " + ed.draft.emoji + " " + ed.draft.name; ed.draft = null; ed.dirty = false; ed.origId = null; ed.errors = [];
    A.go("#/foods");
  }

  /* ---------- 목록 / 새로 시작 확인 / 지우기 확인 ---------- */
  function foodEdit() {
    ui.S = null; L.clearPreview();
    if (!ed.draft) begin("");
    paint();
  }
  function foods() {
    ui.S = null; L.clearPreview();
    var w = h("section", { class: "teacher ed" });
    w.appendChild(h("h1", { id: "prompt", tabindex: "-1", text: "🍳 음식 추가·관리" }));
    if (ed.notice) { w.appendChild(h("p", { class: "ed-ok", id: "foodNotice", role: "status", text: ed.notice })); ed.notice = ""; }
    var top = h("div", { class: "btn-bar" });
    if (ed.draft) top.appendChild(btn("btn-primary", "✏️", "쓰던 요리 이어서 쓰기" + (ed.draft.name ? " (" + ed.draft.name + ")" : ""), function () { A.go("#/foodedit"); }, { id: "btnResume" }));
    top.appendChild(btn(ed.draft ? "" : "btn-primary", "➕", "새 음식 만들기", function () { ed.startNew(""); }, { id: "btnNewFood" }));
    w.appendChild(top);
    var sec = h("section", { id: "customList" }), list = L.list();
    sec.appendChild(h("h2", { text: "추가한 음식 (" + list.length + ")" }));
    if (!list.length) sec.appendChild(h("p", { class: "desc", id: "customNone", text: "아직 추가한 음식이 없어요. \"새 음식 만들기\"를 눌러 보세요." }));
    list.forEach(function (c) {
      sec.appendChild(h("div", { class: "ed-item", "data-custom": c.id }, [
        h("span", { class: "ed-item-name" }, [sp("", c.emoji, true), sp("", " " + c.name)]),
        h("span", { class: "ed-tools" }, [
          btn("btn-small", "✏️", "고치기", function () { ed.startEdit(c.id); }, { "data-edit": c.id, "aria-label": c.name + " 고치기" }),
          btn("btn-small", "🗑️", "지우기", function () { A.go("#/fooddel/" + c.id); }, { "data-del": c.id, "aria-label": c.name + " 지우기" })])]));
    });
    if (L.badCount()) sec.appendChild(h("p", { class: "desc", text: "⚠️ " + A.T("t_foodBad", { n: L.badCount() }) }));
    w.appendChild(sec);
    var base = h("section", { id: "builtinList" });
    base.appendChild(h("h2", { text: "기본 요리 (고치거나 지울 수 없어요)" }));
    var ul = h("div", { class: "ed-chips" });
    D.recipes.forEach(function (r) { if (!r.custom) ul.appendChild(h("span", { class: "ed-chip" }, [sp("", "🔒 " + r.emoji + " " + r.name)])); });
    base.appendChild(ul); w.appendChild(base);
    w.appendChild(h("div", { class: "btn-bar" }, [
      btn("", "📦", "내보내기·가져오기", function () { A.go("#/pack"); }, { id: "btnToPack" }),
      btn("btn-primary", "↩️", "선생님 설정으로", function () { A.go("#/teacher"); }, { id: "btnToTeacher" })]));
    ui.show(w, { noSpeak: true });
  }
  function foodNew() {
    var w = h("section", { class: "finish" });
    w.appendChild(h("h1", { class: "prompt", id: "prompt", tabindex: "-1", text: "쓰던 요리가 있어요 🤔" }));
    w.appendChild(h("p", { class: "hintline", text: "새로 시작하면 쓰던 내용이 지워져요." }));
    w.appendChild(h("div", { class: "btn-bar" }, [
      btn("btn-xl", "✏️", "이어서 쓰기", function () { A.go("#/foodedit"); }, { id: "btnKeep" }),
      btn("btn-xl btn-primary", "🆕", "새로 시작", function () { begin(ed.pendingName); A.go("#/foodedit"); }, { id: "btnFresh" })]));
    ui.show(w, { noSpeak: true });
  }
  function foodDel(id) {
    var c = L.get(id); if (!c) { A.go("#/foods"); return; }
    var w = h("section", { class: "finish" });
    w.appendChild(h("h1", { class: "prompt", id: "prompt", tabindex: "-1", text: "정말 지울까요? 🤔" }));
    w.appendChild(h("p", { class: "hintline", id: "delName", text: c.emoji + " " + c.name }));
    w.appendChild(h("p", { class: "hintline", text: "이 요리와 받은 도장이 지워져요. 되돌릴 수 없어요." }));
    w.appendChild(h("div", { class: "btn-bar" }, [
      btn("btn-xl", "🙂", "아니요", function () { A.go("#/foods"); }, { id: "btnNo" }),
      btn("btn-xl btn-primary", "🗑️", "네", function () {
        var res = L.remove(id);
        if (!res.ok) { ed.notice = "⚠️ " + ed.saveFailText(res.reason); } else ed.notice = "지웠어요: " + c.emoji + " " + c.name;
        if (ed.draft && ed.origId === id) { ed.draft = null; ed.dirty = false; ed.origId = null; }
        A.go("#/foods"); }, { id: "btnYes" })]));
    ui.show(w, { noSpeak: true });
  }
  A.screens.foods = foods; A.screens.foodEdit = foodEdit; A.screens.foodNew = foodNew; A.screens.foodDel = foodDel;
})();
