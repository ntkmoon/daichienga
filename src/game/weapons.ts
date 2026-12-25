import { NpcSpriteKey } from './constants';
import {
  ArsenalRarity,
  ArsenalWeaponCategory,
  ArsenalWeaponDef,
  EnemyType,
  WeaponShaftSpec,
  WeaponSwapId,
} from './types';
import { WeaponSlashStyle } from './engineTypes';

export const WEAPON_CATEGORY_LABELS: Record<ArsenalWeaponCategory | 'all', string> = {
  all: 'Tất cả',
  sword: 'Kiếm',
  spear: 'Thương',
  axe: 'Rìu',
  hammer: 'Búa',
  dagger: 'Đao',
};

export type WeaponAttackShape = 'arc' | 'thrust' | 'chop' | 'circle' | 'ranged';

export interface WeaponArchetypeProfile {
  category: ArsenalWeaponCategory;
  label: string;
  /** Multiplier on base attack lock duration (< 1 = faster, > 1 = slower) */
  speedLockMult: number;
  /** Minimum attack lock floor (seconds) so archetypes remain distinct at Legendary tier */
  minAttackLockSec: number;
  /** Multiplier on player attack damage per hit */
  damageMult: number;
  /** Multiplier on weapon reachBonus when computing effective reach */
  reachMult: number;
  /** Base reach (px) before reachBonus & blue strike bonus */
  baseReach: number;
  /** Vertical lane hit tolerance (px) */
  yRange: number;
  /** Multiplier on knockback impulse */
  knockbackMult: number;
  /** Hitbox shape & attack behavior */
  shape: WeaponAttackShape;
  /** Compact plain-Vietnamese trait summary shown in the Armory */
  traitShort: string;
}

export const WEAPON_ARCHETYPE_PROFILES: Record<ArsenalWeaponCategory, WeaponArchetypeProfile> = {
  sword: {
    category: 'sword',
    label: 'Kiếm',
    speedLockMult: 1.0,
    minAttackLockSec: 0.34,
    damageMult: 1.0,
    reachMult: 1.0,
    baseReach: 84,
    yRange: 50,
    knockbackMult: 1.0,
    shape: 'arc',
    traitShort: 'Tốc vừa · ST vừa · Cung vừa',
  },
  spear: {
    category: 'spear',
    label: 'Thương',
    speedLockMult: 0.68,
    minAttackLockSec: 0.24,
    damageMult: 0.76,
    reachMult: 1.48,
    baseReach: 102,
    yRange: 40,
    knockbackMult: 0.85,
    shape: 'thrust',
    traitShort: 'Tốc cao · ST nhỏ · Đâm xa xuyên hàng',
  },
  axe: {
    category: 'axe',
    label: 'Rìu',
    speedLockMult: 1.26,
    minAttackLockSec: 0.48,
    damageMult: 1.38,
    reachMult: 0.78,
    baseReach: 64,
    yRange: 52,
    knockbackMult: 1.28,
    shape: 'chop',
    traitShort: 'Tốc chậm · ST cao · Bổ gần lực mạnh',
  },
  hammer: {
    category: 'hammer',
    label: 'Búa',
    speedLockMult: 1.52,
    minAttackLockSec: 0.62,
    damageMult: 1.42,
    reachMult: 0.85,
    baseReach: 72,
    yRange: 58,
    knockbackMult: 0,
    shape: 'circle',
    traitShort: 'Rất chậm · ST cao · Đập tròn 360° (không đẩy lùi)',
  },
  dagger: {
    category: 'dagger',
    label: 'Đao',
    speedLockMult: 0.98,
    minAttackLockSec: 0.34,
    damageMult: 0.76,
    reachMult: 1.0,
    baseReach: 420,
    yRange: 46,
    knockbackMult: 0.78,
    shape: 'ranged',
    traitShort: 'Tốc vừa · ST nhỏ · Phóng xa xuyên quái',
  },
};

export function resolveEffectiveWeaponCategory(
  weapon: ArsenalWeaponDef,
  activeSwap: 'default' | WeaponSwapId
): ArsenalWeaponCategory {
  if (activeSwap === 'spear') return 'spear';
  if (activeSwap === 'twinblade') return 'dagger';
  if (activeSwap === 'greatsword') return 'axe';
  return weapon.category;
}

export const WEAPON_RARITY_META: Record<
  ArsenalRarity,
  { label: string; border: string; badgeBg: string; text: string; glow: string }
> = {
  common: {
    label: 'Cơ bản',
    border: 'border-slate-600/80',
    badgeBg: 'bg-slate-700/80 text-slate-200',
    text: 'text-slate-300',
    glow: 'shadow-none',
  },
  rare: {
    label: 'Hiếm',
    border: 'border-sky-500/80',
    badgeBg: 'bg-sky-500/20 text-sky-300 border border-sky-400/50',
    text: 'text-sky-300',
    glow: 'shadow-[0_0_16px_rgba(56,189,248,0.18)]',
  },
  epic: {
    label: 'Sử thi',
    border: 'border-purple-500/80',
    badgeBg: 'bg-purple-500/20 text-purple-300 border border-purple-400/50',
    text: 'text-purple-300',
    glow: 'shadow-[0_0_18px_rgba(192,132,252,0.22)]',
  },
  legendary: {
    label: 'Huyền thoại',
    border: 'border-amber-400/90',
    badgeBg: 'bg-amber-500/20 text-amber-300 border border-amber-400/60',
    text: 'text-amber-300',
    glow: 'shadow-[0_0_22px_rgba(250,204,21,0.28)]',
  },
};

export const WEAPON_RARITY_SCALING: Record<
  ArsenalRarity,
  { costMult: number; atkMult: number; critMult: number; reachMult: number; kbMult: number; speedBonusAdd: number }
> = {
  common: { costMult: 1.0, atkMult: 1.0, critMult: 1.0, reachMult: 1.0, kbMult: 1.0, speedBonusAdd: 0 },
  rare: { costMult: 6.0, atkMult: 2.4, critMult: 1.45, reachMult: 1.18, kbMult: 1.1, speedBonusAdd: 4 },
  epic: { costMult: 42.0, atkMult: 8.8, critMult: 2.1, reachMult: 1.34, kbMult: 1.2, speedBonusAdd: 9 },
  legendary: { costMult: 170.0, atkMult: 27.0, critMult: 2.6, reachMult: 1.48, kbMult: 1.32, speedBonusAdd: 16 },
};

function roundPrice(raw: number): number {
  if (raw <= 0) return 0;
  if (raw >= 1000000) return Math.round(raw / 5000) * 5000;
  if (raw >= 100000) return Math.round(raw / 1000) * 1000;
  if (raw >= 10000) return Math.round(raw / 100) * 100;
  if (raw >= 1000) return Math.round(raw / 50) * 50;
  return Math.round(raw / 10) * 10;
}

const RAW_ARSENAL_WEAPONS: ArsenalWeaponDef[] = [
  // ==================== SWORDS (KIẾM) ====================
  {
    id: 'iron_dagger',
    name: 'Kiếm Ngắn Sắt',
    category: 'sword',
    rarity: 'common',
    spriteUrl: '/assets/aistudio/npc_987_de45f4d8.png',
    targetHeight: 15,
    gripOffsetRatio: 0.78,
    cost: 0,
    atkBonus: 0,
    critBonusPct: 0,
    speedBonusPct: 0,
    reachBonus: 0,
    knockbackMult: 1,
    accentColor: '#94A3B8',
    description: 'Vũ khí khởi đầu cân bằng, dễ sử dụng cho tân binh võ đài.',
  },
  {
    id: 'curved_scimitar',
    name: 'Đao Cong Du Mục',
    category: 'sword',
    rarity: 'common',
    spriteUrl: '/assets/aistudio/npc_989_7b48456c.png',
    targetHeight: 16,
    gripOffsetRatio: 0.78,
    cost: 220,
    atkBonus: 6,
    critBonusPct: 3,
    speedBonusPct: 2,
    reachBonus: 4,
    knockbackMult: 1.05,
    accentColor: '#CBD5E1',
    description: 'Lưỡi cong sắc bén giúp vung kiếm mượt và dễ chí mạng hơn.',
  },
  {
    id: 'iron_broadsword',
    name: 'Trường Kiếm Thép',
    category: 'sword',
    rarity: 'common',
    spriteUrl: '/assets/aistudio/npc_991_d918b783.png',
    targetHeight: 15,
    gripOffsetRatio: 0.8,
    cost: 360,
    atkBonus: 10,
    critBonusPct: 2,
    speedBonusPct: 0,
    reachBonus: 8,
    knockbackMult: 1.12,
    accentColor: '#60A5FA',
    description: 'Kiếm chuẩn quân đội với độ bền và tầm chém ổn định.',
  },
  {
    id: 'katana_steel',
    name: 'Katana Bạch Thiết',
    category: 'sword',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1005_3e7bbd14.png',
    targetHeight: 14,
    gripOffsetRatio: 0.8,
    cost: 780,
    atkBonus: 18,
    critBonusPct: 7,
    speedBonusPct: 5,
    reachBonus: 12,
    knockbackMult: 1.08,
    accentColor: '#F87171',
    description: 'Thanh katana nhẹ và sắc, cực hợp với lối đánh nhanh tích Combo.',
  },
  {
    id: 'sapphire_claymore',
    name: 'Lam Bảo Thánh Kiếm',
    category: 'sword',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1009_d5f2efe8.png',
    targetHeight: 17,
    gripOffsetRatio: 0.79,
    cost: 1250,
    atkBonus: 26,
    critBonusPct: 5,
    speedBonusPct: 3,
    reachBonus: 14,
    knockbackMult: 1.18,
    accentColor: '#38BDF8',
    description: 'Gắn đá lam ngọc gia tăng sức mạnh và uy lực đòn Tích Lực Xanh.',
  },
  {
    id: 'crimson_rune_sword',
    name: 'Huyết Văn Kiếm',
    category: 'sword',
    rarity: 'epic',
    spriteUrl: '/assets/aistudio/npc_1023_6a48a10d.png',
    targetHeight: 16,
    gripOffsetRatio: 0.8,
    cost: 2400,
    atkBonus: 38,
    critBonusPct: 9,
    speedBonusPct: 4,
    reachBonus: 15,
    knockbackMult: 1.22,
    accentColor: '#EF4444',
    description: 'Lưỡi đỏ rực khắc cổ văn giúp mỗi cú chém gây áp lực cực lớn.',
  },
  {
    id: 'frost_wave_blade',
    name: 'Băng Lãng Chi Kiếm',
    category: 'sword',
    rarity: 'epic',
    spriteUrl: '/assets/aistudio/npc_1025_80cb39d7.png',
    targetHeight: 16,
    gripOffsetRatio: 0.79,
    cost: 3200,
    atkBonus: 46,
    critBonusPct: 10,
    speedBonusPct: 5,
    reachBonus: 16,
    knockbackMult: 1.25,
    accentColor: '#22D3EE',
    description: 'Lưỡi sóng xanh viền vàng cắt gió sắc lẹm qua mọi lớp giáp.',
  },
  {
    id: 'iron_dagger_dao',
    name: 'Đao Sắt Cong Nhẹ',
    category: 'sword',
    rarity: 'common',
    spriteUrl: '/assets/aistudio/npc_985_c81fd1e5.png',
    targetHeight: 15,
    gripOffsetRatio: 0.78,
    cost: 160,
    atkBonus: 4,
    critBonusPct: 2,
    speedBonusPct: 2,
    reachBonus: 2,
    knockbackMult: 1.02,
    accentColor: '#CBD5E1',
    description: 'Lưỡi đao cong đơn giản, nhẹ tay cho những màn đầu.',
  },
  {
    id: 'steel_rapier',
    name: 'Kiếm Liễu Bạc',
    category: 'sword',
    rarity: 'common',
    spriteUrl: '/assets/aistudio/npc_993_54676195.png',
    targetHeight: 14,
    gripOffsetRatio: 0.8,
    cost: 310,
    atkBonus: 8,
    critBonusPct: 6,
    speedBonusPct: 4,
    reachBonus: 10,
    knockbackMult: 0.98,
    accentColor: '#E2E8F0',
    description: 'Thân kiếm mảnh dài, dễ ra đòn chí mạng liên tiếp.',
  },
  {
    id: 'silver_cross_dagger',
    name: 'Đoản Kiếm Thập Tự',
    category: 'sword',
    rarity: 'common',
    spriteUrl: '/assets/aistudio/npc_995_213c1463.png',
    targetHeight: 15,
    gripOffsetRatio: 0.79,
    cost: 420,
    atkBonus: 11,
    critBonusPct: 4,
    speedBonusPct: 3,
    reachBonus: 6,
    knockbackMult: 1.06,
    accentColor: '#93C5FD',
    description: 'Gác kiếm cân xứng giúp chém chắc tay và chuẩn xác.',
  },
  {
    id: 'silver_longsword',
    name: 'Trường Kiếm Hiệp Sĩ',
    category: 'sword',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_999_1cc065de.png',
    targetHeight: 15,
    gripOffsetRatio: 0.8,
    cost: 680,
    atkBonus: 16,
    critBonusPct: 4,
    speedBonusPct: 2,
    reachBonus: 12,
    knockbackMult: 1.15,
    accentColor: '#CBD5E1',
    description: 'Thanh kiếm hiệp sĩ chuẩn mực, cân bằng cả công lẫn tầm.',
  },
  {
    id: 'emerald_scimitar',
    name: 'Lục Ngọc Đoản Đao',
    category: 'sword',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1007_4b4e0564.png',
    targetHeight: 16,
    gripOffsetRatio: 0.78,
    cost: 980,
    atkBonus: 21,
    critBonusPct: 8,
    speedBonusPct: 5,
    reachBonus: 10,
    knockbackMult: 1.1,
    accentColor: '#34D399',
    description: 'Cán nạm ngọc lục bảo giúp vung đao nhanh và sắc hơn.',
  },
  {
    id: 'cobalt_gem_blade',
    name: 'Thanh Lam Kiếm',
    category: 'sword',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1011_659a60bb.png',
    targetHeight: 16,
    gripOffsetRatio: 0.79,
    cost: 1120,
    atkBonus: 23,
    critBonusPct: 5,
    speedBonusPct: 3,
    reachBonus: 12,
    knockbackMult: 1.16,
    accentColor: '#60A5FA',
    description: 'Lưỡi kiếm xanh thép sáng loáng với sức phá ổn định.',
  },
  {
    id: 'nomad_saber',
    name: 'Loan Đao Hoàng Kim',
    category: 'sword',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1017_66607ea3.png',
    targetHeight: 16,
    gripOffsetRatio: 0.78,
    cost: 1450,
    atkBonus: 29,
    critBonusPct: 7,
    speedBonusPct: 4,
    reachBonus: 12,
    knockbackMult: 1.18,
    accentColor: '#FBBF24',
    description: 'Lưỡi cong sáng bóng bọc chuôi vàng chuyên trị đám đông.',
  },
  {
    id: 'crimson_rapier',
    name: 'Huyết Hồng Liễu Kiếm',
    category: 'sword',
    rarity: 'epic',
    spriteUrl: '/assets/aistudio/npc_1019_42581c1e.png',
    targetHeight: 14,
    gripOffsetRatio: 0.8,
    cost: 2100,
    atkBonus: 34,
    critBonusPct: 12,
    speedBonusPct: 6,
    reachBonus: 15,
    knockbackMult: 1.12,
    accentColor: '#F43F5E',
    description: 'Kiếm liễu đỏ thẫm xuyên thủng phòng thủ với tỷ lệ chí mạng cao.',
  },
  {
    id: 'sawback_iron_sword',
    name: 'Kiếm Răng Cưa Bạc',
    category: 'sword',
    rarity: 'epic',
    spriteUrl: '/assets/aistudio/npc_1021_6eb50512.png',
    targetHeight: 15,
    gripOffsetRatio: 0.8,
    cost: 2650,
    atkBonus: 41,
    critBonusPct: 8,
    speedBonusPct: 3,
    reachBonus: 15,
    knockbackMult: 1.24,
    accentColor: '#E2E8F0',
    description: 'Sống kiếm có răng cưa xé rách giáp kẻ địch tinh anh.',
  },
  {
    id: 'gold_sky_sword',
    name: 'Thiên Lam Bảo Kiếm',
    category: 'sword',
    rarity: 'epic',
    spriteUrl: '/assets/aistudio/npc_1027_4a0772ff.png',
    targetHeight: 16,
    gripOffsetRatio: 0.8,
    cost: 3050,
    atkBonus: 45,
    critBonusPct: 9,
    speedBonusPct: 4,
    reachBonus: 16,
    knockbackMult: 1.22,
    accentColor: '#38BDF8',
    description: 'Chuôi vàng cánh chim kết hợp lưỡi kiếm màu trời xanh biếc.',
  },
  {
    id: 'sun_bone_sword',
    name: 'Cốt Kiếm Hoàng Kim',
    category: 'sword',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1144_7e216143.png',
    targetHeight: 16,
    gripOffsetRatio: 0.8,
    cost: 1620,
    atkBonus: 31,
    critBonusPct: 6,
    speedBonusPct: 3,
    reachBonus: 13,
    knockbackMult: 1.2,
    accentColor: '#F59E0B',
    description: 'Thanh kiếm cổ rèn từ xương thú và vàng ròng sa mạc.',
  },
  {
    id: 'frost_leaf_blade',
    name: 'Lá Liễu Băng Phong',
    category: 'sword',
    rarity: 'epic',
    spriteUrl: '/assets/aistudio/npc_1152_db467988.png',
    targetHeight: 16,
    gripOffsetRatio: 0.79,
    cost: 3350,
    atkBonus: 48,
    critBonusPct: 11,
    speedBonusPct: 5,
    reachBonus: 16,
    knockbackMult: 1.25,
    accentColor: '#67E8F9',
    description: 'Lưỡi kiếm hình lá tỏa hàn khí băng giá sắc lạnh.',
  },
  {
    id: 'winged_azure_sword',
    name: 'Thiên Kiếm Cánh Xanh',
    category: 'sword',
    rarity: 'legendary',
    spriteUrl: '/assets/aistudio/npc_1154_4e16f6dd.png',
    targetHeight: 19,
    gripOffsetRatio: 0.79,
    cost: 6800,
    atkBonus: 72,
    critBonusPct: 14,
    speedBonusPct: 8,
    reachBonus: 20,
    knockbackMult: 1.32,
    accentColor: '#38BDF8',
    description: 'Thanh thánh kiếm có cánh huyền thoại của nhà vô địch bầu trời.',
  },
  {
    id: 'silver_shortsword',
    name: 'Đoản Kiếm Bạc',
    category: 'sword',
    rarity: 'common',
    spriteUrl: '/assets/aistudio/npc_1148_9341c621.png',
    targetHeight: 15,
    gripOffsetRatio: 0.78,
    cost: 280,
    atkBonus: 7,
    critBonusPct: 4,
    speedBonusPct: 4,
    reachBonus: 5,
    knockbackMult: 1.03,
    accentColor: '#CBD5E1',
    description: 'Đoản kiếm thép sáng gọn nhẹ, ra đòn nhanh và chính xác.',
  },

  // ==================== GREATSWORDS (ĐẠI KIẾM) ====================
  {
    id: 'golden_cleaver',
    name: 'Trọng Kiếm Vàng',
    category: 'sword',
    rarity: 'common',
    spriteUrl: '/assets/aistudio/npc_1001_ad50ca32.png',
    targetHeight: 18,
    gripOffsetRatio: 0.8,
    cost: 480,
    atkBonus: 16,
    critBonusPct: 2,
    speedBonusPct: -2,
    reachBonus: 14,
    knockbackMult: 1.32,
    accentColor: '#FBBF24',
    description: 'Lưỡi bản to đè nặng kẻ địch, đẩy lùi rất tốt khi bị vây.',
  },
  {
    id: 'red_executioner',
    name: 'Đại Đao Huyết Ngục',
    category: 'sword',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1031_5196ab4f.png',
    targetHeight: 18,
    gripOffsetRatio: 0.8,
    cost: 1550,
    atkBonus: 36,
    critBonusPct: 5,
    speedBonusPct: -2,
    reachBonus: 20,
    knockbackMult: 1.45,
    accentColor: '#EF4444',
    description: 'Đại đao đồ sộ chém văng cả tốp gà lính chỉ trong một nhát.',
  },
  {
    id: 'sawtooth_demon',
    name: 'Cự Kiếm Răng Quỷ',
    category: 'sword',
    rarity: 'epic',
    spriteUrl: '/assets/aistudio/npc_1035_f43e41cb.png',
    targetHeight: 18,
    gripOffsetRatio: 0.81,
    cost: 3400,
    atkBonus: 58,
    critBonusPct: 8,
    speedBonusPct: -2,
    reachBonus: 24,
    knockbackMult: 1.55,
    accentColor: '#DC2626',
    description: 'Lưỡi răng cưa xé giáp hắc ám, chuyên trị Thủ Lĩnh Võ Đài.',
  },
  {
    id: 'golden_wing_blade',
    name: 'Kim Dực Lôi Kiếm',
    category: 'sword',
    rarity: 'epic',
    spriteUrl: '/assets/aistudio/npc_1029_198ff0d3.png',
    targetHeight: 18,
    gripOffsetRatio: 0.79,
    cost: 4100,
    atkBonus: 62,
    critBonusPct: 11,
    speedBonusPct: 1,
    reachBonus: 22,
    knockbackMult: 1.45,
    accentColor: '#FACC15',
    description: 'Thanh đại kiếm phát sáng lam vàng hội tụ sức mạnh sấm sét.',
  },
  {
    id: 'wavy_broadsword',
    name: 'Trọng Kiếm Sóng Bạc',
    category: 'sword',
    rarity: 'common',
    spriteUrl: '/assets/aistudio/npc_1003_c513d94e.png',
    targetHeight: 18,
    gripOffsetRatio: 0.8,
    cost: 620,
    atkBonus: 19,
    critBonusPct: 3,
    speedBonusPct: -1,
    reachBonus: 15,
    knockbackMult: 1.34,
    accentColor: '#FDE047',
    description: 'Bản kiếm lượn sóng chuôi vàng nặng trịch và đầy uy lực.',
  },
  {
    id: 'crimson_cleaver_blade',
    name: 'Đại Kiếm Huyết Sát',
    category: 'sword',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1124_132a19b6.png',
    targetHeight: 17,
    gripOffsetRatio: 0.8,
    cost: 1320,
    atkBonus: 32,
    critBonusPct: 5,
    speedBonusPct: -1,
    reachBonus: 18,
    knockbackMult: 1.4,
    accentColor: '#F87171',
    description: 'Lưỡi đỏ gọn sắc bổ ngang mạnh mẽ, đẩy lùi tốt.',
  },
  {
    id: 'crimson_notch_greatsword',
    name: 'Hồng Liên Trọng Đao',
    category: 'sword',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1126_a65faaf2.png',
    targetHeight: 17,
    gripOffsetRatio: 0.8,
    cost: 1780,
    atkBonus: 39,
    critBonusPct: 6,
    speedBonusPct: -2,
    reachBonus: 21,
    knockbackMult: 1.48,
    accentColor: '#FB7185',
    description: 'Đầu đao vát nhọn gây áp lực đẩy lùi cực mạnh.',
  },
  {
    id: 'void_magenta_blade',
    name: 'Tử Ma Đại Kiếm',
    category: 'sword',
    rarity: 'epic',
    spriteUrl: '/assets/aistudio/npc_1130_411e14ec.png',
    targetHeight: 19,
    gripOffsetRatio: 0.8,
    cost: 3750,
    atkBonus: 60,
    critBonusPct: 9,
    speedBonusPct: -1,
    reachBonus: 24,
    knockbackMult: 1.56,
    accentColor: '#E879F9',
    description: 'Ánh tím ma mị bùng nổ năng lượng mỗi cú bổ xuống.',
  },
  {
    id: 'ruby_demon_blade',
    name: 'Huyết Ngọc Ma Kiếm',
    category: 'sword',
    rarity: 'epic',
    spriteUrl: '/assets/aistudio/npc_1132_38420986.png',
    targetHeight: 19,
    gripOffsetRatio: 0.8,
    cost: 4350,
    atkBonus: 66,
    critBonusPct: 10,
    speedBonusPct: -1,
    reachBonus: 25,
    knockbackMult: 1.6,
    accentColor: '#F43F5E',
    description: 'Lõi đá hồng ngọc khuếch đại uy lực chém quét diện rộng.',
  },
  {
    id: 'gold_claw_greatsword',
    name: 'Kim Long Trảo Kiếm',
    category: 'sword',
    rarity: 'epic',
    spriteUrl: '/assets/aistudio/npc_1146_a6364e2e.png',
    targetHeight: 18,
    gripOffsetRatio: 0.8,
    cost: 3250,
    atkBonus: 54,
    critBonusPct: 10,
    speedBonusPct: 1,
    reachBonus: 21,
    knockbackMult: 1.46,
    accentColor: '#FACC15',
    description: 'Thiết kế móng vuốt vàng độc đáo, chém xuyên giáp nhanh.',
  },
  {
    id: 'lava_trident_blade',
    name: 'Đại Kiếm Dung Nham',
    category: 'sword',
    rarity: 'legendary',
    spriteUrl: '/assets/aistudio/npc_1134_3d7aec56.png',
    targetHeight: 20,
    gripOffsetRatio: 0.8,
    cost: 7600,
    atkBonus: 88,
    critBonusPct: 12,
    speedBonusPct: 0,
    reachBonus: 26,
    knockbackMult: 1.65,
    accentColor: '#F97316',
    description: 'Vũ khí tối thượng rèn từ lõi núi lửa, uy lực quét sạch màn đấu.',
  },
  {
    id: 'venom_bone_club',
    name: 'Đại Chùy Xương Lục',
    category: 'sword',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1141_da7f78cf.png',
    targetHeight: 17,
    gripOffsetRatio: 0.8,
    cost: 1580,
    atkBonus: 34,
    critBonusPct: 5,
    speedBonusPct: -1,
    reachBonus: 18,
    knockbackMult: 1.48,
    accentColor: '#86EFAC',
    description: 'Trọng chùy xương cổ nhuốm độc lục, hất văng đối thủ đầy uy lực.',
  },
  {
    id: 'purple_sawtooth_blade',
    name: 'Đại Kiếm Răng Cưa Tím',
    category: 'sword',
    rarity: 'epic',
    spriteUrl: '/assets/aistudio/npc_1127_58855399.png',
    targetHeight: 19,
    gripOffsetRatio: 0.79,
    cost: 4100,
    atkBonus: 56,
    critBonusPct: 11,
    speedBonusPct: 0,
    reachBonus: 22,
    knockbackMult: 1.54,
    accentColor: '#E879F9',
    description: 'Đại kiếm răng cưa sắc lẹm ánh tím xé toạc mọi hàng phòng ngự.',
  },

  // ==================== SPEARS (THƯƠNG) ====================
  {
    id: 'bamboo_spear',
    name: 'Mộc Thương Tân Binh',
    category: 'spear',
    rarity: 'common',
    spriteUrl: '/assets/aistudio/npc_1087_b783709e.png',
    isHeadOnly: true,
    shaftColor: '#92400E',
    shaftTrimColor: '#DC2626',
    shaftLength: 36,
    targetHeight: 13,
    cost: 300,
    atkBonus: 9,
    critBonusPct: 5,
    speedBonusPct: 2,
    reachBonus: 24,
    knockbackMult: 1.15,
    accentColor: '#F87171',
    description: 'Cây thương cán gỗ nhẹ nhàng với tầm chọc vượt trội kiếm thường.',
  },
  {
    id: 'iron_trident',
    name: 'Đinh Ba Hải Tặc',
    category: 'spear',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1102_4b6ddfd8.png',
    isHeadOnly: true,
    shaftColor: '#334155',
    shaftTrimColor: '#94A3B8',
    shaftLength: 38,
    targetHeight: 16,
    cost: 1150,
    atkBonus: 24,
    critBonusPct: 9,
    speedBonusPct: 2,
    reachBonus: 30,
    knockbackMult: 1.24,
    accentColor: '#60A5FA',
    description: 'Ba mũi thép nhọn xuyên thủng nhiều mục tiêu trên cùng một đường thẳng.',
  },
  {
    id: 'gold_halberd',
    name: 'Hoàng Kim Kích',
    category: 'spear',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1108_cddc9058.png',
    isHeadOnly: true,
    shaftColor: '#78350F',
    shaftTrimColor: '#FBBF24',
    shaftLength: 40,
    targetHeight: 17,
    cost: 1850,
    atkBonus: 34,
    critBonusPct: 8,
    speedBonusPct: 1,
    reachBonus: 32,
    knockbackMult: 1.32,
    accentColor: '#FBBF24',
    description: 'Vừa đâm xa vừa bổ ngang mạnh mẽ như tướng quân thực thụ.',
  },
  {
    id: 'cyan_dragon_glaive',
    name: 'Thanh Long Yển Nguyệt',
    category: 'spear',
    rarity: 'epic',
    spriteUrl: '/assets/aistudio/npc_1114_0f9cdc91.png',
    isHeadOnly: true,
    shaftColor: '#1E293B',
    shaftTrimColor: '#38BDF8',
    shaftLength: 42,
    headOffsetYRatio: 0.6,
    targetHeight: 19,
    cost: 3600,
    atkBonus: 54,
    critBonusPct: 12,
    speedBonusPct: 3,
    reachBonus: 36,
    knockbackMult: 1.38,
    accentColor: '#38BDF8',
    description: 'Đao rồng băng phát khí thế lạnh giá, tầm quét xa áp đảo.',
  },
  {
    id: 'barbed_iron_spear',
    name: 'Thiết Thương Mũi Ngạnh',
    category: 'spear',
    rarity: 'common',
    spriteUrl: '/assets/aistudio/npc_1093_d79150f6.png',
    isHeadOnly: true,
    shaftColor: '#78350F',
    shaftTrimColor: '#EF4444',
    shaftLength: 37,
    targetHeight: 14,
    cost: 560,
    atkBonus: 14,
    critBonusPct: 6,
    speedBonusPct: 2,
    reachBonus: 26,
    knockbackMult: 1.18,
    accentColor: '#F87171',
    description: 'Mũi thương có ngạnh giữ sát thương chuẩn khi đâm xuyên.',
  },
  {
    id: 'ruby_tip_spear',
    name: 'Hồng Ngọc Trường Thương',
    category: 'spear',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1096_cfa33f77.png',
    isHeadOnly: true,
    shaftColor: '#92400E',
    shaftTrimColor: '#F43F5E',
    shaftLength: 34,
    targetHeight: 12,
    cost: 1020,
    atkBonus: 22,
    critBonusPct: 8,
    speedBonusPct: 3,
    reachBonus: 28,
    knockbackMult: 1.22,
    accentColor: '#FB7185',
    description: 'Đầu thương khảm ruby giúp đâm nhanh và sắc bén.',
  },
  {
    id: 'silver_dragon_spear',
    name: 'Bạch Long Thương',
    category: 'spear',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1099_a420e2ff.png',
    isHeadOnly: true,
    shaftColor: '#334155',
    shaftTrimColor: '#E2E8F0',
    shaftLength: 40,
    targetHeight: 15,
    cost: 1540,
    atkBonus: 30,
    critBonusPct: 10,
    speedBonusPct: 3,
    reachBonus: 31,
    knockbackMult: 1.28,
    accentColor: '#E2E8F0',
    description: 'Mũi thương thép nhiều tầng xé gió đâm thẳng mục tiêu.',
  },
  {
    id: 'golden_joust_lance',
    name: 'Kim Kỵ Thương',
    category: 'spear',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1105_608a0e52.png',
    isHeadOnly: true,
    shaftColor: '#1E293B',
    shaftTrimColor: '#FACC15',
    shaftLength: 41,
    targetHeight: 17,
    cost: 1960,
    atkBonus: 36,
    critBonusPct: 9,
    speedBonusPct: 1,
    reachBonus: 33,
    knockbackMult: 1.4,
    accentColor: '#FACC15',
    description: 'Ngọn thương kỵ sĩ mũi vàng cực mạnh về lực đẩy lùi.',
  },
  {
    id: 'flame_dragon_glaive',
    name: 'Hỏa Long Yển Nguyệt',
    category: 'spear',
    rarity: 'epic',
    spriteUrl: '/assets/aistudio/npc_1117_0b577215.png',
    isHeadOnly: true,
    shaftColor: '#1C1917',
    shaftTrimColor: '#F97316',
    shaftLength: 42,
    targetHeight: 18,
    cost: 3900,
    atkBonus: 58,
    critBonusPct: 13,
    speedBonusPct: 3,
    reachBonus: 36,
    knockbackMult: 1.42,
    accentColor: '#F97316',
    description: 'Lưỡi đao rồng lửa cuộn trào, quét sạch cả tốp gà lính.',
  },
  {
    id: 'golden_eagle_spear',
    name: 'Hoàng Ưng Trường Thương',
    category: 'spear',
    rarity: 'epic',
    spriteUrl: '/assets/aistudio/npc_1184_5e7be8d8.png',
    isHeadOnly: true,
    shaftColor: '#92400E',
    shaftTrimColor: '#FBBF24',
    shaftLength: 41,
    targetHeight: 16,
    cost: 3150,
    atkBonus: 49,
    critBonusPct: 13,
    speedBonusPct: 5,
    reachBonus: 34,
    knockbackMult: 1.32,
    accentColor: '#FBBF24',
    description: 'Đầu thương chạm khắc đại bàng vàng đầy khí phách.',
  },
  {
    id: 'crimson_demon_spear',
    name: 'Huyết Ma Trường Thương',
    category: 'spear',
    rarity: 'epic',
    spriteUrl: '/assets/aistudio/npc_1187_11bef9af.png',
    isHeadOnly: true,
    shaftColor: '#18181B',
    shaftTrimColor: '#F43F5E',
    shaftLength: 40,
    targetHeight: 16,
    cost: 4400,
    atkBonus: 60,
    critBonusPct: 14,
    speedBonusPct: 4,
    reachBonus: 36,
    knockbackMult: 1.36,
    accentColor: '#F43F5E',
    description: 'Cây thương quỷ đỏ rực cán hắc ám với sát thương chí mạng cực cao.',
  },
  {
    id: 'crimson_demon_halberd',
    name: 'Ma Vương Huyết Kích',
    category: 'spear',
    rarity: 'legendary',
    spriteUrl: '/assets/aistudio/npc_1190_59a5a91f.png',
    isHeadOnly: true,
    shaftColor: '#18181B',
    shaftTrimColor: '#EF4444',
    shaftLength: 43,
    targetHeight: 18,
    cost: 7200,
    atkBonus: 78,
    critBonusPct: 17,
    speedBonusPct: 5,
    reachBonus: 39,
    knockbackMult: 1.46,
    accentColor: '#EF4444',
    description: 'Ngọn kích đỏ thẫm xuyên phá mọi đội hình Thủ Lĩnh.',
  },
  {
    id: 'golden_lightning_spear',
    name: 'Lôi Thần Kim Thương',
    category: 'spear',
    rarity: 'legendary',
    spriteUrl: '/assets/aistudio/npc_1120_f6510419.png',
    isHeadOnly: true,
    shaftColor: '#B45309',
    shaftTrimColor: '#FDE047',
    shaftLength: 44,
    targetHeight: 18,
    cost: 7900,
    atkBonus: 82,
    critBonusPct: 18,
    speedBonusPct: 6,
    reachBonus: 40,
    knockbackMult: 1.48,
    accentColor: '#FACC15',
    description: 'Thần thương tia chớp bằng vàng ròng, đâm xuyên mọi đội hình địch.',
  },
  {
    id: 'basic_wood_spear',
    name: 'Thương Gỗ Cơ Bản',
    category: 'spear',
    rarity: 'common',
    spriteUrl: '/assets/aistudio/npc_1084_92093cb4.png',
    isHeadOnly: true,
    shaftColor: '#92400E',
    shaftTrimColor: '#DC2626',
    shaftLength: 32,
    targetHeight: 11,
    cost: 210,
    atkBonus: 5,
    critBonusPct: 2,
    speedBonusPct: 3,
    reachBonus: 22,
    knockbackMult: 1.05,
    accentColor: '#D97706',
    description: 'Cây thương nhẹ dễ cầm, mở đầu cho lối đánh giữ khoảng cách.',
  },
  {
    id: 'iron_lance_spear',
    name: 'Giáo Mũi Sắt',
    category: 'spear',
    rarity: 'common',
    spriteUrl: '/assets/aistudio/npc_1090_8e64102c.png',
    isHeadOnly: true,
    shaftColor: '#78350F',
    shaftTrimColor: '#94A3B8',
    shaftLength: 34,
    targetHeight: 12,
    cost: 490,
    atkBonus: 12,
    critBonusPct: 4,
    speedBonusPct: 2,
    reachBonus: 26,
    knockbackMult: 1.12,
    accentColor: '#CBD5E1',
    description: 'Đầu giáo nhọn bằng sắt rèn giúp xuyên phá đội hình lính gác.',
  },
  {
    id: 'arrow_tip_spear',
    name: 'Thương Mũi Tên Bạc',
    category: 'spear',
    rarity: 'common',
    spriteUrl: '/assets/aistudio/npc_1175_e44da510.png',
    isHeadOnly: true,
    shaftColor: '#475569',
    shaftTrimColor: '#E2E8F0',
    shaftLength: 34,
    targetHeight: 13,
    cost: 620,
    atkBonus: 15,
    critBonusPct: 7,
    speedBonusPct: 4,
    reachBonus: 28,
    knockbackMult: 1.14,
    accentColor: '#E2E8F0',
    description: 'Đầu thương dáng mũi tên mảnh bén, tăng tỷ lệ đâm chí mạng.',
  },
  {
    id: 'barbed_steel_spear',
    name: 'Thương Ngạnh Thép',
    category: 'spear',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1178_c067b39f.png',
    isHeadOnly: true,
    shaftColor: '#334155',
    shaftTrimColor: '#38BDF8',
    shaftLength: 36,
    targetHeight: 14,
    cost: 1380,
    atkBonus: 28,
    critBonusPct: 9,
    speedBonusPct: 4,
    reachBonus: 31,
    knockbackMult: 1.24,
    accentColor: '#38BDF8',
    description: 'Đầu thương có ngạnh thép ngược khóa chặt mục tiêu khi xuất chiêu.',
  },
  {
    id: 'silver_glaive_spear',
    name: 'Đao Trường Bạc',
    category: 'spear',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1111_5a950c17.png',
    isHeadOnly: true,
    shaftColor: '#1E293B',
    shaftTrimColor: '#38BDF8',
    shaftLength: 36,
    targetHeight: 15,
    cost: 1750,
    atkBonus: 34,
    critBonusPct: 8,
    speedBonusPct: 3,
    reachBonus: 33,
    knockbackMult: 1.32,
    accentColor: '#60A5FA',
    description: 'Lưỡi đại đao bạc gắn trên cán dài cho những cú quét cực rộng.',
  },
  {
    id: 'venom_fang_spear',
    name: 'Thương Độc Lục',
    category: 'spear',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1181_6f892c91.png',
    isHeadOnly: true,
    shaftColor: '#14532D',
    shaftTrimColor: '#4ADE80',
    shaftLength: 36,
    targetHeight: 15,
    cost: 2150,
    atkBonus: 38,
    critBonusPct: 12,
    speedBonusPct: 5,
    reachBonus: 34,
    knockbackMult: 1.28,
    accentColor: '#4ADE80',
    description: 'Mũi thương tẩm độc xanh lục gây sát thương sắc bén liên hoàn.',
  },

  // ==================== AXES (RÌU) ====================
  {
    id: 'viking_axe',
    name: 'Rìu Chiến Bắc Âu',
    category: 'axe',
    rarity: 'common',
    spriteUrl: '/assets/aistudio/npc_1039_cce32214.png',
    isHeadOnly: true,
    shaftColor: '#78350F',
    shaftTrimColor: '#94A3B8',
    shaftLength: 26,
    headOffsetYRatio: 0.22,
    targetHeight: 20,
    cost: 420,
    atkBonus: 14,
    critBonusPct: 4,
    speedBonusPct: -1,
    reachBonus: 8,
    knockbackMult: 1.28,
    accentColor: '#94A3B8',
    description: 'Cây rìu sắt cổ điển gọn nhẹ, lực bổ chắc tay.',
  },
  {
    id: 'double_iron_axe',
    name: 'Song Lưỡi Thiết Phủ',
    category: 'axe',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1048_54b7787b.png',
    isHeadOnly: true,
    shaftColor: '#334155',
    shaftTrimColor: '#CBD5E1',
    shaftLength: 28,
    targetHeight: 24,
    cost: 1380,
    atkBonus: 31,
    critBonusPct: 6,
    speedBonusPct: -1,
    reachBonus: 12,
    knockbackMult: 1.38,
    accentColor: '#60A5FA',
    description: 'Lưỡi rìu kép chém cực rộng, đánh bay cả đám gà lính.',
  },
  {
    id: 'emerald_dragon_axe',
    name: 'Lục Long Chiến Phủ',
    category: 'axe',
    rarity: 'epic',
    spriteUrl: '/assets/aistudio/npc_1163_3d347f27.png',
    isHeadOnly: true,
    shaftColor: '#14532D',
    shaftTrimColor: '#4ADE80',
    shaftLength: 30,
    headOffsetYRatio: 0.34,
    targetHeight: 22,
    cost: 2950,
    atkBonus: 49,
    critBonusPct: 8,
    speedBonusPct: 1,
    reachBonus: 14,
    knockbackMult: 1.44,
    accentColor: '#4ADE80',
    description: 'Đầu rìu khắc hình rồng ngọc, sức phá giáp đáng nể.',
  },
  {
    id: 'crimson_double_axe',
    name: 'Huyết Vương Song Phủ',
    category: 'axe',
    rarity: 'epic',
    spriteUrl: '/assets/aistudio/npc_1160_999425f5.png',
    isHeadOnly: true,
    shaftColor: '#1C1917',
    shaftTrimColor: '#EF4444',
    shaftLength: 30,
    targetHeight: 25,
    cost: 4200,
    atkBonus: 64,
    critBonusPct: 9,
    speedBonusPct: 0,
    reachBonus: 16,
    knockbackMult: 1.52,
    accentColor: '#EF4444',
    description: 'Rìu đôi ma vương tỏa sát khí đỏ thẫm khắp sàn đấu.',
  },
  {
    id: 'crystal_battle_axe',
    name: 'Băng Tinh Chiến Phủ',
    category: 'axe',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1045_51e426c3.png',
    isHeadOnly: true,
    shaftColor: '#334155',
    shaftTrimColor: '#38BDF8',
    shaftLength: 28,
    headOffsetYRatio: 0.25,
    targetHeight: 22,
    cost: 1650,
    atkBonus: 35,
    critBonusPct: 7,
    speedBonusPct: -1,
    reachBonus: 13,
    knockbackMult: 1.42,
    accentColor: '#38BDF8',
    description: 'Đầu rìu khảm tinh thể xanh sáng lấp lánh.',
  },
  {
    id: 'spiked_double_axe',
    name: 'Song Phủ Gai Thép',
    category: 'axe',
    rarity: 'epic',
    spriteUrl: '/assets/aistudio/npc_1054_3c96c994.png',
    isHeadOnly: true,
    shaftColor: '#1E293B',
    shaftTrimColor: '#94A3B8',
    shaftLength: 30,
    targetHeight: 25,
    cost: 2700,
    atkBonus: 46,
    critBonusPct: 8,
    speedBonusPct: 0,
    reachBonus: 15,
    knockbackMult: 1.48,
    accentColor: '#93C5FD',
    description: 'Vành rìu răng cưa đôi chuyên càn quét địch tinh anh.',
  },
  {
    id: 'golden_dragon_axe',
    name: 'Kim Long Phủ',
    category: 'axe',
    rarity: 'epic',
    spriteUrl: '/assets/aistudio/npc_1169_5ae2eac6.png',
    isHeadOnly: true,
    shaftColor: '#7F1D1D',
    shaftTrimColor: '#FACC15',
    shaftLength: 31,
    targetHeight: 25,
    cost: 4450,
    atkBonus: 65,
    critBonusPct: 10,
    speedBonusPct: 1,
    reachBonus: 16,
    knockbackMult: 1.54,
    accentColor: '#FACC15',
    description: 'Đầu rìu chạm nổi rồng vàng cán đỏ đầy oai vệ.',
  },
  {
    id: 'obsidian_double_axe',
    name: 'Hắc Thiết Song Phủ',
    category: 'axe',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1172_f8a51a26.png',
    isHeadOnly: true,
    shaftColor: '#18181B',
    shaftTrimColor: '#C084FC',
    shaftLength: 29,
    targetHeight: 25,
    cost: 2150,
    atkBonus: 41,
    critBonusPct: 7,
    speedBonusPct: -1,
    reachBonus: 14,
    knockbackMult: 1.46,
    accentColor: '#C084FC',
    description: 'Song phủ lưỡi bạc cán hắc thiết đầm tay.',
  },
  {
    id: 'solar_halberd_axe',
    name: 'Nhật Luân Song Phủ',
    category: 'axe',
    rarity: 'legendary',
    spriteUrl: '/assets/aistudio/npc_1057_938895e3.png',
    isHeadOnly: true,
    shaftColor: '#92400E',
    shaftTrimColor: '#FDE047',
    shaftLength: 32,
    targetHeight: 26,
    cost: 6900,
    atkBonus: 79,
    critBonusPct: 12,
    speedBonusPct: 2,
    reachBonus: 18,
    knockbackMult: 1.58,
    accentColor: '#FDE047',
    description: 'Rìu rực ánh mặt trời nạm hồng ngọc tối thượng.',
  },
  {
    id: 'sun_gold_axe',
    name: 'Thái Dương Kim Phủ',
    category: 'axe',
    rarity: 'legendary',
    spriteUrl: '/assets/aistudio/npc_1060_837f80ba.png',
    isHeadOnly: true,
    shaftColor: '#92400E',
    shaftTrimColor: '#FACC15',
    shaftLength: 32,
    targetHeight: 26,
    cost: 7400,
    atkBonus: 84,
    critBonusPct: 13,
    speedBonusPct: 2,
    reachBonus: 18,
    knockbackMult: 1.6,
    accentColor: '#FACC15',
    description: 'Song phủ vàng ròng lấp lánh biểu tượng sức mạnh tuyệt đối.',
  },
  {
    id: 'iron_anvil_axe',
    name: 'Rìu Đe Sắt',
    category: 'axe',
    rarity: 'common',
    spriteUrl: '/assets/aistudio/npc_1036_c185616e.png',
    isHeadOnly: true,
    shaftColor: '#78350F',
    shaftTrimColor: '#F59E0B',
    shaftLength: 26,
    headOffsetYRatio: 0.24,
    targetHeight: 20,
    cost: 390,
    atkBonus: 13,
    critBonusPct: 3,
    speedBonusPct: -1,
    reachBonus: 9,
    knockbackMult: 1.32,
    accentColor: '#94A3B8',
    description: 'Lưỡi rìu đúc kiểu đe thợ rèn chắc chắn và cực bền bỉ.',
  },
  {
    id: 'silver_crescent_axe',
    name: 'Rìu Lưỡi Liềm Bạc',
    category: 'axe',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1042_33f69e1d.png',
    isHeadOnly: true,
    shaftColor: '#334155',
    shaftTrimColor: '#CBD5E1',
    shaftLength: 28,
    headOffsetYRatio: 0.24,
    targetHeight: 21,
    cost: 1120,
    atkBonus: 27,
    critBonusPct: 6,
    speedBonusPct: 1,
    reachBonus: 12,
    knockbackMult: 1.36,
    accentColor: '#93C5FD',
    description: 'Lưỡi liềm cong sáng loáng giúp cú bổ rìu ngọt và sắc hơn.',
  },
  {
    id: 'frost_jade_axe',
    name: 'Rìu Băng Ngọc',
    category: 'axe',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1166_535f6fb3.png',
    isHeadOnly: true,
    shaftColor: '#1E293B',
    shaftTrimColor: '#22D3EE',
    shaftLength: 28,
    headOffsetYRatio: 0.25,
    targetHeight: 22,
    cost: 1620,
    atkBonus: 34,
    critBonusPct: 8,
    speedBonusPct: 2,
    reachBonus: 13,
    knockbackMult: 1.42,
    accentColor: '#22D3EE',
    description: 'Cán ngọc băng sắc lạnh kết hợp lưỡi rìu bạc phá vỡ giáp địch.',
  },
  {
    id: 'steel_twin_axe',
    name: 'Song Phủ Thép',
    category: 'axe',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1051_8f24b9d8.png',
    isHeadOnly: true,
    shaftColor: '#334155',
    shaftTrimColor: '#E2E8F0',
    shaftLength: 30,
    targetHeight: 25,
    cost: 2050,
    atkBonus: 40,
    critBonusPct: 7,
    speedBonusPct: 0,
    reachBonus: 15,
    knockbackMult: 1.48,
    accentColor: '#60A5FA',
    description: 'Song phủ thép đối xứng uy lực mạnh mẽ trên cả hai đường chém.',
  },

  // ==================== HAMMERS (BÚA) ====================
  {
    id: 'iron_mallet',
    name: 'Búa Sắt Chiến Binh',
    category: 'hammer',
    rarity: 'common',
    spriteUrl: '/assets/aistudio/npc_1063_600e42f7.png',
    isHeadOnly: true,
    shaftColor: '#78350F',
    shaftTrimColor: '#94A3B8',
    shaftLength: 25,
    targetHeight: 21,
    cost: 460,
    atkBonus: 15,
    critBonusPct: 2,
    speedBonusPct: -2,
    reachBonus: 8,
    knockbackMult: 1.42,
    accentColor: '#94A3B8',
    description: 'Chiếc búa sắt chắc nịch, đập văng địch dễ dàng.',
  },
  {
    id: 'forge_hammer',
    name: 'Búa Rèn Kim Cương',
    category: 'hammer',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1072_6a9771db.png',
    isHeadOnly: true,
    shaftColor: '#78350F',
    shaftTrimColor: '#FBBF24',
    shaftLength: 26,
    targetHeight: 22,
    cost: 1080,
    atkBonus: 26,
    critBonusPct: 4,
    speedBonusPct: -2,
    reachBonus: 10,
    knockbackMult: 1.5,
    accentColor: '#F59E0B',
    description: 'Đập cực nặng với lực đẩy lùi khổng lồ khiến địch khó áp sát.',
  },
  {
    id: 'steel_spiked_maul',
    name: 'Búa Gai Thép Xanh',
    category: 'hammer',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1075_6bf73959.png',
    isHeadOnly: true,
    shaftColor: '#334155',
    shaftTrimColor: '#CBD5E1',
    shaftLength: 27,
    headOffsetYRatio: 0.6,
    targetHeight: 24,
    cost: 1880,
    atkBonus: 37,
    critBonusPct: 5,
    speedBonusPct: -2,
    reachBonus: 12,
    knockbackMult: 1.58,
    accentColor: '#60A5FA',
    description: 'Búa thép nặng có gai sắt công phá khiên giáp cực tốt.',
  },
  {
    id: 'royal_blue_maul',
    name: 'Thiết Chùy Hoàng Gia',
    category: 'hammer',
    rarity: 'epic',
    spriteUrl: '/assets/aistudio/npc_1078_55a07886.png',
    isHeadOnly: true,
    shaftColor: '#1E293B',
    shaftTrimColor: '#38BDF8',
    shaftLength: 28,
    targetHeight: 26,
    cost: 3100,
    atkBonus: 52,
    critBonusPct: 7,
    speedBonusPct: -1,
    reachBonus: 14,
    knockbackMult: 1.65,
    accentColor: '#38BDF8',
    description: 'Búa chiến khảm ngọc xanh chấn động cả sàn đấu mỗi lần giáng xuống.',
  },
  {
    id: 'emerald_gold_mace',
    name: 'Búa Thánh Ngọc Bích',
    category: 'hammer',
    rarity: 'legendary',
    spriteUrl: '/assets/aistudio/npc_1081_e18c23e9.png',
    isHeadOnly: true,
    shaftColor: '#78350F',
    shaftTrimColor: '#34D399',
    shaftLength: 30,
    targetHeight: 26,
    cost: 7200,
    atkBonus: 80,
    critBonusPct: 12,
    speedBonusPct: 1,
    reachBonus: 16,
    knockbackMult: 1.72,
    accentColor: '#34D399',
    description: 'Cây chùy báu hoàng kim nạm ngọc lục bảo đầy uy quyền.',
  },
  {
    id: 'steel_beak_hammer',
    name: 'Búa Chiến Mỏ Chim',
    category: 'hammer',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1069_c309cc70.png',
    isHeadOnly: true,
    shaftColor: '#334155',
    shaftTrimColor: '#CBD5E1',
    shaftLength: 26,
    headOffsetYRatio: 0.56,
    targetHeight: 23,
    cost: 1450,
    atkBonus: 31,
    critBonusPct: 6,
    speedBonusPct: -1,
    reachBonus: 11,
    knockbackMult: 1.54,
    accentColor: '#93C5FD',
    description: 'Đầu búa thép có mũi nhọn xuyên giáp kết hợp mặt đập nặng.',
  },
  {
    id: 'pink_crystal_hammer',
    name: 'Búa Tinh Thể Hồng',
    category: 'hammer',
    rarity: 'epic',
    spriteUrl: '/assets/aistudio/npc_1157_30186f14.png',
    isHeadOnly: true,
    shaftColor: '#4A044E',
    shaftTrimColor: '#F472B6',
    shaftLength: 28,
    headOffsetYRatio: 0.58,
    targetHeight: 25,
    cost: 3650,
    atkBonus: 58,
    critBonusPct: 9,
    speedBonusPct: 0,
    reachBonus: 15,
    knockbackMult: 1.66,
    accentColor: '#F472B6',
    description: 'Khối tinh thể hồng sắc nhọn đập nát mọi lớp phòng thủ.',
  },
  {
    id: 'golden_cobra_scepter',
    name: 'Quyền Trượng Xà Hoàng',
    category: 'hammer',
    rarity: 'legendary',
    spriteUrl: '/assets/aistudio/npc_1263_83c9a9fa.png',
    targetHeight: 16,
    gripOffsetRatio: 0.8,
    cost: 6900,
    atkBonus: 76,
    critBonusPct: 14,
    speedBonusPct: 4,
    reachBonus: 18,
    knockbackMult: 1.58,
    accentColor: '#FACC15',
    description: 'Quyền trượng đầu rắn vàng mắt đỏ, báu vật cổ đại của đế chế sa mạc.',
  },

  // ==================== BLADES / THROWING DAGGERS (ĐAO NÉM ĐƠN) ====================
  {
    id: 'azure_kunai',
    name: 'Đao Kunai Thanh Lam',
    category: 'dagger',
    rarity: 'common',
    spriteUrl: '/assets/aistudio/npc_1238_87b24a9a.png',
    targetHeight: 15,
    gripOffsetRatio: 0.78,
    cost: 520,
    atkBonus: 12,
    critBonusPct: 8,
    speedBonusPct: 7,
    reachBonus: 20,
    knockbackMult: 0.92,
    accentColor: '#38BDF8',
    description: 'Đao ném đơn gọn nhẹ, phóng nhanh tầm xa để cấu rỉa & tích Combo.',
  },
  {
    id: 'crimson_heavy_kunai',
    name: 'Đao Kunai Huyết Ảnh',
    category: 'dagger',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1240_37d43580.png',
    targetHeight: 16,
    gripOffsetRatio: 0.78,
    cost: 1180,
    atkBonus: 23,
    critBonusPct: 11,
    speedBonusPct: 8,
    reachBonus: 24,
    knockbackMult: 0.96,
    accentColor: '#F43F5E',
    description: 'Đao ném bản rộng sát thương cao, bay thẳng và xuyên phá cực mượt.',
  },
  {
    id: 'sapphire_arrow_dagger',
    name: 'Đao Lam Vũ',
    category: 'dagger',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1242_eff4b838.png',
    targetHeight: 15,
    gripOffsetRatio: 0.78,
    cost: 1420,
    atkBonus: 26,
    critBonusPct: 13,
    speedBonusPct: 9,
    reachBonus: 28,
    knockbackMult: 0.95,
    accentColor: '#38BDF8',
    description: 'Thiết kế mũi tên ngọc lam nhẹ bẫng, ném chuẩn và dễ chí mạng.',
  },
  {
    id: 'magenta_fang_dagger',
    name: 'Đao Nha Tử Tinh',
    category: 'dagger',
    rarity: 'epic',
    spriteUrl: '/assets/aistudio/npc_1255_5b96db1e.png',
    targetHeight: 15,
    gripOffsetRatio: 0.79,
    cost: 2850,
    atkBonus: 43,
    critBonusPct: 15,
    speedBonusPct: 11,
    reachBonus: 32,
    knockbackMult: 1.0,
    accentColor: '#E879F9',
    description: 'Đao nanh tím sắc bén, tốc độ phóng cực nhanh tầm xa.',
  },
  {
    id: 'emerald_twin_dagger',
    name: 'Đao Lục Bảo',
    category: 'dagger',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1257_491ffd45.png',
    targetHeight: 15,
    gripOffsetRatio: 0.78,
    cost: 1680,
    atkBonus: 28,
    critBonusPct: 12,
    speedBonusPct: 10,
    reachBonus: 28,
    knockbackMult: 0.96,
    accentColor: '#34D399',
    description: 'Đao ném màu ngọc bích cho lối chơi linh hoạt và chí mạng liên tục.',
  },
  {
    id: 'royal_halberd_dagger',
    name: 'Đao Kích Sát Thủ',
    category: 'dagger',
    rarity: 'epic',
    spriteUrl: '/assets/aistudio/npc_1259_6bf76bf6.png',
    targetHeight: 16,
    gripOffsetRatio: 0.76,
    cost: 3500,
    atkBonus: 48,
    critBonusPct: 16,
    speedBonusPct: 11,
    reachBonus: 36,
    knockbackMult: 1.05,
    accentColor: '#C084FC',
    description: 'Đao ném cánh nguyệt hiểm hóc, găm trúng mục tiêu gây sát thương lớn.',
  },
  {
    id: 'gunblade_bayonet',
    name: 'Súng Đao Hoàng Gia',
    category: 'dagger',
    rarity: 'legendary',
    spriteUrl: '/assets/aistudio/npc_1261_a40a4c9a.png',
    targetHeight: 18,
    gripOffsetRatio: 0.68,
    cost: 6600,
    atkBonus: 68,
    critBonusPct: 20,
    speedBonusPct: 10,
    reachBonus: 45,
    knockbackMult: 1.28,
    accentColor: '#FACC15',
    description: 'Vũ khí cơ khí hoàng gia phóng lưỡi lê tầm xa đầy uy lực.',
  },
  {
    id: 'sapphire_lance_dagger',
    name: 'Đao Lam Bảo',
    category: 'dagger',
    rarity: 'rare',
    spriteUrl: '/assets/aistudio/npc_1244_2fc603fe.png',
    targetHeight: 16,
    gripOffsetRatio: 0.78,
    cost: 1540,
    atkBonus: 29,
    critBonusPct: 12,
    speedBonusPct: 9,
    reachBonus: 30,
    knockbackMult: 1.02,
    accentColor: '#3B82F6',
    description: 'Đoản đao mũi tên đính đá lam bảo sắc bén, phóng xa cực kỳ linh hoạt.',
  },
];

// Real companion shaft mid (npc_{N+1}) and handle/butt (npc_{N+2}) sprites measured 1:1 from PNG pixels
export const HEAD_SHAFT_SPECS: Record<number, WeaponShaftSpec> = {
  1036: { midUrl: '/assets/aistudio/npc_1037_cc55ecbe.png', endUrl: '/assets/aistudio/npc_1038_0c26601f.png', sockX: 0.953, sockY: 0.224, midMinX: 1, midMidY: 5, midSeamR: 15, endSeamL: 5, endMaxX: 31, endMidY: 6.5, grip: 0.72 },
  1039: { midUrl: '/assets/aistudio/npc_1040_948eea20.png', endUrl: '/assets/aistudio/npc_1041_13713579.png', sockX: 0.957, sockY: 0.197, midMinX: 1, midMidY: 6, midSeamR: 15, endSeamL: 3, endMaxX: 30, endMidY: 6, grip: 0.72 },
  1042: { midUrl: '/assets/aistudio/npc_1043_38006ce9.png', endUrl: '/assets/aistudio/npc_1044_efb3aafb.png', sockX: 0.946, sockY: 0.176, midMinX: 1, midMidY: 5, midSeamR: 15, endSeamL: 4, endMaxX: 30, endMidY: 4.5, grip: 0.72 },
  1045: { midUrl: '/assets/aistudio/npc_1046_6d465c9e.png', endUrl: '/assets/aistudio/npc_1047_2bf5e254.png', sockX: 0.967, sockY: 0.218, midMinX: 1, midMidY: 5.5, midSeamR: 13, endSeamL: 4, endMaxX: 32, endMidY: 5.5, grip: 0.72 },
  1048: { midUrl: '/assets/aistudio/npc_1049_28b93338.png', endUrl: '/assets/aistudio/npc_1050_fdac20c8.png', sockX: 0.964, sockY: 0.483, midMinX: 1, midMidY: 5, midSeamR: 14, endSeamL: 5, endMaxX: 32, endMidY: 5, grip: 0.72 },
  1051: { midUrl: '/assets/aistudio/npc_1052_34f4ce0b.png', endUrl: '/assets/aistudio/npc_1053_283d4437.png', sockX: 0.984, sockY: 0.483, midMinX: 1, midMidY: 5, midSeamR: 14, endSeamL: 5, endMaxX: 32, endMidY: 5, grip: 0.72 },
  1054: { midUrl: '/assets/aistudio/npc_1055_8a2a4652.png', endUrl: '/assets/aistudio/npc_1056_a918d781.png', sockX: 0.984, sockY: 0.473, midMinX: 1, midMidY: 5, midSeamR: 14, endSeamL: 5, endMaxX: 31, endMidY: 5, grip: 0.72 },
  1057: { midUrl: '/assets/aistudio/npc_1058_e1b16f96.png', endUrl: '/assets/aistudio/npc_1059_7c90eff9.png', sockX: 0.97, sockY: 0.478, midMinX: 1, midMidY: 5.5, midSeamR: 14, endSeamL: 4, endMaxX: 31, endMidY: 5.5, grip: 0.72 },
  1060: { midUrl: '/assets/aistudio/npc_1061_8a171ead.png', endUrl: '/assets/aistudio/npc_1062_aa1408c2.png', sockX: 0.901, sockY: 0.478, midMinX: 1, midMidY: 5.5, midSeamR: 13, endSeamL: 3, endMaxX: 31, endMidY: 5.5, grip: 0.72 },
  1063: { midUrl: '/assets/aistudio/npc_1064_0c22c692.png', endUrl: '/assets/aistudio/npc_1065_8915e223.png', sockX: 0.96, sockY: 0.463, midMinX: 1, midMidY: 4.5, midSeamR: 15, endSeamL: 4, endMaxX: 31, endMidY: 4.5, grip: 0.72 },
  1066: { midUrl: '/assets/aistudio/npc_1067_5ac98c0f.png', endUrl: '/assets/aistudio/npc_1068_44b30222.png', sockX: 0.957, sockY: 0.463, midMinX: 1, midMidY: 5.5, midSeamR: 13, endSeamL: 3, endMaxX: 31, endMidY: 5.5, grip: 0.72 },
  1069: { midUrl: '/assets/aistudio/npc_1070_f2d273f3.png', endUrl: '/assets/aistudio/npc_1071_9bc3a5fe.png', sockX: 0.967, sockY: 0.59, midMinX: 1, midMidY: 5.5, midSeamR: 13, endSeamL: 3, endMaxX: 31, endMidY: 7, grip: 0.72 },
  1072: { midUrl: '/assets/aistudio/npc_1073_4d4275c8.png', endUrl: '/assets/aistudio/npc_1074_0c446866.png', sockX: 0.957, sockY: 0.487, midMinX: 1, midMidY: 5, midSeamR: 14, endSeamL: 4, endMaxX: 31, endMidY: 5, grip: 0.72 },
  1075: { midUrl: '/assets/aistudio/npc_1076_63197622.png', endUrl: '/assets/aistudio/npc_1077_321a1cd2.png', sockX: 0.981, sockY: 0.59, midMinX: 1, midMidY: 5.5, midSeamR: 13, endSeamL: 3, endMaxX: 31, endMidY: 5.5, grip: 0.72 },
  1078: { midUrl: '/assets/aistudio/npc_1079_da4e6842.png', endUrl: '/assets/aistudio/npc_1080_acc1da15.png', sockX: 0.964, sockY: 0.48, midMinX: 3, midMidY: 5, midSeamR: 15, endSeamL: 3, endMaxX: 31, endMidY: 5, grip: 0.72 },
  1081: { midUrl: '/assets/aistudio/npc_1082_84afaa9e.png', endUrl: '/assets/aistudio/npc_1083_5bce5d08.png', sockX: 0.966, sockY: 0.518, midMinX: 1, midMidY: 5, midSeamR: 14, endSeamL: 4, endMaxX: 31, endMidY: 5, grip: 0.72 },
  1084: { midUrl: '/assets/aistudio/npc_1085_e5d379c4.png', endUrl: '/assets/aistudio/npc_1086_38b4bbb4.png', sockX: 0.937, sockY: 0.464, midMinX: 1, midMidY: 6, midSeamR: 14, endSeamL: 3, endMaxX: 24, endMidY: 5.5, grip: 0.36, shaftLenScale: 2.15, normalizedTargetH: 7.0 },
  1087: { midUrl: '/assets/aistudio/npc_1088_f22ed302.png', endUrl: '/assets/aistudio/npc_1089_5a27239b.png', sockX: 0.97, sockY: 0.48, midMinX: 1, midMidY: 5.5, midSeamR: 15, endSeamL: 3, endMaxX: 23, endMidY: 5.5, grip: 0.36, shaftLenScale: 2.3, normalizedTargetH: 11.5 },
  1090: { midUrl: '/assets/aistudio/npc_1091_764a45c9.png', endUrl: '/assets/aistudio/npc_1092_031014d2.png', sockX: 0.961, sockY: 0.5, midMinX: 1, midMidY: 4.5, midSeamR: 14, endSeamL: 4, endMaxX: 23, endMidY: 4.5, grip: 0.36, shaftLenScale: 2.3, normalizedTargetH: 8.7 },
  1093: { midUrl: '/assets/aistudio/npc_1094_afbd2efa.png', endUrl: '/assets/aistudio/npc_1095_991ff8b0.png', sockX: 0.956, sockY: 0.519, midMinX: 1, midMidY: 4.5, midSeamR: 15, endSeamL: 4, endMaxX: 25, endMidY: 4.5, grip: 0.36, shaftLenScale: 2.3, normalizedTargetH: 12.0 },
  1096: { midUrl: '/assets/aistudio/npc_1097_f9692c47.png', endUrl: '/assets/aistudio/npc_1098_3c69a9fd.png', sockX: 0.975, sockY: 0.528, midMinX: 1, midMidY: 4.5, midSeamR: 15, endSeamL: 3, endMaxX: 22, endMidY: 4.5, grip: 0.36, shaftLenScale: 2.3, normalizedTargetH: 8.3 },
  1099: { midUrl: '/assets/aistudio/npc_1100_b3d21f3b.png', endUrl: '/assets/aistudio/npc_1101_9428529c.png', sockX: 0.969, sockY: 0.517, midMinX: 1, midMidY: 5.5, midSeamR: 14, endSeamL: 4, endMaxX: 37, endMidY: 5.5, grip: 0.36, shaftLenScale: 1.75, normalizedTargetH: 13.3 },
  1102: { midUrl: '/assets/aistudio/npc_1103_16a6ab1f.png', endUrl: '/assets/aistudio/npc_1104_5a881261.png', sockX: 0.979, sockY: 0.514, midMinX: 1, midMidY: 5.5, midSeamR: 14, endSeamL: 3, endMaxX: 36, endMidY: 6.5, grip: 0.36, shaftLenScale: 1.74, normalizedTargetH: 16.6 },
  1105: { midUrl: '/assets/aistudio/npc_1106_a237f267.png', endUrl: '/assets/aistudio/npc_1107_705b5eb6.png', sockX: 0.978, sockY: 0.5, midMinX: 1, midMidY: 5.5, midSeamR: 14, endSeamL: 4, endMaxX: 36, endMidY: 6, grip: 0.36, shaftLenScale: 1.79, normalizedTargetH: 19.3 },
  1108: { midUrl: '/assets/aistudio/npc_1109_fac92f20.png', endUrl: '/assets/aistudio/npc_1110_c9bb2f05.png', sockX: 0.967, sockY: 0.721, midMinX: 1, midMidY: 5.5, midSeamR: 14, endSeamL: 4, endMaxX: 37, endMidY: 5.5, grip: 0.36, shaftLenScale: 1.75, normalizedTargetH: 15.6 },
  1111: { midUrl: '/assets/aistudio/npc_1112_5edb1b10.png', endUrl: '/assets/aistudio/npc_1113_d4558bd4.png', sockX: 0.962, sockY: 0.597, midMinX: 1, midMidY: 5.5, midSeamR: 14, endSeamL: 3, endMaxX: 36, endMidY: 5.5, grip: 0.36, shaftLenScale: 1.74, normalizedTargetH: 14.3 },
  1114: { midUrl: '/assets/aistudio/npc_1115_a5009ec2.png', endUrl: '/assets/aistudio/npc_1116_2df8c8de.png', sockX: 0.975, sockY: 0.591, midMinX: 1, midMidY: 6, midSeamR: 14, endSeamL: 4, endMaxX: 37, endMidY: 6, grip: 0.36, shaftLenScale: 1.91, normalizedTargetH: 13.9 },
  1117: { midUrl: '/assets/aistudio/npc_1118_ffe28822.png', endUrl: '/assets/aistudio/npc_1119_2ffd0787.png', sockX: 0.98, sockY: 0.561, midMinX: 1, midMidY: 5.5, midSeamR: 14, endSeamL: 3, endMaxX: 36, endMidY: 5.5, grip: 0.36, shaftLenScale: 1.75, normalizedTargetH: 18.9 },
  1120: { midUrl: '/assets/aistudio/npc_1121_6b682521.png', endUrl: '/assets/aistudio/npc_1122_fdac5d1a.png', sockX: 0.981, sockY: 0.523, midMinX: 1, midMidY: 5, midSeamR: 15, endSeamL: 5, endMaxX: 37, endMidY: 6, grip: 0.36, shaftLenScale: 1.91, normalizedTargetH: 18.5 },
  1157: { midUrl: '/assets/aistudio/npc_1158_056b5823.png', endUrl: '/assets/aistudio/npc_1159_b3d653c8.png', sockX: 0.971, sockY: 0.5, midMinX: 1, midMidY: 5.5, midSeamR: 14, endSeamL: 3, endMaxX: 30, endMidY: 4.5, grip: 0.72 },
  1160: { midUrl: '/assets/aistudio/npc_1161_4451163a.png', endUrl: '/assets/aistudio/npc_1162_912ba158.png', sockX: 0.929, sockY: 0.493, midMinX: 1, midMidY: 6, midSeamR: 14, endSeamL: 3, endMaxX: 30, endMidY: 3.5, grip: 0.72 },
  1163: { midUrl: '/assets/aistudio/npc_1164_42a55a43.png', endUrl: '/assets/aistudio/npc_1165_fcec36ca.png', sockX: 0.969, sockY: 0.37, midMinX: 1, midMidY: 5.5, midSeamR: 13, endSeamL: 3, endMaxX: 31, endMidY: 7, grip: 0.72 },
  1166: { midUrl: '/assets/aistudio/npc_1167_098ff572.png', endUrl: '/assets/aistudio/npc_1168_40a43ea9.png', sockX: 0.947, sockY: 0.224, midMinX: 1, midMidY: 5, midSeamR: 14, endSeamL: 3, endMaxX: 31, endMidY: 6.5, grip: 0.72 },
  1169: { midUrl: '/assets/aistudio/npc_1170_12b00394.png', endUrl: '/assets/aistudio/npc_1171_87e86e73.png', sockX: 0.944, sockY: 0.5, midMinX: 1, midMidY: 6.5, midSeamR: 13, endSeamL: 4, endMaxX: 32, endMidY: 6.5, grip: 0.72 },
  1172: { midUrl: '/assets/aistudio/npc_1173_50a5dd86.png', endUrl: '/assets/aistudio/npc_1174_011ff503.png', sockX: 0.969, sockY: 0.5, midMinX: 1, midMidY: 4, midSeamR: 15, endSeamL: 2, endMaxX: 28, endMidY: 5, grip: 0.72 },
  1175: { midUrl: '/assets/aistudio/npc_1176_95ca3c3a.png', endUrl: '/assets/aistudio/npc_1177_351f4ad6.png', sockX: 0.956, sockY: 0.519, midMinX: 1, midMidY: 5, midSeamR: 15, endSeamL: 3, endMaxX: 26, endMidY: 5, grip: 0.36, shaftLenScale: 2.3, normalizedTargetH: 10.9 },
  1178: { midUrl: '/assets/aistudio/npc_1179_b77340b1.png', endUrl: '/assets/aistudio/npc_1180_49179e94.png', sockX: 0.957, sockY: 0.603, midMinX: 1, midMidY: 5.5, midSeamR: 14, endSeamL: 2, endMaxX: 25, endMidY: 5.5, grip: 0.36, shaftLenScale: 2.28, normalizedTargetH: 15.6 },
  1181: { midUrl: '/assets/aistudio/npc_1182_ce19b8d6.png', endUrl: '/assets/aistudio/npc_1183_0c2c1498.png', sockX: 0.959, sockY: 0.483, midMinX: 2, midMidY: 5, midSeamR: 15, endSeamL: 2, endMaxX: 25, endMidY: 4.5, grip: 0.36, shaftLenScale: 2.05, normalizedTargetH: 14.8 },
  1184: { midUrl: '/assets/aistudio/npc_1185_52abe51d.png', endUrl: '/assets/aistudio/npc_1186_14a57fc1.png', sockX: 0.965, sockY: 0.533, midMinX: 1, midMidY: 4, midSeamR: 14, endSeamL: 3, endMaxX: 24, endMidY: 5, grip: 0.36, shaftLenScale: 2.06, normalizedTargetH: 16.2 },
  1187: { midUrl: '/assets/aistudio/npc_1188_7d93536e.png', endUrl: '/assets/aistudio/npc_1189_161d5461.png', sockX: 0.962, sockY: 0.49, midMinX: 2, midMidY: 5.5, midSeamR: 15, endSeamL: 2, endMaxX: 33, endMidY: 3.5, grip: 0.36, shaftLenScale: 1.92, normalizedTargetH: 22.0 },
  1190: { midUrl: '/assets/aistudio/npc_1191_b9328fbd.png', endUrl: '/assets/aistudio/npc_1192_0dfbc2bb.png', sockX: 0.976, sockY: 0.462, midMinX: 1, midMidY: 4, midSeamR: 14, endSeamL: 2, endMaxX: 33, endMidY: 4, grip: 0.36, shaftLenScale: 1.56, normalizedTargetH: 21.1 },
};

export function getShaftSpecForUrl(url: string): WeaponShaftSpec | undefined {
  const m = url.match(/npc_(\d+)_/);
  if (!m) return undefined;
  return HEAD_SHAFT_SPECS[parseInt(m[1], 10)];
}

export const ARSENAL_WEAPONS: ArsenalWeaponDef[] = RAW_ARSENAL_WEAPONS.map((w) => {
  const sc = WEAPON_RARITY_SCALING[w.rarity];
  const shaftSpec = w.isHeadOnly ? getShaftSpecForUrl(w.spriteUrl) : undefined;
  return {
    ...w,
    shaftSpec,
    headOffsetYRatio: shaftSpec ? shaftSpec.sockY : w.headOffsetYRatio,
    cost: roundPrice(w.cost * sc.costMult),
    atkBonus: Math.round(w.atkBonus * sc.atkMult),
    critBonusPct: Math.min(55, Math.round(w.critBonusPct * sc.critMult)),
    speedBonusPct:
      w.speedBonusPct >= 0
        ? w.speedBonusPct + sc.speedBonusAdd
        : w.speedBonusPct + Math.round(sc.speedBonusAdd * 0.6),
    reachBonus: Math.round(w.reachBonus * sc.reachMult),
    knockbackMult: Number((w.knockbackMult * sc.kbMult).toFixed(2)),
  };
});

export const ARSENAL_WEAPON_MAP: Record<string, ArsenalWeaponDef> = ARSENAL_WEAPONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, ArsenalWeaponDef>
);

export function getEquippedWeaponDef(id?: string): ArsenalWeaponDef {
  if (id && ARSENAL_WEAPON_MAP[id]) return ARSENAL_WEAPON_MAP[id];
  return ARSENAL_WEAPONS[0];
}

// Default iconic swap weapons when using Z/X/C in battle (or player's best owned in that category!)
export function getSwapWeaponDef(
  swapId: WeaponSwapId,
  unlockedWeapons: string[] = []
): ArsenalWeaponDef {
  const targetCat: ArsenalWeaponCategory =
    swapId === 'spear' ? 'spear' : swapId === 'greatsword' ? 'sword' : 'dagger';

  const ownedInCat = ARSENAL_WEAPONS.filter(
    (w) => w.category === targetCat && unlockedWeapons.includes(w.id)
  );
  if (ownedInCat.length > 0) {
    ownedInCat.sort((a, b) => b.atkBonus - a.atkBonus);
    return ownedInCat[0];
  }

  if (swapId === 'spear') return ARSENAL_WEAPON_MAP['cyan_dragon_glaive'];
  if (swapId === 'greatsword') return ARSENAL_WEAPON_MAP['sawtooth_demon'];
  return ARSENAL_WEAPON_MAP['emerald_twin_dagger'];
}

// ==================== ENEMY ARSENAL HELMETS, WEAPONS & BOMBS ====================
export interface EnemyArsenalAssetDef {
  key: string;
  url: string;
  isHeadOnly?: boolean;
  shaftSpec?: WeaponShaftSpec;
  shaftColor?: string;
  shaftTrimColor?: string;
  shaftLength?: number;
  headOffsetYRatio?: number;
  targetHeight: number;
  gripOffsetRatio?: number;
}

export const ENEMY_ARSENAL_HELMETS: Record<
  string,
  { url: string; targetH: number; offsetY: number; offsetX?: number; rotOffset?: number; flipX?: boolean }
> = {
  // Knight / Spartan / Soldier helmets
  helmIronBucket: { url: '/assets/aistudio/npc_960_07729cb0.png', targetH: 28, offsetY: 4.5, offsetX: -5.8 },
  helmIronVisor: { url: '/assets/aistudio/npc_959_2ec1cbb1.png', targetH: 26, offsetY: 3.5, offsetX: -5.8 },
  helmIronSpiked: { url: '/assets/aistudio/npc_961_01370b95.png', targetH: 27, offsetY: 3, offsetX: -5.2 },
  helmKnightBlue: { url: '/assets/aistudio/npc_928_af9dea69.png', targetH: 26, offsetY: 3, offsetX: -5.5 },
  helmSpartanBlue: { url: '/assets/aistudio/npc_930_2fbc7a24.png', targetH: 26, offsetY: 1.5, offsetX: -4.4 },
  helmWingedBlue: { url: '/assets/aistudio/npc_933_94e5d0e9.png', targetH: 23, offsetY: 0.5, offsetX: -3.6 },
  helmSamurai: { url: '/assets/aistudio/npc_942_c11b91ae.png', targetH: 26, offsetY: 1.5, offsetX: -4.2 },
  helmCowboy: { url: '/assets/aistudio/npc_943_bee3724a.png', targetH: 27, offsetY: 5, offsetX: -4.4 },
  helmHornIron: { url: '/assets/aistudio/npc_944_76b89c7d.png', targetH: 27, offsetY: 4, offsetX: -5.4 },
  helmRedBlack: { url: '/assets/aistudio/npc_945_fb855821.png', targetH: 27, offsetY: 3.5, offsetX: -5.4 },
  helmVikingHorn: { url: '/assets/aistudio/npc_980_a3f0c1a9.png', targetH: 25, offsetY: -1, offsetX: -4.4 },
  helmGoldHorn: { url: '/assets/aistudio/npc_1273_da797967.png', targetH: 23, offsetY: 0 },
  helmNinja: { url: '/assets/aistudio/npc_948_909a2437.png', targetH: 24, offsetY: 3.5, offsetX: -5.2 },
  helmConquistador: { url: '/assets/aistudio/npc_956_655f77ee.png', targetH: 23, offsetY: -2, offsetX: -3.8 },
  helmKettle: { url: '/assets/aistudio/npc_955_efdc9ed6.png', targetH: 23, offsetY: -2.5, offsetX: -4.0 },
  helmTealKnight: { url: '/assets/aistudio/npc_962_8a2cb8a7.png', targetH: 27, offsetY: 4, offsetX: -5.4 },
  helmTealBucket: { url: '/assets/aistudio/npc_963_0f881aa5.png', targetH: 28, offsetY: 4, offsetX: -5.6 },
  // Specialized archetype helmets
  helmBombIron: { url: '/assets/aistudio/npc_976_ad6370bc.png', targetH: 23, offsetY: 0 },
  helmBarrelTnt: { url: '/assets/aistudio/npc_977_d9d2c14c.png', targetH: 23, offsetY: 0 },
  helmDrillMiner: { url: '/assets/aistudio/npc_1274_9e788eb4.png', targetH: 24, offsetY: 2 },
  helmMagePurple: { url: '/assets/aistudio/npc_978_aee1b110.png', targetH: 24, offsetY: -2 },
  helmPriestCrown: { url: '/assets/aistudio/npc_979_6a0dfcb4.png', targetH: 23, offsetY: -4.5, offsetX: -4.0 },
  // Elite & Boss helmets
  helmDarkWolf: { url: '/assets/aistudio/npc_938_c4bf779e.png', targetH: 27, offsetY: 3, offsetX: -5.6 },
  helmDemonHorn: { url: '/assets/aistudio/npc_939_8c25c0eb.png', targetH: 30, offsetY: 4, offsetX: -5.4 },
  helmCrimsonBoss: { url: '/assets/aistudio/npc_940_42facfe5.png', targetH: 25, offsetY: 1 },
  helmDragonRed: { url: '/assets/aistudio/npc_975_944d729b.png', targetH: 26, offsetY: 2 },
  helmPurpleCrown: { url: '/assets/aistudio/npc_972_16df09dc.png', targetH: 25, offsetY: -1, offsetX: -4.5 },
  helmSkullHorn: { url: '/assets/aistudio/npc_953_a5e23d16.png', targetH: 29, offsetY: 3, offsetX: -5.4 },
  helmGoldEagle: { url: '/assets/aistudio/npc_964_27cc3971.png', targetH: 25, offsetY: 1 },
  helmGoldSpike: { url: '/assets/aistudio/npc_965_ef0afddd.png', targetH: 25, offsetY: 1 },
  helmGoldSpartan: { url: '/assets/aistudio/npc_968_9258b45e.png', targetH: 29, offsetY: 4.5, offsetX: -5.6 },
  helmGoldLion: { url: '/assets/aistudio/npc_969_3f50f612.png', targetH: 29, offsetY: 4.5, offsetX: -5.6 },
  helmValkyrieGold: { url: '/assets/aistudio/npc_937_949589de.png', targetH: 25, offsetY: 0 },
  helmBluePlume: { url: '/assets/aistudio/npc_934_5bc19f41.png', targetH: 28, offsetY: 2.5, offsetX: -5.2 },
  helmFeatherChief: { url: '/assets/aistudio/npc_947_9e869724.png', targetH: 23, offsetY: -4.5, offsetX: -3.5 },
  helmGoldDemon: { url: '/assets/aistudio/npc_967_d7d86e43.png', targetH: 25, offsetY: 1 },
  helmRedDragonGoggle: { url: '/assets/aistudio/npc_1275_d24d154e.png', targetH: 24, offsetY: 0 },
  helmMageBlueCap: { url: '/assets/aistudio/npc_981_1ceb9e06.png', targetH: 23, offsetY: -2 },
  helmMageBlackCap: { url: '/assets/aistudio/npc_982_5c709da4.png', targetH: 23, offsetY: -2 },
  helmMageRedCap: { url: '/assets/aistudio/npc_983_ab868d75.png', targetH: 23, offsetY: -2 },
  // Remaining complete helmet set (npc_926..npc_974)
  helmSteelGemVisor: { url: '/assets/aistudio/npc_926_3ba16679.png', targetH: 22, offsetY: 1 },
  helmSteelWingGem: { url: '/assets/aistudio/npc_927_dbbfcf0b.png', targetH: 23, offsetY: 0 },
  helmBlueGuard: { url: '/assets/aistudio/npc_929_892e5322.png', targetH: 22, offsetY: 1 },
  helmGoldWingBand: { url: '/assets/aistudio/npc_931_f883b11e.png', targetH: 20, offsetY: -4, offsetX: -3.6 },
  helmBlueValkyrie: { url: '/assets/aistudio/npc_932_f475c430.png', targetH: 23, offsetY: 0 },
  helmSilverPlate: { url: '/assets/aistudio/npc_935_8510e72d.png', targetH: 22, offsetY: 1 },
  helmSilverGoldPlume: { url: '/assets/aistudio/npc_936_d3db3b2b.png', targetH: 26, offsetY: 1, offsetX: -4.2 },
  helmSilverRam: { url: '/assets/aistudio/npc_941_09855bbe.png', targetH: 22, offsetY: 0 },
  helmGoldCobra: { url: '/assets/aistudio/npc_946_53b862c6.png', targetH: 26, offsetY: 1 },
  helmSpikedBand: { url: '/assets/aistudio/npc_949_0560970a.png', targetH: 20, offsetY: -2 },
  helmPharaohGold: { url: '/assets/aistudio/npc_950_3a868bee.png', targetH: 21, offsetY: -1 },
  helmEmeraldSpike: { url: '/assets/aistudio/npc_951_4e355abc.png', targetH: 23, offsetY: 0 },
  helmEmeraldHorn: { url: '/assets/aistudio/npc_952_0cb276bb.png', targetH: 24, offsetY: 0 },
  helmBoneMultiHorn: { url: '/assets/aistudio/npc_954_5fc85d9c.png', targetH: 27, offsetY: 1 },
  helmMintVisor: { url: '/assets/aistudio/npc_957_d9fc6deb.png', targetH: 23, offsetY: 1 },
  helmMintKnight: { url: '/assets/aistudio/npc_958_c35b3ff6.png', targetH: 24, offsetX: -2.8, offsetY: 1.5 },
  helmGoldDragonJaw: { url: '/assets/aistudio/npc_966_afacd05e.png', targetH: 25, offsetY: 1 },
  helmShadowBand: { url: '/assets/aistudio/npc_970_40f87ef0.png', targetH: 20, offsetY: -2 },
  helmShadowCrest: { url: '/assets/aistudio/npc_971_e4f368eb.png', targetH: 22, offsetY: -1 },
  helmPurpleDragon: { url: '/assets/aistudio/npc_973_f4ad1d92.png', targetH: 25, offsetY: 0 },
  helmCrimsonDemonLord: { url: '/assets/aistudio/npc_974_cd49679d.png', targetH: 31, offsetY: 4.5, offsetX: -5.6 },
};

export const ENEMY_ARSENAL_WEAPONS: Record<string, EnemyArsenalAssetDef> = {
  // Swords / Daggers
  wSwordShort: { key: 'wSwordShort', url: '/assets/aistudio/npc_987_de45f4d8.png', targetHeight: 13, gripOffsetRatio: 0.78 },
  wSwordSilverShort: { key: 'wSwordSilverShort', url: '/assets/aistudio/npc_1148_9341c621.png', targetHeight: 13, gripOffsetRatio: 0.78 },
  wSwordScimitar: { key: 'wSwordScimitar', url: '/assets/aistudio/npc_989_7b48456c.png', targetHeight: 14, gripOffsetRatio: 0.78 },
  wSwordBroad: { key: 'wSwordBroad', url: '/assets/aistudio/npc_991_d918b783.png', targetHeight: 14, gripOffsetRatio: 0.8 },
  wSwordKatana: { key: 'wSwordKatana', url: '/assets/aistudio/npc_1005_3e7bbd14.png', targetHeight: 13, gripOffsetRatio: 0.8 },
  wSwordEmerald: { key: 'wSwordEmerald', url: '/assets/aistudio/npc_1007_4b4e0564.png', targetHeight: 14, gripOffsetRatio: 0.78 },
  wSwordCrimson: { key: 'wSwordCrimson', url: '/assets/aistudio/npc_1031_5196ab4f.png', targetHeight: 16, gripOffsetRatio: 0.8 },
  wSwordSawtooth: { key: 'wSwordSawtooth', url: '/assets/aistudio/npc_1035_f43e41cb.png', targetHeight: 17, gripOffsetRatio: 0.81 },
  wSwordPurpleSaw: { key: 'wSwordPurpleSaw', url: '/assets/aistudio/npc_1127_58855399.png', targetHeight: 17, gripOffsetRatio: 0.79 },
  wBoneClub: { key: 'wBoneClub', url: '/assets/aistudio/npc_1141_da7f78cf.png', targetHeight: 16, gripOffsetRatio: 0.8 },
  wSwordFrost: { key: 'wSwordFrost', url: '/assets/aistudio/npc_1025_80cb39d7.png', targetHeight: 15, gripOffsetRatio: 0.79 },
  wSwordVoid: { key: 'wSwordVoid', url: '/assets/aistudio/npc_1130_411e14ec.png', targetHeight: 16, gripOffsetRatio: 0.8 },
  wSwordLava: { key: 'wSwordLava', url: '/assets/aistudio/npc_1134_3d7aec56.png', targetHeight: 18, gripOffsetRatio: 0.8 },
  wSwordAzureWing: { key: 'wSwordAzureWing', url: '/assets/aistudio/npc_1154_4e16f6dd.png', targetHeight: 17, gripOffsetRatio: 0.79 },
  wSapphireLance: { key: 'wSapphireLance', url: '/assets/aistudio/npc_1244_2fc603fe.png', targetHeight: 14, gripOffsetRatio: 0.78 },
  // Axes & Hammers
  wAxeAnvil: { key: 'wAxeAnvil', url: '/assets/aistudio/npc_1036_c185616e.png', isHeadOnly: true, shaftColor: '#78350F', shaftTrimColor: '#F59E0B', shaftLength: 22, headOffsetYRatio: 0.24, targetHeight: 18 },
  wAxeIron: { key: 'wAxeIron', url: '/assets/aistudio/npc_1039_cce32214.png', isHeadOnly: true, shaftColor: '#78350F', shaftTrimColor: '#94A3B8', shaftLength: 22, headOffsetYRatio: 0.22, targetHeight: 18 },
  wAxeCrescent: { key: 'wAxeCrescent', url: '/assets/aistudio/npc_1042_33f69e1d.png', isHeadOnly: true, shaftColor: '#334155', shaftTrimColor: '#CBD5E1', shaftLength: 24, headOffsetYRatio: 0.24, targetHeight: 19 },
  wAxeDouble: { key: 'wAxeDouble', url: '/assets/aistudio/npc_1048_54b7787b.png', isHeadOnly: true, shaftColor: '#334155', shaftTrimColor: '#CBD5E1', shaftLength: 24, targetHeight: 20 },
  wAxeSteelTwin: { key: 'wAxeSteelTwin', url: '/assets/aistudio/npc_1051_8f24b9d8.png', isHeadOnly: true, shaftColor: '#334155', shaftTrimColor: '#E2E8F0', shaftLength: 25, targetHeight: 22 },
  wAxeCrystal: { key: 'wAxeCrystal', url: '/assets/aistudio/npc_1045_51e426c3.png', isHeadOnly: true, shaftColor: '#334155', shaftTrimColor: '#38BDF8', shaftLength: 24, headOffsetYRatio: 0.25, targetHeight: 20 },
  wAxeFrostJade: { key: 'wAxeFrostJade', url: '/assets/aistudio/npc_1166_535f6fb3.png', isHeadOnly: true, shaftColor: '#1E293B', shaftTrimColor: '#22D3EE', shaftLength: 24, headOffsetYRatio: 0.25, targetHeight: 20 },
  wAxeCrimson: { key: 'wAxeCrimson', url: '/assets/aistudio/npc_1160_999425f5.png', isHeadOnly: true, shaftColor: '#1C1917', shaftTrimColor: '#EF4444', shaftLength: 26, targetHeight: 22 },
  wAxeGold: { key: 'wAxeGold', url: '/assets/aistudio/npc_1060_837f80ba.png', isHeadOnly: true, shaftColor: '#92400E', shaftTrimColor: '#FACC15', shaftLength: 26, targetHeight: 22 },
  wHammerIron: { key: 'wHammerIron', url: '/assets/aistudio/npc_1066_1221a0cf.png', isHeadOnly: true, shaftColor: '#78350F', shaftTrimColor: '#94A3B8', shaftLength: 22, targetHeight: 18 },
  wHammerBeak: { key: 'wHammerBeak', url: '/assets/aistudio/npc_1069_c309cc70.png', isHeadOnly: true, shaftColor: '#334155', shaftTrimColor: '#CBD5E1', shaftLength: 23, headOffsetYRatio: 0.56, targetHeight: 20 },
  wHammerPinkCrystal: { key: 'wHammerPinkCrystal', url: '/assets/aistudio/npc_1157_30186f14.png', isHeadOnly: true, shaftColor: '#4A044E', shaftTrimColor: '#F472B6', shaftLength: 24, headOffsetYRatio: 0.58, targetHeight: 22 },
  wHammerGold: { key: 'wHammerGold', url: '/assets/aistudio/npc_1081_e18c23e9.png', isHeadOnly: true, shaftColor: '#78350F', shaftTrimColor: '#34D399', shaftLength: 24, targetHeight: 22 },
  // Spears
  wSpearBasicWood: { key: 'wSpearBasicWood', url: '/assets/aistudio/npc_1084_92093cb4.png', isHeadOnly: true, shaftColor: '#92400E', shaftTrimColor: '#DC2626', shaftLength: 29, targetHeight: 11 },
  wSpearWood: { key: 'wSpearWood', url: '/assets/aistudio/npc_1087_b783709e.png', isHeadOnly: true, shaftColor: '#92400E', shaftTrimColor: '#DC2626', shaftLength: 30, targetHeight: 12 },
  wSpearLance: { key: 'wSpearLance', url: '/assets/aistudio/npc_1090_8e64102c.png', isHeadOnly: true, shaftColor: '#78350F', shaftTrimColor: '#94A3B8', shaftLength: 31, targetHeight: 12 },
  wSpearArrowTip: { key: 'wSpearArrowTip', url: '/assets/aistudio/npc_1175_e44da510.png', isHeadOnly: true, shaftColor: '#475569', shaftTrimColor: '#E2E8F0', shaftLength: 31, targetHeight: 12 },
  wSpearBarbed: { key: 'wSpearBarbed', url: '/assets/aistudio/npc_1178_c067b39f.png', isHeadOnly: true, shaftColor: '#334155', shaftTrimColor: '#38BDF8', shaftLength: 32, targetHeight: 13 },
  wSpearVenom: { key: 'wSpearVenom', url: '/assets/aistudio/npc_1181_6f892c91.png', isHeadOnly: true, shaftColor: '#14532D', shaftTrimColor: '#4ADE80', shaftLength: 32, targetHeight: 14 },
  wSpearTrident: { key: 'wSpearTrident', url: '/assets/aistudio/npc_1102_4b6ddfd8.png', isHeadOnly: true, shaftColor: '#334155', shaftTrimColor: '#94A3B8', shaftLength: 32, targetHeight: 14 },
  wSpearSilverGlaive: { key: 'wSpearSilverGlaive', url: '/assets/aistudio/npc_1111_5a950c17.png', isHeadOnly: true, shaftColor: '#1E293B', shaftTrimColor: '#38BDF8', shaftLength: 34, targetHeight: 15 },
  wSpearDragon: { key: 'wSpearDragon', url: '/assets/aistudio/npc_1114_0f9cdc91.png', isHeadOnly: true, shaftColor: '#1E293B', shaftTrimColor: '#38BDF8', shaftLength: 34, headOffsetYRatio: 0.6, targetHeight: 16 },
  wSpearFlame: { key: 'wSpearFlame', url: '/assets/aistudio/npc_1117_0b577215.png', isHeadOnly: true, shaftColor: '#1C1917', shaftTrimColor: '#F97316', shaftLength: 34, targetHeight: 16 },
  // Bombs / Explosives (for bomber & kamikaze)
  wBombIron: { key: 'wBombIron', url: '/assets/aistudio/npc_1270_14fc87a8.png', targetHeight: 17, gripOffsetRatio: 0.5 },
  wBombSpike: { key: 'wBombSpike', url: '/assets/aistudio/npc_1267_d9bef411.png', targetHeight: 18, gripOffsetRatio: 0.5 },
  wBombDynamite: { key: 'wBombDynamite', url: '/assets/aistudio/npc_1269_ab4c2fad.png', targetHeight: 18, gripOffsetRatio: 0.5 },
  wBombBarrel: { key: 'wBombBarrel', url: '/assets/aistudio/npc_1271_9c78df73.png', targetHeight: 19, gripOffsetRatio: 0.5 },
  wBombRed: { key: 'wBombRed', url: '/assets/aistudio/npc_1265_bf7051d8.png', targetHeight: 18, gripOffsetRatio: 0.5 },
  wBombRedStripe: { key: 'wBombRedStripe', url: '/assets/aistudio/npc_1264_1bf20395.png', targetHeight: 18, gripOffsetRatio: 0.5 },
  wBombGoldBand: { key: 'wBombGoldBand', url: '/assets/aistudio/npc_1266_03a798c1.png', targetHeight: 18, gripOffsetRatio: 0.5 },
  wBombEggTan: { key: 'wBombEggTan', url: '/assets/aistudio/npc_1268_c2b016cf.png', targetHeight: 18, gripOffsetRatio: 0.5 },
  wStaffCobra: { key: 'wStaffCobra', url: '/assets/aistudio/npc_1263_83c9a9fa.png', targetHeight: 14, gripOffsetRatio: 0.8 },
};

/**
 * Picks a distinct multi-frame attack VFX sequence (from npc_1336..1421 & 1490..1500)
 * based on the weapon's category, color theme, active weapon swap, and Blue Strike state.
 */
export function resolveWeaponSlashStyle(
  weapon: ArsenalWeaponDef,
  activeSwap: 'default' | WeaponSwapId,
  isBlueStrike: boolean,
  swingIndex = 0
): WeaponSlashStyle {
  const accent = (weapon.accentColor || '').toUpperCase();
  const idLower = weapon.id.toLowerCase();
  const isRedTheme =
    idLower.includes('crimson') ||
    idLower.includes('ruby') ||
    idLower.includes('flame') ||
    idLower.includes('lava') ||
    idLower.includes('blood') ||
    idLower.includes('demon') ||
    idLower.includes('red') ||
    accent === '#EF4444' ||
    accent === '#DC2626' ||
    accent === '#F43F5E' ||
    accent === '#FB7185' ||
    accent === '#F87171' ||
    accent === '#F97316';
  const isWolfTheme =
    idLower.includes('dragon') ||
    idLower.includes('frost') ||
    idLower.includes('winged') ||
    idLower.includes('lightning') ||
    idLower.includes('claw') ||
    idLower.includes('emerald') ||
    idLower.includes('venom');

  if (activeSwap === 'spear') {
    return isBlueStrike ? 'cyan_spear' : isRedTheme ? 'red_thrust' : 'blue_thrust';
  }
  if (activeSwap === 'greatsword') {
    return isBlueStrike ? 'wolf_roar' : isRedTheme ? 'red_heavy' : 'blue_heavy';
  }
  if (activeSwap === 'twinblade') {
    return isBlueStrike ? 'cyan_double' : swingIndex % 2 === 0 ? 'white_flurry' : 'wolf_claw';
  }

  switch (weapon.category) {
    case 'spear':
      if (isBlueStrike) return isRedTheme ? 'red_thrust' : 'cyan_spear';
      return isRedTheme ? 'red_thrust' : swingIndex % 2 === 0 ? 'blue_thrust' : 'cyan_spear';
    case 'axe':
      return isRedTheme ? 'axe_chop_red' : 'axe_chop_blue';
    case 'hammer':
      return 'hammer_slam';
    case 'dagger':
      if (isBlueStrike) return isRedTheme ? 'red_slash' : 'cyan_double';
      return swingIndex % 2 === 0 ? 'white_flurry' : 'wolf_claw';
    case 'sword':
    default: {
      const isHeavySword = weapon.targetHeight >= 18 || weapon.knockbackMult >= 1.32;
      if (isHeavySword) {
        if (isBlueStrike) return isRedTheme ? 'red_jaw' : 'wolf_roar';
        return isRedTheme ? 'red_heavy' : isWolfTheme ? 'wolf_claw' : 'blue_heavy';
      }
      if (isBlueStrike) return isRedTheme ? 'red_slash' : isWolfTheme ? 'wolf_roar' : 'cyan_double';
      if (isRedTheme) return 'red_slash';
      if (isWolfTheme) return 'wolf_claw';
      return 'blue_slash';
    }
  }
}

export const SHURIKEN_SPRITE_URLS = {
  white: '/assets/aistudio/npc_1249_513273ec.png',
  red: '/assets/aistudio/npc_1251_82b4bc45.png',
  gold: '/assets/aistudio/npc_1253_b091b38f.png',
} as const;

export interface ResolvedEnemyGear {
  legacyHelmet?: NpcSpriteKey;
  legacyWeapon?: NpcSpriteKey;
  legacyWeaponTargetH?: number;
  arsenalHelmetKey?: string;
  arsenalWeaponKey?: string;
  fallbackCanvasPickaxe?: boolean;
}

/**
 * Picks harmonious enemy equipment blending BOTH original signature sprites
 * (Darth/Viking/Mage/Priest gear) AND the complete uploaded arsenal (npc_926..npc_1275).
 */
export function resolveEnemyArsenalGear(
  type: EnemyType,
  isElite: boolean,
  id: number,
  attackProg: number,
  extra?: { healPulseTimer?: number; fuseTimer?: number }
): ResolvedEnemyGear {
  const isSwinging = attackProg > 0.24;

  switch (type) {
    case 'boss': {
      const v = id % 16;
      if (v === 0) {
        return {
          legacyHelmet: 'gearHelmDarth',
          legacyWeapon: 'gearSaberFull',
          legacyWeaponTargetH: 13,
        };
      }
      if (v === 1) {
        return {
          arsenalHelmetKey: 'helmGoldSpartan',
          arsenalWeaponKey: 'wAxeGold',
        };
      }
      if (v === 2) {
        return {
          arsenalHelmetKey: 'helmDragonRed',
          arsenalWeaponKey: 'wSwordLava',
        };
      }
      if (v === 3) {
        return {
          arsenalHelmetKey: 'helmGoldLion',
          arsenalWeaponKey: 'wHammerGold',
        };
      }
      if (v === 4) {
        return {
          arsenalHelmetKey: 'helmDemonHorn',
          arsenalWeaponKey: 'wAxeCrimson',
        };
      }
      if (v === 5) {
        return {
          arsenalHelmetKey: 'helmGoldEagle',
          arsenalWeaponKey: 'wSpearFlame',
        };
      }
      if (v === 6) {
        return {
          arsenalHelmetKey: 'helmCrimsonBoss',
          arsenalWeaponKey: 'wSwordSawtooth',
        };
      }
      if (v === 7) {
        return {
          arsenalHelmetKey: 'helmGoldSpike',
          arsenalWeaponKey: 'wAxeGold',
        };
      }
      if (v === 8) {
        return {
          arsenalHelmetKey: 'helmSkullHorn',
          arsenalWeaponKey: 'wSwordVoid',
        };
      }
      if (v === 9) {
        return {
          arsenalHelmetKey: 'helmCrimsonDemonLord',
          arsenalWeaponKey: 'wSwordLava',
        };
      }
      if (v === 10) {
        return {
          arsenalHelmetKey: 'helmPurpleDragon',
          arsenalWeaponKey: 'wSwordPurpleSaw',
        };
      }
      if (v === 11) {
        return {
          arsenalHelmetKey: 'helmGoldDragonJaw',
          arsenalWeaponKey: 'wHammerPinkCrystal',
        };
      }
      if (v === 12) {
        return {
          arsenalHelmetKey: 'helmGoldCobra',
          arsenalWeaponKey: 'wStaffCobra',
        };
      }
      if (v === 13) {
        return {
          arsenalHelmetKey: 'helmBoneMultiHorn',
          arsenalWeaponKey: 'wBoneClub',
        };
      }
      if (v === 14) {
        return {
          arsenalHelmetKey: 'helmSilverGoldPlume',
          arsenalWeaponKey: 'wSpearSilverGlaive',
        };
      }
      return {
        arsenalHelmetKey: 'helmValkyrieGold',
        arsenalWeaponKey: 'wSwordAzureWing',
      };
    }

    case 'mage': {
      if (isElite) {
        const emVar = id % 4;
        if (emVar === 0) {
          return {
            arsenalHelmetKey: 'helmPurpleCrown',
            legacyWeapon: isSwinging ? 'gearStaffPinkGlow' : 'gearStaffGold',
            legacyWeaponTargetH: 18,
          };
        }
        if (emVar === 1) {
          return {
            legacyHelmet: 'gearHatMageRed',
            legacyWeapon: isSwinging ? 'gearStaffPinkGlow' : 'gearStaffGold',
            legacyWeaponTargetH: 18,
          };
        }
        if (emVar === 2) {
          return {
            arsenalHelmetKey: 'helmMageRedCap',
            legacyWeapon: isSwinging ? 'gearStaffPinkGlow' : 'gearStaffGold',
            legacyWeaponTargetH: 18,
          };
        }
        return {
          arsenalHelmetKey: 'helmMageBlackCap',
          legacyWeapon: isSwinging ? 'gearStaffArcaneGlow' : 'gearStaffGold',
          legacyWeaponTargetH: 18,
        };
      }
      const mVar = id % 4;
      if (mVar === 0) {
        return {
          legacyHelmet: 'gearHatMageBlue',
          legacyWeapon: isSwinging ? 'gearStaffIceGlow' : 'gearStaffBlue',
          legacyWeaponTargetH: 17,
        };
      }
      if (mVar === 1) {
        return {
          arsenalHelmetKey: 'helmMagePurple',
          arsenalWeaponKey: isSwinging ? undefined : 'wStaffCobra',
          legacyWeapon: isSwinging ? 'gearStaffArcaneGlow' : 'gearStaffWood',
          legacyWeaponTargetH: 17,
        };
      }
      if (mVar === 2) {
        return {
          arsenalHelmetKey: 'helmMageBlueCap',
          legacyWeapon: isSwinging ? 'gearStaffIceGlow' : 'gearStaffBlue',
          legacyWeaponTargetH: 17,
        };
      }
      return {
        legacyHelmet: 'gearHatMageGray',
        legacyWeapon: isSwinging ? 'gearStaffArcaneGlow' : 'gearStaffWood',
        legacyWeaponTargetH: 17,
      };
    }

    case 'priest': {
      const isHealing = (extra?.healPulseTimer ?? 99) <= 0.85;
      return id % 2 === 0
        ? {
            legacyHelmet: 'gearHatPriest',
            legacyWeapon: isHealing ? 'gearMacePriestGlow' : 'gearMacePriest',
            legacyWeaponTargetH: 17,
          }
        : {
            arsenalHelmetKey: 'helmPriestCrown',
            legacyWeapon: isHealing ? 'gearMacePriestGlow' : 'gearMacePriest',
            legacyWeaponTargetH: 17,
          };
    }

    case 'bomber': {
      const bVar = id % 5;
      if (isElite) {
        return {
          arsenalHelmetKey: 'helmBombIron',
          arsenalWeaponKey:
            bVar === 0 ? 'wBombRed' : bVar === 1 ? 'wBombSpike' : bVar === 2 ? 'wBombRedStripe' : 'wBombGoldBand',
        };
      }
      return {
        arsenalHelmetKey: bVar === 0 ? 'helmBombIron' : bVar === 1 ? 'helmKettle' : bVar === 3 ? 'helmIronBucket' : undefined,
        arsenalWeaponKey:
          bVar === 0
            ? 'wBombIron'
            : bVar === 1
            ? 'wBombSpike'
            : bVar === 3
            ? 'wBombEggTan'
            : bVar === 4
            ? 'wBombGoldBand'
            : undefined,
        legacyWeapon: bVar === 2 ? 'gearRocketDark' : undefined,
        legacyWeaponTargetH: 19,
      };
    }

    case 'kamikaze': {
      const isArmed = (extra?.fuseTimer ?? 0) > 0;
      const kVar = id % 3;
      return {
        arsenalHelmetKey: kVar === 0 ? 'helmBarrelTnt' : isElite ? 'helmRedBlack' : undefined,
        arsenalWeaponKey: isArmed || kVar === 0 ? 'wBombDynamite' : kVar === 1 ? 'wBombBarrel' : undefined,
        legacyWeapon: kVar === 2 ? (isArmed || isElite ? 'gearRocketRed' : 'gearRocketDark') : undefined,
        legacyWeaponTargetH: 19,
      };
    }

    case 'burrower': {
      return {
        arsenalHelmetKey: 'helmDrillMiner',
        arsenalWeaponKey: isElite ? 'wHammerIron' : undefined,
        fallbackCanvasPickaxe: !isElite,
      };
    }

    case 'grunt':
    default: {
      if (isElite) {
        const eVar = id % 22;
        if (eVar === 0) return { arsenalHelmetKey: 'helmSpartanBlue', arsenalWeaponKey: 'wSwordCrimson' };
        if (eVar === 1) return { arsenalHelmetKey: 'helmDarkWolf', arsenalWeaponKey: 'wAxeDouble' };
        if (eVar === 2) return { arsenalHelmetKey: 'helmSamurai', arsenalWeaponKey: 'wSwordKatana' };
        if (eVar === 3) return { arsenalHelmetKey: 'helmGoldHorn', arsenalWeaponKey: 'wSpearDragon' };
        if (eVar === 4) return { legacyHelmet: 'gearHelmViking', legacyWeapon: 'gearSaberFull', legacyWeaponTargetH: 12 };
        if (eVar === 5) return { arsenalHelmetKey: 'helmPurpleCrown', arsenalWeaponKey: 'wSwordVoid' };
        if (eVar === 6) return { arsenalHelmetKey: 'helmTealBucket', arsenalWeaponKey: 'wAxeCrystal' };
        if (eVar === 7) return { arsenalHelmetKey: 'helmGoldDemon', arsenalWeaponKey: 'wSpearFlame' };
        if (eVar === 8) return { arsenalHelmetKey: 'helmBluePlume', arsenalWeaponKey: 'wSwordSawtooth' };
        if (eVar === 9) return { arsenalHelmetKey: 'helmRedDragonGoggle', arsenalWeaponKey: 'wSwordCrimson' };
        if (eVar === 10) return { arsenalHelmetKey: 'helmWingedBlue', arsenalWeaponKey: 'wSpearDragon' };
        if (eVar === 11) return { arsenalHelmetKey: 'helmEmeraldHorn', arsenalWeaponKey: 'wSpearVenom' };
        if (eVar === 12) return { arsenalHelmetKey: 'helmEmeraldSpike', arsenalWeaponKey: 'wBoneClub' };
        if (eVar === 13) return { arsenalHelmetKey: 'helmMintKnight', arsenalWeaponKey: 'wAxeFrostJade' };
        if (eVar === 14) return { arsenalHelmetKey: 'helmSteelWingGem', arsenalWeaponKey: 'wAxeSteelTwin' };
        if (eVar === 15) return { arsenalHelmetKey: 'helmBlueValkyrie', arsenalWeaponKey: 'wSapphireLance' };
        if (eVar === 16) return { arsenalHelmetKey: 'helmShadowCrest', arsenalWeaponKey: 'wSwordPurpleSaw' };
        if (eVar === 17) return { arsenalHelmetKey: 'helmSilverGoldPlume', arsenalWeaponKey: 'wSpearSilverGlaive' };
        if (eVar === 18) return { arsenalHelmetKey: 'helmPharaohGold', arsenalWeaponKey: 'wStaffCobra' };
        if (eVar === 19) return { arsenalHelmetKey: 'helmSteelGemVisor', arsenalWeaponKey: 'wHammerBeak' };
        if (eVar === 20) return { arsenalHelmetKey: 'helmBlueGuard', arsenalWeaponKey: 'wSpearBarbed' };
        return { arsenalHelmetKey: 'helmTealKnight', arsenalWeaponKey: 'wSwordFrost' };
      }

      const gVar = id % 22;
      if (gVar === 0) return { arsenalHelmetKey: 'helmIronVisor', arsenalWeaponKey: 'wSwordShort' };
      if (gVar === 1) return { arsenalHelmetKey: 'helmKettle', arsenalWeaponKey: 'wSpearWood' };
      if (gVar === 2) return { arsenalHelmetKey: 'helmCowboy', arsenalWeaponKey: 'wSwordScimitar' };
      if (gVar === 3) return { arsenalHelmetKey: 'helmNinja', arsenalWeaponKey: 'wSwordKatana' };
      if (gVar === 4) return { arsenalHelmetKey: 'helmVikingHorn', arsenalWeaponKey: 'wAxeIron' };
      if (gVar === 5) return { legacyHelmet: 'gearHelmViking', arsenalWeaponKey: 'wSwordBroad' };
      if (gVar === 6) return { arsenalHelmetKey: 'helmIronBucket', arsenalWeaponKey: 'wHammerIron' };
      if (gVar === 7) return { arsenalHelmetKey: 'helmConquistador', arsenalWeaponKey: 'wSpearTrident' };
      if (gVar === 8) return { arsenalHelmetKey: 'helmHornIron', arsenalWeaponKey: 'wSwordScimitar' };
      if (gVar === 9) return { arsenalHelmetKey: 'helmFeatherChief', arsenalWeaponKey: 'wSwordEmerald' };
      if (gVar === 10) return { arsenalHelmetKey: 'helmIronSpiked', arsenalWeaponKey: 'wAxeIron' };
      if (gVar === 11) return { arsenalHelmetKey: 'helmSilverPlate', arsenalWeaponKey: 'wSwordSilverShort' };
      if (gVar === 12) return { arsenalHelmetKey: 'helmSilverRam', arsenalWeaponKey: 'wAxeAnvil' };
      if (gVar === 13) return { arsenalHelmetKey: 'helmGoldWingBand', arsenalWeaponKey: 'wSpearBasicWood' };
      if (gVar === 14) return { arsenalHelmetKey: 'helmSpikedBand', arsenalWeaponKey: 'wSpearLance' };
      if (gVar === 15) return { arsenalHelmetKey: 'helmMintVisor', arsenalWeaponKey: 'wAxeCrescent' };
      if (gVar === 16) return { arsenalHelmetKey: 'helmShadowBand', arsenalWeaponKey: 'wSpearArrowTip' };
      if (gVar === 17) return { arsenalHelmetKey: 'helmBlueGuard', arsenalWeaponKey: 'wSpearBarbed' };
      if (gVar === 18) return { arsenalHelmetKey: 'helmSteelGemVisor', arsenalWeaponKey: 'wHammerBeak' };
      if (gVar === 19) return { arsenalHelmetKey: 'helmPharaohGold', arsenalWeaponKey: 'wSapphireLance' };
      if (gVar === 20) return { arsenalHelmetKey: 'helmEmeraldSpike', arsenalWeaponKey: 'wAxeFrostJade' };
      return { arsenalHelmetKey: 'helmKnightBlue', arsenalWeaponKey: 'wSwordBroad' };
    }
  }
}

export function getAllArsenalSpriteEntries(): Array<{ key: string; url: string }> {
  const entries: Array<{ key: string; url: string }> = [];
  const seen = new Set<string>();
  const add = (key: string, url: string) => {
    if (seen.has(key)) return;
    seen.add(key);
    entries.push({ key, url });
  };

  for (const w of ARSENAL_WEAPONS) {
    add(w.id, w.spriteUrl);
    add(w.spriteUrl, w.spriteUrl);
    if (w.shaftSpec) {
      add(w.shaftSpec.midUrl, w.shaftSpec.midUrl);
      add(w.shaftSpec.endUrl, w.shaftSpec.endUrl);
    }
  }
  for (const [k, v] of Object.entries(ENEMY_ARSENAL_HELMETS)) {
    add(k, v.url);
    add(v.url, v.url);
  }
  for (const [k, v] of Object.entries(ENEMY_ARSENAL_WEAPONS)) {
    add(k, v.url);
    add(v.url, v.url);
    const spec = v.isHeadOnly ? getShaftSpecForUrl(v.url) : undefined;
    if (spec) {
      add(spec.midUrl, spec.midUrl);
      add(spec.endUrl, spec.endUrl);
    }
  }
  add('shurikenWhite', SHURIKEN_SPRITE_URLS.white);
  add('shurikenRed', SHURIKEN_SPRITE_URLS.red);
  add('shurikenGold', SHURIKEN_SPRITE_URLS.gold);
  return entries;
}
