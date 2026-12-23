(function () {
  "use strict";

  const C = window.CHAPTERS || [];
  const KEY = "english-learn-state-v1";
  const QMAP = {};
  const ALL_QS = [];

  const TYPE_INFO = {
    listening: { ico: "🎧", name: "听力", en: "Listening" },
    reading:   { ico: "📖", name: "阅读", en: "Reading" },
    vocab:     { ico: "🔤", name: "单词", en: "Vocabulary" },
    dialogue:  { ico: "💬", name: "对话", en: "Dialogue" },
    qa:        { ico: "❓", name: "问答", en: "Q & A" }
  };

  C.forEach((ch) => {
    (ch.questions || []).forEach((q) => {
      const enriched = Object.assign({ chId: ch.id, chNum: ch.num, chTitle: ch.title, chCn: ch.cnTitle }, q);
      QMAP[q.id] = enriched;
      ALL_QS.push(enriched);
    });
  });

  // ---------- 6 级英语成长称号 ----------
  const LEVELS = [
    { lv: 1, name: "ABC萌芽小狐狸", minXp: 0 },
    { lv: 2, name: "拼读小能手", minXp: 60 },
    { lv: 3, name: "单词小达人", minXp: 150 },
    { lv: 4, name: "对话小明星", minXp: 280 },
    { lv: 5, name: "英语小博士", minXp: 450 },
    { lv: 6, name: "英语大冒险家", minXp: 650 }
  ];

  // ---------- 6 款星星装扮（小狐狸 Pip 专属） ----------
  const ACCESSORIES = [
    { id: "top_hat",    name: "绅士小礼帽", ico: "🎩", cost: 6,  desc: "英伦风格小礼帽，超有范儿" },
    { id: "headphones", name: "听力大耳机", ico: "🎧", cost: 8,  desc: "戴上它，听力题稳稳拿满分" },
    { id: "glasses",    name: "单词小眼镜", ico: "👓", cost: 10, desc: "圆框智慧眼镜，阅读一目十行" },
    { id: "scarf",      name: "彩虹围巾",   ico: "🧣", cost: 12, desc: "多彩世界温暖围巾，元气满满" },
    { id: "crown",      name: "英语小皇冠", ico: "👑", cost: 18, desc: "闪耀金色皇冠，闯关小冠军" },
    { id: "cape",       name: "冒险家披风", ico: "🦸", cost: 24, desc: "天蓝披风，开启全书大冒险" }
  ];

  // ---------- 8 枚成就勋章 ----------
  const BADGES = [
    { id: "first_ok",  ico: "🌱", name: "初试身手",   desc: "首次答对 1 道英语题" },
    { id: "combo3",    ico: "✨", name: "出口成章",   desc: "连续答对 3 题" },
    { id: "combo5",    ico: "🔥", name: "超级连击",   desc: "连续答对 5 题" },
    { id: "full_star", ico: "🌟", name: "满分小星星", desc: "任意单元获得 3 星通关" },
    { id: "spell3",    ico: "🔤", name: "拼词大师",   desc: "累计拼对 3 个单词积木" },
    { id: "slayer3",   ico: "⚔️", name: "错题克星",   desc: "在错题本消灭 3 只错题怪" },
    { id: "arcade8",   ico: "⚡", name: "极速达人",   desc: "极速挑战单局答对 8 题" },
    { id: "all_units", ico: "🏆", name: "全书通关王", desc: "完成 Unit 1 至 Unit 6 各 1 次" }
  ];

  // ---------- 状态持久化 ----------
  function defaultState() {
    return {
      xp: 0,
      stars: 0,
      muted: false,
      cnGuide: true,
      speechRate: 0.92,
      bestStars: {},
      bestAcc: {},
      cleared: {},
      mistakes: {},
      slayedCount: 0,
      spellCorrect: 0,
      totalCorrect: 0,
      maxCombo: 0,
      arcadeBest: 0,
      ownedAcc: [],
      equippedAcc: [],
      badges: [],
      dailyLog: {}
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaultState();
      return Object.assign(defaultState(), JSON.parse(raw) || {});
    } catch {
      return defaultState();
    }
  }

  let S = loadState();
  function saveState() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {}
  }

  // ---------- 今日答题记录（按本地日期，保留最近 7 天） ----------
  const DAILY_KEEP_DAYS = 7;

  function pad2(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function localDateKey(d) {
    const x = d || new Date();
    return x.getFullYear() + "-" + pad2(x.getMonth() + 1) + "-" + pad2(x.getDate());
  }

  function emptyBucket() {
    return { answered: 0, correct: 0, wrong: 0 };
  }

  function bumpBucket(map, key, isCorrect) {
    if (!key) return;
    if (!map[key] || typeof map[key] !== "object") map[key] = emptyBucket();
    map[key].answered = (map[key].answered || 0) + 1;
    if (isCorrect) map[key].correct = (map[key].correct || 0) + 1;
    else map[key].wrong = (map[key].wrong || 0) + 1;
  }

  function pruneDailyLog() {
    if (!S.dailyLog || typeof S.dailyLog !== "object" || Array.isArray(S.dailyLog)) S.dailyLog = {};
    const keep = {};
    const now = new Date();
    for (let i = 0; i < DAILY_KEEP_DAYS; i++) {
      keep[localDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - i))] = true;
    }
    Object.keys(S.dailyLog).forEach((k) => {
      if (!keep[k]) delete S.dailyLog[k];
    });
  }

  function todayStats() {
    pruneDailyLog();
    const date = localDateKey();
    const day = S.dailyLog[date] || {};
    return {
      date,
      answered: day.answered || 0,
      correct: day.correct || 0,
      wrong: day.wrong || 0,
      byType: day.byType && typeof day.byType === "object" ? day.byType : {},
      byUnit: day.byUnit && typeof day.byUnit === "object" ? day.byUnit : {},
      byModule: day.byModule && typeof day.byModule === "object" ? day.byModule : {}
    };
  }

  function recordDailyAnswer(q, isCorrect, unitId) {
    if (!q) return;
    pruneDailyLog();
    const date = localDateKey();
    if (!S.dailyLog[date] || typeof S.dailyLog[date] !== "object") {
      S.dailyLog[date] = { answered: 0, correct: 0, wrong: 0, byType: {}, byUnit: {}, byModule: {} };
    }
    const day = S.dailyLog[date];
    if (!day.byType || typeof day.byType !== "object") day.byType = {};
    if (!day.byUnit || typeof day.byUnit !== "object") day.byUnit = {};
    if (!day.byModule || typeof day.byModule !== "object") day.byModule = {};
    day.answered = (day.answered || 0) + 1;
    if (isCorrect) day.correct = (day.correct || 0) + 1;
    else day.wrong = (day.wrong || 0) + 1;
    bumpBucket(day.byType, q.type || "mixed", isCorrect);
    bumpBucket(day.byUnit, q.chId || unitId || "unknown", isCorrect);
    if (q.mode === "spell") bumpBucket(day.byModule, "spell", isCorrect);
    if (/自然拼读|字母/.test(String(q.tag || ""))) bumpBucket(day.byModule, "phonics", isCorrect);
  }

  (function persistPrunedDailyLog() {
    const before = JSON.stringify(S.dailyLog || {});
    pruneDailyLog();
    if (JSON.stringify(S.dailyLog) !== before) saveState();
  })();

  function getLevel(xp) {
    let cur = LEVELS[0], next = LEVELS[1];
    for (let i = 0; i < LEVELS.length; i++) {
      if (xp >= LEVELS[i].minXp) {
        cur = LEVELS[i];
        next = LEVELS[i + 1] || null;
      }
    }
    const pct = next ? Math.min(100, Math.round(((xp - cur.minXp) / (next.minXp - cur.minXp)) * 100)) : 100;
    return { cur, next, pct };
  }

  function grantBadge(id) {
    if (S.badges.includes(id)) return;
    S.badges.push(id);
    const b = BADGES.find((x) => x.id === id);
    if (b) showToast("🏅 解锁勋章：" + b.name);
  }

  // ---------- Web Audio API 音效 ----------
  let actx = null;
  function audio() {
    if (S.muted) return null;
    try {
      if (!actx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) actx = new AC();
      }
      if (actx && actx.state === "suspended") actx.resume();
      return actx;
    } catch { return null; }
  }

  function tone(freq, dur, type = "sine", vol = 0.12, delay = 0) {
    const ctx = audio();
    if (!ctx) return;
    try {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const t = ctx.currentTime + delay;
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
    } catch {}
  }

  const SFX = {
    click() { tone(520, 0.06, "triangle", 0.08); },
    ok() { tone(523, 0.11, "sine", 0.13, 0); tone(659, 0.11, "sine", 0.13, 0.09); tone(784, 0.16, "sine", 0.14, 0.18); },
    wrong() { tone(260, 0.14, "sawtooth", 0.09, 0); tone(210, 0.18, "sawtooth", 0.09, 0.12); },
    fanfare() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, "triangle", 0.13, i * 0.11));
    }
  };

  // ---------- 英语语音朗读引擎（预生成 MP3 为主，Web Speech API 仅兜底） ----------
  // 预生成 MP3 可在 iOS Safari / 微信内置浏览器 / 安卓 / 桌面稳定播放；
  // 旧版只用 speechSynthesis，在微信、部分安卓浏览器上没有英语语音或被静默拦截，导致“没声音”。
  let enVoice = null;
  let ttsAvailable = typeof window !== "undefined" && "speechSynthesis" in window;

  function pickVoice() {
    if (!ttsAvailable) return;
    try {
      const voices = window.speechSynthesis.getVoices() || [];
      enVoice =
        voices.find((v) => /en[-_]US/i.test(v.lang) && /Google|Samantha|Alex|Natural|Microsoft/i.test(v.name)) ||
        voices.find((v) => /en[-_]US/i.test(v.lang)) ||
        voices.find((v) => /en[-_]GB/i.test(v.lang)) ||
        voices.find((v) => /^en/i.test(v.lang)) ||
        null;
    } catch {}
  }
  if (ttsAvailable) {
    pickVoice();
    window.speechSynthesis.onvoiceschanged = pickVoice;
  }

  const AUDIO_MANIFEST = (typeof window !== "undefined" && window.AUDIO_MANIFEST) || {};
  // 0.05 秒静音 WAV，用于在用户首次点击时解锁音频（iOS / 微信要求在手势中播放一次）
  const SILENT_WAV =
    "data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YSADAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==";
  let voicePlayer = null;
  let audioUnlocked = false;
  let speakToken = 0;
  let speakingBtn = null;
  let speakWatchdog = null;

  function getVoicePlayer() {
    if (voicePlayer) return voicePlayer;
    try {
      voicePlayer = new Audio();
      voicePlayer.preload = "auto";
      voicePlayer.playsInline = true;
      voicePlayer.setAttribute("playsinline", "");
      voicePlayer.setAttribute("webkit-playsinline", "");
      voicePlayer.setAttribute("x5-playsinline", "");
    } catch {
      voicePlayer = null;
    }
    return voicePlayer;
  }

  function unlockAudio() {
    if (audioUnlocked) return;
    const p = getVoicePlayer();
    if (!p) return;
    // 只在空闲时用静音片段解锁，避免打断正在播放的朗读
    if (p.getAttribute("data-busy") === "1") { audioUnlocked = true; return; }
    try {
      p.src = SILENT_WAV;
      const pr = p.play();
      if (pr && pr.then) {
        pr.then(() => {
          audioUnlocked = true;
          if (p.getAttribute("data-busy") !== "1") { try { p.pause(); } catch {} }
        }).catch(() => {});
      } else {
        audioUnlocked = true;
      }
    } catch {}
  }
  if (typeof document !== "undefined") {
    ["touchstart", "touchend", "pointerdown", "mousedown", "click", "keydown"].forEach((ev) => {
      document.addEventListener(ev, unlockAudio, { capture: true, passive: true });
    });
    // 微信内置浏览器：通过 WeixinJSBridge 再解锁一次
    const wxUnlock = () => { audioUnlocked = false; unlockAudio(); };
    if (window.WeixinJSBridge) {
      try { window.WeixinJSBridge.invoke("getNetworkType", {}, wxUnlock); } catch {}
    } else {
      document.addEventListener("WeixinJSBridgeReady", () => {
        try { window.WeixinJSBridge.invoke("getNetworkType", {}, wxUnlock); } catch {}
      }, false);
    }
  }

  function normalizeSpeechText(text) {
    return String(text == null ? "" : text).replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
  }

  function findAudioSrc(text) {
    const key = normalizeSpeechText(text);
    if (AUDIO_MANIFEST[key]) return AUDIO_MANIFEST[key];
    // 宽松匹配：忽略大小写与结尾标点差异
    const loose = (s) => s.toLowerCase().replace(/[\s.,!?;:…]+$/g, "").trim();
    const lk = loose(key);
    for (const k in AUDIO_MANIFEST) {
      if (loose(k) === lk) return AUDIO_MANIFEST[k];
    }
    return null;
  }

  function clearSpeakingUI() {
    if (speakWatchdog) { clearTimeout(speakWatchdog); speakWatchdog = null; }
    if (speakingBtn) {
      try { speakingBtn.classList.remove("speaking"); } catch {}
      speakingBtn = null;
    }
    document.querySelectorAll(".speaking").forEach((el) => el.classList.remove("speaking"));
  }

  function markSpeaking(btnEl, token) {
    clearSpeakingUI();
    if (btnEl) {
      speakingBtn = btnEl;
      btnEl.classList.add("speaking");
    }
    // 兜底：最长 60 秒后清除高亮，防止个别浏览器不触发 ended
    speakWatchdog = setTimeout(() => { if (token === speakToken) clearSpeakingUI(); }, 60000);
  }

  function stopSpeech() {
    speakToken++;
    if (voicePlayer) {
      try {
        voicePlayer.pause();
        voicePlayer.removeAttribute("data-busy");
      } catch {}
    }
    if (ttsAvailable) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
    clearSpeakingUI();
  }

  function speakWithTTS(text, rate, btnEl, token) {
    if (!ttsAvailable) {
      if (token === speakToken) {
        clearSpeakingUI();
        showToast("📢 语音暂时无法播放，可点“看原文”查看");
      }
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text));
      u.lang = (enVoice && enVoice.lang) || "en-US";
      if (enVoice) u.voice = enVoice;
      u.rate = rate;
      u.pitch = 1.02;
      let started = false;
      u.onstart = () => { started = true; };
      const done = () => { if (token === speakToken) clearSpeakingUI(); };
      u.onend = done;
      u.onerror = done;
      if (btnEl) markSpeaking(btnEl, token);
      window.speechSynthesis.speak(u);
      // 某些浏览器（微信/无英语语音的安卓）speak 后既不出声也不报错：检测并提示
      setTimeout(() => {
        if (token !== speakToken || started) return;
        let speaking = false;
        try { speaking = window.speechSynthesis.speaking || window.speechSynthesis.pending; } catch {}
        if (!speaking) {
          clearSpeakingUI();
          showToast("📢 语音暂时无法播放，请检查音量或点“看原文”");
        }
      }, 1500);
    } catch {
      clearSpeakingUI();
      showToast("📢 语音播放暂不可用，可查看原文继续答题");
    }
  }

  // rateOverride：沿用旧调用约定。>= 0.8 或空 → 正常语速 1.0；< 0.8（慢速听 0.68）→ 0.72
  function speakEn(text, rateOverride, btnEl) {
    if (!text) return;
    if (S.muted) {
      showToast("🔇 当前已静音，点右上角小喇叭可开启语音");
      return;
    }
    stopSpeech();
    const token = speakToken;
    const slow = typeof rateOverride === "number" && rateOverride < 0.8;
    const src = findAudioSrc(text);
    const p = src ? getVoicePlayer() : null;

    if (!p) {
      speakWithTTS(text, slow ? 0.7 : (rateOverride || S.speechRate || 0.92), btnEl, token);
      return;
    }

    let fellBack = false;
    const fallback = () => {
      if (fellBack || token !== speakToken) return;
      fellBack = true;
      try { p.pause(); p.removeAttribute("data-busy"); } catch {}
      speakWithTTS(text, slow ? 0.7 : (rateOverride || S.speechRate || 0.92), btnEl, token);
    };

    try {
      p.setAttribute("data-busy", "1");
      p.onended = () => {
        if (token !== speakToken) return;
        p.removeAttribute("data-busy");
        clearSpeakingUI();
      };
      p.onerror = fallback;
      p.src = src;
      p.playbackRate = slow ? 0.72 : 1.0;
      try { p.preservesPitch = true; p.mozPreservesPitch = true; p.webkitPreservesPitch = true; } catch {}
      if (btnEl) markSpeaking(btnEl, token);
      const pr = p.play();
      audioUnlocked = true;
      if (pr && pr.catch) {
        pr.catch((err) => {
          if (token !== speakToken) return;
          // 被新的播放请求打断（AbortError）不算失败
          if (err && err.name === "AbortError") return;
          fallback();
        });
      }
    } catch {
      fallback();
    }
  }

  // ---------- 吉祥物小狐狸 Pip SVG ----------
  function mascotSvg(mood = "idle", size = 76) {
    const has = (id) => S.equippedAcc.includes(id);
    const animCls = mood === "happy" || mood === "cheer" ? "bounce" : "";
    const cape = has("cape")
      ? '<path d="M18 72 Q50 96 82 72 L76 92 Q50 99 24 92 Z" fill="#2589cc" stroke="#155e8f" stroke-width="2"/>'
      : "";
    const scarf = has("scarf")
      ? '<path d="M27 72 Q50 83 73 72 L70 81 Q50 91 30 81 Z" fill="#f59e0b" stroke="#b45309" stroke-width="1.8"/><rect x="57" y="76" width="8" height="14" rx="3" fill="#ef4444" stroke="#991b1b" stroke-width="1.5"/>'
      : "";
    const hat = has("top_hat")
      ? '<rect x="26" y="19" width="48" height="5" rx="2.5" fill="#1e293b"/><rect x="34" y="5" width="32" height="16" rx="3" fill="#1e293b"/><rect x="34" y="15" width="32" height="4" fill="#f59e0b"/>'
      : "";
    const headphones = has("headphones")
      ? '<path d="M18 50 A32 32 0 0 1 82 50" fill="none" stroke="#1d6fa5" stroke-width="5" stroke-linecap="round"/><rect x="13" y="44" width="9" height="18" rx="4" fill="#38bdf8" stroke="#1d6fa5" stroke-width="2"/><rect x="78" y="44" width="9" height="18" rx="4" fill="#38bdf8" stroke="#1d6fa5" stroke-width="2"/>'
      : "";
    const crown = has("crown")
      ? '<polygon points="32,23 37,9 45,17 50,5 55,17 63,9 68,23" fill="#fbbf24" stroke="#b45309" stroke-width="2"/><circle cx="50" cy="15" r="2.6" fill="#ef4444"/>'
      : "";
    const glasses = has("glasses")
      ? '<circle cx="37" cy="49" r="9" fill="rgba(255,255,255,0.28)" stroke="#1d6fa5" stroke-width="2.3"/><circle cx="63" cy="49" r="9" fill="rgba(255,255,255,0.28)" stroke="#1d6fa5" stroke-width="2.3"/><line x1="46" y1="49" x2="54" y2="49" stroke="#1d6fa5" stroke-width="2.3"/>'
      : "";

    let eyes =
      '<circle cx="37" cy="49" r="4" fill="#1e293b"/><circle cx="38.2" cy="47.5" r="1.4" fill="#fff"/>' +
      '<circle cx="63" cy="49" r="4" fill="#1e293b"/><circle cx="64.2" cy="47.5" r="1.4" fill="#fff"/>';
    let mouth = '<path d="M44 63 Q50 68 56 63" fill="none" stroke="#1e293b" stroke-width="2.4" stroke-linecap="round"/>';

    if (mood === "happy" || mood === "cheer") {
      eyes =
        '<path d="M32 50 Q37 43 42 50" fill="none" stroke="#1e293b" stroke-width="2.6" stroke-linecap="round"/>' +
        '<path d="M58 50 Q63 43 68 50" fill="none" stroke="#1e293b" stroke-width="2.6" stroke-linecap="round"/>';
      mouth = '<path d="M43 61 Q50 70 57 61 Z" fill="#ef4444" stroke="#1e293b" stroke-width="2"/>';
    } else if (mood === "oops") {
      eyes =
        '<path d="M33 46 L41 52 M41 46 L33 52" stroke="#1e293b" stroke-width="2.3" stroke-linecap="round"/>' +
        '<path d="M59 46 L67 52 M67 46 L59 52" stroke="#1e293b" stroke-width="2.3" stroke-linecap="round"/>';
      mouth = '<path d="M44 66 Q50 61 56 66" fill="none" stroke="#1e293b" stroke-width="2.3" stroke-linecap="round"/>';
    }

    return (
      '<svg class="mascot-svg ' + animCls + '" viewBox="0 0 100 100" width="' + size + '" height="' + size + '" aria-hidden="true">' +
      cape +
      '<polygon points="20,42 27,14 45,30" fill="#f2842f" stroke="#9a3412" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<polygon points="80,42 73,14 55,30" fill="#f2842f" stroke="#9a3412" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<polygon points="24,38 29,21 40,32" fill="#ffedd5"/>' +
      '<polygon points="76,38 71,21 60,32" fill="#ffedd5"/>' +
      '<ellipse cx="50" cy="54" rx="31" ry="26" fill="#f2842f" stroke="#9a3412" stroke-width="2.5"/>' +
      '<path d="M21 56 Q36 52 50 63 Q64 52 79 56 Q74 79 50 80 Q26 79 21 56 Z" fill="#fffbeb"/>' +
      eyes +
      '<ellipse cx="28" cy="58" rx="5" ry="3" fill="#fda4af" opacity="0.7"/>' +
      '<ellipse cx="72" cy="58" rx="5" ry="3" fill="#fda4af" opacity="0.7"/>' +
      '<ellipse cx="50" cy="57" rx="4.5" ry="3.2" fill="#1e293b"/>' +
      mouth +
      glasses +
      scarf +
      headphones +
      hat +
      crown +
      "</svg>"
    );
  }

  function monsterSvg(size = 42) {
    return (
      '<svg viewBox="0 0 64 64" width="' + size + '" height="' + size + '" aria-hidden="true">' +
      '<ellipse cx="32" cy="36" rx="22" ry="20" fill="#ef4444" stroke="#991b1b" stroke-width="2.5"/>' +
      '<polygon points="16,22 22,8 28,20" fill="#fbbf24" stroke="#991b1b" stroke-width="2"/>' +
      '<polygon points="48,22 42,8 36,20" fill="#fbbf24" stroke="#991b1b" stroke-width="2"/>' +
      '<circle cx="24" cy="34" r="5" fill="#fff"/><circle cx="25" cy="34" r="2.4" fill="#111"/>' +
      '<circle cx="40" cy="34" r="5" fill="#fff"/><circle cx="39" cy="34" r="2.4" fill="#111"/>' +
      '<path d="M23 46 Q32 41 41 46" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>' +
      "</svg>"
    );
  }

  // ---------- 工具函数 ----------
  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function extractEnglishForSpeech(str) {
    const s = String(str || "").replace(/[（(][^）)]*[）)]/g, " ").trim();
    return /[A-Za-z]{2,}/.test(s) ? s.replace(/[^ -~]/g, " ").replace(/\s+/g, " ").trim() : "";
  }

  // 题干朗读文本：去掉中文与表情，保留英文；拼词题只读指令 "Spell the word:"（不泄露答案）
  function stemSpeechText(q) {
    if (q.mode === "spell") return "Spell the word:";
    const raw = q.speak && q.type === "vocab" && !q.q ? q.speak : (q.q || "");
    const s = String(raw).replace(/[\u4e00-\u9fff]+/g, " ").replace(/[^\x20-\x7e]/g, " ").replace(/\(\s*\)/g, " ").replace(/\s+/g, " ").replace(/"\s*"/g, "").trim();
    return s;
  }

  function prepareQuestion(raw) {
    const q = Object.assign({}, raw);
    if (q.mode === "spell") {
      const letters = q.answer.toLowerCase().split("");
      let tiles = letters.map((ch, idx) => ({ id: idx, ch }));
      // Ensure scrambled order differs if length > 2
      for (let tries = 0; tries < 5; tries++) {
        tiles = shuffle(tiles);
        if (tiles.map((t) => t.ch).join("") !== q.answer.toLowerCase()) break;
      }
      q.tiles = tiles;
      return q;
    }
    const items = (q.opts || []).map((text, idx) => ({ text, isAns: idx === q.ans }));
    const mixed = shuffle(items);
    q.opts = mixed.map((x) => x.text);
    q.ans = mixed.findIndex((x) => x.isAns);
    return q;
  }

  let toastTimer = null;
  function showToast(msg) {
    const old = document.querySelector(".toast");
    if (old) old.remove();
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    document.body.appendChild(el);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.remove(), 2500);
  }

  function burstConfetti(n = 24) {
    const colors = ["#1d6fa5", "#f59e0b", "#10b981", "#ec4899", "#8b5cf6", "#38bdf8"];
    for (let i = 0; i < n; i++) {
      const p = document.createElement("div");
      p.className = "confetti-piece";
      p.style.left = Math.random() * 100 + "vw";
      p.style.background = colors[i % colors.length];
      p.style.animationDuration = (1.0 + Math.random() * 0.9) + "s";
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 2100);
    }
  }

  // ---------- 视图状态 ----------
  const root = document.getElementById("app");
  let view = "menu"; // menu | unit | quiz | mistakes | shop | badges | arcade
  let curUnit = null;
  let quiz = null;
  let arcade = null;

  function header() {
    const cnCls = S.cnGuide ? "pill cn-toggle" : "pill cn-toggle off";
    return (
      '<header class="top">' +
        '<div class="brand" data-go="menu"><span class="brand-seal">ABC</span><span>英语乐园</span></div>' +
        '<div class="top-stats">' +
          '<button class="' + cnCls + '" id="btn-cn-toggle" title="开关三年级中文指引">📖 中文指引:' + (S.cnGuide ? "开" : "关") + "</button>" +
          '<span class="pill stars">⭐ ' + S.stars + "</span>" +
          '<button class="icon-btn" id="btn-mute" title="音效与朗读开关">' + (S.muted ? "🔇" : "🔊") + "</button>" +
        "</div>" +
      "</header>"
    );
  }

  function bindCommon() {
    root.querySelectorAll("[data-go]").forEach((el) => {
      el.onclick = () => {
        stopSpeech();
        stopArcadeTimer();
        SFX.click();
        const target = el.getAttribute("data-go");
        if (target === "menu") renderMenu();
        else if (target === "mistakes") renderMistakes();
        else if (target === "shop") renderShop();
        else if (target === "badges") renderBadges();
        else if (target === "arcade") startArcade();
      };
    });
    const muteBtn = document.getElementById("btn-mute");
    if (muteBtn) {
      muteBtn.onclick = () => {
        S.muted = !S.muted;
        if (S.muted) stopSpeech();
        saveState();
        showToast(S.muted ? "🔇 已静音" : "🔊 已开启音效与英语朗读");
        rerenderCurrent();
      };
    }
    const cnBtn = document.getElementById("btn-cn-toggle");
    if (cnBtn) {
      cnBtn.onclick = () => {
        S.cnGuide = !S.cnGuide;
        saveState();
        SFX.click();
        showToast(S.cnGuide ? "📖 已开启三年级中文指引" : "🚀 已关闭中文指引（挑战模式）");
        rerenderCurrent();
      };
    }
  }

  function rerenderCurrent() {
    if (view === "menu") renderMenu();
    else if (view === "unit" && curUnit) renderUnit(curUnit.id);
    else if (view === "quiz" && quiz) renderQuiz();
    else if (view === "mistakes") renderMistakes();
    else if (view === "shop") renderShop();
    else if (view === "badges") renderBadges();
    else if (view === "arcade" && arcade) renderArcade();
  }

  // ---------- 今日学习反馈 ----------
  const MODULE_INFO = {
    spell: { ico: "🧱", name: "拼写积木" },
    phonics: { ico: "🔡", name: "字母语音" }
  };

  const TYPE_ADVICE = {
    listening: "听力题先点「慢速」听两遍，再跟着录音把整句读出来；听不清的词回到本单元单词卡点读。",
    reading: "阅读题先点「朗读全文」，用手指着句子找关键词，再对照中文翻译核对意思。",
    vocab: "单词题先看单元单词卡：读音、音标、中文意思各记一遍，再做看词选义和看义选词。",
    dialogue: "对话题打开本单元「常用表达」，把气泡里的句子跟读 3 遍，再分角色把问答说完整。",
    qa: "问答题抓住核心句型，先听标准问句，再自己把答句说出来，注意 Yes/No 和完整句子。",
    spell: "拼写积木先听发音，按字母顺序在纸上写一遍，再回单元重做拼词题，特别留意易混字母。",
    phonics: "字母语音打开本单元自然拼读卡，听例词、看字母组合，把 Aa–Zz 里今天错过的音再跟读一遍。"
  };

  function unitLabel(unitId) {
    const ch = C.find((x) => x.id === unitId);
    if (!ch) return unitId;
    return ch.num + " " + ch.cnTitle;
  }

  function bucketAcc(b) {
    if (!b || !b.answered) return 0;
    return Math.round((b.correct / b.answered) * 100);
  }

  function collectGroups(stats) {
    const groups = [];
    Object.keys(stats.byType).forEach((k) => {
      const b = stats.byType[k];
      if (!b || !b.answered) return;
      const info = TYPE_INFO[k] || { ico: "📝", name: k };
      groups.push({
        kind: "type",
        key: k,
        ico: info.ico,
        name: info.name,
        answered: b.answered,
        correct: b.correct || 0,
        wrong: b.wrong || 0,
        acc: bucketAcc(b)
      });
    });
    Object.keys(stats.byModule).forEach((k) => {
      const b = stats.byModule[k];
      if (!b || !b.answered) return;
      const info = MODULE_INFO[k] || { ico: "📌", name: k };
      groups.push({
        kind: "module",
        key: k,
        ico: info.ico,
        name: info.name,
        answered: b.answered,
        correct: b.correct || 0,
        wrong: b.wrong || 0,
        acc: bucketAcc(b)
      });
    });
    Object.keys(stats.byUnit).forEach((k) => {
      const b = stats.byUnit[k];
      if (!b || !b.answered) return;
      groups.push({
        kind: "unit",
        key: k,
        ico: "🗺️",
        name: unitLabel(k),
        answered: b.answered,
        correct: b.correct || 0,
        wrong: b.wrong || 0,
        acc: bucketAcc(b)
      });
    });
    return groups;
  }

  function pickTop(groups, cmp, n) {
    return groups.slice().sort(cmp).slice(0, n);
  }

  function recommendNextUnit() {
    const order = ["u1", "u2", "u3", "u4", "u5", "u6", "review"];
    for (let i = 0; i < order.length; i++) {
      if ((S.bestStars[order[i]] || 0) < 3) {
        const ch = C.find((x) => x.id === order[i]);
        if (ch) return ch;
      }
    }
    return C.find((x) => x.id === "review") || C[0] || null;
  }

  function analyzeToday() {
    const stats = todayStats();
    const acc = stats.answered ? Math.round((stats.correct / stats.answered) * 100) : 0;
    const groups = collectGroups(stats);
    const perfect = stats.answered > 0 && stats.wrong === 0;

    let strengths = pickTop(
      groups.filter((g) => g.acc >= 80 && g.answered >= 1),
      (a, b) => (b.acc - a.acc) || (b.answered - a.answered) || (b.correct - a.correct),
      3
    );
    if (!strengths.length && groups.length) {
      strengths = pickTop(groups, (a, b) => (b.acc - a.acc) || (b.answered - a.answered), 1)
        .filter((g) => g.acc >= 50);
    }

    let weaks = [];
    if (!perfect) {
      weaks = pickTop(
        groups.filter((g) => g.wrong > 0 && g.acc < 80),
        (a, b) => (b.wrong - a.wrong) || (a.acc - b.acc) || (b.answered - a.answered),
        3
      );
    }

    const nextUnit = recommendNextUnit();
    const weakUnit = weaks.find((g) => g.kind === "unit") || null;
    const weakType = weaks.find((g) => g.kind === "type") || null;
    const weakModule = weaks.find((g) => g.kind === "module") || null;
    const mistakeCount = Object.keys(S.mistakes).length;

    const advice = [];
    const actions = [];

    if (!stats.answered) {
      advice.push("今天还没开始答题。先从 Unit 1 综合闯关做 10 题，Pip 就能看出你的优势和弱项。");
      if (C[0]) actions.push({ id: "unit", unitId: C[0].id, label: "🚀 去 Unit 1 开始学习" });
    } else if (perfect) {
      advice.push("今天全部答对，零失误！可以挑战下一关，或把今天做过的单元再跟读巩固一遍。");
      if (nextUnit) {
        advice.push("建议下一关：打开 " + nextUnit.num + "「" + nextUnit.cnTitle + "」，先听单词卡和核心句型，再开始综合闯关。");
        actions.push({ id: "unit", unitId: nextUnit.id, label: "🗺️ 去 " + nextUnit.num + " 继续闯关" });
      }
      actions.push({ id: "unit", unitId: "review", label: "🏆 去全书总复习" });
    } else {
      const focus = weakModule || weakType;
      if (focus && TYPE_ADVICE[focus.key]) advice.push(TYPE_ADVICE[focus.key]);
      else if (weakType && TYPE_ADVICE[weakType.key]) advice.push(TYPE_ADVICE[weakType.key]);
      if (weakUnit) {
        advice.push("薄弱单元是 " + weakUnit.name + "：先打开学习卡跟读单词和句型，再重做该单元专项，把错题真正记住。");
      }
      if (mistakeCount) {
        advice.push("错题已经收进错题怪兽本。今天睡前再消灭一遍，答对就能把怪兽送走。");
      }
      if (!advice.length) {
        advice.push("把今天错过的题再做一遍：先听标准读音，再说出正确答案，最后自己写或选一次。");
      }
      if (weakUnit) actions.push({ id: "unit", unitId: weakUnit.key, label: "🗺️ 去薄弱单元 " + weakUnit.name });
      if (weakType) {
        const t = TYPE_INFO[weakType.key];
        actions.push({ id: "type", typeKey: weakType.key, label: (t ? t.ico + " " : "") + "去练" + (t ? t.name : weakType.name) + "专项" });
      } else if (weakModule && weakModule.key === "spell") {
        actions.push({ id: "type", typeKey: "vocab", label: "🔤 去练单词 / 拼写专项" });
      } else if (weakModule && weakModule.key === "phonics") {
        const uid = weakUnit ? weakUnit.key : (nextUnit && nextUnit.id);
        if (uid) actions.push({ id: "unit", unitId: uid, label: "🔡 去单元字母语音卡" });
      }
      if (mistakeCount) actions.push({ id: "mistakes", label: "👾 打开错题本重做错题" });
    }

    return { stats, acc, perfect, strengths, weaks, advice, actions, nextUnit };
  }

  function closeDailyFeedback() {
    const old = document.getElementById("daily-fb-overlay");
    if (old) old.remove();
    document.removeEventListener("keydown", onDailyFeedbackKey);
  }

  function onDailyFeedbackKey(e) {
    if (e.key === "Escape") closeDailyFeedback();
  }

  function runFeedbackAction(act) {
    closeDailyFeedback();
    stopSpeech();
    stopArcadeTimer();
    SFX.click();
    if (!act) return;
    if (act.id === "mistakes") renderMistakes();
    else if (act.id === "type" && act.typeKey) startTypeDrill(act.typeKey);
    else if (act.id === "unit" && act.unitId) renderUnit(act.unitId);
    else renderMenu();
  }

  function showDailyFeedback() {
    closeDailyFeedback();
    const report = analyzeToday();
    const stats = report.stats;
    const overlay = document.createElement("div");
    overlay.id = "daily-fb-overlay";
    overlay.className = "fb-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "daily-fb-title");

    let bodyHtml = "";
    if (!stats.answered) {
      bodyHtml =
        '<div class="fb-empty">' +
          '<div style="display:flex;justify-content:center">' + mascotSvg("happy", 78) + "</div>" +
          "<p>今天还没有答题记录。先去做几道听力、单词或对话题，Pip 就能告诉你优势在哪、弱项在哪。</p>" +
        "</div>";
    } else {
      const strengthHtml = report.strengths.length
        ? report.strengths.map((g) =>
            '<li><b>' + g.ico + " " + esc(g.name) + "</b>：答对 " + g.correct + "/" + g.answered +
            "，正确率 " + g.acc + "%。" +
            (g.acc === 100 ? "这一块掌握得很稳，继续保持！" : "表现突出，值得表扬！") +
            "</li>"
          ).join("")
        : "<li>今天已经迈出第一步，继续答题后就能看到更明显的优势。</li>";

      let weakHtml = "";
      if (report.perfect) {
        const nextTxt = report.nextUnit
          ? "下一关可以挑战 " + esc(report.nextUnit.num + " " + report.nextUnit.cnTitle) + "，或去全书总复习巩固。"
          : "可以去全书总复习，把今天的好状态保持住。";
        weakHtml = "<li>今天零失误，没有明显弱项！🎉 " + nextTxt + "</li>";
      } else if (report.weaks.length) {
        weakHtml = report.weaks.map((g) =>
          "<li><b>" + g.ico + " " + esc(g.name) + "</b>：错了 " + g.wrong + " 题，正确率 " + g.acc +
          "%。这一块还要再练熟。</li>"
        ).join("");
      } else {
        weakHtml = "<li>今天有少量失误，但还没有特别集中的弱项。把错题再看一遍就能更稳。</li>";
      }

      bodyHtml =
        '<div class="fb-stats">' +
          '<div class="stat-box"><div class="stat-val">' + stats.answered + '</div><div class="stat-lbl">今日做题</div></div>' +
          '<div class="stat-box"><div class="stat-val">' + stats.correct + '</div><div class="stat-lbl">答对</div></div>' +
          '<div class="stat-box"><div class="stat-val">' + report.acc + '%</div><div class="stat-lbl">正确率</div></div>' +
        "</div>" +
        '<section class="fb-block fb-good"><h3>🌟 优势在哪</h3><ul>' + strengthHtml + "</ul></section>" +
        '<section class="fb-block fb-weak"><h3>🔍 弱项在哪</h3><ul>' + weakHtml + "</ul></section>" +
        '<section class="fb-block fb-boost"><h3>💪 应该怎么加强</h3><ul>' +
          report.advice.map((t) => "<li>" + esc(t) + "</li>").join("") +
        "</ul></section>";
    }

    const actionHtml = report.actions.map((act, i) =>
      '<button class="btn ' + (i === 0 ? "primary" : "soft") + ' sm" data-fb-act="' + i + '">' + esc(act.label) + "</button>"
    ).join("");

    overlay.innerHTML =
      '<div class="fb-modal">' +
        '<div class="fb-hd">' +
          '<h2 id="daily-fb-title">📊 今日学习反馈</h2>' +
          '<button class="icon-btn" id="btn-fb-close" title="关闭" aria-label="关闭今日学习反馈">✕</button>' +
        "</div>" +
        '<div class="fb-body">' +
          '<p class="fb-date">日期 ' + esc(stats.date) + " · 记录保留最近 7 天</p>" +
          bodyHtml +
        "</div>" +
        '<div class="fb-actions">' +
          actionHtml +
          '<button class="btn soft sm" id="btn-fb-ok">继续学习</button>' +
        "</div>" +
      "</div>";

    document.body.appendChild(overlay);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeDailyFeedback();
    });
    const closeBtn = document.getElementById("btn-fb-close");
    const okBtn = document.getElementById("btn-fb-ok");
    if (closeBtn) closeBtn.onclick = () => { SFX.click(); closeDailyFeedback(); };
    if (okBtn) okBtn.onclick = () => { SFX.click(); closeDailyFeedback(); };
    overlay.querySelectorAll("[data-fb-act]").forEach((el) => {
      el.onclick = () => {
        const idx = Number(el.getAttribute("data-fb-act"));
        runFeedbackAction(report.actions[idx]);
      };
    });
    document.addEventListener("keydown", onDailyFeedbackKey);
  }

  function scheduleDailyFeedback() {
    setTimeout(() => showDailyFeedback(), 280);
  }

  // ---------- 1. 首页 ----------
  function renderMenu() {
    view = "menu";
    const lv = getLevel(S.xp);
    const mistakeCount = Object.keys(S.mistakes).length;
    const totalStars = Object.values(S.bestStars).reduce((a, b) => a + b, 0);
    const maxStars = C.length * 3;
    const today = todayStats();
    const todayAcc = today.answered ? Math.round((today.correct / today.answered) * 100) : 0;
    const todaySub = today.answered
      ? ("今日已做 " + today.answered + " 题 · 正确率 " + todayAcc + "%")
      : "今日还没做题 · 点我开始";

    root.innerHTML =
      header() +
      "<main>" +
        '<section class="hero">' +
          '<div style="flex-shrink:0">' + mascotSvg("happy", 82) + "</div>" +
          '<div class="hero-info">' +
            '<h1 class="hero-title">三年级上册英语闯关 <span class="pill" style="font-size:11px">人教PEP 2024新版</span> <span class="version-badge">v6 今日学习反馈</span></h1>' +
            '<p class="hero-sub">跟着小狐狸 Pip 边学边玩！覆盖全书 6 大单元 + 总复习，包含<b>听力、阅读、单词、对话、问答</b>五大题型，配有贴心中文指引。</p>' +
            '<div class="xp-row">' +
              '<span>Lv.' + lv.cur.lv + " " + esc(lv.cur.name) + "</span>" +
              '<div class="xp-bar"><div class="xp-fill" style="width:' + lv.pct + '%"></div></div>' +
              '<span>' + S.xp + " XP</span>" +
            "</div>" +
          "</div>" +
        "</section>" +

        '<button class="daily-entry" id="btn-daily-feedback" type="button">' +
          '<span class="daily-entry-ico">📊</span>' +
          '<span class="daily-entry-main">' +
            '<span class="daily-entry-title">今日学习反馈</span>' +
            '<span class="daily-entry-sub">' + todaySub + "</span>" +
          "</span>" +
          '<span class="daily-entry-count">' + today.answered + " 题</span>" +
        "</button>" +

        '<section class="quick-bar">' +
          '<button class="quick-btn" data-go="mistakes"><span class="quick-ico">👾</span><span class="quick-lbl">错题怪兽</span><span class="quick-sub">' + (mistakeCount ? mistakeCount + " 只待消灭" : "已清空") + "</span></button>" +
          '<button class="quick-btn" data-go="arcade"><span class="quick-ico">⚡</span><span class="quick-lbl">极速挑战</span><span class="quick-sub">最高 ' + S.arcadeBest + " 题</span></button>" +
          '<button class="quick-btn" data-go="shop"><span class="quick-ico">🎁</span><span class="quick-lbl">装扮商店</span><span class="quick-sub">⭐ ' + S.stars + " 可兑换</span></button>" +
          '<button class="quick-btn" data-go="badges"><span class="quick-ico">🏅</span><span class="quick-lbl">荣誉勋章</span><span class="quick-sub">' + S.badges.length + "/" + BADGES.length + " 枚</span></button>" +
        "</section>" +

        '<div class="section-hd"><h2>🎯 五大题型专项练</h2><span>点击直接开练（全书随机 8 题）</span></div>' +
        '<section class="type-strip">' +
          Object.keys(TYPE_INFO).map((k) => {
            const t = TYPE_INFO[k];
            return '<button class="type-chip" data-type-drill="' + k + '"><span class="t-ico">' + t.ico + '</span><span class="t-name">' + t.name + '</span><span class="t-en">' + t.en + "</span></button>";
          }).join("") +
        "</section>" +

        '<section class="unit6-game-banner">' +
          '<div class="u6g-info">' +
            '<div class="u6g-tag">🎮 Game Anything 内核 · Unit 6 互动小游戏</div>' +
            '<div class="u6g-title">Number Shop &amp; Birthday Party</div>' +
            '<div class="u6g-sub">Fruit Shop 装水果数数 · Coin Checkout 硬币付钱 · Birthday Cake 插蜡烛切蛋糕（全英文语音）</div>' +
          "</div>" +
          '<a class="u6g-btn" href="./unit6-game/index.html">Play Game ▶</a>' +
        "</section>" +

        '<div class="section-hd"><h2>🗺️ 教材单元冒险地图</h2><span>已收集 ' + totalStars + "/" + maxStars + " ⭐</span></div>" +
        '<section class="unit-grid">' +
          C.map((ch) => {
            const st = S.bestStars[ch.id] || 0;
            const acc = S.bestAcc[ch.id];
            const starsHtml = "⭐".repeat(st) + "☆".repeat(3 - st);
            return (
              '<article class="unit-card" data-unit="' + ch.id + '" style="border-top:4px solid ' + ch.color + '">' +
                '<div class="unit-top">' +
                  '<span class="unit-badge" style="background:' + ch.color + '">' + esc(ch.num) + "</span>" +
                  '<span class="unit-ico">' + ch.icon + "</span>" +
                "</div>" +
                '<div class="unit-en">' + esc(ch.title) + "</div>" +
                '<div class="unit-cn">' + esc(ch.cnTitle) + "</div>" +
                '<div class="unit-q">' + esc(ch.bigQuestion) + "</div>" +
                '<div class="unit-foot">' +
                  '<span class="unit-stars">' + starsHtml + "</span>" +
                  '<span>' + (acc != null ? "最高 " + acc + "%" : ch.questions.length + " 题 · 4 卡片") + "</span>" +
                "</div>" +
              "</article>"
            );
          }).join("") +
        "</section>" +
      "</main>";

    bindCommon();
    const fbBtn = document.getElementById("btn-daily-feedback");
    if (fbBtn) {
      fbBtn.onclick = () => {
        SFX.click();
        showDailyFeedback();
      };
    }
    root.querySelectorAll("[data-unit]").forEach((el) => {
      el.onclick = () => {
        SFX.click();
        renderUnit(el.getAttribute("data-unit"));
      };
    });
    root.querySelectorAll("[data-type-drill]").forEach((el) => {
      el.onclick = () => {
        SFX.click();
        const typeKey = el.getAttribute("data-type-drill");
        startTypeDrill(typeKey);
      };
    });
  }

  // ---------- 2. 单元学习与闯关入口 ----------
  function renderUnit(unitId) {
    const ch = C.find((x) => x.id === unitId);
    if (!ch) return renderMenu();
    curUnit = ch;
    view = "unit";

    root.innerHTML =
      header() +
      "<main>" +
        '<div class="subbar">' +
          '<button class="btn soft sm" data-go="menu">← 冒险地图</button>' +
          "<h2>" + esc(ch.num) + " · " + esc(ch.cnTitle) + "</h2>" +
          '<span style="font-size:12px;color:#64748b">' + ch.questions.length + " 题</span>" +
        "</div>" +

        '<section class="unit-banner" style="background:linear-gradient(135deg,' + ch.color + ',#1d6fa5)">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px">' +
            '<div>' +
              '<div style="font-size:12px;font-weight:800;opacity:0.9">' + esc(ch.num) + " · 字母拼读：" + esc(ch.phonics) + "</div>" +
              '<h1>' + ch.icon + " " + esc(ch.title) + "（" + esc(ch.cnTitle) + "）</h1>" +
              '<p>核心问题：' + esc(ch.bigQuestion) + " — " + esc(ch.bigQuestionCn) + "</p>" +
            "</div>" +
            '<button class="btn soft sm" id="btn-speak-bq" title="听核心问题朗读">🔊 听主题</button>' +
          "</div>" +
        "</section>" +

        '<section class="mode-box">' +
          '<h3>🎮 选择闯关方式（边学边玩）</h3>' +
          '<div style="margin-bottom:10px">' +
            '<button class="btn primary" id="btn-start-mixed" style="width:100%;padding:13px">🚀 开始本单元综合闯关（10题，含5大题型）</button>' +
            (ch.id === "u6" ? '<a class="btn unit6-game-btn" href="./unit6-game/index.html">🎮 玩一玩：Unit 6 Number Shop &amp; Birthday Party（互动游戏）</a>' : "") +
          "</div>" +
          '<div class="mode-btns">' +
            Object.keys(TYPE_INFO).map((k) => {
              const t = TYPE_INFO[k];
              const cnt = ch.questions.filter((q) => q.type === k).length;
              return '<button class="btn soft sm" data-unit-type="' + k + '">' + t.ico + " " + t.name + " (" + cnt + "题)</button>";
            }).join("") +
          "</div>" +
        "</section>" +

        // 学习卡 1：核心单词点读
        '<section class="study-card">' +
          '<div class="study-card-hd"><h3>🔤 单元核心单词卡（点击单词听英语读音）</h3><span class="study-badge">点读记忆</span></div>' +
          '<div class="vocab-grid">' +
            (ch.vocab || []).map((v) =>
              '<button class="vocab-chip" data-speak="' + esc(v.word) + '">' +
                '<div class="vocab-word"><span>' + v.emoji + " " + esc(v.word) + '</span><span style="font-size:13px">🔊</span></div>' +
                '<div class="vocab-ipa">' + esc(v.ipa) + "</div>" +
                '<div class="vocab-cn">' + esc(v.cn) + "</div>" +
              "</button>"
            ).join("") +
          "</div>" +
        "</section>" +

        // 学习卡 2：重点句型点读
        '<section class="study-card">' +
          '<div class="study-card-hd"><h3>💬 常用表达与核心句型（点击句子跟读）</h3><span class="study-badge">对话宝典</span></div>' +
          '<div class="sent-list">' +
            (ch.sentences || []).map((s) =>
              '<div class="sent-row" data-speak="' + esc(s.en) + '">' +
                '<div><div class="sent-en">' + esc(s.en) + '</div><div class="sent-cn">' + esc(s.cn) + "</div></div>" +
                '<span style="font-size:18px">🔊</span>' +
              "</div>"
            ).join("") +
          "</div>" +
        "</section>" +

        // 学习卡 3：自然拼读
        '<section class="study-card">' +
          '<div class="study-card-hd"><h3>🔡 自然拼读与字母（点击听例词发音）</h3><span class="study-badge">Phonics</span></div>' +
          '<div class="vocab-grid">' +
            (ch.phonicsList || []).map((p) =>
              '<button class="vocab-chip" data-speak="' + esc(p.words) + '">' +
                '<div class="vocab-word"><span>' + esc(p.letter) + '</span><span>🔊</span></div>' +
                '<div class="vocab-ipa">' + esc(p.words) + "</div>" +
                '<div class="vocab-cn">' + esc(p.cn) + "</div>" +
              "</button>"
            ).join("") +
          "</div>" +
        "</section>" +

        // 学习卡 4：Start to read
        (ch.readingCard ? (
          '<section class="study-card">' +
            '<div class="study-card-hd"><h3>📖 ' + esc(ch.readingCard.title) + '</h3><button class="btn soft xs" data-speak="' + esc(ch.readingCard.en.replace(/\n/g, " ")) + '">🔊 朗读全文</button></div>' +
            '<div class="reading-body">' + esc(ch.readingCard.en) + "</div>" +
            '<div class="reading-cn">' + esc(ch.readingCard.cn) + "</div>" +
          "</section>"
        ) : "") +
      "</main>";

    bindCommon();
    document.getElementById("btn-speak-bq").onclick = (e) => speakEn(ch.title + ". " + ch.bigQuestion, null, e.currentTarget);
    document.getElementById("btn-start-mixed").onclick = () => { SFX.click(); startUnitQuiz(ch, null); };
    root.querySelectorAll("[data-unit-type]").forEach((el) => {
      el.onclick = () => {
        SFX.click();
        startUnitQuiz(ch, el.getAttribute("data-unit-type"));
      };
    });
    root.querySelectorAll("[data-speak]").forEach((el) => {
      el.onclick = () => speakEn(el.getAttribute("data-speak"), null, el);
    });
  }

  // ---------- 3. 闯关答题引擎 ----------
  function startUnitQuiz(ch, filterType) {
    let pool = ch.questions.slice();
    let title = ch.num + " 综合闯关";
    let isUnitFull = !filterType;
    if (filterType) {
      pool = pool.filter((q) => q.type === filterType);
      title = ch.num + " · " + TYPE_INFO[filterType].name + "专项";
    } else {
      // Balanced mix: 2 per type (total 10) when available
      const picked = [];
      ["listening", "reading", "vocab", "dialogue", "qa"].forEach((t) => {
        const sub = shuffle(pool.filter((q) => q.type === t));
        picked.push(...sub.slice(0, 2));
      });
      pool = shuffle(picked.length >= 8 ? picked : shuffle(pool).slice(0, ch.roundSize || 10));
    }
    launchQuiz({
      mode: isUnitFull ? "unit" : "unit-type",
      unitId: ch.id,
      title,
      questions: pool.map(prepareQuestion)
    });
  }

  function startTypeDrill(typeKey) {
    const t = TYPE_INFO[typeKey];
    const pool = shuffle(ALL_QS.filter((q) => q.type === typeKey)).slice(0, 8);
    launchQuiz({
      mode: "type-drill",
      typeKey,
      title: t.ico + " 全书" + t.name + "专项训练",
      questions: pool.map(prepareQuestion)
    });
  }

  function startMistakeQuiz() {
    const ids = Object.keys(S.mistakes);
    const pool = shuffle(ids.map((id) => QMAP[id]).filter(Boolean)).slice(0, 8);
    if (!pool.length) return renderMistakes();
    launchQuiz({
      mode: "mistakes",
      title: "👾 错题怪兽消灭战",
      questions: pool.map(prepareQuestion)
    });
  }

  function launchQuiz(cfg) {
    stopSpeech();
    view = "quiz";
    quiz = Object.assign({
      idx: 0,
      correct: 0,
      combo: 0,
      maxCombo: 0,
      answered: false,
      chosen: -1,
      isCorrect: false,
      showTranscript: false,
      showReadingCn: false,
      spellPick: [],
      done: false,
      records: [],
      reviewIdx: null
    }, cfg);
    renderQuiz();
  }

  function isQuizReviewing() {
    return !!(quiz && quiz.reviewIdx != null && quiz.reviewIdx !== quiz.idx);
  }

  function snapshotQuizRecord() {
    return {
      answered: !!quiz.answered,
      chosen: quiz.chosen,
      isCorrect: !!quiz.isCorrect,
      showTranscript: !!quiz.showTranscript,
      showReadingCn: !!quiz.showReadingCn,
      spellPick: (quiz.spellPick || []).map((t) => ({ id: t.id, ch: t.ch }))
    };
  }

  function quizViewState() {
    if (isQuizReviewing()) {
      const rec = quiz.records[quiz.reviewIdx] || {};
      return {
        idx: quiz.reviewIdx,
        reviewing: true,
        answered: true,
        chosen: rec.chosen == null ? -1 : rec.chosen,
        isCorrect: !!rec.isCorrect,
        showTranscript: !!rec.showTranscript,
        showReadingCn: !!rec.showReadingCn,
        spellPick: rec.spellPick || []
      };
    }
    return {
      idx: quiz.idx,
      reviewing: false,
      answered: !!quiz.answered,
      chosen: quiz.chosen,
      isCorrect: !!quiz.isCorrect,
      showTranscript: !!quiz.showTranscript,
      showReadingCn: !!quiz.showReadingCn,
      spellPick: quiz.spellPick || []
    };
  }

  function setQuizViewFlag(key, value) {
    if (isQuizReviewing()) {
      const rec = quiz.records[quiz.reviewIdx];
      if (rec) rec[key] = value;
      return;
    }
    quiz[key] = value;
    if (quiz.answered && quiz.records[quiz.idx]) quiz.records[quiz.idx][key] = value;
  }

  function renderQuiz() {
    if (!quiz) return renderMenu();
    if (quiz.done) return renderQuizResult();

    const vs = quizViewState();
    const q = quiz.questions[vs.idx];
    const pct = Math.round(((quiz.idx + (quiz.answered ? 1 : 0)) / quiz.questions.length) * 100);
    const tInfo = TYPE_INFO[q.type] || { ico: "📝", name: "练习" };
    const letters = ["A", "B", "C", "D"];
    const canPrev = vs.reviewing ? vs.idx > 0 : quiz.idx > 0;

    // Per-type rich widget
    let widgetHtml = "";

    if (q.type === "listening") {
      widgetHtml =
        '<div class="listen-card">' +
          '<div class="listen-controls">' +
            '<button class="btn primary" id="btn-play-audio"><span class="wave-bars"><span></span><span></span><span></span></span>🔊 播放英语录音</button>' +
            '<button class="btn soft sm" id="btn-play-slow">🐢 慢速听</button>' +
            '<button class="btn soft sm" id="btn-toggle-tr">' + (vs.showTranscript || vs.answered ? "🙈 隐藏原文" : "👀 看听力原文") + "</button>" +
          "</div>" +
          '<div style="font-size:12px;color:#6d28d9">提示：可以多听几遍；如果设备没声音，点“看听力原文”也能答题哦！</div>' +
          ((vs.showTranscript || vs.answered)
            ? '<div class="transcript-box"><b>🎧 录音原文：</b>' + esc(q.audioText) + ((S.cnGuide && q.cnGuide) || vs.answered ? '<div style="font-size:12.5px;color:#64748b;margin-top:3px">中文：' + esc(q.audioCn) + "</div>" : "") + "</div>"
            : "") +
        "</div>";
    } else if (q.type === "reading") {
      widgetHtml =
        '<div class="reading-card">' +
          '<div class="reading-title">' +
            '<span>📖 ' + esc(q.passageTitle || "短文阅读") + "</span>" +
            '<div style="display:flex;gap:6px">' +
              '<button class="btn soft xs" id="btn-read-passage">🔊 朗读短文</button>' +
              '<button class="btn soft xs" id="btn-toggle-rcn">' + (vs.showReadingCn ? "收起翻译" : "💡 中文翻译") + "</button>" +
            "</div>" +
          "</div>" +
          '<div class="reading-body">' + esc(q.passage) + "</div>" +
          (vs.showReadingCn ? '<div class="reading-cn"><b>中文参考：</b>' + esc(q.passageCn) + "</div>" : "") +
        "</div>";
    } else if (q.type === "dialogue") {
      const replyText = vs.answered ? q.opts[q.ans] : "(Choose the best reply.)";
      widgetHtml =
        '<div class="dialogue-box">' +
          '<div class="bubble-row">' +
            '<div class="avatar-badge">' + (q.avatarA || "👦") + "</div>" +
            '<div class="bubble">' +
              '<div class="bubble-speaker">' + esc(q.speakerA || "A") + "</div>" +
              '<div class="bubble-en">' + esc(q.lineA) + ' <button class="btn soft xs" id="btn-speak-line" style="margin-left:4px;padding:2px 7px">🔊</button></div>' +
              (S.cnGuide && q.cnGuide ? '<div class="bubble-cn">' + esc(q.lineACn) + "</div>" : "") +
            "</div>" +
          "</div>" +
          '<div class="bubble-row right">' +
            '<div class="avatar-badge">' + (q.avatarB || "👧") + "</div>" +
            '<div class="bubble">' +
              '<div class="bubble-speaker">' + esc(q.speakerB || "B") + "</div>" +
              '<div class="bubble-en" style="' + (vs.answered ? "color:#047857" : "color:#64748b;font-weight:600") + '">' + esc(replyText) + "</div>" +
            "</div>" +
          "</div>" +
        "</div>";
    } else if (q.type === "qa") {
      widgetHtml =
        '<div class="study-card" style="background:#f0f9ff;border-color:#bae6fd;margin-bottom:14px">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px">' +
            '<div>' +
              '<div style="font-size:12px;font-weight:800;color:#0369a1;margin-bottom:3px">❓ 英文问句 / 核心句型</div>' +
              '<div style="font-size:17px;font-weight:900;color:#0f172a">' + esc(q.questionEn) + "</div>" +
              (S.cnGuide && q.cnGuide ? '<div style="font-size:13px;color:#475569;margin-top:3px">中文意思：' + esc(q.questionCn) + "</div>" : "") +
            "</div>" +
            '<button class="btn soft sm" id="btn-speak-qa">🔊 听句型</button>' +
          "</div>" +
        "</div>";
    }

    // Answer interaction area: Spelling Tiles OR Multiple Choice
    let answerArea = "";
    if (q.mode === "spell") {
      const targetLen = q.answer.length;
      const usedIds = new Set(vs.spellPick.map((p) => p.id));
      const slotsHtml = [];
      for (let i = 0; i < targetLen; i++) {
        const picked = vs.spellPick[i];
        let cls = "spell-slot";
        if (picked) cls += " filled";
        if (vs.answered) cls += vs.isCorrect ? " correct" : " wrong";
        slotsHtml.push('<div class="' + cls + '" data-slot="' + i + '">' + (picked ? esc(picked.ch) : "") + "</div>");
      }
      answerArea =
        '<div class="spell-wrap">' +
          '<div class="spell-clue">' +
            '<span class="spell-emoji">' + (q.emoji || "🔤") + "</span>" +
            (S.cnGuide && q.cnGuide && q.clueCn ? '<span class="spell-clue-cn">' + esc(q.clueCn) + "</span>" : "") +
            '<button class="btn soft xs" id="btn-speak-spell">🔊 听发音</button>' +
          "</div>" +
          '<div class="spell-slots">' + slotsHtml.join("") + "</div>" +
          (!vs.answered ? (
            '<div class="spell-bank">' +
              q.tiles.map((t) =>
                '<button class="tile-btn' + (usedIds.has(t.id) ? " used" : "") + '" data-tile="' + t.id + '">' + esc(t.ch) + "</button>"
              ).join("") +
            "</div>" +
            '<div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap">' +
              '<button class="btn soft sm" id="btn-spell-back">↩ 退格</button>' +
              '<button class="btn soft sm" id="btn-spell-clear">🗑 清空</button>' +
              '<button class="btn green sm" id="btn-spell-submit" ' + (vs.spellPick.length === targetLen ? "" : "disabled") + ">✅ 提交拼写</button>" +
            "</div>"
          ) : (
            '<div style="font-size:15px;font-weight:800;color:#047857">正确拼写：' + esc(q.answer) + "</div>" +
            (vs.spellPick.length ? '<div class="spell-yours">你的拼写：' + esc(vs.spellPick.map((t) => t.ch).join("")) + "</div>" : "")
          )) +
        "</div>";
    } else {
      answerArea =
        '<div class="opts">' +
          q.opts.map((opt, i) => {
            let cls = "opt";
            if (vs.answered) {
              if (i === q.ans) cls += " correct";
              else if (i === vs.chosen) cls += " wrong";
            }
            const enSp = extractEnglishForSpeech(opt);
            return (
              '<div class="opt-row">' +
                '<button class="' + cls + '" data-opt="' + i + '" ' + (vs.answered ? "disabled" : "") + '>' +
                  '<span class="opt-letter">' + letters[i] + "</span>" +
                  '<span>' + esc(opt) + "</span>" +
                "</button>" +
                (enSp ? '<button class="opt-speak" data-opt-speak="' + esc(enSp) + '" title="朗读此选项">🔊</button>' : "") +
              "</div>"
            );
          }).join("") +
        "</div>";
    }

    const prevBtnHtml = canPrev ? '<button class="btn soft sm" id="btn-prev-q">← 上一题</button>' : "";
    let rightActionHtml = "<span></span>";
    if (vs.reviewing) {
      const atLatestReviewed = vs.idx + 1 >= quiz.idx;
      rightActionHtml = '<button class="btn primary" id="btn-review-next">' + (atLatestReviewed ? "回到当前题 →" : "下一题 →") + "</button>";
    } else if (vs.answered) {
      rightActionHtml = '<button class="btn primary" id="btn-next">' + (quiz.idx + 1 < quiz.questions.length ? "下一题 →" : "🏆 查看闯关成绩") + "</button>";
    }

    const progressLabel = vs.reviewing
      ? ("回看第 " + (vs.idx + 1) + " 题 · 当前第 " + (quiz.idx + 1) + " / " + quiz.questions.length + " 题")
      : ("第 " + (quiz.idx + 1) + " / " + quiz.questions.length + " 题");

    root.innerHTML =
      header() +
      "<main>" +
        '<div class="subbar">' +
          '<button class="btn soft sm" id="btn-quit-quiz">← 返回</button>' +
          "<h2>" + esc(quiz.title) + "</h2>" +
          '<span style="font-size:12px;font-weight:800;color:#1d6fa5">' + (quiz.combo >= 2 ? "🔥 " + quiz.combo + "连击" : (quiz.idx + 1) + "/" + quiz.questions.length) + "</span>" +
        "</div>" +

        '<div class="progress-wrap">' +
          '<div class="progress-bar"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
          '<span class="progress-txt">' + progressLabel + "</span>" +
        "</div>" +

        '<section class="qbox' + (vs.reviewing ? " reviewing" : "") + '">' +
          (vs.reviewing ? '<div class="review-banner">📖 回看模式：只看当时的作答和解析，不会重复计分</div>' : "") +
          '<div class="q-meta">' +
            '<span class="q-tag ' + q.type + '">' + tInfo.ico + " " + esc(q.tag || tInfo.name) + "</span>" +
            '<span style="font-size:12px;color:#64748b">' + esc(q.chNum || "") + "</span>" +
          "</div>" +

          widgetHtml +

          (q.q ? (
            '<div class="q-stem-row">' +
              '<p class="q-stem" lang="en">' + esc(q.q) + "</p>" +
              '<button class="btn soft xs stem-speak" id="btn-speak-stem" title="朗读题目 / Listen">🔊</button>' +
            "</div>"
          ) : "") +

          (S.cnGuide && q.cnGuide ? '<div class="cn-guide">💡 <b>中文指引：</b>' + esc(q.cnGuide) + "</div>" : "") +

          answerArea +

          (vs.answered ? (
            '<div class="feedback ' + (vs.isCorrect ? "ok" : "no") + '">' +
              '<div style="font-weight:900;margin-bottom:4px">' + (vs.isCorrect ? (vs.reviewing ? "🎉 当时答对了！" : "🎉 太棒了！回答正确！+10 XP") : (vs.reviewing ? "💪 当时这题答错了，我们再记住它！" : "💪 没关系，我们记住它！（已加入错题怪兽本）")) + "</div>" +
              '<div><b>解析：</b>' + esc(q.explain) + "</div>" +
            "</div>"
          ) : "") +

          '<div class="q-actions">' +
            '<div class="q-nav-left">' +
              prevBtnHtml +
            "</div>" +
            '<div class="q-nav-right">' + rightActionHtml + "</div>" +
          "</div>" +
        "</section>" +
      "</main>";

    bindCommon();
    document.getElementById("btn-quit-quiz").onclick = () => {
      stopSpeech();
      SFX.click();
      if (quiz.unitId) renderUnit(quiz.unitId);
      else renderMenu();
    };

    // Bind audio & helper buttons
    const playBtn = document.getElementById("btn-play-audio");
    if (playBtn) playBtn.onclick = () => speakEn(q.audioText, 0.92, playBtn);
    const slowBtn = document.getElementById("btn-play-slow");
    if (slowBtn) slowBtn.onclick = () => speakEn(q.audioText, 0.68, slowBtn);
    const trBtn = document.getElementById("btn-toggle-tr");
    if (trBtn) trBtn.onclick = () => { setQuizViewFlag("showTranscript", !vs.showTranscript); renderQuiz(); };

    const readPBtn = document.getElementById("btn-read-passage");
    if (readPBtn) readPBtn.onclick = () => speakEn((q.passage || "").replace(/\n/g, " "), 0.88, readPBtn);
    const rcnBtn = document.getElementById("btn-toggle-rcn");
    if (rcnBtn) rcnBtn.onclick = () => { setQuizViewFlag("showReadingCn", !vs.showReadingCn); renderQuiz(); };

    const lineBtn = document.getElementById("btn-speak-line");
    if (lineBtn) lineBtn.onclick = () => speakEn(q.lineA, 0.9, lineBtn);
    const qaBtn = document.getElementById("btn-speak-qa");
    if (qaBtn) qaBtn.onclick = () => speakEn(q.questionEn, 0.9, qaBtn);
    const stemBtn = document.getElementById("btn-speak-stem");
    if (stemBtn) stemBtn.onclick = () => speakEn(stemSpeechText(q), 0.9, stemBtn);
    const spellSpBtn = document.getElementById("btn-speak-spell");
    if (spellSpBtn) spellSpBtn.onclick = () => speakEn(q.speak || q.answer, 0.85, spellSpBtn);

    root.querySelectorAll("[data-opt-speak]").forEach((el) => {
      el.onclick = () => speakEn(el.getAttribute("data-opt-speak"), 0.9, el);
    });

    // MCQ selection
    root.querySelectorAll("[data-opt]").forEach((el) => {
      el.onclick = () => {
        if (vs.reviewing || quiz.answered) return;
        const chosen = Number(el.getAttribute("data-opt"));
        submitAnswer(chosen === q.ans, chosen);
      };
    });

    // Spelling tile interaction
    if (q.mode === "spell" && !vs.answered && !vs.reviewing) {
      root.querySelectorAll("[data-tile]").forEach((el) => {
        el.onclick = () => {
          const tid = Number(el.getAttribute("data-tile"));
          const tile = q.tiles.find((t) => t.id === tid);
          if (!tile || quiz.spellPick.length >= q.answer.length) return;
          SFX.click();
          quiz.spellPick.push(tile);
          renderQuiz();
        };
      });
      root.querySelectorAll("[data-slot]").forEach((el) => {
        el.onclick = () => {
          const idx = Number(el.getAttribute("data-slot"));
          if (idx < quiz.spellPick.length) {
            SFX.click();
            quiz.spellPick.splice(idx, 1);
            renderQuiz();
          }
        };
      });
      const backBtn = document.getElementById("btn-spell-back");
      if (backBtn) backBtn.onclick = () => { if (quiz.spellPick.length) { SFX.click(); quiz.spellPick.pop(); renderQuiz(); } };
      const clrBtn = document.getElementById("btn-spell-clear");
      if (clrBtn) clrBtn.onclick = () => { SFX.click(); quiz.spellPick = []; renderQuiz(); };
      const subBtn = document.getElementById("btn-spell-submit");
      if (subBtn) subBtn.onclick = () => {
        const word = quiz.spellPick.map((t) => t.ch).join("").toLowerCase();
        submitAnswer(word === q.answer.toLowerCase(), -1);
      };
    }

    const prevBtn = document.getElementById("btn-prev-q");
    if (prevBtn) prevBtn.onclick = () => {
      stopSpeech();
      SFX.click();
      if (quiz.reviewIdx == null) {
        if (quiz.idx <= 0) return;
        quiz.reviewIdx = quiz.idx - 1;
      } else if (quiz.reviewIdx > 0) {
        quiz.reviewIdx--;
      }
      renderQuiz();
    };

    const reviewNextBtn = document.getElementById("btn-review-next");
    if (reviewNextBtn) reviewNextBtn.onclick = () => {
      stopSpeech();
      SFX.click();
      if (quiz.reviewIdx == null) return;
      if (quiz.reviewIdx + 1 < quiz.idx) quiz.reviewIdx++;
      else quiz.reviewIdx = null;
      renderQuiz();
    };

    const nextBtn = document.getElementById("btn-next");
    if (nextBtn) nextBtn.onclick = () => {
      if (isQuizReviewing()) return;
      stopSpeech();
      SFX.click();
      if (quiz.idx + 1 < quiz.questions.length) {
        quiz.idx++;
        quiz.answered = false;
        quiz.chosen = -1;
        quiz.isCorrect = false;
        quiz.showTranscript = false;
        quiz.showReadingCn = false;
        quiz.spellPick = [];
        quiz.reviewIdx = null;
        renderQuiz();
      } else {
        finishQuiz();
      }
    };
  }

  function submitAnswer(isCorrect, chosenIdx) {
    if (!quiz || quiz.done || isQuizReviewing() || quiz.answered) return;
    const q = quiz.questions[quiz.idx];
    quiz.answered = true;
    quiz.chosen = chosenIdx;
    quiz.isCorrect = isCorrect;

    if (isCorrect) {
      SFX.ok();
      quiz.correct++;
      quiz.combo++;
      if (quiz.combo > quiz.maxCombo) quiz.maxCombo = quiz.combo;
      if (quiz.combo > S.maxCombo) S.maxCombo = quiz.combo;
      S.xp += 10;
      S.totalCorrect++;
      if (q.mode === "spell") {
        S.spellCorrect++;
        if (S.spellCorrect >= 3) grantBadge("spell3");
      }
      if (S.totalCorrect >= 1) grantBadge("first_ok");
      if (quiz.combo >= 3) grantBadge("combo3");
      if (quiz.combo >= 5) grantBadge("combo5");
      if (quiz.mode === "mistakes" && S.mistakes[q.id]) {
        delete S.mistakes[q.id];
        S.slayedCount++;
        if (S.slayedCount >= 3) grantBadge("slayer3");
        showToast("⚔️ 成功消灭 1 只错题怪！");
      }
    } else {
      SFX.wrong();
      quiz.combo = 0;
      S.mistakes[q.id] = {
        id: q.id,
        chId: q.chId,
        wrongCount: ((S.mistakes[q.id] && S.mistakes[q.id].wrongCount) || 0) + 1,
        lastWrong: Date.now()
      };
    }
    recordDailyAnswer(q, isCorrect, quiz.unitId);
    quiz.records[quiz.idx] = snapshotQuizRecord();
    saveState();
    renderQuiz();
  }

  function finishQuiz() {
    if (!quiz || isQuizReviewing()) return;
    quiz.done = true;
    const total = quiz.questions.length;
    const acc = Math.round((quiz.correct / total) * 100);
    const stars = acc >= 90 ? 3 : acc >= 70 ? 2 : acc >= 50 ? 1 : 0;
    const earnedStars = stars + (acc === 100 ? 1 : 0);
    S.stars += earnedStars;

    if (quiz.unitId) {
      S.cleared[quiz.unitId] = (S.cleared[quiz.unitId] || 0) + 1;
      if (stars > (S.bestStars[quiz.unitId] || 0)) S.bestStars[quiz.unitId] = stars;
      if (acc > (S.bestAcc[quiz.unitId] || 0)) S.bestAcc[quiz.unitId] = acc;
      if (stars === 3) grantBadge("full_star");
      const all6 = ["u1", "u2", "u3", "u4", "u5", "u6"].every((id) => (S.cleared[id] || 0) >= 1);
      if (all6) grantBadge("all_units");
    }

    quiz.acc = acc;
    quiz.stars = stars;
    quiz.earnedStars = earnedStars;
    saveState();
    SFX.fanfare();
    if (stars >= 2) burstConfetti(28);
    renderQuizResult();
    scheduleDailyFeedback();
  }

  function renderQuizResult() {
    const starsStr = "⭐".repeat(quiz.stars) + "☆".repeat(3 - quiz.stars);
    root.innerHTML =
      header() +
      "<main>" +
        '<section class="result-card">' +
          '<div style="display:flex;justify-content:center">' + mascotSvg(quiz.stars >= 2 ? "cheer" : "idle", 92) + "</div>" +
          '<h2 style="margin:8px 0 2px;color:#0c4a6e">' + esc(quiz.title) + " 完成！</h2>" +
          '<div class="result-stars">' + starsStr + "</div>" +
          '<p style="margin:0 0 12px;color:#475569;font-size:14px">' +
            (quiz.acc >= 90 ? "太出色了！你已经是英语小明星啦！" : quiz.acc >= 70 ? "做得真棒！再冲一次拿下满分 3 星吧！" : "继续加油！先看看学习卡或错题本再来挑战！") +
          "</p>" +
          '<div class="result-stats">' +
            '<div class="stat-box"><div class="stat-val">' + quiz.correct + "/" + quiz.questions.length + '</div><div class="stat-lbl">答对题数</div></div>' +
            '<div class="stat-box"><div class="stat-val">' + quiz.acc + '%</div><div class="stat-lbl">正确率</div></div>' +
            '<div class="stat-box"><div class="stat-val">+' + quiz.earnedStars + '⭐</div><div class="stat-lbl">奖励星星</div></div>' +
          "</div>" +
          '<div class="q-actions" style="justify-content:center">' +
            '<button class="btn primary" id="btn-retry">🔁 再来一轮</button>' +
            (quiz.unitId ? '<button class="btn soft" id="btn-back-unit">📖 回到本单元</button>' : "") +
            '<button class="btn soft" data-go="menu">🏠 返回首页</button>' +
          "</div>" +
        "</section>" +
      "</main>";

    bindCommon();
    document.getElementById("btn-retry").onclick = () => {
      SFX.click();
      if (quiz.unitId) startUnitQuiz(C.find((x) => x.id === quiz.unitId), quiz.mode === "unit" ? null : quiz.questions[0].type);
      else if (quiz.typeKey) startTypeDrill(quiz.typeKey);
      else startMistakeQuiz();
    };
    const bu = document.getElementById("btn-back-unit");
    if (bu) bu.onclick = () => { SFX.click(); renderUnit(quiz.unitId); };
  }

  // ---------- 4. 错题怪兽本 ----------
  function renderMistakes() {
    view = "mistakes";
    const list = Object.values(S.mistakes)
      .map((m) => Object.assign({}, m, { q: QMAP[m.id] }))
      .filter((m) => m.q);

    root.innerHTML =
      header() +
      "<main>" +
        '<div class="subbar">' +
          '<button class="btn soft sm" data-go="menu">← 首页</button>' +
          "<h2>👾 错题怪兽本</h2>" +
          '<span style="font-size:12px;color:#64748b">已消灭 ' + S.slayedCount + " 只</span>" +
        "</div>" +
        (list.length === 0 ? (
          '<section class="result-card">' +
            '<div style="display:flex;justify-content:center">' + mascotSvg("cheer", 86) + "</div>" +
            '<h3 style="color:#047857">🎉 太棒了！目前没有错题怪兽！</h3>' +
            '<p style="color:#64748b;font-size:14px">去冒险地图挑战更多英语关卡吧！</p>' +
            '<button class="btn primary" data-go="menu">🗺️ 去闯关</button>' +
          "</section>"
        ) : (
          '<div style="margin-bottom:12px">' +
            '<button class="btn amber" id="btn-slay-all" style="width:100%;padding:12px">⚔️ 发起错题怪兽消灭战（答对即消灭）</button>' +
          "</div>" +
          list.map((m) =>
            '<div class="mistake-card">' +
              monsterSvg(40) +
              '<div style="flex:1;min-width:0">' +
                '<div style="font-size:12px;color:#b91c1c;font-weight:800">' + esc(m.q.chNum) + " · " + esc(m.q.tag) + " · 错过 " + m.wrongCount + " 次</div>" +
                '<div style="font-size:14px;font-weight:700;color:#1e293b;margin-top:2px">' + esc(m.q.q || m.q.audioText || m.q.clueCn) + "</div>" +
              "</div>" +
            "</div>"
          ).join("")
        )) +
      "</main>";

    bindCommon();
    const slayBtn = document.getElementById("btn-slay-all");
    if (slayBtn) slayBtn.onclick = () => { SFX.click(); startMistakeQuiz(); };
  }

  // ---------- 5. 星星装扮商店 ----------
  function renderShop() {
    view = "shop";
    root.innerHTML =
      header() +
      "<main>" +
        '<div class="subbar">' +
          '<button class="btn soft sm" data-go="menu">← 首页</button>' +
          "<h2>🎁 小狐狸装扮商店</h2>" +
          '<span class="pill stars">⭐ ' + S.stars + "</span>" +
        "</div>" +
        '<section class="result-card" style="margin-bottom:14px;padding:14px">' +
          '<div style="display:flex;justify-content:center">' + mascotSvg("happy", 96) + "</div>" +
          '<div style="font-size:13px;color:#475569;margin-top:6px">闯关赚星星，给小狐狸 Pip 换上酷炫英语装备！</div>' +
        "</section>" +
        '<section class="shop-grid">' +
          ACCESSORIES.map((acc) => {
            const owned = S.ownedAcc.includes(acc.id);
            const eq = S.equippedAcc.includes(acc.id);
            return (
              '<div class="shop-item' + (eq ? " equipped" : "") + '">' +
                '<div style="font-size:32px">' + acc.ico + "</div>" +
                '<div style="font-weight:900;margin:4px 0 2px">' + esc(acc.name) + "</div>" +
                '<div style="font-size:12px;color:#64748b;margin-bottom:10px">' + esc(acc.desc) + "</div>" +
                (owned
                  ? '<button class="btn ' + (eq ? "soft" : "green") + ' sm" data-eq="' + acc.id + '">' + (eq ? "卸下" : "穿戴") + "</button>"
                  : '<button class="btn amber sm" data-buy="' + acc.id + '" ' + (S.stars >= acc.cost ? "" : "disabled") + ">⭐ " + acc.cost + " 兑换</button>") +
              "</div>"
            );
          }).join("") +
        "</section>" +
      "</main>";

    bindCommon();
    root.querySelectorAll("[data-buy]").forEach((el) => {
      el.onclick = () => {
        const id = el.getAttribute("data-buy");
        const acc = ACCESSORIES.find((a) => a.id === id);
        if (!acc || S.stars < acc.cost) return;
        S.stars -= acc.cost;
        S.ownedAcc.push(id);
        S.equippedAcc.push(id);
        saveState();
        SFX.fanfare();
        showToast("🎉 兑换并穿戴了：" + acc.name);
        renderShop();
      };
    });
    root.querySelectorAll("[data-eq]").forEach((el) => {
      el.onclick = () => {
        const id = el.getAttribute("data-eq");
        SFX.click();
        if (S.equippedAcc.includes(id)) S.equippedAcc = S.equippedAcc.filter((x) => x !== id);
        else S.equippedAcc.push(id);
        saveState();
        renderShop();
      };
    });
  }

  // ---------- 6. 荣誉勋章 ----------
  function renderBadges() {
    view = "badges";
    root.innerHTML =
      header() +
      "<main>" +
        '<div class="subbar">' +
          '<button class="btn soft sm" data-go="menu">← 首页</button>' +
          "<h2>🏅 英语荣誉勋章</h2>" +
          '<span style="font-size:12px;color:#64748b">' + S.badges.length + "/" + BADGES.length + "</span>" +
        "</div>" +
        '<section class="badge-grid">' +
          BADGES.map((b) => {
            const got = S.badges.includes(b.id);
            return (
              '<div class="badge-item' + (got ? "" : " locked") + '">' +
                '<div style="font-size:32px">' + b.ico + "</div>" +
                '<div style="font-weight:900;margin:4px 0 2px">' + esc(b.name) + "</div>" +
                '<div style="font-size:12px;color:#64748b">' + esc(b.desc) + "</div>" +
                '<div style="font-size:11px;margin-top:6px;font-weight:800;color:' + (got ? "#047857" : "#94a3b8") + '">' + (got ? "✅ 已解锁" : "🔒 未解锁") + "</div>" +
              "</div>"
            );
          }).join("") +
        "</section>" +
      "</main>";
    bindCommon();
  }

  // ---------- 7. 极速挑战（60秒全书快答） ----------
  function stopArcadeTimer() {
    if (arcade && arcade.timerId) {
      clearInterval(arcade.timerId);
      arcade.timerId = null;
    }
  }

  function startArcade() {
    stopArcadeTimer();
    stopSpeech();
    view = "arcade";
    const mcqPool = ALL_QS.filter((q) => q.mode !== "spell");
    arcade = {
      pool: shuffle(mcqPool),
      poolIdx: 0,
      q: null,
      score: 0,
      combo: 0,
      hearts: 3,
      timeLeft: 60,
      answered: false,
      chosen: -1,
      over: false,
      reason: "",
      timerId: null
    };
    nextArcadeQ();
    arcade.timerId = setInterval(() => {
      if (!arcade || arcade.over) return stopArcadeTimer();
      arcade.timeLeft--;
      const tEl = document.getElementById("arc-timer");
      if (tEl) tEl.textContent = "⏱ " + arcade.timeLeft + "s";
      if (arcade.timeLeft <= 0) finishArcade("时间到！");
    }, 1000);
  }

  function nextArcadeQ() {
    if (!arcade) return;
    if (arcade.poolIdx >= arcade.pool.length) {
      arcade.pool = shuffle(ALL_QS.filter((q) => q.mode !== "spell"));
      arcade.poolIdx = 0;
    }
    arcade.q = prepareQuestion(arcade.pool[arcade.poolIdx++]);
    arcade.answered = false;
    arcade.chosen = -1;
    renderArcade();
  }

  function finishArcade(reason) {
    stopArcadeTimer();
    if (!arcade) return;
    arcade.over = true;
    arcade.reason = reason;
    const bonusStars = Math.floor(arcade.score / 3);
    if (bonusStars > 0) S.stars += bonusStars;
    if (arcade.score > S.arcadeBest) S.arcadeBest = arcade.score;
    if (arcade.score >= 8) grantBadge("arcade8");
    saveState();
    SFX.fanfare();
    if (arcade.score >= 5) burstConfetti(26);
    renderArcade();
    scheduleDailyFeedback();
  }

  function renderArcade() {
    const a = arcade;
    if (!a) return renderMenu();
    if (a.over) {
      const bonusStars = Math.floor(a.score / 3);
      root.innerHTML =
        header() +
        "<main>" +
          '<section class="result-card">' +
            '<div style="display:flex;justify-content:center">' + mascotSvg(a.score >= 5 ? "cheer" : "idle", 90) + "</div>" +
            '<h2 style="margin:8px 0 4px;color:#0c4a6e">⚡ 极速挑战结束 · ' + esc(a.reason) + "</h2>" +
            '<div class="result-stats">' +
              '<div class="stat-box"><div class="stat-val">' + a.score + '</div><div class="stat-lbl">本局答对</div></div>' +
              '<div class="stat-box"><div class="stat-val">' + S.arcadeBest + '</div><div class="stat-lbl">历史最高</div></div>' +
              '<div class="stat-box"><div class="stat-val">+' + bonusStars + '⭐</div><div class="stat-lbl">奖励星星</div></div>' +
            "</div>" +
            '<div class="q-actions" style="justify-content:center">' +
              '<button class="btn primary" id="btn-arc-again">⚡ 再战一局</button>' +
              '<button class="btn soft" data-go="menu">🏠 返回首页</button>' +
            "</div>" +
          "</section>" +
        "</main>";
      bindCommon();
      document.getElementById("btn-arc-again").onclick = () => { SFX.click(); startArcade(); };
      return;
    }

    const q = a.q;
    const letters = ["A", "B", "C", "D"];
    const heartsStr = "❤️".repeat(a.hearts) + "🤍".repeat(Math.max(0, 3 - a.hearts));
    const tInfo = TYPE_INFO[q.type] || { ico: "📝", name: "综合" };

    root.innerHTML =
      header() +
      "<main>" +
        '<div class="subbar">' +
          '<button class="btn soft sm" data-go="menu">← 退出</button>' +
          "<h2>⚡ 英语极速挑战</h2>" +
          '<span style="font-size:12px;color:#64748b">全书随机</span>' +
        "</div>" +
        '<div class="arcade-hud">' +
          '<span id="arc-timer">⏱ ' + a.timeLeft + "s</span>" +
          '<span>' + heartsStr + "</span>" +
          '<span>答对 ' + a.score + "</span>" +
        "</div>" +
        '<section class="qbox">' +
          '<div class="q-meta"><span class="q-tag ' + q.type + '">' + tInfo.ico + " " + esc(q.tag) + '</span><span>' + (a.combo >= 2 ? "🔥 " + a.combo + "连击" : esc(q.chNum)) + "</span></div>" +
          (q.type === "listening" ? '<div style="margin-bottom:10px"><button class="btn primary sm" id="btn-arc-play">🔊 播放录音</button> <span style="font-size:12.5px;color:#64748b;margin-left:6px">(' + esc(q.audioText) + ")</span></div>" : "") +
          (q.type === "dialogue" ? '<div style="background:#fdf2f8;padding:9px 12px;border-radius:12px;margin-bottom:10px;font-weight:800">' + esc(q.speakerA) + ": " + esc(q.lineA) + (S.cnGuide && q.cnGuide ? '<div style="font-size:12px;color:#64748b;font-weight:600">' + esc(q.lineACn) + "</div>" : "") + "</div>" : "") +
          (q.type === "reading" ? '<div style="background:#f0fdf4;padding:9px 12px;border-radius:12px;margin-bottom:10px;font-size:13.5px;white-space:pre-line">' + esc(q.passage) + "</div>" : "") +
          '<p class="q-stem" lang="en">' + esc(q.q) + "</p>" +
          (S.cnGuide && q.cnGuide ? '<div class="cn-guide">💡 ' + esc(q.cnGuide) + "</div>" : "") +
          '<div class="opts">' +
            q.opts.map((opt, i) => {
              let cls = "opt";
              if (a.answered) {
                if (i === q.ans) cls += " correct";
                else if (i === a.chosen) cls += " wrong";
              }
              return '<button class="' + cls + '" data-aopt="' + i + '" ' + (a.answered ? "disabled" : "") + '><span class="opt-letter">' + letters[i] + "</span><span>" + esc(opt) + "</span></button>";
            }).join("") +
          "</div>" +
        "</section>" +
      "</main>";

    bindCommon();
    const apBtn = document.getElementById("btn-arc-play");
    if (apBtn) apBtn.onclick = () => speakEn(q.audioText, 0.95, apBtn);

    root.querySelectorAll("[data-aopt]").forEach((el) => {
      el.onclick = () => {
        if (a.answered) return;
        a.answered = true;
        a.chosen = Number(el.getAttribute("data-aopt"));
        if (a.chosen === q.ans) {
          SFX.ok();
          a.score++;
          a.combo++;
          S.xp += 8;
          recordDailyAnswer(q, true, q.chId);
        } else {
          SFX.wrong();
          a.combo = 0;
          a.hearts--;
          recordDailyAnswer(q, false, q.chId);
        }
        saveState();
        renderArcade();
        setTimeout(() => {
          if (!arcade || arcade.over) return;
          if (arcade.hearts <= 0) finishArcade("爱心用完啦！");
          else nextArcadeQ();
        }, 620);
      };
    });
  }

  // 启动首页
  renderMenu();
})();
