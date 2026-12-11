/* speech.js - Web Speech API (한국어). 상태: ready / no-ko / unsupported */
(function () {
  var A = window.CookApp, synth = window.speechSynthesis, voice = null, state = synth ? "no-ko" : "unsupported";
  var ok = typeof window.SpeechSynthesisUtterance === "function";
  if (!ok) state = "unsupported";
  function refresh() {
    if (!synth || !ok) { state = "unsupported"; return; }
    var vs = []; try { vs = synth.getVoices() || []; } catch (e) {}
    voice = null;
    for (var i = 0; i < vs.length; i++) { var l = (vs[i].lang || "").replace("_", "-").toLowerCase(); if (l === "ko-kr" || l.indexOf("ko") === 0) { voice = vs[i]; break; } }
    state = voice ? "ready" : "no-ko";
  }
  refresh();
  if (synth && synth.addEventListener) { try { synth.addEventListener("voiceschanged", function () { refresh(); if (A.onVoiceChange) A.onVoiceChange(); }); } catch (e) {} }
  // 음성 전용: 개수 숫자를 우리말 수관형사로 (브라우저 음성이 "3개"를 "3번지"처럼 읽는 것을 막는다). 화면 글자는 숫자 그대로 둔다.
  var ONES = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉"];
  var TENS = ["", "열", "스물", "서른", "마흔", "쉰", "예순", "일흔", "여든", "아흔"];
  function nativeNum(n) {
    n = Math.floor(Number(n));
    if (!(n >= 1 && n <= 99)) return String(n);   // 범위 밖은 그대로 둔다
    if (n === 20) return "스무";
    return TENS[Math.floor(n / 10)] + ONES[n % 10];
  }
  A.nativeNum = nativeNum;
  // 읽을 글 만들기: 문구의 "{n}개"처럼 숫자 뒤에 "개"가 붙은 자리를 "세 개"로 바꿔 채운다. 교사가 적은 글에는 쓰지 않는다.
  A.TS = function (key, vars) {
    var t = (window.COOK_TEXT || {})[key]; if (t == null) t = key;
    t = String(t).replace(/\{(\w+)\}\s*개/g, function (m, k) { return vars && vars[k] != null ? nativeNum(vars[k]) + " 개" : m; });
    return A.fill(t, vars);
  };
  var started = false;           // 첫 사용자 동작(시작 버튼) 이후에만 읽기
  A.speech = {
    status: function () { refresh(); return state; },
    voiceName: function () { return voice ? voice.name : ""; },
    unlock: function () { started = true; },
    // force: 🔊 버튼처럼 학생이 직접 누른 경우 true. 자동 읽기는 false (설정과 첫 동작 확인)
    // helpOn: "글 읽기 도움"이 켜져 있으면 true. 자동 읽기 스위치가 꺼져 있어도 자동으로 읽는다 (첫 동작 확인은 그대로)
    speak: function (text, force, helpOn) {
      if (!text) return false;
      if (!force && (!started || !(A.store.settings().autoRead || helpOn))) return false;
      if (!ok || !synth) return false;
      try {
        synth.cancel();
        var u = new window.SpeechSynthesisUtterance(String(text).replace(/[\p{Extended_Pictographic}️]/gu, "").replace(/[·]/g, " "));
        u.lang = "ko-KR"; if (voice) u.voice = voice; u.volume = 0.8; u.rate = 0.85; u.pitch = 1.0;
        synth.speak(u); return state === "ready";
      } catch (e) { return false; }
    },
    // 지금 자동 읽기가 실제로 일어나는 상태인지 (첫 동작 이후, 자동 읽기 켬 또는 글 읽기 도움 켬)
    willAuto: function () { var s = A.store.settings(); return started && ok && !!synth && !!(s.autoRead || s.readHelp); },
    stop: function () { try { if (synth) synth.cancel(); } catch (e) {} }
  };
})();
