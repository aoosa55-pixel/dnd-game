// ============================================================================
// Chronicles of Fate — Firebase Persistent Cloud Campaign Engine
// Uses Firebase Modular Web SDK v11 (Auth: Google Sign-In + Cloud Firestore)
// Supports:
//   - Multi-week persistent campaigns stored in /campaigns/{campaignCode}
//   - Google Sign-In with automatic per-player hero ownership memory
//   - Realtime Host <-> Guest sync via onSnapshot + /inbox/{reqId} queue
//   - Host keeps Gemini API Key / Local Bridge safely on their own device
//   - Friends can inspect character sheets & past logs 24/7 even when Host is away
// ============================================================================

import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import {
  initializeFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  addDoc,
  query,
  where,
  onSnapshot,
  getDocs,
  arrayUnion,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';

const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyCtMbuQjrIdPRcvlAjOGyYgMaqcrA15_jk',
  authDomain: 'dnd-gmae.firebaseapp.com',
  projectId: 'dnd-gmae',
  storageBucket: 'dnd-gmae.firebasestorage.app',
  messagingSenderId: '1000215834386',
  appId: '1:1000215834386:web:e5afbb52171bc6bed1cdcb',
  measurementId: 'G-1S67FTKH69'
};

window.DnD = window.DnD || {};

window.DnD.Cloud = (function () {
  let app = null;
  let auth = null;
  let db = null;
  let initError = null;

  let currentUser = null;
  let authReady = false;

  // Active cloud session state
  let activeCode = '';
  let activeRole = 'solo'; // 'solo' | 'host' | 'guest'
  let activeDocData = null;
  let unsubCampaign = null;
  let unsubInbox = null;
  let heartbeatTimer = null;
  const handledInboxIds = new Set();

  // Serialized save queue so Host state writes never race
  let saveInFlight = false;
  let pendingSaveState = null;

  const listeners = new Map();

  function emit(event, data) {
    const cbs = listeners.get(event) || [];
    cbs.forEach(fn => {
      try { fn(data); } catch (e) { console.error('[Cloud] listener error:', e); }
    });
  }

  function explainFirebaseError(err, step = '') {
    const code = err?.code || '';
    const msg = err?.message || String(err || '');
    const stepTag = step ? ` [${step}]` : '';
    if (code === 'auth/popup-closed-by-user') {
      return `หน้าต่างล็อกอินถูกปิดก่อนเสร็จ (${code}) — ถ้าป๊อปอัพเด้งแล้วปิดเองทันที ให้เช็ก 2 อย่างใน Firebase Console: (1) เปิด Google ใน Security → Authentication → Sign-in method แล้ว (2) เพิ่มโดเมน "${location.hostname}" ใน Authentication → Settings → Authorized domains`;
    }
    if (code === 'auth/popup-blocked') {
      return `เบราว์เซอร์บล็อกหน้าต่าง Popup ล็อกอิน (${code}) — กรุณาอนุญาต Popup หรือเปิดใน Chrome/Edge ปกติครับ`;
    }
    if (code === 'auth/unauthorized-domain') {
      return `โดเมน "${location.hostname}" ยังไม่ได้รับอนุญาต (${code}) — ไปที่ Firebase Console → Security → Authentication → Settings → Authorized domains → กด Add domain แล้วพิมพ์ "${location.hostname}" (ไม่ต้องใส่ http:// หรือ :8000)`;
    }
    if (code === 'auth/operation-not-allowed') {
      return `ยังไม่ได้เปิดใช้งาน Google Sign-In (${code}) — ไปที่ Firebase Console → Security → Authentication → Sign-in method → กด Google → เปิด Enable → เลือกอีเมล → กด Save`;
    }
    if (code === 'permission-denied' || /missing or insufficient permissions/i.test(msg)) {
      return `Firestore ปฏิเสธสิทธิ์เข้าถึง (permission-denied)${stepTag} — หากเพิ่งกด Publish Rules ให้รอ ~1 นาทีแล้วกด Refresh (Ctrl+F5) ลองใหม่ครับ`;
    }
    if (code === 'unavailable' || /offline|network/i.test(msg)) {
      return `ไม่สามารถเชื่อมต่อ Cloud Firestore ได้ (${code || 'network'})${stepTag} — ตรวจสอบอินเทอร์เน็ตหรือการสร้างฐานข้อมูล Firestore ครับ`;
    }
    return code ? `${msg} (${code})${stepTag}` : (msg || 'เกิดข้อผิดพลาดในการเชื่อมต่อ Firebase');
  }

  /** Recursively strip undefined values (Firestore rejects undefined) */
  function sanitizeForFirestore(val) {
    if (val === undefined) return null;
    if (val === null || typeof val !== 'object') return val;
    if (val instanceof Date) return val;
    if (Array.isArray(val)) {
      return val.map(v => sanitizeForFirestore(v));
    }
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      if (v === undefined || typeof v === 'function') continue;
      out[k] = sanitizeForFirestore(v);
    }
    return out;
  }

  /** Serialize lean persistent tabletop state (strictly matches firestore.rules allowed keys & limits) */
  function serializeTableState(payload) {
    if (!payload) return {};
    const campId = String(payload.campaign?.id || payload.campaignId || 'lost_mine_of_phandelver').slice(0, 64);
    return sanitizeForFirestore({
      campaignId: campId,
      sceneId: String(payload.sceneId || '').slice(0, 100),
      currentLocation: String(payload.currentLocation || '').slice(0, 200),
      party: Array.isArray(payload.party) ? payload.party.slice(0, 16) : [],
      encounter: payload.encounter || { active: false, round: 1, turnIndex: 0, order: [], enemies: [] },
      logs: Array.isArray(payload.logs) ? payload.logs.slice(-90) : [],
      pendingCheck: payload.pendingCheck || null,
      actionQueue: Array.isArray(payload.actionQueue) ? payload.actionQueue.slice(0, 50) : [],
      partyNotes: typeof payload.partyNotes === 'string' ? payload.partyNotes.slice(0, 20000) : '',
      dmThinking: !!payload.dmThinking
    });
  }

  function generateCampaignCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  }

  function toMillis(ts) {
    if (!ts) return 0;
    if (typeof ts === 'number') return ts;
    if (typeof ts.toMillis === 'function') return ts.toMillis();
    if (typeof ts.seconds === 'number') return ts.seconds * 1000;
    return 0;
  }

  function formatUser(u) {
    if (!u) return null;
    return {
      uid: u.uid,
      displayName: u.displayName || u.email?.split('@')[0] || 'นักผจญภัย',
      email: u.email || '',
      photoURL: u.photoURL || ''
    };
  }

  function isHostRecentlyOnline(docData) {
    if (!docData) return false;
    if (activeRole === 'host') return true;
    const ms = toMillis(docData.hostLastSeen) || toMillis(docData.updatedAt);
    if (!ms) return false;
    return (Date.now() - ms) < 120000; // within 2 minutes
  }

  function getActiveInfo() {
    const membersMap = (activeDocData && activeDocData.members) || {};
    const memberUids = (activeDocData && activeDocData.memberUids) || [];
    const myMember = currentUser ? membersMap[currentUser.uid] : null;
    return {
      isCloud: activeRole === 'host' || activeRole === 'guest',
      role: activeRole,
      roomCode: activeCode,
      campaignTitle: activeDocData?.title || '',
      hostUid: activeDocData?.hostUid || '',
      hostName: activeDocData?.hostName || '',
      hostOnline: isHostRecentlyOnline(activeDocData),
      myUid: currentUser?.uid || '',
      myPlayerName: currentUser?.displayName || 'นักผจญภัย',
      myHeroId: myMember?.heroId || '',
      members: membersMap,
      memberUids,
      connectedCount: Math.max(1, memberUids.length)
    };
  }

  function detachListeners() {
    if (unsubCampaign) {
      try { unsubCampaign(); } catch (_) {}
      unsubCampaign = null;
    }
    if (unsubInbox) {
      try { unsubInbox(); } catch (_) {}
      unsubInbox = null;
    }
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
    handledInboxIds.clear();
    pendingSaveState = null;
    saveInFlight = false;
  }

  function attachSessionListeners(code, role) {
    detachListeners();
    activeCode = code;
    activeRole = role;

    const campRef = doc(db, 'campaigns', code);
    unsubCampaign = onSnapshot(
      campRef,
      (snap) => {
        if (!snap.exists()) {
          emit('status', { state: 'deleted', message: 'แคมเปญนี้ถูกลบโดยหัวหน้าห้องแล้ว' });
          leaveSession();
          return;
        }
        activeDocData = snap.data();
        emit('campaign_doc', { code, role: activeRole, data: activeDocData, info: getActiveInfo() });
      },
      (err) => {
        console.error('[Cloud] campaign snapshot error:', err);
        emit('error', { message: explainFirebaseError(err), raw: err });
      }
    );

    if (role === 'host') {
      const inboxQ = query(
        collection(db, 'campaigns', code, 'inbox'),
        where('processed', '==', false)
      );
      unsubInbox = onSnapshot(
        inboxQ,
        (snap) => {
          const addedDocs = [];
          snap.docChanges().forEach(change => {
            if (change.type === 'added' && !handledInboxIds.has(change.doc.id)) {
              handledInboxIds.add(change.doc.id);
              addedDocs.push({ id: change.doc.id, data: change.doc.data() });
            }
          });
          // Process in chronological order
          addedDocs.sort((a, b) => toMillis(a.data.createdAt) - toMillis(b.data.createdAt));
          addedDocs.forEach(async (item) => {
            const reqRef = doc(db, 'campaigns', code, 'inbox', item.id);
            try {
              await updateDoc(reqRef, { processed: true });
            } catch (e) {
              console.warn('[Cloud] mark inbox processed failed:', e);
            }
            const pkt = item.data.packet || {};
            emit('inbox_packet', {
              reqId: item.id,
              uid: item.data.uid,
              playerName: item.data.playerName || 'ผู้เล่น',
              packet: {
                ...pkt,
                senderUid: item.data.uid,
                senderName: pkt.senderName || item.data.playerName || 'ผู้เล่น'
              }
            });
            // Clean up processed doc asynchronously so inbox stays tiny
            setTimeout(() => { deleteDoc(reqRef).catch(() => {}); }, 8000);
          });
        },
        (err) => {
          console.error('[Cloud] inbox snapshot error:', err);
        }
      );

      // Periodic Host online heartbeat (every 45s)
      const pingHost = () => {
        if (!activeCode || activeRole !== 'host') return;
        updateDoc(doc(db, 'campaigns', activeCode), {
          hostLastSeen: serverTimestamp()
        }).catch(() => {});
      };
      pingHost();
      heartbeatTimer = setInterval(pingHost, 45000);
    }
  }

  function leaveSession() {
    detachListeners();
    activeCode = '';
    activeRole = 'solo';
    activeDocData = null;
    emit('status', { state: 'left', info: getActiveInfo() });
  }

  async function flushPendingSave() {
    if (saveInFlight || !pendingSaveState || !activeCode || activeRole !== 'host') return;
    const toWrite = pendingSaveState;
    pendingSaveState = null;
    saveInFlight = true;
    try {
      await updateDoc(doc(db, 'campaigns', activeCode), {
        state: serializeTableState(toWrite),
        updatedAt: serverTimestamp(),
        hostLastSeen: serverTimestamp()
      });
    } catch (err) {
      console.error('[Cloud] saveState error:', err);
      emit('error', { message: explainFirebaseError(err), raw: err });
    } finally {
      saveInFlight = false;
      if (pendingSaveState) {
        flushPendingSave();
      }
    }
  }

  // Initialize Firebase immediately
  try {
    app = initializeApp(FIREBASE_CONFIG);
    auth = getAuth(app);
    db = initializeFirestore(app, { experimentalAutoDetectLongPolling: true });

    getRedirectResult(auth).catch((err) => {
      if (err) {
        console.warn('[Cloud] redirect sign-in error:', err);
        emit('error', { message: explainFirebaseError(err), raw: err });
      }
    });

    onAuthStateChanged(auth, (user) => {
      currentUser = formatUser(user);
      authReady = true;
      emit('auth', { user: currentUser, ready: true });
    });
  } catch (err) {
    initError = err;
    authReady = true;
    console.error('[Cloud] Firebase init failed:', err);
  }

  const api = {
    isAvailable() {
      return !!(app && auth && db && !initError);
    },

    isAuthReady() {
      return authReady;
    },

    getUser() {
      return currentUser;
    },

    getInfo() {
      return getActiveInfo();
    },

    on(event, fn) {
      if (!listeners.has(event)) listeners.set(event, []);
      listeners.get(event).push(fn);
    },

    async signInGoogle() {
      if (!this.isAvailable()) throw new Error('ยังไม่ได้เชื่อมต่อ Firebase SDK');
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      try {
        const result = await signInWithPopup(auth, provider);
        currentUser = formatUser(result.user);
        emit('auth', { user: currentUser, ready: true });
        return currentUser;
      } catch (err) {
        if (err?.code === 'auth/popup-blocked') {
          await signInWithRedirect(auth, provider);
          return null;
        }
        throw new Error(explainFirebaseError(err));
      }
    },

    async signOutUser() {
      leaveSession();
      if (!auth) return;
      await signOut(auth);
      currentUser = null;
      emit('auth', { user: null, ready: true });
    },

    async listMyCampaigns() {
      if (!this.isAvailable() || !currentUser) return [];
      try {
        const q = query(
          collection(db, 'campaigns'),
          where('memberUids', 'array-contains', currentUser.uid)
        );
        const snap = await getDocs(q);
        const list = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          const st = d.state || {};
          const party = Array.isArray(st.party) ? st.party : [];
          const myHeroId = d.members?.[currentUser.uid]?.heroId || '';
          const myHero = party.find(h => h.id === myHeroId);
          list.push({
            code: d.code || docSnap.id,
            title: d.title || 'แคมเปญผจญภัย D&D 5e',
            campaignId: d.campaignId || st.campaignId || 'lost_mine_of_phandelver',
            hostUid: d.hostUid,
            hostName: d.hostName || 'หัวหน้าห้อง',
            isHost: d.hostUid === currentUser.uid,
            memberCount: Array.isArray(d.memberUids) ? d.memberUids.length : 1,
            currentLocation: st.currentLocation || '',
            partyCount: party.length,
            myHeroName: myHero ? `${myHero.avatar || '🛡️'} ${myHero.name}` : '',
            updatedAtMs: toMillis(d.updatedAt) || toMillis(d.createdAt),
            hostOnline: isHostRecentlyOnline(d)
          });
        });
        list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        return list;
      } catch (err) {
        console.error('[Cloud] listMyCampaigns error:', err);
        throw new Error(explainFirebaseError(err, 'listMyCampaigns'));
      }
    },

    async createCampaign({ title, campaignId, initialState }) {
      if (!this.isAvailable()) throw new Error('ยังไม่ได้เชื่อมต่อ Firebase SDK');
      if (!currentUser) throw new Error('กรุณาเข้าสู่ระบบด้วย Google ก่อนสร้างแคมเปญออนไลน์ครับ');

      let step = 'checkCode';
      try {
        // Generate an unused 6-char persistent campaign code
        let code = '';
        for (let attempt = 0; attempt < 5; attempt++) {
          const candidate = generateCampaignCode();
          const existing = await getDoc(doc(db, 'campaigns', candidate));
          if (!existing.exists()) {
            code = candidate;
            break;
          }
        }
        if (!code) code = generateCampaignCode() + Math.floor(Math.random() * 9);

        step = 'createDoc';
        const nowMs = Date.now();
        const safeTitle = ((title || '').trim() || 'เหมืองลับแห่งแฟนเดลเวอร์ — โต๊ะออนไลน์').slice(0, 120);
        const safeHostName = (currentUser.displayName || 'หัวหน้าห้อง').slice(0, 80);
        const safePhoto = /^https?:\/\//i.test(currentUser.photoURL || '') ? currentUser.photoURL.slice(0, 1000) : '';
        const docPayload = {
          code,
          title: safeTitle,
          campaignId: String(campaignId || 'lost_mine_of_phandelver').slice(0, 64),
          hostUid: currentUser.uid,
          hostName: safeHostName,
          memberUids: [currentUser.uid],
          members: {
            [currentUser.uid]: {
              name: safeHostName,
              photoURL: safePhoto,
              heroId: '',
              joinedAt: nowMs,
              lastSeen: nowMs
            }
          },
          state: serializeTableState(initialState),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          hostLastSeen: serverTimestamp()
        };

        await setDoc(doc(db, 'campaigns', code), docPayload);
        activeDocData = docPayload;
        attachSessionListeners(code, 'host');
        return { code, role: 'host', data: docPayload };
      } catch (err) {
        console.error(`[Cloud] createCampaign failed at ${step}:`, err);
        throw new Error(explainFirebaseError(err, step));
      }
    },

    async joinOrResumeCampaign(rawCode) {
      if (!this.isAvailable()) throw new Error('ยังไม่ได้เชื่อมต่อ Firebase SDK');
      if (!currentUser) throw new Error('กรุณาเข้าสู่ระบบด้วย Google ก่อนเข้าร่วมหรือกลับเข้าแคมเปญครับ');

      const code = String(rawCode || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (!code || code.length < 4) {
        throw new Error('กรุณากรอกรหัสแคมเปญให้ถูกต้อง (เช่น A7K9P2)');
      }

      try {
        const ref = doc(db, 'campaigns', code);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          throw new Error(`ไม่พบแคมเปญรหัส "${code}" ในระบบ Cloud — ลองเช็กรหัสกับเพื่อนอีกครั้งครับ`);
        }

        const data = snap.data();
        const isHost = data.hostUid === currentUser.uid;
        const memberUids = Array.isArray(data.memberUids) ? data.memberUids : [];
        const existingMember = data.members?.[currentUser.uid];
        const nowMs = Date.now();

        if (!memberUids.includes(currentUser.uid)) {
          await updateDoc(ref, {
            memberUids: arrayUnion(currentUser.uid),
            [`members.${currentUser.uid}`]: {
              name: currentUser.displayName || 'นักผจญภัย',
              photoURL: currentUser.photoURL || '',
              heroId: '',
              joinedAt: nowMs,
              lastSeen: nowMs
            },
            updatedAt: serverTimestamp()
          });
        } else {
          await updateDoc(ref, {
            [`members.${currentUser.uid}`]: {
              name: currentUser.displayName || existingMember?.name || 'นักผจญภัย',
              photoURL: currentUser.photoURL || existingMember?.photoURL || '',
              heroId: existingMember?.heroId || '',
              joinedAt: existingMember?.joinedAt || nowMs,
              lastSeen: nowMs
            },
            ...(isHost ? { hostLastSeen: serverTimestamp() } : {}),
            updatedAt: serverTimestamp()
          });
        }

        const refreshed = (await getDoc(ref)).data() || data;
        activeDocData = refreshed;
        attachSessionListeners(code, isHost ? 'host' : 'guest');
        return { code, role: isHost ? 'host' : 'guest', data: refreshed };
      } catch (err) {
        throw new Error(explainFirebaseError(err));
      }
    },

    async claimHero(heroId) {
      if (!activeCode || !currentUser || !db) return;
      const existing = activeDocData?.members?.[currentUser.uid] || {};
      const nowMs = Date.now();
      try {
        await updateDoc(doc(db, 'campaigns', activeCode), {
          [`members.${currentUser.uid}`]: {
            name: currentUser.displayName || existing.name || 'นักผจญภัย',
            photoURL: currentUser.photoURL || existing.photoURL || '',
            heroId: String(heroId || ''),
            joinedAt: existing.joinedAt || nowMs,
            lastSeen: nowMs
          },
          updatedAt: serverTimestamp()
        });
      } catch (err) {
        throw new Error(explainFirebaseError(err));
      }
    },

    saveState(statePayload) {
      if (!activeCode || activeRole !== 'host' || !db) return;
      pendingSaveState = statePayload;
      flushPendingSave();
    },

    async sendActionToHost(packet) {
      if (!activeCode || !currentUser || !db) return;
      const safePacket = sanitizeForFirestore({ ...(packet || {}) });
      if (typeof safePacket.text === 'string' && safePacket.text.length > 4000) {
        safePacket.text = safePacket.text.slice(0, 4000);
      }
      if (typeof safePacket.senderName === 'string' && safePacket.senderName.length > 80) {
        safePacket.senderName = safePacket.senderName.slice(0, 80);
      }
      try {
        await addDoc(collection(db, 'campaigns', activeCode, 'inbox'), {
          uid: currentUser.uid,
          playerName: (currentUser.displayName || 'ผู้เล่น').slice(0, 80),
          packet: safePacket,
          processed: false,
          createdAt: serverTimestamp()
        });
      } catch (err) {
        console.error('[Cloud] sendActionToHost error:', err);
        emit('error', { message: explainFirebaseError(err), raw: err });
      }
    },

    async deleteCampaign(code) {
      if (!this.isAvailable() || !currentUser) return;
      const clean = String(code || '').trim().toUpperCase();
      if (!clean) return;
      if (activeCode === clean) leaveSession();
      try {
        await deleteDoc(doc(db, 'campaigns', clean));
      } catch (err) {
        throw new Error(explainFirebaseError(err));
      }
    },

    leaveSession
  };

  // Notify app.js if it already initialized before this ES module finished loading
  setTimeout(() => {
    window.dispatchEvent(new CustomEvent('dnd-cloud-ready', { detail: api }));
  }, 0);

  return api;
})();
