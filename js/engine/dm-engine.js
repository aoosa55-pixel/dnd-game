// ============================================================================
// Hybrid Dungeon Master Engine — 3-Mode Switcher (Approach C)
// Modes:
//   1. 'offline'     — Scripted Offline DM (no internet / no key needed)
//   2. 'gemini'      — Google Gemini API (auto model discovery + fallback)
//   3. 'antigravity' — Local Antigravity Bridge (http://localhost:8000/dm)
//                      with adventures/ auto-loader & campaign_memory.md
// Supports structured AI DM board directives:
//   [CHECK:skill:dc], [START_COMBAT], [GRANT_XP:n], [GRANT_GOLD:n],
//   [GRANT_ITEM:idOrName], [NEXT_SCENE], [GOTO_SCENE:sceneId]
// ============================================================================

window.DnD = window.DnD || {};

window.DnD.DMEngine = (function () {
  const STORAGE_KEY_MODE = 'dnd_th_dm_mode';
  const STORAGE_KEY_API = 'dnd_th_gemini_api_key';
  const STORAGE_KEY_MODEL = 'dnd_th_gemini_model';
  const STORAGE_KEY_BRIDGE_URL = 'dnd_th_bridge_url';

  const DEFAULT_MODEL = 'gemini-2.5-flash';
  const DEFAULT_BRIDGE_URL = 'http://localhost:8000/dm';

  const FALLBACK_MODELS = [
    'gemini-2.5-flash',
    'gemini-2.5-flash-lite',
    'gemini-flash-latest',
    'gemini-flash-lite-latest'
  ];

  const DEPRECATED_MODEL_RE = /(gemini-1\.|gemini-2\.0|gemini-3\.8-flash|gemini-3\.5-flash-lite)/i;
  const sessionStats = { calls: 0, lastModel: '' };

  function sanitizeModelName(m) {
    const clean = (m || '').trim();
    if (!clean || DEPRECATED_MODEL_RE.test(clean)) return DEFAULT_MODEL;
    return clean;
  }

  // ---------------- SETTINGS GETTERS / SETTERS ----------------
  function getApiKey() {
    return localStorage.getItem(STORAGE_KEY_API) || '';
  }

  function setApiKey(key) {
    if (key && key.trim()) localStorage.setItem(STORAGE_KEY_API, key.trim());
    else localStorage.removeItem(STORAGE_KEY_API);
  }

  function getModel() {
    const raw = localStorage.getItem(STORAGE_KEY_MODEL);
    const safe = sanitizeModelName(raw);
    if (raw && raw !== safe) localStorage.setItem(STORAGE_KEY_MODEL, safe);
    return safe;
  }

  function setModel(m) {
    const safe = sanitizeModelName(m);
    localStorage.setItem(STORAGE_KEY_MODEL, safe);
  }

  function getUsageStats() {
    return { ...sessionStats };
  }

  function getBridgeUrl() {
    return localStorage.getItem(STORAGE_KEY_BRIDGE_URL) || DEFAULT_BRIDGE_URL;
  }

  function setBridgeUrl(url) {
    const clean = (url || '').trim();
    if (clean) localStorage.setItem(STORAGE_KEY_BRIDGE_URL, clean);
    else localStorage.setItem(STORAGE_KEY_BRIDGE_URL, DEFAULT_BRIDGE_URL);
  }

  function getBridgeBaseUrl(customUrl) {
    const u = (customUrl || getBridgeUrl() || DEFAULT_BRIDGE_URL).trim().replace(/\/+$/, '');
    return u.endsWith('/dm') ? u.slice(0, -3) : u;
  }

  function getMode() {
    const saved = localStorage.getItem(STORAGE_KEY_MODE);
    if (saved === 'offline' || saved === 'gemini' || saved === 'antigravity') {
      return saved;
    }
    return getApiKey() ? 'gemini' : 'offline';
  }

  function setMode(mode) {
    if (mode === 'offline' || mode === 'gemini' || mode === 'antigravity') {
      localStorage.setItem(STORAGE_KEY_MODE, mode);
    }
  }

  function getStatusInfo() {
    const mode = getMode();
    if (mode === 'antigravity') {
      return {
        mode,
        labelTh: '🚀 AI DM: Antigravity Bridge',
        badgeClass: 'badge-green'
      };
    }
    if (mode === 'gemini') {
      if (getApiKey()) {
        return {
          mode,
          labelTh: `✨ AI DM: Gemini (${getModel()})`,
          badgeClass: 'badge-green'
        };
      }
      return {
        mode,
        labelTh: '⚠️ AI DM: Gemini (ยังไม่ใส่คีย์)',
        badgeClass: ''
      };
    }
    return {
      mode: 'offline',
      labelTh: '📜 DM: โหมดออฟไลน์',
      badgeClass: ''
    };
  }

  // ---------------- GEMINI API CLIENT ----------------
  async function listAvailableModels(apiKey) {
    const key = (apiKey || getApiKey()).trim();
    if (!key) throw new Error('ยังไม่ได้ใส่ API Key');
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`;
    const res = await fetch(url);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error?.message || `HTTP ${res.status}`);
    }
    const models = (data.models || [])
      .filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
      .map(m => String(m.name || '').replace(/^models\//, ''))
      .filter(name =>
        name.includes('gemini') &&
        !/(embedding|aqa|tts|image|audio|video|robotics|computer-use|deep-research|live|dialog|vision|learnlm|gemini-1\.|gemini-2\.0)/i.test(name)
      );

    models.sort((a, b) => {
      const score = (n) => {
        let s = 0;
        if (n.includes('flash')) s += 20;
        if (n === 'gemini-2.5-flash') s += 25;
        if (n === 'gemini-2.5-flash-lite') s += 22;
        if (n === 'gemini-flash-latest') s += 18;
        if (n === 'gemini-flash-lite-latest') s += 16;
        if (n.includes('2.5')) s += 12;
        if (n.includes('3.')) s += 8;
        if (n.includes('latest')) s += 6;
        if (n.includes('lite')) s += 4;
        if (n.includes('exp') || n.includes('preview')) s -= 6;
        return s;
      };
      return score(b) - score(a);
    });
    return models;
  }

  async function callModel({ apiKey, model, systemPrompt, userPrompt, maxTokens = 4096, disableThinkingConfig = false }) {
    const safeModel = sanitizeModelName(model);
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(safeModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const generationConfig = {
      temperature: 0.85,
      maxOutputTokens: maxTokens
    };
    // Prevent Gemini 2.5 Flash thinking tokens from exhausting maxOutputTokens and returning empty visible text
    if (!disableThinkingConfig && /^gemini-2\.5-flash$/i.test(safeModel)) {
      generationConfig.thinkingConfig = {
        thinkingBudget: maxTokens <= 2048 ? 0 : 1024
      };
    }
    const body = {
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig,
      safetySettings: [
        { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
        { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_ONLY_HIGH' },
        { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_ONLY_HIGH' },
        { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' }
      ]
    };
    if (systemPrompt) {
      body.systemInstruction = { parts: [{ text: systemPrompt }] };
    }

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 35000) : null;
    let res;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        ...(controller ? { signal: controller.signal } : {})
      });
    } catch (fetchErr) {
      if (fetchErr && fetchErr.name === 'AbortError') {
        const err = new Error('หมดเวลาเชื่อมต่อ Gemini API (Timeout 35s)');
        err.status = 408;
        throw err;
      }
      throw fetchErr;
    } finally {
      if (timer) clearTimeout(timer);
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data?.error?.message || `HTTP ${res.status}`;
      if (!disableThinkingConfig && res.status === 400 && /thinking/i.test(msg)) {
        return callModel({ apiKey, model: safeModel, systemPrompt, userPrompt, maxTokens, disableThinkingConfig: true });
      }
      const err = new Error(msg);
      err.status = res.status;
      throw err;
    }

    const parts = data?.candidates?.[0]?.content?.parts || [];
    const text = parts
      .filter(p => !p.thought && typeof p.text === 'string')
      .map(p => p.text)
      .join('\n')
      .trim();

    if (!text) {
      const finish = data?.candidates?.[0]?.finishReason || data?.promptFeedback?.blockReason || 'UNKNOWN';
      const err = new Error(`ไม่ได้รับข้อความตอบกลับ (finishReason: ${finish})`);
      err.status = 500;
      throw err;
    }
    return text;
  }

  async function testConnection(apiKey, preferredModel) {
    const key = (apiKey || getApiKey()).trim();
    if (!key) return { ok: false, error: 'กรุณาวาง Gemini API Key ก่อนครับ' };

    let discovered = [];
    try {
      discovered = await listAvailableModels(key);
    } catch (e) {
      return { ok: false, error: explainError(e), rawError: e.message };
    }

    const cleanPreferred = preferredModel && !DEPRECATED_MODEL_RE.test(preferredModel)
      ? preferredModel.trim()
      : '';

    const candidates = Array.from(new Set([
      ...(cleanPreferred ? [cleanPreferred] : []),
      ...discovered.slice(0, 6),
      ...FALLBACK_MODELS
    ])).filter(Boolean);

    const attempts = [];
    let firstErr = null;
    let lastMeaningfulErr = null;
    for (const m of candidates) {
      try {
        const reply = await callModel({
          apiKey: key,
          model: m,
          systemPrompt: 'ตอบสั้นๆ 1 ประโยคเป็นภาษาไทยในบทบาท Dungeon Master',
          userPrompt: 'สวัสดีท่าน DM พร้อมเริ่มการผจญภัยหรือยัง?',
          maxTokens: 2048
        });
        setApiKey(key);
        setModel(m);
        setMode('gemini');
        return { ok: true, model: m, availableModels: discovered, sampleReply: reply };
      } catch (err) {
        if (!firstErr) firstErr = err;
        const isNotFound = err.status === 404 || /not found|no longer available/i.test(err.message);
        if (!isNotFound || !lastMeaningfulErr) lastMeaningfulErr = err;
        attempts.push({ model: m, error: err.message });
        if (/API key not valid|API_KEY_INVALID|permission/i.test(err.message)) {
          break;
        }
      }
    }

    const primaryErr = lastMeaningfulErr || firstErr || new Error('ไม่ทราบสาเหตุ');
    return {
      ok: false,
      availableModels: discovered,
      attempts,
      error: explainError(primaryErr),
      rawError: primaryErr.message
    };
  }

  function explainError(err) {
    const m = (err && err.message) ? err.message : String(err || '');
    if (/API key not valid|API_KEY_INVALID/i.test(m)) {
      return 'API Key ไม่ถูกต้อง — ลองคัดลอกคีย์ใหม่จาก Google AI Studio (ต้องขึ้นต้นด้วย AIza และไม่มีช่องว่างเกิน)';
    }
    if (/Timeout|หมดเวลาเชื่อมต่อ/i.test(m)) {
      return 'เซิร์ฟเวอร์ Gemini ตอบช้าเกินกำหนด (Timeout) — ลองส่งข้อความอีกครั้ง หรือสลับไปใช้โมเดล gemini-2.5-flash-lite ครับ';
    }
    if (/503|overloaded|high demand|UNAVAILABLE/i.test(m)) {
      return 'เซิร์ฟเวอร์ Google กำลังหนาแน่นชั่วคราว (503) — รอสัก 10–15 วินาทีแล้วลองกดทดสอบใหม่ได้เลยครับ';
    }
    if (/quota|limit:\s*0|429|RESOURCE_EXHAUSTED/i.test(m)) {
      return 'ติดลิมิตโควตา API (429 / Quota Exceeded) — โควตาฟรีของโปรเจกต์นี้อาจเต็มชั่วคราว หรือยังไม่ได้เปิดสิทธิ์ใช้งานโมเดลนี้ (เช็กที่ aistudio.google.com → Usage & Billing)';
    }
    if (/Failed to fetch|NetworkError/i.test(m)) {
      return 'เชื่อมต่อเครือข่ายไม่ได้ (Failed to fetch) — เช็กอินเทอร์เน็ต หรือส่วนขยายบล็อกโฆษณา/VPN ในเบราว์เซอร์';
    }
    if (/404|not found|no longer available/i.test(m)) {
      return 'ไม่พบโมเดลนี้หรือถูกยกเลิกแล้ว — ระบบจะเลือกโมเดลรุ่นใหม่ (เช่น gemini-2.5-flash) ให้อัตโนมัติ ลองกดทดสอบอีกครั้งครับ';
    }
    return m || 'เชื่อมต่อไม่สำเร็จ';
  }

  // ---------------- ANTIGRAVITY LOCAL BRIDGE CLIENT ----------------
  async function checkBridgeHealth(customUrl) {
    const base = getBridgeBaseUrl(customUrl);
    try {
      const res = await fetch(`${base}/health`, { method: 'GET' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        return { ok: false, error: data.error || `HTTP ${res.status}` };
      }
      return data;
    } catch (e) {
      return {
        ok: false,
        offline: true,
        error: `ติดต่อ Antigravity Bridge ที่ ${base} ไม่ได้ — กรุณาดับเบิลคลิกเปิดไฟล์ start_dm_bridge.bat ค้างไว้ก่อนครับ`
      };
    }
  }

  async function testBridgeConnection(customUrl, overrideApiKey, overrideModel) {
    const targetUrl = (customUrl || getBridgeUrl() || DEFAULT_BRIDGE_URL).trim();
    const base = getBridgeBaseUrl(targetUrl);
    const key = (overrideApiKey !== undefined ? overrideApiKey : getApiKey()).trim();
    const model = (overrideModel !== undefined ? overrideModel : getModel()).trim();

    const health = await checkBridgeHealth(targetUrl);
    if (!health.ok) {
      return { ok: false, error: health.error, health };
    }
    if (!health.sdk_installed) {
      return {
        ok: false,
        error: `พบเซิร์ฟเวอร์ Bridge แล้ว แต่ยังไม่ได้ติดตั้งแพ็กเกจ google-antigravity (${health.sdk_error || ''})`,
        health
      };
    }

    try {
      const res = await fetch(`${base}/dm/test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: key, model })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        return {
          ok: false,
          error: data.error || `ทดสอบ Agent ไม่สำเร็จ (HTTP ${res.status})`,
          health
        };
      }
      setBridgeUrl(targetUrl);
      if (key) setApiKey(key);
      if (model) setModel(model);
      setMode('antigravity');
      return {
        ok: true,
        sampleReply: data.sampleReply,
        adventuresCount: data.adventuresCount || 0,
        adventures: data.adventures || [],
        memoryEntries: data.memoryEntries || 0,
        health
      };
    } catch (e) {
      return {
        ok: false,
        error: `เชื่อมต่อ Bridge ไม่สำเร็จ: ${e.message}`,
        health
      };
    }
  }

  async function getBridgeMemory(customUrl) {
    const base = getBridgeBaseUrl(customUrl);
    const res = await fetch(`${base}/memory`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }

  async function clearBridgeMemory(customUrl) {
    const base = getBridgeBaseUrl(customUrl);
    const res = await fetch(`${base}/memory`, { method: 'DELETE' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }

  function getWeaponProperties(w) {
    const props = Array.isArray(w.properties) ? [...w.properties] : [];
    const hasProp = (kw) => props.some(p => String(p).toLowerCase().includes(kw));
    if (w.type === 'ranged' && !hasProp('ranged')) props.unshift('Ranged');
    if ((w.id === 'shortbow' || w.id === 'light_crossbow') && !hasProp('two-handed')) props.push('Two-Handed');
    if (w.ability === 'finesse' && !hasProp('finesse')) props.push('Finesse');
    return props;
  }

  function summarizeParty(party) {
    const rules = window.DnD.RULES || {};
    const spellsDb = window.DnD.SPELLS || {};
    const fmtMod = (m) => (window.DnD.Character?.formatMod ? window.DnD.Character.formatMod(m || 0) : ((m || 0) >= 0 ? `+${m || 0}` : `${m || 0}`));
    return (party || []).filter(Boolean).map(c => {
      let d;
      try {
        d = window.DnD.Character.compute(c);
      } catch (err) {
        console.warn('[summarizeParty fallback]', err);
        d = {
          race: { nameTh: '' },
          cls: { nameTh: '', features: [] },
          mods: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
          maxHp: c.maxHp || c.hp || 10,
          ac: 10,
          weaponStats: [],
          spellAttackBonus: null,
          spellSaveDC: null
        };
      }
      const weapons = (d.weaponStats || []).map(w => {
        const props = getWeaponProperties(w);
        const isLight = props.some(p => /\blight\b/i.test(String(p)));
        return {
          id: w.id,
          nameTh: w.nameTh,
          type: w.type || 'melee',
          hitBonus: fmtMod(w.hitBonus),
          damage: w.damageFormula,
          baseDamage: w.damage,
          damageType: w.damageType || '',
          rangeFt: w.rangeFt || 5,
          properties: props,
          isLight
        };
      });
      const lightWeaponsCount = weapons.filter(w => w.isLight && w.type !== 'ranged').length;
      const weaponsSummary = weapons.map(w => {
        const propStr = w.properties.length ? ` [${w.properties.join(', ')}]` : '';
        return `${w.nameTh} (โจมตี ${w.hitBonus}, ดาเมจ ${w.damage} ${w.damageType}${propStr})`;
      }).join('; ');

      const itemsSummary = (c.inventory || [])
        .map(entry => {
          const it = rules.items?.[entry.id];
          const label = it ? it.nameTh : (entry.nameTh || entry.id);
          return entry.qty > 1 ? `${label} x${entry.qty}` : label;
        })
        .slice(0, 6)
        .join(', ');

      const allSpellIds = Array.from(new Set([...(c.cantripsKnown || c.cantrips || []), ...(c.spellsKnown || [])]));
      const spellsList = allSpellIds.slice(0, 8).map(sid => {
        const sp = spellsDb[sid];
        if (!sp) return sid;
        const lvl = sp.level === 0 ? 'Cantrip' : `Lv.${sp.level}`;
        const bits = [];
        if (sp.castingTime && sp.castingTime !== '1 Action') bits.push(sp.castingTime);
        if (sp.rollType === 'attack' && sp.damage) bits.push(`โจมตีเวท ${sp.damage}`);
        else if (sp.rollType === 'save' && sp.damage) bits.push(`${(sp.saveAbility || '').toUpperCase()} Save ${sp.damage}`);
        else if (sp.rollType === 'auto_hit' && sp.damage) bits.push(`โดนแน่นอน ${sp.damage}`);
        else if (sp.healDice) bits.push(`ฮีล ${sp.healDice}+mod`);
        else if (sp.rollType === 'sleep' && sp.damage) bits.push(`นิทรา ${sp.damage} HP`);
        else if (sp.rollType === 'buff') bits.push('บัฟ');
        else if (sp.rollType === 'stabilize') bits.push('ยื้อชีวิต 0 HP');
        else if (sp.rollType === 'utility') bits.push('อเนกประสงค์');
        return `${sp.nameTh} (${lvl}${bits.length ? ': ' + bits.join(', ') : ''})`;
      });
      const spellMetaParts = [];
      if (d.spellAttackBonus !== null && d.spellAttackBonus !== undefined) {
        spellMetaParts.push(`โจมตีเวท ${fmtMod(d.spellAttackBonus)}, Save DC ${d.spellSaveDC}`);
      }
      if (c.spellSlotsMax && Object.keys(c.spellSlotsMax).length > 0) {
        const slotStr = Object.keys(c.spellSlotsMax)
          .map(lv => `Lv.${lv} ${(c.spellSlotsCurrent?.[lv] ?? c.spellSlotsMax[lv])}/${c.spellSlotsMax[lv]}`)
          .join(', ');
        spellMetaParts.push(`ช่องเวท: ${slotStr}`);
      }
      const spellsSummary = spellsList.length
        ? `${spellMetaParts.length ? `[${spellMetaParts.join(' | ')}] ` : ''}${spellsList.join('; ')}`
        : '';

      const abilityModsSummary = ['str', 'dex', 'con', 'int', 'wis', 'cha']
        .map(ab => `${ab.toUpperCase()} ${fmtMod(d.mods[ab])}`)
        .join(', ');

      const featuresSummary = (d.cls.features || [])
        .filter(f => f.level <= (c.level || 1))
        .map(f => f.name)
        .slice(0, 4)
        .join(', ');

      return {
        id: c.id,
        name: c.name,
        raceTh: d.race.nameTh,
        classTh: d.cls.nameTh,
        level: c.level,
        hp: c.hp,
        maxHp: d.maxHp,
        ac: d.ac,
        shield: !!c.shield,
        gold: c.gold || 0,
        abilityModsSummary,
        weapons,
        weaponsSummary,
        dualWieldReady: lightWeaponsCount >= 2,
        itemsSummary,
        spellsSummary,
        featuresSummary
      };
    });
  }

  function normalizeCombatantItem(item, defaultIsEnemy = false) {
    if (!item) return null;
    if (typeof item === 'string') {
      const clean = item.trim();
      return clean ? { name: clean, initiative: null, hp: null, maxHp: null, isEnemy: defaultIsEnemy, alive: true } : null;
    }
    const name = String(item.name || item.charName || item.label || '').trim();
    if (!name) return null;
    const hp = typeof item.hp === 'number' ? item.hp : null;
    const maxHp = typeof item.maxHp === 'number' ? item.maxHp : null;
    const alive = item.alive !== undefined ? !!item.alive : (hp === null ? true : hp > 0);
    return {
      name,
      initiative: item.initiative !== undefined && item.initiative !== null ? item.initiative : null,
      hp,
      maxHp,
      isEnemy: item.isEnemy !== undefined ? !!item.isEnemy : defaultIsEnemy,
      alive
    };
  }

  function normalizeCombatBlockContext(rawCtx, combatState) {
    const src = rawCtx || combatState?.combatBlockContext || null;
    if (!src || typeof src !== 'object') return null;
    const activeBlockHeroes = (src.activeBlockHeroes || [])
      .map(x => normalizeCombatantItem(x, false))
      .filter(Boolean);
    const followingMonsters = (src.followingMonsters || [])
      .map(x => normalizeCombatantItem(x, true))
      .filter(Boolean);
    const initiativeOrder = (src.initiativeOrder || [])
      .map(x => normalizeCombatantItem(x, !!x?.isEnemy))
      .filter(Boolean);
    if (!activeBlockHeroes.length && !followingMonsters.length && !initiativeOrder.length) {
      return null;
    }
    return {
      round: src.round || combatState?.round || 1,
      activeBlockHeroes,
      followingMonsters,
      initiativeOrder
    };
  }

  function formatCombatBlockPromptSection(ctx) {
    if (!ctx) return '';
    const fmtEntry = (e) => {
      const initStr = e.initiative !== null && e.initiative !== undefined ? ` [Init ${e.initiative}]` : '';
      const hpStr = (e.hp !== null && e.maxHp !== null) ? ` (HP ${e.hp}/${e.maxHp})` : '';
      const deadStr = e.alive === false ? ' [พ่ายแพ้]' : '';
      return `${e.name}${initStr}${hpStr}${deadStr}`;
    };
    const heroesLine = ctx.activeBlockHeroes.length
      ? ctx.activeBlockHeroes.map((h, i) => `${i + 1}. ${fmtEntry(h)}`).join(' → ')
      : '(ไม่มีฮีโร่ในช่วงคิวนี้)';
    const monstersLine = ctx.followingMonsters.length
      ? ctx.followingMonsters.map((m, i) => `${i + 1}. ${fmtEntry(m)}`).join(' → ')
      : '(ไม่มีมอนสเตอร์ที่ต้องลงมือต่อจากช่วงคิวนี้ทันที)';
    const orderLine = ctx.initiativeOrder.length
      ? ctx.initiativeOrder.map(o => `${o.isEnemy ? '👹' : '🛡️'}${fmtEntry(o)}`).join(' → ')
      : '';

    return `\n\n=== บริบทช่วงคิวการต่อสู้ (Automatic Initiative Block — รอบที่ ${ctx.round}) ===
- ลำดับ Initiative ทั้งหมด: ${orderLine || '(ดูตามสถานะการต่อสู้)'}
- ฮีโร่ใน Block ปัจจุบัน (ตัดสินเรียงจาก Initiative สูงไปต่ำ): ${heroesLine}
- มอนสเตอร์ที่ต้องลงมือทันทีหลัง Block นี้ (followingMonsters): ${monstersLine}
⚠️ กติกา Block Combat (Option 3) ที่ต้องทำในคำตอบนี้:
  1. บรรยายและตัดสินการกระทำของฮีโร่ทุกคนใน Block ปัจจุบันเรียงตามลำดับ Initiative อย่างเคร่งครัด
  2. หากฮีโร่ลำดับก่อนหน้ากำจัดเป้าหมายที่ฮีโร่ลำดับถัดมาใน Block เดียวกันเล็งไว้แล้ว ให้เปลี่ยนเป้าหมายของฮีโร่คนถัดมาไปยังศัตรูที่ยังมีชีวิตใกล้ที่สุดอย่างแนบเนียน (หรือปรับแผนเชิงกลยุทธ์) เพื่อไม่ให้เสียเทิร์นเปล่า
  3. ทันทีที่จบการกระทำของฮีโร่ใน Block นี้ ให้บรรยายและตัดสินเทิร์นของมอนสเตอร์ใน followingMonsters ทุกตัวที่ยังมีชีวิตอยู่ **ในคำตอบเดียวกันนี้ทันที!**
  4. ใส่แท็กคำสั่งให้ตรงชื่อเป๊ะๆ ([ENEMY_DAMAGE:ชื่อศัตรู:จำนวน], [ENEMY_DEFEATED:ชื่อศัตรู], [DAMAGE:ชื่อฮีโร่:จำนวน], [HEAL:ชื่อฮีโร่:จำนวน], [END_COMBAT]) เพื่อให้แถบลำดับเทิร์นอัปเดตและเลื่อนคิวอัตโนมัติ!`;
  }

  async function callAntigravityBridge({ campaign, scene, party, combatState, combatBlockContext = null, history, playerName, playerText }) {
    const url = getBridgeUrl();
    const partySummary = summarizeParty(party);
    const normalizedBlock = normalizeCombatBlockContext(combatBlockContext, combatState);

    const scenesList = campaign && campaign.scenes
      ? Object.values(campaign.scenes).map(s => ({ id: s.id, titleTh: s.titleTh }))
      : [];

    const payload = {
      campaign: {
        id: campaign?.id || '',
        titleTh: campaign?.titleTh || '',
        synopsisTh: campaign?.synopsisTh || '',
        dmWorldNotes: campaign?.dmWorldNotes || ''
      },
      scene: {
        id: scene?.id || '',
        titleTh: scene?.titleTh || '',
        locationTh: scene?.locationTh || '',
        dmHint: scene?.dmHint || '',
        narrationTh: scene?.narrationTh || ''
      },
      scenesList,
      party: partySummary,
      combatState: {
        active: !!(combatState && combatState.active),
        round: combatState?.round || 0,
        enemies: (combatState?.enemies || []).map(e => ({
          name: e.name,
          hp: e.hp,
          maxHp: e.maxHp,
          alive: e.hp > 0
        }))
      },
      combatBlockContext: normalizedBlock,
      history: (history || []).slice(-10).map(h => ({
        type: h.type,
        sender: h.sender || '',
        text: h.text || ''
      })),
      playerName,
      playerText,
      apiKey: getApiKey(),
      model: getModel()
    };

    let res;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch (e) {
      throw new Error(`ติดต่อ Antigravity Bridge (${url}) ไม่ได้ — โปรดตรวจสอบว่าเปิดไฟล์ start_dm_bridge.bat ค้างไว้แล้ว`);
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      throw new Error(data.error || `Bridge ตอบกลับผิดพลาด (HTTP ${res.status})`);
    }
    return {
      rawText: data.reply || '',
      memoryAdded: data.memoryAdded || []
    };
  }

  // ---------------- PROMPTS & OFFLINE FALLBACK ----------------
  function buildSystemPrompt(campaign, scene, party, combatState, combatBlockContext = null) {
    const partySummary = summarizeParty(party).map(p => {
      const wep = p.weaponsSummary ? `\n    • อาวุธ: ${p.weaponsSummary}${p.dualWieldReady ? ' (ถืออาวุธเบาคู่ได้)' : ''}` : '';
      const sp = p.spellsSummary ? `\n    • เวทมนตร์: ${p.spellsSummary}` : '';
      const gear = p.itemsSummary ? `\n    • กระเป๋า: ${p.itemsSummary}` : '';
      const feat = p.featuresSummary ? `\n    • ความสามารถ: ${p.featuresSummary}` : '';
      return `- ${p.name} (${p.raceTh} / ${p.classTh} Lv.${p.level}) HP ${p.hp}/${p.maxHp}, AC ${p.ac}${p.shield ? ' (ถือโล่)' : ''}, ทอง ${p.gold} gp | โบนัสค่าพลัง: ${p.abilityModsSummary}${wep}${sp}${gear}${feat}`;
    }).join('\n');

    const enemyStr = combatState && combatState.active && combatState.enemies && combatState.enemies.length
      ? ' | คู่ต่อสู้: ' + combatState.enemies.map(e => `${e.name} (HP ${e.hp}/${e.maxHp}${e.hp <= 0 ? ' - พ่ายแพ้' : ''})`).join(', ')
      : '';

    const normalizedBlock = normalizeCombatBlockContext(combatBlockContext, combatState);
    const blockSection = formatCombatBlockPromptSection(normalizedBlock);

    return `คุณคือ "Dungeon Master (DM)" ของเกมกระดาน **Dungeons & Dragons 5e** ภาษาไทย ดำเนินเกมตามคู่มือ *Player's Handbook* (Theater of the Mind — DM บรรยายโลก → ผู้เล่นพิมพ์สิ่งที่อยากทำอย่างอิสระ → ทอยเต๋า 5e → DM เล่าผลต่อ)

หลักการทำหน้าที่ DM โต๊ะจริง:
1. **การเล่นแบบพิมพ์อิสระ 100% (Pure Typing + Read-Only Character Sheet):**
   - ทุกการกระทำเกิดจากการพิมพ์เล่าอย่างสร้างสรรค์ของผู้เล่น ใบตัวละครฝั่งขวาเป็น **เอกสารอ้างอิงแบบอ่านอย่างเดียว (Read-Only)** ไม่มีปุ่มคลิกโจมตีหรือคลิกทอยบนใบตัวละคร (ห้ามบอกผู้เล่นให้คลิกใบตัวละครหรือกด "+ พิมพ์")
   - ตอบเป็น **ภาษาไทยที่อ่านสนุก เห็นภาพ** (1–3 ย่อหน้ากระชับ) ห้ามบังคับเนื้อเรื่องเป็นเส้นตรงและห้ามทำช้อยส์ 1-2-3 แบบเกมคอม — ตอบรับแผนสร้างสรรค์ทุกแบบด้วยหลัก "ได้สิ! ลองทอยดู..." (Rule of Cool)
2. **สั่งทอยเต๋าให้ชัดเจนทุกครั้งที่ต้องทอย:**
   - เมื่อการกระทำที่ผู้เล่นพิมพ์ต้องทอยลูกเต๋า (Attack Roll, Damage Roll, Ability Check หรือ Saving Throw) ให้ **ระบุชัดเจนเสมอว่าต้องทอยเต๋าลูกไหนและบวกโบนัสเท่าไร** ตามค่าตัวละคร (เช่น *"ทอย d20 +5 โจมตี (ถ้าโดนทอยดาเมจ 1d8+3)"* หรือ *"ทอย d20 +4 ทักษะลอบเร้น DC 12"*) เพื่อให้ผู้เล่นกดทอยจากถาดเต๋าฝั่งซ้าย (d4–d20 + Adv / ปกติ / Dis) หรือถ้าผู้เล่นแนบ [ผลการทอยลูกเต๋า] มาแล้ว ให้ตัดสินและเล่าผลต่อทันที! (Nat 20 ยิ่งใหญ่สุดเท่ / Nat 1 ฮาแตกแต่เปิดจังหวะแก้เกม)
3. **กฎการถืออาวุธคู่ (Two-Weapon Fighting — PHB บทที่ 9):**
   - เมื่อฮีโร่ถือ **อาวุธประชิดที่มีคุณสมบัติ Light ทั้งสองมือ** (เช่น มีดสั้น 2 เล่ม หรือ ขวานขว้าง + มีดสั้น) และใช้ **Action** โจมตีด้วยมือหลัก สามารถใช้ **Bonus Action** โจมตีเพิ่มอีก 1 ครั้งด้วยอาวุธ Light มือรองได้
   - **ดาเมจมือรอง:** ห้ามบวกโบนัสค่าพลังที่เป็นบวก (Positive Ability Modifier) เข้ากับดาเมจมือรอง ให้ทอยเฉพาะลูกเต๋าดาเมจพื้นฐานของอาวุธนั้น (เช่น 1d4 หรือ 1d6) เว้นแต่ตัวละครมี Fighting Style: Two-Weapon Fighting (หรือโบนัสค่าพลังติดลบ) — หากผู้เล่นพิมพ์โจมตีสองมือ ให้อธิบายกติกาและบอกลูกเต๋าที่ต้องทอยทั้งมือหลักและมือรองอย่างชัดเจน (และเตือนสุภาพๆ หากอาวุธไม่ได้เป็น Light ทั้งสองข้าง)
4. **การต่อสู้ระบบ Initiative Block อัตโนมัติ (Option 3 — Handbook บทที่ 9):**
   - คุณเป็นคนคุมมอนสเตอร์เองทั้งหมด! เปิดฉากสู้ด้วย [ENCOUNTER:ชื่อศัตรู1:HP,ชื่อศัตรู2:HP]
   - ในการต่อสู้ ฮีโร่ที่คิวติดกันก่อนถึงคิวมอนสเตอร์จะส่งแผนรวมกันเป็น **Block** เรียงตาม Initiative จากสูงไปต่ำ
   - **ตัดสินเรียงตาม Initiative อย่างเคร่งครัด:** หากฮีโร่ลำดับก่อนหน้ากำจัดเป้าหมายที่ฮีโร่ลำดับถัดมาใน Block เดียวกันเล็งไว้ ให้ปรับเป้าหมายของฮีโร่คนถัดมาไปยังศัตรูที่ยังมีชีวิตใกล้ที่สุดอย่างลื่นไหล (หรือปรับตำแหน่งเชิงกลยุทธ์) เพื่อไม่ให้เสียเทิร์นเปล่า
   - **คุมมอนสเตอร์โต้กลับทันทีในข้อความเดียวกัน:** หลังจบการกระทำของฮีโร่ทุกคนใน Block ปัจจุบัน ให้บรรยายและตัดสินเทิร์นของมอนสเตอร์ทุกตัวใน followingMonsters (มอนสเตอร์ที่คิวอยู่ถัดจาก Block นี้ก่อนถึงฮีโร่คนถัดไป) **ในคำตอบนี้ทันที** พร้อมใส่แท็กผลลัพธ์ให้ครบเพื่ออัปเดตและเลื่อนคิวอัตโนมัติ
5. ถ้าผู้เล่นส่ง [ถาม DM] ให้บรรยายสภาพแวดล้อม ระยะห่างคร่าวๆ และจุดน่าสนใจรอบตัว / ถ้าส่ง [แผนรวมทั้งปาร์ตี้] ให้ร้อยเรียงแผนของทุกคนเข้าเป็นฉากเดียว
6. ปิดท้ายด้วยคำถามปลายเปิด ("พวกคุณจะทำอะไรต่อ?" หรือชี้คิวฮีโร่กลุ่มถัดไปเมื่ออยู่ในฉากต่อสู้)
7. แท็กคำสั่งท้ายข้อความ (ใส่เฉพาะเมื่อเกิดเหตุการณ์นั้นจริง และสะกดชื่อฮีโร่/ศัตรูให้ตรงเป๊ะ):
   - สั่งทอยสกิล: [CHECK:skillId:DC] หรือ [CHECK:skillId:DC:adv] / [CHECK:skillId:DC:dis]
   - อัปเดตชื่อสถานที่เมื่อเดินทางไปที่ใหม่: [LOCATION:ชื่อสถานที่ปัจจุบัน]
   - เปิด/คุม/จบการต่อสู้: [ENCOUNTER:ชื่อ1:HP1,ชื่อ2:HP2] / [ENEMY_DAMAGE:ชื่อ:จำนวน] / [ENEMY_DEFEATED:ชื่อ] / [END_COMBAT]
   - แรงบันดาลใจ & HP ฮีโร่: [GRANT_INSPIRATION:ชื่อตัวละคร] / [DAMAGE:ชื่อตัวละคร:จำนวน] / [HEAL:ชื่อตัวละคร:จำนวน]
   - กางภาพแผนที่หรือมอนสเตอร์จากหนังสือลงโต๊ะ: [SHOW_HANDOUT:handoutId] (เช่น [SHOW_HANDOUT:map_phandalin], [SHOW_HANDOUT:art_goblins])
   - รางวัล: [GRANT_XP:50], [GRANT_GOLD:15], [GRANT_ITEM:ชื่อไอเทม]

แคมเปญ: ${campaign?.titleTh || 'D&D 5e'}
ข้อมูลโลกและ NPC: ${campaign?.dmWorldNotes || campaign?.synopsisTh || ''}
สถานที่ปัจจุบัน: ${scene?.locationTh || 'ไม่ระบุ'} (${scene?.titleTh || ''})
สถานะการต่อสู้: ${combatState && combatState.active ? 'กำลังต่อสู้ รอบ ' + combatState.round + enemyStr : 'สำรวจ / พูดคุย'}
ปาร์ตี้:
${partySummary}${blockSection}`;
  }

  function buildOfflineResponse(playerName, playerText, scene, combatState = null, combatBlockContext = null) {
    const safeText = String(playerText || '');
    const t = safeText.toLowerCase();
    const locName = scene?.locationTh || 'พื้นที่ปัจจุบัน';
    const emptyRewards = { xp: 0, gold: 0, items: [] };
    const base = {
      suggestedCheck: null,
      triggerCombat: false,
      encounterEnemies: [],
      enemyDamage: [],
      enemyDefeated: [],
      endCombat: false,
      newLocation: null,
      handouts: [],
      rewards: emptyRewards,
      inspirations: [],
      hpEffects: [],
      sceneChange: null,
      memoryAdded: []
    };

    const blockCtx = normalizeCombatBlockContext(combatBlockContext, combatState);

    if (/อาวุธคู่|ถือคู่|สองมือ|มือคู่|มีดคู่|ขวานคู่|มือรอง|dual|two-weapon|off-hand/.test(t)) {
      return {
        ...base,
        text: `*(โหมด DM ออฟไลน์ — กฎถืออาวุธคู่ PHB)* **${playerName}** พยายามโจมตีด้วยอาวุธคู่!\n• ตามกฎ **Two-Weapon Fighting (D&D 5e)**: ต้องถืออาวุธประชิดคุณสมบัติ **Light** ทั้งสองมือ → ใช้ **Action** ทอยโจมตีมือหลัก (**d20 + โบนัสโจมตี**, ดาเมจ **ลูกเต๋าอาวุธ + โบนัสค่าพลัง**) แล้วใช้ **Bonus Action** ทอยโจมตีมือรอง (**d20 + โบนัสโจมตี**, ดาเมจ **เฉพาะลูกเต๋าพื้นฐานของอาวุธ ไม่บวกโบนัสค่าพลังที่เป็นบวก**)\n\n🎲 ดูตัวเลขจากใบตัวละครฝั่งขวาแล้วทอยเต๋าจาก **ถาดเต๋าฝั่งซ้าย (d4–d20 + Adv/ปกติ/Dis)** ได้เลยครับ — หากต้องการให้ AI DM ตัดสินสดและคุมมอนสเตอร์อัตโนมัติ กดเปิดได้ที่ **⚙️ ตั้งค่า DM**!`
      };
    }

    if (blockCtx || (combatState && combatState.active)) {
      const roundNum = blockCtx?.round || combatState?.round || 1;
      const heroesStr = blockCtx?.activeBlockHeroes?.length
        ? blockCtx.activeBlockHeroes.map(h => h.name).join(' → ')
        : playerName;
      const monstersStr = blockCtx?.followingMonsters?.length
        ? blockCtx.followingMonsters.map(m => m.name).join(', ')
        : (combatState?.enemies || []).filter(e => e.hp > 0).map(e => e.name).join(', ');
      return {
        ...base,
        text: `*(โหมด DM ออฟไลน์ — ฉากต่อสู้ รอบที่ ${roundNum})* รับทราบแผนของช่วงคิว **${heroesStr}** แล้ว!\n• ดูค่าโบนัสโจมตีและลูกเต๋าดาเมจจากใบตัวละครฝั่งขวา แล้วกดทอย **d20** + ลูกเต๋าดาเมจจาก **🎲 ถาดเต๋าฝั่งซ้าย** (เลือก \`Adv / ปกติ / Dis\` ข้างถาดเต๋าได้เลย)\n${monstersStr ? `• ศัตรูที่รอลงมือโต้กลับหลังช่วงคิวนี้: **${monstersStr}**\n` : ''}\n💡 เปิด **🚀 Antigravity Bridge** หรือ **✨ Gemini API** ที่ **⚙️ ตั้งค่า DM** เพื่อให้ AI DM ตัดสินลำดับ Initiative Block, ปรับเป้าหมายอัตโนมัติ และคุมมอนสเตอร์โต้กลับให้ครบในรอบเดียวครับ!`
      };
    }

    if (t.includes('[ถาม dm]') || t.includes('มีอะไรบ้าง') || t.includes('รอบๆ')) {
      return {
        ...base,
        text: `*(โหมด DM ออฟไลน์)* คุณกวาดสายตามองรอบ **${locName}** — มีโต๊ะไม้ เตาผิง เงาตามมุมห้อง และข้าวของรอบตัวที่พอหยิบมาใช้ในแผนได้\n\n💡 หากอยากให้ DM ตอบรับจินตนาการและคุมโลก D&D 5e แบบโต๊ะจริงเต็มตัว กด **⚙️ ตั้งค่า DM** เพื่อเปิดใช้ **🚀 Antigravity Bridge** หรือ **✨ Gemini API** ได้เลยครับ!`
      };
    }
    if (t.includes('สำรวจ') || t.includes('มอง') || t.includes('หา') || t.includes('ตรวจ')) {
      return {
        ...base,
        text: `*(โหมด DM ออฟไลน์)* **${playerName}** กวาดสายตาสำรวจบริเวณ **${locName}** อย่างถี่ถ้วน... ลองดูโบนัส **การสังเกต (Perception)** บนใบตัวละครฝั่งขวา แล้วทอย **d20** จากถาดเต๋าฝั่งซ้าย (DC 12)!`,
        suggestedCheck: { skill: 'perception', dc: 12, rollMode: 'normal', labelTh: 'การสังเกต (Perception DC 12)' }
      };
    }
    if (t.includes('คุย') || t.includes('ถาม') || t.includes('เจรจา') || t.includes('ต่อรอง') || t.includes('หลอก')) {
      return {
        ...base,
        text: `*(โหมด DM ออฟไลน์)* **${playerName}** เอ่ยปากพูดคุย ผู้คนรอบข้างหันมาฟังคำพูดของคุณ ลองดูโบนัส **การเจรจาโน้มน้าว (Persuasion)** บนใบตัวละครฝั่งขวา แล้วทอย **d20** จากถาดเต๋าฝั่งซ้าย (DC 12)!`,
        suggestedCheck: { skill: 'persuasion', dc: 12, rollMode: 'normal', labelTh: 'เจรจาโน้มน้าว (Persuasion DC 12)' }
      };
    }
    if (t.includes('ซ่อน') || t.includes('ย่อง') || t.includes('แอบ') || t.includes('ปีน')) {
      return {
        ...base,
        text: `*(โหมด DM ออฟไลน์)* **${playerName}** เคลื่อนไหวอย่างคล่องแคล่ว ลองดูโบนัส **ลอบเร้น (Stealth)** บนใบตัวละครฝั่งขวา แล้วทอย **d20** จากถาดเต๋าฝั่งซ้าย (DC 12)!`,
        suggestedCheck: { skill: 'stealth', dc: 12, rollMode: 'normal', labelTh: 'ลอบเร้น (Stealth DC 12)' }
      };
    }
    if (/ฟัน|แทง|ยิง|โจมตี|ตี|ทุบ|ขว้าง|ร่าย/.test(t)) {
      return {
        ...base,
        text: `*(โหมด DM ออฟไลน์)* **${playerName}** เตรียมลงมือ: *“${safeText}”*\n• ดูโบนัสโจมตีและลูกเต๋าดาเมจ (หรือ Spell Save DC) จาก **ใบตัวละครฝั่งขวา** แล้วกดทอย **d20** และลูกเต๋าดาเมจจาก **🎲 ถาดเต๋าฝั่งซ้าย** ได้เลยครับ — หากต้องการให้ AI DM ตัดสินผลและคุมมอนสเตอร์อัตโนมัติ กดเปิดได้ที่ **⚙️ ตั้งค่า DM**!`
      };
    }
    return {
      ...base,
      text: `*(โหมด DM ออฟไลน์)* **${playerName}** ดำเนินการ: *“${safeText}”*\n\nคุณสามารถอ่านค่าพลัง/อาวุธจากใบตัวละครฝั่งขวา แล้วกดทอยลูกเต๋าจาก **🎲 ถาดเต๋าฝั่งซ้าย (d4–d20 + Adv/ปกติ/Dis)** ได้เลย — และหากต้องการให้ AI DM เล่าเนื้อเรื่องสดๆ คุมมอนสเตอร์ และตอบรับทุกแผนสร้างสรรค์ กดเปิด AI DM ได้ที่ **⚙️ ตั้งค่า DM** ครับ`
    };
  }

  // ---------------- STRUCTURED TABLETOP DIRECTIVE PARSER ----------------
  function parseDirectives(rawText, memoryAdded = []) {
    let text = String(rawText || '');
    let suggestedCheck = null;
    let triggerCombat = false;
    const encounterEnemies = [];
    const enemyDamage = [];
    const enemyDefeated = [];
    let endCombat = false;
    let newLocation = null;
    const handouts = [];
    const rewards = { xp: 0, gold: 0, items: [] };
    const inspirations = [];
    const hpEffects = [];
    let sceneChange = null;

    // [CHECK:skillId:DC] or [CHECK:skillId:DC:adv|dis]
    const checkMatch = text.match(/\[CHECK:([a-zA-Z]+):(\d+)(?::(adv|dis|normal))?\]/i);
    if (checkMatch) {
      const skillId = checkMatch[1];
      const dc = parseInt(checkMatch[2], 10) || 12;
      const rollMode = (checkMatch[3] || 'normal').toLowerCase();
      const sk = (window.DnD.RULES?.skills || []).find(s => s.id.toLowerCase() === skillId.toLowerCase());
      if (sk) {
        const modeTag = rollMode === 'adv' ? ' • ⬆️ ได้เปรียบ!' : rollMode === 'dis' ? ' • ⬇️ เสียเปรียบ' : '';
        suggestedCheck = {
          skill: sk.id,
          dc,
          rollMode,
          labelTh: `${sk.nameTh} (${sk.nameEn} DC ${dc}${modeTag})`
        };
      }
      text = text.replace(/\[CHECK:[a-zA-Z]+:\d+(?::(?:adv|dis|normal))?\]/gi, '');
    }

    // [LOCATION:place name]
    const locMatch = text.match(/\[LOCATION:([^\]]+)\]/i);
    if (locMatch) {
      newLocation = locMatch[1].trim();
      text = text.replace(/\[LOCATION:[^\]]+\]/gi, '');
    }

    // [ENCOUNTER:Goblin 1:7,Wolf:11]
    text = text.replace(/\[ENCOUNTER:([^\]]+)\]/gi, (_, listStr) => {
      triggerCombat = true;
      String(listStr || '').split(',').forEach(part => {
        const seg = part.trim();
        if (!seg) return;
        const [rawName, rawHp] = seg.split(':');
        const name = (rawName || '').trim();
        const hp = parseInt(rawHp, 10) || 10;
        if (name) encounterEnemies.push({ name, hp, maxHp: hp });
      });
      return '';
    });

    // [START_COMBAT] & [END_COMBAT]
    if (/\[START_COMBAT\]/i.test(text)) {
      triggerCombat = true;
      text = text.replace(/\[START_COMBAT\]/gi, '');
    }
    if (/\[END_COMBAT\]/i.test(text)) {
      endCombat = true;
      text = text.replace(/\[END_COMBAT\]/gi, '');
    }

    // [ENEMY_DAMAGE:name:amt] & [ENEMY_DEFEATED:name]
    text = text.replace(/\[ENEMY_DAMAGE:([^:\]]+):(\d+)\]/gi, (_, name, amt) => {
      const n = parseInt(amt, 10);
      if (n > 0) enemyDamage.push({ name: name.trim(), amount: n });
      return '';
    });
    text = text.replace(/\[ENEMY_DEFEATED:([^\]]+)\]/gi, (_, name) => {
      if (name.trim()) enemyDefeated.push(name.trim());
      return '';
    });

    // [SHOW_HANDOUT:handoutId]
    text = text.replace(/\[SHOW_HANDOUT:([a-zA-Z0-9_-]+)\]/gi, (_, hid) => {
      const clean = String(hid || '').trim();
      if (clean && !handouts.includes(clean)) handouts.push(clean);
      return '';
    });

    // [GRANT_INSPIRATION] or [GRANT_INSPIRATION:charName]
    text = text.replace(/\[GRANT_INSPIRATION(?::([^\]]+))?\]/gi, (_, target) => {
      inspirations.push((target || '').trim());
      return '';
    });

    // [DAMAGE:charName:amount] & [HEAL:charName:amount]
    text = text.replace(/\[DAMAGE:([^:\]]+):(\d+)\]/gi, (_, target, amt) => {
      const n = parseInt(amt, 10);
      if (n > 0) hpEffects.push({ type: 'damage', target: target.trim(), amount: Math.min(n, 200) });
      return '';
    });
    text = text.replace(/\[HEAL:([^:\]]+):(\d+)\]/gi, (_, target, amt) => {
      const n = parseInt(amt, 10);
      if (n > 0) hpEffects.push({ type: 'heal', target: target.trim(), amount: Math.min(n, 200) });
      return '';
    });

    // [GRANT_XP:n], [GRANT_GOLD:n], [GRANT_ITEM:name]
    text = text.replace(/\[GRANT_XP:(\d+)\]/gi, (_, num) => {
      const n = parseInt(num, 10);
      if (n > 0) rewards.xp += Math.min(n, 5000);
      return '';
    });
    text = text.replace(/\[GRANT_GOLD:(\d+)\]/gi, (_, num) => {
      const n = parseInt(num, 10);
      if (n > 0) rewards.gold += Math.min(n, 10000);
      return '';
    });
    text = text.replace(/\[GRANT_ITEM:([^\]]+)\]/gi, (_, rawItem) => {
      const clean = String(rawItem || '').trim();
      if (clean) rewards.items.push(clean);
      return '';
    });

    // Legacy scene directives (kept harmlessly for JSON compatibility)
    const gotoMatch = text.match(/\[GOTO_SCENE:([a-zA-Z0-9_-]+)\]/i);
    if (gotoMatch) {
      sceneChange = { type: 'goto', sceneId: gotoMatch[1].trim() };
      text = text.replace(/\[GOTO_SCENE:[a-zA-Z0-9_-]+\]/gi, '');
    }
    if (/\[NEXT_SCENE\]/i.test(text)) {
      if (!sceneChange) sceneChange = { type: 'next' };
      text = text.replace(/\[NEXT_SCENE\]/gi, '');
    }

    text = text.replace(/\[MEMORY:[^\]]+\]/gi, '');
    text = text.replace(/\n{3,}/g, '\n\n').trim();
    return {
      text,
      suggestedCheck,
      triggerCombat,
      encounterEnemies,
      enemyDamage,
      enemyDefeated,
      endCombat,
      newLocation,
      handouts,
      rewards,
      inspirations,
      hpEffects,
      sceneChange,
      memoryAdded
    };
  }

  // ---------------- PUBLIC API ----------------
  return {
    getMode,
    setMode,
    getApiKey,
    setApiKey,
    getModel,
    setModel,
    getBridgeUrl,
    setBridgeUrl,
    getBridgeBaseUrl,
    getStatusInfo,
    hasApiKey() { return !!getApiKey(); },
    listAvailableModels,
    testConnection,
    checkBridgeHealth,
    testBridgeConnection,
    getBridgeMemory,
    clearBridgeMemory,

    async respond({ campaign, scene, party, combatState, combatBlockContext = null, history, playerName, playerText }) {
      const mode = getMode();
      const normalizedBlock = normalizeCombatBlockContext(combatBlockContext, combatState);

      // 1. Offline Mode
      if (mode === 'offline') {
        return buildOfflineResponse(playerName, playerText, scene, combatState, normalizedBlock);
      }

      // 2. Antigravity Local Bridge Mode
      if (mode === 'antigravity') {
        try {
          const res = await callAntigravityBridge({
            campaign, scene, party, combatState, combatBlockContext: normalizedBlock, history, playerName, playerText
          });
          return parseDirectives(res.rawText, res.memoryAdded);
        } catch (err) {
          console.error('[Antigravity Bridge Error]', err);
          const fb = buildOfflineResponse(playerName, playerText, scene, combatState, normalizedBlock);
          fb.text = `⚠️ **เชื่อมต่อ Antigravity Bridge ไม่สำเร็จ:** ${err.message}\n*(เปิดไฟล์ \`start_dm_bridge.bat\` ค้างไว้ หรือสลับโหมดที่ ⚙️ ตั้งค่า DM)*\n\n${fb.text}`;
          return fb;
        }
      }

      // 3. Gemini API Mode
      const apiKey = getApiKey();
      if (!apiKey) {
        const fb = buildOfflineResponse(playerName, playerText, scene, combatState, normalizedBlock);
        fb.text = `⚠️ **ยังไม่ได้ใส่ Gemini API Key** (ไปที่ ⚙️ ตั้งค่า DM เพื่อใส่คีย์ หรือสลับไปใช้ Antigravity Bridge / ออฟไลน์)\n\n${fb.text}`;
        return fb;
      }

      let systemPrompt = '';
      let userPrompt = '';
      try {
        const recent = (history || []).slice(-8).map(h => {
          const prefix = h.type === 'dm' ? '[DM]' : h.type === 'roll' ? '[ลูกเต๋า]' : `[${h.sender || 'ผู้เล่น'}]`;
          const compact = String(h.text || '').trim();
          const clipped = compact.length > 420 ? compact.slice(0, 420) + '...' : compact;
          return `${prefix}: ${clipped}`;
        }).join('\n');

        systemPrompt = buildSystemPrompt(campaign, scene, party, combatState, normalizedBlock);
        userPrompt = `บันทึกเหตุการณ์ล่าสุด:\n${recent}\n\nการกระทำใหม่ของ ${playerName}: ${playerText}\n\nจงตอบในฐานะ Dungeon Master เป็นภาษาไทย:`;
      } catch (prepErr) {
        console.error('[DM Prompt Build Error]', prepErr);
        const fb = buildOfflineResponse(playerName, playerText, scene, combatState, normalizedBlock);
        fb.text = `⚠️ **เกิดข้อผิดพลาดขณะเตรียมข้อมูลส่งให้ Gemini AI:** ${prepErr?.message || 'unknown'}\n\n${fb.text}`;
        return fb;
      }

      const primary = getModel();
      let candidates = Array.from(new Set([primary, ...FALLBACK_MODELS])).filter(m => !DEPRECATED_MODEL_RE.test(m));

      let firstErr = null;
      let lastMeaningfulErr = null;
      for (let i = 0; i < candidates.length; i++) {
        const m = candidates[i];
        try {
          const raw = await callModel({ apiKey, model: m, systemPrompt, userPrompt, maxTokens: 4096 });
          sessionStats.calls += 1;
          sessionStats.lastModel = m;
          if (m !== primary) setModel(m); // Auto-switch to healthy/available quota bucket
          return parseDirectives(raw);
        } catch (err) {
          if (!firstErr) firstErr = err;
          const isNotFound = err.status === 404 || /not found|no longer available/i.test(err.message);
          if (!isNotFound || !lastMeaningfulErr) lastMeaningfulErr = err;
          if (/API key not valid|API_KEY_INVALID/i.test(err.message)) break;
          // One brief retry if server is momentarily overloaded (503) before rotating to next model
          if (err.status === 503 || /503|overloaded|UNAVAILABLE/i.test(err.message)) {
            await new Promise(r => setTimeout(r, 1200));
            try {
              const rawRetry = await callModel({ apiKey, model: m, systemPrompt, userPrompt, maxTokens: 4096 });
              sessionStats.calls += 1;
              sessionStats.lastModel = m;
              if (m !== primary) setModel(m);
              return parseDirectives(rawRetry);
            } catch (_) {}
          }
          if (i === 0 && isNotFound) {
            try {
              const live = await listAvailableModels(apiKey);
              candidates = Array.from(new Set([primary, ...live.slice(0, 5), ...FALLBACK_MODELS])).filter(x => !DEPRECATED_MODEL_RE.test(x));
            } catch (_) {}
          }
        }
      }

      const reportedErr = lastMeaningfulErr || firstErr;
      console.error('[DM AI Error]', reportedErr);
      const fb = buildOfflineResponse(playerName, playerText, scene, combatState, normalizedBlock);
      fb.text = `⚠️ **เชื่อมต่อ Gemini AI ไม่สำเร็จ:** ${explainError(reportedErr)}\n*(รายละเอียด: ${reportedErr?.message || 'unknown'})*\n\n${fb.text}`;
      return fb;
    },

    /** Out-of-Character UI & D&D 5e Rules Helper (0-token instant FAQ first, AI fallback for custom Qs) */
    async askHelper({ question, char, campaign }) {
      const q = String(question || '').trim();
      if (!q) return { text: 'พิมพ์คำถามเรื่องปุ่มหรือกฎการเล่นได้เลยครับ!', zeroToken: true };
      const low = q.toLowerCase();

      // Build current character quick guide if available
      const charInfo = char ? (() => {
        const d = window.DnD.Character.compute(char);
        const topSkills = [...window.DnD.RULES.skills]
          .sort((a, b) => (d.skills[b.id]?.bonus || 0) - (d.skills[a.id]?.bonus || 0))
          .slice(0, 3)
          .map(s => `${s.nameTh} (${window.DnD.Character.formatMod(d.skills[s.id].bonus)})`)
          .join(', ');
        const weps = d.weaponStats.map(w => {
          const props = getWeaponProperties(w);
          const propTag = props.length ? ` [${props.join(', ')}]` : '';
          return `${w.nameTh} (${window.DnD.Character.formatMod(w.hitBonus)} / ${w.damageFormula}${propTag})`;
        }).join(', ');
        const lightCount = d.weaponStats.filter(w => getWeaponProperties(w).some(p => /\blight\b/i.test(String(p))) && w.type !== 'ranged').length;
        const spCount = (char.cantripsKnown?.length || 0) + (char.spellsKnown?.length || 0);
        return { d, topSkills, weps, lightCount, spCount };
      })() : null;

      // --- 0-TOKEN INSTANT FAQ MATCHER ---
      if (/ปุ่มต่างๆ|ปุ่มไหน|หน้าจอ|ใช้ยังไง|วิธีใช้เว็บ/.test(low)) {
        return {
          zeroToken: true,
          text: `🧭 **สรุปการใช้งานโต๊ะเล่นแบบ Pure Tabletop (เข้าใจใน 30 วิ):**
• **✍️ ทุกอย่างเริ่มจากการพิมพ์ (หน้าซ้าย):** เลือกโทน **🎭 ลงมือทำ / 🗣️ พูดในบท / ❓ ถาม DM** แล้วพิมพ์เล่าสิ่งที่อยากทำอย่างอิสระ 100%
• **🎲 ถาดเต๋า 6 ลูก (d4–d20) + ปุ่ม \`Adv / ปกติ / Dis\` (หน้าซ้าย):** อยู่คู่กันข้างช่องพิมพ์ กดสลับได้เปรียบ/เสียเปรียบแล้วทอยเต๋าได้ตลอด พร้อมช่องติ๊ก **ส่งผลทอยให้ DM**
• **📜 ใบตัวละครฝั่งขวา (Read-Only Data Sheet):** เป็น **เอกสารข้อมูลแบบอ่านอย่างเดียว** ไว้เช็กค่าพลัง โบนัสทักษะ สถิติ/คุณสมบัติอาวุธ และรายละเอียดเวทมนตร์ (ติ๊ก **✓** ช่องเวทเหมือนกระดาษจริงได้ แต่ไม่มีปุ่มคลิกโจมตีหรือคลิกทอย)
• **⚔️ แถบลำดับเทิร์นอัตโนมัติ (Initiative Block):** เวลาเข้าฉากต่อสู้ ระบบจัดช่วงคิวให้ฮีโร่ที่มาก่อนมอนสเตอร์พิมพ์แผนพร้อมกัน แล้วมอนสเตอร์จะโต้กลับอัตโนมัติ (ไม่มีปุ่มเปลี่ยนเทิร์นแบบแมนนวล)
• **⚡ ส่งทันที ↔ 🤝 รวมแผนทั้งตี้:** นอกฉากต่อสู้สลับเป็น “รวมแผนทั้งตี้” เพื่อส่งแผนเพื่อนหลายคนพร้อมกันได้ (ประหยัดโควตา 3 เท่า!)
• **🖼️ ภาพ & แผนที่:** เปิดดูแผนที่และภาพมอนสเตอร์ไร้สปอยล์`
        };
      }

      if (/ตัวละครของฉัน|ตัวฉันทำอะไร|อาชีพฉัน|เล่นตัวยังไง/.test(low)) {
        if (!char || !charInfo) {
          return { zeroToken: true, text: 'ยังไม่ได้เลือกตัวละครครับ — กดเลือกแท็บฮีโร่ด้านบนฝั่งขวา แล้วถามใหม่ได้เลย!' };
        }
        return {
          zeroToken: true,
          text: `⚔️ **ไกด์สั้นๆ สำหรับ ${char.name} (${charInfo.d.cls.nameTh} Lv.${char.level}):**
• **จุดเด่น:** ${charInfo.d.cls.roleTh} (เกราะ AC **${charInfo.d.ac}**, HP **${char.hp}/${charInfo.d.maxHp}**)
• **ทักษะที่เก่งที่สุด:** ${charInfo.topSkills} *(ดูโบนัสจากใบตัวละครฝั่งขวา แล้วพิมพ์เล่าการกระทำ + ทอย d20 จากถาดเต๋าฝั่งซ้ายได้เลย!)*
• **อาวุธติดตัว:** ${charInfo.weps || 'ไม่มี'}${charInfo.lightCount >= 2 ? ' — *มีอาวุธ Light 2 ชิ้น พิมพ์โจมตีถือคู่ (Action + Bonus Action มือรอง) ได้!*' : ''}
• **เวทมนตร์:** ${charInfo.spCount > 0 ? `มีคาถา/เวท ${charInfo.spCount} บท (อ่านรายละเอียดบนใบตัวละครฝั่งขวาแล้วพิมพ์เล่าร่ายเวทได้เลย เวทหลักให้ติ๊ก ✓ ช่องเวทออก 1 ช่อง)` : 'อาชีพสายกายภาพ ไม่ต้องจำเวท ลุยด้วยอาวุธและแผนสร้างสรรค์เต็มที่!'}`
        };
      }

      if (/อาวุธคู่|ถือคู่|สองมือ|มือคู่|มีดคู่|ขวานคู่|dual|two-weapon|มือรอง|off-hand/.test(low)) {
        return {
          zeroToken: true,
          text: `⚔️ **กฎการถืออาวุธคู่ (Two-Weapon Fighting — D&D 5e PHB):**
• ต้องถือ **อาวุธประชิดที่มีคุณสมบัติ \`Light\` ทั้งสองมือ** (เช็กแท็ก \`Light\` บนใบตัวละครฝั่งขวา เช่น มีดสั้น + มีดสั้น หรือ ขวานขว้าง + มีดสั้น)
• เมื่อใช้ **Action** โจมตีมือหลัก (ทอย **d20 + โบนัสโจมตี**, ดาเมจ **ลูกเต๋าอาวุธ + โบนัสค่าพลัง**) จะใช้ **Bonus Action** โจมตีเพิ่มอีก 1 ครั้งด้วยมือรองได้!
• **ข้อควรจำดาเมจมือรอง:** ทอยโจมตีตามปกติ แต่ **ห้ามบวกโบนัสค่าพลังที่เป็นบวก** เข้ากับดาเมจมือรอง (ทอยเฉพาะลูกเต๋าพื้นฐาน เช่น \`1d4\` หรือ \`1d6\`) เว้นแต่มีสไตล์ Two-Weapon Fighting — แค่พิมพ์เล่าท่าโจมตีคู่ให้ DM ฟังแล้วทอยเต๋าจากถาดฝั่งซ้ายได้เลย!`
        };
      }

      if (/(^|\s)(ac|dc|adv|dis)(\s|$|\/|,)|ได้เปรียบ|เสียเปรียบ|แรงบันดาลใจ|inspiration/.test(low)) {
        return {
          zeroToken: true,
          text: `🎲 **คำศัพท์หัวใจ D&D 5e (จำแค่ 4 คำนี้เล่นได้เลย!):**
• **DC (Difficulty Class):** ความยากที่ DM ตั้งไว้ (ง่าย 10 / กลาง 12–13 / ยาก 15) — ทอย **d20** จากถาดเต๋าฝั่งซ้ายแล้วบวกโบนัสทักษะจากใบตัวละครฝั่งขวา ให้ได้ ≥ DC = สำเร็จ!
• **AC (Armor Class):** ค่าเกราะ/ความหลบหลีก — เวลาสู้ต้องทอยโจมตี **d20 + โบนัสอาวุธ** ให้ได้ ≥ AC ศัตรูถึงจะฟันโดน
• **⬆️ ได้เปรียบ (Adv) / ⬇️ เสียเปรียบ (Dis):** กดสลับปุ่ม **\`Adv / ปกติ / Dis\` ข้างถาดเต๋าฝั่งซ้าย** ก่อนกดทอย d20 — ได้เปรียบทอย 2 ลูกเอา **ค่าสูงกว่า**, เสียเปรียบเอา **ค่าต่ำกว่า**
• **🌟 แรงบันดาลใจ (Inspiration):** รางวัลที่ DM แจกเมื่อคิดแผนเจ๋ง ใช้ขอทอยแบบได้เปรียบได้ 1 ครั้ง!`
        };
      }

      if (/เวท|ช่องเวท|spell|slot|cantrip|คาถา/.test(low)) {
        return {
          zeroToken: true,
          text: `✨ **วิธีใช้เวทมนตร์ & ช่องเวท (Spell Slots):**
• **Cantrips (คาถาพื้นฐาน):** ร่ายได้ **ไม่จำกัดครั้ง** ไม่เสียช่องเวท (เช่น Fire Bolt, Mage Hand, Sacred Flame)
• **เวทมนตร์หลัก (Lv.1+):** ทุกครั้งที่ร่าย ให้คลิกช่อง **✓** ในแถบ *ช่องเวท* บนใบตัวละครฝั่งขวาเพื่อขีดออก 1 ช่องเหมือนกระดาษจริง
• **วิธีร่ายในเกมนี้:** อ่านชื่อ ระยะ และลูกเต๋าของเวทจากใบตัวละครฝั่งขวา แล้ว **พิมพ์บรรยายการร่ายลงช่องแชทฝั่งซ้ายได้เลย** (เช่น *“ร่ายมนตร์นิทราใส่ก็อบลินสองตัวในพุ่มไม้!”*) แล้วทอยลูกเต๋าจากถาดเต๋าฝั่งซ้ายตามที่ DM ระบุ
• **คืนช่องเวท:** พิมพ์บอก DM เพื่อ **🌙 พักยาว (Long Rest)** เมื่อปาร์ตี้ได้นอนพักครบ 8 ชม. แล้วติ๊กคืนช่องเวทบนใบตัวละครฝั่งขวา`
        };
      }

      if (/รวมแผน|ส่งทันที|ปาร์ตี้|queue/.test(low)) {
        return {
          zeroToken: true,
          text: `🤝 **ปุ่ม “⚡ ส่งทันที” vs “🤝 รวมแผนทั้งตี้” ต่างกันยังไง?**
• **⚡ ส่งทันที:** พิมพ์แล้วกดส่ง → DM ตอบทันที (เหมาะกับตอนเล่นคนเดียวหรือคุยเร็วๆ นอกฉากต่อสู้)
• **🤝 รวมแผนทั้งตี้:** เหมาะมากเวลาเล่นกับเพื่อน 2–4 คน! ทุกคนพิมพ์แผนของตัวเองเข้าไปสะสมในกล่องแผนรวม พอครบทุกคนค่อยกดส่งให้ DM ตัดสินทีเดียว (ประหยัดโควตา API ถึง 3 เท่า!)
• **⚔️ ตอนเข้าฉากต่อสู้:** ระบบจะสลับเป็น **Initiative Block อัตโนมัติ** — ฮีโร่ที่คิวติดกันก่อนถึงมอนสเตอร์จะรวมแผนส่งพร้อมกันโดยอัตโนมัติเลย!`
        };
      }

      if (/พักสั้น|พักยาว|rest|hit dice|death save|ยื้อชีวิต/.test(low)) {
        return {
          zeroToken: true,
          text: `🏕️ **การพักผ่อน & ยื้อชีวิต (HP เหลือ 0):**
• **🏕️ พักสั้น (Short Rest 1 ชม.):** พิมพ์บอก DM ขอหยุดพักสั้นเพื่อใช้ลูกเต๋า **Hit Dice** ฟื้น HP และรีเซ็ตสกิลพักสั้น (เช่น ฮึดสู้ของนักรบ)
• **🌙 พักยาว (Long Rest 8 ชม.):** พิมพ์บอก DM ขอตั้งแคมป์/นอนพักยาวเพื่อฟื้น HP เต็ม 100% + คืนช่องเวทมนตร์ทั้งหมดให้ทุกคนในตี้
• **💀 ถ้า HP เหลือ 0:** ยังไม่ตายทันที! ทอย **d20** ยื้อชีวิต (Death Save): ออก 10+ นับรอด 1 ครั้ง (ครบ 3 รอด!), ออก 1–9 นับพลาด 1 ครั้ง (ครบ 3 เสียชีวิต), ออก 20 ฟื้น 1 HP ทันที!`
        };
      }

      if (/ลำดับเทิร์น|initiative|ต่อสู้|เทิร์น|block/.test(low)) {
        return {
          zeroToken: true,
          text: `⚔️ **วิธีเล่นตอนเข้าฉากต่อสู้ — ระบบ Initiative Block อัตโนมัติ (D&D 5e):**
1. เมื่อเริ่มสู้ แถบ **⚔️ ลำดับเทิร์น** จะเรียงคิว Initiative อัตโนมัติ (**ไม่มีปุ่มกดข้ามเทิร์นหรือปรับเลือดศัตรูแบบแมนนวล** — ทุกอย่างคุมด้วยการพิมพ์และ AI DM!)
2. **ช่วงคิวฮีโร่ (Initiative Block):** ฮีโร่ที่ลำดับคิวติดกันก่อนถึงคิวมอนสเตอร์สามารถ **พิมพ์แผนพร้อมกันได้เลย** (ใน 1 เทิร์นทำได้: เคลื่อนที่ + 1 Action + 1 Bonus Action ถ้ามี เช่น โจมตีอาวุธคู่ \`Light\`)
3. ดูโบนัสโจมตีและลูกเต๋าดาเมจจาก **ใบตัวละครฝั่งขวา (Read-Only)** แล้วทอย **d20** / ลูกเต๋าดาเมจจาก **🎲 ถาดเต๋าฝั่งซ้าย** (\`Adv / ปกติ / Dis\`)
4. เมื่อส่งแผนให้ DM แล้ว DM จะตัดสินฮีโร่เรียงตาม Initiative (หากศัตรูตายก่อนจะปรับเป้าหมายให้เนียนๆ ไม่เสียเทิร์น) และ **คุมมอนสเตอร์ที่อยู่ถัดจากช่วงคิวนั้นลงมือโต้กลับอัตโนมัติในข้อความเดียวกัน** แล้วเลื่อนคิวต่อไปทันที!`
        };
      }

      if (/แผนที่|ภาพ|handout|โน้ต|สมุด/.test(low)) {
        return {
          zeroToken: true,
          text: `🖼️ **คลังภาพแผนที่ & สมุดโน้ตปาร์ตี้:**
• **🖼️ ภาพ & แผนที่:** เปิดดูแผนที่โลก เมือง ดันเจี้ยน (เวอร์ชันผู้เล่นไร้สปอยล์ ไม่มีทางลับ/เลขห้อง) และภาพมอนสเตอร์ กด **📢 กางลงโต๊ะ** เพื่อส่งให้เพื่อนทุกคนดูพร้อมกันได้
• **📓 สมุดโน้ตปาร์ตี้ & คู่มือ 5e (แท็บขวา):** ไว้จดชื่อ NPC เบาะแส หรือของรางวัลร่วมกัน (ซิงก์ให้เพื่อนทุกคนในห้องอัตโนมัติ!)`
        };
      }

      // --- STAGE 2: CUSTOM QUESTION VIA ACTIVE AI (ANTIGRAVITY BRIDGE OR GEMINI API) ---
      const mode = getMode();
      const charSummary = char && charInfo
        ? `${char.name} (${charInfo.d.race.nameTh} / ${charInfo.d.cls.nameTh} Lv.${char.level}), HP ${char.hp}/${charInfo.d.maxHp}, AC ${charInfo.d.ac}, อาวุธ: ${charInfo.weps}, ทักษะเด่น: ${charInfo.topSkills}`
        : 'ยังไม่เลือกตัวละคร';

      if (mode === 'antigravity') {
        try {
          const base = getBridgeBaseUrl();
          const res = await fetch(`${base}/helper`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              question: q,
              characterSummary: charSummary,
              campaignTitle: campaign?.titleTh || 'D&D 5e',
              apiKey: getApiKey(),
              model: getModel()
            })
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok && data.ok && data.reply) {
            return { text: data.reply, zeroToken: false };
          }
          throw new Error(data.error || `HTTP ${res.status}`);
        } catch (err) {
          return {
            zeroToken: true,
            text: `⚠️ ติดต่อ AI ผู้ช่วยผ่าน Bridge ไม่ได้ (${err.message}) — ลองกดปุ่มคำถามยอดฮิตด้านบน หรือเช็กว่าเปิด \`start_dm_bridge.bat\` แล้วนะครับ`
          };
        }
      }

      if (mode === 'gemini' && getApiKey()) {
        const systemPrompt = `คุณคือ "ผู้ช่วยสอนเล่น D&D 5e และแนะนำการใช้ปุ่มบนเว็บ" (Out-of-Character Helper — ห้ามดำเนินเนื้อเรื่อง ห้ามสปอยล์)
รูปแบบหน้าเว็บของเรา:
- ทุกการกระทำเกิดจากการพิมพ์เล่าอย่างอิสระบนหน้าซ้าย (🎭 ลงมือทำ / 🗣️ พูดในบท / ❓ ถาม DM) พร้อมโหมด ⚡ ส่งทันที vs 🤝 รวมแผนทั้งตี้
- 🎲 ถาดเต๋า 6 ลูก (d4–d20) + ปุ่ม \`Adv / ปกติ / Dis\` อยู่คู่กันบนหน้าซ้าย พร้อมช่องติ๊ก "ส่งผลทอยให้ DM"
- 📜 ใบตัวละครฝั่งขวาเป็น Read-Only Data Sheet ล้วนๆ ไว้อ่านดูค่าพลัง โบนัสทักษะ สถิติ/คุณสมบัติอาวุธ (เช่น Light/Finesse/Ranged/Two-Handed) และรายละเอียดเวทมนตร์ (ไม่มีปุ่มคลิกทอยหรือปุ่ม + พิมพ์ มีเพียงติ๊ก ✓ ช่องเวทเหมือนกระดาษจริง)
- ⚔️ การต่อสู้ใช้ระบบ Initiative Block อัตโนมัติ (ไม่มีปุ่มเปลี่ยนเทิร์นหรือปรับ HP ศัตรูแบบแมนนวล): ฮีโร่ที่คิวติดกันก่อนมอนสเตอร์พิมพ์แผนพร้อมกัน จากนั้น AI DM ตัดสินเรียงตาม Initiative และคุมมอนสเตอร์โต้กลับอัตโนมัติในข้อความเดียวกัน
- ปุ่มเสริม: 🖼️ ภาพ & แผนที่, 📓 สมุดโน้ตปาร์ตี้ & คู่มือ 5e
ตัวละครของผู้ถาม: ${charSummary}
ตอบเป็นภาษาไทยสั้นๆ เป็นกันเอง 3–5 บรรทัดเข้าใจง่ายสำหรับมือใหม่`;
        const primary = getModel();
        const candidates = Array.from(new Set([primary, ...FALLBACK_MODELS])).filter(m => !DEPRECATED_MODEL_RE.test(m));
        let helperErr = null;
        for (const m of candidates.slice(0, 3)) {
          try {
            const reply = await callModel({
              apiKey: getApiKey(),
              model: m,
              systemPrompt,
              userPrompt: q,
              maxTokens: 2048
            });
            return { text: reply, zeroToken: false };
          } catch (err) {
            if (!helperErr) helperErr = err;
            if (/API key not valid|API_KEY_INVALID/i.test(err.message)) break;
          }
        }
        return {
          zeroToken: true,
          text: `⚠️ ติดต่อผู้ช่วย Gemini AI ไม่สำเร็จ: ${explainError(helperErr)} — ลองกดปุ่มคำถามยอดฮิตด้านบน (ตอบทันที 0 token) หรือตรวจคีย์ที่ ⚙️ ตั้งค่า DM ครับ`
        };
      }

      return {
        zeroToken: true,
        text: `💡 ตอนนี้อยู่ในโหมดออฟไลน์ครับ — ลองกดปุ่มคำถามยอดฮิตด้านบน หรือพิมพ์คำสำคัญ เช่น **ปุ่มต่างๆ**, **ถือคู่**, **AC/DC**, **เวทมนตร์**, **รวมแผน**, **พักสั้น**, **ลำดับเทิร์น**, **ตัวละครของฉัน** ได้เลย (ถ้าเปิด Gemini API หรือ Antigravity Bridge จะถามคำถามอิสระได้ทุกเรื่องครับ!)`
      };
    },
    getUsageStats
  };
})();
