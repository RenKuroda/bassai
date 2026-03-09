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
import { IRREGULAR_TASKS } from '@/lib/calc/master-data';

export default function IrregularPage() {
  const {
    projectData,
    calculations,
    updateIrregularInput,
    updateOtherWorkHours,
  } = useProjectData();

  const { irregularInputs, otherWorkHours } = projectData;
  const { irregularHours } = calculations;

  // イレギュラー工種マスタから必要機材を取得
  const getRequiredEquipment = (taskName: string): string[] => {
    const task = IRREGULAR_TASKS.find(t => t.taskName === taskName);
    return task?.requiredEquipment || [];
  };

  // 工種ごとの小計時間
  const getSubtotalHours = (taskName: string, count: number): number => {
    const task = IRREGULAR_TASKS.find(t => t.taskName === taskName);
    return task ? task.hoursPerUnit * count : 0;
  };

  // 合計時間（その他を除く）
  const irregularOnlyHours = irregularInputs.reduce((sum, input) => {
    const task = IRREGULAR_TASKS.find(t => t.taskName === input.taskName);
    return sum + (task ? task.hoursPerUnit * input.count : 0);
  }, 0);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">イレギュラー工種</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-64">工種名</TableHead>
                  <TableHead className="w-24 text-center">本数/回数</TableHead>
                  <TableHead className="w-24 text-right">時間/本(h)</TableHead>
                  <TableHead className="w-24 text-right">小計(h)</TableHead>
                  <TableHead>必要機材</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {irregularInputs.map((input) => {
                  const task = IRREGULAR_TASKS.find(t => t.taskName === input.taskName);
                  const hoursPerUnit = task?.hoursPerUnit || 0;
                  const subtotal = hoursPerUnit * input.count;
                  const equipment = getRequiredEquipment(input.taskName);

                  return (
                    <TableRow key={input.taskName}>
                      <TableCell className="font-medium">{input.taskName}</TableCell>
                      <TableCell className="text-center">
                        <Input
                          type="number"
                          min="0"
                          value={input.count || ''}
                          onChange={(e) => updateIrregularInput(
                            input.taskName,
                            { count: parseInt(e.target.value) || 0 }
                          )}
                          className="h-8 w-20 text-center mx-auto"
                        />
                      </TableCell>
                      <TableCell className="text-right text-gray-500">
                        {hoursPerUnit.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {subtotal.toFixed(1)} h
                      </TableCell>
                      <TableCell className="text-gray-500 text-sm">
                        {equipment.length > 0 ? equipment.join(', ') : '-'}
                      </TableCell>
                    </TableRow>
                  );
                })}

                {/* その他作業時間 */}
                <TableRow className="bg-gray-50">
                  <TableCell className="font-medium">その他作業時間</TableCell>
                  <TableCell className="text-center">-</TableCell>
                  <TableCell className="text-right">-</TableCell>
                  <TableCell className="text-right">
                    <Input
                      type="number"
                      min="0"
                      step="0.5"
                      value={otherWorkHours || ''}
                      onChange={(e) => updateOtherWorkHours(
                        parseFloat(e.target.value) || 0
                      )}
                      className="h-8 w-24 text-right"
                    />
                  </TableCell>
                  <TableCell className="text-gray-500 text-sm">自由入力</TableCell>
                </TableRow>

                {/* 合計行 */}
                <TableRow className="bg-amber-100 font-bold">
                  <TableCell colSpan={3}>イレギュラー合計</TableCell>
                  <TableCell className="text-right text-amber-800">
                    {irregularHours.toFixed(2)} h
                  </TableCell>
                  <TableCell></TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* サマリー */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="pt-6">
            <p className="text-sm text-blue-700">イレギュラー工種時間</p>
            <p className="text-2xl font-bold text-blue-900">
              {irregularOnlyHours.toFixed(1)} <span className="text-sm font-normal">h</span>
            </p>
          </CardContent>
        </Card>
        <Card className="bg-purple-50 border-purple-200">
          <CardContent className="pt-6">
            <p className="text-sm text-purple-700">その他作業時間</p>
            <p className="text-2xl font-bold text-purple-900">
              {otherWorkHours.toFixed(1)} <span className="text-sm font-normal">h</span>
            </p>
          </CardContent>
        </Card>
        <Card className="bg-amber-50 border-amber-200">
          <CardContent className="pt-6">
            <p className="text-sm text-amber-700">イレギュラー合計時間</p>
            <p className="text-2xl font-bold text-amber-900">
              {irregularHours.toFixed(1)} <span className="text-sm font-normal">h</span>
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 工種説明 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm text-gray-600">工種説明</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-gray-500">
          <ul className="space-y-1">
            <li><strong>電柱絡み:</strong> 電柱周辺の作業。高所作業車・防護缶取付が必要。</li>
            <li><strong>道路際の抜根:</strong> 道路に面した抜根作業。側溝残しは時間3倍。</li>
            <li><strong>株下げ:</strong> 切り株の高さを下げる作業。硬い木は時間4倍。</li>
            <li><strong>埋設物あり:</strong> 地下に埋設物がある場所での抜根。人力は重機の1.5倍。</li>
            <li><strong>狭小:</strong> 重機が入れない狭い場所。空師が必要。</li>
            <li><strong>ラフター使用:</strong> クレーンを使用した吊り作業。サイズにより費用が異なる。</li>
            <li><strong>抜根のみ:</strong> 伐採なしの抜根作業。幹周サイズで時間が変わる。</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
