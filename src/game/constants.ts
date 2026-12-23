import {
  CombatEffectSpriteKey,
  CostumeDef,
  CostumeId,
  EnemyType,
  PlayerSaveData,
  SkillDef,
  SkillId,
  StageChapter,
  StageConfig,
  UpgradeDef,
  UpgradeKey,
  WeaponSwapDef,
  WeaponSwapId,
} from './types';
import { getEquippedWeaponDef } from './weapons';
import { getEquippedHelmetDef } from './helmets';

export const GAME_ASSETS = {
  splashBlueGC: '/assets/aistudio/bg_0_02a0847c.png',
  titleLogo: '/assets/aistudio/bg_20_b8ba7052.png',
  titleHeroBg: '/assets/aistudio/bg_18_b8432f24.png',

  // 3 Authentic 2-Layer Arena Biomes (Sky/Parallax + Ground Path)
  groundForest: '/assets/aistudio/bg_1_ac86aa99.png',
  skyForest: '/assets/aistudio/bg_2_2380c56d.png',
  groundFortress: '/assets/aistudio/bg_23_36acb56e.png',
  skyFortress: '/assets/aistudio/bg_24_dc24c704.png',
  groundVolcano: '/assets/aistudio/bg_21_fa4b030f.png',
  skyVolcano: '/assets/aistudio/bg_22_14b237dc.png',

  // Authentic UI Frames & Modals
  hubStageFrame: '/assets/aistudio/bg_3_0d26f08c.png',
  goldCardFrame: '/assets/aistudio/bg_5_0b04f29c.png',
  blueCardFrame: '/assets/aistudio/bg_6_5161096b.png',
  upgradeDialogFrame: '/assets/aistudio/bg_7_3b9f31bb.png',
  okDialogFrame: '/assets/aistudio/bg_8_cb01964f.png',
  optionDialogFrame: '/assets/aistudio/bg_19_c4c6d9eb.png',
  blueBoxFrame: '/assets/aistudio/bg_15_2ad47ec1.png',

  // Stage Select Lv.1..Lv.6 Frames
  stageLv1: '/assets/aistudio/bg_9_5cd56df3.png',
  stageLv2: '/assets/aistudio/bg_10_dc05d30f.png',
  stageLv3: '/assets/aistudio/bg_11_fd91ab75.png',
  stageLv4: '/assets/aistudio/bg_12_3e216550.png',
  stageLv5: '/assets/aistudio/bg_13_f00428bf.png',
  stageLv6: '/assets/aistudio/bg_14_f8ad6885.png',

  // Result Screens
  stageClearFrame: '/assets/aistudio/bg_16_c78446cb.png',
  endlessResultFrame: '/assets/aistudio/bg_25_7faebfc8.png',
  gameOverBanner: '/assets/aistudio/bg_17_5ee0af49.png',

  // App Icon & HUD Arcade Buttons
  appIcon: '/assets/aistudio/Icon-72_2x_f2f666ec.png',
  btnPadBg: '/assets/aistudio/inter_20_0076d17b.png',
  btnAttackYellow: '/assets/aistudio/inter_22_9eeb8890.png',
  btnRed: '/assets/aistudio/inter_21_9b8c0882.png',
  btnBlue: '/assets/aistudio/inter_23_93afd6a3.png',
  btnGreen: '/assets/aistudio/inter_24_2704be6f.png',

  // Currency, Bars, Buttons & Dialog Controls
  goldPillShort: '/assets/aistudio/inter_25_5d5b964a.png',
  goldPillLong: '/assets/aistudio/inter_32_834ea168.png',
  goldCoin: '/assets/aistudio/inter_33_311e3ce0.png',
  hpBarBg: '/assets/aistudio/inter_26_6baf0f18.png',
  hpBarFill: '/assets/aistudio/inter_27_5c674edf.png',
  btnPause: '/assets/aistudio/inter_28_eae1de5e.png',
  btnResume: '/assets/aistudio/inter_29_534ea41b.png',
  btnGiveUp: '/assets/aistudio/inter_30_64c86354.png',
  btnOkPill: '/assets/aistudio/inter_31_094dff4a.png',
  iconLockCyan: '/assets/aistudio/inter_44_34abfb5d.png',
  frameSelectCyan: '/assets/aistudio/inter_45_963c368c.png',
  badgeEquip: '/assets/aistudio/inter_46_2927f00b.png',
  arrowRightGold: '/assets/aistudio/inter_47_0752763b.png',
  arrowLeftGold: '/assets/aistudio/inter_48_73780b4f.png',
  barDarkGray: '/assets/aistudio/inter_49_3fbc6725.png',
  labelOk: '/assets/aistudio/inter_50_c1e64abc.png',
  labelStage: '/assets/aistudio/inter_51_a1775ade.png',
  labelYes: '/assets/aistudio/inter_52_4114fbb1.png',
  labelNo: '/assets/aistudio/inter_53_1db7ea8e.png',

  // Newly Added UI Controls, Labels & Mystery Icon (inter_65..inter_100, inter_191..inter_196)
  labelLvGlow: '/assets/aistudio/inter_65_6f0575d4.png',
  btnCloseX: '/assets/aistudio/inter_76_04a72513.png',
  labelEquipBtn: '/assets/aistudio/inter_77_34bc94c3.png',
  labelBuyBtn: '/assets/aistudio/inter_78_3f5aaf3c.png',
  labelCancelBtn: '/assets/aistudio/inter_79_c4e1a754.png',
  pillGray: '/assets/aistudio/inter_80_b2b2cd5f.png',
  dividerVertical: '/assets/aistudio/inter_81_3dab31b9.png',
  pillDarkGray: '/assets/aistudio/inter_82_37e971d6.png',
  labelEnemy: '/assets/aistudio/inter_96_cd126fe0.png',
  iconSwapSpear: '/assets/aistudio/inter_97_fb36c69d.png',
  iconSwapGreatsword: '/assets/aistudio/inter_98_fa77668b.png',
  iconSwapTwinblade: '/assets/aistudio/inter_99_962f58db.png',
  iconMysteryQuestion: '/assets/aistudio/inter_100_39bc59f8.png',
  labelArenaOrange: '/assets/aistudio/inter_191_dacc4584.png',
  iconBossHelmet: '/assets/aistudio/inter_192_52f9defe.png',
  labelWaveRed: '/assets/aistudio/inter_193_541a99dd.png',
  labelBestKill: '/assets/aistudio/inter_194_2f4f8d4e.png',
  labelArenaGlow: '/assets/aistudio/inter_195_f96c3d55.png',
  btnFreeCoin: '/assets/aistudio/inter_196_40803d00.png',
  heroPortrait: '/assets/aistudio/npc_169_e9526816.png',

  // Additional UI Icons, Labels, Glow Frames & Intro Graphics (inter_101..inter_127)
  labelMax: '/assets/aistudio/inter_101_5f40515b.png',
  iconEnemyChicken: '/assets/aistudio/inter_102_1f27d1da.png',
  maskDarkRadial: '/assets/aistudio/inter_103_2a4add5a.png',
  maskLightRadial: '/assets/aistudio/inter_104_3ea87656.png',
  labelOn: '/assets/aistudio/inter_105_d573607e.png',
  labelOff: '/assets/aistudio/inter_106_b7b5a2b4.png',
  iconTapHint: '/assets/aistudio/inter_107_52095d86.png',
  colonWhiteOutlined: '/assets/aistudio/inter_118_a5cb7d3f.png',
  labelReady: '/assets/aistudio/inter_119_f768fc2f.png',
  labelGo: '/assets/aistudio/inter_120_b2aa4eee.png',
  btnCloseGrayX: '/assets/aistudio/inter_121_98105936.png',
  iconLockWinged: '/assets/aistudio/inter_122_22ca6b5b.png',
  iconWarriorCrest: '/assets/aistudio/inter_123_86ff018c.png',
  frameSelectYellow: '/assets/aistudio/inter_124_3ea1f2c6.png',
  slotGlowSquare: '/assets/aistudio/inter_125_11fbb0e7.png',
  frameSelectGoldGlow: '/assets/aistudio/inter_126_43a6a2b2.png',
  labelPlay: '/assets/aistudio/inter_127_685f6330.png',

  // New Batch: Settings, Info, HP/Combo/Equip Labels, Kunai/Mystery Spinners & VFX (inter_128..inter_172)
  iconGearOption: '/assets/aistudio/inter_128_74d894b1.png',
  iconInfoBang: '/assets/aistudio/inter_129_b00397d4.png',
  labelHp: '/assets/aistudio/inter_130_4fff1635.png',
  defenseChickenBadge: '/assets/aistudio/inter_131_5544cb98.png',
  barGrayRounded: '/assets/aistudio/inter_132_75272d68.png',
  comboGlowMask: '/assets/aistudio/inter_133_ffd7e408.png',
  labelComboCyan: '/assets/aistudio/inter_144_081451d5.png',
  iconKunaiSpin: '/assets/aistudio/inter_155_a5cc43e7.png',
  plusGreen: '/assets/aistudio/inter_156_b2b8af96.png',
  labelEquipCyan: '/assets/aistudio/inter_167_82abdd18.png',
  iconMysteryArrows: '/assets/aistudio/inter_168_fa0ad2f1.png',
  btnCircleRed: '/assets/aistudio/inter_169_07f6d664.png',
  fxShockwaveRing: '/assets/aistudio/inter_170_ee4b2968.png',
  fxGoldFlare: '/assets/aistudio/inter_171_1b889ff7.png',
  commaGoldGlow: '/assets/aistudio/inter_171_1b889ff7.png',
  commaWhiteOutlined: '/assets/aistudio/inter_172_ef1226d6.png',
  letterEGold: '/assets/aistudio/inter_173_996bb6f2.png',
  slashWhiteOutlined: '/assets/aistudio/inter_180_94581907.png',

  // White HUD Icons (render with mix-blend-screen)
  iconTripleRain: '/assets/aistudio/inter_0_c8709410.png',
  iconWeightSlow: '/assets/aistudio/inter_1_7af21308.png',
  iconConfusion: '/assets/aistudio/inter_2_5e4e346f.png',
  iconBomb: '/assets/aistudio/inter_3_afff094c.png',
  iconTornado: '/assets/aistudio/inter_4_c91f3ed1.png',
  iconHealCross: '/assets/aistudio/inter_9_5917cfe4.png',
  iconFistPower: '/assets/aistudio/inter_10_2050f418.png',
  iconSpeedBoot: '/assets/aistudio/inter_11_0208e7cd.png',
  iconSlashAttack: '/assets/aistudio/inter_12_ab6f2ebc.png',
  iconBurstStar: '/assets/aistudio/inter_13_c4719a3c.png',
  iconShield: '/assets/aistudio/inter_14_1e5f2d45.png',
  iconSpinVortex: '/assets/aistudio/inter_15_5a913806.png',
  iconDashSword: '/assets/aistudio/inter_17_963883e0.png',
};

export const NPC_SPRITE_PATHS = {
  shadow: '/assets/aistudio/npc_55_30bc1e41.png',
  idle: '/assets/aistudio/npc_58_1a26cf1b.png',
  walk1: '/assets/aistudio/npc_62_d3b9be3e.png',
  walk2: '/assets/aistudio/npc_63_c986858e.png',
  walk3: '/assets/aistudio/npc_64_1b679586.png',
  hurtStomach: '/assets/aistudio/npc_65_84f13a61.png',
  walk4: '/assets/aistudio/npc_66_b94592f2.png',
  walk5: '/assets/aistudio/npc_67_eda8de24.png',
  charge: '/assets/aistudio/npc_68_bc0a09a0.png',

  ko0: '/assets/aistudio/npc_0_c41c84a2.png',
  ko1: '/assets/aistudio/npc_1_215579fc.png',
  ko2: '/assets/aistudio/npc_2_f07f431e.png',
  ko3: '/assets/aistudio/npc_3_a74b809b.png',

  lightningBolt: '/assets/aistudio/npc_19_ba419978.png',
  lightningFlash: '/assets/aistudio/npc_20_d0783cfc.png',

  freeze1: '/assets/aistudio/npc_21_d7ad95f0.png',
  freeze2: '/assets/aistudio/npc_22_988e9002.png',
  freeze3: '/assets/aistudio/npc_23_d168bdea.png',
  freeze4: '/assets/aistudio/npc_24_2d3b658a.png',
  freeze5: '/assets/aistudio/npc_25_12e429b9.png',
  freeze6: '/assets/aistudio/npc_26_a3cda696.png',
  shatter1: '/assets/aistudio/npc_27_1d6b39a0.png',
  shatter2: '/assets/aistudio/npc_28_541a3ff3.png',

  burn1: '/assets/aistudio/npc_29_2a14aea7.png',
  burn2: '/assets/aistudio/npc_30_4f2fdd26.png',
  burn3: '/assets/aistudio/npc_31_b6064e62.png',
  burn4: '/assets/aistudio/npc_32_cb2a0e13.png',
  burn5: '/assets/aistudio/npc_33_74510572.png',
  burn6: '/assets/aistudio/npc_34_5ffb87d9.png',

  smoke1: '/assets/aistudio/npc_35_2323c4c9.png',
  smoke2: '/assets/aistudio/npc_36_dcb527ff.png',
  smoke3: '/assets/aistudio/npc_37_2839e3fe.png',
  smoke4: '/assets/aistudio/npc_38_69fa6202.png',
  smoke5: '/assets/aistudio/npc_39_159f49d8.png',

  shock1: '/assets/aistudio/npc_50_4a39b457.png',
  shock2: '/assets/aistudio/npc_51_ef225b13.png',
  char1: '/assets/aistudio/npc_52_a101f7b4.png',
  char2: '/assets/aistudio/npc_53_4f93baac.png',
  char3: '/assets/aistudio/npc_54_385c86d2.png',

  // Expressive Combat Movement, Dash, Knockdown, Recovery & Taunt Poses
  lungeShout: '/assets/aistudio/npc_69_d1f46249.png',
  dash1: '/assets/aistudio/npc_70_1cf3d66a.png',
  dash2: '/assets/aistudio/npc_71_957bbff1.png',
  dash3: '/assets/aistudio/npc_72_a3a4eab6.png',
  dash4: '/assets/aistudio/npc_73_0816ea5d.png',
  readyBrace: '/assets/aistudio/npc_89_2a98a628.png',
  reelBack: '/assets/aistudio/npc_90_0c34f3ee.png',
  staggerBack: '/assets/aistudio/npc_91_5fe5072a.png',
  hunch1: '/assets/aistudio/npc_92_e0493765.png',
  hunch2: '/assets/aistudio/npc_93_d5e5bbff.png',
  hunch3: '/assets/aistudio/npc_94_222dc2d5.png',
  flatOpen: '/assets/aistudio/npc_107_f5b38c12.png',
  flatBlink: '/assets/aistudio/npc_108_3f25875b.png',
  startleJump: '/assets/aistudio/npc_109_7664f1c2.png',
  standShout: '/assets/aistudio/npc_110_0bcffcd0.png',
  wingsOut: '/assets/aistudio/npc_111_26823a64.png',
  tumbleSpin1: '/assets/aistudio/npc_121_2fc79560.png',
  tumbleSide: '/assets/aistudio/npc_122_78fef597.png',
  tumbleBack: '/assets/aistudio/npc_123_e594ad04.png',
  tumbleFlip: '/assets/aistudio/npc_124_e0ee2995.png',
  bellyUp: '/assets/aistudio/npc_125_cd9c881f.png',
  flatUpBlink: '/assets/aistudio/npc_126_e70909e7.png',
  flatUpKO: '/assets/aistudio/npc_127_7d237cad.png',
  sitStartled: '/assets/aistudio/npc_133_b8c8cade.png',
  sitDizzy: '/assets/aistudio/npc_134_67f898f4.png',
  slumpRecover: '/assets/aistudio/npc_135_6f526b11.png',
  frontGuard: '/assets/aistudio/npc_136_3395a836.png',
  pushUp: '/assets/aistudio/npc_137_dabc8a46.png',
  standRecover: '/assets/aistudio/npc_138_550ba563.png',
  battleCry: '/assets/aistudio/npc_153_c3c77720.png',
  roarSky: '/assets/aistudio/npc_154_ae87120e.png',
  curlSpin: '/assets/aistudio/npc_155_72d6cfa8.png',
  curlFlip: '/assets/aistudio/npc_156_0d8070be.png',
  faceplantKO: '/assets/aistudio/npc_157_07868a72.png',

  // Ground Shadow, Green Healing/Buff Aura, Hit Starburst & Feather Burst VFX
  shadowSoft: '/assets/aistudio/npc_164_2fa0017d.png',
  auraGreen1: '/assets/aistudio/npc_166_b226b5f3.png',
  auraGreen2: '/assets/aistudio/npc_167_92b8fb52.png',
  auraGreen3: '/assets/aistudio/npc_168_e729f522.png',
  heroHead: '/assets/aistudio/npc_169_e9526816.png',
  sparkle: '/assets/aistudio/npc_170_dcf144e7.png',
  hitStar: '/assets/aistudio/npc_74_5a6f96cc.png',
  feather1: '/assets/aistudio/npc_75_3455ef90.png',
  feather2: '/assets/aistudio/npc_76_44b65fde.png',
  feather3: '/assets/aistudio/npc_77_da571fb8.png',
  feather4: '/assets/aistudio/npc_78_88bee626.png',

  // Egg Hatch Spawn Sequence & Red Enemy Ground Aura (npc_171..182)
  eggCrackPin: '/assets/aistudio/npc_171_a5418b0c.png',
  eggWhole: '/assets/aistudio/npc_172_9da5b9ed.png',
  eggHatchBurst: '/assets/aistudio/npc_173_fce6cb1d.png',
  eggPeek1: '/assets/aistudio/npc_174_b21c7a9d.png',
  eggPeek2: '/assets/aistudio/npc_175_8c53f0b2.png',
  eggPeek3: '/assets/aistudio/npc_176_cbf0da24.png',
  eggShellSplit: '/assets/aistudio/npc_177_328ab6cd.png',
  eggPeekWing: '/assets/aistudio/npc_178_b9cf98d4.png',
  eggShellOpen: '/assets/aistudio/npc_179_61ee1c25.png',
  auraRed1: '/assets/aistudio/npc_180_0d24d697.png',
  auraRed2: '/assets/aistudio/npc_181_191105b6.png',
  auraRed3: '/assets/aistudio/npc_182_3a2f4b1f.png',

  // Full Multi-Frame Attack Motion, Parachute Spawn & Dust Splash VFX (npc_205..210, 219, 223..224, 270..274)
  stepShout: '/assets/aistudio/npc_205_0097b66e.png',
  swingRaise1: '/assets/aistudio/npc_206_e978401f.png',
  swingRaise2: '/assets/aistudio/npc_207_8096c0ee.png',
  divePeck1: '/assets/aistudio/npc_208_64c1c17a.png',
  divePeck2: '/assets/aistudio/npc_209_91b6e07f.png',
  divePeck3: '/assets/aistudio/npc_210_de543ee2.png',
  parachuteDrop: '/assets/aistudio/npc_219_b41a678a.png',
  dustSplash1: '/assets/aistudio/npc_223_9617e2d0.png',
  dustSplash2: '/assets/aistudio/npc_224_9fac7e7e.png',
  gritStance: '/assets/aistudio/npc_270_7ccb0be4.png',
  fierceShout: '/assets/aistudio/npc_271_3cc10ebe.png',
  wingReach: '/assets/aistudio/npc_272_fd83e3f0.png',
  flexBite: '/assets/aistudio/npc_273_6394b40b.png',
  enragedRoar: '/assets/aistudio/npc_274_597c65f4.png',

  // Enemy Equipment: Helmets, Hats, Armor & Weapons (npc_315..316, 329..330, 445..449, 452..463, 469..473)
  gearHelmDarth: '/assets/aistudio/npc_315_317deb95.png',
  gearArmorDarth: '/assets/aistudio/npc_316_2d2eab46.png',
  gearSaberBlade: '/assets/aistudio/npc_329_d5c2583f.png',
  gearSaberFull: '/assets/aistudio/npc_330_efde115d.png',
  gearHatMageBlue: '/assets/aistudio/npc_445_0b899669.png',
  gearHatMageGray: '/assets/aistudio/npc_446_e069c45b.png',
  gearHatMageRed: '/assets/aistudio/npc_447_3d332f2f.png',
  gearHelmViking: '/assets/aistudio/npc_448_3768b3cf.png',
  gearArmorViking: '/assets/aistudio/npc_449_32ef2550.png',
  gearRocketFly: '/assets/aistudio/npc_452_0d9ddc9d.png',
  gearHatPriest: '/assets/aistudio/npc_453_d37c43d3.png',
  gearRocketDark: '/assets/aistudio/npc_454_96f7cfa3.png',
  gearRocketDarkGrip: '/assets/aistudio/npc_455_2926e049.png',
  gearStaffGold: '/assets/aistudio/npc_456_0cd6a73d.png',
  gearStaffGoldGrip: '/assets/aistudio/npc_457_baaf124b.png',
  gearRocketRed: '/assets/aistudio/npc_458_f5dd5464.png',
  gearStaffBlue: '/assets/aistudio/npc_459_a66113d6.png',
  gearStaffBlueGrip: '/assets/aistudio/npc_460_e8b126b8.png',
  gearStaffWood: '/assets/aistudio/npc_461_36bb6488.png',
  gearStaffWoodGrip: '/assets/aistudio/npc_462_dfe834d3.png',
  gearMacePriest: '/assets/aistudio/npc_463_86a6a202.png',
  gearMacePriestGlow: '/assets/aistudio/npc_469_f73b9e37.png',
  gearMacePriestGrip: '/assets/aistudio/npc_470_3520f086.png',
  gearStaffArcaneGlow: '/assets/aistudio/npc_471_6447b193.png',
  gearStaffIceGlow: '/assets/aistudio/npc_472_4d38ca09.png',
  gearStaffPinkGlow: '/assets/aistudio/npc_473_0ace6f32.png',

  // Cyan Electric Shock Arcs (transparent)
  electricArc1: '/assets/aistudio/npc_657_f3afa00c.png',
  electricArc2: '/assets/aistudio/npc_658_1fc52dee.png',
  electricArc3: '/assets/aistudio/npc_659_116eb41e.png',
  electricArc4: '/assets/aistudio/npc_660_8dd86c8e.png',
  electricArc5: '/assets/aistudio/npc_661_134dfc1b.png',
  electricArc6: '/assets/aistudio/npc_662_316afb84.png',
  electricArc7: '/assets/aistudio/npc_663_310e3a48.png',

  // 4 Explosion Sequences (transparent)
  boomA1: '/assets/aistudio/npc_690_b485f635.png',
  boomA2: '/assets/aistudio/npc_691_04f61c8b.png',
  boomA3: '/assets/aistudio/npc_692_fe44b2e7.png',
  boomA4: '/assets/aistudio/npc_693_d9b618c7.png',
  boomA5: '/assets/aistudio/npc_694_0c626a16.png',
  boomA6: '/assets/aistudio/npc_695_fa88d36d.png',

  boomB1: '/assets/aistudio/npc_801_37211ae6.png',
  boomB2: '/assets/aistudio/npc_802_87c4f3d3.png',
  boomB3: '/assets/aistudio/npc_803_5ec7d654.png',
  boomB4: '/assets/aistudio/npc_804_52eb88d4.png',
  boomB5: '/assets/aistudio/npc_805_de34bf3b.png',
  boomB6: '/assets/aistudio/npc_806_7b3932c9.png',
  boomB7: '/assets/aistudio/npc_807_b1e6f498.png',

  boomC1: '/assets/aistudio/npc_808_ac2f96cc.png',
  boomC2: '/assets/aistudio/npc_809_47fc8fb9.png',
  boomC3: '/assets/aistudio/npc_810_01b7d21c.png',
  boomC4: '/assets/aistudio/npc_811_3d76f4c7.png',
  boomC5: '/assets/aistudio/npc_812_58454a54.png',
  boomC6: '/assets/aistudio/npc_813_4dcd1db9.png',

  boomD1: '/assets/aistudio/npc_814_9cd68449.png',
  boomD2: '/assets/aistudio/npc_815_d419077c.png',
  boomD3: '/assets/aistudio/npc_816_2c4b9553.png',
  boomD4: '/assets/aistudio/npc_817_87d1255d.png',
  boomD5: '/assets/aistudio/npc_818_a330201d.png',
  boomD6: '/assets/aistudio/npc_819_8f88287c.png',

  // Green Healing Halo Crown & Radiant Starburst (transparent)
  healHalo1: '/assets/aistudio/npc_820_e04a8200.png',
  healHalo2: '/assets/aistudio/npc_821_6fee3121.png',
  healHalo3: '/assets/aistudio/npc_822_c2727e98.png',
  healBurst1: '/assets/aistudio/npc_823_7d8b5ccd.png',
  healBurst2: '/assets/aistudio/npc_824_3abe8398.png',
  healBurst3: '/assets/aistudio/npc_825_356776dd.png',
  healBurst4: '/assets/aistudio/npc_826_3c3847b2.png',

  // Red Starburst & Red Electric Ground Shockwave (transparent)
  redBurst1: '/assets/aistudio/npc_852_babf9bc5.png',
  redBurst2: '/assets/aistudio/npc_853_11f63f55.png',
  redBurst3: '/assets/aistudio/npc_854_713e76bf.png',
  redBurst4: '/assets/aistudio/npc_855_b39b8fd2.png',
  redBurst5: '/assets/aistudio/npc_856_2eb2b765.png',
  redShockwave1: '/assets/aistudio/npc_865_50c12f5f.png',
  redShockwave2: '/assets/aistudio/npc_866_fbf8fb26.png',
  redShockwave3: '/assets/aistudio/npc_867_299d2d07.png',
  redShockwave4: '/assets/aistudio/npc_868_d126e952.png',

  // Mystery Gift Balloon, Mystery Orbs & Red Target Crosshairs (transparent)
  mysteryBalloon: '/assets/aistudio/npc_753_286bf56e.png',
  mysteryOrbCyan: '/assets/aistudio/npc_800_a25fcbdd.png',
  mysteryOrbBlue: '/assets/aistudio/npc_719_12633e83.png',
  targetGlow: '/assets/aistudio/npc_754_a8a3116b.png',
  targetCrosshair: '/assets/aistudio/npc_795_ff98985a.png',

  // Flames & Burning Rooster Silhouette (transparent)
  fireFlame1: '/assets/aistudio/npc_615_72d13483.png',
  fireFlame2: '/assets/aistudio/npc_616_209c703a.png',
  fireFlame3: '/assets/aistudio/npc_617_b6ee4442.png',
  fireFlame4: '/assets/aistudio/npc_618_1c3f6394.png',
  fireFlame5: '/assets/aistudio/npc_619_81a0608c.png',
  fireRingBase: '/assets/aistudio/npc_629_e37ce6b6.png',
  fireEyeEngulf: '/assets/aistudio/npc_630_9612f84c.png',
  burnSilhouette: '/assets/aistudio/npc_631_89e46201.png',

  // Additive ('lighter') Slash Crescents, Hit Novas, Smoke Puffs, Wind & Feathers
  slashArcUp: '/assets/aistudio/npc_565_15fb4603.png',
  slashArcDown: '/assets/aistudio/npc_566_6c408e6a.png',
  impactNova1: '/assets/aistudio/npc_620_cbf54807.png',
  impactNova2: '/assets/aistudio/npc_625_2806e9e0.png',
  smokeCloud1: '/assets/aistudio/npc_720_55887d0c.png',
  smokeCloud2: '/assets/aistudio/npc_721_8dd2f526.png',
  smokeCloud3: '/assets/aistudio/npc_722_2714c4da.png',
  smokeCloud4: '/assets/aistudio/npc_723_1d531d5d.png',
  smokeCloud5: '/assets/aistudio/npc_724_5ea8ce6c.png',
  windArc1: '/assets/aistudio/npc_732_0b871764.png',
  windArc2: '/assets/aistudio/npc_733_fdfc6ce5.png',
  windArc3: '/assets/aistudio/npc_734_54a38513.png',
  windArc4: '/assets/aistudio/npc_735_a5c78db0.png',
  featherDrift1: '/assets/aistudio/npc_736_47a25b01.png',
  featherDrift2: '/assets/aistudio/npc_737_13c2e761.png',
  featherDrift3: '/assets/aistudio/npc_738_8f7e51cc.png',
  featherDrift4: '/assets/aistudio/npc_739_663c7f07.png',
  featherDrift5: '/assets/aistudio/npc_740_2704e0a1.png',

  // Player Hero Weapon Stances, Windups, Lunges & New VFX (npc_893..925)
  heroPowerStance: '/assets/aistudio/npc_893_688c596c.png',
  heroStep1: '/assets/aistudio/npc_894_9a1b2178.png',
  heroStep2: '/assets/aistudio/npc_895_b9a0c770.png',
  heroStep3: '/assets/aistudio/npc_896_954c7eb7.png',
  heroLungeThrust: '/assets/aistudio/npc_897_ec57ae1f.png',
  heroLungeThrustAlt: '/assets/aistudio/npc_898_d3e6d99c.png',
  heroMarchPunch: '/assets/aistudio/npc_900_d3492628.png',
  heroKickRecoil: '/assets/aistudio/npc_901_a0468b32.png',
  heroGroundSlam: '/assets/aistudio/npc_902_6d4c326a.png',
  heroFierceReady: '/assets/aistudio/npc_903_b021097a.png',
  heroBeltStance: '/assets/aistudio/npc_904_0dca08cb.png',
  heroChargeGrip: '/assets/aistudio/npc_905_3435a008.png',
  heroRaiseShout: '/assets/aistudio/npc_906_298030c7.png',
  heroWindup1: '/assets/aistudio/npc_907_6df924df.png',
  heroWindup2: '/assets/aistudio/npc_908_80b5ab4d.png',
  parachuteRedBasket: '/assets/aistudio/npc_912_829dfaf8.png',
  dirtCrown1: '/assets/aistudio/npc_916_5b949f4e.png',
  dirtCrown2: '/assets/aistudio/npc_917_d5e5b40f.png',
  dirtCrown3: '/assets/aistudio/npc_921_25625926.png',
  dirtSkid1: '/assets/aistudio/npc_918_4eb18f49.png',
  dirtSkid2: '/assets/aistudio/npc_919_3b097288.png',
  dirtSkid3: '/assets/aistudio/npc_920_c4b0ddb3.png',
  dirtGeyser1: '/assets/aistudio/npc_922_88eec653.png',
  dirtGeyser2: '/assets/aistudio/npc_925_2e162c46.png',
  dirtGeyser3: '/assets/aistudio/npc_923_1f9940b9.png',
  dirtGeyser4: '/assets/aistudio/npc_924_545c1b46.png',

  // Weapon Attack VFX — Blue Slash, Thrust, Ground Slam, Heavy Cleave, Jaws (npc_1336..1369)
  fxBlueSlash1: '/assets/aistudio/npc_1336_e70a5324.png',
  fxBlueSlash2: '/assets/aistudio/npc_1337_78c4732e.png',
  fxBlueSlash3: '/assets/aistudio/npc_1338_e04be2a9.png',
  fxBlueSlash4: '/assets/aistudio/npc_1339_7a250aec.png',
  fxBlueSlash5: '/assets/aistudio/npc_1340_18e6dd3e.png',
  fxBlueSlash6: '/assets/aistudio/npc_1341_89927012.png',
  fxBlueThrust1: '/assets/aistudio/npc_1342_bd68f365.png',
  fxBlueThrust2: '/assets/aistudio/npc_1343_87477d06.png',
  fxBlueThrust3: '/assets/aistudio/npc_1344_35a759e1.png',
  fxBlueThrust4: '/assets/aistudio/npc_1345_7a345e51.png',
  fxBlueThrust5: '/assets/aistudio/npc_1346_3898e887.png',
  fxBlueThrust6: '/assets/aistudio/npc_1347_87615064.png',
  fxBlueThrust7: '/assets/aistudio/npc_1348_48b02251.png',
  fxBlueSlamArc: '/assets/aistudio/npc_1349_1cc94b44.png',
  fxBlueSlamHit: '/assets/aistudio/npc_1350_f6aae6fc.png',
  fxBlueSlamDots: '/assets/aistudio/npc_1351_e313911a.png',
  fxBlueHeavyArc1: '/assets/aistudio/npc_1352_5364c2f4.png',
  fxBlueHeavyHit1: '/assets/aistudio/npc_1353_32418cf1.png',
  fxBlueHeavyRing: '/assets/aistudio/npc_1354_a0ba0a64.png',
  fxBlueHeavyArc2: '/assets/aistudio/npc_1355_244c82ac.png',
  fxBlueHeavyHit2: '/assets/aistudio/npc_1356_0b641815.png',
  fxBlueHeavySparks: '/assets/aistudio/npc_1357_79c6e61a.png',
  fxWhiteLance1: '/assets/aistudio/npc_1358_c5fa816e.png',
  fxWhiteLance2: '/assets/aistudio/npc_1359_7579095f.png',
  fxWhiteDiamonds: '/assets/aistudio/npc_1360_d1b77748.png',
  fxWhiteCross1: '/assets/aistudio/npc_1361_274f27f3.png',
  fxWhiteCross2: '/assets/aistudio/npc_1362_33daa8bf.png',
  fxWhiteSparks: '/assets/aistudio/npc_1363_3d047d73.png',
  fxWhiteNova1: '/assets/aistudio/npc_1364_eb97cfb7.png',
  fxWhiteNova2: '/assets/aistudio/npc_1365_2aa1cceb.png',
  fxCyanJaw1: '/assets/aistudio/npc_1366_f764076c.png',
  fxCyanJaw2: '/assets/aistudio/npc_1367_8db1b230.png',
  fxCyanJaw3: '/assets/aistudio/npc_1368_9d986557.png',
  fxCyanJaw4: '/assets/aistudio/npc_1369_b06d6385.png',

  // Weapon Attack VFX — Red Fire Slash, Thrust, Slam, Jaws (npc_1370..1387)
  fxRedSlash1: '/assets/aistudio/npc_1370_3f9769d7.png',
  fxRedSlash2: '/assets/aistudio/npc_1371_b9fbdd4e.png',
  fxRedSlash3: '/assets/aistudio/npc_1372_3dfec898.png',
  fxRedSlash4: '/assets/aistudio/npc_1373_d8d9fe41.png',
  fxRedThrust1: '/assets/aistudio/npc_1374_36cdf7da.png',
  fxRedThrust2: '/assets/aistudio/npc_1375_9c941b30.png',
  fxRedThrust3: '/assets/aistudio/npc_1376_42d97c5c.png',
  fxRedThrust4: '/assets/aistudio/npc_1377_19276eca.png',
  fxRedSlamArc: '/assets/aistudio/npc_1378_655693cc.png',
  fxRedSlamHit: '/assets/aistudio/npc_1379_6c406083.png',
  fxRedSlamDots: '/assets/aistudio/npc_1380_53c68ab3.png',
  fxRedHeavyArc: '/assets/aistudio/npc_1381_bbba3e97.png',
  fxRedHeavyHit: '/assets/aistudio/npc_1382_cc0e0288.png',
  fxRedHeavyRing: '/assets/aistudio/npc_1383_1325c213.png',
  fxRedJaw1: '/assets/aistudio/npc_1384_9d35b2c8.png',
  fxRedJaw2: '/assets/aistudio/npc_1385_33ab2a4a.png',
  fxRedJaw3: '/assets/aistudio/npc_1386_6c91ae96.png',
  fxRedJaw4: '/assets/aistudio/npc_1387_dd5d8821.png',

  // Spin Hurricane Vortex, Starburst & Cyan Wolf / Fang Combo VFX (npc_1388..1421)
  fxCyanStar1: '/assets/aistudio/npc_1388_bcf75e59.png',
  fxCyanStar2: '/assets/aistudio/npc_1389_dc4dc549.png',
  fxSpinDome1: '/assets/aistudio/npc_1390_b03a425e.png',
  fxSpinDome2: '/assets/aistudio/npc_1391_ed590ff1.png',
  fxSpinDome3: '/assets/aistudio/npc_1392_6716dc77.png',
  fxSpinDome4: '/assets/aistudio/npc_1393_77c125da.png',
  fxSpinDome5: '/assets/aistudio/npc_1394_b77f4e8f.png',
  fxSpinDome6: '/assets/aistudio/npc_1395_68fe24a4.png',
  fxWolfStreak1: '/assets/aistudio/npc_1396_7bbe7c78.png',
  fxWolfStreak2: '/assets/aistudio/npc_1397_4e7f7a0e.png',
  fxWolfStreak3: '/assets/aistudio/npc_1398_e82eb58d.png',
  fxWolfWave1: '/assets/aistudio/npc_1399_afe7edcc.png',
  fxWolfWave2: '/assets/aistudio/npc_1400_a77e0a79.png',
  fxWolfWave3: '/assets/aistudio/npc_1401_cd099316.png',
  fxWolfDiamonds1: '/assets/aistudio/npc_1402_1ea41c2b.png',
  fxWolfShatter: '/assets/aistudio/npc_1403_abbf15e1.png',
  fxWolfDiamonds2: '/assets/aistudio/npc_1404_ec65dcb9.png',
  fxWolfHead1: '/assets/aistudio/npc_1405_e61c1e30.png',
  fxWolfBurstWall: '/assets/aistudio/npc_1406_ede8a6f1.png',
  fxWolfHead2: '/assets/aistudio/npc_1407_c3c3d1a7.png',
  fxWolfSparks1: '/assets/aistudio/npc_1408_64cdab3f.png',
  fxWolfEyes: '/assets/aistudio/npc_1409_8877de8d.png',
  fxWolfSparks2: '/assets/aistudio/npc_1410_45959692.png',
  fxWolfErupt: '/assets/aistudio/npc_1411_d467ac76.png',
  fxWolfSparks3: '/assets/aistudio/npc_1412_6f7cae6d.png',
  fxWolfClaw1: '/assets/aistudio/npc_1413_4609bcd6.png',
  fxWolfRoar: '/assets/aistudio/npc_1414_21c7590e.png',
  fxWolfFlame1: '/assets/aistudio/npc_1415_3573fc5b.png',
  fxWolfClaw2: '/assets/aistudio/npc_1416_1ad2d0cf.png',
  fxWolfRoar2: '/assets/aistudio/npc_1417_9a126d50.png',
  fxWolfFlame2: '/assets/aistudio/npc_1418_467358af.png',
  fxWolfFlame3: '/assets/aistudio/npc_1419_8232f7fa.png',
  fxWhiteWhip1: '/assets/aistudio/npc_1420_f1d19e4c.png',
  fxWhiteWhip2: '/assets/aistudio/npc_1421_95b0968f.png',

  // Falling Props, Giant Fist/Foot Slams, Bombs, Parachute Bombs, Projectiles & Tornado (npc_1422..1468)
  propLogDrum: '/assets/aistudio/npc_1422_9488848e.png',
  propLogDrumBlur: '/assets/aistudio/npc_1423_e19e2643.png',
  propBoulder: '/assets/aistudio/npc_1424_3c8bbb2f.png',
  propBoulderBlur: '/assets/aistudio/npc_1425_a5a4d035.png',
  propAnvil: '/assets/aistudio/npc_1426_ac094a9b.png',
  propAnvilBlur: '/assets/aistudio/npc_1427_a4408ff9.png',
  fxGiantFist1: '/assets/aistudio/npc_1428_c55b55b7.png',
  fxGiantFist2: '/assets/aistudio/npc_1429_8b32c3ca.png',
  fxGiantFistLine: '/assets/aistudio/npc_1430_c54b2463.png',
  fxGiantFistBlur: '/assets/aistudio/npc_1431_db64b99c.png',
  fxGiantFoot1: '/assets/aistudio/npc_1432_34a838a7.png',
  fxGiantFoot2: '/assets/aistudio/npc_1433_0503a32e.png',
  fxGiantFootLine: '/assets/aistudio/npc_1434_2bce7a9e.png',
  fxGiantFootBlur1: '/assets/aistudio/npc_1435_a3ee123a.png',
  fxGiantFootBlur2: '/assets/aistudio/npc_1436_ffeb30ff.png',
  propBombBarrel: '/assets/aistudio/npc_1437_88f5d020.png',
  propBombCart: '/assets/aistudio/npc_1438_9d0faa6b.png',
  propBombWheel: '/assets/aistudio/npc_1439_a2c71cab.png',
  propBombBarrelFlash: '/assets/aistudio/npc_1487_50d1f314.png',
  propBombCartFlash: '/assets/aistudio/npc_1488_6130fffd.png',
  propBombWheelFlash: '/assets/aistudio/npc_1489_07488ac5.png',
  parachuteBombBlack: '/assets/aistudio/npc_1440_9a6278ba.png',
  parachuteBombRed: '/assets/aistudio/npc_1441_e9df65ca.png',
  parachuteBombSpike: '/assets/aistudio/npc_1442_95df3764.png',
  propRollLog1: '/assets/aistudio/npc_1443_53b64b9b.png',
  propRollLog2: '/assets/aistudio/npc_1444_718eabbc.png',
  propRollLog3: '/assets/aistudio/npc_1445_6af39146.png',
  propSnowball: '/assets/aistudio/npc_1446_b8d4daea.png',
  propSpikeRoller1: '/assets/aistudio/npc_1447_79b5944f.png',
  propSpikeRoller2: '/assets/aistudio/npc_1448_f28108eb.png',
  propSpikeRoller3: '/assets/aistudio/npc_1449_040739f1.png',
  projShuriken: '/assets/aistudio/npc_1450_fa5cd176.png',
  projShurikenBlur: '/assets/aistudio/npc_1451_7a746c87.png',
  projShurikenStuck: '/assets/aistudio/npc_1452_ebe89a2c.png',
  projKunai: '/assets/aistudio/npc_1453_58388c8f.png',
  projKunaiBlur: '/assets/aistudio/npc_1454_3fc91832.png',
  projKunaiStuck: '/assets/aistudio/npc_1455_459e3563.png',
  projArrowRed: '/assets/aistudio/npc_1456_8372f0fe.png',
  projArrowRedBlur: '/assets/aistudio/npc_1457_1eeea25d.png',
  projArrowRedStuck: '/assets/aistudio/npc_1458_ddc5d544.png',
  projArrowBlue: '/assets/aistudio/npc_1459_671558b4.png',
  projArrowBlueBlur: '/assets/aistudio/npc_1460_cdee626f.png',
  projArrowBlueStuck: '/assets/aistudio/npc_1461_5917af95.png',
  projHarpoon: '/assets/aistudio/npc_1462_79cb646a.png',
  projHarpoonBlur: '/assets/aistudio/npc_1463_77e781d1.png',
  projHarpoonStuck: '/assets/aistudio/npc_1464_599bbb67.png',
  fxTornado1: '/assets/aistudio/npc_1465_32202817.png',
  fxTornado2: '/assets/aistudio/npc_1466_70576ac5.png',
  fxTornado3: '/assets/aistudio/npc_1467_1e27db20.png',
  fxTornado4: '/assets/aistudio/npc_1468_f08a2a9a.png',

  // Meteor Fireball, Scorch Crater, Magic Orb Impacts, Cyan Thrusts, Ground Cracks, Purple Lightning, Arcane Pillar, Void Vortex & Shield Hit (npc_1469..1524)
  fxMeteorFireball: '/assets/aistudio/npc_1469_5275a705.png',
  fxMeteorSplash1: '/assets/aistudio/npc_1470_09336dc1.png',
  fxMeteorSplash2: '/assets/aistudio/npc_1471_c3e4f237.png',
  fxMeteorSplash3: '/assets/aistudio/npc_1472_1dca2bfd.png',
  fxScorchPit1: '/assets/aistudio/npc_1473_f71fcc73.png',
  fxScorchPit2: '/assets/aistudio/npc_1474_09f759b7.png',
  fxDustPlume1: '/assets/aistudio/npc_1475_d801a23f.png',
  fxDustPlume2: '/assets/aistudio/npc_1476_6b5fc608.png',
  fxDustPlume3: '/assets/aistudio/npc_1477_d1f64183.png',
  fxMagicPurple1: '/assets/aistudio/npc_1478_378b9112.png',
  fxMagicPurple2: '/assets/aistudio/npc_1479_4a93f8a4.png',
  fxMagicPurple3: '/assets/aistudio/npc_1480_a4a63878.png',
  fxMagicRed1: '/assets/aistudio/npc_1481_a97551a2.png',
  fxMagicRed2: '/assets/aistudio/npc_1482_b83bd463.png',
  fxMagicRed3: '/assets/aistudio/npc_1483_85496ee3.png',
  fxMagicPink1: '/assets/aistudio/npc_1484_ab1dd34e.png',
  fxMagicPink2: '/assets/aistudio/npc_1485_4d1673c1.png',
  fxMagicPink3: '/assets/aistudio/npc_1486_ec9c1ad0.png',
  fxCyanSpear1: '/assets/aistudio/npc_1490_c659b7ef.png',
  fxCyanSpear2: '/assets/aistudio/npc_1491_cf7f079c.png',
  fxCyanSpear3: '/assets/aistudio/npc_1492_b99f1d30.png',
  fxCyanDoubleArc: '/assets/aistudio/npc_1493_36245021.png',
  fxCyanSingleArc: '/assets/aistudio/npc_1494_5ed2322a.png',
  fxCyanLance1: '/assets/aistudio/npc_1495_5a66412b.png',
  fxCyanLance2: '/assets/aistudio/npc_1496_935dd063.png',
  fxCyanLance3: '/assets/aistudio/npc_1497_dcd3323a.png',
  fxCyanGroundArc1: '/assets/aistudio/npc_1498_ecb04688.png',
  fxCyanGroundArc2: '/assets/aistudio/npc_1499_463c26a5.png',
  fxCyanGroundArc3: '/assets/aistudio/npc_1500_9b7b6389.png',
  fxCrack1: '/assets/aistudio/npc_1501_c1e9c7cc.png',
  fxCrack2: '/assets/aistudio/npc_1502_bbad6eec.png',
  fxCrack3: '/assets/aistudio/npc_1503_8da61e88.png',
  fxCrack4: '/assets/aistudio/npc_1504_87f4dd17.png',
  fxBoltCrack1: '/assets/aistudio/npc_1505_c4f5d57d.png',
  fxBoltCrack2: '/assets/aistudio/npc_1506_80684a0a.png',
  fxBoltCrack3: '/assets/aistudio/npc_1507_a1922de5.png',
  fxBoltCrack4: '/assets/aistudio/npc_1508_d1ff80b9.png',
  fxPurpleBolt1: '/assets/aistudio/npc_1509_d33df044.png',
  fxPurpleBolt2: '/assets/aistudio/npc_1510_509cd239.png',
  fxPurpleBolt3: '/assets/aistudio/npc_1511_f52d1937.png',
  fxPurpleBoltSplash: '/assets/aistudio/npc_1512_881ded66.png',
  fxArcaneFlame1: '/assets/aistudio/npc_1513_c1130abf.png',
  fxArcaneFlame2: '/assets/aistudio/npc_1514_e36b5a60.png',
  fxArcaneFlame3: '/assets/aistudio/npc_1515_c0aa5259.png',
  fxArcaneFlame4: '/assets/aistudio/npc_1516_48374e10.png',
  fxArcaneFlame5: '/assets/aistudio/npc_1517_05113044.png',
  fxVoidVortex1: '/assets/aistudio/npc_1518_5eb52d57.png',
  fxVoidVortex2: '/assets/aistudio/npc_1519_5bd538d9.png',
  fxVoidVortex3: '/assets/aistudio/npc_1520_46118c41.png',
  fxVoidVortex4: '/assets/aistudio/npc_1521_ba532be6.png',
  fxVoidVortex5: '/assets/aistudio/npc_1522_0374745f.png',
  fxShieldBlock1: '/assets/aistudio/npc_1523_29ce870d.png',
  fxShieldBlock2: '/assets/aistudio/npc_1524_50a43807.png',

  // Extra Bombs & Smoke Puff (npc_1264, 1266, 1268, 1272)
  bombRedStripe: '/assets/aistudio/npc_1264_1bf20395.png',
  bombGoldBand: '/assets/aistudio/npc_1266_03a798c1.png',
  bombEggTan: '/assets/aistudio/npc_1268_c2b016cf.png',
  smokeCraterGray: '/assets/aistudio/npc_1272_2ca8ccfc.png',
} as const;

export type NpcSpriteKey = keyof typeof NPC_SPRITE_PATHS;

export const EFFECT_SPRITE_PATHS: Record<CombatEffectSpriteKey, string> = {
  bomb: '/assets/aistudio/inter_83_5090157b.png',
  cool_time: '/assets/aistudio/inter_84_a3755256.png',
  critical: '/assets/aistudio/npc_863_308e1970.png',
  bonus_gold: '/assets/aistudio/npc_864_eaa5f8a5.png',
  shield: '/assets/aistudio/inter_87_ff7b082c.png',
  inc_att_speed: '/assets/aistudio/inter_88_0794d16c.png',
  hp_recovery: '/assets/aistudio/inter_89_2e2e97b6.png',
  enemy_hp_recovery: '/assets/aistudio/inter_90_40bd0ead.png',
  enemy_inc_move_speed: '/assets/aistudio/inter_91_34181e1e.png',
  enemy_power_up: '/assets/aistudio/inter_92_fef01c26.png',
  enemy_inc_att_speed: '/assets/aistudio/inter_93_e5d48493.png',
  dec_move_speed: '/assets/aistudio/inter_94_b5935625.png',
  dec_att_speed: '/assets/aistudio/inter_95_e4cd4c20.png',
};

export const GOLD_DIGIT_PATHS: string[] = [
  '/assets/aistudio/inter_54_7d40f5c0.png',
  '/assets/aistudio/inter_55_ce093c6b.png',
  '/assets/aistudio/inter_56_6c9a60c8.png',
  '/assets/aistudio/inter_57_186ce8b1.png',
  '/assets/aistudio/inter_58_08a538f4.png',
  '/assets/aistudio/inter_59_7730bf0a.png',
  '/assets/aistudio/inter_60_c80cb660.png',
  '/assets/aistudio/inter_61_831b38f7.png',
  '/assets/aistudio/inter_62_c63f4cda.png',
  '/assets/aistudio/inter_63_4625c92a.png',
];

export const GLOW_DIGIT_PATHS: string[] = [
  '/assets/aistudio/inter_34_849f2b14.png',
  '/assets/aistudio/inter_35_04a1c0c4.png',
  '/assets/aistudio/inter_36_83324803.png',
  '/assets/aistudio/inter_37_dfbc81d2.png',
  '/assets/aistudio/inter_38_93bae637.png',
  '/assets/aistudio/inter_39_a4388393.png',
  '/assets/aistudio/inter_40_28954d47.png',
  '/assets/aistudio/inter_41_0e9b5150.png',
  '/assets/aistudio/inter_42_abcb2579.png',
  '/assets/aistudio/inter_43_de07dfd2.png',
];

export const WHITE_GLOW_DIGIT_PATHS: string[] = [
  '/assets/aistudio/inter_66_14c0e5c5.png',
  '/assets/aistudio/inter_67_b1ce2dc7.png',
  '/assets/aistudio/inter_68_1bc75165.png',
  '/assets/aistudio/inter_69_a0966642.png',
  '/assets/aistudio/inter_70_7cad4ed1.png',
  '/assets/aistudio/inter_71_9426e5a7.png',
  '/assets/aistudio/inter_72_a7032d1e.png',
  '/assets/aistudio/inter_73_08be6808.png',
  '/assets/aistudio/inter_74_421a2604.png',
  '/assets/aistudio/inter_75_f8d8688f.png',
];

export const WHITE_OUTLINED_DIGIT_PATHS: string[] = [
  '/assets/aistudio/inter_108_5718b4b3.png',
  '/assets/aistudio/inter_109_b3ce52d3.png',
  '/assets/aistudio/inter_110_01d01823.png',
  '/assets/aistudio/inter_111_13c2ffc8.png',
  '/assets/aistudio/inter_112_5b2cccd1.png',
  '/assets/aistudio/inter_113_65091c89.png',
  '/assets/aistudio/inter_114_4a1b963b.png',
  '/assets/aistudio/inter_115_a6297de6.png',
  '/assets/aistudio/inter_116_429e18f3.png',
  '/assets/aistudio/inter_117_5487b074.png',
];

export const CYAN_COMBO_DIGIT_PATHS: string[] = [
  '/assets/aistudio/inter_145_5da8ea7e.png',
  '/assets/aistudio/inter_146_d132e5b5.png',
  '/assets/aistudio/inter_147_b42d6b6a.png',
  '/assets/aistudio/inter_148_7bfcc62f.png',
  '/assets/aistudio/inter_149_93b5863d.png',
  '/assets/aistudio/inter_150_fd66e4fe.png',
  '/assets/aistudio/inter_151_0a046064.png',
  '/assets/aistudio/inter_152_161d20be.png',
  '/assets/aistudio/inter_153_de769896.png',
  '/assets/aistudio/inter_154_f35e4a9f.png',
];

export const COMBO_GLOW_DIGIT_PATHS: string[] = [
  '/assets/aistudio/inter_134_fbbf1a44.png',
  '/assets/aistudio/inter_135_9c14ad41.png',
  '/assets/aistudio/inter_136_baff962b.png',
  '/assets/aistudio/inter_137_6b2d36f7.png',
  '/assets/aistudio/inter_138_19475b23.png',
  '/assets/aistudio/inter_139_749b5d33.png',
  '/assets/aistudio/inter_140_bd77c0d1.png',
  '/assets/aistudio/inter_141_e16c2ce1.png',
  '/assets/aistudio/inter_142_f6be0e79.png',
  '/assets/aistudio/inter_143_7e3223bf.png',
];

export const GREEN_DIGIT_PATHS: string[] = [
  '/assets/aistudio/inter_157_bf3f3494.png',
  '/assets/aistudio/inter_158_0bae291c.png',
  '/assets/aistudio/inter_159_51a58a88.png',
  '/assets/aistudio/inter_160_d88f4a93.png',
  '/assets/aistudio/inter_161_a8392372.png',
  '/assets/aistudio/inter_162_09db6c81.png',
  '/assets/aistudio/inter_163_db76e2eb.png',
  '/assets/aistudio/inter_164_faa771ff.png',
  '/assets/aistudio/inter_165_da852fdc.png',
  '/assets/aistudio/inter_166_cbfee0aa.png',
];

export const GOLD_RANK_DIGIT_PATHS: string[] = [
  '/assets/aistudio/inter_174_b789749e.png',
  '/assets/aistudio/inter_175_07eb321e.png',
  '/assets/aistudio/inter_176_e17194d4.png',
  '/assets/aistudio/inter_177_3f25fe46.png',
  '/assets/aistudio/inter_178_13bd426f.png',
  '/assets/aistudio/inter_179_514813cf.png',
];

export const BIG_WHITE_DIGIT_PATHS: string[] = [
  '/assets/aistudio/inter_181_687d7be3.png',
  '/assets/aistudio/inter_182_cfa7ce90.png',
  '/assets/aistudio/inter_183_bfe8767a.png',
  '/assets/aistudio/inter_184_5b709300.png',
  '/assets/aistudio/inter_185_5bf3e522.png',
  '/assets/aistudio/inter_186_f14f99a2.png',
  '/assets/aistudio/inter_187_b4d31882.png',
  '/assets/aistudio/inter_188_40604303.png',
  '/assets/aistudio/inter_189_3b365768.png',
  '/assets/aistudio/inter_190_0afac6d1.png',
];

export const SKILL_ICON_PATHS: Record<SkillId, string> = {
  spin: '/assets/aistudio/inter_15_5a913806.png',
  heal: '/assets/aistudio/inter_9_5917cfe4.png',
  tornado: '/assets/aistudio/inter_4_c91f3ed1.png',
  shuriken: '/assets/aistudio/inter_0_c8709410.png',
};

export const SKILL_BTN_BG: Record<SkillId, string> = {
  spin: '/assets/aistudio/inter_23_93afd6a3.png',
  heal: '/assets/aistudio/inter_24_2704be6f.png',
  tornado: '/assets/aistudio/inter_23_93afd6a3.png',
  shuriken: '/assets/aistudio/inter_23_93afd6a3.png',
};

export const WEAPON_SWAP_ICON_PATHS: Record<WeaponSwapId, string> = {
  spear: '/assets/aistudio/inter_97_fb36c69d.png',
  greatsword: '/assets/aistudio/inter_98_fa77668b.png',
  twinblade: '/assets/aistudio/inter_99_962f58db.png',
};

export const WEAPON_SWAP_BTN_BG: Record<WeaponSwapId, string> = {
  spear: '/assets/aistudio/inter_23_93afd6a3.png',
  greatsword: '/assets/aistudio/inter_21_9b8c0882.png',
  twinblade: '/assets/aistudio/inter_24_2704be6f.png',
};

export const WEAPON_SWAPS: Record<WeaponSwapId, WeaponSwapDef> = {
  spear: {
    id: 'spear',
    name: 'Đổi Thương Xuyên Phá',
    shortName: 'Thương',
    description: 'Chuyển vũ khí gốc thành Trường Thương tầm đánh xa (+70% tầm đâm, +25% chí mạng).',
    durationSec: 12,
    cooldownSec: 15,
    reach: 128,
    yRange: 44,
    damageMult: 1.18,
    speedMult: 1.04,
    critBonus: 0.25,
    knockback: 145,
    hitsPerSwing: 1,
    color: '#38BDF8',
    hotkeyHint: 'Z',
  },
  greatsword: {
    id: 'greatsword',
    name: 'Đổi Trọng Kiếm Phá Giáp',
    shortName: 'Kiếm',
    description: 'Chuyển vũ khí gốc thành Kiếm hạng nặng (1.65x sát thương, quét rộng, đẩy lùi cực mạnh).',
    durationSec: 12,
    cooldownSec: 16,
    reach: 104,
    yRange: 64,
    damageMult: 1.65,
    speedMult: 1.2,
    critBonus: 0.1,
    knockback: 280,
    hitsPerSwing: 1,
    color: '#F59E0B',
    hotkeyHint: 'X',
  },
  twinblade: {
    id: 'twinblade',
    name: 'Đổi Đao Phóng Đơn',
    shortName: 'Đao',
    description: 'Chuyển vũ khí gốc thành Đao ném đơn tầm xa (phóng đao nhanh, xuyên qua nhiều mục tiêu và tích Combo mượt).',
    durationSec: 12,
    cooldownSec: 14,
    reach: 420,
    yRange: 50,
    damageMult: 0.98,
    speedMult: 0.78,
    critBonus: 0.18,
    knockback: 115,
    hitsPerSwing: 1,
    color: '#34D399',
    hotkeyHint: 'C',
  },
};

export const CANVAS_WIDTH = 960;
export const CANVAS_HEIGHT = 540;
// Ground path corridor aligned with bg_1 / bg_21 / bg_23 painted battle road
export const FLOOR_MIN_Y = 295;
export const FLOOR_MAX_Y = 472;
export const ARENA_MIN_X = 46;
export const ARENA_MAX_X = CANVAS_WIDTH - 46;

export const MAX_STAGE = 128;
export const MAX_COMBO = 999;

export const SKILLS: Record<SkillId, SkillDef> = {
  spin: {
    id: 'spin',
    name: 'Đòn Xoay',
    description: 'Xoay 360° chém văng mọi kẻ địch áp sát xung quanh.',
    cooldownSec: 7.5,
    color: '#F59E0B',
    hotkeyHint: 'Q',
  },
  heal: {
    id: 'heal',
    name: 'Hồi Máu',
    description: 'Triệu hồi hào quang chữa lành hồi 38% máu và giải hiệu ứng xấu.',
    cooldownSec: 12.0,
    color: '#10B981',
    hotkeyHint: 'Q',
  },
  tornado: {
    id: 'tornado',
    name: 'Lốc Xoáy',
    description: 'Phóng cơn lốc càn quét sàn đấu, cuốn và gây sát thương liên hoàn.',
    cooldownSec: 10.5,
    color: '#38BDF8',
    hotkeyHint: 'Q',
  },
  shuriken: {
    id: 'shuriken',
    name: 'Mưa Phi Tiêu',
    description: 'Trút 14 phi tiêu sắc bén từ trên không xuống toàn vùng giao chiến.',
    cooldownSec: 9.0,
    color: '#A855F7',
    hotkeyHint: 'Q',
  },
};

export const COSTUMES: CostumeDef[] = [
  {
    id: 'warrior',
    name: 'Giáp Chiến Binh Đỏ',
    subtitle: 'Băng Trán Võ Sĩ',
    description: 'Bộ giáp khởi đầu cân bằng, gia tăng giáp cơ bản trên võ đài.',
    cost: 0,
    skillId: 'spin',
    hpBonusPct: 0,
    atkBonusPct: 0,
    armorPct: 5,
    primaryColor: '#DC2626',
    secondaryColor: '#94A3B8',
    accentColor: '#F59E0B',
  },
  {
    id: 'cleric',
    name: 'Áo Choàng Y Sư',
    subtitle: 'Hộ Mệnh Sinh Lực',
    description: 'Trang phục hộ mệnh tăng mạnh máu tối đa (+28% HP) và giáp bền bỉ.',
    cost: 2500,
    skillId: 'heal',
    hpBonusPct: 28,
    atkBonusPct: 5,
    armorPct: 12,
    primaryColor: '#059669',
    secondaryColor: '#F8FAFC',
    accentColor: '#34D399',
  },
  {
    id: 'wind_monk',
    name: 'Giáp Phong Thần',
    subtitle: 'Khí Động Thần Tốc',
    description: 'Nhẹ nhàng và uy lực, tăng đồng đều +25% HP, +26% ATT và +18% giáp.',
    cost: 12000,
    skillId: 'tornado',
    hpBonusPct: 25,
    atkBonusPct: 26,
    armorPct: 18,
    primaryColor: '#0284C7',
    secondaryColor: '#E2E8F0',
    accentColor: '#38BDF8',
  },
  {
    id: 'ninja',
    name: 'Y Phục Ninja',
    subtitle: 'Bóng Đêm Ám Sát',
    description: 'Tăng bùng nổ sát thương vũ khí (+48% ATT) và phòng thủ linh hoạt.',
    cost: 42000,
    skillId: 'shuriken',
    hpBonusPct: 20,
    atkBonusPct: 48,
    armorPct: 22,
    primaryColor: '#1E1B4B',
    secondaryColor: '#475569',
    accentColor: '#C084FC',
  },
  {
    id: 'golden_champion',
    name: 'Thánh Giáp Hoàng Kim',
    subtitle: 'Đế Vương Giải Đấu',
    description: 'Giáp tối thượng của nhà vô địch: +65% HP, +75% ATT và +32% giáp.',
    cost: 135000,
    skillId: 'tornado',
    hpBonusPct: 65,
    atkBonusPct: 75,
    armorPct: 32,
    primaryColor: '#D97706',
    secondaryColor: '#FEF3C7',
    accentColor: '#FACC15',
  },
];

export const COSTUME_MAP: Record<CostumeId, CostumeDef> = COSTUMES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<CostumeId, CostumeDef>
);

export const UPGRADES: UpgradeDef[] = [
  {
    key: 'hp',
    name: 'HP · Máu Tối Đa',
    description: 'Tăng mạnh sinh lực tối đa theo cấp số để trụ vững qua 128 màn đấu.',
    maxLevel: 99,
    baseCost: 90,
    costGrowth: 1.18,
    formatValue: (lv) => `${(160 + lv * 55 + Math.round(lv * lv * 2.8)).toLocaleString('vi-VN')} HP`,
  },
  {
    key: 'attack',
    name: 'ATT · Sức Mạnh',
    description: 'Tăng mạnh sát thương cơ bản cho mọi đòn đánh và kỹ năng vũ khí.',
    maxLevel: 99,
    baseCost: 110,
    costGrowth: 1.19,
    formatValue: (lv) => `${(26 + lv * 10 + Math.round(lv * lv * 0.55)).toLocaleString('vi-VN')} ATT`,
  },
  {
    key: 'crit',
    name: 'CRI · Chí Mạng',
    description: 'Tăng tỉ lệ chí mạng (+1.6%/cấp) và sát thương chí mạng (+2%/cấp).',
    maxLevel: 50,
    baseCost: 140,
    costGrowth: 1.24,
    formatValue: (lv) => `${(8 + lv * 1.6).toFixed(lv % 5 === 0 ? 0 : 1)}% · ${(1.85 + lv * 0.02).toFixed(2)}x`,
  },
  {
    key: 'speed',
    name: 'SPD · Tốc Độ',
    description: 'Tăng tốc độ di chuyển, né đòn và rút ngắn thời gian khựng sau cú chém.',
    maxLevel: 50,
    baseCost: 120,
    costGrowth: 1.23,
    formatValue: (lv) => `+${(lv * 2.25).toFixed(lv % 4 === 0 ? 0 : 2)}% SPD`,
  },
  {
    key: 'cooldown',
    name: 'COOL · Hồi Chiêu',
    description: 'Giảm thời gian chờ của mọi kỹ năng vũ khí và kỹ năng đổi vũ khí.',
    maxLevel: 50,
    baseCost: 160,
    costGrowth: 1.26,
    formatValue: (lv) => `-${(lv * 1.3).toFixed(lv % 10 === 0 ? 0 : 1)}% COOL`,
  },
  {
    key: 'goldLuck',
    name: 'GOLD · Thêm Vàng',
    description: 'Tăng mạnh lượng vàng rớt ra từ kẻ địch và thưởng hoàn thành màn.',
    maxLevel: 50,
    baseCost: 120,
    costGrowth: 1.21,
    formatValue: (lv) => `+${lv * 11}% GOLD`,
  },
];

export type ArenaBiome = 'forest' | 'fortress' | 'volcano';

export const CHAPTERS: (StageChapter & { biome: ArenaBiome })[] = [
  { index: 1, name: 'Rừng Phế Tích I', theme: 'colosseum', biome: 'forest', tint: 'rgba(0,0,0,0)', startStage: 1, endStage: 16 },
  { index: 2, name: 'Rừng Phế Tích II', theme: 'colosseum', biome: 'forest', tint: 'rgba(6,78,59,0.10)', startStage: 17, endStage: 32 },
  { index: 3, name: 'Hẻm Đá Cổ', theme: 'dojo', biome: 'fortress', tint: 'rgba(0,0,0,0)', startStage: 33, endStage: 48 },
  { index: 4, name: 'Pháo Đài Băng Giá', theme: 'dojo', biome: 'fortress', tint: 'rgba(30,58,138,0.14)', startStage: 49, endStage: 64 },
  { index: 5, name: 'Hầm Ngục Lệch', theme: 'dojo', biome: 'fortress', tint: 'rgba(88,28,135,0.16)', startStage: 65, endStage: 80 },
  { index: 6, name: 'Vùng Đất Tro Tàn', theme: 'colosseum', biome: 'volcano', tint: 'rgba(0,0,0,0)', startStage: 81, endStage: 96 },
  { index: 7, name: 'Hẻm Núi Rồng Lửa', theme: 'colosseum', biome: 'volcano', tint: 'rgba(127,29,29,0.16)', startStage: 97, endStage: 112 },
  { index: 8, name: 'Chung Kết Đế Vương', theme: 'colosseum', biome: 'volcano', tint: 'rgba(120,53,15,0.2)', startStage: 113, endStage: 128 },
];

export function getBiomeForStage(stage: number): ArenaBiome {
  if (stage <= 42) return 'forest';
  if (stage <= 84) return 'fortress';
  return 'volcano';
}

export function getUpgradeCost(def: UpgradeDef, currentLevel: number): number {
  return Math.round(def.baseCost * Math.pow(def.costGrowth, currentLevel));
}

export function getChapterForStage(stage: number) {
  const clamped = Math.max(1, Math.min(MAX_STAGE, stage));
  return CHAPTERS[Math.floor((clamped - 1) / 16)] || CHAPTERS[0];
}

export function getStageConfig(stage: number): StageConfig {
  const s = Math.max(1, Math.min(MAX_STAGE, stage));
  const chapter = getChapterForStage(s);
  const isBossStage = s % 16 === 0;

  const availableTypes: EnemyType[] = ['grunt'];
  if (s >= 3) availableTypes.push('bomber');
  if (s >= 6) availableTypes.push('kamikaze');
  if (s >= 10) availableTypes.push('burrower');
  if (s >= 15) availableTypes.push('mage');
  if (s >= 20) availableTypes.push('priest');

  const progressSteps = Math.max(0, s - 1);
  const baseEnemyHpScale = 1 + progressSteps * 0.14 + Math.pow(progressSteps / 32, 2.05) * 4.5;
  const lateGameHpMult = 1 + Math.pow(Math.max(0, s - 24) / 104, 1.55) * 2.25;
  const enemyHpScale = baseEnemyHpScale * lateGameHpMult;
  const enemyDmgScale = 1 + progressSteps * 0.08 + Math.pow(progressSteps / 40, 1.8) * 1.9;

  const totalEnemies = Math.min(34, 8 + Math.floor(s * 0.22)) + (isBossStage ? 1 : 0);
  const maxConcurrent = Math.min(9, 3 + Math.floor(s / 18));
  const spawnInterval = Math.max(0.75, 2.0 - s * 0.009);
  const goldRewardBase = Math.round(
    (65 + s * 28 + Math.pow(s, 1.85) * 2.2) * (isBossStage ? 2.2 : 1)
  );

  return {
    stage: s,
    chapter,
    isBossStage,
    totalEnemies,
    maxConcurrent,
    spawnInterval,
    enemyHpScale,
    enemyDmgScale,
    goldRewardBase,
    availableTypes,
  };
}

export const ENEMY_LABELS: Record<EnemyType, string> = {
  grunt: 'Gà Lính',
  bomber: 'Gà Ném Bom',
  kamikaze: 'Gà Cảm Tử',
  burrower: 'Gà Đào Hầm',
  mage: 'Gà Pháp Sư',
  priest: 'Gà Thầy Tu',
  boss: 'Thủ Lĩnh Võ Đài',
};

export const DEFAULT_SAVE: PlayerSaveData = {
  gold: 180,
  highestUnlockedStage: 1,
  clearedStages: [],
  upgrades: {
    hp: 0,
    attack: 0,
    speed: 0,
    crit: 0,
    cooldown: 0,
    goldLuck: 0,
  },
  unlockedCostumes: ['warrior'],
  equippedCostume: 'warrior',
  unlockedWeapons: ['iron_dagger'],
  equippedWeaponId: 'iron_dagger',
  unlockedHelmets: ['helm_winged_blue'],
  equippedHelmetId: 'helm_winged_blue',
  secondarySkill: 'spin',
  bestCombo: 0,
  endlessBestKills: 0,
  endlessBestWave: 0,
  muted: false,
};

const SAVE_STORAGE_KEY = 'chicken_revolution_warrior_save_v1';

export function loadSaveData(): PlayerSaveData {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_SAVE,
        upgrades: { ...DEFAULT_SAVE.upgrades },
        unlockedWeapons: [...DEFAULT_SAVE.unlockedWeapons],
        unlockedHelmets: [...DEFAULT_SAVE.unlockedHelmets],
      };
    }
    const parsed = JSON.parse(raw) as Partial<PlayerSaveData>;
    const unlockedWeapons =
      Array.isArray(parsed.unlockedWeapons) && parsed.unlockedWeapons.length > 0
        ? Array.from(new Set(['iron_dagger', ...parsed.unlockedWeapons]))
        : ['iron_dagger'];
    const equippedWeaponId =
      typeof parsed.equippedWeaponId === 'string' && unlockedWeapons.includes(parsed.equippedWeaponId)
        ? parsed.equippedWeaponId
        : 'iron_dagger';
    const unlockedHelmets =
      Array.isArray(parsed.unlockedHelmets) && parsed.unlockedHelmets.length > 0
        ? Array.from(new Set(['helm_winged_blue', ...parsed.unlockedHelmets]))
        : ['helm_winged_blue'];
    const equippedHelmetId =
      typeof parsed.equippedHelmetId === 'string' && unlockedHelmets.includes(parsed.equippedHelmetId)
        ? parsed.equippedHelmetId
        : 'helm_winged_blue';

    return {
      ...DEFAULT_SAVE,
      ...parsed,
      upgrades: {
        ...DEFAULT_SAVE.upgrades,
        ...(parsed.upgrades || {}),
      },
      unlockedCostumes:
        Array.isArray(parsed.unlockedCostumes) && parsed.unlockedCostumes.length > 0
          ? parsed.unlockedCostumes
          : ['warrior'],
      unlockedWeapons,
      equippedWeaponId,
      unlockedHelmets,
      equippedHelmetId,
      clearedStages: Array.isArray(parsed.clearedStages) ? parsed.clearedStages : [],
    };
  } catch {
    return {
      ...DEFAULT_SAVE,
      upgrades: { ...DEFAULT_SAVE.upgrades },
      unlockedWeapons: [...DEFAULT_SAVE.unlockedWeapons],
      unlockedHelmets: [...DEFAULT_SAVE.unlockedHelmets],
    };
  }
}

export function persistSaveData(data: PlayerSaveData): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function computePlayerStats(save: PlayerSaveData) {
  const costume = COSTUME_MAP[save.equippedCostume] || COSTUMES[0];
  const weapon = getEquippedWeaponDef(save.equippedWeaponId);
  const helmet = getEquippedHelmetDef(save.equippedHelmetId);
  const hpLv = save.upgrades.hp;
  const atkLv = save.upgrades.attack;
  const baseHp = 160 + hpLv * 55 + Math.round(hpLv * hpLv * 2.8) + helmet.hpBonus;
  const maxHp = Math.round(baseHp * (1 + costume.hpBonusPct / 100));

  const baseAtk = 26 + atkLv * 10 + Math.round(atkLv * atkLv * 0.55) + weapon.atkBonus;
  const attack = Math.round(baseAtk * (1 + costume.atkBonusPct / 100));

  const speedMultiplier = Math.max(
    0.85,
    1 + save.upgrades.speed * 0.0225 + weapon.speedBonusPct / 100 + helmet.speedBonusPct / 100
  );
  const moveSpeed = 235 * speedMultiplier;
  const attackLockDuration = Math.max(
    0.36,
    0.68 - save.upgrades.speed * 0.003 - weapon.speedBonusPct * 0.003
  );

  const critRate = Math.min(0.90, 0.08 + save.upgrades.crit * 0.016 + weapon.critBonusPct / 100);
  const critDamageMult = 1.85 + save.upgrades.crit * 0.02;
  const cooldownReduction = Math.min(0.65, save.upgrades.cooldown * 0.013);
  const goldMultiplier = 1 + save.upgrades.goldLuck * 0.11;
  const armorReduction = Math.min(0.80, (costume.armorPct + helmet.armorPct) / 100);
  const blockChance = Math.min(0.65, helmet.blockChancePct / 100);

  return {
    maxHp,
    attack,
    speedMultiplier,
    moveSpeed,
    attackLockDuration,
    critRate,
    critDamageMult,
    cooldownReduction,
    goldMultiplier,
    armorReduction,
    blockChance,
    reachBonus: weapon.reachBonus,
    knockbackMult: weapon.knockbackMult,
    costume,
    weapon,
    helmet,
  };
}
