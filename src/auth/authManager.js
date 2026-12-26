/**
 * narutosim — Account & Guest Authentication Manager
 * Supports:
 * - Creating personal accounts (salted SHA-256 password hash via Web Crypto)
 * - Signing into existing accounts with per-account isolated Decks, Friends, Avatar & Battle Record
 * - Instant 1-click Guest login & seamless Guest -> Registered Account upgrade (preserving all data)
 * - Portable cross-device Account Backup / Restore code (works 100% on static GitHub Pages)
 */
(function (global) {
  const NCG = (global.NCG = global.NCG || {});

  const DB_KEY = 'NCG_ACCOUNTS_DB_V1';
  const SESSION_KEY = 'NCG_AUTH_SESSION_V1';
  const LEGACY_PROFILE_KEY = 'NCG_PLAYER_PROFILE_V1';
  const LEGACY_DECKS_KEY = 'NCG_CUSTOM_DECKS_V1';
  const LEGACY_FRIENDS_KEY = 'NCG_FRIENDS_V1';

  function randCode(len = 4) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  function fallbackHash(str) {
    let h1 = 0xdeadbeef ^ str.length;
    let h2 = 0x41c6ce57 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 'fh_' + (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
  }

  async function hashPassword(password, salt) {
    const text = `${salt}:${password}`;
    try {
      if (global.crypto && global.crypto.subtle && typeof TextEncoder !== 'undefined') {
        const buf = new TextEncoder().encode(text);
        const digest = await global.crypto.subtle.digest('SHA-256', buf);
        return Array.from(new Uint8Array(digest))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
      }
    } catch {}
    return fallbackHash(text);
  }

  function loadDb() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveDb(db) {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch {}
  }

  function loadLegacy(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  class AuthManager {
    constructor() {
      this.session = this._loadSession();
    }

    _loadSession() {
      try {
        const raw = localStorage.getItem(SESSION_KEY);
        if (!raw) return null;
        const s = JSON.parse(raw);
        if (!s || !s.playerId) return null;
        if (!s.isGuest && s.username) {
          const db = loadDb();
          const rec = db[s.username.toLowerCase()];
          if (!rec) return null;
          return this._toPublicSession(rec);
        }
        return s;
      } catch {
        return null;
      }
    }

    _persistSession(session) {
      this.session = session;
      try {
        if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
        else localStorage.removeItem(SESSION_KEY);
      } catch {}
    }

    _toPublicSession(rec) {
      return {
        isGuest: false,
        username: rec.username,
        playerId: rec.playerId,
        nickname: rec.nickname,
        avatarLeaderId: rec.avatarLeaderId || 'N-001',
        p0DeckId: rec.p0DeckId || 'DEMO_RED_NARUTO',
        savedDecks: Array.isArray(rec.savedDecks) ? rec.savedDecks : [],
        friends: Array.isArray(rec.friends) ? rec.friends : [],
        stats: rec.stats || { wins: 0, losses: 0, matches: 0 },
        createdAt: rec.createdAt || Date.now(),
      };
    }

    getSession() {
      return this.session;
    }

    hasSession() {
      return Boolean(this.session);
    }

    listLocalAccounts() {
      const db = loadDb();
      return Object.values(db)
        .map((r) => ({ username: r.username, nickname: r.nickname, avatarLeaderId: r.avatarLeaderId || 'N-001', playerId: r.playerId }))
        .sort((a, b) => a.username.localeCompare(b.username));
    }

    loginAsGuest() {
      const legacyProf = loadLegacy(LEGACY_PROFILE_KEY, null);
      const legacyDecks = loadLegacy(LEGACY_DECKS_KEY, []);
      const legacyFriends = loadLegacy(LEGACY_FRIENDS_KEY, []);
      const id = (legacyProf && legacyProf.playerId) || `NCG-${randCode(4)}`;
      const guest = {
        isGuest: true,
        username: '',
        playerId: id,
        nickname: (legacyProf && legacyProf.nickname) || `訪客-${id.slice(-4)}`,
        avatarLeaderId: 'N-001',
        p0DeckId: 'DEMO_RED_NARUTO',
        savedDecks: Array.isArray(legacyDecks) ? legacyDecks : [],
        friends: Array.isArray(legacyFriends) ? legacyFriends : [],
        stats: { wins: 0, losses: 0, matches: 0 },
        createdAt: Date.now(),
      };
      this._persistSession(guest);
      return { ok: true, session: guest };
    }

    async register({ username, password, nickname = '', avatarLeaderId = 'N-001', carryFromGuest = null } = {}) {
      const cleanUser = String(username || '').trim();
      const key = cleanUser.toLowerCase();
      if (!/^[a-zA-Z0-9_-]{3,20}$/.test(cleanUser)) {
        return { ok: false, code: 'INVALID_USERNAME' };
      }
      if (!password || String(password).length < 4) {
        return { ok: false, code: 'WEAK_PASSWORD' };
      }
      const db = loadDb();
      if (db[key]) {
        return { ok: false, code: 'USERNAME_TAKEN' };
      }
      const salt = randCode(12);
      const passwordHash = await hashPassword(String(password), salt);
      const playerId = (carryFromGuest && carryFromGuest.playerId) || `NCG-${randCode(4)}`;
      const cleanNick = String(nickname || '').trim().slice(0, 20) || cleanUser;

      const record = {
        username: cleanUser,
        salt,
        passwordHash,
        playerId,
        nickname: cleanNick,
        avatarLeaderId: avatarLeaderId || (carryFromGuest && carryFromGuest.avatarLeaderId) || 'N-001',
        p0DeckId: (carryFromGuest && carryFromGuest.p0DeckId) || 'DEMO_RED_NARUTO',
        savedDecks: (carryFromGuest && Array.isArray(carryFromGuest.savedDecks) ? carryFromGuest.savedDecks : []),
        friends: (carryFromGuest && Array.isArray(carryFromGuest.friends) ? carryFromGuest.friends : []),
        stats: (carryFromGuest && carryFromGuest.stats) || { wins: 0, losses: 0, matches: 0 },
        createdAt: Date.now(),
      };
      db[key] = record;
      saveDb(db);
      const pub = this._toPublicSession(record);
      this._persistSession(pub);
      return { ok: true, session: pub };
    }

    async login({ username, password } = {}) {
      const cleanUser = String(username || '').trim();
      const key = cleanUser.toLowerCase();
      const db = loadDb();
      const rec = db[key];
      if (!rec) {
        return { ok: false, code: 'NOT_FOUND' };
      }
      const hash = await hashPassword(String(password || ''), rec.salt);
      if (hash !== rec.passwordHash) {
        return { ok: false, code: 'WRONG_PASSWORD' };
      }
      const pub = this._toPublicSession(rec);
      this._persistSession(pub);
      return { ok: true, session: pub };
    }

    async upgradeGuestToAccount({ username, password, nickname, avatarLeaderId } = {}) {
      const current = this.session;
      return this.register({
        username,
        password,
        nickname: nickname || (current && current.nickname) || username,
        avatarLeaderId: avatarLeaderId || (current && current.avatarLeaderId) || 'N-001',
        carryFromGuest: current,
      });
    }

    logout() {
      this._persistSession(null);
      return { ok: true };
    }

    _syncActiveToDb() {
      if (!this.session) return;
      this._persistSession(this.session);
      if (!this.session.isGuest && this.session.username) {
        const db = loadDb();
        const key = this.session.username.toLowerCase();
        if (db[key]) {
          db[key] = {
            ...db[key],
            nickname: this.session.nickname,
            avatarLeaderId: this.session.avatarLeaderId,
            p0DeckId: this.session.p0DeckId,
            savedDecks: this.session.savedDecks,
            friends: this.session.friends,
            stats: this.session.stats,
          };
          saveDb(db);
        }
      }
    }

    updateProfile({ nickname, avatarLeaderId, p0DeckId } = {}) {
      if (!this.session) return null;
      if (nickname !== undefined && String(nickname).trim()) {
        this.session.nickname = String(nickname).trim().slice(0, 20);
      }
      if (avatarLeaderId) this.session.avatarLeaderId = avatarLeaderId;
      if (p0DeckId) this.session.p0DeckId = p0DeckId;
      this._syncActiveToDb();
      return this.session;
    }

    saveDecks(decks) {
      if (!this.session) return;
      this.session.savedDecks = Array.isArray(decks) ? decks : [];
      this._syncActiveToDb();
    }

    saveFriends(friends) {
      if (!this.session) return;
      this.session.friends = Array.isArray(friends) ? friends : [];
      this._syncActiveToDb();
    }

    recordMatch(won) {
      if (!this.session) return;
      if (!this.session.stats) this.session.stats = { wins: 0, losses: 0, matches: 0 };
      this.session.stats.matches += 1;
      if (won) this.session.stats.wins += 1;
      else this.session.stats.losses += 1;
      this._syncActiveToDb();
    }

    exportBackupCode() {
      if (!this.session || this.session.isGuest) return null;
      const db = loadDb();
      const rec = db[this.session.username.toLowerCase()];
      if (!rec) return null;
      const payload = JSON.stringify({ v: 1, account: rec });
      try {
        return 'NSIM1_' + btoa(unescape(encodeURIComponent(payload)));
      } catch {
        return null;
      }
    }

    importBackupCode(code) {
      const clean = String(code || '').trim();
      if (!clean.startsWith('NSIM1_')) return { ok: false, code: 'INVALID_BACKUP' };
      try {
        const jsonStr = decodeURIComponent(escape(atob(clean.slice(6))));
        const parsed = JSON.parse(jsonStr);
        const rec = parsed && parsed.account;
        if (!rec || !rec.username || !rec.passwordHash || !rec.playerId) {
          return { ok: false, code: 'INVALID_BACKUP' };
        }
        const db = loadDb();
        db[rec.username.toLowerCase()] = rec;
        saveDb(db);
        const pub = this._toPublicSession(rec);
        this._persistSession(pub);
        return { ok: true, session: pub };
      } catch {
        return { ok: false, code: 'INVALID_BACKUP' };
      }
    }
  }

  NCG.AuthManager = AuthManager;
})(window);
