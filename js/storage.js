/* storage.js - localStorage 래퍼. 실패해도 메모리에서 동작. 이름/도장은 이 기기에만 저장 */
(function () {
  var A = window.CookApp, P = "cookclass.v1.";
  var DEF = { sound: true, autoRead: true, fontSize: "normal", difficulty: "easy", reducedMotion: false, oneTapPrep: false, dragEnabled: false, challengeHelp: true };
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
      if (["easy", "normal", "challenge"].indexOf(r.difficulty) < 0) r.difficulty = "easy"; if (r.fontSize !== "large") r.fontSize = "normal"; return r; },
    setSetting: function (k, v) { var s = S.settings(); s[k] = v; set("settings", JSON.stringify(s)); },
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
    clearProgress: function () { del("stamps"); del("name"); }   // 설정은 유지
  };
})();
