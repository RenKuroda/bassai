# Claude Code 現場条件＋マスタ管理画面 指示（コピペ用）

---ここから---

2つの大きな修正をお願いします。

## 修正A: 現場条件チェックを全面差し替え

現在の8項目を削除し、以下の11項目＋悪化係数に完全差し替えしてください。

### A-1: 現場条件データ定義

src/lib/calc/master-data.ts に以下を追加（既存の現場条件データがあれば置き換え）:

```typescript
export interface SiteCondition {
  id: string;
  label: string;
  coefficient: number; // 悪化係数（1.0以上。チェック時に歩掛りに掛ける）
}

export const SITE_CONDITIONS: SiteCondition[] = [
  { id: 'narrow_path', label: '搬出路が狭い（幅員2m以下）', coefficient: 1.15 },
  { id: 'steps', label: '段差/階段あり（手運び必要）', coefficient: 1.2 },
  { id: 'slope', label: '坂/傾斜地（15度以上）', coefficient: 1.15 },
  { id: 'soft_ground', label: '地盤ぬかるみ（雨天後）', coefficient: 1.2 },
  { id: 'overhead_wire', label: '架空線近接（5m以内）', coefficient: 1.15 },
  { id: 'building_near', label: '建物近接（倒す方向制限）', coefficient: 1.2 },
  { id: 'traffic_control', label: '交通規制必要（誘導員）', coefficient: 1.1 },
  { id: 'no_yard', label: 'ヤードなし（仮置き不可）', coefficient: 1.25 },
  { id: 'long_carry', label: '手運び距離長（50m以上）', coefficient: 1.3 },
  { id: 'manual_only', label: '人力のみ（重機不可）', coefficient: 1.5 },
  { id: 'tight_swing', label: '重機旋回厳（狭小地）', coefficient: 1.15 },
];
```

### A-2: useProjectData の現場条件データ構造を変更

siteChecks を `Record<string, boolean>` に変更（キー = SiteCondition.id）。
初期値は全て false。

### A-3: 歩掛りへの悪化係数の適用

useProjectData.tsx の歩掛り計算で、チェックされた条件の悪化係数を全て掛け合わせる:

```typescript
import { SITE_CONDITIONS } from '@/lib/calc/master-data';

// チェックされた条件の悪化係数を累積計算
const conditionMultiplier = SITE_CONDITIONS.reduce((mult, cond) => {
  return projectData.siteChecks[cond.id] ? mult * cond.coefficient : mult;
}, 1.0);

// 歩掛りに適用（悪化係数が大きいほど、1日あたり作業面積が減る）
const basePaceRate = lookupPaceRate(species, taskType, taskScope, level, equipment);
const adjustedPaceRate = Math.round(basePaceRate / conditionMultiplier);
```

★重要: 悪化係数は「作業効率が悪くなる」意味なので、歩掛り(m²/日)を割る。
例: basePaceRate=400, 傾斜地(1.15)チェック → 400/1.15 = 348 m²/日

### A-4: 基本情報タブの現場条件チェックUIを変更

src/app/(authenticated)/projects/[id]/page.tsx の現場条件チェック部分:

```
現場条件チェック  該当: X件  総合悪化係数: ×Y.YY

┌─────────────────────────────────┬──────────┬──────────┐
│ 条件                            │ チェック │ 悪化係数  │
├─────────────────────────────────┼──────────┼──────────┤
│ 搬出路が狭い（幅員2m以下）       │  □      │   1.15   │
│ 段差/階段あり（手運び必要）      │  □      │   1.20   │
│ 坂/傾斜地（15度以上）           │  □      │   1.15   │
│ ...                             │          │          │
└─────────────────────────────────┴──────────┴──────────┘
```

- テーブル形式で3列: 条件名 / チェックボックス / 悪化係数
- チェック済みの行はオレンジ/amber背景
- ヘッダーに「該当: X件」「総合悪化係数: ×Y.YY」をリアルタイム表示
- 計算結果エリアの歩掛り表示に悪化係数適用後の値を表示
  - 条件チェックがある場合は「400 → 348 m²/日（現場条件 ×1.15）」のように元の値と適用後を両方表示

---

## 修正B: マスタデータ管理画面を新規作成

### B-1: ヘッダーにマスタ設定リンク追加

src/app/(authenticated)/layout.tsx のヘッダー右側に「マスタ設定」ボタンを追加。
歯車アイコン⚙ + テキスト。クリックで /master に遷移。

### B-2: マスタ管理画面のルート

src/app/(authenticated)/master/page.tsx を新規作成。

### B-3: マスタ管理画面の内容

タブ形式で以下の7つのマスタを管理:

#### タブ1: 樹種係数
テーブルで5樹種の係数を表示・編集:
| 樹種 | 幹係数 | 枝葉係数 | 根係数 | 総合係数 | 幹空隙 | 枝葉空隙 | 根空隙 |
各セルを直接編集可能にする（input type=number）。
「保存」ボタンで master-data.ts の値を更新（今はローカルstateのみでOK）。

#### タブ2: 補正テーブル
3つの補正テーブルを縦に並べる:
- 樹冠幅補正（6段階）: ラベル + 補正値
- 詰まり補正（3段階）: ラベル + 補正値
- 土付き補正（3段階）: ラベル + 補正値

#### タブ3: 比重テーブル
| 部位+基準 | 比重値 |
6レコード（幹生木0.8, 幹乾燥0.5, 枝葉生木0.35, 枝葉乾燥0.3, 根生木0.6, 根乾燥0.5）

#### タブ4: ダンプ積載
| トラック | 部位キー | 重量上限(t) | 体積上限(m³) |
15レコード（2t/4t/10t × 5部位キー）

#### タブ5: 歩掛り
120レコードのテーブル。
フィルター機能付き: 樹種（針葉樹/広葉樹）、作業内容、作業範囲で絞り込み。
| 樹種 | 作業内容 | 範囲 | レベル | 重機構成 | m²/日 |
m²/日の値は編集可能。

#### タブ6: 単価
| カテゴリ | 項目名 | 単価(円) | 単位 |
16レコード。単価の値は編集可能。

#### タブ7: 現場条件
| 条件名 | 悪化係数 |
11レコード。条件名と係数を編集可能。新規追加・削除もできるようにする。

### B-4: マスタ管理のデータフロー

現時点では Supabase未接続なので、マスタデータは master-data.ts の定数を表示するだけでOK。
ただし、UIの編集機能は実装して、ローカルstateで変更を保持する。
「保存」ボタンを押したら toast で「保存しました（モックモード）」と表示。

将来 Supabase 接続時に、DB のマスタテーブルから読み込み・書き込みに切り替える想定。

### B-5: マスタ管理画面のデザイン

- ヘッダーの下に「← 案件一覧に戻る」リンク
- ページタイトル「マスタデータ管理」
- 7つのタブは横スクロール可能（モバイル対応）
- テーブルはshadcn/uiのTableを使用
- 編集可能セルは薄い青背景
- 各タブに「保存」ボタン

## 完了確認

npm run build でビルド成功を確認。

---ここまで---
