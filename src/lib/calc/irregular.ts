/**
 * 伐採工事積算アプリ - イレギュラー工種ロジック
 * logic-spec.md セクション6より実装
 */

import type { IrregularTask } from '../types/master';
import { IRREGULAR_TASKS } from './master-data';

/**
 * イレギュラー工種の入力項目
 */
export interface IrregularInput {
  taskName: string;    // 工種名
  count: number;       // 本数（または回数）
  species?: string;    // 樹種（発生材連携用）
  heightM?: number;    // 高さ（発生材連携用）
  diameterMm?: number; // 直径（発生材連携用）
  crownWidth?: string; // 樹冠幅（発生材連携用）
  branchDensity?: string; // 詰まり（発生材連携用）
  soilAttachment?: string; // 土付き（発生材連携用）
}

/**
 * イレギュラー工種の合計時間を計算
 *
 * @param items - イレギュラー工種入力リスト
 * @param tasks - イレギュラー工種マスタ
 * @returns 合計時間(h)
 */
export function calculateIrregularHours(
  items: IrregularInput[],
  tasks: IrregularTask[] = IRREGULAR_TASKS
): number {
  let totalHours = 0;

  for (const item of items) {
    const task = tasks.find(t => t.taskName === item.taskName);
    if (task) {
      totalHours += task.hoursPerUnit * item.count;
    }
  }

  return totalHours;
}

/**
 * イレギュラー工種から必要な機材リストを抽出
 *
 * @param items - イレギュラー工種入力リスト（count > 0 のもの）
 * @param tasks - イレギュラー工種マスタ
 * @returns 必要機材リスト（重複なし）
 */
export function extractRequiredEquipment(
  items: IrregularInput[],
  tasks: IrregularTask[] = IRREGULAR_TASKS
): string[] {
  const equipmentSet = new Set<string>();

  for (const item of items) {
    if (item.count <= 0) continue;

    const task = tasks.find(t => t.taskName === item.taskName);
    if (task) {
      for (const eq of task.requiredEquipment) {
        equipmentSet.add(eq);
      }
    }
  }

  return Array.from(equipmentSet);
}
