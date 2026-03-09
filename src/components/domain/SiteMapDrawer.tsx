'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  GoogleMap,
  useJsApiLoader,
  Polygon,
  Marker,
} from '@react-google-maps/api';

const LIBRARIES: ('geometry' | 'places')[] = ['geometry', 'places'];

const MAP_CONTAINER_STYLE: React.CSSProperties = {
  width: '100%',
  height: '100%',
};

const JAPAN_CENTER = { lat: 35.6812, lng: 139.7671 };

const POLYGON_OPTIONS: google.maps.PolygonOptions = {
  fillColor: '#22c55e',
  fillOpacity: 0.2,
  strokeColor: '#16a34a',
  strokeOpacity: 0.8,
  strokeWeight: 2,
  clickable: false,
  editable: true,
  draggable: false,
};

export interface LatLng {
  lat: number;
  lng: number;
}

interface OtherSite {
  id: string;
  name: string;
  polygonCoords: LatLng[];
  color: string;
}

interface SiteMapDrawerProps {
  polygonCoords: LatLng[];
  onPolygonChange: (coords: LatLng[]) => void;
  onAreaChange: (areaM2: number) => void;
  address?: string;
  onAddressChange?: (address: string) => void;
  areaM2?: number;
  treeSpacingM?: number;
  species?: string | null;
  onTreeSpacingChange?: (val: number) => void;
  onSpeciesChange?: (val: string | null) => void;
  showOverlay?: boolean;
  activeSiteName?: string;
  otherSites?: OtherSite[];
  extraButtons?: React.ReactNode;
}

const speciesOptions = [
  { value: '針葉樹', label: '針葉樹' },
  { value: '広葉樹', label: '広葉樹' },
];

function computePolygonArea(coords: LatLng[]): number {
  if (coords.length < 3) return 0;
  if (!window.google?.maps?.geometry) return 0;
  const path = coords.map(c => new google.maps.LatLng(c.lat, c.lng));
  const area = google.maps.geometry.spherical.computeArea(path);
  return Math.round(area * 100) / 100;
}

function computePolygonSize(coords: LatLng[]): { width: number; depth: number } {
  if (coords.length < 3) return { width: 0, depth: 0 };
  const lats = coords.map(c => c.lat);
  const lngs = coords.map(c => c.lng);
  const centerLat = (Math.min(...lats) + Math.max(...lats)) / 2;
  const mPerDegLat = 111320;
  const mPerDegLng = 111320 * Math.cos(centerLat * Math.PI / 180);
  const width = (Math.max(...lngs) - Math.min(...lngs)) * mPerDegLng;
  const depth = (Math.max(...lats) - Math.min(...lats)) * mPerDegLat;
  return { width: Math.round(width), depth: Math.round(depth) };
}

export const SiteMapDrawer: React.FC<SiteMapDrawerProps> = ({
  polygonCoords,
  onPolygonChange,
  onAreaChange,
  address: externalAddress = '',
  onAddressChange,
  areaM2 = 0,
  treeSpacingM = 0,
  species = null,
  onTreeSpacingChange,
  onSpeciesChange,
  showOverlay = true,
  activeSiteName = '',
  otherSites = [],
  extraButtons,
}) => {
  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '',
    libraries: LIBRARIES,
  });

  const [localAddress, setLocalAddress] = useState(externalAddress);
  const [mapCenter, setMapCenter] = useState<LatLng>(
    polygonCoords.length > 0
      ? {
          lat: polygonCoords.reduce((s, c) => s + c.lat, 0) / polygonCoords.length,
          lng: polygonCoords.reduce((s, c) => s + c.lng, 0) / polygonCoords.length,
        }
      : JAPAN_CENTER
  );
  const [mapZoom, setMapZoom] = useState(polygonCoords.length > 0 ? 18 : 5);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawingPoints, setDrawingPoints] = useState<LatLng[]>([]);

  const mapRef = useRef<google.maps.Map | null>(null);
  const polygonRef = useRef<google.maps.Polygon | null>(null);

  // 外部の住所が変わったらローカル状態も更新
  useEffect(() => {
    setLocalAddress(externalAddress);
  }, [externalAddress]);

  // polygonCoordsが変わったら地図の中心を更新
  useEffect(() => {
    if (polygonCoords.length > 0 && mapRef.current) {
      const bounds = new google.maps.LatLngBounds();
      polygonCoords.forEach(c => bounds.extend(c));
      mapRef.current.fitBounds(bounds, 50);
    }
  }, [polygonCoords]);

  const onMapLoad = useCallback((map: google.maps.Map) => {
    mapRef.current = map;
    // 初期表示時にpolygonがあればフィット
    if (polygonCoords.length > 0) {
      const bounds = new google.maps.LatLngBounds();
      polygonCoords.forEach(c => bounds.extend(c));
      map.fitBounds(bounds, 50);
    }
  }, [polygonCoords]);

  const searchAddress = useCallback(() => {
    if (!localAddress.trim() || !mapRef.current) return;
    const geocoder = new google.maps.Geocoder();
    geocoder.geocode({ address: localAddress.trim() }, (results, status) => {
      if (status === 'OK' && results && results[0]) {
        const loc = results[0].geometry.location;
        const newCenter = { lat: loc.lat(), lng: loc.lng() };
        setMapCenter(newCenter);
        setMapZoom(18);
        mapRef.current?.panTo(newCenter);
        mapRef.current?.setZoom(18);
        onAddressChange?.(localAddress.trim());
      } else {
        alert('住所が見つかりませんでした。別の住所を試してください。');
      }
    });
  }, [localAddress, onAddressChange]);

  const handleMapClick = useCallback(
    (e: google.maps.MapMouseEvent) => {
      if (!isDrawing || !e.latLng) return;
      const newPoint = { lat: e.latLng.lat(), lng: e.latLng.lng() };
      setDrawingPoints(prev => [...prev, newPoint]);
    },
    [isDrawing]
  );

  const finishDrawing = useCallback(() => {
    if (drawingPoints.length < 3) {
      alert('3点以上クリックしてください');
      return;
    }
    onPolygonChange(drawingPoints);
    const area = computePolygonArea(drawingPoints);
    onAreaChange(area);
    setIsDrawing(false);
    setDrawingPoints([]);
  }, [drawingPoints, onPolygonChange, onAreaChange]);

  const startDrawing = useCallback(() => {
    setIsDrawing(true);
    setDrawingPoints([]);
    onPolygonChange([]);
    onAreaChange(0);
  }, [onPolygonChange, onAreaChange]);

  const cancelDrawing = useCallback(() => {
    setIsDrawing(false);
    setDrawingPoints([]);
  }, []);

  const clearPolygon = useCallback(() => {
    onPolygonChange([]);
    onAreaChange(0);
  }, [onPolygonChange, onAreaChange]);

  const onPolygonEdit = useCallback(() => {
    if (!polygonRef.current) return;
    const path = polygonRef.current.getPath();
    const coords: LatLng[] = [];
    for (let i = 0; i < path.getLength(); i++) {
      const p = path.getAt(i);
      coords.push({ lat: p.lat(), lng: p.lng() });
    }
    onPolygonChange(coords);
    const area = computePolygonArea(coords);
    onAreaChange(area);
  }, [onPolygonChange, onAreaChange]);

  const onPolygonLoad = useCallback(
    (polygon: google.maps.Polygon) => {
      polygonRef.current = polygon;
      const path = polygon.getPath();
      google.maps.event.addListener(path, 'set_at', onPolygonEdit);
      google.maps.event.addListener(path, 'insert_at', onPolygonEdit);
      google.maps.event.addListener(path, 'remove_at', onPolygonEdit);
    },
    [onPolygonEdit]
  );

  const displayCoords = isDrawing ? drawingPoints : polygonCoords;
  const displayArea = isDrawing
    ? computePolygonArea(drawingPoints)
    : computePolygonArea(polygonCoords);

  if (loadError) {
    return (
      <div className="w-full h-[400px] bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-center">
        <div className="text-center text-red-500">
          <p className="font-medium">地図の読み込みに失敗しました</p>
          <p className="text-sm mt-1">Google Maps APIキーを確認してください</p>
        </div>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className="w-full h-[400px] bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-center">
        <div className="text-center text-slate-400">
          <div className="animate-spin w-8 h-8 border-2 border-green-500 border-t-transparent rounded-full mx-auto mb-2" />
          <p className="text-sm">地図を読み込み中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-3">
      {/* 住所検索 */}
      <div className="flex gap-2">
        <input
          type="text"
          value={localAddress}
          onChange={(e) => setLocalAddress(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && searchAddress()}
          placeholder="住所を入力（例：東京都新宿区西新宿2-8-1）"
          className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
        />
        <button
          onClick={searchAddress}
          className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors whitespace-nowrap"
        >
          検索
        </button>
      </div>

      {/* 地図 */}
      <div className={`relative w-full h-[400px] rounded-xl border border-slate-200 overflow-hidden ${isDrawing ? 'cursor-pointer' : ''}`}>
        <GoogleMap
          mapContainerStyle={MAP_CONTAINER_STYLE}
          center={mapCenter}
          zoom={mapZoom}
          onClick={handleMapClick}
          onLoad={onMapLoad}
          options={{
            mapTypeId: 'satellite',
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: false,
            zoomControl: false,
            rotateControl: false,
            panControl: false,
            scaleControl: false,
            keyboardShortcuts: false,
            tilt: 0,
            heading: 0,
            gestureHandling: 'greedy',
          }}
        >
          {/* 描画中のマーカー */}
          {isDrawing &&
            drawingPoints.map((point, i) => (
              <Marker
                key={i}
                position={point}
                label={{
                  text: String(i + 1),
                  color: 'white',
                  fontSize: '11px',
                  fontWeight: 'bold',
                }}
                icon={{
                  path: google.maps.SymbolPath.CIRCLE,
                  scale: 12,
                  fillColor: '#16a34a',
                  fillOpacity: 1,
                  strokeColor: '#fff',
                  strokeWeight: 2,
                }}
              />
            ))}

          {/* 描画中のポリゴン（プレビュー） */}
          {isDrawing && drawingPoints.length >= 2 && (
            <Polygon
              paths={drawingPoints}
              options={{
                ...POLYGON_OPTIONS,
                editable: false,
                fillOpacity: 0.1,
                strokeOpacity: 0.5,
              }}
            />
          )}

          {/* 他の現場のポリゴン（薄く表示） */}
          {otherSites.map((site) => {
            if (site.polygonCoords.length < 3) return null;
            const center = {
              lat: site.polygonCoords.reduce((s, c) => s + c.lat, 0) / site.polygonCoords.length,
              lng: site.polygonCoords.reduce((s, c) => s + c.lng, 0) / site.polygonCoords.length,
            };
            return (
              <React.Fragment key={site.id}>
                <Polygon
                  paths={site.polygonCoords}
                  options={{
                    fillColor: site.color,
                    fillOpacity: 0.15,
                    strokeColor: site.color,
                    strokeOpacity: 0.6,
                    strokeWeight: 2,
                    clickable: false,
                    editable: false,
                  }}
                />
                <Marker
                  position={center}
                  label={{
                    text: site.name || '現場',
                    color: '#fff',
                    fontSize: '11px',
                    fontWeight: 'bold',
                  }}
                  icon={{
                    path: google.maps.SymbolPath.CIRCLE,
                    scale: 0,
                  }}
                />
              </React.Fragment>
            );
          })}

          {/* 確定済みポリゴン（アクティブ現場） */}
          {!isDrawing && polygonCoords.length >= 3 && (
            <>
              <Polygon
                paths={polygonCoords}
                options={POLYGON_OPTIONS}
                onLoad={onPolygonLoad}
              />
              {/* アクティブ現場のラベル */}
              <Marker
                position={{
                  lat: polygonCoords.reduce((s, c) => s + c.lat, 0) / polygonCoords.length,
                  lng: polygonCoords.reduce((s, c) => s + c.lng, 0) / polygonCoords.length,
                }}
                label={{
                  text: activeSiteName || '現場',
                  color: '#fff',
                  fontSize: '12px',
                  fontWeight: 'bold',
                }}
                icon={{
                  path: google.maps.SymbolPath.CIRCLE,
                  scale: 0,
                }}
              />
            </>
          )}
        </GoogleMap>

        {/* カスタムズームコントロール（右下） */}
        <div className="absolute bottom-4 right-4 z-10 flex flex-col gap-1">
          <button
            onClick={() => {
              if (mapRef.current) {
                const currentZoom = mapRef.current.getZoom() || mapZoom;
                mapRef.current.setZoom(currentZoom + 0.5);
              }
            }}
            className="w-10 h-10 bg-white rounded-lg shadow-md border border-slate-200 flex items-center justify-center hover:bg-slate-50 active:bg-slate-100 transition-colors"
            title="ズームイン"
          >
            <svg className="w-5 h-5 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v12m6-6H6" />
            </svg>
          </button>
          <button
            onClick={() => {
              if (mapRef.current) {
                const currentZoom = mapRef.current.getZoom() || mapZoom;
                mapRef.current.setZoom(currentZoom - 0.5);
              }
            }}
            className="w-10 h-10 bg-white rounded-lg shadow-md border border-slate-200 flex items-center justify-center hover:bg-slate-50 active:bg-slate-100 transition-colors"
            title="ズームアウト"
          >
            <svg className="w-5 h-5 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 12H6" />
            </svg>
          </button>
        </div>

        {/* 描画ガイド（左上） */}
        {isDrawing && (
          <div className="absolute top-3 left-3 z-10 bg-white/95 backdrop-blur-sm px-4 py-2 rounded-lg shadow-md border border-green-200">
            <p className="text-sm font-medium text-green-800">
              地図をクリックして範囲を指定
            </p>
            <p className="text-xs text-green-600 mt-0.5">
              {drawingPoints.length} 点選択中
              {drawingPoints.length >= 3 && '（確定可能）'}
            </p>
          </div>
        )}

        {/* 現場配置シミュレーション情報（左上） */}
        {!isDrawing && polygonCoords.length >= 3 && areaM2 > 0 && (
          <div className="absolute top-4 left-4 z-10 bg-white/90 backdrop-blur-md p-3 rounded-xl border border-slate-200 shadow-sm">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              現場配置シミュレーション
            </h3>
            <div className="mt-2 space-y-1">
              <p className="text-[10px] text-slate-500">
                面積: <span className="font-bold text-slate-700">{areaM2.toLocaleString()} m²</span>
              </p>
              <p className="text-[10px] text-slate-500">
                サイズ: <span className="font-bold text-slate-700">{computePolygonSize(polygonCoords).width} × {computePolygonSize(polygonCoords).depth} m</span>
                <span className="text-green-600 ml-1">（{polygonCoords.length}角形）</span>
              </p>
              <p className="text-[10px] text-slate-500">
                樹間: <span className="font-bold text-slate-700">{treeSpacingM || 0} m</span>
              </p>
              {treeSpacingM > 0 && (
                <p className="text-[10px] text-green-600 font-bold pt-1 border-t border-slate-100 mt-1">
                  概算本数: <span className="text-sm">{Math.floor(areaM2 / (treeSpacingM * treeSpacingM)).toLocaleString()}</span> 本
                </p>
              )}
            </div>
          </div>
        )}

        {/* 現場情報オーバーレイ（右上） */}
        {showOverlay && !isDrawing && (
          <div className="absolute top-3 right-3 z-10 bg-white/95 backdrop-blur-sm px-4 py-3 rounded-lg shadow-md border border-slate-200 space-y-2 min-w-[180px]">
            <div>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider">面積</p>
              <p className="text-lg font-bold text-green-700">
                {areaM2 > 0 ? areaM2.toLocaleString() : '—'} <span className="text-xs font-normal">m²</span>
              </p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider">樹間</p>
              <input
                type="number"
                min="0"
                step="0.5"
                value={treeSpacingM || ''}
                onChange={(e) => onTreeSpacingChange?.(parseFloat(e.target.value) || 0)}
                placeholder="例: 5"
                className="w-full mt-0.5 px-2 py-1 text-sm border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-green-500 bg-white/80"
              />
            </div>
            <div>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider">樹種</p>
              <select
                value={species || ''}
                onChange={(e) => onSpeciesChange?.(e.target.value || null)}
                className="w-full mt-0.5 px-2 py-1 text-sm border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-green-500 bg-white/80"
              >
                <option value="">選択</option>
                {speciesOptions.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* 描画中の面積プレビュー */}
        {isDrawing && displayArea > 0 && (
          <div className="absolute top-3 right-3 z-10 bg-white/95 backdrop-blur-sm px-4 py-3 rounded-lg shadow-md border border-green-200">
            <p className="text-xs text-slate-500">面積</p>
            <p className="text-xl font-bold text-green-700">
              {displayArea.toLocaleString()} <span className="text-sm font-normal">m²</span>
            </p>
          </div>
        )}
      </div>

      {/* 操作ボタン */}
      <div className="flex justify-between items-center flex-wrap gap-2">
        <div className="flex gap-2">
          {!isDrawing ? (
            <>
              <button
                onClick={startDrawing}
                className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                範囲を描画
              </button>
              {polygonCoords.length >= 3 && (
                <button
                  onClick={clearPolygon}
                  className="px-4 py-2 bg-slate-100 text-slate-600 text-sm font-medium rounded-lg hover:bg-slate-200 transition-colors"
                >
                  クリア
                </button>
              )}
            </>
          ) : (
            <>
              <button
                onClick={finishDrawing}
                disabled={drawingPoints.length < 3}
                className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                確定（{drawingPoints.length}点）
              </button>
              <button
                onClick={() => setDrawingPoints(prev => prev.slice(0, -1))}
                disabled={drawingPoints.length === 0}
                className="px-4 py-2 bg-amber-100 text-amber-700 text-sm font-medium rounded-lg hover:bg-amber-200 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                1点戻す
              </button>
              <button
                onClick={cancelDrawing}
                className="px-4 py-2 bg-slate-100 text-slate-600 text-sm font-medium rounded-lg hover:bg-slate-200 transition-colors"
              >
                キャンセル
              </button>
            </>
          )}
        </div>
        {extraButtons}
      </div>
    </div>
  );
};
