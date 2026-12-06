/* art.js - 공통 도우미(조사 처리 등). 전역은 window.CookApp 하나만 사용 */
(function () {
  var A = window.CookApp = window.CookApp || {};
  // 받침 유무로 조사 고르기: josa("당근","을/를") -> "을"
  A.josa = function (word, pair) {
    var parts = pair.split("/"), s = String(word).replace(/[^가-힣A-Za-z0-9]+$/, "");
    var c = s.charCodeAt(s.length - 1), has = false;
    if (c >= 0xAC00 && c <= 0xD7A3) has = (c - 0xAC00) % 28 !== 0;
    if (pair === "으로/로" && has && (c - 0xAC00) % 28 === 8) has = false;
    return has ? parts[0] : parts[1];
  };
  A.fill = function (tpl, vars) {
    return String(tpl).replace(/\{(\w+)\}/g, function (m, k) { return vars && vars[k] != null ? vars[k] : m; });
  };
  A.T = function (key, vars) { var t = (window.COOK_TEXT || {})[key]; return A.fill(t == null ? key : t, vars); };
})();
