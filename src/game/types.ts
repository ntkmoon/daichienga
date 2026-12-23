export type GameScreen = 'TITLE' | 'STAGE_SELECT' | 'PLAYING' | 'UPGRADES' | 'ARMORY' | 'COOP_LOBBY';

export type PlayMode = 'TOURNAMENT' | 'ENDLESS';

export type CostumeId = 'warrior' | 'cleric' | 'wind_monk' | 'ninja' | 'golden_champion';

export type SkillId = 'spin' | 'heal' | 'tornado' | 'shuriken';

export type WeaponSwapId = 'spear' | 'greatsword' | 'twinblade';

export type WeaponSkillId =
  | SkillId
  | 'dash_slash'
  | 'lightning_call'
  | 'ground_slam'
  | 'meteor_rain'
  | 'pierce_wave'
  | 'blade_fan'
  | 'war_cry'
  | 'ice_burst'
  | 'shield_guard'
  | 'fire_explosion'
  | 'swap_spear'
  | 'swap_greatsword'
  | 'swap_twinblade';

export type ActiveWeapon = 'default' | WeaponSwapId;

export type CombatEffectSpriteKey =
  | 'bomb'
  | 'cool_time'
  | 'critical'
  | 'bonus_gold'
  | 'shield'
  | 'inc_att_speed'
  | 'hp_recovery'
  | 'enemy_hp_recovery'
  | 'enemy_inc_move_speed'
  | 'enemy_power_up'
  | 'enemy_inc_att_speed'
  | 'dec_move_speed'
  | 'dec_att_speed';

export type EnemyType =
  | 'grunt'
  | 'bomber'
  | 'kamikaze'
  | 'burrower'
  | 'mage'
  | 'priest'
  | 'boss';

export type UpgradeKey = 'hp' | 'attack' | 'speed' | 'crit' | 'cooldown' | 'goldLuck';

export type MysteryEffectType =
  | 'heal'
  | 'frenzy'
  | 'shield'
  | 'double_dmg'
  | 'gold_rush'
  | 'cooldown_reset'
  | 'reverse_controls'
  | 'slow'
  | 'stink_bomb'
  | 'combo_drain';

export interface CostumeDef {
  id: CostumeId;
  name: string;
  subtitle: string;
  description: string;
  cost: number;
  skillId: SkillId;
  hpBonusPct: number;
  atkBonusPct: number;
  armorPct: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
}

export interface SkillDef {
  id: SkillId;
  name: string;
  description: string;
  cooldownSec: number;
  color: string;
  hotkeyHint: string;
}

export interface WeaponSkillDef {
  id: WeaponSkillId;
  name: string;
  shortName: string;
  description: string;
  cooldownSec: number;
  color: string;
  iconUrl: string;
  btnBgUrl: string;
  isSwap?: boolean;
  swapTarget?: WeaponSwapId;
}

export interface WeaponSwapDef {
  id: WeaponSwapId;
  name: string;
  shortName: string;
  description: string;
  durationSec: number;
  cooldownSec: number;
  reach: number;
  yRange: number;
  damageMult: number;
  speedMult: number; // <1 faster swing, >1 heavier swing
  critBonus: number;
  knockback: number;
  hitsPerSwing: 1 | 2;
  color: string;
  hotkeyHint: string;
}

export interface UpgradeDef {
  key: UpgradeKey;
  name: string;
  description: string;
  maxLevel: number;
  baseCost: number;
  costGrowth: number;
  formatValue: (level: number) => string;
}

export interface StageChapter {
  index: number;
  name: string;
  theme: 'colosseum' | 'dojo';
  tint: string;
  startStage: number;
  endStage: number;
}

export interface StageConfig {
  stage: number;
  chapter: StageChapter;
  isBossStage: boolean;
  totalEnemies: number;
  maxConcurrent: number;
  spawnInterval: number;
  enemyHpScale: number;
  enemyDmgScale: number;
  goldRewardBase: number;
  availableTypes: EnemyType[];
}

export type ArsenalWeaponCategory =
  | 'sword'
  | 'spear'
  | 'axe'
  | 'hammer'
  | 'dagger';

export type ArsenalRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface WeaponShaftSpec {
  midUrl: string;
  endUrl: string;
  sockX: number; // 0..1 horizontal attach point on head sprite
  sockY: number; // 0..1 vertical attach point on head sprite
  midMinX: number; // px from left edge of mid sprite to painted start
  midMidY: number; // px vertical center of painted mid shaft bar
  midSeamR: number; // px horizontal seam coordinate at right diagonal cut of mid
  endSeamL: number; // px horizontal seam coordinate at left diagonal cut of end
  endMaxX: number; // px rightmost painted coordinate of end sprite
  endMidY: number; // px vertical center of painted end shaft bar
  grip: number; // 0..1 along combined shaft (0=head socket, 1=pommel end) where the hand grips
  /** Horizontal stretch multiplier for mid+end shaft segments (elongates short spear shafts cleanly). */
  shaftLenScale?: number;
  /** Normalized head target height so every spear family shares crisp, uniform shaft thickness. */
  normalizedTargetH?: number;
}

export interface ArsenalWeaponDef {
  id: string;
  name: string;
  category: ArsenalWeaponCategory;
  rarity: ArsenalRarity;
  spriteUrl: string;
  isHeadOnly?: boolean; // true for axes, hammers, spearheads composed with companion shaft sprites
  shaftSpec?: WeaponShaftSpec;
  shaftColor?: string;
  shaftTrimColor?: string;
  shaftLength?: number;
  headOffsetYRatio?: number; // 0..1 vertical socket position for isHeadOnly sprites (default 0.5)
  targetHeight: number;
  gripOffsetRatio?: number; // 0..1 from left edge (tip) toward right edge (pommel)
  cost: number;
  atkBonus: number;
  critBonusPct: number;
  speedBonusPct: number;
  reachBonus: number;
  knockbackMult: number;
  accentColor: string;
  description: string;
}

export type ArsenalHelmetCategory = 'light' | 'knight' | 'heavy' | 'boss';

export interface ArsenalHelmetDef {
  id: string;
  name: string;
  helmetKey: string;
  spriteUrl: string;
  category: ArsenalHelmetCategory;
  rarity: ArsenalRarity;
  targetH: number;
  offsetY: number;
  offsetX?: number;
  rotOffset?: number;
  flipX?: boolean;
  cost: number;
  hpBonus: number;
  armorPct: number;
  blockChancePct: number;
  speedBonusPct: number;
  accentColor: string;
  description: string;
}

export interface PlayerSaveData {
  gold: number;
  highestUnlockedStage: number; // 1..128
  clearedStages: number[];
  upgrades: Record<UpgradeKey, number>;
  unlockedCostumes: CostumeId[];
  equippedCostume: CostumeId;
  unlockedWeapons: string[];
  equippedWeaponId: string;
  unlockedHelmets: string[];
  equippedHelmetId: string;
  secondarySkill: SkillId;
  bestCombo: number;
  endlessBestKills: number;
  endlessBestWave: number;
  muted: boolean;
}

export interface ActiveBuff {
  type: MysteryEffectType;
  label: string;
  isNegative: boolean;
  remaining: number;
  duration: number;
}

export interface MatchSummary {
  victory: boolean;
  mode: PlayMode;
  stage: number;
  kills: number;
  maxCombo: number;
  blueStrikes: number;
  goldEarned: number;
  firstClearBonus: number;
  durationSec: number;
  endlessWave: number;
}
