import { useState } from 'react';
import { Gamepad2, Infinity as InfinityIcon, Users } from 'lucide-react';
import {
  COSTUME_MAP,
  COSTUMES,
  GAME_ASSETS,
  getUpgradeCost,
  UPGRADES,
} from '../game/constants';
import { sound } from '../game/sound';
import { PlayerSaveData, UpgradeDef, UpgradeKey } from '../game/types';
import { getEquippedHelmetDef } from '../game/helmets';
import { getEquippedWeaponDef } from '../game/weapons';
import { RoosterPreview } from './RoosterPreview';
import { SpriteNumber } from './SpriteDigits';

interface HubScreenProps {
  saveData: PlayerSaveData;
  onUpgrade: (key: UpgradeKey, cost: number) => void;
  onOpenShop: () => void;
  onOpenStageSelect: () => void;
  onStartEndless: () => void;
  onOpenCoop: () => void;
  onClaimGift: (amount: number) => void;
  onCloseToTitle: () => void;
}

// Match the exact 6-slot layout of bg_3_0d26f08c.png:
// Row 1: HP, ATT | Row 2: CRI, SPD | Row 3: COOL, GOLD
const HUB_UPGRADE_KEYS: UpgradeKey[] = ['hp', 'attack', 'crit', 'speed', 'cooldown', 'goldLuck'];

export function HubScreen({
  saveData,
  onUpgrade,
  onOpenShop,
  onOpenStageSelect,
  onStartEndless,
  onOpenCoop,
  onClaimGift,
  onCloseToTitle,
}: HubScreenProps) {
  const [selectedUpgrade, setSelectedUpgrade] = useState<UpgradeDef | null>(null);
  const [showModesModal, setShowModesModal] = useState(false);

  const equipped = COSTUME_MAP[saveData.equippedCostume] || COSTUMES[0];

  const handleOpenModes = () => {
    sound.dodge();
    setShowModesModal(true);
  };

  return (
    <div className="h-dvh overflow-hidden bg-[#0c1017] text-slate-100 flex flex-col items-center justify-center p-2 sm:p-3 p-safe relative">
      <img
        src={GAME_ASSETS.groundForest}
        alt=""
        className="absolute inset-0 w-full h-full object-cover opacity-20 blur-[2px] pointer-events-none"
      />

      <div
        className="relative z-10 w-full max-w-[min(1040px,calc(100vw-env(safe-area-inset-left,0px)-env(safe-area-inset-right,0px)-16px),calc((100dvh-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px)-24px)*1.5))]"
      >
        {/* Authentic STAGE / UPGRADE STATUS Frame (bg_3_0d26f08c.png) matching video 0:07 */}
        <div className="relative w-full aspect-[480/320] select-none shadow-[0_24px_70px_rgba(0,0,0,0.85)] rounded-2xl overflow-hidden border-2 border-black">
          <img
            src={GAME_ASSETS.hubStageFrame}
            alt="Stage & Upgrade Status"
            className="w-full h-full object-fill block"
          />

          {/* Top-right X Close hotspot */}
          <button
            onClick={onCloseToTitle}
            className="absolute top-[1.5%] right-[1.5%] w-[9%] h-[12.5%] cursor-pointer hover:bg-white/10 rounded-xl flex items-center justify-center"
            aria-label="Đóng về màn hình chính"
          >
            <span className="sr-only">Đóng</span>
          </button>

          {/* Dynamic Stage Number right beside "STAGE" header (video 0:07 / 1:15) */}
          <button
            onClick={() => {
              sound.dodge();
              onOpenStageSelect();
            }}
            className="absolute top-[2%] left-[57.5%] h-[10.5%] flex items-center gap-1 px-2 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
            title="Bấm để chọn màn 1–128"
          >
            <span
              className="font-display text-[clamp(1.75rem,5.5dvh,3.75rem)] font-black text-[#FACC15] leading-none tracking-tight"
              style={{
                textShadow:
                  '0 3px 0 #000, -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000, 2px 2px 0 #000, 0 5px 10px rgba(0,0,0,0.75)',
              }}
            >
              {saveData.highestUnlockedStage}
            </span>
          </button>

          {/* Left Hero Box: EQUIP header between the two helmets */}
          <div className="absolute top-[18.4%] left-[10.5%] w-[16.5%] h-[7%] flex items-center justify-center pointer-events-none">
            <img
              src={GAME_ASSETS.labelEquipCyan}
              alt="EQUIP"
              className="h-3.5 sm:h-5 md:h-6 w-auto object-contain drop-shadow"
            />
          </div>

          {/* Left Hero Box: Live Rooster Preview + floating TAP hint badge matching video */}
          <button
            onClick={onOpenShop}
            className="group absolute top-[24.5%] left-[3.5%] w-[31%] h-[49%] flex items-center justify-center cursor-pointer hover:bg-white/5 rounded-xl transition-colors"
            title={`Trang bị: ${equipped.name} — Bấm để mở Kho Vũ Khí & Giáp`}
          >
            <img
              src={GAME_ASSETS.iconTapHint}
              alt="TAP"
              className="absolute top-[4%] left-1/2 -translate-x-1/2 h-[14%] max-h-9 w-auto object-contain pointer-events-none group-hover:scale-110 transition-transform drop-shadow"
            />
            <div className="w-[62%] max-w-[185px] aspect-square mt-[10%] flex items-center justify-center">
              <RoosterPreview
                costume={equipped}
                weaponDef={getEquippedWeaponDef(saveData.equippedWeaponId)}
                helmetDef={getEquippedHelmetDef(saveData.equippedHelmetId)}
                width={175}
                height={175}
                className="w-full h-full"
              />
            </div>
          </button>

          {/* Right UPGRADE STATUS 6 clickable stat boxes */}
          {HUB_UPGRADE_KEYS.map((key, idx) => {
            const def = UPGRADES.find((u) => u.key === key)!;
            const lv = saveData.upgrades[key];
            const isMax = lv >= def.maxLevel;
            const cost = getUpgradeCost(def, lv);
            const canAfford = !isMax && saveData.gold >= cost;

            const col = idx % 2; // 0 = left col, 1 = right col
            const row = Math.floor(idx / 2); // 0, 1, 2
            const leftPct = col === 0 ? '39.3%' : '68.2%';
            const topPct = row === 0 ? '27.6%' : row === 1 ? '43.4%' : '59.2%';

            return (
              <button
                key={key}
                onClick={() => {
                  sound.dodge();
                  setSelectedUpgrade(def);
                }}
                style={{ left: leftPct, top: topPct }}
                className="absolute w-[26.6%] h-[14.8%] rounded-lg cursor-pointer hover:bg-sky-400/15 active:scale-[0.98] transition-all text-left"
              >
                {/* Level digits right beside the baked-in yellow "Lv" in bg_3 */}
                <div className="absolute top-[12%] left-[82.5%] right-[2.5%] h-[24%] flex items-center justify-start pointer-events-none">
                  <SpriteNumber value={lv} variant="glow" digitHeightClass="h-full" />
                </div>
                {/* Gold cost inside bottom dark bar */}
                <div
                  className={`absolute bottom-[13%] left-[25%] right-[8%] h-[28%] flex items-center justify-end pr-1.5 pointer-events-none ${
                    canAfford ? 'opacity-100' : 'opacity-55'
                  }`}
                >
                  {isMax ? (
                    <img
                      src={GAME_ASSETS.labelMax}
                      alt="MAX"
                      className="h-full w-auto object-contain pointer-events-none"
                    />
                  ) : (
                    <SpriteNumber
                      value={cost.toLocaleString('en-US')}
                      variant="glow"
                      digitHeightClass="h-full"
                    />
                  )}
                </div>
              </button>
            );
          })}

          {/* Bottom MY GOLD slot */}
          <div className="absolute bottom-[6.2%] left-[10.8%] w-[21.5%] h-[5.2%] flex items-center justify-end pr-2 pointer-events-none">
            <SpriteNumber
              value={saveData.gold.toLocaleString('en-US')}
              variant="glow"
              digitHeightClass="h-full"
            />
          </div>

          {/* Bottom SHOP button hotspot */}
          <button
            onClick={() => {
              sound.dodge();
              onOpenShop();
            }}
            className="absolute bottom-[4%] left-[37.4%] w-[12.2%] h-[18%] cursor-pointer hover:bg-white/10 rounded-xl"
            aria-label="Shop Trang Phục"
          />

          {/* Bottom MODES button keeping original bg_3 frame border, showing only gamepad icon */}
          <button
            onClick={handleOpenModes}
            className="group absolute bottom-[5.8%] left-[52.1%] w-[9.5%] h-[14.2%] cursor-pointer rounded-[8px] bg-gradient-to-b from-[#0d3046] to-[#061826] hover:brightness-125 active:scale-95 transition-all flex items-center justify-center"
            aria-label="Chọn chế độ chơi"
            title="Đấu Trường Vô Tận & Co-op"
          >
            <Gamepad2 className="w-[64%] h-[64%] text-amber-300 drop-shadow-[0_2px_0_rgba(0,0,0,0.9)] group-hover:scale-110 transition-transform" />
          </button>

          {/* Bottom BATTLE green button hotspot */}
          <button
            onClick={() => {
              sound.dodge();
              onOpenStageSelect();
            }}
            className="absolute bottom-[4%] left-[64.5%] w-[32%] h-[17.5%] cursor-pointer hover:bg-white/10 rounded-xl"
            aria-label="Chọn màn Battle"
          />
        </div>
      </div>

      {/* Authentic UPGRADE / CANCEL Modal (bg_7_3b9f31bb.png) */}
      {selectedUpgrade && (
        <div className="fixed inset-0 z-40 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          {(() => {
            const lv = saveData.upgrades[selectedUpgrade.key];
            const isMax = lv >= selectedUpgrade.maxLevel;
            const cost = getUpgradeCost(selectedUpgrade, lv);
            const canAfford = !isMax && saveData.gold >= cost;

            return (
              <div className="relative w-full max-w-[360px] aspect-[280/160] select-none">
                <img
                  src={GAME_ASSETS.upgradeDialogFrame}
                  alt="Upgrade Confirmation"
                  className="w-full h-full object-fill block rounded-2xl shadow-2xl"
                />

                <button
                  onClick={() => {
                    sound.dodge();
                    setSelectedUpgrade(null);
                  }}
                  className="absolute -top-2.5 -right-2.5 w-8 h-8 rounded-full bg-slate-900 border border-slate-700 flex items-center justify-center hover:scale-105 transition-transform cursor-pointer z-20"
                  aria-label="Đóng"
                >
                  <img src={GAME_ASSETS.btnCloseGrayX} alt="X" className="w-4 h-4 object-contain pointer-events-none" />
                </button>

                {/* Top info area */}
                <div className="absolute top-[7%] left-[6%] right-[6%] h-[33%] flex flex-col items-center justify-center text-center px-2 pointer-events-none">
                  <div className="text-xs sm:text-sm font-extrabold text-amber-300">
                    {selectedUpgrade.name} · Cấp {lv}/{selectedUpgrade.maxLevel}
                  </div>
                  <div className="text-[11px] sm:text-xs font-bold text-white mt-0.5">
                    {selectedUpgrade.formatValue(lv)}
                    {!isMax && (
                      <span className="text-emerald-400">
                        {' '}
                        → {selectedUpgrade.formatValue(lv + 1)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Middle Gold cost slot */}
                <div className="absolute top-[43.5%] left-[32%] w-[42%] h-[12%] flex items-center justify-center pointer-events-none">
                  {isMax ? (
                    <img src={GAME_ASSETS.labelMax} alt="MAX" className="h-4 sm:h-5 w-auto object-contain" />
                  ) : (
                    <span
                      className={`font-mono-num text-xs sm:text-sm font-extrabold ${
                        canAfford ? 'text-amber-300' : 'text-rose-400'
                      }`}
                    >
                      {cost.toLocaleString('vi-VN')}
                    </span>
                  )}
                </div>

                {/* UPGRADE button hotspot */}
                <button
                  disabled={!canAfford}
                  onClick={() => {
                    if (!canAfford) return;
                    sound.pickup(false);
                    onUpgrade(selectedUpgrade.key, cost);
                  }}
                  className="absolute bottom-[6%] left-[3%] w-[45.5%] h-[31%] cursor-pointer hover:bg-white/10 disabled:opacity-40 rounded-xl"
                  aria-label="Upgrade"
                />

                {/* CANCEL button hotspot (baked into bg_7_3b9f31bb.png) */}
                <button
                  onClick={() => {
                    sound.dodge();
                    setSelectedUpgrade(null);
                  }}
                  className="absolute bottom-[6%] right-[3%] w-[45.5%] h-[31%] cursor-pointer hover:bg-white/10 rounded-xl"
                  aria-label="Cancel"
                />
              </div>
            );
          })()}
        </div>
      )}

      {/* Modes Modal using user's authentic blueBoxFrame (bg_15_2ad47ec1.png) */}
      {showModesModal && (
        <div
          className="fixed inset-0 z-40 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => {
            sound.dodge();
            setShowModesModal(false);
          }}
        >
          <div
            className="relative w-full max-w-[400px] aspect-[320/240] select-none"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={GAME_ASSETS.blueBoxFrame}
              alt="Chọn chế độ chơi"
              className="w-full h-full object-fill block rounded-2xl shadow-2xl"
            />

            <button
              onClick={() => {
                sound.dodge();
                setShowModesModal(false);
              }}
              className="absolute -top-2.5 -right-2.5 w-8 h-8 rounded-full bg-slate-900 border border-slate-700 flex items-center justify-center hover:scale-105 transition-transform cursor-pointer z-20"
              aria-label="Đóng"
            >
              <img src={GAME_ASSETS.btnCloseGrayX} alt="X" className="w-4 h-4 object-contain pointer-events-none" />
            </button>

            {/* Inner dark box content area matching bg_15_2ad47ec1.png */}
            <div className="absolute top-[10%] left-[10%] right-[10%] bottom-[31%] flex flex-col justify-center gap-2.5">
              <button
                onClick={() => {
                  sound.dodge();
                  setShowModesModal(false);
                  onStartEndless();
                }}
                className="group w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-sky-950/85 hover:bg-sky-900/90 border border-sky-400/50 hover:border-sky-300 text-left transition-all cursor-pointer active:scale-[0.99]"
              >
                <InfinityIcon className="w-6 h-6 text-sky-300 shrink-0 group-hover:scale-110 transition-transform" />
                <div className="min-w-0 flex-1">
                  <div className="font-display text-sm sm:text-base font-black text-sky-200 leading-tight">
                    Đấu Trường Vô Tận
                  </div>
                  <div className="text-[11px] text-slate-300 leading-tight mt-0.5">
                    Kỷ lục: {saveData.endlessBestKills} quái
                  </div>
                </div>
              </button>

              <button
                onClick={() => {
                  sound.dodge();
                  setShowModesModal(false);
                  onOpenCoop();
                }}
                className="group w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-emerald-950/85 hover:bg-emerald-900/90 border border-emerald-400/50 hover:border-emerald-300 text-left transition-all cursor-pointer active:scale-[0.99]"
              >
                <Users className="w-6 h-6 text-emerald-300 shrink-0 group-hover:scale-110 transition-transform" />
                <div className="min-w-0 flex-1">
                  <div className="font-display text-sm sm:text-base font-black text-emerald-200 leading-tight">
                    Co-op (2–4 Người)
                  </div>
                  <div className="text-[11px] text-slate-300 leading-tight mt-0.5">
                    Chơi online cùng bạn bè
                  </div>
                </div>
              </button>
            </div>

            {/* Bottom bar title inside bg_15_2ad47ec1.png */}
            <div className="absolute bottom-[6%] left-[12%] right-[12%] h-[18%] flex items-center justify-center pointer-events-none">
              <Gamepad2 className="w-6 h-6 text-amber-300 drop-shadow-[0_2px_0_rgba(0,0,0,0.85)]" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
