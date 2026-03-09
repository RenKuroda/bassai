'use client';

import { useProjectData } from '@/hooks/useProjectData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Separator } from '@/components/ui/separator';

export default function CostPage() {
  const { projectData, calculations, updateEquipmentCosts } = useProjectData();
  const { equipmentCosts } = projectData;
  const { costs, requiredDays, dumpCalcResults, treeTotals } = calculations;

  // 金額フォーマット
  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('ja-JP').format(amount);
  };

  // 4tダンプ台数
  const dump4tCount = dumpCalcResults.reduce((sum, d) => sum + d.trucks4t, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 人件費 */}
        <Card>
          <CardHeader className="bg-blue-50">
            <CardTitle className="text-lg text-blue-800">人件費</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>項目</TableHead>
                  <TableHead className="text-right">単価</TableHead>
                  <TableHead className="text-right">数量</TableHead>
                  <TableHead className="text-right">金額</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell>現場作業員</TableCell>
                  <TableCell className="text-right">¥25,000/日</TableCell>
                  <TableCell className="text-right">{requiredDays}日</TableCell>
                  <TableCell className="text-right">¥{formatAmount(25000 * requiredDays)}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>重機オペレーター</TableCell>
                  <TableCell className="text-right">¥30,000/日</TableCell>
                  <TableCell className="text-right">{requiredDays}日</TableCell>
                  <TableCell className="text-right">¥{formatAmount(30000 * requiredDays)}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>交通誘導員</TableCell>
                  <TableCell className="text-right">¥15,000/日</TableCell>
                  <TableCell className="text-right">
                    <Input
                      type="number"
                      min="0"
                      value={equipmentCosts.trafficGuardDays || ''}
                      onChange={(e) => updateEquipmentCosts({
                        trafficGuardDays: parseInt(e.target.value) || 0
                      })}
                      className="h-8 w-20 text-right"
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    ¥{formatAmount(15000 * equipmentCosts.trafficGuardDays)}
                  </TableCell>
                </TableRow>
                <TableRow className="bg-blue-50 font-medium">
                  <TableCell colSpan={3}>小計</TableCell>
                  <TableCell className="text-right">¥{formatAmount(costs.laborTotal)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* 機材費 */}
        <Card>
          <CardHeader className="bg-purple-50">
            <CardTitle className="text-lg text-purple-800">機材費</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>項目</TableHead>
                  <TableHead className="text-right">単価</TableHead>
                  <TableHead className="text-right">数量</TableHead>
                  <TableHead className="text-right">金額</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell>重機0.45m³</TableCell>
                  <TableCell className="text-right">¥35,000/日</TableCell>
                  <TableCell className="text-right">
                    <Input
                      type="number"
                      min="0"
                      value={equipmentCosts.heavyMachine045Days || ''}
                      onChange={(e) => updateEquipmentCosts({
                        heavyMachine045Days: parseInt(e.target.value) || 0
                      })}
                      className="h-8 w-20 text-right"
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    ¥{formatAmount(35000 * equipmentCosts.heavyMachine045Days)}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>重機0.25m³</TableCell>
                  <TableCell className="text-right">¥25,000/日</TableCell>
                  <TableCell className="text-right">
                    <Input
                      type="number"
                      min="0"
                      value={equipmentCosts.heavyMachine025Days || ''}
                      onChange={(e) => updateEquipmentCosts({
                        heavyMachine025Days: parseInt(e.target.value) || 0
                      })}
                      className="h-8 w-20 text-right"
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    ¥{formatAmount(25000 * equipmentCosts.heavyMachine025Days)}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>高所作業車</TableCell>
                  <TableCell className="text-right">¥40,000/日</TableCell>
                  <TableCell className="text-right">
                    <Input
                      type="number"
                      min="0"
                      value={equipmentCosts.aerialLiftDays || ''}
                      onChange={(e) => updateEquipmentCosts({
                        aerialLiftDays: parseInt(e.target.value) || 0
                      })}
                      className="h-8 w-20 text-right"
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    ¥{formatAmount(40000 * equipmentCosts.aerialLiftDays)}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>防護缶取付</TableCell>
                  <TableCell className="text-right">¥30,000/箇所</TableCell>
                  <TableCell className="text-right">
                    <Input
                      type="number"
                      min="0"
                      value={equipmentCosts.protectionCans || ''}
                      onChange={(e) => updateEquipmentCosts({
                        protectionCans: parseInt(e.target.value) || 0
                      })}
                      className="h-8 w-20 text-right"
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    ¥{formatAmount(30000 * equipmentCosts.protectionCans)}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>ジッパーフォックス</TableCell>
                  <TableCell className="text-right">¥20,000/日</TableCell>
                  <TableCell className="text-right">
                    <Input
                      type="number"
                      min="0"
                      value={equipmentCosts.zipperFoxDays || ''}
                      onChange={(e) => updateEquipmentCosts({
                        zipperFoxDays: parseInt(e.target.value) || 0
                      })}
                      className="h-8 w-20 text-right"
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    ¥{formatAmount(20000 * equipmentCosts.zipperFoxDays)}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>13tラフター</TableCell>
                  <TableCell className="text-right">¥80,000/日</TableCell>
                  <TableCell className="text-right">
                    <Input
                      type="number"
                      min="0"
                      value={equipmentCosts.rafter13tDays || ''}
                      onChange={(e) => updateEquipmentCosts({
                        rafter13tDays: parseInt(e.target.value) || 0
                      })}
                      className="h-8 w-20 text-right"
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    ¥{formatAmount(80000 * equipmentCosts.rafter13tDays)}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>16tラフター</TableCell>
                  <TableCell className="text-right">¥100,000/日</TableCell>
                  <TableCell className="text-right">
                    <Input
                      type="number"
                      min="0"
                      value={equipmentCosts.rafter16tDays || ''}
                      onChange={(e) => updateEquipmentCosts({
                        rafter16tDays: parseInt(e.target.value) || 0
                      })}
                      className="h-8 w-20 text-right"
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    ¥{formatAmount(100000 * equipmentCosts.rafter16tDays)}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>25tラフター</TableCell>
                  <TableCell className="text-right">¥130,000/日</TableCell>
                  <TableCell className="text-right">
                    <Input
                      type="number"
                      min="0"
                      value={equipmentCosts.rafter25tDays || ''}
                      onChange={(e) => updateEquipmentCosts({
                        rafter25tDays: parseInt(e.target.value) || 0
                      })}
                      className="h-8 w-20 text-right"
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    ¥{formatAmount(130000 * equipmentCosts.rafter25tDays)}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>空師</TableCell>
                  <TableCell className="text-right">¥50,000/人日</TableCell>
                  <TableCell className="text-right">
                    <Input
                      type="number"
                      min="0"
                      value={equipmentCosts.climberManDays || ''}
                      onChange={(e) => updateEquipmentCosts({
                        climberManDays: parseInt(e.target.value) || 0
                      })}
                      className="h-8 w-20 text-right"
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    ¥{formatAmount(50000 * equipmentCosts.climberManDays)}
                  </TableCell>
                </TableRow>
                <TableRow className="bg-purple-50 font-medium">
                  <TableCell colSpan={3}>小計</TableCell>
                  <TableCell className="text-right">¥{formatAmount(costs.equipmentTotal)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* 運搬費 */}
        <Card>
          <CardHeader className="bg-orange-50">
            <CardTitle className="text-lg text-orange-800">運搬費</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>項目</TableHead>
                  <TableHead className="text-right">単価</TableHead>
                  <TableHead className="text-right">数量</TableHead>
                  <TableHead className="text-right">金額</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell>4tダンプ</TableCell>
                  <TableCell className="text-right">¥8,000/台</TableCell>
                  <TableCell className="text-right text-gray-500">{dump4tCount}台</TableCell>
                  <TableCell className="text-right">¥{formatAmount(8000 * dump4tCount)}</TableCell>
                </TableRow>
                <TableRow className="bg-orange-50 font-medium">
                  <TableCell colSpan={3}>小計</TableCell>
                  <TableCell className="text-right">¥{formatAmount(costs.transportTotal)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* 処分費 */}
        <Card>
          <CardHeader className="bg-teal-50">
            <CardTitle className="text-lg text-teal-800">処分費</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>項目</TableHead>
                  <TableHead className="text-right">単価</TableHead>
                  <TableHead className="text-right">数量</TableHead>
                  <TableHead className="text-right">金額</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell>幹処分</TableCell>
                  <TableCell className="text-right">¥5,000/t</TableCell>
                  <TableCell className="text-right text-gray-500">{treeTotals.trunkTotal.toFixed(2)}t</TableCell>
                  <TableCell className="text-right">¥{formatAmount(Math.round(5000 * treeTotals.trunkTotal))}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>枝葉処分</TableCell>
                  <TableCell className="text-right">¥3,000/t</TableCell>
                  <TableCell className="text-right text-gray-500">{treeTotals.branchTotal.toFixed(2)}t</TableCell>
                  <TableCell className="text-right">¥{formatAmount(Math.round(3000 * treeTotals.branchTotal))}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>根処分</TableCell>
                  <TableCell className="text-right">¥6,000/t</TableCell>
                  <TableCell className="text-right text-gray-500">{treeTotals.rootTotal.toFixed(2)}t</TableCell>
                  <TableCell className="text-right">¥{formatAmount(Math.round(6000 * treeTotals.rootTotal))}</TableCell>
                </TableRow>
                <TableRow className="bg-teal-50 font-medium">
                  <TableCell colSpan={3}>小計</TableCell>
                  <TableCell className="text-right">¥{formatAmount(costs.disposalTotal)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Separator />

      {/* 合計 */}
      <Card className="bg-gray-50">
        <CardContent className="pt-6">
          <div className="grid grid-cols-3 gap-8">
            <div>
              <p className="text-sm text-gray-500">税抜合計</p>
              <p className="text-3xl font-bold text-gray-800">
                ¥{formatAmount(costs.subtotal)}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">消費税(10%)</p>
              <p className="text-3xl font-bold text-gray-800">
                ¥{formatAmount(Math.round(costs.tax))}
              </p>
            </div>
            <div>
              <p className="text-sm text-green-700 font-medium">税込合計</p>
              <p className="text-4xl font-bold text-green-700">
                ¥{formatAmount(Math.round(costs.grandTotal))}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
