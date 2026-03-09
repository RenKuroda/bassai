/**
 * 重量計算ロジック テスト
 * logic-spec.md セクション8.1 の検証用テストケースに基づく
 */

import { describe, it, expect } from 'vitest';
import { calculateCylinderVolume, calculateTreeRow, calculateTreeTotals } from '../weight';
import type { TreeRowInput } from '@/lib/types/project';

describe('calculateCylinderVolume', () => {
  it('針葉樹 H=12m D=900mm → 円柱体積=7.6302m³', () => {
    // 3.14 × (0.9/2)² × 12 = 3.14 × 0.2025 × 12 = 7.6302
    const result = calculateCylinderVolume(12, 900);
    expect(result).toBeCloseTo(7.6302, 4);
  });

  it('H=0m → 体積=0', () => {
    const result = calculateCylinderVolume(0, 900);
    expect(result).toBe(0);
  });

  it('D=0mm → 体積=0', () => {
    const result = calculateCylinderVolume(12, 0);
    expect(result).toBe(0);
  });
});

describe('calculateTreeRow', () => {
  const baseInput: TreeRowInput = {
    species: '針葉樹',
    count: 30,
    heightM: 12,
    diameterMm: 900,
    crownWidth: '普通（8-12m）',
    branchDensity: '普通',
    soilAttachment: 'なし',
  };

  it('針葉樹 H=12m D=900mm → 幹重量/本=0.7630t', () => {
    const result = calculateTreeRow(baseInput);
    // 幹重量/本 = 7.6302 × 0.100 = 0.7630
    expect(result.trunkWeightPerUnit).toBeCloseTo(0.7630, 4);
  });

  it('針葉樹 H=12m D=900mm → 枝葉重量/本=0.5723t', () => {
    const result = calculateTreeRow(baseInput);
    // 枝葉重量/本 = 7.6302 × 0.075 × 1.0 × 1.0 = 0.5723
    expect(result.branchWeightPerUnit).toBeCloseTo(0.5723, 4);
  });

  it('針葉樹 H=12m D=900mm → 根重量/本=0.5723t', () => {
    const result = calculateTreeRow(baseInput);
    // 根重量/本 = 7.6302 × 0.075 × 1.0 = 0.5723
    expect(result.rootWeightPerUnit).toBeCloseTo(0.5723, 4);
  });

  it('針葉樹 30本 → 数量合計=57.227t', () => {
    const result = calculateTreeRow(baseInput);
    // 数量 = (0.7630 + 0.5723 + 0.5723) × 30 = 1.9076 × 30 = 57.227
    expect(result.totalWeight).toBeCloseTo(57.227, 3);
  });

  it('空行（樹種なし）は全て0になること', () => {
    const emptyInput: TreeRowInput = {
      species: null,
      count: 30,
      heightM: 12,
      diameterMm: 900,
      crownWidth: '普通（8-12m）',
      branchDensity: '普通',
      soilAttachment: 'なし',
    };
    const result = calculateTreeRow(emptyInput);

    expect(result.cylinderVolume).toBe(0);
    expect(result.trunkWeightPerUnit).toBe(0);
    expect(result.branchWeightPerUnit).toBe(0);
    expect(result.rootWeightPerUnit).toBe(0);
    expect(result.totalWeight).toBe(0);
  });

  it('樹冠幅補正が反映されること', () => {
    const wideInput: TreeRowInput = {
      ...baseInput,
      crownWidth: '広い（16-20m）', // 補正係数 1.5
    };
    const result = calculateTreeRow(wideInput);
    // 枝葉重量/本 = 7.6302 × 0.075 × 1.5 × 1.0 = 0.8584
    expect(result.branchWeightPerUnit).toBeCloseTo(0.8584, 3);
  });

  it('詰まり補正が反映されること', () => {
    const denseInput: TreeRowInput = {
      ...baseInput,
      branchDensity: '疎（老木・枯れ枝多）', // 補正係数 1.3
    };
    const result = calculateTreeRow(denseInput);
    // 枝葉重量/本 = 7.6302 × 0.075 × 1.0 × 1.3 = 0.7440
    expect(result.branchWeightPerUnit).toBeCloseTo(0.5723 * 1.3, 4);
  });

  it('土付き補正が反映されること', () => {
    const soilInput: TreeRowInput = {
      ...baseInput,
      soilAttachment: '多い', // 補正係数 1.5
    };
    const result = calculateTreeRow(soilInput);
    // 根重量/本 = 7.6302 × 0.075 × 1.5 = 0.8584
    expect(result.rootWeightPerUnit).toBeCloseTo(0.8584, 3);
  });
});

describe('calculateTreeTotals', () => {
  it('針葉樹30本の合計: 幹22.891t, 枝葉17.168t, 根17.168t, 総数量57.227t', () => {
    const input: TreeRowInput = {
      species: '針葉樹',
      count: 30,
      heightM: 12,
      diameterMm: 900,
      crownWidth: '普通（8-12m）',
      branchDensity: '普通',
      soilAttachment: 'なし',
    };

    const result = calculateTreeRow(input);
    const totals = calculateTreeTotals([input], [result]);

    // 幹合計 = 0.7630 × 30 = 22.891
    expect(totals.trunkTotal).toBeCloseTo(22.891, 3);
    // 枝葉合計 = 0.5723 × 30 = 17.168
    expect(totals.branchTotal).toBeCloseTo(17.168, 3);
    // 根合計 = 0.5723 × 30 = 17.168
    expect(totals.rootTotal).toBeCloseTo(17.168, 3);
    // 総数量 = 57.227
    expect(totals.grandTotal).toBeCloseTo(57.227, 3);
  });

  it('複数行の合計が正しく計算されること', () => {
    const input1: TreeRowInput = {
      species: '針葉樹',
      count: 10,
      heightM: 12,
      diameterMm: 900,
      crownWidth: '普通（8-12m）',
      branchDensity: '普通',
      soilAttachment: 'なし',
    };
    const input2: TreeRowInput = {
      species: '針葉樹',
      count: 20,
      heightM: 12,
      diameterMm: 900,
      crownWidth: '普通（8-12m）',
      branchDensity: '普通',
      soilAttachment: 'なし',
    };

    const result1 = calculateTreeRow(input1);
    const result2 = calculateTreeRow(input2);
    const totals = calculateTreeTotals([input1, input2], [result1, result2]);

    // 合計は30本と同じ結果になる
    expect(totals.trunkTotal).toBeCloseTo(22.891, 3);
    expect(totals.branchTotal).toBeCloseTo(17.168, 3);
    expect(totals.rootTotal).toBeCloseTo(17.168, 3);
    expect(totals.grandTotal).toBeCloseTo(57.227, 3);
  });
});
