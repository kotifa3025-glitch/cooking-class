/* engine.js - 요리 진행 로직 (DOM 없음). 요리 이름별 if 없이 데이터만 읽는다. */
(function (root) {
  var A = root.CookApp = root.CookApp || {};
  var EASY_MAX_ING = 5, EASY_MAX_PREP = 2, EASY_MAX_COOK = 4;   // 쉬움 간소 버전 상한 (js/rules.js LIMITS.easy* 와 같은 값)
  function first(s) { return Array.from(s || "").slice(0, 2).join(""); }
  function shuffle(a, rand) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  A.Engine = {
    // start(data, texts, recipeId, difficulty, settings, rand) -> session
    start: function (D, T, recipeId, diffKey, settings, rand) {
      rand = rand || Math.random; settings = settings || {};
      var recipe = null; D.recipes.forEach(function (r) { if (r.id === recipeId) recipe = r; });
      if (!recipe && D.preview && D.preview.id === recipeId) recipe = D.preview;   // 교사가 저장 전에 미리 해보는 요리
      if (!recipe) throw new Error("없는 요리: " + recipeId);
      var diff = D.difficulty[diffKey] || D.difficulty.easy;
      var chosen = {};       // 슬롯 대표 재료 -> 실제 고른 재료 (또는/대체)
      var picked = {};       // item id -> true (담은 재료)
      var S = { recipe: recipe, diffKey: diffKey, diff: diff, phase: 1, tasks: [], idx: 0, chosen: chosen, picked: picked, settings: settings };
      var fmt = function (tpl, v) { return String(tpl).replace(/\{(\w+)\}/g, function (m, k) { return v && v[k] != null ? v[k] : m; }); };
      var josa = A.josa;
      function iname(id) { return D.items[id].name; }
      // 음성용 이름: 요리 데이터에 say(읽을 소리)가 있으면 그것을, 없으면 화면 글 그대로 (js/script.js 참고)
      function sname(id) { var it = D.items[id]; return String(it.say != null && it.say !== "" ? it.say : it.name); }
      function tsay(id) { var t = D.tools[id]; return String(t.say != null && t.say !== "" ? t.say : t.name); }
      function rsay() { return String(recipe.say != null && recipe.say !== "" ? recipe.say : recipe.name); }
      function vo(o, text) { return o && o.say != null && o.say !== "" ? subst(o.say) : subst(text); }
      function slotOf(id) { for (var i = 0; i < recipe.ingredients.length; i++) { var g = recipe.ingredients[i]; if (g.item === id || g.altOf === id) return g; } return null; }
      function resolve(id) { var g = slotOf(id); if (!g) return id; return chosen[g.item] || g.item; }
      // 문구 안의 {sausage} 같은 자리표시자를 실제 고른 재료 이름으로
      function subst(s) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return D.items[k] ? iname(resolve(k)) : m; }); }
      function active(p) { if (!p.only) return true; var g = slotOf(p.only); return !g || resolve(g.item) === p.only; }
      function extraArt(extra) { var s = ""; for (var k in (extra || {})) if (picked[k]) s += extra[k]; return s; }

      // ---- 난이도 쉬움의 간소 버전 (보통·도전은 아래 함수들이 전체를 그대로 돌려준다) ----
      var easy = diffKey === "easy";
      function inEasyList(list, id) { return list.indexOf(id) >= 0; }
      // recipe.easy 의 칸(ingredients/prep/cook)에 값이 있으면 그대로, 없으면 자동 규칙: 재료 앞쪽 필수 5개, 손질 앞 2개, 요리 앞 3개 + 마지막 1개
      function easyIngredients() {
        var req = recipe.ingredients.filter(function (g) { return g.required; }), ez = recipe.easy || {};
        var pick = ez.ingredients && ez.ingredients.length ? req.filter(function (g) { return inEasyList(ez.ingredients, g.item); }) : req.slice(0, EASY_MAX_ING);
        return pick.length ? pick : req.slice(0, 1);
      }
      function easyPrepList() {
        var ez = recipe.easy || {}, base = recipe.prep.filter(function (p) { return !p.only || recipe.ingredients.some(function (g) { return g.item === p.only; }); });   // 쉬움은 "또는" 재료를 묻지 않으므로 앞쪽 재료의 손질만
        if (ez.prep && ez.prep.length) base = base.filter(function (p) { return inEasyList(ez.prep, p.id); });
        else {
          var mine = easyIngredients().map(function (g) { return g.item; });
          var pref = base.filter(function (p) { return mine.indexOf(p.target) >= 0; }), rest = base.filter(function (p) { return mine.indexOf(p.target) < 0; });
          var keep = pref.concat(rest).slice(0, EASY_MAX_PREP); base = base.filter(function (p) { return keep.indexOf(p) >= 0; });
        }
        if (!base.length) base = recipe.prep.slice(0, 1);
        return base.slice(0, EASY_MAX_PREP);
      }
      function easyCookList() {
        var ez = recipe.easy || {}, all = recipe.cook, out;
        if (ez.cook && ez.cook.length) out = all.filter(function (c) { return inEasyList(ez.cook, c.id); });
        else out = all.length <= EASY_MAX_COOK ? all.slice() : all.slice(0, EASY_MAX_COOK - 1).concat(all[all.length - 1]);
        return out.length ? out.slice(0, EASY_MAX_COOK) : all.slice(0, 1);
      }
      function prepList() { return easy ? easyPrepList() : recipe.prep; }
      function cookList() { return easy ? easyCookList() : recipe.cook; }

      function pickTasks() {
        var req = recipe.ingredients;
        if (easy && diff.pickCards === 2) {
          return easyIngredients().map(function (g, i) {
            var dec = recipe.decoys[i % recipe.decoys.length];
            var opts = shuffle([{ id: g.item, correct: true }, { id: dec, correct: false }], rand);
            return mkPick(opts, fmt(T.pickOne, { n: iname(g.item), j: josa(iname(g.item), "을/를") }), false, [g], fmt(T.pickOne, { n: sname(g.item), j: josa(sname(g.item), "을/를") }));
          });
        }
        var opts = [];
        req.forEach(function (g) { opts.push({ id: g.item, correct: true }); if (g.altOf) opts.push({ id: g.altOf, correct: true }); });
        recipe.decoys.forEach(function (d) { opts.push({ id: d, correct: false }); });
        return [mkPick(shuffle(opts, rand), fmt(T.pickAll, { r: recipe.name }), true, req, fmt(T.pickAll, { r: rsay() }))];
      }
      function mkPick(opts, prompt, multi, slots, sayPrompt) {
        return { kind: "pick", multi: multi, prompt: prompt, sayPrompt: sayPrompt, slots: slots, wrong: 0, hintOn: false, done: false,
          options: opts.map(function (o) { return { id: o.id, label: iname(o.id), say: sname(o.id), emoji: D.items[o.id].emoji, correct: o.correct }; }) };
      }
      function prepTasks() {
        return prepList().filter(active).map(function (p) {
          var tgtId = resolve(p.target), tool = D.tools[p.tool];
          var n = Math.max(1, Math.min(p.toolDecoys.length, diff.toolChoices - 1));
          var opts = shuffle([p.tool].concat(p.toolDecoys.slice(0, n)), rand).map(function (t) { return { id: t, label: D.tools[t].name, say: tsay(t), emoji: D.tools[t].emoji, correct: t === p.tool }; });
          return { kind: "prep", id: p.id, prompt: subst(p.label), label: subst(p.label), sayLabel: vo(p, p.label), options: opts, needsTarget: !settings.oneTapPrep, awaitTarget: false, toolId: null,
            target: { id: tgtId, name: iname(tgtId), say: sname(tgtId), emoji: D.items[tgtId].emoji }, after: p.after + extraArt(p.extra), form: p.form,
            safety: p.safety || tool.safety || null, wrong: 0, hintOn: false, done: false };
        });
      }
      function cookTasks() {
        var byId = {}; recipe.cook.forEach(function (c) { byId[c.id] = c; });
        (recipe.choices || []).forEach(function (c) { byId[c.id] = c; });   // 교사가 직접 쓴 틀린 보기
        var list = cookList(), inList = {}; list.forEach(function (c) { inList[c.id] = true; });
        var choiceIds = {}; (recipe.choices || []).forEach(function (c) { choiceIds[c.id] = true; });
        return list.map(function (c, li) {
          var n = Math.max(1, Math.min(c.decoys.length, diff.cookChoices - 1)), decs = c.decoys.slice(0, n);
          if (easy) {   // 쉬움: 빠진 단계가 틀린 보기로 나오면 맞는 답처럼 보일 수 있으므로, 남은 단계(또는 교사가 쓴 틀린 보기)에서만 고른다
            var okd = c.decoys.filter(function (d) { return inList[d] || choiceIds[d]; });
            if (!okd.length) { var far = list.filter(function (x) { return x !== c; }).sort(function (a, b) { return Math.abs(list.indexOf(b) - li) - Math.abs(list.indexOf(a) - li); }); okd = far.length ? [far[0].id] : c.decoys; }
            decs = okd.slice(0, n);
          }
          var ids = shuffle([c.id].concat(decs), rand);
          return { kind: "cook", id: c.id, prompt: T.cookQ, label: subst(c.label), sayLabel: vo(c, c.label), art: c.art + extraArt(c.extra), stack: !!c.stack, heat: c.heat, time: c.time, timer: !!c.timer, awaitTimer: false,
            safety: c.safety || null, wrong: 0, hintOn: false, done: false,
            options: ids.map(function (id) { return { id: id, label: subst(byId[id].label), say: vo(byId[id], byId[id].label), emoji: first(byId[id].art), art: byId[id].art, correct: id === c.id }; }) };
        });
      }
      function beginPhase(n) {
        S.phase = n; S.idx = 0;
        S.tasks = n === 1 ? pickTasks() : n === 2 ? prepTasks() : n === 3 ? cookTasks() : [];
      }
      S.enterPhase = beginPhase;
      S.task = function () { return S.tasks[S.idx] || null; };
      S.total = function () { return S.tasks.length; };
      function hintLimit() { return diffKey === "challenge" ? (settings.challengeHelp === false ? 1e9 : 3) : 2; }
      // 지금 정답으로 눌러야 하는 것
      S.answerId = function () {
        var t = S.task(); if (!t) return null;
        if (t.kind === "pick") { var o = t.options.filter(function (o) { return o.correct && !picked[o.id] && !slotFilledByOther(o.id); }); 
          if (t.multi) { var rq = o.filter(function (x) { var g = slotOf(x.id); return g && g.required; }); if (rq.length) return rq[0].id; return null; }
          return o.length ? o[0].id : null; }
        if (t.kind === "prep") { if (t.awaitTarget) return "@target"; if (t.done) return null; return t.options.filter(function (o) { return o.correct; })[0].id; }
        if (t.kind === "cook") { if (t.awaitTimer) return "@timer"; return t.options.filter(function (o) { return o.correct; })[0].id; }
        return null;
      };
      function slotFilledByOther(id) { var g = slotOf(id); if (!g) return false; return !!(picked[g.item] || (g.altOf && picked[g.altOf])) && !picked[id]; }
      S.hintAllowed = function () { var t = S.task(); if (!t) return false; if (diff.hintButton) return true; return t.wrong >= hintLimit(); };
      // 반짝일 대상 (쉬움은 항상, 그 외는 2회 오답 후 또는 💡)
      S.glowId = function () { var t = S.task(); if (!t) return null; if (diff.alwaysGlow || t.hintOn || t.wrong >= hintLimit()) return S.answerId(); return null; };
      S.useHint = function () { var t = S.task(); if (!t || !S.hintAllowed()) return null; t.hintOn = true; return S.answerId(); };
      S.isPicked = function (id) { return !!picked[id]; };
      S.disabledOption = function (id) { return !!picked[id] || slotFilledByOther(id); };
      S.missing = function () { return (easy ? easyIngredients() : recipe.ingredients).filter(function (g) { return g.required && !picked[g.item] && !(g.altOf && picked[g.altOf]); }); };
      S.canFinishPick = function () { return S.missing().length === 0; };
      function wrongRes(t) { t.wrong++; return { correct: false, wrong: t.wrong, showHint: t.wrong >= hintLimit(), praise: [T.wrong] }; }
      function finishTask(t) { t.done = true; t.wrong = 0; t.hintOn = false; }
      // choose: 카드/도구/보기 누르기
      S.choose = function (id) {
        var t = S.task(); if (!t) return null;
        var o = t.options.filter(function (x) { return x.id === id; })[0]; if (!o) return null;
        if (t.kind === "pick") {
          if (S.disabledOption(id)) return { correct: true, already: true, praise: [T.alreadyIn] };
          if (!o.correct) return wrongRes(t);
          picked[id] = true; var g = slotOf(id); if (g) chosen[g.item] = id; t.wrong = 0; t.hintOn = false;
          var done = !t.multi; if (done) finishTask(t);
          return { correct: true, done: done, canFinish: S.canFinishPick(), praise: [T.praiseHead, fmt(T.praisePick, { n: o.label, j: josa(o.label, "을/를") })], say: [T.praiseHead, fmt(T.praisePick, { n: o.say, j: josa(o.say, "을/를") })] };
        }
        if (t.kind === "prep") {
          if (t.awaitTarget || t.done) return { correct: true, already: true, praise: [] };
          if (!o.correct) return wrongRes(t);
          t.toolId = id; t.wrong = 0; t.hintOn = false;
          if (t.needsTarget) { t.awaitTarget = true; return { correct: true, done: false, awaitTarget: true, praise: [fmt(T.pickTarget, { n: t.target.name, j: josa(t.target.name, "을/를") })] }; }
          finishTask(t); return { correct: true, done: true, praise: [t.label, T.praiseDo], say: [t.sayLabel, T.praiseDo] };
        }
        if (t.kind === "cook") {
          if (t.done || t.awaitTimer) return { correct: true, already: true, praise: [] };
          if (!o.correct) return wrongRes(t);
          t.wrong = 0; t.hintOn = false;
          if (t.timer) { t.awaitTimer = true; return { correct: true, done: false, awaitTimer: true, praise: [t.label, T.timerNote], say: [t.sayLabel, T.timerNote] }; }
          finishTask(t); return { correct: true, done: true, praise: [t.label, T.praiseDo], say: [t.sayLabel, T.praiseDo] };
        }
        return null;
      };
      S.tapTarget = function () {
        var t = S.task(); if (!t || t.kind !== "prep") return null;
        if (t.done) return { correct: true, already: true, praise: [] };
        if (!t.awaitTarget) return { needTool: true, praise: [T.pickToolFirst] };
        t.awaitTarget = false; finishTask(t); return { correct: true, done: true, praise: [t.label, T.praiseDo], say: [t.sayLabel, T.praiseDo] };
      };
      S.timerDone = function () { var t = S.task(); if (!t || !t.awaitTimer) return null; t.awaitTimer = false; finishTask(t); return { correct: true, done: true, praise: [t.label, T.praiseDo], say: [t.sayLabel, T.praiseDo] }; };
      S.finishPick = function () { var t = S.task(); if (t && t.multi && S.canFinishPick()) { finishTask(t); return true; } return false; };
      // 다음 과제로. 단계가 끝나면 "phaseEnd"
      S.next = function () { S.idx++; return S.idx >= S.tasks.length ? "phaseEnd" : "task"; };
      S.doneIndex = function () { return S.tasks.filter(function (t) { return t.done; }).length; };
      S.summary = function () {
        var out = [];
        prepList().filter(active).forEach(function (p) { out.push({ emoji: D.items[resolve(p.target)].emoji, text: subst(p.label), say: vo(p, p.label) }); });
        cookList().forEach(function (c) { out.push({ emoji: first(c.art), text: subst(c.label), say: vo(c, c.label) }); });
        return out;
      };
      S.donePraise = function () { return [T.doneHead, fmt(T.doneLine, { r: recipe.name, j: josa(recipe.name, "을/를") })]; };
      S.doneSay = function () { return [T.doneHead, fmt(T.doneLine, { r: rsay(), j: josa(rsay(), "을/를") })]; };   // 음성용 (요리 이름의 say 반영)
      beginPhase(1);
      return S;
    }
  };
})(typeof window !== "undefined" ? window : globalThis);
