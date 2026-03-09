/**
 * ダンプ換算ロジック テスト
 * logic-spec.md セクション8.1 の検証用テストケースに基づく
 */

import { describe, it, expect } from 'vitest';
import { getPartKey, calculateDumpForPart, calculateAllDumps } from '../dump-calc';
import type { TreeTotals } from '@/lib/types/project';

describe('getPartKey', () => {
  it('針葉樹の幹 → "幹"', () => {
    expect(getPartKey('針葉樹', '幹')).toBe('幹');
  });

  it('針葉樹の枝葉 → "枝葉"', () => {
    expect(getPartKey('針葉樹', '枝葉')).toBe('枝葉');
  });

  it('針葉樹の根 → "根"', () => {
    expect(getPartKey('針葉樹', '根')).toBe('根');
  });

  it('孟宗竹の幹 → "竹幹"', () => {
    expect(getPartKey('孟宗竹', '幹')).toBe('竹幹');
  });

  it('孟宗竹の枝葉 → "枝葉"（竹でも枝葉は"枝葉"）', () => {
    expect(getPartKey('孟宗竹', '枝葉')).toBe('枝葉');
  });

  it('孟宗竹の根 → "竹根"', () => {
    expect(getPartKey('孟宗竹', '根')).toBe('竹根');
  });

  it('真竹の幹 → "竹幹"', () => {
    expect(getPartKey('真竹', '幹')).toBe('竹幹');
  });

  it('真竹の根 → "竹根"', () => {
    expect(getPartKey('真竹', '根')).toBe('竹根');
  });
});

describe('calculateDumpForPart', () => {
  it('重量0の場合は全て0台', () => {
    const result = calculateDumpForPart('幹', 0, 0, '幹');
    expect(result.trucks2t).toBe(0);
    expect(result.trucks4t).toBe(0);
    expect(result.trucks10t).toBe(0);
  });

  it('幹: 重量2.5t, 運搬8m³ → 4tが1台（MAX(1,1)=1）', () => {
    // 4t幹: 重量上限2.5t, 体積上限8m³
    const result = calculateDumpForPart('幹', 2.5, 8, '幹');
    expect(result.trucks4t).toBe(1);
  });
});

describe('calculateAllDumps - 針葉樹30本（乾燥）', () => {
  // 入力: 針葉樹30本, 幹22.891t, 枝葉17.168t, 根17.168t
  const totals: TreeTotals = {
    trunkTotal: 22.891,
    branchTotal: 17.168,
    rootTotal: 17.168,
    grandTotal: 57.227,
  };

  const gravityBasis = {
    trunk: '乾燥' as const,
    branch: '乾燥' as const,
    root: '乾燥' as const,
  };

  it('幹: 4tダンプ10台', () => {
    // 幹: 22.891t / 0.50比重 = 45.78m³ × 1.3空隙 = 59.52m³
    // 4t: t台数=ROUNDUP(22.891/2.5)=10, m³台数=ROUNDUP(59.52/8)=8, 最終=10
    const results = calculateAllDumps(totals, '針葉樹', gravityBasis);
    const trunkResult = results.find(r => r.part === '幹');

    expect(trunkResult).toBeDefined();
    expect(trunkResult!.trucks4t).toBe(10);
  });

  it('幹: 10tダンプ3台', () => {
    // 10t: t台数=ROUNDUP(22.891/8)=3, m³台数=ROUNDUP(59.52/27)=3, 最終=3
    const results = calculateAllDumps(totals, '針葉樹', gravityBasis);
    const trunkResult = results.find(r => r.part === '幹');

    expect(trunkResult).toBeDefined();
    expect(trunkResult!.trucks10t).toBe(3);
  });

  it('枝葉: 4tダンプ12台', () => {
    // 枝葉: 17.168t / 0.30比重 = 57.23m³ × 2.0空隙 = 114.45m³
    // 4t: t台数=ROUNDUP(17.168/2.0)=9, m³台数=ROUNDUP(114.45/10)=12, 最終=12
    const results = calculateAllDumps(totals, '針葉樹', gravityBasis);
    const branchResult = results.find(r => r.part === '枝葉');

    expect(branchResult).toBeDefined();
    expect(branchResult!.trucks4t).toBe(12);
  });

  it('枝葉: 10tダンプ5台', () => {
    // 10t: t台数=ROUNDUP(17.168/6.5)=3, m³台数=ROUNDUP(114.45/27)=5, 最終=5
    const results = calculateAllDumps(totals, '針葉樹', gravityBasis);
    const branchResult = results.find(r => r.part === '枝葉');

    expect(branchResult).toBeDefined();
    expect(branchResult!.trucks10t).toBe(5);
  });

  it('根: 4tダンプ10台', () => {
    // 根: 17.168t / 0.50比重 = 34.34m³ × 1.6空隙 = 54.94m³
    // 4t: t台数=ROUNDUP(17.168/2.5)=7, m³台数=ROUNDUP(54.94/6)=10, 最終=10
    const results = calculateAllDumps(totals, '針葉樹', gravityBasis);
    const rootResult = results.find(r => r.part === '根');

    expect(rootResult).toBeDefined();
    expect(rootResult!.trucks4t).toBe(10);
  });

  it('根: 10tダンプ3台', () => {
    // 10t: t台数=ROUNDUP(17.168/8)=3, m³台数=ROUNDUP(54.94/20)=3, 最終=3
    const results = calculateAllDumps(totals, '針葉樹', gravityBasis);
    const rootResult = results.find(r => r.part === '根');

    expect(rootResult).toBeDefined();
    expect(rootResult!.trucks10t).toBe(3);
  });

  it('4tダンプ合計: 幹10 + 枝葉12 + 根10 = 32台', () => {
    const results = calculateAllDumps(totals, '針葉樹', gravityBasis);
    const total4t = results.reduce((sum, r) => sum + r.trucks4t, 0);
    expect(total4t).toBe(32);
  });

  it('10tダンプ合計: 幹3 + 枝葉5 + 根3 = 11台', () => {
    const results = calculateAllDumps(totals, '針葉樹', gravityBasis);
    const total10t = results.reduce((sum, r) => sum + r.trucks10t, 0);
    expect(total10t).toBe(11);
  });
});
