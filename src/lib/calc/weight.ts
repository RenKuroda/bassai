/**
 * 伐採工事積算アプリ - 重量計算ロジック
 * logic-spec.md セクション1より実装
 */

import type { TreeRowInput, TreeRowResult, TreeTotals } from '../types/project';
import type { SpeciesCoefficient, CorrectionEntry } from '../types/master';
import {
  getSpeciesCoefficient,
  getCorrectionCoefficient,
  CROWN_CORRECTIONS,
  DENSITY_CORRECTIONS,
  SOIL_CORRECTIONS,
  SPECIES_COEFFICIENTS,
} from './master-data';

/**
 * 円柱体積を計算
 * 式: 3.14 × (D/1000/2)² × H
 * ※ π=3.14 を使用（Math.PIではない）
 *
 * @param heightM - 高さ(m)
 * @param diameterMm - 直径(mm)
 * @returns 円柱体積(m³)
 */
export function calculateCylinderVolume(heightM: number, diameterMm: number): number {
  const radiusM = diameterMm / 1000 / 2;
  return 3.14 * radiusM * radiusM * heightM;
}

/**
 * 1行分の樹木計算
 * 樹種が空欄の場合は全て0を返す
 *
 * @param input - 樹木入力データ
 * @param speciesCoefficients - 樹種係数マスタ（オプション、デフォルトはSPECIES_COEFFICIENTS）
 * @param crownCorrections - 樹冠幅補正マスタ（オプション）
 * @param densityCorrections - 詰まり補正マスタ（オプション）
 * @param soilCorrections - 土付き補正マスタ（オプション）
 * @returns 計算結果
 */
export function calculateTreeRow(
  input: TreeRowInput,
  speciesCoefficients: SpeciesCoefficient[] = SPECIES_COEFFICIENTS,
  crownCorrections: CorrectionEntry[] = CROWN_CORRECTIONS,
  densityCorrections: CorrectionEntry[] = DENSITY_CORRECTIONS,
  soilCorrections: CorrectionEntry[] = SOIL_CORRECTIONS
): TreeRowResult {
  // 樹種が空欄の場合は全て0
  if (!input.species) {
    return {
      cylinderVolume: 0,
      trunkWeightPercent: 0,
      branchWeightPercent: 0,
      rootWeightPercent: 0,
      trunkWeightPerUnit: 0,
      branchWeightPerUnit: 0,
      rootWeightPerUnit: 0,
      totalWeight: 0,
    };
  }

  // 樹種係数を取得
  const coef = speciesCoefficients.find(c => c.species === input.species);
  if (!coef) {
    throw new Error(`Unknown species: ${input.species}`);
  }

  // 円柱体積
  const cylinderVolume = calculateCylinderVolume(input.heightM, input.diameterMm);

  // 重量%
  const trunkWeightPercent = coef.trunkCoef / coef.totalCoef;
  const branchWeightPercent = coef.branchCoef / coef.totalCoef;
  const rootWeightPercent = coef.rootCoef / coef.totalCoef;

  // 補正係数
  const crownCorr = getCorrectionCoefficient(crownCorrections, input.crownWidth);
  const densityCorr = getCorrectionCoefficient(densityCorrections, input.branchDensity);
  const soilCorr = getCorrectionCoefficient(soilCorrections, input.soilAttachment);

  // 部位別重量/本
  const trunkWeightPerUnit = cylinderVolume * coef.trunkCoef;
  const branchWeightPerUnit = cylinderVolume * coef.branchCoef * crownCorr * densityCorr;
  const rootWeightPerUnit = cylinderVolume * coef.rootCoef * soilCorr;

  // 数量 = (幹+枝葉+根)/本 × 本数
  const totalWeight = (trunkWeightPerUnit + branchWeightPerUnit + rootWeightPerUnit) * input.count;

  return {
    cylinderVolume,
    trunkWeightPercent,
    branchWeightPercent,
    rootWeightPercent,
    trunkWeightPerUnit,
    branchWeightPerUnit,
    rootWeightPerUnit,
    totalWeight,
  };
}

/**
 * 全行の合計を計算（SUMPRODUCT相当）
 *
 * @param rows - 入力行の配列
 * @param results - 計算結果の配列（rowsと同じ長さ）
 * @returns 合計値
 */
export function calculateTreeTotals(
  rows: TreeRowInput[],
  results: TreeRowResult[]
): TreeTotals {
  let trunkTotal = 0;
  let branchTotal = 0;
  let rootTotal = 0;
  let grandTotal = 0;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const result = results[i];
    if (!result) continue;

    // SUMPRODUCT: 各部位重量/本 × 本数
    trunkTotal += result.trunkWeightPerUnit * row.count;
    branchTotal += result.branchWeightPerUnit * row.count;
    rootTotal += result.rootWeightPerUnit * row.count;
    grandTotal += result.totalWeight;
  }

  return {
    trunkTotal,
    branchTotal,
    rootTotal,
    grandTotal,
  };
}
