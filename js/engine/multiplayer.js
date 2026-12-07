// ============================================================================
// Serverless Online Multiplayer Engine (PeerJS WebRTC P2P)
// Host runs authoritative game state; Guests connect via Room Code or Share Link
// Also supports Solo / Local Party mode seamlessly without network!
// ============================================================================

window.DnD = window.DnD || {};

window.DnD.Multiplayer = (function () {
  const ROOM_PREFIX = 'dnd5eth-v1-';
  let peer = null;
  let role = 'solo'; // 'solo' | 'host' | 'guest'
  let roomCode = '';
  let myPeerId = 'local';
  let myPlayerName = 'นักผจญภัย';
  let hostConn = null;        // For guest: connection to host
  const guestConns = new Map(); // For host: peerId -> { conn, playerName }
  const listeners = new Map();

  function emit(event, data) {
    const cbs = listeners.get(event) || [];
    cbs.forEach(fn => {
      try { fn(data); } catch (e) { console.error('[MP] listener error:', e); }
    });
  }

  function generateRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return code;
  }

  function isPeerJSAvailable() {
    return typeof window.Peer === 'function';
  }

  return {
    on(event, fn) {
      if (!listeners.has(event)) listeners.set(event, []);
      listeners.get(event).push(fn);
    },

    getInfo() {
      return {
        role,
        roomCode,
        myPeerId,
        myPlayerName,
        connectedCount: role === 'host' ? guestConns.size + 1 : role === 'guest' && hostConn ? 2 : 1,
        peers: Array.from(guestConns.entries()).map(([id, info]) => ({ id, name: info.playerName }))
      };
    },

    startSolo(playerName) {
      this.disconnect();
      role = 'solo';
      roomCode = 'LOCAL';
      myPeerId = 'local';
      myPlayerName = playerName || 'ผู้เล่น';
      emit('status', { state: 'connected', role, roomCode, message: 'โหมดเล่นเดี่ยว / ออฟไลน์' });
    },

    hostRoom(playerName) {
      return new Promise((resolve, reject) => {
        if (!isPeerJSAvailable()) {
          reject(new Error('ไม่พบไลบรารี PeerJS (โปรดตรวจสอบการเชื่อมต่ออินเทอร์เน็ต)'));
          return;
        }
        this.disconnect();
        role = 'host';
        myPlayerName = playerName || 'หัวหน้าห้อง';
        roomCode = generateRoomCode();
        const fullId = ROOM_PREFIX + roomCode;

        emit('status', { state: 'connecting', role, roomCode, message: 'กำลังสร้างห้องออนไลน์...' });

        try {
          peer = new window.Peer(fullId, { debug: 1 });
        } catch (err) {
          reject(err);
          return;
        }

        const timeout = setTimeout(() => {
          reject(new Error('เชื่อมต่อเซิร์ฟเวอร์จับคู่ช้าเกินไป ลองใหม่อีกครั้งหรือใช้โหมดออฟไลน์'));
        }, 12000);

        peer.on('open', (id) => {
          clearTimeout(timeout);
          myPeerId = id;
          emit('status', { state: 'connected', role, roomCode, message: `สร้างห้องสำเร็จ! รหัสห้อง: ${roomCode}` });
          resolve({ roomCode, peerId: id });
        });

        peer.on('connection', (conn) => {
          conn.on('open', () => {
            guestConns.set(conn.peer, { conn, playerName: 'เพื่อนใหม่' });
            emit('peer_joined', { peerId: conn.peer });
          });

          conn.on('data', (packet) => {
            if (!packet || typeof packet !== 'object') return;
            if (packet.type === 'HELLO') {
              guestConns.set(conn.peer, { conn, playerName: packet.playerName || 'ผู้เล่น' });
              emit('roster_change', this.getInfo());
              emit('action_from_guest', { peerId: conn.peer, packet });
              return;
            }
            emit('action_from_guest', { peerId: conn.peer, packet });
          });

          conn.on('close', () => {
            guestConns.delete(conn.peer);
            emit('roster_change', this.getInfo());
            emit('peer_left', { peerId: conn.peer });
          });
        });

        peer.on('error', (err) => {
          clearTimeout(timeout);
          emit('status', { state: 'error', role, roomCode, message: 'เกิดข้อผิดพลาดการเชื่อมต่อ: ' + err.message });
          reject(err);
        });
      });
    },

    joinRoom(code, playerName) {
      return new Promise((resolve, reject) => {
        if (!isPeerJSAvailable()) {
          reject(new Error('ไม่พบไลบรารี PeerJS (โปรดตรวจสอบการเชื่อมต่ออินเทอร์เน็ต)'));
          return;
        }
        const cleanCode = String(code || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (!cleanCode) {
          reject(new Error('กรุณากรอกรหัสห้องให้ถูกต้อง'));
          return;
        }
        this.disconnect();
        role = 'guest';
        myPlayerName = playerName || 'ผู้เล่น';
        roomCode = cleanCode;

        emit('status', { state: 'connecting', role, roomCode, message: `กำลังเข้าร่วมห้อง ${cleanCode}...` });

        try {
          peer = new window.Peer(undefined, { debug: 1 });
        } catch (err) {
          reject(err);
          return;
        }

        const timeout = setTimeout(() => {
          reject(new Error('ไม่พบห้องนี้หรือหัวหน้าห้องปิดเว็บไปแล้ว'));
        }, 12000);

        peer.on('open', (id) => {
          myPeerId = id;
          const conn = peer.connect(ROOM_PREFIX + cleanCode, { reliable: true });
          hostConn = conn;

          conn.on('open', () => {
            clearTimeout(timeout);
            conn.send({ type: 'HELLO', playerName: myPlayerName, peerId: myPeerId });
            emit('status', { state: 'connected', role, roomCode, message: `เข้าร่วมห้อง ${cleanCode} สำเร็จ!` });
            resolve({ roomCode: cleanCode, peerId: id });
          });

          conn.on('data', (packet) => {
            if (!packet || typeof packet !== 'object') return;
            emit('message_from_host', packet);
          });

          conn.on('close', () => {
            hostConn = null;
            emit('status', { state: 'disconnected', role, roomCode, message: 'ขาดการเชื่อมต่อจากหัวหน้าห้อง' });
          });
        });

        peer.on('error', (err) => {
          clearTimeout(timeout);
          emit('status', { state: 'error', role, roomCode, message: 'เชื่อมต่อไม่สำเร็จ: ' + err.message });
          reject(err);
        });
      });
    },

    /** Host broadcasts full state or event to all connected guests */
    broadcast(packet) {
      if (role !== 'host') return;
      guestConns.forEach(({ conn }) => {
        if (conn && conn.open) {
          try { conn.send(packet); } catch (e) { console.warn('[MP] send failed', e); }
        }
      });
    },

    /** Host sends to a specific guest */
    sendTo(peerId, packet) {
      if (role !== 'host') return;
      const entry = guestConns.get(peerId);
      if (entry && entry.conn && entry.conn.open) {
        try { entry.conn.send(packet); } catch (e) { console.warn('[MP] sendTo failed', e); }
      }
    },

    /** Guest sends an action request to Host */
    sendToHost(packet) {
      if (role === 'guest' && hostConn && hostConn.open) {
        try {
          hostConn.send({ ...packet, senderId: myPeerId, senderName: myPlayerName });
        } catch (e) {
          console.warn('[MP] sendToHost failed', e);
        }
      }
    },

    disconnect() {
      guestConns.clear();
      if (hostConn) { try { hostConn.close(); } catch (_) {} hostConn = null; }
      if (peer) { try { peer.destroy(); } catch (_) {} peer = null; }
    }
  };
})();
