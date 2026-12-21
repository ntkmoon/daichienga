import { ArsenalHelmetCategory, ArsenalHelmetDef } from './types';
import { ENEMY_ARSENAL_HELMETS } from './weapons';

export const HELMET_CATEGORY_LABELS: Record<ArsenalHelmetCategory | 'all', string> = {
  all: 'Tất cả',
  light: 'Cơ động',
  knight: 'Hiệp sĩ',
  heavy: 'Thiết giáp',
  boss: 'Thủ lĩnh',
};

export const HELMET_RARITY_SCALING: Record<
  ArsenalHelmetDef['rarity'],
  { costMult: number; hpMult: number; armorMult: number; blockMult: number }
> = {
  common: { costMult: 1.0, hpMult: 1.0, armorMult: 1.0, blockMult: 1.0 },
  rare: { costMult: 2.4, hpMult: 2.3, armorMult: 1.25, blockMult: 1.2 },
  epic: { costMult: 6.0, hpMult: 5.0, armorMult: 1.45, blockMult: 1.35 },
  legendary: { costMult: 15.0, hpMult: 10.5, armorMult: 1.65, blockMult: 1.5 },
};

function roundHelmetPrice(raw: number): number {
  if (raw <= 0) return 0;
  if (raw >= 10000) return Math.round(raw / 100) * 100;
  if (raw >= 1000) return Math.round(raw / 50) * 50;
  return Math.round(raw / 10) * 10;
}

function def(
  id: string,
  name: string,
  helmetKey: keyof typeof ENEMY_ARSENAL_HELMETS,
  category: ArsenalHelmetCategory,
  rarity: ArsenalHelmetDef['rarity'],
  cost: number,
  hpBonus: number,
  armorPct: number,
  blockChancePct: number,
  speedBonusPct: number,
  accentColor: string,
  description: string
): ArsenalHelmetDef {
  const h = ENEMY_ARSENAL_HELMETS[helmetKey];
  const sc = HELMET_RARITY_SCALING[rarity];
  return {
    id,
    name,
    helmetKey,
    spriteUrl: h.url,
    category,
    rarity,
    targetH: h.targetH,
    offsetY: h.offsetY,
    offsetX: h.offsetX,
    rotOffset: h.rotOffset,
    flipX: h.flipX,
    cost: roundHelmetPrice(cost * sc.costMult),
    hpBonus: Math.round(hpBonus * sc.hpMult),
    armorPct: Math.min(60, Math.round(armorPct * sc.armorMult)),
    blockChancePct: Math.min(48, Math.round(blockChancePct * sc.blockMult)),
    speedBonusPct,
    accentColor,
    description,
  };
}

export const ARSENAL_HELMETS: ArsenalHelmetDef[] = [
  // ==================== LIGHT / AGILE (CƠ ĐỘNG) ====================
  def(
    'helm_winged_blue',
    'Mũ Cánh Lam Tân Binh',
    'helmWingedBlue',
    'light',
    'common',
    0,
    0,
    4,
    5,
    0,
    '#38BDF8',
    'Mũ chiến binh cơ bản gọn nhẹ, bảo vệ vùng đầu ổn định cho người mới.'
  ),
  def(
    'helm_cowboy',
    'Nón Cao Bồi Thảo Nguyên',
    'helmCowboy',
    'light',
    'common',
    260,
    25,
    5,
    6,
    4,
    '#F59E0B',
    'Nhẹ nhàng, tăng tốc di chuyển giúp né đòn bom và đạn phép linh hoạt.'
  ),
  def(
    'helm_ninja',
    'Khăn Bịt Sát Thủ',
    'helmNinja',
    'light',
    'rare',
    620,
    45,
    8,
    10,
    7,
    '#A855F7',
    'Trang bị cơ động tăng mạnh tốc chạy và khả năng phản xạ đỡ đòn.'
  ),
  def(
    'helm_feather_chief',
    'Mũ Lông Tộc Trưởng',
    'helmFeatherChief',
    'light',
    'rare',
    860,
    65,
    10,
    12,
    6,
    '#FB923C',
    'Lông vũ hộ mệnh giúp tăng sức bền và né đỡ cực tốt khi giao tranh đông.'
  ),
  def(
    'helm_priest_crown',
    'Mũ Giáo Sĩ Thánh Quang',
    'helmPriestCrown',
    'light',
    'rare',
    1150,
    95,
    12,
    11,
    3,
    '#34D399',
    'Vương miện ánh sáng tăng lượng máu tối đa và kháng sát thương ổn định.'
  ),
  def(
    'helm_gold_wing_band',
    'Băng Đô Cánh Vàng',
    'helmGoldWingBand',
    'light',
    'epic',
    2100,
    110,
    14,
    16,
    9,
    '#FACC15',
    'Trang bị siêu nhẹ viền vàng giúp tăng đột biến tốc độ và tỉ lệ đỡ đòn.'
  ),

  // ==================== KNIGHT (HIỆP SĨ) ====================
  def(
    'helm_kettle',
    'Mũ Sắt Vành Rộng',
    'helmKettle',
    'knight',
    'common',
    320,
    40,
    7,
    7,
    0,
    '#94A3B8',
    'Thiết kế vành tròn cổ điển chống đạn rơi và giảm sát thương cận chiến.'
  ),
  def(
    'helm_iron_visor',
    'Mũ Kính Sắt Quân Đội',
    'helmIronVisor',
    'knight',
    'common',
    450,
    55,
    9,
    8,
    0,
    '#CBD5E1',
    'Mặt nạ sắt che kín phần mắt, rất chắc chắn ở các màn đầu.'
  ),
  def(
    'helm_conquistador',
    'Mũ Chiến Binh Viễn Chinh',
    'helmConquistador',
    'knight',
    'common',
    580,
    70,
    11,
    9,
    1,
    '#93C5FD',
    'Mũ thép đinh tán cân bằng giữa độ cứng cáp và sự linh hoạt.'
  ),
  def(
    'helm_knight_blue',
    'Mũ Hiệp Sĩ Lam Thiết',
    'helmKnightBlue',
    'knight',
    'rare',
    920,
    95,
    13,
    12,
    0,
    '#3B82F6',
    'Giáp đầu chuẩn kỵ sĩ hoàng gia, giảm sâu sát thương nhận vào.'
  ),
  def(
    'helm_spartan_blue',
    'Mũ Chiến Binh Spartan',
    'helmSpartanBlue',
    'knight',
    'rare',
    1280,
    120,
    15,
    14,
    2,
    '#EF4444',
    'Mào lông đỏ kiêu hãnh, tăng mạnh độ lì đòn khi áp sát bầy địch.'
  ),
  def(
    'helm_samurai',
    'Mũ Samurai Trăng Khuyết',
    'helmSamurai',
    'knight',
    'rare',
    1520,
    135,
    16,
    15,
    3,
    '#FACC15',
    'Kết hợp giáp mặt chắc chắn với khả năng phản xạ đỡ đòn chuẩn xác.'
  ),
  def(
    'helm_teal_knight',
    'Mũ Hiệp Sĩ Ngọc Lam',
    'helmTealKnight',
    'knight',
    'epic',
    2450,
    175,
    20,
    18,
    2,
    '#2DD4BF',
    'Rèn từ thép ngọc lam cổ đại, gia tăng đáng kể máu và giáp.'
  ),
  def(
    'helm_blue_plume',
    'Mũ Thống Lĩnh Lam Mào',
    'helmBluePlume',
    'knight',
    'epic',
    2950,
    200,
    22,
    20,
    2,
    '#60A5FA',
    'Mũ chỉ huy tinh nhuệ với vành thép dày và khả năng đỡ đòn cao.'
  ),

  // ==================== HEAVY ARMOR (THIẾT GIÁP) ====================
  def(
    'helm_iron_bucket',
    'Mũ Xô Sắt Dày',
    'helmIronBucket',
    'heavy',
    'common',
    490,
    80,
    12,
    8,
    -2,
    '#94A3B8',
    'Nặng nhưng rất bền, che kín toàn bộ đầu và cộng nhiều máu.'
  ),
  def(
    'helm_iron_spiked',
    'Mũ Gai Thiết Giáp',
    'helmIronSpiked',
    'heavy',
    'rare',
    980,
    115,
    15,
    12,
    -1,
    '#CBD5E1',
    'Hàng gai thép trên đỉnh giúp cản phá lực chém từ kẻ địch.'
  ),
  def(
    'helm_viking_horn',
    'Mũ Sừng Viking',
    'helmVikingHorn',
    'heavy',
    'rare',
    1350,
    145,
    17,
    13,
    -1,
    '#EAB308',
    'Giáp đầu chiến binh phương Bắc với cặp sừng cứng như sắt.'
  ),
  def(
    'helm_horn_iron',
    'Mũ Sừng Bò Thép',
    'helmHornIron',
    'heavy',
    'rare',
    1480,
    160,
    18,
    14,
    -1,
    '#A1A1AA',
    'Khung hàm thép nặng nề tăng mạnh sinh lực tối đa khi đấu boss.'
  ),
  def(
    'helm_red_black',
    'Mũ Hắc Thiết Huyết Giáp',
    'helmRedBlack',
    'heavy',
    'rare',
    1650,
    170,
    19,
    15,
    0,
    '#F43F5E',
    'Vỏ giáp sơn đỏ đen dày dặn, chống chịu tốt trước sát thương nổ.'
  ),
  def(
    'helm_teal_bucket',
    'Mũ Pháo Đài Ngọc Lam',
    'helmTealBucket',
    'heavy',
    'epic',
    2680,
    230,
    23,
    18,
    -2,
    '#5EEAD4',
    'Như một pháo đài thu nhỏ trên đầu, cực kỳ trâu bò ở Đấu Trường Vô Tận.'
  ),
  def(
    'helm_silver_gold_plume',
    'Mũ Bạc Mào Vàng Hoàng Gia',
    'helmSilverGoldPlume',
    'heavy',
    'epic',
    3400,
    260,
    25,
    21,
    1,
    '#FBBF24',
    'Hợp kim bạc pha vàng quý hiếm, thủ chắc mà không làm chậm tốc độ.'
  ),

  // ==================== BOSS / LEGENDARY (THỦ LĨNH) ====================
  def(
    'helm_dark_wolf',
    'Mũ Hắc Lang Chiến Tướng',
    'helmDarkWolf',
    'boss',
    'epic',
    3200,
    240,
    24,
    22,
    3,
    '#818CF8',
    'Mặt nạ sói thép tỏa sát khí, cân bằng hoàn hảo giữa máu, giáp và né đỡ.'
  ),
  def(
    'helm_skull_horn',
    'Mũ Đầu Lâu Sừng Cổ',
    'helmSkullHorn',
    'boss',
    'epic',
    3650,
    280,
    25,
    20,
    1,
    '#D6D3D1',
    'Cốt giáp cổ xưa hấp thụ mạnh sát thương từ đòn đánh thường lẫn phép.'
  ),
  def(
    'helm_purple_crown',
    'Vương Miện Tử Tinh',
    'helmPurpleCrown',
    'boss',
    'epic',
    4100,
    295,
    26,
    24,
    4,
    '#E879F9',
    'Bảo vật kết tinh tím, nâng cao sinh lực và tỉ lệ đỡ đòn vượt trội.'
  ),
  def(
    'helm_demon_horn',
    'Mũ Ma Vương Song Sừng',
    'helmDemonHorn',
    'boss',
    'legendary',
    5200,
    340,
    29,
    25,
    2,
    '#F87171',
    'Trang bị thủ lĩnh hắc ám với giáp dày và khả năng đỡ đòn cực cao.'
  ),
  def(
    'helm_gold_spartan',
    'Mũ Hoàng Kim Spartan',
    'helmGoldSpartan',
    'boss',
    'legendary',
    5800,
    380,
    31,
    26,
    3,
    '#FACC15',
    'Mũ chiến tướng đúc vàng ròng, lá chắn thép vững chắc cho mọi trận boss.'
  ),
  def(
    'helm_gold_lion',
    'Mũ Sư Tử Hoàng Kim',
    'helmGoldLion',
    'boss',
    'legendary',
    6400,
    420,
    32,
    27,
    2,
    '#FBBF24',
    'Biểu tượng vua võ đài với lượng máu và phòng thủ gần như bất khả xâm phạm.'
  ),
  def(
    'helm_crimson_demon_lord',
    'Mũ Huyết Long Ma Đế',
    'helmCrimsonDemonLord',
    'boss',
    'legendary',
    7600,
    480,
    35,
    30,
    4,
    '#EF4444',
    'Mũ phòng thủ tối thượng của Ma Đế, giảm sát thương cực đại và đỡ đòn liên tục.'
  ),
];

export const ARSENAL_HELMET_MAP: Record<string, ArsenalHelmetDef> = ARSENAL_HELMETS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, ArsenalHelmetDef>
);

export function getEquippedHelmetDef(id?: string): ArsenalHelmetDef {
  if (id && ARSENAL_HELMET_MAP[id]) return ARSENAL_HELMET_MAP[id];
  return ARSENAL_HELMETS[0];
}
