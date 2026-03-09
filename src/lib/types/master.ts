/**
 * 伐採工事積算アプリ - マスタデータ型定義
 */

import type { Species, PartKey, TruckSize } from './enums';

// 樹種別係数（重量係数+空隙係数）
export interface SpeciesCoefficient {
  species: Species;
  trunkCoef: number;     // 幹係数
  branchCoef: number;    // 枝葉係数
  rootCoef: number;      // 根係数
  totalCoef: number;     // 総合係数
  trunkVoid: number;     // 幹空隙係数
  branchVoid: number;    // 枝葉空隙係数
  rootVoid: number;      // 根空隙係数
}

// 補正テーブルエントリ
export interface CorrectionEntry {
  key: string;           // 選択肢の表示名
  coefficient: number;   // 補正係数
}

// 比重テーブルエントリ
export interface SpecificGravityEntry {
  key: string;           // "幹生木", "幹乾燥" 等
  gravity: number;       // 比重(t/m³)
}

// ダンプ積載特性
export interface DumpSpec {
  truckSize: TruckSize;  // トラックサイズ
  partKey: PartKey;      // 部位キー
  weightLimit: number;   // 重量上限(t)
  volumeLimit: number;   // 体積上限(m³)
}

// 歩掛りレート
export interface PaceRate {
  searchKey: string;     // 検索キー（樹種+作業内容+範囲+レベル+重機構成の連結）
  areaPerDay: number;    // m²/日
}

// 単価テーブル
export interface UnitPrice {
  itemName: string;      // 項目名
  unitPrice: number;     // 単価（円）
  unit: string;          // 単位（"日", "台", "t" 等）
}

// イレギュラー工種
export interface IrregularTask {
  taskName: string;      // 工種名
  hoursPerUnit: number;  // 時間/本(h)
  requiredEquipment: string[]; // 必要機材
}
