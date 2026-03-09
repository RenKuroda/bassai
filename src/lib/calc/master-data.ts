/**
 * 伐採工事積算アプリ - マスタデータ（全値）
 * logic-spec.md セクション7より転記
 */

import type {
  SpeciesCoefficient,
  CorrectionEntry,
  SpecificGravityEntry,
  DumpSpec,
  IrregularTask,
  UnitPrice,
} from '../types/master';

// 7.1 重量係数 + 7.2 空隙係数
export const SPECIES_COEFFICIENTS: SpeciesCoefficient[] = [
  {
    species: '針葉樹',
    trunkCoef: 0.100,
    branchCoef: 0.075,
    rootCoef: 0.075,
    totalCoef: 0.250,
    trunkVoid: 1.3,
    branchVoid: 2.0,
    rootVoid: 1.6,
  },
  {
    species: '広葉樹',
    trunkCoef: 0.075,
    branchCoef: 0.120,
    rootCoef: 0.105,
    totalCoef: 0.300,
    trunkVoid: 1.4,
    branchVoid: 2.5,
    rootVoid: 1.8,
  },
  {
    species: '重量樹種（欅・樫・松等）',
    trunkCoef: 0.125,
    branchCoef: 0.200,
    rootCoef: 0.175,
    totalCoef: 0.500,
    trunkVoid: 1.4,
    branchVoid: 2.5,
    rootVoid: 1.8,
  },
  {
    species: '孟宗竹',
    trunkCoef: 0.075,
    branchCoef: 0.045,
    rootCoef: 0.030,
    totalCoef: 0.150,
    trunkVoid: 1.3,
    branchVoid: 1.8,
    rootVoid: 1.5,
  },
  {
    species: '真竹',
    trunkCoef: 0.050,
    branchCoef: 0.030,
    rootCoef: 0.020,
    totalCoef: 0.100,
    trunkVoid: 1.3,
    branchVoid: 1.8,
    rootVoid: 1.5,
  },
];

// 7.4 樹冠幅補正
export const CROWN_CORRECTIONS: CorrectionEntry[] = [
  { key: '狭い（5m以下）', coefficient: 0.7 },
  { key: 'やや狭い（5-8m）', coefficient: 0.85 },
  { key: '普通（8-12m）', coefficient: 1.0 },
  { key: 'やや広い（12-16m）', coefficient: 1.2 },
  { key: '広い（16-20m）', coefficient: 1.5 },
  { key: 'かなり広い（20m以上）', coefficient: 1.8 },
];

// 7.5 詰まり補正
export const DENSITY_CORRECTIONS: CorrectionEntry[] = [
  { key: '密（剪定済・若木）', coefficient: 0.7 },
  { key: '普通', coefficient: 1.0 },
  { key: '疎（老木・枯れ枝多）', coefficient: 1.3 },
];

// 7.6 土付き補正
export const SOIL_CORRECTIONS: CorrectionEntry[] = [
  { key: 'なし', coefficient: 1.0 },
  { key: '軽度', coefficient: 1.3 },
  { key: '多い', coefficient: 1.5 },
];

// 7.3 比重テーブル
export const SPECIFIC_GRAVITY: SpecificGravityEntry[] = [
  { key: '幹生木', gravity: 0.80 },
  { key: '幹乾燥', gravity: 0.50 },
  { key: '枝葉生木', gravity: 0.35 },
  { key: '枝葉乾燥', gravity: 0.30 },
  { key: '根生木', gravity: 0.60 },
  { key: '根乾燥', gravity: 0.50 },
];

// 7.7 ダンプ積載特性（全15レコード）
export const DUMP_SPECS: DumpSpec[] = [
  // 2t
  { truckSize: '2t', partKey: '幹', weightLimit: 1.5, volumeLimit: 5 },
  { truckSize: '2t', partKey: '枝葉', weightLimit: 1.2, volumeLimit: 6 },
  { truckSize: '2t', partKey: '根', weightLimit: 1.5, volumeLimit: 4 },
  { truckSize: '2t', partKey: '竹幹', weightLimit: 1.0, volumeLimit: 6 },
  { truckSize: '2t', partKey: '竹根', weightLimit: 1.5, volumeLimit: 4 },
  // 4t
  { truckSize: '4t', partKey: '幹', weightLimit: 2.5, volumeLimit: 8 },
  { truckSize: '4t', partKey: '枝葉', weightLimit: 2.0, volumeLimit: 10 },
  { truckSize: '4t', partKey: '根', weightLimit: 2.5, volumeLimit: 6 },
  { truckSize: '4t', partKey: '竹幹', weightLimit: 1.5, volumeLimit: 10 },
  { truckSize: '4t', partKey: '竹根', weightLimit: 2.5, volumeLimit: 6 },
  // 10t
  { truckSize: '10t', partKey: '幹', weightLimit: 8.0, volumeLimit: 27 },
  { truckSize: '10t', partKey: '枝葉', weightLimit: 6.5, volumeLimit: 27 },
  { truckSize: '10t', partKey: '根', weightLimit: 8.0, volumeLimit: 20 },
  { truckSize: '10t', partKey: '竹幹', weightLimit: 5.0, volumeLimit: 27 },
  { truckSize: '10t', partKey: '竹根', weightLimit: 8.0, volumeLimit: 20 },
];

// 6. イレギュラー工種（14種）
export const IRREGULAR_TASKS: IrregularTask[] = [
  { taskName: '電柱絡み', hoursPerUnit: 1, requiredEquipment: ['高所作業車', '防護缶取付'] },
  { taskName: '道路際の抜根（通常）', hoursPerUnit: 1, requiredEquipment: [] },
  { taskName: '道路際の抜根（側溝残し）', hoursPerUnit: 3, requiredEquipment: [] },
  { taskName: '株下げ（柔らかい木）', hoursPerUnit: 0.25, requiredEquipment: ['ジッパーフォックス'] },
  { taskName: '株下げ（硬い木）', hoursPerUnit: 1, requiredEquipment: ['ジッパーフォックス'] },
  { taskName: '埋設物あり（人力）', hoursPerUnit: 6, requiredEquipment: [] },
  { taskName: '埋設物あり（重機）', hoursPerUnit: 4, requiredEquipment: [] },
  { taskName: '狭小（ラフターなし）', hoursPerUnit: 6, requiredEquipment: ['空師'] },
  { taskName: '13tラフター使用', hoursPerUnit: 6, requiredEquipment: ['13tラフター', '空師'] },
  { taskName: '16tラフター使用', hoursPerUnit: 6, requiredEquipment: ['16tラフター', '空師'] },
  { taskName: '25tラフター使用', hoursPerUnit: 6, requiredEquipment: ['25tラフター', '空師'] },
  { taskName: '抜根のみ（大：幹周90cm以上）', hoursPerUnit: 1, requiredEquipment: [] },
  { taskName: '抜根のみ（中：幹周60-90cm）', hoursPerUnit: 0.5, requiredEquipment: [] },
  { taskName: '抜根のみ（小：幹周60cm以下）', hoursPerUnit: 0.25, requiredEquipment: [] },
];

// 5. 原価計算 単価テーブル
export const UNIT_PRICES: UnitPrice[] = [
  // 人件費
  { itemName: '現場作業員', unitPrice: 25000, unit: '日' },
  { itemName: '重機オペレーター', unitPrice: 30000, unit: '日' },
  { itemName: '交通誘導員', unitPrice: 15000, unit: '日' },
  // 機材費
  { itemName: '重機0.45m³', unitPrice: 35000, unit: '日' },
  { itemName: '重機0.25m³', unitPrice: 25000, unit: '日' },
  { itemName: '高所作業車', unitPrice: 40000, unit: '日' },
  { itemName: '防護缶取付', unitPrice: 30000, unit: '箇所' },
  { itemName: 'ジッパーフォックス', unitPrice: 20000, unit: '日' },
  { itemName: '13tラフター', unitPrice: 80000, unit: '日' },
  { itemName: '16tラフター', unitPrice: 100000, unit: '日' },
  { itemName: '25tラフター', unitPrice: 130000, unit: '日' },
  { itemName: '空師', unitPrice: 50000, unit: '人日' },
  // 運搬費
  { itemName: '4tダンプ', unitPrice: 8000, unit: '台' },
  // 処分費
  { itemName: '幹処分', unitPrice: 5000, unit: 't' },
  { itemName: '枝葉処分', unitPrice: 3000, unit: 't' },
  { itemName: '根処分', unitPrice: 6000, unit: 't' },
];

// ヘルパー関数: 樹種係数を取得
export function getSpeciesCoefficient(species: string): SpeciesCoefficient | undefined {
  return SPECIES_COEFFICIENTS.find(c => c.species === species);
}

// ヘルパー関数: 補正係数を取得
export function getCorrectionCoefficient(
  corrections: CorrectionEntry[],
  key: string | null
): number {
  if (!key) return 1;
  const entry = corrections.find(c => c.key === key);
  return entry?.coefficient ?? 1;
}

// ヘルパー関数: 比重を取得
export function getSpecificGravity(key: string): number {
  const entry = SPECIFIC_GRAVITY.find(g => g.key === key);
  return entry?.gravity ?? 1;
}

// ヘルパー関数: ダンプスペックを取得
export function getDumpSpec(truckSize: string, partKey: string): DumpSpec | undefined {
  return DUMP_SPECS.find(d => d.truckSize === truckSize && d.partKey === partKey);
}

// 7.9 歩掛りテーブル（Excel原本の120レコード完全版）
// 検索キー = 樹種 + 作業内容 + 作業範囲 + レベル + 重機構成（連結文字列）
// 値 = m²/日
export const PACE_RATES: Record<string, number> = {
  // ===== 針葉樹（60レコード） =====
  // 伐採のみ / 切るだけ
  "針葉樹伐採のみ切るだけmax重機0.45×2台": 500,
  "針葉樹伐採のみ切るだけmax重機0.25×2台": 400,
  "針葉樹伐採のみ切るだけmax重機0.45+0.25×2台": 450,
  "針葉樹伐採のみ切るだけmax重機0.45×1台": 250,
  "針葉樹伐採のみ切るだけmax重機0.25×1台": 200,
  "針葉樹伐採のみ切るだけmid重機0.45×2台": 450,
  "針葉樹伐採のみ切るだけmid重機0.25×2台": 360,
  "針葉樹伐採のみ切るだけmid重機0.45+0.25×2台": 405,
  "針葉樹伐採のみ切るだけmid重機0.45×1台": 225,
  "針葉樹伐採のみ切るだけmid重機0.25×1台": 180,
  "針葉樹伐採のみ切るだけmin重機0.45×2台": 400,
  "針葉樹伐採のみ切るだけmin重機0.25×2台": 320,
  "針葉樹伐採のみ切るだけmin重機0.45+0.25×2台": 360,
  "針葉樹伐採のみ切るだけmin重機0.45×1台": 200,
  "針葉樹伐採のみ切るだけmin重機0.25×1台": 160,
  // 伐採のみ / 積み込みまで
  "針葉樹伐採のみ積み込みまでmax重機0.45×2台": 450,
  "針葉樹伐採のみ積み込みまでmax重機0.25×2台": 360,
  "針葉樹伐採のみ積み込みまでmax重機0.45+0.25×2台": 405,
  "針葉樹伐採のみ積み込みまでmax重機0.45×1台": 225,
  "針葉樹伐採のみ積み込みまでmax重機0.25×1台": 180,
  "針葉樹伐採のみ積み込みまでmid重機0.45×2台": 400,
  "針葉樹伐採のみ積み込みまでmid重機0.25×2台": 320,
  "針葉樹伐採のみ積み込みまでmid重機0.45+0.25×2台": 360,
  "針葉樹伐採のみ積み込みまでmid重機0.45×1台": 200,
  "針葉樹伐採のみ積み込みまでmid重機0.25×1台": 160,
  "針葉樹伐採のみ積み込みまでmin重機0.45×2台": 350,
  "針葉樹伐採のみ積み込みまでmin重機0.25×2台": 280,
  "針葉樹伐採のみ積み込みまでmin重機0.45+0.25×2台": 315,
  "針葉樹伐採のみ積み込みまでmin重機0.45×1台": 175,
  "針葉樹伐採のみ積み込みまでmin重機0.25×1台": 140,
  // 伐採+除根 / 切るだけ
  "針葉樹伐採+除根切るだけmax重機0.45×2台": 400,
  "針葉樹伐採+除根切るだけmax重機0.25×2台": 320,
  "針葉樹伐採+除根切るだけmax重機0.45+0.25×2台": 360,
  "針葉樹伐採+除根切るだけmax重機0.45×1台": 200,
  "針葉樹伐採+除根切るだけmax重機0.25×1台": 160,
  "針葉樹伐採+除根切るだけmid重機0.45×2台": 350,
  "針葉樹伐採+除根切るだけmid重機0.25×2台": 280,
  "針葉樹伐採+除根切るだけmid重機0.45+0.25×2台": 315,
  "針葉樹伐採+除根切るだけmid重機0.45×1台": 175,
  "針葉樹伐採+除根切るだけmid重機0.25×1台": 140,
  "針葉樹伐採+除根切るだけmin重機0.45×2台": 300,
  "針葉樹伐採+除根切るだけmin重機0.25×2台": 240,
  "針葉樹伐採+除根切るだけmin重機0.45+0.25×2台": 270,
  "針葉樹伐採+除根切るだけmin重機0.45×1台": 150,
  "針葉樹伐採+除根切るだけmin重機0.25×1台": 120,
  // 伐採+除根 / 積み込みまで
  "針葉樹伐採+除根積み込みまでmax重機0.45×2台": 350,
  "針葉樹伐採+除根積み込みまでmax重機0.25×2台": 280,
  "針葉樹伐採+除根積み込みまでmax重機0.45+0.25×2台": 315,
  "針葉樹伐採+除根積み込みまでmax重機0.45×1台": 175,
  "針葉樹伐採+除根積み込みまでmax重機0.25×1台": 140,
  "針葉樹伐採+除根積み込みまでmid重機0.45×2台": 300,
  "針葉樹伐採+除根積み込みまでmid重機0.25×2台": 240,
  "針葉樹伐採+除根積み込みまでmid重機0.45+0.25×2台": 270,
  "針葉樹伐採+除根積み込みまでmid重機0.45×1台": 150,
  "針葉樹伐採+除根積み込みまでmid重機0.25×1台": 120,
  "針葉樹伐採+除根積み込みまでmin重機0.45×2台": 250,
  "針葉樹伐採+除根積み込みまでmin重機0.25×2台": 200,
  "針葉樹伐採+除根積み込みまでmin重機0.45+0.25×2台": 225,
  "針葉樹伐採+除根積み込みまでmin重機0.45×1台": 125,
  "針葉樹伐採+除根積み込みまでmin重機0.25×1台": 100,

  // ===== 広葉樹（60レコード） =====
  // 伐採のみ / 切るだけ
  "広葉樹伐採のみ切るだけmax重機0.45×2台": 400,
  "広葉樹伐採のみ切るだけmax重機0.25×2台": 360,
  "広葉樹伐採のみ切るだけmax重機0.45+0.25×2台": 380,
  "広葉樹伐採のみ切るだけmax重機0.45×1台": 200,
  "広葉樹伐採のみ切るだけmax重機0.25×1台": 180,
  "広葉樹伐採のみ切るだけmid重機0.45×2台": 360,
  "広葉樹伐採のみ切るだけmid重機0.25×2台": 320,
  "広葉樹伐採のみ切るだけmid重機0.45+0.25×2台": 340,
  "広葉樹伐採のみ切るだけmid重機0.45×1台": 180,
  "広葉樹伐採のみ切るだけmid重機0.25×1台": 160,
  "広葉樹伐採のみ切るだけmin重機0.45×2台": 320,
  "広葉樹伐採のみ切るだけmin重機0.25×2台": 256,
  "広葉樹伐採のみ切るだけmin重機0.45+0.25×2台": 288,
  "広葉樹伐採のみ切るだけmin重機0.45×1台": 160,
  "広葉樹伐採のみ切るだけmin重機0.25×1台": 128,
  // 伐採のみ / 積み込みまで
  "広葉樹伐採のみ積み込みまでmax重機0.45×2台": 360,
  "広葉樹伐採のみ積み込みまでmax重機0.25×2台": 288,
  "広葉樹伐採のみ積み込みまでmax重機0.45+0.25×2台": 324,
  "広葉樹伐採のみ積み込みまでmax重機0.45×1台": 180,
  "広葉樹伐採のみ積み込みまでmax重機0.25×1台": 144,
  "広葉樹伐採のみ積み込みまでmid重機0.45×2台": 320,
  "広葉樹伐採のみ積み込みまでmid重機0.25×2台": 256,
  "広葉樹伐採のみ積み込みまでmid重機0.45+0.25×2台": 288,
  "広葉樹伐採のみ積み込みまでmid重機0.45×1台": 160,
  "広葉樹伐採のみ積み込みまでmid重機0.25×1台": 128,
  "広葉樹伐採のみ積み込みまでmin重機0.45×2台": 280,
  "広葉樹伐採のみ積み込みまでmin重機0.25×2台": 224,
  "広葉樹伐採のみ積み込みまでmin重機0.45+0.25×2台": 252,
  "広葉樹伐採のみ積み込みまでmin重機0.45×1台": 140,
  "広葉樹伐採のみ積み込みまでmin重機0.25×1台": 112,
  // 伐採+除根 / 切るだけ
  "広葉樹伐採+除根切るだけmax重機0.45×2台": 320,
  "広葉樹伐採+除根切るだけmax重機0.25×2台": 256,
  "広葉樹伐採+除根切るだけmax重機0.45+0.25×2台": 288,
  "広葉樹伐採+除根切るだけmax重機0.45×1台": 160,
  "広葉樹伐採+除根切るだけmax重機0.25×1台": 128,
  "広葉樹伐採+除根切るだけmid重機0.45×2台": 280,
  "広葉樹伐採+除根切るだけmid重機0.25×2台": 224,
  "広葉樹伐採+除根切るだけmid重機0.45+0.25×2台": 252,
  "広葉樹伐採+除根切るだけmid重機0.45×1台": 140,
  "広葉樹伐採+除根切るだけmid重機0.25×1台": 112,
  "広葉樹伐採+除根切るだけmin重機0.45×2台": 240,
  "広葉樹伐採+除根切るだけmin重機0.25×2台": 192,
  "広葉樹伐採+除根切るだけmin重機0.45+0.25×2台": 216,
  "広葉樹伐採+除根切るだけmin重機0.45×1台": 120,
  "広葉樹伐採+除根切るだけmin重機0.25×1台": 96,
  // 伐採+除根 / 積み込みまで
  "広葉樹伐採+除根積み込みまでmax重機0.45×2台": 280,
  "広葉樹伐採+除根積み込みまでmax重機0.25×2台": 224,
  "広葉樹伐採+除根積み込みまでmax重機0.45+0.25×2台": 252,
  "広葉樹伐採+除根積み込みまでmax重機0.45×1台": 140,
  "広葉樹伐採+除根積み込みまでmax重機0.25×1台": 112,
  "広葉樹伐採+除根積み込みまでmid重機0.45×2台": 240,
  "広葉樹伐採+除根積み込みまでmid重機0.25×2台": 192,
  "広葉樹伐採+除根積み込みまでmid重機0.45+0.25×2台": 216,
  "広葉樹伐採+除根積み込みまでmid重機0.45×1台": 120,
  "広葉樹伐採+除根積み込みまでmid重機0.25×1台": 96,
  "広葉樹伐採+除根積み込みまでmin重機0.45×2台": 200,
  "広葉樹伐採+除根積み込みまでmin重機0.25×2台": 160,
  "広葉樹伐採+除根積み込みまでmin重機0.45+0.25×2台": 180,
  "広葉樹伐採+除根積み込みまでmin重機0.45×1台": 100,
  "広葉樹伐採+除根積み込みまでmin重機0.25×1台": 80,
};

// 7.10 現場条件（11項目 + 悪化係数）
export interface SiteCondition {
  id: string;
  label: string;
  coefficient: number; // 悪化係数（1.0以上。チェック時に歩掛りに掛ける）
}

export const SITE_CONDITIONS: SiteCondition[] = [
  { id: 'narrow_path', label: '搬出路が狭い（幅員2m以下）', coefficient: 1.15 },
  { id: 'steps', label: '段差/階段あり（手運び必要）', coefficient: 1.2 },
  { id: 'slope', label: '坂/傾斜地（15度以上）', coefficient: 1.15 },
  { id: 'soft_ground', label: '地盤ぬかるみ（雨天後）', coefficient: 1.2 },
  { id: 'overhead_wire', label: '架空線近接（5m以内）', coefficient: 1.15 },
  { id: 'building_near', label: '建物近接（倒す方向制限）', coefficient: 1.2 },
  { id: 'traffic_control', label: '交通規制必要（誘導員）', coefficient: 1.1 },
  { id: 'no_yard', label: 'ヤードなし（仮置き不可）', coefficient: 1.25 },
  { id: 'long_carry', label: '手運び距離長（50m以上）', coefficient: 1.3 },
  { id: 'manual_only', label: '人力のみ（重機不可）', coefficient: 1.5 },
  { id: 'tight_swing', label: '重機旋回厳（狭小地）', coefficient: 1.15 },
];

// 歩掛りをテーブルから検索
export function lookupPaceRate(
  species: string,
  taskType: string,
  taskScope: string,
  level: string,
  equipment: string
): number {
  const key = species + taskType + taskScope + level + equipment;
  return PACE_RATES[key] ?? 200; // 見つからない場合はデフォルト200
}
