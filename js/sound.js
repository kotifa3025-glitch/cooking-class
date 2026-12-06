/* sound.js - Web Audio 효과음(파일 없음). 마스터 음량 상한 0.15 고정 */
(function () {
  var A = window.CookApp, ctx = null, master = null, MAX = 0.15;
  function init() {
    if (ctx) { if (ctx.state === "suspended" && ctx.resume) ctx.resume(); return !!ctx; }
    try { var C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
      ctx = new C(); master = ctx.createGain(); master.gain.value = MAX; master.connect(ctx.destination); } catch (e) { ctx = null; }
    return !!ctx;
  }
  function tone(freq, start, dur) {
    var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + start;
    o.type = "sine"; o.frequency.value = freq; o.connect(g); g.connect(master);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.02);
    g.gain.setValueAtTime(1, t + dur - 0.02); g.gain.linearRampToValueAtTime(0, t + dur);
    o.start(t); o.stop(t + dur + 0.01);
  }
  function enabled() { return A.store.settings().sound && init(); }
  A.sound = {
    unlock: init,
    maxGain: MAX,
    ding: function () { try { if (!enabled()) return; tone(660, 0, 0.15); tone(880, 0.15, 0.15); } catch (e) {} },   // 딩동
    pong: function () { try { if (!enabled()) return; tone(220, 0, 0.2); } catch (e) {} }                              // 뽕
  };
})();
