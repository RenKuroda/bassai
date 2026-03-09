/**
 * 伐採工事積算アプリ - 案件データ型定義
 */

import type { Species, CrownWidth, BranchDensity, SoilAttachment, PartType, TruckSize } from './enums';

// 樹木入力行（入力7項目）
export interface TreeRowInput {
  species: Species | null;        // 樹種（空欄可）
  count: number;                   // 本数
  heightM: number;                 // 高さ(m)
  diameterMm: number;              // 直径(mm)
  crownWidth: CrownWidth | null;   // 樹冠幅
  branchDensity: BranchDensity | null; // 枝葉の詰まり具合
  soilAttachment: SoilAttachment | null; // 根の土付き状態
}

// 樹木行計算結果
export interface TreeRowResult {
  cylinderVolume: number;    // 円柱体積(m³)
  trunkWeightPercent: number;   // 幹重量%
  branchWeightPercent: number;  // 枝葉重量%
  rootWeightPercent: number;    // 根重量%
  trunkWeightPerUnit: number;   // 幹重量/本(t)
  branchWeightPerUnit: number;  // 枝葉重量/本(t)
  rootWeightPerUnit: number;    // 根重量/本(t)
  totalWeight: number;          // 数量(t) = (幹+枝葉+根)/本 × 本数
}

// 合計計算結果
export interface TreeTotals {
  trunkTotal: number;      // 幹合計(t)
  branchTotal: number;     // 枝葉合計(t)
  rootTotal: number;       // 根合計(t)
  grandTotal: number;      // 総数量(t)
}

// ダンプ換算結果（1部位分）
export interface DumpCalcResult {
  part: PartType;                 // 部位
  weight: number;                 // 重量(t)
  gravity: number;                // 比重(t/m³)
  actualVolume: number;           // 実体積(m³)
  voidCoefficient: number;        // 空隙係数
  transportVolume: number;        // 運搬体積(m³)
  trucks2t: number;               // 2t台数
  trucks4t: number;               // 4t台数
  trucks10t: number;              // 10t台数
}

// ダンプ決定入力（1部位分）
export interface DumpDecisionInput {
  part: PartType;        // 部位
  trucks2t: number;      // 2t台数（手入力）
  trucks4t: number;      // 4t台数（手入力）
  trucks10t: number;     // 10t台数（手入力）
}

// ダンプ決定の予定値
export interface DumpPlanned {
  volumeM3: number;      // 予定m³（運搬体積）
  weightT: number;       // 予定t（重量）
}

// ダンプ決定結果
export interface DumpDecisionResult {
  plannedM3: number;     // 予定m³
  plannedT: number;      // 予定t
  actualM3: number;      // 実績m³
  actualT: number;       // 実績t
  diffM3: number;        // 差分m³
  diffT: number;         // 差分t
  judgement: string;     // 判定文字列（"✓OK +2.5m³", "✗不足 3.2t", "" 等）
}

// 原価明細項目
export interface CostItem {
  itemName: string;      // 項目
  unitPrice: number;     // 単価（円）
  quantity: number;      // 数量
  amount: number;        // 金額（円）
}
