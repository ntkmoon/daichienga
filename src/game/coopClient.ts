import type {
  CoopClientMessage,
  CoopLoadout,
  CoopMatchEndedPayload,
  CoopRoomSnapshot,
  CoopServerMessage,
} from './coopTypes';
import type { PlayMode, PlayerSaveData } from './types';
import { computePlayerStats } from './constants';

export type CoopConnectionStatus = 'disconnected' | 'connecting' | 'connected';

type ServerListener = (msg: CoopServerMessage) => void;
type StatusListener = (status: CoopConnectionStatus) => void;

const PLAYER_NAME_STORAGE_KEY = 'crw_coop_player_name_v1';

export function loadCoopPlayerName(): string {
  try {
    const saved = localStorage.getItem(PLAYER_NAME_STORAGE_KEY);
    if (saved && saved.trim().length > 0) return saved.trim().slice(0, 16);
  } catch {
    // ignore storage errors
  }
  return `Chiến Kê ${Math.floor(10 + Math.random() * 89)}`;
}

export function saveCoopPlayerName(name: string): void {
  try {
    localStorage.setItem(PLAYER_NAME_STORAGE_KEY, name.trim().slice(0, 16));
  } catch {
    // ignore storage errors
  }
}

export function buildCoopLoadout(saveData: PlayerSaveData): CoopLoadout {
  const stats = computePlayerStats(saveData);
  return {
    costumeId: saveData.equippedCostume,
    weaponId: saveData.equippedWeaponId,
    helmetId: saveData.equippedHelmetId,
    maxHp: stats.maxHp,
    attack: stats.attack,
    critRate: stats.critRate,
    critDamageMult: stats.critDamageMult,
    moveSpeed: stats.moveSpeed,
    armorReduction: stats.armorReduction,
    blockChance: stats.blockChance,
    goldMultiplier: stats.goldMultiplier,
    cooldownReduction: stats.cooldownReduction,
  };
}

export function getInviteUrl(roomCode: string): string {
  const url = new URL(window.location.href);
  url.searchParams.set('room', roomCode);
  return url.toString();
}

export function readRoomCodeFromUrl(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('room')?.trim().toUpperCase() ?? '';
    return /^[A-Z2-9]{6}$/.test(code) ? code : null;
  } catch {
    return null;
  }
}

export function clearRoomCodeFromUrl(): void {
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has('room')) {
      url.searchParams.delete('room');
      window.history.replaceState({}, '', url.toString());
    }
  } catch {
    // ignore
  }
}

class CoopClientManager {
  private ws: WebSocket | null = null;
  private status: CoopConnectionStatus = 'disconnected';
  private listeners = new Set<ServerListener>();
  private statusListeners = new Set<StatusListener>();
  private pendingQueue: CoopClientMessage[] = [];
  private reconnectTimer: number | null = null;
  private pingTimer: number | null = null;
  private manualClose = false;

  public selfId: string | null = null;
  public room: CoopRoomSnapshot | null = null;
  public lastResult: CoopMatchEndedPayload | null = null;

  public getStatus(): CoopConnectionStatus {
    return this.status;
  }

  private setStatus(next: CoopConnectionStatus) {
    if (this.status === next) return;
    this.status = next;
    for (const cb of this.statusListeners) cb(next);
  }

  public onMessage(cb: ServerListener): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  public onStatus(cb: StatusListener): () => void {
    this.statusListeners.add(cb);
    cb(this.status);
    return () => {
      this.statusListeners.delete(cb);
    };
  }

  private getWsUrl(): string {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}/ws`;
  }

  public connect(): void {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    this.manualClose = false;
    this.setStatus('connecting');
    try {
      const socket = new WebSocket(this.getWsUrl());
      this.ws = socket;

      socket.onopen = () => {
        if (this.ws !== socket) return;
        this.setStatus('connected');
        const queue = [...this.pendingQueue];
        this.pendingQueue = [];
        for (const m of queue) {
          this.sendImmediate(m);
        }
        if (this.pingTimer) window.clearInterval(this.pingTimer);
        this.pingTimer = window.setInterval(() => {
          this.sendImmediate({ type: 'ping' });
        }, 15000);
      };

      socket.onmessage = (ev) => {
        if (this.ws !== socket) return;
        let msg: CoopServerMessage;
        try {
          msg = JSON.parse(String(ev.data)) as CoopServerMessage;
        } catch {
          return;
        }
        if (msg.type === 'joined') {
          this.selfId = msg.selfId;
          this.room = msg.room;
          this.lastResult = null;
        } else if (msg.type === 'room_update') {
          this.room = msg.room;
        } else if (msg.type === 'match_started') {
          this.room = msg.room;
          this.lastResult = null;
        } else if (msg.type === 'match_ended') {
          this.lastResult = msg.result;
        } else if (msg.type === 'left_room') {
          this.room = null;
          this.lastResult = null;
        }
        for (const cb of this.listeners) cb(msg);
      };

      socket.onclose = () => {
        if (this.ws === socket) this.ws = null;
        if (this.pingTimer) {
          window.clearInterval(this.pingTimer);
          this.pingTimer = null;
        }
        this.setStatus('disconnected');
        if (!this.manualClose) {
          if (this.reconnectTimer) window.clearTimeout(this.reconnectTimer);
          this.reconnectTimer = window.setTimeout(() => this.connect(), 2000);
        }
      };

      socket.onerror = () => {
        // onclose handles reconnect
      };
    } catch {
      this.setStatus('disconnected');
    }
  }

  public disconnect(): void {
    this.manualClose = true;
    if (this.reconnectTimer) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.pingTimer) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
    this.room = null;
    this.selfId = null;
    this.lastResult = null;
    this.pendingQueue = [];
    this.setStatus('disconnected');
  }

  private sendImmediate(msg: CoopClientMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify(msg));
      } catch {
        // ignore
      }
    }
  }

  public send(msg: CoopClientMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.sendImmediate(msg);
      return;
    }
    // Only queue lifecycle/lobby commands while connecting
    if (
      msg.type === 'create_room' ||
      msg.type === 'join_room' ||
      msg.type === 'set_ready' ||
      msg.type === 'update_loadout' ||
      msg.type === 'update_config' ||
      msg.type === 'start_match' ||
      msg.type === 'return_lobby' ||
      msg.type === 'leave_room'
    ) {
      this.pendingQueue.push(msg);
      this.connect();
    }
  }

  public createRoom(name: string, saveData: PlayerSaveData, mode: PlayMode, stage: number): void {
    this.send({ type: 'create_room', name, loadout: buildCoopLoadout(saveData), mode, stage });
  }

  public joinRoom(code: string, name: string, saveData: PlayerSaveData): void {
    this.send({ type: 'join_room', code: code.trim().toUpperCase(), name, loadout: buildCoopLoadout(saveData) });
  }

  public leaveRoom(): void {
    this.send({ type: 'leave_room' });
    this.room = null;
    this.lastResult = null;
  }

  public isHost(): boolean {
    return Boolean(this.room && this.selfId && this.room.hostId === this.selfId);
  }
}

export const coopClient = new CoopClientManager();
