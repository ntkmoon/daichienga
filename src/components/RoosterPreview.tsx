import { useEffect, useRef } from 'react';
import { NPC_SPRITE_PATHS, NpcSpriteKey } from '../game/constants';
import { renderHeroPreview } from '../game/renderer';
import { ArsenalHelmetDef, ArsenalWeaponDef, CostumeDef } from '../game/types';

import { ENEMY_ARSENAL_HELMETS } from '../game/weapons';

interface RoosterPreviewProps {
  costume: CostumeDef;
  weaponDef?: ArsenalWeaponDef;
  helmetDef?: ArsenalHelmetDef;
  width?: number;
  height?: number;
  className?: string;
}

const PREVIEW_HELMET_KEYS = [
  'helmWingedBlue',
  'helmPriestCrown',
  'helmBlueValkyrie',
  'helmNinja',
  'helmValkyrieGold',
] as const;

export function RoosterPreview({
  costume,
  weaponDef,
  helmetDef,
  width = 180,
  height = 180,
  className = '',
}: RoosterPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const previewKeys: NpcSpriteKey[] = [
      'idle',
      'readyBrace',
      'walk1',
      'walk2',
      'walk3',
      'walk4',
      'walk5',
      'hurtStomach',
      'heroChargeGrip',
      'heroMarchPunch',
      'heroStep1',
      'heroStep2',
      'heroStep3',
      'heroBeltStance',
      'heroPowerStance',
      'heroFierceReady',
      'auraGreen1',
      'auraGreen2',
      'auraGreen3',
    ];
    const npcSprites: Partial<Record<NpcSpriteKey, HTMLImageElement>> = {};
    for (const k of previewKeys) {
      const img = new Image();
      img.src = NPC_SPRITE_PATHS[k];
      npcSprites[k] = img;
    }

    const arsenalSprites: Record<string, HTMLImageElement> = {};
    if (weaponDef) {
      const wImg = new Image();
      wImg.src = weaponDef.spriteUrl;
      arsenalSprites[weaponDef.id] = wImg;
      arsenalSprites[weaponDef.spriteUrl] = wImg;
      if (weaponDef.shaftSpec) {
        const midImg = new Image();
        midImg.src = weaponDef.shaftSpec.midUrl;
        arsenalSprites[weaponDef.shaftSpec.midUrl] = midImg;
        const endImg = new Image();
        endImg.src = weaponDef.shaftSpec.endUrl;
        arsenalSprites[weaponDef.shaftSpec.endUrl] = endImg;
      }
    }
    for (const hKey of PREVIEW_HELMET_KEYS) {
      const hDef = ENEMY_ARSENAL_HELMETS[hKey];
      if (!hDef) continue;
      const hImg = new Image();
      hImg.src = hDef.url;
      arsenalSprites[hKey] = hImg;
      arsenalSprites[hDef.url] = hImg;
    }
    if (helmetDef) {
      const eqHelmImg = new Image();
      eqHelmImg.src = helmetDef.spriteUrl;
      arsenalSprites[helmetDef.helmetKey] = eqHelmImg;
      arsenalSprites[helmetDef.spriteUrl] = eqHelmImg;
    }

    let rafId = 0;
    const start = performance.now();

    const frame = (now: number) => {
      const t = (now - start) / 1000;
      renderHeroPreview(
        ctx,
        width,
        height,
        costume,
        t,
        npcSprites,
        weaponDef,
        arsenalSprites,
        helmetDef
      );
      rafId = requestAnimationFrame(frame);
    };
    rafId = requestAnimationFrame(frame);

    return () => cancelAnimationFrame(rafId);
  }, [costume, weaponDef, helmetDef, width, height]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width, height }}
      className={className}
      aria-label={`Xem trước ${costume.name}${weaponDef ? ` - ${weaponDef.name}` : ''}${helmetDef ? ` - ${helmetDef.name}` : ''}`}
    />
  );
}
