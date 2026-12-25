import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Gamepad2,
  Maximize2,
  Minimize2,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { usePlayViewport } from '../hooks/usePlayViewport';
import {
  ARENA_MAX_X,
  ARENA_MIN_X,
  BIG_WHITE_DIGIT_PATHS,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  COMBO_GLOW_DIGIT_PATHS,
  computePlayerStats,
  CYAN_COMBO_DIGIT_PATHS,
  EFFECT_SPRITE_PATHS,
  FLOOR_MAX_Y,
  FLOOR_MIN_Y,
  GAME_ASSETS,
  getBiomeForStage,
  getStageConfig,
  MAX_COMBO,
  NPC_SPRITE_PATHS,
  NpcSpriteKey,
  WEAPON_SWAPS,
} from '../game/constants';
import {
  getAllArsenalSpriteEntries,
  getSwapWeaponDef,
  resolveEffectiveWeaponCategory,
  resolveWeaponSlashStyle,
  WEAPON_ARCHETYPE_PROFILES,
} from '../game/weapons';
import { getWeaponSkillDefs } from '../game/weaponSkills';
import {
  ArcanePillarEffect,
  ArenaUiSprites,
  CorpseEffect,
  DustSplashEffect,
  EggHatchEffect,
  EnemyEntity,
  ExplosionEffect,
  FeatherBurstEffect,
  FloatingText,
  GroundCrackEffect,
  GroundStuckProjectile,
  HazardZone,
  HealBurstEffect,
  HitNovaEffect,
  LightningBoltEffect,
  MagicImpactEffect,
  MeteorDropEffect,
  ParachuteDropEffect,
  Particle,
  PickupEntity,
  PlayerAfterimage,
  PlayerEntity,
  ProjectileEntity,
  RedShockwaveEffect,
  RemotePlayerRender,
  RingWaveEffect,
  RollingPropEffect,
  ShieldHitEffect,
  SlashEffect,
  SpritePopup,
  TornadoEntity,
  WeaponSlashStyle,
} from '../game/engineTypes';
import { coopClient } from '../game/coopClient';
import {
  COOP_SLOT_COLORS,
  CoopEnemySync,
  CoopMatchEndedPayload,
  CoopPickupSync,
  CoopRoomSnapshot,
} from '../game/coopTypes';
import {
  hasConnectedGamepad,
  pollGamepad,
  resetGamepadState,
  rumbleGamepad,
} from '../game/gamepad';
import { renderArenaFrame } from '../game/renderer';
import { sound } from '../game/sound';
import {
  ActiveWeapon,
  CombatEffectSpriteKey,
  EnemyType,
  MatchSummary,
  MysteryEffectType,
  PlayerSaveData,
  PlayMode,
  WeaponSkillDef,
  WeaponSwapId,
} from '../game/types';
import { GoldBadge, SpriteNumber } from './SpriteDigits';

interface BattleArenaProps {
  saveData: PlayerSaveData;
  mode: PlayMode;
  stage: number;
  coopRoom?: CoopRoomSnapshot | null;
  coopSelfId?: string | null;
  onCoopFinish?: (result: CoopMatchEndedPayload) => void;
  onToggleMute: () => void;
  onFinish: (summary: MatchSummary) => void;
  onAbortToMenu: () => void;
}

interface HudSnapshot {
  hp: number;
  maxHp: number;
  combo: number;
  maxCombo: number;
  blueCharge: number;
  kills: number;
  totalEnemies: number;
  goldEarned: number;
  skill1Cd: number;
  skill1MaxCd: number;
  skill2Cd: number;
  skill2MaxCd: number;
  dodgeCd: number;
  activeWeapon: ActiveWeapon;
  activeWeaponTimer: number;
  buffs: PlayerEntity['buffs'];
  surgeTriggered: boolean;
  endlessWave: number;
  bannerText: string | null;
  bannerTone: 'warning' | 'info' | 'danger';
  priestCount: number;
  introPhase: 'ready' | 'go' | null;
  elapsedSec: number;
  downed: boolean;
  reviveProgress: number;
  teammates: Array<{
    id: string;
    slot: number;
    name: string;
    color: string;
    hp: number;
    maxHp: number;
    downed: boolean;
    reviveProgress: number;
  }>;
}

export function BattleArena({
  saveData,
  mode,
  stage,
  coopRoom = null,
  coopSelfId = null,
  onCoopFinish,
  onToggleMute,
  onFinish,
  onAbortToMenu,
}: BattleArenaProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;
  const [gamepadConnected, setGamepadConnected] = useState<boolean>(() => hasConnectedGamepad());
  const gamepadConnectedRef = useRef(gamepadConnected);
  gamepadConnectedRef.current = gamepadConnected;
  const { isTouchMode, isPortrait, isFullscreen, canFullscreen, toggleFullscreen } = usePlayViewport();
  const isTouchPortrait = isTouchMode && isPortrait;
  const isTouchLandscape = isTouchMode && !isPortrait;

  const stats = computePlayerStats(saveData);
  const stageCfg = getStageConfig(stage);

  const weaponSkills = getWeaponSkillDefs(stats.weapon);
  const skill1Def: WeaponSkillDef | null = weaponSkills[0] ?? null;
  const skill2Def: WeaponSkillDef | null = weaponSkills[1] ?? null;

  const [hud, setHud] = useState<HudSnapshot>({
    hp: stats.maxHp,
    maxHp: stats.maxHp,
    combo: 0,
    maxCombo: 0,
    blueCharge: 0,
    kills: 0,
    totalEnemies: mode === 'TOURNAMENT' ? stageCfg.totalEnemies : 999,
    goldEarned: 0,
    skill1Cd: 0,
    skill1MaxCd: skill1Def ? skill1Def.cooldownSec * (1 - stats.cooldownReduction) : 0,
    skill2Cd: 0,
    skill2MaxCd: skill2Def ? skill2Def.cooldownSec * (1 - stats.cooldownReduction) : 0,
    dodgeCd: 0,
    activeWeapon: 'default',
    activeWeaponTimer: 0,
    buffs: [],
    surgeTriggered: false,
    endlessWave: 1,
    bannerText: mode === 'ENDLESS' ? 'ĐẤU TRƯỜNG VÔ TẬN — CÀY VÀNG & LẬP KỶ LỤC!' : `MÀN ${stage} · ${stageCfg.chapter.name.toUpperCase()}`,
    bannerTone: 'info',
    priestCount: 0,
    introPhase: 'ready',
    elapsedSec: 0,
    downed: false,
    reviveProgress: 0,
    teammates: [],
  });

  // Mutable input refs for 60fps loop
  const keysRef = useRef<Record<string, boolean>>({});
  const dpadRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const gamepadAxisRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const joyPadRef = useRef<HTMLDivElement | null>(null);
  const joyKnobRef = useRef<HTMLImageElement | null>(null);
  const joyActivePointerRef = useRef<number | null>(null);
  const actionsRef = useRef<{
    attack: () => void;
    dodge: () => void;
    skill1: () => void;
    skill2: () => void;
    cashOutEndless: () => void;
  } | null>(null);

  const finishCalledRef = useRef(false);

  const handleRestart = useCallback(() => {
    onAbortToMenu();
  }, [onAbortToMenu]);

  useEffect(() => {
    const syncConnected = () => setGamepadConnected(hasConnectedGamepad());
    window.addEventListener('gamepadconnected', syncConnected);
    window.addEventListener('gamepaddisconnected', syncConnected);
    syncConnected();
    return () => {
      window.removeEventListener('gamepadconnected', syncConnected);
      window.removeEventListener('gamepaddisconnected', syncConnected);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.max(2, Math.min(3, window.devicePixelRatio || 1));
    canvas.width = CANVAS_WIDTH * dpr;
    canvas.height = CANVAS_HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const biome = mode === 'ENDLESS' ? 'volcano' : getBiomeForStage(stage);
    const skyImg = new Image();
    const groundImg = new Image();
    const goldCoinImg = new Image();
    const mysteryImg = new Image();
    goldCoinImg.src = GAME_ASSETS.goldCoin;
    mysteryImg.src = GAME_ASSETS.iconMysteryQuestion;

    const effectImages: Partial<Record<CombatEffectSpriteKey, HTMLImageElement>> = {};
    (Object.keys(EFFECT_SPRITE_PATHS) as CombatEffectSpriteKey[]).forEach((k) => {
      const img = new Image();
      img.src = EFFECT_SPRITE_PATHS[k];
      effectImages[k] = img;
    });

    const npcSprites: Partial<Record<NpcSpriteKey, HTMLImageElement>> = {};
    (Object.keys(NPC_SPRITE_PATHS) as NpcSpriteKey[]).forEach((k) => {
      const img = new Image();
      img.src = NPC_SPRITE_PATHS[k];
      npcSprites[k] = img;
    });

    const arsenalSprites: Record<string, HTMLImageElement> = {};
    const imgCacheByUrl = new Map<string, HTMLImageElement>();
    for (const entry of getAllArsenalSpriteEntries()) {
      let im = imgCacheByUrl.get(entry.url);
      if (!im) {
        im = new Image();
        im.src = entry.url;
        imgCacheByUrl.set(entry.url, im);
      }
      arsenalSprites[entry.key] = im;
    }

    const labelComboCyanImg = new Image();
    labelComboCyanImg.src = GAME_ASSETS.labelComboCyan;
    const comboGlowMaskImg = new Image();
    comboGlowMaskImg.src = GAME_ASSETS.comboGlowMask;
    const shockwaveRingImg = new Image();
    shockwaveRingImg.src = GAME_ASSETS.fxShockwaveRing;
    const goldFlareImg = new Image();
    goldFlareImg.src = GAME_ASSETS.fxGoldFlare;
    const comboDigitImgs = CYAN_COMBO_DIGIT_PATHS.map((src) => {
      const im = new Image();
      im.src = src;
      return im;
    });
    const comboGlowDigitImgs = COMBO_GLOW_DIGIT_PATHS.map((src) => {
      const im = new Image();
      im.src = src;
      return im;
    });
    const bigWhiteDigitImgs = BIG_WHITE_DIGIT_PATHS.map((src) => {
      const im = new Image();
      im.src = src;
      return im;
    });
    const uiSprites: ArenaUiSprites = {
      labelComboCyan: labelComboCyanImg,
      comboGlowMask: comboGlowMaskImg,
      comboDigits: comboDigitImgs,
      comboGlowDigits: comboGlowDigitImgs,
      bigWhiteDigits: bigWhiteDigitImgs,
      shockwaveRing: shockwaveRingImg,
      goldFlare: goldFlareImg,
    };

    if (biome === 'forest') {
      skyImg.src = GAME_ASSETS.skyForest;
      groundImg.src = GAME_ASSETS.groundForest;
    } else if (biome === 'fortress') {
      skyImg.src = GAME_ASSETS.skyFortress;
      groundImg.src = GAME_ASSETS.groundFortress;
    } else {
      skyImg.src = GAME_ASSETS.skyVolcano;
      groundImg.src = GAME_ASSETS.groundVolcano;
    }

    let nextId = 1;
    let time = 0;
    let kills = 0;
    let spawnedCount = 0;
    let spawnTimer = 0.7;
    let maxComboRun = 0;
    let blueStrikesCount = 0;
    let goldEarned = 0;
    let surgeTriggered = false;
    let bossSpawned = false;
    let endlessWave = 1;
    let screenShake = 0;
    let lastCritSpriteTime = -1;
    let bannerTimer = 2.6;
    let bannerText: string | null =
      mode === 'ENDLESS'
        ? 'ĐẤU TRƯỜNG VÔ TẬN — HẠ ĐỊCH ĐỂ NHẬN VÀNG!'
        : `MÀN ${stage} · ${stageCfg.chapter.name.toUpperCase()}`;
    let bannerTone: 'warning' | 'info' | 'danger' = 'info';

    const isCoop = Boolean(coopRoom && coopSelfId);
    const selfSlot = coopRoom?.players.find((p) => p.id === coopSelfId)?.slot ?? 0;
    const selfColor = COOP_SLOT_COLORS[selfSlot] ?? '#22C55E';
    const selfName = coopRoom?.players.find((p) => p.id === coopSelfId)?.name ?? 'Bạn';
    const coopPlayerCount = coopRoom?.players.length ?? 1;
    const coopTotalEnemies =
      isCoop && mode === 'TOURNAMENT'
        ? Math.round(stageCfg.totalEnemies * (1 + (coopPlayerCount - 1) * 0.35))
        : stageCfg.totalEnemies;
    const coopEnemyHpMult = isCoop ? 1 + (coopPlayerCount - 1) * 0.65 : 1;
    const coopMaxConcurrent = isCoop
      ? Math.min(14, stageCfg.maxConcurrent + coopPlayerCount - 1)
      : stageCfg.maxConcurrent;
    const isCoopHost = () => !isCoop || coopClient.isHost();

    let localDowned = false;
    let localReviveProgress = 0;
    let coopPlayerSyncTimer = 0;
    let coopEnemySyncTimer = 0;
    let coopReviveSendTimer = 0;

    type RemoteEntry = RemotePlayerRender & { targetX: number; targetY: number };
    const remotePlayersMap = new Map<string, RemoteEntry>();
    if (isCoop && coopRoom) {
      for (const plInfo of coopRoom.players) {
        if (plInfo.id === coopSelfId) continue;
        const spawnX = 160 + plInfo.slot * 55;
        const spawnY = 390 + (plInfo.slot % 2) * 38;
        remotePlayersMap.set(plInfo.id, {
          id: plInfo.id,
          slot: plInfo.slot,
          name: plInfo.name,
          color: COOP_SLOT_COLORS[plInfo.slot] ?? '#38BDF8',
          x: spawnX,
          y: spawnY,
          targetX: spawnX,
          targetY: spawnY,
          vx: 0,
          vy: 0,
          facing: 1,
          hp: plInfo.loadout.maxHp,
          maxHp: plInfo.loadout.maxHp,
          downed: false,
          reviveProgress: 0,
          attackTimer: 0,
          attackDuration: 0.35,
          isBlueStrike: false,
          activeWeapon: 'default',
          dodgeTimer: 0,
          dodgeDirX: 1,
          dodgeDirY: 0,
          hitFlashTimer: 0,
          walkPhase: 0,
          spinTimer: 0,
          hurtSpriteTimer: 0,
          tauntTimer: 0,
          shockTimer: 0,
          healAuraTimer: 0,
          costumeId: plInfo.loadout.costumeId,
          weaponId: plInfo.loadout.weaponId,
          helmetId: plInfo.loadout.helmetId,
          shieldActive: false,
        });
      }
    }

    const player: PlayerEntity = {
      x: isCoop ? 160 + selfSlot * 55 : 210,
      y: isCoop ? 390 + (selfSlot % 2) * 38 : 415,
      vx: 0,
      vy: 0,
      facing: 1,
      hp: stats.maxHp,
      maxHp: stats.maxHp,
      attackTimer: 0,
      attackDuration: stats.attackLockDuration,
      attackSwingDir: 1,
      isBlueStrike: false,
      hitEnemyIdsThisSwing: new Set(),
      secondHitEnemyIdsThisSwing: new Set(),
      activeWeapon: 'default',
      activeWeaponTimer: 0,
      dodgeTimer: 0,
      dodgeCooldown: 0,
      dodgeDirX: 1,
      dodgeDirY: 0,
      invulnTimer: 0,
      hitFlashTimer: 0,
      walkPhase: 0,
      spinTimer: 0,
      spinHitIds: new Set(),
      combo: 0,
      blueChargeMeter: 0,
      buffs: [],
      shockTimer: 0,
      freezeTimer: 0,
      hurtSpriteTimer: 0,
      healAuraTimer: 0,
      tauntTimer: 0,
    };

    const skill1MaxCd = skill1Def ? skill1Def.cooldownSec * (1 - stats.cooldownReduction) : 0;
    const skill2MaxCd = skill2Def ? skill2Def.cooldownSec * (1 - stats.cooldownReduction) : 0;
    let skill1Cd = 0;
    let skill2Cd = 0;

    const enemies: EnemyEntity[] = [];
    const projectiles: ProjectileEntity[] = [];
    let pendingPlayerSlash: {
      threshold: number;
      isBlue: boolean;
      isHammerCircle?: boolean;
      weaponKind: 'default' | WeaponSwapId;
      accentColor: string;
      vfxStyle: WeaponSlashStyle;
      duration: number;
      radius: number;
    } | null = null;
    let pendingPlayerThrow: {
      threshold: number;
      isBlue: boolean;
      weaponId: string;
      accentColor: string;
      damage: number;
      knockback: number;
      critBonus: number;
      range: number;
    } | null = null;
    const tornadoes: TornadoEntity[] = [];
    const hazards: HazardZone[] = [];
    const pickups: PickupEntity[] = [];
    const slashes: SlashEffect[] = [];
    const particles: Particle[] = [];
    const texts: FloatingText[] = [];
    const spritePopups: SpritePopup[] = [];
    const lightningBolts: LightningBoltEffect[] = [];
    const corpses: CorpseEffect[] = [];
    const featherBursts: FeatherBurstEffect[] = [];
    const ringWaves: RingWaveEffect[] = [];
    const eggHatches: EggHatchEffect[] = [];
    const parachuteDrops: ParachuteDropEffect[] = [];
    const dustSplashes: DustSplashEffect[] = [];
    const explosions: ExplosionEffect[] = [];
    const redShockwaves: RedShockwaveEffect[] = [];
    const healBursts: HealBurstEffect[] = [];
    const hitNovas: HitNovaEffect[] = [];
    const groundCracks: GroundCrackEffect[] = [];
    const magicImpacts: MagicImpactEffect[] = [];
    const arcanePillars: ArcanePillarEffect[] = [];
    const shieldHits: ShieldHitEffect[] = [];
    const meteorDrops: (MeteorDropEffect & { impacted?: boolean; damage?: number; fromPlayer?: boolean })[] = [];
    const stuckProjectiles: GroundStuckProjectile[] = [];
    const rollingProps: RollingPropEffect[] = [];
    const afterimages: PlayerAfterimage[] = [];
    const delayedSkills: Array<{ timer: number; run: () => void }> = [];
    let afterimageSpawnTimer = 0;
    let balloonDropTimer = 11.5;
    let arenaEventTimer = 9.5;
    let swingCounter = 0;
    const pendingAirdrops: Array<{
      type: EnemyType;
      isElite: boolean;
      x: number;
      y: number;
      facing: 1 | -1;
      timer: number;
    }> = [];
    let comboPopTimer = 0;
    let playerDyingTimer = 0;
    let playerVictoryTimer = 0;
    let shurikenRainQueue = 0;
    let shurikenRainTimer = 0;

    function addText(x: number, y: number, text: string, color: string, size = 15) {
      texts.push({ x, y, vy: -42, text, color, size, life: 0.95, maxLife: 0.95 });
    }

    function addSpritePopup(
      x: number,
      y: number,
      spriteKey: CombatEffectSpriteKey,
      scale = 0.65,
      life = 1.15
    ) {
      spritePopups.push({ x, y, vy: -26, spriteKey, scale, life, maxLife: life });
    }

    function addParticles(x: number, y: number, color: string, count: number, speed = 130) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const sp = (0.3 + Math.random() * 0.7) * speed;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp - 30,
          size: 2.5 + Math.random() * 3.5,
          color,
          life: 0.35 + Math.random() * 0.35,
          maxLife: 0.7,
          gravity: 260,
        });
      }
    }

    function addLightningStrike(
      x: number,
      y: number,
      scale = 1,
      variant: 'cyan' | 'purple' = 'cyan'
    ) {
      lightningBolts.push({ x, y, life: 0.34, maxLife: 0.34, scale, variant });
      addGroundCrack(x, y, 'bolt', scale * 0.92);
      addParticles(x, y - 16, variant === 'purple' ? '#C084FC' : '#38BDF8', 10, 175);
    }

    function addGroundCrack(
      x: number,
      y: number,
      kind: GroundCrackEffect['kind'],
      scale = 1,
      variant?: 0 | 1
    ) {
      const life = kind === 'scorch' ? 4.2 : kind === 'bolt' ? 2.4 : 2.8;
      if (groundCracks.length > 26) groundCracks.shift();
      groundCracks.push({
        x,
        y,
        scale,
        kind,
        variant: variant ?? (Math.random() > 0.5 ? 1 : 0),
        life,
        maxLife: life,
      });
    }

    function addMagicImpact(
      x: number,
      y: number,
      color: MagicImpactEffect['color'],
      scale = 1
    ) {
      const life = color === 'cyan_star' || color === 'white_nova' ? 0.24 : 0.36;
      magicImpacts.push({ x, y, scale, color, life, maxLife: life });
    }

    function addArcanePillar(
      x: number,
      y: number,
      kind: ArcanePillarEffect['kind'],
      scale = 1,
      duration = 0.72
    ) {
      arcanePillars.push({ x, y, scale, kind, life: duration, maxLife: duration });
    }

    function addShieldHit(x: number, y: number, facing: 1 | -1, scale = 1) {
      shieldHits.push({ x, y, facing, scale, life: 0.26, maxLife: 0.26 });
    }

    function addMeteorDrop(
      x: number,
      y: number,
      kind: MeteorDropEffect['kind'],
      scale = 1,
      damage = 0,
      duration = 0.78,
      fromPlayer = false
    ) {
      meteorDrops.push({
        x,
        y,
        startX: x + (kind === 'meteor' ? (Math.random() > 0.5 ? 140 : -140) : 0),
        startY: -90,
        scale,
        kind,
        life: duration,
        maxLife: duration,
        impacted: false,
        damage,
        fromPlayer,
      });
    }

    function addStuckProjectile(
      x: number,
      y: number,
      facing: 1 | -1,
      kind: GroundStuckProjectile['kind'],
      scale = 1,
      weaponId?: string
    ) {
      if (stuckProjectiles.length > 28) stuckProjectiles.shift();
      stuckProjectiles.push({
        x,
        y,
        facing,
        kind,
        weaponId,
        scale,
        life: 3.4,
        maxLife: 3.4,
      });
    }

    function addRollingProp(
      kind: RollingPropEffect['kind'],
      y: number,
      fromRight: boolean,
      damage: number,
      scale = 1
    ) {
      const startX = fromRight ? CANVAS_WIDTH + 48 : -48;
      const vx = (fromRight ? -1 : 1) * (kind === 'snowball' ? 195 : kind === 'spike_roller' ? 235 : 210);
      rollingProps.push({
        id: nextId++,
        x: startX,
        y,
        vx,
        kind,
        radius: 30 * scale,
        damage,
        hitPlayer: false,
        hitEnemyIds: new Set(),
        scale,
        life: 6.2,
        maxLife: 6.2,
      });
    }

    function addCorpse(
      kind: CorpseEffect['kind'],
      x: number,
      y: number,
      vx: number,
      facing: 1 | -1,
      scale = 1
    ) {
      const maxLife =
        kind === 'shock' || kind === 'burn' ? 1.1 : kind === 'shatter' ? 0.55 : 0.85;
      const variant = (Math.floor(Math.random() * 3) as 0 | 1 | 2);
      corpses.push({ kind, variant, x, y, vx, facing, scale, life: maxLife, maxLife });
    }

    function addFeatherBurst(x: number, y: number, scale = 1, withStarburst = true) {
      featherBursts.push({
        x,
        y,
        scale,
        life: 0.36,
        maxLife: 0.36,
        withStarburst,
        flip: Math.random() > 0.5 ? 1 : -1,
      });
    }

    function addRingWave(
      x: number,
      y: number,
      startRadius: number,
      endRadius: number,
      colorTint: 'blue' | 'gold' | 'white' = 'white',
      duration = 0.28
    ) {
      ringWaves.push({
        x,
        y,
        startRadius,
        endRadius,
        colorTint,
        life: duration,
        maxLife: duration,
      });
    }

    function addEggHatch(x: number, y: number, facing: 1 | -1, scale = 1) {
      eggHatches.push({
        x,
        y,
        facing,
        scale,
        life: 0.62,
        maxLife: 0.62,
      });
    }

    function addParachuteDrop(
      x: number,
      y: number,
      facing: 1 | -1,
      scale = 1,
      duration = 0.76,
      variant: 0 | 1 | 2 | 3 | 4 = 0
    ) {
      parachuteDrops.push({
        x,
        y,
        facing,
        scale,
        variant,
        life: duration,
        maxLife: duration,
      });
    }

    function addDustSplash(
      x: number,
      y: number,
      scale = 1,
      kind: 'crown' | 'skid' | 'geyser' = 'crown',
      facing: 1 | -1 = 1
    ) {
      dustSplashes.push({
        x,
        y,
        scale,
        kind,
        facing,
        life: kind === 'geyser' ? 0.62 : 0.50,
        maxLife: kind === 'geyser' ? 0.62 : 0.50,
      });
    }

    function addExplosion(
      x: number,
      y: number,
      scale = 1,
      variant?: ExplosionEffect['variant']
    ) {
      const variants: ExplosionEffect['variant'][] = ['A', 'B', 'C', 'D'];
      const chosen = variant ?? variants[Math.floor(Math.random() * variants.length)];
      explosions.push({
        variant: chosen,
        x,
        y,
        scale,
        life: 0.48,
        maxLife: 0.48,
      });
    }

    function addRedShockwave(x: number, y: number, scale = 1, withBurst = true) {
      redShockwaves.push({
        x,
        y,
        scale,
        life: 0.34,
        maxLife: 0.34,
        withBurst,
      });
    }

    function addHealBurst(x: number, y: number, scale = 1) {
      healBursts.push({
        x,
        y,
        scale,
        life: 0.42,
        maxLife: 0.42,
      });
    }

    function addHitNova(x: number, y: number, scale = 1, variant?: 1 | 2) {
      hitNovas.push({
        x,
        y,
        scale,
        life: 0.18,
        maxLife: 0.18,
        variant: variant ?? (Math.random() > 0.5 ? 1 : 2),
        angle: Math.random() * Math.PI * 2,
      });
    }

    function showBanner(msg: string, tone: 'warning' | 'info' | 'danger' = 'warning', duration = 2.6) {
      bannerText = msg;
      bannerTone = tone;
      bannerTimer = duration;
    }

    function buildEnemyEntity(
      type: EnemyType,
      isElite: boolean,
      x: number,
      y: number,
      facing: 1 | -1
    ): EnemyEntity {
      const hpMult = mode === 'ENDLESS' ? 0.85 + endlessWave * 0.14 : stageCfg.enemyHpScale;
      const dmgMult = mode === 'ENDLESS' ? 0.8 + endlessWave * 0.08 : stageCfg.enemyDmgScale;

      let baseHp = 52;
      let baseDmg = 10;
      let baseSpeed = 92;
      let radius = 22;

      switch (type) {
        case 'bomber':
          baseHp = 46;
          baseDmg = 15;
          baseSpeed = 76;
          break;
        case 'kamikaze':
          baseHp = 34;
          baseDmg = 22;
          baseSpeed = 148;
          break;
        case 'burrower':
          baseHp = 56;
          baseDmg = 13;
          baseSpeed = 105;
          break;
        case 'mage':
          baseHp = 44;
          baseDmg = 14;
          baseSpeed = 72;
          break;
        case 'priest':
          baseHp = 64;
          baseDmg = 8;
          baseSpeed = 70;
          break;
        case 'boss':
          baseHp = 380;
          baseDmg = 24;
          baseSpeed = 88;
          radius = 34;
          break;
        case 'grunt':
        default:
          baseHp = 58;
          baseDmg = 11;
          baseSpeed = 96;
          break;
      }

      const eliteHp = isElite ? 1.85 : 1;
      const eliteDmg = isElite ? 1.32 : 1;
      const finalHp = Math.round(baseHp * hpMult * eliteHp * coopEnemyHpMult);

      return {
        id: nextId++,
        type,
        x,
        y,
        vx: 0,
        vy: 0,
        facing,
        hp: finalHp,
        maxHp: finalHp,
        baseSpeed: baseSpeed * (isElite ? 1.08 : 1),
        damage: Math.round(baseDmg * dmgMult * eliteDmg),
        radius,
        isElite,
        scale: type === 'boss' ? 1.48 : isElite ? 1.24 : 1.0,
        stateTimer: 0.6 + Math.random() * 0.8,
        attackCooldown: 0.6 + Math.random() * 0.6,
        windupTimer: 0,
        hitFlashTimer: 0,
        walkPhase: Math.random() * Math.PI * 2,
        knockbackVx: 0,
        knockbackVy: 0,
        burrowPhase: type === 'burrower' ? 'above' : undefined,
        fuseTimer: 0,
        healPulseTimer: type === 'priest' ? 2.4 : undefined,
        healingTargetIds: [],
      };
    }

    function spawnEnemy(type: EnemyType, isElite: boolean) {
      const fromRight = Math.random() > 0.38;
      const facing: 1 | -1 = fromRight ? -1 : 1;
      const y = FLOOR_MIN_Y + 18 + Math.random() * (FLOOR_MAX_Y - FLOOR_MIN_Y - 36);
      const shouldParachute =
        type === 'bomber' ||
        type === 'mage' ||
        (type === 'kamikaze' && Math.random() < 0.65) ||
        (type === 'grunt' && Math.random() < 0.25);

      if (shouldParachute) {
        const dropX = ARENA_MIN_X + 70 + Math.random() * (ARENA_MAX_X - ARENA_MIN_X - 140);
        const dropScale = isElite ? 1.12 : 0.96;
        const dropDuration = 0.76;
        const pVariant: 0 | 1 = isElite || type === 'bomber' ? 1 : 0;
        addParachuteDrop(dropX, y, dropX >= player.x ? -1 : 1, dropScale, dropDuration, pVariant);
        pendingAirdrops.push({
          type,
          isElite,
          x: dropX,
          y,
          facing: dropX >= player.x ? -1 : 1,
          timer: dropDuration,
        });
        return;
      }

      const x = fromRight ? CANVAS_WIDTH + 30 : -30;
      enemies.push(buildEnemyEntity(type, isElite, x, y, facing));
      const hatchX = fromRight ? ARENA_MAX_X - 18 : ARENA_MIN_X + 18;
      addEggHatch(hatchX, y, facing, type === 'boss' ? 1.25 : isElite ? 1.1 : 0.96);
    }

    function pickEnemyType(): EnemyType {
      if (mode === 'ENDLESS') {
        const pool: EnemyType[] = ['grunt', 'grunt'];
        if (endlessWave >= 2) pool.push('bomber', 'kamikaze');
        if (endlessWave >= 3) pool.push('burrower', 'mage');
        if (endlessWave >= 4) pool.push('priest');
        return pool[Math.floor(Math.random() * pool.length)];
      }
      const pool = stageCfg.availableTypes;
      // Bias slightly against too many simultaneous priests
      const priestCount = enemies.filter((e) => e.type === 'priest').length;
      const filtered = priestCount >= 2 ? pool.filter((t) => t !== 'priest') : pool;
      return filtered[Math.floor(Math.random() * filtered.length)] || 'grunt';
    }

    function damagePlayer(
      rawDmg: number,
      knockFromX: number,
      cause: 'melee' | 'shock' | 'burn' = 'melee'
    ) {
      if (player.invulnTimer > 0 || player.dodgeTimer > 0 || playerDyingTimer > 0) return;
      if (player.buffs.some((b) => b.type === 'shield')) {
        const hitDir: 1 | -1 = knockFromX >= player.x ? 1 : -1;
        addShieldHit(player.x + hitDir * 14, player.y, hitDir, 1.08);
        addMagicImpact(player.x + hitDir * 18, player.y - 26, 'cyan_star', 0.85);
        addText(player.x, player.y - 54, 'MIỄN NHIỄM!', '#FACC15', 14);
        return;
      }
      const reduced = Math.max(2, Math.round(rawDmg * (1 - stats.armorReduction)));
      if (stats.blockChance > 0 && Math.random() < stats.blockChance) {
        const hitDir: 1 | -1 = knockFromX >= player.x ? 1 : -1;
        const blockedDmg = Math.max(1, Math.round(reduced * 0.5));
        player.hp = Math.max(0, player.hp - blockedDmg);
        player.hitFlashTimer = 0.14;
        player.invulnTimer = 0.45;
        addShieldHit(player.x + hitDir * 14, player.y, hitDir, 0.95);
        addRingWave(player.x, player.y - 22, 10, 52, 'blue', 0.25);
        addText(player.x, player.y - 68, 'ĐỠ ĐÒN!', '#38BDF8', 14);
        addText(player.x, player.y - 48, `-${blockedDmg}`, '#93C5FD', 15);
        sound.dodge();
        rumbleGamepad(0.25, 0.35, 80);
        const dir = player.x >= knockFromX ? 1 : -1;
        player.x = Math.max(ARENA_MIN_X, Math.min(ARENA_MAX_X, player.x + dir * 10));
        if (player.hp <= 0 && !finishCalledRef.current && playerDyingTimer <= 0 && !localDowned) {
          if (isCoop) {
            localDowned = true;
            localReviveProgress = 0;
            addCorpse('knockback', player.x, player.y, dir * 130, player.facing, 0.9);
            addText(player.x, player.y - 68, 'GỤC NGÃ!', '#FB7185', 18);
            addRingWave(player.x, player.y, 16, 78, 'gold', 0.35);
            sendLocalPlayerState(true);
          } else {
            playerDyingTimer = 0.72;
            addCorpse('knockback', player.x, player.y, dir * 185, player.facing, 1.08);
          }
        }
        return;
      }
      player.hp = Math.max(0, player.hp - reduced);
      player.hitFlashTimer = 0.2;
      player.invulnTimer = 0.55;
      if (cause === 'shock') {
        player.shockTimer = 0.32;
        addLightningStrike(player.x, player.y, 0.9, 'purple');
      } else {
        player.hurtSpriteTimer = rawDmg >= 20 ? 0.48 : 0.28;
      }
      addFeatherBurst(player.x, player.y - 26, 0.9, true);
      // Taking damage resets combo!
      if (player.combo > 0) {
        addText(player.x, player.y - 68, 'MẤT COMBO!', '#FB7185', 13);
      }
      player.combo = 0;
      player.blueChargeMeter = Math.max(0, player.blueChargeMeter - 35);
      screenShake = 0.35;
      sound.playerHurt();
      rumbleGamepad(0.6, 0.85, 150);
      addText(player.x, player.y - 48, `-${reduced}`, '#EF4444', 17);
      addParticles(player.x, player.y - 24, '#EF4444', 8, 120);

      const dir = player.x >= knockFromX ? 1 : -1;
      player.x = Math.max(ARENA_MIN_X, Math.min(ARENA_MAX_X, player.x + dir * 18));

      if (player.hp <= 0 && !finishCalledRef.current && playerDyingTimer <= 0 && !localDowned) {
        if (isCoop) {
          localDowned = true;
          localReviveProgress = 0;
          addCorpse('knockback', player.x, player.y, dir * 130, player.facing, 0.9);
          addText(player.x, player.y - 68, 'GỤC NGÃ!', '#FB7185', 18);
          addRingWave(player.x, player.y, 16, 78, 'gold', 0.35);
          sendLocalPlayerState(true);
        } else {
          playerDyingTimer = 0.72;
          addCorpse('knockback', player.x, player.y, dir * 185, player.facing, 1.08);
        }
      }
    }

    function sendLocalPlayerState(forceDowned?: boolean) {
      if (!isCoop) return;
      coopClient.send({
        type: 'player_state',
        state: {
          x: Math.round(player.x * 10) / 10,
          y: Math.round(player.y * 10) / 10,
          vx: Math.round(player.vx),
          vy: Math.round(player.vy),
          facing: player.facing,
          hp: Math.round(player.hp),
          maxHp: Math.round(player.maxHp),
          downed: forceDowned ?? localDowned,
          reviveProgress: localReviveProgress,
          attackTimer: player.attackTimer,
          attackDuration: player.attackDuration,
          isBlueStrike: player.isBlueStrike,
          activeWeapon: player.activeWeapon,
          dodgeTimer: player.dodgeTimer,
          dodgeDirX: player.dodgeDirX,
          dodgeDirY: player.dodgeDirY,
          hitFlashTimer: player.hitFlashTimer,
          walkPhase: player.walkPhase,
          spinTimer: player.spinTimer,
          hurtSpriteTimer: player.hurtSpriteTimer,
          tauntTimer: player.tauntTimer,
          shockTimer: player.shockTimer,
          freezeTimer: player.freezeTimer,
          healAuraTimer: player.healAuraTimer,
          combo: player.combo,
          costumeId: saveData.equippedCostume,
          weaponId: saveData.equippedWeaponId,
          helmetId: saveData.equippedHelmetId,
          shieldActive: player.buffs.some((b) => b.type === 'shield'),
        },
      });
    }

    function getNearestLivingTarget(ex: number, ey: number): { x: number; y: number } {
      if (!isCoop) return player;
      let bestX = player.x;
      let bestY = player.y;
      let bestDist = localDowned ? Number.POSITIVE_INFINITY : Math.hypot(player.x - ex, player.y - ey);
      for (const rm of remotePlayersMap.values()) {
        if (rm.downed) continue;
        const d = Math.hypot(rm.x - ex, rm.y - ey);
        if (d < bestDist) {
          bestDist = d;
          bestX = rm.x;
          bestY = rm.y;
        }
      }
      return { x: bestX, y: bestY };
    }

    function damageEnemy(
      enemy: EnemyEntity,
      baseDamage: number,
      knockDirX: number,
      knockStrength: number,
      isBlue = false,
      allowCombo = true,
      critBonus = 0,
      cause: 'melee' | 'shock' | 'freeze' | 'burn' = 'melee'
    ) {
      if (enemy.burrowPhase === 'underground') return;

      const hasDoubleDmg = player.buffs.some((b) => b.type === 'double_dmg');
      const isCrit = Math.random() < Math.min(0.95, stats.critRate + critBonus);
      let finalDmg = baseDamage * (hasDoubleDmg ? 2 : 1) * (isCrit ? stats.critDamageMult : 1);
      finalDmg = Math.max(1, Math.round(finalDmg));

      const wasFrozen = (enemy.freezeTimer ?? 0) > 0;
      if (isCoop && !isCoopHost()) {
        // Optimistic visual feedback + send hit to authoritative host
        enemy.hitFlashTimer = 0.14;
        enemy.knockbackVx = knockDirX * knockStrength * 0.4;
        coopClient.send({
          type: 'enemy_hit',
          hit: {
            enemyId: enemy.id,
            damage: finalDmg,
            knockDirX,
            knockStrength,
            isBlue,
            isCrit,
            cause,
          },
        });
      } else {
        enemy.hp -= finalDmg;
        enemy.hitFlashTimer = 0.14;
        enemy.knockbackVx = knockDirX * knockStrength;
      }
      if (enemy.type !== 'boss') {
        enemy.hurtSpriteTimer = 0.16;
        const heavyHit =
          knockStrength > 0 &&
          (isBlue ||
            knockStrength >= 240 ||
            (player.activeWeapon === 'greatsword' && Math.random() < 0.7));
        if (heavyHit && enemy.hp > 0 && (enemy.knockdownTimer ?? 0) <= 0) {
          enemy.knockdownTimer = 1.15;
          enemy.windupTimer = 0;
        }
      }

      addFeatherBurst(enemy.x, enemy.y - 26 * enemy.scale, enemy.scale * (isBlue ? 1.15 : 0.9), true);
      if (knockStrength >= 220 && enemy.hp > 0) {
        addDustSplash(enemy.x, enemy.y, 0.92 * enemy.scale, 'skid', knockDirX >= 0 ? 1 : -1);
      }
      // Standard hit spark (no extra VFX for critical hits)
      addHitNova(
        enemy.x,
        enemy.y - 26 * enemy.scale,
        enemy.scale * (isBlue ? 1.24 : 0.9),
        isBlue ? 1 : 2
      );
      if (isBlue || player.activeWeapon === 'greatsword') {
        addMagicImpact(
          enemy.x,
          enemy.y - 28 * enemy.scale,
          isBlue ? 'cyan_star' : 'white_nova',
          enemy.scale * (isBlue ? 1.0 : 0.78)
        );
      }

      if (cause === 'shock') {
        enemy.shockTimer = Math.max(enemy.shockTimer ?? 0, 0.42);
        enemy.windupTimer = 0;
        addLightningStrike(enemy.x, enemy.y, enemy.scale * 0.95, 'purple');
      } else if (cause === 'burn') {
        const wasBurning = (enemy.burnTimer ?? 0) > 0;
        enemy.burnTimer = Math.max(enemy.burnTimer ?? 0, 3.5);
        if (!wasBurning) {
          enemy.burnTickTimer = 0.5;
        }
      }

      sound.hit(isBlue);
      addParticles(
        enemy.x,
        enemy.y - 24,
        isBlue ? '#38BDF8' : '#F8FAFC',
        isBlue ? 11 : 6,
        isBlue ? 180 : 110
      );

      if (isCrit) {
        addText(enemy.x, enemy.y - 46, `${finalDmg} CRIT`, '#FACC15', 15);
      } else if (isBlue) {
        addText(enemy.x, enemy.y - 54, `${finalDmg}!`, '#38BDF8', 20);
      } else {
        addText(enemy.x, enemy.y - 44, `${finalDmg}`, '#F8FAFC', 14);
      }

      if (allowCombo) {
        player.combo = Math.min(MAX_COMBO, player.combo + 1);
        comboPopTimer = 0.18;
        if (player.combo > maxComboRun) maxComboRun = player.combo;
      }

      if (enemy.hp <= 0 && isCoopHost()) {
        const deathKind: CorpseEffect['kind'] = wasFrozen
          ? 'shatter'
          : cause === 'shock'
          ? 'shock'
          : cause === 'burn'
          ? 'burn'
          : 'knockback';
        onEnemyKilled(enemy, deathKind, knockDirX);
      }
    }

    function onEnemyKilled(
      enemy: EnemyEntity,
      deathKind: CorpseEffect['kind'] = 'knockback',
      knockDirX = 1
    ) {
      kills += 1;
      addCorpse(
        deathKind,
        enemy.x,
        enemy.y,
        deathKind === 'knockback' ? knockDirX * 190 : 0,
        enemy.facing,
        enemy.scale
      );
      if (enemy.type === 'boss') {
        addArcanePillar(enemy.x, enemy.y, 'void_vortex', 1.45, 1.35);
        addArcanePillar(enemy.x, enemy.y, 'flame', 1.35, 1.0);
        addGroundCrack(enemy.x, enemy.y, 'scorch', 1.5);
      } else if (enemy.isElite) {
        addArcanePillar(enemy.x, enemy.y, 'flame', 1.02, 0.72);
      }
      const stageGoldScale = Math.pow(stage, 1.45) * 0.55;
      const baseGold =
        enemy.type === 'boss'
          ? Math.round(140 + stage * 14 + stageGoldScale * 8)
          : enemy.isElite
          ? Math.round(24 + stage * 2.2 + stageGoldScale * 1.4)
          : Math.round(10 + stage * 1.1 + stageGoldScale * 0.65);
      const earned = Math.round(baseGold * stats.goldMultiplier);
      goldEarned += earned;
      addText(enemy.x, enemy.y - 24, `+${earned} Vàng`, '#FACC15', 13);
      addParticles(enemy.x, enemy.y - 20, '#F59E0B', 10, 150);

      // Chance to drop Mystery Item or extra Gold coin
      const dropRoll = Math.random();
      if (dropRoll < 0.22) {
        pickups.push({
          id: nextId++,
          kind: 'mystery',
          x: enemy.x,
          y: enemy.y,
          variant: Math.random() > 0.5 ? 0 : 1,
          bobPhase: Math.random() * Math.PI * 2,
          life: 14,
        });
      } else if (dropRoll < 0.42) {
        pickups.push({
          id: nextId++,
          kind: 'gold',
          x: enemy.x,
          y: enemy.y,
          goldValue: Math.round((10 + stage * 0.6) * stats.goldMultiplier),
          bobPhase: Math.random() * Math.PI * 2,
          life: 12,
        });
      }

      if (mode === 'ENDLESS') {
        const newWave = 1 + Math.floor(kills / 12);
        if (newWave > endlessWave) {
          endlessWave = newWave;
          showBanner(`ĐỢT ${endlessWave} — KẺ ĐỊCH ĐÔNG HƠN & NHIỀU VÀNG HƠN!`, 'info', 2.2);
        }
      } else {
        // Check 2/3 stage surge!
        const twoThirds = Math.floor(stageCfg.totalEnemies * 0.66);
        if (!surgeTriggered && kills >= twoThirds && spawnedCount < stageCfg.totalEnemies) {
          surgeTriggered = true;
          showBanner('2/3 MÀN ĐẤU — ĐỊCH TINH ANH ĐANG TỚI!', 'danger', 2.8);
          addSpritePopup(CANVAS_WIDTH / 2, 118, 'enemy_power_up', 0.85, 1.8);
          addSpritePopup(CANVAS_WIDTH / 2, 156, 'enemy_inc_att_speed', 0.68, 1.8);
          screenShake = 0.25;
        }
      }
    }

    function triggerMysteryPickup(pickup: PickupEntity) {
      if (pickup.kind === 'gold') {
        const val = pickup.goldValue || 12;
        goldEarned += val;
        sound.pickup(false);
        addText(player.x, player.y - 54, `+${val} VÀNG!`, '#FACC15', 16);
        return;
      }

      // Mystery item: 62% good, 38% negative!
      const roll = Math.random();
      let effect: MysteryEffectType;
      if (roll < 0.14) effect = 'heal';
      else if (roll < 0.26) effect = 'frenzy';
      else if (roll < 0.37) effect = 'shield';
      else if (roll < 0.48) effect = 'double_dmg';
      else if (roll < 0.56) effect = 'gold_rush';
      else if (roll < 0.62) effect = 'cooldown_reset';
      else if (roll < 0.72) effect = 'reverse_controls';
      else if (roll < 0.82) effect = 'slow';
      else if (roll < 0.92) effect = 'stink_bomb';
      else effect = 'combo_drain';

      const isNeg = ['reverse_controls', 'slow', 'stink_bomb', 'combo_drain'].includes(effect);
      sound.pickup(isNeg);

      switch (effect) {
        case 'heal': {
          const healAmt = Math.round(player.maxHp * 0.25);
          player.hp = Math.min(player.maxHp, player.hp + healAmt);
          player.healAuraTimer = 1.8;
          addHealBurst(player.x, player.y, 1.0);
          addText(player.x, player.y - 54, `+${healAmt} HP`, '#34D399', 16);
          addSpritePopup(player.x, player.y - 82, 'hp_recovery', 0.65, 1.25);
          addParticles(player.x, player.y - 24, '#34D399', 14, 140);
          break;
        }
        case 'frenzy':
          player.buffs = player.buffs.filter((b) => b.type !== 'frenzy');
          player.buffs.push({ type: 'frenzy', label: 'Cuồng Nộ (+Tốc)', isNegative: false, remaining: 7, duration: 7 });
          player.healAuraTimer = 1.2;
          addSpritePopup(player.x, player.y - 78, 'inc_att_speed', 0.62, 1.25);
          break;
        case 'shield':
          player.buffs = player.buffs.filter((b) => b.type !== 'shield');
          player.buffs.push({ type: 'shield', label: 'Bất Tử', isNegative: false, remaining: 5, duration: 5 });
          addSpritePopup(player.x, player.y - 78, 'shield', 0.72, 1.25);
          break;
        case 'double_dmg':
          player.buffs = player.buffs.filter((b) => b.type !== 'double_dmg');
          player.buffs.push({ type: 'double_dmg', label: 'Sát Thương x2', isNegative: false, remaining: 8, duration: 8 });
          addText(player.x, player.y - 54, 'SÁT THƯƠNG X2!', '#FB923C', 16);
          addSpritePopup(player.x, player.y - 82, 'critical', 0.68, 1.25);
          break;
        case 'gold_rush': {
          const bonus = Math.round((45 + stage * 12 + Math.pow(stage, 1.55) * 1.6) * stats.goldMultiplier);
          goldEarned += bonus;
          addText(player.x, player.y - 54, `+${bonus} VÀNG!`, '#FACC15', 17);
          addSpritePopup(player.x, player.y - 82, 'bonus_gold', 0.7, 1.25);
          addParticles(player.x, player.y - 24, '#FACC15', 16, 170);
          break;
        }
        case 'cooldown_reset':
          skill1Cd = 0;
          skill2Cd = 0;
          addSpritePopup(player.x, player.y - 78, 'cool_time', 0.7, 1.25);
          break;
        case 'reverse_controls':
          player.buffs = player.buffs.filter((b) => b.type !== 'reverse_controls');
          player.buffs.push({ type: 'reverse_controls', label: 'Đảo Ngược Phím!', isNegative: true, remaining: 4.5, duration: 4.5 });
          addText(player.x, player.y - 54, 'BẤT LỢI: ĐẢO NGƯỢC PHÍM!', '#F43F5E', 15);
          addSpritePopup(player.x, player.y - 82, 'dec_move_speed', 0.62, 1.25);
          break;
        case 'slow':
          player.buffs = player.buffs.filter((b) => b.type !== 'slow');
          player.buffs.push({ type: 'slow', label: 'Làm Chậm!', isNegative: true, remaining: 5, duration: 5 });
          player.hurtSpriteTimer = 0.55;
          addSpritePopup(player.x, player.y - 78, 'dec_att_speed', 0.62, 1.25);
          break;
        case 'stink_bomb': {
          const dmg = Math.max(8, Math.round(player.maxHp * 0.12));
          player.hp = Math.max(1, player.hp - dmg);
          player.hitFlashTimer = 0.2;
          player.hurtSpriteTimer = 0.55;
          screenShake = 0.3;
          addText(player.x, player.y - 54, `-${dmg} HP!`, '#EF4444', 16);
          addSpritePopup(player.x, player.y - 82, 'bomb', 0.72, 1.2);
          addParticles(player.x, player.y - 20, '#84CC16', 14, 150);
          break;
        }
        case 'combo_drain':
          player.combo = Math.floor(player.combo * 0.5);
          addText(player.x, player.y - 54, 'XUI XẺO: MẤT 50% COMBO!', '#FB7185', 15);
          addSpritePopup(player.x, player.y - 82, 'dec_att_speed', 0.58, 1.15);
          break;
      }
    }

    function executeWeaponSkill(skillDef: WeaponSkillDef) {
      if (skillDef.isSwap && skillDef.swapTarget) {
        const weaponId = skillDef.swapTarget;
        const wDef = WEAPON_SWAPS[weaponId];
        player.activeWeapon = weaponId;
        player.activeWeaponTimer = wDef.durationSec;
        player.tauntTimer = 0.42;
        sound.weaponSwap();
        screenShake = 0.16;
        addParticles(player.x, player.y - 24, wDef.color, 18, 165);
        addFeatherBurst(player.x, player.y - 26, 0.95, true);
        addRingWave(player.x, player.y, 20, 88, 'gold', 0.3);
        addText(player.x, player.y - 62, `ĐỔI VŨ KHÍ: ${wDef.shortName.toUpperCase()}!`, wDef.color, 16);
        if (weaponId === 'twinblade') {
          addSpritePopup(player.x, player.y - 88, 'inc_att_speed', 0.6, 1.15);
        } else if (weaponId === 'spear') {
          addSpritePopup(player.x, player.y - 88, 'critical', 0.6, 1.15);
        } else {
          addSpritePopup(player.x, player.y - 88, 'enemy_power_up', 0.62, 1.15);
        }
        return;
      }

      const effCat: 'sword' | 'spear' | 'axe' | 'hammer' | 'dagger' =
        player.activeWeapon === 'spear'
          ? 'spear'
          : player.activeWeapon === 'greatsword'
          ? 'axe'
          : player.activeWeapon === 'twinblade'
          ? 'dagger'
          : stats.weapon.category;
      const wAccent = stats.weapon.accentColor || skillDef.color;
      const isSpearLike = effCat === 'spear';
      const isHeavyLike = effCat === 'axe' || effCat === 'hammer';
      const isDaggerLike = effCat === 'dagger';
      const triggerSkillAnim = (
        kind: NonNullable<PlayerEntity['skillAnimKind']>,
        dur: number
      ) => {
        player.skillAnimKind = kind;
        player.skillAnimDuration = dur;
        player.skillAnimTimer = dur;
      };

      switch (skillDef.id) {
        case 'spin': {
          player.spinTimer = 0.65;
          player.spinHitIds.clear();
          sound.skillSpin();
          const spinRadius = isSpearLike ? 96 : isHeavyLike ? 88 : isDaggerLike ? 72 : 82;
          const spinColor = isSpearLike
            ? '#38BDF8'
            : isHeavyLike
            ? '#FB923C'
            : isDaggerLike
            ? '#C084FC'
            : wAccent || '#F59E0B';
          const spinTint: 'blue' | 'gold' | 'white' = isSpearLike
            ? 'blue'
            : isHeavyLike
            ? 'gold'
            : 'white';
          slashes.push({
            x: player.x,
            y: player.y,
            facing: player.facing,
            isBlue: isSpearLike,
            isSpin: true,
            weaponKind: isSpearLike ? 'spear' : isHeavyLike ? 'greatsword' : isDaggerLike ? 'twinblade' : 'default',
            accentColor: spinColor,
            life: 0.68,
            maxLife: 0.68,
            radius: spinRadius,
          });
          addText(player.x, player.y - 64, 'ĐÒN XOAY!', spinColor, 15);
          addRingWave(player.x, player.y, 24, spinRadius + 24, spinTint, 0.32);
          addDustSplash(player.x, player.y, isHeavyLike ? 1.2 : 1.0, 'crown', player.facing);
          if (isHeavyLike) {
            addGroundCrack(player.x, player.y, 'crack', 0.92);
          }
          addParticles(player.x, player.y - 24, spinColor, 14, 170);
          addMagicImpact(player.x, player.y - 24, isSpearLike ? 'cyan_star' : 'white_nova', 0.92);
          break;
        }
        case 'heal': {
          const healAmt = Math.round(player.maxHp * 0.34);
          player.hp = Math.min(player.maxHp, player.hp + healAmt);
          player.healAuraTimer = 2.6;
          player.buffs = player.buffs.filter((b) => !b.isNegative);
          triggerSkillAnim('cast', 0.38);
          sound.heal();
          addHealBurst(player.x, player.y, 1.15);
          addText(player.x, player.y - 56, `+${healAmt} HP`, '#10B981', 17);
          addSpritePopup(player.x, player.y - 84, 'hp_recovery', 0.68, 1.25);
          addParticles(player.x, player.y - 24, '#34D399', 18, 150);
          addRingWave(player.x, player.y, 20, 82, 'white', 0.36);
          if (isCoop) {
            coopClient.send({
              type: 'player_action',
              action: {
                kind: 'heal_pulse',
                x: player.x,
                y: player.y,
                facing: player.facing,
                healAmount: Math.round(healAmt * 0.6),
              },
            });
          }
          break;
        }
        case 'tornado': {
          triggerSkillAnim(isSpearLike ? 'wave' : 'cast', 0.34);
          sound.skillTornado();
          const torRadius = isHeavyLike ? 62 : 56;
          tornadoes.push({
            id: nextId++,
            x: player.x + player.facing * 28,
            y: player.y,
            vx: player.facing * (isSpearLike ? 300 : isDaggerLike ? 315 : 265),
            life: 2.3,
            maxLife: 2.3,
            damagePerTick: Math.round(stats.attack * 0.72),
            tickTimer: 0,
            radius: torRadius,
          });
          addRingWave(player.x + player.facing * 22, player.y - 16, 12, 64, 'blue', 0.28);
          addDustSplash(player.x, player.y, 0.9, 'skid', player.facing);
          addText(player.x, player.y - 64, 'LỐC XOÁY!', '#38BDF8', 16);
          break;
        }
        case 'shuriken': {
          triggerSkillAnim('throw', 0.32);
          sound.skillShuriken();
          shurikenRainQueue = 14;
          shurikenRainTimer = 0;
          addRingWave(player.x, player.y - 44, 8, 56, 'white', 0.24);
          addParticles(player.x, player.y - 46, wAccent || '#C084FC', 10, 140);
          addText(player.x, player.y - 64, 'MƯA PHI TIÊU!', '#C084FC', 16);
          break;
        }
        case 'dash_slash': {
          const dashDur = 0.18;
          const dashSpeed = isDaggerLike ? 960 : isSpearLike ? 920 : isHeavyLike ? 780 : 880;
          const dashColor = isSpearLike
            ? '#38BDF8'
            : isHeavyLike
            ? '#FB923C'
            : isDaggerLike
            ? '#F43F5E'
            : '#F87171';
          player.dashSlashTimer = dashDur;
          player.dashSlashDuration = dashDur;
          player.dashSlashVx = player.facing * dashSpeed;
          player.dashSlashHitIds = new Set<number>();
          player.dashSlashAccent = dashColor;
          player.invulnTimer = Math.max(player.invulnTimer, dashDur + 0.12);
          triggerSkillAnim(isSpearLike ? 'dash_thrust' : 'dash_slash', dashDur + 0.14);
          afterimageSpawnTimer = 0;
          sound.blueStrike();
          screenShake = 0.18;
          addDustSplash(player.x, player.y, 1.05, 'skid', player.facing);
          addRingWave(player.x + player.facing * 12, player.y - 20, 10, 62, isSpearLike ? 'blue' : 'gold', 0.26);
          slashes.push({
            x: player.x + player.facing * (isSpearLike ? 42 : 28),
            y: player.y,
            facing: player.facing,
            isBlue: isSpearLike,
            isSpin: false,
            weaponKind: isSpearLike ? 'spear' : isHeavyLike ? 'greatsword' : isDaggerLike ? 'twinblade' : 'default',
            accentColor: dashColor,
            vfxStyle: isSpearLike ? 'cyan_spear' : isHeavyLike ? 'red_heavy' : isDaggerLike ? 'white_flurry' : 'red_slash',
            life: 0.34,
            maxLife: 0.34,
            radius: isSpearLike ? 116 : isHeavyLike ? 98 : 88,
          });
          addText(player.x, player.y - 64, 'LƯỚT TRẢM!', dashColor, 16);
          break;
        }
        case 'lightning_call': {
          triggerSkillAnim('cast', 0.36);
          sound.blueStrike();
          screenShake = 0.24;
          addRingWave(player.x, player.y - 18, 14, 96, 'gold', 0.28);
          addParticles(player.x, player.y - 38, '#FACC15', 14, 160);
          addText(player.x, player.y - 64, 'THIÊN LÔI!', '#FACC15', 16);
          const targets = enemies
            .filter((e) => e.hp > 0 && e.burrowPhase !== 'underground')
            .sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y))
            .slice(0, 4);
          if (targets.length === 0) {
            const tx = Math.max(ARENA_MIN_X, Math.min(ARENA_MAX_X, player.x + player.facing * 115));
            addLightningStrike(tx, player.y, 1.08, 'cyan');
          } else {
            const boltVariant: 'cyan' | 'purple' = stats.weapon.id.includes('purple') || stats.weapon.id.includes('void') ? 'purple' : 'cyan';
            for (const t of targets) {
              addLightningStrike(t.x, t.y, 1.08, boltVariant);
              addHitNova(t.x, t.y - 24, 0.95, 1);
              addParticles(t.x, t.y - 24, '#FACC15', 8, 150);
              const kDir = t.x >= player.x ? 1 : -1;
              damageEnemy(t, stats.attack * 2.3, kDir, 150, true, true, 0.18, 'shock');
            }
          }
          break;
        }
        case 'ground_slam': {
          triggerSkillAnim('slam', 0.42);
          const slamReach = isSpearLike ? 62 : isHeavyLike ? 50 : 42;
          const slamRadius = isHeavyLike ? 148 : isSpearLike ? 128 : 132;
          const slamX = Math.max(ARENA_MIN_X, Math.min(ARENA_MAX_X, player.x + player.facing * slamReach));
          const slamY = player.y;
          const slamFacing = player.facing;
          addText(slamX, slamY - 68, 'ĐỊA CHẤN!', '#FB923C', 17);
          delayedSkills.push({
            timer: 0.14,
            run: () => {
              sound.explosion();
              screenShake = 0.34;
              addRedShockwave(slamX, slamY, isHeavyLike ? 1.45 : 1.25, true);
              addGroundCrack(slamX, slamY, 'crack', isHeavyLike ? 1.35 : 1.18);
              addDustSplash(slamX, slamY, isHeavyLike ? 1.4 : 1.22, 'crown', slamFacing);
              addRingWave(slamX, slamY, 22, slamRadius, 'gold', 0.36);
              slashes.push({
                x: player.x,
                y: slamY,
                facing: slamFacing,
                isBlue: false,
                isSpin: false,
                weaponKind: isSpearLike ? 'spear' : 'greatsword',
                accentColor: '#FB923C',
                vfxStyle: isSpearLike ? 'red_thrust' : 'red_slam',
                life: 0.3,
                maxLife: 0.3,
                radius: isHeavyLike ? 104 : 92,
              });
              for (const e of enemies) {
                if (e.hp <= 0 || e.burrowPhase === 'underground') continue;
                if (Math.hypot(e.x - slamX, (e.y - slamY) * 1.25) <= slamRadius) {
                  const kDir = e.x >= slamX ? 1 : -1;
                  damageEnemy(e, stats.attack * 2.2, kDir, isHeavyLike ? 340 : 300, true, true, 0.1);
                }
              }
            },
          });
          break;
        }
        case 'meteor_rain': {
          triggerSkillAnim('cast', 0.38);
          sound.explosion();
          addRingWave(player.x, player.y - 36, 10, 74, 'gold', 0.3);
          addParticles(player.x, player.y - 40, '#F97316', 14, 155);
          addText(player.x, player.y - 66, 'THIÊN THẠCH!', '#EF4444', 17);
          const alive = enemies.filter((e) => e.hp > 0 && e.burrowPhase !== 'underground');
          for (let i = 0; i < 4; i++) {
            const target = alive[i % Math.max(1, alive.length)];
            const mx = target
              ? Math.max(ARENA_MIN_X + 20, Math.min(ARENA_MAX_X - 20, target.x + (Math.random() - 0.5) * 44))
              : Math.max(ARENA_MIN_X + 40, Math.min(ARENA_MAX_X - 40, player.x + player.facing * (70 + i * 75)));
            const my = target
              ? Math.max(FLOOR_MIN_Y + 12, Math.min(FLOOR_MAX_Y - 12, target.y + (Math.random() - 0.5) * 24))
              : Math.max(FLOOR_MIN_Y + 12, Math.min(FLOOR_MAX_Y - 12, player.y + (Math.random() - 0.5) * 60));
            addMeteorDrop(mx, my, 'meteor', 1.05, Math.round(stats.attack * 2.05), 0.62 + i * 0.18, true);
          }
          break;
        }
        case 'pierce_wave': {
          triggerSkillAnim(isSpearLike ? 'wave' : isHeavyLike ? 'slam' : 'dash_slash', 0.32);
          sound.slash();
          sound.blueStrike();
          const waveY = player.y - 24;
          const spawnX = player.x + player.facing * 26;
          const waveStyle: NonNullable<ProjectileEntity['waveStyle']> = isSpearLike
            ? 'spear'
            : isHeavyLike
            ? 'heavy'
            : isDaggerLike
            ? 'dagger'
            : 'sword';
          const waveSpeed = isSpearLike ? 620 : isDaggerLike ? 660 : isHeavyLike ? 500 : 560;
          const waveColor = isSpearLike ? '#38BDF8' : isHeavyLike ? '#FB923C' : isDaggerLike ? '#34D399' : '#38BDF8';
          addRingWave(spawnX, waveY, 10, 56, isHeavyLike ? 'gold' : 'blue', 0.24);
          addDustSplash(player.x, player.y, 0.88, 'skid', player.facing);
          addText(player.x, player.y - 64, 'THƯƠNG KHÍ!', waveColor, 16);
          projectiles.push({
            id: nextId++,
            kind: 'pierce_wave',
            fromPlayer: true,
            x: spawnX,
            y: waveY,
            startX: spawnX,
            startY: waveY,
            targetX: spawnX + player.facing * 320,
            targetY: waveY,
            vx: player.facing * waveSpeed,
            vy: 0,
            elapsed: 0,
            duration: 320 / waveSpeed,
            radius: isHeavyLike ? 42 : 34,
            damage: Math.round(stats.attack * 1.95),
            spinAngle: 0,
            facing: player.facing,
            accentColor: waveColor,
            isBlue: !isHeavyLike,
            critBonus: 0.2,
            knockback: isHeavyLike ? 220 : 185,
            hitEnemyIds: new Set<number>(),
            trail: [{ x: spawnX, y: waveY }],
            waveStyle,
            element: isHeavyLike ? 'fire' : 'wind',
          });
          break;
        }
        case 'blade_fan': {
          triggerSkillAnim('throw', 0.3);
          sound.throwBlade();
          const speed = isSpearLike ? 690 : 640;
          const spawnX = player.x + player.facing * 26;
          const spawnY = player.y - 24;
          const isDagger = stats.weapon.category === 'dagger';
          const projVisual: NonNullable<ProjectileEntity['projVisual']> = isDagger
            ? 'blade'
            : isSpearLike
            ? stats.weapon.id.includes('ruby') || stats.weapon.id.includes('flame') || stats.weapon.id.includes('crimson')
              ? 'arrow_red'
              : stats.weapon.id.includes('harpoon') || stats.weapon.id.includes('trident')
              ? 'harpoon'
              : 'arrow_blue'
            : 'kunai';
          const fanColor = isSpearLike ? '#38BDF8' : isDagger ? '#34D399' : wAccent || '#34D399';
          const bladeWeaponId = isDagger ? stats.weapon.id : undefined;
          const vys = [-105, 0, 105];
          for (const vy of vys) {
            projectiles.push({
              id: nextId++,
              kind: 'thrown_blade',
              fromPlayer: true,
              x: spawnX,
              y: spawnY,
              startX: spawnX,
              startY: spawnY,
              targetX: spawnX + player.facing * 440,
              targetY: spawnY + vy * 0.65,
              vx: player.facing * speed,
              vy,
              elapsed: 0,
              duration: 0.72,
              radius: 20,
              damage: stats.attack * 1.25,
              spinAngle: 0,
              facing: player.facing,
              weaponId: bladeWeaponId,
              projVisual,
              accentColor: fanColor,
              isBlue: true,
              critBonus: 0.16,
              knockback: 115,
              hitEnemyIds: new Set<number>(),
              trail: [{ x: spawnX, y: spawnY }],
            });
          }
          addRingWave(spawnX, spawnY, 8, 44, 'blue', 0.22);
          addText(player.x, player.y - 64, isSpearLike ? 'MƯA LAO QUẠT!' : 'PHI ĐAO QUẠT!', fanColor, 16);
          break;
        }
        case 'war_cry': {
          sound.weaponSwap();
          screenShake = 0.22;
          player.tauntTimer = 0.5;
          triggerSkillAnim('roar', 0.45);
          player.buffs = player.buffs.filter((b) => b.type !== 'frenzy' && b.type !== 'double_dmg');
          player.buffs.push({ type: 'frenzy', label: 'Cuồng Tốc', isNegative: false, remaining: 6, duration: 6 });
          player.buffs.push({ type: 'double_dmg', label: 'Chiến Hống', isNegative: false, remaining: 6, duration: 6 });
          addArcanePillar(player.x, player.y, 'roar_wave', 1.15, 0.58);
          addRingWave(player.x, player.y - 12, 16, 134, 'gold', 0.38);
          addRingWave(player.x, player.y - 12, 10, 92, 'white', 0.26);
          addParticles(player.x, player.y - 24, '#FB7185', 16, 190);
          addSpritePopup(player.x, player.y - 84, 'enemy_power_up', 0.7, 1.25);
          addText(player.x, player.y - 64, 'CHIẾN HỐNG!', '#FB7185', 17);
          for (const e of enemies) {
            if (e.hp <= 0 || e.burrowPhase === 'underground') continue;
            if (Math.hypot(e.x - player.x, (e.y - player.y) * 1.2) <= 135) {
              const kDir = e.x >= player.x ? 1 : -1;
              damageEnemy(e, stats.attack * 0.85, kDir, 250, false, true);
            }
          }
          break;
        }
        case 'ice_burst': {
          triggerSkillAnim(isSpearLike ? 'wave' : isHeavyLike ? 'slam' : 'cast', 0.4);
          sound.skillTornado();
          screenShake = 0.2;
          const cx = player.x;
          const cy = player.y;
          const iceRadius = 148;
          addArcanePillar(cx, cy, 'frost_burst', 1.22, 0.92);
          addRingWave(cx, cy, 18, iceRadius, 'blue', 0.42);
          addMagicImpact(cx, cy - 24, 'cyan_star', 1.15);
          addParticles(cx, cy - 24, '#67E8F9', 22, 210);
          addText(cx, cy - 66, 'BĂNG BỘC!', '#22D3EE', 17);
          const triggerFrostWave = (waveIdx: number) => {
            if (waveIdx > 0) {
              addRingWave(cx, cy, 14, iceRadius * (0.88 + waveIdx * 0.08), 'blue', 0.3);
              addParticles(cx, cy - 22, '#E0F2FE', 12, 165);
              sound.hit(false);
            }
            for (const e of enemies) {
              if (e.hp <= 0 || e.burrowPhase === 'underground') continue;
              if (Math.hypot(e.x - cx, (e.y - cy) * 1.2) <= iceRadius) {
                const kDir = e.x >= cx ? 1 : -1;
                e.freezeTimer = Math.max(e.freezeTimer ?? 0, waveIdx === 0 ? 2.2 : 1.4);
                e.windupTimer = 0;
                damageEnemy(
                  e,
                  stats.attack * (waveIdx === 0 ? 0.95 : 0.55),
                  kDir,
                  waveIdx === 0 ? 150 : 60,
                  waveIdx === 0,
                  true,
                  0.1,
                  'freeze'
                );
              }
            }
          };
          triggerFrostWave(0);
          delayedSkills.push({ timer: 0.3, run: () => triggerFrostWave(1) });
          delayedSkills.push({ timer: 0.6, run: () => triggerFrostWave(2) });
          break;
        }
        case 'shield_guard': {
          triggerSkillAnim('cast', 0.3);
          sound.heal();
          player.buffs = player.buffs.filter((b) => b.type !== 'shield');
          player.buffs.push({ type: 'shield', label: 'Hộ Thuẫn', isNegative: false, remaining: 3.2, duration: 3.2 });
          addShieldHit(player.x + player.facing * 12, player.y, player.facing, 1.2);
          addRingWave(player.x, player.y - 16, 16, 98, 'blue', 0.34);
          addParticles(player.x, player.y - 24, '#60A5FA', 14, 150);
          addSpritePopup(player.x, player.y - 84, 'shield', 0.7, 1.25);
          addText(player.x, player.y - 64, 'HỘ THUẪN!', '#60A5FA', 16);
          for (const e of enemies) {
            if (e.hp <= 0 || e.burrowPhase === 'underground') continue;
            if (Math.hypot(e.x - player.x, (e.y - player.y) * 1.2) <= 108) {
              const kDir = e.x >= player.x ? 1 : -1;
              damageEnemy(e, stats.attack * 0.75, kDir, 260, false, true);
            }
          }
          break;
        }
        case 'fire_explosion': {
          triggerSkillAnim(isSpearLike ? 'wave' : isHeavyLike ? 'slam' : isDaggerLike ? 'throw' : 'dash_slash', 0.38);
          const bx = Math.max(ARENA_MIN_X, Math.min(ARENA_MAX_X, player.x + player.facing * 82));
          const by = player.y;
          addRingWave(bx, by - 12, 54, 16, 'gold', 0.16);
          addParticles(bx, by - 18, '#FACC15', 10, 90);
          addText(bx, by - 68, 'BẠO VIÊM!', '#F97316', 17);
          delayedSkills.push({
            timer: 0.12,
            run: () => {
              sound.explosion();
              screenShake = 0.32;
              addExplosion(bx, by, 1.32);
              addArcanePillar(bx, by, 'fire_column', 1.18, 0.72);
              addRedShockwave(bx, by, 1.18, true);
              addGroundCrack(bx, by, 'scorch', 1.15);
              addParticles(bx, by - 22, '#F97316', 24, 240);
              for (const e of enemies) {
                if (e.hp <= 0 || e.burrowPhase === 'underground') continue;
                if (Math.hypot(e.x - bx, (e.y - by) * 1.2) <= 126) {
                  const kDir = e.x >= bx ? 1 : -1;
                  damageEnemy(e, stats.attack * 2.35, kDir, 275, true, true, 0.14, 'burn');
                }
              }
            },
          });
          break;
        }
      }
    }

    function finishMatch(victory: boolean) {
      if (finishCalledRef.current) return;
      if (isCoop) {
        if (!isCoopHost()) return;
        finishCalledRef.current = true;
        coopClient.send({
          type: 'match_finish',
          victory,
          durationSec: Math.round(time),
          kills,
          totalEnemies: mode === 'TOURNAMENT' ? coopTotalEnemies : Math.max(1, kills),
          endlessWave,
          goldPool: goldEarned,
        });
        return;
      }
      finishCalledRef.current = true;

      if (victory) {
        sound.stageClear();
      } else {
        sound.gameOver();
      }

      const isFirstClear =
        victory && mode === 'TOURNAMENT' && !saveData.clearedStages.includes(stage);
      const clearBonus =
        victory && mode === 'TOURNAMENT'
          ? Math.round(stageCfg.goldRewardBase * stats.goldMultiplier)
          : 0;
      const firstClearBonus = isFirstClear ? Math.round(clearBonus * 0.65) : 0;

      onFinish({
        victory,
        mode,
        stage,
        kills,
        maxCombo: maxComboRun,
        blueStrikes: blueStrikesCount,
        goldEarned: goldEarned + clearBonus + firstClearBonus,
        firstClearBonus,
        durationSec: Math.round(time),
        endlessWave,
      });
    }

    // Bind player action handlers
    actionsRef.current = {
      attack: () => {
        if ((!isCoop && pausedRef.current) || finishCalledRef.current || playerDyingTimer > 0 || localDowned) return;
        if (player.attackTimer > 0 || player.dodgeTimer > 0) return;

        const hasFrenzy = player.buffs.some((b) => b.type === 'frenzy');
        const hasSlow = player.buffs.some((b) => b.type === 'slow');
        const speedMod = hasFrenzy ? 0.74 : hasSlow ? 1.25 : 1;
        const weaponDef = player.activeWeapon !== 'default' ? WEAPON_SWAPS[player.activeWeapon] : null;
        const effectiveCategory = resolveEffectiveWeaponCategory(stats.weapon, player.activeWeapon);
        const profile = WEAPON_ARCHETYPE_PROFILES[effectiveCategory];

        player.attackSwingIndex = (player.attackSwingIndex ?? 0) + 1;
        player.attackDuration = Math.max(
          profile.minAttackLockSec,
          stats.attackLockDuration * speedMod * profile.speedLockMult
        );
        player.attackTimer = player.attackDuration;
        player.hitEnemyIdsThisSwing.clear();
        player.secondHitEnemyIdsThisSwing.clear();

        // Charged strikes removed: weapons perform only standard attacks and crit by CRIT rate
        const triggerBlue = false;
        player.blueChargeMeter = 0;
        player.isBlueStrike = false;
        sound.slash();

        const isHeavyEquippedSword =
          stats.weapon.category === 'sword' &&
          (stats.weapon.targetHeight >= 18 || stats.weapon.knockbackMult >= 1.32);
        const effectiveWeaponKind =
          player.activeWeapon !== 'default'
            ? player.activeWeapon
            : effectiveCategory === 'spear'
            ? 'spear'
            : isHeavyEquippedSword || effectiveCategory === 'axe' || effectiveCategory === 'hammer'
            ? 'greatsword'
            : effectiveCategory === 'dagger'
            ? 'twinblade'
            : 'default';

        if (!triggerBlue) {
          if (effectiveCategory === 'spear') {
            addDustSplash(player.x - player.facing * 6, player.y, 0.72, 'skid', player.facing);
          }
        }

        const isThrowingBlade = effectiveCategory === 'dagger';
        if (isThrowingBlade) {
          const activeBladeDef =
            player.activeWeapon === 'twinblade'
              ? getSwapWeaponDef('twinblade', saveData.unlockedWeapons)
              : stats.weapon;
          const baseThrowDmg = stats.attack * (weaponDef ? 0.86 : profile.damageMult);
          const throwDmg = triggerBlue ? baseThrowDmg * 2.05 : baseThrowDmg;
          const throwKnock =
            (weaponDef ? weaponDef.knockback : 120 * stats.knockbackMult) * profile.knockbackMult +
            (triggerBlue ? 60 : 0);
          const throwRange = weaponDef
            ? weaponDef.reach + (triggerBlue ? 90 : 0)
            : profile.baseReach + stats.reachBonus * 2.4 + (triggerBlue ? 90 : 0);
          pendingPlayerSlash = null;
          pendingPlayerThrow = {
            threshold: 0.30,
            isBlue: triggerBlue,
            weaponId: activeBladeDef.id,
            accentColor: activeBladeDef.accentColor,
            damage: throwDmg,
            knockback: throwKnock,
            critBonus: weaponDef?.critBonus ?? 0,
            range: throwRange,
          };
        } else {
          pendingPlayerThrow = null;
          const computedReach = weaponDef
            ? weaponDef.reach
            : Math.round(profile.baseReach + stats.reachBonus * profile.reachMult);
          const hitRadius =
            effectiveCategory === 'hammer'
              ? computedReach + (triggerBlue ? 24 : 0)
              : effectiveCategory === 'spear'
              ? computedReach + (triggerBlue ? 28 : 0)
              : Math.round(computedReach * 0.92) + (triggerBlue ? 18 : 0);
          const activeSlashColor = weaponDef ? weaponDef.color : stats.weapon.accentColor;
          const vfxStyle =
            effectiveCategory === 'hammer'
              ? 'hammer_slam'
              : resolveWeaponSlashStyle(
                  stats.weapon,
                  player.activeWeapon,
                  triggerBlue,
                  player.attackSwingIndex
                );

          if (effectiveCategory === 'spear' && triggerBlue) {
            addRingWave(player.x + player.facing * 56, player.y - 8, 12, 86, 'blue', 0.42);
          } else if (
            effectiveCategory !== 'axe' &&
            effectiveCategory !== 'hammer' &&
            (vfxStyle === 'blue_heavy' || vfxStyle === 'red_heavy' || triggerBlue)
          ) {
            addGroundCrack(
              player.x + player.facing * Math.round(hitRadius * 0.52),
              player.y,
              'crack',
              triggerBlue ? 0.92 : 0.76
            );
          }

          const slashDuration =
            (effectiveCategory === 'hammer'
              ? 0.62
              : effectiveCategory === 'axe' || vfxStyle === 'wolf_roar'
              ? 0.54
              : effectiveCategory === 'spear'
              ? 0.34
              : 0.44) + (triggerBlue ? 0.08 : 0);

          const swingStartThreshold =
            effectiveCategory === 'hammer'
              ? 0.44
              : effectiveCategory === 'axe'
              ? 0.32
              : effectiveCategory === 'spear'
              ? 0.16
              : 0.25;

          pendingPlayerSlash = {
            threshold: swingStartThreshold,
            isBlue: triggerBlue,
            isHammerCircle: effectiveCategory === 'hammer',
            weaponKind: effectiveWeaponKind,
            accentColor: activeSlashColor,
            vfxStyle,
            duration: slashDuration,
            radius: Math.max(effectiveCategory === 'hammer' ? 68 : 62, hitRadius),
          };
        }
      },
      dodge: () => {
        if ((!isCoop && pausedRef.current) || finishCalledRef.current || localDowned) return;
        if (player.dodgeCooldown > 0 || player.dodgeTimer > 0) return;
        // Allow dodging out of attack late recovery (canh thời điểm ra đòn rồi né!)
        if (player.attackTimer > player.attackDuration * 0.55) return;

        player.attackTimer = 0;
        pendingPlayerSlash = null;
        pendingPlayerThrow = null;
        player.dodgeTimer = 0.19;
        player.dodgeCooldown = 0.95;
        player.invulnTimer = Math.max(player.invulnTimer, 0.24);

        const keys = keysRef.current;
        const rev = player.buffs.some((b) => b.type === 'reverse_controls') ? -1 : 1;
        let dx = dpadRef.current.x + gamepadAxisRef.current.x;
        let dy = dpadRef.current.y + gamepadAxisRef.current.y;
        if (keys['ArrowLeft'] || keys['KeyA']) dx -= 1;
        if (keys['ArrowRight'] || keys['KeyD']) dx += 1;
        if (keys['ArrowUp'] || keys['KeyW']) dy -= 1;
        if (keys['ArrowDown'] || keys['KeyS']) dy += 1;
        dx *= rev;
        dy *= rev;

        if (dx === 0 && dy === 0) {
          dx = player.facing;
        } else {
          const len = Math.hypot(dx, dy) || 1;
          dx /= len;
          dy /= len;
        }
        player.dodgeDirX = dx;
        player.dodgeDirY = dy;
        sound.dodge();
        rumbleGamepad(0.15, 0.25, 55);
        const skidDir: 1 | -1 = dx >= 0 ? 1 : -1;
        addDustSplash(player.x - skidDir * 10, player.y, 0.95, 'skid', skidDir);
        addParticles(player.x, player.y - 10, '#E2E8F0', 6, 90);
        addFeatherBurst(player.x, player.y - 18, 0.72, false);
        addRingWave(player.x, player.y, 14, 52, 'white', 0.2);
      },
      skill1: () => {
        if ((!isCoop && pausedRef.current) || finishCalledRef.current || localDowned) return;
        if (!skill1Def || skill1Cd > 0) return;
        skill1Cd = skill1MaxCd;
        executeWeaponSkill(skill1Def);
        if (isCoop) {
          coopClient.send({
            type: 'player_action',
            action: { kind: 'skill', x: player.x, y: player.y, facing: player.facing, skillId: skill1Def.id },
          });
        }
      },
      skill2: () => {
        if ((!isCoop && pausedRef.current) || finishCalledRef.current || localDowned) return;
        if (!skill2Def || skill2Cd > 0) return;
        skill2Cd = skill2MaxCd;
        executeWeaponSkill(skill2Def);
        if (isCoop) {
          coopClient.send({
            type: 'player_action',
            action: { kind: 'skill', x: player.x, y: player.y, facing: player.facing, skillId: skill2Def.id },
          });
        }
      },
      cashOutEndless: () => {
        if (mode === 'ENDLESS') {
          finishMatch(true);
        }
      },
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      keysRef.current[e.code] = true;
      if (e.code === 'KeyJ' || e.code === 'Space') actionsRef.current?.attack();
      else if (e.code === 'KeyK' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') actionsRef.current?.dodge();
      else if (e.code === 'KeyQ' || e.code === 'Digit1') actionsRef.current?.skill1();
      else if (e.code === 'KeyE' || e.code === 'Digit2') actionsRef.current?.skill2();
      else if (e.code === 'KeyP' || e.code === 'Escape') {
        setPaused((prev) => !prev);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const unsubCoop = isCoop
      ? coopClient.onMessage((msg) => {
          if (msg.type === 'room_update') {
            const activeIds = new Set(msg.room.players.map((p) => p.id));
            for (const rid of Array.from(remotePlayersMap.keys())) {
              if (!activeIds.has(rid)) remotePlayersMap.delete(rid);
            }
          } else if (msg.type === 'player_state') {
            const st = msg.state;
            if (st.id === coopSelfId) return;
            let entry = remotePlayersMap.get(st.id);
            if (!entry) {
              entry = {
                ...st,
                color: COOP_SLOT_COLORS[st.slot] ?? '#38BDF8',
                targetX: st.x,
                targetY: st.y,
              };
              remotePlayersMap.set(st.id, entry);
            } else {
              entry.targetX = st.x;
              entry.targetY = st.y;
              entry.vx = st.vx;
              entry.vy = st.vy;
              entry.facing = st.facing;
              entry.hp = st.hp;
              entry.maxHp = st.maxHp;
              entry.downed = st.downed;
              entry.reviveProgress = st.reviveProgress;
              entry.attackTimer = st.attackTimer;
              entry.attackDuration = st.attackDuration;
              entry.isBlueStrike = st.isBlueStrike;
              entry.activeWeapon = st.activeWeapon;
              entry.dodgeTimer = st.dodgeTimer;
              entry.dodgeDirX = st.dodgeDirX;
              entry.dodgeDirY = st.dodgeDirY;
              entry.hitFlashTimer = st.hitFlashTimer;
              entry.walkPhase = st.walkPhase;
              entry.spinTimer = st.spinTimer;
              entry.hurtSpriteTimer = st.hurtSpriteTimer;
              entry.tauntTimer = st.tauntTimer;
              entry.shockTimer = st.shockTimer;
              entry.healAuraTimer = st.healAuraTimer;
              entry.costumeId = st.costumeId;
              entry.weaponId = st.weaponId;
              entry.helmetId = st.helmetId;
              entry.shieldActive = st.shieldActive;
              entry.name = st.name;
            }
          } else if (msg.type === 'player_action') {
            const a = msg.action;
            if (a.playerId === coopSelfId) return;
            if (a.kind === 'heal_pulse' && a.healAmount && !localDowned) {
              if (Math.hypot(player.x - a.x, player.y - a.y) <= 260) {
                player.hp = Math.min(player.maxHp, player.hp + a.healAmount);
                player.healAuraTimer = 1.6;
                addHealBurst(player.x, player.y, 0.9);
                addText(player.x, player.y - 54, `+${a.healAmount} HP`, '#34D399', 15);
              }
            } else if (a.kind === 'skill') {
              addRingWave(a.x, a.y - 14, 14, 72, 'blue', 0.3);
              addParticles(a.x, a.y - 24, '#38BDF8', 10, 130);
            }
          } else if (msg.type === 'enemy_hit' && isCoopHost()) {
            const h = msg.hit;
            const target = enemies.find((e) => e.id === h.enemyId);
            if (target && target.hp > 0) {
              target.hp -= h.damage;
              target.hitFlashTimer = 0.14;
              target.knockbackVx = h.knockDirX * h.knockStrength;
              addHitNova(target.x, target.y - 26 * target.scale, target.scale * (h.isBlue ? 1.15 : 0.85), h.isCrit ? 1 : 2);
              addText(target.x, target.y - 46, `${h.damage}${h.isCrit ? '!' : ''}`, h.isBlue ? '#38BDF8' : h.isCrit ? '#FACC15' : '#E2E8F0', h.isCrit ? 16 : 13);
              if (target.hp <= 0) {
                onEnemyKilled(target, h.cause === 'shock' ? 'shock' : h.cause === 'burn' ? 'burn' : 'knockback', h.knockDirX);
              }
            }
          } else if (msg.type === 'enemies_sync' && !isCoopHost()) {
            const p = msg.payload;
            kills = p.kills;
            endlessWave = p.endlessWave;
            goldEarned = p.goldPool;
            surgeTriggered = p.surgeTriggered;
            if (p.bannerText) {
              bannerText = p.bannerText;
              bannerTone = p.bannerTone;
              bannerTimer = 2.0;
            }
            const seenIds = new Set<number>();
            for (const se of p.enemies) {
              seenIds.add(se.id);
              const existing = enemies.find((e) => e.id === se.id);
              if (!existing) {
                enemies.push({
                  ...se,
                  stateTimer: 1,
                  knockbackVx: 0,
                  knockbackVy: 0,
                });
              } else {
                existing.x += (se.x - existing.x) * 0.45;
                existing.y += (se.y - existing.y) * 0.45;
                existing.vx = se.vx;
                existing.vy = se.vy;
                existing.facing = se.facing;
                existing.hp = se.hp;
                existing.maxHp = se.maxHp;
                existing.windupTimer = se.windupTimer;
                existing.hitFlashTimer = Math.max(existing.hitFlashTimer, se.hitFlashTimer);
                existing.walkPhase = se.walkPhase;
                existing.freezeTimer = se.freezeTimer;
                existing.shockTimer = se.shockTimer;
                existing.hurtSpriteTimer = se.hurtSpriteTimer;
                existing.knockdownTimer = se.knockdownTimer;
                existing.burrowPhase = se.burrowPhase;
                existing.fuseTimer = se.fuseTimer;
                existing.healingTargetIds = se.healingTargetIds;
              }
            }
            for (let i = enemies.length - 1; i >= 0; i--) {
              if (!seenIds.has(enemies[i].id)) {
                enemies.splice(i, 1);
              }
            }
            // Sync pickups from host
            const seenPickups = new Set<number>();
            for (const sp of p.pickups) {
              seenPickups.add(sp.id);
              const ex = pickups.find((pk) => pk.id === sp.id);
              if (!ex) {
                pickups.push({ ...sp, bobPhase: Math.random() * Math.PI * 2 });
              } else {
                ex.dropTimer = sp.dropTimer;
                ex.life = sp.life;
              }
            }
            for (let i = pickups.length - 1; i >= 0; i--) {
              if (!seenPickups.has(pickups[i].id)) pickups.splice(i, 1);
            }
          } else if (msg.type === 'pickup_claimed') {
            const idx = pickups.findIndex((pk) => pk.id === msg.pickupId);
            if (idx >= 0) {
              const pk = pickups[idx];
              pickups.splice(idx, 1);
              if (msg.byPlayerId === coopSelfId) {
                triggerMysteryPickup(pk);
              }
            }
          } else if (msg.type === 'revive_update') {
            if (msg.targetPlayerId === coopSelfId) {
              localReviveProgress = msg.progress;
              if (msg.completed) {
                localDowned = false;
                localReviveProgress = 0;
                player.hp = Math.round(player.maxHp * 0.5);
                player.invulnTimer = 2.0;
                player.healAuraTimer = 2.0;
                sound.heal();
                addHealBurst(player.x, player.y, 1.2);
                addText(player.x, player.y - 68, 'ĐƯỢC HỒI SINH!', '#34D399', 18);
                sendLocalPlayerState(false);
              }
            } else {
              const rm = remotePlayersMap.get(msg.targetPlayerId);
              if (rm) {
                rm.reviveProgress = msg.progress;
                if (msg.completed) {
                  rm.downed = false;
                  rm.reviveProgress = 0;
                  rm.hp = Math.round(rm.maxHp * 0.5);
                  addHealBurst(rm.x, rm.y, 1.1);
                  addText(rm.x, rm.y - 66, `CỨU ${rm.name}!`, '#34D399', 16);
                }
              }
            }
          } else if (msg.type === 'match_ended') {
            finishCalledRef.current = true;
            if (msg.result.victory) sound.stageClear();
            else sound.gameOver();
            onCoopFinish?.(msg.result);
          }
        })
      : () => {};

    resetGamepadState();
    let lastTime = performance.now();
    let hudSyncTimer = 0;
    let rafId = 0;

    const tick = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      // Poll W3C Gamepad every frame (even when paused so Start/B can resume)
      const gp = pollGamepad();
      if (gp.connected !== gamepadConnectedRef.current) {
        gamepadConnectedRef.current = gp.connected;
        setGamepadConnected(gp.connected);
      }
      gamepadAxisRef.current.x = gp.moveX;
      gamepadAxisRef.current.y = gp.moveY;
      if (gp.connected && !finishCalledRef.current) {
        if (gp.pausePressed) {
          setPaused((prev) => !prev);
        } else if (!isCoop && pausedRef.current && gp.cancelPressed) {
          setPaused(false);
        } else if ((isCoop || !pausedRef.current) && playerDyingTimer <= 0 && !localDowned) {
          if (gp.attackPressed || gp.attackHeld) actionsRef.current?.attack();
          if (gp.dodgePressed) actionsRef.current?.dodge();
          if (gp.skill1Pressed) actionsRef.current?.skill1();
          if (gp.skill2Pressed) actionsRef.current?.skill2();
        }
      }

      if ((isCoop || !pausedRef.current) && !finishCalledRef.current) {
        time += dt;
        screenShake = Math.max(0, screenShake - dt * 1.4);
        if (bannerTimer > 0) {
          bannerTimer -= dt;
          if (bannerTimer <= 0) bannerText = null;
        }

        // Cooldowns & buffs & weapon-swap duration
        skill1Cd = Math.max(0, skill1Cd - dt);
        skill2Cd = Math.max(0, skill2Cd - dt);
        if (player.activeWeaponTimer > 0) {
          player.activeWeaponTimer -= dt;
          if (player.activeWeaponTimer <= 0) {
            player.activeWeaponTimer = 0;
            player.activeWeapon = 'default';
          }
        }
        player.dodgeCooldown = Math.max(0, player.dodgeCooldown - dt);
        player.invulnTimer = Math.max(0, player.invulnTimer - dt);
        player.hitFlashTimer = Math.max(0, player.hitFlashTimer - dt);
        player.shockTimer = Math.max(0, player.shockTimer - dt);
        player.freezeTimer = Math.max(0, player.freezeTimer - dt);
        player.hurtSpriteTimer = Math.max(0, player.hurtSpriteTimer - dt);
        player.healAuraTimer = Math.max(0, player.healAuraTimer - dt);
        player.tauntTimer = Math.max(0, player.tauntTimer - dt);
        if ((player.skillAnimTimer ?? 0) > 0) {
          player.skillAnimTimer = Math.max(0, (player.skillAnimTimer ?? 0) - dt);
        }
        // Run delayed skill pulses (ground_slam impact, ice_burst 3-hit waves, fire_explosion ignition)
        for (let i = delayedSkills.length - 1; i >= 0; i--) {
          delayedSkills[i].timer -= dt;
          if (delayedSkills[i].timer <= 0) {
            const fn = delayedSkills[i].run;
            delayedSkills.splice(i, 1);
            fn();
          }
        }
        // Fade afterimages
        for (let i = afterimages.length - 1; i >= 0; i--) {
          afterimages[i].life -= dt;
          if (afterimages[i].life <= 0) afterimages.splice(i, 1);
        }

        if (playerDyingTimer > 0) {
          playerDyingTimer -= dt;
          if (playerDyingTimer <= 0) {
            finishMatch(false);
          }
        }
        if (playerVictoryTimer > 0) {
          playerVictoryTimer -= dt;
          if (playerVictoryTimer <= 0) {
            finishMatch(true);
          }
        }

        for (const b of player.buffs) {
          b.remaining -= dt;
        }
        player.buffs = player.buffs.filter((b) => b.remaining > 0);

        // Shuriken rain spawning
        if (shurikenRainQueue > 0) {
          shurikenRainTimer -= dt;
          if (shurikenRainTimer <= 0) {
            shurikenRainTimer = 0.055;
            shurikenRainQueue -= 1;
            const targetEnemy =
              enemies.length > 0 ? enemies[Math.floor(Math.random() * enemies.length)] : null;
            const tx = targetEnemy
              ? targetEnemy.x + (Math.random() - 0.5) * 80
              : Math.max(ARENA_MIN_X, Math.min(ARENA_MAX_X, player.x + (Math.random() - 0.5) * 380));
            const ty = targetEnemy
              ? targetEnemy.y + (Math.random() - 0.5) * 40
              : FLOOR_MIN_Y + Math.random() * (FLOOR_MAX_Y - FLOOR_MIN_Y);
            projectiles.push({
              id: nextId++,
              kind: 'shuriken_rain',
              fromPlayer: true,
              x: tx - 140,
              y: -30,
              startX: tx - 140,
              startY: -30,
              targetX: tx,
              targetY: ty,
              vx: 380,
              vy: 920,
              elapsed: 0,
              duration: (ty + 30) / 920,
              radius: 34,
              damage: Math.round(stats.attack * 0.95),
              spinAngle: 0,
            });
          }
        }

        // Player Movement & Combat Lock ("Không thể vừa di chuyển vừa đánh")
        const hasFrenzy = player.buffs.some((b) => b.type === 'frenzy');
        const hasSlow = player.buffs.some((b) => b.type === 'slow');
        const reverseMult = player.buffs.some((b) => b.type === 'reverse_controls') ? -1 : 1;
        const speedMult = (hasFrenzy ? 1.45 : 1) * (hasSlow ? 0.6 : 1);

        player.vx = 0;
        player.vy = 0;
        if (localDowned) {
          player.attackTimer = 0;
          player.dodgeTimer = 0;
          player.dashSlashTimer = 0;
        } else if ((player.dashSlashTimer ?? 0) > 0) {
          player.dashSlashTimer = Math.max(0, (player.dashSlashTimer ?? 0) - dt);
          player.vx = player.dashSlashVx ?? player.facing * 880;
          player.x = Math.max(ARENA_MIN_X, Math.min(ARENA_MAX_X, player.x + player.vx * dt));
          afterimageSpawnTimer -= dt;
          if (afterimageSpawnTimer <= 0) {
            afterimageSpawnTimer = 0.032;
            const ghostKey: NpcSpriteKey =
              player.skillAnimKind === 'dash_thrust' ? 'heroLungeThrust' : 'dash2';
            afterimages.push({
              x: player.x,
              y: player.y,
              facing: player.facing,
              spriteKey: ghostKey,
              targetH: 62,
              color: player.dashSlashAccent ?? '#38BDF8',
              life: 0.24,
              maxLife: 0.24,
            });
          }
          const hitSet = player.dashSlashHitIds;
          for (const e of enemies) {
            if (e.hp <= 0 || e.burrowPhase === 'underground' || hitSet?.has(e.id)) continue;
            if (Math.abs(e.x - player.x) <= 56 + e.radius && Math.abs(e.y - player.y) <= 54) {
              hitSet?.add(e.id);
              damageEnemy(e, stats.attack * 2.15, player.facing, 215, true, true, 0.15);
            }
          }
          if ((player.dashSlashTimer ?? 0) <= 0) {
            addRingWave(player.x, player.y - 18, 12, 68, 'blue', 0.26);
            addDustSplash(player.x, player.y, 0.92, 'skid', player.facing);
          }
        } else if (player.dodgeTimer > 0) {
          player.dodgeTimer -= dt;
          const dashSpeed = 590;
          player.vx = player.dodgeDirX * dashSpeed;
          player.vy = player.dodgeDirY * dashSpeed * 0.72;
          player.x += player.vx * dt;
          player.y += player.vy * dt;
        } else if (player.attackTimer > 0) {
          // Locked in place during swing!
          player.attackTimer = Math.max(0, player.attackTimer - dt);
          const progress = 1 - player.attackTimer / player.attackDuration;
          if (pendingPlayerSlash && progress >= pendingPlayerSlash.threshold) {
            slashes.push({
              x: player.x,
              y: player.y,
              facing: player.facing,
              isBlue: pendingPlayerSlash.isBlue,
              isSpin: false,
              isHammerCircle: pendingPlayerSlash.isHammerCircle,
              weaponKind: pendingPlayerSlash.weaponKind,
              accentColor: pendingPlayerSlash.accentColor,
              vfxStyle: pendingPlayerSlash.vfxStyle,
              life: pendingPlayerSlash.duration,
              maxLife: pendingPlayerSlash.duration,
              radius: pendingPlayerSlash.radius,
            });
            if (pendingPlayerSlash.isHammerCircle) {
              // Grounded 360° impact: real crack + subtle side dust right at hammer strike (no extra neon ring)
              screenShake = Math.max(screenShake, pendingPlayerSlash.isBlue ? 0.3 : 0.2);
              rumbleGamepad(0.45, 0.68, 120);
              const crackScale = Math.max(0.9, Math.min(1.45, pendingPlayerSlash.radius / 72));
              addGroundCrack(player.x, player.y, 'crack', crackScale);
              addDustSplash(player.x - 22, player.y, 0.78, 'skid', -1);
              addDustSplash(player.x + 22, player.y, 0.78, 'skid', 1);
            } else if (
              pendingPlayerSlash.vfxStyle === 'axe_chop_blue' ||
              pendingPlayerSlash.vfxStyle === 'axe_chop_red'
            ) {
              // Compact axe impact lands right in front of the hero with downward dust & tight crack
              const impactX = player.x + player.facing * Math.round(pendingPlayerSlash.radius * 0.62);
              screenShake = Math.max(screenShake, pendingPlayerSlash.isBlue ? 0.2 : 0.12);
              addGroundCrack(impactX, player.y, 'crack', pendingPlayerSlash.isBlue ? 0.8 : 0.62);
              addDustSplash(impactX, player.y, pendingPlayerSlash.isBlue ? 0.85 : 0.68, 'skid', player.facing);
              addParticles(impactX, player.y - 4, '#D6C3A5', pendingPlayerSlash.isBlue ? 9 : 6, 105);
            }
            pendingPlayerSlash = null;
          }
          if (pendingPlayerThrow && progress >= pendingPlayerThrow.threshold) {
            const pt = pendingPlayerThrow;
            const spawnX = player.x + player.facing * 26;
            const spawnY = player.y - 24;
            const speed = 760;
            // Manual horizontal throw (auto-aim disabled)
            projectiles.push({
              id: nextId++,
              kind: 'thrown_blade',
              fromPlayer: true,
              x: spawnX,
              y: spawnY,
              startX: spawnX,
              startY: spawnY,
              targetX: spawnX + player.facing * pt.range,
              targetY: spawnY,
              vx: player.facing * speed,
              vy: 0,
              elapsed: 0,
              duration: pt.range / speed,
              radius: pt.isBlue ? 24 : 18,
              damage: pt.damage,
              spinAngle: 0,
              facing: player.facing,
              weaponId: pt.weaponId,
              accentColor: pt.accentColor,
              isBlue: pt.isBlue,
              critBonus: pt.critBonus,
              knockback: pt.knockback,
              hitEnemyIds: new Set<number>(),
              trail: [{ x: spawnX, y: spawnY }],
            });
            sound.throwBlade();
            addRingWave(spawnX, spawnY, 6, 30, pt.isBlue ? 'blue' : 'white', 0.16);
            addParticles(spawnX, spawnY, pt.isBlue ? '#38BDF8' : pt.accentColor, 5, 115);
            pendingPlayerThrow = null;
          }
          const wDef = player.activeWeapon !== 'default' ? WEAPON_SWAPS[player.activeWeapon] : null;
          const activeCategory = resolveEffectiveWeaponCategory(stats.weapon, player.activeWeapon);
          const activeProfile = WEAPON_ARCHETYPE_PROFILES[activeCategory];
          const isThrowingAttack = activeCategory === 'dagger';

          if (!isThrowingAttack) {
            const baseReach = wDef
              ? wDef.reach
              : Math.round(activeProfile.baseReach + stats.reachBonus * activeProfile.reachMult);
            const reach = player.isBlueStrike
              ? baseReach + (activeCategory === 'spear' ? 28 : 24)
              : baseReach;
            const yRange = player.isBlueStrike
              ? Math.max(activeProfile.yRange + 12, (wDef?.yRange ?? activeProfile.yRange) + 10)
              : wDef?.yRange ?? activeProfile.yRange;
            const dmgMult = wDef
              ? activeCategory === 'spear'
                ? 0.88
                : activeCategory === 'axe'
                ? 1.55
                : wDef.damageMult
              : activeProfile.damageMult;
            const dmg = (player.isBlueStrike ? stats.attack * 2.15 : stats.attack) * dmgMult;
            const baseKnock =
              (wDef ? wDef.knockback : 120 * stats.knockbackMult) * activeProfile.knockbackMult;
            const knock =
              activeCategory === 'hammer'
                ? 0
                : player.isBlueStrike
                ? Math.max(260, baseKnock + 60)
                : baseKnock;
            const critBonus = wDef?.critBonus ?? 0;

            const winStart =
              activeCategory === 'hammer'
                ? 0.42
                : activeCategory === 'axe'
                ? 0.30
                : activeCategory === 'spear'
                ? 0.16
                : 0.25;
            const winEnd =
              activeCategory === 'hammer'
                ? 0.78
                : activeCategory === 'spear'
                ? 0.68
                : 0.72;

            if (progress >= winStart && progress <= winEnd) {
              for (const e of enemies) {
                if (player.hitEnemyIdsThisSwing.has(e.id) || e.hp <= 0) continue;
                if (activeCategory === 'hammer') {
                  // 360° elliptical ground shockwave centered right on the player
                  const dx = e.x - player.x;
                  const dy = (e.y - player.y) * 1.35;
                  if (Math.hypot(dx, dy) <= reach + e.radius * 0.45) {
                    player.hitEnemyIdsThisSwing.add(e.id);
                    const kDir: 1 | -1 = dx >= 0 ? 1 : -1;
                    damageEnemy(e, dmg, kDir, knock, player.isBlueStrike, true, critBonus);
                  }
                } else {
                  const dx = e.x - player.x;
                  const dy = Math.abs(e.y - player.y);
                  const backGrace = activeCategory === 'spear' ? 14 : 18;
                  const inFront =
                    player.facing === 1
                      ? dx >= -backGrace && dx <= reach
                      : dx <= backGrace && dx >= -reach;
                  if (inFront && dy <= yRange) {
                    player.hitEnemyIdsThisSwing.add(e.id);
                    damageEnemy(e, dmg, player.facing, knock, player.isBlueStrike, true, critBonus);
                  }
                }
              }
            }
          }
        } else {
          // Free to move
          const keys = keysRef.current;
          let mx = dpadRef.current.x + gamepadAxisRef.current.x;
          let my = dpadRef.current.y + gamepadAxisRef.current.y;
          if (keys['ArrowLeft'] || keys['KeyA']) mx -= 1;
          if (keys['ArrowRight'] || keys['KeyD']) mx += 1;
          if (keys['ArrowUp'] || keys['KeyW']) my -= 1;
          if (keys['ArrowDown'] || keys['KeyS']) my += 1;
          mx *= reverseMult;
          my *= reverseMult;

          if (mx !== 0 || my !== 0) {
            const len = Math.hypot(mx, my) || 1;
            mx /= len;
            my /= len;
            if (Math.abs(mx) > 0.1) player.facing = mx > 0 ? 1 : -1;
            player.vx = mx * stats.moveSpeed * speedMult;
            player.vy = my * stats.moveSpeed * 0.74 * speedMult;
            player.x += player.vx * dt;
            player.y += player.vy * dt;
            player.walkPhase += dt * 14 * speedMult;
          }
        }

        // Spin Skill AoE ticks
        if (player.spinTimer > 0) {
          player.spinTimer -= dt;
          for (const e of enemies) {
            if (e.hp <= 0) continue;
            const dist = Math.hypot(e.x - player.x, (e.y - player.y) * 1.3);
            if (dist <= 92 && !player.spinHitIds.has(e.id)) {
              player.spinHitIds.add(e.id);
              const kDir = e.x >= player.x ? 1 : -1;
              damageEnemy(e, stats.attack * 1.75, kDir, 260, false, true);
            }
          }
        }

        // Smoothly interpolate remote teammates & handle co-op revive channel
        if (isCoop) {
          const lerpAlpha = Math.min(1, 1 - Math.exp(-16 * dt));
          let revivingTarget: RemoteEntry | null = null;
          for (const rm of remotePlayersMap.values()) {
            rm.x += (rm.targetX - rm.x) * lerpAlpha;
            rm.y += (rm.targetY - rm.y) * lerpAlpha;
            rm.hitFlashTimer = Math.max(0, rm.hitFlashTimer - dt);
            rm.healAuraTimer = Math.max(0, rm.healAuraTimer - dt);
            if (!localDowned && rm.downed && Math.hypot(player.x - rm.x, player.y - rm.y) <= 88) {
              revivingTarget = rm;
            }
          }
          if (revivingTarget) {
            revivingTarget.reviveProgress = Math.min(1, revivingTarget.reviveProgress + dt / 2.2);
            coopReviveSendTimer -= dt;
            if (coopReviveSendTimer <= 0 || revivingTarget.reviveProgress >= 1) {
              coopReviveSendTimer = revivingTarget.reviveProgress >= 1 ? 0.5 : 0.1;
              coopClient.send({
                type: 'revive_progress',
                targetPlayerId: revivingTarget.id,
                progress: revivingTarget.reviveProgress,
              });
            }
          }
        }

        // Clamp player to arena floor
        player.x = Math.max(ARENA_MIN_X, Math.min(ARENA_MAX_X, player.x));
        player.y = Math.max(FLOOR_MIN_Y, Math.min(FLOOR_MAX_Y, player.y));

        // Enemy Spawning & Parachute Touchdowns (Host authoritative in Co-op!)
        const activeEnemyCount = enemies.length + pendingAirdrops.length;
        if (isCoopHost()) {
          for (let i = pendingAirdrops.length - 1; i >= 0; i--) {
            const drop = pendingAirdrops[i];
            drop.timer -= dt;
            if (drop.timer <= 0) {
              enemies.push(buildEnemyEntity(drop.type, drop.isElite, drop.x, drop.y, drop.facing));
              addDustSplash(drop.x, drop.y, drop.isElite ? 1.15 : 0.95);
              addParticles(drop.x, drop.y, '#D97706', 8, 95);
              pendingAirdrops.splice(i, 1);
            }
          }

          if (mode === 'TOURNAMENT') {
            if (spawnedCount < coopTotalEnemies) {
              spawnTimer -= dt;
              if (spawnTimer <= 0 && activeEnemyCount < coopMaxConcurrent) {
                if (stageCfg.isBossStage && !bossSpawned && spawnedCount >= coopTotalEnemies - 1) {
                  bossSpawned = true;
                  spawnEnemy('boss', true);
                  addArcanePillar(CANVAS_WIDTH / 2, (FLOOR_MIN_Y + FLOOR_MAX_Y) / 2, 'void_vortex', 1.45, 1.35);
                  addMeteorDrop(
                    Math.max(ARENA_MIN_X + 60, Math.min(ARENA_MAX_X - 60, player.x)),
                    player.y,
                    'giant_foot',
                    1.15,
                    Math.round(14 * stageCfg.enemyDmgScale),
                    0.85
                  );
                  showBanner('THỦ LĨNH VÕ ĐÀI XUẤT HIỆN!', 'danger', 2.8);
                  addSpritePopup(CANVAS_WIDTH / 2, 125, 'enemy_power_up', 0.9, 1.9);
                } else {
                  const elite = surgeTriggered && Math.random() < 0.72;
                  spawnEnemy(pickEnemyType(), elite);
                }
                spawnedCount += 1;
                spawnTimer = stageCfg.spawnInterval / (isCoop ? 1 + (coopPlayerCount - 1) * 0.25 : 1);
              }
            } else if (activeEnemyCount === 0 && playerVictoryTimer <= 0 && playerDyingTimer <= 0) {
              playerVictoryTimer = 0.55;
              player.tauntTimer = 0.55;
              addText(player.x, player.y - 66, 'CHIẾN THẮNG!', '#FACC15', 18);
              addFeatherBurst(player.x, player.y - 30, 1.1, true);
            }
          } else {
            // Endless Arena spawning
            const endlessMaxConcurrent = Math.min(12, 4 + Math.floor(endlessWave / 2) + (coopPlayerCount - 1));
            spawnTimer -= dt;
            if (spawnTimer <= 0 && activeEnemyCount < endlessMaxConcurrent) {
              const elite = endlessWave >= 3 && Math.random() < 0.25;
              spawnEnemy(pickEnemyType(), elite);
              spawnedCount += 1;
              spawnTimer = Math.max(0.5, (1.5 - endlessWave * 0.08) / (isCoop ? 1 + (coopPlayerCount - 1) * 0.2 : 1));
            }
          }
        }

        // Update Tornadoes (applies freeze chill!)
        for (const tor of tornadoes) {
          tor.life -= dt;
          tor.x += tor.vx * dt;
          tor.tickTimer -= dt;
          if (tor.tickTimer <= 0) {
            tor.tickTimer = 0.22;
            for (const e of enemies) {
              if (e.hp <= 0) continue;
              const dist = Math.hypot(e.x - tor.x, (e.y - tor.y) * 1.3);
              if (dist <= tor.radius + e.radius) {
                if (e.burrowPhase !== 'underground') {
                  e.freezeTimer = Math.max(e.freezeTimer ?? 0, e.type === 'boss' ? 0.85 : 2.15);
                  e.windupTimer = 0;
                }
                damageEnemy(e, tor.damagePerTick, tor.vx >= 0 ? 1 : -1, 140, true, true, 0, 'freeze');
              }
            }
          }
        }
        for (let i = tornadoes.length - 1; i >= 0; i--) {
          if (tornadoes[i].life <= 0 || tornadoes[i].x < -80 || tornadoes[i].x > CANVAS_WIDTH + 80) {
            tornadoes.splice(i, 1);
          }
        }

        // Update Enemies AI (Host authoritative; guests apply lightweight dodge-accurate local hit checks)
        for (const e of enemies) {
          if (e.hp <= 0) continue;
          if (!isCoopHost()) {
            e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
            e.shockTimer = Math.max(0, (e.shockTimer ?? 0) - dt);
            e.burnTimer = Math.max(0, (e.burnTimer ?? 0) - dt);
            e.hurtSpriteTimer = Math.max(0, (e.hurtSpriteTimer ?? 0) - dt);
            e.knockdownTimer = Math.max(0, (e.knockdownTimer ?? 0) - dt);
            e.freezeTimer = Math.max(0, (e.freezeTimer ?? 0) - dt);
            if (!localDowned && e.burrowPhase !== 'underground' && (e.freezeTimer ?? 0) <= 0 && (e.shockTimer ?? 0) <= 0 && (e.knockdownTimer ?? 0) <= 0) {
              const dToMe = Math.hypot(player.x - e.x, (player.y - e.y) * 1.15);
              if (e.type === 'kamikaze' && (e.fuseTimer ?? 0) > 0 && (e.fuseTimer ?? 0) < 0.14 && dToMe < 82) {
                damagePlayer(e.damage, e.x, 'burn');
              } else if (e.windupTimer > 0 && e.windupTimer < 0.14 && dToMe < (e.type === 'boss' ? 84 : 58)) {
                damagePlayer(e.damage, e.x);
              }
            }
            continue;
          }
          e.vx = 0;
          e.vy = 0;
          e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
          e.attackCooldown = Math.max(0, e.attackCooldown - dt);
          e.shockTimer = Math.max(0, (e.shockTimer ?? 0) - dt);
          const wasBurning = (e.burnTimer ?? 0) > 0;
          e.burnTimer = Math.max(0, (e.burnTimer ?? 0) - dt);
          if (wasBurning && e.hp > 0 && isCoopHost()) {
            e.burnTickTimer = (e.burnTickTimer ?? 0.5) - dt;
            if (e.burnTickTimer <= 0) {
              e.burnTickTimer = 0.5;
              const burnDmg = Math.max(4, Math.round(stats.attack * 0.28));
              e.hp -= burnDmg;
              addText(e.x, e.y - 46 * e.scale, `-${burnDmg}`, '#FB923C', 13);
              addParticles(e.x, e.y - 22 * e.scale, '#F97316', 5, 95);
              if (e.hp <= 0) {
                onEnemyKilled(e, 'burn', e.facing);
                continue;
              }
            }
          }
          e.hurtSpriteTimer = Math.max(0, (e.hurtSpriteTimer ?? 0) - dt);
          e.knockdownTimer = Math.max(0, (e.knockdownTimer ?? 0) - dt);

          const wasFrozen = (e.freezeTimer ?? 0) > 0;
          if (wasFrozen) {
            e.freezeTimer = Math.max(0, (e.freezeTimer ?? 0) - dt);
            if (e.freezeTimer <= 0) {
              addCorpse('shatter', e.x, e.y, 0, e.facing, e.scale);
              addParticles(e.x, e.y - 24, '#7DD3FC', 8, 130);
            }
          }

          // Apply knockback decay
          if (Math.abs(e.knockbackVx) > 4) {
            e.x += e.knockbackVx * dt;
            e.knockbackVx *= Math.pow(0.03, dt);
          } else {
            e.knockbackVx = 0;
          }

          if ((e.freezeTimer ?? 0) > 0 || (e.shockTimer ?? 0) > 0 || (e.knockdownTimer ?? 0) > 0) {
            e.x = Math.max(ARENA_MIN_X - 18, Math.min(ARENA_MAX_X + 18, e.x));
            e.y = Math.max(FLOOR_MIN_Y, Math.min(FLOOR_MAX_Y, e.y));
            continue;
          }

          const tgt = getNearestLivingTarget(e.x, e.y);
          const dx = tgt.x - e.x;
          const dy = tgt.y - e.y;
          const dist = Math.hypot(dx, dy);
          e.facing = dx >= 0 ? 1 : -1;

          if (e.type === 'kamikaze') {
            if ((e.fuseTimer ?? 0) > 0) {
              e.fuseTimer = (e.fuseTimer ?? 0) - dt;
              if (e.fuseTimer <= 0) {
                // Explode!
                sound.explosion();
                screenShake = 0.35;
                addExplosion(e.x, e.y, 1.15 * e.scale);
                addRedShockwave(e.x, e.y, 1.1 * e.scale, true);
                addGroundCrack(e.x, e.y, 'scorch', 1.05 * e.scale);
                addParticles(e.x, e.y - 20, '#F97316', 22, 220);
                addRingWave(e.x, e.y, 18, 92, 'gold', 0.28);
                addDustSplash(e.x, e.y, 1.25);
                addText(e.x, e.y - 44, 'BÙM!', '#FACC15', 20);
                if (Math.hypot(player.x - e.x, (player.y - e.y) * 1.2) < 82) {
                  damagePlayer(e.damage, e.x, 'burn');
                }
                e.hp = 0;
                kills += 1;
                addCorpse('burn', e.x, e.y, 0, e.facing, e.scale);
                continue;
              }
            } else {
              // Sprint directly at player
              if (dist < 46) {
                e.fuseTimer = 0.58;
                addRedShockwave(e.x, e.y, 0.78 * e.scale, false);
              } else {
                const ang = Math.atan2(dy, dx);
                e.vx = Math.cos(ang) * e.baseSpeed;
                e.vy = Math.sin(ang) * e.baseSpeed * 0.8;
                e.x += e.vx * dt;
                e.y += e.vy * dt;
                e.walkPhase += dt * 16;
              }
            }
          } else if (e.type === 'burrower') {
            if (e.burrowPhase === 'above') {
              e.stateTimer -= dt;
              const ang = Math.atan2(dy, dx);
              e.vx = Math.cos(ang) * e.baseSpeed * 0.7;
              e.vy = Math.sin(ang) * e.baseSpeed * 0.6;
              e.x += e.vx * dt;
              e.y += e.vy * dt;
              e.walkPhase += dt * 10;
              if (e.stateTimer <= 0 && dist > 90) {
                e.burrowPhase = 'underground';
                e.stateTimer = 1.65;
                e.burrowTargetX = Math.max(ARENA_MIN_X, Math.min(ARENA_MAX_X, player.x + (Math.random() > 0.5 ? 55 : -55)));
                e.burrowTargetY = Math.max(FLOOR_MIN_Y, Math.min(FLOOR_MAX_Y, player.y + (Math.random() - 0.5) * 30));
                addParticles(e.x, e.y, '#78350F', 8, 90);
              } else if (dist < 52 && e.attackCooldown <= 0) {
                e.windupTimer = 0.38;
                e.attackCooldown = 1.6;
              }
            } else if (e.burrowPhase === 'underground') {
              e.stateTimer -= dt;
              const tx = e.burrowTargetX ?? player.x;
              const ty = e.burrowTargetY ?? player.y;
              const bdx = tx - e.x;
              const bdy = ty - e.y;
              const bdist = Math.hypot(bdx, bdy);
              if (bdist > 12) {
                e.x += (bdx / bdist) * 210 * dt;
                e.y += (bdy / bdist) * 165 * dt;
              }
              if (bdist <= 16 || e.stateTimer <= 0) {
                e.burrowPhase = 'above';
                e.stateTimer = 2.4;
                addParticles(e.x, e.y, '#92400E', 14, 150);
                addDustSplash(e.x, e.y, 1.15, 'geyser', e.facing);
                addDustSplash(e.x, e.y, 1.05, 'crown', e.facing);
                addFeatherBurst(e.x, e.y - 16, 0.85, false);
                addText(e.x, e.y - 36, 'TRỒI LÊN!', '#FACC15', 14);
                if (Math.hypot(player.x - e.x, (player.y - e.y) * 1.2) < 58) {
                  damagePlayer(e.damage, e.x);
                }
              }
            }
          } else if (e.type === 'priest') {
            // Heal nearby allies periodically
            e.healPulseTimer = (e.healPulseTimer ?? 3) - dt;
            e.healingTargetIds = [];
            if (e.healPulseTimer <= 0.6) {
              const wounded = enemies.filter(
                (ally) => ally.id !== e.id && ally.hp > 0 && ally.hp < ally.maxHp && ally.burrowPhase !== 'underground'
              );
              wounded.slice(0, 3).forEach((w) => e.healingTargetIds?.push(w.id));
            }
            if (e.healPulseTimer <= 0) {
              e.healPulseTimer = 3.4;
              let healedAny = false;
              for (const ally of enemies) {
                if (ally.id !== e.id && ally.hp > 0 && ally.hp < ally.maxHp && ally.burrowPhase !== 'underground') {
                  const healAmt = Math.round(ally.maxHp * 0.22);
                  ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
                  addText(ally.x, ally.y - 50, `+${healAmt}`, '#34D399', 13);
                  addParticles(ally.x, ally.y - 20, '#34D399', 5, 80);
                  healedAny = true;
                }
              }
              if (healedAny) {
                sound.heal();
                addHealBurst(e.x, e.y, 0.85);
                addSpritePopup(e.x, e.y - 72, 'enemy_hp_recovery', 0.56, 1.05);
              }
            }
            // Keep safe distance
            const desiredDist = 230;
            if (dist < desiredDist - 35) {
              e.vx = -(dx / (dist || 1)) * e.baseSpeed;
              e.x += e.vx * dt;
              e.walkPhase += dt * 9;
            } else if (dist > desiredDist + 65) {
              e.vx = (dx / (dist || 1)) * e.baseSpeed * 0.8;
              e.vy = (dy / (dist || 1)) * e.baseSpeed * 0.6;
              e.x += e.vx * dt;
              e.y += e.vy * dt;
              e.walkPhase += dt * 9;
            }
          } else if (e.type === 'bomber') {
            const desiredDist = 240;
            if (dist < desiredDist - 40) {
              e.vx = -(dx / (dist || 1)) * e.baseSpeed;
              e.x += e.vx * dt;
              e.walkPhase += dt * 9;
            } else if (dist > desiredDist + 60) {
              e.vx = (dx / (dist || 1)) * e.baseSpeed;
              e.vy = (dy / (dist || 1)) * e.baseSpeed * 0.7;
              e.x += e.vx * dt;
              e.y += e.vy * dt;
              e.walkPhase += dt * 9;
            }
            if (e.attackCooldown <= 0 && dist < 380) {
              e.attackCooldown = 2.9;
              const tx = Math.max(ARENA_MIN_X, Math.min(ARENA_MAX_X, player.x + (Math.random() - 0.5) * 40));
              const ty = Math.max(FLOOR_MIN_Y, Math.min(FLOOR_MAX_Y, player.y + (Math.random() - 0.5) * 24));
              hazards.push({
                id: nextId++,
                x: tx,
                y: ty,
                radius: 56,
                elapsed: 0,
                duration: 1.15,
                damage: e.damage,
              });
              projectiles.push({
                id: nextId++,
                kind: 'bomb',
                fromPlayer: false,
                x: e.x,
                y: e.y - 24,
                startX: e.x,
                startY: e.y - 24,
                targetX: tx,
                targetY: ty,
                vx: 0,
                vy: 0,
                elapsed: 0,
                duration: 1.15,
                radius: 56,
                damage: e.damage,
                spinAngle: 0,
              });
            }
          } else if (e.type === 'mage') {
            const desiredDist = 260;
            if (dist < desiredDist - 40) {
              e.vx = -(dx / (dist || 1)) * e.baseSpeed;
              e.x += e.vx * dt;
              e.walkPhase += dt * 9;
            } else if (dist > desiredDist + 70) {
              e.vx = (dx / (dist || 1)) * e.baseSpeed;
              e.vy = (dy / (dist || 1)) * e.baseSpeed * 0.7;
              e.x += e.vx * dt;
              e.y += e.vy * dt;
              e.walkPhase += dt * 9;
            }
            if (e.attackCooldown <= 0 && dist < 440) {
              e.attackCooldown = 2.4;
              const ang = Math.atan2(player.y - e.y, player.x - e.x);
              addArcanePillar(e.x, e.y, 'void_vortex', 0.72, 0.55);
              projectiles.push({
                id: nextId++,
                kind: 'magic_orb',
                fromPlayer: false,
                x: e.x,
                y: e.y - 24,
                startX: e.x,
                startY: e.y - 24,
                targetX: player.x,
                targetY: player.y,
                vx: Math.cos(ang) * 235,
                vy: Math.sin(ang) * 235,
                elapsed: 0,
                duration: 2.5,
                radius: 18,
                damage: e.damage,
                spinAngle: 0,
              });
            }
          } else {
            // Grunt & Boss melee AI
            if (e.windupTimer > 0) {
              e.windupTimer -= dt;
              if (e.windupTimer <= 0) {
                const reach = e.type === 'boss' ? 86 : 58;
                if (e.type === 'boss') {
                  addRedShockwave(e.x + e.facing * 26, e.y, 1.05, true);
                  addDustSplash(e.x + e.facing * 30, e.y, 1.1, 'geyser', e.facing);
                  addGroundCrack(e.x + e.facing * 30, e.y, 'crack', 1.2);
                  const dropKinds: MeteorDropEffect['kind'][] = [
                    'meteor',
                    'anvil',
                    'boulder',
                    'log_drum',
                    'giant_fist',
                    'giant_foot',
                  ];
                  const dk = dropKinds[Math.floor(Math.random() * dropKinds.length)];
                  addMeteorDrop(
                    Math.max(ARENA_MIN_X + 40, Math.min(ARENA_MAX_X - 40, player.x)),
                    Math.max(FLOOR_MIN_Y + 12, Math.min(FLOOR_MAX_Y - 12, player.y)),
                    dk,
                    1.08,
                    Math.round(e.damage * 0.85),
                    0.82
                  );
                }
                const enemySlashDur = e.type === 'boss' ? 0.42 : 0.3;
                slashes.push({
                  x: e.x,
                  y: e.y,
                  facing: e.facing,
                  isBlue: false,
                  isSpin: false,
                  weaponKind: e.type === 'boss' ? 'greatsword' : 'default',
                  accentColor: '#EF4444',
                  vfxStyle: e.type === 'boss' ? 'red_slam' : 'red_slash',
                  life: enemySlashDur,
                  maxLife: enemySlashDur,
                  radius: Math.round(reach * 0.96),
                });
                if (Math.abs(player.x - e.x) <= reach && Math.abs(player.y - e.y) <= 44) {
                  damagePlayer(e.damage, e.x);
                }
              }
            } else {
              const meleeRange = e.type === 'boss' ? 66 : 48;
              if (Math.abs(dx) > meleeRange || Math.abs(dy) > 24) {
                const ang = Math.atan2(dy, dx);
                e.vx = Math.cos(ang) * e.baseSpeed;
                e.vy = Math.sin(ang) * e.baseSpeed * 0.8;
                e.x += e.vx * dt;
                e.y += e.vy * dt;
                e.walkPhase += dt * 11;
              } else if (e.attackCooldown <= 0) {
                e.windupTimer = e.type === 'boss' ? 0.5 : 0.42;
                e.attackCooldown = e.type === 'boss' ? 1.35 : 1.55;
              }
            }
          }

          e.x = Math.max(ARENA_MIN_X - 18, Math.min(ARENA_MAX_X + 18, e.x));
          e.y = Math.max(FLOOR_MIN_Y, Math.min(FLOOR_MAX_Y, e.y));
        }

        // Remove dead enemies
        for (let i = enemies.length - 1; i >= 0; i--) {
          if (enemies[i].hp <= 0) {
            enemies.splice(i, 1);
          }
        }

        // Update Hazards (Bomber blasts)
        for (let i = hazards.length - 1; i >= 0; i--) {
          const h = hazards[i];
          h.elapsed += dt;
          if (h.elapsed >= h.duration) {
            sound.explosion();
            screenShake = Math.max(screenShake, 0.25);
            addExplosion(h.x, h.y, 1.08);
            addRedShockwave(h.x, h.y, 0.98, true);
            addGroundCrack(h.x, h.y, 'scorch', 1.0);
            addParticles(h.x, h.y, '#F97316', 18, 190);
            addRingWave(h.x, h.y, 16, h.radius * 1.18, 'gold', 0.26);
            addDustSplash(h.x, h.y, 1.15);
            if (Math.hypot(player.x - h.x, (player.y - h.y) * 1.45) <= h.radius) {
              damagePlayer(h.damage, h.x, 'burn');
            }
            hazards.splice(i, 1);
          }
        }

        // Update Projectiles
        for (let i = projectiles.length - 1; i >= 0; i--) {
          const pr = projectiles[i];
          pr.elapsed += dt;
          pr.spinAngle += dt * 18;

          if (pr.kind === 'bomb') {
            if (pr.elapsed >= pr.duration) {
              projectiles.splice(i, 1);
            }
          } else if (pr.kind === 'magic_orb') {
            pr.x += pr.vx * dt;
            pr.y += pr.vy * dt;
            const orbColor: MagicImpactEffect['color'] =
              pr.id % 3 === 0 ? 'purple' : pr.id % 3 === 1 ? 'pink' : 'red';
            if (Math.hypot(player.x - pr.x, player.y - 24 - pr.y) < 26) {
              addMagicImpact(pr.x, pr.y, orbColor, 1.08);
              addArcanePillar(pr.x, Math.min(FLOOR_MAX_Y, pr.y + 24), 'flame', 0.95, 0.65);
              damagePlayer(pr.damage, pr.x, 'shock');
              addParticles(pr.x, pr.y, '#A855F7', 8, 100);
              projectiles.splice(i, 1);
            } else if (pr.elapsed >= pr.duration || pr.x < -30 || pr.x > CANVAS_WIDTH + 30) {
              addMagicImpact(pr.x, pr.y, orbColor, 0.85);
              projectiles.splice(i, 1);
            }
          } else if (pr.kind === 'shuriken_rain') {
            pr.x += pr.vx * dt;
            pr.y += pr.vy * dt;
            if (pr.elapsed >= pr.duration) {
              addParticles(pr.x, pr.y, '#C084FC', 6, 100);
              const pMod = pr.id % 7;
              const stuckKind: GroundStuckProjectile['kind'] =
                pMod === 3
                  ? 'kunai'
                  : pMod === 4
                  ? 'arrow_red'
                  : pMod === 5
                  ? 'arrow_blue'
                  : pMod === 6
                  ? 'harpoon'
                  : 'shuriken';
              addStuckProjectile(
                pr.x,
                Math.max(FLOOR_MIN_Y, Math.min(FLOOR_MAX_Y, pr.y)),
                1,
                stuckKind,
                1.0
              );
              for (const e of enemies) {
                if (e.hp <= 0) continue;
                if (Math.hypot(e.x - pr.x, (e.y - pr.y) * 1.3) <= pr.radius + e.radius) {
                  damageEnemy(e, pr.damage, 1, 70, false, true);
                }
              }
              projectiles.splice(i, 1);
            }
          } else if (pr.kind === 'thrown_blade') {
            pr.x += pr.vx * dt;
            pr.y += pr.vy * dt;
            if (!pr.trail) pr.trail = [];
            pr.trail.push({ x: pr.x, y: pr.y });
            if (pr.trail.length > 8) pr.trail.shift();

            const hitDir: 1 | -1 = pr.facing ?? (pr.vx >= 0 ? 1 : -1);
            let stopped = false;
            for (const e of enemies) {
              if (e.hp <= 0 || e.burrowPhase === 'underground') continue;
              if (pr.hitEnemyIds?.has(e.id)) continue;
              const dx = Math.abs(e.x - pr.x);
              const dy = Math.abs(e.y - 24 - pr.y);
              if (dx <= e.radius + pr.radius && dy <= 38) {
                pr.hitEnemyIds?.add(e.id);
                damageEnemy(
                  e,
                  pr.damage,
                  hitDir,
                  pr.knockback ?? 115,
                  Boolean(pr.isBlue),
                  true,
                  pr.critBonus ?? 0
                );
                // Crisp target-hit burst VFX
                addMagicImpact(
                  e.x - hitDir * 4,
                  e.y - 26,
                  pr.isBlue ? 'cyan_star' : 'white_nova',
                  pr.isBlue ? 1.15 : 0.92
                );
                addRingWave(
                  e.x,
                  e.y - 22,
                  8,
                  pr.isBlue ? 64 : 44,
                  pr.isBlue ? 'blue' : 'white',
                  0.22
                );
                addParticles(
                  e.x,
                  e.y - 26,
                  pr.isBlue ? '#38BDF8' : pr.accentColor ?? '#34D399',
                  pr.isBlue ? 14 : 9,
                  165
                );
                const isPiercingBasicDao = !pr.projVisual || pr.projVisual === 'blade';
                if (!pr.isBlue && !isPiercingBasicDao) {
                  // Single-target skill projectile stops on first hit
                  addStuckProjectile(
                    e.x - hitDir * 6,
                    Math.max(FLOOR_MIN_Y, Math.min(FLOOR_MAX_Y, e.y)),
                    hitDir,
                    'thrown_blade',
                    0.95,
                    pr.weaponId
                  );
                  stopped = true;
                  break;
                }
              }
            }

            if (stopped) {
              projectiles.splice(i, 1);
            } else if (
              pr.elapsed >= pr.duration ||
              pr.x < -30 ||
              pr.x > CANVAS_WIDTH + 30
            ) {
              // Missed blade/arrow embeds into the ground with a light dust puff
              if (pr.x > 16 && pr.x < CANVAS_WIDTH - 16) {
                const landY = Math.max(FLOOR_MIN_Y, Math.min(FLOOR_MAX_Y, pr.y + 20));
                const stuckKind: GroundStuckProjectile['kind'] =
                  pr.projVisual === 'arrow_blue'
                    ? 'arrow_blue'
                    : pr.projVisual === 'arrow_red'
                    ? 'arrow_red'
                    : pr.projVisual === 'harpoon'
                    ? 'harpoon'
                    : pr.projVisual === 'kunai'
                    ? 'kunai'
                    : 'thrown_blade';
                addStuckProjectile(pr.x, landY, hitDir, stuckKind, 0.9, pr.weaponId);
                addParticles(pr.x, landY, '#CBD5E1', 5, 65);
              }
              projectiles.splice(i, 1);
            }
          } else if (pr.kind === 'pierce_wave') {
            pr.x += pr.vx * dt;
            pr.y += pr.vy * dt;
            if (!pr.trail) pr.trail = [];
            pr.trail.push({ x: pr.x, y: pr.y });
            if (pr.trail.length > 7) pr.trail.shift();
            const hitDir: 1 | -1 = pr.facing ?? (pr.vx >= 0 ? 1 : -1);
            for (const e of enemies) {
              if (e.hp <= 0 || e.burrowPhase === 'underground' || pr.hitEnemyIds?.has(e.id)) continue;
              if (Math.abs(e.x - pr.x) <= pr.radius + e.radius && Math.abs(e.y - 24 - pr.y) <= 46) {
                pr.hitEnemyIds?.add(e.id);
                damageEnemy(
                  e,
                  pr.damage,
                  hitDir,
                  pr.knockback ?? 185,
                  Boolean(pr.isBlue),
                  true,
                  pr.critBonus ?? 0.2
                );
                addMagicImpact(e.x, e.y - 24, pr.waveStyle === 'heavy' ? 'red' : 'cyan_star', 0.92);
                addParticles(e.x, e.y - 24, pr.accentColor ?? '#38BDF8', 8, 150);
              }
            }
            if (pr.elapsed >= pr.duration || pr.x < -50 || pr.x > CANVAS_WIDTH + 50) {
              addParticles(pr.x, pr.y, pr.accentColor ?? '#38BDF8', 8, 120);
              projectiles.splice(i, 1);
            }
          }
        }

        // Periodic Balloon Mystery Airdrop (Host authoritative)
        if (isCoopHost()) {
          balloonDropTimer -= dt;
        }
        if (isCoopHost() && balloonDropTimer <= 0 && activeEnemyCount > 0) {
          balloonDropTimer = 13 + Math.random() * 6;
          const dropX = ARENA_MIN_X + 90 + Math.random() * (ARENA_MAX_X - ARENA_MIN_X - 180);
          const dropY = FLOOR_MIN_Y + 24 + Math.random() * (FLOOR_MAX_Y - FLOOR_MIN_Y - 48);
          pickups.push({
            id: nextId++,
            kind: 'mystery',
            x: dropX,
            y: dropY,
            variant: Math.random() > 0.5 ? 0 : 1,
            dropTimer: 1.45,
            dropMax: 1.45,
            bobPhase: Math.random() * Math.PI * 2,
            life: 16,
          });
        }

        // Update Pickups
        for (let i = pickups.length - 1; i >= 0; i--) {
          const pk = pickups[i];
          if ((pk.dropTimer ?? 0) > 0) {
            pk.dropTimer = Math.max(0, (pk.dropTimer ?? 0) - dt);
            if (pk.dropTimer <= 0) {
              addDustSplash(pk.x, pk.y, 0.72);
            }
            continue;
          }
          pk.life -= dt;
          if (Math.hypot(player.x - pk.x, (player.y - pk.y) * 1.3) < 34 && !localDowned) {
            if (isCoop) {
              coopClient.send({ type: 'pickup_claim', pickupId: pk.id });
            } else {
              triggerMysteryPickup(pk);
              pickups.splice(i, 1);
            }
          } else if (pk.life <= 0) {
            pickups.splice(i, 1);
          }
        }

        // Update Slashes, Particles, Floating Text
        for (let i = slashes.length - 1; i >= 0; i--) {
          slashes[i].life -= dt;
          if (slashes[i].life <= 0) slashes.splice(i, 1);
        }
        for (let i = particles.length - 1; i >= 0; i--) {
          const pt = particles[i];
          pt.life -= dt;
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          if (pt.gravity) pt.vy += pt.gravity * dt;
          if (pt.life <= 0) particles.splice(i, 1);
        }
        for (let i = texts.length - 1; i >= 0; i--) {
          const ft = texts[i];
          ft.life -= dt;
          ft.y += ft.vy * dt;
          if (ft.life <= 0) texts.splice(i, 1);
        }
        for (let i = spritePopups.length - 1; i >= 0; i--) {
          const sp = spritePopups[i];
          sp.life -= dt;
          sp.y += sp.vy * dt;
          if (sp.life <= 0) spritePopups.splice(i, 1);
        }
        for (let i = lightningBolts.length - 1; i >= 0; i--) {
          lightningBolts[i].life -= dt;
          if (lightningBolts[i].life <= 0) lightningBolts.splice(i, 1);
        }
        for (let i = corpses.length - 1; i >= 0; i--) {
          const c = corpses[i];
          c.life -= dt;
          c.x += c.vx * dt;
          c.vx *= Math.pow(0.05, dt);
          if (c.life <= 0) corpses.splice(i, 1);
        }
        for (let i = featherBursts.length - 1; i >= 0; i--) {
          featherBursts[i].life -= dt;
          if (featherBursts[i].life <= 0) featherBursts.splice(i, 1);
        }
        for (let i = ringWaves.length - 1; i >= 0; i--) {
          ringWaves[i].life -= dt;
          if (ringWaves[i].life <= 0) ringWaves.splice(i, 1);
        }
        for (let i = eggHatches.length - 1; i >= 0; i--) {
          eggHatches[i].life -= dt;
          if (eggHatches[i].life <= 0) eggHatches.splice(i, 1);
        }
        for (let i = parachuteDrops.length - 1; i >= 0; i--) {
          parachuteDrops[i].life -= dt;
          if (parachuteDrops[i].life <= 0) parachuteDrops.splice(i, 1);
        }
        for (let i = dustSplashes.length - 1; i >= 0; i--) {
          dustSplashes[i].life -= dt;
          if (dustSplashes[i].life <= 0) dustSplashes.splice(i, 1);
        }
        for (let i = explosions.length - 1; i >= 0; i--) {
          explosions[i].life -= dt;
          if (explosions[i].life <= 0) explosions.splice(i, 1);
        }
        for (let i = redShockwaves.length - 1; i >= 0; i--) {
          redShockwaves[i].life -= dt;
          if (redShockwaves[i].life <= 0) redShockwaves.splice(i, 1);
        }
        for (let i = healBursts.length - 1; i >= 0; i--) {
          healBursts[i].life -= dt;
          if (healBursts[i].life <= 0) healBursts.splice(i, 1);
        }
        for (let i = hitNovas.length - 1; i >= 0; i--) {
          hitNovas[i].life -= dt;
          if (hitNovas[i].life <= 0) hitNovas.splice(i, 1);
        }
        for (let i = groundCracks.length - 1; i >= 0; i--) {
          groundCracks[i].life -= dt;
          if (groundCracks[i].life <= 0) groundCracks.splice(i, 1);
        }
        for (let i = magicImpacts.length - 1; i >= 0; i--) {
          magicImpacts[i].life -= dt;
          if (magicImpacts[i].life <= 0) magicImpacts.splice(i, 1);
        }
        for (let i = arcanePillars.length - 1; i >= 0; i--) {
          arcanePillars[i].life -= dt;
          if (arcanePillars[i].life <= 0) arcanePillars.splice(i, 1);
        }
        for (let i = shieldHits.length - 1; i >= 0; i--) {
          shieldHits[i].life -= dt;
          if (shieldHits[i].life <= 0) shieldHits.splice(i, 1);
        }
        for (let i = stuckProjectiles.length - 1; i >= 0; i--) {
          stuckProjectiles[i].life -= dt;
          if (stuckProjectiles[i].life <= 0) stuckProjectiles.splice(i, 1);
        }
        for (let i = meteorDrops.length - 1; i >= 0; i--) {
          const md = meteorDrops[i];
          md.life -= dt;
          const prog = 1 - md.life / md.maxLife;
          if (!md.impacted && prog >= 0.7) {
            md.impacted = true;
            sound.explosion();
            screenShake = Math.max(screenShake, 0.28);
            addGroundCrack(md.x, md.y, md.kind === 'meteor' ? 'scorch' : 'crack', 1.12 * md.scale);
            addDustSplash(md.x, md.y, 1.1 * md.scale, 'crown', 1);
            if (md.fromPlayer) {
              addExplosion(md.x, md.y, 1.15 * md.scale);
              addRedShockwave(md.x, md.y, 0.95 * md.scale, true);
              for (const e of enemies) {
                if (e.hp <= 0 || e.burrowPhase === 'underground') continue;
                if (Math.hypot(e.x - md.x, (e.y - md.y) * 1.25) < 92 * md.scale) {
                  const kDir = e.x >= md.x ? 1 : -1;
                  damageEnemy(e, md.damage ?? stats.attack * 2, kDir, 230, true, true, 0.12, 'burn');
                }
              }
            } else if ((md.damage ?? 0) > 0 && Math.hypot(player.x - md.x, (player.y - md.y) * 1.35) < 58) {
              damagePlayer(md.damage ?? 12, md.x, md.kind === 'meteor' ? 'burn' : 'melee');
            }
          }
          if (md.life <= 0) meteorDrops.splice(i, 1);
        }
        for (let i = rollingProps.length - 1; i >= 0; i--) {
          const rp = rollingProps[i];
          rp.life -= dt;
          rp.x += rp.vx * dt;
          if (!rp.hitPlayer && Math.hypot(player.x - rp.x, (player.y - rp.y) * 1.35) < rp.radius + 16) {
            rp.hitPlayer = true;
            damagePlayer(rp.damage, rp.x, 'melee');
            addDustSplash(rp.x, rp.y, 0.85, 'skid', rp.vx >= 0 ? 1 : -1);
          }
          for (const e of enemies) {
            if (e.hp <= 0 || rp.hitEnemyIds.has(e.id) || e.burrowPhase === 'underground') continue;
            if (Math.hypot(e.x - rp.x, (e.y - rp.y) * 1.35) < rp.radius + e.radius) {
              rp.hitEnemyIds.add(e.id);
              damageEnemy(e, Math.round(stats.attack * 0.65), rp.vx >= 0 ? 1 : -1, 180, false, false);
            }
          }
          if (rp.life <= 0 || rp.x < -120 || rp.x > CANVAS_WIDTH + 120) {
            rollingProps.splice(i, 1);
          }
        }

        // Periodic dynamic arena events: parachute bombs (npc_1440..1442) & rolling props (npc_1443..1449)
        if (isCoopHost() && activeEnemyCount > 0 && (mode === 'ENDLESS' || stage >= 2)) {
          arenaEventTimer -= dt;
          if (arenaEventTimer <= 0) {
            arenaEventTimer = Math.max(7.5, 12.5 - stage * 0.2);
            const evRoll = Math.random();
            if (evRoll < 0.45) {
              const bx = ARENA_MIN_X + 80 + Math.random() * (ARENA_MAX_X - ARENA_MIN_X - 160);
              const by = FLOOR_MIN_Y + 26 + Math.random() * (FLOOR_MAX_Y - FLOOR_MIN_Y - 52);
              const bombVar = ([2, 3, 4] as const)[Math.floor(Math.random() * 3)];
              addParachuteDrop(bx, by, 1, 1.0, 1.15, bombVar);
              hazards.push({
                id: nextId++,
                x: bx,
                y: by,
                radius: 56,
                elapsed: 0,
                duration: 1.15,
                damage: Math.round(12 * (mode === 'ENDLESS' ? 0.9 + endlessWave * 0.08 : stageCfg.enemyDmgScale)),
              });
            } else {
              const kinds: RollingPropEffect['kind'][] = ['log', 'snowball', 'spike_roller'];
              const k = kinds[Math.floor(Math.random() * kinds.length)];
              const ry = FLOOR_MIN_Y + 26 + Math.random() * (FLOOR_MAX_Y - FLOOR_MIN_Y - 52);
              addRollingProp(
                k,
                ry,
                Math.random() > 0.5,
                Math.round(11 * (mode === 'ENDLESS' ? 0.85 + endlessWave * 0.08 : stageCfg.enemyDmgScale)),
                1.0
              );
            }
          }
        }
        comboPopTimer = Math.max(0, comboPopTimer - dt);

        // Throttled Co-op state broadcasts
        if (isCoop) {
          coopPlayerSyncTimer -= dt;
          if (coopPlayerSyncTimer <= 0) {
            coopPlayerSyncTimer = 0.05; // 20 Hz
            sendLocalPlayerState();
          }
          if (isCoopHost()) {
            coopEnemySyncTimer -= dt;
            if (coopEnemySyncTimer <= 0) {
              coopEnemySyncTimer = 0.065; // ~15 Hz
              const syncEnemies: CoopEnemySync[] = enemies
                .filter((e) => e.hp > 0)
                .slice(0, 60)
                .map((e) => ({
                  id: e.id,
                  type: e.type,
                  x: Math.round(e.x * 10) / 10,
                  y: Math.round(e.y * 10) / 10,
                  vx: Math.round(e.vx),
                  vy: Math.round(e.vy),
                  facing: e.facing,
                  hp: Math.round(e.hp),
                  maxHp: Math.round(e.maxHp),
                  baseSpeed: e.baseSpeed,
                  damage: e.damage,
                  radius: e.radius,
                  isElite: e.isElite,
                  scale: e.scale,
                  attackCooldown: e.attackCooldown,
                  windupTimer: e.windupTimer,
                  hitFlashTimer: e.hitFlashTimer,
                  walkPhase: e.walkPhase,
                  freezeTimer: e.freezeTimer,
                  shockTimer: e.shockTimer,
                  hurtSpriteTimer: e.hurtSpriteTimer,
                  knockdownTimer: e.knockdownTimer,
                  burrowPhase: e.burrowPhase,
                  fuseTimer: e.fuseTimer,
                  healPulseTimer: e.healPulseTimer,
                  healingTargetIds: e.healingTargetIds,
                }));
              const syncPickups: CoopPickupSync[] = pickups.slice(0, 30).map((pk) => ({
                id: pk.id,
                kind: pk.kind,
                x: Math.round(pk.x),
                y: Math.round(pk.y),
                goldValue: pk.goldValue,
                presetEffect: pk.presetEffect,
                dropTimer: pk.dropTimer,
                dropMax: pk.dropMax,
                variant: pk.variant,
                life: pk.life,
              }));
              coopClient.send({
                type: 'enemies_sync',
                payload: {
                  kills,
                  totalEnemies: mode === 'TOURNAMENT' ? coopTotalEnemies : Math.max(1, kills),
                  endlessWave,
                  goldPool: goldEarned,
                  enemies: syncEnemies,
                  pickups: syncPickups,
                  bannerText,
                  bannerTone,
                  surgeTriggered,
                },
              });
            }
          }
        }

        // Sync HUD ~15Hz
        hudSyncTimer -= dt;
        if (hudSyncTimer <= 0) {
          hudSyncTimer = 0.065;
          const priestCount = enemies.filter((e) => e.type === 'priest').length;
          setHud({
            hp: player.hp,
            maxHp: player.maxHp,
            combo: player.combo,
            maxCombo: maxComboRun,
            blueCharge: player.blueChargeMeter,
            kills,
            totalEnemies: mode === 'TOURNAMENT' ? coopTotalEnemies : kills,
            goldEarned,
            skill1Cd,
            skill1MaxCd,
            skill2Cd,
            skill2MaxCd,
            dodgeCd: player.dodgeCooldown,
            activeWeapon: player.activeWeapon,
            activeWeaponTimer: player.activeWeaponTimer,
            buffs: [...player.buffs],
            surgeTriggered,
            endlessWave,
            bannerText,
            bannerTone,
            priestCount,
            introPhase: time < 0.72 ? 'ready' : time < 1.35 ? 'go' : null,
            elapsedSec: time,
            downed: localDowned,
            reviveProgress: localReviveProgress,
            teammates: isCoop
              ? Array.from(remotePlayersMap.values())
                  .sort((a, b) => a.slot - b.slot)
                  .map((rm) => ({
                    id: rm.id,
                    slot: rm.slot,
                    name: rm.name,
                    color: rm.color,
                    hp: rm.hp,
                    maxHp: rm.maxHp,
                    downed: rm.downed,
                    reviveProgress: rm.reviveProgress,
                  }))
              : [],
          });
        }
      }

      renderArenaFrame(ctx, {
        player,
        costume: stats.costume,
        remotePlayers: isCoop ? Array.from(remotePlayersMap.values()) : undefined,
        localCoopMeta: isCoop
          ? {
              slot: selfSlot,
              name: selfName,
              color: selfColor,
              downed: localDowned,
              reviveProgress: localReviveProgress,
            }
          : undefined,
        enemies,
        projectiles,
        tornadoes,
        hazards,
        pickups,
        slashes,
        particles,
        texts,
        spritePopups,
        lightningBolts,
        corpses,
        featherBursts,
        ringWaves,
        eggHatches,
        parachuteDrops,
        dustSplashes,
        explosions,
        redShockwaves,
        healBursts,
        hitNovas,
        groundCracks,
        magicImpacts,
        arcanePillars,
        shieldHits,
        meteorDrops,
        stuckProjectiles,
        rollingProps,
        afterimages,
        screenShake,
        tintColor: mode === 'ENDLESS' ? 'rgba(0,0,0,0)' : stageCfg.chapter.tint,
        skyImage: skyImg,
        groundImage: groundImg,
        goldCoinImage: goldCoinImg,
        mysteryImage: mysteryImg,
        effectImages,
        npcSprites,
        arsenalSprites,
        equippedWeaponId: saveData.equippedWeaponId,
        equippedHelmetId: saveData.equippedHelmetId,
        unlockedWeapons: saveData.unlockedWeapons,
        uiSprites,
        comboPopTimer,
        time,
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      unsubCoop();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [mode, stage, coopRoom?.code, coopRoom?.matchSeq]); // Intentionally mount cleanly per match

  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));

  const updateJoystick = (clientX: number, clientY: number) => {
    const pad = joyPadRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.34;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    const nx = maxR > 0 ? dx / maxR : 0;
    const ny = maxR > 0 ? dy / maxR : 0;
    dpadRef.current.x = Math.abs(nx) > 0.12 ? nx : 0;
    dpadRef.current.y = Math.abs(ny) > 0.12 ? ny : 0;
    if (joyKnobRef.current) {
      joyKnobRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
    }
  };

  const resetJoystick = () => {
    joyActivePointerRef.current = null;
    dpadRef.current.x = 0;
    dpadRef.current.y = 0;
    if (joyKnobRef.current) {
      joyKnobRef.current.style.transform = 'translate(0px, 0px)';
    }
  };

  // Trigger combat actions immediately on pointerdown for zero-latency multi-touch
  const makeActionPointerDown = (fn: () => void) => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    fn();
  };

  // Prevent browser long-press menus / accidental selections during touch combat
  const blockContextMenu = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
  };

  const renderJoystick = (sizeClass: string, knobSizeClass: string) => (
    <div
      ref={joyPadRef}
      onContextMenu={blockContextMenu}
      onPointerDown={(e) => {
        if (joyActivePointerRef.current !== null && joyActivePointerRef.current !== e.pointerId) return;
        e.preventDefault();
        joyActivePointerRef.current = e.pointerId;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore capture errors on synthetic events
        }
        updateJoystick(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (joyActivePointerRef.current !== e.pointerId) return;
        updateJoystick(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (joyActivePointerRef.current !== e.pointerId) return;
        resetJoystick();
      }}
      onPointerCancel={(e) => {
        if (joyActivePointerRef.current !== e.pointerId) return;
        resetJoystick();
      }}
      onLostPointerCapture={resetJoystick}
      className={`relative shrink-0 touch-none flex items-center justify-center cursor-pointer select-none ${sizeClass}`}
      aria-label="Cần điều khiển di chuyển"
    >
      <img
        src={GAME_ASSETS.btnPadBg}
        alt=""
        draggable={false}
        className="absolute inset-0 w-full h-full object-contain opacity-65 pointer-events-none"
      />
      <img
        ref={joyKnobRef}
        src={GAME_ASSETS.btnRed}
        alt=""
        draggable={false}
        className={`relative object-contain drop-shadow-[0_3px_4px_rgba(0,0,0,0.75)] pointer-events-none transition-transform duration-75 ${knobSizeClass}`}
      />
    </div>
  );

  const renderSkill2Btn = (btnClass: string, iconClass: string) =>
    skill2Def ? (
      <button
        type="button"
        onContextMenu={blockContextMenu}
        onPointerDown={makeActionPointerDown(() => {
          if (hud.skill2Cd <= 0) actionsRef.current?.skill2();
        })}
        disabled={hud.skill2Cd > 0}
        className={`relative rounded-full flex items-center justify-center active:scale-90 transition-transform duration-75 disabled:opacity-60 cursor-pointer touch-none select-none ${btnClass}`}
        aria-label={`${skill2Def.name} (E)`}
        title={`${skill2Def.name} [E] — ${skill2Def.description}`}
      >
        {skill2Def.isSwap && hud.activeWeapon === skill2Def.swapTarget && (
          <img
            src={GAME_ASSETS.slotGlowSquare}
            alt=""
            draggable={false}
            className="absolute -inset-1 w-[calc(100%+8px)] h-[calc(100%+8px)] object-fill pointer-events-none animate-pulse"
          />
        )}
        <img
          src={skill2Def.btnBgUrl}
          alt={skill2Def.name}
          draggable={false}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none"
        />
        <img
          src={skill2Def.iconUrl}
          alt=""
          draggable={false}
          className={`relative z-10 object-contain mix-blend-screen pointer-events-none ${iconClass}`}
        />
        {hud.skill2Cd > 0 && (
          <span className="absolute inset-0.5 rounded-full bg-black/70 flex items-center justify-center z-20 font-mono-num text-[11px] sm:text-xs font-black text-sky-300">
            {hud.skill2Cd.toFixed(0)}
          </span>
        )}
        <span
          className="absolute -bottom-0.5 right-0 z-20 text-[10px] font-black text-amber-200 leading-none pointer-events-none"
          style={{ textShadow: '0 1px 0 #000, -1px 0 0 #000, 1px 0 0 #000, 0 -1px 0 #000' }}
        >
          E
        </span>
      </button>
    ) : null;

  const renderSkill1Btn = (btnClass: string, iconClass: string) =>
    skill1Def ? (
      <button
        type="button"
        onContextMenu={blockContextMenu}
        onPointerDown={makeActionPointerDown(() => {
          if (hud.skill1Cd <= 0) actionsRef.current?.skill1();
        })}
        disabled={hud.skill1Cd > 0}
        className={`relative rounded-full flex items-center justify-center active:scale-90 transition-transform duration-75 disabled:opacity-60 cursor-pointer touch-none select-none ${btnClass}`}
        aria-label={`${skill1Def.name} (Q)`}
        title={`${skill1Def.name} [Q] — ${skill1Def.description}`}
      >
        {skill1Def.isSwap && hud.activeWeapon === skill1Def.swapTarget && (
          <img
            src={GAME_ASSETS.slotGlowSquare}
            alt=""
            draggable={false}
            className="absolute -inset-1 w-[calc(100%+8px)] h-[calc(100%+8px)] object-fill pointer-events-none animate-pulse"
          />
        )}
        <img
          src={skill1Def.btnBgUrl}
          alt={skill1Def.name}
          draggable={false}
          className="absolute inset-0 w-full h-full object-contain drop-shadow-[0_3px_4px_rgba(0,0,0,0.75)] pointer-events-none"
        />
        <img
          src={skill1Def.iconUrl}
          alt=""
          draggable={false}
          className={`relative z-10 object-contain mix-blend-screen pointer-events-none ${iconClass}`}
        />
        {hud.skill1Cd > 0 && (
          <span className="absolute inset-1 rounded-full bg-black/70 flex items-center justify-center z-20 font-mono-num text-xs font-black text-amber-300">
            {hud.skill1Cd.toFixed(1)}
          </span>
        )}
        <span
          className="absolute -bottom-0.5 right-0 z-20 text-[10px] font-black text-amber-200 leading-none pointer-events-none"
          style={{ textShadow: '0 1px 0 #000, -1px 0 0 #000, 1px 0 0 #000, 0 -1px 0 #000' }}
        >
          Q
        </span>
      </button>
    ) : null;

  const renderDodgeBtn = (btnClass: string, iconClass: string) => (
    <button
      type="button"
      onContextMenu={blockContextMenu}
      onPointerDown={makeActionPointerDown(() => {
        if (hud.dodgeCd <= 0) actionsRef.current?.dodge();
      })}
      disabled={hud.dodgeCd > 0}
      className={`relative rounded-full flex items-center justify-center active:scale-90 transition-transform duration-75 disabled:opacity-55 cursor-pointer touch-none select-none ${btnClass}`}
      aria-label="Né đòn (K)"
      title="Né đòn [K / Shift]"
    >
      <img
        src={GAME_ASSETS.btnCircleRed}
        alt="Né"
        draggable={false}
        className="absolute inset-0 w-full h-full object-contain drop-shadow-[0_3px_4px_rgba(0,0,0,0.75)] pointer-events-none"
      />
      <img
        src={GAME_ASSETS.iconDashSword}
        alt=""
        draggable={false}
        className={`relative z-10 object-contain mix-blend-screen pointer-events-none ${iconClass}`}
      />
      {hud.dodgeCd > 0 && (
        <span className="absolute inset-0.5 rounded-full bg-black/65 flex items-center justify-center z-20 font-mono-num text-[11px] font-black text-white">
          {hud.dodgeCd.toFixed(1)}
        </span>
      )}
    </button>
  );

  const renderAttackBtn = (btnClass: string) => (
    <div className="relative shrink-0">
      {mode === 'TOURNAMENT' && stage === 1 && hud.kills === 0 && hud.elapsedSec < 5 && (
        <img
          src={GAME_ASSETS.iconTapHint}
          alt="TAP"
          draggable={false}
          className="absolute -top-7 left-1/2 -translate-x-1/2 h-6 sm:h-7 w-auto object-contain pointer-events-none animate-bounce z-30 drop-shadow"
        />
      )}
      <button
        type="button"
        onContextMenu={blockContextMenu}
        onPointerDown={makeActionPointerDown(() => actionsRef.current?.attack())}
        className={`relative rounded-full flex items-center justify-center active:scale-90 transition-transform duration-75 cursor-pointer touch-none select-none ${btnClass}`}
        aria-label="Đánh thường (J)"
        title="Đánh thường [J / Space]"
      >
        <img
          src={GAME_ASSETS.btnAttackYellow}
          alt="Đánh"
          draggable={false}
          className="absolute inset-0 w-full h-full object-contain drop-shadow-[0_4px_6px_rgba(0,0,0,0.8)] pointer-events-none"
        />
      </button>
    </div>
  );

  const activeSwapBadge =
    hud.activeWeapon !== 'default' ? (
      <div className="px-2.5 py-0.5 rounded-full bg-slate-950/85 border border-amber-400/75 text-[10px] font-extrabold text-amber-300 tracking-wide shadow whitespace-nowrap">
        {WEAPON_SWAPS[hud.activeWeapon].shortName.toUpperCase()} · {hud.activeWeaponTimer.toFixed(1)}s
      </div>
    ) : null;

  return (
    <div
      onContextMenu={isTouchMode ? blockContextMenu : undefined}
      className={`h-dvh w-screen overflow-hidden text-slate-100 flex select-none relative ${
        isTouchPortrait
          ? 'bg-[#090c12] flex-col p-safe'
          : isTouchMode
            ? 'bg-black items-center justify-center p-safe'
            : 'bg-black items-center justify-center p-0'
      }`}
    >
      {/* Main Arcade Canvas Stage: full-width top in portrait, centered full-fit 16:9 in landscape/desktop */}
      <div
        className={`relative bg-black overflow-hidden ${
          isTouchPortrait
            ? 'w-full aspect-video shrink-0 border-b border-white/15'
            : 'aspect-video max-w-full max-h-full'
        }`}
        style={
          isTouchPortrait
            ? undefined
            : {
                width:
                  'min(calc(100vw - env(safe-area-inset-left, 0px) - env(safe-area-inset-right, 0px)), calc((100dvh - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)) * 1.7778))',
              }
        }
      >
        <canvas
          ref={canvasRef}
          className={`w-full h-full block ${isTouchMode ? 'touch-none' : ''}`}
        />

        {/* Top-Left HUD Overlay: HP Bar + Gold Counter + Co-op teammates */}
        <div
          className={`absolute z-10 flex flex-col items-start pointer-events-none ${
            isTouchLandscape ? 'top-1.5 left-2 gap-0.5' : 'top-2 left-2.5 sm:top-3 sm:left-3.5 gap-1 sm:gap-1.5'
          }`}
        >
          <div
            className={`relative ${
              isTouchLandscape
                ? 'w-[clamp(96px,46dvh,188px)] h-[clamp(14px,5.8dvh,22px)]'
                : 'w-36 sm:w-56 md:w-64 h-4 sm:h-6'
            }`}
          >
            <img
              src={GAME_ASSETS.hpBarBg}
              alt=""
              className="absolute inset-0 w-full h-full object-fill"
            />
            <div className="absolute top-[16%] bottom-[16%] left-[15.5%] right-[3%] overflow-hidden rounded-sm">
              <div
                className="h-full overflow-hidden transition-[width] duration-100"
                style={{ width: `${hpPct}%` }}
              >
                <img
                  src={GAME_ASSETS.hpBarFill}
                  alt=""
                  className="h-full w-full object-fill"
                />
              </div>
            </div>
            <span className="absolute left-[1%] top-1/2 -translate-y-1/2 flex items-center">
              <img
                src={GAME_ASSETS.labelHp}
                alt="HP"
                className={`${
                  isTouchLandscape ? 'h-[62%]' : 'h-2.5 sm:h-3.5'
                } w-auto object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]`}
              />
            </span>
          </div>

          <div className="flex items-center gap-1 pl-0.5 pt-0.5">
            <img
              src={GAME_ASSETS.goldCoin}
              alt="G"
              className={`${
                isTouchLandscape
                  ? 'w-[clamp(14px,5.5dvh,22px)] h-[clamp(14px,5.5dvh,22px)]'
                  : 'w-4 h-4 sm:w-7 sm:h-7'
              } object-contain drop-shadow-[0_2px_2px_rgba(0,0,0,0.9)]`}
            />
            <span
              className={`font-mono-num font-black text-[#FACC15] leading-none tabular-nums ${
                isTouchLandscape ? 'text-[clamp(11px,4.5dvh,16px)]' : 'text-sm sm:text-lg'
              }`}
              style={{ textShadow: '0 2px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000' }}
            >
              {hud.goldEarned.toLocaleString('en-US')}
            </span>
          </div>

          {hud.teammates.length > 0 && (
            <div className="flex flex-col gap-0.5 pt-0.5 pl-0.5 pointer-events-none">
              {hud.teammates.map((tm) => {
                const tPct = Math.max(0, Math.min(100, (tm.hp / Math.max(1, tm.maxHp)) * 100));
                return (
                  <div
                    key={tm.id}
                    className={`flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/55 border border-white/15 ${
                      isTouchLandscape ? 'w-[clamp(88px,36dvh,148px)]' : 'w-28 sm:w-40'
                    }`}
                  >
                    <span
                      className="text-[9px] font-black px-1 rounded text-slate-950 shrink-0"
                      style={{ backgroundColor: tm.color }}
                    >
                      P{tm.slot + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="text-[9px] font-bold text-slate-100 truncate leading-tight">
                        {tm.downed ? 'CẦN CỨU!' : tm.name}
                      </div>
                      <div className="h-1 rounded-full bg-slate-800 overflow-hidden mt-0.5">
                        <div
                          className="h-full transition-[width] duration-100"
                          style={{
                            width: `${tm.downed ? Math.round(tm.reviveProgress * 100) : tPct}%`,
                            backgroundColor: tm.downed ? '#FB7185' : tm.color,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top-Right Controls: Endless Cash-Out + Fullscreen + Mute + Pause */}
        <div
          className={`absolute z-10 flex items-center ${
            isTouchLandscape ? 'top-1.5 right-2 gap-1' : 'top-2 right-2.5 sm:top-3 sm:right-3.5 gap-1.5 sm:gap-2'
          }`}
        >
          {mode === 'ENDLESS' && (
            <button
              type="button"
              onClick={() => actionsRef.current?.cashOutEndless()}
              className={`px-2 font-extrabold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-lg border-2 border-black shadow cursor-pointer whitespace-nowrap ${
                isTouchLandscape
                  ? 'h-[clamp(28px,10.5dvh,36px)] text-[clamp(9px,3.2dvh,11px)]'
                  : isTouchMode
                    ? 'h-9 text-[11px]'
                    : 'py-1 text-[11px] sm:text-xs'
              }`}
              title="Kết thúc đấu trường và mang toàn bộ vàng về nâng cấp"
            >
              RÚT LUI
            </button>
          )}
          {canFullscreen && (
            <button
              type="button"
              onClick={toggleFullscreen}
              className={`rounded-lg bg-black/50 hover:bg-black/70 border border-white/25 text-white flex items-center justify-center transition-colors cursor-pointer ${
                isTouchLandscape
                  ? 'w-[clamp(28px,10.5dvh,36px)] h-[clamp(28px,10.5dvh,36px)]'
                  : isTouchMode
                    ? 'w-9 h-9'
                    : 'w-8 h-8'
              }`}
              aria-label={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
              title={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
            >
              {isFullscreen ? (
                <Minimize2 className={isTouchLandscape ? 'w-[48%] h-[48%]' : 'w-4 h-4'} />
              ) : (
                <Maximize2 className={isTouchLandscape ? 'w-[48%] h-[48%]' : 'w-4 h-4'} />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleMute}
            className={`rounded-lg bg-black/50 hover:bg-black/70 border border-white/25 text-white flex items-center justify-center transition-colors cursor-pointer ${
              isTouchLandscape
                ? 'w-[clamp(28px,10.5dvh,36px)] h-[clamp(28px,10.5dvh,36px)]'
                : isTouchMode
                  ? 'w-9 h-9'
                  : 'w-8 h-8'
            }`}
            aria-label={saveData.muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          >
            {saveData.muted ? (
              <VolumeX className={isTouchLandscape ? 'w-[48%] h-[48%]' : 'w-4 h-4'} />
            ) : (
              <Volume2 className={isTouchLandscape ? 'w-[48%] h-[48%]' : 'w-4 h-4'} />
            )}
          </button>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className={`rounded-lg overflow-hidden active:scale-95 transition-transform cursor-pointer flex items-center justify-center ${
              isTouchLandscape
                ? 'w-[clamp(28px,11dvh,38px)] h-[clamp(28px,11dvh,38px)]'
                : isTouchMode
                  ? 'w-10 h-10'
                  : 'w-8 h-8 sm:w-9 sm:h-9'
            }`}
            aria-label={paused ? 'Tiếp tục' : 'Tạm dừng'}
            title={paused ? 'Tiếp tục [P]' : 'Tạm dừng [P]'}
          >
            {paused ? (
              <span className="w-full h-full bg-emerald-600 border-2 border-black rounded-lg flex items-center justify-center text-white">
                <Play className="w-4 h-4" />
              </span>
            ) : (
              <img
                src={GAME_ASSETS.btnPause}
                alt="Pause"
                className="w-full h-full object-contain pointer-events-none drop-shadow-[0_2px_3px_rgba(0,0,0,0.85)]"
              />
            )}
          </button>
        </div>

        {/* Active Buffs / Debuffs right below top-right */}
        {(hud.buffs.length > 0 || hud.priestCount > 0) && (
          <div
            className={`absolute z-10 flex flex-col items-end gap-0.5 pointer-events-none ${
              isTouchLandscape
                ? 'top-[clamp(36px,14dvh,48px)] right-2'
                : 'top-12 sm:top-14 right-2.5 sm:right-3.5 gap-1'
            }`}
          >
            {hud.buffs.map((b) => (
              <div
                key={b.type}
                className={`font-display font-black uppercase tracking-wide ${
                  isTouchLandscape ? 'text-[clamp(10px,3.8dvh,14px)] leading-tight' : 'text-xs sm:text-base'
                } ${b.isNegative ? 'text-rose-400' : 'text-emerald-300'}`}
                style={{ textShadow: '0 2px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000' }}
              >
                {b.label} ({b.remaining.toFixed(1)}s)
              </div>
            ))}
            {hud.priestCount > 0 && (
              <div className="flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-950/80 border border-emerald-400/70 text-[10px] font-bold text-emerald-200">
                <img src={GAME_ASSETS.iconInfoBang} alt="!" className="w-3 h-3 object-contain" />
                <span>{hud.priestCount} Thầy Tu hồi máu</span>
              </div>
            )}
          </div>
        )}

        {/* Brief Stage / Surge Banner (tucked beneath top-center kill counter on landscape mobile) */}
        {hud.bannerText && (
          <div
            className={`absolute left-1/2 -translate-x-1/2 pointer-events-none z-10 max-w-[60%] ${
              isTouchLandscape ? 'top-[clamp(24px,9.2dvh,36px)]' : 'top-2.5 sm:top-4'
            }`}
          >
            <div
              className={`px-2.5 py-0.5 rounded-full border font-display tracking-wide font-extrabold shadow-lg truncate ${
                isTouchLandscape ? 'text-[clamp(9px,3.3dvh,12px)]' : 'text-[10px] sm:text-xs py-1 px-3'
              } ${
                hud.bannerTone === 'danger'
                  ? 'bg-rose-950/90 border-rose-400 text-rose-200'
                  : 'bg-black/65 border-amber-400/75 text-amber-300'
              }`}
            >
              {hud.bannerText}
            </div>
          </div>
        )}

        {/* Kill Counter: top-center on landscape mobile (never covered by controls), bottom-center otherwise */}
        <div
          className={`absolute left-1/2 -translate-x-1/2 z-10 flex items-center gap-1 pointer-events-none ${
            isTouchLandscape ? 'top-1.5' : isTouchPortrait ? 'bottom-1.5' : 'bottom-20'
          }`}
        >
          <span
            className={`font-display font-black text-white tracking-wide tabular-nums leading-none ${
              isTouchLandscape ? 'text-[clamp(12px,5.2dvh,20px)]' : 'text-base sm:text-2xl'
            }`}
            style={{
              textShadow:
                '0 2px 0 #000, -1.5px -1.5px 0 #000, 1.5px -1.5px 0 #000, -1.5px 1.5px 0 #000, 1.5px 1.5px 0 #000',
            }}
          >
            {mode === 'ENDLESS' ? `WAVE ${hud.endlessWave} · ${hud.kills}` : `${hud.kills} / ${hud.totalEnemies}`}
          </span>
        </div>

        {/* Desktop Compact Skill & Keybind Bar (hides joystick and big touch buttons) */}
        {!isTouchMode && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1 pointer-events-none">
            {activeSwapBadge}
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-black/60 border border-white/15 backdrop-blur-xs shadow-lg">
              {skill1Def && (
                <div className="relative flex items-center gap-1.5 pr-2 border-r border-white/15">
                  <div
                    className={`relative w-8 h-8 rounded-lg flex items-center justify-center border ${
                      skill1Def.isSwap && hud.activeWeapon === skill1Def.swapTarget
                        ? 'border-amber-400 bg-amber-500/20'
                        : 'border-white/20 bg-slate-900/80'
                    }`}
                  >
                    <img
                      src={skill1Def.iconUrl}
                      alt=""
                      className="w-6 h-6 object-contain mix-blend-screen"
                    />
                    {hud.skill1Cd > 0 && (
                      <span className="absolute inset-0 rounded-lg bg-black/75 flex items-center justify-center font-mono-num text-[11px] font-black text-amber-300">
                        {hud.skill1Cd.toFixed(1)}
                      </span>
                    )}
                  </div>
                  <div className="leading-tight">
                    <div className="font-mono-num text-[11px] font-black text-amber-300">Q</div>
                    <div className="text-[10px] text-slate-300 max-w-[78px] truncate">{skill1Def.name}</div>
                  </div>
                </div>
              )}

              {skill2Def && (
                <div className="relative flex items-center gap-1.5 pr-2 border-r border-white/15">
                  <div
                    className={`relative w-8 h-8 rounded-lg flex items-center justify-center border ${
                      skill2Def.isSwap && hud.activeWeapon === skill2Def.swapTarget
                        ? 'border-sky-400 bg-sky-500/20'
                        : 'border-white/20 bg-slate-900/80'
                    }`}
                  >
                    <img
                      src={skill2Def.iconUrl}
                      alt=""
                      className="w-6 h-6 object-contain mix-blend-screen"
                    />
                    {hud.skill2Cd > 0 && (
                      <span className="absolute inset-0 rounded-lg bg-black/75 flex items-center justify-center font-mono-num text-[11px] font-black text-sky-300">
                        {hud.skill2Cd.toFixed(0)}
                      </span>
                    )}
                  </div>
                  <div className="leading-tight">
                    <div className="font-mono-num text-[11px] font-black text-sky-300">E</div>
                    <div className="text-[10px] text-slate-300 max-w-[78px] truncate">{skill2Def.name}</div>
                  </div>
                </div>
              )}

              <div className="relative flex items-center gap-1.5">
                <div className="relative w-8 h-8 rounded-lg flex items-center justify-center border border-white/20 bg-rose-950/60">
                  <img
                    src={GAME_ASSETS.iconDashSword}
                    alt=""
                    className="w-5 h-5 object-contain mix-blend-screen"
                  />
                  {hud.dodgeCd > 0 && (
                    <span className="absolute inset-0 rounded-lg bg-black/75 flex items-center justify-center font-mono-num text-[11px] font-black text-white">
                      {hud.dodgeCd.toFixed(1)}
                    </span>
                  )}
                </div>
                <div className="leading-tight">
                  <div className="font-mono-num text-[11px] font-black text-rose-300">K</div>
                  <div className="text-[10px] text-slate-300">Né đòn</div>
                </div>
              </div>
            </div>

            <div className="hidden sm:flex px-2.5 py-0.5 rounded bg-black/45 text-[10px] text-slate-200/80 whitespace-nowrap items-center gap-1.5">
              {gamepadConnected ? (
                <span className="inline-flex items-center gap-1.5">
                  <Gamepad2 className="w-3 h-3 text-emerald-400 shrink-0" />
                  <span>LS/D-Pad di chuyển · A/RT đánh · B/RB né · Y/LB kỹ năng 1 · LT kỹ năng 2 · Start tạm dừng</span>
                </span>
              ) : (
                <span>WASD/↑↓←→ di chuyển · J/Space đánh · K/Shift né · Q/E kỹ năng · Z/X/C đổi vũ khí · P tạm dừng</span>
              )}
            </div>
          </div>
        )}

        {/* Authentic READY / GO! Match Intro Overlay */}
        {hud.introPhase && !paused && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
            <div className="relative flex items-center justify-center">
              <img
                src={hud.introPhase === 'ready' ? GAME_ASSETS.maskDarkRadial : GAME_ASSETS.maskLightRadial}
                alt=""
                className={`absolute w-52 h-24 object-fill pointer-events-none ${
                  hud.introPhase === 'ready' ? 'opacity-55' : 'opacity-45 mix-blend-screen'
                }`}
              />
              <img
                src={hud.introPhase === 'ready' ? GAME_ASSETS.labelReady : GAME_ASSETS.labelGo}
                alt={hud.introPhase === 'ready' ? 'READY' : 'GO!'}
                className="relative h-12 sm:h-20 w-auto object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.9)] animate-pulse"
              />
            </div>
          </div>
        )}

        {/* Co-op Downed Overlay */}
        {hud.downed && !paused && (
          <div className="absolute inset-x-0 top-1/3 flex flex-col items-center justify-center pointer-events-none z-20 px-4">
            <div className="bg-rose-950/90 border-2 border-rose-400 rounded-xl px-5 py-3 text-center shadow-2xl max-w-xs w-full">
              <div className="font-display text-lg font-black text-rose-200 tracking-wide">
                BẠN ĐÃ GỤC NGÃ!
              </div>
              <div className="text-xs text-slate-200 mt-0.5">
                Chờ đồng đội đứng gần để hồi sinh...
              </div>
              <div className="mt-2 h-2 rounded-full bg-slate-900 overflow-hidden border border-rose-400/40">
                <div
                  className="h-full bg-emerald-400 transition-[width] duration-75"
                  style={{ width: `${Math.round(hud.reviveProgress * 100)}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Pause Overlay (fixed fullscreen on touch devices so it covers edge controls too) */}
        {paused && (
          <div
            className={`${
              isTouchMode ? 'fixed' : 'absolute'
            } inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-40`}
          >
            <div className="relative w-full max-w-[340px] aspect-[320/240] select-none">
              <img
                src={GAME_ASSETS.blueBoxFrame}
                alt="Tạm dừng"
                className="w-full h-full object-fill block rounded-2xl shadow-2xl"
              />
              <div className="absolute inset-0 p-6 flex flex-col items-center justify-between text-center">
                <div>
                  <h2 className="font-display text-2xl font-bold text-amber-300 tracking-wide drop-shadow">
                    TẠM DỪNG
                  </h2>
                  <p className="text-xs text-slate-200 mt-1.5 leading-snug">
                    Không thể vừa di chuyển vừa đánh — hãy canh nhịp ra đòn rồi né!
                  </p>
                </div>
                <div className="flex flex-col items-center gap-2.5 w-full pb-1">
                  <button
                    type="button"
                    onClick={() => {
                      sound.dodge();
                      setPaused(false);
                    }}
                    className="w-44 h-12 rounded-lg overflow-hidden active:scale-95 transition-transform cursor-pointer"
                    aria-label="Tiếp tục chiến đấu"
                  >
                    <img
                      src={GAME_ASSETS.btnResume}
                      alt="RESUME"
                      className="w-full h-full object-contain pointer-events-none"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.dodge();
                      handleRestart();
                    }}
                    className="w-44 h-12 rounded-lg overflow-hidden active:scale-95 transition-transform cursor-pointer"
                    aria-label="Bỏ cuộc về sảnh"
                  >
                    <img
                      src={GAME_ASSETS.btnGiveUp}
                      alt="GIVE UP"
                      className="w-full h-full object-contain pointer-events-none"
                    />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Landscape Touch Edge Controls (outside 16:9 canvas so hands use side margins and scale by viewport height) */}
      {isTouchLandscape && (
        <div className="pointer-events-none absolute inset-0 z-20">
          <div
            className="pointer-events-auto absolute opacity-70 active:opacity-95 transition-opacity duration-100"
            style={{
              left: 'max(10px, env(safe-area-inset-left, 0px))',
              bottom: 'max(8px, env(safe-area-inset-bottom, 0px))',
            }}
          >
            {renderJoystick(
              'w-[clamp(74px,32dvh,124px)] h-[clamp(74px,32dvh,124px)]',
              'w-[46%] h-[46%]'
            )}
          </div>

          <div
            className="pointer-events-auto absolute flex flex-col items-end gap-[clamp(6px,2dvh,10px)]"
            style={{
              right: 'max(10px, env(safe-area-inset-right, 0px))',
              bottom: 'max(8px, env(safe-area-inset-bottom, 0px))',
            }}
          >
            {activeSwapBadge}
            {(skill1Def || skill2Def) && (
              <div className="flex items-center gap-[clamp(6px,2dvh,10px)] pr-1">
                {renderSkill2Btn(
                  'w-[clamp(42px,16.5dvh,56px)] h-[clamp(42px,16.5dvh,56px)] opacity-75 active:opacity-100 transition-opacity',
                  'w-[54%] h-[54%]'
                )}
                {renderSkill1Btn(
                  'w-[clamp(42px,17.5dvh,60px)] h-[clamp(42px,17.5dvh,60px)] opacity-75 active:opacity-100 transition-opacity',
                  'w-[54%] h-[54%]'
                )}
              </div>
            )}
            <div className="flex items-end gap-[clamp(6px,2dvh,10px)]">
              {renderDodgeBtn(
                'w-[clamp(42px,17dvh,58px)] h-[clamp(42px,17dvh,58px)] opacity-75 active:opacity-100 transition-opacity',
                'w-[52%] h-[52%]'
              )}
              {renderAttackBtn(
                'w-[clamp(56px,24dvh,86px)] h-[clamp(56px,24dvh,86px)] opacity-80 active:opacity-100 transition-opacity'
              )}
            </div>
          </div>
        </div>
      )}

      {/* Dedicated Portrait Touch Thumb-Deck (separate from the 16:9 arena so hands never cover gameplay) */}
      {isTouchPortrait && (
        <div className="flex-1 min-h-0 w-full bg-gradient-to-b from-[#0b1019] via-[#0d1421] to-[#070a10] flex flex-col items-center justify-between px-3 py-3 sm:px-6 sm:py-5 touch-none">
          <div className="w-full max-w-[540px] flex items-center justify-between gap-2 min-h-[24px]">
            <span className="text-[11px] font-medium text-slate-400">
              {mode === 'TOURNAMENT' ? `Màn ${stage}` : `Wave ${hud.endlessWave}`} · Hạ {hud.kills}
              {mode === 'TOURNAMENT' ? `/${hud.totalEnemies}` : ''}
            </span>
            {activeSwapBadge}
          </div>

          <div className="w-full max-w-[540px] flex-1 flex items-center justify-between gap-3 py-2">
            <div className="flex items-center justify-center pl-1">
              {renderJoystick('w-32 h-32 min-[400px]:w-36 min-[400px]:h-36', 'w-14 h-14 min-[400px]:w-16 min-[400px]:h-16')}
            </div>

            <div className="flex flex-col items-end justify-center gap-3 pr-1">
              {(skill1Def || skill2Def) && (
                <div className="flex items-center gap-3">
                  {renderSkill2Btn('w-14 h-14 min-[400px]:w-[60px] min-[400px]:h-[60px]', 'w-7 h-7 min-[400px]:w-8 min-[400px]:h-8')}
                  {renderSkill1Btn('w-15 h-15 min-[400px]:w-[68px] min-[400px]:h-[68px]', 'w-8 h-8 min-[400px]:w-9 min-[400px]:h-9')}
                </div>
              )}
              <div className="flex items-end gap-3">
                {renderDodgeBtn('w-14 h-14 min-[400px]:w-16 min-[400px]:h-16', 'w-7 h-7 min-[400px]:w-8 min-[400px]:h-8')}
                {renderAttackBtn('w-[76px] h-[76px] min-[400px]:w-[86px] min-[400px]:h-[86px]')}
              </div>
            </div>
          </div>

          <div className="text-[10px] text-slate-500 text-center">
            Xoay ngang điện thoại để mở rộng toàn màn hình
          </div>
        </div>
      )}
    </div>
  );
}
