import { ArrowRight, RotateCcw, ShoppingBag } from 'lucide-react';
import { GAME_ASSETS, MAX_STAGE } from '../game/constants';
import { MatchSummary, PlayerSaveData } from '../game/types';
import { SpriteNumber } from './SpriteDigits';

interface ResultModalProps {
  summary: MatchSummary;
  saveData: PlayerSaveData;
  onNextStage: () => void;
  onReplay: () => void;
  onGoHub: () => void;
}

export function ResultModal({
  summary,
  saveData,
  onNextStage,
  onReplay,
  onGoHub,
}: ResultModalProps) {
  const canNext = summary.victory && summary.mode === 'TOURNAMENT' && summary.stage < MAX_STAGE;

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="min-h-dvh bg-[#0c1017] flex flex-col items-center justify-center p-4 p-safe relative overflow-x-hidden">
      <img
        src={GAME_ASSETS.groundForest}
        alt=""
        className="absolute inset-0 w-full h-full object-cover opacity-20 blur-[2px] pointer-events-none"
      />

      <div className="relative z-10 w-full max-w-md flex flex-col items-center space-y-5">
        {/* Case 1: Tournament Stage Clear using bg_16_c78446cb.png */}
        {summary.mode === 'TOURNAMENT' && summary.victory && (
          <div className="relative w-full max-w-[400px] aspect-[320/268] select-none">
            <img
              src={GAME_ASSETS.stageClearFrame}
              alt="Stage Clear"
              className="w-full h-full object-fill block"
            />
            {/* Stage & Combo badge in empty top-left slot (leaving baked-in TOTAL clean) */}
            <div className="absolute top-[22%] left-[3.5%] w-[41.5%] h-[12%] flex items-center justify-center gap-1 pointer-events-none">
              <span
                className="font-mono-num text-[11px] font-extrabold text-amber-200 whitespace-nowrap"
                style={{ textShadow: '0 1.5px 0 #000, 0 0 3px #000' }}
              >
                Màn
              </span>
              <SpriteNumber value={summary.stage} variant="outlined" digitHeightClass="h-3.5" />
              <span
                className="font-mono-num text-[10px] font-extrabold text-white/90"
                style={{ textShadow: '0 1px 0 #000' }}
              >
                ·
              </span>
              <span
                className="font-mono-num text-[11px] font-extrabold text-cyan-100 whitespace-nowrap"
                style={{ textShadow: '0 1.5px 0 #000, 0 0 3px #000' }}
              >
                Combo
              </span>
              <SpriteNumber value={summary.maxCombo} variant="cyan" digitHeightClass="h-3.5" />
            </div>
            {/* KILL row */}
            <div className="absolute top-[36%] left-[46%] w-[49%] h-[12%] flex items-center justify-center pointer-events-none">
              <SpriteNumber value={summary.kills} variant="bigWhite" digitHeightClass="h-4" />
            </div>
            {/* GOLD row */}
            <div className="absolute top-[50%] left-[46%] w-[49%] h-[12%] flex items-center justify-center gap-1 pointer-events-none">
              <span className="font-mono-num text-sm font-extrabold text-amber-300">+</span>
              <SpriteNumber
                value={summary.goldEarned.toLocaleString('en-US')}
                variant="outlined"
                digitHeightClass="h-4"
              />
            </div>
            {/* PLAY TIME row */}
            <div className="absolute top-[63.5%] left-[46%] w-[49%] h-[12%] flex items-center justify-center pointer-events-none">
              <SpriteNumber
                value={formatTime(summary.durationSec)}
                variant="bigWhite"
                digitHeightClass="h-4"
              />
            </div>
            {/* OK button hotspot (baked into bg_16_c78446cb.png) */}
            <button
              onClick={canNext ? onNextStage : onGoHub}
              className="absolute bottom-[4%] left-[32%] w-[36%] h-[18%] cursor-pointer hover:bg-white/10 rounded-xl transition-colors"
              aria-label="OK"
            />
          </div>
        )}

        {/* Case 2: Endless Arena Result using bg_25_7faebfc8.png */}
        {summary.mode === 'ENDLESS' && (
          <div className="w-full flex flex-col items-center space-y-2.5">
            <div className="flex items-center justify-center gap-3">
              <img src={GAME_ASSETS.labelArenaOrange} alt="ARENA" className="h-6 w-auto object-contain" />
              <div className="flex items-center gap-1.5">
                <img src={GAME_ASSETS.labelWaveRed} alt="WAVE" className="h-5 w-auto object-contain" />
                <SpriteNumber value={summary.endlessWave} variant="glow" digitHeightClass="h-5" />
              </div>
            </div>
            <div className="relative w-full max-w-[400px] aspect-[320/180] select-none">
              <img
                src={GAME_ASSETS.endlessResultFrame}
                alt="Endless Result"
                className="w-full h-full object-fill block"
              />
            <div className="absolute top-[45%] left-[61%] w-[32%] h-[14%] flex items-center justify-center pointer-events-none">
              <SpriteNumber value={saveData.endlessBestKills} variant="bigWhite" digitHeightClass="h-4" />
            </div>
            <div className="absolute top-[63%] left-[61%] w-[32%] h-[14%] flex items-center justify-center pointer-events-none">
              <SpriteNumber value={summary.kills} variant="bigWhite" digitHeightClass="h-4" />
            </div>
              <div className="absolute top-[82%] left-[61%] w-[32%] h-[14%] flex items-center justify-center gap-0.5 pointer-events-none">
                <span className="font-mono-num text-sm font-extrabold text-amber-300">+</span>
                <SpriteNumber
                  value={summary.goldEarned.toLocaleString('en-US')}
                  variant="outlined"
                  digitHeightClass="h-4"
                />
              </div>
            </div>
          </div>
        )}

        {/* Case 3: Tournament Defeat using bg_17_5ee0af49.png + bg_15_2ad47ec1.png */}
        {summary.mode === 'TOURNAMENT' && !summary.victory && (
          <div className="w-full flex flex-col items-center space-y-4">
            <img
              src={GAME_ASSETS.gameOverBanner}
              alt="Game Over"
              className="w-72 sm:w-80 object-contain drop-shadow-2xl"
            />
            <div className="relative w-full max-w-[360px] aspect-[320/240]">
              <img
                src={GAME_ASSETS.blueBoxFrame}
                alt=""
                className="w-full h-full object-fill block"
              />
              <div className="absolute inset-0 p-6 flex flex-col justify-between text-center">
                <div className="space-y-2 pt-3">
                  <div className="flex items-center justify-center gap-2 text-xs font-bold text-sky-300">
                    <span>Màn</span>
                    <SpriteNumber value={summary.stage} variant="outlined" digitHeightClass="h-3.5" />
                    <span>· Hạ</span>
                    <SpriteNumber value={summary.kills} variant="bigWhite" digitHeightClass="h-3.5" />
                    <span>· Combo</span>
                    <SpriteNumber value={summary.maxCombo} variant="cyan" digitHeightClass="h-3.5" />
                  </div>
                  <div className="flex items-center justify-center gap-1 pt-1">
                    <span className="font-mono-num text-sm font-extrabold text-amber-300">+</span>
                    <SpriteNumber
                      value={summary.goldEarned.toLocaleString('en-US')}
                      variant="outlined"
                      digitHeightClass="h-4"
                    />
                    <span className="font-mono-num text-xs font-bold text-amber-200 ml-1">G</span>
                  </div>
                  <p className="text-xs text-slate-200 pt-2 leading-relaxed">
                    Độ khó tăng dần? Hãy nâng cấp chỉ số HP/ATT hoặc trang bị giáp &amp; vũ khí mới để vượt màn dễ hơn!
                  </p>
                </div>
                <div className="text-[11px] font-bold text-sky-200/90 pb-1">
                  Chọn Đánh Lại hoặc về Sảnh Nâng Cấp
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="w-full max-w-[400px] grid grid-cols-2 gap-2.5">
          {canNext && (
            <button
              onClick={onNextStage}
              className="col-span-2 py-3 px-4 rounded-xl bg-gradient-to-b from-lime-500 to-green-700 hover:from-lime-400 hover:to-green-600 border border-lime-300/60 text-slate-950 font-display text-lg font-bold flex items-center justify-center gap-2 transition-all"
            >
              MÀN TIẾP THEO ({summary.stage + 1})
              <ArrowRight className="w-5 h-5" />
            </button>
          )}
          <button
            onClick={onReplay}
            className="py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm flex items-center justify-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Đánh Lại
          </button>
          <button
            onClick={onGoHub}
            className="py-2.5 px-4 rounded-xl bg-[#162742] hover:bg-[#1f365c] border border-sky-400/50 text-sky-100 font-bold text-sm flex items-center justify-center gap-1.5 transition-colors"
          >
            <ShoppingBag className="w-4 h-4 text-amber-400" />
            Nâng Cấp &amp; Màn
          </button>
        </div>
      </div>
    </div>
  );
}
