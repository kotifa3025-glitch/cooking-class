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
  var started = false;           // 첫 사용자 동작(시작 버튼) 이후에만 읽기
  A.speech = {
    status: function () { refresh(); return state; },
    voiceName: function () { return voice ? voice.name : ""; },
    unlock: function () { started = true; },
    // force: 🔊 버튼처럼 학생이 직접 누른 경우 true. 자동 읽기는 false (설정과 첫 동작 확인)
    speak: function (text, force) {
      if (!text) return false;
      if (!force && (!started || !A.store.settings().autoRead)) return false;
      if (!ok || !synth) return false;
      try {
        synth.cancel();
        var u = new window.SpeechSynthesisUtterance(String(text).replace(/[\p{Extended_Pictographic}️]/gu, "").replace(/[·]/g, " "));
        u.lang = "ko-KR"; if (voice) u.voice = voice; u.volume = 0.8; u.rate = 0.85; u.pitch = 1.0;
        synth.speak(u); return state === "ready";
      } catch (e) { return false; }
    },
    stop: function () { try { if (synth) synth.cancel(); } catch (e) {} }
  };
})();
