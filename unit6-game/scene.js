// Unit 6: Number Shop & Birthday Party — Interactive SVG & Tactile Scene Renderer
(function (global) {
  const Rules = global.Unit6NumberRules;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function numWord(n) {
    return Rules.NUM_WORDS[n] || String(n);
  }

  function renderCustomer(order, mood, showHint) {
    const f = order.friend;
    const moodCls = mood === 'happy' ? ' is-happy' : mood === 'sad' ? ' is-sad' : '';
    const moodBadge = mood === 'happy' ? '🎉' : mood === 'sad' ? '🤔' : '💬';
    return (
      '<div class="customer-card' + moodCls + '">' +
        '<div class="avatar-wrap" style="background:' + f.badge + ';border-color:' + f.color + '">' +
          '<span class="avatar-emoji">' + f.emoji + '</span>' +
          '<span class="avatar-mood">' + moodBadge + '</span>' +
        '</div>' +
        '<div class="speech-wrap">' +
          '<div class="speech-head">' +
            '<span class="friend-name" style="color:' + f.color + '">' + esc(f.name) + '</span>' +
            '<div class="speech-tools">' +
              '<button type="button" class="mini-btn listen-btn" data-replay-order="1" aria-label="Listen again">🔊 Listen</button>' +
              '<button type="button" class="mini-btn hint-btn' + (showHint ? ' is-on' : '') + '" data-action="toggle-hint" aria-label="Chinese hint">💡</button>' +
            '</div>' +
          '</div>' +
          '<div class="speech-text">' + esc(order.say) + '</div>' +
          (showHint ? '<div class="cn-hint-pill">中文提示：' + esc(order.cnHint) + '</div>' : '') +
        '</div>' +
      '</div>'
    );
  }

  function renderFruitWorkspace(order) {
    const basketCount = order.basket.length;
    const basketItemsHtml = basketCount === 0
      ? '<div class="empty-note">Tap fruits below to put them in the basket!</div>'
      : order.basket.map(function (fid, idx) {
          const fr = Rules.FRUITS[fid];
          return (
            '<button type="button" class="basket-fruit" data-action="rm-fruit:' + idx + '" title="Tap to remove">' +
              '<span>' + fr.emoji + '</span>' +
            '</button>'
          );
        }).join('');

    const cratesHtml = order.crates.map(function (fid) {
      const fr = Rules.FRUITS[fid];
      const cnt = order.basket.filter(function (x) { return x === fid; }).length;
      return (
        '<button type="button" class="fruit-crate" data-action="add-fruit:' + fid + '" style="background:' + fr.bg + ';border-color:' + fr.border + '">' +
          '<span class="crate-emoji">' + fr.emoji + '</span>' +
          '<span class="crate-name">' + esc(fr.label) + '</span>' +
          '<span class="crate-badge">+' + (cnt > 0 ? ' (' + cnt + ')' : '1') + '</span>' +
        '</button>'
      );
    }).join('');

    return (
      '<div class="scene-box fruit-scene">' +
        '<div class="zone-head">' +
          '<span class="zone-title">🧺 Shopping Basket</span>' +
          '<span class="count-pill">' + basketCount + (basketCount > 0 && basketCount <= 10 ? ' · ' + numWord(basketCount) : '') + '</span>' +
        '</div>' +
        '<div class="basket-tray">' + basketItemsHtml + '</div>' +
        '<div class="crate-grid">' + cratesHtml + '</div>' +
      '</div>'
    );
  }

  function renderCoinWorkspace(order) {
    const total = Rules.sumTray(order.tray);
    const coinsHtml = order.tray.length === 0
      ? '<div class="empty-note">Tap coins below to pay the exact yuan!</div>'
      : order.tray.map(function (val, idx) {
          return (
            '<button type="button" class="tray-coin coin-v' + val + '" data-action="rm-coin:' + idx + '" title="Tap to return coin">' +
              '¥' + val +
            '</button>'
          );
        }).join('');

    const coinBtns = [
      { v: 1, en: 'one yuan' },
      { v: 2, en: 'two yuan' },
      { v: 5, en: 'five yuan' },
    ].map(function (c) {
      return (
        '<button type="button" class="coin-btn coin-v' + c.v + '" data-action="add-coin:' + c.v + '">' +
          '<span class="coin-face">¥' + c.v + '</span>' +
          '<span class="coin-en">' + c.en + '</span>' +
        '</button>'
      );
    }).join('');

    return (
      '<div class="scene-box coin-scene">' +
        '<div class="zone-head">' +
          '<span class="zone-title">🧾 Checkout · ' + esc(order.item) + '</span>' +
          '<span class="count-pill">¥' + total + (total > 0 && total <= 10 ? ' · ' + numWord(total) + ' yuan' : '') + '</span>' +
        '</div>' +
        '<div class="velvet-tray">' + coinsHtml + '</div>' +
        '<div class="coin-dock">' + coinBtns + '</div>' +
      '</div>'
    );
  }

  function renderCandlesWorkspace(order) {
    const count = order.candles.length;
    // 10 candle slots arranged cleanly across the cake top
    const slots = [
      { x: 58, y: 78 }, { x: 88, y: 72 }, { x: 118, y: 69 }, { x: 148, y: 68 }, { x: 178, y: 68 },
      { x: 208, y: 69 }, { x: 238, y: 72 }, { x: 268, y: 78 }, { x: 112, y: 90 }, { x: 214, y: 90 },
    ];
    const colors = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#ec4899', '#8b5cf6', '#f97316', '#06b6d4', '#e11d48', '#22c55e'];

    const candlesSvg = slots.map(function (pt, idx) {
      const lit = order.candles.indexOf(idx) >= 0;
      const c = colors[idx % colors.length];
      if (!lit) {
        return (
          '<g class="candle-slot" data-action="toggle-candle:' + idx + '" style="cursor:pointer">' +
            '<circle cx="' + pt.x + '" cy="' + pt.y + '" r="10" fill="rgba(255,255,255,0.55)" stroke="#f59e0b" stroke-dasharray="3 2" stroke-width="1.8"/>' +
            '<text x="' + pt.x + '" y="' + (pt.y + 4) + '" text-anchor="middle" font-size="11" font-weight="800" fill="#b45309">+</text>' +
          '</g>'
        );
      }
      return (
        '<g class="candle-lit" data-action="toggle-candle:' + idx + '" style="cursor:pointer">' +
          '<rect x="' + (pt.x - 5) + '" y="' + (pt.y - 34) + '" width="10" height="36" rx="4" fill="' + c + '" stroke="#fff" stroke-width="1.5"/>' +
          '<line x1="' + pt.x + '" y1="' + (pt.y - 34) + '" x2="' + pt.x + '" y2="' + (pt.y - 40) + '" stroke="#3f2b1d" stroke-width="2"/>' +
          '<ellipse class="flame" cx="' + pt.x + '" cy="' + (pt.y - 48) + '" rx="6" ry="9" fill="#fbbf24"/>' +
          '<ellipse class="flame-inner" cx="' + pt.x + '" cy="' + (pt.y - 46) + '" rx="3" ry="5" fill="#fffbeb"/>' +
        '</g>'
      );
    }).join('');

    return (
      '<div class="scene-box party-scene">' +
        '<div class="zone-head">' +
          '<span class="zone-title">🎂 Birthday Cake Candles</span>' +
          '<span class="count-pill">' + count + (count > 0 && count <= 10 ? ' · ' + numWord(count) : '') + '</span>' +
        '</div>' +
        '<div class="cake-stage">' +
          '<svg class="cake-svg" viewBox="0 0 326 200" role="img" aria-label="Birthday cake">' +
            '<ellipse cx="163" cy="176" rx="136" ry="18" fill="#e2e8f0"/>' +
            '<ellipse cx="163" cy="171" rx="126" ry="15" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>' +
            '<rect x="48" y="96" width="230" height="72" rx="16" fill="#fde68a" stroke="#d97706" stroke-width="2.5"/>' +
            '<path d="M48 112 Q68 128 88 112 Q108 128 128 112 Q148 128 168 112 Q188 128 208 112 Q228 128 248 112 Q263 124 278 112 L278 98 Q278 82 163 82 Q48 82 48 98 Z" fill="#f472b6" stroke="#db2777" stroke-width="2"/>' +
            '<ellipse cx="163" cy="86" rx="115" ry="26" fill="#fbcfe8" stroke="#ec4899" stroke-width="2"/>' +
            '<circle cx="88" cy="144" r="6" fill="#ef4444"/><circle cx="138" cy="146" r="6" fill="#3b82f6"/>' +
            '<circle cx="188" cy="146" r="6" fill="#10b981"/><circle cx="238" cy="144" r="6" fill="#f59e0b"/>' +
            candlesSvg +
          '</svg>' +
        '</div>' +
        '<div class="candle-controls">' +
          '<button type="button" class="ctrl-chip add" data-action="add-candle">🕯️ +1 Candle</button>' +
          '<button type="button" class="ctrl-chip sub" data-action="rm-candle">−1 Remove</button>' +
        '</div>' +
      '</div>'
    );
  }

  function renderCutWorkspace(order) {
    const total = order.totalSlices;
    const selected = Rules.countSelectedSlices(order.slices);
    const cx = 130, cy = 110, r = 86;

    const wedges = order.slices.map(function (on, idx) {
      const a0 = (-Math.PI / 2) + (idx * 2 * Math.PI / total);
      const a1 = (-Math.PI / 2) + ((idx + 1) * 2 * Math.PI / total);
      const mid = (a0 + a1) / 2;
      const dx = on ? Math.cos(mid) * 10 : 0;
      const dy = on ? Math.sin(mid) * 10 : 0;
      const x1 = cx + r * Math.cos(a0);
      const y1 = cy + r * Math.sin(a0);
      const x2 = cx + r * Math.cos(a1);
      const y2 = cy + r * Math.sin(a1);
      const lx = cx + r * 0.62 * Math.cos(mid);
      const ly = cy + r * 0.62 * Math.sin(mid);
      const d = 'M ' + cx + ' ' + cy + ' L ' + x1.toFixed(1) + ' ' + y1.toFixed(1) +
                ' A ' + r + ' ' + r + ' 0 0 1 ' + x2.toFixed(1) + ' ' + y2.toFixed(1) + ' Z';
      return (
        '<g class="cake-wedge' + (on ? ' is-picked' : '') + '" data-action="toggle-slice:' + idx + '" transform="translate(' + dx.toFixed(1) + ',' + dy.toFixed(1) + ')" style="cursor:pointer">' +
          '<path d="' + d + '" fill="' + (on ? '#fde047' : '#fbcfe8') + '" stroke="#db2777" stroke-width="2.5"/>' +
          '<circle cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" r="8" fill="' + (on ? '#ef4444' : '#f472b6') + '"/>' +
          (on ? '<text x="' + lx.toFixed(1) + '" y="' + (ly + 4).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="900" fill="#fff">✓</text>' : '') +
        '</g>'
      );
    }).join('');

    const dogHtml = order.dogCameo
      ? '<div class="dog-cameo"><span class="dog-ico">🐶</span><span class="dog-tag">Woof! No cake for dogs!</span></div>'
      : '';

    return (
      '<div class="scene-box party-scene">' +
        '<div class="zone-head">' +
          '<span class="zone-title">🍰 Tap Cake Pieces to Serve</span>' +
          '<span class="count-pill">' + selected + ' / ' + total + (selected > 0 ? ' · ' + numWord(selected) : '') + '</span>' +
        '</div>' +
        '<div class="cut-stage">' +
          '<svg class="cut-svg" viewBox="0 0 260 220" role="img" aria-label="Cake slices">' +
            '<circle cx="130" cy="110" r="98" fill="#ffffff" stroke="#e2e8f0" stroke-width="3"/>' +
            wedges +
          '</svg>' +
          dogHtml +
        '</div>' +
      '</div>'
    );
  }

  function renderWorkspace(order) {
    if (order.kind === 'fruit') return renderFruitWorkspace(order);
    if (order.kind === 'coin') return renderCoinWorkspace(order);
    if (order.kind === 'candles') return renderCandlesWorkspace(order);
    return renderCutWorkspace(order);
  }

  global.Unit6Scene = {
    renderCustomer: renderCustomer,
    renderWorkspace: renderWorkspace,
  };
})(window);
