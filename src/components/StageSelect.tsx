import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Infinity as InfinityIcon, X } from 'lucide-react';
import { GAME_ASSETS, MAX_STAGE } from '../game/constants';
import { sound } from '../game/sound';
import { PlayerSaveData } from '../game/types';
import { SpriteNumber } from './SpriteDigits';

interface StageSelectProps {
  saveData: PlayerSaveData;
  onStartStage: (stage: number) => void;
  onStartEndless: () => void;
  onBack: () => void;
}

const LV_FRAME_IMAGES = [
  GAME_ASSETS.stageLv1,
  GAME_ASSETS.stageLv2,
  GAME_ASSETS.stageLv3,
  GAME_ASSETS.stageLv4,
  GAME_ASSETS.stageLv5,
  GAME_ASSETS.stageLv6,
];

const STAGES_PER_PAGE = 12;
const TOTAL_PAGES = Math.ceil(MAX_STAGE / STAGES_PER_PAGE); // 11 pages (1..128)

// Map 6 Lv tabs to starting page index (0..10)
const LV_TAB_START_PAGE = [0, 2, 4, 6, 8, 10];

export function StageSelect({ saveData, onStartStage, onStartEndless, onBack }: StageSelectProps) {
  const initialPage = Math.min(
    TOTAL_PAGES - 1,
    Math.floor((saveData.highestUnlockedStage - 1) / STAGES_PER_PAGE)
  );
  const [page, setPage] = useState(initialPage);
  const [selectedStage, setSelectedStage] = useState(saveData.highestUnlockedStage);
  const [popupStage, setPopupStage] = useState<number | null>(null);

  useEffect(() => {
    if (popupStage === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPopupStage(null);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [popupStage]);

  const activeLvTab = Math.min(5, Math.floor((page * 6) / TOTAL_PAGES));
  const frameImg = LV_FRAME_IMAGES[activeLvTab] || LV_FRAME_IMAGES[0];

  const startStageNum = page * STAGES_PER_PAGE + 1;
  const pageStages = Array.from({ length: STAGES_PER_PAGE }, (_, i) => {
    const s = startStageNum + i;
    return s <= MAX_STAGE ? s : null;
  });

  const isPopupUnlocked = popupStage !== null && popupStage <= saveData.highestUnlockedStage;

  return (
    <div className="min-h-dvh bg-[#0d1016] text-slate-100 flex flex-col items-center justify-center p-3 sm:p-6 p-safe relative overflow-x-hidden">
      {/* Ambient game backdrop */}
      <img
        src={GAME_ASSETS.groundForest}
        alt=""
        className="absolute inset-0 w-full h-full object-cover opacity-20 blur-[2px] pointer-events-none"
      />

      <div className="relative z-10 w-full max-w-5xl space-y-3 sm:space-y-4">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <button
            onClick={onBack}
            className="min-h-[42px] px-3.5 py-2 rounded-lg bg-[#181e29] hover:bg-[#222b3a] border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            Quay Lại
          </button>

          <div className="text-center order-first w-full sm:order-none sm:w-auto">
            <h1 className="font-display text-xl sm:text-2xl font-bold text-amber-400 tracking-wide">
              CHỌN MÀN GIẢI ĐẤU (1–128)
            </h1>
          </div>

          <button
            onClick={onStartEndless}
            className="min-h-[42px] px-3.5 sm:px-4 py-2 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/60 text-xs font-bold text-sky-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <InfinityIcon className="w-4 h-4 shrink-0" />
            Đấu Trường Vô Tận
          </button>
        </div>

        {/* Centered & Enlarged Stage Select Frame (bg_9..bg_14) */}
        <div className="flex justify-center pt-1">
          <div className="relative w-full max-w-[660px] aspect-[480/396] select-none">
              <img
                src={frameImg}
                alt={`Bảng chọn màn Lv.${activeLvTab + 1}`}
                className="w-full h-full object-fill block rounded-xl shadow-2xl"
              />

              {/* 6 Lv. Tabs Hotspots along top 10% */}
              <div className="absolute top-0 left-0 right-0 h-[10.5%] grid grid-cols-6">
                {[0, 1, 2, 3, 4, 5].map((tabIdx) => (
                  <button
                    key={tabIdx}
                    onClick={() => {
                      sound.dodge();
                      setPage(LV_TAB_START_PAGE[tabIdx]);
                    }}
                    className="w-full h-full cursor-pointer focus-visible:outline focus-visible:outline-amber-400"
                    aria-label={`Chuyển sang nhóm màn Lv.${tabIdx + 1}`}
                  />
                ))}
              </div>

              {/* 4x3 Stage Slots inside grid area */}
              <div className="absolute top-[13%] left-[3.2%] right-[3.2%] h-[68.5%] grid grid-cols-4 grid-rows-3 gap-[2.8%] p-[0.5%]">
                {pageStages.map((sNum, idx) => {
                  if (!sNum) {
                    return <div key={`empty-${idx}`} className="opacity-30" />;
                  }
                  const unlocked = sNum <= saveData.highestUnlockedStage;
                  const cleared = saveData.clearedStages.includes(sNum);
                  const isBoss = sNum % 16 === 0;
                  const isSel = sNum === selectedStage;

                  return (
                    <button
                      key={sNum}
                      onClick={() => {
                        sound.dodge();
                        setSelectedStage(sNum);
                        setPopupStage(sNum);
                      }}
                      className={`relative rounded-lg flex flex-col items-center justify-center transition-transform cursor-pointer ${
                        isSel
                          ? 'bg-sky-400/15 scale-[1.03]'
                          : unlocked
                          ? 'hover:bg-sky-400/15'
                          : 'bg-black/45'
                      }`}
                    >
                      {isSel ? (
                        <img
                          src={isBoss ? GAME_ASSETS.frameSelectGoldGlow : GAME_ASSETS.frameSelectCyan}
                          alt=""
                          className="absolute inset-0 w-full h-full object-fill pointer-events-none"
                        />
                      ) : sNum === saveData.highestUnlockedStage ? (
                        <img
                          src={GAME_ASSETS.frameSelectYellow}
                          alt=""
                          className="absolute inset-0 w-full h-full object-fill pointer-events-none opacity-85"
                        />
                      ) : null}

                      {unlocked ? (
                        <SpriteNumber value={sNum} variant="outlined" digitHeightClass="h-5 sm:h-6" />
                      ) : (
                        <span className="font-display text-xl sm:text-2xl font-bold leading-none text-slate-500">
                          {sNum}
                        </span>
                      )}

                      <span className="mt-1 flex items-center gap-1 text-[11px] font-bold">
                        {!unlocked ? (
                          <img
                            src={isBoss ? GAME_ASSETS.iconLockWinged : GAME_ASSETS.iconLockCyan}
                            alt="Khóa"
                            className="w-5 h-5 object-contain opacity-95"
                          />
                        ) : isBoss ? (
                          <span className="text-amber-300 flex items-center gap-1">
                            <img src={GAME_ASSETS.iconBossHelmet} alt="Boss" className="w-4 h-4 object-contain" />
                            BOSS
                          </span>
                        ) : cleared ? (
                          <span className="text-emerald-400 flex items-center gap-0.5">
                            <Check className="w-3.5 h-3.5" /> Xong
                          </span>
                        ) : (
                          <span className="text-amber-300">Mới</span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Left Pagination Arrow Hotspot */}
              <button
                onClick={() => {
                  sound.dodge();
                  setPage((p) => Math.max(0, p - 1));
                }}
                disabled={page === 0}
                className="absolute bottom-[4%] left-[7%] w-[12%] h-[12%] cursor-pointer disabled:opacity-30 flex items-center justify-center hover:scale-105 transition-transform"
                aria-label="Trang trước"
              >
                <img
                  src={GAME_ASSETS.arrowLeftGold}
                  alt="Trước"
                  className="w-7 h-7 object-contain pointer-events-none"
                />
              </button>

              {/* Gold Balance Text inside bottom pill */}
              <div className="absolute bottom-[5.8%] left-[37%] w-[31%] h-[8.5%] flex items-center justify-center pointer-events-none">
                <SpriteNumber
                  value={saveData.gold.toLocaleString('en-US')}
                  variant="outlined"
                  digitHeightClass="h-4"
                />
              </div>

              {/* Right Pagination Arrow Hotspot */}
              <button
                onClick={() => {
                  sound.dodge();
                  setPage((p) => Math.min(TOTAL_PAGES - 1, p + 1));
                }}
                disabled={page >= TOTAL_PAGES - 1}
                className="absolute bottom-[4%] right-[7%] w-[12%] h-[12%] cursor-pointer disabled:opacity-30 flex items-center justify-center hover:scale-105 transition-transform"
                aria-label="Trang sau"
              >
                <img
                  src={GAME_ASSETS.arrowRightGold}
                  alt="Sau"
                  className="w-7 h-7 object-contain pointer-events-none"
                />
              </button>
          </div>
        </div>
      </div>

      {/* Compact centered Stage Launch Popup */}
      {popupStage !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4"
          onClick={() => setPopupStage(null)}
        >
          <div
            className="relative w-full max-w-xs rounded-2xl border-2 border-sky-400/60 bg-[#0d1c33]/95 px-6 py-7 shadow-2xl flex flex-col items-center gap-5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setPopupStage(null)}
              className="absolute top-3 right-3 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="font-display text-3xl font-bold text-white tracking-wide">
              Màn {popupStage}
            </h2>

            <button
              onClick={() => {
                if (!isPopupUnlocked) return;
                setPopupStage(null);
                onStartStage(popupStage);
              }}
              disabled={!isPopupUnlocked}
              className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-b from-lime-500 to-green-700 hover:from-lime-400 hover:to-green-600 disabled:from-slate-800 disabled:to-slate-900 disabled:text-slate-500 border-2 border-lime-300/70 disabled:border-slate-700 text-slate-950 font-display text-2xl font-bold tracking-wider transition-all flex items-center justify-center gap-2.5 shadow-lg cursor-pointer disabled:cursor-not-allowed"
            >
              {isPopupUnlocked ? (
                <>
                  <img src={GAME_ASSETS.labelPlay} alt="PLAY" className="h-6 w-auto object-contain" />
                </>
              ) : (
                <>
                  <img src={GAME_ASSETS.iconLockWinged} alt="" className="w-5 h-5 object-contain" />
                  <span className="text-base">Cần vượt Màn {popupStage - 1}</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
