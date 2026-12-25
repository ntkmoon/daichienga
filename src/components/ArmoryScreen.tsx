import { useMemo, useState } from 'react';
import { ArrowLeft, Check, HardHat, Shield, Sword } from 'lucide-react';
import {
  COSTUME_MAP,
  COSTUMES,
  GAME_ASSETS,
} from '../game/constants';
import {
  ARSENAL_HELMETS,
  getEquippedHelmetDef,
  HELMET_CATEGORY_LABELS,
} from '../game/helmets';
import { sound } from '../game/sound';
import {
  ArsenalHelmetCategory,
  ArsenalWeaponCategory,
  CostumeId,
  PlayerSaveData,
} from '../game/types';
import {
  ARSENAL_WEAPONS,
  getEquippedWeaponDef,
  WEAPON_ARCHETYPE_PROFILES,
  WEAPON_CATEGORY_LABELS,
  WEAPON_RARITY_META,
} from '../game/weapons';
import { getWeaponSkillDefs } from '../game/weaponSkills';
import { RoosterPreview } from './RoosterPreview';
import { GoldBadge, SpriteNumber } from './SpriteDigits';

interface ArmoryScreenProps {
  saveData: PlayerSaveData;
  onBuyCostume: (id: CostumeId, cost: number) => void;
  onEquipCostume: (id: CostumeId) => void;
  onBuyWeapon: (id: string, cost: number) => void;
  onEquipWeapon: (id: string) => void;
  onBuyHelmet: (id: string, cost: number) => void;
  onEquipHelmet: (id: string) => void;
  onBack: () => void;
}

const CATEGORIES: Array<ArsenalWeaponCategory | 'all'> = [
  'all',
  'sword',
  'spear',
  'axe',
  'hammer',
  'dagger',
];

const HELMET_CATEGORIES: Array<ArsenalHelmetCategory | 'all'> = [
  'all',
  'light',
  'knight',
  'heavy',
  'boss',
];

export function ArmoryScreen({
  saveData,
  onBuyCostume,
  onEquipCostume,
  onBuyWeapon,
  onEquipWeapon,
  onBuyHelmet,
  onEquipHelmet,
  onBack,
}: ArmoryScreenProps) {
  const [activeTab, setActiveTab] = useState<'weapons' | 'helmets' | 'costumes'>('weapons');
  const [category, setCategory] = useState<ArsenalWeaponCategory | 'all'>('all');
  const [helmetCategory, setHelmetCategory] = useState<ArsenalHelmetCategory | 'all'>('all');
  const [previewWeaponId, setPreviewWeaponId] = useState<string>(saveData.equippedWeaponId);
  const [previewHelmetId, setPreviewHelmetId] = useState<string>(saveData.equippedHelmetId);

  const equippedCostume = COSTUME_MAP[saveData.equippedCostume] || COSTUMES[0];
  const equippedWeapon = getEquippedWeaponDef(saveData.equippedWeaponId);
  const previewWeapon = getEquippedWeaponDef(previewWeaponId);
  const equippedHelmet = getEquippedHelmetDef(saveData.equippedHelmetId);
  const previewHelmet = getEquippedHelmetDef(previewHelmetId);

  const filteredWeapons = useMemo(() => {
    if (category === 'all') return ARSENAL_WEAPONS;
    return ARSENAL_WEAPONS.filter((w) => w.category === category);
  }, [category]);

  const filteredHelmets = useMemo(() => {
    if (helmetCategory === 'all') return ARSENAL_HELMETS;
    return ARSENAL_HELMETS.filter((h) => h.category === helmetCategory);
  }, [helmetCategory]);

  const previewWeaponSkills = getWeaponSkillDefs(previewWeapon);

  const previewOwned = saveData.unlockedWeapons.includes(previewWeapon.id);
  const previewEquipped = saveData.equippedWeaponId === previewWeapon.id;
  const previewCanBuy = !previewOwned && saveData.gold >= previewWeapon.cost;
  const previewRarity = WEAPON_RARITY_META[previewWeapon.rarity];

  const previewHelmOwned = saveData.unlockedHelmets.includes(previewHelmet.id);
  const previewHelmEquipped = saveData.equippedHelmetId === previewHelmet.id;
  const previewHelmCanBuy = !previewHelmOwned && saveData.gold >= previewHelmet.cost;
  const previewHelmRarity = WEAPON_RARITY_META[previewHelmet.rarity];

  return (
    <div className="min-h-dvh bg-[#0c111a] text-slate-100 p-3 sm:p-6 p-safe relative overflow-x-hidden">
      <img
        src={GAME_ASSETS.groundFortress}
        alt=""
        className="absolute inset-0 w-full h-full object-cover opacity-20 blur-[2px] pointer-events-none"
      />

      <div className="relative z-10 max-w-6xl mx-auto space-y-5">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="min-h-[42px] px-3.5 py-2 rounded-lg bg-[#181e29] hover:bg-[#222b3a] border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              Quay Lại
            </button>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-amber-400">
                KHO TRANG BỊ &amp; VŨ KHÍ
              </h1>
              <p className="text-xs text-slate-400">
                Vũ khí: {saveData.unlockedWeapons.length}/{ARSENAL_WEAPONS.length} (
                <span className="text-amber-300 font-bold">{equippedWeapon.name}</span>) · Mũ:{' '}
                {saveData.unlockedHelmets.length}/{ARSENAL_HELMETS.length} (
                <span className="text-emerald-300 font-bold">{equippedHelmet.name}</span>)
              </p>
            </div>
          </div>

          <GoldBadge amount={saveData.gold} />
        </div>

        {/* Main Tabs */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => {
              sound.dodge();
              setActiveTab('weapons');
            }}
            className={`px-5 py-2.5 rounded-xl border-2 text-sm font-extrabold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'weapons'
                ? 'bg-amber-400 border-amber-200 text-slate-950 shadow-lg shadow-amber-500/20'
                : 'bg-[#131a26]/90 border-slate-700 text-slate-300 hover:border-amber-400/60'
            }`}
          >
            <Sword className="w-4 h-4" />
            <span>Kho Vũ Khí ({ARSENAL_WEAPONS.length})</span>
          </button>

          <button
            onClick={() => {
              sound.dodge();
              setActiveTab('helmets');
            }}
            className={`px-5 py-2.5 rounded-xl border-2 text-sm font-extrabold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'helmets'
                ? 'bg-emerald-400 border-emerald-200 text-slate-950 shadow-lg shadow-emerald-500/20'
                : 'bg-[#131a26]/90 border-slate-700 text-slate-300 hover:border-emerald-400/60'
            }`}
          >
            <HardHat className="w-4 h-4" />
            <span>Mũ Phòng Thủ ({ARSENAL_HELMETS.length})</span>
          </button>

          <button
            onClick={() => {
              sound.dodge();
              setActiveTab('costumes');
            }}
            className={`px-5 py-2.5 rounded-xl border-2 text-sm font-extrabold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'costumes'
                ? 'bg-sky-400 border-sky-200 text-slate-950 shadow-lg shadow-sky-500/20'
                : 'bg-[#131a26]/90 border-slate-700 text-slate-300 hover:border-sky-400/60'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>Trang Phục &amp; Kỹ Năng ({COSTUMES.length})</span>
          </button>
        </div>

        {activeTab === 'weapons' ? (
          <div className="space-y-5">
            {/* Hero Live Weapon Preview Spotlight */}
            <div
              className={`bg-[#101826]/95 border-2 ${previewRarity.border} rounded-2xl p-4 sm:p-5 grid grid-cols-1 md:grid-cols-[200px_1fr_auto] gap-5 items-center ${previewRarity.glow}`}
            >
              <div className="mx-auto flex flex-col items-center justify-center bg-slate-950/70 border border-slate-800 rounded-xl p-2 w-[184px] h-[156px]">
                <RoosterPreview
                  costume={equippedCostume}
                  weaponDef={previewWeapon}
                  helmetDef={equippedHelmet}
                  width={158}
                  height={138}
                />
              </div>

              <div className="space-y-2.5 text-center md:text-left">
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-extrabold uppercase tracking-wide ${previewRarity.badgeBg}`}
                  >
                    {previewRarity.label}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[11px] font-bold">
                    {WEAPON_CATEGORY_LABELS[previewWeapon.category]}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-400/30 text-amber-200 text-[11px] font-semibold">
                    {WEAPON_ARCHETYPE_PROFILES[previewWeapon.category].traitShort}
                  </span>
                  {previewEquipped && (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/60 text-emerald-300 text-[11px] font-extrabold inline-flex items-center gap-1">
                      <Check className="w-3 h-3" /> ĐANG CẦM
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-center md:justify-start gap-3">
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                    {previewWeapon.name}
                  </h2>
                  <img
                    src={previewWeapon.spriteUrl}
                    alt={previewWeapon.name}
                    className="h-9 w-auto object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
                  />
                </div>

                <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
                  {previewWeapon.description}
                </p>

                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 pt-1 text-xs font-mono-num font-bold">
                  <span className="px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300">
                    +{previewWeapon.atkBonus} ATT
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300">
                    +{previewWeapon.critBonusPct}% CRI
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-lg border ${
                      previewWeapon.speedBonusPct >= 0
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-slate-800 border-slate-700 text-slate-300'
                    }`}
                  >
                    {previewWeapon.speedBonusPct >= 0
                      ? `+${previewWeapon.speedBonusPct}% SPD`
                      : `${previewWeapon.speedBonusPct}% SPD`}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-sky-500/15 border border-sky-500/40 text-sky-300">
                    +{previewWeapon.reachBonus} Tầm đánh
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-purple-500/15 border border-purple-500/40 text-purple-300">
                    x{previewWeapon.knockbackMult.toFixed(2)} Đẩy lùi
                  </span>
                </div>

                {/* Weapon Skills (1-2 unique skills per weapon, swap counts as a skill) */}
                <div className="pt-2 space-y-1.5">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                    Kỹ Năng Vũ Khí ({previewWeaponSkills.length}/2)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {previewWeaponSkills.map((sk, idx) => (
                      <div
                        key={sk.id}
                        className="flex items-center gap-2.5 rounded-xl bg-slate-950/80 border border-slate-700/80 px-2.5 py-2 text-left"
                      >
                        <div className="relative w-10 h-10 shrink-0 flex items-center justify-center">
                          <img
                            src={sk.btnBgUrl}
                            alt=""
                            className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                          />
                          <img
                            src={sk.iconUrl}
                            alt={sk.name}
                            className="relative z-10 w-5 h-5 object-contain mix-blend-screen pointer-events-none"
                          />
                          <span
                            className="absolute -bottom-0.5 right-0 z-20 text-[9px] font-black text-amber-200 leading-none"
                            style={{ textShadow: '0 1px 0 #000, -1px 0 0 #000, 1px 0 0 #000, 0 -1px 0 #000' }}
                          >
                            {idx === 0 ? 'Q' : 'E'}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-extrabold text-white truncate">
                              {sk.name}
                            </span>
                            {sk.isSwap && (
                              <span className="px-1.5 py-0.2 rounded bg-amber-500/20 border border-amber-400/50 text-[9px] font-extrabold text-amber-300">
                                Đổi Vũ Khí
                              </span>
                            )}
                            <span className="text-[10px] font-mono-num text-slate-400">
                              {sk.cooldownSec}s
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 leading-snug line-clamp-2">
                            {sk.description}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-center gap-2 min-w-[160px]">
                {previewEquipped ? (
                  <div className="w-full px-5 py-3 rounded-xl bg-emerald-600/25 border-2 border-emerald-400/70 text-emerald-300 font-extrabold text-sm flex items-center justify-center gap-1.5">
                    <Check className="w-4 h-4" />
                    ĐANG TRANG BỊ
                  </div>
                ) : previewOwned ? (
                  <button
                    onClick={() => {
                      sound.pickup(false);
                      onEquipWeapon(previewWeapon.id);
                    }}
                    className="w-full px-5 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 border-2 border-sky-200 text-slate-950 font-extrabold text-sm transition-transform active:scale-95 cursor-pointer"
                  >
                    TRANG BỊ NGAY
                  </button>
                ) : (
                  <>
                    <div className="font-mono-num text-sm font-extrabold text-amber-300 flex items-center gap-1.5">
                      <img src={GAME_ASSETS.goldCoin} alt="" className="w-4 h-4 object-contain" />
                      {previewWeapon.cost.toLocaleString('vi-VN')} G
                    </div>
                    <button
                      onClick={() => {
                        if (!previewCanBuy) return;
                        sound.stageClear();
                        onBuyWeapon(previewWeapon.id, previewWeapon.cost);
                      }}
                      disabled={!previewCanBuy}
                      className="w-full px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 disabled:border-slate-700 border-2 border-amber-200 text-slate-950 font-extrabold text-sm transition-transform active:scale-95 cursor-pointer disabled:cursor-not-allowed"
                    >
                      {previewCanBuy ? 'MUA & TRANG BỊ' : 'CHƯA ĐỦ VÀNG'}
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Category Filters */}
            <div className="flex flex-wrap items-center gap-2">
              {CATEGORIES.map((cat) => {
                const active = category === cat;
                const count =
                  cat === 'all'
                    ? ARSENAL_WEAPONS.length
                    : ARSENAL_WEAPONS.filter((w) => w.category === cat).length;
                return (
                  <button
                    key={cat}
                    onClick={() => {
                      sound.dodge();
                      setCategory(cat);
                    }}
                    className={`px-3.5 py-1.5 rounded-lg border text-xs font-extrabold transition-colors cursor-pointer ${
                      active
                        ? 'bg-sky-500 text-slate-950 border-sky-200'
                        : 'bg-[#121926]/90 text-slate-300 border-slate-700 hover:border-sky-400/60'
                    }`}
                  >
                    {WEAPON_CATEGORY_LABELS[cat]} ({count})
                  </button>
                );
              })}
            </div>

            {/* Weapons Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
              {filteredWeapons.map((w) => {
                const owned = saveData.unlockedWeapons.includes(w.id);
                const isEq = saveData.equippedWeaponId === w.id;
                const isSelected = previewWeapon.id === w.id;
                const canBuy = !owned && saveData.gold >= w.cost;
                const rMeta = WEAPON_RARITY_META[w.rarity];

                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => {
                      sound.dodge();
                      setPreviewWeaponId(w.id);
                    }}
                    className={`text-left rounded-xl p-3 border-2 transition-all flex flex-col justify-between gap-2.5 cursor-pointer bg-[#121a28]/95 ${
                      isSelected
                        ? `${rMeta.border} ring-2 ring-amber-300/70 -translate-y-0.5`
                        : isEq
                        ? 'border-emerald-400/90'
                        : `${rMeta.border} hover:-translate-y-0.5`
                    } ${rMeta.glow}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${rMeta.badgeBg}`}
                      >
                        {rMeta.label}
                      </span>
                      {isEq ? (
                        <span className="text-[10px] font-extrabold text-emerald-300 inline-flex items-center gap-0.5">
                          <Check className="w-3 h-3" /> ĐANG CẦM
                        </span>
                      ) : owned ? (
                        <span className="text-[10px] font-bold text-sky-300">ĐÃ CÓ</span>
                      ) : (
                        <span className="text-[10px] font-mono-num font-bold text-amber-300 inline-flex items-center gap-1">
                          <img src={GAME_ASSETS.goldCoin} alt="" className="w-3 h-3 object-contain" />
                          {w.cost.toLocaleString('vi-VN')}
                        </span>
                      )}
                    </div>

                    {/* Weapon Sprite Stage */}
                    <div className="h-16 rounded-lg bg-slate-950/75 border border-slate-800/90 flex items-center justify-center px-2">
                      <img
                        src={w.spriteUrl}
                        alt={w.name}
                        className="max-h-12 max-w-[92%] object-contain drop-shadow-[0_3px_6px_rgba(0,0,0,0.9)]"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="text-xs sm:text-sm font-bold text-white truncate">
                        {w.name}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-mono-num font-bold text-slate-300">
                        <span className="text-rose-300">+{w.atkBonus} ATT</span>
                        <span className="text-amber-300">+{w.critBonusPct}% CRI</span>
                        <span className="text-sky-300">+{w.reachBonus} Tầm</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1 pt-0.5">
                        {getWeaponSkillDefs(w).map((sk, sIdx) => (
                          <span
                            key={sk.id}
                            className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold border truncate max-w-full ${
                              sk.isSwap
                                ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
                                : 'bg-slate-800/90 border-slate-700 text-sky-200'
                            }`}
                          >
                            {sIdx === 0 ? 'Q' : 'E'}: {sk.shortName}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="pt-1">
                      {isEq ? (
                        <div className="w-full py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 text-[11px] font-extrabold text-center">
                          Đang Sử Dụng
                        </div>
                      ) : owned ? (
                        <span
                          onClick={(ev) => {
                            ev.stopPropagation();
                            sound.pickup(false);
                            onEquipWeapon(w.id);
                            setPreviewWeaponId(w.id);
                          }}
                          className="block w-full py-1.5 rounded-lg bg-sky-500/90 hover:bg-sky-400 text-slate-950 text-[11px] font-extrabold text-center transition-colors"
                        >
                          Trang Bị
                        </span>
                      ) : (
                        <span
                          onClick={(ev) => {
                            ev.stopPropagation();
                            setPreviewWeaponId(w.id);
                            if (!canBuy) return;
                            sound.stageClear();
                            onBuyWeapon(w.id, w.cost);
                          }}
                          className={`block w-full py-1.5 rounded-lg text-[11px] font-extrabold text-center transition-colors ${
                            canBuy
                              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                              : 'bg-slate-800 text-slate-500'
                          }`}
                        >
                          {canBuy ? 'Mua Ngay' : 'Thiếu Vàng'}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : activeTab === 'helmets' ? (
          <div className="space-y-5">
            {/* Hero Live Helmet Preview Spotlight */}
            <div
              className={`bg-[#101826]/95 border-2 ${previewHelmRarity.border} rounded-2xl p-4 sm:p-5 grid grid-cols-1 md:grid-cols-[200px_1fr_auto] gap-5 items-center ${previewHelmRarity.glow}`}
            >
              <div className="mx-auto flex flex-col items-center justify-center bg-slate-950/70 border border-slate-800 rounded-xl p-2 w-[184px] h-[156px]">
                <RoosterPreview
                  costume={equippedCostume}
                  weaponDef={equippedWeapon}
                  helmetDef={previewHelmet}
                  width={158}
                  height={138}
                />
              </div>

              <div className="space-y-2.5 text-center md:text-left">
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-extrabold uppercase tracking-wide ${previewHelmRarity.badgeBg}`}
                  >
                    {previewHelmRarity.label}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[11px] font-bold">
                    {HELMET_CATEGORY_LABELS[previewHelmet.category]}
                  </span>
                  {previewHelmEquipped && (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/60 text-emerald-300 text-[11px] font-extrabold inline-flex items-center gap-1">
                      <Check className="w-3 h-3" /> ĐANG ĐỘI
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-center md:justify-start gap-3">
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                    {previewHelmet.name}
                  </h2>
                  <img
                    src={previewHelmet.spriteUrl}
                    alt={previewHelmet.name}
                    className="h-10 w-auto object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
                  />
                </div>

                <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
                  {previewHelmet.description}
                </p>

                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 pt-1 text-xs font-mono-num font-bold">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300">
                    +{previewHelmet.hpBonus} HP
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-sky-500/15 border border-sky-500/40 text-sky-300">
                    +{previewHelmet.armorPct}% GIÁP
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/40 text-cyan-300">
                    +{previewHelmet.blockChancePct}% ĐỠ
                  </span>
                  {previewHelmet.speedBonusPct !== 0 && (
                    <span
                      className={`px-2.5 py-1 rounded-lg border ${
                        previewHelmet.speedBonusPct > 0
                          ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                          : 'bg-slate-800 border-slate-700 text-slate-300'
                      }`}
                    >
                      {previewHelmet.speedBonusPct > 0
                        ? `+${previewHelmet.speedBonusPct}% SPD`
                        : `${previewHelmet.speedBonusPct}% SPD`}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-col items-center gap-2 min-w-[160px]">
                {previewHelmEquipped ? (
                  <div className="w-full px-5 py-3 rounded-xl bg-emerald-600/25 border-2 border-emerald-400/70 text-emerald-300 font-extrabold text-sm flex items-center justify-center gap-1.5">
                    <Check className="w-4 h-4" />
                    ĐANG TRANG BỊ
                  </div>
                ) : previewHelmOwned ? (
                  <button
                    onClick={() => {
                      sound.pickup(false);
                      onEquipHelmet(previewHelmet.id);
                    }}
                    className="w-full px-5 py-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 border-2 border-emerald-200 text-slate-950 font-extrabold text-sm transition-transform active:scale-95 cursor-pointer"
                  >
                    TRANG BỊ NGAY
                  </button>
                ) : (
                  <>
                    <div className="font-mono-num text-sm font-extrabold text-amber-300 flex items-center gap-1.5">
                      <img src={GAME_ASSETS.goldCoin} alt="" className="w-4 h-4 object-contain" />
                      {previewHelmet.cost.toLocaleString('vi-VN')} G
                    </div>
                    <button
                      onClick={() => {
                        if (!previewHelmCanBuy) return;
                        sound.stageClear();
                        onBuyHelmet(previewHelmet.id, previewHelmet.cost);
                      }}
                      disabled={!previewHelmCanBuy}
                      className="w-full px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 disabled:border-slate-700 border-2 border-amber-200 text-slate-950 font-extrabold text-sm transition-transform active:scale-95 cursor-pointer disabled:cursor-not-allowed"
                    >
                      {previewHelmCanBuy ? 'MUA & TRANG BỊ' : 'CHƯA ĐỦ VÀNG'}
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Helmet Category Filters */}
            <div className="flex flex-wrap items-center gap-2">
              {HELMET_CATEGORIES.map((cat) => {
                const active = helmetCategory === cat;
                const count =
                  cat === 'all'
                    ? ARSENAL_HELMETS.length
                    : ARSENAL_HELMETS.filter((h) => h.category === cat).length;
                return (
                  <button
                    key={cat}
                    onClick={() => {
                      sound.dodge();
                      setHelmetCategory(cat);
                    }}
                    className={`px-3.5 py-1.5 rounded-lg border text-xs font-extrabold transition-colors cursor-pointer ${
                      active
                        ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                        : 'bg-[#121926]/90 text-slate-300 border-slate-700 hover:border-emerald-400/60'
                    }`}
                  >
                    {HELMET_CATEGORY_LABELS[cat]} ({count})
                  </button>
                );
              })}
            </div>

            {/* Helmets Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
              {filteredHelmets.map((h) => {
                const owned = saveData.unlockedHelmets.includes(h.id);
                const isEq = saveData.equippedHelmetId === h.id;
                const isSelected = previewHelmet.id === h.id;
                const canBuy = !owned && saveData.gold >= h.cost;
                const rMeta = WEAPON_RARITY_META[h.rarity];

                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => {
                      sound.dodge();
                      setPreviewHelmetId(h.id);
                    }}
                    className={`text-left rounded-xl p-3 border-2 transition-all flex flex-col justify-between gap-2.5 cursor-pointer bg-[#121a28]/95 ${
                      isSelected
                        ? `${rMeta.border} ring-2 ring-emerald-300/70 -translate-y-0.5`
                        : isEq
                        ? 'border-emerald-400/90'
                        : `${rMeta.border} hover:-translate-y-0.5`
                    } ${rMeta.glow}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${rMeta.badgeBg}`}
                      >
                        {rMeta.label}
                      </span>
                      {isEq ? (
                        <span className="text-[10px] font-extrabold text-emerald-300 inline-flex items-center gap-0.5">
                          <Check className="w-3 h-3" /> ĐANG ĐỘI
                        </span>
                      ) : owned ? (
                        <span className="text-[10px] font-bold text-sky-300">ĐÃ CÓ</span>
                      ) : (
                        <span className="text-[10px] font-mono-num font-bold text-amber-300 inline-flex items-center gap-1">
                          <img src={GAME_ASSETS.goldCoin} alt="" className="w-3 h-3 object-contain" />
                          {h.cost.toLocaleString('vi-VN')}
                        </span>
                      )}
                    </div>

                    {/* Helmet Sprite Stage */}
                    <div className="h-16 rounded-lg bg-slate-950/75 border border-slate-800/90 flex items-center justify-center px-2">
                      <img
                        src={h.spriteUrl}
                        alt={h.name}
                        className="max-h-12 max-w-[92%] object-contain drop-shadow-[0_3px_6px_rgba(0,0,0,0.9)]"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="text-xs sm:text-sm font-bold text-white truncate">
                        {h.name}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-mono-num font-bold text-slate-300">
                        <span className="text-emerald-300">+{h.hpBonus} HP</span>
                        <span className="text-sky-300">+{h.armorPct}% GIÁP</span>
                        <span className="text-cyan-300">+{h.blockChancePct}% ĐỠ</span>
                      </div>
                    </div>

                    <div className="pt-1">
                      {isEq ? (
                        <div className="w-full py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 text-[11px] font-extrabold text-center">
                          Đang Sử Dụng
                        </div>
                      ) : owned ? (
                        <span
                          onClick={(ev) => {
                            ev.stopPropagation();
                            sound.pickup(false);
                            onEquipHelmet(h.id);
                            setPreviewHelmetId(h.id);
                          }}
                          className="block w-full py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[11px] font-extrabold text-center transition-colors"
                        >
                          Trang Bị
                        </span>
                      ) : (
                        <span
                          onClick={(ev) => {
                            ev.stopPropagation();
                            setPreviewHelmetId(h.id);
                            if (!canBuy) return;
                            sound.stageClear();
                            onBuyHelmet(h.id, h.cost);
                          }}
                          className={`block w-full py-1.5 rounded-lg text-[11px] font-extrabold text-center transition-colors ${
                            canBuy
                              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                              : 'bg-slate-800 text-slate-500'
                          }`}
                        >
                          {canBuy ? 'Mua Ngay' : 'Thiếu Vàng'}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Character Dash & Weapon Skill Rule Banner */}
            <div className="bg-[#121822]/90 border border-sky-800/60 rounded-xl p-4 flex flex-wrap items-center gap-4">
              <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
                <img
                  src={GAME_ASSETS.btnCircleRed}
                  alt="Lướt"
                  className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                />
                <img
                  src={GAME_ASSETS.iconDashSword}
                  alt=""
                  className="relative z-10 w-6 h-6 object-contain mix-blend-screen pointer-events-none"
                />
              </div>
              <div className="space-y-0.5 min-w-0 flex-1">
                <div className="text-sm font-extrabold text-amber-300">
                  Kỹ năng nhân vật duy nhất: Lướt / Né Đòn [K / Shift]
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Trang phục chỉ tăng chỉ số giáp, máu và sức mạnh — không có kỹ năng sẵn. Tất cả kỹ năng chiến đấu và kỹ năng Đổi vũ khí (tối đa 2 skill/vũ khí) đều đi kèm trực tiếp trên vũ khí bạn trang bị.
                </p>
              </div>
            </div>

            {/* Costume Cards Grid using authentic bg_5 (Gold) & bg_6 (Blue) frames */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {COSTUMES.map((c, index) => {
                const owned = saveData.unlockedCostumes.includes(c.id);
                const isEq = saveData.equippedCostume === c.id;
                const useGoldCard = isEq || c.id === 'golden_champion';
                const frameBg = useGoldCard ? GAME_ASSETS.goldCardFrame : GAME_ASSETS.blueCardFrame;
                const canBuy = !owned && saveData.gold >= c.cost;

                return (
                  <div key={c.id} className="flex flex-col items-center">
                    <div className="relative w-full max-w-[320px] aspect-square select-none">
                      <img
                        src={frameBg}
                        alt={c.name}
                        className="w-full h-full object-fill block rounded-2xl shadow-xl"
                      />

                      {/* No. index */}
                      <div className="absolute top-[2.5%] left-[19%] pointer-events-none">
                        <SpriteNumber value={index + 1} variant="goldRank" digitHeightClass="h-4" />
                      </div>

                      {/* EQUIP badge / Lock badge */}
                      {isEq && (
                        <img
                          src={GAME_ASSETS.badgeEquip}
                          alt="EQUIP"
                          className="absolute top-[3%] right-[4%] h-5 w-auto object-contain drop-shadow pointer-events-none"
                        />
                      )}
                      {!owned && (
                        <img
                          src={GAME_ASSETS.iconLockWinged}
                          alt="Chưa mở"
                          className="absolute top-[2.5%] right-[3.5%] w-7 h-7 object-contain drop-shadow pointer-events-none"
                        />
                      )}

                      {/* Left Circle: Dash (only innate skill) */}
                      <div className="absolute top-[19%] left-[5.5%] w-[24.5%] h-[23%] flex flex-col items-center justify-center text-center px-1 pointer-events-none">
                        <img
                          src={GAME_ASSETS.iconDashSword}
                          alt="Lướt"
                          className="w-7 h-7 object-contain mix-blend-screen"
                        />
                        <span className="text-[9px] font-extrabold text-amber-300 leading-tight mt-0.5">
                          Lướt [K]
                        </span>
                      </div>

                      {/* Center Square: Live Rooster Costume + Equipped Weapon Preview */}
                      <div className="absolute top-[15%] left-[35.5%] w-[29%] h-[27%] flex items-center justify-center pointer-events-none overflow-hidden">
                        <RoosterPreview
                          costume={c}
                          weaponDef={equippedWeapon}
                          width={78}
                          height={78}
                        />
                      </div>

                      {/* Right Circle: Shield Icon & Armor % */}
                      <div className="absolute top-[19%] right-[5.5%] w-[24.5%] h-[23%] flex flex-col items-center justify-center text-center px-1 pointer-events-none">
                        <img
                          src={GAME_ASSETS.iconShield}
                          alt="Giáp"
                          className="w-6 h-6 object-contain mix-blend-screen"
                        />
                        <span className="text-[11px] font-mono-num font-bold text-sky-300 mt-0.5">
                          +{c.armorPct}%
                        </span>
                      </div>

                      {/* Stat values in the 6 dark capsules */}
                      <div className="absolute top-[47%] left-[21%] w-[20%] flex items-center justify-center pointer-events-none">
                        <SpriteNumber
                          value={`+${c.hpBonusPct}%`}
                          variant="green"
                          digitHeightClass="h-2.5"
                        />
                      </div>
                      <div className="absolute top-[53%] left-[21%] w-[20%] text-center font-mono-num text-[11px] font-bold text-amber-300 pointer-events-none">
                        {c.id === 'ninja' ? '+8%' : '+2%'}
                      </div>
                      <div className="absolute top-[59%] left-[21%] w-[20%] text-center font-mono-num text-[11px] font-bold text-sky-300 pointer-events-none">
                        Lướt
                      </div>

                      <div className="absolute top-[47%] left-[72%] w-[21%] text-center font-mono-num text-[11px] font-bold text-rose-300 pointer-events-none">
                        +{c.atkBonusPct}%
                      </div>
                      <div className="absolute top-[53%] left-[72%] w-[21%] text-center font-mono-num text-[11px] font-bold text-slate-200 pointer-events-none">
                        {c.id === 'ninja' ? '+12%' : 'Chuẩn'}
                      </div>
                      <div className="absolute top-[59%] left-[72%] w-[21%] text-center font-mono-num text-[11px] font-bold text-slate-200 pointer-events-none">
                        {c.id === 'wind_monk' ? '+10%' : 'Chuẩn'}
                      </div>

                      {/* Gold bar */}
                      <div className="absolute top-[66.5%] left-[33%] w-[40%] h-[8%] flex items-center justify-center pointer-events-none">
                        <span className="font-mono-num text-xs font-extrabold text-amber-300">
                          {owned ? 'ĐÃ SỞ HỮU' : `${c.cost.toLocaleString('vi-VN')} G`}
                        </span>
                      </div>

                      {/* Bottom Left Button: Buy / Equip / Equipped */}
                      <button
                        onClick={() => {
                          if (isEq) return;
                          if (owned) {
                            sound.pickup(false);
                            onEquipCostume(c.id);
                          } else if (canBuy) {
                            sound.stageClear();
                            onBuyCostume(c.id, c.cost);
                          }
                        }}
                        disabled={!owned && !canBuy}
                        className="absolute bottom-[5.5%] left-[4.5%] w-[44%] h-[15%] rounded-lg flex items-center justify-center text-xs font-extrabold transition-colors cursor-pointer disabled:opacity-50 hover:bg-white/10"
                      >
                        {isEq ? (
                          <span className="flex items-center gap-1.5">
                            <Check className="w-3.5 h-3.5 text-cyan-300" />
                            <img
                              src={GAME_ASSETS.labelEquipCyan}
                              alt="EQUIP"
                              className="h-4 w-auto object-contain pointer-events-none"
                            />
                          </span>
                        ) : owned ? (
                          <img
                            src={GAME_ASSETS.labelEquipBtn}
                            alt="EQUIP"
                            className="h-5 w-auto object-contain pointer-events-none"
                          />
                        ) : (
                          <img
                            src={GAME_ASSETS.labelBuyBtn}
                            alt="BUY"
                            className={`h-5 w-auto object-contain pointer-events-none ${
                              canBuy ? '' : 'opacity-45 grayscale'
                            }`}
                          />
                        )}
                      </button>

                      {/* Bottom Right Badge: Costume only grants stats */}
                      <div className="absolute bottom-[5.5%] right-[4.5%] w-[44%] h-[15%] rounded-lg flex items-center justify-center text-[10px] font-extrabold text-slate-300 pointer-events-none">
                        {owned ? 'CHỈ TĂNG GIÁP' : 'CHƯA MỞ'}
                      </div>
                    </div>

                    <div className="mt-2 text-center max-w-[300px]">
                      <div className="text-sm font-bold text-white">{c.name}</div>
                      <div className="text-xs text-slate-400 mt-0.5">{c.description}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
