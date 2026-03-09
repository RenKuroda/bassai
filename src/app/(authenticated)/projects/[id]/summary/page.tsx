'use client';

import { useProjectData } from '@/hooks/useProjectData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

export default function SummaryPage() {
  const { projectData, calculations } = useProjectData();
  const { siteInfo, dumpDecisions } = projectData;
  const { treeTotals, dumpCalcResults, costs, requiredDays, totalHours, irregularHours } = calculations;

  // 金額フォーマット
  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('ja-JP').format(Math.round(amount));
  };

  // 運搬体積合計
  const totalTransportVolume = dumpCalcResults.reduce((sum, d) => sum + d.transportVolume, 0);

  // ダンプ決定の合計台数
  const totalTrucks = {
    t2: dumpDecisions.reduce((sum, d) => sum + d.trucks2t, 0),
    t4: dumpDecisions.reduce((sum, d) => sum + d.trucks4t, 0),
    t10: dumpDecisions.reduce((sum, d) => sum + d.trucks10t, 0),
  };

  return (
    <div className="space-y-6">
      {/* 合計金額（目立たせる） */}
      <Card className="bg-gradient-to-r from-green-600 to-green-700 text-white">
        <CardContent className="pt-8 pb-8">
          <div className="text-center">
            <p className="text-green-100 text-lg mb-2">税込合計金額</p>
            <p className="text-5xl font-bold">
              ¥{formatAmount(costs.grandTotal)}
            </p>
            <p className="text-green-200 mt-2">
              （税抜 ¥{formatAmount(costs.subtotal)} + 消費税 ¥{formatAmount(costs.tax)}）
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 現場情報 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">現場情報</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="space-y-3">
              <div className="flex justify-between">
                <dt className="text-gray-500">現場名</dt>
                <dd className="font-medium">{siteInfo.siteName || '-'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-500">見積日</dt>
                <dd className="font-medium">{siteInfo.estimateDate || '-'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-500">対象面積</dt>
                <dd className="font-medium">{siteInfo.areaM2 > 0 ? `${siteInfo.areaM2} m²` : '-'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-500">樹種</dt>
                <dd className="font-medium">{siteInfo.species || '-'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-500">作業内容</dt>
                <dd className="font-medium">{siteInfo.taskType || '-'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-500">重機構成</dt>
                <dd className="font-medium">{siteInfo.equipment}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        {/* 作業 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">作業</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-sm text-blue-700">総作業時間</p>
                <p className="text-2xl font-bold text-blue-900">
                  {totalHours.toFixed(1)} <span className="text-sm font-normal">h</span>
                </p>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <p className="text-sm text-green-700">必要日数</p>
                <p className="text-2xl font-bold text-green-900">
                  {requiredDays} <span className="text-sm font-normal">日</span>
                </p>
              </div>
              <div className="bg-amber-50 p-4 rounded-lg col-span-2">
                <p className="text-sm text-amber-700">イレギュラー時間</p>
                <p className="text-xl font-bold text-amber-900">
                  {irregularHours.toFixed(1)} <span className="text-sm font-normal">h</span>
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 発生材 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">発生材</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="bg-gray-100 p-4 rounded-lg">
                <p className="text-sm text-gray-600">総重量</p>
                <p className="text-3xl font-bold text-gray-900">
                  {treeTotals.grandTotal.toFixed(2)} <span className="text-sm font-normal">t</span>
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-amber-50 p-3 rounded-lg text-center">
                  <p className="text-xs text-amber-700">幹</p>
                  <p className="text-lg font-bold text-amber-900">
                    {treeTotals.trunkTotal.toFixed(2)}t
                  </p>
                </div>
                <div className="bg-green-50 p-3 rounded-lg text-center">
                  <p className="text-xs text-green-700">枝葉</p>
                  <p className="text-lg font-bold text-green-900">
                    {treeTotals.branchTotal.toFixed(2)}t
                  </p>
                </div>
                <div className="bg-yellow-50 p-3 rounded-lg text-center">
                  <p className="text-xs text-yellow-700">根</p>
                  <p className="text-lg font-bold text-yellow-900">
                    {treeTotals.rootTotal.toFixed(2)}t
                  </p>
                </div>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg">
                <p className="text-sm text-purple-700">運搬体積</p>
                <p className="text-2xl font-bold text-purple-900">
                  {totalTransportVolume.toFixed(2)} <span className="text-sm font-normal">m³</span>
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ダンプ */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">ダンプ（決定値）</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-gray-100 p-4 rounded-lg text-center">
                  <p className="text-sm text-gray-600">2t</p>
                  <p className="text-2xl font-bold text-gray-800">
                    {totalTrucks.t2} <span className="text-sm font-normal">台</span>
                  </p>
                </div>
                <div className="bg-blue-50 p-4 rounded-lg text-center">
                  <p className="text-sm text-blue-700">4t</p>
                  <p className="text-2xl font-bold text-blue-900">
                    {totalTrucks.t4} <span className="text-sm font-normal">台</span>
                  </p>
                </div>
                <div className="bg-purple-50 p-4 rounded-lg text-center">
                  <p className="text-sm text-purple-700">10t</p>
                  <p className="text-2xl font-bold text-purple-900">
                    {totalTrucks.t10} <span className="text-sm font-normal">台</span>
                  </p>
                </div>
              </div>
              <div className="bg-orange-50 p-4 rounded-lg">
                <p className="text-sm text-orange-700">使用ダンプ</p>
                <p className="text-xl font-bold text-orange-900">
                  {siteInfo.dumpType}ダンプ
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Separator />

      {/* 金額内訳 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">金額内訳</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-blue-50 p-4 rounded-lg">
              <p className="text-sm text-blue-700">人件費</p>
              <p className="text-xl font-bold text-blue-900">
                ¥{formatAmount(costs.laborTotal)}
              </p>
            </div>
            <div className="bg-purple-50 p-4 rounded-lg">
              <p className="text-sm text-purple-700">機材費</p>
              <p className="text-xl font-bold text-purple-900">
                ¥{formatAmount(costs.equipmentTotal)}
              </p>
            </div>
            <div className="bg-orange-50 p-4 rounded-lg">
              <p className="text-sm text-orange-700">運搬費</p>
              <p className="text-xl font-bold text-orange-900">
                ¥{formatAmount(costs.transportTotal)}
              </p>
            </div>
            <div className="bg-teal-50 p-4 rounded-lg">
              <p className="text-sm text-teal-700">処分費</p>
              <p className="text-xl font-bold text-teal-900">
                ¥{formatAmount(costs.disposalTotal)}
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-4">
            <div className="bg-gray-100 p-4 rounded-lg">
              <p className="text-sm text-gray-600">税抜合計</p>
              <p className="text-2xl font-bold text-gray-800">
                ¥{formatAmount(costs.subtotal)}
              </p>
            </div>
            <div className="bg-gray-100 p-4 rounded-lg">
              <p className="text-sm text-gray-600">消費税(10%)</p>
              <p className="text-2xl font-bold text-gray-800">
                ¥{formatAmount(costs.tax)}
              </p>
            </div>
            <div className="bg-green-100 p-4 rounded-lg">
              <p className="text-sm text-green-700 font-medium">税込合計</p>
              <p className="text-2xl font-bold text-green-800">
                ¥{formatAmount(costs.grandTotal)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
