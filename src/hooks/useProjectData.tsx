'use client';

import { useState, useMemo, useCallback, createContext, useContext, ReactNode } from 'react';
import type { Species, CrownWidth, BranchDensity, SoilAttachment, GravityBasis, PartType } from '@/lib/types/enums';
import type { TreeRowInput, TreeRowResult, TreeTotals, DumpCalcResult, DumpDecisionInput, DumpDecisionResult } from '@/lib/types/project';
import { calculateTreeRow, calculateTreeTotals } from '@/lib/calc/weight';
import { calculateAllDumps } from '@/lib/calc/dump-calc';
import { calculateDumpDecision } from '@/lib/calc/dump-decision';
import { calculateIrregularHours, type IrregularInput } from '@/lib/calc/irregular';
import { calculateSchedule } from '@/lib/calc/pace';
import { calculateCosts, type CostParams } from '@/lib/calc/cost';
import { lookupPaceRate, SITE_CONDITIONS } from '@/lib/calc/master-data';

// ポリゴン座標
export interface LatLng {
  lat: number;
  lng: number;
}

// 個別の現場エントリ
export interface SiteEntry {
  id: string;
  name: string;
  address: string;
  areaM2: number;
  polygonCoords: LatLng[];
  treeSpacingM: number;
  species: Species | null;
}

// 案件情報 + 工事設定
export interface SiteInfo {
  siteName: string;
  estimateDate: string;
  address: string;
  sites: SiteEntry[];
  // 工事設定（全現場共通）
  taskType: '伐採のみ' | '伐採+除根' | null;
  taskScope: '切るだけ' | '積み込みまで' | null;
  equipment: string;
  dumpType: '2t' | '4t' | '10t';
  level: 'max' | 'mid' | 'min';
  // 後方互換用（sitesから自動計算）
  areaM2: number;
  polygonCoords: LatLng[];
  treeSpacingM: number;
  species: Species | null;
}

let _siteIdCounter = 0;
export function createSiteEntry(name: string = ''): SiteEntry {
  return {
    id: `site_${Date.now()}_${_siteIdCounter++}`,
    name,
    address: '',
    areaM2: 0,
    polygonCoords: [],
    treeSpacingM: 0,
    species: '針葉樹',
  };
}

// 現場条件チェック（キー = SiteCondition.id、値 = チェック状態）
export type SiteChecks = Record<string, boolean>;

// 機材費入力
export interface EquipmentCostInput {
  heavyMachine045Days: number;
  heavyMachine025Days: number;
  aerialLiftDays: number;
  protectionCans: number;
  zipperFoxDays: number;
  rafter13tDays: number;
  rafter16tDays: number;
  rafter25tDays: number;
  climberManDays: number;
  trafficGuardDays: number;
}

// 比重基準
export interface GravityBasisSettings {
  trunk: GravityBasis;
  branch: GravityBasis;
  root: GravityBasis;
}

// プロジェクトデータ全体
export interface ProjectData {
  id: string;
  name: string;
  siteInfo: SiteInfo;
  siteChecks: SiteChecks;
  treeInputs: TreeRowInput[];
  gravityBasis: GravityBasisSettings;
  dumpDecisions: DumpDecisionInput[];
  irregularInputs: IrregularInput[];
  otherWorkHours: number;
  equipmentCosts: EquipmentCostInput;
}

// 計算結果
export interface ProjectCalculations {
  treeResults: TreeRowResult[];
  treeTotals: TreeTotals;
  dumpCalcResults: DumpCalcResult[];
  dumpDecisionResults: DumpDecisionResult[];
  irregularHours: number;
  basePaceRate: number;        // ベース歩掛り（条件適用前）
  conditionMultiplier: number; // 現場条件の悪化係数（累積）
  paceRate: number;            // 調整後歩掛り（条件適用後）
  baseDays: number;
  baseHours: number;
  totalHours: number;
  requiredDays: number;
  costs: ReturnType<typeof calculateCosts>;
}

// 初期値
const createEmptyTreeInput = (): TreeRowInput => ({
  species: '針葉樹',
  count: 0,
  heightM: 12,
  diameterMm: 900,
  crownWidth: '普通（8-12m）',
  branchDensity: '普通',
  soilAttachment: 'なし',
});

const createInitialTreeInputs = (): TreeRowInput[] => [];

const createInitialSiteChecks = (): SiteChecks => {
  const checks: SiteChecks = {};
  SITE_CONDITIONS.forEach(cond => {
    checks[cond.id] = false;
  });
  return checks;
};

const createInitialDumpDecisions = (): DumpDecisionInput[] => [
  { part: '幹' as PartType, trucks2t: 0, trucks4t: 0, trucks10t: 0 },
  { part: '枝葉' as PartType, trucks2t: 0, trucks4t: 0, trucks10t: 0 },
  { part: '根' as PartType, trucks2t: 0, trucks4t: 0, trucks10t: 0 },
];

const createInitialIrregularInputs = (): IrregularInput[] => [
  { taskName: '電柱絡み', count: 0 },
  { taskName: '道路際の抜根（通常）', count: 0 },
  { taskName: '道路際の抜根（側溝残し）', count: 0 },
  { taskName: '株下げ（柔らかい木）', count: 0 },
  { taskName: '株下げ（硬い木）', count: 0 },
  { taskName: '埋設物あり（人力）', count: 0 },
  { taskName: '埋設物あり（重機）', count: 0 },
  { taskName: '狭小（ラフターなし）', count: 0 },
  { taskName: '13tラフター使用', count: 0 },
  { taskName: '16tラフター使用', count: 0 },
  { taskName: '25tラフター使用', count: 0 },
  { taskName: '抜根のみ（大：幹周90cm以上）', count: 0 },
  { taskName: '抜根のみ（中：幹周60-90cm）', count: 0 },
  { taskName: '抜根のみ（小：幹周60cm以下）', count: 0 },
];

export const createEmptyProjectData = (id: string = '', name: string = ''): ProjectData => ({
  id,
  name,
  siteInfo: {
    siteName: name,
    estimateDate: new Date().toISOString().split('T')[0],
    address: '',
    sites: [createSiteEntry('現場 1')],
    taskType: '伐採+除根',
    taskScope: '積み込みまで',
    equipment: '重機0.25×1台',
    dumpType: '4t',
    level: 'mid',
    // 後方互換用
    areaM2: 0,
    polygonCoords: [],
    treeSpacingM: 0,
    species: '針葉樹',
  },
  siteChecks: createInitialSiteChecks(),
  treeInputs: createInitialTreeInputs(),
  gravityBasis: {
    trunk: '乾燥',
    branch: '乾燥',
    root: '乾燥',
  },
  dumpDecisions: createInitialDumpDecisions(),
  irregularInputs: createInitialIrregularInputs(),
  otherWorkHours: 0,
  equipmentCosts: {
    heavyMachine045Days: 0,
    heavyMachine025Days: 0,
    aerialLiftDays: 0,
    protectionCans: 0,
    zipperFoxDays: 0,
    rafter13tDays: 0,
    rafter16tDays: 0,
    rafter25tDays: 0,
    climberManDays: 0,
    trafficGuardDays: 0,
  },
});

// sitesから後方互換フィールドを同期
function syncSiteInfoFromSites(siteInfo: SiteInfo): SiteInfo {
  const { sites } = siteInfo;
  if (sites.length === 0) return { ...siteInfo, areaM2: 0, polygonCoords: [], treeSpacingM: 0, species: null };
  const totalArea = sites.reduce((sum, s) => sum + s.areaM2, 0);
  const first = sites[0];
  return {
    ...siteInfo,
    areaM2: totalArea,
    polygonCoords: first.polygonCoords,
    treeSpacingM: first.treeSpacingM,
    species: first.species,
  };
}

// Context
interface ProjectContextType {
  projectData: ProjectData;
  calculations: ProjectCalculations;
  updateSiteInfo: (updates: Partial<SiteInfo>) => void;
  updateSiteEntry: (siteId: string, updates: Partial<SiteEntry>) => void;
  addSiteEntry: () => void;
  removeSiteEntry: (siteId: string) => void;
  updateSiteCheck: (conditionId: string, isChecked: boolean) => void;
  updateTreeInput: (index: number, updates: Partial<TreeRowInput>) => void;
  addTreeInput: () => void;
  removeTreeInput: (index: number) => void;
  setTreeInputs: (inputs: TreeRowInput[]) => void;
  updateGravityBasis: (updates: Partial<GravityBasisSettings>) => void;
  updateDumpDecision: (index: number, updates: Partial<DumpDecisionInput>) => void;
  updateIrregularInput: (taskName: string, updates: Partial<IrregularInput>) => void;
  updateOtherWorkHours: (hours: number) => void;
  updateEquipmentCosts: (updates: Partial<EquipmentCostInput>) => void;
  setProjectData: (data: ProjectData) => void;
}

const ProjectContext = createContext<ProjectContextType | null>(null);

export function ProjectProvider({
  children,
  initialData,
}: {
  children: ReactNode;
  initialData?: ProjectData;
}) {
  const [projectData, setProjectData] = useState<ProjectData>(
    initialData ?? createEmptyProjectData()
  );

  // 計算結果（メモ化）
  const calculations = useMemo<ProjectCalculations>(() => {
    // 樹木計算
    const treeResults = projectData.treeInputs.map(input => calculateTreeRow(input));
    const treeTotals = calculateTreeTotals(projectData.treeInputs, treeResults);

    // ★Excel仕様: ダンプ換算の空隙係数・竹判定は「発生材1行目の樹種」のみを使用
    // 基本情報の樹種は歩掛り計算用（針葉樹/広葉樹の2種のみ）
    // 発生材の樹種は5種類（針葉樹/広葉樹/重量樹種/孟宗竹/真竹）
    const primarySpecies = projectData.treeInputs[0]?.species; // 発生材1行目の樹種（固定）
    const effectiveSpecies = primarySpecies;

    // ダンプ換算
    let dumpCalcResults: DumpCalcResult[] = [];
    if (effectiveSpecies && treeTotals.grandTotal > 0) {
      try {
        dumpCalcResults = calculateAllDumps(
          treeTotals,
          effectiveSpecies,
          projectData.gravityBasis
        );
      } catch {
        // 樹種が未設定の場合など
      }
    }

    // ダンプ決定
    const dumpDecisionResults = projectData.dumpDecisions.map((decision, i) => {
      const dumpCalc = dumpCalcResults.find(d => d.part === decision.part);
      if (!dumpCalc || !effectiveSpecies) {
        return {
          plannedM3: 0,
          plannedT: 0,
          actualM3: 0,
          actualT: 0,
          diffM3: 0,
          diffT: 0,
          judgement: '',
        };
      }
      return calculateDumpDecision(
        decision,
        { volumeM3: dumpCalc.transportVolume, weightT: dumpCalc.weight },
        effectiveSpecies
      );
    });

    // イレギュラー時間
    const irregularHours = calculateIrregularHours(projectData.irregularInputs) + projectData.otherWorkHours;

    // 歩掛り計算（条件に基づいてマスタから検索）
    const { species, taskType, taskScope, level, equipment } = projectData.siteInfo;
    const basePaceRate = (species && taskType && taskScope)
      ? lookupPaceRate(species, taskType, taskScope, level, equipment)
      : 200; // デフォルト値（条件未設定時）

    // チェックされた現場条件の悪化係数を累積計算
    const conditionMultiplier = SITE_CONDITIONS.reduce((mult, cond) => {
      return projectData.siteChecks[cond.id] ? mult * cond.coefficient : mult;
    }, 1.0);

    // 歩掛りに悪化係数を適用（係数が大きいほど、1日あたり作業面積が減る）
    const paceRate = Math.round(basePaceRate / conditionMultiplier);

    const schedule = projectData.siteInfo.areaM2 > 0
      ? calculateSchedule(projectData.siteInfo.areaM2, paceRate, irregularHours)
      : { m2BaseDays: 0, m2BaseHours: 0, totalHours: 0, requiredDays: 0 };

    // 原価計算
    const dumpTotal4t = dumpCalcResults.reduce((sum, d) => sum + d.trucks4t, 0);
    const costParams: CostParams = {
      requiredDays: schedule.requiredDays,
      trafficGuardDays: projectData.equipmentCosts.trafficGuardDays,
      heavyMachine045Days: projectData.equipmentCosts.heavyMachine045Days,
      heavyMachine025Days: projectData.equipmentCosts.heavyMachine025Days,
      aerialLiftDays: projectData.equipmentCosts.aerialLiftDays,
      protectionCans: projectData.equipmentCosts.protectionCans,
      zipperFoxDays: projectData.equipmentCosts.zipperFoxDays,
      rafter13tDays: projectData.equipmentCosts.rafter13tDays,
      rafter16tDays: projectData.equipmentCosts.rafter16tDays,
      rafter25tDays: projectData.equipmentCosts.rafter25tDays,
      climberManDays: projectData.equipmentCosts.climberManDays,
      dumpTruckCount: dumpTotal4t,
      trunkWeightT: treeTotals.trunkTotal,
      branchWeightT: treeTotals.branchTotal,
      rootWeightT: treeTotals.rootTotal,
    };
    const costs = calculateCosts(costParams);

    return {
      treeResults,
      treeTotals,
      dumpCalcResults,
      dumpDecisionResults,
      irregularHours,
      basePaceRate,
      conditionMultiplier,
      paceRate,
      baseDays: schedule.m2BaseDays,
      baseHours: schedule.m2BaseHours,
      totalHours: schedule.totalHours,
      requiredDays: schedule.requiredDays,
      costs,
    };
  }, [projectData]);

  const updateSiteInfo = useCallback((updates: Partial<SiteInfo>) => {
    setProjectData(prev => ({
      ...prev,
      siteInfo: syncSiteInfoFromSites({ ...prev.siteInfo, ...updates }),
    }));
  }, []);

  const updateSiteEntry = useCallback((siteId: string, updates: Partial<SiteEntry>) => {
    setProjectData(prev => {
      const newSites = prev.siteInfo.sites.map(s =>
        s.id === siteId ? { ...s, ...updates } : s
      );
      return {
        ...prev,
        siteInfo: syncSiteInfoFromSites({ ...prev.siteInfo, sites: newSites }),
      };
    });
  }, []);

  const addSiteEntry = useCallback(() => {
    setProjectData(prev => {
      const newSite = createSiteEntry(`現場 ${prev.siteInfo.sites.length + 1}`);
      const newSites = [...prev.siteInfo.sites, newSite];
      return {
        ...prev,
        siteInfo: syncSiteInfoFromSites({ ...prev.siteInfo, sites: newSites }),
      };
    });
  }, []);

  const removeSiteEntry = useCallback((siteId: string) => {
    setProjectData(prev => {
      const newSites = prev.siteInfo.sites.filter(s => s.id !== siteId);
      if (newSites.length === 0) return prev;
      return {
        ...prev,
        siteInfo: syncSiteInfoFromSites({ ...prev.siteInfo, sites: newSites }),
      };
    });
  }, []);

  const updateSiteCheck = useCallback((conditionId: string, isChecked: boolean) => {
    setProjectData(prev => ({
      ...prev,
      siteChecks: { ...prev.siteChecks, [conditionId]: isChecked },
    }));
  }, []);

  const updateTreeInput = useCallback((index: number, updates: Partial<TreeRowInput>) => {
    setProjectData(prev => ({
      ...prev,
      treeInputs: prev.treeInputs.map((input, i) =>
        i === index ? { ...input, ...updates } : input
      ),
    }));
  }, []);

  const addTreeInput = useCallback(() => {
    setProjectData(prev => ({
      ...prev,
      treeInputs: [...prev.treeInputs, createEmptyTreeInput()],
    }));
  }, []);

  const removeTreeInput = useCallback((index: number) => {
    setProjectData(prev => ({
      ...prev,
      treeInputs: prev.treeInputs.filter((_, i) => i !== index),
    }));
  }, []);

  const setTreeInputs = useCallback((inputs: TreeRowInput[]) => {
    setProjectData(prev => ({
      ...prev,
      treeInputs: inputs,
    }));
  }, []);

  const updateGravityBasis = useCallback((updates: Partial<GravityBasisSettings>) => {
    setProjectData(prev => ({
      ...prev,
      gravityBasis: { ...prev.gravityBasis, ...updates },
    }));
  }, []);

  const updateDumpDecision = useCallback((index: number, updates: Partial<DumpDecisionInput>) => {
    setProjectData(prev => ({
      ...prev,
      dumpDecisions: prev.dumpDecisions.map((decision, i) =>
        i === index ? { ...decision, ...updates } : decision
      ),
    }));
  }, []);

  const updateIrregularInput = useCallback((taskName: string, updates: Partial<IrregularInput>) => {
    setProjectData(prev => ({
      ...prev,
      irregularInputs: prev.irregularInputs.map(input =>
        input.taskName === taskName ? { ...input, ...updates } : input
      ),
    }));
  }, []);

  const updateOtherWorkHours = useCallback((hours: number) => {
    setProjectData(prev => ({
      ...prev,
      otherWorkHours: hours,
    }));
  }, []);

  const updateEquipmentCosts = useCallback((updates: Partial<EquipmentCostInput>) => {
    setProjectData(prev => ({
      ...prev,
      equipmentCosts: { ...prev.equipmentCosts, ...updates },
    }));
  }, []);

  return (
    <ProjectContext.Provider
      value={{
        projectData,
        calculations,
        updateSiteInfo,
        updateSiteEntry,
        addSiteEntry,
        removeSiteEntry,
        updateSiteCheck,
        updateTreeInput,
        addTreeInput,
        removeTreeInput,
        setTreeInputs,
        updateGravityBasis,
        updateDumpDecision,
        updateIrregularInput,
        updateOtherWorkHours,
        updateEquipmentCosts,
        setProjectData,
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
}

export function useProjectData() {
  const context = useContext(ProjectContext);
  if (!context) {
    throw new Error('useProjectData must be used within a ProjectProvider');
  }
  return context;
}
