'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { toast } from 'sonner';
import {
  SPECIES_COEFFICIENTS,
  CROWN_CORRECTIONS,
  DENSITY_CORRECTIONS,
  SOIL_CORRECTIONS,
  SPECIFIC_GRAVITY,
  DUMP_SPECS,
  PACE_RATES,
  UNIT_PRICES,
  SITE_CONDITIONS,
} from '@/lib/calc/master-data';

// スピナー（矢印）を非表示にするスタイル
const noSpinner = "[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none";

export default function MasterPage() {
  // タブ1: 樹種係数
  const [speciesCoefs, setSpeciesCoefs] = useState(
    SPECIES_COEFFICIENTS.map(c => ({ ...c }))
  );

  // タブ1: 補正テーブル
  const [crownCorr, setCrownCorr] = useState([...CROWN_CORRECTIONS]);
  const [densityCorr, setDensityCorr] = useState([...DENSITY_CORRECTIONS]);
  const [soilCorr, setSoilCorr] = useState([...SOIL_CORRECTIONS]);

  // タブ1: 比重テーブル
  const [gravityTable, setGravityTable] = useState([...SPECIFIC_GRAVITY]);

  // タブ2: ダンプ積載
  const [dumpSpecs, setDumpSpecs] = useState([...DUMP_SPECS]);

  // タブ3: 歩掛り（編集可能）
  const [paceRates, setPaceRates] = useState<Record<string, number>>({ ...PACE_RATES });

  // タブ4: 単価
  const [unitPrices, setUnitPrices] = useState([...UNIT_PRICES]);

  // タブ5: 現場条件
  const [siteConditions, setSiteConditions] = useState([...SITE_CONDITIONS]);

  const handleSave = (tabName: string) => {
    toast.success(`${tabName}を保存しました（モックモード）`);
  };

  const parsePaceKey = (key: string) => {
    const match = key.match(/^(針葉樹|広葉樹)(伐採のみ|伐採\+除根)(切るだけ|積み込みまで)(max|mid|min)(重機.+)$/);
    if (!match) return { species: '', taskType: '', scope: '', level: '', equipment: '' };
    return { species: match[1], taskType: match[2], scope: match[3], level: match[4], equipment: match[5] };
  };

  // 重機体制の並び順
  const equipmentOrder = ['重機0.45×2台', '重機0.25×2台', '重機0.45+0.25×2台', '重機0.45×1台', '重機0.25×1台'];

  // 歩掛りを重機体制順にソート
  const sortByEquipment = (entries: [string, number][]) => {
    return entries.sort((a, b) => {
      const pA = parsePaceKey(a[0]);
      const pB = parsePaceKey(b[0]);
      const orderA = equipmentOrder.indexOf(pA.equipment);
      const orderB = equipmentOrder.indexOf(pB.equipment);
      if (orderA !== orderB) return orderA - orderB;
      // 同じ重機なら作業内容→範囲→レベルでソート
      if (pA.taskType !== pB.taskType) return pA.taskType.localeCompare(pB.taskType);
      if (pA.scope !== pB.scope) return pA.scope.localeCompare(pB.scope);
      return pA.level.localeCompare(pB.level);
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <Link href="/projects" className="text-sm text-gray-500 hover:text-gray-700">
          ← 案件一覧に戻る
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 mt-1">マスタデータ管理</h1>
      </div>

      <Tabs defaultValue="coefficients" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="coefficients">係数・補正</TabsTrigger>
          <TabsTrigger value="dump">ダンプ積載</TabsTrigger>
          <TabsTrigger value="pace">歩掛り</TabsTrigger>
          <TabsTrigger value="price">単価</TabsTrigger>
          <TabsTrigger value="condition">現場条件</TabsTrigger>
        </TabsList>

        {/* タブ1: 係数・補正（樹種係数 + 補正 + 比重） */}
        <TabsContent value="coefficients">
          <div className="space-y-4">
            {/* 樹種係数 */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">樹種係数（5樹種）</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-xs">樹種</TableHead>
                        <TableHead className="text-xs text-center">幹</TableHead>
                        <TableHead className="text-xs text-center">枝葉</TableHead>
                        <TableHead className="text-xs text-center">根</TableHead>
                        <TableHead className="text-xs text-center">総合</TableHead>
                        <TableHead className="text-xs text-center">幹空隙</TableHead>
                        <TableHead className="text-xs text-center">枝葉空隙</TableHead>
                        <TableHead className="text-xs text-center">根空隙</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {speciesCoefs.map((coef, index) => (
                        <TableRow key={coef.species}>
                          <TableCell className="text-sm py-1">{coef.species}</TableCell>
                          <TableCell className="py-1 text-center">
                            <Input type="number" step="0.001" value={coef.trunkCoef}
                              onChange={(e) => { const n = [...speciesCoefs]; n[index].trunkCoef = parseFloat(e.target.value) || 0; setSpeciesCoefs(n); }}
                              className={`h-7 w-16 text-center bg-blue-50 text-sm ${noSpinner}`} />
                          </TableCell>
                          <TableCell className="py-1 text-center">
                            <Input type="number" step="0.001" value={coef.branchCoef}
                              onChange={(e) => { const n = [...speciesCoefs]; n[index].branchCoef = parseFloat(e.target.value) || 0; setSpeciesCoefs(n); }}
                              className={`h-7 w-16 text-center bg-blue-50 text-sm ${noSpinner}`} />
                          </TableCell>
                          <TableCell className="py-1 text-center">
                            <Input type="number" step="0.001" value={coef.rootCoef}
                              onChange={(e) => { const n = [...speciesCoefs]; n[index].rootCoef = parseFloat(e.target.value) || 0; setSpeciesCoefs(n); }}
                              className={`h-7 w-16 text-center bg-blue-50 text-sm ${noSpinner}`} />
                          </TableCell>
                          <TableCell className="py-1 text-center">
                            <Input type="number" step="0.001" value={coef.totalCoef}
                              onChange={(e) => { const n = [...speciesCoefs]; n[index].totalCoef = parseFloat(e.target.value) || 0; setSpeciesCoefs(n); }}
                              className={`h-7 w-16 text-center bg-blue-50 text-sm ${noSpinner}`} />
                          </TableCell>
                          <TableCell className="py-1 text-center">
                            <Input type="number" step="0.1" value={coef.trunkVoid}
                              onChange={(e) => { const n = [...speciesCoefs]; n[index].trunkVoid = parseFloat(e.target.value) || 0; setSpeciesCoefs(n); }}
                              className={`h-7 w-16 text-center bg-blue-50 text-sm ${noSpinner}`} />
                          </TableCell>
                          <TableCell className="py-1 text-center">
                            <Input type="number" step="0.1" value={coef.branchVoid}
                              onChange={(e) => { const n = [...speciesCoefs]; n[index].branchVoid = parseFloat(e.target.value) || 0; setSpeciesCoefs(n); }}
                              className={`h-7 w-16 text-center bg-blue-50 text-sm ${noSpinner}`} />
                          </TableCell>
                          <TableCell className="py-1 text-center">
                            <Input type="number" step="0.1" value={coef.rootVoid}
                              onChange={(e) => { const n = [...speciesCoefs]; n[index].rootVoid = parseFloat(e.target.value) || 0; setSpeciesCoefs(n); }}
                              className={`h-7 w-16 text-center bg-blue-50 text-sm ${noSpinner}`} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>

            {/* 補正テーブル + 比重テーブル */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">樹冠幅補正</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <Table>
                    <TableBody>
                      {crownCorr.map((item, index) => (
                        <TableRow key={item.key}>
                          <TableCell className="py-1 text-xs">{item.key}</TableCell>
                          <TableCell className="py-1 w-16">
                            <Input type="number" step="0.01" value={item.coefficient}
                              onChange={(e) => { const n = [...crownCorr]; n[index].coefficient = parseFloat(e.target.value) || 0; setCrownCorr(n); }}
                              className={`h-6 w-14 text-center bg-blue-50 text-xs ${noSpinner}`} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">詰まり補正</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <Table>
                    <TableBody>
                      {densityCorr.map((item, index) => (
                        <TableRow key={item.key}>
                          <TableCell className="py-1 text-xs">{item.key}</TableCell>
                          <TableCell className="py-1 w-16">
                            <Input type="number" step="0.01" value={item.coefficient}
                              onChange={(e) => { const n = [...densityCorr]; n[index].coefficient = parseFloat(e.target.value) || 0; setDensityCorr(n); }}
                              className={`h-6 w-14 text-center bg-blue-50 text-xs ${noSpinner}`} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">土付き補正</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <Table>
                    <TableBody>
                      {soilCorr.map((item, index) => (
                        <TableRow key={item.key}>
                          <TableCell className="py-1 text-xs">{item.key}</TableCell>
                          <TableCell className="py-1 w-16">
                            <Input type="number" step="0.01" value={item.coefficient}
                              onChange={(e) => { const n = [...soilCorr]; n[index].coefficient = parseFloat(e.target.value) || 0; setSoilCorr(n); }}
                              className={`h-6 w-14 text-center bg-blue-50 text-xs ${noSpinner}`} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">比重テーブル</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <Table>
                    <TableBody>
                      {gravityTable.map((item, index) => (
                        <TableRow key={item.key}>
                          <TableCell className="py-1 text-xs">{item.key}</TableCell>
                          <TableCell className="py-1 w-16">
                            <Input type="number" step="0.01" value={item.gravity}
                              onChange={(e) => { const n = [...gravityTable]; n[index].gravity = parseFloat(e.target.value) || 0; setGravityTable(n); }}
                              className={`h-6 w-14 text-center bg-blue-50 text-xs ${noSpinner}`} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>

            <div className="flex justify-end">
              <Button onClick={() => handleSave('係数・補正')}>保存</Button>
            </div>
          </div>
        </TabsContent>

        {/* タブ2: ダンプ積載 */}
        <TabsContent value="dump">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">ダンプ積載特性（15レコード）</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {['2t', '4t', '10t'].map((size) => (
                  <div key={size} className="border rounded-lg p-3">
                    <h4 className="font-medium text-sm mb-2">{size}ダンプ</h4>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-xs">部位</TableHead>
                          <TableHead className="text-xs text-right">重量(t)</TableHead>
                          <TableHead className="text-xs text-right">体積(m³)</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {dumpSpecs.filter(s => s.truckSize === size).map((spec, i) => {
                          const globalIndex = dumpSpecs.findIndex(s => s.truckSize === spec.truckSize && s.partKey === spec.partKey);
                          return (
                            <TableRow key={spec.partKey}>
                              <TableCell className="py-1 text-xs">{spec.partKey}</TableCell>
                              <TableCell className="py-1">
                                <Input type="number" step="0.1" value={spec.weightLimit}
                                  onChange={(e) => { const n = [...dumpSpecs]; n[globalIndex].weightLimit = parseFloat(e.target.value) || 0; setDumpSpecs(n); }}
                                  className={`h-6 w-14 text-center bg-blue-50 text-xs ${noSpinner}`} />
                              </TableCell>
                              <TableCell className="py-1">
                                <Input type="number" step="1" value={spec.volumeLimit}
                                  onChange={(e) => { const n = [...dumpSpecs]; n[globalIndex].volumeLimit = parseFloat(e.target.value) || 0; setDumpSpecs(n); }}
                                  className={`h-6 w-14 text-center bg-blue-50 text-xs ${noSpinner}`} />
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex justify-end">
                <Button onClick={() => handleSave('ダンプ積載')}>保存</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* タブ3: 歩掛り */}
        <TabsContent value="pace">
          <div className="space-y-4">
            {/* 針葉樹カード */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">針葉樹（60レコード）</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {(() => {
                    const entries = sortByEquipment(Object.entries(paceRates).filter(([key]) => key.startsWith('針葉樹')));
                    const half = Math.ceil(entries.length / 2);
                    const left = entries.slice(0, half);
                    const right = entries.slice(half);
                    return (
                      <>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="text-xs">重機/作業/範囲/レベル</TableHead>
                              <TableHead className="text-xs text-center w-20">m²/日</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {left.map(([key, value]) => {
                              const p = parsePaceKey(key);
                              return (
                                <TableRow key={key}>
                                  <TableCell className="py-1 text-xs">
                                    {p.equipment}/{p.taskType}/{p.scope}/{p.level}
                                  </TableCell>
                                  <TableCell className="py-1 text-center">
                                    <Input
                                      type="number"
                                      value={value}
                                      onChange={(e) => {
                                        const newVal = parseInt(e.target.value) || 0;
                                        setPaceRates(prev => ({ ...prev, [key]: newVal }));
                                      }}
                                      className={`h-6 w-16 text-center bg-blue-50 text-xs ${noSpinner}`}
                                    />
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="text-xs">重機/作業/範囲/レベル</TableHead>
                              <TableHead className="text-xs text-center w-20">m²/日</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {right.map(([key, value]) => {
                              const p = parsePaceKey(key);
                              return (
                                <TableRow key={key}>
                                  <TableCell className="py-1 text-xs">
                                    {p.equipment}/{p.taskType}/{p.scope}/{p.level}
                                  </TableCell>
                                  <TableCell className="py-1 text-center">
                                    <Input
                                      type="number"
                                      value={value}
                                      onChange={(e) => {
                                        const newVal = parseInt(e.target.value) || 0;
                                        setPaceRates(prev => ({ ...prev, [key]: newVal }));
                                      }}
                                      className={`h-6 w-16 text-center bg-blue-50 text-xs ${noSpinner}`}
                                    />
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      </>
                    );
                  })()}
                </div>
              </CardContent>
            </Card>

            {/* 広葉樹カード */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">広葉樹（60レコード）</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {(() => {
                    const entries = sortByEquipment(Object.entries(paceRates).filter(([key]) => key.startsWith('広葉樹')));
                    const half = Math.ceil(entries.length / 2);
                    const left = entries.slice(0, half);
                    const right = entries.slice(half);
                    return (
                      <>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="text-xs">重機/作業/範囲/レベル</TableHead>
                              <TableHead className="text-xs text-center w-20">m²/日</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {left.map(([key, value]) => {
                              const p = parsePaceKey(key);
                              return (
                                <TableRow key={key}>
                                  <TableCell className="py-1 text-xs">
                                    {p.equipment}/{p.taskType}/{p.scope}/{p.level}
                                  </TableCell>
                                  <TableCell className="py-1 text-center">
                                    <Input
                                      type="number"
                                      value={value}
                                      onChange={(e) => {
                                        const newVal = parseInt(e.target.value) || 0;
                                        setPaceRates(prev => ({ ...prev, [key]: newVal }));
                                      }}
                                      className={`h-6 w-16 text-center bg-blue-50 text-xs ${noSpinner}`}
                                    />
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="text-xs">重機/作業/範囲/レベル</TableHead>
                              <TableHead className="text-xs text-center w-20">m²/日</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {right.map(([key, value]) => {
                              const p = parsePaceKey(key);
                              return (
                                <TableRow key={key}>
                                  <TableCell className="py-1 text-xs">
                                    {p.equipment}/{p.taskType}/{p.scope}/{p.level}
                                  </TableCell>
                                  <TableCell className="py-1 text-center">
                                    <Input
                                      type="number"
                                      value={value}
                                      onChange={(e) => {
                                        const newVal = parseInt(e.target.value) || 0;
                                        setPaceRates(prev => ({ ...prev, [key]: newVal }));
                                      }}
                                      className={`h-6 w-16 text-center bg-blue-50 text-xs ${noSpinner}`}
                                    />
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      </>
                    );
                  })()}
                </div>
              </CardContent>
            </Card>
          </div>
          <div className="mt-4 flex justify-end">
            <Button onClick={() => handleSave('歩掛り')}>保存</Button>
          </div>
        </TabsContent>

        {/* タブ4: 単価 */}
        <TabsContent value="price">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* 人工 */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">人工</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">項目</TableHead>
                      <TableHead className="text-xs text-center">単価</TableHead>
                      <TableHead className="text-xs">単位</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {unitPrices
                      .filter(item => ['現場作業員', '重機オペレーター', '交通誘導員', '空師'].includes(item.itemName))
                      .map((item) => {
                        const index = unitPrices.findIndex(p => p.itemName === item.itemName);
                        return (
                          <TableRow key={item.itemName}>
                            <TableCell className="py-1 text-xs">{item.itemName}</TableCell>
                            <TableCell className="py-1 text-center">
                              <Input type="number" value={item.unitPrice}
                                onChange={(e) => { const n = [...unitPrices]; n[index].unitPrice = parseInt(e.target.value) || 0; setUnitPrices(n); }}
                                className={`h-6 w-16 text-center bg-blue-50 text-xs ${noSpinner}`} />
                            </TableCell>
                            <TableCell className="py-1 text-xs text-gray-500">{item.unit}</TableCell>
                          </TableRow>
                        );
                      })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* 重機 */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">重機</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">項目</TableHead>
                      <TableHead className="text-xs text-center">単価</TableHead>
                      <TableHead className="text-xs">単位</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {unitPrices
                      .filter(item => ['重機0.45m³', '重機0.25m³', '高所作業車', 'ジッパーフォックス', '13tラフター', '16tラフター', '25tラフター'].includes(item.itemName))
                      .map((item) => {
                        const index = unitPrices.findIndex(p => p.itemName === item.itemName);
                        return (
                          <TableRow key={item.itemName}>
                            <TableCell className="py-1 text-xs">{item.itemName}</TableCell>
                            <TableCell className="py-1 text-center">
                              <Input type="number" value={item.unitPrice}
                                onChange={(e) => { const n = [...unitPrices]; n[index].unitPrice = parseInt(e.target.value) || 0; setUnitPrices(n); }}
                                className={`h-6 w-16 text-center bg-blue-50 text-xs ${noSpinner}`} />
                            </TableCell>
                            <TableCell className="py-1 text-xs text-gray-500">{item.unit}</TableCell>
                          </TableRow>
                        );
                      })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* その他 */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">その他</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">項目</TableHead>
                      <TableHead className="text-xs text-center">単価</TableHead>
                      <TableHead className="text-xs">単位</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {unitPrices
                      .filter(item => ['防護缶取付', '4tダンプ', '幹処分', '枝葉処分', '根処分'].includes(item.itemName))
                      .map((item) => {
                        const index = unitPrices.findIndex(p => p.itemName === item.itemName);
                        return (
                          <TableRow key={item.itemName}>
                            <TableCell className="py-1 text-xs">{item.itemName}</TableCell>
                            <TableCell className="py-1 text-center">
                              <Input type="number" value={item.unitPrice}
                                onChange={(e) => { const n = [...unitPrices]; n[index].unitPrice = parseInt(e.target.value) || 0; setUnitPrices(n); }}
                                className={`h-6 w-16 text-center bg-blue-50 text-xs ${noSpinner}`} />
                            </TableCell>
                            <TableCell className="py-1 text-xs text-gray-500">{item.unit}</TableCell>
                          </TableRow>
                        );
                      })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
          <div className="mt-4 flex justify-end">
            <Button onClick={() => handleSave('単価')}>保存</Button>
          </div>
        </TabsContent>

        {/* タブ5: 現場条件 */}
        <TabsContent value="condition">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">現場条件マスタ（11項目）</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs">条件名</TableHead>
                    <TableHead className="text-xs text-right w-24">悪化係数</TableHead>
                    <TableHead className="w-16"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {siteConditions.map((cond, index) => (
                    <TableRow key={cond.id}>
                      <TableCell className="py-1">
                        <Input type="text" value={cond.label}
                          onChange={(e) => { const n = [...siteConditions]; n[index].label = e.target.value; setSiteConditions(n); }}
                          className="h-7 bg-blue-50 text-sm" />
                      </TableCell>
                      <TableCell className="py-1">
                        <Input type="number" step="0.01" value={cond.coefficient}
                          onChange={(e) => { const n = [...siteConditions]; n[index].coefficient = parseFloat(e.target.value) || 1; setSiteConditions(n); }}
                          className={`h-7 w-20 text-center bg-blue-50 text-sm ${noSpinner}`} />
                      </TableCell>
                      <TableCell className="py-1">
                        <Button variant="ghost" size="sm"
                          onClick={() => setSiteConditions(siteConditions.filter((_, i) => i !== index))}
                          className="text-red-500 hover:text-red-700 h-7 text-xs">削除</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="mt-4 flex justify-between">
                <Button variant="outline" size="sm"
                  onClick={() => setSiteConditions([...siteConditions, { id: `custom_${Date.now()}`, label: '新規条件', coefficient: 1.1 }])}>
                  + 条件を追加
                </Button>
                <Button onClick={() => handleSave('現場条件')}>保存</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
