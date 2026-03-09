/**
 * 伐採工事積算アプリ - 列挙型・選択肢の定数
 */

// 樹種（5種類）
export type Species = '針葉樹' | '広葉樹' | '重量樹種（欅・樫・松等）' | '孟宗竹' | '真竹';

// 樹冠幅（6段階）
export type CrownWidth =
  | '狭い（5m以下）'
  | 'やや狭い（5-8m）'
  | '普通（8-12m）'
  | 'やや広い（12-16m）'
  | '広い（16-20m）'
  | 'かなり広い（20m以上）';

// 枝葉の詰まり具合（3段階）
export type BranchDensity = '密（剪定済・若木）' | '普通' | '疎（老木・枯れ枝多）';

// 根の土付き状態（3段階）
export type SoilAttachment = 'なし' | '軽度' | '多い';

// 比重基準
export type GravityBasis = '生木' | '乾燥';

// トラックサイズ
export type TruckSize = '2t' | '4t' | '10t';

// 部位タイプ（標準）
export type PartType = '幹' | '枝葉' | '根';

// 部位キー（竹の場合の特殊キーを含む）
export type PartKey = '幹' | '枝葉' | '根' | '竹幹' | '竹根';
