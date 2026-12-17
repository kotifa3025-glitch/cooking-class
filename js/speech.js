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
  // 숫자를 우리말로 읽는 변환(A.nativeNum, A.TS)과 읽을 문장 만들기는 js/script.js(소리 대본)에 있습니다.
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
        var say = A.Script ? A.Script.clean(text) : String(text).replace(/[\p{Extended_Pictographic}️]/gu, "").replace(/[·]/g, " ");   // 그림 글자는 읽지 않음
        if (!say) return false;
        synth.cancel();   // 새 소리가 시작되면 앞의 소리는 끊는다 (겹치거나 쌓이지 않음)
        var u = new window.SpeechSynthesisUtterance(say);
        u.lang = "ko-KR"; if (voice) u.voice = voice; u.volume = 0.8; u.rate = 0.85; u.pitch = 1.0;
        synth.speak(u); return state === "ready";
      } catch (e) { return false; }
    },
    // 지금 자동 읽기가 실제로 일어나는 상태인지 (첫 동작 이후, 자동 읽기 켬 또는 글 읽기 도움 켬)
    willAuto: function () { var s = A.store.settings(); return started && ok && !!synth && !!(s.autoRead || s.readHelp); },
    // 지금 소리가 나고 있는지 (칭찬을 끝까지 읽은 뒤 다음 화면으로 넘어가려고 씀. 알 수 없으면 false)
    busy: function () { try { return !!(synth && (synth.speaking || synth.pending)); } catch (e) { return false; } },
    started: function () { return started; },
    stop: function () { try { if (synth) synth.cancel(); } catch (e) {} }
  };
})();
