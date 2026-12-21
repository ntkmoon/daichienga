import {
  BIG_WHITE_DIGIT_PATHS,
  CYAN_COMBO_DIGIT_PATHS,
  GAME_ASSETS,
  GLOW_DIGIT_PATHS,
  GOLD_DIGIT_PATHS,
  GOLD_RANK_DIGIT_PATHS,
  GREEN_DIGIT_PATHS,
  WHITE_GLOW_DIGIT_PATHS,
  WHITE_OUTLINED_DIGIT_PATHS,
} from '../game/constants';

interface SpriteNumberProps {
  value: number | string;
  variant?:
    | 'outlined'
    | 'glow'
    | 'white'
    | 'whiteOutlined'
    | 'bigWhite'
    | 'goldRank'
    | 'cyan'
    | 'green';
  digitHeightClass?: string;
  className?: string;
}

export function SpriteNumber({
  value,
  variant = 'outlined',
  digitHeightClass = 'h-4',
  className = '',
}: SpriteNumberProps) {
  const str = String(value);
  const paths =
    variant === 'glow'
      ? GLOW_DIGIT_PATHS
      : variant === 'white'
      ? WHITE_GLOW_DIGIT_PATHS
      : variant === 'whiteOutlined'
      ? WHITE_OUTLINED_DIGIT_PATHS
      : variant === 'bigWhite'
      ? BIG_WHITE_DIGIT_PATHS
      : variant === 'cyan'
      ? CYAN_COMBO_DIGIT_PATHS
      : variant === 'green'
      ? GREEN_DIGIT_PATHS
      : GOLD_DIGIT_PATHS;
  const wrapHeight = digitHeightClass.includes('h-full') ? 'h-full' : '';
  return (
    <span className={`inline-flex items-center gap-[1px] select-none ${wrapHeight} ${className}`}>
      {str.split('').map((ch, idx) => {
        const d = ch.charCodeAt(0) - 48;
        if (d >= 0 && d <= 9) {
          const src =
            variant === 'goldRank' && d >= 1 && d <= 6
              ? GOLD_RANK_DIGIT_PATHS[d - 1]
              : paths[d];
          return (
            <img
              key={`${idx}-${ch}`}
              src={src}
              alt={ch}
              className={`${digitHeightClass} w-auto object-contain pointer-events-none`}
            />
          );
        }
        if (ch === '+' && variant === 'green') {
          return (
            <img
              key={`${idx}-plus`}
              src={GAME_ASSETS.plusGreen}
              alt="+"
              className={`${digitHeightClass} w-auto object-contain pointer-events-none mr-[1px]`}
            />
          );
        }
        if (ch === '/' && (variant === 'bigWhite' || variant === 'whiteOutlined' || variant === 'white')) {
          return (
            <img
              key={`${idx}-slash`}
              src={GAME_ASSETS.slashWhiteOutlined}
              alt="/"
              className={`${digitHeightClass} w-auto object-contain pointer-events-none mx-[0.5px]`}
            />
          );
        }
        if (ch === ':' && (variant === 'whiteOutlined' || variant === 'bigWhite')) {
          return (
            <img
              key={`${idx}-colon`}
              src={GAME_ASSETS.colonWhiteOutlined}
              alt=":"
              className={`${digitHeightClass} w-auto object-contain pointer-events-none mx-[1px]`}
            />
          );
        }
        if (
          ch === ',' &&
          (variant === 'glow' || variant === 'outlined' || variant === 'goldRank')
        ) {
          return (
            <span
              key={`${idx}-comma`}
              className={`inline-flex items-end ${digitHeightClass} shrink-0 pointer-events-none mx-[0.5px]`}
            >
              <img
                src={GAME_ASSETS.commaGoldGlow}
                alt=","
                className="h-[46%] w-auto object-contain translate-y-[12%]"
              />
            </span>
          );
        }
        if (
          ch === ',' &&
          (variant === 'whiteOutlined' || variant === 'bigWhite' || variant === 'cyan')
        ) {
          return (
            <span
              key={`${idx}-comma`}
              className={`inline-flex items-end ${digitHeightClass} shrink-0 pointer-events-none mx-[0.5px]`}
            >
              <img
                src={GAME_ASSETS.commaWhiteOutlined}
                alt=","
                className="h-[54%] w-auto object-contain translate-y-[8%]"
              />
            </span>
          );
        }
        return (
          <span
            key={`${idx}-${ch}`}
            className={`font-mono-num font-extrabold leading-none px-[0.5px] ${
              variant === 'white' || variant === 'whiteOutlined' || variant === 'bigWhite'
                ? 'text-white'
                : variant === 'cyan'
                ? 'text-cyan-300'
                : variant === 'green'
                ? 'text-emerald-400'
                : 'text-amber-300'
            }`}
          >
            {ch}
          </span>
        );
      })}
    </span>
  );
}

interface LvBadgeProps {
  level: number;
  heightClass?: string;
  className?: string;
}

export function LvBadge({ level, heightClass = 'h-3.5', className = '' }: LvBadgeProps) {
  return (
    <span className={`inline-flex items-center gap-0.5 select-none ${className}`}>
      <img
        src={GAME_ASSETS.labelLvGlow}
        alt="Lv"
        className={`${heightClass} w-auto object-contain pointer-events-none`}
      />
      <SpriteNumber value={level} variant="white" digitHeightClass={heightClass} />
    </span>
  );
}

interface GoldBadgeProps {
  amount: number;
  prefix?: string;
  size?: 'sm' | 'md';
  className?: string;
}

export function GoldBadge({ amount, prefix = '', size = 'md', className = '' }: GoldBadgeProps) {
  const heightCls = size === 'sm' ? 'h-8 min-w-[122px]' : 'h-10 min-w-[156px]';
  const digitCls = size === 'sm' ? 'h-3.5' : 'h-4';

  return (
    <div className={`relative inline-flex items-center select-none ${heightCls} ${className}`}>
      <img
        src={GAME_ASSETS.goldPillLong}
        alt="Vàng"
        className="w-full h-full object-fill pointer-events-none"
      />
      <div className="absolute inset-0 pl-[28%] pr-3 flex items-center justify-end gap-0.5 pointer-events-none">
        {prefix && (
          <span className="font-mono-num font-extrabold text-amber-300 text-xs mr-0.5">{prefix}</span>
        )}
        <SpriteNumber
          value={amount.toLocaleString('en-US')}
          variant="outlined"
          digitHeightClass={digitCls}
        />
      </div>
    </div>
  );
}
