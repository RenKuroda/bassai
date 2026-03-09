'use client';

import React, { Suspense, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, ContactShadows, Float } from '@react-three/drei';
import * as THREE from 'three';
import type { TreeRowInput } from '@/lib/types/project';
import type { Species } from '@/lib/types/enums';
import type { LatLng } from '@/hooks/useProjectData';

type TreeCategory = 'conifer' | 'broadleaf' | 'heavy' | 'bamboo';

function getTreeCategory(species: Species | string | null): TreeCategory {
  if (!species) return 'broadleaf';
  if (species === '針葉樹') return 'conifer';
  if (species === '竹' || species === '孟宗竹' || species === '真竹') return 'bamboo';
  if (species === '重量樹種（欅・樫・松等）') return 'heavy';
  return 'broadleaf';
}

interface LocalPoint { x: number; z: number }

function latLngToLocal(coords: LatLng[]): LocalPoint[] {
  if (coords.length < 3) return [];
  const lats = coords.map(c => c.lat);
  const lngs = coords.map(c => c.lng);
  const centerLat = (Math.min(...lats) + Math.max(...lats)) / 2;
  const centerLng = (Math.min(...lngs) + Math.max(...lngs)) / 2;
  const mPerDegLat = 111320;
  const mPerDegLng = 111320 * Math.cos(centerLat * Math.PI / 180);
  return coords.map(c => ({
    x: (c.lng - centerLng) * mPerDegLng,
    z: -(c.lat - centerLat) * mPerDegLat,
  }));
}

function pointInPolygon(px: number, pz: number, poly: LocalPoint[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, zi = poly[i].z;
    const xj = poly[j].x, zj = poly[j].z;
    if ((zi > pz) !== (zj > pz) && px < (xj - xi) * (pz - zi) / (zj - zi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function calcBounds(points: LocalPoint[]): { minX: number; maxX: number; minZ: number; maxZ: number; width: number; depth: number } {
  const xs = points.map(p => p.x);
  const zs = points.map(p => p.z);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minZ = Math.min(...zs), maxZ = Math.max(...zs);
  return { minX, maxX, minZ, maxZ, width: maxX - minX, depth: maxZ - minZ };
}

interface Site3DPreviewProps {
  areaM2: number;
  spacing: number;
  trees: TreeRowInput[];
  polygonCoords?: LatLng[];
  species?: Species | null;
  extraButtons?: React.ReactNode;
}

// --- 針葉樹ミニモデル ---
const ConiferMiniModel = ({ position, height, scale, delay }: {
  position: [number, number, number]; height: number; scale: number; delay: number;
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const startTime = useRef(Date.now() + delay * 1000);

  useFrame(() => {
    if (!groupRef.current) return;
    const now = Date.now();
    if (now < startTime.current) { groupRef.current.scale.set(0, 0, 0); return; }
    const elapsed = (now - startTime.current) / 1000;
    const progress = Math.min(elapsed / 0.8, 1);
    const spring = 1 - Math.exp(-progress * 5) * Math.cos(progress * 10);
    const s = progress === 1 ? 1 : spring;
    groupRef.current.scale.set(s, s, s);
    groupRef.current.position.y = (1 - s) * -2;
  });

  return (
    <group ref={groupRef} position={position}>
      <mesh position={[0, height * 0.2, 0]} castShadow>
        <cylinderGeometry args={[0.06 * scale, 0.1 * scale, height * 0.4, 6]} />
        <meshStandardMaterial color="#5d4037" />
      </mesh>
      <Float speed={1} rotationIntensity={0.1} floatIntensity={0.3}>
        <group position={[0, height * 0.55, 0]}>
          <mesh castShadow>
            <coneGeometry args={[height * 0.22, height * 0.35, 8]} />
            <meshStandardMaterial color="#1b5e20" transparent opacity={0.9} />
          </mesh>
          <mesh position={[0, height * 0.15, 0]} castShadow>
            <coneGeometry args={[height * 0.16, height * 0.25, 8]} />
            <meshStandardMaterial color="#2e7d32" transparent opacity={0.85} />
          </mesh>
          <mesh position={[0, height * 0.27, 0]} castShadow>
            <coneGeometry args={[height * 0.1, height * 0.18, 8]} />
            <meshStandardMaterial color="#388e3c" transparent opacity={0.8} />
          </mesh>
        </group>
      </Float>
    </group>
  );
};

// --- 広葉樹ミニモデル ---
const BroadleafMiniModel = ({ position, height, scale, delay }: {
  position: [number, number, number]; height: number; scale: number; delay: number;
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const startTime = useRef(Date.now() + delay * 1000);

  useFrame(() => {
    if (!groupRef.current) return;
    const now = Date.now();
    if (now < startTime.current) { groupRef.current.scale.set(0, 0, 0); return; }
    const elapsed = (now - startTime.current) / 1000;
    const progress = Math.min(elapsed / 0.8, 1);
    const spring = 1 - Math.exp(-progress * 5) * Math.cos(progress * 10);
    const s = progress === 1 ? 1 : spring;
    groupRef.current.scale.set(s, s, s);
    groupRef.current.position.y = (1 - s) * -2;
  });

  return (
    <group ref={groupRef} position={position}>
      <mesh position={[0, height * 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.08 * scale, 0.12 * scale, height * 0.5, 8]} />
        <meshStandardMaterial color="#5d4037" />
      </mesh>
      <Float speed={1.5} rotationIntensity={0.2} floatIntensity={0.5}>
        <group position={[0, height * 0.65, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[height * 0.3, 12, 12]} />
            <meshStandardMaterial color="#2e7d32" transparent opacity={0.9} />
          </mesh>
          <mesh position={[0, height * 0.1, 0]} scale={0.8}>
            <sphereGeometry args={[height * 0.25, 10, 10]} />
            <meshStandardMaterial color="#388e3c" transparent opacity={0.7} />
          </mesh>
        </group>
      </Float>
    </group>
  );
};

// --- 重量樹種ミニモデル ---
const HeavyMiniModel = ({ position, height, scale, delay }: {
  position: [number, number, number]; height: number; scale: number; delay: number;
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const startTime = useRef(Date.now() + delay * 1000);

  useFrame(() => {
    if (!groupRef.current) return;
    const now = Date.now();
    if (now < startTime.current) { groupRef.current.scale.set(0, 0, 0); return; }
    const elapsed = (now - startTime.current) / 1000;
    const progress = Math.min(elapsed / 0.8, 1);
    const spring = 1 - Math.exp(-progress * 5) * Math.cos(progress * 10);
    const s = progress === 1 ? 1 : spring;
    groupRef.current.scale.set(s, s, s);
    groupRef.current.position.y = (1 - s) * -2;
  });

  return (
    <group ref={groupRef} position={position}>
      <mesh position={[0, height * 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.1 * scale, 0.15 * scale, height * 0.5, 8]} />
        <meshStandardMaterial color="#3e2723" />
      </mesh>
      <Float speed={1} rotationIntensity={0.1} floatIntensity={0.3}>
        <group position={[0, height * 0.65, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[height * 0.35, 12, 12]} />
            <meshStandardMaterial color="#1a3a1a" transparent opacity={0.95} />
          </mesh>
          <mesh position={[0, height * 0.08, 0]} scale={0.75}>
            <sphereGeometry args={[height * 0.28, 10, 10]} />
            <meshStandardMaterial color="#2d5a2d" transparent opacity={0.8} />
          </mesh>
        </group>
      </Float>
    </group>
  );
};

// --- 竹ミニモデル ---
const BambooMiniModel = ({ position, height, scale, delay }: {
  position: [number, number, number]; height: number; scale: number; delay: number;
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const startTime = useRef(Date.now() + delay * 1000);

  useFrame(() => {
    if (!groupRef.current) return;
    const now = Date.now();
    if (now < startTime.current) { groupRef.current.scale.set(0, 0, 0); return; }
    const elapsed = (now - startTime.current) / 1000;
    const progress = Math.min(elapsed / 0.8, 1);
    const spring = 1 - Math.exp(-progress * 5) * Math.cos(progress * 10);
    const s = progress === 1 ? 1 : spring;
    groupRef.current.scale.set(s, s, s);
    groupRef.current.position.y = (1 - s) * -2;
  });

  const trunkR = 0.04 * scale;

  return (
    <group ref={groupRef} position={position}>
      {/* 竹竿 */}
      <mesh position={[0, height * 0.45, 0]} castShadow>
        <cylinderGeometry args={[trunkR * 0.8, trunkR, height * 0.9, 8]} />
        <meshStandardMaterial color="#4a7c59" />
      </mesh>
      {/* 葉 */}
      {[0.6, 0.75, 0.9].map((ratio, i) => (
        <group key={i} position={[0, height * ratio, 0]} rotation={[0.4, i * 2.1, 0]}>
          <mesh position={[height * 0.08, 0, 0]} rotation={[0, 0, -0.2]}>
            <boxGeometry args={[height * 0.12, 0.01, 0.08]} />
            <meshStandardMaterial color={i % 2 === 0 ? '#2e7d32' : '#388e3c'} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

const Scene = ({ areaM2, spacing, trees, polygonCoords, species }: Site3DPreviewProps) => {
  const localPoly = useMemo(() => latLngToLocal(polygonCoords || []), [polygonCoords]);
  const hasPolygon = localPoly.length >= 3;

  const side = Math.sqrt(areaM2);
  const bounds = hasPolygon ? calcBounds(localPoly) : { minX: -side/2, maxX: side/2, minZ: -side/2, maxZ: side/2, width: side, depth: side };
  const maxSide = Math.max(bounds.width, bounds.depth);

  const groundShape = useMemo(() => {
    if (!hasPolygon) return null;
    const shape = new THREE.Shape();
    shape.moveTo(localPoly[0].x, -localPoly[0].z);
    for (let i = 1; i < localPoly.length; i++) {
      shape.lineTo(localPoly[i].x, -localPoly[i].z);
    }
    shape.closePath();
    return shape;
  }, [localPoly, hasPolygon]);

  const initialized = useRef(false);
  useFrame(({ camera }) => {
    if (initialized.current) return;
    const targetDistance = Math.max(maxSide * 1.5, 30);
    camera.position.set(targetDistance, targetDistance * 0.8, targetDistance);
    camera.lookAt(0, 0, 0);
    initialized.current = true;
  });

  const treePositions = useMemo(() => {
    const pos: { x: number; z: number; height: number; scale: number; category: TreeCategory }[] = [];
    if (spacing <= 0 || areaM2 <= 0) return pos;

    const maxTrees = 400;
    const minStep = Math.sqrt((bounds.width * bounds.depth) / maxTrees);
    const step = Math.max(spacing, minStep);
    const cols = Math.floor(bounds.width / step);
    const rows = Math.floor(bounds.depth / step);
    const validTrees = trees.filter(t => t.species && t.heightM > 0 && t.diameterMm > 0);

    // 現場情報で選択した樹種を優先、なければ発生材の樹種を使用
    const baseCategory = getTreeCategory(species || null);

    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j <= cols; j++) {
        const x = bounds.minX + (j * step);
        const z = bounds.minZ + (i * step);
        const offsetX = (Math.random() - 0.5) * (step * 0.3);
        const offsetZ = (Math.random() - 0.5) * (step * 0.3);
        const px = x + offsetX;
        const pz = z + offsetZ;

        if (hasPolygon && !pointInPolygon(px, pz, localPoly)) continue;

        const template = validTrees.length > 0
          ? validTrees[Math.floor(Math.random() * validTrees.length)]
          : null;

        pos.push({
          x: px,
          z: pz,
          height: ((template?.heightM || 10) * (0.8 + Math.random() * 0.4)),
          scale: (((template?.diameterMm || 500) / 500) * (0.9 + Math.random() * 0.2)),
          category: species ? baseCategory : getTreeCategory(template?.species || null),
        });
      }
    }
    return pos;
  }, [bounds, localPoly, hasPolygon, spacing, areaM2, trees, species]);

  return (
    <group>
      {/* ポリゴン形状の地面 or 正方形の地面 */}
      {groundShape ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
          <shapeGeometry args={[groundShape]} />
          <meshStandardMaterial color="#dcfce7" side={THREE.DoubleSide} />
        </mesh>
      ) : (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
          <planeGeometry args={[side, side]} />
          <meshStandardMaterial color="#dcfce7" />
        </mesh>
      )}
      <gridHelper args={[Math.max(maxSide * 3, 100), 20, 0xe2e8f0, 0xf1f5f9]} position={[0, -0.1, 0]} />

      {treePositions.map((p, i) => {
        const treeProps = {
          position: [p.x, 0, p.z] as [number, number, number],
          height: p.height,
          scale: p.scale,
          delay: i * (0.5 / Math.max(treePositions.length, 1)),
        };
        switch (p.category) {
          case 'conifer': return <ConiferMiniModel key={i} {...treeProps} />;
          case 'heavy': return <HeavyMiniModel key={i} {...treeProps} />;
          case 'bamboo': return <BambooMiniModel key={i} {...treeProps} />;
          default: return <BroadleafMiniModel key={i} {...treeProps} />;
        }
      })}

      <ambientLight intensity={0.8} />
      <directionalLight position={[maxSide, maxSide * 2, maxSide]} intensity={1.5} castShadow shadow-mapSize={[2048, 2048]} />
      <ContactShadows position={[0, 0, 0]} opacity={0.3} scale={maxSide * 3} blur={1.5} far={maxSide} />
    </group>
  );
};

export const Site3DPreview: React.FC<Site3DPreviewProps> = (props) => {
  const localPoly = useMemo(() => latLngToLocal(props.polygonCoords || []), [props.polygonCoords]);
  const hasPolygon = localPoly.length >= 3;
  const side = Math.sqrt(props.areaM2);
  const bounds = hasPolygon ? calcBounds(localPoly) : { minX: -side/2, maxX: side/2, minZ: -side/2, maxZ: side/2, width: side, depth: side };
  const maxSide = Math.max(bounds.width, bounds.depth);

  // 概算本数 = 面積 ÷ 樹間²（右側の計算と同じ）
  const estimatedTotal = useMemo(() => {
    if (props.spacing <= 0 || props.areaM2 <= 0) return 0;
    return Math.floor(props.areaM2 / (props.spacing * props.spacing));
  }, [props.spacing, props.areaM2]);

  if (props.areaM2 <= 0 || props.spacing <= 0) {
    return (
      <div className="space-y-3">
        <div className="w-full h-[500px] bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-center">
          <div className="text-center text-slate-400">
            <p className="text-lg font-medium">3Dプレビュー</p>
            <p className="text-sm mt-1">対象面積と樹間を入力すると表示されます</p>
          </div>
        </div>
        {props.extraButtons && (
          <div className="flex justify-end">
            {props.extraButtons}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="w-full h-[500px] bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden relative group shadow-inner">
        <div className="absolute top-4 left-4 z-10 bg-white/90 backdrop-blur-md p-3 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            現場配置シミュレーション
          </h3>
          <div className="mt-2 space-y-1">
            <p className="text-[10px] text-slate-500">
              面積: <span className="font-bold text-slate-700">{props.areaM2} m²</span>
            </p>
            <p className="text-[10px] text-slate-500">
              サイズ: <span className="font-bold text-slate-700">{bounds.width.toFixed(0)} × {bounds.depth.toFixed(0)} m</span>
              {hasPolygon && <span className="text-green-600 ml-1">（{localPoly.length}角形）</span>}
            </p>
            <p className="text-[10px] text-slate-500">
              樹間: <span className="font-bold text-slate-700">{props.spacing} m</span>
            </p>
            <p className="text-[10px] text-green-600 font-bold pt-1 border-t border-slate-100 mt-1">
              概算本数: <span className="text-sm">{estimatedTotal.toLocaleString()}</span> 本
            </p>
          </div>
        </div>

        <Canvas shadows dpr={[1, 2]}>
          <PerspectiveCamera makeDefault position={[50, 40, 50]} fov={45} />
          <Suspense fallback={null}>
            <Scene {...props} />
          </Suspense>
          <OrbitControls
            enableDamping
            dampingFactor={0.05}
            minDistance={5}
            maxDistance={Math.max(maxSide * 4, 200)}
            maxPolarAngle={Math.PI / 2.1}
          />
        </Canvas>

        <div className="absolute bottom-4 right-4 z-10 text-[9px] text-slate-400 font-bold uppercase tracking-widest">
          Interactive 3D View
        </div>
      </div>
      {props.extraButtons && (
        <div className="flex justify-end">
          {props.extraButtons}
        </div>
      )}
    </div>
  );
};
