'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { useProjectData } from '@/hooks/useProjectData';
import type { SiteEntry } from '@/hooks/useProjectData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { SITE_CONDITIONS } from '@/lib/calc/master-data';

const Site3DPreview = dynamic(
  () => import('@/components/domain/Site3DPreview').then(m => m.Site3DPreview),
  { ssr: false }
);
const SiteMapDrawer = dynamic(
  () => import('@/components/domain/SiteMapDrawer').then(m => m.SiteMapDrawer),
  { ssr: false, loading: () => (
    <div className="w-full h-[400px] bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-center">
      <div className="text-slate-400 text-sm">地図を読み込み中...</div>
    </div>
  )}
);

const taskTypeOptions = [
  { value: '伐採のみ', label: '伐採のみ' },
  { value: '伐採+除根', label: '伐採+除根' },
];

const taskScopeOptions = [
  { value: '切るだけ', label: '切るだけ' },
  { value: '積み込みまで', label: '積み込みまで' },
];

const equipmentOptions = [
  { value: '重機0.45×2台', label: '重機0.45×2台' },
  { value: '重機0.25×2台', label: '重機0.25×2台' },
  { value: '重機0.45+0.25×2台', label: '重機0.45+0.25×2台' },
  { value: '重機0.45×1台', label: '重機0.45×1台' },
  { value: '重機0.25×1台', label: '重機0.25×1台' },
];

const difficultyOptions = [
  { value: 'max', label: 'max（高効率）' },
  { value: 'mid', label: 'mid（標準）' },
  { value: 'min', label: 'min（低効率）' },
];

// 現場ごとの色テーマ
const siteColors = [
  { // 現場1: 緑
    bg: 'bg-green-50/50', border: 'border-green-300', text: 'text-green-600',
    badge: 'bg-green-500', badgeInactive: 'bg-green-100 text-green-600',
    separator: 'bg-green-100', label: 'text-green-600', title: 'text-green-700',
    mapColor: '#22c55e',
  },
  { // 現場2: 青
    bg: 'bg-blue-50/50', border: 'border-blue-300', text: 'text-blue-600',
    badge: 'bg-blue-500', badgeInactive: 'bg-blue-100 text-blue-600',
    separator: 'bg-blue-100', label: 'text-blue-600', title: 'text-blue-700',
    mapColor: '#3b82f6',
  },
  { // 現場3: 紫
    bg: 'bg-purple-50/50', border: 'border-purple-300', text: 'text-purple-600',
    badge: 'bg-purple-500', badgeInactive: 'bg-purple-100 text-purple-600',
    separator: 'bg-purple-100', label: 'text-purple-600', title: 'text-purple-700',
    mapColor: '#a855f7',
  },
  { // 現場4: オレンジ
    bg: 'bg-orange-50/50', border: 'border-orange-300', text: 'text-orange-600',
    badge: 'bg-orange-500', badgeInactive: 'bg-orange-100 text-orange-600',
    separator: 'bg-orange-100', label: 'text-orange-600', title: 'text-orange-700',
    mapColor: '#f97316',
  },
  { // 現場5: ピンク
    bg: 'bg-pink-50/50', border: 'border-pink-300', text: 'text-pink-600',
    badge: 'bg-pink-500', badgeInactive: 'bg-pink-100 text-pink-600',
    separator: 'bg-pink-100', label: 'text-pink-600', title: 'text-pink-700',
    mapColor: '#ec4899',
  },
];

const getSiteColor = (index: number) => siteColors[index % siteColors.length];

export default function SiteInfoPage() {
  const {
    projectData, calculations,
    updateSiteInfo, updateSiteEntry, addSiteEntry, removeSiteEntry,
    updateSiteCheck,
  } = useProjectData();
  const { siteInfo, siteChecks } = projectData;

  const [activeSiteId, setActiveSiteId] = useState<string>(siteInfo.sites[0]?.id || '');
  const [viewMode, setViewMode] = useState<'map' | '3d'>('map');
  const [isConditionOpen, setIsConditionOpen] = useState(false);

  const activeSite = siteInfo.sites.find(s => s.id === activeSiteId) || siteInfo.sites[0];

  const handleAddSite = () => {
    addSiteEntry();
    setTimeout(() => {
      const newSite = projectData.siteInfo.sites[projectData.siteInfo.sites.length - 1];
      if (newSite) setActiveSiteId(newSite.id);
    }, 0);
  };

  const handleRemoveSite = (siteId: string) => {
    if (siteInfo.sites.length <= 1) return;
    const idx = siteInfo.sites.findIndex(s => s.id === siteId);
    removeSiteEntry(siteId);
    if (siteId === activeSiteId) {
      const nextSite = siteInfo.sites[idx > 0 ? idx - 1 : 1];
      if (nextSite) setActiveSiteId(nextSite.id);
    }
  };

  const updateCurrentSite = (updates: Partial<SiteEntry>) => {
    if (activeSite) updateSiteEntry(activeSite.id, updates);
  };

  return (
    <div className="space-y-6">

      {/* ===== 案件情報 ===== */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">案件情報</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="siteName">案件名</Label>
              <Input
                id="siteName"
                value={siteInfo.siteName}
                onChange={(e) => updateSiteInfo({ siteName: e.target.value })}
                placeholder="例：〇〇公園伐採工事"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="estimateDate">見積日</Label>
              <Input
                id="estimateDate"
                type="date"
                value={siteInfo.estimateDate}
                onChange={(e) => updateSiteInfo({ estimateDate: e.target.value })}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ===== 現場マップ + 現場情報（横並び） ===== */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* 左: 地図 or 3D (3/5 = 60%) - タブの外 */}
        <div className="lg:col-span-3 space-y-3">
          <h2 className="text-lg font-semibold">現場マップ</h2>
          <div className="relative">
            {activeSite && (
              viewMode === 'map' ? (
                <SiteMapDrawer
                polygonCoords={activeSite.polygonCoords}
                onPolygonChange={(coords) => updateCurrentSite({ polygonCoords: coords })}
                onAreaChange={(areaM2) => updateCurrentSite({ areaM2 })}
                address={activeSite.address}
                onAddressChange={(address) => updateCurrentSite({ address })}
                areaM2={activeSite.areaM2}
                treeSpacingM={activeSite.treeSpacingM}
                showOverlay={false}
                activeSiteName={activeSite.name || `現場${siteInfo.sites.findIndex(s => s.id === activeSiteId) + 1}`}
                otherSites={siteInfo.sites
                  .filter(s => s.id !== activeSiteId)
                  .map((s, _, arr) => {
                    const originalIndex = siteInfo.sites.findIndex(site => site.id === s.id);
                    return {
                      id: s.id,
                      name: s.name || `現場${originalIndex + 1}`,
                      polygonCoords: s.polygonCoords,
                      color: getSiteColor(originalIndex).mapColor,
                    };
                  })
                }
                extraButtons={
                  <div className="flex bg-white rounded-lg p-0.5 shadow-sm border border-slate-200">
                    <button
                      onClick={() => setViewMode('map')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                        viewMode === 'map' ? 'bg-green-500 text-white' : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      地図
                    </button>
                    <button
                      onClick={() => setViewMode('3d')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                        viewMode === '3d' ? 'bg-green-500 text-white' : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      3D
                    </button>
                  </div>
                }
              />
              ) : (
                <Site3DPreview
                  areaM2={activeSite.areaM2}
                  spacing={activeSite.treeSpacingM}
                  trees={[]}
                  polygonCoords={activeSite.polygonCoords}
                  species={activeSite.species}
                  extraButtons={
                    <div className="flex bg-white rounded-lg p-0.5 shadow-sm border border-slate-200">
                      <button
                        onClick={() => setViewMode('map')}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                          viewMode === 'map' ? 'bg-green-500 text-white' : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        地図
                      </button>
                      <button
                        onClick={() => setViewMode('3d')}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                          viewMode === '3d' ? 'bg-green-500 text-white' : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        3D
                      </button>
                    </div>
                  }
                />
              )
            )}
          </div>
        </div>

        {/* 右: 現場情報（タブ切り替え） (2/5 = 40%) */}
        <div className="lg:col-span-2">
          {/* カードのヘッダー部分（枠なし） */}
          <div className="px-6 pt-6 pb-2">
            <h2 className="text-lg font-semibold">
              現場情報
              {siteInfo.areaM2 > 0 && (
                <span className="text-sm font-normal text-slate-500 ml-2">
                  合計 {siteInfo.areaM2.toLocaleString()} m²
                </span>
              )}
            </h2>
          </div>

          {/* 現場タブ + コンテンツ（タブとエリアが繋がるデザイン） */}
          <div className="px-6">
            {/* タブ部分 */}
            <div className="flex items-center gap-1 overflow-x-auto">
              {siteInfo.sites.map((site, i) => {
                const color = getSiteColor(i);
                return (
                  <button
                    key={site.id}
                    onClick={() => setActiveSiteId(site.id)}
                    className={`relative px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                      site.id === activeSiteId
                        ? `${color.bg} ${color.text} border ${color.border} border-b-0 rounded-t-lg z-10`
                        : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-t-lg'
                    }`}
                  >
                    {site.name || `現場${i + 1}`}
                  </button>
                );
              })}
              <button
                onClick={handleAddSite}
                className="px-2 py-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                title="現場を追加"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </button>
            </div>

            {/* 現場情報エリア（タブと繋がる色付き枠） */}
            {activeSite && (() => {
              const activeIdx = siteInfo.sites.findIndex(s => s.id === activeSiteId);
              const color = getSiteColor(activeIdx);
              return (
                <div className={`${color.bg} border ${color.border} rounded-b-lg rounded-tr-lg p-4 -mt-px space-y-3`}>
                  {/* 現場名 + 削除 */}
                  <div className="flex items-center justify-between">
                    <input
                      type="text"
                      value={activeSite.name}
                      onChange={(e) => updateCurrentSite({ name: e.target.value })}
                      className={`text-base font-semibold bg-white border rounded px-2 py-1 outline-none ${color.border}`}
                      placeholder="現場名を入力"
                    />
                    {siteInfo.sites.length > 1 && (
                      <button
                        onClick={() => handleRemoveSite(activeSite.id)}
                        className="px-2 py-1 text-red-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors text-xs"
                      >
                        削除
                      </button>
                    )}
                  </div>

                  {/* 現場情報フォーム */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs text-slate-700">対象面積</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          value={activeSite.areaM2 || ''}
                          onChange={(e) => updateCurrentSite({ areaM2: parseFloat(e.target.value) || 0 })}
                          className="h-9 bg-white"
                          placeholder="直接入力"
                        />
                        <span className="text-sm whitespace-nowrap text-slate-600">m²</span>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs text-slate-700">樹間</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        value={activeSite.treeSpacingM || ''}
                        onChange={(e) => updateCurrentSite({ treeSpacingM: parseFloat(e.target.value) || 0 })}
                        className="h-9 bg-white"
                        placeholder="例: 5"
                      />
                      <span className="text-sm text-slate-600">m</span>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-slate-700">樹種</Label>
                    <Select
                      value={activeSite.species || '_empty'}
                      onValueChange={(value) => updateCurrentSite({ species: value === '_empty' ? null : value as any })}
                    >
                      <SelectTrigger className="h-9 w-full bg-white"><SelectValue placeholder="選択" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="_empty">選択</SelectItem>
                        <SelectItem value="針葉樹">針葉樹</SelectItem>
                        <SelectItem value="広葉樹">広葉樹</SelectItem>
                        <SelectItem value="竹">竹</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <Separator className={color.separator} />

                {/* 工事設定 */}
                <h3 className="text-sm font-semibold text-slate-700">工事設定</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-slate-700">作業内容</Label>
                    <Select
                      value={siteInfo.taskType || '_empty'}
                      onValueChange={(value) => updateSiteInfo({ taskType: value === '_empty' ? null : value as any })}
                    >
                      <SelectTrigger className="h-9 w-full bg-white"><SelectValue placeholder="選択" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="_empty">選択</SelectItem>
                        {taskTypeOptions.map(opt => (
                          <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-slate-700">作業範囲</Label>
                    <Select
                      value={siteInfo.taskScope || '_empty'}
                      onValueChange={(value) => updateSiteInfo({ taskScope: value === '_empty' ? null : value as any })}
                    >
                      <SelectTrigger className="h-9 w-full bg-white"><SelectValue placeholder="選択" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="_empty">選択</SelectItem>
                        {taskScopeOptions.map(opt => (
                          <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-slate-700">重機構成</Label>
                    <Select
                      value={siteInfo.equipment}
                      onValueChange={(value) => updateSiteInfo({ equipment: value })}
                    >
                      <SelectTrigger className="h-9 w-full bg-white"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {equipmentOptions.map(opt => (
                          <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-slate-700">難易度</Label>
                    <Select
                      value={siteInfo.level}
                      onValueChange={(value) => updateSiteInfo({ level: value as any })}
                    >
                      <SelectTrigger className="h-9 w-full bg-white"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {difficultyOptions.map(opt => (
                          <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <Separator className={color.separator} />

                {/* 計算結果 */}
                <h3 className="text-sm font-semibold text-slate-700">計算結果</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className={`bg-white p-3 rounded-lg border ${color.separator}`}>
                    <p className="text-xs text-gray-400">歩掛り</p>
                    <p className={`text-lg font-bold ${color.text}`}>
                      {calculations.paceRate} <span className="text-xs font-normal">m²/日</span>
                    </p>
                  </div>
                  <div className={`bg-white p-3 rounded-lg border ${color.separator}`}>
                    <p className="text-xs text-gray-400">必要日数 / 作業時間</p>
                    <p className={`text-lg font-bold ${color.text}`}>
                      {calculations.requiredDays}<span className="text-xs font-normal">日</span>
                      <span className="text-gray-300 mx-1">/</span>
                      {calculations.totalHours.toFixed(1)}<span className="text-xs font-normal">h</span>
                    </p>
                  </div>
                  <div className={`bg-white p-3 rounded-lg border ${color.separator}`}>
                    <p className="text-xs text-gray-400">概算本数</p>
                    <p className={`text-lg font-bold ${color.text}`}>
                      {activeSite.treeSpacingM > 0
                        ? Math.floor(activeSite.areaM2 / (activeSite.treeSpacingM * activeSite.treeSpacingM))
                        : '—'} <span className="text-xs font-normal">本</span>
                    </p>
                  </div>
                </div>
              </div>
              );
            })()}
          </div>
        </div>
      </div>

      {/* ===== 現場条件チェック（アコーディオン） ===== */}
      <div className="border border-slate-200 rounded-lg overflow-hidden">
        <button
          onClick={() => setIsConditionOpen(!isConditionOpen)}
          className="w-full px-4 py-3 bg-slate-50 hover:bg-slate-100 transition-colors flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <svg
              className={`w-5 h-5 text-slate-500 transition-transform ${isConditionOpen ? 'rotate-90' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
            <span className="text-base font-semibold text-slate-700">現場条件チェック</span>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="text-slate-500">
              該当: <span className="text-amber-600 font-medium">{SITE_CONDITIONS.filter(c => siteChecks[c.id]).length}件</span>
            </span>
            {calculations.conditionMultiplier > 1 && (
              <span className="text-slate-500">
                悪化係数: <span className="text-amber-600 font-medium">×{calculations.conditionMultiplier.toFixed(2)}</span>
              </span>
            )}
          </div>
        </button>

        {isConditionOpen && (
          <div className="p-4 bg-white border-t border-slate-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {SITE_CONDITIONS.map((cond) => {
                const isChecked = siteChecks[cond.id] || false;
                return (
                  <label
                    key={cond.id}
                    className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors ${
                      isChecked ? 'bg-amber-50 border border-amber-200' : 'bg-slate-50 hover:bg-slate-100 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => updateSiteCheck(cond.id, e.target.checked)}
                        className="w-4 h-4 text-amber-600 rounded focus:ring-amber-500"
                      />
                      <span className={`text-sm ${isChecked ? 'text-amber-800 font-medium' : 'text-slate-600'}`}>
                        {cond.label}
                      </span>
                    </div>
                    <span className={`text-sm ${isChecked ? 'text-amber-600 font-medium' : 'text-slate-400'}`}>
                      ×{cond.coefficient.toFixed(2)}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ===== 全現場合計（2現場以上の場合のみ表示） ===== */}
      {siteInfo.sites.length >= 2 && (
        <div className="border-2 border-slate-300 rounded-lg overflow-hidden bg-gradient-to-r from-slate-50 to-slate-100">
          <div className="px-5 py-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-700 flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
                全現場合計
              </h2>
              <span className="text-sm text-slate-500">
                {siteInfo.sites.length}現場
              </span>
            </div>

            {/* 各現場の面積内訳 */}
            <div className="mb-4 p-3 bg-white rounded-lg border border-slate-200">
              <p className="text-xs text-slate-500 mb-2">現場別面積</p>
              <div className="flex flex-wrap gap-2">
                {siteInfo.sites.map((site, i) => {
                  const color = getSiteColor(i);
                  return (
                    <div key={site.id} className={`px-2 py-1 rounded ${color.bg} border ${color.border}`}>
                      <span className={`text-sm ${color.text}`}>
                        {site.name || `現場${i + 1}`}: <span className="font-semibold">{site.areaM2.toLocaleString()}</span> m²
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 合計計算結果 */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-white p-3 rounded-lg border border-slate-200">
                <p className="text-xs text-slate-500">合計対象面積</p>
                <p className="text-xl font-bold text-slate-700">
                  {siteInfo.areaM2.toLocaleString()} <span className="text-xs font-normal">m²</span>
                </p>
              </div>
              <div className="bg-white p-3 rounded-lg border border-slate-200">
                <p className="text-xs text-slate-500">歩掛り</p>
                <p className="text-xl font-bold text-slate-700">
                  {calculations.paceRate} <span className="text-xs font-normal">m²/日</span>
                </p>
              </div>
              <div className="bg-white p-3 rounded-lg border border-slate-200">
                <p className="text-xs text-slate-500">合計必要日数</p>
                <p className="text-xl font-bold text-slate-700">
                  {calculations.requiredDays} <span className="text-xs font-normal">日</span>
                </p>
              </div>
              <div className="bg-white p-3 rounded-lg border border-slate-200">
                <p className="text-xs text-slate-500">合計作業時間</p>
                <p className="text-xl font-bold text-slate-700">
                  {calculations.totalHours.toFixed(1)} <span className="text-xs font-normal">h</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
