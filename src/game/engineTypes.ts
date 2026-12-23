import { NpcSpriteKey } from './constants';
import {
  ActiveBuff,
  ActiveWeapon,
  CombatEffectSpriteKey,
  CostumeDef,
  EnemyType,
  MysteryEffectType,
} from './types';

export interface PlayerEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  attackTimer: number; // > 0 means locked in attack animation (cannot move!)
  attackDuration: number;
  attackSwingDir: 1 | -1;
  isBlueStrike: boolean;
  hitEnemyIdsThisSwing: Set<number>;
  secondHitEnemyIdsThisSwing: Set<number>;
  activeWeapon: ActiveWeapon;
  activeWeaponTimer: number;
  dodgeTimer: number;
  dodgeCooldown: number;
  dodgeDirX: number;
  dodgeDirY: number;
  invulnTimer: number;
  hitFlashTimer: number;
  walkPhase: number;
  spinTimer: number;
  spinHitIds: Set<number>;
  combo: number;
  blueChargeMeter: number; // visual 0..100 indicator of charged strike readiness
  buffs: ActiveBuff[];
  shockTimer: number;
  freezeTimer: number;
  hurtSpriteTimer: number;
  healAuraTimer: number;
  tauntTimer: number;
  skillAnimTimer?: number;
  skillAnimDuration?: number;
  skillAnimKind?: 'dash_thrust' | 'dash_slash' | 'slam' | 'roar' | 'throw' | 'cast' | 'wave';
  dashSlashTimer?: number;
  dashSlashDuration?: number;
  dashSlashVx?: number;
  dashSlashHitIds?: Set<number>;
  dashSlashAccent?: string;
  attackSwingIndex?: number;
}

export interface EnemyEntity {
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
  stateTimer: number;
  attackCooldown: number;
  windupTimer: number;
  hitFlashTimer: number;
  walkPhase: number;
  knockbackVx: number;
  knockbackVy: number;
  // Status & combat animation timers
  freezeTimer?: number;
  shockTimer?: number;
  burnTimer?: number;
  burnTickTimer?: number;
  hurtSpriteTimer?: number;
  knockdownTimer?: number;
  // Specific archetype states
  burrowPhase?: 'above' | 'digging_in' | 'underground' | 'emerging';
  burrowTargetX?: number;
  burrowTargetY?: number;
  fuseTimer?: number;
  healPulseTimer?: number;
  healingTargetIds?: number[];
}

export interface ProjectileEntity {
  id: number;
  kind: 'bomb' | 'magic_orb' | 'shuriken_rain' | 'thrown_blade' | 'pierce_wave';
  fromPlayer: boolean;
  x: number;
  y: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  vx: number;
  vy: number;
  elapsed: number;
  duration: number;
  radius: number;
  damage: number;
  spinAngle: number;
  facing?: 1 | -1;
  weaponId?: string;
  accentColor?: string;
  isBlue?: boolean;
  critBonus?: number;
  knockback?: number;
  hitEnemyIds?: Set<number>;
  trail?: Array<{ x: number; y: number }>;
  waveStyle?: 'spear' | 'sword' | 'heavy' | 'dagger';
  projVisual?: 'blade' | 'arrow_blue' | 'arrow_red' | 'harpoon' | 'kunai';
  element?: 'ice' | 'fire' | 'lightning' | 'wind' | 'arcane';
}

export interface TornadoEntity {
  id: number;
  x: number;
  y: number;
  vx: number;
  life: number;
  maxLife: number;
  damagePerTick: number;
  tickTimer: number;
  radius: number;
}

export interface HazardZone {
  id: number;
  x: number;
  y: number;
  radius: number;
  elapsed: number;
  duration: number;
  damage: number;
}

export interface PickupEntity {
  id: number;
  kind: 'mystery' | 'gold';
  x: number;
  y: number;
  goldValue?: number;
  presetEffect?: MysteryEffectType;
  dropTimer?: number;
  dropMax?: number;
  variant?: 0 | 1;
  bobPhase: number;
  life: number;
}

export type WeaponSlashStyle =
  | 'blue_slash'
  | 'red_slash'
  | 'blue_thrust'
  | 'red_thrust'
  | 'cyan_spear'
  | 'blue_heavy'
  | 'red_heavy'
  | 'blue_slam'
  | 'red_slam'
  | 'white_flurry'
  | 'cyan_double'
  | 'wolf_claw'
  | 'wolf_roar'
  | 'cyan_jaw'
  | 'red_jaw'
  | 'spin_dome'
  | 'white_whip'
  | 'hammer_slam'
  | 'axe_chop_blue'
  | 'axe_chop_red';

export interface SlashEffect {
  x: number;
  y: number;
  facing: 1 | -1;
  isBlue: boolean;
  isSpin: boolean;
  isHammerCircle?: boolean;
  weaponKind?: ActiveWeapon;
  accentColor?: string;
  vfxStyle?: WeaponSlashStyle;
  life: number;
  maxLife: number;
  radius: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity?: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export interface SpritePopup {
  x: number;
  y: number;
  vy: number;
  spriteKey: CombatEffectSpriteKey;
  scale: number;
  life: number;
  maxLife: number;
}

export interface LightningBoltEffect {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  scale: number;
  variant?: 'cyan' | 'purple';
}

export interface GroundCrackEffect {
  x: number;
  y: number;
  scale: number;
  kind: 'crack' | 'bolt' | 'scorch';
  variant?: 0 | 1;
  life: number;
  maxLife: number;
}

export interface MagicImpactEffect {
  x: number;
  y: number;
  scale: number;
  color: 'purple' | 'red' | 'pink' | 'cyan_star' | 'white_nova';
  life: number;
  maxLife: number;
}

export interface ArcanePillarEffect {
  x: number;
  y: number;
  scale: number;
  kind: 'flame' | 'void_vortex' | 'frost_burst' | 'fire_column' | 'roar_wave';
  life: number;
  maxLife: number;
}

export interface PlayerAfterimage {
  x: number;
  y: number;
  facing: 1 | -1;
  spriteKey: NpcSpriteKey;
  targetH: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface ShieldHitEffect {
  x: number;
  y: number;
  facing: 1 | -1;
  scale: number;
  life: number;
  maxLife: number;
}

export interface MeteorDropEffect {
  x: number;
  y: number;
  startX: number;
  startY: number;
  scale: number;
  kind: 'meteor' | 'anvil' | 'boulder' | 'log_drum' | 'giant_fist' | 'giant_foot';
  life: number;
  maxLife: number;
}

export interface GroundStuckProjectile {
  x: number;
  y: number;
  facing: 1 | -1;
  kind: 'shuriken' | 'kunai' | 'arrow_red' | 'arrow_blue' | 'harpoon' | 'thrown_blade';
  weaponId?: string;
  scale: number;
  life: number;
  maxLife: number;
}

export interface RollingPropEffect {
  id: number;
  x: number;
  y: number;
  vx: number;
  kind: 'log' | 'snowball' | 'spike_roller';
  radius: number;
  damage: number;
  hitPlayer: boolean;
  hitEnemyIds: Set<number>;
  scale: number;
  life: number;
  maxLife: number;
}

export interface CorpseEffect {
  kind: 'knockback' | 'shock' | 'burn' | 'shatter';
  variant?: 0 | 1 | 2;
  x: number;
  y: number;
  vx: number;
  facing: 1 | -1;
  scale: number;
  life: number;
  maxLife: number;
}

export interface FeatherBurstEffect {
  x: number;
  y: number;
  scale: number;
  life: number;
  maxLife: number;
  withStarburst: boolean;
  flip: 1 | -1;
}

export interface RingWaveEffect {
  x: number;
  y: number;
  startRadius: number;
  endRadius: number;
  colorTint?: 'blue' | 'gold' | 'white';
  life: number;
  maxLife: number;
}

export interface EggHatchEffect {
  x: number;
  y: number;
  facing: 1 | -1;
  scale: number;
  life: number;
  maxLife: number;
}

export interface ParachuteDropEffect {
  x: number;
  y: number;
  facing: 1 | -1;
  scale: number;
  variant?: 0 | 1 | 2 | 3 | 4;
  life: number;
  maxLife: number;
}

export interface DustSplashEffect {
  x: number;
  y: number;
  scale: number;
  kind?: 'crown' | 'skid' | 'geyser';
  facing?: 1 | -1;
  life: number;
  maxLife: number;
}

export interface ExplosionEffect {
  variant: 'A' | 'B' | 'C' | 'D';
  x: number;
  y: number;
  scale: number;
  life: number;
  maxLife: number;
}

export interface RedShockwaveEffect {
  x: number;
  y: number;
  scale: number;
  life: number;
  maxLife: number;
  withBurst?: boolean;
}

export interface HealBurstEffect {
  x: number;
  y: number;
  scale: number;
  life: number;
  maxLife: number;
}

export interface HitNovaEffect {
  x: number;
  y: number;
  scale: number;
  life: number;
  maxLife: number;
  variant: 1 | 2;
  angle: number;
}

export interface ArenaUiSprites {
  labelComboCyan?: HTMLImageElement;
  comboGlowMask?: HTMLImageElement;
  comboDigits?: HTMLImageElement[];
  comboGlowDigits?: HTMLImageElement[];
  bigWhiteDigits?: HTMLImageElement[];
  shockwaveRing?: HTMLImageElement;
  goldFlare?: HTMLImageElement;
}

export interface RemotePlayerRender {
  id: string;
  slot: number;
  name: string;
  color: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  downed: boolean;
  reviveProgress: number;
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
  healAuraTimer: number;
  costumeId: CostumeDef['id'];
  weaponId: string;
  helmetId: string;
  shieldActive: boolean;
}

export interface ArenaRenderState {
  player: PlayerEntity;
  costume: CostumeDef;
  remotePlayers?: RemotePlayerRender[];
  localCoopMeta?: {
    slot: number;
    name: string;
    color: string;
    downed: boolean;
    reviveProgress: number;
  };
  enemies: EnemyEntity[];
  projectiles: ProjectileEntity[];
  tornadoes: TornadoEntity[];
  hazards: HazardZone[];
  pickups: PickupEntity[];
  slashes: SlashEffect[];
  particles: Particle[];
  texts: FloatingText[];
  spritePopups: SpritePopup[];
  lightningBolts: LightningBoltEffect[];
  corpses: CorpseEffect[];
  featherBursts: FeatherBurstEffect[];
  ringWaves?: RingWaveEffect[];
  eggHatches?: EggHatchEffect[];
  parachuteDrops?: ParachuteDropEffect[];
  dustSplashes?: DustSplashEffect[];
  explosions?: ExplosionEffect[];
  redShockwaves?: RedShockwaveEffect[];
  healBursts?: HealBurstEffect[];
  hitNovas?: HitNovaEffect[];
  groundCracks?: GroundCrackEffect[];
  magicImpacts?: MagicImpactEffect[];
  arcanePillars?: ArcanePillarEffect[];
  shieldHits?: ShieldHitEffect[];
  meteorDrops?: MeteorDropEffect[];
  stuckProjectiles?: GroundStuckProjectile[];
  rollingProps?: RollingPropEffect[];
  afterimages?: PlayerAfterimage[];
  screenShake: number;
  tintColor: string;
  skyImage: HTMLImageElement | null;
  groundImage: HTMLImageElement | null;
  goldCoinImage?: HTMLImageElement | null;
  mysteryImage?: HTMLImageElement | null;
  effectImages?: Partial<Record<CombatEffectSpriteKey, HTMLImageElement>>;
  npcSprites?: Partial<Record<NpcSpriteKey, HTMLImageElement>>;
  arsenalSprites?: Record<string, HTMLImageElement>;
  equippedWeaponId?: string;
  equippedHelmetId?: string;
  unlockedWeapons?: string[];
  uiSprites?: ArenaUiSprites;
  comboPopTimer?: number;
  time: number;
}
