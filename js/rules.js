/* rules.js - 요리 데이터 규칙 (공유 모듈: 브라우저와 node 검증이 같은 코드를 씁니다)
   - checkEngineRecipe: 엔진용 요리 한 개 검사 (tools/validate-recipes.js 와 브라우저가 함께 사용)
   - sanitizeCustom : 교사가 입력했거나 파일에서 읽은 "추가 요리"를 허용 필드만 남겨 정리하고 검사
   - compileCustom  : 추가 요리 -> 엔진용 요리(재료 사전 포함)
   - buildRecipe    : 위 세 단계를 한 번에 (저장 전, 가져오기, 불러오기 모두 이것을 씁니다)
   - parsePack/buildPack: 요리 묶음 파일(JSON)
   신뢰하지 않는 입력(가져오기 파일)을 다루므로: 알려진 필드만 복사, 길이·개수·범위 검사, HTML은 글자로만 취급(이 파일은 화면을 만들지 않음). */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module && module.exports) module.exports = api;
  else { var A = root.CookApp = root.CookApp || {}; A.Rules = api; }
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";
  var FORMAT = "cookclass-recipes", VERSION = 1;
  var LIMITS = {
    maxFileBytes: 1048576,      // 가져오기 파일 1MB
    maxRecipesPerFile: 50,      // 파일 하나에 요리 50개
    maxCustomTotal: 100,        // 이 기기에 추가한 요리 전체 100개
    line: 20,                   // 학생 화면 한 줄 20자 (이모지 제외)
    rawChars: 60,               // 글 한 칸의 원래 길이 상한
    say: 30,                    // 읽을 소리(say, 선택 항목)의 길이: 화면에는 나오지 않으므로 20자 규칙은 아니고 따로 상한만 둠
    recipeName: 11,             // "OO을 다 만들었어요"가 한 줄(20자)에 들어가는 길이
    itemName: 12,               // "OO을 잘 골랐어요"가 한 줄에 들어가는 길이
    emoji: 8, art: 16,          // 이모지 한 칸 / 그림 여러 개 칸 (코드 포인트 수)
    ingredients: 12, decoys: 4, prep: 12, cookMin: 3, cook: 15, stepDecoys: 2,
    easyIngredients: 5, easyPrep: 2, easyCook: 4, easyCookMin: 2   // 난이도 쉬움의 간소 버전 상한 (재료 5, 손질 2, 요리 순서 2~4)
  };
  var VESSELS = ["🍳", "🍲", "🍱", "🍽️"];
  var ID_RE = /^[a-z0-9][a-z0-9-]{0,31}$/, LID_RE = /^[a-z][a-z0-9]{0,7}$/;
  var TIME_KEYS = ["short", "mid", "long"];
  var AUTO_TOOLS = ["spoon", "strainer", "hand", "chopsticks", "water", "pot", "pan"];
  var has = Object.prototype.hasOwnProperty;
  // 보이지 않는 글자를 소스에 직접 쓰지 않으려고 숫자로 만든다
  function ch(n) { return String.fromCharCode(n); }
  var CTRL = new RegExp("[" + ch(0) + "-" + ch(31) + ch(127) + "-" + ch(159) + ch(0x200B) + ch(0x2028) + ch(0x2029) + ch(0x202A) + "-" + ch(0x202E) + ch(0x2066) + "-" + ch(0x2069) + ch(0xFEFF) + "]", "g");
  var PICTO_STRIP = new RegExp("[\\p{Extended_Pictographic}" + ch(0xFE0F) + ch(0x200D) + "]", "gu");
  var EMOJI_PARTS = new RegExp("[\\p{Extended_Pictographic}\\p{Regional_Indicator}" + ch(0xFE0F) + ch(0x200D) + ch(0x20E3) + "\\u{1F3FB}-\\u{1F3FF}]", "gu");

  function isObj(v) { return v !== null && typeof v === "object" && !Array.isArray(v); }
  function rd(o, k) { return isObj(o) && has.call(o, k) ? o[k] : undefined; }
  function cpLen(s) { return Array.from(String(s)).length; }
  // 20자 규칙에서 세는 글자 수: {재료} 자리표시자는 3글자, 이모지는 세지 않음
  function lineStrip(s) { return String(s).replace(/\{\w+\}/g, "소시지").replace(PICTO_STRIP, "").trim(); }
  function lineLen(s) { return Array.from(lineStrip(s)).length; }
  function clean(s) { return String(s).replace(CTRL, " ").replace(/\s+/g, " ").trim(); }
  function isEmojiStr(s) {
    return s.length > 0 && /[\p{Extended_Pictographic}\p{Regional_Indicator}]/u.test(s) &&
      s.replace(EMOJI_PARTS, "") === "";
  }
  function firstEmoji(s) { return Array.from(String(s || "")).slice(0, 2).join(""); }
  function byteLength(s) {
    if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(s).length;
    if (typeof Buffer !== "undefined") return Buffer.byteLength(s, "utf8");
    return s.length * 3;
  }

  /* ---------- 엔진용 요리 한 개 검사 (node 검증과 브라우저 공용) ---------- */
  function checkEngineRecipe(D, r, errs, warns) {
    warns = warns || [];
    var W = r.name;
    function chk(s, where) { var n = lineLen(s); if (n > LIMITS.line) errs.push(where + ": 20자 초과(" + n + ") \"" + s + "\""); }
    function nm(id) { return (D.items[id] || {}).name; }
    chk(r.name, W + " 이름"); if (r.intro != null) chk(r.intro, W + " 소개");
    function sayChk(o, where) { if (o && o.say !== undefined && o.say !== null && (typeof o.say !== "string" || cpLen(o.say) > LIMITS.say || /[{}]/.test(o.say))) errs.push(where + ": 읽을 소리(say)는 " + LIMITS.say + "자까지의 글자예요"); }
    sayChk(r, W);
    if (!r.id) errs.push(W + ": id 없음");
    if (!r.ingredients || !r.ingredients.length) errs.push(W + ": 재료 없음");
    if (!r.prep || !r.prep.length) errs.push(W + ": 손질 단계 없음");
    if (!r.cook || !r.cook.length) errs.push(W + ": 요리 단계 없음");
    if (!r.ingredients || !r.prep || !r.cook) return;
    var slotItems = [];
    r.ingredients.forEach(function (g) {
      if (!D.items[g.item]) errs.push(W + ": 없는 재료 " + g.item);
      if (g.altOf && !D.items[g.altOf]) errs.push(W + ": 없는 대체 재료 " + g.altOf);
      slotItems.push(g.item); if (g.altOf) slotItems.push(g.altOf);
    });
    (r.decoys || []).forEach(function (d) {
      if (!D.items[d]) errs.push(W + ": 없는 오답 재료 " + d);
      if (slotItems.indexOf(d) >= 0) errs.push(W + ": 오답 재료가 정답 재료와 같아요 " + d);
    });
    if (!r.decoys || !r.decoys.length) errs.push(W + ": 오답 재료 없음");
    var sids = {};
    r.prep.forEach(function (p, i) {
      var w = W + " 손질" + (i + 1);
      if (sids[p.id]) errs.push(w + ": id 중복"); sids[p.id] = true;
      [p.label, p.form].forEach(function (v) { chk(v, w); }); sayChk(p, w);
      if (!D.items[p.target]) errs.push(w + ": 없는 대상 " + p.target);
      if (!D.tools[p.tool]) errs.push(w + ": 없는 도구 " + p.tool);
      if (!p.toolDecoys || p.toolDecoys.length < 2) errs.push(w + ": 도구 오답 2개 필요");
      (p.toolDecoys || []).forEach(function (t) { if (!D.tools[t]) errs.push(w + ": 없는 도구 " + t); if (t === p.tool) errs.push(w + ": 오답 도구가 정답과 같아요"); });
      if (p.only && !r.ingredients.some(function (g) { return g.item === p.only || g.altOf === p.only; })) errs.push(w + ": only 재료 없음");
      if (p.extra) Object.keys(p.extra).forEach(function (k) { if (!r.ingredients.some(function (g) { return g.item === k; })) errs.push(w + ": extra 재료 없음 " + k); });
    });
    var cids = {};
    r.cook.forEach(function (c) { cids[c.id] = true; });
    (r.choices || []).forEach(function (c) { cids[c.id] = true; chk(c.label, W + " 보기 " + c.id); if (!c.art) errs.push(W + " 보기 " + c.id + ": art 없음"); });
    r.cook.forEach(function (c, i) {
      var w = W + " 요리" + (i + 1);
      chk(c.label, w); sayChk(c, w);
      if (!c.art) errs.push(w + ": art 없음");
      if ([0, 1, 2, 3].indexOf(c.heat) < 0) errs.push(w + ": heat 0~3");
      if (!(c.time === null || TIME_KEYS.indexOf(c.time) >= 0)) errs.push(w + ": time 값 오류");
      if (!c.decoys || c.decoys.length < 2) errs.push(w + ": decoys 2개 필요");
      (c.decoys || []).forEach(function (d) { if (!cids[d]) errs.push(w + ": 없는 decoy " + d); if (d === c.id) errs.push(w + ": decoy가 자기 자신"); });
      if (c.extra) Object.keys(c.extra).forEach(function (k) { if (!r.ingredients.some(function (g) { return g.item === k; })) errs.push(w + ": extra 재료 없음 " + k); });
      if (c.heat > 0 && c.safety !== "fire") warns.push(w + ": 불을 쓰는데 safety가 fire가 아님");
    });
    checkEasy(r, W, errs, warns);
    chk(r.name + "을 다 만들었어요", W + " 완성 문구");
    r.ingredients.forEach(function (g) { var n = nm(g.item); chk(n + "을 잘 골랐어요", W + " 칭찬"); chk(n + "을 담아요", W + " 질문"); chk(n + "을 눌러요", W + " 손질 안내"); });
    chk(W + " 재료를 담아요", W + " 질문");
  }
  // 쉬움 간소 버전(easy): 선택 항목. 있으면 참조하는 id가 실제로 있는지, 개수가 상한 안인지 검사
  function checkEasy(r, W, errs, warns) {
    var ez = r.easy; if (ez === undefined || ez === null) return;
    if (!isObj(ez)) { errs.push(W + " 쉬움: 모양이 맞지 않아요"); return; }
    Object.keys(ez).forEach(function (k) { if (["ingredients", "prep", "cook"].indexOf(k) < 0) errs.push(W + " 쉬움: 알 수 없는 항목 " + k); });
    function ids(key, valid, min, max, what) {
      var v = ez[key]; if (v === undefined || v === null) return [];
      if (!Array.isArray(v)) { errs.push(W + " 쉬움 " + what + ": 목록이 아니에요"); return []; }
      var seen = {};
      v.forEach(function (x) {
        if (typeof x !== "string" || valid.indexOf(x) < 0) errs.push(W + " 쉬움 " + what + ": 없는 항목 " + String(x).slice(0, 20));
        else if (seen[x]) errs.push(W + " 쉬움 " + what + ": 항목이 겹쳐요 " + x); seen[x] = true; });
      if (v.length > max) errs.push(W + " 쉬움 " + what + ": " + max + "개까지예요 (지금 " + v.length + "개)");
      if (v.length < min) errs.push(W + " 쉬움 " + what + ": 최소 " + min + "개 필요해요");
      return v;
    }
    var ing = ids("ingredients", r.ingredients.filter(function (g) { return g.required; }).map(function (g) { return g.item; }), 1, LIMITS.easyIngredients, "재료");
    ids("prep", r.prep.map(function (p) { return p.id; }), 1, LIMITS.easyPrep, "손질");
    ids("cook", r.cook.map(function (c) { return c.id; }), LIMITS.easyCookMin, LIMITS.easyCook, "요리 순서");
    if (ing.length && Array.isArray(ez.prep)) r.prep.forEach(function (p) { if (ez.prep.indexOf(p.id) >= 0 && ing.indexOf(p.target) < 0 && !p.only) warns.push(W + " 쉬움: 손질 " + p.id + "의 재료가 쉬움 재료에 없어요"); });
  }
  function checkRecipeSet(recipes, errs) {
    var ids = {}; recipes.forEach(function (r) { if (ids[r.id]) errs.push((r.name || r.id) + ": id 중복 " + r.id); ids[r.id] = true; });
  }
  function checkTexts(T, errs) { Object.keys(T).forEach(function (k) { if (k.indexOf("t_") !== 0) { var n = lineLen(T[k]); if (n > LIMITS.line) errs.push("texts." + k + ": 20자 초과(" + n + ") \"" + T[k] + "\""); } }); }
  function checkItems(D, errs) {
    Object.keys(D.tools || {}).forEach(function (k) { var v = D.tools[k]; if (v && v.say !== undefined && v.say !== null && (typeof v.say !== "string" || cpLen(v.say) > LIMITS.say)) errs.push("tools." + k + ": 읽을 소리(say)는 " + LIMITS.say + "자까지의 글자예요"); });
    Object.keys(D.items).forEach(function (k) {
      var v = D.items[k]; if (!v.name || !v.emoji) errs.push("items." + k + " 이름/이모지 없음");
      if (v.say !== undefined && v.say !== null && (typeof v.say !== "string" || cpLen(v.say) > LIMITS.say)) errs.push("items." + k + ": 읽을 소리(say)는 " + LIMITS.say + "자까지의 글자예요");
      var n = lineLen(v.name); if (n > LIMITS.line) errs.push("items." + k + ": 20자 초과(" + n + ")");
    });
  }

  /* ---------- 추가 요리(교사 입력/파일) 정리 + 검사 ---------- */
  // 반환 { recipe, errors:[{step, path, msg}] }. step은 양식 단계 번호(1 이름, 2 재료, 3 오답 재료, 4 손질, 5 요리 순서)
  function sanitizeCustom(raw, env) {
    env = env || {};
    var tools = env.tools || [], errs = [], out = {};
    function E(step, path, msg) { errs.push({ step: step, path: path, msg: msg }); }
    function text(step, path, where, v, o) {
      o = o || {}; var max = o.max || LIMITS.line;
      if (v == null || v === "") { if (o.required) E(step, path, where + ": 글을 써 주세요"); return ""; }
      if (typeof v !== "string") { E(step, path, where + ": 글자가 아니에요"); return ""; }
      if (v.length > 400) { E(step, path, where + ": 너무 길어요"); return ""; }
      var s = clean(v);
      if (!s) { if (o.required) E(step, path, where + ": 글을 써 주세요"); return ""; }
      if (cpLen(s) > LIMITS.rawChars) { E(step, path, where + ": 너무 길어요"); return ""; }
      if (/[{}]/.test(s)) { E(step, path, where + ": { } 는 쓸 수 없어요"); return s; }
      var n = lineLen(s);
      if (n > max) E(step, path, where + ": 글이 " + max + "자를 넘어요 (" + n + "자)");
      return s;
    }
    function emoji(step, path, where, v, o) {
      o = o || {};
      if (v == null || v === "") { if (o.required) E(step, path, where + ": 그림(이모지)을 골라 주세요"); return ""; }
      if (typeof v !== "string" || v.length > 200) { E(step, path, where + ": 그림이 너무 길거나 맞지 않아요"); return ""; }
      var s = v.replace(/\s+/g, "");
      if (cpLen(s) > (o.max || LIMITS.emoji)) { E(step, path, where + ": 그림이 너무 길어요"); return ""; }
      if (!isEmojiStr(s)) { E(step, path, where + ": 이모지(그림 글자)만 쓸 수 있어요"); return ""; }
      return s;
    }
    // 읽을 소리(선택): 화면에는 나오지 않는 음성 전용 글. 비워 두면 화면 글을 그대로 읽는다. 길이 상한만 검사
    function sayText(step, path, where, v) {
      if (v == null || v === "") return "";
      if (typeof v !== "string") { E(step, path, where + ": 글자가 아니에요"); return ""; }
      if (v.length > 400) { E(step, path, where + ": 너무 길어요"); return ""; }
      var t = clean(v);
      if (cpLen(t) > LIMITS.say) { E(step, path, where + ": 읽을 소리는 " + LIMITS.say + "자까지 쓸 수 있어요"); return ""; }
      if (/[{}]/.test(t)) { E(step, path, where + ": { } 는 쓸 수 없어요"); return ""; }
      return t;
    }
    function bool(step, path, where, v, def) {
      if (v === undefined || v === null) return def;
      if (typeof v !== "boolean") { E(step, path, where + ": 켬/끔 값이 맞지 않아요"); return def; }
      return v;
    }
    function list(step, path, where, v, max, min) {
      if (v === undefined || v === null) v = [];
      if (!Array.isArray(v)) { E(step, path, where + ": 목록이 아니에요"); return []; }
      if (v.length > max) { E(step, path, where + ": " + max + "개까지 쓸 수 있어요 (지금 " + v.length + "개)"); return v.slice(0, max); }
      if (v.length < (min || 0)) E(step, path, where + ": 최소 " + min + "개 필요해요");
      return v;
    }
    if (!isObj(raw)) { E(1, "", "요리 자료의 모양이 맞지 않아요"); return { recipe: null, errors: errs }; }

    var id = rd(raw, "id");
    if (typeof id !== "string" || !ID_RE.test(id)) E(1, "id", "요리 번호(id)가 맞지 않아요");
    else if (id === "preview" && !env.preview) E(1, "id", "요리 번호(id)로 쓸 수 없는 이름이에요");
    out.id = typeof id === "string" && ID_RE.test(id) ? id : "";
    out.name = text(1, "name", "음식 이름", rd(raw, "name"), { max: LIMITS.recipeName, required: true });
    out.emoji = emoji(1, "emoji", "음식 그림", rd(raw, "emoji"), { required: true });
    out.intro = text(1, "intro", "소개", rd(raw, "intro"));
    var rsy = sayText(1, "say", "음식 이름 읽을 소리", rd(raw, "say")); if (rsy) out.say = rsy;
    var ves = rd(raw, "vessel");
    if (ves === undefined || ves === null || ves === "") out.vessel = "🍳";
    else if (typeof ves === "string" && VESSELS.indexOf(ves) >= 0) out.vessel = ves;
    else { E(1, "vessel", "그릇 그림을 다시 골라 주세요"); out.vessel = "🍳"; }

    // 재료
    var names = {}, ids = {}, byId = {};
    function usedName(step, path, where, n) {
      if (!n) return; var k = n.toLowerCase();
      if (names[k]) E(step, path, where + ": 같은 이름의 재료가 있어요 (" + n + ")"); names[k] = true;
    }
    out.ingredients = [];
    list(2, "ingredients", "재료", rd(raw, "ingredients"), LIMITS.ingredients, 1).forEach(function (g, i) {
      var p = "ingredients." + i, w = "재료 " + (i + 1) + "번";
      if (!isObj(g)) { E(2, p, w + ": 모양이 맞지 않아요"); return; }
      var o = {};
      var gid = rd(g, "id"); if (typeof gid !== "string" || !LID_RE.test(gid) || ids[gid]) E(2, p + ".id", w + ": 번호표가 맞지 않거나 겹쳐요"); else ids[gid] = true;
      o.id = typeof gid === "string" ? gid : "";
      o.name = text(2, p + ".name", w + " 이름", rd(g, "name"), { max: LIMITS.itemName, required: true });
      o.emoji = emoji(2, p + ".emoji", w + " 그림", rd(g, "emoji"), { required: true });
      o.required = bool(2, p + ".required", w, rd(g, "required"), true);
      if (bool(2, p + ".easy", w + " 쉬움 표시", rd(g, "easy"), false)) { if (o.required) o.easy = true; else E(2, p + ".easy", w + ": 선택 재료는 쉬움에 넣을 수 없어요"); }
      var an = text(2, p + ".altName", w + " 또는 재료 이름", rd(g, "altName"), { max: LIMITS.itemName });
      var ae = emoji(2, p + ".altEmoji", w + " 또는 재료 그림", rd(g, "altEmoji"));
      if (an || ae) {
        if (!an) E(2, p + ".altName", w + ": 또는 재료의 이름을 써 주세요");
        if (!ae) E(2, p + ".altEmoji", w + ": 또는 재료의 그림을 골라 주세요");
        if (!o.required) E(2, p + ".altName", w + ": 선택 재료에는 또는 재료를 쓸 수 없어요");
      }
      o.altName = an; o.altEmoji = ae;
      var isy = sayText(2, p + ".say", w + " 읽을 소리", rd(g, "say")); if (isy) o.say = isy;
      var asy = sayText(2, p + ".altSay", w + " 또는 재료 읽을 소리", rd(g, "altSay")); if (asy) o.altSay = asy;
      usedName(2, p + ".name", w, o.name); usedName(2, p + ".altName", w, an);
      byId[o.id] = o; out.ingredients.push(o);
    });
    if (out.ingredients.length && !out.ingredients.some(function (g) { return g.required; })) E(2, "ingredients", "꼭 필요한 재료가 1개는 있어야 해요");

    // 오답 재료
    out.decoys = [];
    list(3, "decoys", "오답 재료", rd(raw, "decoys"), LIMITS.decoys, 1).forEach(function (d, i) {
      var p = "decoys." + i, w = "오답 재료 " + (i + 1) + "번";
      if (!isObj(d)) { E(3, p, w + ": 모양이 맞지 않아요"); return; }
      var o = { name: text(3, p + ".name", w + " 이름", rd(d, "name"), { max: LIMITS.itemName, required: true }), emoji: emoji(3, p + ".emoji", w + " 그림", rd(d, "emoji"), { required: true }) };
      usedName(3, p + ".name", w, o.name); out.decoys.push(o);
    });

    // 손질
    out.prep = []; var labels = {};
    list(4, "prep", "손질", rd(raw, "prep"), LIMITS.prep, 1).forEach(function (s, i) {
      var p = "prep." + i, w = "손질 " + (i + 1) + "번";
      if (!isObj(s)) { E(4, p, w + ": 모양이 맞지 않아요"); return; }
      var o = {};
      o.label = text(4, p + ".label", w + " 동작 문구", rd(s, "label"), { required: true });
      if (o.label) { if (labels[o.label]) E(4, p + ".label", w + ": 같은 동작 문구가 또 있어요"); labels[o.label] = true; }
      var tg = rd(s, "target"); o.target = typeof tg === "string" ? tg : "";
      if (!o.target || !has.call(byId, o.target)) { E(4, p + ".target", w + ": 어떤 재료인지 골라 주세요"); o.target = ""; }
      else if (!byId[o.target].required) { E(4, p + ".target", w + ": 선택 재료는 손질 대상으로 쓸 수 없어요"); o.target = ""; }
      var only = rd(s, "only"); if (only === undefined || only === null) only = "";
      if (only !== "" && only !== "main" && only !== "alt") { E(4, p + ".only", w + ": 언제 하는지 다시 골라 주세요"); only = ""; }
      if (only && o.target && !byId[o.target].altName) { E(4, p + ".only", w + ": 이 재료에는 또는 재료가 없어요"); only = ""; }
      o.only = only;
      if (bool(4, p + ".easy", w + " 쉬움 표시", rd(s, "easy"), false)) o.easy = true;
      var tool = rd(s, "tool"); o.tool = typeof tool === "string" && tools.indexOf(tool) >= 0 ? tool : "";
      if (!o.tool) E(4, p + ".tool", w + ": 도구를 골라 주세요");
      o.toolDecoys = [];
      list(4, p + ".toolDecoys", w + " 틀린 도구", rd(s, "toolDecoys"), 2).forEach(function (t) {
        if (t === "" || t == null) return;
        if (typeof t !== "string" || tools.indexOf(t) < 0) { E(4, p + ".toolDecoys", w + ": 틀린 도구를 다시 골라 주세요"); return; }
        if (t === o.tool) { E(4, p + ".toolDecoys", w + ": 틀린 도구가 정답 도구와 같아요"); return; }
        if (o.toolDecoys.indexOf(t) >= 0) { E(4, p + ".toolDecoys", w + ": 틀린 도구가 겹쳐요"); return; }
        o.toolDecoys.push(t);
      });
      o.after = emoji(4, p + ".after", w + " 손질 뒤 그림", rd(s, "after"), { max: LIMITS.art });
      o.form = text(4, p + ".form", w + " 손질 뒤 설명", rd(s, "form"));
      var psy = sayText(4, p + ".say", w + " 읽을 소리", rd(s, "say")); if (psy) o.say = psy;
      var ex = rd(s, "extra"); if (ex === undefined || ex === null) ex = "";
      if (ex !== "" && (typeof ex !== "string" || !has.call(byId, ex) || byId[ex].required)) { E(4, p + ".extra", w + ": 더할 선택 재료를 다시 골라 주세요"); ex = ""; }
      o.extra = ex;
      out.prep.push(o);
    });

    // 요리 순서
    out.cook = []; labels = {};
    list(5, "cook", "요리 순서", rd(raw, "cook"), LIMITS.cook, LIMITS.cookMin).forEach(function (s, i) {
      var p = "cook." + i, w = "요리 순서 " + (i + 1) + "번";
      if (!isObj(s)) { E(5, p, w + ": 모양이 맞지 않아요"); return; }
      var o = {};
      o.label = text(5, p + ".label", w + " 문구", rd(s, "label"), { required: true });
      if (o.label) { if (labels[o.label]) E(5, p + ".label", w + ": 같은 문구가 또 있어요"); labels[o.label] = true; }
      o.art = emoji(5, p + ".art", w + " 그림", rd(s, "art"), { required: true, max: LIMITS.art });
      var csy = sayText(5, p + ".say", w + " 읽을 소리", rd(s, "say")); if (csy) o.say = csy;
      var heat = rd(s, "heat"); if (heat === undefined || heat === null) heat = 0;
      if (typeof heat !== "number" || heat !== Math.floor(heat) || heat < 0 || heat > 3) { E(5, p + ".heat", w + ": 불 세기를 다시 골라 주세요"); heat = 0; }
      o.heat = heat;
      var time = rd(s, "time"); if (time === undefined || time === "") time = null;
      if (time !== null && TIME_KEYS.indexOf(time) < 0) { E(5, p + ".time", w + ": 시간을 다시 골라 주세요"); time = null; }
      o.time = time;
      var sf = rd(s, "safety");
      if (sf === undefined || sf === null || sf === "" || sf === "auto") sf = o.heat > 0 ? "fire" : null;
      else if (sf === "none") sf = null;
      else if (sf !== "fire" && sf !== "knife") { E(5, p + ".safety", w + ": 조심 안내를 다시 골라 주세요"); sf = null; }
      o.safety = sf;
      if (bool(5, p + ".easy", w + " 쉬움 표시", rd(s, "easy"), false)) o.easy = true;
      o.stack = bool(5, p + ".stack", w, rd(s, "stack"), false);
      o.timer = bool(5, p + ".timer", w, rd(s, "timer"), false);
      o.decoyTexts = [];
      list(5, p + ".decoyTexts", w + " 틀린 보기", rd(s, "decoyTexts"), LIMITS.stepDecoys + 4).forEach(function (d, k) {
        if (d == null || d === "") return;
        if (!isObj(d)) { E(5, p + ".decoyTexts", w + ": 틀린 보기 모양이 맞지 않아요"); return; }
        var dl = text(5, p + ".decoyTexts." + k, w + " 틀린 보기", rd(d, "label"));
        var da = emoji(5, p + ".decoyTexts." + k + ".art", w + " 틀린 보기 그림", rd(d, "art"), { max: LIMITS.art });
        if (!dl) { if (da) E(5, p + ".decoyTexts." + k, w + ": 틀린 보기 글을 써 주세요"); return; }
        if (dl === o.label) { E(5, p + ".decoyTexts." + k, w + ": 틀린 보기가 정답과 같아요"); return; }
        for (var q = 0; q < o.decoyTexts.length; q++) if (o.decoyTexts[q].label === dl) { E(5, p + ".decoyTexts." + k, w + ": 틀린 보기가 서로 같아요"); return; }
        o.decoyTexts.push({ label: dl, art: da });
      });
      if (o.decoyTexts.length > LIMITS.stepDecoys) { E(5, p + ".decoyTexts", w + ": 틀린 보기는 " + LIMITS.stepDecoys + "개까지예요"); o.decoyTexts = o.decoyTexts.slice(0, LIMITS.stepDecoys); }
      var ex = rd(s, "extra"); if (ex === undefined || ex === null) ex = "";
      if (ex !== "" && (typeof ex !== "string" || !has.call(byId, ex) || byId[ex].required)) { E(5, p + ".extra", w + ": 더할 선택 재료를 다시 골라 주세요"); ex = ""; }
      o.extra = ex;
      out.cook.push(o);
    });
    // 쉬움 표시 개수 (표시가 하나도 없으면 쉬움은 자동 규칙으로 줄여요)
    function nEasy(a) { return a.filter(function (x) { return x.easy; }).length; }
    if (nEasy(out.ingredients) > LIMITS.easyIngredients) E(2, "ingredients", "쉬움에 넣을 재료는 " + LIMITS.easyIngredients + "개까지예요 (지금 " + nEasy(out.ingredients) + "개)");
    if (nEasy(out.prep) > LIMITS.easyPrep) E(4, "prep", "쉬움에 넣을 손질은 " + LIMITS.easyPrep + "개까지예요 (지금 " + nEasy(out.prep) + "개)");
    var ec = nEasy(out.cook);
    if (ec > LIMITS.easyCook) E(5, "cook", "쉬움에 넣을 요리 순서는 " + LIMITS.easyCook + "개까지예요 (지금 " + ec + "개)");
    if (ec > 0 && ec < LIMITS.easyCookMin) E(5, "cook", "쉬움에 넣을 요리 순서는 " + LIMITS.easyCookMin + "개 이상이에요 (지금 " + ec + "개)");
    return { recipe: out, errors: errs };
  }

  /* ---------- 추가 요리 -> 엔진용 요리 ---------- */
  function compileCustom(c, D) {
    var pfx = c.id.replace(/-/g, "_"), items = {}, itemOf = {}, altOf = {};
    var toolIds = Object.keys(D.tools);
    var ingredients = c.ingredients.map(function (g) {
      var k = pfx + "_" + g.id; items[k] = { name: g.name, emoji: g.emoji }; itemOf[g.id] = k; if (g.say) items[k].say = g.say;
      var o = { item: k, required: g.required };
      if (g.altName) { var ka = k + "__alt"; items[ka] = { name: g.altName, emoji: g.altEmoji }; if (g.altSay) items[ka].say = g.altSay; o.altOf = ka; altOf[g.id] = ka; }
      return o;
    });
    var decoys = c.decoys.map(function (d, i) { var k = pfx + "__d" + (i + 1); items[k] = { name: d.name, emoji: d.emoji }; return k; });
    function extraOf(gid) { if (!gid || !itemOf[gid]) return undefined; var o = {}; o[itemOf[gid]] = items[itemOf[gid]].emoji; return o; }
    var prep = c.prep.map(function (s, i) {
      var tgt = s.only === "alt" ? altOf[s.target] : itemOf[s.target];
      var dec = s.toolDecoys.slice();
      AUTO_TOOLS.concat(toolIds).forEach(function (t) { if (dec.length < 2 && t !== s.tool && dec.indexOf(t) < 0 && D.tools[t]) dec.push(t); });
      var o = { id: "p" + (i + 1), label: s.label, target: tgt, tool: s.tool, toolDecoys: dec.slice(0, 2),
        after: s.after || items[tgt].emoji, form: s.form || "잘 됐어요" };
      if (s.say) o.say = s.say;
      if (s.only) o.only = s.only === "alt" ? altOf[s.target] : itemOf[s.target];
      var ex = extraOf(s.extra); if (ex) o.extra = ex;
      return o;
    });
    var n = c.cook.length, choices = [];
    var cook = c.cook.map(function (s, i) {
      var cid = "c" + (i + 1), decoys = [];
      s.decoyTexts.forEach(function (d, k) {
        var j = (i + 2 + k) % n; if (j === i) j = (j + 1) % n;
        var ch = { id: cid + "x" + (k + 1), label: d.label, art: d.art || firstEmoji(c.cook[j].art) };
        choices.push(ch); decoys.push(ch.id);
      });
      var others = []; for (var j = 0; j < n; j++) if (j !== i) others.push(j);
      others.sort(function (a, b) { var da = Math.abs(a - i), db = Math.abs(b - i); return db - da || b - a; });
      for (var q = 0; q < others.length && decoys.length < LIMITS.stepDecoys; q++) decoys.push("c" + (others[q] + 1));
      var o = { id: cid, label: s.label, art: s.art, heat: s.heat, time: s.time, safety: s.safety, decoys: decoys };
      if (s.say) o.say = s.say;
      if (s.stack) o.stack = true; if (s.timer) o.timer = true;
      var ex = extraOf(s.extra); if (ex) o.extra = ex;
      return o;
    });
    var recipe = { id: c.id, name: c.name, emoji: c.emoji, intro: c.intro || (c.name + " 만들기"), vessel: c.vessel, custom: true,
      ingredients: ingredients, decoys: decoys, prep: prep, cook: cook, result: { emoji: c.emoji } };
    if (c.say) recipe.say = c.say;
    var ez = {};   // 쉬움 표시를 한 항목만 모아 엔진용 easy로 (표시가 없는 칸은 엔진이 자동으로 줄임)
    var ei = c.ingredients.filter(function (g) { return g.easy; }).map(function (g) { return itemOf[g.id]; });
    var ep = []; c.prep.forEach(function (s, i) { if (s.easy) ep.push("p" + (i + 1)); });
    var ek = []; c.cook.forEach(function (s, i) { if (s.easy) ek.push("c" + (i + 1)); });
    if (ei.length) ez.ingredients = ei; if (ep.length) ez.prep = ep; if (ek.length) ez.cook = ek;
    if (ei.length || ep.length || ek.length) recipe.easy = ez;
    if (choices.length) recipe.choices = choices;
    return { recipe: recipe, items: items };
  }

  // 정리 + 변환 + 엔진 규칙 검사를 한 번에. D는 기본 자료(items, tools 필요)
  function buildRecipe(raw, D, env) {
    env = env || {};
    var s = sanitizeCustom(raw, { tools: Object.keys(D.tools), preview: !!env.preview });
    if (s.errors.length) return { ok: false, errors: s.errors, custom: s.recipe };
    var cp = compileCustom(s.recipe, D), merged = { items: {}, tools: D.tools }, k;
    for (k in D.items) merged.items[k] = D.items[k];
    for (k in cp.items) merged.items[k] = cp.items[k];
    var e2 = [], w2 = []; checkEngineRecipe(merged, cp.recipe, e2, w2);
    if (e2.length) return { ok: false, errors: e2.map(function (m) { return { step: 5, path: "", msg: "이 요리에 문제가 있어요 (" + m + ")" }; }), custom: s.recipe };
    return { ok: true, errors: [], custom: s.recipe, recipe: cp.recipe, items: cp.items };
  }

  /* ---------- 요리 묶음 파일 ---------- */
  function buildPack(customs, dateStr) {
    return { format: FORMAT, version: VERSION, exportedAt: dateStr || "", recipes: customs.map(function (c) { return JSON.parse(JSON.stringify(c)); }) };
  }
  // 반환 { fileError, recipes:[{index, name, emoji, ok, custom, errors:[글]}] }. 요리 하나가 나빠도 파일 전체를 거부하지 않고, 쓸 수 있는 요리와 못 쓰는 요리를 나눠 알려 준다.
  function parsePack(text, D) {
    var res = { fileError: null, recipes: [] };
    if (typeof text !== "string") { res.fileError = "파일을 읽지 못했어요"; return res; }
    if (byteLength(text) > LIMITS.maxFileBytes) { res.fileError = "파일이 너무 커요 (1MB까지 쓸 수 있어요)"; return res; }
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
    var data;
    try { data = JSON.parse(text); } catch (e) { res.fileError = "요리 묶음 파일이 아니에요 (글자가 깨졌거나 JSON 형식이 아니에요)"; return res; }
    if (!isObj(data)) { res.fileError = "요리 묶음 파일이 아니에요"; return res; }
    if (rd(data, "format") !== FORMAT) { res.fileError = "이 프로그램의 요리 묶음 파일이 아니에요"; return res; }
    var v = rd(data, "version");
    if (typeof v !== "number" || v !== VERSION) { res.fileError = "알 수 없는 파일 버전이에요 (" + (typeof v === "number" ? v : "?") + "). 새로운 버전의 파일일 수 있어요"; return res; }
    var arr = rd(data, "recipes");
    if (!Array.isArray(arr)) { res.fileError = "요리 목록이 없어요"; return res; }
    if (arr.length === 0) { res.fileError = "요리가 하나도 없어요"; return res; }
    if (arr.length > LIMITS.maxRecipesPerFile) { res.fileError = "요리가 너무 많아요 (" + LIMITS.maxRecipesPerFile + "개까지, 이 파일은 " + arr.length + "개)"; return res; }
    var seen = {};
    arr.forEach(function (raw, i) {
      var b = buildRecipe(raw, D), nm = isObj(raw) && typeof rd(raw, "name") === "string" ? clean(rd(raw, "name")).slice(0, 30) : "";
      var item = { index: i, name: nm, emoji: b.custom && b.custom.emoji ? b.custom.emoji : "", ok: b.ok, custom: b.ok ? b.custom : null, errors: b.errors.map(function (e) { return e.msg; }) };
      if (b.ok) {
        if (seen[b.custom.id]) { item.ok = false; item.custom = null; item.errors = ["같은 번호(id)의 요리가 파일 안에 또 있어요"]; }
        seen[b.custom.id] = true;
      }
      if (!item.ok && !item.errors.length) item.errors = ["이 요리를 쓸 수 없어요"];
      res.recipes.push(item);
    });
    return res;
  }
  // 이미 있는 요리와 겹치는지: "id" | "name" | null
  function findConflict(custom, existing) {
    var byName = custom.name.toLowerCase(), r = null;
    existing.forEach(function (e) { if (!r && e.id === custom.id) r = "id"; });
    if (r) return r;
    existing.forEach(function (e) { if (!r && String(e.name).toLowerCase() === byName) r = "name"; });
    return r;
  }

  return {
    FORMAT: FORMAT, VERSION: VERSION, LIMITS: LIMITS, VESSELS: VESSELS, ID_RE: ID_RE,
    lineLen: lineLen, cpLen: cpLen, isEmojiStr: isEmojiStr, byteLength: byteLength,
    checkEngineRecipe: checkEngineRecipe, checkRecipeSet: checkRecipeSet, checkTexts: checkTexts, checkItems: checkItems,
    sanitizeCustom: sanitizeCustom, compileCustom: compileCustom, buildRecipe: buildRecipe,
    buildPack: buildPack, parsePack: parsePack, findConflict: findConflict
  };
});
