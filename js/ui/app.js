// ============================================================================
// Chronicles of Fate — Pure D&D 5e Handbook Tabletop Controller
// Follows official D&D 5e Basic Rules (How to Play: DM Describes -> Players
// Describe Freely -> Roll Dice 5e -> DM Narrates Results).
// Features: Freeform Action Composer, Party Action Queue, 6-Dice Tray + Adv/Dis,
// Read-Only Paper Character Sheet, Auto Read-Only Initiative Block Tracker,
// Shared Party Notes, 3-Mode DM Switcher, and PeerJS P2P Multiplayer.
// ============================================================================

window.DnD = window.DnD || {};

window.DnD.App = (function () {
  const STORAGE_KEY_NOTES = 'dnd_th_party_notes';

  const DEFAULT_CAMPAIGN = window.DnD.LMOP_CAMPAIGN || window.DnD.SAMPLE_CAMPAIGN;

  const state = {
    view: 'lobby', // 'lobby' | 'creator' | 'arena'
    rightTab: 'sheet', // 'sheet' | 'notes'
    playerName: localStorage.getItem('dnd_th_player_name') || '',
    campaign: DEFAULT_CAMPAIGN,
    sceneId: DEFAULT_CAMPAIGN.startSceneId,
    currentLocation: '',
    party: [],
    selectedCharId: null,
    // Theater-of-the-Mind Encounter & Initiative Tracker
    encounter: {
      active: false,
      round: 1,
      turnIndex: 0,
      order: [], // [{ id, name, team:'party'|'enemy', charId?, init, hp?, maxHp?, alive }]
      enemies: [] // [{ id, name, hp, maxHp }]
    },
    logs: [],
    pendingCheck: null, // { skill, dc, rollMode?, labelTh }
    rollMode: 'normal', // 'normal' | 'adv' | 'dis'
    rollToDM: true,
    actionIntent: 'do', // 'do' | 'say' | 'ask'
    queueMode: 'instant', // 'instant' | 'queue'
    actionQueue: [], // [{ id, charId, sender, avatar, intent, text }]
    partyNotes: localStorage.getItem(STORAGE_KEY_NOTES) || '',
    dmThinking: false,
    // Firebase Persistent Cloud Campaigns
    cloudCampaigns: [],
    cloudLoading: false,
    cloudError: '',
    cloudHasHydrated: false
  };

  let diceToastTimer = null;

  // ---------------- HELPERS ----------------
  function getOpeningScene() {
    return state.campaign.scenes[state.sceneId] || Object.values(state.campaign.scenes)[0];
  }

  function getSelectedChar() {
    return state.party.find(c => c.id === state.selectedCharId) || state.party[0] || null;
  }

  function getHeroColorSlot(charId, senderName) {
    if (charId && Array.isArray(state.party)) {
      const idx = state.party.findIndex(c => c.id === charId);
      if (idx >= 0) return idx % 4;
    }
    if (senderName && Array.isArray(state.party)) {
      const idx = state.party.findIndex(c => c.name === senderName);
      if (idx >= 0) return idx % 4;
    }
    const str = String(senderName || '');
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash * 31) + str.charCodeAt(i)) >>> 0;
    }
    return hash % 4;
  }

  function getSessionInfo() {
    const cloud = window.DnD.Cloud && window.DnD.Cloud.getInfo ? window.DnD.Cloud.getInfo() : null;
    if (cloud && cloud.isCloud) {
      return {
        isCloud: true,
        role: cloud.role,
        roomCode: cloud.roomCode,
        myPeerId: cloud.myUid || 'cloud',
        myPlayerName: cloud.myPlayerName || state.playerName || 'นักผจญภัย',
        connectedCount: cloud.connectedCount || 1,
        hostOnline: cloud.hostOnline,
        hostName: cloud.hostName,
        myHeroId: cloud.myHeroId,
        members: cloud.members || {},
        campaignTitle: cloud.campaignTitle || ''
      };
    }
    const mp = window.DnD.Multiplayer.getInfo();
    return {
      isCloud: false,
      role: mp.role,
      roomCode: mp.roomCode,
      myPeerId: mp.myPeerId,
      myPlayerName: mp.myPlayerName,
      connectedCount: mp.connectedCount,
      hostOnline: true,
      hostName: mp.myPlayerName,
      myHeroId: '',
      members: {},
      campaignTitle: ''
    };
  }

  function isHostOrSolo() {
    const role = getSessionInfo().role;
    return role === 'host' || role === 'solo';
  }

  function getSyncPayload() {
    return {
      campaign: state.campaign,
      sceneId: state.sceneId,
      currentLocation: state.currentLocation,
      party: state.party,
      encounter: state.encounter,
      logs: state.logs.slice(-80),
      pendingCheck: state.pendingCheck,
      actionQueue: state.actionQueue,
      partyNotes: state.partyNotes,
      dmThinking: state.dmThinking
    };
  }

  function resolveCampaignById(campId, customCampaign = null) {
    if (campId === 'lost_mine_of_phandelver' && window.DnD.LMOP_CAMPAIGN) return window.DnD.LMOP_CAMPAIGN;
    if (campId === 'blackspire_shadows' && window.DnD.SAMPLE_CAMPAIGN) return window.DnD.SAMPLE_CAMPAIGN;
    if (customCampaign && customCampaign.scenes) return customCampaign;
    return DEFAULT_CAMPAIGN;
  }

  function hydrateFromCloudDoc(docData, forceSelectHero = false) {
    if (!docData || !docData.state) return;
    const st = docData.state;
    const campId = st.campaignId || docData.campaignId || 'lost_mine_of_phandelver';
    state.campaign = resolveCampaignById(campId, st.customCampaign);
    state.sceneId = st.sceneId || state.campaign.startSceneId;
    state.currentLocation = st.currentLocation || state.currentLocation || '';
    state.party = Array.isArray(st.party) ? st.party : [];
    state.encounter = st.encounter || { active: false, round: 1, turnIndex: 0, order: [], enemies: [] };
    state.logs = Array.isArray(st.logs) ? st.logs : [];
    state.pendingCheck = st.pendingCheck || null;
    state.actionQueue = Array.isArray(st.actionQueue) ? st.actionQueue : [];
    state.dmThinking = !!st.dmThinking;
    if (typeof st.partyNotes === 'string') {
      state.partyNotes = st.partyNotes;
      localStorage.setItem(STORAGE_KEY_NOTES, state.partyNotes);
    }

    const user = window.DnD.Cloud && window.DnD.Cloud.getUser ? window.DnD.Cloud.getUser() : null;
    const myClaimedId = user && docData.members && docData.members[user.uid]
      ? docData.members[user.uid].heroId
      : '';
    if (state.party.length > 0) {
      const currentValid = state.party.some(c => c.id === state.selectedCharId);
      if (forceSelectHero || !currentValid) {
        const claimed = myClaimedId ? state.party.find(c => c.id === myClaimedId) : null;
        const owned = user ? state.party.find(c => c.ownerId === user.uid) : null;
        state.selectedCharId = (claimed || owned || state.party[0]).id;
      }
    } else {
      state.selectedCharId = null;
    }
    state.cloudHasHydrated = true;
  }

  async function refreshCloudCampaigns() {
    if (!window.DnD.Cloud || !window.DnD.Cloud.isAvailable()) return;
    const user = window.DnD.Cloud.getUser();
    if (!user) {
      state.cloudCampaigns = [];
      state.cloudLoading = false;
      state.cloudError = '';
      if (state.view === 'lobby') renderLobby();
      return;
    }
    state.cloudLoading = true;
    state.cloudError = '';
    if (state.view === 'lobby') renderLobby();
    try {
      state.cloudCampaigns = await window.DnD.Cloud.listMyCampaigns();
    } catch (err) {
      state.cloudError = err.message || 'โหลดรายการแคมเปญไม่สำเร็จ';
    } finally {
      state.cloudLoading = false;
      if (state.view === 'lobby') renderLobby();
    }
  }

  function formatThaiRelativeTime(ms) {
    if (!ms) return 'เพิ่งสร้าง';
    const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
    if (diffSec < 60) return 'เมื่อสักครู่';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)} นาทีที่แล้ว`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} ชม. ที่แล้ว`;
    const d = new Date(ms);
    return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  function syncStateToGuests() {
    const sess = getSessionInfo();
    if (sess.isCloud) {
      if (sess.role === 'host' && window.DnD.Cloud) {
        window.DnD.Cloud.saveState(getSyncPayload());
      }
      return;
    }
    if (window.DnD.Multiplayer.getInfo().role !== 'host') return;
    window.DnD.Multiplayer.broadcast({
      type: 'STATE_SYNC',
      payload: getSyncPayload()
    });
  }

  function addLog(type, text, sender = '', extra = null) {
    const entry = {
      id: 'log_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
      type, // 'dm' | 'player' | 'roll' | 'system' | 'handout'
      sender,
      text,
      time: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })
    };
    if (extra) Object.assign(entry, extra);
    state.logs.push(entry);
    if (state.logs.length > 120) state.logs.shift();
  }

  function getCampaignHandouts() {
    // Strictly return only the active campaign's own assets (never mix across campaigns!)
    return (state.campaign && Array.isArray(state.campaign.handouts))
      ? state.campaign.handouts
      : [];
  }

  function findHandout(id) {
    const list = getCampaignHandouts();
    return list.find(h => h.id === id) || null;
  }

  function postHandoutToTable(handoutId, sender = 'Dungeon Master', allowSpoiler = false) {
    const h = findHandout(handoutId);
    if (!h || (h.spoiler && !allowSpoiler)) return false;
    addLog('handout', h.descTh || '', sender, {
      handoutId: h.id,
      handoutTitle: h.titleTh,
      handoutSrc: h.src,
      handoutPart: h.part || ''
    });
    return true;
  }

  function showDiceToast({ label, total, detail, isNat20, isNat1 }) {
    const existing = document.getElementById('dice-toast-el');
    if (existing) existing.remove();
    clearTimeout(diceToastTimer);

    const el = document.createElement('div');
    el.id = 'dice-toast-el';
    el.className = 'dice-toast' + (isNat20 ? ' crit' : isNat1 ? ' fumble' : '');
    el.innerHTML = `
      <div class="dice-toast-label">${escapeHtml(label)}</div>
      <div class="dice-big-num">${total}</div>
      <div class="dice-toast-detail">${escapeHtml(detail)}</div>
      ${isNat20 ? '<div style="color:#ffe885;font-weight:700;margin-top:3px;">✨ CRITICAL 20! สำเร็จระดับตำนาน!</div>' : ''}
      ${isNat1 ? '<div style="color:#ff8a90;font-weight:700;margin-top:3px;">💀 NATURAL 1! พลาดอย่างแรง!</div>' : ''}
    `;
    document.body.appendChild(el);
    if (isNat20) window.DnD.SFX.crit();
    else if (isNat1) window.DnD.SFX.fumble();
    else window.DnD.SFX.dice();

    diceToastTimer = setTimeout(() => { el.remove(); }, 3400);
  }

  function formatRichText(text) {
    return escapeHtml(text)
      .replace(/\*\*(.+?)\*\*/g, '<strong style="color:var(--dnd-red)">$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/\n/g, '<br>');
  }

  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  function getActiveSceneContext() {
    const base = getOpeningScene();
    return {
      id: base.id,
      titleTh: state.campaign.titleTh,
      locationTh: state.currentLocation || base.locationTh || state.campaign.settingTh,
      dmHint: base.dmHint || state.campaign.dmWorldNotes || '',
      narrationTh: base.narrationTh || ''
    };
  }

  // ---------------- CAMPAIGN OPENING & ENCOUNTER TRACKER ----------------
  function startCampaignOpening(announce = true) {
    const sc = getOpeningScene();
    state.sceneId = sc.id;
    state.currentLocation = sc.locationTh || state.campaign.settingTh || 'โลกแฟนตาซี';
    state.encounter = { active: false, round: 1, turnIndex: 0, order: [], enemies: [] };
    state.pendingCheck = null;
    state.actionQueue = [];

    if (announce) {
      addLog('system', `📖 เริ่มการผจญภัย: **${state.campaign.titleTh}** — ณ ${state.currentLocation}`);
      addLog('dm', `${sc.narrationTh}\n\n*ปาร์ตี้ของพวกคุณจะทำอะไรต่อ? พิมพ์เล่าอย่างอิสระด้านล่างได้เลย!*`, 'Dungeon Master');
      if (state.campaign.id === 'lost_mine_of_phandelver') {
        postHandoutToTable('map_sword_coast', 'Dungeon Master — กางแผนที่เริ่มต้น');
      } else if (state.campaign.id === 'blackspire_shadows') {
        postHandoutToTable('bs_map_oakhaven', 'Dungeon Master — กางแผนที่เริ่มต้น');
      }
    }
    syncStateToGuests();
    renderAll();
  }

  function syncEncounterParticipants() {
    if (!state.encounter || !Array.isArray(state.encounter.order)) return;
    state.encounter.order.forEach(o => {
      if (o.team === 'party' && o.charId) {
        const hero = state.party.find(c => c.id === o.charId);
        if (hero) {
          const d = window.DnD.Character.compute(hero);
          o.hp = hero.hp;
          o.maxHp = d.maxHp;
          o.alive = hero.hp > 0;
        }
      } else if (o.team === 'enemy') {
        const en = (state.encounter.enemies || []).find(e => e.id === o.id);
        if (en) {
          o.hp = en.hp;
          o.maxHp = en.maxHp;
          o.alive = en.hp > 0;
        }
      }
    });
  }

  function computeCombatBlock() {
    if (!state.encounter.active || !state.encounter.order || state.encounter.order.length === 0) {
      return null;
    }
    syncEncounterParticipants();
    const order = state.encounter.order;
    const len = order.length;

    const hasLivingHero = order.some(o => o.team === 'party' && o.alive);
    if (!hasLivingHero) {
      const livingEnemies = order.filter(o => o.team === 'enemy' && o.alive);
      return {
        round: state.encounter.round,
        startIdx: state.encounter.turnIndex,
        activeBlockHeroes: [],
        activeHeroCharIds: new Set(),
        followingMonsters: livingEnemies,
        followingMonsterIds: new Set(livingEnemies.map(e => e.id)),
        nextTurnIndex: state.encounter.turnIndex,
        wrapsRound: false
      };
    }

    // Locate the first living hero starting at turnIndex (wrapping at most once)
    let startIdx = ((state.encounter.turnIndex % len) + len) % len;
    for (let step = 0; step < len; step++) {
      const idx = (startIdx + step) % len;
      if (order[idx].team === 'party' && order[idx].alive) {
        startIdx = idx;
        break;
      }
    }

    // Collect consecutive living heroes in this block (stopping at first living monster or end of round)
    const activeBlockHeroes = [];
    let cursor = startIdx;
    while (cursor < len) {
      const o = order[cursor];
      if (!o.alive) {
        cursor++;
        continue;
      }
      if (o.team === 'party') {
        activeBlockHeroes.push(o);
        cursor++;
      } else {
        break;
      }
    }

    // Collect consecutive living monsters immediately following this block until the next living hero
    const followingMonsters = [];
    let wrapsRound = false;
    let nextTurnIndex = startIdx;
    if (cursor >= len) {
      cursor = 0;
      wrapsRound = true;
    }

    let steps = 0;
    while (steps < len) {
      const o = order[cursor];
      if (o.alive) {
        if (o.team === 'enemy') {
          followingMonsters.push(o);
        } else if (o.team === 'party') {
          nextTurnIndex = cursor;
          break;
        }
      }
      cursor++;
      if (cursor >= len) {
        cursor = 0;
        wrapsRound = true;
      }
      steps++;
    }

    return {
      round: state.encounter.round,
      startIdx,
      activeBlockHeroes,
      activeHeroCharIds: new Set(activeBlockHeroes.map(o => o.charId).filter(Boolean)),
      followingMonsters,
      followingMonsterIds: new Set(followingMonsters.map(o => o.id)),
      nextTurnIndex,
      wrapsRound
    };
  }

  function buildCombatBlockContext(block) {
    if (!state.encounter.active || !block) return null;
    return {
      round: state.encounter.round,
      activeBlockHeroes: block.activeBlockHeroes.map(o => ({
        name: o.name,
        initiative: o.init,
        hp: o.hp,
        maxHp: o.maxHp
      })),
      followingMonsters: block.followingMonsters.map(o => ({
        name: o.name,
        initiative: o.init,
        hp: o.hp,
        maxHp: o.maxHp
      })),
      initiativeOrder: state.encounter.order.map(o => ({
        name: o.name,
        initiative: o.init,
        isEnemy: o.team === 'enemy',
        hp: o.hp,
        maxHp: o.maxHp,
        alive: o.alive
      }))
    };
  }

  function areAllEnemiesDefeated() {
    return state.encounter.active
      && Array.isArray(state.encounter.enemies)
      && state.encounter.enemies.length > 0
      && state.encounter.enemies.every(e => e.hp <= 0);
  }

  function getHeroInitiative(charId) {
    if (!state.encounter.active || !charId) return -999;
    const entry = state.encounter.order.find(o => o.team === 'party' && o.charId === charId);
    return entry ? entry.init : -999;
  }

  function advanceToNextCombatBlock(prevBlock) {
    if (!state.encounter.active) return;
    syncEncounterParticipants();
    if (areAllEnemiesDefeated()) {
      endEncounter('ศัตรูทั้งหมดพ่ายแพ้แล้ว! สิ้นสุดการต่อสู้ กลับสู่การสำรวจอิสระ');
      return;
    }

    state.actionQueue = [];
    if (prevBlock) {
      state.encounter.turnIndex = prevBlock.nextTurnIndex;
      if (prevBlock.wrapsRound) {
        state.encounter.round += 1;
        addLog('system', `🔄 **เริ่มรอบที่ ${state.encounter.round}** ของการต่อสู้`);
      }
    }

    const nextBlock = computeCombatBlock();
    if (nextBlock && nextBlock.activeBlockHeroes.length > 0) {
      state.encounter.turnIndex = nextBlock.startIdx;
      if (nextBlock.activeBlockHeroes[0].charId) {
        state.selectedCharId = nextBlock.activeBlockHeroes[0].charId;
      }
    }
  }

  function startEncounter(enemiesList = []) {
    const order = [];
    const logLines = [];

    // Roll Initiative for Party Heroes
    state.party.forEach(c => {
      const d = window.DnD.Character.compute(c);
      const r = window.DnD.Dice.rollD20({ modifier: d.initiative, lucky: d.isLucky });
      order.push({
        id: 'p_' + c.id,
        charId: c.id,
        name: c.name,
        avatar: c.avatar || d.cls.icon,
        team: 'party',
        init: r.total,
        hp: c.hp,
        maxHp: d.maxHp,
        alive: c.hp > 0
      });
      logLines.push(`• ${c.name}: ${r.total} (d20=${r.natural}${window.DnD.Character.formatMod(d.initiative)})`);
    });

    // Roll Initiative for Enemies
    const normalizedEnemies = (enemiesList || []).map((e, idx) => {
      const eid = 'e_' + Date.now() + '_' + idx;
      const hp = Math.max(1, parseInt(e.hp, 10) || 10);
      const maxHp = Math.max(hp, parseInt(e.maxHp, 10) || hp);
      const enemyObj = { id: eid, name: e.name || `ศัตรู #${idx + 1}`, hp, maxHp };
      const r = window.DnD.Dice.rollD20({ modifier: 1 });
      order.push({
        id: eid,
        name: enemyObj.name,
        avatar: '👹',
        team: 'enemy',
        init: r.total,
        hp: enemyObj.hp,
        maxHp: enemyObj.maxHp,
        alive: true
      });
      logLines.push(`• ${enemyObj.name}: ${r.total}`);
      return enemyObj;
    });

    order.sort((a, b) => b.init - a.init);

    // Position turnIndex at the first living hero block (note any monsters that rolled higher)
    const firstHeroIdx = order.findIndex(o => o.team === 'party' && o.alive);
    const openingMonsters = firstHeroIdx > 0
      ? order.slice(0, firstHeroIdx).filter(o => o.team === 'enemy' && o.alive)
      : [];

    state.encounter = {
      active: true,
      round: 1,
      turnIndex: firstHeroIdx >= 0 ? firstHeroIdx : 0,
      order,
      enemies: normalizedEnemies
    };
    state.actionQueue = [];

    const firstBlock = computeCombatBlock();
    if (firstBlock && firstBlock.activeBlockHeroes.length > 0 && firstBlock.activeBlockHeroes[0].charId) {
      state.selectedCharId = firstBlock.activeBlockHeroes[0].charId;
    }

    const firstBlockNames = firstBlock && firstBlock.activeBlockHeroes.length > 0
      ? firstBlock.activeBlockHeroes.map(h => `${h.name} [${h.init}]`).join(', ')
      : '';
    const openingMonsterNote = openingMonsters.length > 0
      ? `\n⚡ **ศัตรูที่ได้ Initiative สูงสุด:** ${openingMonsters.map(m => `${m.name} [${m.init}]`).join(', ')} *(พร้อมลงมือในรอบนี้)*`
      : '';
    const blockHint = firstBlock && firstBlock.activeBlockHeroes.length >= 2
      ? `\n✏️ **ช่วงคิวแรก:** ${firstBlockNames} — พิมพ์วางแผนพร้อมกันได้เลย แล้ว AI DM จะตัดสินตามลำดับและเล่นเทิร์นศัตรูให้อัตโนมัติ!`
      : firstBlockNames
      ? `\n✏️ **ช่วงคิวแรก:** ${firstBlockNames} — พิมพ์เล่าการกระทำแล้วกดส่งได้เลย!`
      : '';

    window.DnD.SFX.hit();
    addLog('system', `⚔️ **เข้าสู่ลำดับเทิร์นการต่อสู้ (Initiative — Handbook บทที่ 9):**\n${logLines.join('\n')}${openingMonsterNote}${blockHint}`);
    syncStateToGuests();
    renderAll();
  }

  function endEncounter(reason = 'สิ้นสุดลำดับเทิร์นการต่อสู้ กลับสู่การสำรวจอิสระ') {
    state.encounter = { active: false, round: 1, turnIndex: 0, order: [], enemies: [] };
    state.actionQueue = [];
    addLog('system', `🕊️ **${reason}**`);
    syncStateToGuests();
    renderAll();
  }

  // ---------------- MULTIPLAYER ACTION DISPATCH ----------------
  function dispatchAction(packet) {
    const sess = getSessionInfo();
    if (sess.role === 'guest') {
      if (sess.isCloud && window.DnD.Cloud) {
        if (!sess.hostOnline && (packet.type === 'FREE_CHAT' || packet.type === 'COMMIT_QUEUE' || packet.type === 'ROLL_PENDING_CHECK')) {
          addLog('system', `🟡 **หัวหน้าห้อง (${sess.hostName || 'Host'}) ยังไม่ได้เปิดโต๊ะออนไลน์อยู่ตอนนี้** — ข้อความของคุณถูกส่งเข้าคิวบน Cloud แล้ว และ AI DM จะตอบทันทีเมื่อหัวหน้าห้องเปิดแคมเปญนี้ครับ!`);
          renderTableLeft();
        }
        window.DnD.Cloud.sendActionToHost(packet);
      } else {
        window.DnD.Multiplayer.sendToHost(packet);
      }
    } else {
      executeActionAsHost(packet);
    }
  }

  async function executeActionAsHost(packet) {
    const char = packet.charId ? state.party.find(c => c.id === packet.charId) : getSelectedChar();

    if (packet.type === 'ADD_CHAR') {
      state.party.push(packet.char);
      if (!state.selectedCharId) state.selectedCharId = packet.char.id;
      addLog('system', `✨ **${packet.char.name}** เข้าร่วมปาร์ตี้ผจญภัยแล้ว!`);
      syncStateToGuests();
      renderAll();
      return;
    }

    if (packet.type === 'ROLL_PENDING_CHECK') {
      await resolvePendingCheck(char, packet.rollMode || 'normal');
      return;
    }

    if (packet.type === 'FREE_CHAT') {
      await handleFreeAction(
        packet.senderName || (char ? char.name : 'ผู้เล่น'),
        packet.text,
        packet.intent || 'do',
        packet.charId || (char ? char.id : null)
      );
      return;
    }

    if (packet.type === 'QUEUE_ACTION') {
      const clean = (packet.text || '').trim();
      if (!clean) return;
      const queuedCharId = packet.charId || (char ? char.id : null);
      state.actionQueue.push({
        id: 'q_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
        charId: queuedCharId,
        sender: packet.senderName || (char ? char.name : 'ผู้เล่น'),
        avatar: packet.avatar || (char ? char.avatar : '🎲'),
        intent: packet.intent || 'do',
        text: clean
      });
      // In solo/local play during multi-hero combat block, auto-select the next unqueued hero in this block
      if (state.encounter.active && getSessionInfo().role === 'solo') {
        const block = computeCombatBlock();
        if (block && block.activeBlockHeroes.length >= 2) {
          const queuedIds = new Set(state.actionQueue.map(q => q.charId).filter(Boolean));
          const nextPending = block.activeBlockHeroes.find(h => h.charId && !queuedIds.has(h.charId));
          if (nextPending) state.selectedCharId = nextPending.charId;
        }
      }
      syncStateToGuests();
      renderAll();
      return;
    }

    if (packet.type === 'REMOVE_QUEUED') {
      state.actionQueue = state.actionQueue.filter(q => q.id !== packet.queueId);
      syncStateToGuests();
      renderTableLeft();
      return;
    }

    if (packet.type === 'COMMIT_QUEUE') {
      await handleCommitPartyQueue();
      return;
    }

    if (packet.type === 'SHEET_ROLL') {
      await handleSheetRoll(char, packet);
      return;
    }

    if (packet.type === 'TOGGLE_SPELL_SLOT' && char) {
      const lvl = String(packet.level);
      const max = (char.spellSlotsMax && char.spellSlotsMax[lvl]) || 0;
      const cur = (char.spellSlotsCurrent && char.spellSlotsCurrent[lvl]) || 0;
      char.spellSlotsCurrent = char.spellSlotsCurrent || {};
      // Clicking an available slot uses it; clicking a used slot restores up to that slot
      char.spellSlotsCurrent[lvl] = packet.slotIdx < cur ? packet.slotIdx : Math.min(max, packet.slotIdx + 1);
      syncStateToGuests();
      renderAll();
      return;
    }

    if (packet.type === 'USE_FEATURE' && char) {
      if (packet.featureId === 'second_wind') {
        const left = char.featureUses?.second_wind ?? 1;
        if (left <= 0) return;
        const d = window.DnD.Character.compute(char);
        const roll = window.DnD.Dice.rollDie(10);
        const heal = roll + char.level;
        char.hp = Math.min(d.maxHp, char.hp + heal);
        char.featureUses = char.featureUses || {};
        char.featureUses.second_wind = left - 1;
        window.DnD.SFX.heal();
        addLog('roll', `💚 **${char.name}** ใช้ **ฮึดสู้ (Second Wind)** ฟื้นพลังชีวิต +${heal} HP (d10=${roll} + Lv.${char.level}) → ${char.hp}/${d.maxHp} HP`, char.name);
        syncStateToGuests();
        renderAll();
      }
      return;
    }

    if (packet.type === 'ADJUST_HP' && char) {
      const d = window.DnD.Character.compute(char);
      char.hp = Math.max(0, Math.min(d.maxHp, char.hp + packet.delta));
      if (char.hp > 0) {
        char.conditions = (char.conditions || []).filter(c => c !== 'unconscious');
        char.deathSaves = { successes: 0, failures: 0 };
      }
      const encEntry = state.encounter.order.find(o => o.charId === char.id);
      if (encEntry) encEntry.alive = char.hp > 0;
      syncStateToGuests();
      renderAll();
      return;
    }

    if (packet.type === 'REST' && char) {
      if (packet.restType === 'short') {
        const r = window.DnD.Character.shortRest(char);
        window.DnD.SFX.heal();
        addLog('system', `🏕️ **${char.name}** พักสั้น (Short Rest 1 ชม.) ใช้ Hit Die ฟื้นฟู +${r.healed} HP (ปัจจุบัน ${r.newHp}/${r.maxHp})`);
      } else {
        state.party.forEach(p => window.DnD.Character.longRest(p));
        window.DnD.SFX.heal();
        addLog('system', `🌙 ปาร์ตี้ตั้งแคมป์ **พักยาว (Long Rest 8 ชม.)** — ทุกคนฟื้น HP เต็ม 100% และคืนช่องเวทมนตร์ทั้งหมดแล้ว!`);
      }
      syncStateToGuests();
      renderAll();
      return;
    }

    if (packet.type === 'USE_ITEM' && char) {
      const entry = char.inventory[packet.itemIndex];
      if (!entry || entry.qty <= 0) return;
      const item = window.DnD.RULES.items[entry.id];
      if (!item || !item.usable) return;
      if (item.effectType === 'heal') {
        const d = window.DnD.Character.compute(char);
        const r = window.DnD.Dice.rollExpression(item.dice);
        char.hp = Math.min(d.maxHp, char.hp + r.total);
        entry.qty--;
        if (entry.qty <= 0) char.inventory.splice(packet.itemIndex, 1);
        window.DnD.SFX.heal();
        addLog('roll', `🧪 **${char.name}** ดื่ม **${item.nameTh}** ฟื้นพลังชีวิต +${r.total} HP (${r.text}) → ${char.hp}/${d.maxHp} HP`, char.name);
      }
      syncStateToGuests();
      renderAll();
      return;
    }

    if (packet.type === 'TOGGLE_INSPIRATION' && char) {
      char.inspiration = !char.inspiration;
      syncStateToGuests();
      renderAll();
      return;
    }

    if (packet.type === 'DEATH_SAVE' && char) {
      const roll = window.DnD.Dice.rollD20({ modifier: 0, lucky: window.DnD.Character.compute(char).isLucky });
      char.deathSaves = char.deathSaves || { successes: 0, failures: 0 };
      let resText = '';
      if (roll.natural === 20) {
        char.hp = 1;
        char.deathSaves = { successes: 0, failures: 0 };
        char.conditions = (char.conditions || []).filter(c => c !== 'unconscious');
        resText = '✨ **ทอยออก 20! ฟื้นคืนสติทันทีพร้อม 1 HP!**';
      } else if (roll.natural === 1) {
        char.deathSaves.failures = Math.min(3, char.deathSaves.failures + 2);
        resText = '💀 **ทอยออก 1! นับพลาด 2 ครั้ง!**';
      } else if (roll.natural >= 10) {
        char.deathSaves.successes = Math.min(3, char.deathSaves.successes + 1);
        resText = '🟢 สำเร็จ 1 ครั้ง!';
        if (char.deathSaves.successes >= 3) { char.stable = true; resText += ' (พ้นขีดอันตรายแล้ว!)'; }
      } else {
        char.deathSaves.failures = Math.min(3, char.deathSaves.failures + 1);
        resText = '🔴 พลาด 1 ครั้ง!';
      }
      addLog('roll', `💀 **${char.name}** ทอยยื้อชีวิต (Death Saving Throw): d20 = **${roll.natural}** → ${resText}`, char.name);
      showDiceToast({ label: `${char.name} — Death Save`, total: roll.natural, detail: resText, isNat20: roll.natural === 20, isNat1: roll.natural === 1 });
      syncStateToGuests();
      renderAll();
      return;
    }

    if (packet.type === 'UPDATE_NOTES') {
      state.partyNotes = packet.text || '';
      localStorage.setItem(STORAGE_KEY_NOTES, state.partyNotes);
      syncStateToGuests();
      return;
    }
    if (packet.type === 'SHOW_HANDOUT') {
      if (postHandoutToTable(packet.handoutId, packet.senderName || 'โต๊ะผจญภัย')) {
        syncStateToGuests();
        renderTableLeft();
      }
      return;
    }
  }

  // ---------------- DICE ROLLS & CLOSED-LOOP DM REACTION ----------------
  async function feedRollToAI(charName, rollPrompt) {
    if (window.DnD.DMEngine.getMode() === 'offline') return;
    state.dmThinking = true;
    renderTableLeft();
    const reply = await window.DnD.DMEngine.respond({
      campaign: state.campaign,
      scene: getActiveSceneContext(),
      party: state.party,
      combatState: state.encounter,
      history: state.logs,
      playerName: charName,
      playerText: rollPrompt
    });
    state.dmThinking = false;
    addLog('dm', reply.text, 'Dungeon Master');
    applyDMDirectives(reply);
    syncStateToGuests();
    renderAll();
  }

  async function resolvePendingCheck(char, rollMode) {
    if (!state.pendingCheck || !char) return;
    const chk = state.pendingCheck;
    const d = window.DnD.Character.compute(char);
    const skInfo = window.DnD.RULES.skills.find(s => s.id === chk.skill);
    const bonus = d.skills[chk.skill]?.bonus ?? 0;

    const effectiveMode = (chk.rollMode && chk.rollMode !== 'normal' && rollMode === 'normal')
      ? chk.rollMode
      : rollMode;

    const roll = window.DnD.Dice.rollD20({
      modifier: bonus,
      mode: effectiveMode,
      lucky: d.isLucky
    });

    const success = roll.total >= chk.dc;
    const label = `${char.name} ทอย ${chk.labelTh}`;
    addLog('roll', `🎲 **${char.name}** ทอย **${skInfo ? skInfo.nameTh : chk.skill}** (DC ${chk.dc})\nผลทอย: ${roll.formulaText} → ${success ? '✅ **สำเร็จ!**' : '❌ **ไม่สำเร็จ!**'}`, char.name);
    showDiceToast({
      label,
      total: roll.total,
      detail: `${roll.formulaText} vs DC ${chk.dc} → ${success ? 'สำเร็จ!' : 'พลาด!'}`,
      isNat20: roll.isNat20,
      isNat1: roll.isNat1
    });

    state.pendingCheck = null;
    syncStateToGuests();
    renderAll();

    if (window.DnD.DMEngine.getMode() !== 'offline') {
      const outcomeTag = roll.isNat20
        ? 'CRITICAL SUCCESS (Natural 20! สำเร็จระดับตำนาน!)'
        : roll.isNat1
        ? 'CRITICAL FUMBLE (Natural 1! พลาดแบบฮาแตก/พลิกผัน!)'
        : success
        ? 'สำเร็จ (Success)'
        : 'ไม่สำเร็จ (Failure)';
      const skillName = skInfo ? `${skInfo.nameTh} (${skInfo.nameEn})` : chk.skill;
      await feedRollToAI(
        char.name,
        `[ผลการทอยลูกเต๋า] ${char.name} ทอย ${skillName} เป้าหมาย DC ${chk.dc} → ได้รวม ${roll.total} (${roll.formulaText}) ผลลัพธ์: ${outcomeTag} — จงบรรยายเหตุการณ์ที่เกิดขึ้นต่อทันที!`
      );
    } else {
      const msg = roll.isNat20
        ? `✨ **สุดยอดมาก! (Natural 20)** แผนของ **${char.name}** สำเร็จเหนือความคาดหมาย! พวกคุณจะทำอะไรต่อ?`
        : roll.isNat1
        ? `💥 **โอ๊ะโอ! (Natural 1)** ดูเหมือน **${char.name}** จะสะดุดจังหวะอย่างน่าขำขัน! ปาร์ตี้จะแก้เกมนี้ยังไงต่อ?`
        : success
        ? `✅ **สำเร็จ!** **${char.name}** ทำตามแผนได้อย่างราบรื่น พิมพ์เล่าได้เลยว่าอยากทำอะไรต่อ!`
        : `❌ **ยังไม่สำเร็จนัก...** แผนของ **${char.name}** ติดขัดเล็กน้อย ลองเปลี่ยนแผนหรือให้เพื่อนเข้ามาช่วยดูสิ!`;
      addLog('dm', msg, 'Dungeon Master');
      syncStateToGuests();
      renderAll();
    }
  }

  async function handleSheetRoll(char, packet) {
    const rollerName = char ? char.name : (state.playerName || 'ผู้เล่น');
    const d = char ? window.DnD.Character.compute(char) : null;
    const rules = window.DnD.RULES;

    if (packet.kind === 'die') {
      const sides = packet.sides;
      if (sides === 20) {
        const rollMode = packet.rollMode || state.rollMode || 'normal';
        const r = window.DnD.Dice.rollD20({ modifier: 0, mode: rollMode, lucky: d ? d.isLucky : false });
        const dicePairNote = r.r2 !== null ? ` *(ทอย 2d20: ${r.r1}, ${r.r2} → เลือก **${r.natural}**)*` : '';
        const luckyNote = r.luckyTriggered ? ' 🍀*(Halfling Lucky ทอยใหม่!)*' : '';
        const critNote = r.isNat20 ? ' ✨ **NATURAL 20!**' : r.isNat1 ? ' 💀 **NATURAL 1!**' : '';
        addLog('roll', `🎲 **${rollerName}** ทอย **d20** (${r.modeLabel}): **${r.natural}**${dicePairNote}${luckyNote}${critNote}`, rollerName);
        const toastDetail = (r.r2 !== null ? `${r.modeLabel} • 2d20 (${r.r1}, ${r.r2}) → ${r.natural}` : r.modeLabel) + (r.luckyTriggered ? ' 🍀โชคช่วยทอยใหม่!' : '');
        showDiceToast({ label: `${rollerName} — d20`, total: r.natural, detail: toastDetail, isNat20: r.isNat20, isNat1: r.isNat1 });
        syncStateToGuests();
        renderAll();
        if (packet.sendToDM && window.DnD.DMEngine.getMode() !== 'offline') {
          const dmPair = r.r2 !== null ? ` (ทอย 2d20 ออก ${r.r1} และ ${r.r2} เลือก ${r.natural})` : '';
          const dmCrit = r.isNat20 ? ' — NATURAL 20!' : r.isNat1 ? ' — NATURAL 1!' : '';
          await feedRollToAI(rollerName, `[ผลการทอยลูกเต๋า] ${rollerName} ทอย d20 (${r.modeLabel}) ได้ **${r.natural}**${dmPair}${dmCrit}`);
        }
        return;
      }
      const r = window.DnD.Dice.rollDie(sides);
      addLog('roll', `🎲 **${rollerName}** ทอยลูกเต๋า **d${sides}** ได้ **${r}**`, rollerName);
      showDiceToast({ label: `${rollerName} — d${sides}`, total: r, detail: `ทอยลูกเต๋า ${sides} หน้า` });
      syncStateToGuests();
      renderAll();
      if (packet.sendToDM && window.DnD.DMEngine.getMode() !== 'offline') {
        await feedRollToAI(rollerName, `[ผลการทอยลูกเต๋า] ${rollerName} ทอยลูกเต๋า d${sides} ได้ **${r}**`);
      }
      return;
    }

    if (!char || !d) return;
    let label = '';
    let modifier = 0;

    if (packet.kind === 'ability') {
      const ab = rules.abilities[packet.key];
      label = `ค่าพลัง ${ab.nameTh} (${ab.short})`;
      modifier = d.mods[packet.key];
    } else if (packet.kind === 'save') {
      const ab = rules.abilities[packet.key];
      label = `ทอยป้องกัน ${ab.nameTh} Save`;
      modifier = d.saves[packet.key].bonus;
    } else if (packet.kind === 'skill') {
      const sk = rules.skills.find(s => s.id === packet.key);
      label = `ทักษะ ${sk.nameTh} (${sk.nameEn})`;
      modifier = d.skills[packet.key].bonus;
    } else if (packet.kind === 'init') {
      label = 'ลำดับเทิร์น (Initiative)';
      modifier = d.initiative;
    }

    const r = window.DnD.Dice.rollD20({
      modifier,
      mode: packet.rollMode || state.rollMode,
      lucky: d.isLucky,
      blessed: packet.kind === 'save' && char.conditions && char.conditions.includes('blessed')
    });

    addLog('roll', `🎲 **${char.name}** ทอย **${label}** (${r.modeLabel})\nผลลัพธ์: ${r.formulaText}`, char.name);
    showDiceToast({
      label: `${char.name} — ${label}`,
      total: r.total,
      detail: r.formulaText,
      isNat20: r.isNat20,
      isNat1: r.isNat1
    });
    syncStateToGuests();
    renderAll();

    if (packet.sendToDM && window.DnD.DMEngine.getMode() !== 'offline' && packet.kind !== 'init') {
      await feedRollToAI(char.name, `[ผลการทอยลูกเต๋า] ${char.name} ทอย ${label} ได้รวม **${r.total}** (${r.formulaText}) — จงบรรยายผลลัพธ์!`);
    }
  }

  // ---------------- APPLY STRUCTURED AI DM DIRECTIVES ----------------
  function applyDMDirectives(reply) {
    const rewardNotes = [];

    // 1. Dynamic Open-World Location Update
    if (reply.newLocation) {
      state.currentLocation = reply.newLocation;
      addLog('system', `📍 **เดินทางมาถึง:** ${reply.newLocation}`);
    }

    // 2. Grant XP
    if (reply.rewards && reply.rewards.xp > 0 && state.party.length > 0) {
      const xpAmt = reply.rewards.xp;
      const lvlMsgs = [];
      state.party.forEach(c => {
        const res = window.DnD.Character.addXP(c, xpAmt);
        if (res.leveledUp) lvlMsgs.push(`🎉 **${c.name}** เลเวลอัปเป็น **Lv.${res.level}**!`);
      });
      rewardNotes.push(`⭐ +${xpAmt} XP (ทุกคน)`);
      if (lvlMsgs.length) {
        addLog('system', lvlMsgs.join('\n'));
        window.DnD.SFX.crit();
      }
    }

    // 3. Grant Gold
    if (reply.rewards && reply.rewards.gold > 0 && state.party.length > 0) {
      state.party.forEach(c => { c.gold = (c.gold || 0) + reply.rewards.gold; });
      rewardNotes.push(`💰 +${reply.rewards.gold} เหรียญทอง (ทุกคน)`);
    }

    // 4. Grant Items
    if (reply.rewards && reply.rewards.items && reply.rewards.items.length > 0 && state.party.length > 0) {
      const allItems = window.DnD.RULES.items || {};
      reply.rewards.items.forEach(rawName => {
        const clean = String(rawName || '').trim();
        if (!clean) return;
        const lower = clean.toLowerCase();
        const matchedId = Object.keys(allItems).find(id =>
          id.toLowerCase() === lower ||
          (allItems[id].nameTh && allItems[id].nameTh.toLowerCase().includes(lower))
        );
        const displayName = matchedId ? allItems[matchedId].nameTh : clean;
        const customId = matchedId || ('custom_' + lower.replace(/[^a-z0-9ก-๙]+/gi, '_').slice(0, 32));
        const targets = matchedId === 'potion_healing' ? state.party : [getSelectedChar() || state.party[0]];

        targets.forEach(p => {
          if (!p) return;
          p.inventory = p.inventory || [];
          const existing = p.inventory.find(i => i.id === customId);
          if (existing) existing.qty = (existing.qty || 1) + 1;
          else if (matchedId) p.inventory.push({ id: matchedId, qty: 1 });
          else p.inventory.push({ id: customId, nameTh: clean, icon: '🎁', descTh: 'ไอเทมพิเศษที่ได้รับจาก Dungeon Master', qty: 1 });
        });
        rewardNotes.push(`🎁 ได้รับ: **${displayName}**`);
      });
    }

    if (rewardNotes.length > 0) {
      window.DnD.SFX.heal();
      addLog('system', `📜 **DM มอบรางวัล:** ${rewardNotes.join(' • ')}`);
    }

    // 5. Inspiration (Rule of Cool!)
    if (reply.inspirations && reply.inspirations.length > 0 && state.party.length > 0) {
      reply.inspirations.forEach(targetName => {
        const lower = String(targetName || '').toLowerCase();
        const hero = (lower && state.party.find(c => c.name.toLowerCase().includes(lower))) || getSelectedChar() || state.party[0];
        if (hero) {
          hero.inspiration = true;
          window.DnD.SFX.crit();
          addLog('system', `🌟 **Rule of Cool!** DM มอบ **แรงบันดาลใจ (Inspiration)** ให้ **${hero.name}**!`);
        }
      });
    }

    // 6. Hero Damage / Heal
    if (reply.hpEffects && reply.hpEffects.length > 0 && state.party.length > 0) {
      reply.hpEffects.forEach(eff => {
        const lower = String(eff.target || '').toLowerCase();
        const hero = state.party.find(c => c.name.toLowerCase().includes(lower)) || getSelectedChar() || state.party[0];
        if (!hero) return;
        const d = window.DnD.Character.compute(hero);
        if (eff.type === 'damage') {
          hero.hp = Math.max(0, hero.hp - eff.amount);
          window.DnD.SFX.hit();
          addLog('system', `💥 **${hero.name}** ได้รับบาดเจ็บ -${eff.amount} HP (เหลือ ${hero.hp}/${d.maxHp} HP)`);
        } else {
          hero.hp = Math.min(d.maxHp, hero.hp + eff.amount);
          window.DnD.SFX.heal();
          addLog('system', `💚 **${hero.name}** ฟื้นพลังชีวิต +${eff.amount} HP (ปัจจุบัน ${hero.hp}/${d.maxHp} HP)`);
        }
        const ord = state.encounter.order.find(o => o.charId === hero.id);
        if (ord) ord.alive = hero.hp > 0;
      });
    }

    // 7. Encounter / Enemy Damage / Defeat / End Combat
    if (reply.triggerCombat && !state.encounter.active) {
      startEncounter(reply.encounterEnemies || []);
    }
    if (reply.enemyDamage && reply.enemyDamage.length > 0 && state.encounter.active) {
      reply.enemyDamage.forEach(ed => {
        const lower = ed.name.toLowerCase();
        const en = state.encounter.enemies.find(e => e.name.toLowerCase().includes(lower) && e.hp > 0)
          || state.encounter.enemies.find(e => e.hp > 0);
        if (en) {
          en.hp = Math.max(0, en.hp - ed.amount);
          const ord = state.encounter.order.find(o => o.id === en.id);
          if (ord) { ord.hp = en.hp; ord.alive = en.hp > 0; }
          addLog('system', `⚔️ **${en.name}** โดนดาเมจ -${ed.amount} HP ${en.hp <= 0 ? '💀 (พ่ายแพ้แล้ว!)' : `(เหลือ ${en.hp}/${en.maxHp} HP)`}`);
        }
      });
    }
    if (reply.enemyDefeated && reply.enemyDefeated.length > 0 && state.encounter.active) {
      reply.enemyDefeated.forEach(name => {
        const lower = name.toLowerCase();
        const en = state.encounter.enemies.find(e => e.name.toLowerCase().includes(lower));
        if (en) {
          en.hp = 0;
          const ord = state.encounter.order.find(o => o.id === en.id);
          if (ord) { ord.hp = 0; ord.alive = false; }
          addLog('system', `💀 **${en.name}** พ่ายแพ้แล้ว!`);
        }
      });
    }
    if (reply.endCombat && state.encounter.active) {
      endEncounter('สิ้นสุดการต่อสู้! ปาร์ตี้คลี่คลายสถานการณ์ได้สำเร็จ');
    } else if (areAllEnemiesDefeated()) {
      endEncounter('ศัตรูทั้งหมดพ่ายแพ้แล้ว! สิ้นสุดการต่อสู้ กลับสู่การสำรวจอิสระ');
    }

    // 8. Auto-Handouts ([SHOW_HANDOUT:id])
    if (reply.handouts && reply.handouts.length > 0) {
      reply.handouts.forEach(hid => postHandoutToTable(hid, 'Dungeon Master — ภาพประกอบฉาก'));
    }

    // 9. Memory Saved Notice
    if (reply.memoryAdded && reply.memoryAdded.length > 0) {
      addLog('system', `🧠 **บันทึกความจำแคมเปญข้ามวันแล้ว:** ${reply.memoryAdded.join(' / ')}`);
    }

    // 10. Skill Check
    if (reply.suggestedCheck) {
      state.pendingCheck = reply.suggestedCheck;
    }
  }

  // ---------------- FREEFORM STORY ACTIONS & PARTY QUEUE ----------------
  function formatIntentPrefix(intent) {
    if (intent === 'say') return { promptTag: '[พูดในบทตัวละคร]' };
    if (intent === 'ask') return { promptTag: '[ถาม DM]' };
    return { promptTag: '[ลงมือทำ]' };
  }

  async function handleFreeAction(senderName, text, intent = 'do', charId = null) {
    if (!text || !text.trim()) return;
    const clean = text.trim();
    const meta = formatIntentPrefix(intent);
    const speakerChar = charId ? state.party.find(c => c.id === charId) : getSelectedChar();
    const resolvedCharId = speakerChar ? speakerChar.id : (charId || null);
    const avatar = speakerChar ? speakerChar.avatar : '🎲';
    const displayLog = intent === 'say' ? `“${clean}”` : clean;

    const isCombatAction = state.encounter.active && intent !== 'ask';
    const activeBlock = isCombatAction ? computeCombatBlock() : null;
    const combatBlockContext = isCombatAction ? buildCombatBlockContext(activeBlock) : null;

    addLog('player', displayLog, senderName, {
      intent,
      avatar,
      charId: resolvedCharId,
      heroSlot: getHeroColorSlot(resolvedCharId, senderName)
    });
    state.dmThinking = true;
    syncStateToGuests();
    renderTableLeft();

    const reply = await window.DnD.DMEngine.respond({
      campaign: state.campaign,
      scene: getActiveSceneContext(),
      party: state.party,
      combatState: state.encounter,
      combatBlockContext,
      history: state.logs,
      playerName: senderName,
      playerText: `${meta.promptTag} ${clean}`
    });

    state.dmThinking = false;
    addLog('dm', reply.text, 'Dungeon Master');
    applyDMDirectives(reply);
    if (isCombatAction && state.encounter.active) {
      advanceToNextCombatBlock(activeBlock);
    }
    syncStateToGuests();
    renderAll();
  }

  async function handleCommitPartyQueue() {
    if (!state.actionQueue || state.actionQueue.length === 0) return;
    const isCombatBlock = state.encounter.active;
    const activeBlock = isCombatBlock ? computeCombatBlock() : null;
    const combatBlockContext = isCombatBlock ? buildCombatBlockContext(activeBlock) : null;

    let queued = [...state.actionQueue];
    state.actionQueue = [];

    if (isCombatBlock) {
      queued.sort((a, b) => getHeroInitiative(b.charId) - getHeroInitiative(a.charId));
    }

    const combinedLines = [];
    queued.forEach(item => {
      const meta = formatIntentPrefix(item.intent);
      const displayLog = item.intent === 'say' ? `“${item.text}”` : item.text;
      addLog('player', displayLog, item.sender, {
        intent: item.intent,
        avatar: item.avatar || '🎲',
        charId: item.charId || null,
        heroSlot: getHeroColorSlot(item.charId, item.sender)
      });
      if (isCombatBlock) {
        const initVal = getHeroInitiative(item.charId);
        const initTag = initVal > -999 ? ` [Init ${initVal}]` : '';
        combinedLines.push(`- ${item.sender}${initTag} ${meta.promptTag}: ${item.text}`);
      } else {
        combinedLines.push(`- ${item.sender} ${meta.promptTag}: ${item.text}`);
      }
    });

    state.dmThinking = true;
    syncStateToGuests();
    renderTableLeft();

    const partyPrompt = isCombatBlock
      ? `[ช่วงคิวการต่อสู้ รอบที่ ${state.encounter.round} — ฮีโร่ ${queued.length} คนลงมือตามลำดับ Initiative]\n${combinedLines.join('\n')}\n\nจงตัดสินการกระทำของแต่ละคนตามลำดับ Initiative (สูงไปต่ำ) และดำเนินการเทิร์นของศัตรูที่อยู่ถัดจากช่วงคิวนี้ทันทีในคำตอบเดียวกัน:`
      : `[แผนรวมทั้งปาร์ตี้ — มีสมาชิก ${queued.length} คนลงมือพร้อมกัน]\n${combinedLines.join('\n')}\n\nจงร้อยเรียงแผนของทุกคนเข้าเป็นเหตุการณ์เดียวกันและตัดสินผลตามกฎ D&D 5e:`;

    const reply = await window.DnD.DMEngine.respond({
      campaign: state.campaign,
      scene: getActiveSceneContext(),
      party: state.party,
      combatState: state.encounter,
      combatBlockContext,
      history: state.logs,
      playerName: isCombatBlock ? 'ช่วงคิวปาร์ตี้' : 'ทั้งปาร์ตี้',
      playerText: partyPrompt
    });

    state.dmThinking = false;
    addLog('dm', reply.text, 'Dungeon Master');
    applyDMDirectives(reply);
    if (isCombatBlock && state.encounter.active) {
      advanceToNextCombatBlock(activeBlock);
    }
    syncStateToGuests();
    renderAll();
  }

  // ---------------- RENDERING ----------------
  function renderTopbar() {
    const sess = getSessionInfo();
    const user = window.DnD.Cloud && window.DnD.Cloud.getUser ? window.DnD.Cloud.getUser() : null;
    const roomSlot = document.getElementById('topbar-room-slot');
    if (!roomSlot) return;

    if (state.view === 'lobby') {
      if (user) {
        roomSlot.innerHTML = `
          <span class="badge badge-green">☁️ ${escapeHtml(user.displayName)}</span>
          <button type="button" class="btn btn-xs" id="topbar-signout-btn" title="ออกจากระบบ Google">ออกจากระบบ</button>
        `;
        document.getElementById('topbar-signout-btn')?.addEventListener('click', async () => {
          await window.DnD.Cloud.signOutUser();
          state.cloudCampaigns = [];
          renderAll();
        });
      } else {
        roomSlot.innerHTML = `<span class="badge">📜 D&amp;D 5e Player's Handbook (ภาษาไทย)</span>`;
      }
      return;
    }

    const dmStatus = window.DnD.DMEngine.getStatusInfo();
    let roomBadgeHtml = '';
    if (sess.isCloud) {
      const roleLabel = sess.role === 'host' ? '👑 หัวหน้าห้อง' : '🛡️ ผู้เล่น';
      const hostDot = sess.hostOnline ? '🟢' : '🟡';
      const hostHint = sess.role === 'host'
        ? 'บันทึก Cloud อัตโนมัติ'
        : (sess.hostOnline ? 'หัวหน้าห้องออนไลน์' : 'รอหัวหน้าห้องเข้าโต๊ะ');
      roomBadgeHtml = `
        <span class="room-badge cloud-room-badge" id="copy-room-btn" title="คลิกเพื่อคัดลอกรหัสและลิงก์ชวนเพื่อนเข้าแคมเปญถาวร">
          ☁️ ${escapeHtml(sess.roomCode)} • ${roleLabel} (${sess.connectedCount} คน) • ${hostDot} ${hostHint} 📋 แชร์
        </span>
      `;
    } else {
      roomBadgeHtml = `
        <span class="room-badge" id="copy-room-btn" title="โหมดเล่นเดี่ยวบนเครื่องนี้">
          📖 โต๊ะเดี่ยว / เล่นหลายตัวละคร
        </span>
      `;
    }

    roomSlot.innerHTML = `
      ${roomBadgeHtml}
      <span class="badge ${dmStatus.badgeClass}" id="topbar-dm-badge" style="cursor:pointer;" title="คลิกเพื่อสลับโหมด DM">
        ${escapeHtml(dmStatus.labelTh)}
      </span>
    `;
    const dmBadge = document.getElementById('topbar-dm-badge');
    if (dmBadge) dmBadge.addEventListener('click', openSettingsModal);

    const copyBtn = document.getElementById('copy-room-btn');
    if (copyBtn && sess.isCloud) {
      copyBtn.addEventListener('click', () => {
        const url = `${location.origin}${location.pathname}?campaign=${sess.roomCode}`;
        navigator.clipboard?.writeText(url).catch(() => {});
        alert(`คัดลอกลิงก์แคมเปญถาวรแล้ว!\n\nรหัสแคมเปญ: ${sess.roomCode}\nลิงก์ชวนเพื่อน: ${url}\n\nส่งให้เพื่อนล็อกอิน Google แล้วกรอกรหัสนี้เพื่อร่วมวง — ครั้งหน้าแค่กด "กลับเข้าโต๊ะเล่นต่อ" จากหน้าหลักได้เลย!`);
      });
    }
  }

  function renderLobby() {
    const el = document.getElementById('view-lobby');
    if (!el) return;
    const urlParams = new URLSearchParams(location.search);
    const presetCode = (urlParams.get('campaign') || urlParams.get('room') || '').toUpperCase();
    const cloud = window.DnD.Cloud;
    const cloudAvailable = !!(cloud && cloud.isAvailable());
    const user = cloudAvailable ? cloud.getUser() : null;

    // Saved Cloud Campaigns Section
    let cloudBannerHtml = '';
    if (!cloudAvailable) {
      cloudBannerHtml = `
        <div class="ornate-panel cloud-lobby-panel">
          <div class="cloud-lobby-head">
            <div>
              <h3>☁️ แคมเปญออนไลน์ถาวร (Firebase Cloud)</h3>
              <p class="cloud-sub">กำลังโหลดการเชื่อมต่อ Firebase... (หรือคุณสามารถกดเล่นเดี่ยวด้านบนได้ทันที)</p>
            </div>
          </div>
        </div>
      `;
    } else if (!user) {
      cloudBannerHtml = `
        <div class="ornate-panel cloud-lobby-panel">
          <div class="cloud-lobby-head">
            <div>
              <h3>☁️ แคมเปญออนไลน์ถาวร — เซฟบน Cloud กลับเข้าเล่นต่อได้ทุกสัปดาห์</h3>
              <p class="cloud-sub">ล็อกอิน Google 1 คลิก เพื่อสร้างแคมเปญถาวรร่วมกับเพื่อน เซฟ HP / เวท / ของ / แชทอัตโนมัติทุกเทิร์น และจำตัวละครของคุณไว้ให้ทุกครั้งที่กลับมา</p>
              ${presetCode ? `<div class="cloud-invite-banner">🔗 คุณได้รับคำเชิญเข้าแคมเปญรหัส <strong>${escapeHtml(presetCode)}</strong> — กดเข้าสู่ระบบด้วย Google ด้านขวาเพื่อเข้าร่วมโต๊ะของเพื่อนได้เลย!</div>` : ''}
            </div>
            <button type="button" class="btn btn-primary cloud-google-btn" id="btn-google-signin">
              🔐 เข้าสู่ระบบด้วย Google
            </button>
          </div>
          ${state.cloudError ? `<div class="cloud-error-box">⚠️ ${escapeHtml(state.cloudError)}</div>` : ''}
        </div>
      `;
    } else {
      let listHtml = '';
      if (state.cloudLoading) {
        listHtml = `<div class="cloud-empty">⏳ กำลังโหลดแคมเปญที่บันทึกไว้ของคุณจาก Cloud...</div>`;
      } else if (state.cloudError) {
        listHtml = `<div class="cloud-error-box">⚠️ ${escapeHtml(state.cloudError)}</div>`;
      } else if (!state.cloudCampaigns || state.cloudCampaigns.length === 0) {
        listHtml = `<div class="cloud-empty">ยังไม่มีแคมเปญออนไลน์ที่บันทึกไว้ — กด <strong>สร้างแคมเปญถาวร</strong> หรือกรอกรหัสเพื่อนด้านล่างได้เลย!</div>`;
      } else {
        listHtml = `<div class="cloud-campaign-list">` + state.cloudCampaigns.map(c => {
          const rolePill = c.isHost
            ? `<span class="cloud-role-pill is-host">👑 หัวหน้าห้อง</span>`
            : `<span class="cloud-role-pill is-guest">🛡️ ผู้เล่น</span>`;
          const heroTag = c.myHeroName
            ? `<span class="cloud-meta-chip">ตัวละครของคุณ: ${escapeHtml(c.myHeroName)}</span>`
            : `<span class="cloud-meta-chip">ปาร์ตี้ ${c.partyCount || 0} ฮีโร่</span>`;
          return `
            <div class="cloud-camp-card">
              <div class="cloud-camp-info">
                <div class="cloud-camp-title-row">
                  <strong class="cloud-camp-title">${escapeHtml(c.title)}</strong>
                  <span class="cloud-code-chip">${escapeHtml(c.code)}</span>
                  ${rolePill}
                </div>
                <div class="cloud-camp-meta">
                  <span>📍 ${escapeHtml(c.currentLocation || 'พร้อมออกเดินทาง')}</span>
                  <span>•</span>
                  ${heroTag}
                  <span>•</span>
                  <span>👥 ${c.memberCount} คน</span>
                  <span>•</span>
                  <span>🕒 ${escapeHtml(formatThaiRelativeTime(c.updatedAtMs))}</span>
                </div>
              </div>
              <div class="cloud-camp-actions">
                <button type="button" class="btn btn-primary btn-sm" data-resume-code="${escapeHtml(c.code)}">▶️ กลับเข้าโต๊ะเล่นต่อ</button>
                ${c.isHost ? `<button type="button" class="btn btn-xs cloud-del-btn" data-delete-code="${escapeHtml(c.code)}" title="ลบแคมเปญนี้">🗑️</button>` : ''}
              </div>
            </div>
          `;
        }).join('') + `</div>`;
      }

      cloudBannerHtml = `
        <div class="ornate-panel cloud-lobby-panel">
          <div class="cloud-lobby-head">
            <div class="cloud-user-row">
              ${user.photoURL ? `<img class="cloud-avatar" src="${escapeHtml(user.photoURL)}" alt="" referrerpolicy="no-referrer" />` : `<div class="cloud-avatar-fallback">🧙</div>`}
              <div>
                <h3 style="margin:0;">📚 แคมเปญออนไลน์ของ ${escapeHtml(user.displayName)}</h3>
                <div class="cloud-sub">ข้อมูลถูกบันทึกอัตโนมัติบน Cloud Firestore (${escapeHtml(user.email || 'Google Account')})</div>
              </div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="btn btn-xs" id="btn-refresh-cloud">🔄 รีเฟรช</button>
              <button type="button" class="btn btn-xs" id="btn-lobby-signout">ออกจากระบบ</button>
            </div>
          </div>
          ${presetCode ? `<div class="cloud-invite-banner" style="margin-top:8px;">🔗 พบรหัสคำเชิญ <strong>${escapeHtml(presetCode)}</strong> — กดปุ่ม <strong>"🚪 เข้าแคมเปญเพื่อน"</strong> ด้านล่างได้เลย!</div>` : ''}
          ${listHtml}
        </div>
      `;
    }

    el.innerHTML = `
      <div class="lobby-wrap">
        <div class="ornate-panel lobby-hero">
          <div class="badge" style="margin-bottom:10px;">📖 D&amp;D 5E HANDBOOK TABLETOP • LOST MINE OF PHANDELVER (ภาษาไทย)</div>
          <h2>${escapeHtml(state.campaign.titleTh)} — ${escapeHtml(state.campaign.titleEn || 'Chronicles of Fate')}</h2>
          <p>โต๊ะผจญภัย <strong>Dungeons &amp; Dragons 5e แท้ตามคู่มือ Handbook</strong> — พิมพ์เล่าจินตนาการอิสระ 100%, ใบตัวละครอ่านอย่างเดียว, ระบบช่วงคิว Initiative Block อัตโนมัติ, พร้อมเซฟแคมเปญออนไลน์เล่นต่อข้ามสัปดาห์ได้!</p>
          <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:16px;">
            <button class="btn btn-primary" id="btn-quick-start">📖 เล่นเดี่ยวทันที (ปาร์ตี้ 4 ฮีโร่พร้อมลุย)</button>
            <button class="btn btn-gold" id="btn-create-solo">✍️ สร้างตัวละครเองแล้วเล่นเดี่ยว</button>
          </div>
        </div>

        ${cloudBannerHtml}

        <div class="lobby-grid">
          <div class="ornate-panel lobby-card">
            <h3>👑 สร้างแคมเปญออนไลน์ถาวร (Host)</h3>
            <p>สร้างสมุดแคมเปญถาวรบน Cloud ส่งรหัสให้เพื่อนครั้งเดียว เล่นต่อได้ยาวหลายสัปดาห์! <em>(ใช้คีย์ AI DM หรือ Local Bridge จากเครื่องหัวหน้าห้องคนเดียว เพื่อนไม่ต้องใส่คีย์)</em></p>
            <div>
              <label style="font-size:12.5px;color:var(--ink-muted);">ชื่อโต๊ะ / ชื่อแคมเปญของกลุ่มคุณ</label>
              <input type="text" id="cloud-campaign-title" placeholder="เช่น เหมืองลับฯ — แก๊งคืนวันเสาร์" value="${escapeHtml(state.campaign.titleTh)} — โต๊ะเพื่อน" />
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:auto;">
              <button class="btn btn-primary" style="flex:1;" id="btn-host-cloud-quick">☁️ สร้างแคมเปญ (4 ฮีโร่พร้อมลุย)</button>
              <button class="btn btn-gold" id="btn-host-cloud-custom" title="สร้างแคมเปญแล้วเริ่มจากการสร้างตัวละครเอง">✍️ สร้างเอง</button>
            </div>
          </div>

          <div class="ornate-panel lobby-card">
            <h3>🤝 เข้าร่วมแคมเปญของเพื่อน (Join)</h3>
            <p>กรอกรหัสแคมเปญ 6 ตัวจากหัวหน้าห้อง เพื่อเข้าร่วมวงและกดจองตัวละครของคุณ (ครั้งหน้าไม่ต้องกรอกซ้ำ กดกลับเข้าเล่นต่อจากรายการด้านบนได้เลย)</p>
            <div>
              <label style="font-size:12.5px;color:var(--ink-muted);">รหัสแคมเปญ (Campaign Code)</label>
              <input type="text" id="join-code-input" placeholder="เช่น A7K9P2" value="${escapeHtml(presetCode)}" style="text-transform:uppercase;letter-spacing:1.5px;font-weight:700;" />
            </div>
            <button class="btn btn-gold" style="margin-top:auto;" id="btn-join-cloud">🚪 เข้าแคมเปญเพื่อน</button>
          </div>

          <div class="ornate-panel lobby-card">
            <h3>📚 โลกผจญภัย &amp; ตั้งค่า Dungeon Master</h3>
            <div class="mini-card" style="margin:0;">
              <div class="mini-card-title">🏰 ${escapeHtml(state.campaign.titleTh)} <span class="badge">${escapeHtml(state.campaign.levelRange || 'Lv.1–5')}</span></div>
              <div class="mini-card-desc">${escapeHtml(state.campaign.synopsisTh)}</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:auto;">
              <button class="btn btn-sm" id="btn-lobby-switch-camp">🔄 สลับแคมเปญ</button>
              <button class="btn btn-sm" id="btn-lobby-settings">⚙️ ตั้งค่า AI DM</button>
              <button class="btn btn-sm" id="btn-lobby-import">📂 นำเข้า (.json)</button>
            </div>
          </div>
        </div>

        <div id="lobby-status" style="text-align:center;color:var(--dnd-red);font-weight:700;min-height:24px;"></div>
      </div>
    `;

    const setStatus = (msg) => {
      const st = document.getElementById('lobby-status');
      if (st) st.textContent = msg;
    };

    async function ensureSignedIn() {
      if (!window.DnD.Cloud || !window.DnD.Cloud.isAvailable()) {
        throw new Error('Firebase SDK ยังโหลดไม่เสร็จ กรุณารีเฟรชหน้าเว็บสักครู่ครับ');
      }
      if (!window.DnD.Cloud.getUser()) {
        setStatus('🔐 กำลังเปิดหน้าต่างล็อกอิน Google...');
        await window.DnD.Cloud.signInGoogle();
      }
      return window.DnD.Cloud.getUser();
    }

    document.getElementById('btn-google-signin')?.addEventListener('click', async () => {
      state.cloudError = '';
      try {
        await ensureSignedIn();
        setStatus('');
      } catch (err) {
        state.cloudError = err.message;
        renderLobby();
      }
    });

    document.getElementById('btn-lobby-signout')?.addEventListener('click', async () => {
      await window.DnD.Cloud.signOutUser();
      state.cloudCampaigns = [];
      renderAll();
    });

    document.getElementById('btn-refresh-cloud')?.addEventListener('click', () => {
      refreshCloudCampaigns();
    });

    el.querySelectorAll('[data-resume-code]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const code = btn.dataset.resumeCode;
        setStatus(`⏳ กำลังเปิดแคมเปญ ${code} จาก Cloud...`);
        try {
          const res = await window.DnD.Cloud.joinOrResumeCampaign(code);
          hydrateFromCloudDoc(res.data, true);
          state.queueMode = 'queue';
          state.view = state.party.length > 0 ? 'arena' : 'creator';
          renderAll();
        } catch (err) {
          setStatus('❌ ' + err.message);
        }
      });
    });

    el.querySelectorAll('[data-delete-code]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const code = btn.dataset.deleteCode;
        if (!confirm(`ยืนยันการลบแคมเปญออนไลน์รหัส ${code} ออกจาก Cloud ถาวรหรือไม่?`)) return;
        setStatus(`⏳ กำลังลบแคมเปญ ${code}...`);
        try {
          await window.DnD.Cloud.deleteCampaign(code);
          await refreshCloudCampaigns();
          setStatus(`🗑️ ลบแคมเปญ ${code} เรียบร้อยแล้ว`);
        } catch (err) {
          setStatus('❌ ' + err.message);
        }
      });
    });

    document.getElementById('btn-quick-start').addEventListener('click', () => {
      window.DnD.Cloud?.leaveSession();
      window.DnD.Multiplayer.startSolo('หัวหน้าปาร์ตี้');
      startWithQuickParty();
    });

    document.getElementById('btn-create-solo').addEventListener('click', () => {
      window.DnD.Cloud?.leaveSession();
      window.DnD.Multiplayer.startSolo(state.playerName || 'ผู้เล่น');
      state.view = 'creator';
      renderAll();
    });

    async function createCloudCampaignFlow(withQuickParty) {
      try {
        const u = await ensureSignedIn();
        const titleInput = document.getElementById('cloud-campaign-title');
        const title = (titleInput ? titleInput.value.trim() : '') || `${state.campaign.titleTh} — โต๊ะเพื่อน`;
        state.playerName = u.displayName || state.playerName || 'หัวหน้าห้อง';
        localStorage.setItem('dnd_th_player_name', state.playerName);

        setStatus('☁️ กำลังสร้างสมุดแคมเปญถาวรบน Cloud Firestore...');
        window.DnD.Multiplayer.disconnect();

        if (withQuickParty) {
          state.party = [
            window.DnD.Character.createPreset('fighter', u.uid, 'ผู้เล่น 1'),
            window.DnD.Character.createPreset('wizard', 'party', 'ผู้เล่น 2'),
            window.DnD.Character.createPreset('cleric', 'party', 'ผู้เล่น 3'),
            window.DnD.Character.createPreset('rogue', 'party', 'ผู้เล่น 4')
          ];
          state.selectedCharId = state.party[0].id;
          state.logs = [];
          const sc = getOpeningScene();
          state.sceneId = sc.id;
          state.currentLocation = sc.locationTh || state.campaign.settingTh || 'โลกแฟนตาซี';
          state.encounter = { active: false, round: 1, turnIndex: 0, order: [], enemies: [] };
          state.pendingCheck = null;
          state.actionQueue = [];
          addLog('system', `📖 เริ่มแคมเปญออนไลน์ถาวร: **${title}** — ณ ${state.currentLocation}`);
          addLog('dm', `${sc.narrationTh}\n\n*ปาร์ตี้ของพวกคุณจะทำอะไรต่อ? พิมพ์เล่าอย่างอิสระด้านล่างได้เลย!*`, 'Dungeon Master');
          if (state.campaign.id === 'lost_mine_of_phandelver') {
            postHandoutToTable('map_sword_coast', 'Dungeon Master — กางแผนที่เริ่มต้น');
          } else if (state.campaign.id === 'blackspire_shadows') {
            postHandoutToTable('bs_map_oakhaven', 'Dungeon Master — กางแผนที่เริ่มต้น');
          }
        } else {
          state.party = [];
          state.selectedCharId = null;
          state.logs = [];
        }

        const res = await window.DnD.Cloud.createCampaign({
          title,
          campaignId: state.campaign.id,
          initialState: getSyncPayload()
        });
        state.queueMode = 'queue';
        if (withQuickParty && state.party[0]) {
          window.DnD.Cloud.claimHero(state.party[0].id).catch(() => {});
        }
        const shareUrl = `${location.origin}${location.pathname}?campaign=${res.code}`;
        navigator.clipboard?.writeText(shareUrl).catch(() => {});
        state.view = withQuickParty ? 'arena' : 'creator';
        renderAll();
        setTimeout(() => {
          alert(`☁️ สร้างแคมเปญออนไลน์ถาวรสำเร็จ!\n\nรหัสแคมเปญ: ${res.code}\nลิงก์ชวนเพื่อน (คัดลอกให้แล้ว): ${shareUrl}\n\nส่งรหัสหรือลิงก์นี้ให้เพื่อนแค่ครั้งเดียว — เล่นต่อข้ามสัปดาห์ได้ทันที ข้อมูลเซฟบน Cloud อัตโนมัติทุกเทิร์น!`);
        }, 120);
      } catch (err) {
        setStatus('❌ ' + err.message);
      }
    }

    document.getElementById('btn-host-cloud-quick').addEventListener('click', () => createCloudCampaignFlow(true));
    document.getElementById('btn-host-cloud-custom').addEventListener('click', () => createCloudCampaignFlow(false));

    document.getElementById('btn-join-cloud').addEventListener('click', async () => {
      const code = (document.getElementById('join-code-input')?.value || '').trim();
      if (!code) {
        setStatus('⚠️ กรุณากรอกรหัสแคมเปญ 6 ตัวจากเพื่อนก่อนครับ');
        return;
      }
      try {
        const u = await ensureSignedIn();
        state.playerName = u.displayName || state.playerName || 'นักผจญภัย';
        localStorage.setItem('dnd_th_player_name', state.playerName);
        setStatus(`☁️ กำลังเข้าสู่แคมเปญ ${code.toUpperCase()}...`);
        const res = await window.DnD.Cloud.joinOrResumeCampaign(code);
        hydrateFromCloudDoc(res.data, true);
        state.queueMode = 'queue';
        state.view = state.party.length > 0 ? 'arena' : 'creator';
        renderAll();
      } catch (err) {
        setStatus('❌ ' + err.message);
      }
    });

    document.getElementById('btn-lobby-switch-camp').addEventListener('click', () => {
      if (state.campaign.id === 'lost_mine_of_phandelver' && window.DnD.SAMPLE_CAMPAIGN) {
        state.campaign = window.DnD.SAMPLE_CAMPAIGN;
      } else if (window.DnD.LMOP_CAMPAIGN) {
        state.campaign = window.DnD.LMOP_CAMPAIGN;
      }
      state.sceneId = state.campaign.startSceneId;
      renderAll();
    });
    document.getElementById('btn-lobby-settings').addEventListener('click', openSettingsModal);
    document.getElementById('btn-lobby-import').addEventListener('click', openCampaignImportModal);
  }

  function startWithQuickParty() {
    state.party = [
      window.DnD.Character.createPreset('fighter', 'local', 'ผู้เล่น 1'),
      window.DnD.Character.createPreset('wizard', 'local', 'ผู้เล่น 2'),
      window.DnD.Character.createPreset('cleric', 'local', 'ผู้เล่น 3'),
      window.DnD.Character.createPreset('rogue', 'local', 'ผู้เล่น 4')
    ];
    state.selectedCharId = state.party[0].id;
    state.logs = [];
    state.view = 'arena';
    startCampaignOpening(true);
  }

  function renderCreator() {
    const el = document.getElementById('view-creator');
    if (!el) return;
    const sess = getSessionInfo();
    window.DnD.CreatorUI.render(el, {
      ownerId: sess.myPeerId,
      ownerName: state.playerName || sess.myPlayerName,
      onQuickParty: sess.role !== 'guest' ? startWithQuickParty : null,
      onCancel: () => {
        state.view = state.party.length > 0 ? 'arena' : 'lobby';
        renderAll();
      },
      onComplete: (char) => {
        state.selectedCharId = char.id;
        if (sess.isCloud && window.DnD.Cloud) {
          window.DnD.Cloud.claimHero(char.id).catch(() => {});
        }
        if (sess.role === 'guest') {
          dispatchAction({ type: 'ADD_CHAR', char });
          state.view = 'arena';
          renderAll();
        } else {
          const isFirst = state.party.length === 0;
          dispatchAction({ type: 'ADD_CHAR', char });
          state.view = 'arena';
          if (isFirst) startCampaignOpening(true);
          else renderAll();
        }
      }
    });
  }

  function getChapterHeaderImage() {
    const hdrs = state.campaign && state.campaign.chapterHeaders;
    if (!hdrs) return '';
    const loc = String(state.currentLocation || '').toLowerCase();
    if (/wave echo|คลื่นสะท้อน|forge|เตาหลอม/.test(loc)) return hdrs.part4 || hdrs.part1;
    if (/thundertree|cragmaw castle|ปราสาท|wyvern|owl well|conyberry|ใยแมงมุม/.test(loc)) return hdrs.part3 || hdrs.part1;
    if (/triboar|ไตรบอร์|cragmaw hideout|ถ้ำก็อบลิน|goblin arrows/.test(loc)) return hdrs.part1 || '';
    if (/phandalin|แฟนดาลิน|redbrand|ผ้าคลุมแดง|tresendar|stonehill/.test(loc)) return hdrs.part2 || hdrs.part1;
    return hdrs.part1 || '';
  }

  function renderTableLeft() {
    const banner = document.getElementById('dm-scene-banner');
    if (banner) {
      const hdrImg = getChapterHeaderImage();
      const stripStyle = hdrImg ? ` style="background-image:url('${escapeHtml(hdrImg)}');"` : '';
      banner.innerHTML = `
        <div class="lmop-watercolor-strip"${stripStyle}></div>
        <div class="lmop-chapter-head">
          <div class="scene-title">${escapeHtml(state.campaign.titleTh)}</div>
          <div class="scene-loc">📍 ${escapeHtml(state.currentLocation || state.campaign.settingTh)}</div>
        </div>
      `;
    }
    const footerTitle = document.getElementById('footer-left-title');
    if (footerTitle) {
      footerTitle.textContent = `${state.campaign.titleEn || state.campaign.titleTh} • ${state.currentLocation || ''}`.toUpperCase();
    }

    // Option 3: Automatic Read-Only Initiative Block Strip (Zero manual combat buttons!)
    const encEl = document.getElementById('encounter-strip');
    const activeBlock = state.encounter.active ? computeCombatBlock() : null;
    if (encEl) {
      if (state.encounter.active && activeBlock) {
        encEl.classList.remove('hidden');
        const queuedCharIds = new Set((state.actionQueue || []).map(q => q.charId).filter(Boolean));
        const activeHeroes = activeBlock.activeBlockHeroes;
        const followingMonsters = activeBlock.followingMonsters;

        const readyCount = activeHeroes.filter(h => h.charId && queuedCharIds.has(h.charId)).length;
        const activeNamesStr = activeHeroes.length > 0
          ? activeHeroes.map(h => `${h.name} [${h.init}]`).join(', ')
          : 'รอฟื้นสติ (Death Saves)';
        const monsterNamesStr = followingMonsters.map(m => m.name).join(', ');

        let subHint = '';
        if (activeHeroes.length >= 2) {
          subHint = `พิมพ์ส่งแผนพร้อมกันได้เลย! (ส่งแผนแล้ว ${readyCount}/${activeHeroes.length} คน)`
            + (followingMonsters.length > 0
              ? ` — จากนั้น ${monsterNamesStr} จะลงมืออัตโนมัติ`
              : ' — จากนั้นจะเลื่อนไปช่วงคิวถัดไปอัตโนมัติ');
        } else if (activeHeroes.length === 1) {
          subHint = 'พิมพ์เล่าการกระทำแล้วกดส่งได้เลย!'
            + (followingMonsters.length > 0
              ? ` (จากนั้น ${monsterNamesStr} จะลงมืออัตโนมัติ)`
              : ' (จากนั้นจะเลื่อนไปช่วงคิวถัดไปอัตโนมัติ)');
        } else {
          subHint = 'ฮีโร่หมดสติทุกคน — ทอย Death Saving Throw หรือพิมพ์ขอความช่วยเหลือ!';
        }

        const cardsHtml = state.encounter.order.map(o => {
          if (o.team === 'enemy') {
            if (!o.alive) {
              return `
                <div class="init-card enemy-card defeated">
                  <span class="init-name">${escapeHtml(o.avatar || '👹')} ${escapeHtml(o.name)}</span>
                  <span class="init-score">${o.init}</span>
                  <span class="init-status-badge badge-defeated">💀 พ่ายแพ้</span>
                </div>
              `;
            }
            const nextMonCls = activeBlock.followingMonsterIds.has(o.id) ? 'next-monster' : '';
            return `
              <div class="init-card enemy-card ${nextMonCls}">
                <span class="init-name">${escapeHtml(o.avatar || '👹')} ${escapeHtml(o.name)}</span>
                <span class="init-score">${o.init}</span>
                <span class="init-hp-pill">❤️ ${o.hp}/${o.maxHp}</span>
              </div>
            `;
          }

          // Hero card (read-only)
          if (!o.alive) {
            return `
              <div class="init-card hero-card defeated">
                <span class="init-name">${escapeHtml(o.avatar || '🛡️')} ${escapeHtml(o.name)}</span>
                <span class="init-score">${o.init}</span>
                <span class="init-status-badge badge-defeated">💀 หมดสติ</span>
              </div>
            `;
          }

          if (activeBlock.activeHeroCharIds.has(o.charId)) {
            const isReady = o.charId && queuedCharIds.has(o.charId);
            const stateCls = isReady ? 'block-ready' : 'block-pending';
            const badgeHtml = isReady
              ? '<span class="init-status-badge badge-ready">✅ ส่งแผนแล้ว</span>'
              : '<span class="init-status-badge badge-pending">✏️ ถึงคิวพิมพ์</span>';
            return `
              <div class="init-card hero-card in-active-block ${stateCls}">
                <span class="init-name">${escapeHtml(o.avatar || '🛡️')} ${escapeHtml(o.name)}</span>
                <span class="init-score">${o.init}</span>
                ${badgeHtml}
              </div>
            `;
          }

          return `
            <div class="init-card hero-card waiting-turn">
              <span class="init-name">${escapeHtml(o.avatar || '🛡️')} ${escapeHtml(o.name)}</span>
              <span class="init-score">${o.init}</span>
              <span class="init-status-badge badge-waiting">⏳ รอคิว</span>
            </div>
          `;
        }).join('');

        encEl.innerHTML = `
          <div class="block-turn-banner">
            <div class="block-turn-title">⚔️ รอบที่ ${state.encounter.round} • ช่วงคิวปัจจุบัน: <strong>${escapeHtml(activeNamesStr)}</strong></div>
            <div class="block-turn-sub">${escapeHtml(subHint)}</div>
          </div>
          <div class="encounter-order">${cardsHtml}</div>
        `;
      } else {
        encEl.classList.add('hidden');
        encEl.innerHTML = '';
      }
    }

    // Story Chronicle Feed (Chat-Style Bubbles: Right-Aligned Player vs Left-Aligned DM)
    const feed = document.getElementById('dm-chronicle-feed');
    if (feed) {
      const sig = state.logs.map(l => l.id).join('|') + (state.dmThinking ? '|thinking' : '');
      if (feed.dataset.sig !== sig) {
        feed.dataset.sig = sig;
        feed.innerHTML = state.logs.map((l, idx) => {
          if (l.type === 'handout' && l.handoutSrc) {
            return `
              <div class="log-entry handout">
                <div class="log-sender">
                  <span>🖼️ ${escapeHtml(l.sender || 'ภาพประกอบบนโต๊ะ')}</span>
                  <span class="chat-time">${escapeHtml(l.time || '')}</span>
                </div>
                <div class="chronicle-handout-box">
                  <img class="chronicle-handout-img" src="${escapeHtml(l.handoutSrc)}" alt="${escapeHtml(l.handoutTitle || '')}" data-zoom-handout="${escapeHtml(l.handoutId || '')}" />
                  <div style="flex:1;min-width:180px;">
                    <div style="font-family:var(--font-display);font-weight:700;color:var(--dnd-red);font-size:15px;">${escapeHtml(l.handoutTitle || 'ภาพประกอบ')}</div>
                    <div style="font-size:13px;color:var(--ink-muted);margin:3px 0 8px;line-height:1.45;">${escapeHtml(l.text || '')}</div>
                    <button type="button" class="btn btn-gold btn-xs" data-zoom-handout="${escapeHtml(l.handoutId || '')}">🔍 กางขยายดูเต็มจอ</button>
                  </div>
                </div>
              </div>
            `;
          }

          if (l.type === 'player') {
            const intent = l.intent || 'do';
            const modeCls = intent === 'say' ? 'mode-speech' : intent === 'ask' ? 'mode-question' : 'mode-action';
            const modeLabel = intent === 'say' ? '🗣️ พูดในบท' : intent === 'ask' ? '❓ ถาม DM' : '🎭 ลงมือทำ';
            const avatarPrefix = l.avatar ? `${escapeHtml(l.avatar)} ` : '';
            const slot = typeof l.heroSlot === 'number' ? l.heroSlot : getHeroColorSlot(l.charId, l.sender);
            return `
              <div class="log-entry player chat-bubble player-msg ${modeCls} hero-color-${slot}">
                <div class="chat-meta">
                  <span class="chat-speaker">${avatarPrefix}${escapeHtml(l.sender || 'ผู้เล่น')}</span>
                  <span class="chat-mode-pill">${modeLabel}</span>
                  ${l.time ? `<span class="chat-time">${escapeHtml(l.time)}</span>` : ''}
                </div>
                <div class="chat-body log-body">${formatRichText(l.text)}</div>
              </div>
            `;
          }

          if (l.type === 'dm') {
            const isOpening = idx <= 1;
            const dmExtraCls = isOpening ? ' read-aloud opening-hook' : '';
            return `
              <div class="log-entry dm chat-bubble dm-msg${dmExtraCls}">
                <div class="chat-meta dm-badge">
                  <span class="dm-badge-label">📜 ${escapeHtml(l.sender || 'Dungeon Master')}</span>
                  ${l.time ? `<span class="chat-time">${escapeHtml(l.time)}</span>` : ''}
                </div>
                <div class="chat-body log-body">${formatRichText(l.text)}</div>
              </div>
            `;
          }

          if (l.type === 'roll') {
            return `
              <div class="log-entry roll dice">
                ${l.sender ? `<div class="log-sender"><span>🎲 ${escapeHtml(l.sender)}</span><span class="chat-time">${escapeHtml(l.time || '')}</span></div>` : ''}
                <div class="log-body">${formatRichText(l.text)}</div>
              </div>
            `;
          }

          return `
            <div class="log-entry ${escapeHtml(l.type || 'system')}">
              ${l.sender ? `<div class="log-sender"><span>${escapeHtml(l.sender)}</span><span class="chat-time">${escapeHtml(l.time || '')}</span></div>` : ''}
              <div class="log-body">${formatRichText(l.text)}</div>
            </div>
          `;
        }).join('') + (state.dmThinking ? `
          <div class="log-entry dm chat-bubble dm-msg dm-thinking">
            <div class="chat-meta dm-badge"><span class="dm-badge-label">📜 Dungeon Master</span></div>
            <div class="chat-body log-body"><em>📖 กำลังเปิดหน้าเรื่องราว...</em></div>
          </div>
        ` : '');

        feed.querySelectorAll('[data-zoom-handout]').forEach(el => {
          el.addEventListener('click', () => {
            const h = findHandout(el.dataset.zoomHandout);
            if (h) openImageLightbox(h);
          });
        });

        feed.scrollTop = feed.scrollHeight;
        requestAnimationFrame(() => { feed.scrollTop = feed.scrollHeight; });
        setTimeout(() => { feed.scrollTop = feed.scrollHeight; }, 60);
      }
    }

    // Pending Dice Check from DM (only visible when DM asks for a check)
    const pendBox = document.getElementById('dm-pending-check');
    const char = getSelectedChar();
    if (pendBox) {
      if (state.pendingCheck) {
        pendBox.classList.remove('hidden');
        pendBox.innerHTML = `
          <button type="button" class="btn btn-gold" style="width:100%;" id="btn-roll-pending">
            🎲 ทอย ${escapeHtml(state.pendingCheck.labelTh)} ด้วย ${char ? escapeHtml(char.name) : 'ตัวละคร'}
          </button>
        `;
        document.getElementById('btn-roll-pending').addEventListener('click', () => {
          dispatchAction({ type: 'ROLL_PENDING_CHECK', charId: char?.id, rollMode: state.rollMode });
        });
      } else {
        pendBox.classList.add('hidden');
        pendBox.innerHTML = '';
      }
    }

    // Party Action Queue / Combat Block Queue Box
    const queueBox = document.getElementById('dm-party-queue-box');
    if (queueBox) {
      if (state.actionQueue && state.actionQueue.length > 0) {
        queueBox.classList.remove('hidden');
        const isCombatCollect = state.encounter.active && activeBlock && activeBlock.activeBlockHeroes.length >= 2;
        const displayQueue = isCombatCollect
          ? [...state.actionQueue].sort((a, b) => getHeroInitiative(b.charId) - getHeroInitiative(a.charId))
          : state.actionQueue;

        const itemsHtml = displayQueue.map(q => {
          const badge = q.intent === 'say' ? '🗣️' : q.intent === 'ask' ? '❓' : '🎭';
          const initVal = isCombatCollect ? getHeroInitiative(q.charId) : -999;
          const initBadge = initVal > -999 ? `<span class="badge" style="padding:1px 5px;font-size:11px;margin-right:4px;">Init ${initVal}</span>` : '';
          return `
            <div class="queue-item">
              <span>${initBadge}<strong>${escapeHtml(q.avatar || '🎲')} ${escapeHtml(q.sender)}</strong> ${badge} ${escapeHtml(q.text)}</span>
              <button type="button" class="queue-item-remove" data-remove-q="${q.id}" title="ลบแผนนี้">✕</button>
            </div>
          `;
        }).join('');

        const headTitle = isCombatCollect
          ? `⚔️ แผนช่วงคิวนี้ (รอบที่ ${state.encounter.round} • ${state.actionQueue.length} แผน • เรียงตาม Initiative)`
          : `🤝 แผนของปาร์ตี้รอบนี้ (${state.actionQueue.length} แผน)`;
        const commitLabel = isCombatCollect
          ? '⚔️ ส่งแผนช่วงคิวนี้ให้ DM'
          : '📜 ส่งแผนทั้งตี้ให้ DM ตัดสิน!';

        queueBox.innerHTML = `
          <div class="party-queue-head">
            <span>${headTitle}</span>
            <button type="button" class="btn btn-gold btn-xs" id="btn-commit-queue">${commitLabel}</button>
          </div>
          <div class="party-queue-list">${itemsHtml}</div>
        `;
        document.getElementById('btn-commit-queue').addEventListener('click', () => dispatchAction({ type: 'COMMIT_QUEUE' }));
        queueBox.querySelectorAll('[data-remove-q]').forEach(btn => {
          btn.addEventListener('click', () => dispatchAction({ type: 'REMOVE_QUEUED', queueId: btn.dataset.removeQ }));
        });
      } else {
        queueBox.classList.add('hidden');
        queueBox.innerHTML = '';
      }
    }

    updateRollModeUI();
    updateComposerUI();
  }

  function updateRollModeUI() {
    document.querySelectorAll('#roll-mode-bar .roll-mode-pill').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.rollMode === state.rollMode);
    });
  }

  function updateComposerUI() {
    const char = getSelectedChar();
    const activeBlock = state.encounter.active ? computeCombatBlock() : null;
    const isMultiBlock = !!(activeBlock && activeBlock.activeBlockHeroes.length >= 2);
    const isSingleBlock = !!(activeBlock && activeBlock.activeBlockHeroes.length === 1);
    const isAskIntent = state.actionIntent === 'ask';

    const speakerBtn = document.getElementById('composer-speaker-btn');
    if (speakerBtn) {
      speakerBtn.textContent = char ? `${char.avatar || '🛡️'} ${char.name}` : '🛡️ ผู้เล่น';
    }
    document.querySelectorAll('#composer-intent-pills .intent-pill').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.intent === state.actionIntent);
    });
    const queueBtn = document.getElementById('composer-queue-toggle');
    if (queueBtn) {
      if (state.encounter.active) {
        queueBtn.classList.toggle('is-queue', isMultiBlock);
        queueBtn.disabled = true;
        queueBtn.textContent = isMultiBlock
          ? `⚔️ ช่วงคิว ${activeBlock.activeBlockHeroes.length} ฮีโร่`
          : '⚔️ เทิร์นเดี่ยวอัตโนมัติ';
        queueBtn.title = isMultiBlock
          ? 'ช่วงคิวนี้มีหลายฮีโร่: พิมพ์เพิ่มแผนของแต่ละคนแล้วกดส่งช่วงคิวให้ DM พร้อมกัน'
          : 'ช่วงคิวนี้มีฮีโร่ 1 คน: พิมพ์แล้วกดส่งได้ทันที';
      } else {
        queueBtn.disabled = false;
        const isQ = state.queueMode === 'queue';
        queueBtn.classList.toggle('is-queue', isQ);
        queueBtn.textContent = isQ ? '🤝 รวมแผนทั้งตี้' : '⚡ ส่งทันที';
        queueBtn.title = 'สลับระหว่างส่งให้ DM ทันที กับ รวมแผนทั้งปาร์ตี้ก่อนส่ง';
      }
    }
    const sendBtn = document.getElementById('dm-send-btn');
    if (sendBtn) {
      if (isAskIntent) {
        sendBtn.textContent = 'ถาม DM';
      } else if (isMultiBlock) {
        sendBtn.textContent = '➕ ใส่แผนช่วงคิว';
      } else if (isSingleBlock) {
        sendBtn.textContent = '⚔️ ส่งเทิร์น';
      } else {
        sendBtn.textContent = state.queueMode === 'queue' ? '➕ ใส่แผน' : 'ส่งให้ DM';
      }
    }
    const inputEl = document.getElementById('dm-action-input');
    if (inputEl) {
      if (state.actionIntent === 'say') {
        inputEl.placeholder = 'พิมพ์คำพูดในบทบาทตัวละคร เช่น “เฮ้ ลุงแบร็ม! ข้าเลี้ยงเหล้าเอง เล่าเรื่องหอคอยมาให้หมด!”...';
      } else if (state.actionIntent === 'ask') {
        inputEl.placeholder = 'ถาม DM เพื่อหาข้อมูลรอบตัว เช่น “ในห้องนี้มีหน้าต่าง โคมระย้า หรือถังน้ำมันไหม?”... (ไม่เสียเทิร์น)';
      } else if (isMultiBlock) {
        inputEl.placeholder = `พิมพ์แผนการต่อสู้ของ ${char ? char.name : 'ตัวละคร'} เข้าช่วงคิวนี้ (Enter เพิ่มเข้าคิว, แล้วกดส่งแผนช่วงคิวให้ DM)...`;
      } else if (isSingleBlock) {
        inputEl.placeholder = `ถึงเทิร์น ${char ? char.name : 'ตัวละคร'}! พิมพ์การกระทำแล้วกด Enter ส่งให้ DM ทันที...`;
      } else {
        inputEl.placeholder = 'พิมพ์เล่าอย่างอิสระว่าตัวละครของคุณจะทำอะไร... (Enter ส่ง, Shift+Enter ขึ้นบรรทัดใหม่)';
      }
    }
  }

  function renderCloudHeroClaimBar() {
    const bar = document.getElementById('cloud-hero-claim-bar');
    if (!bar) return;
    const sess = getSessionInfo();
    const char = getSelectedChar();
    if (!sess.isCloud || !char) {
      bar.classList.add('hidden');
      bar.innerHTML = '';
      return;
    }

    bar.classList.remove('hidden');
    const members = sess.members || {};
    const myUid = sess.myPeerId;
    const isMine = sess.myHeroId === char.id;
    const ownerEntry = Object.entries(members).find(([, m]) => m && m.heroId === char.id);
    const claimedByOther = ownerEntry && ownerEntry[0] !== myUid ? ownerEntry[1] : null;

    if (isMine) {
      bar.innerHTML = `
        <span class="claim-status mine">✅ <strong>${escapeHtml(char.name)}</strong> คือตัวละครของคุณ (ระบบจำให้อัตโนมัติทุกครั้งที่กลับมา)</span>
      `;
    } else if (claimedByOther) {
      bar.innerHTML = `
        <span class="claim-status taken">👤 ควบคุมโดย: <strong>${escapeHtml(claimedByOther.name || 'เพื่อนร่วมวง')}</strong></span>
        <button type="button" class="btn btn-xs" id="btn-claim-hero">🙋 สลับมาจองตัวนี้แทน</button>
      `;
    } else {
      bar.innerHTML = `
        <span class="claim-status open">📌 ตัวละครนี้ยังไม่มีคนจอง</span>
        <button type="button" class="btn btn-gold btn-xs" id="btn-claim-hero">🙋 จอง ${escapeHtml(char.name)} เป็นตัวละครของฉัน</button>
      `;
    }

    document.getElementById('btn-claim-hero')?.addEventListener('click', async () => {
      try {
        await window.DnD.Cloud.claimHero(char.id);
        renderCloudHeroClaimBar();
      } catch (err) {
        alert('❌ จองตัวละครไม่สำเร็จ: ' + err.message);
      }
    });
  }

  function renderCharacterSheet() {
    renderCloudHeroClaimBar();
    const container = document.getElementById('sheet-panel');
    if (!container) return;
    window.DnD.SheetUI.render(container, {
      party: state.party,
      selectedCharId: state.selectedCharId,
      callbacks: {
        onSelectChar: (charId) => {
          state.selectedCharId = charId;
          renderAll();
        },
        onOpenCreator: () => {
          state.view = 'creator';
          renderAll();
        },
        onToggleSpellSlot: (charId, level, slotIdx) => dispatchAction({ type: 'TOGGLE_SPELL_SLOT', charId, level, slotIdx }),
        onExportChar: (charId) => {
          const ch = state.party.find(c => c.id === charId);
          if (!ch) return;
          const blob = new Blob([JSON.stringify(ch, null, 2)], { type: 'application/json' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = `${ch.name || 'hero'}_dnd5e.json`;
          a.click();
        }
      }
    });
  }

  function renderNotesTab() {
    const el = document.getElementById('notes-panel');
    if (!el) return;
    const rules = window.DnD.RULES;
    const quickGuideHtml = (rules.quickGuide || []).map(g => `
      <div class="mini-card">
        <div class="mini-card-title">${g.title}</div>
        <div class="mini-card-desc">${escapeHtml(g.body).replace(/\n/g, '<br>')}</div>
      </div>
    `).join('');

    el.innerHTML = `
      <div class="phb-heading" style="font-size:15px;">📓 สมุดจดโน้ตปาร์ตี้ (Party Journal)</div>
      <p style="font-size:13px;color:var(--ink-muted);margin:0 0 8px;">
        จดชื่อ NPC เบาะแส ภารกิจ หรือแผนลับร่วมกันตรงนี้ (บันทึกอัตโนมัติและซิงก์ให้เพื่อนทุกคนในห้อง)
      </p>
      <textarea id="party-notes-input" class="notes-textarea" placeholder="เช่น&#10;• เอลิน่า ช่างตีเหล็ก — ให้นำตัวทอมมิน (น้องชาย) กลับจากหอคอยศิลาดำ&#10;• รางวัล: 50 gp + น้ำยาฟื้นพลัง&#10;• เบาะแส: ...">${escapeHtml(state.partyNotes)}</textarea>

      <div class="phb-heading" style="font-size:15px;margin-top:16px;">🗺️ เรื่องย่อแคมเปญปัจจุบัน</div>
      <div class="phb-callout" style="font-size:13.5px;">
        <strong>🏰 ${escapeHtml(state.campaign.titleTh)}</strong> (${escapeHtml(state.campaign.levelRange || 'Lv.1+')})<br>
        ${escapeHtml(state.campaign.synopsisTh)}
      </div>

      <div class="phb-heading" style="font-size:15px;margin-top:16px;">📖 คู่มือกฎ D&amp;D 5e Handbook ฉบับย่อ</div>
      <div class="phb-callout" style="font-size:13px;margin-bottom:8px;">
        <strong>หัวใจการเล่น 3 ขั้นตอน (Handbook หน้า 3):</strong><br>
        1. DM บรรยายสถานที่และเหตุการณ์รอบตัว<br>
        2. ผู้เล่นพิมพ์เล่าอย่างอิสระว่าตัวละครอยากทำอะไร<br>
        3. ทอยลูกเต๋า <strong>d20 + โบนัส</strong> เมื่อผลลัพธ์ไม่แน่นอน แล้ว DM เล่าผลที่เกิดขึ้นต่อ!
      </div>
      ${quickGuideHtml}
    `;

    const notesEl = document.getElementById('party-notes-input');
    if (notesEl) {
      let debounce = null;
      notesEl.addEventListener('input', () => {
        const val = notesEl.value;
        state.partyNotes = val;
        localStorage.setItem(STORAGE_KEY_NOTES, val);
        clearTimeout(debounce);
        debounce = setTimeout(() => {
          dispatchAction({ type: 'UPDATE_NOTES', text: val });
        }, 400);
      });
    }
  }

  function renderAll() {
    renderTopbar();
    document.getElementById('view-lobby').classList.toggle('hidden', state.view !== 'lobby');
    document.getElementById('view-creator').classList.toggle('hidden', state.view !== 'creator');
    document.getElementById('view-arena').classList.toggle('hidden', state.view !== 'arena');

    if (state.view === 'lobby') renderLobby();
    else if (state.view === 'creator') renderCreator();
    else if (state.view === 'arena') {
      const btnSheet = document.getElementById('tab-btn-sheet');
      const btnNotes = document.getElementById('tab-btn-notes');
      const paneSheet = document.getElementById('pane-sheet');
      const paneNotes = document.getElementById('pane-notes');
      if (btnSheet && btnNotes && paneSheet && paneNotes) {
        btnSheet.classList.toggle('active', state.rightTab === 'sheet');
        btnNotes.classList.toggle('active', state.rightTab === 'notes');
        paneSheet.classList.toggle('hidden', state.rightTab !== 'sheet');
        paneNotes.classList.toggle('hidden', state.rightTab !== 'notes');
      }
      renderTableLeft();
      if (state.rightTab === 'sheet') renderCharacterSheet();
      else renderNotesTab();
    }
  }

  // ---------------- MODALS (RULES GUIDE, 3-MODE AI DM SETTINGS, CAMPAIGN IMPORT) ----------------
  function openModal(title, bodyHtml, footHtml = '') {
    closeModal();
    const wrap = document.createElement('div');
    wrap.id = 'app-modal';
    wrap.className = 'modal-backdrop';
    wrap.innerHTML = `
      <div class="ornate-panel modal-box">
        <div class="modal-head">
          <h3>${title}</h3>
          <button class="btn btn-xs" id="modal-close-x">✕</button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        ${footHtml ? `<div class="modal-foot">${footHtml}</div>` : ''}
      </div>
    `;
    document.body.appendChild(wrap);
    wrap.addEventListener('click', (e) => { if (e.target === wrap) closeModal(); });
    document.getElementById('modal-close-x').addEventListener('click', closeModal);
  }

  function closeModal() {
    const m = document.getElementById('app-modal');
    if (m) m.remove();
  }

  function openImageLightbox(handout) {
    const existing = document.getElementById('handout-lightbox');
    if (existing) existing.remove();

    const wrap = document.createElement('div');
    wrap.id = 'handout-lightbox';
    wrap.className = 'lightbox-backdrop';
    wrap.innerHTML = `
      <div class="lightbox-bar">
        <div>
          <strong style="font-family:var(--font-display);font-size:17px;color:#f3d89c;">🖼️ ${escapeHtml(handout.titleTh)}</strong>
          <span style="margin-left:8px;font-size:12px;color:#cbbba0;">${escapeHtml(handout.part || '')}</span>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm" id="lb-zoom-btn">🔍 ซูมเข้า / ออก</button>
          <button type="button" class="btn btn-gold btn-sm" id="lb-share-btn">📢 กางลงโต๊ะให้ทุกคนดู</button>
          <button type="button" class="btn btn-primary btn-sm" id="lb-close-btn">✕ ปิด</button>
        </div>
      </div>
      <div class="lightbox-stage">
        <img id="lb-img" src="${escapeHtml(handout.src)}" alt="${escapeHtml(handout.titleTh)}" />
      </div>
      <div class="lightbox-caption">${escapeHtml(handout.descTh || '')}</div>
    `;
    document.body.appendChild(wrap);

    const img = document.getElementById('lb-img');
    const toggleZoom = () => img.classList.toggle('zoomed');
    img.addEventListener('click', toggleZoom);
    document.getElementById('lb-zoom-btn').addEventListener('click', toggleZoom);
    document.getElementById('lb-close-btn').addEventListener('click', () => wrap.remove());
    wrap.addEventListener('click', (e) => { if (e.target === wrap) wrap.remove(); });
    document.getElementById('lb-share-btn').addEventListener('click', () => {
      const ch = getSelectedChar();
      dispatchAction({
        type: 'SHOW_HANDOUT',
        handoutId: handout.id,
        senderName: ch ? `${ch.name} (กางภาพประกอบ)` : 'กางภาพประกอบบนโต๊ะ'
      });
      wrap.remove();
      closeModal();
    });
  }

  function openHandoutsModal() {
    const all = getCampaignHandouts();
    let activeFilter = 'all';

    const countWorld = all.filter(h => h.category === 'world').length;
    const countDungeon = all.filter(h => h.category === 'dungeon').length;
    const countMonster = all.filter(h => h.category === 'monster').length;
    const countScene = all.filter(h => h.category === 'scene').length;

    const modalDesc = state.campaign.id === 'lost_mine_of_phandelver'
      ? `ภาพประกอบทั้งหมด <strong>${all.length} ชิ้น</strong> จากหนังสือ <em>Lost Mine of Phandelver</em> — แผนที่ดันเจี้ยนทั้ง 5 ใบเป็น <strong>เวอร์ชันผู้เล่น (ลบทางลับ S/C, กับดัก และเลขห้องออกแล้ว)</strong> ส่วนตำแหน่งลับทั้งหมดถูกเก็บไว้ให้ AI DM รู้คนเดียวครับ!`
      : `คลังภาพประกอบเฉพาะของแคมเปญ <strong>${escapeHtml(state.campaign.titleTh)}</strong> (${all.length} ชิ้น — แยกคลังภาพขาดจากแคมเปญอื่นชัดเจน)`;

    openModal(`🖼️ คลังแผนที่ & ภาพประกอบ — ${escapeHtml(state.campaign.titleTh)}`, `
      <p style="color:var(--ink-muted);margin-top:0;margin-bottom:10px;font-size:13.5px;">
        ${modalDesc}
      </p>
      <div class="handout-filter-bar" id="handout-filters">
        <button type="button" class="btn btn-xs btn-primary" data-hf="all">ทั้งหมด (${all.length})</button>
        <button type="button" class="btn btn-xs" data-hf="world">🗺️ โลก &amp; เมือง (${countWorld})</button>
        <button type="button" class="btn btn-xs" data-hf="dungeon">🏰 แผนที่ดันเจี้ยน (${countDungeon})</button>
        <button type="button" class="btn btn-xs" data-hf="monster">👹 มอนสเตอร์ &amp; บอส (${countMonster})</button>
        <button type="button" class="btn btn-xs" data-hf="scene">🎨 ฉาก &amp; ไอเทม (${countScene})</button>
      </div>
      <div class="handout-gallery" id="handout-gallery-grid"></div>
    `, `<button class="btn btn-gold" onclick="document.getElementById('app-modal').remove()">ปิดหน้าต่าง</button>`);

    function renderGallery() {
      const grid = document.getElementById('handout-gallery-grid');
      if (!grid) return;
      const items = activeFilter === 'all' ? all : all.filter(h => h.category === activeFilter);
      if (items.length === 0) {
        grid.innerHTML = `<div class="phb-callout" style="grid-column:1/-1;font-size:13.5px;">📂 แคมเปญ <strong>${escapeHtml(state.campaign.titleTh)}</strong> ยังไม่มีภาพประกอบในหมวดนี้ครับ *(ระบบแยกคลังภาพตามแต่ละแคมเปญขาดจากกัน จะไม่ดึงภาพของแคมเปญอื่นมาปนครับ)*</div>`;
        return;
      }

      grid.innerHTML = items.map(h => `
        <div class="handout-thumb-card">
          <div class="handout-thumb-wrap" data-open-h="${h.id}">
            <img src="${escapeHtml(h.src)}" alt="${escapeHtml(h.titleTh)}" loading="lazy" />
          </div>
          <div class="handout-thumb-body">
            <div class="handout-part-tag">${escapeHtml(h.part || '')}</div>
            <div class="handout-card-title" style="margin:0;font-size:13.5px;">${escapeHtml(h.titleTh)}</div>
            <div class="handout-card-desc">${escapeHtml(h.descTh)}</div>
            <div class="handout-thumb-actions">
              <button type="button" class="btn btn-xs" style="flex:1;" data-open-h="${h.id}">🔍 ซูมดู</button>
              <button type="button" class="btn btn-gold btn-xs" style="flex:1;" data-share-h="${h.id}">📢 กางลงโต๊ะ</button>
            </div>
          </div>
        </div>
      `).join('');

      grid.querySelectorAll('[data-open-h]').forEach(el => {
        el.addEventListener('click', () => {
          const h = findHandout(el.dataset.openH);
          if (h) openImageLightbox(h);
        });
      });
      grid.querySelectorAll('[data-share-h]').forEach(el => {
        el.addEventListener('click', () => {
          const ch = getSelectedChar();
          dispatchAction({
            type: 'SHOW_HANDOUT',
            handoutId: el.dataset.shareH,
            senderName: ch ? `${ch.name} (กางภาพประกอบ)` : 'กางภาพประกอบบนโต๊ะ'
          });
          closeModal();
        });
      });
    }

    document.querySelectorAll('#handout-filters [data-hf]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeFilter = btn.dataset.hf;
        document.querySelectorAll('#handout-filters [data-hf]').forEach(b => {
          b.classList.toggle('btn-primary', b.dataset.hf === activeFilter);
        });
        renderGallery();
      });
    });

    renderGallery();
  }

  function openRulesGuideModal() {
    const rules = window.DnD.RULES;
    const guideHtml = rules.quickGuide.map(g => `
      <div class="mini-card">
        <div class="mini-card-title">${g.title}</div>
        <div class="mini-card-desc">${escapeHtml(g.body).replace(/\n/g, '<br>')}</div>
      </div>
    `).join('');

    const condHtml = Object.values(rules.conditions).map(c => `
      <div class="mini-card">
        <div class="mini-card-title">${c.icon} ${c.nameTh}</div>
        <div class="mini-card-desc">${c.descTh}</div>
      </div>
    `).join('');

    openModal('📚 คู่มือกฎ D&D 5e Handbook ฉบับย่อภาษาไทย', `
      <p style="color:var(--ink-muted);margin-top:0;">สรุปจากหนังสือ <code>DnD_BasicRules_2018.pdf</code> สำหรับเล่นแบบ Tabletop แท้ๆ</p>
      ${guideHtml}
      <hr class="gold-divider" />
      <h4 style="margin-bottom:8px;">⚠️ สถานะผิดปกติ (Conditions)</h4>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">${condHtml}</div>
    `, `<button class="btn btn-gold" onclick="document.getElementById('app-modal').remove()">เข้าใจแล้ว!</button>`);
  }

  function openSettingsModal() {
    let selectedMode = window.DnD.DMEngine.getMode();
    const curKey = window.DnD.DMEngine.getApiKey();
    const curModel = window.DnD.DMEngine.getModel();
    const curBridgeUrl = window.DnD.DMEngine.getBridgeUrl();

    openModal('⚙️ ตั้งค่า Dungeon Master (สลับได้ 3 โหมด)', `
      <p style="color:var(--ink-muted);margin-top:0;margin-bottom:10px;">
        เลือกวิธีให้ระบบทำหน้าที่ <strong>Dungeon Master (DM)</strong> ได้อิสระตามความสะดวกในแต่ละวันครับ:
      </p>

      <div class="dm-mode-grid" id="dm-mode-grid">
        <button type="button" class="dm-mode-card ${selectedMode === 'antigravity' ? 'active' : ''}" data-dm-mode="antigravity">
          <div class="dm-mode-icon">🚀</div>
          <div class="dm-mode-title">Antigravity Bridge</div>
          <div class="dm-mode-sub">อ่านไฟล์ adventures/ + จดความจำข้ามวัน</div>
        </button>
        <button type="button" class="dm-mode-card ${selectedMode === 'gemini' ? 'active' : ''}" data-dm-mode="gemini">
          <div class="dm-mode-icon">✨</div>
          <div class="dm-mode-title">Gemini API</div>
          <div class="dm-mode-sub">ใช้คีย์ AI Studio ไม่ต้องเปิด CMD</div>
        </button>
        <button type="button" class="dm-mode-card ${selectedMode === 'offline' ? 'active' : ''}" data-dm-mode="offline">
          <div class="dm-mode-icon">📜</div>
          <div class="dm-mode-title">โหมดออฟไลน์</div>
          <div class="dm-mode-sub">ทดลองระบบและทอยเต๋าไม่ใช้ AI</div>
        </button>
      </div>

      <!-- PANEL 1: ANTIGRAVITY LOCAL BRIDGE -->
      <div id="cfg-panel-antigravity" class="${selectedMode === 'antigravity' ? '' : 'hidden'}">
        <div class="phb-callout" style="margin-bottom:10px;font-size:13.5px;">
          <strong>🚀 วิธีใช้งาน Antigravity Bridge (เปิดแค่เครื่องโฮสต์คนเดียว):</strong><br>
          1. ดับเบิลคลิกไฟล์ <code>start_dm_bridge.bat</code> แล้วปล่อยหน้าต่าง CMD เปิดค้างไว้ระหว่างเล่น<br>
          2. วางไฟล์เนื้อเรื่อง (<code>.pdf</code>, <code>.md</code>, <code>.txt</code>, <code>.json</code>) ลงในโฟลเดอร์ <code>adventures/</code> เพื่อให้ DM อ่านอัตโนมัติ<br>
          3. AI DM จะจดจำเหตุการณ์ NPC และการตัดสินใจของปาร์ตี้ข้ามวันไว้ใน <code>campaign_memory.md</code>!
        </div>
        <div style="margin-bottom:10px;">
          <label style="font-size:13px;color:var(--ink-muted);font-weight:600;">ที่อยู่ Antigravity Bridge URL</label>
          <input type="text" id="cfg-bridge-url" value="${escapeHtml(curBridgeUrl)}" placeholder="http://localhost:8000/dm" />
        </div>
        <div style="margin-bottom:10px;">
          <label style="font-size:13px;color:var(--ink-muted);font-weight:600;">Gemini API Key สำหรับ Antigravity SDK (ใช้คีย์เดียวกับแท็บ Gemini — หรือตั้งใน <code>bridge/.env</code> ก็ได้)</label>
          <input type="password" id="cfg-bridge-key" placeholder="AIza... (เว้นว่างถ้าใส่ใน bridge/.env แล้ว)" value="${escapeHtml(curKey)}" />
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
          <button type="button" class="btn btn-arcane btn-sm" id="cfg-bridge-test-btn">🧪 ทดสอบเชื่อมต่อ Antigravity Bridge</button>
          <button type="button" class="btn btn-sm" id="cfg-memory-view-btn">🧠 ดูความจำแคมเปญ</button>
          <button type="button" class="btn btn-sm" id="cfg-memory-clear-btn">🗑️ ล้างความจำ</button>
        </div>
        <div id="cfg-bridge-result" class="phb-callout hidden" style="font-size:13.5px;"></div>
        <pre id="cfg-memory-preview" class="memory-preview-box hidden"></pre>
      </div>

      <!-- PANEL 2: GEMINI API -->
      <div id="cfg-panel-gemini" class="${selectedMode === 'gemini' ? '' : 'hidden'}">
        <p style="color:var(--ink-muted);margin-top:0;font-size:13.5px;">
          วาง <strong>Gemini API Key</strong> จาก <a href="https://aistudio.google.com/apikey" target="_blank" style="color:var(--dnd-red);font-weight:700;">Google AI Studio</a> (ใช้งานได้ทันทีโดยไม่ต้องเปิดโปรแกรมเพิ่มในเครื่อง)
        </p>
        <div style="margin-bottom:10px;">
          <label style="font-size:13px;color:var(--ink-muted);font-weight:600;">Gemini API Key</label>
          <input type="password" id="cfg-api-key" placeholder="AIza..." value="${escapeHtml(curKey)}" />
        </div>
        <div style="margin-bottom:10px;">
          <label style="font-size:13px;color:var(--ink-muted);font-weight:600;">ชื่อโมเดล Gemini (หรือกดปุ่มทดสอบเพื่อเลือกให้อัตโนมัติ)</label>
          <input type="text" id="cfg-model" list="cfg-model-list" value="${escapeHtml(curModel)}" placeholder="เช่น gemini-flash-latest" />
          <datalist id="cfg-model-list">
            <option value="gemini-3.8-flash">gemini-3.8-flash (แนะนำ — รุ่นใหม่ล่าสุด)</option>
            <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (ไว + ประหยัดโควตา)</option>
            <option value="gemini-flash-latest">gemini-flash-latest</option>
            <option value="gemini-flash-lite-latest">gemini-flash-lite-latest</option>
            <option value="gemini-2.5-flash">gemini-2.5-flash</option>
            <option value="gemini-2.5-flash-lite">gemini-2.5-flash-lite</option>
          </datalist>
        </div>
        <div style="display:flex;gap:8px;align-items:center;margin-bottom:10px;">
          <button type="button" class="btn btn-arcane btn-sm" id="cfg-test-btn">🧪 ทดสอบเชื่อมต่อ &amp; ค้นหาโมเดลที่ใช้ได้</button>
        </div>
        <div id="cfg-test-result" class="phb-callout hidden" style="font-size:13.5px;"></div>
      </div>

      <!-- PANEL 3: OFFLINE -->
      <div id="cfg-panel-offline" class="${selectedMode === 'offline' ? '' : 'hidden'}">
        <div class="phb-callout" style="font-size:13.5px;">
          <strong>📜 โหมด DM ออฟไลน์ (Offline Sandbox)</strong><br>
          • เหมาะสำหรับทดลองสร้างใบตัวละคร ทอยเต๋า 7 ลูก หรือเล่นโดยมีเพื่อนคนหนึ่งในกลุ่มรับบทเป็น DM จริงๆ แทน AI!<br>
          • หากต้องการให้ AI รับบทเป็น Dungeon Master อัตโนมัติ ให้สลับไปใช้ <strong>🚀 Antigravity Bridge</strong> หรือ <strong>✨ Gemini API</strong> ครับ
        </div>
      </div>
    `, `
      <button class="btn" id="cfg-cancel">ปิด</button>
      <button class="btn btn-gold" id="cfg-save">💾 บันทึกโหมดและการตั้งค่า</button>
    `);

    function refreshModePanels() {
      document.querySelectorAll('#dm-mode-grid .dm-mode-card').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.dmMode === selectedMode);
      });
      document.getElementById('cfg-panel-antigravity').classList.toggle('hidden', selectedMode !== 'antigravity');
      document.getElementById('cfg-panel-gemini').classList.toggle('hidden', selectedMode !== 'gemini');
      document.getElementById('cfg-panel-offline').classList.toggle('hidden', selectedMode !== 'offline');
    }

    document.querySelectorAll('#dm-mode-grid .dm-mode-card').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedMode = btn.dataset.dmMode;
        refreshModePanels();
      });
    });

    document.getElementById('cfg-cancel').addEventListener('click', closeModal);

    const bridgeKeyEl = document.getElementById('cfg-bridge-key');
    const geminiKeyEl = document.getElementById('cfg-api-key');
    if (bridgeKeyEl && geminiKeyEl) {
      bridgeKeyEl.addEventListener('input', () => { geminiKeyEl.value = bridgeKeyEl.value; });
      geminiKeyEl.addEventListener('input', () => { bridgeKeyEl.value = geminiKeyEl.value; });
    }

    document.getElementById('cfg-bridge-test-btn').addEventListener('click', async () => {
      const btn = document.getElementById('cfg-bridge-test-btn');
      const box = document.getElementById('cfg-bridge-result');
      const url = document.getElementById('cfg-bridge-url').value.trim();
      const key = document.getElementById('cfg-bridge-key').value.trim();
      const model = document.getElementById('cfg-model').value.trim();
      btn.disabled = true;
      btn.textContent = '⏳ กำลังทดสอบเชื่อมต่อ Bridge & Agent...';
      box.classList.remove('hidden');
      box.style.background = 'var(--bg-callout)';
      box.innerHTML = '⏳ กำลังติดต่อ Antigravity Local Bridge และปลุก AI Dungeon Master...';

      const res = await window.DnD.DMEngine.testBridgeConnection(url, key, model);
      btn.disabled = false;
      btn.textContent = '🧪 ทดสอบเชื่อมต่อ Antigravity Bridge';

      if (res.ok) {
        box.style.background = 'var(--emerald-soft)';
        const advText = res.adventuresCount > 0
          ? `${res.adventuresCount} ไฟล์ (${res.adventures.join(', ')})`
          : '0 ไฟล์ (วางไฟล์ในโฟลเดอร์ adventures/ ได้เลย)';
        box.innerHTML = `✅ <strong>เชื่อมต่อ Antigravity Bridge สำเร็จและบันทึกโหมดแล้ว!</strong><br>
          • ไฟล์เนื้อเรื่องใน <code>adventures/</code>: ${escapeHtml(advText)}<br>
          • บันทึกความจำข้ามวัน: ${res.memoryEntries} รายการ<br>
          • คำทักทายจาก AI DM: <em>“${escapeHtml(res.sampleReply)}”</em>`;
        renderTopbar();
      } else {
        box.style.background = 'var(--danger-soft)';
        box.innerHTML = `❌ <strong>เชื่อมต่อไม่สำเร็จ:</strong> ${escapeHtml(res.error)}`;
      }
    });

    document.getElementById('cfg-memory-view-btn').addEventListener('click', async () => {
      const pre = document.getElementById('cfg-memory-preview');
      const box = document.getElementById('cfg-bridge-result');
      const url = document.getElementById('cfg-bridge-url').value.trim();
      try {
        const data = await window.DnD.DMEngine.getBridgeMemory(url);
        pre.textContent = data.content || '(ยังไม่มีบันทึกความจำ)';
        pre.classList.remove('hidden');
      } catch (err) {
        box.classList.remove('hidden');
        box.style.background = 'var(--danger-soft)';
        box.innerHTML = `❌ อ่านความจำไม่ได้: ${escapeHtml(err.message)}`;
      }
    });

    document.getElementById('cfg-memory-clear-btn').addEventListener('click', async () => {
      if (!confirm('ต้องการล้างบันทึกความจำแคมเปญข้ามวัน (campaign_memory.md) เพื่อเริ่มเรื่องใหม่ใช่ไหมครับ?')) return;
      const pre = document.getElementById('cfg-memory-preview');
      const box = document.getElementById('cfg-bridge-result');
      const url = document.getElementById('cfg-bridge-url').value.trim();
      try {
        await window.DnD.DMEngine.clearBridgeMemory(url);
        pre.classList.add('hidden');
        box.classList.remove('hidden');
        box.style.background = 'var(--emerald-soft)';
        box.innerHTML = '🧹 ล้างบันทึกความจำแคมเปญเรียบร้อยแล้ว พร้อมเริ่มการผจญภัยใหม่!';
      } catch (err) {
        box.classList.remove('hidden');
        box.style.background = 'var(--danger-soft)';
        box.innerHTML = `❌ ล้างความจำไม่ได้: ${escapeHtml(err.message)}`;
      }
    });

    document.getElementById('cfg-test-btn').addEventListener('click', async () => {
      const btn = document.getElementById('cfg-test-btn');
      const box = document.getElementById('cfg-test-result');
      const key = document.getElementById('cfg-api-key').value.trim();
      const model = document.getElementById('cfg-model').value.trim();
      btn.disabled = true;
      btn.textContent = '⏳ กำลังทดสอบและสแกนโมเดล...';
      box.classList.remove('hidden');
      box.style.background = 'var(--bg-callout)';
      box.innerHTML = '⏳ กำลังติดต่อ Google Gemini API...';

      const res = await window.DnD.DMEngine.testConnection(key, model);
      btn.disabled = false;
      btn.textContent = '🧪 ทดสอบเชื่อมต่อ & ค้นหาโมเดลที่ใช้ได้';

      if (res.ok) {
        document.getElementById('cfg-model').value = res.model;
        if (res.availableModels && res.availableModels.length > 0) {
          document.getElementById('cfg-model-list').innerHTML = res.availableModels
            .map(m => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join('');
        }
        box.style.background = 'var(--emerald-soft)';
        box.innerHTML = `✅ <strong>เชื่อมต่อสำเร็จและบันทึกแล้ว!</strong><br>
          • โมเดลที่ใช้งานได้: <strong>${escapeHtml(res.model)}</strong><br>
          • คำตอบทดสอบจาก DM: <em>“${escapeHtml(res.sampleReply)}”</em>`;
        renderTopbar();
      } else {
        const attemptsHtml = res.attempts && res.attempts.length
          ? `<div style="margin-top:6px;font-size:12px;color:var(--ink-muted);"><strong>ผลทดสอบรายโมเดล:</strong><br>${res.attempts.slice(0, 4).map(a => `• <code>${escapeHtml(a.model)}</code>: ${escapeHtml(a.error)}`).join('<br>')}</div>`
          : '';
        box.style.background = 'var(--danger-soft)';
        box.innerHTML = `❌ <strong>เชื่อมต่อไม่สำเร็จ:</strong> ${escapeHtml(res.error)}<br>
          <small style="color:var(--ink-muted);">รายละเอียดจาก Google: <code>${escapeHtml(res.rawError || '')}</code></small>${attemptsHtml}`;
      }
    });

    document.getElementById('cfg-save').addEventListener('click', () => {
      window.DnD.DMEngine.setMode(selectedMode);
      window.DnD.DMEngine.setBridgeUrl(document.getElementById('cfg-bridge-url').value);
      window.DnD.DMEngine.setApiKey(document.getElementById('cfg-api-key').value);
      window.DnD.DMEngine.setModel(document.getElementById('cfg-model').value);
      closeModal();
      renderTopbar();
    });
  }

  function openCampaignImportModal() {
    openModal('📂 นำเข้าโลกผจญภัยใหม่ (.json)', `
      <p style="color:var(--ink-muted);margin-top:0;">
        สามารถนำเข้าไฟล์แคมเปญ <code>.json</code> เพื่อเปลี่ยนฉากเริ่มต้นและข้อมูลโลก หรือวางไฟล์เนื้อเรื่อง <code>.pdf</code> / <code>.md</code> ลงในโฟลเดอร์ <code>adventures/</code> แล้วใช้ผ่าน Antigravity Bridge ได้เลยครับ
      </p>
      <div style="margin-bottom:12px;">
        <input type="file" id="camp-file-input" accept=".json" />
      </div>
      <button class="btn btn-sm" id="camp-export-sample">⬇️ ดาวน์โหลดไฟล์ตัวอย่างแคมเปญปัจจุบัน (.json)</button>
    `, `<button class="btn" onclick="document.getElementById('app-modal').remove()">ปิด</button>`);

    document.getElementById('camp-export-sample').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state.campaign, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${state.campaign.id || 'campaign'}.json`;
      a.click();
    });

    document.getElementById('camp-file-input').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!parsed.titleTh || !parsed.scenes || !parsed.startSceneId) {
            throw new Error('โครงสร้างไฟล์แคมเปญไม่ถูกต้อง');
          }
          state.campaign = parsed;
          closeModal();
          if (state.view === 'arena') startCampaignOpening(true);
          else renderAll();
          alert(`โหลดแคมเปญ "${parsed.titleTh}" สำเร็จ!`);
        } catch (err) {
          alert('ไม่สามารถอ่านไฟล์แคมเปญได้: ' + err.message);
        }
      };
      reader.readAsText(file);
    });
  }

  // ---------------- FLOATING HELPER CHAT (OUT-OF-CHARACTER COACH) ----------------
  function initHelperChat() {
    const fab = document.getElementById('helper-fab');
    const popup = document.getElementById('helper-popup');
    const closeBtn = document.getElementById('helper-close-btn');
    const feed = document.getElementById('helper-feed');
    const form = document.getElementById('helper-form');
    const input = document.getElementById('helper-input');
    if (!fab || !popup || !feed || !form || !input) return;

    const messages = [
      {
        role: 'bot',
        tag: 'ผู้ช่วย D&D 5e',
        text: 'สวัสดีครับ! ถามผมได้ทุกเรื่องเลย เช่น **ปุ่มนี้ใช้ยังไง**, **กฎ D&D 5e**, หรือ **ตัวละครฉันทำอะไรได้บ้าง** (คุยตรงนี้เป็นส่วนตัว ไม่ปนกับเนื้อเรื่องหลักครับ)'
      }
    ];

    function renderHelperFeed() {
      feed.innerHTML = messages.map(m => `
        <div class="helper-msg ${m.role}">
          ${m.tag ? `<div class="helper-tag">${escapeHtml(m.tag)}</div>` : ''}
          <div>${formatRichText(m.text)}</div>
        </div>
      `).join('');
      feed.scrollTop = feed.scrollHeight;
    }

    async function sendHelperQuestion(q) {
      const clean = String(q || '').trim();
      if (!clean) return;
      messages.push({ role: 'user', text: clean });
      messages.push({ role: 'bot', tag: 'กำลังคิด...', text: '⏳ สักครู่นะครับ...' });
      renderHelperFeed();

      const res = await window.DnD.DMEngine.askHelper({
        question: clean,
        char: getSelectedChar(),
        campaign: state.campaign
      });
      messages.pop();
      messages.push({
        role: 'bot',
        tag: res.zeroToken ? '⚡ ตอบทันที (0 token)' : '✨ ผู้ช่วย AI D&D 5e',
        text: res.text
      });
      renderHelperFeed();
    }

    fab.addEventListener('click', () => {
      popup.classList.toggle('hidden');
      if (!popup.classList.contains('hidden')) {
        renderHelperFeed();
        input.focus();
      }
    });
    if (closeBtn) closeBtn.addEventListener('click', () => popup.classList.add('hidden'));

    document.querySelectorAll('#helper-chips .helper-chip').forEach(btn => {
      btn.addEventListener('click', () => sendHelperQuestion(btn.dataset.hq));
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = input.value.trim();
      if (!val) return;
      input.value = '';
      sendHelperQuestion(val);
    });
  }

  // ---------------- BOOTSTRAP ----------------
  let cloudListenersBound = false;
  function bindCloudListeners() {
    if (cloudListenersBound || !window.DnD.Cloud) return;
    cloudListenersBound = true;
    const cloud = window.DnD.Cloud;

    cloud.on('auth', ({ user }) => {
      if (user && user.displayName) {
        state.playerName = user.displayName;
        localStorage.setItem('dnd_th_player_name', state.playerName);
      }
      renderTopbar();
      refreshCloudCampaigns();
    });

    cloud.on('campaign_doc', ({ role, data }) => {
      // Guest always hydrates live state from Firestore; Host only updates member/claim UI (Host owns authoritative state)
      if (role === 'guest') {
        hydrateFromCloudDoc(data, !state.cloudHasHydrated);
        if (state.view === 'arena') renderAll();
      } else {
        renderTopbar();
        if (state.view === 'arena' && state.rightTab === 'sheet') {
          renderCloudHeroClaimBar();
        }
      }
    });

    cloud.on('inbox_packet', ({ packet }) => {
      if (getSessionInfo().role === 'host') {
        executeActionAsHost(packet);
      }
    });

    cloud.on('error', ({ message }) => {
      if (state.view === 'lobby') {
        state.cloudError = message;
        renderLobby();
      } else {
        addLog('system', `⚠️ **Firebase Cloud:** ${message}`);
        renderTableLeft();
      }
    });

    if (cloud.isAuthReady()) {
      refreshCloudCampaigns();
    }
  }

  function init() {
    document.getElementById('btn-top-lobby').addEventListener('click', () => {
      const sess = getSessionInfo();
      if (sess.isCloud && window.DnD.Cloud) {
        if (sess.role === 'host') window.DnD.Cloud.saveState(getSyncPayload());
        window.DnD.Cloud.leaveSession();
      }
      state.cloudHasHydrated = false;
      state.view = 'lobby';
      renderAll();
      refreshCloudCampaigns();
    });
    document.getElementById('btn-top-rules').addEventListener('click', openRulesGuideModal);
    document.getElementById('btn-top-settings').addEventListener('click', openSettingsModal);
    document.getElementById('btn-top-mute').addEventListener('click', (e) => {
      const next = !window.DnD.SFX.isMuted();
      window.DnD.SFX.setMuted(next);
      e.currentTarget.textContent = next ? '🔇' : '🔊';
    });

    // Right Page Tabs: Paper Character Sheet vs Shared Party Notes & Handbook
    const tabSheetBtn = document.getElementById('tab-btn-sheet');
    const tabNotesBtn = document.getElementById('tab-btn-notes');
    if (tabSheetBtn) tabSheetBtn.addEventListener('click', () => { state.rightTab = 'sheet'; renderAll(); });
    if (tabNotesBtn) tabNotesBtn.addEventListener('click', () => { state.rightTab = 'notes'; renderAll(); });

    // Handout / Maps Preview Modal (Ready for Plan A PDF Asset Extraction!)
    const handoutBtn = document.getElementById('btn-open-handouts');
    if (handoutBtn) {
      handoutBtn.addEventListener('click', openHandoutsModal);
    }

    // 6-Polyhedral Dice Tray Buttons + Adv / ปกติ / Dis Toggle
    document.querySelectorAll('[data-tray-die]').forEach(btn => {
      btn.addEventListener('click', () => {
        const sides = parseInt(btn.dataset.trayDie, 10);
        const ch = getSelectedChar();
        dispatchAction({
          type: 'SHEET_ROLL',
          charId: ch ? ch.id : null,
          kind: 'die',
          sides,
          rollMode: state.rollMode,
          sendToDM: state.rollToDM
        });
      });
    });

    document.querySelectorAll('#roll-mode-bar .roll-mode-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.rollMode;
        if (mode === 'adv' || mode === 'normal' || mode === 'dis') {
          state.rollMode = mode;
          updateRollModeUI();
        }
      });
    });
    updateRollModeUI();

    const chkRollDM = document.getElementById('chk-roll-to-dm');
    if (chkRollDM) {
      chkRollDM.checked = state.rollToDM;
      chkRollDM.addEventListener('change', () => {
        state.rollToDM = chkRollDM.checked;
      });
    }

    // Creative Tabletop Composer
    const dmForm = document.getElementById('dm-action-form');
    const dmInput = document.getElementById('dm-action-input');

    function submitComposer() {
      if (!dmInput) return;
      const text = dmInput.value.trim();
      if (!text) return;
      dmInput.value = '';
      const ch = getSelectedChar();
      const senderName = ch ? ch.name : (state.playerName || 'ผู้เล่น');

      // Option 3 Combat Block Routing:
      // - Questions ('ask') always go directly to DM without consuming a combat turn
      // - In combat with 2+ heroes in active block -> auto-queue into the current block
      // - In combat with 1 hero in active block -> send immediately (zero extra clicks!)
      // - Outside combat -> follow user's instant vs party-queue toggle
      let shouldQueue = false;
      if (state.actionIntent === 'ask') {
        shouldQueue = false;
      } else if (state.encounter.active) {
        const block = computeCombatBlock();
        shouldQueue = !!(block && block.activeBlockHeroes.length >= 2);
      } else {
        shouldQueue = state.queueMode === 'queue';
      }

      if (shouldQueue) {
        dispatchAction({
          type: 'QUEUE_ACTION',
          charId: ch ? ch.id : null,
          senderName,
          avatar: ch ? ch.avatar : '🎲',
          intent: state.actionIntent,
          text
        });
      } else {
        dispatchAction({
          type: 'FREE_CHAT',
          charId: ch ? ch.id : null,
          senderName,
          intent: state.actionIntent,
          text
        });
      }
    }

    if (dmForm && dmInput) {
      dmForm.addEventListener('submit', (e) => {
        e.preventDefault();
        submitComposer();
      });
      dmInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          submitComposer();
        }
      });
    }

    document.querySelectorAll('#composer-intent-pills .intent-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        state.actionIntent = btn.dataset.intent;
        updateComposerUI();
        if (dmInput) dmInput.focus();
      });
    });

    const speakerBtn = document.getElementById('composer-speaker-btn');
    if (speakerBtn) {
      speakerBtn.addEventListener('click', () => {
        if (!state.party || state.party.length <= 1) return;
        if (state.encounter.active) {
          const block = computeCombatBlock();
          if (block && block.activeBlockHeroes.length >= 2) {
            const blockCharIds = block.activeBlockHeroes.map(h => h.charId).filter(Boolean);
            const curIdx = blockCharIds.indexOf(state.selectedCharId);
            state.selectedCharId = blockCharIds[(curIdx + 1) % blockCharIds.length];
            renderAll();
            return;
          }
        }
        const idx = state.party.findIndex(c => c.id === state.selectedCharId);
        state.selectedCharId = state.party[(idx + 1) % state.party.length].id;
        renderAll();
      });
    }

    const queueToggleBtn = document.getElementById('composer-queue-toggle');
    if (queueToggleBtn) {
      queueToggleBtn.addEventListener('click', () => {
        if (state.encounter.active) return;
        state.queueMode = state.queueMode === 'queue' ? 'instant' : 'queue';
        updateComposerUI();
      });
    }

    // Floating Out-of-Character Helper Chat ("❔ ถามวิธีเล่น")
    initHelperChat();

    // Multiplayer listeners
    window.DnD.Multiplayer.on('action_from_guest', ({ peerId, packet }) => {
      if (packet.type === 'HELLO') {
        window.DnD.Multiplayer.sendTo(peerId, { type: 'STATE_SYNC', payload: getSyncPayload() });
        addLog('system', `🌐 **${packet.playerName || 'เพื่อนใหม่'}** มานั่งร่วมโต๊ะแล้ว!`);
        renderAll();
        return;
      }
      executeActionAsHost(packet);
    });

    window.DnD.Multiplayer.on('message_from_host', (packet) => {
      if (packet.type === 'STATE_SYNC' && packet.payload) {
        const p = packet.payload;
        state.campaign = p.campaign || state.campaign;
        state.sceneId = p.sceneId || state.sceneId;
        state.currentLocation = p.currentLocation || state.currentLocation;
        state.party = p.party || [];
        state.encounter = p.encounter || state.encounter;
        state.logs = p.logs || [];
        state.pendingCheck = p.pendingCheck || null;
        state.actionQueue = p.actionQueue || [];
        state.dmThinking = !!p.dmThinking;
        if (typeof p.partyNotes === 'string') {
          state.partyNotes = p.partyNotes;
          localStorage.setItem(STORAGE_KEY_NOTES, state.partyNotes);
        }
        if (!state.selectedCharId && state.party.length > 0) {
          const mine = state.party.find(c => c.ownerId === window.DnD.Multiplayer.getInfo().myPeerId);
          state.selectedCharId = (mine || state.party[0]).id;
        }
        renderAll();
      }
    });

    window.DnD.Multiplayer.on('roster_change', () => renderTopbar());

    // Bind Firebase Cloud persistent campaign listeners (immediately or as soon as module finishes loading)
    if (window.DnD.Cloud) {
      bindCloudListeners();
    } else {
      window.addEventListener('dnd-cloud-ready', () => {
        bindCloudListeners();
        renderAll();
      }, { once: true });
    }

    renderAll();
  }

  return { init, state };
})();

document.addEventListener('DOMContentLoaded', () => {
  window.DnD.App.init();
});
