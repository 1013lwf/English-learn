// Unit 6: Number Shop & Birthday Party — Pure Rules Engine for Game-Anything Kernel (window.GAKernel)
(function (global) {
  const STORAGE_KEY = 'ga-unit6-numbers-save-v1';

  const FRIENDS = [
    { id: 'sarah', name: 'Sarah', emoji: '👧', color: '#f97316', shirt: '#fb923c', badge: '#ffedd5' },
    { id: 'sam', name: 'Sam', emoji: '👦', color: '#0284c7', shirt: '#38bdf8', badge: '#e0f2fe' },
    { id: 'binbin', name: 'Wu Binbin', emoji: '🧑‍🎓', color: '#16a34a', shirt: '#4ade80', badge: '#dcfce7' },
    { id: 'chenjie', name: 'Chen Jie', emoji: '👧🏻', color: '#ec4899', shirt: '#f472b6', badge: '#fce7f3' },
    { id: 'zip', name: 'Zip', emoji: '🐿️', color: '#d97706', shirt: '#fbbf24', badge: '#fef3c7' },
    { id: 'zoom', name: 'Zoom', emoji: '🐻', color: '#8b5cf6', shirt: '#a78bfa', badge: '#ede9fe' },
  ];

  const FRUITS = {
    apple:  { id: 'apple',  singular: 'apple',  plural: 'apples',  emoji: '🍎', bg: '#fee2e2', border: '#f87171', label: 'Apples' },
    banana: { id: 'banana', singular: 'banana', plural: 'bananas', emoji: '🍌', bg: '#fef9c3', border: '#facc15', label: 'Bananas' },
    orange: { id: 'orange', singular: 'orange', plural: 'oranges', emoji: '🍊', bg: '#ffedd5', border: '#fb923c', label: 'Oranges' },
    grape:  { id: 'grape',  singular: 'grape',  plural: 'grapes',  emoji: '🍇', bg: '#f3e8ff', border: '#c084fc', label: 'Grapes' },
    pear:   { id: 'pear',   singular: 'pear',   plural: 'pears',   emoji: '🍐', bg: '#dcfce7', border: '#4ade80', label: 'Pears' },
  };

  const NUM_WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

  const SHIFT_META = {
    1: {
      id: 1,
      title: 'Stage 1 · Fruit Shop',
      short: 'Fruit Shop',
      tag: "Let's go to the shop!",
      subtitle: 'Tap fruits into the basket & count 1–10 aloud in English.',
      cnSubtitle: '点水果装进购物篮，边装边听英文数数 1–10',
      icon: '🍎',
      goalCount: 5,
      endless: false,
    },
    2: {
      id: 2,
      title: 'Stage 2 · Coin Checkout',
      short: 'Coin Checkout',
      tag: "That's ... yuan, please!",
      subtitle: 'Tap ¥1, ¥2 & ¥5 coins onto the tray to pay the exact price.',
      cnSubtitle: '用 1元、2元、5元硬币凑出准确的英文价格',
      icon: '🪙',
      goalCount: 5,
      endless: false,
    },
    3: {
      id: 3,
      title: 'Stage 3 · Birthday Party',
      short: 'Birthday Party',
      tag: 'Happy birthday!',
      subtitle: 'Place birthday candles for ages 3–10 & cut cake slices!',
      cnSubtitle: '根据年龄插蜡烛、切蛋糕块（还有可爱小狗彩蛋！）',
      icon: '🎂',
      goalCount: 5,
      endless: false,
    },
    4: {
      id: 4,
      title: 'Endless Party Rush',
      short: 'Endless Rush',
      tag: 'All Unit 6 Skills!',
      subtitle: 'Mix Fruit Shop, Coin Checkout & Birthday Party. 3 hearts!',
      cnSubtitle: '三大场景随机混合挑战，3 颗心连击冲高分',
      icon: '🌟',
      goalCount: 999,
      endless: true,
    },
  };

  const FRUIT_ORDERS = [
    { kind: 'fruit', items: { apple: 2 }, audioKey: 's1_2_apples', say: 'How many apples? Two apples, please!', cnHint: '把 2 个苹果 (two apples) 放进篮子。' },
    { kind: 'fruit', items: { banana: 3 }, audioKey: 's1_3_bananas', say: 'How many bananas? Three bananas, please!', cnHint: '把 3 根香蕉 (three bananas) 放进篮子。' },
    { kind: 'fruit', items: { orange: 4 }, audioKey: 's1_4_oranges', say: 'Four oranges, please!', cnHint: '把 4 个橙子 (four oranges) 放进篮子。' },
    { kind: 'fruit', items: { apple: 5 }, audioKey: 's1_5_apples', say: 'Five apples, please!', cnHint: '把 5 个苹果 (five apples) 放进篮子。' },
    { kind: 'fruit', items: { grape: 6 }, audioKey: 's1_6_grapes', say: 'Six bunches of grapes, please!', cnHint: '把 6 串葡萄 (six grapes) 放进篮子。' },
    { kind: 'fruit', items: { pear: 7 }, audioKey: 's1_7_pears', say: 'Seven pears, please!', cnHint: '把 7 个梨 (seven pears) 放进篮子。' },
    { kind: 'fruit', items: { banana: 8 }, audioKey: 's1_8_bananas', say: 'Eight bananas, please!', cnHint: '把 8 根香蕉 (eight bananas) 放进篮子。' },
    { kind: 'fruit', items: { orange: 9 }, audioKey: 's1_9_oranges', say: 'Nine oranges, please!', cnHint: '把 9 个橙子 (nine oranges) 放进篮子。' },
    { kind: 'fruit', items: { apple: 10 }, audioKey: 's1_10_apples', say: "Ten apples, please! Let's go to the shop!", cnHint: '把 10 个苹果 (ten apples) 放进篮子。' },
    { kind: 'fruit', items: { apple: 2, banana: 3 }, audioKey: 's1_2a_3b', say: 'Two apples and three bananas, please!', cnHint: '放入 2 个苹果 + 3 根香蕉。' },
    { kind: 'fruit', items: { apple: 3, orange: 2 }, audioKey: 's1_3a_2o', say: 'Three apples and two oranges, please!', cnHint: '放入 3 个苹果 + 2 个橙子。' },
    { kind: 'fruit', items: { banana: 4, pear: 2 }, audioKey: 's1_4b_2p', say: 'Four bananas and two pears, please!', cnHint: '放入 4 根香蕉 + 2 个梨。' },
  ];

  const COIN_ORDERS = [
    { kind: 'coin', target: 3, item: '🪀 Yo-yo', audioKey: 's2_3_yuan', say: "That's three yuan, please.", cnHint: '在托盘里放入总共 3 元 (three yuan) 硬币。' },
    { kind: 'coin', target: 4, item: '🍎 Apple Bag', audioKey: 's2_4_yuan', say: "That's four yuan, please.", cnHint: '在托盘里放入总共 4 元 (four yuan) 硬币。' },
    { kind: 'coin', target: 5, item: '📦 Toy Box', audioKey: 's2_5_yuan', say: "That's five yuan, please.", cnHint: '在托盘里放入总共 5 元 (five yuan) 硬币。' },
    { kind: 'coin', target: 6, item: '🍌 Fruit Basket', audioKey: 's2_6_yuan', say: "I have six yuan. That's six yuan, please.", cnHint: '凑出 6 元 (six yuan)，比如 5元 + 1元。' },
    { kind: 'coin', target: 7, item: '🚐 Toy Van', audioKey: 's2_7_yuan', say: "That's seven yuan, please.", cnHint: '凑出 7 元 (seven yuan)，比如 5元 + 2元。' },
    { kind: 'coin', target: 8, item: '🧁 Cupcake Box', audioKey: 's2_8_yuan', say: "That's eight yuan, please.", cnHint: '凑出 8 元 (eight yuan)，比如 5元 + 2元 + 1元。' },
    { kind: 'coin', target: 9, item: '🎨 Paint Set', audioKey: 's2_9_yuan', say: "That's nine yuan, please.", cnHint: '凑出 9 元 (nine yuan)，比如 5元 + 2元 + 2元。' },
    { kind: 'coin', target: 10, item: '🎂 Birthday Cake', audioKey: 's2_10_yuan', say: "I have ten yuan. That's ten yuan, please.", cnHint: '凑出 10 元 (ten yuan)，比如 5元 + 5元。' },
  ];

  const PARTY_ORDERS = [
    { kind: 'candles', target: 3, audioKey: 's3_age_3', say: "How old are you? I'm three years old!", cnHint: '在蛋糕上插 3 根蜡烛 (three years old)。' },
    { kind: 'candles', target: 4, audioKey: 's3_age_4', say: "How old are you? I'm four years old!", cnHint: '在蛋糕上插 4 根蜡烛 (four years old)。' },
    { kind: 'candles', target: 5, audioKey: 's3_age_5', say: "How old are you? I'm five years old! Me too!", cnHint: '在蛋糕上插 5 根蜡烛 (five years old)。' },
    { kind: 'candles', target: 6, audioKey: 's3_age_6', say: "Happy birthday! I'm six years old!", cnHint: '在蛋糕上插 6 根蜡烛 (six years old)。' },
    { kind: 'candles', target: 7, audioKey: 's3_age_7', say: "It's seven o'clock! I'm seven years old!", cnHint: '在蛋糕上插 7 根蜡烛 (seven years old)。' },
    { kind: 'candles', target: 8, audioKey: 's3_age_8', say: "Happy birthday! I'm eight years old!", cnHint: '在蛋糕上插 8 根蜡烛 (eight years old)。' },
    { kind: 'candles', target: 9, audioKey: 's3_age_9', say: "How old are you? I'm nine years old!", cnHint: '在蛋糕上插 9 根蜡烛 (nine years old)。' },
    { kind: 'candles', target: 10, audioKey: 's3_age_10', say: "Happy birthday! I'm ten years old!", cnHint: '在蛋糕上插 10 根蜡烛 (ten years old)。' },
    { kind: 'cut', target: 2, totalSlices: 4, dogCameo: false, audioKey: 's3_cut_2', say: "Let's cut the cake! Two pieces, please!", cnHint: '点选蛋糕切出 2 块 (two pieces)。' },
    { kind: 'cut', target: 4, totalSlices: 6, dogCameo: false, audioKey: 's3_cut_4', say: 'Four pieces of cake, please!', cnHint: '点选蛋糕切出 4 块 (four pieces)。' },
    { kind: 'cut', target: 5, totalSlices: 6, dogCameo: true, audioKey: 's3_cut_5', say: 'Five pieces of cake, please! One more cut for the dog!', cnHint: '选 5 块蛋糕！小狗不能吃蛋糕哦 (Dogs don\'t eat cake!)。' },
    { kind: 'cut', target: 6, totalSlices: 8, dogCameo: true, audioKey: 's3_cut_6', say: 'Six pieces of cake, please!', cnHint: '选 6 块蛋糕 (six pieces)。' },
  ];

  function loadProgress() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          stars: parsed.stars || { 1: 0, 2: 0, 3: 0 },
          endlessBest: parsed.endlessBest || 0,
        };
      }
    } catch (_) {}
    return { stars: { 1: 0, 2: 0, 3: 0 }, endlessBest: 0 };
  }

  function saveProgress(S) {
    try {
      if (!global.localStorage) return;
      const cur = loadProgress();
      if (S.endless) {
        if (S.score > cur.endlessBest) cur.endlessBest = S.score;
      } else if (S.served >= S.goal) {
        const stars = S.mistakes === 0 ? 3 : S.mistakes <= 2 ? 2 : 1;
        cur.stars[S.shiftId] = Math.max(cur.stars[S.shiftId] || 0, stars);
      }
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(cur));
    } catch (_) {}
  }

  function buildOrder(shiftId, index, tools) {
    const friend = FRIENDS[(index + tools.int(0, FRIENDS.length - 1)) % FRIENDS.length];
    let spec;
    if (shiftId === 1) {
      // First 3 single-fruit, last 2 can include combo
      const pool = index < 3 ? FRUIT_ORDERS.slice(0, 9) : FRUIT_ORDERS;
      spec = pool[(index * 2 + tools.int(0, pool.length - 1)) % pool.length];
    } else if (shiftId === 2) {
      spec = COIN_ORDERS[(index + tools.int(0, COIN_ORDERS.length - 1)) % COIN_ORDERS.length];
    } else if (shiftId === 3) {
      // Mix candles and cake cutting (at least 2 cut orders in 5)
      const isCut = index === 2 || index === 4;
      const pool = isCut ? PARTY_ORDERS.filter(function (o) { return o.kind === 'cut'; }) : PARTY_ORDERS.filter(function (o) { return o.kind === 'candles'; });
      spec = pool[tools.int(0, pool.length - 1)];
    } else {
      // Endless: rotate all three modes
      const modePick = tools.int(0, 2);
      const pool = modePick === 0 ? FRUIT_ORDERS : modePick === 1 ? COIN_ORDERS : PARTY_ORDERS;
      spec = pool[tools.int(0, pool.length - 1)];
    }

    if (spec.kind === 'fruit') {
      const targetKeys = Object.keys(spec.items);
      // Offer 3 crates: all requested fruits + extra distractor(s)
      const allKeys = Object.keys(FRUITS);
      const crates = targetKeys.slice();
      for (let i = 0; i < allKeys.length && crates.length < 3; i++) {
        if (crates.indexOf(allKeys[i]) === -1) crates.push(allKeys[i]);
      }
      return {
        kind: 'fruit',
        friend: friend,
        items: Object.assign({}, spec.items),
        crates: crates,
        basket: [], // array of fruit ids
        audioKey: spec.audioKey,
        say: spec.say,
        cnHint: spec.cnHint,
      };
    }

    if (spec.kind === 'coin') {
      return {
        kind: 'coin',
        friend: friend,
        target: spec.target,
        item: spec.item,
        tray: [], // array of coin values: 1 | 2 | 5
        audioKey: spec.audioKey,
        say: spec.say,
        cnHint: spec.cnHint,
      };
    }

    if (spec.kind === 'candles') {
      return {
        kind: 'candles',
        friend: friend,
        target: spec.target,
        candles: [], // array of slot indices 0..9 that are lit
        audioKey: spec.audioKey,
        say: spec.say,
        cnHint: spec.cnHint,
      };
    }

    // cut
    const slices = [];
    for (let i = 0; i < spec.totalSlices; i++) slices.push(false);
    return {
      kind: 'cut',
      friend: friend,
      target: spec.target,
      totalSlices: spec.totalSlices,
      dogCameo: !!spec.dogCameo,
      slices: slices,
      audioKey: spec.audioKey,
      say: spec.say,
      cnHint: spec.cnHint,
    };
  }

  function sumTray(tray) {
    let s = 0;
    for (let i = 0; i < tray.length; i++) s += tray[i];
    return s;
  }

  function countBasket(basket) {
    const counts = {};
    for (let i = 0; i < basket.length; i++) {
      counts[basket[i]] = (counts[basket[i]] || 0) + 1;
    }
    return counts;
  }

  function countSelectedSlices(slices) {
    let c = 0;
    for (let i = 0; i < slices.length; i++) if (slices[i]) c++;
    return c;
  }

  function evaluateOrder(order) {
    if (order.kind === 'fruit') {
      const got = countBasket(order.basket);
      const wantKeys = Object.keys(order.items);
      const gotKeys = Object.keys(got);
      let ok = true;
      for (let i = 0; i < wantKeys.length; i++) {
        const k = wantKeys[i];
        if ((got[k] || 0) !== order.items[k]) ok = false;
      }
      for (let i = 0; i < gotKeys.length; i++) {
        const k = gotKeys[i];
        if (!order.items[k] && got[k] > 0) ok = false;
      }
      if (ok) {
        return { ok: true, praise: 'Here you are! Thank you!', audioKey: 'ok_here' };
      }
      const parts = wantKeys.map(function (k) {
        const f = FRUITS[k];
        const n = order.items[k];
        return n + ' ' + (n === 1 ? f.singular : f.plural);
      });
      return {
        ok: false,
        hint: 'Check the basket! We need ' + parts.join(' and ') + '.',
        audioKey: 'try_again',
      };
    }

    if (order.kind === 'coin') {
      const total = sumTray(order.tray);
      if (total === order.target) {
        return {
          ok: true,
          praise: "Here you are! That's " + NUM_WORDS[order.target] + ' yuan!',
          audioKey: 'ok_here',
        };
      }
      return {
        ok: false,
        hint: 'Tray has ¥' + total + '. Try to make ¥' + order.target + ' (' + NUM_WORDS[order.target] + ' yuan)!',
        audioKey: 'try_again',
      };
    }

    if (order.kind === 'candles') {
      const n = order.candles.length;
      if (n === order.target) {
        return {
          ok: true,
          praise: 'Happy birthday! ' + order.target + ' candles — ' + NUM_WORDS[order.target] + ' years old!',
          audioKey: 'ok_birthday',
        };
      }
      return {
        ok: false,
        hint: 'You put ' + n + (n === 1 ? ' candle' : ' candles') + '. We need ' + order.target + ' (' + NUM_WORDS[order.target] + ')!',
        audioKey: 'try_again',
      };
    }

    if (order.kind === 'cut') {
      const n = countSelectedSlices(order.slices);
      if (n === order.target) {
        return {
          ok: true,
          praise: order.dogCameo
            ? "Ha ha! Dogs don't eat cake! " + order.target + ' pieces served!'
            : 'Great! ' + order.target + ' pieces of cake served!',
          audioKey: order.dogCameo ? 'ok_dog' : 'ok_great',
        };
      }
      return {
        ok: false,
        hint: 'You picked ' + n + ' pieces. Tap ' + order.target + ' (' + NUM_WORDS[order.target] + ') pieces!',
        audioKey: 'try_again',
      };
    }

    return { ok: false, hint: 'Try again!', audioKey: 'try_again' };
  }

  const def = {
    init: function (seed, tools) {
      const shiftId = 1;
      const meta = SHIFT_META[shiftId];
      return {
        shiftId: shiftId,
        goal: meta.goalCount,
        endless: meta.endless,
        served: 0,
        score: 0,
        combo: 0,
        bestCombo: 0,
        mistakes: 0,
        hearts: 3,
        maxHearts: 3,
        orderIndex: 0,
        order: buildOrder(shiftId, 0, tools),
        feedback: null,
        lastEvent: null,
        showHint: false,
      };
    },

    status: function (S) {
      if (S.endless) return S.hearts <= 0 ? 'lost' : 'playing';
      return S.served >= S.goal ? 'won' : 'playing';
    },

    progress: function (S) {
      if (S.endless) return Math.min(1, S.served / 12);
      return S.goal > 0 ? S.served / S.goal : 0;
    },

    phase: function (S) {
      return 'shift-' + S.shiftId + '-' + (S.order ? S.order.kind : 'none');
    },

    actions: function (S) {
      const acts = [
        { id: 'start:1', kind: 'start', shiftId: 1 },
        { id: 'start:2', kind: 'start', shiftId: 2 },
        { id: 'start:3', kind: 'start', shiftId: 3 },
        { id: 'start:4', kind: 'start', shiftId: 4 },
        { id: 'clear', kind: 'clear' },
        { id: 'serve', kind: 'serve' },
        { id: 'toggle-hint', kind: 'toggle-hint' },
      ];
      const o = S.order;
      if (!o) return acts;

      if (o.kind === 'fruit') {
        o.crates.forEach(function (fid) {
          acts.push({ id: 'add-fruit:' + fid, kind: 'add-fruit', fruitId: fid });
        });
        for (let i = 0; i < o.basket.length; i++) {
          acts.push({ id: 'rm-fruit:' + i, kind: 'rm-fruit', index: i });
        }
      } else if (o.kind === 'coin') {
        [1, 2, 5].forEach(function (v) {
          acts.push({ id: 'add-coin:' + v, kind: 'add-coin', value: v });
        });
        for (let i = 0; i < o.tray.length; i++) {
          acts.push({ id: 'rm-coin:' + i, kind: 'rm-coin', index: i });
        }
      } else if (o.kind === 'candles') {
        for (let i = 0; i < 10; i++) {
          acts.push({ id: 'toggle-candle:' + i, kind: 'toggle-candle', slot: i });
        }
        acts.push({ id: 'add-candle', kind: 'add-candle' });
        acts.push({ id: 'rm-candle', kind: 'rm-candle' });
      } else if (o.kind === 'cut') {
        for (let i = 0; i < o.totalSlices; i++) {
          acts.push({ id: 'toggle-slice:' + i, kind: 'toggle-slice', index: i });
        }
      }
      return acts;
    },

    tags: function (S, act) {
      return [act.kind];
    },

    apply: function (S, act, tools) {
      S.lastEvent = null;

      if (act.kind === 'start') {
        const meta = SHIFT_META[act.shiftId] || SHIFT_META[1];
        S.shiftId = meta.id;
        S.goal = meta.goalCount;
        S.endless = meta.endless;
        S.served = 0;
        S.score = 0;
        S.combo = 0;
        S.bestCombo = 0;
        S.mistakes = 0;
        S.hearts = 3;
        S.orderIndex = 0;
        S.order = buildOrder(meta.id, 0, tools);
        S.feedback = null;
        S.showHint = false;
        S.lastEvent = { type: 'started', shiftId: meta.id, audioKey: S.order.audioKey, say: S.order.say };
        return;
      }

      if (act.kind === 'toggle-hint') {
        S.showHint = !S.showHint;
        S.lastEvent = { type: 'hint', on: S.showHint };
        return;
      }

      const o = S.order;
      if (!o) return;

      if (act.kind === 'clear') {
        if (o.kind === 'fruit') o.basket = [];
        else if (o.kind === 'coin') o.tray = [];
        else if (o.kind === 'candles') o.candles = [];
        else if (o.kind === 'cut') o.slices = o.slices.map(function () { return false; });
        S.feedback = null;
        S.lastEvent = { type: 'cleared' };
        return;
      }

      if (act.kind === 'add-fruit' && o.kind === 'fruit') {
        if (o.basket.length < 12) {
          o.basket.push(act.fruitId);
          S.feedback = null;
          S.lastEvent = { type: 'fruit-add', fruitId: act.fruitId, count: o.basket.length };
        }
        return;
      }

      if (act.kind === 'rm-fruit' && o.kind === 'fruit') {
        if (act.index >= 0 && act.index < o.basket.length) {
          o.basket.splice(act.index, 1);
          S.feedback = null;
          S.lastEvent = { type: 'fruit-rm', count: o.basket.length };
        }
        return;
      }

      if (act.kind === 'add-coin' && o.kind === 'coin') {
        if (o.tray.length < 10 && sumTray(o.tray) + act.value <= 20) {
          o.tray.push(act.value);
          S.feedback = null;
          S.lastEvent = { type: 'coin-add', value: act.value, total: sumTray(o.tray) };
        }
        return;
      }

      if (act.kind === 'rm-coin' && o.kind === 'coin') {
        if (act.index >= 0 && act.index < o.tray.length) {
          o.tray.splice(act.index, 1);
          S.feedback = null;
          S.lastEvent = { type: 'coin-rm', total: sumTray(o.tray) };
        }
        return;
      }

      if (act.kind === 'toggle-candle' && o.kind === 'candles') {
        const pos = o.candles.indexOf(act.slot);
        if (pos >= 0) {
          o.candles.splice(pos, 1);
          S.lastEvent = { type: 'candle-rm', count: o.candles.length };
        } else {
          o.candles.push(act.slot);
          S.lastEvent = { type: 'candle-add', count: o.candles.length };
        }
        S.feedback = null;
        return;
      }

      if (act.kind === 'add-candle' && o.kind === 'candles') {
        for (let i = 0; i < 10; i++) {
          if (o.candles.indexOf(i) === -1) {
            o.candles.push(i);
            S.feedback = null;
            S.lastEvent = { type: 'candle-add', count: o.candles.length };
            return;
          }
        }
        return;
      }

      if (act.kind === 'rm-candle' && o.kind === 'candles') {
        if (o.candles.length > 0) {
          o.candles.pop();
          S.feedback = null;
          S.lastEvent = { type: 'candle-rm', count: o.candles.length };
        }
        return;
      }

      if (act.kind === 'toggle-slice' && o.kind === 'cut') {
        if (act.index >= 0 && act.index < o.slices.length) {
          o.slices[act.index] = !o.slices[act.index];
          S.feedback = null;
          const cnt = countSelectedSlices(o.slices);
          S.lastEvent = { type: o.slices[act.index] ? 'slice-on' : 'slice-off', count: cnt };
        }
        return;
      }

      if (act.kind === 'serve') {
        const res = evaluateOrder(o);
        if (res.ok) {
          S.served += 1;
          S.combo += 1;
          if (S.combo > S.bestCombo) S.bestCombo = S.combo;
          const bonus = Math.min(50, (S.combo - 1) * 15);
          S.score += 100 + bonus;
          S.feedback = { ok: true, text: res.praise };
          S.showHint = false;
          const finished = !S.endless && S.served >= S.goal;
          if (finished) {
            saveProgress(S);
            S.lastEvent = { type: 'won', praise: res.praise, audioKey: 'stage_clear' };
          } else {
            S.orderIndex += 1;
            S.order = buildOrder(S.shiftId, S.orderIndex, tools);
            saveProgress(S);
            S.lastEvent = {
              type: 'served',
              praise: res.praise,
              audioKey: res.audioKey,
              nextAudioKey: S.order.audioKey,
              nextSay: S.order.say,
            };
          }
        } else {
          S.mistakes += 1;
          S.combo = 0;
          if (S.endless) S.hearts = Math.max(0, S.hearts - 1);
          S.feedback = { ok: false, text: res.hint };
          const lost = S.endless && S.hearts <= 0;
          if (lost) saveProgress(S);
          S.lastEvent = { type: lost ? 'lost' : 'wrong', hint: res.hint, audioKey: res.audioKey };
        }
      }
    },
  };

  global.Unit6NumberRules = {
    FRIENDS: FRIENDS,
    FRUITS: FRUITS,
    NUM_WORDS: NUM_WORDS,
    SHIFT_META: SHIFT_META,
    loadProgress: loadProgress,
    sumTray: sumTray,
    countBasket: countBasket,
    countSelectedSlices: countSelectedSlices,
    def: def,
  };
})(window);
