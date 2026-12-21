import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import type {
  CoopClientMessage,
  CoopLoadout,
  CoopMatchEndedPayload,
  CoopMatchSyncPayload,
  CoopPlayerLiveState,
  CoopPlayerSummary,
  CoopRoomSnapshot,
  CoopServerMessage,
} from './src/game/coopTypes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_REGEX = /^[A-Z2-9]{6}$/;
const MAX_PLAYERS = 4;
const MIN_PLAYERS_TO_START = 2;
const MAX_STAGE = 128;
const MAX_ROOMS = 250;
const RATE_LIMIT_WINDOW_MS = 1000;
const RATE_LIMIT_MAX_MSGS = 100;
const ROOM_IDLE_CLEANUP_MS = 30 * 60 * 1000;

const ALLOWED_COSTUMES = new Set(['warrior', 'cleric', 'wind_monk', 'ninja', 'golden_champion']);
const ALLOWED_MODES = new Set(['TOURNAMENT', 'ENDLESS']);
const ALLOWED_WEAPONS_ACTIVE = new Set(['default', 'spear', 'greatsword', 'twinblade']);
const ALLOWED_ACTIONS = new Set(['attack', 'throw_blade', 'skill', 'dodge', 'heal_pulse', 'revive_done']);
const ALLOWED_CAUSES = new Set(['melee', 'shock', 'freeze', 'burn']);
const ALLOWED_ENEMY_TYPES = new Set(['grunt', 'bomber', 'kamikaze', 'burrower', 'mage', 'priest', 'boss']);
const ALLOWED_BURROW_PHASES = new Set(['above', 'digging_in', 'underground', 'emerging']);
const ALLOWED_MYSTERY_EFFECTS = new Set([
  'heal',
  'frenzy',
  'shield',
  'double_dmg',
  'gold_rush',
  'cooldown_reset',
  'reverse_controls',
  'slow',
  'stink_bomb',
  'combo_drain',
]);

interface PlayerRecord {
  id: string;
  slot: number;
  name: string;
  ready: boolean;
  connected: boolean;
  loadout: CoopLoadout;
  kills: number;
  downs: number;
  revives: number;
  goldEarned: number;
  downed: boolean;
  reviveProgress: number;
  ws: WebSocket | null;
  lastSeenAt: number;
}

interface RoomRecord {
  code: string;
  hostId: string;
  phase: 'lobby' | 'playing' | 'ended';
  mode: 'TOURNAMENT' | 'ENDLESS';
  stage: number;
  matchSeq: number;
  players: Map<string, PlayerRecord>;
  claimedPickups: Set<number>;
  lastMatchState: CoopMatchSyncPayload | null;
  matchStartedAt: number;
  createdAt: number;
  updatedAt: number;
  endingSent: boolean;
}

interface ClientMeta {
  id: string;
  roomCode: string | null;
  msgCount: number;
  windowStart: number;
  isAlive: boolean;
}

const rooms = new Map<string, RoomRecord>();
const clientMetaMap = new WeakMap<WebSocket, ClientMeta>();

function clamp(n: unknown, min: number, max: number, fallback: number): number {
  const v = typeof n === 'number' && Number.isFinite(n) ? n : fallback;
  return Math.max(min, Math.min(max, v));
}

function sanitizeText(raw: unknown, maxLen: number, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .trim()
    .slice(0, maxLen);
  return cleaned.length > 0 ? cleaned : fallback;
}

function sanitizeId(raw: unknown, maxLen = 48): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, maxLen);
}

function sanitizeLoadout(raw: unknown): CoopLoadout {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const costumeRaw = typeof obj.costumeId === 'string' && ALLOWED_COSTUMES.has(obj.costumeId)
    ? obj.costumeId
    : 'warrior';
  return {
    costumeId: costumeRaw as CoopLoadout['costumeId'],
    weaponId: sanitizeId(obj.weaponId) || 'wooden_short_sword',
    helmetId: sanitizeId(obj.helmetId) || 'helm_winged_blue',
    maxHp: Math.round(clamp(obj.maxHp, 50, 50000, 140)),
    attack: Math.round(clamp(obj.attack, 5, 10000, 22)),
    critRate: clamp(obj.critRate, 0, 0.95, 0.1),
    critDamageMult: clamp(obj.critDamageMult, 1, 5, 1.85),
    moveSpeed: clamp(obj.moveSpeed, 80, 600, 210),
    armorReduction: clamp(obj.armorReduction, 0, 0.85, 0),
    blockChance: clamp(obj.blockChance, 0, 0.75, 0),
    goldMultiplier: clamp(obj.goldMultiplier, 1, 12, 1),
    cooldownReduction: clamp(obj.cooldownReduction, 0, 0.7, 0),
  };
}

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 30; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += ROOM_ALPHABET[crypto.randomInt(0, ROOM_ALPHABET.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 6);
}

function buildSnapshot(room: RoomRecord): CoopRoomSnapshot {
  const sorted = Array.from(room.players.values()).sort((a, b) => a.slot - b.slot);
  const players: CoopPlayerSummary[] = sorted.map((p) => ({
    id: p.id,
    slot: p.slot,
    name: p.name,
    isHost: p.id === room.hostId,
    ready: p.ready,
    connected: p.connected,
    loadout: p.loadout,
    kills: p.kills,
    downs: p.downs,
    revives: p.revives,
    goldEarned: p.goldEarned,
  }));
  return {
    code: room.code,
    hostId: room.hostId,
    phase: room.phase,
    mode: room.mode,
    stage: room.stage,
    players,
    matchSeq: room.matchSeq,
  };
}

function sendJson(ws: WebSocket | null, msg: CoopServerMessage): void {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  try {
    ws.send(JSON.stringify(msg));
  } catch {
    // Ignore broken socket write errors
  }
}

function broadcastRoom(room: RoomRecord, msg: CoopServerMessage, excludeId?: string): void {
  const raw = JSON.stringify(msg);
  for (const p of room.players.values()) {
    if (!p.connected || !p.ws || p.ws.readyState !== WebSocket.OPEN) continue;
    if (excludeId && p.id === excludeId) continue;
    try {
      p.ws.send(raw);
    } catch {
      // Ignore write error; heartbeat cleans up dead sockets
    }
  }
}

function findNextFreeSlot(room: RoomRecord): number {
  const used = new Set<number>();
  for (const p of room.players.values()) used.add(p.slot);
  for (let i = 0; i < MAX_PLAYERS; i++) {
    if (!used.has(i)) return i;
  }
  return -1;
}

function finalizeMatch(
  room: RoomRecord,
  victory: boolean,
  durationSec: number,
  kills: number,
  totalEnemies: number,
  endlessWave: number,
  goldPool: number
): void {
  if (room.endingSent || room.phase !== 'playing') return;
  room.endingSent = true;
  room.phase = 'ended';
  room.updatedAt = Date.now();

  const list = Array.from(room.players.values()).sort((a, b) => a.slot - b.slot);
  const count = Math.max(1, list.length);
  const coopBonusMult = 1 + (count - 1) * 0.25;
  const safeGoldPool = Math.max(0, Math.round(goldPool * coopBonusMult));
  const stageBaseClear = victory && room.mode === 'TOURNAMENT' ? Math.round((80 + room.stage * 18) * coopBonusMult) : 0;

  const result: CoopMatchEndedPayload = {
    victory,
    mode: room.mode,
    stage: room.stage,
    kills: Math.max(0, Math.round(kills)),
    totalEnemies: Math.max(1, Math.round(totalEnemies)),
    endlessWave: Math.max(1, Math.round(endlessWave)),
    goldPool: safeGoldPool + stageBaseClear,
    durationSec: Math.max(0, Math.round(durationSec)),
    players: list.map((p) => {
      const personalShare = Math.round(((safeGoldPool / count) + (stageBaseClear / count)) * p.loadout.goldMultiplier);
      p.goldEarned = personalShare;
      return {
        id: p.id,
        name: p.name,
        slot: p.slot,
        kills: p.kills,
        downs: p.downs,
        revives: p.revives,
        goldShare: personalShare,
      };
    }),
  };

  broadcastRoom(room, { type: 'match_ended', result });
  broadcastRoom(room, { type: 'room_update', room: buildSnapshot(room) });
}

function removePlayerFromRoom(ws: WebSocket, meta: ClientMeta, notifySelf: boolean): void {
  if (!meta.roomCode) {
    if (notifySelf) sendJson(ws, { type: 'left_room' });
    return;
  }
  const room = rooms.get(meta.roomCode);
  meta.roomCode = null;
  if (!room) {
    if (notifySelf) sendJson(ws, { type: 'left_room' });
    return;
  }
  room.players.delete(meta.id);
  room.updatedAt = Date.now();
  if (notifySelf) sendJson(ws, { type: 'left_room' });

  if (room.players.size === 0) {
    rooms.delete(room.code);
    return;
  }

  // Host migration if host left
  if (room.hostId === meta.id) {
    const nextHost = Array.from(room.players.values())
      .filter((p) => p.connected)
      .sort((a, b) => a.slot - b.slot)[0];
    if (nextHost) {
      room.hostId = nextHost.id;
      nextHost.ready = true;
    } else {
      rooms.delete(room.code);
      return;
    }
  }

  broadcastRoom(room, { type: 'room_update', room: buildSnapshot(room) });

  // Check if remaining players are all downed during a live match
  if (room.phase === 'playing') {
    const connected = Array.from(room.players.values()).filter((p) => p.connected);
    if (connected.length > 0 && connected.every((p) => p.downed)) {
      const last = room.lastMatchState;
      finalizeMatch(
        room,
        false,
        Math.max(1, Math.round((Date.now() - room.matchStartedAt) / 1000)),
        last?.kills ?? 0,
        last?.totalEnemies ?? 1,
        last?.endlessWave ?? 1,
        last?.goldPool ?? 0
      );
    }
  }
}

function handleMessage(ws: WebSocket, meta: ClientMeta, msg: CoopClientMessage): void {
  switch (msg.type) {
    case 'ping': {
      sendJson(ws, { type: 'pong' });
      return;
    }
    case 'create_room': {
      if (meta.roomCode) {
        removePlayerFromRoom(ws, meta, false);
      }
      if (rooms.size >= MAX_ROOMS) {
        // Evict oldest empty/idle room first
        const now = Date.now();
        for (const [c, r] of rooms.entries()) {
          if (now - r.updatedAt > ROOM_IDLE_CLEANUP_MS) rooms.delete(c);
        }
        if (rooms.size >= MAX_ROOMS) {
          sendJson(ws, { type: 'error', message: 'Máy chủ đang đầy phòng, vui lòng thử lại sau.' });
          return;
        }
      }
      const code = generateRoomCode();
      const mode = ALLOWED_MODES.has(msg.mode) ? msg.mode : 'TOURNAMENT';
      const stage = Math.round(clamp(msg.stage, 1, MAX_STAGE, 1));
      const player: PlayerRecord = {
        id: meta.id,
        slot: 0,
        name: sanitizeText(msg.name, 16, 'Gà Chiến 1'),
        ready: true,
        connected: true,
        loadout: sanitizeLoadout(msg.loadout),
        kills: 0,
        downs: 0,
        revives: 0,
        goldEarned: 0,
        downed: false,
        reviveProgress: 0,
        ws,
        lastSeenAt: Date.now(),
      };
      const room: RoomRecord = {
        code,
        hostId: meta.id,
        phase: 'lobby',
        mode,
        stage,
        matchSeq: 0,
        players: new Map([[meta.id, player]]),
        claimedPickups: new Set(),
        lastMatchState: null,
        matchStartedAt: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        endingSent: false,
      };
      rooms.set(code, room);
      meta.roomCode = code;
      sendJson(ws, { type: 'joined', selfId: meta.id, room: buildSnapshot(room) });
      return;
    }

    case 'join_room': {
      const code = typeof msg.code === 'string' ? msg.code.trim().toUpperCase() : '';
      if (!ROOM_CODE_REGEX.test(code)) {
        sendJson(ws, { type: 'error', message: 'Mã phòng gồm 6 ký tự chữ/số không hợp lệ.' });
        return;
      }
      const room = rooms.get(code);
      if (!room) {
        sendJson(ws, { type: 'error', message: `Không tìm thấy phòng ${code}.` });
        return;
      }
      if (room.phase === 'playing') {
        sendJson(ws, { type: 'error', message: 'Phòng này đang trong trận đấu.' });
        return;
      }
      if (room.players.size >= MAX_PLAYERS) {
        sendJson(ws, { type: 'error', message: 'Phòng đã đủ 4/4 người chơi.' });
        return;
      }
      if (meta.roomCode && meta.roomCode !== code) {
        removePlayerFromRoom(ws, meta, false);
      }
      const slot = findNextFreeSlot(room);
      if (slot < 0) {
        sendJson(ws, { type: 'error', message: 'Phòng đã đầy.' });
        return;
      }
      const player: PlayerRecord = {
        id: meta.id,
        slot,
        name: sanitizeText(msg.name, 16, `Gà Chiến ${slot + 1}`),
        ready: false,
        connected: true,
        loadout: sanitizeLoadout(msg.loadout),
        kills: 0,
        downs: 0,
        revives: 0,
        goldEarned: 0,
        downed: false,
        reviveProgress: 0,
        ws,
        lastSeenAt: Date.now(),
      };
      room.players.set(meta.id, player);
      room.updatedAt = Date.now();
      meta.roomCode = code;
      const snap = buildSnapshot(room);
      sendJson(ws, { type: 'joined', selfId: meta.id, room: snap });
      broadcastRoom(room, { type: 'room_update', room: snap }, meta.id);
      return;
    }

    case 'leave_room': {
      removePlayerFromRoom(ws, meta, true);
      return;
    }

    case 'set_ready': {
      if (!meta.roomCode) return;
      const room = rooms.get(meta.roomCode);
      if (!room || room.phase !== 'lobby') return;
      const p = room.players.get(meta.id);
      if (!p) return;
      p.ready = Boolean(msg.ready) || p.id === room.hostId;
      room.updatedAt = Date.now();
      broadcastRoom(room, { type: 'room_update', room: buildSnapshot(room) });
      return;
    }

    case 'update_loadout': {
      if (!meta.roomCode) return;
      const room = rooms.get(meta.roomCode);
      if (!room) return;
      const p = room.players.get(meta.id);
      if (!p) return;
      p.loadout = sanitizeLoadout(msg.loadout);
      if (msg.name !== undefined) {
        p.name = sanitizeText(msg.name, 16, p.name);
      }
      room.updatedAt = Date.now();
      broadcastRoom(room, { type: 'room_update', room: buildSnapshot(room) });
      return;
    }

    case 'update_config': {
      if (!meta.roomCode) return;
      const room = rooms.get(meta.roomCode);
      if (!room || room.hostId !== meta.id || room.phase !== 'lobby') return;
      room.mode = ALLOWED_MODES.has(msg.mode) ? msg.mode : room.mode;
      room.stage = Math.round(clamp(msg.stage, 1, MAX_STAGE, room.stage));
      room.updatedAt = Date.now();
      broadcastRoom(room, { type: 'room_update', room: buildSnapshot(room) });
      return;
    }

    case 'start_match': {
      if (!meta.roomCode) return;
      const room = rooms.get(meta.roomCode);
      if (!room || room.hostId !== meta.id || room.phase === 'playing') return;
      const active = Array.from(room.players.values()).filter((p) => p.connected);
      if (active.length < MIN_PLAYERS_TO_START) {
        sendJson(ws, { type: 'error', message: 'Cần tối thiểu 2 người chơi trong phòng để bắt đầu Co-op.' });
        return;
      }
      const unready = active.filter((p) => !p.ready && p.id !== room.hostId);
      if (unready.length > 0) {
        sendJson(ws, { type: 'error', message: 'Tất cả thành viên cần bấm Sẵn Sàng trước khi bắt đầu.' });
        return;
      }
      room.phase = 'playing';
      room.matchSeq += 1;
      room.endingSent = false;
      room.claimedPickups.clear();
      room.lastMatchState = null;
      room.matchStartedAt = Date.now();
      room.updatedAt = Date.now();
      for (const p of room.players.values()) {
        p.kills = 0;
        p.downs = 0;
        p.revives = 0;
        p.goldEarned = 0;
        p.downed = false;
        p.reviveProgress = 0;
      }
      const snap = buildSnapshot(room);
      broadcastRoom(room, { type: 'match_started', room: snap });
      return;
    }

    case 'return_lobby': {
      if (!meta.roomCode) return;
      const room = rooms.get(meta.roomCode);
      if (!room || room.hostId !== meta.id) return;
      room.phase = 'lobby';
      room.endingSent = false;
      room.claimedPickups.clear();
      room.lastMatchState = null;
      room.updatedAt = Date.now();
      for (const p of room.players.values()) {
        p.ready = p.id === room.hostId;
        p.downed = false;
        p.reviveProgress = 0;
      }
      broadcastRoom(room, { type: 'room_update', room: buildSnapshot(room) });
      return;
    }

    case 'player_state': {
      if (!meta.roomCode) return;
      const room = rooms.get(meta.roomCode);
      if (!room || room.phase !== 'playing') return;
      const p = room.players.get(meta.id);
      if (!p || !msg.state || typeof msg.state !== 'object') return;
      const st = msg.state;
      const wasDowned = p.downed;
      const isDowned = Boolean(st.downed);
      p.downed = isDowned;
      p.lastSeenAt = Date.now();
      if (isDowned && !wasDowned) {
        p.downs += 1;
        p.reviveProgress = 0;
      }
      const safeState: CoopPlayerLiveState = {
        id: p.id,
        slot: p.slot,
        name: p.name,
        x: clamp(st.x, -40, 1000, 200),
        y: clamp(st.y, 120, 620, 320),
        vx: clamp(st.vx, -900, 900, 0),
        vy: clamp(st.vy, -900, 900, 0),
        facing: st.facing === -1 ? -1 : 1,
        hp: clamp(st.hp, 0, p.loadout.maxHp * 2, p.loadout.maxHp),
        maxHp: clamp(st.maxHp, 1, p.loadout.maxHp * 2, p.loadout.maxHp),
        downed: isDowned,
        reviveProgress: clamp(p.reviveProgress, 0, 1, 0),
        attackTimer: clamp(st.attackTimer, 0, 3, 0),
        attackDuration: clamp(st.attackDuration, 0.1, 3, 0.35),
        isBlueStrike: Boolean(st.isBlueStrike),
        activeWeapon: ALLOWED_WEAPONS_ACTIVE.has(st.activeWeapon) ? st.activeWeapon : 'default',
        dodgeTimer: clamp(st.dodgeTimer, 0, 1, 0),
        dodgeDirX: clamp(st.dodgeDirX, -1, 1, 1),
        dodgeDirY: clamp(st.dodgeDirY, -1, 1, 0),
        hitFlashTimer: clamp(st.hitFlashTimer, 0, 2, 0),
        walkPhase: clamp(st.walkPhase, -10000, 10000, 0),
        spinTimer: clamp(st.spinTimer, 0, 5, 0),
        hurtSpriteTimer: clamp(st.hurtSpriteTimer, 0, 5, 0),
        tauntTimer: clamp(st.tauntTimer, 0, 5, 0),
        shockTimer: clamp(st.shockTimer, 0, 5, 0),
        freezeTimer: clamp(st.freezeTimer, 0, 5, 0),
        healAuraTimer: clamp(st.healAuraTimer, 0, 5, 0),
        combo: Math.round(clamp(st.combo, 0, 9999, 0)),
        costumeId: p.loadout.costumeId,
        weaponId: p.loadout.weaponId,
        helmetId: p.loadout.helmetId,
        shieldActive: Boolean(st.shieldActive),
      };
      broadcastRoom(room, { type: 'player_state', state: safeState }, p.id);

      // Server-side all-downed defeat detection
      const connected = Array.from(room.players.values()).filter((pl) => pl.connected);
      if (connected.length > 0 && connected.every((pl) => pl.downed)) {
        const last = room.lastMatchState;
        finalizeMatch(
          room,
          false,
          Math.max(1, Math.round((Date.now() - room.matchStartedAt) / 1000)),
          last?.kills ?? 0,
          last?.totalEnemies ?? 1,
          last?.endlessWave ?? 1,
          last?.goldPool ?? 0
        );
      }
      return;
    }

    case 'player_action': {
      if (!meta.roomCode) return;
      const room = rooms.get(meta.roomCode);
      if (!room || room.phase !== 'playing') return;
      if (!msg.action || !ALLOWED_ACTIONS.has(msg.action.kind)) return;
      const a = msg.action;
      broadcastRoom(
        room,
        {
          type: 'player_action',
          action: {
            playerId: meta.id,
            kind: a.kind,
            x: clamp(a.x, -40, 1000, 200),
            y: clamp(a.y, 120, 620, 320),
            facing: a.facing === -1 ? -1 : 1,
            isBlue: Boolean(a.isBlue),
            weaponId: sanitizeId(a.weaponId) || undefined,
            skillId: a.skillId ? (sanitizeId(a.skillId) as typeof a.skillId) : undefined,
            targetPlayerId: a.targetPlayerId ? sanitizeId(a.targetPlayerId, 64) : undefined,
            healAmount: a.healAmount !== undefined ? Math.round(clamp(a.healAmount, 0, 10000, 0)) : undefined,
          },
        },
        meta.id
      );
      return;
    }

    case 'enemies_sync': {
      if (!meta.roomCode) return;
      const room = rooms.get(meta.roomCode);
      if (!room || room.phase !== 'playing' || room.hostId !== meta.id) return;
      if (!msg.payload || !Array.isArray(msg.payload.enemies)) return;
      const safeEnemies = (msg.payload.enemies as unknown[])
        .slice(0, 60)
        .filter((e): e is Record<string, unknown> => Boolean(e && typeof e === 'object'))
        .map((e) => ({
          id: Math.round(clamp(e.id, 0, 99999999, 0)),
          type: (typeof e.type === 'string' && ALLOWED_ENEMY_TYPES.has(e.type) ? e.type : 'grunt') as CoopMatchSyncPayload['enemies'][number]['type'],
          x: clamp(e.x, -120, 1100, 500),
          y: clamp(e.y, 100, 680, 320),
          vx: clamp(e.vx, -1200, 1200, 0),
          vy: clamp(e.vy, -1200, 1200, 0),
          facing: (e.facing === -1 ? -1 : 1) as 1 | -1,
          hp: clamp(e.hp, 0, 5000000, 1),
          maxHp: clamp(e.maxHp, 1, 5000000, 1),
          baseSpeed: clamp(e.baseSpeed, 0, 600, 80),
          damage: clamp(e.damage, 0, 50000, 10),
          radius: clamp(e.radius, 8, 120, 22),
          isElite: Boolean(e.isElite),
          scale: clamp(e.scale, 0.4, 3, 1),
          attackCooldown: clamp(e.attackCooldown, 0, 20, 0),
          windupTimer: clamp(e.windupTimer, 0, 10, 0),
          hitFlashTimer: clamp(e.hitFlashTimer, 0, 2, 0),
          walkPhase: clamp(e.walkPhase, -10000, 10000, 0),
          freezeTimer: e.freezeTimer !== undefined ? clamp(e.freezeTimer, 0, 10, 0) : undefined,
          shockTimer: e.shockTimer !== undefined ? clamp(e.shockTimer, 0, 10, 0) : undefined,
          hurtSpriteTimer: e.hurtSpriteTimer !== undefined ? clamp(e.hurtSpriteTimer, 0, 10, 0) : undefined,
          knockdownTimer: e.knockdownTimer !== undefined ? clamp(e.knockdownTimer, 0, 10, 0) : undefined,
          burrowPhase:
            typeof e.burrowPhase === 'string' && ALLOWED_BURROW_PHASES.has(e.burrowPhase)
              ? (e.burrowPhase as CoopMatchSyncPayload['enemies'][number]['burrowPhase'])
              : undefined,
          fuseTimer: e.fuseTimer !== undefined ? clamp(e.fuseTimer, 0, 20, 0) : undefined,
          healPulseTimer: e.healPulseTimer !== undefined ? clamp(e.healPulseTimer, 0, 20, 0) : undefined,
          healingTargetIds: Array.isArray(e.healingTargetIds)
            ? e.healingTargetIds.slice(0, 12).map((id) => Math.round(clamp(id, 0, 99999999, 0)))
            : undefined,
        }));
      const safePickups = (Array.isArray(msg.payload.pickups) ? (msg.payload.pickups as unknown[]) : [])
        .slice(0, 30)
        .filter((pk): pk is Record<string, unknown> => Boolean(pk && typeof pk === 'object'))
        .map((pk) => ({
          id: Math.round(clamp(pk.id, 0, 99999999, 0)),
          kind: (pk.kind === 'gold' ? 'gold' : 'mystery') as CoopMatchSyncPayload['pickups'][number]['kind'],
          x: clamp(pk.x, -40, 1000, 480),
          y: clamp(pk.y, 80, 650, 320),
          goldValue: pk.goldValue !== undefined ? Math.round(clamp(pk.goldValue, 0, 1000000, 0)) : undefined,
          presetEffect:
            typeof pk.presetEffect === 'string' && ALLOWED_MYSTERY_EFFECTS.has(pk.presetEffect)
              ? (pk.presetEffect as CoopMatchSyncPayload['pickups'][number]['presetEffect'])
              : undefined,
          dropTimer: pk.dropTimer !== undefined ? clamp(pk.dropTimer, 0, 20, 0) : undefined,
          dropMax: pk.dropMax !== undefined ? clamp(pk.dropMax, 0.1, 20, 1) : undefined,
          variant: pk.variant === 1 ? (1 as const) : (0 as const),
          life: clamp(pk.life, 0, 120, 10),
        }));
      const safePayload: CoopMatchSyncPayload = {
        kills: Math.max(0, Math.round(clamp(msg.payload.kills, 0, 999999, 0))),
        totalEnemies: Math.max(1, Math.round(clamp(msg.payload.totalEnemies, 1, 999999, 1))),
        endlessWave: Math.max(1, Math.round(clamp(msg.payload.endlessWave, 1, 9999, 1))),
        goldPool: Math.max(0, Math.round(clamp(msg.payload.goldPool, 0, 9999999, 0))),
        enemies: safeEnemies,
        pickups: safePickups,
        bannerText: msg.payload.bannerText ? sanitizeText(msg.payload.bannerText, 80, '') : null,
        bannerTone:
          msg.payload.bannerTone === 'danger' || msg.payload.bannerTone === 'warning'
            ? msg.payload.bannerTone
            : 'info',
        surgeTriggered: Boolean(msg.payload.surgeTriggered),
      };
      room.lastMatchState = safePayload;
      room.updatedAt = Date.now();
      broadcastRoom(room, { type: 'enemies_sync', payload: safePayload }, meta.id);
      return;
    }

    case 'enemy_hit': {
      if (!meta.roomCode) return;
      const room = rooms.get(meta.roomCode);
      if (!room || room.phase !== 'playing') return;
      const host = room.players.get(room.hostId);
      if (!host || !host.ws) return;
      if (!msg.hit || typeof msg.hit.enemyId !== 'number') return;
      sendJson(host.ws, {
        type: 'enemy_hit',
        hit: {
          enemyId: Math.round(msg.hit.enemyId),
          damage: Math.round(clamp(msg.hit.damage, 1, 50000, 1)),
          knockDirX: msg.hit.knockDirX < 0 ? -1 : 1,
          knockStrength: clamp(msg.hit.knockStrength, 0, 600, 120),
          isBlue: Boolean(msg.hit.isBlue),
          isCrit: Boolean(msg.hit.isCrit),
          cause: ALLOWED_CAUSES.has(msg.hit.cause) ? msg.hit.cause : 'melee',
          byPlayerId: meta.id,
        },
      });
      return;
    }

    case 'pickup_claim': {
      if (!meta.roomCode) return;
      const room = rooms.get(meta.roomCode);
      if (!room || room.phase !== 'playing') return;
      const pid = Math.round(clamp(msg.pickupId, 0, 99999999, -1));
      if (pid < 0 || room.claimedPickups.has(pid)) return;
      room.claimedPickups.add(pid);
      broadcastRoom(room, { type: 'pickup_claimed', pickupId: pid, byPlayerId: meta.id });
      return;
    }

    case 'revive_progress': {
      if (!meta.roomCode) return;
      const room = rooms.get(meta.roomCode);
      if (!room || room.phase !== 'playing') return;
      const reviver = room.players.get(meta.id);
      const target = room.players.get(msg.targetPlayerId);
      if (!reviver || !target || reviver.id === target.id || !target.downed || reviver.downed) return;
      const nextProg = clamp(msg.progress, 0, 1, 0);
      target.reviveProgress = nextProg;
      const completed = nextProg >= 1;
      if (completed) {
        target.downed = false;
        target.reviveProgress = 0;
        reviver.revives += 1;
      }
      broadcastRoom(room, {
        type: 'revive_update',
        targetPlayerId: target.id,
        byPlayerId: reviver.id,
        progress: nextProg,
        completed,
      });
      return;
    }

    case 'match_finish': {
      if (!meta.roomCode) return;
      const room = rooms.get(meta.roomCode);
      if (!room || room.hostId !== meta.id || room.phase !== 'playing') return;
      finalizeMatch(
        room,
        Boolean(msg.victory),
        clamp(msg.durationSec, 0, 36000, 0),
        clamp(msg.kills, 0, 999999, 0),
        clamp(msg.totalEnemies, 1, 999999, 1),
        clamp(msg.endlessWave, 1, 9999, 1),
        clamp(msg.goldPool, 0, 9999999, 0)
      );
      return;
    }
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/coop/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  app.get('/api/coop/room/:code', (req, res) => {
    const code = String(req.params.code || '').trim().toUpperCase();
    if (!ROOM_CODE_REGEX.test(code)) {
      res.status(400).json({ exists: false, message: 'Mã phòng không hợp lệ.' });
      return;
    }
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ exists: false, message: 'Không tìm thấy phòng.' });
      return;
    }
    res.json({
      exists: true,
      code: room.code,
      phase: room.phase,
      mode: room.mode,
      stage: room.stage,
      playerCount: room.players.size,
      maxPlayers: MAX_PLAYERS,
    });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({
    server,
    path: '/ws',
    maxPayload: 64 * 1024,
  });

  wss.on('connection', (ws: WebSocket) => {
    const meta: ClientMeta = {
      id: crypto.randomUUID(),
      roomCode: null,
      msgCount: 0,
      windowStart: Date.now(),
      isAlive: true,
    };
    clientMetaMap.set(ws, meta);

    ws.on('pong', () => {
      meta.isAlive = true;
    });

    ws.on('message', (data) => {
      const now = Date.now();
      if (now - meta.windowStart >= RATE_LIMIT_WINDOW_MS) {
        meta.windowStart = now;
        meta.msgCount = 0;
      }
      meta.msgCount += 1;
      if (meta.msgCount > RATE_LIMIT_MAX_MSGS) return;

      let parsed: unknown;
      try {
        const text = typeof data === 'string' ? data : data.toString('utf8');
        parsed = JSON.parse(text);
      } catch {
        return;
      }
      if (!parsed || typeof parsed !== 'object' || typeof (parsed as { type?: unknown }).type !== 'string') {
        return;
      }
      handleMessage(ws, meta, parsed as CoopClientMessage);
    });

    ws.on('close', () => {
      removePlayerFromRoom(ws, meta, false);
    });

    ws.on('error', () => {
      removePlayerFromRoom(ws, meta, false);
    });
  });

  const heartbeatInterval = setInterval(() => {
    for (const ws of wss.clients) {
      const meta = clientMetaMap.get(ws);
      if (!meta) continue;
      if (!meta.isAlive) {
        ws.terminate();
        continue;
      }
      meta.isAlive = false;
      try {
        ws.ping();
      } catch {
        ws.terminate();
      }
    }
    const now = Date.now();
    for (const [code, room] of rooms.entries()) {
      if (room.players.size === 0 || now - room.updatedAt > ROOM_IDLE_CLEANUP_MS) {
        rooms.delete(code);
      }
    }
  }, 25000);

  wss.on('close', () => {
    clearInterval(heartbeatInterval);
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/.*/, (_req, res) => {
      const indexFile = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('App build not found');
      }
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Chicken Revolution server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
