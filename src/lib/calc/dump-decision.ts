/**
 * 伐採工事積算アプリ - ダンプ決定ロジック
 * logic-spec.md セクション3より実装
 */

import type { Species, PartType } from '../types/enums';
import type { DumpDecisionInput, DumpPlanned, DumpDecisionResult } from '../types/project';
import type { DumpSpec } from '../types/master';
import { getPartKey } from './dump-calc';
import { DUMP_SPECS } from './master-data';

/**
 * ダンプ決定の差分・判定を計算
 *
 * ★最重要ロジック★
 * - 両方>=0 → OK（差が小さい方の単位で表示）
 * - どちらか<0 → 不足（不足側の単位で表示）
 *
 * @param input - ダンプ決定入力（手入力の台数）
 * @param planned - 予定値（運搬体積・重量）
 * @param species - 樹種
 * @param dumpSpecs - ダンプ積載特性マスタ
 * @returns 差分・判定結果
 */
export function calculateDumpDecision(
  input: DumpDecisionInput,
  planned: DumpPlanned,
  species: Species,
  dumpSpecs: DumpSpec[] = DUMP_SPECS
): DumpDecisionResult {
  const partKey = getPartKey(species, input.part);

  // 各サイズのスペックを取得
  const spec2t = dumpSpecs.find(d => d.truckSize === '2t' && d.partKey === partKey);
  const spec4t = dumpSpecs.find(d => d.truckSize === '4t' && d.partKey === partKey);
  const spec10t = dumpSpecs.find(d => d.truckSize === '10t' && d.partKey === partKey);

  if (!spec2t || !spec4t || !spec10t) {
    throw new Error(`DumpSpec not found for partKey: ${partKey}`);
  }

  // 実績m³ = 2t台数×2t体積上限 + 4t台数×4t体積上限 + 10t台数×10t体積上限
  const actualM3 =
    input.trucks2t * spec2t.volumeLimit +
    input.trucks4t * spec4t.volumeLimit +
    input.trucks10t * spec10t.volumeLimit;

  // 実績t = 同様に重量上限で計算
  const actualT =
    input.trucks2t * spec2t.weightLimit +
    input.trucks4t * spec4t.weightLimit +
    input.trucks10t * spec10t.weightLimit;

  // 差分
  const diffM3 = actualM3 - planned.volumeM3;
  const diffT = actualT - planned.weightT;

  // 判定ロジック
  let judgement = '';

  if (actualM3 === 0 && actualT === 0) {
    // 未入力 → 空欄
    judgement = '';
  } else if (diffM3 >= 0 && diffT >= 0) {
    // ★両方OKの場合のみOK
    if (Math.abs(diffM3) <= Math.abs(diffT)) {
      // m³の差が小さい方で表示
      judgement = `✓OK +${diffM3.toFixed(1)}m³`;
    } else {
      // tの差が小さい方で表示
      judgement = `✓OK +${diffT.toFixed(1)}t`;
    }
  } else if (diffM3 < 0) {
    // m³が不足 → m³の不足を表示
    judgement = `✗不足 ${Math.abs(diffM3).toFixed(1)}m³`;
  } else {
    // t が不足（m³はOK） → tの不足を表示
    judgement = `✗不足 ${Math.abs(diffT).toFixed(1)}t`;
  }

  return {
    plannedM3: planned.volumeM3,
    plannedT: planned.weightT,
    actualM3,
    actualT,
    diffM3,
    diffT,
    judgement,
  };
}
