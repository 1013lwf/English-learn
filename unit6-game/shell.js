// Unit 6: Number Shop & Birthday Party — Game-Anything Shell Controller (mounts window.__GA__)
(function (global) {
  const Rules = global.Unit6NumberRules;
  const Scene = global.Unit6Scene;
  const SFX = global.Unit6SFX;

  // Mount genuine Game-Anything kernel and expose window.__GA__
  const kernel = global.GAKernel(Rules.def);
  global.__GA__ = kernel.api;
  kernel.api.reset({ seed: Date.now() & 0xffff });

  const ui = {
    ready: document.getElementById('ready'),
    stage: document.getElementById('stage'),
    pauseMenu: document.getElementById('pause-menu'),
    endModal: document.getElementById('end'),
    fxLayer: document.getElementById('fx-layer'),
    shiftGrid: document.getElementById('shift-grid'),
    hudShift: document.getElementById('hud-shift'),
    hudProgress: document.getElementById('hud-progress'),
    hudScore: document.getElementById('hud-score'),
    hudCombo: document.getElementById('hud-combo'),
    btnMute: document.getElementById('btn-mute'),
    btnPause: document.getElementById('btn-pause'),
    customerArea: document.getElementById('customer-area'),
    workspace: document.getElementById('workspace'),
    feedbackBar: document.getElementById('feedback-bar'),
    btnClear: document.getElementById('btn-clear'),
    btnServe: document.getElementById('btn-serve'),
    btnStart: document.getElementById('btn-start'),
    btnResume: document.getElementById('btn-resume'),
    btnPauseReplay: document.getElementById('btn-pause-replay'),
    btnPauseHome: document.getElementById('btn-pause-home'),
    endTitle: document.getElementById('end-title'),
    endStars: document.getElementById('end-stars'),
    endSummary: document.getElementById('end-summary'),
    btnEndNext: document.getElementById('btn-end-next'),
    btnEndReplay: document.getElementById('btn-end-replay'),
    btnEndHome: document.getElementById('btn-end-home'),
  };

  let screen = 'ready'; // 'ready' | 'playing' | 'paused' | 'ended'
  let selectedShift = 1;
  let customerMood = 'idle';
  let moodTimer = null;
  let nextSpeakTimer = null;

  function setMood(mood, ms) {
    customerMood = mood;
    if (moodTimer) clearTimeout(moodTimer);
    if (ms) {
      moodTimer = setTimeout(function () {
        customerMood = 'idle';
        if (screen === 'playing') renderGame();
      }, ms);
    }
  }

  function starsText(n) {
    let s = '';
    for (let i = 0; i < 3; i++) s += i < n ? '⭐' : '☆';
    return s;
  }

  function burstParticles(emojis) {
    if (!ui.fxLayer) return;
    const list = emojis || ['⭐', '🎉', '✨', '🍎', '🎂'];
    for (let i = 0; i < 16; i++) {
      const el = document.createElement('span');
      el.className = 'fx-dot';
      el.textContent = list[i % list.length];
      el.style.left = (15 + Math.random() * 70) + '%';
      el.style.top = (25 + Math.random() * 35) + '%';
      el.style.setProperty('--dx', ((Math.random() - 0.5) * 180).toFixed(0) + 'px');
      el.style.setProperty('--dy', (-60 - Math.random() * 140).toFixed(0) + 'px');
      ui.fxLayer.appendChild(el);
      setTimeout(function () { el.remove(); }, 950);
    }
  }

  function renderMuteBtn() {
    const m = SFX.isMuted();
    ui.btnMute.textContent = m ? '🔇' : '🔊';
    ui.btnMute.setAttribute('aria-label', m ? 'Unmute' : 'Mute');
  }

  function renderReady() {
    const prog = Rules.loadProgress();
    const shifts = [1, 2, 3, 4];
    ui.shiftGrid.innerHTML = shifts.map(function (id) {
      const meta = Rules.SHIFT_META[id];
      const active = selectedShift === id ? ' is-active' : '';
      const badge = meta.endless
        ? '<span class="shift-badge endless">Best ' + prog.endlessBest + '</span>'
        : '<span class="shift-badge">' + starsText(prog.stars[id] || 0) + '</span>';
      return (
        '<button type="button" class="shift-card' + active + '" data-pick-shift="' + id + '">' +
          '<div class="shift-top">' +
            '<span class="shift-icon">' + meta.icon + '</span>' +
            badge +
          '</div>' +
          '<div class="shift-title">' + meta.title + '</div>' +
          '<div class="shift-tag">' + meta.tag + '</div>' +
          '<div class="shift-sub">' + meta.subtitle + '</div>' +
        '</button>'
      );
    }).join('');
  }

  function renderGame() {
    const S = kernel.api.state();
    const meta = Rules.SHIFT_META[S.shiftId];
    ui.hudShift.textContent = meta.icon + ' ' + meta.short;
    if (S.endless) {
      ui.hudProgress.textContent = '❤️'.repeat(S.hearts) + '🤍'.repeat(Math.max(0, S.maxHearts - S.hearts));
    } else {
      ui.hudProgress.textContent = S.served + ' / ' + S.goal;
    }
    ui.hudScore.textContent = S.score + ' pts';
    ui.hudCombo.textContent = S.combo >= 2 ? '🔥 x' + S.combo : 'Combo ' + S.combo;

    ui.customerArea.innerHTML = Scene.renderCustomer(S.order, customerMood, S.showHint);
    ui.workspace.innerHTML = Scene.renderWorkspace(S.order);

    const serveLabel = S.order.kind === 'coin'
      ? 'Pay! 💰'
      : S.order.kind === 'candles'
        ? 'Celebrate! 🎂'
        : 'Serve! 🛎️';
    ui.btnServe.textContent = serveLabel;

    if (S.feedback) {
      ui.feedbackBar.className = 'feedback-bar ' + (S.feedback.ok ? 'is-ok' : 'is-err');
      ui.feedbackBar.textContent = (S.feedback.ok ? '✅ ' : '💡 ') + S.feedback.text;
    } else {
      ui.feedbackBar.className = 'feedback-bar';
      ui.feedbackBar.textContent = S.order.kind === 'fruit'
        ? 'Tap fruits to count into the basket, then tap Serve!'
        : S.order.kind === 'coin'
          ? 'Tap ¥1, ¥2, ¥5 coins onto the tray, then tap Pay!'
          : S.order.kind === 'candles'
            ? 'Tap the cake or +1 Candle to place candles, then Celebrate!'
            : 'Tap cake slices to pick the exact number, then Serve!';
    }
  }

  function setScreen(next) {
    screen = next;
    ui.ready.hidden = next !== 'ready';
    ui.stage.hidden = next !== 'playing' && next !== 'paused' && next !== 'ended';
    ui.pauseMenu.hidden = next !== 'paused';
    ui.endModal.hidden = next !== 'ended';
  }

  function showEndModal(S, won) {
    const meta = Rules.SHIFT_META[S.shiftId];
    if (won) {
      const stars = S.mistakes === 0 ? 3 : S.mistakes <= 2 ? 2 : 1;
      ui.endTitle.textContent = meta.short + ' Clear!';
      ui.endStars.textContent = starsText(stars);
      ui.endSummary.textContent = 'Score: ' + S.score + ' pts · Best Combo: x' + S.bestCombo + ' · Mistakes: ' + S.mistakes;
      ui.btnEndNext.hidden = S.shiftId >= 4;
      ui.btnEndNext.textContent = S.shiftId < 3 ? 'Next Stage →' : 'Try Endless Rush →';
      SFX.win();
      burstParticles(['🏆', '⭐', '🎉', '🎂', '✨']);
    } else {
      ui.endTitle.textContent = 'Great Try!';
      ui.endStars.textContent = '🌟 ' + S.score + ' pts';
      ui.endSummary.textContent = 'Orders served: ' + S.served + ' · Best Combo: x' + S.bestCombo;
      ui.btnEndNext.hidden = true;
    }
    setScreen('ended');
  }

  function dispatchAction(actionId) {
    SFX.unlock();
    if (nextSpeakTimer) { clearTimeout(nextSpeakTimer); nextSpeakTimer = null; }
    const ok = kernel.api.step(actionId);
    if (!ok) return;
    const S = kernel.api.state();
    const ev = S.lastEvent;

    if (ev) {
      if (ev.type === 'started') {
        setMood('idle', 0);
        setScreen('playing');
        SFX.speakKey(ev.audioKey, ev.say);
      } else if (ev.type === 'fruit-add') {
        SFX.pop(ev.count);
        SFX.speakNumber(ev.count);
      } else if (ev.type === 'fruit-rm' || ev.type === 'coin-rm' || ev.type === 'candle-rm' || ev.type === 'slice-off') {
        SFX.remove();
      } else if (ev.type === 'coin-add') {
        SFX.coin(ev.value);
        if (ev.total >= 1 && ev.total <= 10) SFX.speakNumber(ev.total);
      } else if (ev.type === 'candle-add') {
        SFX.candle(ev.count);
        SFX.speakNumber(ev.count);
      } else if (ev.type === 'slice-on') {
        SFX.slice();
        SFX.speakNumber(ev.count);
      } else if (ev.type === 'cleared' || ev.type === 'hint') {
        SFX.click();
      } else if (ev.type === 'served') {
        SFX.success();
        SFX.speakKey(ev.audioKey, ev.praise);
        setMood('happy', 1100);
        burstParticles(['⭐', '✨', '🎉', '💫']);
        nextSpeakTimer = setTimeout(function () {
          if (screen === 'playing') SFX.speakKey(ev.nextAudioKey, ev.nextSay);
        }, 1650);
      } else if (ev.type === 'wrong') {
        SFX.wrong();
        SFX.speakKey(ev.audioKey, ev.hint);
        setMood('sad', 1100);
      } else if (ev.type === 'won') {
        SFX.speakKey(ev.audioKey, 'Stage clear!');
        renderGame();
        showEndModal(S, true);
        return;
      } else if (ev.type === 'lost') {
        SFX.wrong();
        renderGame();
        showEndModal(S, false);
        return;
      }
    }

    renderGame();
  }

  function startShift(shiftId) {
    selectedShift = shiftId;
    kernel.api.reset({ seed: (Date.now() ^ (shiftId * 7919)) & 0xffff });
    dispatchAction('start:' + shiftId);
  }

  // Event bindings
  ui.shiftGrid.addEventListener('click', function (e) {
    const btn = e.target.closest('[data-pick-shift]');
    if (!btn) return;
    SFX.unlock();
    SFX.click();
    selectedShift = Number(btn.getAttribute('data-pick-shift')) || 1;
    renderReady();
  });

  ui.btnStart.addEventListener('click', function () {
    SFX.unlock();
    SFX.click();
    startShift(selectedShift);
  });

  ui.btnMute.addEventListener('click', function () {
    SFX.unlock();
    SFX.toggleMute();
    renderMuteBtn();
  });

  ui.btnPause.addEventListener('click', function () {
    SFX.click();
    setScreen('paused');
  });

  ui.btnResume.addEventListener('click', function () {
    SFX.click();
    setScreen('playing');
  });

  ui.btnPauseReplay.addEventListener('click', function () {
    SFX.click();
    startShift(selectedShift);
  });

  ui.btnPauseHome.addEventListener('click', function () {
    SFX.click();
    SFX.stopVoice();
    renderReady();
    setScreen('ready');
  });

  ui.btnClear.addEventListener('click', function () {
    dispatchAction('clear');
  });

  ui.btnServe.addEventListener('click', function () {
    dispatchAction('serve');
  });

  ui.btnEndNext.addEventListener('click', function () {
    SFX.click();
    startShift(Math.min(4, selectedShift + 1));
  });

  ui.btnEndReplay.addEventListener('click', function () {
    SFX.click();
    startShift(selectedShift);
  });

  ui.btnEndHome.addEventListener('click', function () {
    SFX.click();
    SFX.stopVoice();
    renderReady();
    setScreen('ready');
  });

  ui.customerArea.addEventListener('click', function (e) {
    const replay = e.target.closest('[data-replay-order]');
    if (replay) {
      SFX.unlock();
      const S = kernel.api.state();
      SFX.speakKey(S.order.audioKey, S.order.say);
      return;
    }
    const act = e.target.closest('[data-action]');
    if (act) dispatchAction(act.getAttribute('data-action'));
  });

  ui.workspace.addEventListener('click', function (e) {
    const act = e.target.closest('[data-action]');
    if (!act) return;
    dispatchAction(act.getAttribute('data-action'));
  });

  // Keyboard shortcuts for desktop accessibility
  global.addEventListener('keydown', function (e) {
    if (screen !== 'playing') return;
    if (e.key === 'Enter') {
      e.preventDefault();
      dispatchAction('serve');
    } else if (e.key === 'Backspace' || e.key === 'Escape') {
      if (e.key === 'Escape') setScreen('paused');
    }
  });

  renderMuteBtn();
  renderReady();
  setScreen('ready');
})(window);
