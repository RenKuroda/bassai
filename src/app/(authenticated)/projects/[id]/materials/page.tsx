'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useProjectData } from '@/hooks/useProjectData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { Species, CrownWidth, BranchDensity, SoilAttachment } from '@/lib/types/enums';
import { calculateTreeRow } from '@/lib/calc/weight';

const TreeVisualizer = dynamic(
  () => import('@/components/domain/TreeVisualizer').then(m => m.TreeVisualizer),
  { ssr: false }
);

// 樹種選択肢（5種）
const speciesOptions: { value: Species; label: string }[] = [
  { value: '針葉樹', label: '針葉樹' },
  { value: '広葉樹', label: '広葉樹' },
  { value: '重量樹種（欅・樫・松等）', label: '重量樹種（欅・樫・松等）' },
  { value: '孟宗竹', label: '孟宗竹' },
  { value: '真竹', label: '真竹' },
];

// 樹冠幅選択肢（6段階）
const crownWidthOptions: { value: CrownWidth; label: string }[] = [
  { value: '狭い（5m以下）', label: '狭い（5m以下）' },
  { value: 'やや狭い（5-8m）', label: 'やや狭い（5-8m）' },
  { value: '普通（8-12m）', label: '普通（8-12m）' },
  { value: 'やや広い（12-16m）', label: 'やや広い（12-16m）' },
  { value: '広い（16-20m）', label: '広い（16-20m）' },
  { value: 'かなり広い（20m以上）', label: 'かなり広い（20m以上）' },
];

// 詰まり選択肢（3段階）
const branchDensityOptions: { value: BranchDensity; label: string }[] = [
  { value: '密（剪定済・若木）', label: '密（剪定済・若木）' },
  { value: '普通', label: '普通' },
  { value: '疎（老木・枯れ枝多）', label: '疎（老木・枯れ枝多）' },
];

// 土付き選択肢（3段階）
const soilAttachmentOptions: { value: SoilAttachment; label: string }[] = [
  { value: 'なし', label: 'なし' },
  { value: '軽度', label: '軽度' },
  { value: '多い', label: '多い' },
];

export default function MaterialsPage() {
  const { projectData, calculations, updateTreeInput, addTreeInput, removeTreeInput, setTreeInputs, updateIrregularInput } = useProjectData();
  const { treeInputs, siteInfo, irregularInputs } = projectData;
  const { treeResults, treeTotals } = calculations;
  const [selectedRow, setSelectedRow] = useState<number>(0);

  // イレギュラー工種（count > 0のもの）
  const activeIrregulars = irregularInputs.filter(i => i.count > 0);

  // 数値フォーマット（3桁カンマ区切り + 小数点1桁）
  const fmt1 = (n: number) => n.toLocaleString('ja-JP', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  // 現場情報から樹種と本数を計算
  const siteEntries = siteInfo.sites
    .map((site, i) => {
      const estimatedCount = site.treeSpacingM > 0 && site.areaM2 > 0
        ? Math.floor(site.areaM2 / (site.treeSpacingM * site.treeSpacingM))
        : 0;
      return {
        index: i,
        name: site.name || `現場${i + 1}`,
        species: site.species,
        count: estimatedCount,
        areaM2: site.areaM2,
      };
    })
    .filter(e => e.species && e.count > 0);

  // 現場情報が変更されたら、発生材入力を同期
  useEffect(() => {
    if (siteEntries.length === 0) return;

    // 現場情報からの行を構築
    const newInputs: typeof treeInputs = siteEntries.map((entry, i) => {
      const existingInput = treeInputs[i];
      return {
        species: entry.species as Species,
        count: entry.count,
        heightM: existingInput?.heightM || 12,
        diameterMm: existingInput?.diameterMm || 900,
        crownWidth: existingInput?.crownWidth || '普通（8-12m）',
        branchDensity: existingInput?.branchDensity || '普通',
        soilAttachment: existingInput?.soilAttachment || 'なし',
      };
    });

    // 追加で入力された行を保持
    const additionalInputs = treeInputs.slice(siteEntries.length);
    const finalInputs = [...newInputs, ...additionalInputs];

    // 変更がある場合のみ更新
    const hasChanges = finalInputs.length !== treeInputs.length ||
      finalInputs.some((input, i) => {
        const current = treeInputs[i];
        if (!current) return true;
        return input.species !== current.species || input.count !== current.count;
      });

    if (hasChanges) {
      setTreeInputs(finalInputs);
    }
  }, [siteEntries.map(e => `${e.species}-${e.count}`).join(',')]);

  // 選択された行のデータを取得（通常行 or イレギュラー行）
  const isIrregularSelected = selectedRow >= treeInputs.length;
  const selectedIrregularIndex = isIrregularSelected ? selectedRow - treeInputs.length : -1;
  const selectedIrregular = isIrregularSelected ? activeIrregulars[selectedIrregularIndex] : null;

  const selectedInput = isIrregularSelected && selectedIrregular
    ? {
        species: selectedIrregular.species as Species | null,
        count: selectedIrregular.count,
        heightM: selectedIrregular.heightM || 0,
        diameterMm: selectedIrregular.diameterMm || 0,
        crownWidth: (selectedIrregular.crownWidth || '普通（8-12m）') as CrownWidth,
        branchDensity: (selectedIrregular.branchDensity || '普通') as BranchDensity,
        soilAttachment: (selectedIrregular.soilAttachment || 'なし') as SoilAttachment,
      }
    : treeInputs[selectedRow];

  const selectedResult = isIrregularSelected && selectedIrregular?.species
    ? calculateTreeRow({
        species: selectedIrregular.species as Species,
        count: selectedIrregular.count,
        heightM: selectedIrregular.heightM || 0,
        diameterMm: selectedIrregular.diameterMm || 0,
        crownWidth: (selectedIrregular.crownWidth || '普通（8-12m）') as CrownWidth,
        branchDensity: (selectedIrregular.branchDensity || '普通') as BranchDensity,
        soilAttachment: (selectedIrregular.soilAttachment || 'なし') as SoilAttachment,
      })
    : treeResults[selectedRow];

  const hasSelectedData = selectedInput?.species && selectedInput.count > 0
    && selectedInput.heightM > 0 && selectedInput.diameterMm > 0;

  // 行削除（基本情報からの行は削除不可）
  const handleRemoveRow = (index: number) => {
    if (index < siteEntries.length) return; // 基本情報からの行は削除不可
    removeTreeInput(index);
    if (selectedRow >= treeInputs.length - 1) {
      setSelectedRow(Math.max(0, treeInputs.length - 2));
    }
  };

  return (
    <div className="space-y-6">
      {/* 発生材入力（一番上） */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">発生材入力</h2>
            <Button
              variant="outline"
              size="sm"
              onClick={addTreeInput}
              className="text-green-600 border-green-300 hover:bg-green-50"
            >
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              行を追加
            </Button>
        </div>
        <div>
          {treeInputs.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <p className="text-lg mb-2">発生材データがありません</p>
              <p className="text-sm mb-4">基本情報で樹種と樹間を入力するか、上の「行を追加」ボタンで追加してください</p>
            </div>
          ) : (
          <div className="overflow-x-auto">
            <Table className="text-xs w-auto">
              <TableHeader>
                <TableRow>
                  <TableHead className="text-center px-1 w-8"></TableHead>
                  <TableHead className="text-center px-1">#</TableHead>
                  <TableHead className="text-center px-1">樹種</TableHead>
                  <TableHead className="text-center px-1">本数</TableHead>
                  <TableHead className="text-center px-1">高さ(m)</TableHead>
                  <TableHead className="text-center px-1">直径(mm)</TableHead>
                  <TableHead className="text-center px-1">樹冠幅</TableHead>
                  <TableHead className="text-center px-1">詰まり</TableHead>
                  <TableHead className="text-center px-1">土付き</TableHead>
                  <TableHead className="text-center px-1">円柱体積</TableHead>
                  <TableHead className="text-center bg-amber-50 px-1">幹t</TableHead>
                  <TableHead className="text-center bg-green-50 px-1">枝葉t</TableHead>
                  <TableHead className="text-center bg-yellow-50 px-1">根t</TableHead>
                  <TableHead className="text-center bg-gray-100 px-1">小計t</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {treeInputs.map((input, index) => {
                  const result = treeResults[index];
                  const hasData = input.species && input.count > 0 && input.heightM > 0 && input.diameterMm > 0;
                  const isFromSiteInfo = index < siteEntries.length;

                  return (
                    <TableRow
                      key={index}
                      className="cursor-pointer transition-colors hover:bg-slate-50"
                      onClick={() => setSelectedRow(index)}
                    >
                      <TableCell className="text-center px-1">
                        <input
                          type="radio"
                          name="selectedRow"
                          checked={selectedRow === index}
                          onChange={() => setSelectedRow(index)}
                          className="w-4 h-4 text-blue-600 cursor-pointer"
                        />
                      </TableCell>
                      <TableCell className="text-center text-gray-500 px-1">{index + 1}</TableCell>

                      {/* 樹種 */}
                      <TableCell className="px-1">
                        <Select
                          value={input.species || '_empty'}
                          onValueChange={(value) => {
                            updateTreeInput(index, {
                              species: value === '_empty' ? null : value as Species
                            });
                          }}
                        >
                          <SelectTrigger className="h-7 text-xs px-2 w-[150px]">
                            <SelectValue placeholder="選択" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="_empty">-</SelectItem>
                            {speciesOptions.map(opt => (
                              <SelectItem key={opt.value} value={opt.value}>
                                {opt.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>

                      {/* 本数 */}
                      <TableCell className="px-1">
                        <Input
                          type="number"
                          min="0"
                          value={input.count || ''}
                          onChange={(e) => updateTreeInput(index, {
                            count: parseInt(e.target.value) || 0
                          })}
                          className="h-7 text-xs w-[70px] px-1"
                          placeholder="0"
                        />
                      </TableCell>

                      {/* 高さ */}
                      <TableCell className="px-1">
                        <Input
                          type="number"
                          min="0"
                          step="0.1"
                          value={input.heightM || ''}
                          onChange={(e) => updateTreeInput(index, {
                            heightM: parseFloat(e.target.value) || 0
                          })}
                          className="h-7 text-xs w-[50px] px-1"
                          placeholder="0"
                        />
                      </TableCell>

                      {/* 直径 */}
                      <TableCell className="px-1">
                        <Input
                          type="number"
                          min="0"
                          value={input.diameterMm || ''}
                          onChange={(e) => updateTreeInput(index, {
                            diameterMm: parseInt(e.target.value) || 0
                          })}
                          className="h-7 text-xs w-[60px] px-1"
                          placeholder="0"
                        />
                      </TableCell>

                      {/* 樹冠幅 */}
                      <TableCell className="px-1">
                        <Select
                          value={input.crownWidth || '_empty'}
                          onValueChange={(value) => {
                            updateTreeInput(index, {
                              crownWidth: value === '_empty' ? null : value as CrownWidth
                            });
                          }}
                        >
                          <SelectTrigger className="h-7 text-xs px-1 w-[140px]">
                            <SelectValue placeholder="-" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="_empty">-</SelectItem>
                            {crownWidthOptions.map(opt => (
                              <SelectItem key={opt.value} value={opt.value}>
                                {opt.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>

                      {/* 詰まり */}
                      <TableCell className="px-1">
                        <Select
                          value={input.branchDensity || '_empty'}
                          onValueChange={(value) => {
                            updateTreeInput(index, {
                              branchDensity: value === '_empty' ? null : value as BranchDensity
                            });
                          }}
                        >
                          <SelectTrigger className="h-7 text-xs px-1 w-[130px]">
                            <SelectValue placeholder="-" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="_empty">-</SelectItem>
                            {branchDensityOptions.map(opt => (
                              <SelectItem key={opt.value} value={opt.value}>
                                {opt.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>

                      {/* 土付き */}
                      <TableCell className="px-1">
                        <Select
                          value={input.soilAttachment || '_empty'}
                          onValueChange={(value) => {
                            updateTreeInput(index, {
                              soilAttachment: value === '_empty' ? null : value as SoilAttachment
                            });
                          }}
                        >
                          <SelectTrigger className="h-7 text-xs px-1 w-[60px]">
                            <SelectValue placeholder="-" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="_empty">-</SelectItem>
                            {soilAttachmentOptions.map(opt => (
                              <SelectItem key={opt.value} value={opt.value}>
                                {opt.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>

                      {/* 計算結果: 円柱体積 */}
                      <TableCell className="text-center text-xs text-gray-600 px-1">
                        {hasData ? fmt1(result.cylinderVolume) : '-'}
                      </TableCell>

                      {/* 計算結果: 幹t */}
                      <TableCell className="text-center text-xs bg-amber-50 text-amber-800 px-1">
                        {hasData ? fmt1(result.trunkWeightPerUnit * input.count) : '-'}
                      </TableCell>

                      {/* 計算結果: 枝葉t */}
                      <TableCell className="text-center text-xs bg-green-50 text-green-800 px-1">
                        {hasData ? fmt1(result.branchWeightPerUnit * input.count) : '-'}
                      </TableCell>

                      {/* 計算結果: 根t */}
                      <TableCell className="text-center text-xs bg-yellow-50 text-yellow-800 px-1">
                        {hasData ? fmt1(result.rootWeightPerUnit * input.count) : '-'}
                      </TableCell>

                      {/* 計算結果: 小計t */}
                      <TableCell className="text-center text-xs font-medium bg-gray-100 px-1">
                        {hasData ? fmt1(result.totalWeight) : '-'}
                      </TableCell>

                    </TableRow>
                  );
                })}

                {/* イレギュラー工種行 */}
                {activeIrregulars.map((irregular, irregularIndex) => {
                  const rowIndex = treeInputs.length + irregularIndex;
                  const irregularSpecies = irregular.species as Species | undefined;
                  const hasSpeciesSelected = !!irregularSpecies;
                  const hasIrregularData = irregularSpecies && irregular.count > 0
                    && (irregular.heightM || 0) > 0 && (irregular.diameterMm || 0) > 0;

                  // イレギュラー工種の計算結果を取得
                  const irregularResult = hasIrregularData ? calculateTreeRow({
                    species: irregularSpecies,
                    count: irregular.count,
                    heightM: irregular.heightM || 0,
                    diameterMm: irregular.diameterMm || 0,
                    crownWidth: (irregular.crownWidth || '普通（8-12m）') as CrownWidth,
                    branchDensity: (irregular.branchDensity || '普通') as BranchDensity,
                    soilAttachment: (irregular.soilAttachment || 'なし') as SoilAttachment,
                  }) : null;

                  return (
                    <TableRow
                      key={`irregular-${irregular.taskName}`}
                      className={`cursor-pointer transition-colors ${hasSpeciesSelected ? 'hover:bg-slate-50' : 'bg-red-50 hover:bg-red-100'}`}
                      onClick={() => setSelectedRow(rowIndex)}
                    >
                      <TableCell className="text-center px-1">
                        <input
                          type="radio"
                          name="selectedRow"
                          checked={selectedRow === rowIndex}
                          onChange={() => setSelectedRow(rowIndex)}
                          className="w-4 h-4 text-blue-600 cursor-pointer"
                        />
                      </TableCell>
                      <TableCell className={`text-center px-1 ${hasSpeciesSelected ? 'text-gray-500' : 'text-red-600 font-bold'}`}>
                        {hasSpeciesSelected ? rowIndex + 1 : '⚡'}
                      </TableCell>

                      {/* 樹種（工種名 + 樹種選択） */}
                      <TableCell className="px-1">
                        <Select
                          value={irregular.species || `_irregular_${irregular.taskName}`}
                          onValueChange={(value) => {
                            if (value.startsWith('_irregular_')) return;
                            updateIrregularInput(irregular.taskName, {
                              species: value,
                              crownWidth: irregular.crownWidth || '普通（8-12m）',
                              branchDensity: irregular.branchDensity || '普通',
                              soilAttachment: irregular.soilAttachment || 'なし',
                            });
                          }}
                        >
                          <SelectTrigger className="h-7 text-xs px-2 w-[150px]">
                            <SelectValue>
                              {irregular.species || irregular.taskName}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value={`_irregular_${irregular.taskName}`} disabled className="text-amber-600 font-medium">
                              {irregular.taskName}
                            </SelectItem>
                            {speciesOptions.map(opt => (
                              <SelectItem key={opt.value} value={opt.value}>
                                {opt.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>

                      {/* 本数 */}
                      <TableCell className="px-1">
                        <Input
                          type="number"
                          min="0"
                          value={irregular.count || ''}
                          onChange={(e) => updateIrregularInput(irregular.taskName, {
                            count: parseInt(e.target.value) || 0
                          })}
                          className="h-7 text-xs w-[70px] px-1"
                        />
                      </TableCell>

                      {/* 高さ */}
                      <TableCell className="px-1">
                        <Input
                          type="number"
                          min="0"
                          step="0.1"
                          value={irregular.heightM || ''}
                          onChange={(e) => updateIrregularInput(irregular.taskName, {
                            heightM: parseFloat(e.target.value) || 0
                          })}
                          className="h-7 text-xs w-[50px] px-1"
                        />
                      </TableCell>

                      {/* 直径 */}
                      <TableCell className="px-1">
                        <Input
                          type="number"
                          min="0"
                          value={irregular.diameterMm || ''}
                          onChange={(e) => updateIrregularInput(irregular.taskName, {
                            diameterMm: parseInt(e.target.value) || 0
                          })}
                          className="h-7 text-xs w-[60px] px-1"
                        />
                      </TableCell>

                      {/* 樹冠幅 */}
                      <TableCell className="px-1">
                        {hasSpeciesSelected ? (
                          <Select
                            value={irregular.crownWidth || '普通（8-12m）'}
                            onValueChange={(value) => updateIrregularInput(irregular.taskName, {
                              crownWidth: value
                            })}
                          >
                            <SelectTrigger className="h-7 text-xs px-2 w-[120px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {crownWidthOptions.map(opt => (
                                <SelectItem key={opt.value} value={opt.value}>
                                  {opt.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <span className="text-gray-400 text-center block">-</span>
                        )}
                      </TableCell>

                      {/* 詰まり */}
                      <TableCell className="px-1">
                        {hasSpeciesSelected ? (
                          <Select
                            value={irregular.branchDensity || '普通'}
                            onValueChange={(value) => updateIrregularInput(irregular.taskName, {
                              branchDensity: value
                            })}
                          >
                            <SelectTrigger className="h-7 text-xs px-2 w-[100px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {branchDensityOptions.map(opt => (
                                <SelectItem key={opt.value} value={opt.value}>
                                  {opt.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <span className="text-gray-400 text-center block">-</span>
                        )}
                      </TableCell>

                      {/* 土付き */}
                      <TableCell className="px-1">
                        {hasSpeciesSelected ? (
                          <Select
                            value={irregular.soilAttachment || 'なし'}
                            onValueChange={(value) => updateIrregularInput(irregular.taskName, {
                              soilAttachment: value
                            })}
                          >
                            <SelectTrigger className="h-7 text-xs px-2 w-[70px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {soilAttachmentOptions.map(opt => (
                                <SelectItem key={opt.value} value={opt.value}>
                                  {opt.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <span className="text-gray-400 text-center block">-</span>
                        )}
                      </TableCell>

                      {/* 円柱体積 */}
                      <TableCell className="text-center text-xs px-1">
                        {hasIrregularData && irregularResult ? fmt1(irregularResult.cylinderVolume) : '-'}
                      </TableCell>

                      {/* 幹t */}
                      <TableCell className="text-center text-xs bg-amber-50 text-amber-800 px-1">
                        {hasIrregularData && irregularResult ? fmt1(irregularResult.trunkWeightPerUnit * irregular.count) : '-'}
                      </TableCell>

                      {/* 枝葉t */}
                      <TableCell className="text-center text-xs bg-green-50 text-green-800 px-1">
                        {hasIrregularData && irregularResult ? fmt1(irregularResult.branchWeightPerUnit * irregular.count) : '-'}
                      </TableCell>

                      {/* 根t */}
                      <TableCell className="text-center text-xs bg-yellow-50 text-yellow-800 px-1">
                        {hasIrregularData && irregularResult ? fmt1(irregularResult.rootWeightPerUnit * irregular.count) : '-'}
                      </TableCell>

                      {/* 小計t */}
                      <TableCell className="text-center text-xs font-medium bg-gray-100 px-1">
                        {hasIrregularData && irregularResult ? fmt1(irregularResult.totalWeight) : '-'}
                      </TableCell>
                    </TableRow>
                  );
                })}

                {/* 合計行 */}
                {treeInputs.length > 0 && (
                <TableRow className="bg-gray-200 font-bold hover:bg-gray-200 cursor-default">
                  <TableCell colSpan={10} className="text-right">合計</TableCell>
                  <TableCell className="text-center bg-amber-100 text-amber-900">
                    {fmt1(treeTotals.trunkTotal)}t
                  </TableCell>
                  <TableCell className="text-center bg-green-100 text-green-900">
                    {fmt1(treeTotals.branchTotal)}t
                  </TableCell>
                  <TableCell className="text-center bg-yellow-100 text-yellow-900">
                    {fmt1(treeTotals.rootTotal)}t
                  </TableCell>
                  <TableCell className="text-center bg-gray-300">
                    {fmt1(treeTotals.grandTotal)}t
                  </TableCell>
                </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          )}
        </div>
      </div>

      {/* 3Dビジュアライザー */}
      <div>
        <TreeVisualizer
            species={hasSelectedData ? selectedInput.species : null}
            heightM={hasSelectedData ? selectedInput.heightM : 0}
            diameterMm={hasSelectedData ? selectedInput.diameterMm : 0}
            crownWidth={hasSelectedData ? selectedInput.crownWidth : null}
            branchDensity={hasSelectedData ? selectedInput.branchDensity : null}
            soilAttachment={hasSelectedData ? selectedInput.soilAttachment : null}
            trunkWeight={hasSelectedData ? (selectedResult?.trunkWeightPerUnit ?? 0) : 0}
            branchWeight={hasSelectedData ? (selectedResult?.branchWeightPerUnit ?? 0) : 0}
            rootWeight={hasSelectedData ? (selectedResult?.rootWeightPerUnit ?? 0) : 0}
            rowLabel={`行 ${selectedRow + 1} を表示中${selectedInput?.species ? ` — ${selectedInput.species}` : ''}${isIrregularSelected && selectedIrregular ? ` (${selectedIrregular.taskName})` : ''}`}
          />
      </div>

    </div>
  );
}
