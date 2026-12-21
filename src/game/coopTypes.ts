import type { ActiveWeapon, CostumeId, EnemyType, MysteryEffectType, PlayMode, WeaponSkillId } from './types';

export const COOP_MAX_PLAYERS = 4;
export const COOP_MIN_PLAYERS = 2;

export const COOP_SLOT_COLORS: readonly string[] = [
  '#22C55E', // P1 Green
  '#38BDF8', // P2 Sky Blue
  '#F59E0B', // P3 Amber
  '#E879F9', // P4 Fuchsia
];

export const COOP_SLOT_LABELS: readonly string[] = ['P1', 'P2', 'P3', 'P4'];

export interface CoopLoadout {
  costumeId: CostumeId;
  weaponId: string;
  helmetId: string;
  maxHp: number;
  attack: number;
  critRate: number;
  critDamageMult: number;
  moveSpeed: number;
  armorReduction: number;
  blockChance: number;
  goldMultiplier: number;
  cooldownReduction: number;
}

export interface CoopPlayerSummary {
  id: string;
  slot: number; // 0..3
  name: string;
  isHost: boolean;
  ready: boolean;
  connected: boolean;
  loadout: CoopLoadout;
  kills: number;
  downs: number;
  revives: number;
  goldEarned: number;
}

export interface CoopRoomSnapshot {
  code: string;
  hostId: string;
  phase: 'lobby' | 'playing' | 'ended';
  mode: PlayMode;
  stage: number; // 1..128
  players: CoopPlayerSummary[];
  matchSeq: number;
}

export interface CoopPlayerLiveState {
  id: string;
  slot: number;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  downed: boolean;
  reviveProgress: number; // 0..1
  attackTimer: number;
  attackDuration: number;
  isBlueStrike: boolean;
  activeWeapon: ActiveWeapon;
  dodgeTimer: number;
  dodgeDirX: number;
  dodgeDirY: number;
  hitFlashTimer: number;
  walkPhase: number;
  spinTimer: number;
  hurtSpriteTimer: number;
  tauntTimer: number;
  shockTimer: number;
  freezeTimer: number;
  healAuraTimer: number;
  combo: number;
  costumeId: CostumeId;
  weaponId: string;
  helmetId: string;
  shieldActive: boolean;
}

export interface CoopEnemySync {
  id: number;
  type: EnemyType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  baseSpeed: number;
  damage: number;
  radius: number;
  isElite: boolean;
  scale: number;
  attackCooldown: number;
  windupTimer: number;
  hitFlashTimer: number;
  walkPhase: number;
  freezeTimer?: number;
  shockTimer?: number;
  hurtSpriteTimer?: number;
  knockdownTimer?: number;
  burrowPhase?: 'above' | 'digging_in' | 'underground' | 'emerging';
  fuseTimer?: number;
  healPulseTimer?: number;
  healingTargetIds?: number[];
}

export interface CoopPickupSync {
  id: number;
  kind: 'mystery' | 'gold';
  x: number;
  y: number;
  goldValue?: number;
  presetEffect?: MysteryEffectType;
  dropTimer?: number;
  dropMax?: number;
  variant?: 0 | 1;
  life: number;
}

export interface CoopMatchSyncPayload {
  kills: number;
  totalEnemies: number;
  endlessWave: number;
  goldPool: number;
  enemies: CoopEnemySync[];
  pickups: CoopPickupSync[];
  bannerText: string | null;
  bannerTone: 'warning' | 'info' | 'danger';
  surgeTriggered: boolean;
}

export interface CoopPlayerActionPayload {
  playerId: string;
  kind: 'attack' | 'throw_blade' | 'skill' | 'dodge' | 'heal_pulse' | 'revive_done';
  x: number;
  y: number;
  facing: 1 | -1;
  isBlue?: boolean;
  weaponId?: string;
  skillId?: WeaponSkillId;
  targetPlayerId?: string;
  healAmount?: number;
}

export interface CoopEnemyHitPayload {
  enemyId: number;
  damage: number;
  knockDirX: number;
  knockStrength: number;
  isBlue: boolean;
  isCrit: boolean;
  cause: 'melee' | 'shock' | 'freeze' | 'burn';
  byPlayerId: string;
}

export interface CoopMatchEndedPayload {
  victory: boolean;
  mode: PlayMode;
  stage: number;
  kills: number;
  totalEnemies: number;
  endlessWave: number;
  goldPool: number;
  durationSec: number;
  players: Array<{
    id: string;
    name: string;
    slot: number;
    kills: number;
    downs: number;
    revives: number;
    goldShare: number;
  }>;
}

// Client -> Server messages
export type CoopClientMessage =
  | { type: 'create_room'; name: string; loadout: CoopLoadout; mode: PlayMode; stage: number }
  | { type: 'join_room'; code: string; name: string; loadout: CoopLoadout }
  | { type: 'leave_room' }
  | { type: 'set_ready'; ready: boolean }
  | { type: 'update_loadout'; loadout: CoopLoadout; name?: string }
  | { type: 'update_config'; mode: PlayMode; stage: number }
  | { type: 'start_match' }
  | { type: 'return_lobby' }
  | { type: 'player_state'; state: Omit<CoopPlayerLiveState, 'id' | 'slot' | 'name'> }
  | { type: 'player_action'; action: Omit<CoopPlayerActionPayload, 'playerId'> }
  | { type: 'enemies_sync'; payload: CoopMatchSyncPayload }
  | { type: 'enemy_hit'; hit: Omit<CoopEnemyHitPayload, 'byPlayerId'> }
  | { type: 'pickup_claim'; pickupId: number }
  | { type: 'revive_progress'; targetPlayerId: string; progress: number }
  | { type: 'match_finish'; victory: boolean; durationSec: number; kills: number; totalEnemies: number; endlessWave: number; goldPool: number }
  | { type: 'ping' };

// Server -> Client messages
export type CoopServerMessage =
  | { type: 'error'; message: string; code?: string }
  | { type: 'joined'; selfId: string; room: CoopRoomSnapshot }
  | { type: 'room_update'; room: CoopRoomSnapshot }
  | { type: 'left_room' }
  | { type: 'match_started'; room: CoopRoomSnapshot }
  | { type: 'player_state'; state: CoopPlayerLiveState }
  | { type: 'player_action'; action: CoopPlayerActionPayload }
  | { type: 'enemies_sync'; payload: CoopMatchSyncPayload }
  | { type: 'enemy_hit'; hit: CoopEnemyHitPayload }
  | { type: 'pickup_claimed'; pickupId: number; byPlayerId: string }
  | { type: 'revive_update'; targetPlayerId: string; byPlayerId: string; progress: number; completed: boolean }
  | { type: 'match_ended'; result: CoopMatchEndedPayload }
  | { type: 'player_stats'; playerId: string; kills?: number; goldEarned?: number }
  | { type: 'pong' };
