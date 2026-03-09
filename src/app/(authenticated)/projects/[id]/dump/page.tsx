'use client';

import { useProjectData } from '@/hooks/useProjectData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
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
import { Separator } from '@/components/ui/separator';
import type { GravityBasis, PartType } from '@/lib/types/enums';

const partColors: Record<PartType, { bg: string; text: string; border: string }> = {
  '幹': { bg: 'bg-amber-50', text: 'text-amber-800', border: 'border-amber-200' },
  '枝葉': { bg: 'bg-green-50', text: 'text-green-800', border: 'border-green-200' },
  '根': { bg: 'bg-yellow-50', text: 'text-yellow-800', border: 'border-yellow-200' },
};

export default function DumpPage() {
  const {
    projectData,
    calculations,
    updateGravityBasis,
    updateDumpDecision,
  } = useProjectData();

  const { dumpCalcResults, dumpDecisionResults, treeTotals } = calculations;
  const { gravityBasis, dumpDecisions } = projectData;

  // 数値フォーマット
  const fmt3 = (n: number) => n.toFixed(3);  // 重量(t)
  const fmt2 = (n: number) => n.toFixed(2);  // 体積(m³)
  const fmt1 = (n: number) => n.toFixed(1);  // 係数

  // 部位の比重基準キー
  const getGravityKey = (part: PartType): keyof typeof gravityBasis => {
    if (part === '幹') return 'trunk';
    if (part === '枝葉') return 'branch';
    return 'root';
  };

  // 部位ごとの重量を取得
  const getPartWeight = (part: PartType): number => {
    if (part === '幹') return treeTotals.trunkTotal;
    if (part === '枝葉') return treeTotals.branchTotal;
    return treeTotals.rootTotal;
  };

  return (
    <div className="space-y-6">
      {/* ダンプ換算（自動計算・読み取り専用） */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">ダンプ換算（自動計算）</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-20">部位</TableHead>
                  <TableHead className="w-28 text-right">重量(t)</TableHead>
                  <TableHead className="w-24">比重基準</TableHead>
                  <TableHead className="w-20 text-right">比重</TableHead>
                  <TableHead className="w-28 text-right">実体積(m³)</TableHead>
                  <TableHead className="w-20 text-right">空隙係数</TableHead>
                  <TableHead className="w-32 text-right">運搬体積(m³)</TableHead>
                  <TableHead className="w-16 text-center border-l">2t</TableHead>
                  <TableHead className="w-16 text-center">4t</TableHead>
                  <TableHead className="w-16 text-center">10t</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(['幹', '枝葉', '根'] as PartType[]).map((part) => {
                  const calc = dumpCalcResults.find(d => d.part === part);
                  const colors = partColors[part];
                  const gravityKey = getGravityKey(part);
                  const weight = getPartWeight(part);

                  return (
                    <TableRow key={part} className={colors.bg}>
                      <TableCell className={`font-medium ${colors.text}`}>{part}</TableCell>
                      <TableCell className="text-right">
                        {fmt3(calc?.weight ?? weight)} t
                      </TableCell>
                      <TableCell>
                        <Select
                          value={gravityBasis[gravityKey]}
                          onValueChange={(value) => updateGravityBasis({
                            [gravityKey]: value as GravityBasis
                          })}
                        >
                          <SelectTrigger className="h-8 text-sm">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="生木">生木</SelectItem>
                            <SelectItem value="乾燥">乾燥</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="text-right">
                        {fmt2(calc?.gravity ?? 0)}
                      </TableCell>
                      <TableCell className="text-right">
                        {fmt2(calc?.actualVolume ?? 0)} m³
                      </TableCell>
                      <TableCell className="text-right">
                        {fmt1(calc?.voidCoefficient ?? 0)}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {fmt2(calc?.transportVolume ?? 0)} m³
                      </TableCell>
                      <TableCell className="text-center border-l">
                        {calc?.trucks2t ?? 0}
                      </TableCell>
                      <TableCell className="text-center font-medium">
                        {calc?.trucks4t ?? 0}
                      </TableCell>
                      <TableCell className="text-center">
                        {calc?.trucks10t ?? 0}
                      </TableCell>
                    </TableRow>
                  );
                })}

                {/* 合計行 */}
                <TableRow className="bg-gray-100 font-bold">
                  <TableCell>合計</TableCell>
                  <TableCell className="text-right">{fmt3(treeTotals.grandTotal)} t</TableCell>
                  <TableCell colSpan={5}></TableCell>
                  <TableCell className="text-center border-l">
                    {dumpCalcResults.reduce((sum, d) => sum + d.trucks2t, 0)}
                  </TableCell>
                  <TableCell className="text-center">
                    {dumpCalcResults.reduce((sum, d) => sum + d.trucks4t, 0)}
                  </TableCell>
                  <TableCell className="text-center">
                    {dumpCalcResults.reduce((sum, d) => sum + d.trucks10t, 0)}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Separator />

      {/* ダンプ決定（手入力） */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">ダンプ決定（実績入力）</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-20">部位</TableHead>
                  <TableHead className="w-20 text-center">2t台数</TableHead>
                  <TableHead className="w-20 text-center">4t台数</TableHead>
                  <TableHead className="w-20 text-center">10t台数</TableHead>
                  <TableHead className="w-28 text-right border-l">予定(m³)</TableHead>
                  <TableHead className="w-24 text-right">予定(t)</TableHead>
                  <TableHead className="w-28 text-right border-l">実績(m³)</TableHead>
                  <TableHead className="w-24 text-right">実績(t)</TableHead>
                  <TableHead className="w-40 text-center border-l">判定</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dumpDecisions.map((decision, index) => {
                  const colors = partColors[decision.part];
                  const result = dumpDecisionResults[index];
                  const calc = dumpCalcResults.find(d => d.part === decision.part);

                  // 判定の色
                  const isOk = result.judgement.startsWith('✓');
                  const isNg = result.judgement.startsWith('✗');
                  const judgementClass = isOk
                    ? 'text-green-700 bg-green-50'
                    : isNg
                    ? 'text-red-700 bg-red-50'
                    : 'text-gray-500';

                  return (
                    <TableRow key={decision.part} className={colors.bg}>
                      <TableCell className={`font-medium ${colors.text}`}>
                        {decision.part}
                      </TableCell>
                      <TableCell className="text-center">
                        <Input
                          type="number"
                          min="0"
                          value={decision.trucks2t || ''}
                          onChange={(e) => updateDumpDecision(index, {
                            trucks2t: parseInt(e.target.value) || 0
                          })}
                          className="h-8 text-sm w-16 mx-auto text-center"
                          placeholder="0"
                        />
                      </TableCell>
                      <TableCell className="text-center">
                        <Input
                          type="number"
                          min="0"
                          value={decision.trucks4t || ''}
                          onChange={(e) => updateDumpDecision(index, {
                            trucks4t: parseInt(e.target.value) || 0
                          })}
                          className="h-8 text-sm w-16 mx-auto text-center"
                          placeholder="0"
                        />
                      </TableCell>
                      <TableCell className="text-center">
                        <Input
                          type="number"
                          min="0"
                          value={decision.trucks10t || ''}
                          onChange={(e) => updateDumpDecision(index, {
                            trucks10t: parseInt(e.target.value) || 0
                          })}
                          className="h-8 text-sm w-16 mx-auto text-center"
                          placeholder="0"
                        />
                      </TableCell>
                      <TableCell className="text-right border-l">
                        {fmt2(calc?.transportVolume ?? 0)} m³
                      </TableCell>
                      <TableCell className="text-right">
                        {fmt3(calc?.weight ?? 0)} t
                      </TableCell>
                      <TableCell className="text-right border-l">
                        {fmt2(result.actualM3)} m³
                      </TableCell>
                      <TableCell className="text-right">
                        {fmt3(result.actualT)} t
                      </TableCell>
                      <TableCell className={`text-center border-l font-medium ${judgementClass}`}>
                        {result.judgement || '-'}
                      </TableCell>
                    </TableRow>
                  );
                })}

                {/* 合計行 */}
                <TableRow className="bg-gray-100 font-bold">
                  <TableCell>合計</TableCell>
                  <TableCell className="text-center">
                    {dumpDecisions.reduce((sum, d) => sum + d.trucks2t, 0)}
                  </TableCell>
                  <TableCell className="text-center">
                    {dumpDecisions.reduce((sum, d) => sum + d.trucks4t, 0)}
                  </TableCell>
                  <TableCell className="text-center">
                    {dumpDecisions.reduce((sum, d) => sum + d.trucks10t, 0)}
                  </TableCell>
                  <TableCell className="text-right border-l">
                    {fmt2(dumpCalcResults.reduce((sum, d) => sum + d.transportVolume, 0))} m³
                  </TableCell>
                  <TableCell className="text-right">
                    {fmt3(dumpCalcResults.reduce((sum, d) => sum + d.weight, 0))} t
                  </TableCell>
                  <TableCell className="text-right border-l">
                    {fmt2(dumpDecisionResults.reduce((sum, d) => sum + d.actualM3, 0))} m³
                  </TableCell>
                  <TableCell className="text-right">
                    {fmt3(dumpDecisionResults.reduce((sum, d) => sum + d.actualT, 0))} t
                  </TableCell>
                  <TableCell className="text-center border-l">-</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>

          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600">
              <span className="font-medium">判定ルール:</span>{' '}
              予定m³と予定tの両方を実績が上回れば「✓OK」、どちらか一方でも不足すれば「✗不足」
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
