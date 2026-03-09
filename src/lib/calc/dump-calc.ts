/**
 * 伐採工事積算アプリ - ダンプ換算ロジック
 * logic-spec.md セクション2より実装
 */

import type { Species, PartType, PartKey, GravityBasis, TruckSize } from '../types/enums';
import type { DumpCalcResult, TreeTotals } from '../types/project';
import type { DumpSpec, SpeciesCoefficient, SpecificGravityEntry } from '../types/master';
import {
  getDumpSpec,
  getSpecificGravity,
  getSpeciesCoefficient,
  DUMP_SPECS,
  SPECIFIC_GRAVITY,
  SPECIES_COEFFICIENTS,
} from './master-data';

/**
 * 部位キーを取得
 * 竹の場合は "竹幹"/"竹根" に切り替え、それ以外はそのまま
 * ※ 枝葉は常に "枝葉"（竹にも枝葉キーはない→通常の"枝葉"を使用）
 *
 * @param species - 樹種
 * @param part - 部位
 * @returns 部位キー
 */
export function getPartKey(species: Species, part: PartType): PartKey {
  const isBamboo = species === '孟宗竹' || species === '真竹';

  if (!isBamboo) {
    return part;
  }

  // 竹の場合
  if (part === '幹') return '竹幹';
  if (part === '根') return '竹根';
  // 枝葉は常に "枝葉"
  return '枝葉';
}

/**
 * 1部位のダンプ台数を算出
 *
 * @param part - 部位
 * @param weight - 重量(t)
 * @param transportVolume - 運搬体積(m³)
 * @param partKey - 部位キー
 * @param dumpSpecs - ダンプ積載特性マスタ
 * @returns 各トラックサイズの台数 { trucks2t, trucks4t, trucks10t }
 */
export function calculateDumpForPart(
  part: PartType,
  weight: number,
  transportVolume: number,
  partKey: PartKey,
  dumpSpecs: DumpSpec[] = DUMP_SPECS
): { trucks2t: number; trucks4t: number; trucks10t: number } {
  // 重量=0なら台数=0
  if (weight === 0) {
    return { trucks2t: 0, trucks4t: 0, trucks10t: 0 };
  }

  const calcTrucks = (size: TruckSize): number => {
    const spec = dumpSpecs.find(d => d.truckSize === size && d.partKey === partKey);
    if (!spec) {
      throw new Error(`DumpSpec not found: ${size} / ${partKey}`);
    }

    // t台数 = ROUNDUP(重量/積載t)
    const tTrucks = Math.ceil(weight / spec.weightLimit);
    // m³台数 = ROUNDUP(運搬体積/積載m³)
    const m3Trucks = Math.ceil(transportVolume / spec.volumeLimit);
    // 最終台数 = MAX(t台数, m³台数)
    return Math.max(tTrucks, m3Trucks);
  };

  return {
    trucks2t: calcTrucks('2t'),
    trucks4t: calcTrucks('4t'),
    trucks10t: calcTrucks('10t'),
  };
}

/**
 * 全ダンプ換算を計算（幹・枝葉・根）
 *
 * @param totals - 部位別合計重量
 * @param species - 樹種
 * @param gravityBasis - 比重基準（生木/乾燥）。部位ごとに指定可能
 * @param speciesCoefficients - 樹種係数マスタ
 * @param specificGravity - 比重マスタ
 * @param dumpSpecs - ダンプ積載特性マスタ
 * @returns 部位ごとのダンプ換算結果
 */
export function calculateAllDumps(
  totals: TreeTotals,
  species: Species,
  gravityBasis: { trunk: GravityBasis; branch: GravityBasis; root: GravityBasis },
  speciesCoefficients: SpeciesCoefficient[] = SPECIES_COEFFICIENTS,
  specificGravity: SpecificGravityEntry[] = SPECIFIC_GRAVITY,
  dumpSpecs: DumpSpec[] = DUMP_SPECS
): DumpCalcResult[] {
  const coef = speciesCoefficients.find(c => c.species === species);
  if (!coef) {
    throw new Error(`Unknown species: ${species}`);
  }

  const parts: { part: PartType; weight: number; voidCoef: number; gravityKey: string }[] = [
    {
      part: '幹',
      weight: totals.trunkTotal,
      voidCoef: coef.trunkVoid,
      gravityKey: `幹${gravityBasis.trunk}`,
    },
    {
      part: '枝葉',
      weight: totals.branchTotal,
      voidCoef: coef.branchVoid,
      gravityKey: `枝葉${gravityBasis.branch}`,
    },
    {
      part: '根',
      weight: totals.rootTotal,
      voidCoef: coef.rootVoid,
      gravityKey: `根${gravityBasis.root}`,
    },
  ];

  return parts.map(({ part, weight, voidCoef, gravityKey }) => {
    // 比重を取得
    const gravityEntry = specificGravity.find(g => g.key === gravityKey);
    const gravity = gravityEntry?.gravity ?? 1;

    // 実体積 = 重量 / 比重
    const actualVolume = weight / gravity;

    // 運搬体積 = 実体積 × 空隙係数
    const transportVolume = actualVolume * voidCoef;

    // 部位キーを取得
    const partKey = getPartKey(species, part);

    // ダンプ台数を計算
    const trucks = calculateDumpForPart(part, weight, transportVolume, partKey, dumpSpecs);

    return {
      part,
      weight,
      gravity,
      actualVolume,
      voidCoefficient: voidCoef,
      transportVolume,
      trucks2t: trucks.trucks2t,
      trucks4t: trucks.trucks4t,
      trucks10t: trucks.trucks10t,
    };
  });
}
