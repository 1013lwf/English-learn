// Procedural Web Audio SFX + real en-US-AnaNeural MP3 voice engine (iOS/WeChat unlock safe)
(function (global) {
  let ctx = null;
  let muted = false;
  let activeAudio = null;
  let audioUnlocked = false;
  const audioCache = {};

  try {
    muted = global.localStorage && global.localStorage.getItem('ga-unit6-numbers-muted') === '1';
  } catch (_) {}

  function getCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function unlock() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    getCtx();
    try {
      const a = new Audio();
      a.muted = true;
      a.src = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
      const p = a.play();
      if (p && p.catch) p.catch(function () {});
    } catch (_) {}
  }

  function tone(freq, dur, type, vol, delay, slideTo) {
    const c = getCtx();
    if (!c) return;
    const now = c.currentTime + (delay || 0);
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol || 0.12, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function stopVoice() {
    if (activeAudio) {
      try {
        activeAudio.pause();
        activeAudio.currentTime = 0;
      } catch (_) {}
      activeAudio = null;
    }
    try {
      if (global.speechSynthesis) global.speechSynthesis.cancel();
    } catch (_) {}
  }

  function speakKey(key, fallbackText) {
    if (muted) return;
    const map = global.UNIT6_AUDIO || {};
    const url = key && map[key];
    stopVoice();
    if (url) {
      try {
        let a = audioCache[key];
        if (!a) {
          a = new Audio(url);
          a.preload = 'auto';
          audioCache[key] = a;
        }
        a.currentTime = 0;
        activeAudio = a;
        const p = a.play();
        if (p && p.catch) {
          p.catch(function () {
            if (fallbackText) speakFallback(fallbackText);
          });
        }
        return;
      } catch (_) {}
    }
    if (fallbackText) speakFallback(fallbackText);
  }

  function speakFallback(text) {
    if (muted || !text) return;
    try {
      if (!global.speechSynthesis) return;
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      u.rate = 0.92;
      global.speechSynthesis.speak(u);
    } catch (_) {}
  }

  const SFX = {
    unlock: unlock,
    isMuted: function () { return muted; },
    toggleMute: function () {
      muted = !muted;
      if (muted) stopVoice();
      try {
        if (global.localStorage) global.localStorage.setItem('ga-unit6-numbers-muted', muted ? '1' : '0');
      } catch (_) {}
      return muted;
    },
    stopVoice: stopVoice,
    speakKey: speakKey,
    speakNumber: function (n) {
      if (n >= 1 && n <= 10) {
        speakKey('num_' + n, String(n));
      }
    },
    click: function () {
      tone(540, 0.06, 'triangle', 0.09, 0, 720);
    },
    pop: function (n) {
      const base = 360 + Math.min(10, Math.max(1, n || 1)) * 38;
      tone(base, 0.09, 'sine', 0.13, 0, base * 1.28);
    },
    remove: function () {
      tone(420, 0.08, 'triangle', 0.08, 0, 260);
    },
    coin: function (val) {
      const f = val === 5 ? 1046 : val === 2 ? 880 : 740;
      tone(f, 0.09, 'sine', 0.12, 0, f * 1.18);
      tone(f * 1.5, 0.12, 'triangle', 0.07, 0.05);
    },
    candle: function (n) {
      const f = 440 + Math.min(10, n || 1) * 44;
      tone(f, 0.11, 'sine', 0.11, 0, f * 1.15);
    },
    slice: function () {
      tone(660, 0.07, 'triangle', 0.1, 0, 380);
    },
    success: function () {
      tone(523.25, 0.11, 'triangle', 0.14, 0);
      tone(659.25, 0.11, 'triangle', 0.14, 0.09);
      tone(783.99, 0.15, 'triangle', 0.15, 0.18);
      tone(1046.5, 0.24, 'sine', 0.16, 0.28);
    },
    wrong: function () {
      tone(290, 0.13, 'sawtooth', 0.09, 0, 220);
      tone(215, 0.18, 'sawtooth', 0.08, 0.12, 170);
    },
    win: function () {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, i) {
        tone(f, 0.18, 'triangle', 0.14, i * 0.09);
      });
    },
  };

  global.Unit6SFX = SFX;
})(window);
