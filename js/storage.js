/* storage.js - localStorage 래퍼. 실패해도 메모리에서 동작. 이름/도장은 이 기기에만 저장 */
(function () {
  var A = window.CookApp, P = "cookclass.v1.";
  var DEF = { sound: true, autoRead: true, fontSize: "normal", difficulty: "easy", reducedMotion: false, oneTapPrep: false, dragEnabled: false, challengeHelp: true,
    questOn: true, questCount: 3, rewardEmoji: "🎁", rewardText: "", readHelpMode: "auto" };   // 나의 요리판(켬, 칸 수 2~6, 보상 그림·문구), 글 읽기 도움(자동/켬/끔, 기본 자동)
  var mem = {}, ok = true;
  function get(k) { try { var v = window.localStorage.getItem(P + k); return v === null ? (mem[k] === undefined ? null : mem[k]) : v; } catch (e) { ok = false; return mem[k] === undefined ? null : mem[k]; } }
  function set(k, v) { mem[k] = v; try { window.localStorage.setItem(P + k, v); } catch (e) { ok = false; } }
  function del(k) { delete mem[k]; try { window.localStorage.removeItem(P + k); } catch (e) { ok = false; } }
  // 저장이 꼭 되어야 하는 값(추가한 요리)용: 실패하면 이유를 돌려주고 메모리에는 남기지 않는다. "quota"는 저장 공간이 가득 찬 경우
  function setStrict(k, v) {
    try { window.localStorage.setItem(P + k, v); return { ok: true }; }
    catch (e) {
      var q = e && (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED" || e.code === 22 || e.code === 1014);
      return { ok: false, reason: q ? "quota" : "blocked" };
    }
  }
  function json(k, d) { var v = get(k); if (v == null) return d; try { var o = JSON.parse(v); return o && typeof o === "object" ? o : d; } catch (e) { return d; } }
  var S = A.store = {
    isOk: function () { try { window.localStorage.setItem(P + "_t", "1"); window.localStorage.removeItem(P + "_t"); return ok; } catch (e) { ok = false; return false; } },
    settings: function () { var s = json("settings", {}), r = {}; for (var k in DEF) r[k] = s[k] === undefined ? DEF[k] : s[k];
      if (["easy", "normal", "challenge"].indexOf(r.difficulty) < 0) r.difficulty = "easy"; if (r.fontSize !== "large") r.fontSize = "normal";
      var qc = Math.floor(Number(r.questCount)); r.questCount = qc >= 2 && qc <= 6 ? qc : 3; r.questOn = r.questOn !== false; // 글 읽기 도움: "auto"(쉬움이면 켜짐, 보통·도전이면 꺼짐) / "on" / "off". 선생님이 직접 고른 켬·끔이 항상 먼저.
      // 예전 저장값(readHelp: true/false 한 개): true -> "on", false 또는 없음 -> "auto" (예전의 false는 기본값이었을 가능성이 커서 명시적 끔으로 보지 않음)
      var hm = s.readHelpMode; if (hm !== "auto" && hm !== "on" && hm !== "off") hm = s.readHelp === true ? "on" : "auto";
      r.readHelpMode = hm; r.readHelp = hm === "on" ? true : hm === "off" ? false : r.difficulty === "easy";   // readHelp: 지금 실제로 적용되는 값(저장하지 않음)
      r.rewardEmoji = S.cleanEmoji(r.rewardEmoji) || "🎁"; r.rewardText = S.cleanRewardText(r.rewardText); return r; },
    // 보상 그림: 이모지(그림 글자)만, 8자 이내. 아니면 빈 글자
    cleanEmoji: function (v) { var R = A.Rules; if (typeof v !== "string") return ""; var t = v.replace(/\s+/g, ""); if (!t || !R || Array.from(t).length > R.LIMITS.emoji || !R.isEmojiStr(t)) return ""; return t; },
    // 보상 문구: 글자로만 보관(화면에는 textContent로만 표시). 보이지 않는 글자 제거, 한 줄 20자(이모지 제외)까지
    cleanRewardText: function (v) { if (typeof v !== "string") return ""; var R = A.Rules, t = v.replace(/[\u0000-\u001f\u007f-\u009f\u200b\u2028\u2029\u202a-\u202e\u2066-\u2069\ufeff]/g, " ").replace(/\s+/g, " ").trim();
      var a = Array.from(t).slice(0, 40); while (R && a.length && R.lineLen(a.join("")) > 20) a.pop(); return a.join("").trim(); },
    // 나의 요리판 진행 (cookclass.v1.quest): { done: 만든 요리 수(0부터), intro: 처음 안내를 읽었는지 }. 도장과 따로 센다
    quest: function () { var o = json("quest", {}), d = Math.floor(Number(o.done)); return { done: d >= 0 && d <= 9999 ? d : 0, intro: o.intro === true }; },
    // 요리 하나 완성: 칸 수(n)까지만 채운다. 반환 { before, after, n } (칸 수 안으로 맞춘 값)
    addQuest: function (n) { var q = S.quest(), before = Math.min(q.done, n); if (q.done < n) { q.done++; set("quest", JSON.stringify(q)); } return { before: before, after: Math.min(q.done, n), n: n }; },
    markQuestIntro: function () { var q = S.quest(); if (!q.intro) { q.intro = true; set("quest", JSON.stringify(q)); } },
    resetQuest: function () { set("quest", JSON.stringify({ done: 0, intro: false })); },
    setSetting: function (k, v) { var s = S.settings(); s[k] = v; delete s.readHelp; set("settings", JSON.stringify(s)); },   // readHelp는 계산값이라 저장하지 않고 readHelpMode만 저장
    name: function () { var n = get("name"); return n ? String(n).slice(0, 10) : ""; },
    setName: function (n) { n = String(n || "").replace(/[<>]/g, "").trim().slice(0, 10); if (n) set("name", n); else del("name"); },
    stamps: function () { var o = json("stamps", {}); return o; },
    addStamp: function (id) { var o = S.stamps(); var d = new Date(); o[id] = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); set("stamps", JSON.stringify(o)); },
    wishes: function () { var a = json("wishes", []); return Array.isArray(a) ? a.filter(function (x) { return typeof x === "string" && x; }).slice(0, 50) : []; },
    // 반환: "ok" | "dup" | "empty". 15자 이내, 같은 이름은 한 번만
    addWish: function (n) { n = String(n || "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim(); n = Array.from(n).slice(0, 15).join("").trim(); if (!n) return "empty";
      var a = S.wishes(); if (a.indexOf(n) >= 0) return "dup"; a.push(n); set("wishes", JSON.stringify(a)); return "ok"; },
    removeWish: function (i) { var a = S.wishes(); a.splice(i, 1); set("wishes", JSON.stringify(a)); },
    clearWishes: function () { del("wishes"); },
    // 교사가 추가한 요리 목록 (cookclass.v1.customRecipes). 값 모양: { version: 1, recipes: [...] }. 학생 정보는 넣지 않는다.
    customRecipes: function () { var o = json("customRecipes", {}); return Array.isArray(o.recipes) ? o.recipes : []; },
    saveCustomRecipes: function (list) { return setStrict("customRecipes", JSON.stringify({ version: 1, recipes: list })); },
    removeStamp: function (id) { var o = S.stamps(); if (o[id]) { delete o[id]; set("stamps", JSON.stringify(o)); } },
    clearProgress: function () { del("stamps"); del("name"); del("quest"); }   // 설정은 유지
  };
})();
