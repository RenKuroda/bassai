'use client';

import React, { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Html, Float, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import type { Species, CrownWidth, BranchDensity, SoilAttachment } from '@/lib/types/enums';

interface TreeVisualizerProps {
  species: Species | null;
  heightM: number;
  diameterMm: number;
  crownWidth: CrownWidth | null;
  branchDensity: BranchDensity | null;
  soilAttachment: SoilAttachment | null;
  trunkWeight: number;
  branchWeight: number;
  rootWeight: number;
  rowLabel?: string;
}

type TreeCategory = 'conifer' | 'broadleaf' | 'heavy' | 'bamboo';

function getTreeCategory(species: Species | null): TreeCategory {
  if (!species) return 'broadleaf';
  if (species === '針葉樹') return 'conifer';
  if (species === '孟宗竹' || species === '真竹') return 'bamboo';
  if (species === '重量樹種（欅・樫・松等）') return 'heavy';
  return 'broadleaf';
}

const CROWN_WIDTH_MAP: Record<string, number> = {
  '狭い（5m以下）': 4,
  'やや狭い（5-8m）': 6.5,
  '普通（8-12m）': 10,
  'やや広い（12-16m）': 14,
  '広い（16-20m）': 18,
  'かなり広い（20m以上）': 25,
};

const DENSITY_OPACITY_MAP: Record<string, number> = {
  '密（剪定済・若木）': 0.9,
  '普通': 0.6,
  '疎（老木・枯れ枝多）': 0.3,
};

const SOIL_SCALE_MAP: Record<string, number> = {
  'なし': 0.2,
  '軽度': 0.5,
  '多い': 1.0,
};

function useTreeDimensions(props: TreeVisualizerProps) {
  return useMemo(() => {
    const category = getTreeCategory(props.species);
    const isBamboo = category === 'bamboo';
    const crownWidthM = isBamboo ? 3 : (CROWN_WIDTH_MAP[props.crownWidth || ''] || 10);
    const crownRadius = crownWidthM / 2;
    const trunkRadius = props.diameterMm / 2000;
    const leafOpacity = DENSITY_OPACITY_MAP[props.branchDensity || ''] || 0.6;
    const rootScale = SOIL_SCALE_MAP[props.soilAttachment || ''] || 0.5;
    const trunkHeight = isBamboo ? props.heightM * 0.85 : props.heightM * 0.6;
    const crownY = isBamboo
      ? trunkHeight + props.heightM * 0.15 / 2
      : trunkHeight + props.heightM * 0.4 / 2;

    const camDist = 30;  // カメラ距離は固定
    const gridSize = 50;  // グリッドサイズも固定

    return { category, crownRadius, crownWidthM, trunkRadius, leafOpacity, rootScale, trunkHeight, crownY, camDist, gridSize };
  }, [props.species, props.heightM, props.diameterMm, props.crownWidth, props.branchDensity, props.soilAttachment]);
}

// --- 針葉樹の樹冠（円錐を重ねたクリスマスツリー型） ---
const ConiferCrown = ({ crownRadius, crownY, heightM, leafOpacity, branchWeight, crownWidth }: {
  crownRadius: number; crownY: number; heightM: number; leafOpacity: number; branchWeight: number; crownWidth: string;
}) => {
  const crownH = heightM * 0.45;
  const layers = 3;
  return (
    <Float speed={1} rotationIntensity={0.1} floatIntensity={0.3}>
      <group position={[0, crownY - crownH * 0.2, 0]}>
        {Array.from({ length: layers }).map((_, i) => {
          const layerY = (i / layers) * crownH;
          const layerRadius = crownRadius * (1 - i * 0.2);
          const layerH = crownH / layers * 1.3;
          return (
            <mesh key={i} position={[0, layerY, 0]} castShadow>
              <coneGeometry args={[layerRadius, layerH, 12]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#1b5e20' : '#2e7d32'} transparent opacity={leafOpacity} />
            </mesh>
          );
        })}
      </group>
    </Float>
  );
};

// --- 広葉樹の樹冠（丸いモコモコ型） ---
const BroadleafCrown = ({ crownRadius, crownY, leafOpacity, branchWeight, crownWidth, isDense }: {
  crownRadius: number; crownY: number; leafOpacity: number; branchWeight: number; crownWidth: string; isDense: boolean;
}) => (
  <Float speed={1.5} rotationIntensity={0.2} floatIntensity={0.5}>
    <group position={[0, crownY, 0]}>
      <mesh castShadow>
        <sphereGeometry args={[crownRadius, 32, 32]} />
        <meshStandardMaterial color="#2e7d32" transparent opacity={leafOpacity} />
      </mesh>
      {/* 上部の膨らみ */}
      <mesh position={[0, crownRadius * 0.3, 0]} castShadow>
        <sphereGeometry args={[crownRadius * 0.7, 24, 24]} />
        <meshStandardMaterial color="#388e3c" transparent opacity={leafOpacity * 0.8} />
      </mesh>
      {/* 左右の膨らみ */}
      <mesh position={[-crownRadius * 0.4, crownRadius * 0.1, 0]} castShadow>
        <sphereGeometry args={[crownRadius * 0.6, 20, 20]} />
        <meshStandardMaterial color="#1b5e20" transparent opacity={leafOpacity * 0.7} />
      </mesh>
      <mesh position={[crownRadius * 0.35, crownRadius * 0.15, crownRadius * 0.2]} castShadow>
        <sphereGeometry args={[crownRadius * 0.55, 20, 20]} />
        <meshStandardMaterial color="#33691e" transparent opacity={leafOpacity * 0.7} />
      </mesh>
    </group>
  </Float>
);

// --- 重量樹種の樹冠（広葉樹ベースだが濃い色・密度高い） ---
const HeavyCrown = ({ crownRadius, crownY, leafOpacity, branchWeight, crownWidth }: {
  crownRadius: number; crownY: number; leafOpacity: number; branchWeight: number; crownWidth: string;
}) => (
  <Float speed={1} rotationIntensity={0.1} floatIntensity={0.3}>
    <group position={[0, crownY, 0]}>
      <mesh castShadow>
        <sphereGeometry args={[crownRadius, 32, 32]} />
        <meshStandardMaterial color="#1a3a1a" transparent opacity={Math.min(leafOpacity + 0.15, 1)} />
      </mesh>
      <mesh position={[0, crownRadius * 0.25, 0]} castShadow>
        <sphereGeometry args={[crownRadius * 0.75, 24, 24]} />
        <meshStandardMaterial color="#2d5a2d" transparent opacity={leafOpacity * 0.9} />
      </mesh>
      <mesh position={[-crownRadius * 0.3, 0, crownRadius * 0.3]} castShadow>
        <sphereGeometry args={[crownRadius * 0.65, 20, 20]} />
        <meshStandardMaterial color="#1a3a1a" transparent opacity={leafOpacity * 0.8} />
      </mesh>
    </group>
  </Float>
);

// --- 竹の葉（細長い葉が放射状に広がる） ---
const BambooLeaves = ({ trunkHeight, heightM, branchWeight }: {
  trunkHeight: number; heightM: number; branchWeight: number;
}) => {
  const leafGroups = useMemo(() => {
    const groups: { y: number; angle: number; droop: number }[] = [];
    const leafCount = 12;
    for (let i = 0; i < leafCount; i++) {
      const y = trunkHeight * (0.4 + Math.random() * 0.6);
      const angle = (i / leafCount) * Math.PI * 2 + Math.random() * 0.3;
      const droop = 0.3 + Math.random() * 0.5;
      groups.push({ y, angle, droop });
    }
    return groups;
  }, [trunkHeight]);

  const leafLen = heightM * 0.15;

  return (
    <group>
      {leafGroups.map((leaf, i) => (
        <group key={i} position={[0, leaf.y, 0]} rotation={[leaf.droop, leaf.angle, 0]}>
          <mesh position={[leafLen / 2, 0, 0]} rotation={[0, 0, -0.1]}>
            <boxGeometry args={[leafLen, 0.02, 0.15]} />
            <meshStandardMaterial color={i % 2 === 0 ? '#2e7d32' : '#388e3c'} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

const TreeModel = (props: TreeVisualizerProps) => {
  const { category, crownRadius, crownWidthM, trunkRadius, leafOpacity, rootScale, trunkHeight, crownY, gridSize } = useTreeDimensions(props);
  const { species, heightM, diameterMm, crownWidth, branchDensity, soilAttachment, trunkWeight, branchWeight, rootWeight } = props;
  const isBamboo = category === 'bamboo';

  const trunkColor = isBamboo ? '#4a7c59' : (category === 'heavy' ? '#3e2723' : '#78350f');
  const speciesLabel = species || '-';

  return (
    <group>
      {/* 地面（草地） */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <planeGeometry args={[gridSize, gridSize]} />
        <meshStandardMaterial color="#4ade80" transparent opacity={0.7} />
      </mesh>
      <gridHelper args={[gridSize, Math.min(gridSize, 50), 0x22c55e, 0x86efac]} />

      {/* 幹 */}
      <group>
        <mesh position={[0, trunkHeight / 2, 0]}>
          <cylinderGeometry args={[
            isBamboo ? trunkRadius * 0.9 : trunkRadius,
            trunkRadius,
            trunkHeight,
            isBamboo ? 12 : 16
          ]} />
          <meshStandardMaterial color={trunkColor} />
        </mesh>

        {/* 竹の節 */}
        {isBamboo && Array.from({ length: Math.floor(trunkHeight / 1.5) }).map((_, i) => {
          const nodeY = (i + 1) * 1.5;
          if (nodeY >= trunkHeight) return null;
          return (
            <mesh key={i} position={[0, nodeY, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[trunkRadius * 1.1, trunkRadius * 0.15, 8, 16]} />
              <meshStandardMaterial color="#3d6b4f" />
            </mesh>
          );
        })}

        {/* 胸高直径ライン (1.2m) — 竹以外 */}
        {!isBamboo && (
          <>
            <mesh position={[0, 1.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <ringGeometry args={[trunkRadius, trunkRadius + 0.05, 32]} />
              <meshBasicMaterial color="#f59e0b" side={THREE.DoubleSide} />
            </mesh>
            <Html position={[trunkRadius + 1, 1.2, 0]} center>
              <div className="bg-white/80 backdrop-blur px-3 py-1.5 rounded border border-slate-300 shadow-sm text-sm font-bold text-slate-700 whitespace-nowrap pointer-events-none">
                直径 = {diameterMm}mm
              </div>
            </Html>
          </>
        )}
      </group>

      {/* 樹冠（樹種別） */}
      {category === 'conifer' && (
        <ConiferCrown
          crownRadius={crownRadius} crownY={crownY} heightM={heightM}
          leafOpacity={leafOpacity} branchWeight={branchWeight}
          crownWidth={crownWidth || '-'}
        />
      )}
      {category === 'broadleaf' && (
        <BroadleafCrown
          crownRadius={crownRadius} crownY={crownY}
          leafOpacity={leafOpacity} branchWeight={branchWeight}
          crownWidth={crownWidth || '-'} isDense={branchDensity === '密（剪定済・若木）'}
        />
      )}
      {category === 'heavy' && (
        <HeavyCrown
          crownRadius={crownRadius} crownY={crownY}
          leafOpacity={leafOpacity} branchWeight={branchWeight}
          crownWidth={crownWidth || '-'}
        />
      )}
      {isBamboo && (
        <BambooLeaves trunkHeight={trunkHeight} heightM={heightM} branchWeight={branchWeight} />
      )}

      {/* 根鉢（土付きの根）- 半球、地面より下に表示 */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, -0.8, 0]} rotation={[Math.PI, 0, 0]}>
          <sphereGeometry args={[trunkRadius * 3 * rootScale + 0.3, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#3d2817" />
        </mesh>
        {/* 根鉢の上部（幹との接続部分） */}
        <mesh position={[0, -0.4, 0]}>
          <cylinderGeometry args={[trunkRadius * 1.5, trunkRadius * 2.5 * rootScale + 0.2, 0.8, 32]} />
          <meshStandardMaterial color="#4a3423" />
        </mesh>
      </group>

      {/* 高さ寸法線（木の上側に表示） */}
      <group position={[crownRadius + 2, 0, 0]}>
        <mesh position={[0, heightM / 2, 0]}>
          <boxGeometry args={[0.05, heightM, 0.05]} />
          <meshBasicMaterial color="#6b7280" />
        </mesh>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.5, 0.02, 0.02]} />
          <meshBasicMaterial color="#6b7280" />
        </mesh>
        <mesh position={[0, heightM, 0]}>
          <boxGeometry args={[0.5, 0.02, 0.02]} />
          <meshBasicMaterial color="#6b7280" />
        </mesh>
        <Html position={[0, heightM + 0.5, 0]} center>
          <div className="bg-white/80 backdrop-blur px-3 py-1.5 rounded border border-slate-300 shadow-sm text-sm font-bold text-slate-700 whitespace-nowrap pointer-events-none">
            高さ = {heightM.toFixed(1)}m
          </div>
        </Html>
      </group>

      {/* 樹冠幅寸法線（樹冠の上に表示）— 竹以外 */}
      {!isBamboo && (
        <group position={[0, heightM + 1.5, 0]}>
          <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <boxGeometry args={[0.05, crownRadius * 2, 0.05]} />
            <meshBasicMaterial color="#6b7280" />
          </mesh>
          <mesh position={[-crownRadius, 0, 0]}>
            <boxGeometry args={[0.02, 0.5, 0.02]} />
            <meshBasicMaterial color="#6b7280" />
          </mesh>
          <mesh position={[crownRadius, 0, 0]}>
            <boxGeometry args={[0.02, 0.5, 0.02]} />
            <meshBasicMaterial color="#6b7280" />
          </mesh>
          <Html position={[0, 0.5, 0]} center>
            <div className="bg-white/80 backdrop-blur px-3 py-1.5 rounded border border-slate-300 shadow-sm text-sm font-bold text-slate-700 whitespace-nowrap pointer-events-none">
              樹冠幅 ≈ {crownWidthM}m
            </div>
          </Html>
        </group>
      )}

      <ambientLight intensity={0.7} />
      <pointLight position={[gridSize / 2, gridSize / 2, gridSize / 2]} intensity={1} />
      <spotLight position={[-gridSize / 3, gridSize, gridSize / 3]} angle={0.15} penumbra={1} intensity={1} castShadow />
      <ContactShadows position={[0, 0, 0]} opacity={0.3} scale={gridSize} blur={2} far={heightM} />
    </group>
  );
};

export const TreeVisualizer: React.FC<TreeVisualizerProps> = (props) => {
  const { camDist } = useTreeDimensions(props);
  const targetY = 5;  // 固定値（カメラのターゲット高さ）
  const minZoom = 10;  // 固定値（最小ズーム距離）

  if (props.heightM <= 0 || props.diameterMm <= 0) {
    return (
      <div className="w-full h-[500px] bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-center">
        <div className="text-center text-slate-400">
          <p className="text-lg font-medium">樹木3Dシミュレーター</p>
          <p className="text-sm mt-1">行を選択すると3Dモデルが表示されます</p>
        </div>
      </div>
    );
  }

  const category = getTreeCategory(props.species);
  const isBamboo = category === 'bamboo';

  const totalWeight = (props.trunkWeight || 0) + (props.branchWeight || 0) + (props.rootWeight || 0);

  return (
    <div className="flex gap-4">
      {/* 左側: 3Dビュー */}
      <div className="flex-1 h-[400px] bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden relative group shadow-inner">
        <div className="absolute top-4 left-4 z-10 bg-white/80 backdrop-blur-md p-3 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            樹木3Dシミュレーター
          </h3>
          <p className="text-[10px] text-slate-500 mt-1">ドラッグで回転 / スクロールでズーム</p>
        </div>

        <Canvas shadows dpr={[1, 2]}>
          <PerspectiveCamera
            makeDefault
            position={[30, 25, 30]}
            fov={50}
          />
          <TreeModel {...props} />
          <OrbitControls
            enableDamping
            dampingFactor={0.05}
            target={[0, 5, 0]}
            minDistance={10}
            maxDistance={100}
            maxPolarAngle={Math.PI * 0.65}
          />
        </Canvas>
      </div>

      {/* 右側: 重量サマリー */}
      <div className="w-56 flex flex-col gap-3">
        {props.rowLabel && (
          <div className="text-base text-gray-600 font-medium">
            {props.rowLabel}
          </div>
        )}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h4 className="text-base font-bold text-slate-700 mb-4">重量内訳</h4>
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: isBamboo ? '#4a7c59' : '#78350f' }} />
                <span className="text-base text-slate-600">{isBamboo ? '竹幹' : '幹'}</span>
              </div>
              <span className="text-lg font-semibold text-amber-800">{(props.trunkWeight || 0).toFixed(2)}t</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-[#166534]" />
                <span className="text-base text-slate-600">枝葉</span>
              </div>
              <span className="text-lg font-semibold text-green-800">{(props.branchWeight || 0).toFixed(2)}t</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-[#451a03]" />
                <span className="text-base text-slate-600">{isBamboo ? '地下茎' : '根'}</span>
              </div>
              <span className="text-lg font-semibold text-stone-700">{(props.rootWeight || 0).toFixed(2)}t</span>
            </div>
          </div>
        </div>
        
        <div className="bg-blue-500 rounded-xl p-5 shadow-sm">
          <div className="text-center">
            <p className="text-sm text-blue-100">合計重量</p>
            <p className="text-3xl font-bold text-white">{totalWeight.toFixed(2)}t</p>
          </div>
        </div>
      </div>
    </div>
  );
};
