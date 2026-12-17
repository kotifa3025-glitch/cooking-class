/* script.js - 소리 대본: "무엇을 읽을지"를 한 곳에서 만든다.
   - 실제 읽기(screens.js)와 선생님 설정의 "음성 점검"(audit.js)이 모두 이 파일의 함수를 씁니다. 그래서 점검 목록이 실제 읽기와 어긋나지 않습니다.
   - 읽을 문장(음성용)이 따로 없는 곳(recipes.js의 say 필드가 없는 곳)은 화면 글을 그대로 읽습니다. 그림 글자(이모지)는 읽지 않습니다.
   - 학생 이름은 어떤 문장에도 넣지 않습니다. 숫자+개/칸은 우리말 수관형사("세 개")로 바꿉니다.
   - DOM을 쓰지 않습니다(node에서도 시험할 수 있음). */
(function (root) {
  var A = root.CookApp = root.CookApp || {};
  var EMO = /[\p{Extended_Pictographic}\p{Regional_Indicator}️‍⃣]/gu;
  // 음성용 글: 그림 글자를 빼고, 가운뎃점은 띄어쓰기로, 공백 정리
  function clean(s) { return s == null ? "" : String(s).replace(EMO, "").replace(/[·]/g, " ").replace(/\s+/g, " ").trim(); }
  var ONES = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉"];
  var TENS = ["", "열", "스물", "서른", "마흔", "쉰", "예순", "일흔", "여든", "아흔"];
  function nativeNum(n) {
    n = Math.floor(Number(n));
    if (!(n >= 1 && n <= 99)) return String(n);   // 범위 밖은 그대로 둔다
    if (n === 20) return "스무";
    return TENS[Math.floor(n / 10)] + ONES[n % 10];
  }
  A.nativeNum = nativeNum;
  // 문구의 "{n}개", "{a}칸"처럼 숫자 뒤에 개/칸이 붙은 자리를 "세 개", "한 칸"으로 바꿔 채운다. 교사가 적은 글에는 쓰지 않는다.
  A.TS = function (key, vars) {
    var t = (root.COOK_TEXT || {})[key]; if (t == null) t = key;
    t = String(t).replace(/\{(\w+)\}\s*(개|칸)/g, function (m, k, u) { return vars && vars[k] != null ? nativeNum(vars[k]) + " " + u : m; });
    return A.fill(t, vars);
  };
  function T() { return root.COOK_TEXT || {}; }
  function v(key, vars) { return clean(A.TS(key, vars)); }                 // 문구 키 -> 음성용 글
  function fmt(tpl, vars) { return String(tpl).replace(/\{(\w+)\}/g, function (m, k) { return vars && vars[k] != null ? vars[k] : m; }); }
  // 여러 조각을 한 번의 읽기 글로 잇는다. 같은 조각은 한 번만(같은 문장을 두 번 읽지 않음). 끝이 문장부호면 그대로 이어 붙인다
  function join(parts) {
    var out = [], seen = {};
    (parts || []).forEach(function (p) {
      p = clean(p); if (!p || seen[p]) return; seen[p] = true;
      if (out.length && !/[.!?…]$/.test(out[out.length - 1])) out[out.length - 1] += ".";
      out.push(p);
    });
    return out.join(" ");
  }
  function cardName(o) { return clean(o && o.say != null ? o.say : (o && o.label)); }   // 카드 이름의 음성 글

  var Sc = A.Script = {
    clean: clean, join: join, v: v, nativeNum: nativeNum, cardName: cardName,
    praise: function () { return v("praiseHead"); },              // 칭찬은 짧게: "잘했어요!"
    wrong: function () { return v("wrong"); },                    // 오답 안내: "다시 해볼까요?"
    safety: function () { return v("safety"); },
    // 카드·보기를 눌렀을 때 읽을 조각들 (이름, 맞으면 짧은 칭찬)
    reactRight: function (name, withPraise) { return withPraise ? [name, Sc.praise()] : [name]; },
    reactWrong: function (name) { return [name, Sc.wrong()]; },
    // 요리판 안내(음성): "요리 세 개를 만들면 선물"
    questSay: function (n, full) { return full ? v("questFull") : v("questLine", { n: n }); },
    // ---- 활동 화면: 화면에 보이는 글(screen)과 읽는 글(say) ----
    pickQ: function (t) { return clean(t.sayPrompt != null ? t.sayPrompt : t.prompt); },
    prepMode: function (t) { return t.done ? "done" : t.awaitTarget ? "target" : "tool"; },
    // 손질 화면의 안내 줄 (도구를 눌러요 / OO을 눌러요 / 손질 뒤 설명)
    prepInstr: function (t, mode) {
      var TX = T(), j = function (w) { return A.josa(w, "을/를"); };
      if (mode === "done") return { screen: t.form, say: clean(t.form) };
      if (mode === "target") { var sn = t.target.say != null ? t.target.say : t.target.name;
        return { screen: A.fill(TX.pickTarget, { n: t.target.name, j: j(t.target.name) }), say: clean(A.fill(TX.pickTarget, { n: sn, j: j(sn) })) }; }
      return { screen: TX.pickTool, say: v("pickTool") };
    },
    // 화면 하나의 읽을 조각들 [{k, t}]: q 질문, i 안내, s 안전 안내. 같은 화면에서 같은 조각을 또 읽지 않는 데 k를 쓴다
    segsPick: function (t) { return [{ k: "q", t: Sc.pickQ(t) }]; },
    segsPrep: function (t) {
      return [{ k: "q", t: clean(t.sayLabel != null ? t.sayLabel : t.prompt) }, { k: "i", t: Sc.prepInstr(t, Sc.prepMode(t)).say }, { k: "s", t: t.safety ? Sc.safety() : "" }];
    },
    segsCook: function (t, end) {
      return [{ k: "q", t: end ? clean(t.sayLabel != null ? t.sayLabel : t.label) : v("cookQ") }, { k: "i", t: t.awaitTimer ? v("timerNote") : "" }, { k: "s", t: t.safety && !end ? Sc.safety() : "" }];
    },
    segsText: function (segs) { return join((segs || []).map(function (g) { return g.t; })); },
    // 완성 화면: [칭찬, 완성 문구] + (별이 채워졌으면 요리판 안내)
    doneSegs: function (S, quest) {
      var d = S.doneSay(), segs = [{ k: "d0", t: clean(d[0]) }, { k: "d1", t: clean(d[1]) }];
      if (quest && quest.gain) segs.push({ k: "q", t: join([v("questFilled"), quest.full ? v("questFull") : v("questOfSay", { a: quest.after, b: quest.n })]) });
      return segs;
    },
    // 시작 화면: 제목, 인사말(이름은 빼고), 이름 안내, 시작 안내
    startLines: function (hasName) {
      var TX = T(), a = [{ id: "title", screen: TX.title, say: v("title"), when: "자동" }];
      if (hasName) a.push({ id: "hello", screen: "(이름) 님, 안녕하세요!", say: v("helloSay"), when: "자동" });
      a.push({ id: "namePrompt", screen: TX.namePrompt, say: v("namePrompt"), when: "자동" });
      a.push({ id: "startSay", screen: "", say: v("startSay"), when: "자동" });
      return a;
    },
    startIntro: function (hasName) { return join(Sc.startLines(hasName).map(function (x) { return x.say; })); },

    /* ---------- 음성 점검: 요리 하나를 실제 읽기와 같은 함수로 끝까지 돌려 보며 읽을 문장을 모은다 ---------- */
    // 반환 { groups:[{title, rows:[{what, screen, say, when}]}], total, empty }
    audit: function (D, TX, recipe, diffKey, settings) {
      var groups = [], seen = {}, tx = TX || T();
      function G(title) { var g = { title: title, rows: [] }; groups.push(g); return g; }
      function row(g, what, screen, say, when) { g.rows.push({ what: what, screen: screen == null ? "" : String(screen), say: clean(say), when: when }); }
      var S;
      try { S = A.Engine.start(D, tx, recipe.id, diffKey, settings || {}, function () { return 0.5; }); }
      catch (e) { var ge = G("점검 오류"); row(ge, "이 요리를 열 수 없어요", "", "", "자동"); return finish(groups); }
      var gSel = G("요리 고르기 화면");
      row(gSel, "요리 카드 이름", recipe.name, cardName({ label: recipe.name, say: recipe.say }), "눌렀을 때");
      try {
        // ---- ① 재료 ----
        var g1 = G("① 재료 고르기"), t, guard = 0, wrongDone = false;
        while ((t = S.task()) && guard++ < 60) {
          row(g1, t.multi ? "질문 (재료를 한꺼번에)" : "재료 질문", t.prompt, Sc.pickQ(t), "자동");
          t.options.forEach(function (o) { row(g1, "카드 이름", o.label, cardName(o), "눌렀을 때"); });
          if (!wrongDone) { var bad = t.options.filter(function (o) { return !o.correct; })[0];
            if (bad) { wrongDone = true; var wr = S.choose(bad.id); row(g1, "틀린 카드를 눌렀을 때", wr ? wr.praise.join(" / ") : "", join(Sc.reactWrong(cardName(bad))), "눌렀을 때"); } }
          if (t.multi) {
            var mains = recipe.ingredients.map(function (g) { return g.item; });   // "또는" 재료가 있으면 앞쪽 재료를 먼저 고른 갈래를 본다 (뒤쪽 갈래는 아래에서 따로)
            t.options.filter(function (o) { return o.correct; }).sort(function (a, b2) { var x = mains.indexOf(a.id), y = mains.indexOf(b2.id); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y); }).forEach(function (o) {
              if (S.disabledOption(o.id)) return;
              var r = S.choose(o.id); if (!r || r.already) return;
              row(g1, "정답 카드를 눌렀을 때 (이름과 칭찬)", r.praise.join(" / "), join(Sc.reactRight(cardName(o), true)), "눌렀을 때");
              row(g1, "칭찬 글", r.praise.join(" / "), join(r.say || r.praise), "글을 눌렀을 때");
            });
            S.finishPick();
          } else {
            var a = S.answerId(), ao = t.options.filter(function (o) { return o.id === a; })[0], r2 = a ? S.choose(a) : null;
            if (r2 && ao) {
              row(g1, "정답 카드를 눌렀을 때 (이름과 칭찬)", r2.praise.join(" / "), join(Sc.reactRight(cardName(ao), true)), "눌렀을 때");
              row(g1, "칭찬 글", r2.praise.join(" / "), join(r2.say || r2.praise), "글을 눌렀을 때");
            }
          }
          if (S.next() === "phaseEnd") break;
        }
        // ---- ② 손질 ----
        S.enterPhase(2); auditPrep(S, G("② 손질"), true);
        // ---- ③ 요리 ----
        S.enterPhase(3); auditCook(S, G("③ 요리"));
        // ---- ④ 완성 ----
        S.enterPhase(4);
        var g4 = G("④ 완성"), ds = S.donePraise(), dsay = S.doneSay();
        row(g4, "완성 칭찬 (화면에 도착할 때)", ds[0], clean(dsay[0]), "자동");
        row(g4, "완성 문구 (화면에 도착할 때)", ds[1], clean(dsay[1]), "자동");
        row(g4, "도장을 받았을 때", tx.stamped, v("stamped"), "자동");
        row(g4, "\"오늘 만든 순서\" 제목", tx.summary, v("summary"), "글을 눌렀을 때");
        S.summary().forEach(function (x, i) { row(g4, "만든 순서 " + (i + 1) + "번 (글을 눌렀을 때)", x.text, clean(x.say != null ? x.say : x.text), "글을 눌렀을 때"); });
        // ---- "또는" 재료를 골랐을 때만 나오는 손질 (보통·도전) ----
        var alts = recipe.ingredients.filter(function (g) { return g.altOf; });
        if (diffKey !== "easy" && alts.length) {
          var S2 = A.Engine.start(D, tx, recipe.id, diffKey, settings || {}, function () { return 0.5; });
          alts.forEach(function (g) { S2.choose(g.altOf); });
          S2.enterPhase(2); var ga = G("② 손질 (\"또는\" 재료를 골랐을 때만)"); auditPrep(S2, ga, false);
          if (!ga.rows.length) groups.pop();
        }
      } catch (e2) { var gx = G("점검 중 문제"); row(gx, "읽을 문장을 모으다 멈췄어요", String(e2 && e2.message || e2).slice(0, 60), "", "자동"); }
      return finish(groups);

      function auditPrep(S, g, markFirstWrong) {
        var t, guard = 0, wrongDone = !markFirstWrong;
        while ((t = S.task()) && guard++ < 60) {
          if (seen[t.id]) { if (S.next() === "phaseEnd") break; continue; }
          seen[t.id] = true;
          var segs = Sc.segsPrep(t), instr = Sc.prepInstr(t, "tool");
          row(g, "단계 제목 (질문)", t.prompt, segs[0].t, "자동");
          row(g, "안내 (도구)", instr.screen, instr.say, "자동");
          if (t.safety) row(g, "안전 안내", tx.safety, Sc.safety(), "자동");
          t.options.forEach(function (o) { row(g, "도구 카드 이름", o.label, cardName(o), "눌렀을 때"); });
          row(g, "손질할 재료 카드 이름", t.target.name, clean(t.target.say != null ? t.target.say : t.target.name), "눌렀을 때");
          if (!wrongDone) { var bad = t.options.filter(function (o) { return !o.correct; })[0];
            if (bad) { wrongDone = true; var wr = S.choose(bad.id); row(g, "틀린 도구를 눌렀을 때", wr ? wr.praise.join(" / ") : "", join(Sc.reactWrong(cardName(bad))), "눌렀을 때");
              var tt = S.tapTarget(); if (tt && tt.needTool) row(g, "도구를 고르기 전에 재료를 눌렀을 때", tt.praise.join(" / "), join([clean(t.target.say != null ? t.target.say : t.target.name), v("pickToolFirst")]), "눌렀을 때"); } }
          var ans = t.options.filter(function (o) { return o.correct; })[0], r = S.choose(ans.id);
          if (r && r.awaitTarget) {
            var ti = Sc.prepInstr(t, "target");
            row(g, "도구를 고른 뒤 안내", ti.screen, join(Sc.reactRight(cardName(ans), false).concat([ti.say])), "눌렀을 때");
            r = S.tapTarget();
            row(g, "재료를 눌렀을 때 (이름과 칭찬)", r ? r.praise.join(" / ") : "", join(Sc.reactRight(clean(t.target.say != null ? t.target.say : t.target.name), true)), "눌렀을 때");
          } else row(g, "도구를 눌렀을 때 (이름과 칭찬)", r ? r.praise.join(" / ") : "", join(Sc.reactRight(cardName(ans), true)), "눌렀을 때");
          var di = Sc.prepInstr(t, "done");
          row(g, "손질이 끝났을 때 설명", di.screen, di.say, "자동");
          row(g, "칭찬 글", r ? r.praise.join(" / ") : "", join((r && (r.say || r.praise)) || []), "글을 눌렀을 때");
          if (S.next() === "phaseEnd") break;
        }
      }
      function auditCook(S, g) {
        var t, guard = 0, wrongDone = false, last = null;
        while ((t = S.task()) && guard++ < 60) {
          var segs = Sc.segsCook(t, false); last = t;
          row(g, "질문", tx.cookQ, segs[0].t, "자동");
          if (t.safety) row(g, "안전 안내", tx.safety, Sc.safety(), "자동");
          t.options.forEach(function (o) { row(g, "보기 카드", o.label, cardName(o), "눌렀을 때"); });
          if (!wrongDone) { var bad = t.options.filter(function (o) { return !o.correct; })[0];
            if (bad) { wrongDone = true; var wr = S.choose(bad.id); row(g, "틀린 보기를 눌렀을 때", wr ? wr.praise.join(" / ") : "", join(Sc.reactWrong(cardName(bad))), "눌렀을 때"); } }
          var ans = t.options.filter(function (o) { return o.correct; })[0], r = S.choose(ans.id);
          row(g, "정답 보기를 눌렀을 때 (단계 이름과 칭찬)", r ? r.praise.join(" / ") : "", join(Sc.reactRight(cardName(ans), true)), "눌렀을 때");
          if (r && r.awaitTimer) {
            row(g, "시계 안내", tx.timerNote, v("timerNote"), "자동");
            row(g, "\"다 됐어요\" 를 눌렀을 때", tx.timerDone, Sc.praise(), "눌렀을 때");
            r = S.timerDone();
          }
          row(g, "칭찬 글", r ? r.praise.join(" / ") : "", join((r && (r.say || r.praise)) || []), "글을 눌렀을 때");
          if (S.next() === "phaseEnd") break;
        }
        if (last) row(g, "요리 단계가 모두 끝났을 때 제목", last.label, clean(last.sayLabel != null ? last.sayLabel : last.label), "자동");
      }
      function finish(gs) {
        var total = 0, empty = 0;
        gs.forEach(function (g) { g.rows.forEach(function (r) { total++; if (!r.say) empty++; }); });
        return { groups: gs, total: total, empty: empty };
      }
    },

    // 공통 화면(요리와 상관없는 문장). 반환 { groups, total, empty }
    auditCommon: function (settings, hasName) {
      var tx = T(), s = settings || {}, n = s.questCount || 3, groups = [];
      function G(title) { var g = { title: title, rows: [] }; groups.push(g); return g; }
      function row(g, what, screen, say, when) { g.rows.push({ what: what, screen: screen == null ? "" : String(screen), say: clean(say), when: when }); }
      var g0 = G("시작 화면");
      Sc.startLines(hasName).forEach(function (x) { row(g0, x.id === "hello" ? "인사말 (이름은 읽지 않아요)" : x.id === "startSay" ? "시작 안내 (소리로만)" : x.id === "title" ? "제목" : "이름 안내", x.screen, x.say, x.when); });
      row(g0, "작은 안내 (글을 눌렀을 때)", tx.nameNote, v("nameNote"), "글을 눌렀을 때");
      row(g0, "처음 안내 읽기 (첫 터치 또는 🔊에서 한 번에)", "", Sc.startIntro(hasName), "눌렀을 때");
      var g1 = G("요리 선택 화면");
      row(g1, "질문", tx.selectQ, v("selectQ"), "자동");
      row(g1, "나의 요리판 안내", A.fill(tx.questLine, { n: n }), Sc.questSay(n, false), "자동");
      row(g1, "요리판이 가득 찼을 때", tx.questFull, Sc.questSay(n, true), "자동");
      row(g1, "\"먹고 싶은 음식\" 제목", tx.wishTitle, v("wishTitle"), "글을 눌렀을 때");
      row(g1, "어른과 함께 안내", tx.adult, v("adult"), "글을 눌렀을 때");
      var g2 = G("완성 화면의 요리판");
      row(g2, "별이 채워졌을 때", tx.questFilled, join([v("questFilled"), v("questOfSay", { a: 1, b: n })]), "자동");
      row(g2, "요리판이 가득 찼을 때", tx.questFull, join([v("questFilled"), v("questFull")]), "자동");
      var g3 = G("선물 화면");
      var rt = s.rewardText ? s.rewardText : tx.rewardDefault;
      row(g3, "칭찬", tx.rewardGreat, v("rewardGreat"), "자동");
      row(g3, "요리 개수 칭찬", A.fill(tx.rewardPraise, { n: n }), v("rewardPraise", { n: n }), "자동");
      row(g3, "선물 문구 (선생님이 적은 글 그대로)", rt, clean(rt), "자동");
      var g4 = G("모든 요리에서 같은 안내");
      [["안전 안내", "safety"], ["틀렸을 때 안내", "wrong"], ["칭찬 (짧게)", "praiseHead"], ["도구를 먼저 골라요", "pickToolFirst"], ["이미 담았을 때", "alreadyIn"],
        ["힌트가 없을 때 (도전)", "noHint"], ["손질 안내", "pickTool"], ["요리 질문", "cookQ"], ["시계 안내", "timerNote"], ["도장을 받았을 때", "stamped"], ["정말 지울까요?", "areYouSure"]].forEach(function (p) {
        row(g4, p[0], tx[p[1]], v(p[1]), "자동");
      });
      var tot = 0, emp = 0; groups.forEach(function (g) { g.rows.forEach(function (r) { tot++; if (!r.say) emp++; }); });
      return { groups: groups, total: tot, empty: emp };
    }
  };
})(typeof window !== "undefined" ? window : globalThis);
