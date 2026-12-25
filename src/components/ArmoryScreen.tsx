import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, HardHat, Sword, X } from 'lucide-react';
import { COSTUME_MAP, COSTUMES, GAME_ASSETS } from '../game/constants';
import {
  ARSENAL_HELMETS,
  getEquippedHelmetDef,
  HELMET_CATEGORY_LABELS,
} from '../game/helmets';
import { sound } from '../game/sound';
import {
  ArsenalHelmetCategory,
  ArsenalWeaponCategory,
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
import { GoldBadge } from './SpriteDigits';

interface ArmoryScreenProps {
  saveData: PlayerSaveData;
  onBuyWeapon: (id: string, cost: number) => void;
  onEquipWeapon: (id: string) => void;
  onBuyHelmet: (id: string, cost: number) => void;
  onEquipHelmet: (id: string) => void;
  onBack: () => void;
}

type ShopTab = 'weapons' | 'helmets';

type DetailTarget =
  | { kind: 'weapon'; id: string }
  | { kind: 'helmet'; id: string }
  | null;

const WEAPON_CATEGORIES: Array<ArsenalWeaponCategory | 'all'> = [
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

function formatCompactGold(amount: number): string {
  return amount.toLocaleString('vi-VN');
}

export function ArmoryScreen({
  saveData,
  onBuyWeapon,
  onEquipWeapon,
  onBuyHelmet,
  onEquipHelmet,
  onBack,
}: ArmoryScreenProps) {
  const [activeTab, setActiveTab] = useState<ShopTab>('weapons');
  const [weaponCategory, setWeaponCategory] = useState<ArsenalWeaponCategory | 'all'>('all');
  const [helmetCategory, setHelmetCategory] = useState<ArsenalHelmetCategory | 'all'>('all');
  const [detailTarget, setDetailTarget] = useState<DetailTarget>(null);

  useEffect(() => {
    if (!detailTarget) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDetailTarget(null);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [detailTarget]);

  const equippedCostume = COSTUME_MAP[saveData.equippedCostume] || COSTUMES[0];
  const equippedWeapon = getEquippedWeaponDef(saveData.equippedWeaponId);
  const equippedHelmet = getEquippedHelmetDef(saveData.equippedHelmetId);

  const filteredWeapons = useMemo(() => {
    if (weaponCategory === 'all') return ARSENAL_WEAPONS;
    return ARSENAL_WEAPONS.filter((w) => w.category === weaponCategory);
  }, [weaponCategory]);

  const filteredHelmets = useMemo(() => {
    if (helmetCategory === 'all') return ARSENAL_HELMETS;
    return ARSENAL_HELMETS.filter((h) => h.category === helmetCategory);
  }, [helmetCategory]);

  const detailWeapon =
    detailTarget?.kind === 'weapon'
      ? ARSENAL_WEAPONS.find((w) => w.id === detailTarget.id) ?? null
      : null;
  const detailHelmet =
    detailTarget?.kind === 'helmet'
      ? ARSENAL_HELMETS.find((h) => h.id === detailTarget.id) ?? null
      : null;

  const handleSwitchTab = (tab: ShopTab) => {
    if (tab === activeTab) return;
    sound.dodge();
    setDetailTarget(null);
    setActiveTab(tab);
  };

  return (
    <div className="h-dvh w-full overflow-y-auto overflow-x-clip overscroll-contain bg-[#0c111a] text-slate-100 p-safe relative">
      <img
        src={GAME_ASSETS.groundFortress}
        alt=""
        className="fixed inset-0 w-full h-full object-cover opacity-15 blur-[2px] pointer-events-none"
      />

      <div className="relative z-10 max-w-6xl mx-auto px-3 pb-8 sm:px-5 sm:pb-10 space-y-3 sm:space-y-4">
        {/* Compact sticky single-row header */}
        <header className="sticky top-0 z-20 -mx-3 px-3 sm:-mx-5 sm:px-5 pt-3 pb-2.5 bg-[#0c111a]/92 backdrop-blur-sm flex items-center justify-between gap-2 border-b border-slate-800/90">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#161d29] hover:bg-[#202a3b] border border-slate-700/80 text-xs font-bold text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Quay Lại</span>
            </button>
            <h1 className="font-display text-lg sm:text-2xl font-bold text-amber-400 tracking-wide truncate">
              CỬA HÀNG
            </h1>
          </div>

          <GoldBadge amount={saveData.gold} size="sm" />
        </header>

        {/* Compact main tab bar + single-row scrollable category filters */}
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#111824]/95 border border-slate-800/90 max-w-sm">
            <button
              type="button"
              onClick={() => handleSwitchTab('weapons')}
              className={`min-h-[40px] px-2 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'weapons'
                  ? 'bg-amber-400 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800/80'
              }`}
            >
              <Sword className="w-3.5 h-3.5 shrink-0" />
              <span>Vũ Khí</span>
              <span
                className={`text-[11px] font-mono-num ${
                  activeTab === 'weapons' ? 'text-slate-900/80' : 'text-slate-500'
                }`}
              >
                {saveData.unlockedWeapons.length}/{ARSENAL_WEAPONS.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSwitchTab('helmets')}
              className={`min-h-[40px] px-2 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'helmets'
                  ? 'bg-emerald-400 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800/80'
              }`}
            >
              <HardHat className="w-3.5 h-3.5 shrink-0" />
              <span>Mũ</span>
              <span
                className={`text-[11px] font-mono-num ${
                  activeTab === 'helmets' ? 'text-slate-900/80' : 'text-slate-500'
                }`}
              >
                {saveData.unlockedHelmets.length}/{ARSENAL_HELMETS.length}
              </span>
            </button>
          </div>

          {activeTab === 'weapons' && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {WEAPON_CATEGORIES.map((cat) => {
                const active = weaponCategory === cat;
                const count =
                  cat === 'all'
                    ? ARSENAL_WEAPONS.length
                    : ARSENAL_WEAPONS.filter((w) => w.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      sound.dodge();
                      setWeaponCategory(cat);
                    }}
                    className={`min-h-[34px] px-3 py-1 rounded-lg border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-amber-400/20 border-amber-300 text-amber-200'
                        : 'bg-[#121926]/90 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    {WEAPON_CATEGORY_LABELS[cat]} <span className="font-mono-num opacity-75">{count}</span>
                  </button>
                );
              })}
            </div>
          )}

          {activeTab === 'helmets' && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {HELMET_CATEGORIES.map((cat) => {
                const active = helmetCategory === cat;
                const count =
                  cat === 'all'
                    ? ARSENAL_HELMETS.length
                    : ARSENAL_HELMETS.filter((h) => h.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      sound.dodge();
                      setHelmetCategory(cat);
                    }}
                    className={`min-h-[34px] px-3 py-1 rounded-lg border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-emerald-400/20 border-emerald-300 text-emerald-200'
                        : 'bg-[#121926]/90 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    {HELMET_CATEGORY_LABELS[cat]} <span className="font-mono-num opacity-75">{count}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Unified compact card grids */}
        {activeTab === 'weapons' && (
          <div className="grid grid-cols-2 min-[480px]:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2.5 sm:gap-3">
            {filteredWeapons.map((w) => {
              const owned = saveData.unlockedWeapons.includes(w.id);
              const isEq = saveData.equippedWeaponId === w.id;
              const rMeta = WEAPON_RARITY_META[w.rarity];
              const skills = getWeaponSkillDefs(w);
              const skillText = skills
                .map((sk, idx) => `${idx === 0 ? 'Q' : 'E'}: ${sk.shortName}`)
                .join(' · ');

              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => {
                    sound.dodge();
                    setDetailTarget({ kind: 'weapon', id: w.id });
                  }}
                  className={`text-left rounded-xl p-2.5 border transition-transform duration-150 active:scale-[0.98] hover:-translate-y-0.5 flex flex-col gap-1.5 cursor-pointer bg-[#121a28]/95 min-w-0 ${
                    isEq ? 'border-emerald-400 ring-1 ring-emerald-400/50' : rMeta.border
                  } ${rMeta.glow}`}
                >
                  <div className="flex items-center justify-between gap-1 text-[10px] leading-none">
                    <span className={`font-extrabold ${rMeta.text}`}>{rMeta.label}</span>
                    {isEq ? (
                      <span className="font-extrabold text-emerald-300 inline-flex items-center gap-0.5 shrink-0">
                        <Check className="w-3 h-3" /> Dùng
                      </span>
                    ) : owned ? (
                      <span className="font-bold text-sky-300 shrink-0">Đã có</span>
                    ) : (
                      <span className="font-mono-num font-bold text-amber-300 inline-flex items-center gap-0.5 shrink-0">
                        <img src={GAME_ASSETS.goldCoin} alt="" className="w-3 h-3 object-contain" />
                        {formatCompactGold(w.cost)}
                      </span>
                    )}
                  </div>

                  <div className="h-14 rounded-lg bg-slate-950/75 flex items-center justify-center px-2">
                    <img
                      src={w.spriteUrl}
                      alt={w.name}
                      className="max-h-11 max-w-[92%] object-contain drop-shadow-[0_2px_5px_rgba(0,0,0,0.9)]"
                    />
                  </div>

                  <div className="min-w-0 space-y-0.5">
                    <div className="text-xs font-bold text-white truncate">{w.name}</div>
                    <div className="text-[10px] font-mono-num font-semibold text-slate-300 truncate">
                      <span className="text-rose-300">+{w.atkBonus} ATT</span>
                      <span className="text-slate-600 mx-1">·</span>
                      <span className="text-amber-300">+{w.critBonusPct}% CRI</span>
                    </div>
                    {skillText && (
                      <div className="text-[10px] text-sky-300/90 truncate">{skillText}</div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {activeTab === 'helmets' && (
          <div className="grid grid-cols-2 min-[480px]:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2.5 sm:gap-3">
            {filteredHelmets.map((h) => {
              const owned = saveData.unlockedHelmets.includes(h.id);
              const isEq = saveData.equippedHelmetId === h.id;
              const rMeta = WEAPON_RARITY_META[h.rarity];

              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => {
                    sound.dodge();
                    setDetailTarget({ kind: 'helmet', id: h.id });
                  }}
                  className={`text-left rounded-xl p-2.5 border transition-transform duration-150 active:scale-[0.98] hover:-translate-y-0.5 flex flex-col gap-1.5 cursor-pointer bg-[#121a28]/95 min-w-0 ${
                    isEq ? 'border-emerald-400 ring-1 ring-emerald-400/50' : rMeta.border
                  } ${rMeta.glow}`}
                >
                  <div className="flex items-center justify-between gap-1 text-[10px] leading-none">
                    <span className={`font-extrabold ${rMeta.text}`}>{rMeta.label}</span>
                    {isEq ? (
                      <span className="font-extrabold text-emerald-300 inline-flex items-center gap-0.5 shrink-0">
                        <Check className="w-3 h-3" /> Dùng
                      </span>
                    ) : owned ? (
                      <span className="font-bold text-sky-300 shrink-0">Đã có</span>
                    ) : (
                      <span className="font-mono-num font-bold text-amber-300 inline-flex items-center gap-0.5 shrink-0">
                        <img src={GAME_ASSETS.goldCoin} alt="" className="w-3 h-3 object-contain" />
                        {formatCompactGold(h.cost)}
                      </span>
                    )}
                  </div>

                  <div className="h-14 rounded-lg bg-slate-950/75 flex items-center justify-center px-2">
                    <img
                      src={h.spriteUrl}
                      alt={h.name}
                      className="max-h-11 max-w-[92%] object-contain drop-shadow-[0_2px_5px_rgba(0,0,0,0.9)]"
                    />
                  </div>

                  <div className="min-w-0 space-y-0.5">
                    <div className="text-xs font-bold text-white truncate">{h.name}</div>
                    <div className="text-[10px] font-mono-num font-semibold text-slate-300 truncate">
                      <span className="text-emerald-300">+{h.hpBonus} HP</span>
                      <span className="text-slate-600 mx-1">·</span>
                      <span className="text-sky-300">+{h.armorPct}% Giáp</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

      </div>

      {/* Unified Item Detail & Buy/Equip Popup */}
      {(detailWeapon || detailHelmet) && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 p-safe"
          onClick={() => setDetailTarget(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-[#101826] border-2 shadow-2xl p-4 sm:p-5 space-y-3.5 ${
              detailWeapon
                ? WEAPON_RARITY_META[detailWeapon.rarity].border
                : WEAPON_RARITY_META[detailHelmet!.rarity].border
            }`}
          >
            <button
              type="button"
              onClick={() => setDetailTarget(null)}
              className="absolute top-3 right-3 w-9 h-9 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-4 h-4" />
            </button>

            {detailWeapon && (() => {
              const owned = saveData.unlockedWeapons.includes(detailWeapon.id);
              const isEq = saveData.equippedWeaponId === detailWeapon.id;
              const canBuy = !owned && saveData.gold >= detailWeapon.cost;
              const rMeta = WEAPON_RARITY_META[detailWeapon.rarity];
              const skills = getWeaponSkillDefs(detailWeapon);

              return (
                <>
                  <div className="flex items-center gap-3.5 pr-9">
                    <div className="w-24 h-22 sm:w-28 sm:h-24 shrink-0 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-center overflow-hidden">
                      <RoosterPreview
                        costume={equippedCostume}
                        weaponDef={detailWeapon}
                        helmetDef={equippedHelmet}
                        width={96}
                        height={84}
                      />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="text-[11px] font-bold text-slate-400 flex flex-wrap items-center gap-x-1.5">
                        <span className={rMeta.text}>{rMeta.label}</span>
                        <span>·</span>
                        <span>{WEAPON_CATEGORY_LABELS[detailWeapon.category]}</span>
                        <span>·</span>
                        <span className="text-amber-200">
                          {WEAPON_ARCHETYPE_PROFILES[detailWeapon.category].traitShort}
                        </span>
                      </div>
                      <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight">
                        {detailWeapon.name}
                      </h2>
                      <p className="text-xs text-slate-300 leading-snug">
                        {detailWeapon.description}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 py-2.5 border-y border-slate-800 text-center font-mono-num">
                    <div>
                      <div className="text-[10px] text-slate-400">ATT</div>
                      <div className="text-sm font-bold text-rose-300">+{detailWeapon.atkBonus}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">CRI</div>
                      <div className="text-sm font-bold text-amber-300">+{detailWeapon.critBonusPct}%</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">SPD</div>
                      <div className={`text-sm font-bold ${detailWeapon.speedBonusPct >= 0 ? 'text-emerald-300' : 'text-slate-300'}`}>
                        {detailWeapon.speedBonusPct >= 0 ? `+${detailWeapon.speedBonusPct}%` : `${detailWeapon.speedBonusPct}%`}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Tầm</div>
                      <div className="text-sm font-bold text-sky-300">+{detailWeapon.reachBonus}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Đẩy lùi</div>
                      <div className="text-sm font-bold text-purple-300">x{detailWeapon.knockbackMult.toFixed(1)}</div>
                    </div>
                  </div>

                  {skills.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-400">
                        Kỹ năng đi kèm ({skills.length})
                      </div>
                      <div className="space-y-1.5">
                        {skills.map((sk, idx) => (
                          <div
                            key={sk.id}
                            className="flex items-center gap-2.5 rounded-xl bg-slate-950/80 border border-slate-800 px-2.5 py-2"
                          >
                            <div className="relative w-9 h-9 shrink-0 flex items-center justify-center">
                              <img src={sk.btnBgUrl} alt="" className="absolute inset-0 w-full h-full object-contain pointer-events-none" />
                              <img src={sk.iconUrl} alt={sk.name} className="relative z-10 w-5 h-5 object-contain mix-blend-screen pointer-events-none" />
                              <span
                                className="absolute -bottom-0.5 right-0 z-20 text-[9px] font-black text-amber-200 leading-none"
                                style={{ textShadow: '0 1px 0 #000, -1px 0 0 #000, 1px 0 0 #000, 0 -1px 0 #000' }}
                              >
                                {idx === 0 ? 'Q' : 'E'}
                              </span>
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 text-xs">
                                <span className="font-bold text-white truncate">{sk.name}</span>
                                {sk.isSwap && (
                                  <span className="text-[10px] font-bold text-amber-300 shrink-0">· Đổi vũ khí</span>
                                )}
                                <span className="text-[10px] font-mono-num text-slate-400 ml-auto shrink-0">
                                  {sk.cooldownSec}s
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-400 leading-snug">
                                {sk.description}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="pt-1">
                    {isEq ? (
                      <div className="w-full min-h-[44px] rounded-xl bg-emerald-500/15 border border-emerald-400/60 text-emerald-300 font-extrabold text-sm flex items-center justify-center gap-1.5">
                        <Check className="w-4 h-4" /> ĐANG SỬ DỤNG
                      </div>
                    ) : owned ? (
                      <button
                        type="button"
                        onClick={() => {
                          sound.pickup(false);
                          onEquipWeapon(detailWeapon.id);
                        }}
                        className="w-full min-h-[44px] rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-extrabold text-sm active:scale-[0.98] transition-transform cursor-pointer"
                      >
                        TRANG BỊ NGAY
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canBuy}
                        onClick={() => {
                          if (!canBuy) return;
                          sound.stageClear();
                          onBuyWeapon(detailWeapon.id, detailWeapon.cost);
                        }}
                        className="w-full min-h-[44px] rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform cursor-pointer disabled:cursor-not-allowed"
                      >
                        <img src={GAME_ASSETS.goldCoin} alt="" className="w-4 h-4 object-contain" />
                        <span>
                          {canBuy
                            ? `MUA & TRANG BỊ · ${formatCompactGold(detailWeapon.cost)} G`
                            : `CHƯA ĐỦ VÀNG · ${formatCompactGold(detailWeapon.cost)} G`}
                        </span>
                      </button>
                    )}
                  </div>
                </>
              );
            })()}

            {detailHelmet && (() => {
              const owned = saveData.unlockedHelmets.includes(detailHelmet.id);
              const isEq = saveData.equippedHelmetId === detailHelmet.id;
              const canBuy = !owned && saveData.gold >= detailHelmet.cost;
              const rMeta = WEAPON_RARITY_META[detailHelmet.rarity];

              return (
                <>
                  <div className="flex items-center gap-3.5 pr-9">
                    <div className="w-24 h-22 sm:w-28 sm:h-24 shrink-0 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-center overflow-hidden">
                      <RoosterPreview
                        costume={equippedCostume}
                        weaponDef={equippedWeapon}
                        helmetDef={detailHelmet}
                        width={96}
                        height={84}
                      />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="text-[11px] font-bold text-slate-400 flex flex-wrap items-center gap-x-1.5">
                        <span className={rMeta.text}>{rMeta.label}</span>
                        <span>·</span>
                        <span>{HELMET_CATEGORY_LABELS[detailHelmet.category]}</span>
                      </div>
                      <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight">
                        {detailHelmet.name}
                      </h2>
                      <p className="text-xs text-slate-300 leading-snug">
                        {detailHelmet.description}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 py-2.5 border-y border-slate-800 text-center font-mono-num">
                    <div>
                      <div className="text-[10px] text-slate-400">HP</div>
                      <div className="text-sm font-bold text-emerald-300">+{detailHelmet.hpBonus}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Giáp</div>
                      <div className="text-sm font-bold text-sky-300">+{detailHelmet.armorPct}%</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Đỡ đòn</div>
                      <div className="text-sm font-bold text-cyan-300">+{detailHelmet.blockChancePct}%</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">SPD</div>
                      <div className={`text-sm font-bold ${detailHelmet.speedBonusPct >= 0 ? 'text-amber-300' : 'text-slate-300'}`}>
                        {detailHelmet.speedBonusPct > 0 ? `+${detailHelmet.speedBonusPct}%` : `${detailHelmet.speedBonusPct}%`}
                      </div>
                    </div>
                  </div>

                  <div className="pt-1">
                    {isEq ? (
                      <div className="w-full min-h-[44px] rounded-xl bg-emerald-500/15 border border-emerald-400/60 text-emerald-300 font-extrabold text-sm flex items-center justify-center gap-1.5">
                        <Check className="w-4 h-4" /> ĐANG SỬ DỤNG
                      </div>
                    ) : owned ? (
                      <button
                        type="button"
                        onClick={() => {
                          sound.pickup(false);
                          onEquipHelmet(detailHelmet.id);
                        }}
                        className="w-full min-h-[44px] rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-sm active:scale-[0.98] transition-transform cursor-pointer"
                      >
                        TRANG BỊ NGAY
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canBuy}
                        onClick={() => {
                          if (!canBuy) return;
                          sound.stageClear();
                          onBuyHelmet(detailHelmet.id, detailHelmet.cost);
                        }}
                        className="w-full min-h-[44px] rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform cursor-pointer disabled:cursor-not-allowed"
                      >
                        <img src={GAME_ASSETS.goldCoin} alt="" className="w-4 h-4 object-contain" />
                        <span>
                          {canBuy
                            ? `MUA & TRANG BỊ · ${formatCompactGold(detailHelmet.cost)} G`
                            : `CHƯA ĐỦ VÀNG · ${formatCompactGold(detailHelmet.cost)} G`}
                        </span>
                      </button>
                    )}
                  </div>
                </>
              );
            })()}

          </div>
        </div>
      )}
    </div>
  );
}
