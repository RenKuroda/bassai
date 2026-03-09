/**
 * 伐採工事積算アプリ - 歩掛り計算ロジック
 * logic-spec.md セクション4より実装
 */

import type { PaceRate } from '../types/master';

/**
 * 歩掛り検索キーを生成
 * キー = 樹種 + 作業内容 + 作業範囲 + レベル + 重機構成
 *
 * @param species - 樹種
 * @param taskType - 作業内容
 * @param scope - 作業範囲
 * @param level - レベル
 * @param equipment - 重機構成
 * @returns 検索キー
 */
export function buildPaceKey(
  species: string,
  taskType: string,
  scope: string,
  level: string,
  equipment: string
): string {
  return `${species}${taskType}${scope}${level}${equipment}`;
}

/**
 * 歩掛りレートを取得
 *
 * @param key - 検索キー
 * @param paceRates - 歩掛りテーブル
 * @returns 歩掛り(m²/日) または undefined
 */
export function lookupPaceRate(key: string, paceRates: PaceRate[]): number | undefined {
  const entry = paceRates.find(p => p.searchKey === key);
  return entry?.areaPerDay;
}

/**
 * スケジュール（日数・時間）を計算
 *
 * @param areaM2 - 対象面積(m²)
 * @param paceRate - 歩掛り(m²/日)
 * @param irregularHours - イレギュラー合計時間(h)
 * @returns { m2BaseDays, m2BaseHours, totalHours, requiredDays }
 */
export function calculateSchedule(
  areaM2: number,
  paceRate: number,
  irregularHours: number
): {
  m2BaseDays: number;
  m2BaseHours: number;
  totalHours: number;
  requiredDays: number;
} {
  // m²ベース日数 = ROUNDUP(対象面積 / 歩掛り)
  const m2BaseDays = Math.ceil(areaM2 / paceRate);

  // m²ベース時間 = 日数 × 6 (h)
  const m2BaseHours = m2BaseDays * 6;

  // 総作業時間 = m²ベース時間 + イレギュラー合計
  const totalHours = m2BaseHours + irregularHours;

  // 必要日数 = ROUNDUP(総作業時間 / 6)
  const requiredDays = Math.ceil(totalHours / 6);

  return {
    m2BaseDays,
    m2BaseHours,
    totalHours,
    requiredDays,
  };
}
