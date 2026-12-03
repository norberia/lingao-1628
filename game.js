(function (root) {
  'use strict';

  const DATA = root.LINGAO_DATA || (typeof require === 'function' ? require('./data.js').LINGAO_DATA : null);
  if (!DATA) {
    throw new Error('LINGAO_DATA is missing. Load data.js before game.js.');
  }

  const SAVE_KEY = 'lingao1628_save_v1';
  const AI_CFG_KEY = 'lingao1628_ai_cfg_v1';
  const SOUND_KEY = 'lingao1628_sound_v1';

  const BUILDING_MAP = Object.fromEntries(DATA.BUILDINGS.map((b) => [b.id, b]));
  const SECTOR_MAP = Object.fromEntries(DATA.SECTORS.map((s) => [s.id, s]));

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function createInitialState() {
    return {
      month: 1,
      pop: 32,
      workers: {
        farm: 14,
        mining: 8,
        industry: 4,
        hygiene: 4,
        defense: 2
      },
      food: 130,
      mat: 85,
      ind: 20,
      legacy: 100,
      morale: 65,
      senate: 70,
      defenseBonus: 0,
      built: [],
      weather: 'clear',
      usedActions: [],
      recentEvents: [],
      famineStreak: 0,
      plagueStreak: 0,
      pendingDispatch: null,
      pendingNextWeather: null,
      endlessMode: false,
      ended: null,
      news: [
        { month: 1, text: '【开基宣言】五百元老登陆百仞滩，执委会正式成立，首月调配表已下发！' }
      ]
    };
  }

  function getCalendar(month) {
    const offset = 8 + (month - 1); // 月份1对应1628年9月（index 8）
    const year = 1628 + Math.floor(offset / 12);
    const calMonth = (offset % 12) + 1;
    const chongzhen = year - 1627;
    const cnNums = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
    const chongzhenStr = chongzhen === 1 ? '崇祯元年' : `崇祯${cnNums[chongzhen] || chongzhen}年`;
    const calMonthStr = `${cnNums[calMonth]}月`;

    let seasonIdx = 0; // 春
    if (calMonth >= 3 && calMonth <= 5) seasonIdx = 0;
    else if (calMonth >= 6 && calMonth <= 8) seasonIdx = 1;
    else if (calMonth >= 9 && calMonth <= 11) seasonIdx = 2;
    else seasonIdx = 3;

    return {
      year,
      calMonth,
      label: `${chongzhenStr}${calMonthStr}`,
      season: DATA.SEASONS[seasonIdx]
    };
  }

  function rollWeather(seasonId, rng) {
    const rand = typeof rng === 'function' ? rng() : Math.random();
    if (seasonId === 'summer' || seasonId === 'autumn') {
      if (rand < 0.25) return 'clear';
      if (rand < 0.52) return 'cloudy';
      if (rand < 0.72) return 'wind';
      if (rand < 0.90) return 'rain';
      return 'storm';
    }
    if (rand < 0.45) return 'clear';
    if (rand < 0.78) return 'cloudy';
    if (rand < 0.92) return 'wind';
    return 'rain';
  }

  function getAssignedPop(state) {
    return Object.values(state.workers).reduce((sum, n) => sum + (Number(n) || 0), 0);
  }

  function computeProjection(state) {
    const builtSet = new Set(state.built);
    const hasClinic = builtSet.has('clinic');
    const hasDock = builtSet.has('dock');
    const hasFarm = builtSet.has('farm');
    const hasWall = builtSet.has('wall');
    const hasAcid = builtSet.has('acid');
    const hasSchool = builtSet.has('school');
    const hasLathe = builtSet.has('lathe');
    const hasFort = builtSet.has('fort');
    const hasSteam = builtSet.has('steam');
    const hasArsenal = builtSet.has('arsenal');

    let eff = 1.0;
    if (state.morale >= 75) eff += 0.1;
    else if (state.morale < 35) eff -= 0.2;

    if (state.senate >= 75) eff += 0.1;
    else if (state.senate < 35) eff -= 0.15;

    if (hasSchool) eff += 0.15;
    eff = clamp(Number(eff.toFixed(2)), 0.65, 1.45);

    const weatherObj = DATA.WEATHER_TYPES[state.weather] || DATA.WEATHER_TYPES.clear;
    const cal = getCalendar(state.month);

    const foodPerWorker = 3 + (hasFarm ? 1 : 0);
    const foodProd = Math.round(state.workers.farm * foodPerWorker * weatherObj.farmMult * eff);
    const foodUpkeep = state.pop + 15;
    const foodNet = foodProd - foodUpkeep;

    const matProd = Math.round(
      state.workers.mining * 2.5 * (hasDock ? 1.25 : 1) * (hasSteam ? 1.35 : 1) * eff
    );
    const matPool = state.mat + matProd;
    const activeIndWorkers = Math.min(state.workers.industry, Math.max(0, matPool));
    const matConsumed = activeIndWorkers;
    const matNet = matProd - matConsumed;

    const indProd = Math.round(
      activeIndWorkers * 2 * (hasAcid ? 1.3 : 1) * (hasSteam ? 1.35 : 1) * eff
    );
    const indNet = indProd;

    const sanitationCap = 35 + state.workers.hygiene * 6 + (hasClinic ? 45 : 0);
    const sanitationOk = state.pop <= sanitationCap;

    const legacyReduction = (hasAcid ? 1 : 0) + (hasLathe ? 1 : 0) + (hasSteam ? 2 : 0);
    const legacyDrain = Math.max(0, 4 - legacyReduction);
    const legacyTierDone = (hasAcid ? 1 : 0) + (hasLathe ? 1 : 0) + (hasSteam ? 1 : 0);

    const moralePassive =
      (sanitationOk && state.workers.hygiene >= 3 ? 1 : 0) +
      (hasSchool ? 1 : 0) +
      (!sanitationOk ? -4 : 0);

    const defense = Math.max(
      0,
      10 +
        (hasWall ? 25 : 0) +
        (hasFort ? 35 : 0) +
        (hasArsenal ? 50 : 0) +
        state.workers.defense * (hasArsenal ? 4 : 2) +
        (state.defenseBonus || 0)
    );

    const projectedFoodAfter = state.food + foodNet;
    let popNet = 0;
    if (projectedFoodAfter > 0 && state.morale >= 50) {
      popNet = hasClinic ? 4 : 2;
    } else if (projectedFoodAfter < 0) {
      popNet = -4;
    }

    const assignedPop = getAssignedPop(state);
    const idlePop = Math.max(0, state.pop - assignedPop);

    return {
      cal,
      weatherObj,
      eff,
      assignedPop,
      idlePop,
      foodProd,
      foodUpkeep,
      foodNet,
      matProd,
      matConsumed,
      matNet,
      activeIndWorkers,
      indProd,
      indNet,
      sanitationCap,
      sanitationOk,
      legacyDrain,
      legacyTierDone,
      moralePassive,
      defense,
      popNet
    };
  }

  function canAffordBuilding(state, building) {
    if (state.built.includes(building.id)) return { ok: false, reason: '已竣工' };
    if (building.prereq && !state.built.includes(building.prereq)) {
      const preName = BUILDING_MAP[building.prereq]?.name || building.prereq;
      return { ok: false, reason: `需先建成「${preName}」` };
    }
    const lacking = [];
    for (const [res, amt] of Object.entries(building.cost)) {
      if ((state[res] || 0) < amt) {
        const names = { food: '粮食', mat: '煤铁', ind: '工业' };
        lacking.push(`${names[res] || res}不足`);
      }
    }
    if (lacking.length > 0) {
      return { ok: false, reason: lacking.join('、') };
    }
    return { ok: true, reason: '' };
  }

  function applyBuilding(state, buildingId) {
    const b = BUILDING_MAP[buildingId];
    if (!b) return { ok: false, message: '未找到建筑配置' };
    const check = canAffordBuilding(state, b);
    if (!check.ok) return { ok: false, message: check.reason };

    for (const [res, amt] of Object.entries(b.cost)) {
      state[res] -= amt;
    }
    state.built.push(b.id);
    if (b.legacyReduction > 0) {
      state.senate = clamp(state.senate + 6, 0, 100);
    }
    state.news.unshift({
      month: state.month,
      text: `【基建竣工】「${b.name}」正式剪彩投产！${b.effect}`
    });
    if (state.news.length > 16) state.news.length = 16;
    return { ok: true, message: `已建成「${b.name}」` };
  }

  function normalizeWorkers(state) {
    const order = ['defense', 'industry', 'hygiene', 'mining', 'farm'];
    let assigned = getAssignedPop(state);
    if (assigned <= state.pop) return;
    let excess = assigned - state.pop;
    for (const sec of order) {
      if (excess <= 0) break;
      const cur = state.workers[sec] || 0;
      const take = Math.min(cur, excess);
      state.workers[sec] = cur - take;
      excess -= take;
    }
  }

  function adjustWorker(state, sectorId, delta) {
    if (!SECTOR_MAP[sectorId]) return false;
    const cur = state.workers[sectorId] || 0;
    const idle = Math.max(0, state.pop - getAssignedPop(state));
    if (delta > 0) {
      const add = Math.min(delta, idle);
      if (add <= 0) return false;
      state.workers[sectorId] = cur + add;
      return true;
    }
    if (delta < 0) {
      const sub = Math.min(-delta, cur);
      if (sub <= 0) return false;
      state.workers[sectorId] = cur - sub;
      return true;
    }
    return false;
  }

  function canRunExecAction(state, actionId) {
    if (state.usedActions.includes(actionId)) {
      return { ok: false, reason: '本月已执行过该指令' };
    }
    if (actionId === 'recruit') {
      if (state.food < 20) return { ok: false, reason: '粮食不足 20' };
      return { ok: true, reason: '' };
    }
    if (actionId === 'feast') {
      if (state.food < 25) return { ok: false, reason: '粮食不足 25' };
      if (state.legacy < 4) return { ok: false, reason: '旧时空库存不足 4' };
      return { ok: true, reason: '' };
    }
    if (actionId === 'trade') {
      if (!state.built.includes('dock')) return { ok: false, reason: '需先建成博铺港木质码头' };
      if (state.ind < 15) return { ok: false, reason: '工业产值不足 15' };
      return { ok: true, reason: '' };
    }
    return { ok: false, reason: '未知指令' };
  }

  function applyExecAction(state, actionId) {
    const check = canRunExecAction(state, actionId);
    if (!check.ok) return { ok: false, message: check.reason };

    state.usedActions.push(actionId);
    if (actionId === 'recruit') {
      state.food -= 20;
      state.pop += 6;
      state.morale = clamp(state.morale + 3, 0, 100);
      return { ok: true, message: '开仓放粮招抚 6 名流民，民心 +3' };
    }
    if (actionId === 'feast') {
      state.food -= 25;
      state.legacy = Math.max(0, state.legacy - 4);
      state.senate = clamp(state.senate + 14, 0, 100);
      return { ok: true, message: '食堂香喷喷红烧肉加餐！元老满意度 +14' };
    }
    if (actionId === 'trade') {
      state.ind -= 15;
      state.food += 45;
      state.mat += 20;
      return { ok: true, message: '博铺商船满载而归：粮食 +45，煤铁 +20' };
    }
    return { ok: false, message: '执行失败' };
  }

  function applyEffectBundle(state, effects) {
    if (!effects) return;
    if (typeof effects.food === 'number') state.food = Math.max(0, state.food + effects.food);
    if (typeof effects.mat === 'number') state.mat = Math.max(0, state.mat + effects.mat);
    if (typeof effects.ind === 'number') state.ind = Math.max(0, state.ind + effects.ind);
    if (typeof effects.legacy === 'number') state.legacy = Math.max(0, state.legacy + effects.legacy);
    if (typeof effects.pop === 'number') {
      state.pop = Math.max(8, state.pop + effects.pop);
      normalizeWorkers(state);
    }
    if (typeof effects.morale === 'number') state.morale = clamp(state.morale + effects.morale, 0, 100);
    if (typeof effects.senate === 'number') state.senate = clamp(state.senate + effects.senate, 0, 100);
    if (typeof effects.defenseBonus === 'number') {
      state.defenseBonus = Math.max(-10, (state.defenseBonus || 0) + effects.defenseBonus);
    }
  }

  function checkCollapse(state, proj) {
    if (state.famineStreak >= 2 || state.pop <= 9) return 'starvation';
    if (state.plagueStreak >= 3) return 'plague_collapse';
    if (state.legacy <= 0 && proj.legacyDrain > 0) return 'legacy_empty';
    if (state.morale <= 0) return 'mutiny';
    if (state.senate <= 0) return 'impeached';
    return null;
  }

  function evaluateVictory(state, proj) {
    if (
      proj.legacyDrain === 0 &&
      proj.defense >= 100 &&
      state.built.length >= 8 &&
      state.morale >= 60 &&
      state.senate >= 60
    ) {
      return 'victory_tier3';
    }
    if (proj.legacyDrain === 0 && (proj.defense >= 70 || state.built.length >= 6)) {
      return 'victory_tier2';
    }
    return 'victory_tier1';
  }

  function settleMonthEconomy(state, rng) {
    const proj = computeProjection(state);
    const logs = [];

    state.food += proj.foodNet;
    state.mat = Math.max(0, state.mat + proj.matNet);
    state.ind = Math.max(0, state.ind + proj.indNet);
    state.legacy = Math.max(0, state.legacy - proj.legacyDrain);
    state.morale = clamp(state.morale + proj.moralePassive, 0, 100);

    if (state.food < 0) {
      state.food = 0;
      state.famineStreak += 1;
      state.morale = clamp(state.morale - 12, 0, 100);
      state.senate = clamp(state.senate - 8, 0, 100);
      state.pop = Math.max(8, state.pop - 4);
      normalizeWorkers(state);
      logs.push(`第${state.month}月粮荒爆发！民心-12，元老-8，流民流失4人。`);
    } else {
      state.famineStreak = 0;
      if (state.morale >= 50) {
        const gain = state.built.includes('clinic') ? 4 : 2;
        state.pop += gain;
      }
    }

    if (!proj.sanitationOk) {
      state.plagueStreak += 1;
      state.legacy = Math.max(0, state.legacy - 3);
      state.morale = clamp(state.morale - 5, 0, 100);
      state.pop = Math.max(8, state.pop - 2);
      normalizeWorkers(state);
      logs.push(`卫生超载引发热带热病（连续${state.plagueStreak}月），旧库存急耗3！`);
    } else {
      state.plagueStreak = 0;
    }

    const postProj = computeProjection(state);
    const collapse = checkCollapse(state, postProj);
    if (collapse) {
      state.ended = collapse;
    }

    if (logs.length > 0) {
      state.news.unshift({ month: state.month, text: `【月度警示】${logs.join(' ')}` });
    } else {
      state.news.unshift({
        month: state.month,
        text: `【月度核算】本月净粮 ${proj.foodNet >= 0 ? '+' : ''}${proj.foodNet}、煤铁 ${proj.matNet >= 0 ? '+' : ''}${proj.matNet}、工业 +${proj.indNet}。`
      });
    }
    if (state.news.length > 16) state.news.length = 16;

    // 预置下个月季节天气（用于展示）
    const nextCal = getCalendar(state.month + 1);
    const nextWeather = rollWeather(nextCal.season.id, rng);

    return { proj: postProj, nextWeather, collapse };
  }

  function advanceToNextMonth(state, nextWeather) {
    state.month += 1;
    state.usedActions = [];
    if (nextWeather) state.weather = nextWeather;
  }

  function pickLocalEvent(state, rng) {
    const rand = typeof rng === 'function' ? rng : Math.random;
    const recentSet = new Set(state.recentEvents.slice(-5));
    let pool = DATA.EVENTS.filter((e) => !recentSet.has(e.id));
    if (pool.length === 0) pool = DATA.EVENTS;

    let weights = pool.map((ev) => Math.max(0, ev.weight ? ev.weight(state) : 1));
    let total = weights.reduce((a, b) => a + b, 0);
    if (total <= 0) {
      weights = pool.map(() => 1);
      total = pool.length;
    }
    let roll = rand() * total;
    for (let i = 0; i < pool.length; i++) {
      roll -= weights[i];
      if (roll <= 0) return pool[i];
    }
    return pool[pool.length - 1];
  }

  function buildMilestoneDispatch(state, proj) {
    const m = DATA.MILESTONES[state.month];
    if (!m) return null;
    const passed = proj.defense >= m.requiredDefense;
    return {
      id: m.id,
      isMilestone: true,
      dept: m.dept,
      title: m.title,
      body: `${m.body}\n\n当前百仞—博铺总战备：【${proj.defense}】（目标 ≥ ${m.requiredDefense}）→ ${
        passed ? '✅ 判定：防务达标，大胜可期！' : '⚠️ 判定：战备吃紧，强行接战将有损失！'
      }`,
      choices: [
        {
          label: passed ? `下令迎战：${m.passTitle}` : `咬牙硬扛：${m.failTitle}`,
          hint: passed ? m.passDesc : m.failDesc,
          effects: passed ? m.passEffects : m.failEffects,
          news: passed ? m.passTitle : m.failTitle
        }
      ]
    };
  }

  // 以下仅在浏览器 DOM 环境挂载 UI、音频与 AI 秘书
  if (typeof document !== 'undefined') {
    let state = loadState();
    let buildingFilter = 'all';
    let soundEnabled = localStorage.getItem(SOUND_KEY) !== 'off';
    let audioCtx = null;
    let activeModalResolve = null;

    function playSfx(type) {
      if (!soundEnabled) return;
      try {
        if (!audioCtx) {
          const Ctx = window.AudioContext || window.webkitAudioContext;
          if (!Ctx) return;
          audioCtx = new Ctx();
        }
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);

        if (type === 'click') {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(520, now);
          osc.frequency.exponentialRampToValueAtTime(320, now + 0.05);
          gain.gain.setValueAtTime(0.06, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
          osc.start(now);
          osc.stop(now + 0.065);
        } else if (type === 'build') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(392, now);
          osc.frequency.setValueAtTime(523.25, now + 0.07);
          osc.frequency.setValueAtTime(659.25, now + 0.14);
          gain.gain.setValueAtTime(0.08, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
          osc.start(now);
          osc.stop(now + 0.29);
        } else if (type === 'stamp') {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(160, now);
          osc.frequency.exponentialRampToValueAtTime(65, now + 0.11);
          gain.gain.setValueAtTime(0.11, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
          osc.start(now);
          osc.stop(now + 0.13);
        }
      } catch (_err) {
        // 忽略音频受限报错
      }
    }

    function loadState() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return createInitialState();
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed.month !== 'number' || !parsed.workers) {
          return createInitialState();
        }
        return Object.assign(createInitialState(), parsed);
      } catch (_err) {
        return createInitialState();
      }
    }

    function saveState() {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(state));
      } catch (_err) {
        // 忽略存储配额限制
      }
    }

    function loadAiConfig() {
      try {
        const raw = localStorage.getItem(AI_CFG_KEY);
        return raw
          ? JSON.parse(raw)
          : { enabled: false, baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini', apiKey: '' };
      } catch (_err) {
        return { enabled: false, baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini', apiKey: '' };
      }
    }

    function showToast(msg) {
      const el = document.getElementById('toast');
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(showToast._timer);
      showToast._timer = setTimeout(() => el.classList.remove('show'), 2300);
    }

    function formatDelta(n, suffix = '') {
      const sign = n > 0 ? '+' : '';
      return `${sign}${n}${suffix}`;
    }

    function setDeltaBadge(id, n, suffix = '') {
      const el = document.getElementById(id);
      el.textContent = formatDelta(n, suffix);
      el.classList.remove('pos', 'neg');
      if (n > 0) el.classList.add('pos');
      else if (n < 0) el.classList.add('neg');
    }

    function nextMilestoneHint(month) {
      if (month <= 12) return `距博铺海盗夜袭尚余 ${12 - month} 月（战备要求 ≥ 35）`;
      if (month <= 24) return `距水师乡绅试探尚余 ${24 - month} 月（战备要求 ≥ 70）`;
      if (month <= 36) return `距1631立足大考尚余 ${36 - month} 月（目标工业自持 & 战备 ≥ 100）`;
      return '无尽种田模式 · 澳宋旗帜已插遍琼北';
    }

    function renderTopAndStats(proj) {
      const maxMonthLabel = state.month <= 36 ? `${state.month} / 36` : `${state.month}（无尽）`;
      document.getElementById('date-subtitle').textContent = `${proj.cal.label} · 第 ${maxMonthLabel} 月（${nextMilestoneHint(state.month)}）`;

      document.getElementById('season-icon').src = proj.cal.season.icon;
      document.getElementById('weather-icon').src = proj.weatherObj.icon;
      const farmPct = Math.round(proj.weatherObj.farmMult * 100);
      document.getElementById('weather-text').textContent = `${proj.cal.season.name} · ${proj.weatherObj.name}（农渔 ${farmPct}%）`;

      const selfPill = document.getElementById('self-pill');
      const selfText = document.getElementById('self-text');
      selfPill.classList.remove('is-self-sufficient', 'is-warning');
      if (proj.legacyDrain === 0) {
        selfPill.classList.add('is-self-sufficient');
        selfText.textContent = '已实现工业自持!';
      } else {
        if (state.legacy <= 24) selfPill.classList.add('is-warning');
        selfText.textContent = `旧时空月耗 -${proj.legacyDrain}`;
      }

      const aiCfg = loadAiConfig();
      document.getElementById('ai-status-dot').classList.toggle('active', Boolean(aiCfg.enabled && aiCfg.apiKey));
      document.getElementById('sound-icon').src = soundEnabled ? 'assets/icons/sound-on.svg' : 'assets/icons/sound-off.svg';

      // 核心数字卡
      document.getElementById('val-pop').textContent = state.pop;
      setDeltaBadge('delta-pop', proj.popNet, '/月');
      document.getElementById('sub-pop').textContent = `闲置 ${proj.idlePop} · 卫生容限 ${proj.sanitationCap}`;

      document.getElementById('val-food').textContent = state.food;
      setDeltaBadge('delta-food', proj.foodNet, '/月');
      document.getElementById('sub-food').textContent = `产出 ${proj.foodProd} · 消耗 ${proj.foodUpkeep}`;
      document.getElementById('card-food').classList.toggle('low-alert', state.food + proj.foodNet < 10);

      document.getElementById('val-mat').textContent = state.mat;
      setDeltaBadge('delta-mat', proj.matNet, '/月');
      document.getElementById('sub-mat').textContent = `产出 ${proj.matProd} · 化工耗 ${proj.matConsumed}`;

      document.getElementById('val-ind').textContent = state.ind;
      setDeltaBadge('delta-ind', proj.indNet, '/月');
      document.getElementById('sub-ind').textContent = `效率倍率 ${Math.round(proj.eff * 100)}%`;

      document.getElementById('val-legacy').textContent = state.legacy;
      setDeltaBadge('delta-legacy', -proj.legacyDrain, '/月');
      document.getElementById('sub-legacy').textContent = `替代进度 ${proj.legacyTierDone} / 3 阶`;
      document.getElementById('card-legacy').classList.toggle('low-alert', proj.legacyDrain > 0 && state.legacy <= 25);

      // 执政与战备条
      document.getElementById('val-morale').textContent = state.morale;
      document.getElementById('bar-morale').style.width = `${clamp(state.morale, 0, 100)}%`;

      document.getElementById('val-senate').textContent = state.senate;
      document.getElementById('bar-senate').style.width = `${clamp(state.senate, 0, 100)}%`;

      document.getElementById('val-defense').textContent = proj.defense;
      document.getElementById('bar-defense').style.width = `${clamp(proj.defense, 0, 100)}%`;

      // 下月预测摘要
      document.getElementById('proj-food').textContent = formatDelta(proj.foodNet);
      document.getElementById('proj-mat').textContent = formatDelta(proj.matNet);
      document.getElementById('proj-ind').textContent = formatDelta(proj.indNet);
      document.getElementById('proj-legacy').textContent = proj.legacyDrain === 0 ? '0(自持)' : `-${proj.legacyDrain}`;
    }

    function renderDiorama(proj) {
      const sky = document.getElementById('diorama-sky');
      sky.className = 'layer-sky';
      if (proj.weatherObj.skyClass) sky.classList.add(proj.weatherObj.skyClass);
      else if (proj.cal.season.skyClass) sky.classList.add(proj.cal.season.skyClass);

      document.getElementById('diorama-weather-img').src = proj.weatherObj.icon;

      const sanBadge = document.getElementById('badge-sanitation');
      sanBadge.className = `d-badge ${proj.sanitationOk ? 'good' : 'warn'}`;
      sanBadge.textContent = proj.sanitationOk
        ? `卫生：良（${state.pop}/${proj.sanitationCap}）`
        : `卫生：警戒！超容(${state.pop}/${proj.sanitationCap})`;

      const mBadge = document.getElementById('badge-milestone');
      let target = 100;
      let label = '36月终考';
      if (state.month <= 12) {
        target = 35;
        label = '12月海盗';
      } else if (state.month <= 24) {
        target = 70;
        label = '24月水师';
      }
      mBadge.className = `d-badge ${proj.defense >= target ? 'good' : 'warn'}`;
      mBadge.textContent = `${label}战备：${proj.defense} / ${target}`;

      // 树林与聚落集群
      const sceneryEl = document.getElementById('diorama-scenery');
      const sceneryItems = [
        { src: 'assets/icons/tree.svg', x: 7, y: 37, size: 24 },
        { src: 'assets/icons/tree.svg', x: 11, y: 39, size: 20 },
        { src: 'assets/icons/tree.svg', x: 67, y: 40, size: 22 },
        { src: 'assets/icons/tree.svg', x: 92, y: 43, size: 24 },
        { src: 'assets/icons/style-2-thatch.svg', x: 22, y: 42, size: 28 }
      ];
      if (state.pop >= 40 || state.built.includes('clinic')) {
        sceneryItems.push({ src: 'assets/icons/style-1-harbour.svg', x: 29, y: 42, size: 30 });
      }
      if (state.pop >= 54 || state.built.includes('school')) {
        sceneryItems.push({ src: 'assets/icons/house.svg', x: 25, y: 36, size: 30 });
      }
      sceneryEl.innerHTML = sceneryItems
        .map(
          (item) =>
            `<div class="scenery-item" style="left:${item.x}%;top:${item.y}%"><img src="${item.src}" alt="" width="${item.size}" height="${item.size}"></div>`
        )
        .join('');

      // 10个建筑地块
      const plotsEl = document.getElementById('diorama-plots');
      plotsEl.innerHTML = '';
      for (const b of DATA.BUILDINGS) {
        const isBuilt = state.built.includes(b.id);
        const afford = canAffordBuilding(state, b);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'plot-marker';
        if (isBuilt) btn.classList.add('is-built');
        else if (afford.ok) btn.classList.add('is-ready');

        btn.style.left = `${b.plot.x}%`;
        btn.style.top = `${b.plot.y}%`;
        btn.title = isBuilt
          ? `${b.name}（已竣工）：${b.effect}`
          : afford.ok
          ? `${b.name} — 点击直接兴建（${b.effect}）`
          : `${b.name} — ${afford.reason}`;

        btn.innerHTML = `
          <span class="plot-badge"><img src="${b.icon}" alt=""></span>
          <span class="plot-name">${b.shortName}</span>
        `;
        btn.addEventListener('click', () => handlePlotClick(b));
        plotsEl.appendChild(btn);
      }
    }

    function handlePlotClick(b) {
      if (state.built.includes(b.id)) {
        playSfx('click');
        flashBuildingCard(b.id);
        showToast(`${b.name}：${b.effect}`);
        return;
      }
      const check = canAffordBuilding(state, b);
      if (check.ok) {
        const res = applyBuilding(state, b.id);
        if (res.ok) {
          playSfx('build');
          saveState();
          renderAll();
          showToast(res.message);
        }
      } else {
        playSfx('click');
        flashBuildingCard(b.id);
        showToast(`尚无法建造「${b.shortName}」：${check.reason}`);
      }
    }

    function flashBuildingCard(buildingId) {
      if (buildingFilter === 'done' && !state.built.includes(buildingId)) {
        buildingFilter = 'all';
        renderBuildings();
      } else if (buildingFilter === 'ready') {
        buildingFilter = 'all';
        renderBuildings();
      }
      const card = document.querySelector(`.building-card[data-id="${buildingId}"]`);
      if (!card) return;
      card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      card.classList.remove('is-flash');
      void card.offsetWidth;
      card.classList.add('is-flash');
      setTimeout(() => card.classList.remove('is-flash'), 1200);
    }

    function renderSectors(proj) {
      const idleEl = document.getElementById('idle-badge');
      idleEl.textContent = `待命闲置：${proj.idlePop} 人`;
      idleEl.classList.toggle('has-idle', proj.idlePop > 0);

      const listEl = document.getElementById('sector-list');
      listEl.innerHTML = '';

      for (const sec of DATA.SECTORS) {
        const count = state.workers[sec.id] || 0;
        let tagText = '';
        let tagClass = '';
        let formulaText = sec.hint;

        if (sec.id === 'farm') {
          tagText = `+${proj.foodProd} 粮`;
          tagClass = proj.foodNet >= 0 ? 'good' : 'warn';
          formulaText = `预计产出 ${proj.foodProd} 粮（全营月耗 ${proj.foodUpkeep}）`;
        } else if (sec.id === 'mining') {
          tagText = `+${proj.matProd} 建材`;
          tagClass = 'good';
          formulaText = `毛产出 ${proj.matProd} 煤铁建材（可供化工调料）`;
        } else if (sec.id === 'industry') {
          tagText = `+${proj.indProd} 工业`;
          tagClass = proj.activeIndWorkers < count ? 'warn' : 'good';
          formulaText =
            proj.activeIndWorkers < count
              ? `煤铁受限，仅 ${proj.activeIndWorkers}/${count} 人满载开机`
              : `耗 ${proj.matConsumed} 煤铁 → 产 ${proj.indProd} 工业`;
        } else if (sec.id === 'hygiene') {
          tagText = proj.sanitationOk ? '卫生：良' : '卫生：警戒';
          tagClass = proj.sanitationOk ? 'good' : 'warn';
          formulaText = `容限 ${proj.sanitationCap} 人（当前 ${state.pop} 人，${proj.sanitationOk ? '不易爆疫' : '亟需增人或建卫生营'}）`;
        } else if (sec.id === 'defense') {
          tagText = `战备 ${proj.defense}`;
          tagClass = proj.defense >= (state.month <= 12 ? 35 : state.month <= 24 ? 70 : 100) ? 'good' : '';
          formulaText = `每名巡防兵提供 +${state.built.includes('arsenal') ? 4 : 2} 战备`;
        }

        const row = document.createElement('div');
        row.className = 'sector-row';
        row.innerHTML = `
          <div class="sector-info">
            <div class="sector-icon"><img src="${sec.icon}" alt=""></div>
            <div class="sector-text">
              <div class="sector-title-line">
                <strong>${sec.name}</strong>
                <span class="sector-tag ${tagClass}">${tagText}</span>
              </div>
              <div class="sector-desc">${formulaText}</div>
            </div>
          </div>
          <div class="sector-ctrl">
            <button type="button" class="step-btn" data-sec="${sec.id}" data-delta="-5" ${count === 0 ? 'disabled' : ''}>-5</button>
            <button type="button" class="step-btn" data-sec="${sec.id}" data-delta="-1" ${count === 0 ? 'disabled' : ''}>-1</button>
            <span class="worker-count">${count}</span>
            <button type="button" class="step-btn" data-sec="${sec.id}" data-delta="1" ${proj.idlePop === 0 ? 'disabled' : ''}>+1</button>
            <button type="button" class="step-btn" data-sec="${sec.id}" data-delta="5" ${proj.idlePop === 0 ? 'disabled' : ''}>+5</button>
          </div>
        `;
        listEl.appendChild(row);
      }

      listEl.querySelectorAll('.step-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const sec = btn.dataset.sec;
          const delta = Number(btn.dataset.delta);
          if (adjustWorker(state, sec, delta)) {
            playSfx('click');
            saveState();
            renderAll();
          }
        });
      });
    }

    function renderExecActions() {
      const container = document.getElementById('exec-actions');
      container.innerHTML = '';

      for (const act of DATA.EXEC_ACTIONS) {
        const check = canRunExecAction(state, act.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'exec-btn';
        btn.disabled = !check.ok;
        btn.title = check.ok ? act.desc : check.reason;
        btn.innerHTML = `
          <div class="exec-btn-top"><img src="${act.icon}" alt=""><span>${act.name}</span></div>
          <small>${check.ok ? act.desc : check.reason}</small>
        `;
        btn.addEventListener('click', () => {
          const res = applyExecAction(state, act.id);
          if (res.ok) {
            playSfx('build');
            saveState();
            renderAll();
            showToast(res.message);
          }
        });
        container.appendChild(btn);
      }
    }

    function renderBuildings() {
      const list = document.getElementById('buildings-list');
      list.innerHTML = '';

      document.querySelectorAll('#building-filters .filter-tab').forEach((tab) => {
        tab.classList.toggle('active', tab.dataset.filter === buildingFilter);
      });

      const costNames = { mat: '煤铁', ind: '工业', food: '粮食' };

      const items = DATA.BUILDINGS.filter((b) => {
        const isBuilt = state.built.includes(b.id);
        const afford = canAffordBuilding(state, b);
        if (buildingFilter === 'done') return isBuilt;
        if (buildingFilter === 'todo') return !isBuilt;
        if (buildingFilter === 'ready') return !isBuilt && afford.ok;
        return true;
      });

      if (items.length === 0) {
        list.innerHTML = '<div class="panel-hint" style="padding:14px;text-align:center;">当前筛选下暂无设施</div>';
        return;
      }

      for (const b of items) {
        const isBuilt = state.built.includes(b.id);
        const afford = canAffordBuilding(state, b);
        const card = document.createElement('div');
        card.className = `building-card ${isBuilt ? 'is-built' : ''}`;
        card.dataset.id = b.id;

        const costChips = Object.entries(b.cost)
          .map(([res, amt]) => {
            const lack = !isBuilt && (state[res] || 0) < amt;
            return `<span class="cost-chip ${lack ? 'lacking' : ''}">${costNames[res] || res} ${amt}</span>`;
          })
          .join('');

        const tierPill = b.tierLabel ? `<span class="tier-pill">${b.tierLabel}</span>` : '';
        const preName = b.prereq ? BUILDING_MAP[b.prereq]?.shortName || b.prereq : '';
        const prePill =
          b.prereq && !state.built.includes(b.prereq)
            ? `<span class="prereq-pill">前置：${preName}</span>`
            : '';

        const rightControl = isBuilt
          ? `<span class="built-stamp"><img src="assets/icons/tick.svg" alt="">已竣工</span>`
          : `<button type="button" class="build-btn ${afford.ok ? 'ready' : ''}" ${afford.ok ? '' : 'disabled'}>建造</button>`;

        card.innerHTML = `
          <div class="building-icon"><img src="${b.icon}" alt=""></div>
          <div class="building-mid">
            <div class="building-name-row">
              <strong>${b.name}</strong>
              ${tierPill}
              ${prePill}
            </div>
            <div class="building-effect">${b.effect}</div>
            ${isBuilt ? '' : `<div class="cost-row">${costChips}</div>`}
          </div>
          <div>${rightControl}</div>
        `;

        if (!isBuilt) {
          const btn = card.querySelector('.build-btn');
          btn.addEventListener('click', () => {
            const res = applyBuilding(state, b.id);
            if (res.ok) {
              playSfx('build');
              saveState();
              renderAll();
              showToast(res.message);
            }
          });
        }
        list.appendChild(card);
      }
    }

    function renderNews() {
      document.getElementById('news-issue').textContent = `第 ${state.month} 期`;
      const feed = document.getElementById('news-feed');
      feed.innerHTML = state.news
        .slice(0, 4)
        .map((n) => `<li><strong>第${n.month}月：</strong>${n.text}</li>`)
        .join('');
    }

    function renderAll() {
      const proj = computeProjection(state);
      renderTopAndStats(proj);
      renderDiorama(proj);
      renderSectors(proj);
      renderExecActions();
      renderBuildings();
      renderNews();

      if (state.ended) {
        showEndingModal(state.ended, proj);
      }
    }

    async function maybeFetchAiEvent(proj) {
      const cfg = loadAiConfig();
      if (!cfg.enabled || !cfg.apiKey || !cfg.baseUrl) return null;
      if (state.month % 2 !== 0) return null; // 隔月尝试生成，兼顾速度与体验

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);

      const sysPrompt =
        '你是穿越题材小说《临高启明》的同人游戏《临高 1628：百仞企划》公文主编。请结合当前1628-1631年临高百仞滩/博铺港工业化背景，严格输出合法 JSON（不要 Markdown 代码块）。';
      const userPrompt = `当前状况：第${state.month}月（${proj.cal.label}），天气${proj.weatherObj.name}，归化民${state.pop}，粮食${state.food}，煤铁${state.mat}，工业${state.ind}，旧时空库存${state.legacy}(月耗${proj.legacyDrain})，民心${state.morale}，元老${state.senate}，战备${proj.defense}，已建设施：[${state.built.join(',')}]。
请拟定1份极具“临高味”（如元老院扯皮、卫生/化工/基建难题、归化民故事、大明官绅反应等）的突发公文，返回 JSON：
{
  "dept": "发文部门名称",
  "title": "简短公文标题(18字内)",
  "body": "正文情况说明(70-120字)",
  "choices": [
    { "label": "批示选项1", "hint": "效果简述", "effects": {"food":0,"mat":0,"ind":0,"legacy":0,"pop":0,"morale":0,"senate":0,"defenseBonus":0}, "news": "一句话报纸快讯" },
    { "label": "批示选项2", "hint": "效果简述", "effects": {"food":0,"mat":0,"ind":0,"legacy":0,"pop":0,"morale":0,"senate":0,"defenseBonus":0}, "news": "一句话报纸快讯" }
  ]
}`;

      try {
        const endpoint = `${cfg.baseUrl.replace(/\/+$/, '')}/chat/completions`;
        const resp = await fetch(endpoint, {
          method: 'POST',
          signal: controller.signal,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${cfg.apiKey}`
          },
          body: JSON.stringify({
            model: cfg.model || 'gpt-4o-mini',
            temperature: 0.85,
            messages: [
              { role: 'system', content: sysPrompt },
              { role: 'user', content: userPrompt }
            ]
          })
        });
        clearTimeout(timer);
        if (!resp.ok) return null;
        const json = await resp.json();
        const rawText = json?.choices?.[0]?.message?.content || '';
        const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
        const data = JSON.parse(cleaned);
        if (!data || !data.title || !data.body || !Array.isArray(data.choices) || data.choices.length < 2) {
          return null;
        }
        const safeChoices = data.choices.slice(0, 3).map((ch) => {
          const ef = ch.effects || {};
          return {
            label: String(ch.label || '批复执行').slice(0, 60),
            hint: String(ch.hint || '按章办理').slice(0, 70),
            news: String(ch.news || data.title).slice(0, 80),
            effects: {
              food: clamp(Number(ef.food) || 0, -25, 25),
              mat: clamp(Number(ef.mat) || 0, -25, 25),
              ind: clamp(Number(ef.ind) || 0, -25, 25),
              legacy: clamp(Number(ef.legacy) || 0, -8, 6),
              pop: clamp(Number(ef.pop) || 0, -6, 10),
              morale: clamp(Number(ef.morale) || 0, -15, 15),
              senate: clamp(Number(ef.senate) || 0, -15, 15),
              defenseBonus: clamp(Number(ef.defenseBonus) || 0, -15, 15)
            }
          };
        });
        return {
          id: `ai_${state.month}_${Date.now()}`,
          isAi: true,
          dept: String(data.dept || '执委会秘书处 · 急件').slice(0, 32),
          title: String(data.title).slice(0, 36),
          body: String(data.body).slice(0, 260),
          choices: safeChoices
        };
      } catch (_err) {
        clearTimeout(timer);
        return null;
      }
    }

    function openDecreeModal(dispatch) {
      return new Promise((resolve) => {
        activeModalResolve = resolve;
        const modal = document.getElementById('modal-event');
        document.getElementById('event-dept').textContent = dispatch.dept || '澳宋元老院执委会 · 急件';
        document.getElementById('event-ai-badge').classList.toggle('hidden', !dispatch.isAi);
        document.getElementById('event-title').textContent = dispatch.title;
        document.getElementById('event-body').textContent = dispatch.body;
        document.getElementById('stamp-overlay').classList.add('hidden');

        const choicesEl = document.getElementById('event-choices');
        choicesEl.innerHTML = '';

        dispatch.choices.forEach((choice) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'choice-btn';
          btn.innerHTML = `
            <strong>${choice.label}</strong>
            <span class="choice-hint">${choice.hint || ''}</span>
          `;
          btn.addEventListener('click', () => {
            choicesEl.querySelectorAll('button').forEach((b) => (b.disabled = true));
            playSfx('stamp');
            document.getElementById('stamp-overlay').classList.remove('hidden');
            setTimeout(() => {
              modal.classList.add('hidden');
              if (activeModalResolve) {
                const done = activeModalResolve;
                activeModalResolve = null;
                done(choice);
              }
            }, 340);
          });
          choicesEl.appendChild(btn);
        });

        modal.classList.remove('hidden');
      });
    }

    function showEndingModal(endingId, proj) {
      const meta = DATA.ENDINGS[endingId] || DATA.ENDINGS.victory_tier1;
      const isVictory = endingId.startsWith('victory');
      document.getElementById('ending-badge').textContent = meta.badge;
      document.getElementById('ending-title').textContent = meta.title;
      document.getElementById('ending-desc').textContent = meta.desc;
      document.getElementById('ending-stats').innerHTML = `
        <div class="ending-stat-box"><span>归化民</span><strong>${state.pop} 人</strong></div>
        <div class="ending-stat-box"><span>已建设施</span><strong>${state.built.length} / 10</strong></div>
        <div class="ending-stat-box"><span>工业自持</span><strong>${proj.legacyDrain === 0 ? '已达成' : '未达成'}</strong></div>
        <div class="ending-stat-box"><span>伏波战备</span><strong>${proj.defense}</strong></div>
        <div class="ending-stat-box"><span>民心指数</span><strong>${state.morale}</strong></div>
        <div class="ending-stat-box"><span>执政时长</span><strong>${state.month} 个月</strong></div>
      `;
      document.getElementById('btn-continue-endless').classList.toggle('hidden', !isVictory);
      document.getElementById('modal-ending').classList.remove('hidden');
    }

    async function resolvePendingDispatch(dispatch, nextWeather) {
      state.pendingDispatch = dispatch;
      state.pendingNextWeather = nextWeather;
      saveState();

      const chosen = await openDecreeModal(dispatch);
      state.pendingDispatch = null;
      state.pendingNextWeather = null;
      applyEffectBundle(state, chosen.effects);
      if (chosen.news) {
        state.news.unshift({ month: state.month, text: `【公文批复】${chosen.news}` });
        if (state.news.length > 16) state.news.length = 16;
      }

      const postProj = computeProjection(state);
      const postCollapse = checkCollapse(state, postProj);
      if (postCollapse) {
        state.ended = postCollapse;
        saveState();
        renderAll();
        return;
      }

      // 第 36 月圆满立足检验
      if (state.month === 36 && !state.endlessMode) {
        state.ended = evaluateVictory(state, postProj);
        saveState();
        renderAll();
        return;
      }

      advanceToNextMonth(state, nextWeather);
      saveState();
      renderAll();
    }

    async function handleEndTurn() {
      if (state.ended || state.pendingDispatch) return;
      const endBtn = document.getElementById('btn-end-turn');
      endBtn.disabled = true;

      try {
        playSfx('stamp');
        const settled = settleMonthEconomy(state);
        saveState();
        renderAll();

        if (state.ended) {
          return;
        }

        // 选取本月公文（12/24月固定防务大考；其余随机/AI）
        let dispatch = buildMilestoneDispatch(state, settled.proj);
        if (!dispatch) {
          const aiEv = await maybeFetchAiEvent(settled.proj);
          dispatch = aiEv || pickLocalEvent(state);
          if (!aiEv && dispatch && dispatch.id) {
            state.recentEvents.push(dispatch.id);
            if (state.recentEvents.length > 8) state.recentEvents.shift();
          }
        }

        await resolvePendingDispatch(dispatch, settled.nextWeather);
      } finally {
        endBtn.disabled = false;
      }
    }

    function bindEvents() {
      document.getElementById('btn-end-turn').addEventListener('click', handleEndTurn);

      document.querySelectorAll('#building-filters .filter-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
          playSfx('click');
          buildingFilter = tab.dataset.filter;
          renderBuildings();
        });
      });

      document.getElementById('btn-guide').addEventListener('click', () => {
        playSfx('click');
        document.getElementById('modal-guide').classList.remove('hidden');
      });

      document.querySelectorAll('[data-close]').forEach((btn) => {
        btn.addEventListener('click', () => {
          playSfx('click');
          document.getElementById(btn.dataset.close).classList.add('hidden');
        });
      });

      document.getElementById('btn-sound').addEventListener('click', () => {
        soundEnabled = !soundEnabled;
        localStorage.setItem(SOUND_KEY, soundEnabled ? 'on' : 'off');
        renderTopAndStats(computeProjection(state));
        if (soundEnabled) playSfx('click');
        showToast(soundEnabled ? '已开启微音效' : '已静音');
      });

      document.getElementById('btn-reset').addEventListener('click', () => {
        if (!window.confirm('确定要清空当前进度，重新从 1628 年 9 月开始吗？')) return;
        state = createInitialState();
        saveState();
        document.getElementById('modal-ending').classList.add('hidden');
        renderAll();
        showToast('已重置企划院账本，欢迎重新登陆百仞滩');
      });

      document.getElementById('btn-ending-restart').addEventListener('click', () => {
        state = createInitialState();
        saveState();
        document.getElementById('modal-ending').classList.add('hidden');
        renderAll();
      });

      document.getElementById('btn-continue-endless').addEventListener('click', () => {
        state.endlessMode = true;
        state.ended = null;
        advanceToNextMonth(state, rollWeather(getCalendar(state.month + 1).season.id));
        saveState();
        document.getElementById('modal-ending').classList.add('hidden');
        renderAll();
        showToast('已进入无尽种田模式，祝早日推翻旧秩序！');
      });

      // AI 主编弹窗交互
      document.getElementById('btn-ai-settings').addEventListener('click', () => {
        playSfx('click');
        const cfg = loadAiConfig();
        document.getElementById('ai-enabled').checked = Boolean(cfg.enabled);
        document.getElementById('ai-base-url').value = cfg.baseUrl || 'https://api.openai.com/v1';
        document.getElementById('ai-model').value = cfg.model || 'gpt-4o-mini';
        document.getElementById('ai-api-key').value = cfg.apiKey || '';
        document.getElementById('ai-test-msg').textContent = '';
        document.getElementById('modal-ai').classList.remove('hidden');
      });

      document.getElementById('btn-ai-save').addEventListener('click', () => {
        const cfg = {
          enabled: document.getElementById('ai-enabled').checked,
          baseUrl: document.getElementById('ai-base-url').value.trim() || 'https://api.openai.com/v1',
          model: document.getElementById('ai-model').value.trim() || 'gpt-4o-mini',
          apiKey: document.getElementById('ai-api-key').value.trim()
        };
        localStorage.setItem(AI_CFG_KEY, JSON.stringify(cfg));
        document.getElementById('modal-ai').classList.add('hidden');
        renderTopAndStats(computeProjection(state));
        showToast(cfg.enabled && cfg.apiKey ? 'AI 主编设置已保存并启用' : '已保存（当前使用内置离线公文库）');
      });

      document.getElementById('btn-ai-test').addEventListener('click', async () => {
        const msgEl = document.getElementById('ai-test-msg');
        const baseUrl = document.getElementById('ai-base-url').value.trim();
        const model = document.getElementById('ai-model').value.trim() || 'gpt-4o-mini';
        const apiKey = document.getElementById('ai-api-key').value.trim();
        if (!baseUrl || !apiKey) {
          msgEl.textContent = '请先填写 API Base URL 与 API Key';
          return;
        }
        msgEl.textContent = '正在向 AI 主编发报测试...';
        try {
          const resp = await fetch(`${baseUrl.replace(/\/+$/, '')}/chat/completions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
            body: JSON.stringify({
              model,
              max_tokens: 20,
              messages: [{ role: 'user', content: '请回复四个字：电报畅通' }]
            })
          });
          if (!resp.ok) {
            msgEl.textContent = `连接失败：HTTP ${resp.status}`;
            return;
          }
          msgEl.textContent = '连通成功！AI 主编已就绪，请记得点击“保存设置”。';
        } catch (err) {
          msgEl.textContent = `请求异常：${err.message}`;
        }
      });
    }

    document.addEventListener('DOMContentLoaded', () => {
      bindEvents();
      renderAll();
      if (state.pendingDispatch && !state.ended) {
        const endBtn = document.getElementById('btn-end-turn');
        endBtn.disabled = true;
        resolvePendingDispatch(state.pendingDispatch, state.pendingNextWeather).finally(() => {
          endBtn.disabled = false;
        });
      }
    });
  }

  root.LingaoGame = {
    createInitialState,
    getCalendar,
    rollWeather,
    getAssignedPop,
    computeProjection,
    canAffordBuilding,
    applyBuilding,
    adjustWorker,
    canRunExecAction,
    applyExecAction,
    applyEffectBundle,
    settleMonthEconomy,
    advanceToNextMonth,
    buildMilestoneDispatch,
    evaluateVictory,
    pickLocalEvent
  };
})(typeof window !== 'undefined' ? window : globalThis);
