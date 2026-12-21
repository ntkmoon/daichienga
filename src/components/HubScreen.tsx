import { useState } from 'react';
import { ArrowLeft, Infinity as InfinityIcon, Users } from 'lucide-react';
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
  const [showGiftModal, setShowGiftModal] = useState(false);
  const [giftClaimedMessage, setGiftClaimedMessage] = useState<string | null>(null);

  const equipped = COSTUME_MAP[saveData.equippedCostume] || COSTUMES[0];

  const handleOpenGift = () => {
    sound.dodge();
    const todayKey = new Date().toISOString().slice(0, 10);
    const lastClaim = localStorage.getItem('crw_daily_gift_date');
    if (lastClaim !== todayKey) {
      localStorage.setItem('crw_daily_gift_date', todayKey);
      onClaimGift(350);
      sound.stageClear();
      setGiftClaimedMessage('Quà điểm danh hôm nay: +350 Vàng đã được cộng vào túi!');
    } else {
      setGiftClaimedMessage('Bạn đã nhận quà hôm nay rồi! Vào Đấu Trường Vô Tận để cày thêm vàng nhé.');
    }
    setShowGiftModal(true);
  };

  return (
    <div className="min-h-screen bg-[#0c1017] text-slate-100 flex flex-col items-center justify-center p-3 sm:p-6 relative overflow-hidden">
      <img
        src={GAME_ASSETS.groundForest}
        alt=""
        className="absolute inset-0 w-full h-full object-cover opacity-20 blur-[2px] pointer-events-none"
      />

      <div className="relative z-10 w-full max-w-[960px] space-y-2.5">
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
              className="font-display text-3xl sm:text-5xl md:text-6xl font-black text-[#FACC15] leading-none tracking-tight"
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
              className="absolute top-[4%] left-1/2 -translate-x-1/2 h-6 sm:h-8 md:h-9 w-auto object-contain pointer-events-none group-hover:scale-110 transition-transform drop-shadow"
            />
            <div className="mt-5 sm:mt-7">
              <RoosterPreview
                costume={equipped}
                weaponDef={getEquippedWeaponDef(saveData.equippedWeaponId)}
                helmetDef={getEquippedHelmetDef(saveData.equippedHelmetId)}
                width={175}
                height={175}
                className="w-[105px] h-[105px] sm:w-[155px] sm:h-[155px] md:w-[185px] md:h-[185px]"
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

          {/* Bottom GIFT button hotspot */}
          <button
            onClick={handleOpenGift}
            className="absolute bottom-[4%] left-[51%] w-[11.2%] h-[18%] cursor-pointer hover:bg-white/10 rounded-xl"
            aria-label="Quà tặng"
          />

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

        {/* Slim footer links outside the game frame */}
        <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-slate-300">
          <button
            onClick={onCloseToTitle}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900/75 hover:bg-slate-800 border border-slate-700/80 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Màn hình chính
          </button>
          <button
            onClick={onStartEndless}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-950/75 hover:bg-sky-900/80 border border-sky-500/50 text-sky-200 font-bold transition-colors cursor-pointer"
          >
            <InfinityIcon className="w-3.5 h-3.5" />
            Đấu Trường Vô Tận
          </button>
          <button
            onClick={() => {
              sound.dodge();
              onOpenCoop();
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-950/80 hover:bg-emerald-900/80 border border-emerald-400/60 text-emerald-200 font-bold transition-colors cursor-pointer"
          >
            <Users className="w-3.5 h-3.5" />
            Co-op (2–4)
          </button>
          <button
            onClick={handleOpenGift}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-950/65 hover:bg-amber-900/70 border border-amber-400/50 text-amber-200 font-bold transition-colors cursor-pointer"
          >
            <img src={GAME_ASSETS.goldCoin} alt="" className="w-3.5 h-3.5 object-contain" />
            Quà Vàng
          </button>
          <span className="text-slate-500 hidden sm:inline">· {equipped.name}</span>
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

      {/* Authentic GIFT / OK Modal (bg_8_cb01964f.png) */}
      {showGiftModal && (
        <div className="fixed inset-0 z-40 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative w-full max-w-[360px] aspect-[280/150] select-none">
            <img
              src={GAME_ASSETS.okDialogFrame}
              alt="Gift Notification"
              className="w-full h-full object-fill block rounded-2xl shadow-2xl"
            />
            <div className="absolute top-[13%] left-[8%] w-[16%] h-[32%] flex items-center justify-center pointer-events-none">
              <img src={GAME_ASSETS.goldCoin} alt="G" className="w-10 h-10 object-contain drop-shadow" />
            </div>
            <div className="absolute top-[11%] left-[29%] right-[7%] h-[40%] flex items-center justify-center text-center px-2 pointer-events-none">
              <span className="text-xs font-bold text-white leading-snug">
                {giftClaimedMessage}
              </span>
            </div>
            <button
              onClick={() => {
                sound.dodge();
                setShowGiftModal(false);
              }}
              className="absolute bottom-[7%] left-[27%] w-[46%] h-[32%] cursor-pointer hover:bg-white/10 rounded-xl"
              aria-label="OK"
            />
          </div>
        </div>
      )}
    </div>
  );
}
