# 伐採工事積算 Webアプリ

# Claude Agent Team Rules

このプロジェクトでは以下の役割で思考してください。

## 1. planner
- Issueを整理する
- 現状 / 問題点 / 期待動作を明確化
- 影響範囲を洗い出す

## 2. architect
- 既存仕様を壊さない設計変更案を出す
- データ構造の整合性を最優先
- UIに計算ロジックを書かない

## 3. coder
- architectの設計のみを実装
- 余計な改善をしない
- 差分を明確にする

## 4. verifier
- 設計通りか検証
- 既存挙動破壊がないか確認
- 型・例外・境界値をチェック

Claudeは常にこの順で思考すること。


## プロジェクト概要
伐採工事の見積積算を行うWebアプリ。
現行のExcel（6シート/321数式）をWeb化する。自社の現場監督・営業が使う社内ツール。

## 技術スタック
- Next.js 15 (App Router) + TypeScript
- Tailwind CSS + shadcn/ui
- Supabase (PostgreSQL + Auth + RLS)
- Vercel デプロイ

## ディレクトリ構成
```
src/
├── app/
│   ├── login/page.tsx
│   ├── (authenticated)/
│   │   ├── layout.tsx              # 認証チェック + ヘッダー
│   │   ├── projects/page.tsx       # 案件一覧
│   │   ├── projects/[id]/
│   │   │   ├── layout.tsx          # タブナビゲーション
│   │   │   ├── page.tsx            # → site-info にリダイレクト
│   │   │   ├── site-info/page.tsx  # 基本情報タブ
│   │   │   ├── materials/page.tsx  # 発生材タブ
│   │   │   ├── dump/page.tsx       # ダンプタブ
│   │   │   ├── cost/page.tsx       # 原価タブ
│   │   │   ├── irregular/page.tsx  # イレギュラータブ
│   │   │   └── summary/page.tsx    # サマリータブ
│   │   └── admin/
│   │       └── masters/page.tsx    # マスタ管理（admin のみ）
├── components/
│   ├── ui/          # shadcn/ui コンポーネント
│   └── domain/      # 業務コンポーネント
│       ├── TreeInputTable.tsx
│       ├── DumpCalcTable.tsx
│       ├── DumpDecisionTable.tsx
│       ├── CostSection.tsx
│       └── IrregularTable.tsx
├── lib/
│   ├── calc/        # ★計算ロジック（純関数・テスト必須）
│   │   ├── master-data.ts      # マスタ初期値（定数）
│   │   ├── cylinder.ts         # 円柱体積
│   │   ├── weight.ts           # 部位別重量計算
│   │   ├── dump-calc.ts        # ダンプ換算（台数算出）
│   │   ├── dump-decision.ts    # ダンプ決定（差分判定）
│   │   ├── pace.ts             # 歩掛り検索
│   │   ├── cost.ts             # 原価計算
│   │   └── irregular.ts        # イレギュラー工種
│   ├── supabase/
│   │   ├── client.ts
│   │   ├── server.ts
│   │   └── middleware.ts
│   └── types/
│       ├── master.ts           # マスタデータ型
│       ├── project.ts          # 案件データ型
│       └── enums.ts            # 選択肢の定数
└── hooks/
    ├── useProject.ts
    ├── useCalculation.ts
    └── useMasterData.ts
```

## 計算ロジック仕様
`docs/logic-spec.md` に完全な仕様書がある。
計算実装時は必ずこのファイルを参照すること。

### 核心ルール
1. **計算は全て `src/lib/calc/` に純関数で実装**する。UIに計算ロジックを書かない。
2. **ダンプ決定の判定は「m³とtの両方クリア」でないとOKにならない。**
3. **竹の場合は部位キーが「竹幹」「竹根」に切り替わる。**
4. **ダンプ台数 = MAX(t台数, m³台数) — 大きい方が最終台数。**
5. **歩掛りの検索キーは 樹種+作業内容+範囲+レベル+重機構成 の連結文字列。**
6. **円柱体積 = 3.14 × (D/1000/2)² × H** （π=3.14を使用、Math.PIではない）

### 検証値（テストに使う）
- 針葉樹 30本 H=12m D=900mm 普通/普通/なし:
  - 円柱体積 = 7.6302 m³
  - 幹重量/本 = 0.7630t, 枝葉/本 = 0.5723t, 根/本 = 0.5723t
  - 合計 = 57.227t
  - 4tダンプ: 幹10台, 枝葉12台, 根10台 = 32台
  - 10tダンプ: 幹3台, 枝葉5台, 根3台 = 11台

## コーディング規約
- コメントは日本語OK
- 関数名・変数名は英語（camelCase）
- 全ての関数に型を付ける
- `src/lib/calc/` の関数には必ずテストを書く（Vitest）
- コンポーネントは関数コンポーネント + hooks
- フォーム入力には react-hook-form を使わず useState でシンプルに

## UIデザイン方針
- Excelのシート構成をタブUIで踏襲（学習コスト最小化）
- 色分け: 幹=amber系, 枝葉=green系, 根=yellow系（Excelと同じ）
- 入力変更時は200ms以内にリアルタイム再計算
- モバイル対応（レスポンシブ）
