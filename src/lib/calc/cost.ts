/**
 * 伐採工事積算アプリ - 原価計算ロジック
 * logic-spec.md セクション5より実装
 */

import type { CostItem } from '../types/project';

/**
 * 原価計算パラメータ
 */
export interface CostParams {
  // 人件費
  requiredDays: number;         // 必要日数（現場作業員・重機オペレーター）
  trafficGuardDays: number;     // 交通誘導員日数（手入力）

  // 機材費（手入力日数/数量）
  heavyMachine045Days: number;  // 重機0.45m³
  heavyMachine025Days: number;  // 重機0.25m³
  aerialLiftDays: number;       // 高所作業車
  protectionCans: number;       // 防護缶取付（箇所数）
  zipperFoxDays: number;        // ジッパーフォックス
  rafter13tDays: number;        // 13tラフター
  rafter16tDays: number;        // 16tラフター
  rafter25tDays: number;        // 25tラフター
  climberManDays: number;       // 空師（人日）

  // 運搬費
  dumpTruckCount: number;       // 4tダンプ台数（自動参照）

  // 処分費（重量）
  trunkWeightT: number;         // 幹重量(t)
  branchWeightT: number;        // 枝葉重量(t)
  rootWeightT: number;          // 根重量(t)
}

/**
 * 原価計算結果
 */
export interface CostResult {
  laborCosts: CostItem[];       // 人件費明細
  equipmentCosts: CostItem[];   // 機材費明細
  transportCosts: CostItem[];   // 運搬費明細
  disposalCosts: CostItem[];    // 処分費明細

  laborTotal: number;           // 人件費計
  equipmentTotal: number;       // 機材費計
  transportTotal: number;       // 運搬費計
  disposalTotal: number;        // 処分費計

  subtotal: number;             // 税抜合計
  tax: number;                  // 消費税
  grandTotal: number;           // 税込合計
}

/**
 * 原価を計算
 *
 * @param params - 原価計算パラメータ
 * @returns 原価計算結果
 */
export function calculateCosts(params: CostParams): CostResult {
  // 人件費
  const laborCosts: CostItem[] = [
    {
      itemName: '現場作業員',
      unitPrice: 25000,
      quantity: params.requiredDays,
      amount: 25000 * params.requiredDays,
    },
    {
      itemName: '重機オペレーター',
      unitPrice: 30000,
      quantity: params.requiredDays,
      amount: 30000 * params.requiredDays,
    },
    {
      itemName: '交通誘導員',
      unitPrice: 15000,
      quantity: params.trafficGuardDays,
      amount: 15000 * params.trafficGuardDays,
    },
  ];

  // 機材費
  const equipmentCosts: CostItem[] = [
    {
      itemName: '重機0.45m³',
      unitPrice: 35000,
      quantity: params.heavyMachine045Days,
      amount: 35000 * params.heavyMachine045Days,
    },
    {
      itemName: '重機0.25m³',
      unitPrice: 25000,
      quantity: params.heavyMachine025Days,
      amount: 25000 * params.heavyMachine025Days,
    },
    {
      itemName: '高所作業車',
      unitPrice: 40000,
      quantity: params.aerialLiftDays,
      amount: 40000 * params.aerialLiftDays,
    },
    {
      itemName: '防護缶取付',
      unitPrice: 30000,
      quantity: params.protectionCans,
      amount: 30000 * params.protectionCans,
    },
    {
      itemName: 'ジッパーフォックス',
      unitPrice: 20000,
      quantity: params.zipperFoxDays,
      amount: 20000 * params.zipperFoxDays,
    },
    {
      itemName: '13tラフター',
      unitPrice: 80000,
      quantity: params.rafter13tDays,
      amount: 80000 * params.rafter13tDays,
    },
    {
      itemName: '16tラフター',
      unitPrice: 100000,
      quantity: params.rafter16tDays,
      amount: 100000 * params.rafter16tDays,
    },
    {
      itemName: '25tラフター',
      unitPrice: 130000,
      quantity: params.rafter25tDays,
      amount: 130000 * params.rafter25tDays,
    },
    {
      itemName: '空師',
      unitPrice: 50000,
      quantity: params.climberManDays,
      amount: 50000 * params.climberManDays,
    },
  ];

  // 運搬費
  const transportCosts: CostItem[] = [
    {
      itemName: '4tダンプ',
      unitPrice: 8000,
      quantity: params.dumpTruckCount,
      amount: 8000 * params.dumpTruckCount,
    },
  ];

  // 処分費
  const disposalCosts: CostItem[] = [
    {
      itemName: '幹処分',
      unitPrice: 5000,
      quantity: params.trunkWeightT,
      amount: 5000 * params.trunkWeightT,
    },
    {
      itemName: '枝葉処分',
      unitPrice: 3000,
      quantity: params.branchWeightT,
      amount: 3000 * params.branchWeightT,
    },
    {
      itemName: '根処分',
      unitPrice: 6000,
      quantity: params.rootWeightT,
      amount: 6000 * params.rootWeightT,
    },
  ];

  // 各カテゴリの合計
  const laborTotal = laborCosts.reduce((sum, item) => sum + item.amount, 0);
  const equipmentTotal = equipmentCosts.reduce((sum, item) => sum + item.amount, 0);
  const transportTotal = transportCosts.reduce((sum, item) => sum + item.amount, 0);
  const disposalTotal = disposalCosts.reduce((sum, item) => sum + item.amount, 0);

  // 税抜合計
  const subtotal = laborTotal + equipmentTotal + transportTotal + disposalTotal;

  // 消費税（10%）
  const tax = subtotal * 0.1;

  // 税込合計
  const grandTotal = subtotal + tax;

  return {
    laborCosts,
    equipmentCosts,
    transportCosts,
    disposalCosts,
    laborTotal,
    equipmentTotal,
    transportTotal,
    disposalTotal,
    subtotal,
    tax,
    grandTotal,
  };
}
