import { CANVAS_HEIGHT, CANVAS_WIDTH, FLOOR_MIN_Y, NpcSpriteKey } from './constants';
import { ArenaRenderState, CorpseEffect, EnemyEntity, WeaponSlashStyle } from './engineTypes';
import { getEquippedHelmetDef } from './helmets';
import { ArsenalHelmetDef, ArsenalWeaponDef, CostumeDef } from './types';
import {
  ENEMY_ARSENAL_HELMETS,
  ENEMY_ARSENAL_WEAPONS,
  getEquippedWeaponDef,
  getSwapWeaponDef,
  resolveEnemyArsenalGear,
} from './weapons';

function drawEllipseShadow(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, alpha = 0.36) {
  ctx.save();
  ctx.fillStyle = `rgba(10, 12, 16, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGroundShadow(
  ctx: CanvasRenderingContext2D,
  shadowImg: HTMLImageElement | undefined,
  x: number,
  y: number,
  rx: number,
  ry: number,
  alpha = 0.42
) {
  if (shadowImg && shadowImg.complete && shadowImg.naturalWidth > 0) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(shadowImg, x - rx * 1.15, y - ry * 0.9, rx * 2.3, ry * 1.85);
    ctx.restore();
  } else {
    drawEllipseShadow(ctx, x, y, rx, ry, alpha);
  }
}

function drawNpcSprite(
  ctx: CanvasRenderingContext2D,
  npcSprites: Partial<Record<NpcSpriteKey, HTMLImageElement>> | undefined,
  key: NpcSpriteKey,
  x: number,
  y: number,
  facing: 1 | -1,
  scale: number,
  targetHeight = 64,
  alpha = 1,
  offsetY = 0
): boolean {
  const img = npcSprites?.[key];
  if (!img || !img.complete || img.naturalWidth === 0 || img.naturalHeight === 0) return false;
  const drawScale = (targetHeight / img.naturalHeight) * scale;
  const w = img.naturalWidth * drawScale;
  const h = img.naturalHeight * drawScale;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y + offsetY);
  // Original npc_* rooster sprites face LEFT; flip horizontally when facing === 1
  ctx.scale(-facing, 1);
  ctx.drawImage(img, -w / 2, -h, w, h);
  ctx.restore();
  return true;
}

function getSmokeKey(progress: number): NpcSpriteKey {
  if (progress < 0.2) return 'smoke1';
  if (progress < 0.4) return 'smoke2';
  if (progress < 0.6) return 'smoke3';
  if (progress < 0.8) return 'smoke4';
  return 'smoke5';
}

function drawGreenGroundAura(
  ctx: CanvasRenderingContext2D,
  npcSprites: Partial<Record<NpcSpriteKey, HTMLImageElement>> | undefined,
  x: number,
  y: number,
  scale: number,
  time: number,
  alpha = 0.92
) {
  const frameIdx = Math.floor(time * 9) % 3;
  const key: NpcSpriteKey =
    frameIdx === 0 ? 'auraGreen1' : frameIdx === 1 ? 'auraGreen2' : 'auraGreen3';
  const img = npcSprites?.[key];
  if (img && img.complete && img.naturalWidth > 0) {
    const w = 82 * scale;
    const h = 23 * scale;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, x - w / 2, y - h * 0.52, w, h);
    ctx.restore();
  } else {
    ctx.save();
    ctx.strokeStyle = `rgba(34, 197, 94, ${alpha})`;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(x, y, 28 * scale, 10 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawRedGroundAura(
  ctx: CanvasRenderingContext2D,
  npcSprites: Partial<Record<NpcSpriteKey, HTMLImageElement>> | undefined,
  x: number,
  y: number,
  scale: number,
  time: number,
  alpha = 0.88
) {
  const frameIdx = Math.floor(time * 10) % 3;
  const key: NpcSpriteKey =
    frameIdx === 0 ? 'auraRed1' : frameIdx === 1 ? 'auraRed2' : 'auraRed3';
  const img = npcSprites?.[key];
  if (img && img.complete && img.naturalWidth > 0) {
    const w = 78 * scale;
    const h = 22 * scale;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, x - w / 2, y - h * 0.5, w, h);
    ctx.restore();
  } else {
    ctx.save();
    ctx.strokeStyle = `rgba(239, 68, 68, ${alpha})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y, 26 * scale, 10 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function getPlayerWeaponActionSprite(options: {
  weaponType: 'sword' | 'katana' | 'spear' | 'greatsword' | 'twinblade';
  walkPhase: number;
  attackProgress: number;
  isSpinning?: boolean;
  isMoving?: boolean;
  isBlueStrike?: boolean;
  isDodge?: boolean;
  time: number;
}): {
  key: NpcSpriteKey;
  targetH: number;
  handX: number;
  handY: number;
  lungeX: number;
  swingOverrideAngle?: number;
  behindBody?: boolean;
  hideWeapon?: boolean;
} {
  if (options.isSpinning) {
    const spinFrames: NpcSpriteKey[] = ['curlSpin', 'curlFlip', 'tumbleSpin1'];
    const idx = Math.floor(options.time * 18) % spinFrames.length;
    return { key: spinFrames[idx], targetH: 58, handX: 4, handY: -22, lungeX: 0 };
  }

  const p = options.attackProgress;
  if (p > 0) {
    // 1. SPEAR: coiled back at chest -> violent horizontal lunge thrust -> crisp retraction
    if (options.weaponType === 'spear') {
      if (p < 0.22) {
        const pullT = p / 0.22;
        return {
          key: pullT < 0.45 ? 'heroStep2' : 'heroChargeGrip',
          targetH: 62,
          handX: 18 - pullT * 12,
          handY: -18 + pullT * 2,
          lungeX: -5 * pullT,
          swingOverrideAngle: -0.05,
        };
      }
      if (p < 0.58) {
        const thrustT = Math.sin(((p - 0.22) / 0.36) * Math.PI);
        return {
          key: p < 0.4 ? 'heroLungeThrust' : 'heroLungeThrustAlt',
          targetH: 62,
          handX: 12 + thrustT * 16,
          handY: -13 - thrustT * 2,
          lungeX: 13 * thrustT,
          swingOverrideAngle: 0.0,
        };
      }
      if (p < 0.8) {
        const retT = (p - 0.58) / 0.22;
        return {
          key: 'divePeck3',
          targetH: 62,
          handX: 18 - retT * 4,
          handY: -13 - retT * 4,
          lungeX: 6 * (1 - retT * 0.5),
          swingOverrideAngle: 0.02,
        };
      }
      const recT = (p - 0.8) / 0.2;
      return {
        key: 'heroChargeGrip',
        targetH: 62,
        handX: 18 + recT * 3,
        handY: -17 - recT * 1,
        lungeX: 2 * (1 - recT),
        swingOverrideAngle: -0.08 * recT,
      };
    }

    // 2. GREATSWORD / AXE / HAMMER: hilt clamped to raised back wing (-23,-47 -> -25,-41) -> plunging cleave -> ground slam fist (+26,-11)
    if (options.weaponType === 'greatsword') {
      if (p < 0.18) {
        const wt = p / 0.18;
        return {
          key: 'swingRaise1',
          targetH: 65,
          handX: -20 - wt * 4,
          handY: -43 - wt * 4,
          lungeX: -4 * wt,
          swingOverrideAngle: -1.95 - wt * 0.32,
        };
      }
      if (p < 0.32) {
        const wt = (p - 0.18) / 0.14;
        return {
          key: 'swingRaise2',
          targetH: 65,
          handX: -24 - wt * 1,
          handY: -45 + wt * 4,
          lungeX: -5,
          swingOverrideAngle: -2.27 - wt * 0.15,
        };
      }
      if (p < 0.56) {
        const ct = (p - 0.32) / 0.24;
        return {
          key: ct < 0.42 ? 'heroLungeThrust' : 'divePeck1',
          targetH: 63,
          handX: -14 + ct * 30,
          handY: -36 + ct * 25,
          lungeX: 2 + ct * 10,
          swingOverrideAngle: -2.2 + ct * 2.48,
        };
      }
      if (p < 0.8) {
        const st = (p - 0.56) / 0.24;
        return {
          key: st < 0.45 ? 'divePeck2' : 'heroGroundSlam',
          targetH: 60,
          handX: 14 + st * 14,
          handY: -12 + st * 1,
          lungeX: 12 * (1 - st * 0.35),
          swingOverrideAngle: 0.28 + st * 0.18,
        };
      }
      const rt = (p - 0.8) / 0.2;
      return {
        key: rt < 0.5 ? 'heroRaiseShout' : 'heroPowerStance',
        targetH: 63,
        handX: 20 - rt * 3,
        handY: -16 - rt * 2,
        lungeX: 4 * (1 - rt),
        swingOverrideAngle: 0.42 - rt * 1.15,
      };
    }

    // 3. THROWING BLADE (ĐAO NÉM ĐƠN): windup pull back -> whip forward release -> empty-hand follow-through -> ready next blade
    if (options.weaponType === 'twinblade') {
      if (p < 0.28) {
        const wt = p / 0.28;
        return {
          key: 'swingRaise1',
          targetH: 63,
          handX: -20 - wt * 5,
          handY: -39 - wt * 4,
          lungeX: -4 * wt,
          swingOverrideAngle: -2.42 - wt * 0.35,
        };
      }
      if (p < 0.36) {
        const rt = (p - 0.28) / 0.08;
        return {
          key: 'heroLungeThrust',
          targetH: 63,
          handX: -8 + rt * 32,
          handY: -33 + rt * 11,
          lungeX: 11 * rt,
          swingOverrideAngle: -0.75 + rt * 0.78,
        };
      }
      if (p < 0.62) {
        const ft = (p - 0.36) / 0.26;
        return {
          key: ft < 0.55 ? 'heroLungeThrust' : 'divePeck1',
          targetH: 62,
          handX: 25 - ft * 6,
          handY: -22 + ft * 6,
          lungeX: 10 * (1 - ft * 0.55),
          hideWeapon: true,
        };
      }
      if (p < 0.82) {
        return {
          key: 'heroChargeGrip',
          targetH: 62,
          handX: 20,
          handY: -18,
          lungeX: 3,
          hideWeapon: true,
        };
      }
      const nt = (p - 0.82) / 0.18;
      return {
        key: 'heroChargeGrip',
        targetH: 62,
        handX: 20 + nt * 1,
        handY: -18,
        lungeX: 2 * (1 - nt),
        swingOverrideAngle: -0.4 + nt * 0.22,
      };
    }

    // 4. DEFAULT SWORD / KATANA: authentic raised-wing overhead chop (-24,-46 -> +16,-12)
    if (p < 0.18) {
      const wt = p / 0.18;
      return {
        key: 'swingRaise1',
        targetH: 65,
        handX: -19 - wt * 4,
        handY: -42 - wt * 5,
        lungeX: -3 * wt,
        swingOverrideAngle: -1.92 - wt * 0.3,
      };
    }
    if (p < 0.3) {
      const wt = (p - 0.18) / 0.12;
      return {
        key: 'swingRaise2',
        targetH: 65,
        handX: -23 - wt * 2,
        handY: -45 + wt * 4,
        lungeX: -4,
        swingOverrideAngle: -2.22 - wt * 0.18,
      };
    }
    if (p < 0.58) {
      const st = (p - 0.3) / 0.28;
      return {
        key: st < 0.44 ? 'heroLungeThrust' : 'divePeck1',
        targetH: 63,
        handX: -12 + st * 27,
        handY: -36 + st * 24,
        lungeX: 10 * Math.sin(st * Math.PI),
        swingOverrideAngle: -2.18 + st * 2.42,
      };
    }
    if (p < 0.8) {
      const ft = (p - 0.58) / 0.22;
      return {
        key: 'divePeck2',
        targetH: 62,
        handX: 15 + ft * 4,
        handY: -12,
        lungeX: 6 * (1 - ft * 0.5),
        swingOverrideAngle: 0.24 + ft * 0.18,
      };
    }
    const rt = (p - 0.8) / 0.2;
    return {
      key: options.isBlueStrike && rt < 0.6 ? 'heroRaiseShout' : 'heroChargeGrip',
      targetH: 62,
      handX: 20 + rt * 1,
      handY: -14 - rt * 4,
      lungeX: 2 * (1 - rt),
      swingOverrideAngle: 0.36 - rt * 0.66,
    };
  }

  // Moving with weapon gripped tightly at the actual fist of each pose
  if (options.isMoving) {
    const bob = Math.sin(options.walkPhase) * 1.4;
    if (options.weaponType === 'spear' || options.weaponType === 'greatsword') {
      const heavySteps: NpcSpriteKey[] = ['heroChargeGrip', 'walk2', 'walk4'];
      const idx = Math.floor(options.walkPhase * 1.15) % heavySteps.length;
      const key = heavySteps[idx];
      const hx = key === 'heroChargeGrip' ? 21 : 17;
      const hy = key === 'heroChargeGrip' ? -20 : -18;
      return {
        key,
        targetH: 62,
        handX: hx,
        handY: hy + bob,
        lungeX: 0,
        behindBody: true,
        swingOverrideAngle:
          options.weaponType === 'spear'
            ? -0.05 + Math.sin(options.walkPhase) * 0.04
            : -0.68 + Math.sin(options.walkPhase) * 0.08,
      };
    }
    const moveFrames: NpcSpriteKey[] = ['heroChargeGrip', 'walk2', 'walk4', 'heroPowerStance'];
    const idx = Math.floor(options.walkPhase * 1.15) % moveFrames.length;
    const key = moveFrames[idx];
    const hx = key === 'heroChargeGrip' ? 21 : key === 'heroPowerStance' ? 19 : 17;
    const hy = key === 'heroChargeGrip' ? -20 : key === 'heroPowerStance' ? -17 : -18;
    return {
      key,
      targetH: 62,
      handX: hx,
      handY: hy + bob,
      lungeX: 0,
      behindBody: true,
      swingOverrideAngle:
        options.weaponType === 'twinblade'
          ? -0.32 + Math.sin(options.walkPhase * 1.5) * 0.1
          : -0.22 + Math.sin(options.walkPhase) * 0.06,
    };
  }

  // Hero Idle Stances (hilt tucked inside the real drawn fist of each pose)
  const blinkWindow = (options.time + 0.37) % 3.1;
  if (blinkWindow < 0.14) {
    return {
      key: 'hurtStomach',
      targetH: 62,
      handX: 17,
      handY: -18,
      lungeX: 0,
      behindBody: true,
      swingOverrideAngle: -0.22,
    };
  }
  const stanceSlot = Math.floor(options.time * 1.4) % 2;
  const idleKey: NpcSpriteKey = stanceSlot === 0 ? 'heroPowerStance' : 'idle';
  const breathe = Math.sin(options.time * 3.8) * 1.0;
  return {
    key: idleKey,
    targetH: 62,
    handX: 19,
    handY: -16.5 + breathe,
    lungeX: 0,
    behindBody: true,
    swingOverrideAngle:
      options.weaponType === 'spear'
        ? -0.08
        : options.weaponType === 'greatsword'
        ? -0.68
        : options.weaponType === 'twinblade'
        ? -0.28
        : -0.2,
  };
}

function getRoosterActionSprite(options: {
  walkPhase: number;
  attackProgress: number;
  isSpinning?: boolean;
  isMoving?: boolean;
  hpRatio?: number;
  time: number;
  seed?: number;
  isEnraged?: boolean;
  isHeavyAttack?: boolean;
}): { key: NpcSpriteKey; targetH: number } {
  if (options.isSpinning) {
    const spinFrames: NpcSpriteKey[] = ['curlSpin', 'curlFlip', 'tumbleSpin1'];
    const idx = Math.floor(options.time * 18) % spinFrames.length;
    return { key: spinFrames[idx], targetH: 58 };
  }
  if (options.attackProgress > 0) {
    const p = options.attackProgress;
    if (p < 0.16) return { key: options.isEnraged ? 'enragedRoar' : 'flexBite', targetH: 64 };
    if (p < 0.28) return { key: 'swingRaise1', targetH: 66 };
    if (p < 0.39) return { key: 'swingRaise2', targetH: 66 };
    if (p < 0.52) return { key: 'divePeck1', targetH: 64 };
    if (p < 0.65) return { key: 'divePeck2', targetH: 64 };
    if (p < 0.78) return { key: 'divePeck3', targetH: 64 };
    return { key: options.isEnraged || options.isHeavyAttack ? 'fierceShout' : 'stepShout', targetH: 64 };
  }
  if ((options.hpRatio ?? 1) < 0.34 && options.isMoving) {
    const hIdx = Math.floor(options.walkPhase * 1.4) % 3;
    const hunchKey: NpcSpriteKey = hIdx === 0 ? 'hunch1' : hIdx === 1 ? 'hunch2' : 'hunch3';
    return { key: hunchKey, targetH: 56 };
  }
  if (options.isMoving) {
    const walkFrames: NpcSpriteKey[] = ['walk1', 'walk2', 'walk3', 'hurtStomach', 'walk4', 'walk5'];
    const idx = Math.floor(options.walkPhase * 1.15) % walkFrames.length;
    return { key: walkFrames[idx], targetH: 62 };
  }
  // Idle with subtle periodic blink & ready/grit stances
  const blinkWindow = (options.time + (options.seed ?? 0) * 0.37) % 2.8;
  if (blinkWindow < 0.14) return { key: 'hurtStomach', targetH: 62 };
  if (options.isEnraged && blinkWindow > 2.35) return { key: 'enragedRoar', targetH: 64 };
  const idleSlot = Math.floor((options.time + (options.seed ?? 0)) * 2.2) % 4;
  const idleKey: NpcSpriteKey =
    idleSlot === 0 ? 'idle' : idleSlot === 1 ? 'readyBrace' : idleSlot === 2 ? 'gritStance' : 'wingReach';
  return { key: idleKey, targetH: 62 };
}

function drawNpcSpriteWithFlash(
  ctx: CanvasRenderingContext2D,
  npcSprites: Partial<Record<NpcSpriteKey, HTMLImageElement>> | undefined,
  key: NpcSpriteKey,
  x: number,
  y: number,
  facing: 1 | -1,
  scale: number,
  targetHeight: number,
  hitFlash: boolean,
  alpha = 1,
  offsetY = 0
): boolean {
  if (!hitFlash) {
    return drawNpcSprite(ctx, npcSprites, key, x, y, facing, scale, targetHeight, alpha, offsetY);
  }
  ctx.save();
  ctx.filter = 'brightness(2.2) contrast(1.15)';
  const ok = drawNpcSprite(ctx, npcSprites, key, x, y, facing, scale, targetHeight, alpha, offsetY);
  ctx.restore();
  return ok;
}

function drawElectricArcs(
  ctx: CanvasRenderingContext2D,
  npcSprites: Partial<Record<NpcSpriteKey, HTMLImageElement>> | undefined,
  x: number,
  y: number,
  scale: number,
  time: number,
  alpha = 0.95
) {
  const keys: NpcSpriteKey[] = [
    'electricArc1',
    'electricArc2',
    'electricArc3',
    'electricArc4',
    'electricArc5',
    'electricArc6',
    'electricArc7',
  ];
  const idx = Math.floor(time * 24) % keys.length;
  const img = npcSprites?.[keys[idx]];
  if (!img || !img.complete || img.naturalWidth === 0 || img.naturalHeight === 0) return;
  const targetH = 38 * scale;
  const w = img.naturalWidth * (targetH / img.naturalHeight);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, x - w / 2, y - 48 * scale, w, targetH);
  ctx.restore();
}

function drawHealingHalo(
  ctx: CanvasRenderingContext2D,
  npcSprites: Partial<Record<NpcSpriteKey, HTMLImageElement>> | undefined,
  x: number,
  y: number,
  scale: number,
  time: number,
  alpha = 0.9
) {
  const keys: NpcSpriteKey[] = ['healHalo1', 'healHalo2', 'healHalo3'];
  const idx = Math.floor(time * 10) % keys.length;
  const img = npcSprites?.[keys[idx]];
  if (!img || !img.complete || img.naturalWidth === 0 || img.naturalHeight === 0) return;
  const targetH = 44 * scale;
  const w = img.naturalWidth * (targetH / img.naturalHeight);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, x - w / 2, y - targetH - 4 * scale, w, targetH);
  ctx.restore();
}

function drawFlameAura(
  ctx: CanvasRenderingContext2D,
  npcSprites: Partial<Record<NpcSpriteKey, HTMLImageElement>> | undefined,
  x: number,
  y: number,
  scale: number,
  time: number,
  alpha = 0.92
) {
  const ringImg = npcSprites?.fireRingBase;
  if (ringImg && ringImg.complete && ringImg.naturalWidth > 0) {
    const rw = 62 * scale;
    const rh = 24 * scale;
    ctx.save();
    ctx.globalAlpha = alpha * 0.85;
    ctx.drawImage(ringImg, x - rw / 2, y - rh * 0.7, rw, rh);
    ctx.restore();
  }
  const fKeys: NpcSpriteKey[] = ['fireFlame1', 'fireFlame2', 'fireFlame3', 'fireFlame4', 'fireFlame5'];
  const fImg = npcSprites?.[fKeys[Math.floor(time * 14) % fKeys.length]];
  if (fImg && fImg.complete && fImg.naturalWidth > 0 && fImg.naturalHeight > 0) {
    const targetH = 54 * scale;
    const w = fImg.naturalWidth * (targetH / fImg.naturalHeight);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(fImg, x - w / 2, y - targetH * 0.92, w, targetH);
    ctx.restore();
  }
}

interface RoosterPoseAnchors {
  headX: number;
  headY: number;
  headRot: number;
  torsoX: number;
  torsoY: number;
  torsoRot: number;
  wingX: number;
  wingY: number;
  hideHelmet?: boolean;
}

// Per-pose anchor coordinates measured directly from each PNG's comb/beak/skull
// in drawNpcSprite local space (targetH = 62, origin bottom-center, left-facing).
// Helmet is bottom-aligned at (headX, headY) and rotated by headRot.
function getRoosterPoseAnchors(poseKey: NpcSpriteKey): RoosterPoseAnchors {
  switch (poseKey) {
    // --- Idle & combat-ready stances (left-facing: -X = forward) ---
    case 'idle':
      return { headX: -4.2, headY: -40.0, headRot: 0.0, torsoX: 1, torsoY: -12, torsoRot: 0, wingX: -19, wingY: -16.5 };
    case 'readyBrace':
      return { headX: -3.6, headY: -40.3, headRot: 0.0, torsoX: 1, torsoY: -12, torsoRot: 0, wingX: -19, wingY: -16.5 };
    case 'gritStance':
      return { headX: -5.3, headY: -39.6, headRot: -0.07, torsoX: 1, torsoY: -12, torsoRot: -0.03, wingX: -19, wingY: -16.5 };
    case 'hurtStomach':
      return { headX: -4.9, headY: -38.9, headRot: -0.04, torsoX: 1, torsoY: -12, torsoRot: -0.02, wingX: -17, wingY: -18 };
    case 'heroBeltStance':
      return { headX: -4.2, headY: -37.9, headRot: 0.08, torsoX: 1, torsoY: -12, torsoRot: 0.03, wingX: -18, wingY: -17 };
    case 'heroPowerStance':
      return { headX: -4.3, headY: -40.0, headRot: 0.01, torsoX: 1, torsoY: -12, torsoRot: 0, wingX: -19, wingY: -16.5 };
    case 'heroFierceReady':
      return { headX: -4.8, headY: -39.5, headRot: -0.09, torsoX: 1, torsoY: -12, torsoRot: -0.03, wingX: -17, wingY: -18 };

    // --- Walk & charge steps (each frame leans differently!) ---
    case 'walk1':
      return { headX: -4.9, headY: -39.6, headRot: -0.08, torsoX: 1, torsoY: -12, torsoRot: -0.03, wingX: -17, wingY: -18 };
    case 'walk2':
      return { headX: -4.7, headY: -40.5, headRot: -0.05, torsoX: 1, torsoY: -12, torsoRot: -0.02, wingX: -17, wingY: -18 };
    case 'walk3':
      return { headX: -4.8, headY: -39.6, headRot: -0.03, torsoX: 1, torsoY: -12, torsoRot: -0.01, wingX: -17, wingY: -18 };
    case 'walk4':
      return { headX: -3.3, headY: -40.3, headRot: -0.05, torsoX: 1, torsoY: -12, torsoRot: -0.02, wingX: -17, wingY: -18 };
    case 'walk5':
      return { headX: -3.5, headY: -39.4, headRot: -0.03, torsoX: 1, torsoY: -12, torsoRot: -0.01, wingX: -17, wingY: -18 };
    case 'heroChargeGrip':
      return { headX: -5.9, headY: -40.0, headRot: -0.08, torsoX: 1, torsoY: -12, torsoRot: -0.04, wingX: -21, wingY: -20 };
    case 'heroStep1':
      return { headX: 1.5, headY: -39.2, headRot: 0.22, torsoX: 1, torsoY: -12, torsoRot: 0.06, wingX: -15, wingY: -22 };
    case 'heroStep2':
      return { headX: 7.4, headY: -38.0, headRot: 0.34, torsoX: 2, torsoY: -12, torsoRot: 0.1, wingX: -16, wingY: -24 };
    case 'heroStep3':
      return { headX: 8.6, headY: -38.4, headRot: 0.52, torsoX: 2, torsoY: -12, torsoRot: 0.14, wingX: -16, wingY: -24 };
    case 'heroMarchPunch':
      return { headX: 4.0, headY: -38.7, headRot: 0.36, torsoX: 2, torsoY: -12, torsoRot: 0.1, wingX: -15, wingY: -22 };

    // --- Overhead windups & swings ---
    case 'swingRaise1':
      return { headX: -0.9, headY: -39.3, headRot: 0.19, torsoX: 2, torsoY: -13, torsoRot: 0.08, wingX: 21, wingY: -43 };
    case 'swingRaise2':
      return { headX: -0.2, headY: -38.7, headRot: 0.34, torsoX: 2, torsoY: -13, torsoRot: 0.12, wingX: 23, wingY: -43 };
    case 'heroWindup1':
      return { headX: 8.2, headY: -39.6, headRot: 1.05, torsoX: 3, torsoY: -13, torsoRot: 0.24, wingX: 4, wingY: -26 };
    case 'heroWindup2':
      return { headX: 9.4, headY: -37.8, headRot: 1.1, torsoX: 3, torsoY: -13, torsoRot: 0.26, wingX: 4, wingY: -26 };

    // --- Forward lunges, dives & ground slam ---
    case 'heroLungeThrust':
      return { headX: -17.0, headY: -26.9, headRot: -0.82, torsoX: -4, torsoY: -11, torsoRot: -0.28, wingX: -15, wingY: -12 };
    case 'heroLungeThrustAlt':
      return { headX: -24.4, headY: -39.6, headRot: -0.76, torsoX: -4, torsoY: -11, torsoRot: -0.26, wingX: -15, wingY: -12 };
    case 'divePeck1':
      return { headX: -15.5, headY: -35.8, headRot: -0.96, torsoX: -4, torsoY: -11, torsoRot: -0.3, wingX: -15, wingY: -12 };
    case 'divePeck2':
      return { headX: -19.6, headY: -44.0, headRot: -0.94, torsoX: -4, torsoY: -11, torsoRot: -0.3, wingX: -16, wingY: -12 };
    case 'divePeck3':
      return { headX: -21.5, headY: -43.5, headRot: -0.98, torsoX: -4, torsoY: -11, torsoRot: -0.32, wingX: -16, wingY: -12 };
    case 'heroGroundSlam':
      return { headX: -22.1, headY: -37.0, headRot: -0.63, torsoX: -4, torsoY: -10, torsoRot: -0.24, wingX: -24, wingY: -11 };

    // --- Low-HP hunched walk ---
    case 'hunch1':
      return { headX: -20.6, headY: -42.9, headRot: -0.88, torsoX: -2, torsoY: -10, torsoRot: -0.24, wingX: -17, wingY: -16 };
    case 'hunch2':
      return { headX: -17.8, headY: -43.4, headRot: -0.86, torsoX: -2, torsoY: -10, torsoRot: -0.24, wingX: -17, wingY: -16 };
    case 'hunch3':
      return { headX: -19.2, headY: -43.4, headRot: -0.85, torsoX: -2, torsoY: -10, torsoRot: -0.24, wingX: -17, wingY: -16 };

    // --- Shouts, taunts, flex & hurt ---
    case 'flexBite':
      return { headX: -5.6, headY: -39.8, headRot: -0.08, torsoX: 1, torsoY: -12, torsoRot: -0.02, wingX: -17, wingY: -20 };
    case 'enragedRoar':
      return { headX: -2.0, headY: -39.6, headRot: 0.08, torsoX: 2, torsoY: -13, torsoRot: 0.06, wingX: -17, wingY: -20 };
    case 'fierceShout':
      return { headX: -3.2, headY: -39.6, headRot: 0.16, torsoX: 1, torsoY: -12, torsoRot: 0.05, wingX: -17, wingY: -20 };
    case 'stepShout':
      return { headX: -3.3, headY: -39.4, headRot: -0.02, torsoX: 0, torsoY: -12, torsoRot: 0.02, wingX: -17, wingY: -20 };
    case 'battleCry':
      return { headX: 1.8, headY: -39.8, headRot: 0.05, torsoX: 1, torsoY: -12, torsoRot: 0.03, wingX: -17, wingY: -20 };
    case 'heroRaiseShout':
      return { headX: 2.5, headY: -38.6, headRot: 0.34, torsoX: 2, torsoY: -12, torsoRot: 0.1, wingX: -15, wingY: -22 };
    case 'wingReach':
      return { headX: -0.2, headY: -40.2, headRot: 0.02, torsoX: 1, torsoY: -12, torsoRot: 0.02, wingX: -16, wingY: -20 };
    case 'reelBack':
      return { headX: 5.4, headY: -38.6, headRot: 0.42, torsoX: 3, torsoY: -11, torsoRot: 0.18, wingX: -14, wingY: -20 };
    case 'sitDizzy':
      return { headX: -3.6, headY: -39.8, headRot: -0.14, torsoX: 1, torsoY: -12, torsoRot: -0.04, wingX: -16, wingY: -17 };

    // --- Spinning / flat / occluded-head poses: hide helmet so it never floats detached ---
    case 'curlSpin':
    case 'curlFlip':
    case 'tumbleSpin1':
    case 'roarSky':
    case 'staggerBack':
    case 'flatOpen':
    case 'flatBlink':
    case 'shock1':
    case 'shock2':
      return { headX: 0, headY: -36, headRot: 0, torsoX: 0, torsoY: -12, torsoRot: 0, wingX: -9, wingY: -20, hideHelmet: true };

    default:
      return { headX: -4.2, headY: -40.0, headRot: 0, torsoX: 1, torsoY: -12, torsoRot: 0, wingX: -9, wingY: -20 };
  }
}

function drawGearPiece(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | undefined,
  anchorX: number,
  anchorY: number,
  targetH: number,
  align: 'center' | 'bottom' = 'bottom',
  rotation = 0,
  offsetX = 0,
  offsetY = 0,
  rotOffset = 0,
  flipX = false
): boolean {
  if (!img || !img.complete || img.naturalWidth === 0 || img.naturalHeight === 0) return false;
  const s = targetH / img.naturalHeight;
  const w = img.naturalWidth * s;
  const h = img.naturalHeight * s;
  ctx.save();
  ctx.translate(anchorX, anchorY);
  if (rotation !== 0) ctx.rotate(rotation);
  if (offsetX !== 0 || offsetY !== 0) ctx.translate(offsetX, offsetY);
  if (rotOffset !== 0) ctx.rotate(rotOffset);
  if (flipX) ctx.scale(-1, 1);
  const y = align === 'center' ? -h / 2 : -h;
  ctx.drawImage(img, -w / 2, y, w, h);
  ctx.restore();
  return true;
}

const COSTUME_HELMET_MAP: Record<string, string> = {
  warrior: 'helmWingedBlue',
  cleric: 'helmPriestCrown',
  wind_monk: 'helmBlueValkyrie',
  ninja: 'helmNinja',
  golden_champion: 'helmValkyrieGold',
};

function drawPlayerCostumeHelmet(
  ctx: CanvasRenderingContext2D,
  costumeId: string,
  poseKey: NpcSpriteKey,
  x: number,
  y: number,
  facing: 1 | -1,
  scale: number,
  arsenalSprites?: Record<string, HTMLImageElement>,
  hitFlash = false,
  helmetDef?: ArsenalHelmetDef
) {
  const helmetKey = helmetDef?.helmetKey ?? COSTUME_HELMET_MAP[costumeId];
  if (!helmetKey) return;
  const hDef = ENEMY_ARSENAL_HELMETS[helmetKey];
  const spriteUrl = helmetDef?.spriteUrl ?? hDef?.url;
  if (!spriteUrl) return;
  const hImg = arsenalSprites?.[helmetKey] ?? arsenalSprites?.[spriteUrl];
  if (!hImg || !hImg.complete || hImg.naturalWidth === 0 || hImg.naturalHeight === 0) return;

  const targetH = helmetDef?.targetH ?? hDef?.targetH ?? 20;
  const offsetX = helmetDef?.offsetX ?? hDef?.offsetX ?? 0;
  const offsetY = helmetDef?.offsetY ?? hDef?.offsetY ?? 0;
  const rotOffset = helmetDef?.rotOffset ?? hDef?.rotOffset ?? 0;
  const flipX = helmetDef?.flipX ?? hDef?.flipX ?? false;

  const anchors = getRoosterPoseAnchors(poseKey);
  if (anchors.hideHelmet) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(-facing * scale, scale);
  if (hitFlash) {
    ctx.filter = 'brightness(2.2) contrast(1.2)';
  }
  drawGearPiece(
    ctx,
    hImg,
    anchors.headX,
    anchors.headY,
    targetH,
    'bottom',
    anchors.headRot,
    offsetX,
    offsetY,
    rotOffset,
    flipX
  );
  ctx.restore();
}

function drawArsenalShapeAtOrigin(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  options: {
    targetH: number;
    isHeadOnly?: boolean;
    shaftColor?: string;
    shaftTrimColor?: string;
    shaftLength?: number;
    headOffsetYRatio?: number;
    gripOffsetRatio?: number;
  }
) {
  const s = options.targetH / img.naturalHeight;
  const w = img.naturalWidth * s;
  const h = img.naturalHeight * s;

  if (options.isHeadOnly) {
    const shaftLen = options.shaftLength ?? 28;
    const rearExt = 10;
    const shaftH = 4.2;
    const headYRatio = options.headOffsetYRatio ?? 0.5;

    // Outlined painted shaft connecting grip (0,0) to head socket (-shaftLen, 0)
    // Remember: in this coordinate space, -X is FORWARD (tip), +X is REAR (pommel)!
    ctx.fillStyle = options.shaftColor ?? '#78350F';
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-shaftLen + 3, -shaftH / 2, shaftLen + rearExt - 3, shaftH, 2);
    ctx.fill();
    ctx.stroke();

    // Accent collar wrap near head & grip
    ctx.fillStyle = options.shaftTrimColor ?? '#F59E0B';
    ctx.fillRect(-shaftLen + 6, -shaftH / 2 - 0.6, 5, shaftH + 1.2);
    ctx.strokeRect(-shaftLen + 6, -shaftH / 2 - 0.6, 5, shaftH + 1.2);

    ctx.fillRect(rearExt - 5, -shaftH / 2 - 0.5, 4, shaftH + 1);

    // Head sprite mounted cleanly at the tip socket of the shaft (pointing -X)
    ctx.drawImage(img, -shaftLen - w * 0.68, -h * headYRatio, w, h);
  } else {
    const ratio = options.gripOffsetRatio ?? 0.79;
    // Tip is at left edge of sprite (-X), pommel/grip at right edge (+X)
    ctx.drawImage(img, -w * ratio, -h / 2, w, h);
  }
}

function drawPlayerArsenalWeaponOverlay(
  ctx: CanvasRenderingContext2D,
  arsenalSprites: Record<string, HTMLImageElement> | undefined,
  weaponDef: ArsenalWeaponDef,
  x: number,
  y: number,
  facing: 1 | -1,
  scale: number,
  attackProgress: number,
  isBlueStrike: boolean,
  isTwinDual: boolean,
  poseAnchor?: {
    handX?: number;
    handY?: number;
    swingOverrideAngle?: number;
    isSpinning?: boolean;
    spinAngle?: number;
    showWingGrip?: boolean;
    time?: number;
  }
): boolean {
  const img = arsenalSprites?.[weaponDef.id] ?? arsenalSprites?.[weaponDef.spriteUrl];
  if (!img || !img.complete || img.naturalWidth === 0 || img.naturalHeight === 0) {
    return false;
  }

  ctx.save();
  const hx = poseAnchor?.handX ?? 10;
  const hy = poseAnchor?.handY ?? -24;
  ctx.translate(x, y);
  ctx.scale(facing * scale, scale);

  let swingAngle = -0.32;
  if (poseAnchor?.isSpinning && poseAnchor.spinAngle !== undefined) {
    swingAngle = poseAnchor.spinAngle;
  } else if (poseAnchor?.swingOverrideAngle !== undefined) {
    swingAngle = poseAnchor.swingOverrideAngle;
  } else if (attackProgress > 0) {
    if (attackProgress < 0.28) swingAngle = -1.52;
    else {
      const t = Math.min(1, (attackProgress - 0.28) / 0.45);
      swingAngle = -1.52 + t * 2.6;
    }
  }

  ctx.translate(hx, hy);

  const isSwingingActive =
    (attackProgress > 0.26 && attackProgress < 0.85) || Boolean(poseAnchor?.isSpinning);
  const trailColor = isBlueStrike ? '#38BDF8' : weaponDef.accentColor;

  const drawShape = () => {
    drawArsenalShapeAtOrigin(ctx, img, {
      targetH: weaponDef.targetHeight * (weaponDef.isHeadOnly ? 1.05 : 1.12),
      isHeadOnly: weaponDef.isHeadOnly,
      shaftColor: weaponDef.shaftColor,
      shaftTrimColor: weaponDef.shaftTrimColor,
      shaftLength: weaponDef.shaftLength,
      headOffsetYRatio: weaponDef.headOffsetYRatio,
      gripOffsetRatio: weaponDef.gripOffsetRatio,
    });
  };

  const drawSingleBlade = (extraAngle: number, alpha = 1, offX = 0, offY = 0) => {
    ctx.save();
    ctx.translate(offX, offY);
    ctx.rotate(swingAngle + extraAngle);
    ctx.globalAlpha = alpha;
    // Flip horizontally because atlas weapon sprites point LEFT (-X),
    // while player coordinate space faces RIGHT (+X).
    ctx.scale(-1, 1);

    if (isBlueStrike || isSwingingActive) {
      ctx.save();
      ctx.shadowColor = trailColor;
      ctx.shadowBlur = isBlueStrike ? 14 : 6;
      drawShape();
      ctx.restore();
    } else {
      drawShape();
    }
    ctx.restore();
  };

  if (isTwinDual) {
    // Off-hand blade angled back/up for authentic dual-wield silhouette
    drawSingleBlade(0.88, 0.92, -6, 3);
  }

  // Primary hand weapon
  drawSingleBlade(0, 1, 0, 0);

  // Subtle shimmering rarity glint sliding along epic & legendary weapons
  if (
    (weaponDef.rarity === 'legendary' || weaponDef.rarity === 'epic') &&
    !poseAnchor?.isSpinning &&
    poseAnchor?.time !== undefined
  ) {
    const cycle = (poseAnchor.time * (weaponDef.rarity === 'legendary' ? 1.4 : 0.9)) % 2.4;
    if (cycle < 0.55) {
      const gt = cycle / 0.55;
      const gAlpha = Math.sin(gt * Math.PI);
      const bladeLen = weaponDef.isHeadOnly ? (weaponDef.shaftLength ?? 30) + 6 : 30;
      const gx = Math.cos(swingAngle) * (10 + bladeLen * gt);
      const gy = Math.sin(swingAngle) * (10 + bladeLen * gt);
      const gSize = (weaponDef.rarity === 'legendary' ? 5.8 : 4.4) * gAlpha;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = gAlpha * 0.95;
      ctx.translate(gx, gy);
      ctx.fillStyle = weaponDef.rarity === 'legendary' ? '#FEF08A' : '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(0, -gSize * 1.4);
      ctx.lineTo(gSize * 0.45, -gSize * 0.45);
      ctx.lineTo(gSize * 1.4, 0);
      ctx.lineTo(gSize * 0.45, gSize * 0.45);
      ctx.lineTo(0, gSize * 1.4);
      ctx.lineTo(-gSize * 0.45, gSize * 0.45);
      ctx.lineTo(-gSize * 1.4, 0);
      ctx.lineTo(-gSize * 0.45, -gSize * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.restore();
  return true;
}

function drawEnemyEquipmentOverlay(
  ctx: CanvasRenderingContext2D,
  npcSprites: Partial<Record<NpcSpriteKey, HTMLImageElement>> | undefined,
  arsenalSprites: Record<string, HTMLImageElement> | undefined,
  e: EnemyEntity,
  poseKey: NpcSpriteKey,
  attackProg: number,
  time: number,
  hitFlash: boolean,
  targetHeight = 62,
  layer: 'all' | 'weapon_behind' | 'front' = 'all'
): { drewWeapon: boolean; fallbackPickaxe: boolean } {
  const gear = resolveEnemyArsenalGear(e.type, e.isElite, e.id, attackProg, {
    healPulseTimer: e.healPulseTimer,
    fuseTimer: e.fuseTimer,
  });

  if (
    !gear.legacyHelmet &&
    !gear.legacyArmor &&
    !gear.legacyWeapon &&
    !gear.arsenalHelmetKey &&
    !gear.arsenalWeaponKey
  ) {
    return { drewWeapon: false, fallbackPickaxe: Boolean(gear.fallbackCanvasPickaxe) };
  }

  const anchors = getRoosterPoseAnchors(poseKey);
  const bob = 0;
  const poseScale = e.scale * (targetHeight / 62);
  const isOverheadRaised = poseKey === 'swingRaise1' || poseKey === 'swingRaise2';

  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.scale(-e.facing * poseScale, poseScale);
  if (hitFlash) {
    ctx.filter = 'brightness(2.0) contrast(1.1)';
  }

  // Armor & Helmet only on 'all' or 'front' layer
  if (layer !== 'weapon_behind') {
    // 1. Chest / shoulder armor hugging torso contour
    if (gear.legacyArmor === 'gearArmorDarth') {
      drawGearPiece(
        ctx,
        npcSprites?.[gear.legacyArmor],
        anchors.torsoX + 1,
        anchors.torsoY - bob,
        19,
        'bottom',
        anchors.torsoRot
      );
    } else if (gear.legacyArmor === 'gearArmorViking') {
      drawGearPiece(
        ctx,
        npcSprites?.[gear.legacyArmor],
        anchors.torsoX + 2,
        anchors.torsoY + 1 - bob,
        21,
        'bottom',
        anchors.torsoRot
      );
    }

    // 2. Harmonized Helmet / Hat / Crown (legacy OR new arsenal)
    if (!anchors.hideHelmet) {
      if (gear.arsenalHelmetKey) {
        const hDef = ENEMY_ARSENAL_HELMETS[gear.arsenalHelmetKey];
        const hImg = arsenalSprites?.[gear.arsenalHelmetKey] ?? arsenalSprites?.[hDef?.url ?? ''];
        if (hDef && hImg && hImg.complete && hImg.naturalWidth > 0) {
          drawGearPiece(
            ctx,
            hImg,
            anchors.headX,
            anchors.headY - bob,
            hDef.targetH,
            'bottom',
            anchors.headRot,
            hDef.offsetX ?? 0,
            hDef.offsetY,
            hDef.rotOffset ?? 0,
            hDef.flipX ?? false
          );
        }
      } else if (gear.legacyHelmet === 'gearHelmDarth') {
        drawGearPiece(
          ctx,
          npcSprites?.[gear.legacyHelmet],
          anchors.headX,
          anchors.headY + 12 - bob,
          26,
          'bottom',
          anchors.headRot
        );
      } else if (gear.legacyHelmet === 'gearHelmViking') {
        drawGearPiece(
          ctx,
          npcSprites?.[gear.legacyHelmet],
          anchors.headX,
          anchors.headY - 1 - bob,
          22,
          'bottom',
          anchors.headRot
        );
      } else if (gear.legacyHelmet === 'gearHatPriest') {
        drawGearPiece(
          ctx,
          npcSprites?.[gear.legacyHelmet],
          anchors.headX,
          anchors.headY - 3 - bob,
          23,
          'bottom',
          anchors.headRot
        );
      } else if (gear.legacyHelmet) {
        drawGearPiece(
          ctx,
          npcSprites?.[gear.legacyHelmet],
          anchors.headX,
          anchors.headY - 4 - bob,
          21,
          'bottom',
          anchors.headRot
        );
      }
    }
  }

  // 3. Weapon gripped by feathered wing fist (left-facing space: -X = forward, +X = rear)
  const shouldDrawWeapon =
    layer === 'all' ||
    (layer === 'weapon_behind' && !isOverheadRaised) ||
    (layer === 'front' && isOverheadRaised);

  let drewWeapon = false;
  if (shouldDrawWeapon) {
    // Natural forward-up resting angle (+0.2 rad in left-facing space mirrors hero's -0.2 rad)
    let swingAngle = 0.2 + Math.sin(time * 4.5 + e.id) * 0.04;
    if (isOverheadRaised) {
      swingAngle = poseKey === 'swingRaise2' ? 2.15 : 1.9;
    } else if (poseKey === 'divePeck1' || poseKey === 'divePeck2' || poseKey === 'divePeck3' || poseKey === 'heroGroundSlam') {
      swingAngle = -0.32;
    } else if (attackProg > 0) {
      if (attackProg < 0.34) {
        swingAngle = 0.95;
      } else {
        const t = Math.min(1, (attackProg - 0.34) / 0.48);
        swingAngle = 0.95 - t * 1.28;
      }
    }

    if (gear.arsenalWeaponKey) {
      const wDef = ENEMY_ARSENAL_WEAPONS[gear.arsenalWeaponKey];
      const wImg = arsenalSprites?.[gear.arsenalWeaponKey] ?? arsenalSprites?.[wDef?.url ?? ''];
      if (wDef && wImg && wImg.complete && wImg.naturalWidth > 0 && wImg.naturalHeight > 0) {
        ctx.save();
        ctx.translate(anchors.wingX, anchors.wingY - bob);
        ctx.rotate(swingAngle + (isOverheadRaised ? 0 : anchors.torsoRot * 0.4));
        drawArsenalShapeAtOrigin(ctx, wImg, {
          targetH: wDef.targetHeight,
          isHeadOnly: wDef.isHeadOnly,
          shaftColor: wDef.shaftColor,
          shaftTrimColor: wDef.shaftTrimColor,
          shaftLength: wDef.shaftLength,
          headOffsetYRatio: wDef.headOffsetYRatio,
          gripOffsetRatio: wDef.gripOffsetRatio,
        });
        ctx.restore();
        drewWeapon = true;
      }
    }

    if (!drewWeapon && gear.legacyWeapon) {
      const wImg = npcSprites?.[gear.legacyWeapon];
      if (wImg && wImg.complete && wImg.naturalWidth > 0 && wImg.naturalHeight > 0) {
        const targetH = gear.legacyWeaponTargetH ?? 18;
        const ws = targetH / wImg.naturalHeight;
        const ww = wImg.naturalWidth * ws;
        const wh = wImg.naturalHeight * ws;

        ctx.save();
        ctx.translate(anchors.wingX, anchors.wingY - bob);
        ctx.rotate(swingAngle + (isOverheadRaised ? 0 : anchors.torsoRot * 0.4));
        ctx.drawImage(wImg, -ww * 0.78, -wh * 0.52, ww, wh);
        ctx.restore();
        drewWeapon = true;
      }
    }
  }

  ctx.restore();
  return { drewWeapon, fallbackPickaxe: Boolean(gear.fallbackCanvasPickaxe) };
}

function drawWeaponPropOverlay(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 1 | -1,
  scale: number,
  weapon:
    | 'sword'
    | 'katana'
    | 'spear'
    | 'greatsword'
    | 'twinblade'
    | 'bomb'
    | 'tnt'
    | 'pickaxe'
    | 'staff'
    | 'priest_staff'
    | 'greataxe',
  attackProgress: number,
  isBlueStrike = false,
  poseAnchor?: {
    handX?: number;
    handY?: number;
    swingOverrideAngle?: number;
    accentColor?: string;
    isSpinning?: boolean;
    spinAngle?: number;
    showWingGrip?: boolean;
  }
) {
  ctx.save();
  const hx = poseAnchor?.handX ?? 10;
  const hy = poseAnchor?.handY ?? -24;
  ctx.translate(x, y);
  ctx.scale(facing * scale, scale);
  let swingAngle = -0.35;
  if (poseAnchor?.isSpinning && poseAnchor.spinAngle !== undefined) {
    swingAngle = poseAnchor.spinAngle;
  } else if (poseAnchor?.swingOverrideAngle !== undefined) {
    swingAngle = poseAnchor.swingOverrideAngle;
  } else if (attackProgress > 0) {
    if (attackProgress < 0.28) swingAngle = -1.55;
    else {
      const t = Math.min(1, (attackProgress - 0.28) / 0.45);
      swingAngle = -1.55 + t * 2.65;
    }
  }
  ctx.translate(hx, hy);
  ctx.rotate(swingAngle);
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 2;

  if (weapon === 'spear') {
    ctx.fillStyle = '#92400E';
    ctx.fillRect(-10, -2, 42, 4);
    ctx.strokeRect(-10, -2, 42, 4);
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.moveTo(28, 2);
    ctx.lineTo(23, 10);
    ctx.lineTo(31, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = isBlueStrike ? '#38BDF8' : '#BAE6FD';
    ctx.beginPath();
    ctx.moveTo(31, -5.5);
    ctx.lineTo(51, 0);
    ctx.lineTo(31, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (weapon === 'greatsword') {
    ctx.fillStyle = isBlueStrike ? '#38BDF8' : '#FDE047';
    ctx.beginPath();
    ctx.moveTo(5, -6);
    ctx.lineTo(40, -8);
    ctx.lineTo(49, 0);
    ctx.lineTo(40, 8);
    ctx.lineTo(5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#B45309';
    ctx.fillRect(10, -2, 26, 4);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(1, -10, 6, 20);
    ctx.strokeRect(1, -10, 6, 20);
  } else if (weapon === 'twinblade') {
    ctx.fillStyle = '#334155';
    ctx.fillRect(-10, -2, 24, 4);
    ctx.strokeRect(-10, -2, 24, 4);
    ctx.fillStyle = isBlueStrike ? '#38BDF8' : '#6EE7B7';
    ctx.beginPath();
    ctx.moveTo(13, -4);
    ctx.lineTo(32, -5);
    ctx.lineTo(38, 0);
    ctx.lineTo(32, 4);
    ctx.lineTo(13, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-9, -4);
    ctx.lineTo(-27, -5);
    ctx.lineTo(-33, 0);
    ctx.lineTo(-27, 4);
    ctx.lineTo(-9, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (weapon === 'greataxe') {
    ctx.fillStyle = '#78350F';
    ctx.fillRect(0, -2, 28, 4);
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.moveTo(20, -12);
    ctx.quadraticCurveTo(34, 0, 20, 12);
    ctx.lineTo(16, 4);
    ctx.lineTo(16, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (weapon === 'staff' || weapon === 'priest_staff') {
    ctx.fillStyle = '#78350F';
    ctx.fillRect(0, -2, 26, 3.5);
    ctx.fillStyle = weapon === 'priest_staff' ? '#34D399' : '#C084FC';
    ctx.beginPath();
    ctx.arc(28, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (weapon === 'bomb') {
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(10, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.arc(14, -6, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (weapon === 'tnt') {
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(3, -6, 12, 12);
    ctx.strokeRect(3, -6, 12, 12);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(5, -2, 8, 3.5);
  } else if (weapon === 'pickaxe') {
    ctx.fillStyle = '#78350F';
    ctx.fillRect(0, -2, 20, 3.5);
    ctx.fillStyle = '#94A3B8';
    ctx.beginPath();
    ctx.moveTo(16, -10);
    ctx.quadraticCurveTo(25, 0, 16, 10);
    ctx.lineTo(20, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Player standard sword or ninja katana (clean silhouette, real PNG slash renders separately)
    const bladeLen = weapon === 'katana' ? 29 : 25;
    ctx.fillStyle = isBlueStrike ? '#38BDF8' : weapon === 'katana' ? '#CBD5E1' : '#E2E8F0';
    ctx.beginPath();
    ctx.moveTo(4, -2.8);
    ctx.lineTo(4 + bladeLen, weapon === 'katana' ? -4.5 : -3.5);
    ctx.lineTo(9 + bladeLen, weapon === 'katana' ? -1.5 : 0);
    ctx.lineTo(4 + bladeLen, 2.8);
    ctx.lineTo(4, 2.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Hilt guard & grip
    ctx.fillStyle = '#78350F';
    ctx.fillRect(-5, -2, 9, 4);
    ctx.strokeRect(-5, -2, 9, 4);
    ctx.fillStyle = poseAnchor?.accentColor ?? '#F59E0B';
    ctx.fillRect(2, -6, 3.8, 12);
    ctx.strokeRect(2, -6, 3.8, 12);
  }

  ctx.restore();
}

function getEnemyDrawConfig(enemy: EnemyEntity) {
  switch (enemy.type) {
    case 'bomber':
      return {
        bodyColor: '#475569',
        armorColor: '#334155',
        accentColor: '#F97316',
        combColor: '#EA580C',
        weaponType: 'bomb' as const,
      };
    case 'kamikaze':
      return {
        bodyColor: '#991B1B',
        armorColor: '#DC2626',
        accentColor: '#FACC15',
        combColor: '#EF4444',
        weaponType: 'tnt' as const,
      };
    case 'burrower':
      return {
        bodyColor: '#78350F',
        armorColor: '#57534E',
        accentColor: '#FACC15',
        combColor: '#D97706',
        weaponType: 'pickaxe' as const,
      };
    case 'mage':
      return {
        bodyColor: '#312E81',
        armorColor: '#4C1D95',
        accentColor: '#C084FC',
        combColor: '#A855F7',
        weaponType: 'staff' as const,
      };
    case 'priest':
      return {
        bodyColor: '#ECFDF5',
        armorColor: '#10B981',
        accentColor: '#FBBF24',
        combColor: '#34D399',
        weaponType: 'priest_staff' as const,
      };
    case 'boss':
      return {
        bodyColor: '#450A0A',
        armorColor: '#B45309',
        accentColor: '#FACC15',
        combColor: '#F59E0B',
        weaponType: 'greataxe' as const,
      };
    case 'grunt':
    default:
      return {
        bodyColor: '#CBD5E1',
        armorColor: '#64748B',
        accentColor: '#EF4444',
        combColor: '#DC2626',
        weaponType: 'sword' as const,
      };
  }
}

export function renderArenaFrame(ctx: CanvasRenderingContext2D, state: ArenaRenderState) {
  ctx.save();
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  if (state.screenShake > 0) {
    const dx = (Math.random() - 0.5) * state.screenShake * 12;
    const dy = (Math.random() - 0.5) * state.screenShake * 10;
    ctx.translate(dx, dy);
  }

  // 1. Two-layer original game background (Sky/Parallax + Ground Battle Road)
  const skyGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  skyGrad.addColorStop(0, '#0f172a');
  skyGrad.addColorStop(0.45, '#1e293b');
  skyGrad.addColorStop(1, '#111418');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  if (state.skyImage && state.skyImage.complete && state.skyImage.naturalWidth > 0) {
    ctx.drawImage(state.skyImage, 0, 0, CANVAS_WIDTH + 42, 270);
  }

  if (state.groundImage && state.groundImage.complete && state.groundImage.naturalWidth > 0) {
    ctx.drawImage(state.groundImage, 0, 120, CANVAS_WIDTH + 52, CANVAS_HEIGHT - 120);
  }

  // Chapter mood tint & subtle legibility scrim
  if (state.tintColor) {
    ctx.fillStyle = state.tintColor;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }
  const floorScrim = ctx.createLinearGradient(0, FLOOR_MIN_Y - 20, 0, CANVAS_HEIGHT);
  floorScrim.addColorStop(0, 'rgba(10, 12, 16, 0.02)');
  floorScrim.addColorStop(1, 'rgba(10, 12, 16, 0.22)');
  ctx.fillStyle = floorScrim;
  ctx.fillRect(0, FLOOR_MIN_Y - 20, CANVAS_WIDTH, CANVAS_HEIGHT - (FLOOR_MIN_Y - 20));

  // 1b. Ground Cracks, Lightning Scorch Cracks & Burn Craters (npc_1473..1474, npc_1501..1508)
  for (const gc of state.groundCracks ?? []) {
    const prog = Math.max(0, Math.min(1, 1 - gc.life / gc.maxLife));
    const fadeAlpha = prog > 0.72 ? Math.max(0, (1 - prog) / 0.28) : 0.92;
    let key: NpcSpriteKey;
    let targetW = 92 * gc.scale;
    if (gc.kind === 'scorch') {
      key = gc.variant === 1 ? 'fxScorchPit2' : 'fxScorchPit1';
      targetW = 104 * gc.scale;
    } else if (gc.kind === 'bolt') {
      const idx = Math.min(3, Math.floor(Math.min(1, prog * 3.5) * 4));
      key = (['fxBoltCrack1', 'fxBoltCrack2', 'fxBoltCrack3', 'fxBoltCrack4'] as NpcSpriteKey[])[idx];
      targetW = 112 * gc.scale;
    } else {
      const idx = Math.min(3, Math.floor(Math.min(1, prog * 3.8) * 4));
      key = (['fxCrack1', 'fxCrack2', 'fxCrack3', 'fxCrack4'] as NpcSpriteKey[])[idx];
      targetW = 108 * gc.scale;
    }
    const img = state.npcSprites?.[key];
    if (img && img.complete && img.naturalWidth > 0) {
      const drawH = img.naturalHeight * (targetW / img.naturalWidth) * 0.62;
      ctx.save();
      ctx.globalAlpha = fadeAlpha;
      ctx.drawImage(img, gc.x - targetW / 2, gc.y - drawH * 0.5, targetW, drawH);
      ctx.restore();
    }
  }

  // 1c. Void / Summon Ground Vortices (npc_1518..1522)
  for (const ap of state.arcanePillars ?? []) {
    if (ap.kind !== 'void_vortex') continue;
    const prog = Math.max(0, Math.min(1, 1 - ap.life / ap.maxLife));
    const vSeq: NpcSpriteKey[] = ['fxVoidVortex1', 'fxVoidVortex2', 'fxVoidVortex3', 'fxVoidVortex4', 'fxVoidVortex5'];
    const vImg = state.npcSprites?.[vSeq[Math.min(4, Math.floor(prog * 5))]];
    if (vImg && vImg.complete && vImg.naturalWidth > 0) {
      const vw = (92 + prog * 48) * ap.scale;
      const vh = vImg.naturalHeight * (vw / vImg.naturalWidth);
      ctx.save();
      ctx.globalAlpha = prog > 0.72 ? Math.max(0, (1 - prog) / 0.28) : 0.92;
      ctx.drawImage(vImg, ap.x - vw / 2, ap.y - vh * 0.55, vw, vh);
      ctx.restore();
    }
  }

  // 1d. Stuck Ground Projectiles (npc_1452, 1455, 1458, 1461, 1464 + real thrown Đao)
  for (const sp of state.stuckProjectiles ?? []) {
    const prog = Math.max(0, Math.min(1, 1 - sp.life / sp.maxLife));
    if (sp.kind === 'thrown_blade' && sp.weaponId) {
      const wImg = state.arsenalSprites?.[sp.weaponId];
      if (wImg && wImg.complete && wImg.naturalWidth > 0) {
        const h = 15 * sp.scale;
        const w = wImg.naturalWidth * (h / wImg.naturalHeight);
        ctx.save();
        ctx.globalAlpha = prog > 0.65 ? Math.max(0, (1 - prog) / 0.35) : 0.94;
        ctx.translate(sp.x, sp.y);
        // Ground contact smudge under embedded blade
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.ellipse(0, 1, 8 * sp.scale, 3 * sp.scale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.scale(sp.facing, 1);
        ctx.rotate(0.72);
        ctx.scale(-1, 1);
        ctx.drawImage(wImg, -w * 0.25, -h * 0.5, w, h);
        ctx.restore();
        continue;
      }
    }
    const keyMap: Record<Exclude<typeof sp.kind, 'thrown_blade'>, NpcSpriteKey> = {
      shuriken: 'projShurikenStuck',
      kunai: 'projKunaiStuck',
      arrow_red: 'projArrowRedStuck',
      arrow_blue: 'projArrowBlueStuck',
      harpoon: 'projHarpoonStuck',
    };
    const imgKey = sp.kind === 'thrown_blade' ? 'projKunaiStuck' : keyMap[sp.kind];
    const img = state.npcSprites?.[imgKey];
    if (img && img.complete && img.naturalWidth > 0) {
      const h = (sp.kind === 'shuriken' ? 18 : sp.kind === 'harpoon' ? 32 : 26) * sp.scale;
      const w = img.naturalWidth * (h / img.naturalHeight);
      ctx.save();
      ctx.globalAlpha = prog > 0.7 ? Math.max(0, (1 - prog) / 0.3) : 0.94;
      ctx.translate(sp.x, sp.y);
      ctx.scale(sp.facing, 1);
      ctx.drawImage(img, -w * 0.55, -h * 0.88, w, h);
      ctx.restore();
    }
  }

  // 2. Hazard Zones (Bomber targeting crosshairs & glow)
  const targetGlowImg = state.npcSprites?.targetGlow;
  const targetCrossImg = state.npcSprites?.targetCrosshair;
  for (const h of state.hazards) {
    const ratio = Math.min(1, h.elapsed / h.duration);
    const pulse = 0.94 + Math.sin(state.time * 22) * 0.08;
    const rx = h.radius * 2.15 * pulse;
    const ry = h.radius * 0.96 * pulse;
    ctx.save();
    if (targetGlowImg && targetGlowImg.complete && targetGlowImg.naturalWidth > 0) {
      ctx.globalAlpha = 0.4 + ratio * 0.5;
      ctx.drawImage(targetGlowImg, h.x - rx / 2, h.y - ry / 2, rx, ry);
    }
    if (targetCrossImg && targetCrossImg.complete && targetCrossImg.naturalWidth > 0) {
      ctx.globalAlpha = 0.85;
      ctx.drawImage(targetCrossImg, h.x - rx / 2, h.y - ry / 2, rx, ry);
    } else {
      ctx.fillStyle = `rgba(239, 68, 68, ${0.14 + ratio * 0.25})`;
      ctx.beginPath();
      ctx.ellipse(h.x, h.y, h.radius, h.radius * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Inner countdown ring
    ctx.globalAlpha = 0.92;
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(h.x, h.y, h.radius * ratio, h.radius * 0.45 * ratio, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 3. Priest healing beam lines (rendered below entities)
  for (const enemy of state.enemies) {
    if (enemy.type === 'priest' && enemy.healingTargetIds && enemy.healingTargetIds.length > 0) {
      for (const tid of enemy.healingTargetIds) {
        const ally = state.enemies.find((e) => e.id === tid);
        if (!ally) continue;
        ctx.save();
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.72)';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(enemy.x, enemy.y - 30);
        ctx.lineTo(ally.x, ally.y - 24);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // 4. Depth-sorted entities (pickups, corpses, egg hatches, parachute drops, dust splashes, enemies, player)
  type DrawItem =
    | { sortY: number; kind: 'player' }
    | { sortY: number; kind: 'remote'; remote: NonNullable<ArenaRenderState['remotePlayers']>[number] }
    | { sortY: number; kind: 'enemy'; enemy: EnemyEntity }
    | { sortY: number; kind: 'pickup'; pickup: ArenaRenderState['pickups'][number] }
    | { sortY: number; kind: 'corpse'; corpse: CorpseEffect }
    | { sortY: number; kind: 'egg'; egg: NonNullable<ArenaRenderState['eggHatches']>[number] }
    | { sortY: number; kind: 'parachute'; drop: NonNullable<ArenaRenderState['parachuteDrops']>[number] }
    | { sortY: number; kind: 'dustSplash'; splash: NonNullable<ArenaRenderState['dustSplashes']>[number] };

  const items: DrawItem[] = [{ sortY: state.player.y, kind: 'player' }];
  for (const rm of state.remotePlayers ?? []) items.push({ sortY: rm.y, kind: 'remote', remote: rm });
  for (const e of state.enemies) items.push({ sortY: e.y, kind: 'enemy', enemy: e });
  for (const p of state.pickups) items.push({ sortY: p.y, kind: 'pickup', pickup: p });
  for (const c of state.corpses) items.push({ sortY: c.y, kind: 'corpse', corpse: c });
  for (const egg of state.eggHatches ?? []) items.push({ sortY: egg.y + 1, kind: 'egg', egg });
  for (const drop of state.parachuteDrops ?? []) items.push({ sortY: drop.y + 1, kind: 'parachute', drop });
  for (const splash of state.dustSplashes ?? []) items.push({ sortY: splash.y + 2, kind: 'dustSplash', splash });
  items.sort((a, b) => a.sortY - b.sortY);

  const shadowImg = state.npcSprites?.shadow;

  for (const item of items) {
    if (item.kind === 'corpse') {
      const c = item.corpse;
      const prog = Math.max(0, Math.min(1, 1 - c.life / c.maxLife));
      const fadeAlpha = c.life < 0.28 ? Math.max(0, c.life / 0.28) : 1;

      if (c.kind === 'knockback') {
        drawGroundShadow(ctx, shadowImg, c.x, c.y, 18 * c.scale, 7 * c.scale, 0.35 * fadeAlpha);
        const variant = c.variant ?? 0;
        let key: NpcSpriteKey;
        let targetH = 58;
        if (variant === 1) {
          key =
            prog < 0.22
              ? 'tumbleSpin1'
              : prog < 0.44
              ? 'tumbleSide'
              : prog < 0.68
              ? 'bellyUp'
              : 'faceplantKO';
          targetH = key === 'faceplantKO' ? 34 : 54;
        } else if (variant === 2) {
          key =
            prog < 0.22
              ? 'curlSpin'
              : prog < 0.44
              ? 'curlFlip'
              : prog < 0.68
              ? 'tumbleBack'
              : 'flatUpKO';
          targetH = key === 'flatUpKO' ? 35 : 54;
        } else {
          key = prog < 0.16 ? 'ko0' : prog < 0.38 ? 'ko1' : prog < 0.62 ? 'ko2' : 'ko3';
          targetH = key === 'ko3' ? 36 : 58;
        }
        const arcLift = prog < 0.58 ? -Math.sin((prog / 0.58) * Math.PI) * 28 : 0;
        drawNpcSprite(ctx, state.npcSprites, key, c.x, c.y, c.facing, c.scale, targetH, fadeAlpha, arcLift);
      } else if (c.kind === 'shock') {
        drawGroundShadow(ctx, shadowImg, c.x, c.y, 17 * c.scale, 6.5 * c.scale, 0.35 * fadeAlpha);
        let key: NpcSpriteKey;
        if (prog < 0.36) {
          key = Math.floor(state.time * 24) % 2 === 0 ? 'shock1' : 'shock2';
        } else if (prog < 0.54) {
          key = 'char1';
        } else if (prog < 0.72) {
          key = 'char2';
        } else {
          key = 'char3';
        }
        const targetH = key === 'char3' ? 24 : key === 'char2' ? 42 : 66;
        drawNpcSprite(ctx, state.npcSprites, key, c.x, c.y, c.facing, c.scale, targetH, fadeAlpha);
        if (prog < 0.44) {
          drawElectricArcs(ctx, state.npcSprites, c.x, c.y, c.scale, state.time, fadeAlpha);
        }
        if (prog >= 0.42) {
          const smokeProg = (prog - 0.42) / 0.58;
          drawNpcSprite(
            ctx,
            state.npcSprites,
            getSmokeKey(smokeProg),
            c.x,
            c.y - 12 - smokeProg * 36,
            1,
            c.scale,
            42,
            fadeAlpha * 0.85
          );
        }
      } else if (c.kind === 'burn') {
        drawGroundShadow(ctx, shadowImg, c.x, c.y, 17 * c.scale, 6.5 * c.scale, 0.35 * fadeAlpha);
        const key: NpcSpriteKey =
          prog < 0.16
            ? 'burnSilhouette'
            : prog < 0.28
            ? 'burn2'
            : prog < 0.4
            ? 'burn3'
            : prog < 0.58
            ? 'burn4'
            : prog < 0.78
            ? 'burn5'
            : 'burn6';
        const targetH = key === 'burn6' ? 22 : key === 'burn5' ? 38 : key === 'burn4' ? 48 : 66;
        drawNpcSprite(ctx, state.npcSprites, key, c.x, c.y, c.facing, c.scale, targetH, fadeAlpha);
        if (prog < 0.34) {
          drawFlameAura(ctx, state.npcSprites, c.x, c.y, c.scale * 0.9, state.time, fadeAlpha * 0.85);
        }
        if (prog >= 0.32) {
          const smokeProg = (prog - 0.32) / 0.68;
          drawNpcSprite(
            ctx,
            state.npcSprites,
            getSmokeKey(smokeProg),
            c.x,
            c.y - 14 - smokeProg * 40,
            1,
            c.scale,
            44,
            fadeAlpha * 0.85
          );
        }
      } else {
        // 'shatter'
        const key: NpcSpriteKey = prog < 0.16 ? 'freeze6' : prog < 0.55 ? 'shatter1' : 'shatter2';
        const targetH = key === 'freeze6' ? 62 : 48;
        drawNpcSprite(ctx, state.npcSprites, key, c.x, c.y, c.facing, c.scale, targetH, fadeAlpha);
      }
      continue;
    }

    if (item.kind === 'egg') {
      const egg = item.egg;
      const prog = Math.max(0, Math.min(1, 1 - egg.life / egg.maxLife));
      const fadeAlpha = egg.life < 0.14 ? Math.max(0, egg.life / 0.14) : 1;
      drawGroundShadow(ctx, shadowImg, egg.x, egg.y, 15 * egg.scale, 5.5 * egg.scale, 0.36 * fadeAlpha);
      const eggKey: NpcSpriteKey =
        prog < 0.14
          ? 'eggWhole'
          : prog < 0.28
          ? 'eggCrackPin'
          : prog < 0.44
          ? 'eggHatchBurst'
          : prog < 0.6
          ? 'eggPeek1'
          : prog < 0.74
          ? 'eggPeekWing'
          : prog < 0.87
          ? 'eggShellSplit'
          : 'eggShellOpen';
      const hopY = prog > 0.24 && prog < 0.65 ? -Math.sin(((prog - 0.24) / 0.41) * Math.PI) * 10 : 0;
      const targetH = eggKey === 'eggShellSplit' || eggKey === 'eggShellOpen' ? 30 : 38;
      drawNpcSprite(ctx, state.npcSprites, eggKey, egg.x, egg.y, egg.facing, egg.scale, targetH, fadeAlpha, hopY);
      continue;
    }

    if (item.kind === 'parachute') {
      const pd = item.drop;
      const prog = Math.max(0, Math.min(1, 1 - pd.life / pd.maxLife));
      const shadowScale = 0.45 + 0.55 * prog;
      drawGroundShadow(ctx, shadowImg, pd.x, pd.y, 16 * pd.scale * shadowScale, 6 * pd.scale * shadowScale, 0.34 * shadowScale);
      const offsetY = -210 * (1 - prog);
      const swayX = Math.sin(prog * Math.PI * 3) * 10 * (1 - prog * 0.65);
      const fadeAlpha = pd.life < 0.1 ? Math.max(0, pd.life / 0.1) : 1;
      const pKey: NpcSpriteKey =
        pd.variant === 1
          ? 'parachuteRedBasket'
          : pd.variant === 2
          ? 'parachuteBombBlack'
          : pd.variant === 3
          ? 'parachuteBombRed'
          : pd.variant === 4
          ? 'parachuteBombSpike'
          : 'parachuteDrop';
      drawNpcSprite(
        ctx,
        state.npcSprites,
        pKey,
        pd.x + swayX,
        pd.y,
        pd.facing,
        pd.scale,
        pd.variant === 1 ? 86 : 82,
        fadeAlpha,
        offsetY
      );
      continue;
    }

    if (item.kind === 'dustSplash') {
      const sp = item.splash;
      const prog = Math.max(0, Math.min(1, 1 - sp.life / sp.maxLife));
      const fadeAlpha = prog > 0.7 ? Math.max(0, (1 - prog) / 0.3) : 1;
      if (sp.kind === 'geyser') {
        const gKey: NpcSpriteKey =
          prog < 0.24
            ? 'dirtGeyser1'
            : prog < 0.52
            ? 'dirtGeyser2'
            : prog < 0.78
            ? 'dirtGeyser3'
            : 'dirtGeyser4';
        drawNpcSprite(ctx, state.npcSprites, gKey, sp.x, sp.y + 4, sp.facing ?? 1, sp.scale, 76, fadeAlpha);
      } else if (sp.kind === 'skid') {
        const sKey: NpcSpriteKey = prog < 0.34 ? 'dirtSkid1' : prog < 0.68 ? 'dirtSkid2' : 'dirtSkid3';
        drawNpcSprite(
          ctx,
          state.npcSprites,
          sKey,
          sp.x,
          sp.y + 2,
          -(sp.facing ?? 1) as 1 | -1,
          sp.scale,
          44,
          fadeAlpha
        );
      } else {
        const cKey: NpcSpriteKey = prog < 0.3 ? 'dirtCrown1' : prog < 0.65 ? 'dirtCrown2' : 'dirtCrown3';
        drawNpcSprite(ctx, state.npcSprites, cKey, sp.x, sp.y + 4, 1, sp.scale, 48, fadeAlpha);
      }
      continue;
    }

    if (item.kind === 'pickup') {
      const p = item.pickup;
      if ((p.dropTimer ?? 0) > 0 && (p.dropMax ?? 0) > 0) {
        const prog = Math.max(0, Math.min(1, 1 - (p.dropTimer ?? 0) / (p.dropMax ?? 1)));
        const shadowScale = 0.45 + 0.55 * prog;
        drawGroundShadow(ctx, shadowImg, p.x, p.y, 14 * shadowScale, 5.2 * shadowScale, 0.34 * shadowScale);
        const offsetY = -210 * (1 - prog);
        const swayX = Math.sin(prog * Math.PI * 3 + p.bobPhase) * 9 * (1 - prog * 0.6);
        const balloonImg = state.npcSprites?.mysteryBalloon;
        if (balloonImg && balloonImg.complete && balloonImg.naturalWidth > 0) {
          const bh = 74;
          const bw = balloonImg.naturalWidth * (bh / balloonImg.naturalHeight);
          ctx.drawImage(balloonImg, p.x + swayX - bw / 2, p.y + offsetY - bh, bw, bh);
        }
        continue;
      }

      const bob = Math.sin(state.time * 5 + p.bobPhase) * 4;
      drawGroundShadow(ctx, shadowImg, p.x, p.y, 13, 5, 0.35);
      ctx.save();
      ctx.translate(p.x, p.y - 14 + bob);
      if (p.kind === 'gold') {
        if (state.goldCoinImage && state.goldCoinImage.complete && state.goldCoinImage.naturalWidth > 0) {
          ctx.drawImage(state.goldCoinImage, -11, -11, 22, 22);
        } else {
          ctx.fillStyle = '#FACC15';
          ctx.strokeStyle = '#78350F';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#92400E';
          ctx.font = 'bold 10px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('G', 0, 0.5);
        }
      } else {
        const orbKey: NpcSpriteKey = (p.variant ?? p.id % 2) === 0 ? 'mysteryOrbCyan' : 'mysteryOrbBlue';
        const orbImg = state.npcSprites?.[orbKey];
        const pulse = 1 + Math.sin(state.time * 6.5 + p.bobPhase) * 0.07;
        if (orbImg && orbImg.complete && orbImg.naturalWidth > 0) {
          const oh = 36 * pulse;
          const ow = orbImg.naturalWidth * (oh / orbImg.naturalHeight);
          ctx.drawImage(orbImg, -ow / 2, -oh / 2 - 2, ow, oh);
        } else {
          ctx.fillStyle = 'rgba(124, 58, 237, 0.85)';
          ctx.strokeStyle = '#FDE047';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, 14 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          if (state.mysteryImage && state.mysteryImage.complete && state.mysteryImage.naturalWidth > 0) {
            ctx.drawImage(state.mysteryImage, -8, -11, 16, 22);
          } else {
            ctx.fillStyle = '#FEF08A';
            ctx.font = 'bold 15px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('?', 0, 1);
          }
        }
      }
      ctx.restore();
    } else if (item.kind === 'enemy') {
      const e = item.enemy;
      if (e.burrowPhase === 'underground') {
        // Draw cracked dirt mound & dust rings while underground
        ctx.save();
        ctx.fillStyle = '#57534E';
        ctx.strokeStyle = '#1C1917';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(e.x, e.y, 18, 8, 0, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FACC15';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('ĐÀO HẦM', e.x, e.y - 14);
        ctx.restore();
        continue;
      }

      const enemyShadow = state.npcSprites?.shadowSoft ?? shadowImg;
      drawGroundShadow(ctx, enemyShadow, e.x, e.y, 19 * e.scale, 7.5 * e.scale, 0.44);
      const isKamikazeArmed = e.type === 'kamikaze' && (e.fuseTimer ?? 0) > 0;
      if (e.isElite || e.type === 'boss' || isKamikazeArmed) {
        drawRedGroundAura(
          ctx,
          state.npcSprites,
          e.x,
          e.y,
          e.scale * (e.type === 'boss' ? 1.18 : 1.0),
          state.time,
          isKamikazeArmed ? 0.96 : 0.85
        );
      }
      if (e.type === 'priest' && (e.healPulseTimer ?? 99) <= 0.85) {
        drawHealingHalo(ctx, state.npcSprites, e.x, e.y, e.scale * 0.92, state.time, 0.88);
      }
      const cfg = getEnemyDrawConfig(e);
      const attackProg = e.windupTimer > 0 ? 1 - e.windupTimer / 0.45 : 0;

      // Kamikaze flashing warning
      const flash = e.hitFlashTimer > 0 || (isKamikazeArmed && Math.floor(state.time * 16) % 2 === 0);

      let drewEnemySprite = false;
      if ((e.shockTimer ?? 0) > 0) {
        const sKey: NpcSpriteKey = Math.floor(state.time * 24) % 2 === 0 ? 'shock1' : 'shock2';
        drewEnemySprite = drawNpcSprite(ctx, state.npcSprites, sKey, e.x, e.y, e.facing, e.scale, 66);
        drawElectricArcs(ctx, state.npcSprites, e.x, e.y, e.scale, state.time);
      } else if ((e.freezeTimer ?? 0) > 0) {
        const ft = e.freezeTimer ?? 0;
        const fKey: NpcSpriteKey =
          ft > 1.85 ? 'freeze1' : ft > 1.55 ? 'freeze2' : ft > 0.9 ? 'freeze3' : ft > 0.45 ? 'freeze4' : 'freeze5';
        drewEnemySprite = drawNpcSprite(ctx, state.npcSprites, fKey, e.x, e.y, e.facing, e.scale, 66);
      } else if ((e.burnTimer ?? 0) > 0) {
        const bKey: NpcSpriteKey = Math.floor(state.time * 10) % 2 === 0 ? 'burnSilhouette' : 'burn2';
        drewEnemySprite = drawNpcSprite(ctx, state.npcSprites, bKey, e.x, e.y, e.facing, e.scale, 66);
        drawFlameAura(ctx, state.npcSprites, e.x, e.y, e.scale, state.time);
      } else if ((e.knockdownTimer ?? 0) > 0 && e.type !== 'boss') {
        const kt = e.knockdownTimer ?? 0;
        let kKey: NpcSpriteKey;
        let targetH = 54;
        if (kt > 0.88) {
          kKey = e.id % 2 === 0 ? 'tumbleBack' : 'curlFlip';
          targetH = 52;
        } else if (kt > 0.52) {
          const blink = Math.floor(state.time * 8) % 2 === 0;
          kKey = e.id % 2 === 0 ? (blink ? 'flatOpen' : 'flatBlink') : 'flatUpBlink';
          targetH = kKey === 'flatUpBlink' ? 38 : 26;
        } else if (kt > 0.28) {
          kKey = e.id % 2 === 0 ? 'sitDizzy' : 'sitStartled';
          targetH = 52;
        } else if (kt > 0.12) {
          kKey = 'pushUp';
          targetH = 46;
        } else {
          kKey = 'standRecover';
          targetH = 58;
        }
        drewEnemySprite = drawNpcSpriteWithFlash(ctx, state.npcSprites, kKey, e.x, e.y, e.facing, e.scale, targetH, flash);
      } else if ((e.hurtSpriteTimer ?? 0) > 0 && e.type !== 'boss') {
        const hKey: NpcSpriteKey =
          e.id % 3 === 0 ? 'reelBack' : e.id % 3 === 1 ? 'staggerBack' : 'ko0';
        drewEnemySprite = drawNpcSpriteWithFlash(ctx, state.npcSprites, hKey, e.x, e.y, e.facing, e.scale, 58, flash);
      } else {
        const actionPose = getRoosterActionSprite({
          walkPhase: e.walkPhase,
          attackProgress: Math.max(0, Math.min(1, attackProg)),
          isMoving: Math.hypot(e.vx, e.vy) > 2,
          hpRatio: e.hp / Math.max(1, e.maxHp),
          time: state.time,
          seed: e.id,
          isEnraged: e.type === 'boss' || isKamikazeArmed || e.isElite,
          isHeavyAttack: e.type === 'boss',
        });
        const clampedAttack = Math.max(0, Math.min(1, attackProg));
        const enemyAnchors = getRoosterPoseAnchors(actionPose.key);
        const enemyBehind = actionPose.key !== 'swingRaise1' && actionPose.key !== 'swingRaise2';
        const eqBehind = drawEnemyEquipmentOverlay(
          ctx,
          state.npcSprites,
          state.arsenalSprites,
          e,
          actionPose.key,
          clampedAttack,
          state.time,
          flash,
          actionPose.targetH,
          'weapon_behind'
        );
        drewEnemySprite = drawNpcSpriteWithFlash(
          ctx,
          state.npcSprites,
          actionPose.key,
          e.x,
          e.y,
          e.facing,
          e.scale,
          actionPose.targetH,
          flash
        );
        if (drewEnemySprite) {
          const eqFront = drawEnemyEquipmentOverlay(
            ctx,
            state.npcSprites,
            state.arsenalSprites,
            e,
            actionPose.key,
            clampedAttack,
            state.time,
            flash,
            actionPose.targetH,
            'front'
          );
          const drewAnyWeapon = eqBehind.drewWeapon || eqFront.drewWeapon;
          if ((!drewAnyWeapon && e.type !== 'grunt') || eqFront.fallbackPickaxe) {
            drawWeaponPropOverlay(
              ctx,
              e.x,
              e.y,
              e.facing,
              e.scale * (actionPose.targetH / 62),
              cfg.weaponType,
              clampedAttack,
              false,
              {
                handX: -enemyAnchors.wingX,
                handY: enemyAnchors.wingY,
                swingOverrideAngle: enemyBehind ? -0.2 : -1.95,
                showWingGrip: false,
              }
            );
          }
        }
      }

      if (!drewEnemySprite) {
        drawNpcSpriteWithFlash(ctx, state.npcSprites, 'idle', e.x, e.y, e.facing, e.scale, 62, flash);
      }

      // Enemy HP bar & priority indicator for Priest / Boss / Kamikaze
      const barW = e.type === 'boss' ? 76 : e.isElite ? 48 : 34;
      const barH = e.type === 'boss' ? 7 : 5;
      const barY = e.y - 76 * e.scale;
      const hpRatio = Math.max(0, Math.min(1, e.hp / e.maxHp));

      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(e.x - barW / 2 - 1, barY - 1, barW + 2, barH + 2);
      ctx.fillStyle =
        (e.freezeTimer ?? 0) > 0
          ? '#38BDF8'
          : e.type === 'priest'
          ? '#10B981'
          : e.type === 'boss'
          ? '#F59E0B'
          : '#EF4444';
      ctx.fillRect(e.x - barW / 2, barY, barW * hpRatio, barH);

      if (e.type === 'priest') {
        ctx.fillStyle = '#34D399';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('HẠ TRƯỚC!', e.x, barY - 5);
      } else if (e.type === 'kamikaze') {
        ctx.fillStyle = '#FACC15';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('!', e.x, barY - 4);
      } else if (e.type === 'boss') {
        ctx.fillStyle = '#FDE047';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('THỦ LĨNH', e.x, barY - 6);
      }
    } else if (item.kind === 'player') {
      // Player (skip normal render if knocked out in solo so KO corpse animation plays cleanly)
      const pl = state.player;
      if (pl.hp <= 0 && !state.localCoopMeta?.downed) continue;

      // Distinguishing Green Ring strictly under the player-controlled rooster!
      drawGreenGroundAura(
        ctx,
        state.npcSprites,
        pl.x,
        pl.y,
        pl.healAuraTimer > 0 ? 1.24 : 1.12,
        state.time,
        pl.healAuraTimer > 0 ? 1.0 : 0.94
      );

      if (pl.buffs.some((b) => b.type === 'shield')) {
        ctx.save();
        ctx.strokeStyle = '#FACC15';
        ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(pl.x, pl.y - 28, 36, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Blue Charge Aura when ready / high combo
      if (pl.blueChargeMeter >= 100 || pl.isBlueStrike) {
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.78)';
        ctx.fillStyle = 'rgba(14, 165, 233, 0.14)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(pl.x, pl.y - 26, 28 + Math.sin(state.time * 12) * 3, 34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      const attackProg = pl.attackTimer > 0 ? 1 - pl.attackTimer / pl.attackDuration : 0;
      const equippedArsenalWeapon =
        pl.activeWeapon !== 'default'
          ? getSwapWeaponDef(pl.activeWeapon, state.unlockedWeapons)
          : getEquippedWeaponDef(state.equippedWeaponId);
      const equippedHelmet = state.equippedHelmetId
        ? getEquippedHelmetDef(state.equippedHelmetId)
        : undefined;

      const isHeavyEquippedSword =
        equippedArsenalWeapon.category === 'sword' &&
        (equippedArsenalWeapon.targetHeight >= 18 || equippedArsenalWeapon.knockbackMult >= 1.32);
      const playerWeaponType: 'sword' | 'katana' | 'spear' | 'greatsword' | 'twinblade' =
        pl.activeWeapon === 'spear' || equippedArsenalWeapon.category === 'spear'
          ? 'spear'
          : pl.activeWeapon === 'greatsword' ||
            isHeavyEquippedSword ||
            equippedArsenalWeapon.category === 'axe' ||
            equippedArsenalWeapon.category === 'hammer'
          ? 'greatsword'
          : pl.activeWeapon === 'twinblade' || equippedArsenalWeapon.category === 'dagger'
          ? 'twinblade'
          : state.costume.id === 'ninja'
          ? 'katana'
          : 'sword';

      let drewPlayerSprite = false;
      if (state.localCoopMeta?.downed) {
        drewPlayerSprite = drawNpcSpriteWithFlash(
          ctx,
          state.npcSprites,
          'flatOpen',
          pl.x,
          pl.y,
          pl.facing,
          1.05,
          30,
          pl.hitFlashTimer > 0
        );
      } else if (pl.shockTimer > 0) {
        const sKey: NpcSpriteKey = Math.floor(state.time * 24) % 2 === 0 ? 'shock1' : 'shock2';
        drewPlayerSprite = drawNpcSprite(ctx, state.npcSprites, sKey, pl.x, pl.y, pl.facing, 1.08, 66);
        drawElectricArcs(ctx, state.npcSprites, pl.x, pl.y, 1.08, state.time);
      } else if (pl.dodgeTimer > 0) {
        const dodgeProg = 1 - pl.dodgeTimer / 0.19;
        const dKey: NpcSpriteKey =
          dodgeProg < 0.25 ? 'dash1' : dodgeProg < 0.5 ? 'dash2' : dodgeProg < 0.75 ? 'dash3' : 'dash4';
        drawNpcSprite(
          ctx,
          state.npcSprites,
          dKey,
          pl.x - pl.dodgeDirX * 16,
          pl.y - pl.dodgeDirY * 10,
          pl.facing,
          1.06,
          62,
          0.35
        );
        drewPlayerSprite = drawNpcSprite(ctx, state.npcSprites, dKey, pl.x, pl.y, pl.facing, 1.08, 62, 0.95);
      } else if (pl.hurtSpriteTimer > 0) {
        const isDebuffed = pl.buffs.some((b) => b.isNegative);
        const hKey: NpcSpriteKey = isDebuffed
          ? 'sitDizzy'
          : pl.hurtSpriteTimer > 0.35
          ? Math.floor(state.time * 12) % 2 === 0
            ? 'flatOpen'
            : 'flatBlink'
          : 'reelBack';
        const targetH = hKey === 'flatOpen' || hKey === 'flatBlink' ? 28 : hKey === 'sitDizzy' ? 52 : 62;
        drewPlayerSprite = drawNpcSpriteWithFlash(
          ctx,
          state.npcSprites,
          hKey,
          pl.x,
          pl.y,
          pl.facing,
          1.08,
          targetH,
          pl.hitFlashTimer > 0
        );
        if (drewPlayerSprite && (hKey === 'reelBack' || hKey === 'sitDizzy')) {
          drawPlayerCostumeHelmet(
            ctx,
            state.costume.id,
            hKey,
            pl.x,
            pl.y,
            pl.facing,
            1.08 * (targetH / 62),
            state.arsenalSprites,
            pl.hitFlashTimer > 0,
            equippedHelmet
          );
        }
      } else if (pl.tauntTimer > 0 && pl.attackTimer <= 0 && pl.spinTimer <= 0) {
        const tKey: NpcSpriteKey =
          pl.tauntTimer > 0.32
            ? 'wingReach'
            : pl.tauntTimer > 0.18
            ? pl.isBlueStrike
              ? 'enragedRoar'
              : 'fierceShout'
            : 'roarSky';
        drewPlayerSprite = drawNpcSprite(ctx, state.npcSprites, tKey, pl.x, pl.y, pl.facing, 1.08, 64);
        if (drewPlayerSprite) {
          drawPlayerCostumeHelmet(
            ctx,
            state.costume.id,
            tKey,
            pl.x,
            pl.y,
            pl.facing,
            1.08 * (64 / 62),
            state.arsenalSprites,
            false,
            equippedHelmet
          );
        }
      } else {
        const isMoving = Math.hypot(pl.vx, pl.vy) > 2;
        const actionPose = getPlayerWeaponActionSprite({
          weaponType: playerWeaponType,
          walkPhase: pl.walkPhase,
          attackProgress: attackProg,
          isSpinning: pl.spinTimer > 0,
          isMoving,
          isBlueStrike: pl.isBlueStrike,
          time: state.time,
        });
        const renderX = pl.x + pl.facing * actionPose.lungeX;
        // Đao is now a single throwing blade (never dual-wield)
        const isTwinDual = false;
        const drawPlayerWeapon = () => {
          const drewRealWeapon = drawPlayerArsenalWeaponOverlay(
            ctx,
            state.arsenalSprites,
            equippedArsenalWeapon,
            renderX,
            pl.y,
            pl.facing,
            1.08 * (actionPose.targetH / 62),
            attackProg,
            pl.isBlueStrike,
            isTwinDual,
            {
              handX: actionPose.handX,
              handY: actionPose.handY,
              swingOverrideAngle: actionPose.swingOverrideAngle,
              isSpinning: pl.spinTimer > 0,
              spinAngle: pl.spinTimer > 0 ? pl.spinTimer * 24 : undefined,
              showWingGrip: false,
              time: state.time,
            }
          );
          if (!drewRealWeapon) {
            drawWeaponPropOverlay(
              ctx,
              renderX,
              pl.y,
              pl.facing,
              1.08 * (actionPose.targetH / 62),
              playerWeaponType,
              attackProg,
              pl.isBlueStrike,
              {
                handX: actionPose.handX,
                handY: actionPose.handY,
                swingOverrideAngle: actionPose.swingOverrideAngle,
                accentColor: state.costume.accentColor,
                isSpinning: pl.spinTimer > 0,
                spinAngle: pl.spinTimer > 0 ? pl.spinTimer * 24 : undefined,
                showWingGrip: false,
              }
            );
          }
        };
        // Draw far-fist weapon behind the rooster body so the real drawn fist wraps over the handle
        if (actionPose.behindBody && !actionPose.hideWeapon) {
          drawPlayerWeapon();
        }
        drewPlayerSprite = drawNpcSpriteWithFlash(
          ctx,
          state.npcSprites,
          actionPose.key,
          renderX,
          pl.y,
          pl.facing,
          1.08,
          actionPose.targetH,
          pl.hitFlashTimer > 0
        );
        if (drewPlayerSprite) {
          drawPlayerCostumeHelmet(
            ctx,
            state.costume.id,
            actionPose.key,
            renderX,
            pl.y,
            pl.facing,
            1.08 * (actionPose.targetH / 62),
            state.arsenalSprites,
            pl.hitFlashTimer > 0,
            equippedHelmet
          );
          if (!actionPose.behindBody && !actionPose.hideWeapon) {
            drawPlayerWeapon();
          }
        }
      }

      if (!drewPlayerSprite) {
        const drewFallback = drawNpcSpriteWithFlash(
          ctx,
          state.npcSprites,
          'idle',
          pl.x,
          pl.y,
          pl.facing,
          1.08,
          62,
          pl.hitFlashTimer > 0
        );
        if (drewFallback) {
          drawPlayerCostumeHelmet(
            ctx,
            state.costume.id,
            'idle',
            pl.x,
            pl.y,
            pl.facing,
            1.08,
            state.arsenalSprites,
            pl.hitFlashTimer > 0,
            equippedHelmet
          );
        }
      }

      // Healing halo wrapping up around hero when healed
      if (pl.healAuraTimer > 0) {
        const hAlpha = Math.min(1, pl.healAuraTimer * 1.4);
        drawHealingHalo(ctx, state.npcSprites, pl.x, pl.y, 1.12, state.time, hAlpha);
      }

      // Attack lock indicator subtly under feet
      if (pl.attackTimer > 0) {
        ctx.save();
        ctx.strokeStyle = pl.isBlueStrike ? '#38BDF8' : 'rgba(251, 191, 36, 0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(pl.x, pl.y, 22, 8, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Co-op badge & downed revive ring for local player
      if (state.localCoopMeta) {
        const cm = state.localCoopMeta;
        if (cm.downed) {
          const pulse = 0.65 + 0.35 * Math.sin(state.time * 7);
          ctx.save();
          ctx.strokeStyle = `rgba(251, 113, 133, ${pulse})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(pl.x, pl.y, 38, 15, 0, 0, Math.PI * 2);
          ctx.stroke();
          if (cm.reviveProgress > 0) {
            ctx.strokeStyle = '#34D399';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.ellipse(pl.x, pl.y, 38, 15, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cm.reviveProgress);
            ctx.stroke();
          }
          ctx.restore();
        }
        ctx.save();
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 3;
        const label = cm.downed ? `P${cm.slot + 1} · GỤC NGÃ` : `P${cm.slot + 1} · BẠN`;
        ctx.strokeText(label, pl.x, pl.y - 78);
        ctx.fillStyle = cm.downed ? '#FB7185' : cm.color;
        ctx.fillText(label, pl.x, pl.y - 78);
        ctx.restore();
      }
    } else if (item.kind === 'remote') {
      const rm = item.remote;
      const rmWeapon = getEquippedWeaponDef(rm.weaponId);
      const rmHelmet = getEquippedHelmetDef(rm.helmetId);
      const rmAttackProg =
        rm.attackTimer > 0 && rm.attackDuration > 0
          ? Math.max(0, Math.min(1, 1 - rm.attackTimer / rm.attackDuration))
          : 0;

      // Ground team ring in teammate's distinct color
      ctx.save();
      ctx.strokeStyle = rm.downed ? 'rgba(251, 113, 133, 0.9)' : `${rm.color}CC`;
      ctx.fillStyle = rm.downed ? 'rgba(251, 113, 133, 0.16)' : `${rm.color}22`;
      ctx.lineWidth = rm.downed ? 3 : 2.5;
      ctx.beginPath();
      ctx.ellipse(rm.x, rm.y, rm.downed ? 38 : 26, rm.downed ? 15 : 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (rm.downed && rm.reviveProgress > 0) {
        ctx.strokeStyle = '#34D399';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(rm.x, rm.y, 38, 15, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * rm.reviveProgress);
        ctx.stroke();
      }
      ctx.restore();

      const rmHeavy =
        rmWeapon.category === 'sword' &&
        (rmWeapon.targetHeight >= 18 || rmWeapon.knockbackMult >= 1.32);
      const rmWType: 'sword' | 'katana' | 'spear' | 'greatsword' | 'twinblade' =
        rm.activeWeapon === 'spear' || rmWeapon.category === 'spear'
          ? 'spear'
          : rm.activeWeapon === 'greatsword' || rmHeavy || rmWeapon.category === 'axe' || rmWeapon.category === 'hammer'
          ? 'greatsword'
          : rm.activeWeapon === 'twinblade' || rmWeapon.category === 'dagger'
          ? 'twinblade'
          : rm.costumeId === 'ninja'
          ? 'katana'
          : 'sword';

      let rmSpriteKey: NpcSpriteKey = 'idle';
      let rmTargetH = 62;
      let rmRenderX = rm.x;
      let rmHandX = 19;
      let rmHandY = -16.5;
      let rmSwingAngle: number | undefined;
      let rmBehind = false;

      if (rm.downed) {
        rmSpriteKey = 'flatOpen';
        rmTargetH = 30;
      } else if (rm.shockTimer > 0) {
        rmSpriteKey = Math.floor(state.time * 24) % 2 === 0 ? 'shock1' : 'shock2';
        rmTargetH = 66;
      } else if (rm.dodgeTimer > 0) {
        const dp = 1 - rm.dodgeTimer / 0.19;
        rmSpriteKey = dp < 0.25 ? 'dash1' : dp < 0.5 ? 'dash2' : dp < 0.75 ? 'dash3' : 'dash4';
      } else if (rm.hurtSpriteTimer > 0) {
        rmSpriteKey = 'reelBack';
      } else {
        const isMoving = Math.hypot(rm.vx, rm.vy) > 2;
        const ap = getPlayerWeaponActionSprite({
          weaponType: rmWType,
          walkPhase: rm.walkPhase,
          attackProgress: rmAttackProg,
          isSpinning: rm.spinTimer > 0,
          isMoving,
          isBlueStrike: rm.isBlueStrike,
          time: state.time,
        });
        rmSpriteKey = ap.key;
        rmTargetH = ap.targetH;
        rmRenderX = rm.x + rm.facing * ap.lungeX;
        rmHandX = ap.handX;
        rmHandY = ap.handY;
        rmSwingAngle = ap.swingOverrideAngle;
        rmBehind = Boolean(ap.behindBody);
      }

      const drawRmWeapon = () => {
        if (rm.downed || rm.dodgeTimer > 0 || rm.shockTimer > 0) return;
        drawPlayerArsenalWeaponOverlay(
          ctx,
          state.arsenalSprites,
          rmWeapon,
          rmRenderX,
          rm.y,
          rm.facing,
          1.05 * (rmTargetH / 62),
          rmAttackProg,
          rm.isBlueStrike,
          false,
          {
            handX: rmHandX,
            handY: rmHandY,
            swingOverrideAngle: rmSwingAngle,
            isSpinning: rm.spinTimer > 0,
            spinAngle: rm.spinTimer > 0 ? rm.spinTimer * 24 : undefined,
            showWingGrip: false,
            time: state.time,
          }
        );
      };

      if (rmBehind) drawRmWeapon();
      const drewRm = drawNpcSpriteWithFlash(
        ctx,
        state.npcSprites,
        rmSpriteKey,
        rmRenderX,
        rm.y,
        rm.facing,
        1.05,
        rmTargetH,
        rm.hitFlashTimer > 0
      );
      if (drewRm && !rm.downed && rm.dodgeTimer <= 0 && rm.shockTimer <= 0) {
        drawPlayerCostumeHelmet(
          ctx,
          rm.costumeId,
          rmSpriteKey,
          rmRenderX,
          rm.y,
          rm.facing,
          1.05 * (rmTargetH / 62),
          state.arsenalSprites,
          rm.hitFlashTimer > 0,
          rmHelmet
        );
      }
      if (!rmBehind) drawRmWeapon();

      if (rm.healAuraTimer > 0) {
        drawHealingHalo(ctx, state.npcSprites, rm.x, rm.y, 1.06, state.time, Math.min(1, rm.healAuraTimer * 1.4));
      }
      if (rm.shieldActive) {
        ctx.save();
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(rm.x, rm.y - 28, 30, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Teammate name + HP bar above head
      const barW = 46;
      const barY = rm.downed ? rm.y - 44 : rm.y - 74;
      const pct = Math.max(0, Math.min(1, rm.hp / Math.max(1, rm.maxHp)));
      ctx.save();
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 3;
      const tag = rm.downed ? `CỨU P${rm.slot + 1}!` : `P${rm.slot + 1} · ${rm.name}`;
      ctx.strokeText(tag, rm.x, barY - 4);
      ctx.fillStyle = rm.downed ? '#FDE047' : rm.color;
      ctx.fillText(tag, rm.x, barY - 4);
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillRect(rm.x - barW / 2 - 1, barY, barW + 2, 6);
      ctx.fillStyle = rm.downed ? '#FB7185' : rm.color;
      ctx.fillRect(rm.x - barW / 2, barY + 1, barW * (rm.downed ? rm.reviveProgress : pct), 4);
      ctx.restore();
    }
  }

  // 5. Multi-Frame Weapon Attack VFX (npc_1336/1338/1340, npc_1370/1372, npc_1349/1352/1355, npc_1378/1381)
  // Nearly all crescent slash PNGs face LEFT (-X) with their bright convex leading edge near x=0.05
  // and their bottom flame edge touching y=0.95 (the ground).
  // Skipping the interleaved narrow tip-fragment PNGs (1337/1339/1341, 1371/1373) and ground-dot frames
  // matches the exact crisp 2-3 frame crescent sweep seen in the original gameplay video.
  const SLASH_SEQUENCES: Record<
    WeaponSlashStyle,
    {
      frames: NpcSpriteKey[];
      pointsLeft?: boolean;
      heightMult: number;
      anchorX: number;
      anchorY: number;
      additive?: boolean;
      alignLeading?: boolean;
      leadDist?: number;
      bottomAlign?: boolean;
    }
  > = {
    blue_slash: {
      frames: ['fxBlueSlash1', 'fxBlueSlash3', 'fxBlueSlash5'],
      pointsLeft: true,
      heightMult: 1.48,
      anchorX: 0.05,
      anchorY: 0.96,
      alignLeading: true,
      leadDist: 56,
      bottomAlign: true,
    },
    red_slash: {
      frames: ['fxRedSlash1', 'fxRedSlash3'],
      pointsLeft: true,
      heightMult: 1.46,
      anchorX: 0.05,
      anchorY: 0.96,
      alignLeading: true,
      leadDist: 52,
      bottomAlign: true,
    },
    blue_thrust: {
      frames: ['fxBlueThrust1', 'fxBlueThrust2', 'fxBlueThrust3', 'fxBlueThrust4', 'fxBlueThrust5', 'fxBlueThrust6', 'fxBlueThrust7'],
      pointsLeft: true,
      heightMult: 0.94,
      anchorX: 1.04,
      anchorY: 0.5,
    },
    red_thrust: {
      frames: ['fxRedThrust1', 'fxRedThrust2', 'fxRedThrust3', 'fxRedThrust4'],
      pointsLeft: true,
      heightMult: 0.96,
      anchorX: 1.04,
      anchorY: 0.5,
    },
    cyan_spear: {
      frames: ['fxCyanSpear1', 'fxCyanSpear2', 'fxCyanSpear3', 'fxCyanLance1', 'fxCyanLance2', 'fxCyanLance3'],
      pointsLeft: true,
      heightMult: 0.92,
      anchorX: 1.02,
      anchorY: 0.5,
    },
    blue_heavy: {
      frames: ['fxBlueSlamArc', 'fxBlueHeavyArc1', 'fxBlueHeavyArc2'],
      pointsLeft: true,
      heightMult: 1.62,
      anchorX: 0.05,
      anchorY: 0.96,
      alignLeading: true,
      leadDist: 62,
      bottomAlign: true,
    },
    red_heavy: {
      frames: ['fxRedSlamArc', 'fxRedHeavyArc'],
      pointsLeft: true,
      heightMult: 1.62,
      anchorX: 0.05,
      anchorY: 0.96,
      alignLeading: true,
      leadDist: 62,
      bottomAlign: true,
    },
    blue_slam: {
      frames: ['fxBlueSlamArc', 'fxBlueHeavyArc1'],
      pointsLeft: true,
      heightMult: 1.58,
      anchorX: 0.05,
      anchorY: 0.96,
      alignLeading: true,
      leadDist: 60,
      bottomAlign: true,
    },
    red_slam: {
      frames: ['fxRedSlamArc', 'fxRedHeavyArc'],
      pointsLeft: true,
      heightMult: 1.58,
      anchorX: 0.05,
      anchorY: 0.96,
      alignLeading: true,
      leadDist: 60,
      bottomAlign: true,
    },
    white_flurry: {
      frames: ['fxWhiteLance1', 'fxWhiteCross1', 'fxWhiteCross2'],
      pointsLeft: false,
      heightMult: 1.12,
      anchorX: 0.14,
      anchorY: 0.5,
      additive: true,
    },
    cyan_double: {
      frames: ['fxBlueSlash1', 'fxBlueSlash3', 'fxBlueSlash5'],
      pointsLeft: true,
      heightMult: 1.6,
      anchorX: 0.05,
      anchorY: 0.96,
      alignLeading: true,
      leadDist: 62,
      bottomAlign: true,
    },
    wolf_claw: {
      frames: ['fxWolfClaw1', 'fxWolfClaw2', 'fxWolfStreak1', 'fxWolfStreak2', 'fxWolfStreak3'],
      pointsLeft: true,
      heightMult: 1.5,
      anchorX: 0.88,
      anchorY: 0.54,
    },
    wolf_roar: {
      frames: ['fxWolfHead1', 'fxWolfBurstWall', 'fxWolfHead2', 'fxWolfWave1', 'fxWolfWave2', 'fxWolfErupt'],
      pointsLeft: true,
      heightMult: 1.46,
      anchorX: 0.94,
      anchorY: 0.52,
    },
    cyan_jaw: {
      frames: ['fxCyanJaw1', 'fxCyanJaw2', 'fxCyanJaw3', 'fxCyanJaw4'],
      heightMult: 1.22,
      anchorX: 0.5,
      anchorY: 0.86,
    },
    red_jaw: {
      frames: ['fxRedJaw1', 'fxRedJaw2', 'fxRedJaw3', 'fxRedJaw4'],
      heightMult: 1.25,
      anchorX: 0.5,
      anchorY: 0.86,
    },
    spin_dome: {
      frames: ['fxSpinDome1', 'fxSpinDome2', 'fxSpinDome3', 'fxSpinDome4', 'fxSpinDome5', 'fxSpinDome6'],
      heightMult: 1.56,
      anchorX: 0.5,
      anchorY: 0.62,
    },
    white_whip: {
      frames: ['fxBlueSlash1', 'fxBlueSlash3', 'fxBlueSlash5'],
      pointsLeft: true,
      heightMult: 1.46,
      anchorX: 0.05,
      anchorY: 0.96,
      alignLeading: true,
      leadDist: 56,
      bottomAlign: true,
    },
  };

  for (const s of state.slashes) {
    const t = Math.max(0, s.life / s.maxLife);
    const prog = Math.max(0, Math.min(1, 1 - t));
    ctx.save();
    ctx.translate(s.x, s.y - 24);
    ctx.globalAlpha = prog < 0.68 ? 1 : Math.max(0, (1 - prog) / 0.32);

    const style: WeaponSlashStyle =
      s.vfxStyle ??
      (s.isSpin
        ? 'spin_dome'
        : s.weaponKind === 'spear'
        ? s.isBlue
          ? 'cyan_spear'
          : 'blue_thrust'
        : s.weaponKind === 'greatsword'
        ? s.isBlue
          ? 'wolf_roar'
          : 'blue_heavy'
        : s.weaponKind === 'twinblade'
        ? s.isBlue
          ? 'cyan_double'
          : 'white_flurry'
        : 'blue_slash');

    const seqDef = SLASH_SEQUENCES[style];
    const fIdx = Math.min(seqDef.frames.length - 1, Math.floor(prog * seqDef.frames.length));
    const frameKey = seqDef.frames[fIdx];
    const frameImg = state.npcSprites?.[frameKey];
    let drewSpriteFx = false;

    if (frameImg && frameImg.complete && frameImg.naturalWidth > 0) {
      drewSpriteFx = true;
      ctx.save();
      if (seqDef.additive) {
        ctx.globalCompositeOperation = 'lighter';
      }
      if (s.isSpin || style === 'spin_dome') {
        const dh = s.radius * 1.62;
        const dw = frameImg.naturalWidth * (dh / frameImg.naturalHeight);
        ctx.drawImage(frameImg, -dw / 2, -dh * 0.58 + 20, dw, dh);
      } else if (style === 'cyan_jaw' || style === 'red_jaw') {
        const targetH = Math.max(58, s.radius * seqDef.heightMult);
        const targetW = frameImg.naturalWidth * (targetH / frameImg.naturalHeight);
        ctx.drawImage(
          frameImg,
          s.facing * 26 - targetW * seqDef.anchorX,
          24 - targetH * seqDef.anchorY,
          targetW,
          targetH
        );
      } else if (seqDef.alignLeading) {
        // Flip left-facing crescent so convex leading edge faces FORWARD (-X in flipped space).
        // Anchor leading edge directly at -leadDist and bottom edge right on the ground line (s.y + 4)
        // so frames 1->2->3 expand naturally behind the arc instead of jumping forward/backward.
        ctx.scale(-s.facing, 1);
        const baseH = s.radius * seqDef.heightMult;
        const targetH = Math.max(84, Math.min(s.isBlue ? 128 : 114, baseH));
        const targetW = frameImg.naturalWidth * (targetH / frameImg.naturalHeight);
        const leadDist = seqDef.leadDist ?? 56;
        const drawX = -leadDist - targetW * seqDef.anchorX;
        const drawY = seqDef.bottomAlign ? 28 - targetH * seqDef.anchorY : -targetH * seqDef.anchorY;
        ctx.drawImage(frameImg, drawX, drawY, targetW, targetH);
      } else {
        const flipX = seqDef.pointsLeft ? -s.facing : s.facing;
        ctx.scale(flipX, 1);
        const targetH = Math.max(66, s.radius * seqDef.heightMult);
        const targetW = frameImg.naturalWidth * (targetH / frameImg.naturalHeight);
        const drawX = seqDef.pointsLeft ? -targetW * seqDef.anchorX : -targetW * seqDef.anchorX + 12;
        ctx.drawImage(
          frameImg,
          drawX,
          -targetH * seqDef.anchorY,
          targetW,
          targetH
        );
      }
      ctx.restore();
    }

    // Layered wolf sparks / eyes / roar / flame accents for wolf_claw and wolf_roar (also left-facing!)
    if (style === 'wolf_claw' || style === 'wolf_roar') {
      const overlayFrames: NpcSpriteKey[] =
        style === 'wolf_claw'
          ? ['fxWolfSparks1', 'fxWolfSparks2', 'fxWolfSparks3']
          : ['fxWolfEyes', 'fxWolfRoar', 'fxWolfRoar2', 'fxWolfFlame1', 'fxWolfFlame2', 'fxWolfFlame3'];
      const ovKey = overlayFrames[Math.min(overlayFrames.length - 1, Math.floor(prog * overlayFrames.length))];
      const ovImg = state.npcSprites?.[ovKey];
      if (ovImg && ovImg.complete && ovImg.naturalWidth > 0) {
        ctx.save();
        ctx.scale(-s.facing, 1);
        ctx.globalAlpha = Math.min(0.95, t / 0.38);
        const oh = Math.max(58, s.radius * (style === 'wolf_roar' ? 1.25 : 0.95));
        const ow = ovImg.naturalWidth * (oh / ovImg.naturalHeight);
        ctx.drawImage(ovImg, -ow * 0.85, -oh * 0.56, ow, oh);
        ctx.restore();
      }
    }

    // Subtle colored accent arc when sprite is still loading
    if (!drewSpriteFx) {
      if (s.isSpin) {
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 10 * t;
        ctx.beginPath();
        ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.scale(s.facing, 1);
        ctx.strokeStyle = s.isBlue ? '#38BDF8' : s.accentColor ?? '#F8FAFC';
        ctx.lineWidth = (s.isBlue ? 14 : 9) * t;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(12, 0, s.radius, -1.05, 0.95);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  // 6. Tornadoes (npc_1465..1468 animated cyclone vortex + windArc additive glow)
  const torKeys: NpcSpriteKey[] = ['fxTornado1', 'fxTornado2', 'fxTornado3', 'fxTornado4'];
  const windKeys: NpcSpriteKey[] = ['windArc1', 'windArc2', 'windArc3', 'windArc4'];
  for (const tor of state.tornadoes) {
    ctx.save();
    ctx.translate(tor.x, tor.y);
    const alpha = Math.min(1, tor.life / 0.35);
    ctx.globalAlpha = alpha;
    const tImg = state.npcSprites?.[torKeys[Math.floor(state.time * 16) % 4]];
    if (tImg && tImg.complete && tImg.naturalWidth > 0) {
      const th = 148;
      const tw = tImg.naturalWidth * (th / tImg.naturalHeight);
      ctx.drawImage(tImg, -tw / 2, -th * 0.92, tw, th);
    } else {
      for (let i = 0; i < 6; i++) {
        const h = i * 20;
        const w = 18 + i * 7;
        const wobble = Math.sin(state.time * 24 + i) * 6;
        ctx.strokeStyle = i % 2 === 0 ? '#38BDF8' : '#E0F2FE';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.ellipse(wobble, -12 - h, w, 8, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    const wImg = state.npcSprites?.[windKeys[Math.floor(state.time * 18) % 4]];
    if (wImg && wImg.complete && wImg.naturalWidth > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha * 0.42;
      const wh = 132;
      const ww = wImg.naturalWidth * (wh / wImg.naturalHeight);
      ctx.drawImage(wImg, -ww / 2, -wh * 0.94, ww, wh);
    }
    ctx.restore();
  }

  // 7. Projectiles
  for (const proj of state.projectiles) {
    ctx.save();
    if (proj.kind === 'bomb') {
      const t = Math.min(1, proj.elapsed / proj.duration);
      const arcY = Math.sin(t * Math.PI) * 95;
      const curX = proj.startX + (proj.targetX - proj.startX) * t;
      const curY = proj.startY + (proj.targetY - proj.startY) * t - arcY;
      const dx = proj.targetX - proj.startX;
      const dy = proj.targetY - proj.startY - Math.cos(t * Math.PI) * Math.PI * 95;
      const bVar = proj.id % 7;
      const isFlash = t > 0.7 && Math.floor(state.time * 22) % 2 === 0;
      const bombSpriteKey: NpcSpriteKey =
        bVar === 0
          ? 'gearRocketFly'
          : bVar === 1
          ? isFlash
            ? 'propBombBarrelFlash'
            : 'propBombBarrel'
          : bVar === 2
          ? isFlash
            ? 'propBombCartFlash'
            : 'propBombCart'
          : bVar === 3
          ? isFlash
            ? 'propBombWheelFlash'
            : 'propBombWheel'
          : bVar === 4
          ? 'bombRedStripe'
          : bVar === 5
          ? 'bombGoldBand'
          : 'bombEggTan';
      const rocketImg = state.npcSprites?.[bombSpriteKey];
      if (rocketImg && rocketImg.complete && rocketImg.naturalWidth > 0) {
        const rh = bVar === 0 ? 20 : 28;
        const rw = rocketImg.naturalWidth * (rh / rocketImg.naturalHeight);
        ctx.translate(curX, curY);
        if (bVar === 0) {
          const ang = Math.atan2(dy, dx);
          if (dx >= 0) {
            ctx.scale(-1, 1);
            ctx.rotate(-ang);
          } else {
            ctx.rotate(ang + Math.PI);
          }
          ctx.drawImage(rocketImg, -rw / 2, -rh / 2, rw, rh);
          ctx.fillStyle = Math.floor(state.time * 24) % 2 === 0 ? '#F97316' : '#FACC15';
          ctx.beginPath();
          ctx.arc(rw * 0.52, 0, 3.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.rotate(proj.spinAngle * 0.45);
          ctx.drawImage(rocketImg, -rw / 2, -rh / 2, rw, rh);
        }
      } else {
        ctx.fillStyle = '#1E293B';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(curX, curY, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#F97316';
        ctx.beginPath();
        ctx.arc(curX + 4, curY - 7, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (proj.kind === 'magic_orb') {
      const orbColor = proj.id % 3 === 0 ? 'fxMagicPurple1' : proj.id % 3 === 1 ? 'fxMagicPink1' : 'fxMagicRed1';
      const orbImg = state.npcSprites?.[orbColor];
      if (orbImg && orbImg.complete && orbImg.naturalWidth > 0) {
        ctx.translate(proj.x, proj.y);
        ctx.rotate(proj.spinAngle * 0.5);
        const s = 32;
        ctx.drawImage(orbImg, -s / 2, -s / 2, s, s);
      } else {
        ctx.fillStyle = '#A855F7';
        ctx.strokeStyle = '#F3E8FF';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (proj.kind === 'shuriken_rain') {
      ctx.translate(proj.x, proj.y);
      const pMod = proj.id % 7;
      if (pMod === 3 || pMod === 4 || pMod === 5 || pMod === 6) {
        const ang = Math.atan2(proj.vy, proj.vx);
        ctx.rotate(ang);
        const pKey: NpcSpriteKey =
          pMod === 3
            ? 'projKunaiBlur'
            : pMod === 4
            ? 'projArrowRedBlur'
            : pMod === 5
            ? 'projArrowBlueBlur'
            : 'projHarpoonBlur';
        const pImg = state.npcSprites?.[pKey];
        if (pImg && pImg.complete && pImg.naturalWidth > 0) {
          const ph = 14;
          const pw = pImg.naturalWidth * (ph / pImg.naturalHeight);
          ctx.scale(-1, 1);
          ctx.drawImage(pImg, -pw / 2, -ph / 2, pw, ph);
        }
      } else {
        ctx.rotate(proj.spinAngle);
        const sVariant = pMod === 0 ? 'shurikenGold' : pMod === 1 ? 'shurikenRed' : 'shurikenWhite';
        const sImg = state.arsenalSprites?.[sVariant] ?? state.npcSprites?.projShurikenBlur;
        if (sImg && sImg.complete && sImg.naturalWidth > 0) {
          const size = 24;
          ctx.shadowColor = sVariant === 'shurikenGold' ? '#FACC15' : sVariant === 'shurikenRed' ? '#F43F5E' : '#C084FC';
          ctx.shadowBlur = 8;
          ctx.drawImage(sImg, -size / 2, -size / 2, size, size);
        } else {
          ctx.fillStyle = '#E2E8F0';
          ctx.strokeStyle = '#A855F7';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          for (let i = 0; i < 4; i++) {
            const ang = (i * Math.PI) / 2;
            ctx.lineTo(Math.cos(ang) * 11, Math.sin(ang) * 11);
            ctx.lineTo(Math.cos(ang + 0.45) * 4, Math.sin(ang + 0.45) * 4);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
    } else if (proj.kind === 'thrown_blade') {
      const flightAngle = Math.atan2(proj.vy, proj.vx);
      const glowColor = proj.isBlue ? '#38BDF8' : proj.accentColor ?? '#34D399';
      // 1. Sleek speed trail ribbon behind the flying Đao
      if (proj.trail && proj.trail.length > 1) {
        ctx.save();
        for (let ti = 1; ti < proj.trail.length; ti++) {
          const prev = proj.trail[ti - 1];
          const curr = proj.trail[ti];
          const ratio = ti / proj.trail.length;
          ctx.strokeStyle = glowColor;
          ctx.globalAlpha = ratio * (proj.isBlue ? 0.72 : 0.48);
          ctx.lineWidth = (proj.isBlue ? 10 : 6.5) * ratio;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.stroke();
        }
        ctx.restore();
      }
      // 2. Crisp motion-blur kunai wake + real equipped Đao sprite oriented along flight angle
      ctx.translate(proj.x, proj.y);
      ctx.rotate(flightAngle);
      const blurImg = state.npcSprites?.projKunaiBlur;
      if (blurImg && blurImg.complete && blurImg.naturalWidth > 0) {
        ctx.save();
        ctx.globalAlpha = proj.isBlue ? 0.65 : 0.4;
        const bh = proj.isBlue ? 20 : 15;
        const bw = blurImg.naturalWidth * (bh / blurImg.naturalHeight);
        ctx.drawImage(blurImg, -bw * 0.92, -bh / 2, bw, bh);
        ctx.restore();
      }
      const wImg = proj.weaponId ? state.arsenalSprites?.[proj.weaponId] : undefined;
      if (wImg && wImg.complete && wImg.naturalWidth > 0) {
        const h = proj.isBlue ? 21 : 17;
        const w = wImg.naturalWidth * (h / wImg.naturalHeight);
        ctx.save();
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = proj.isBlue ? 16 : 8;
        // Atlas weapon sprites point LEFT (-X), so flip to point forward (+X along flight)
        ctx.scale(-1, 1);
        ctx.drawImage(wImg, -w * 0.52, -h / 2, w, h);
        ctx.restore();
      } else {
        const fallbackImg = state.npcSprites?.projKunai;
        if (fallbackImg && fallbackImg.complete && fallbackImg.naturalWidth > 0) {
          const h = proj.isBlue ? 20 : 16;
          const w = fallbackImg.naturalWidth * (h / fallbackImg.naturalHeight);
          ctx.drawImage(fallbackImg, -w / 2, -h / 2, w, h);
        }
      }
    }
    ctx.restore();
  }

  // 8. Particles
  for (const pt of state.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 9. Floating combat text (use chunky white-outlined sprite digits for pure hit damage numbers)
  const bigDigits = state.uiSprites?.bigWhiteDigits;
  for (const ft of state.texts) {
    const alpha = Math.max(0, Math.min(1, (ft.life / ft.maxLife) * 1.4));
    const isNumericDamage = /^\d+$/.test(ft.text) && bigDigits && bigDigits.length === 10;
    if (isNumericDamage) {
      const digitH = Math.max(15, ft.size * 1.12);
      const widths: number[] = [];
      let totalW = 0;
      for (let i = 0; i < ft.text.length; i++) {
        const dImg = bigDigits[ft.text.charCodeAt(i) - 48];
        const w =
          dImg && dImg.complete && dImg.naturalHeight > 0
            ? (dImg.naturalWidth / dImg.naturalHeight) * digitH
            : digitH * 0.72;
        widths.push(w);
        totalW += w + 1;
      }
      ctx.save();
      ctx.globalAlpha = alpha;
      let cx = ft.x - totalW / 2;
      for (let i = 0; i < ft.text.length; i++) {
        const dImg = bigDigits[ft.text.charCodeAt(i) - 48];
        const w = widths[i];
        if (dImg && dImg.complete && dImg.naturalWidth > 0) {
          ctx.drawImage(dImg, cx, ft.y - digitH, w, digitH);
        }
        cx += w + 1;
      }
      ctx.restore();
      continue;
    }

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `800 ${ft.size}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(10, 12, 16, 0.9)';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  // 10. Cyan & Purple Lightning Bolt Strikes (npc_19..20 & npc_1509..1512)
  const boltImg = state.npcSprites?.lightningBolt;
  const flashImg = state.npcSprites?.lightningFlash;
  for (const lb of state.lightningBolts) {
    const t = Math.max(0, lb.life / lb.maxLife);
    const prog = 1 - t;
    ctx.save();
    ctx.globalAlpha = Math.min(1, t * 1.45);
    if (lb.variant === 'purple') {
      const pSeq: NpcSpriteKey[] = ['fxPurpleBolt1', 'fxPurpleBolt2', 'fxPurpleBolt3'];
      const pImg = state.npcSprites?.[pSeq[Math.min(2, Math.floor(prog * 3))]];
      const sImg = state.npcSprites?.fxPurpleBoltSplash;
      if (sImg && sImg.complete && sImg.naturalWidth > 0) {
        const sw = 88 * lb.scale;
        const sh = sImg.naturalHeight * (sw / sImg.naturalWidth);
        ctx.drawImage(sImg, lb.x - sw / 2, lb.y - sh * 0.72, sw, sh);
      }
      if (pImg && pImg.complete && pImg.naturalWidth > 0) {
        const bw = 68 * lb.scale;
        const bh = lb.y + 12;
        ctx.drawImage(pImg, lb.x - bw / 2, -12, bw, bh);
      }
    } else {
      if (flashImg && flashImg.complete && flashImg.naturalWidth > 0) {
        const fw = 76 * lb.scale * (1.1 - t * 0.2);
        const fh = 48 * lb.scale;
        ctx.drawImage(flashImg, lb.x - fw / 2, lb.y - fh * 0.72, fw, fh);
      }
      if (boltImg && boltImg.complete && boltImg.naturalWidth > 0) {
        const bw = 64 * lb.scale * (0.85 + Math.sin(state.time * 40) * 0.12);
        const bh = lb.y + 12;
        ctx.drawImage(boltImg, lb.x - bw / 2, -12, bw, bh);
      }
    }
    ctx.restore();
  }

  // 10b. Hit Starburst & White Feather Burst VFX (npc_74..78, npc_170, npc_736..740 using lighter composite)
  for (const fb of state.featherBursts) {
    const prog = Math.max(0, Math.min(1, 1 - fb.life / fb.maxLife));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(fb.x, fb.y);
    ctx.scale(fb.flip, 1);

    if (fb.withStarburst && prog < 0.34) {
      const starImg = state.npcSprites?.hitStar;
      if (starImg && starImg.complete && starImg.naturalWidth > 0) {
        const starAlpha = 1 - prog / 0.34;
        const starScale = (0.75 + prog * 1.4) * fb.scale;
        const sw = starImg.naturalWidth * starScale;
        const sh = starImg.naturalHeight * starScale;
        ctx.globalAlpha = starAlpha * 0.92;
        ctx.drawImage(starImg, -sw / 2, -sh / 2, sw, sh);
      }
      const spkImg = state.npcSprites?.sparkle;
      if (spkImg && spkImg.complete && spkImg.naturalWidth > 0) {
        const spkScale = (1.1 + prog * 1.6) * fb.scale;
        ctx.drawImage(spkImg, (-spkImg.naturalWidth * spkScale) / 2, (-spkImg.naturalHeight * spkScale) / 2, spkImg.naturalWidth * spkScale, spkImg.naturalHeight * spkScale);
      }
    }

    const fKey: NpcSpriteKey =
      prog < 0.25 ? 'feather1' : prog < 0.5 ? 'feather2' : prog < 0.75 ? 'feather3' : 'feather4';
    const fImg = state.npcSprites?.[fKey];
    if (fImg && fImg.complete && fImg.naturalWidth > 0) {
      const fAlpha = Math.max(0, 1 - Math.max(0, prog - 0.35) / 0.65);
      const fw = fImg.naturalWidth * fb.scale * 0.78;
      const fh = fImg.naturalHeight * fb.scale * 0.78;
      ctx.globalAlpha = fAlpha * 0.9;
      ctx.drawImage(fImg, -fw / 2, -fh / 2, fw, fh);
    }

    // Subtle swirling drift feather wisps (npc_736..740)
    const driftKeys: NpcSpriteKey[] = [
      'featherDrift1',
      'featherDrift2',
      'featherDrift3',
      'featherDrift4',
      'featherDrift5',
    ];
    const dImg = state.npcSprites?.[driftKeys[Math.min(4, Math.floor(prog * 5))]];
    if (dImg && dImg.complete && dImg.naturalWidth > 0) {
      const dAlpha = Math.max(0, 1 - prog);
      const dw = dImg.naturalWidth * fb.scale * 0.7;
      const dh = dImg.naturalHeight * fb.scale * 0.7;
      ctx.globalAlpha = dAlpha * 0.65;
      ctx.drawImage(dImg, -dw / 2, -dh / 2 - prog * 14, dw, dh);
    }

    ctx.restore();
  }

  // 10c. Expanding Shockwave Rings (inter_170) for Blue Strikes, Dodge, Weapon Swaps, Explosions
  const ringImg = state.uiSprites?.shockwaveRing;
  for (const rw of state.ringWaves ?? []) {
    const prog = Math.max(0, Math.min(1, 1 - rw.life / rw.maxLife));
    const radius = rw.startRadius + (rw.endRadius - rw.startRadius) * prog;
    const alpha = Math.max(0, (1 - prog) * 0.85);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha;
    if (ringImg && ringImg.complete && ringImg.naturalWidth > 0) {
      const rx = radius * 2;
      const ry = radius * 0.92; // ground perspective ellipse
      ctx.drawImage(ringImg, rw.x - rx / 2, rw.y - ry / 2, rx, ry);
    } else {
      ctx.strokeStyle = rw.colorTint === 'gold' ? '#FACC15' : '#38BDF8';
      ctx.lineWidth = 4 * (1 - prog);
      ctx.beginPath();
      ctx.ellipse(rw.x, rw.y, radius, radius * 0.46, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 10d. Explosion Sequences (boomA..D) + additive Smoke Puffs (npc_720..724)
  for (const ex of state.explosions ?? []) {
    const prog = Math.max(0, Math.min(1, 1 - ex.life / ex.maxLife));
    const seq: NpcSpriteKey[] =
      ex.variant === 'B'
        ? ['boomB1', 'boomB2', 'boomB3', 'boomB4', 'boomB5', 'boomB6', 'boomB7']
        : ex.variant === 'C'
        ? ['boomC1', 'boomC2', 'boomC3', 'boomC4', 'boomC5', 'boomC6']
        : ex.variant === 'D'
        ? ['boomD1', 'boomD2', 'boomD3', 'boomD4', 'boomD5', 'boomD6']
        : ['boomA1', 'boomA2', 'boomA3', 'boomA4', 'boomA5', 'boomA6'];
    const frameKey = seq[Math.min(seq.length - 1, Math.floor(prog * seq.length))];
    const img = state.npcSprites?.[frameKey];
    if (img && img.complete && img.naturalWidth > 0) {
      const targetH = 128 * ex.scale;
      const w = img.naturalWidth * (targetH / img.naturalHeight);
      ctx.save();
      ctx.globalAlpha = prog > 0.8 ? Math.max(0, (1 - prog) / 0.2) : 0.96;
      ctx.drawImage(img, ex.x - w / 2, ex.y - targetH * 0.88, w, targetH);
      ctx.restore();
    }
    if (prog < 0.72) {
      const sSeq: NpcSpriteKey[] = ['smokeCloud1', 'smokeCloud2', 'smokeCloud3', 'smokeCloud4', 'smokeCloud5'];
      const sImg = state.npcSprites?.[sSeq[Math.min(4, Math.floor((prog / 0.72) * 5))]];
      if (sImg && sImg.complete && sImg.naturalWidth > 0) {
        const sh = 92 * ex.scale;
        const sw = sImg.naturalWidth * (sh / sImg.naturalHeight);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.52 * (1 - prog / 0.72);
        ctx.drawImage(sImg, ex.x - sw / 2, ex.y - sh * 0.82 - prog * 18, sw, sh);
        ctx.restore();
      }
    }
    const craterImg = state.npcSprites?.smokeCraterGray;
    if (craterImg && craterImg.complete && craterImg.naturalWidth > 0 && prog > 0.2) {
      const cw = 84 * ex.scale;
      const ch = craterImg.naturalHeight * (cw / craterImg.naturalWidth);
      ctx.save();
      ctx.globalAlpha = Math.max(0, 0.58 * (1 - (prog - 0.2) / 0.8));
      ctx.drawImage(craterImg, ex.x - cw / 2, ex.y - ch * 0.62, cw, ch);
      ctx.restore();
    }
  }

  // 10e. Red Ground Shockwaves & Red Radiant Starbursts (npc_865..868, npc_852..856)
  for (const rs of state.redShockwaves ?? []) {
    const prog = Math.max(0, Math.min(1, 1 - rs.life / rs.maxLife));
    const swKeys: NpcSpriteKey[] = ['redShockwave1', 'redShockwave2', 'redShockwave3', 'redShockwave4'];
    const swImg = state.npcSprites?.[swKeys[Math.min(3, Math.floor(prog * 4))]];
    if (swImg && swImg.complete && swImg.naturalWidth > 0) {
      const sh = 74 * rs.scale;
      const sw = swImg.naturalWidth * (sh / swImg.naturalHeight);
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - prog * 0.55);
      ctx.drawImage(swImg, rs.x - sw / 2, rs.y - sh * 0.65, sw, sh);
      ctx.restore();
    }
    if (rs.withBurst && prog < 0.75) {
      const bProg = prog / 0.75;
      const rbKeys: NpcSpriteKey[] = ['redBurst1', 'redBurst2', 'redBurst3', 'redBurst4', 'redBurst5'];
      const rbImg = state.npcSprites?.[rbKeys[Math.min(4, Math.floor(bProg * 5))]];
      if (rbImg && rbImg.complete && rbImg.naturalWidth > 0) {
        const bh = 96 * rs.scale;
        const bw = rbImg.naturalWidth * (bh / rbImg.naturalHeight);
        ctx.save();
        ctx.globalAlpha = 1 - bProg * 0.45;
        ctx.drawImage(rbImg, rs.x - bw / 2, rs.y - bh * 0.85, bw, bh);
        ctx.restore();
      }
    }
  }

  // 10f. Green Healing Radiant Starbursts (npc_823..826)
  for (const hb of state.healBursts ?? []) {
    const prog = Math.max(0, Math.min(1, 1 - hb.life / hb.maxLife));
    const hbKeys: NpcSpriteKey[] = ['healBurst1', 'healBurst2', 'healBurst3', 'healBurst4'];
    const hbImg = state.npcSprites?.[hbKeys[Math.min(3, Math.floor(prog * 4))]];
    if (hbImg && hbImg.complete && hbImg.naturalWidth > 0) {
      const hh = 110 * hb.scale;
      const hw = hbImg.naturalWidth * (hh / hbImg.naturalHeight);
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - prog * 0.5);
      ctx.drawImage(hbImg, hb.x - hw / 2, hb.y - hh * 0.85, hw, hh);
      ctx.restore();
    }
  }

  // 10g. Additive Impact Nova Flashes (npc_620 / npc_625)
  for (const hn of state.hitNovas ?? []) {
    const prog = Math.max(0, Math.min(1, 1 - hn.life / hn.maxLife));
    const img = state.npcSprites?.[hn.variant === 1 ? 'impactNova1' : 'impactNova2'];
    if (!img || !img.complete || img.naturalWidth === 0) continue;
    const nh = (56 + prog * 34) * hn.scale;
    const nw = img.naturalWidth * (nh / img.naturalHeight);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.max(0, 1 - prog);
    ctx.translate(hn.x, hn.y);
    ctx.rotate(hn.angle);
    ctx.drawImage(img, -nw / 2, -nh / 2, nw, nh);
    ctx.restore();
  }

  // 10h. Magic Orb Impacts, Cyan Starbursts & White Novas (npc_1478..1486, npc_1388..1389, npc_1364..1365)
  for (const mi of state.magicImpacts ?? []) {
    const prog = Math.max(0, Math.min(1, 1 - mi.life / mi.maxLife));
    let seq: NpcSpriteKey[];
    if (mi.color === 'purple') seq = ['fxMagicPurple1', 'fxMagicPurple2', 'fxMagicPurple3'];
    else if (mi.color === 'red') seq = ['fxMagicRed1', 'fxMagicRed2', 'fxMagicRed3'];
    else if (mi.color === 'pink') seq = ['fxMagicPink1', 'fxMagicPink2', 'fxMagicPink3'];
    else if (mi.color === 'cyan_star') seq = ['fxCyanStar1', 'fxCyanStar2'];
    else seq = ['fxWhiteNova1', 'fxWhiteNova2'];
    const img = state.npcSprites?.[seq[Math.min(seq.length - 1, Math.floor(prog * seq.length))]];
    if (img && img.complete && img.naturalWidth > 0) {
      const h = (84 + prog * 26) * mi.scale;
      const w = img.naturalWidth * (h / img.naturalHeight);
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - prog * 0.45);
      ctx.drawImage(img, mi.x - w / 2, mi.y - h / 2, w, h);
      ctx.restore();
    }
  }

  // 10i. Purple Arcane Flame Pillars (npc_1513..1517)
  for (const ap of state.arcanePillars ?? []) {
    if (ap.kind !== 'flame') continue;
    const prog = Math.max(0, Math.min(1, 1 - ap.life / ap.maxLife));
    const fSeq: NpcSpriteKey[] = [
      'fxArcaneFlame1',
      'fxArcaneFlame2',
      'fxArcaneFlame3',
      'fxArcaneFlame4',
      'fxArcaneFlame5',
    ];
    const fImg = state.npcSprites?.[fSeq[Math.min(4, Math.floor(prog * 5))]];
    if (fImg && fImg.complete && fImg.naturalWidth > 0) {
      const fh = 112 * ap.scale;
      const fw = fImg.naturalWidth * (fh / fImg.naturalHeight);
      ctx.save();
      ctx.globalAlpha = prog > 0.72 ? Math.max(0, (1 - prog) / 0.28) : 0.94;
      ctx.drawImage(fImg, ap.x - fw / 2, ap.y - fh * 0.94, fw, fh);
      ctx.restore();
    }
  }

  // 10j. Shield Block Crescent Bursts (npc_1523..1524)
  for (const sh of state.shieldHits ?? []) {
    const prog = Math.max(0, Math.min(1, 1 - sh.life / sh.maxLife));
    const sImg = state.npcSprites?.[prog < 0.5 ? 'fxShieldBlock1' : 'fxShieldBlock2'];
    if (sImg && sImg.complete && sImg.naturalWidth > 0) {
      const h = 76 * sh.scale;
      const w = sImg.naturalWidth * (h / sImg.naturalHeight);
      ctx.save();
      ctx.translate(sh.x, sh.y - 26);
      ctx.scale(sh.facing, 1);
      ctx.globalAlpha = Math.max(0, 1 - prog * 0.45);
      ctx.drawImage(sImg, -w * 0.3, -h / 2, w, h);
      ctx.restore();
    }
  }

  // 10k. Meteor / Fireball / Anvil / Boulder / Log Drum / Giant Fist & Foot Sky Drops (npc_1422..1436, 1469..1472)
  for (const md of state.meteorDrops ?? []) {
    const prog = Math.max(0, Math.min(1, 1 - md.life / md.maxLife));
    const isImpact = prog >= 0.7;
    if (!isImpact) {
      const fallT = prog / 0.7;
      const curX = md.startX + (md.x - md.startX) * fallT;
      const curY = md.startY + (md.y - md.startY) * fallT;
      const keyMap: Record<typeof md.kind, NpcSpriteKey> = {
        meteor: 'fxMeteorFireball',
        anvil: 'propAnvilBlur',
        boulder: 'propBoulderBlur',
        log_drum: 'propLogDrumBlur',
        giant_fist: 'fxGiantFistBlur',
        giant_foot: fallT > 0.5 ? 'fxGiantFootBlur2' : 'fxGiantFootBlur1',
      };
      const img = state.npcSprites?.[keyMap[md.kind]];
      if (img && img.complete && img.naturalWidth > 0) {
        const h = (md.kind === 'giant_fist' || md.kind === 'giant_foot' ? 110 : 72) * md.scale;
        const w = img.naturalWidth * (h / img.naturalHeight);
        ctx.save();
        if (md.kind === 'giant_fist' || md.kind === 'giant_foot') {
          const lineImg = state.npcSprites?.[md.kind === 'giant_fist' ? 'fxGiantFistLine' : 'fxGiantFootLine'];
          if (lineImg && lineImg.complete && lineImg.naturalWidth > 0) {
            ctx.drawImage(lineImg, curX - w * 0.4, curY - h * 1.4, w * 0.8, h * 1.1);
          }
        }
        ctx.drawImage(img, curX - w / 2, curY - h * 0.85, w, h);
        ctx.restore();
      }
    } else {
      const impT = (prog - 0.7) / 0.3;
      const mSeq: NpcSpriteKey[] = ['fxMeteorSplash1', 'fxMeteorSplash2', 'fxMeteorSplash3'];
      const sImg = state.npcSprites?.[mSeq[Math.min(2, Math.floor(impT * 3))]];
      if (md.kind === 'giant_fist' || md.kind === 'giant_foot') {
        const gKey: NpcSpriteKey =
          md.kind === 'giant_fist'
            ? impT < 0.45
              ? 'fxGiantFist1'
              : 'fxGiantFist2'
            : impT < 0.45
            ? 'fxGiantFoot1'
            : 'fxGiantFoot2';
        const gImg = state.npcSprites?.[gKey];
        if (gImg && gImg.complete && gImg.naturalWidth > 0) {
          const gh = 112 * md.scale;
          const gw = gImg.naturalWidth * (gh / gImg.naturalHeight);
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - impT * 0.55);
          ctx.drawImage(gImg, md.x - gw / 2, md.y - gh * 0.86, gw, gh);
          ctx.restore();
        }
      }
      if (md.kind === 'meteor' && sImg && sImg.complete && sImg.naturalWidth > 0) {
        const h = 110 * md.scale;
        const w = sImg.naturalWidth * (h / sImg.naturalHeight);
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - impT * 0.5);
        ctx.drawImage(sImg, md.x - w / 2, md.y - h * 0.82, w, h);
        ctx.restore();
      } else {
        const pSeq: NpcSpriteKey[] = ['fxDustPlume1', 'fxDustPlume2', 'fxDustPlume3'];
        const pImg = state.npcSprites?.[pSeq[Math.min(2, Math.floor(impT * 3))]];
        if (pImg && pImg.complete && pImg.naturalWidth > 0) {
          const h = 88 * md.scale;
          const w = pImg.naturalWidth * (h / pImg.naturalHeight);
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - impT * 0.65);
          ctx.drawImage(pImg, md.x - w / 2, md.y - h * 0.82, w, h);
          ctx.restore();
        }
      }
    }
  }

  // 10l. Rolling Arena Props (npc_1443..1449: Logs, Snowball, Spike Rollers)
  for (const rp of state.rollingProps ?? []) {
    const fadeAlpha = rp.life < 0.35 ? Math.max(0, rp.life / 0.35) : 0.96;
    drawGroundShadow(ctx, shadowImg, rp.x, rp.y, 26 * rp.scale, 8 * rp.scale, 0.35 * fadeAlpha);
    let key: NpcSpriteKey;
    const frameIdx = Math.floor(state.time * 14) % 3;
    if (rp.kind === 'log') {
      key = (['propRollLog1', 'propRollLog2', 'propRollLog3'] as NpcSpriteKey[])[frameIdx];
    } else if (rp.kind === 'spike_roller') {
      key = (['propSpikeRoller1', 'propSpikeRoller2', 'propSpikeRoller3'] as NpcSpriteKey[])[frameIdx];
    } else {
      key = 'propSnowball';
    }
    const img = state.npcSprites?.[key];
    if (img && img.complete && img.naturalWidth > 0) {
      const h = (rp.kind === 'snowball' ? 54 : 58) * rp.scale;
      const w = img.naturalWidth * (h / img.naturalHeight);
      ctx.save();
      ctx.globalAlpha = fadeAlpha;
      ctx.translate(rp.x, rp.y - h * 0.48);
      if (rp.kind === 'snowball') {
        ctx.rotate((rp.x / 24) * (rp.vx >= 0 ? 1 : -1));
      } else if (rp.vx < 0) {
        ctx.scale(-1, 1);
      }
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      ctx.restore();
    }
  }

  // 11. Authentic Combat Effect Sprite Popups (CRITICAL, SHIELD, HP RECOVERY, BONUS GOLD, etc.)
  for (const sp of state.spritePopups) {
    const img = state.effectImages?.[sp.spriteKey];
    if (!img || !img.complete || img.naturalWidth === 0) continue;
    const progress = 1 - sp.life / sp.maxLife;
    const popScale = progress < 0.14 ? 0.75 + (progress / 0.14) * 0.35 : 1.0;
    const drawW = img.naturalWidth * sp.scale * popScale;
    const drawH = img.naturalHeight * sp.scale * popScale;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, (sp.life / sp.maxLife) * 1.6));
    ctx.drawImage(img, sp.x - drawW / 2, sp.y - drawH / 2, drawW, drawH);
    ctx.restore();
  }

  // 12. Floating Cyan COMBO Counter on Arena (inter_133..154) when combo >= 2
  const combo = state.player.combo;
  const comboImg = state.uiSprites?.labelComboCyan;
  const comboDigits = state.uiSprites?.comboDigits;
  if (combo >= 2 && comboImg && comboImg.complete && comboImg.naturalWidth > 0 && comboDigits) {
    const popT = Math.max(0, state.comboPopTimer ?? 0);
    const popScale = 1 + popT * 1.45;
    const anchorX = CANVAS_WIDTH - 26;
    const anchorY = 92;
    const digitsStr = String(combo);
    const digitH = 38;
    const comboH = 22;

    ctx.save();
    ctx.translate(anchorX, anchorY);
    ctx.scale(popScale, popScale);

    // Measure total digit row width right-aligned
    let totalDigitW = 0;
    const digitWidths: number[] = [];
    for (const ch of digitsStr) {
      const idx = ch.charCodeAt(0) - 48;
      const dImg = comboDigits[idx];
      const w = dImg && dImg.complete && dImg.naturalHeight > 0 ? (dImg.naturalWidth / dImg.naturalHeight) * digitH : 22;
      digitWidths.push(w);
      totalDigitW += w + 1;
    }

    const comboW = (comboImg.naturalWidth / comboImg.naturalHeight) * comboH;
    const rowWidth = Math.max(comboW, totalDigitW);

    // Subtle soft white glow bloom masks on combo pulse
    const glowMask = state.uiSprites?.comboGlowMask;
    const glowDigits = state.uiSprites?.comboGlowDigits;
    if (glowMask && glowMask.complete && glowMask.naturalWidth > 0) {
      ctx.save();
      ctx.globalAlpha = 0.28 + popT * 1.6;
      const gw = comboW * 1.16;
      const gh = comboH * 1.24;
      ctx.drawImage(glowMask, -rowWidth / 2 - gw / 2, -comboH - 4 - gh * 0.1, gw, gh);
      ctx.restore();
    }

    // Draw digits
    let cursorX = -rowWidth / 2 - totalDigitW / 2;
    for (let i = 0; i < digitsStr.length; i++) {
      const idx = digitsStr.charCodeAt(i) - 48;
      const dImg = comboDigits[idx];
      const gImg = glowDigits?.[idx];
      const dw = digitWidths[i];
      if (gImg && gImg.complete && gImg.naturalWidth > 0 && popT > 0.01) {
        ctx.save();
        ctx.globalAlpha = Math.min(0.85, popT * 3.2);
        ctx.drawImage(gImg, cursorX - 3, 2 - 3, dw + 6, digitH + 6);
        ctx.restore();
      }
      if (dImg && dImg.complete && dImg.naturalWidth > 0) {
        ctx.drawImage(dImg, cursorX, 2, dw, digitH);
      }
      cursorX += dw + 1;
    }

    // Draw cyan COMBO label above digits
    ctx.drawImage(comboImg, -rowWidth / 2 - comboW / 2, -comboH - 2, comboW, comboH);
    ctx.restore();
  }

  ctx.restore();
}

export function renderHeroPreview(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  costume: CostumeDef,
  time: number,
  npcSprites?: Partial<Record<NpcSpriteKey, HTMLImageElement>>,
  weaponDef?: ArsenalWeaponDef,
  arsenalSprites?: Record<string, HTMLImageElement>,
  helmetDef?: ArsenalHelmetDef
) {
  ctx.clearRect(0, 0, width, height);
  const cx = width * 0.43;
  const cy = height * 0.82;
  const scale = Math.min(width, height) / 100;

  drawGreenGroundAura(ctx, npcSprites, cx, cy, scale * 1.06, time, 0.95);

  const resolvedWeapon = weaponDef ?? getEquippedWeaponDef(undefined);
  const isHeavyPreviewSword =
    resolvedWeapon.category === 'sword' &&
    (resolvedWeapon.targetHeight >= 18 || resolvedWeapon.knockbackMult >= 1.32);
  const previewWeapon: 'sword' | 'katana' | 'spear' | 'greatsword' | 'twinblade' =
    resolvedWeapon.category === 'spear'
      ? 'spear'
      : isHeavyPreviewSword ||
        resolvedWeapon.category === 'axe' ||
        resolvedWeapon.category === 'hammer'
      ? 'greatsword'
      : resolvedWeapon.category === 'dagger'
      ? 'twinblade'
      : costume.id === 'ninja'
      ? 'katana'
      : 'sword';

  const action = getPlayerWeaponActionSprite({
    weaponType: previewWeapon,
    walkPhase: time * 2.4,
    attackProgress: 0,
    isMoving: false,
    time,
  });

  const targetH = 68;
  const weaponScale = scale * 0.88 * (targetH / 62);
  const drawPreviewWeapon = () => {
    const drewReal = drawPlayerArsenalWeaponOverlay(
      ctx,
      arsenalSprites,
      resolvedWeapon,
      cx,
      cy,
      1,
      weaponScale,
      0,
      false,
      false,
      {
        handX: action.handX,
        handY: action.handY,
        swingOverrideAngle: action.swingOverrideAngle,
        showWingGrip: false,
        time,
      }
    );
    if (!drewReal) {
      drawWeaponPropOverlay(
        ctx,
        cx,
        cy,
        1,
        weaponScale,
        previewWeapon,
        0,
        false,
        {
          handX: action.handX,
          handY: action.handY,
          swingOverrideAngle: action.swingOverrideAngle,
          accentColor: costume.accentColor,
          showWingGrip: false,
        }
      );
    }
  };

  if (action.behindBody) {
    drawPreviewWeapon();
  }
  const drew = drawNpcSprite(ctx, npcSprites, action.key, cx, cy, 1, scale * 0.92, targetH);
  if (drew) {
    drawPlayerCostumeHelmet(
      ctx,
      costume.id,
      action.key,
      cx,
      cy,
      1,
      scale * 0.92 * (targetH / 62),
      arsenalSprites,
      false,
      helmetDef
    );
    if (!action.behindBody) {
      drawPreviewWeapon();
    }
  } else {
    const drewFallback = drawNpcSprite(ctx, npcSprites, 'idle', cx, cy, 1, scale * 0.95, 72);
    if (drewFallback) {
      drawPlayerCostumeHelmet(
        ctx,
        costume.id,
        'idle',
        cx,
        cy,
        1,
        scale * 0.95 * (72 / 62),
        arsenalSprites,
        false,
        helmetDef
      );
    }
  }
}
